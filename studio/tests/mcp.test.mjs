import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { createMcp } from '../server/mcp.mjs';

const example = fileURLToPath(new URL('../scripts/mcp-example.mjs', import.meta.url));
const legacy = '2025-11-25',
  modern = '2026-07-28';

test('stdio launches only registered commands and requires a discovered tool, owner and explicit action', async (t) => {
  const m = createMcp({ example });
  t.after(() => m.close());

  const ask = (a, data) => m.handle(a, data, 'me');
  assert.equal((await ask('connect', { server: 'wrong', command: 'unknown' })).error, 'MCP_URL');
  assert.equal((await ask('connect', { command: 'unknown' })).error, 'MCP_URL');
  const { id, tools } = await ask('connect', { server: 'buma-local' });
  assert.deepEqual(
    tools.map((x) => x.name),
    ['local_time', 'count_text'],
  );
  const body = { id, tool: 'count_text', args: { text: 'Hello Malaysia' }, confirmed: true };
  assert.equal((await m.handle('call', body, 'other')).error, 'MCP_EXPIRED');
  assert.equal((await m.handle('disconnect', { id }, 'other')).error, 'MCP_EXPIRED');
  for (const bad of [
    { tool: 'other' },
    { confirmed: false },
    { args: [] },
    { args: {} },
    { args: { text: 4 } },
    { args: { text: 'x'.repeat(17000) } },
  ])
    assert.equal((await ask('call', { ...body, ...bad })).error, 'MCP_INPUT');
  assert.deepEqual(JSON.parse((await ask('call', body)).text), { words: 2, characters: 14 });
  assert.ok((await ask('disconnect', { id })).ok);
  assert.equal((await ask('call', body)).error, 'MCP_EXPIRED');
});
test('nonlocal HTTP, private addresses, self, credentials and query strings are rejected', async () => {
  const m = createMcp();
  for (const url of [
    'http://example.org/mcp',
    'http://127.0.0.1:9999/mcp',
    'https://10.0.0.1',
    'https://192.168.0.1',
    'https://169.254.169.254',
    'https://key@example.org',
    'https://example.org?token=hidden',
    'file:///tmp/test',
    'http://localhost:22',
    'http://[::ffff:127.0.0.1]:8192/',
  ]) {
    assert.equal((await m.handle('connect', { url }, 'owner', 9999)).error, 'MCP_URL', url);
  }
});
async function fixture(t, handler) {
  const calls = [];
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const msg = raw ? JSON.parse(raw) : {};
    calls.push({ msg, headers: req.headers, method: req.method });
    const json = (result) => {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ id: msg.id, jsonrpc: '2.0', result }));
    };
    handler(req, res, msg, json);
  });
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve),
  );
  const url = 'http://127.0.0.1:' + server.address().port + '/mcp';
  const m = createMcp({
    servers: { configured: { url, bearerEnv: 'MCP_TOKEN' } },
    env: { MCP_TOKEN: 'fixture-only' },
  });
  t.after(async () => {
    await m.close();
    server.closeAllConnections();
    server.close();
  });
  const ask = (a, body) => m.handle(a, body, 'user');
  return { calls, ask, url, m };
}
const schema = {
  type: 'object',
  properties: { q: { type: 'string', 'x-mcp-header': 'Scope' } },
  required: ['q'],
};
test('modern HTTP discovery, pagination, encoded headers and SSE results work without forwarding secrets', async (t) => {
  const { calls, ask } = await fixture(t, (req, res, msg, json) => {
    if (msg.method === 'server/discover')
      return json({ supportedVersions: [modern], capabilities: { tools: {} } });
    if (msg.method === 'tools/list')
      return json(
        msg.params.cursor
          ? { tools: [{ name: 'second', inputSchema: { type: 'object' } }] }
          : { tools: [{ name: 'search', inputSchema: schema }], nextCursor: '2' },
      );
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write(
      'event: message\r\ndata: {"jsonrpc":"2.0","method":"notifications/progress"}\r\n\r\n',
    );
    res.write(
      'data: ' +
        JSON.stringify({
          jsonrpc: '2.0',
          id: msg.id,
          result: { content: [{ type: 'text', text: 'Hi ✓' }] },
        }) +
        '\n\n',
    );
  });
  const config = await ask('servers', {});
  assert.ok(!JSON.stringify(config).includes('fixture-only'));
  const { id, tools } = await ask('connect', {
    server: 'configured',
    url: 'https://invalid.example',
  });
  assert.deepEqual(
    tools.map((t) => t.name),
    ['search', 'second'],
  );
  assert.equal(calls.length, 3);
  const reply = await ask('call', { id, tool: 'search', confirmed: true, args: { q: 'café' } });
  assert.equal(reply.text, 'Hi ✓');
  assert.equal(calls.length, 4);
  for (const { headers, msg } of calls) {
    assert.equal(headers.authorization, 'Bearer fixture-only');
    assert.equal(headers['mcp-method'], msg.method);
    assert.equal(headers['mcp-protocol-version'], modern);
    assert.equal(msg.params._meta['io.modelcontextprotocol/protocolVersion'], modern);
  }
  assert.equal(calls.at(-1).headers['mcp-name'], 'search');
  assert.equal(calls.at(-1).headers['mcp-param-scope'], '=?base64?Y2Fmw6k=?=');
});
test('older Streamable HTTP handshake, version, session id, structured output and disconnect', async (t) => {
  const { calls, ask, url } = await fixture(t, (req, res, msg, json) => {
    if (msg.method === 'server/discover') {
      res.writeHead(400);
      return res.end();
    }
    if (msg.method === 'initialize') {
      res.setHeader('mcp-session-id', 'my-session');
      return json({ capabilities: { tools: {} }, protocolVersion: legacy });
    }
    if (msg.method === 'tools/list')
      return json({ tools: [{ name: 'read', inputSchema: { type: 'object' } }] });
    if (msg.method === 'tools/call')
      return json({ content: [], structuredContent: { state: 'ready' } });
    res.writeHead(202);
    res.end();
  });
  const { id } = await ask('connect', { url });
  assert.ok(id);
  const reply = await ask('call', { id, tool: 'read', confirmed: true, args: {} });
  assert.deepEqual(JSON.parse(reply.text), { state: 'ready' });
  await ask('disconnect', { id });
  assert.deepEqual(
    calls.map((x) => x.msg.method || x.method),
    [
      'server/discover',
      'initialize',
      'notifications/initialized',
      'tools/list',
      'tools/call',
      'DELETE',
    ],
  );
  assert.equal(calls[4].headers['mcp-session-id'], 'my-session');
  assert.equal(calls[4].headers['mcp-protocol-version'], legacy);
});
test('HTTP redirects are rejected without forwarding bearer credentials', async (t) => {
  const { calls, ask, url } = await fixture(t, (req, res) => {
    res.writeHead(302, { location: '/redirect' });
    res.end();
  });
  const result = await ask('connect', { url, token: 'only-for-current-server' });
  assert.deepEqual(result, { error: 'MCP_ERROR' });
  assert.equal(calls.length, 1);
});
test('idle connections are released and cannot run another tool', async (t) => {
  const m = createMcp({ example, idleMs: 15 });
  t.after(() => m.close());
  const { id } = await m.handle('connect', { server: 'buma-local' }, 'owner');
  assert.ok(id);
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(
    (
      await m.handle(
        'call',
        { id, confirmed: true, tool: 'local_time', args: { timeZone: 'UTC' } },
        'owner',
      )
    ).error,
    'MCP_EXPIRED',
  );
});
