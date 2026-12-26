import { spawn } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { request as http } from 'node:http';
import { request as https } from 'node:https';
import { BlockList, isIP } from 'node:net';

const limit = 1024 * 1024;
const blocked = new BlockList();
for (const [network, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 3],
])
  blocked.addSubnet(network, bits);
export const validObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export function requireMcp(ok, code = 'MCP_ERROR') {
  if (!ok) throw Object.assign(new Error(code), { code });
}
export function endpoint(raw) {
  requireMcp(typeof raw === 'string' && raw.length <= 1024 && /^https?:\/\//i.test(raw), 'MCP_URL');
  const url = new URL(raw);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  requireMcp(
    !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      (local
        ? Number(url.port) >= 1024
        : url.protocol === 'https:' && !url.port && !url.hostname.startsWith('[')),
    'MCP_URL',
  );
  return { url, local };
}

// Pin DNS for the lifetime of the connection. Localhost is an explicit user choice.
// Never use ambient proxy settings, follow redirects or try a second destination.
async function addressFor(url, local) {
  if (local) return url.hostname === '[::1]' ? '::1' : '127.0.0.1';
  const { address } = await lookup(url.hostname, { family: 4 });
  requireMcp(isIP(address) === 4 && !blocked.check(address), 'MCP_URL');
  return address;
}
async function parseReply(res, id) {
  let bytes = 0,
    buffer = '';
  const sse = res.headers['content-type']?.toLowerCase().startsWith('text/event-stream');
  res.setEncoding('utf8');
  for await (const part of res) {
    bytes += Buffer.byteLength(part);
    requireMcp(bytes <= limit, 'MCP_SIZE');
    buffer += part;
    if (!sse) continue;
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop();
    for (const entry of frames) {
      const lines = entry
        .split(/\r?\n/)
        .filter((s) => s.startsWith('data:'))
        .map((s) => s.slice(5));
      if (!lines.join('').trim()) continue;
      const reply = JSON.parse(lines.join('\n'));
      if (reply.id === id && !reply.method) return reply;
    }
  }
  return JSON.parse(buffer);
}

export async function remote(config, ownPort, dockerHost = false) {
  const { url, local } = endpoint(config.url);
  requireMcp(!local || Number(url.port) !== ownPort, 'MCP_URL');
  const token = config.token || '';
  requireMcp(typeof token === 'string' && /^[!-~]{0,4096}$/.test(token), 'MCP_AUTH');
  const bridge = dockerHost && local && url.hostname !== '[::1]';
  const host = url.host;
  // In Docker, loopback otherwise targets the app container, not the user's Mac or PC.
  const address = bridge
    ? (await lookup('host.docker.internal', { family: 4 })).address
    : await addressFor(url, local);
  if (bridge) url.hostname = 'host.docker.internal';
  const headers = {
    host,
    accept: 'application/json, text/event-stream',
    'content-type': 'application/json',
  };
  if (token) headers.authorization = 'Bearer ' + token;
  let pending,
    closed = false;
  function send(message, extra = {}, timeout = 15000) {
    const method = message ? 'POST' : 'DELETE';
    const data = message ? JSON.stringify(message) : '';
    const options = {
      method,
      headers: { ...headers, ...extra, 'content-length': Buffer.byteLength(data) },
      agent: false,
      family: isIP(address),
      autoSelectFamily: false,
      lookup: (_host, _options, done) => done(null, address, isIP(address)),
      signal: AbortSignal.timeout(timeout),
    };
    return new Promise((resolve, reject) => {
      const req = (url.protocol === 'https:' ? https : http)(url, options, (res) => {
        (async () => {
          try {
            if (!message) return;
            const status = res.statusCode;
            if (status === 401 || status === 403) requireMcp(false, 'MCP_AUTH');
            const probe = message.method === 'server/discover';
            if (probe && [400, 404, 405, 406, 415, 422].includes(status)) {
              const msg = await parseReply(res, message.id).catch(() => null);
              if (msg?.error?.code === -32022) requireMcp(false, 'MCP_VERSION');
              return null;
            }
            requireMcp(status >= 200 && status < 300);
            if (message.id === undefined) return;
            const result = await parseReply(res, message.id);
            if (message.method === 'initialize') {
              const sid = res.headers['mcp-session-id'];
              if (sid) {
                requireMcp(/^[!-~]{1,1024}$/.test(sid));
                headers['mcp-session-id'] = sid;
              }
              if (/^\d{4}-\d\d-\d\d$/.test(result?.result?.protocolVersion))
                headers['mcp-protocol-version'] = result.result.protocolVersion;
            }
            return result;
          } finally {
            res.destroy();
          }
        })().then(resolve, reject);
      });
      pending = req;
      req.once('error', reject);
      req.end(data);
    });
  }
  return {
    send,
    async close() {
      if (closed) return;
      closed = true;
      pending?.destroy();
      if (headers['mcp-session-id']) await send(null, {}, 1800).catch(() => {});
    },
  };
}

// The host selects executables in data/mcp.json. Browser requests can only select
// a registered name. The child never inherits the host's entire environment.
export function stdio(config, env) {
  const { command, args = [], env: pass = [] } = config;
  requireMcp(
    typeof command === 'string' &&
      command.trim() &&
      Array.isArray(args) &&
      args.every((s) => typeof s === 'string') &&
      Array.isArray(pass) &&
      pass.every((k) => typeof k === 'string' && /^[a-z_][\w]*$/i.test(k)),
  );
  const keys = [
    'PATH',
    'HOME',
    'USERPROFILE',
    'TEMP',
    'TMP',
    'TMPDIR',
    'SystemRoot',
    'WINDIR',
    'LANG',
    ...pass,
  ];
  const child = spawn(command, args, {
    shell: false,
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'ignore'],
    env: Object.fromEntries(keys.filter((k) => env[k] != null).map((k) => [k, env[k]])),
  });
  let closed = false,
    buffer = '',
    current;
  function close() {
    if (closed) return;
    closed = true;
    current?.reject(new Error('MCP closed'));
    child.stdin.destroy();
    child.stdout.destroy();
    if (child.pid && child.exitCode === null) {
      child.kill();
      setTimeout(() => {
        if (child.exitCode === null && !child.signalCode) child.kill('SIGKILL');
      }, 800).unref();
    }
  }
  child.once('error', close);
  child.once('exit', close);
  child.stdin.on('error', close);
  child.stdout.on('error', close);
  const write = (message) => child.stdin.write(JSON.stringify(message) + '\n');
  child.stdout.setEncoding('utf8').on('data', (chunk) => {
    buffer += chunk;
    if (Buffer.byteLength(buffer) > limit) return close();
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      let reply;
      try {
        reply = JSON.parse(line);
      } catch {
        return close();
      }
      if (reply?.jsonrpc !== '2.0') return close();
      if (reply.method) {
        if (reply.id !== undefined)
          write({
            jsonrpc: '2.0',
            id: reply.id,
            ...(reply.method === 'ping'
              ? { result: {} }
              : { error: { code: -32601, message: 'Unsupported' } }),
          });
      } else if (current && reply.id === current.id) current.resolve(reply);
    }
  });
  return {
    close,
    async send(message) {
      requireMcp(!closed);
      if (message.id === undefined) {
        write(message);
        return;
      }
      let timer;
      try {
        return await new Promise((resolve, reject) => {
          current = { id: message.id, resolve, reject };
          const probe = message.method === 'server/discover';
          timer = setTimeout(() => (probe ? resolve(null) : close()), probe ? 2200 : 15000);
          write(message);
        });
      } finally {
        clearTimeout(timer);
        current = undefined;
      }
    },
  };
}
