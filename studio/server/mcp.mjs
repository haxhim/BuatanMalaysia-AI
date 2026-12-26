import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import {
  endpoint,
  remote,
  stdio,
  requireMcp as check,
  validObject as record,
} from './mcp-transport.mjs';

const modern = '2026-07-28',
  legacy = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const info = { name: 'buma-mcp-client', version: '1.0.0' };
const meta = {
  'io.modelcontextprotocol/protocolVersion': modern,
  'io.modelcontextprotocol/clientInfo': info,
  'io.modelcontextprotocol/clientCapabilities': {},
};
const safeName = (s) => typeof s === 'string' && /^[a-zA-Z0-9._-]{1,128}$/.test(s);
const headerValue = (value) => {
  const s = String(value);
  return /^[\x20-\x7e]+$/.test(s) && s === s.trim() && !s.startsWith('=?base64?')
    ? s
    : '=?base64?' + Buffer.from(s).toString('base64') + '?=';
};
function mirroredHeaders(schema) {
  const fields = new Map();
  function visit(node, path, depth) {
    check(depth < 32);
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
      if (key === 'x-mcp-header') {
        check(
          path?.length &&
            typeof value === 'string' &&
            /^[a-z0-9_!#$%&'*+.^|~-]{1,80}$/i.test(value) &&
            ['string', 'integer', 'boolean'].includes(node.type) &&
            !fields.has(value.toLowerCase()),
        );
        fields.set(value.toLowerCase(), { path, type: node.type });
      } else if (key === 'properties' && path && record(value)) {
        for (const [name, child] of Object.entries(value)) visit(child, [...path, name], depth + 1);
      } else visit(value, null, depth + 1);
    }
  }
  visit(schema, [], 0);
  return (args) => {
    const headers = {};
    for (const [name, { path, type }] of fields) {
      let val = args;
      for (const key of path) val = record(val) && Object.hasOwn(val, key) ? val[key] : undefined;
      if (val === undefined) continue;
      check(type === 'integer' ? Number.isSafeInteger(val) : typeof val === type, 'MCP_INPUT');
      headers['mcp-param-' + name] = headerValue(val);
    }
    return headers;
  };
}
function verify(args, schema) {
  check(record(args) && Buffer.byteLength(JSON.stringify(args)) <= 16384, 'MCP_INPUT');
  for (const name of schema.required || []) check(Object.hasOwn(args, name), 'MCP_INPUT');
  for (const [k, v] of Object.entries(args)) {
    const def = Object.hasOwn(schema.properties || {}, k) ? schema.properties[k] : null;
    if (!def) {
      check(schema.additionalProperties !== false, 'MCP_INPUT');
      continue;
    }
    const type = def.type;
    if (Array.isArray(def.enum))
      check(
        def.enum.some((item) => JSON.stringify(item) === JSON.stringify(v)),
        'MCP_INPUT',
      );
    if (typeof type === 'string')
      check(
        type === 'integer'
          ? Number.isSafeInteger(v)
          : type === 'object'
            ? record(v)
            : type === 'array'
              ? Array.isArray(v)
              : type === 'null'
                ? v === null
                : typeof v === type,
        'MCP_INPUT',
      );
  }
}
async function discover(transport, http) {
  let id = 0,
    current = true;
  const send = (method, params = {}, headers = {}) =>
    transport.send(
      {
        jsonrpc: '2.0',
        id: ++id,
        method,
        params: current ? { ...params, _meta: meta } : params,
      },
      current ? { 'mcp-method': method, 'mcp-protocol-version': modern, ...headers } : {},
    );
  async function rpc(method, params, headers) {
    const reply = await send(method, params, headers);
    check(
      reply?.jsonrpc === '2.0' &&
        reply.id === id &&
        !reply.method &&
        !reply.error &&
        record(reply.result),
    );
    return reply.result;
  }
  const probe = await send('server/discover');
  if (probe?.result) {
    check(
      probe.id === id &&
        probe.jsonrpc === '2.0' &&
        probe.result.supportedVersions?.includes(modern),
      'MCP_VERSION',
    );
  } else {
    check(probe?.error?.code !== -32022, 'MCP_VERSION');
    current = false;
    const init = await rpc('initialize', {
      protocolVersion: legacy[0],
      clientInfo: info,
      capabilities: {},
    });
    check(legacy.includes(init.protocolVersion) && record(init.capabilities?.tools), 'MCP_VERSION');
    await transport.send({ jsonrpc: '2.0', method: 'notifications/initialized' });
  }
  const tools = new Map();
  let cursor,
    bytes = 0;
  for (let page = 0; page < 8; page++) {
    const list = await rpc('tools/list', cursor ? { cursor } : {});
    check(Array.isArray(list.tools));
    for (const tool of list.tools) {
      if (!safeName(tool?.name) || !record(tool.inputSchema) || tools.has(tool.name)) continue;
      const schema = tool.inputSchema;
      if (
        schema.required !== undefined &&
        (!Array.isArray(schema.required) || schema.required.some((k) => typeof k !== 'string'))
      )
        continue;
      if (schema.properties !== undefined && !record(schema.properties)) continue;
      const item = {
        name: tool.name,
        description: typeof tool.description === 'string' ? tool.description.slice(0, 750) : '',
        schema,
      };
      let mirror;
      try {
        if (current && http) mirror = mirroredHeaders(schema);
      } catch {
        continue;
      }
      bytes += Buffer.byteLength(JSON.stringify(item));
      check(bytes < 650000 && tools.size < 300, 'MCP_SIZE');
      tools.set(item.name, { item, mirror });
    }
    if (!list.nextCursor) break;
    check(
      typeof list.nextCursor === 'string' && list.nextCursor.length < 4096 && page < 7,
      'MCP_SIZE',
    );
    cursor = list.nextCursor;
  }
  return {
    list: [...tools.values()].map((tool) => tool.item),
    async call(name, args) {
      const tool = tools.get(name);
      check(tool, 'MCP_INPUT');
      verify(args, tool.item.schema);
      const headers = current && http ? { 'mcp-name': name, ...tool.mirror(args) } : {};
      const result = await rpc('tools/call', { name, arguments: args }, headers);
      const parts = Array.isArray(result.content)
        ? result.content
            .filter((c) => c?.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
        : [];
      const text =
        parts.join('\n') ||
        (record(result.structuredContent) ? JSON.stringify(result.structuredContent, null, 2) : '');
      return {
        text: text.slice(0, 24000),
        truncated: text.length > 24000,
        failed: !!result.isError,
      };
    },
  };
}

export function loadMcpServers(path) {
  if (!existsSync(path)) return {};
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8'));
    if (record(raw?.mcpServers)) return raw.mcpServers;
  } catch {}
  console.warn('Ignoring an invalid MCP configuration.');
  return {};
}

// Connections are capabilities held only by the initiating tab, also checked
// against its current host session. Disconnect idle transports and clear on pause.
export function createMcp({
  servers = {},
  example,
  env = process.env,
  dockerHost = false,
  idleMs = 10 * 60 * 1000,
} = {}) {
  const active = new Map();
  const registered = new Map(
    Object.entries(servers).filter(
      ([name, c]) => safeName(name) && record(c) && !!c.url !== !!c.command,
    ),
  );
  if (example) registered.set('buma-local', { command: process.execPath, args: [example] });
  const list = () => [...registered].map(([id, c]) => ({ id, type: c.url ? 'http' : 'stdio' }));
  function drop(id) {
    const slot = active.get(id);
    if (!slot) return;
    active.delete(id);
    clearTimeout(slot.timer);
    return slot.transport?.close();
  }
  const close = (owner) =>
    Promise.allSettled(
      [...active].filter(([, s]) => !owner || s.owner === owner).map(([id]) => drop(id)),
    );
  const touch = (id, slot, ms) => {
    clearTimeout(slot.timer);
    slot.timer = setTimeout(() => drop(id), ms);
    slot.timer.unref();
  };
  async function run(action, data, owner, port) {
    check(owner && record(data));
    if (action === 'servers') return { servers: list() };
    if (action === 'connect') {
      check(
        active.size < 24 && [...active.values()].filter((s) => s.owner === owner).length < 5,
        'MCP_BUSY',
      );
      const id = randomUUID();
      const slot = { owner };
      active.set(id, slot);
      touch(id, slot, 45000);
      try {
        let cfg;
        if (data.server) {
          check(registered.has(data.server), 'MCP_URL');
          cfg = registered.get(data.server);
          if (cfg.bearerEnv) {
            check(typeof cfg.bearerEnv === 'string' && env[cfg.bearerEnv], 'MCP_AUTH');
            cfg = { ...cfg, token: env[cfg.bearerEnv] };
          }
        } else {
          const { url } = endpoint(data.url);
          cfg = { url: url.href, token: data.token };
        }
        const transport = cfg.url ? await remote(cfg, port, dockerHost) : stdio(cfg, env);
        if (!active.has(id)) {
          await transport.close();
          check(false, 'MCP_EXPIRED');
        }
        slot.transport = transport;
        const client = await discover(transport, !!cfg.url);
        check(active.has(id), 'MCP_EXPIRED');
        slot.call = client.call;
        touch(id, slot, idleMs);
        return { id, tools: client.list };
      } catch (error) {
        await drop(id);
        throw error;
      }
    }
    const id = data.id,
      slot = active.get(id);
    check(slot && slot.owner === owner, 'MCP_EXPIRED');
    if (action === 'disconnect') {
      await drop(id);
      return { ok: true };
    }
    check(action === 'call' && data.confirmed === true && safeName(data.tool), 'MCP_INPUT');
    check(!slot.busy, 'MCP_BUSY');
    slot.busy = true;
    try {
      touch(id, slot, 30000);
      const response = await slot.call(data.tool, data.args);
      check(active.has(id), 'MCP_EXPIRED');
      return response;
    } catch (e) {
      // An ambiguous result must never trigger an automatic retry.
      if (e.code !== 'MCP_INPUT') await drop(id);
      throw e;
    } finally {
      slot.busy = false;
      if (active.has(id)) touch(id, slot, idleMs);
    }
  }
  return {
    close,
    async handle(action, data, owner, port) {
      try {
        return await run(action, data, owner, port);
      } catch (err) {
        return {
          error: [
            'MCP_SIZE',
            'MCP_INPUT',
            'MCP_BUSY',
            'MCP_VERSION',
            'MCP_URL',
            'MCP_AUTH',
            'MCP_EXPIRED',
          ].includes(err?.code)
            ? err.code
            : 'MCP_ERROR',
        };
      }
    },
  };
}
