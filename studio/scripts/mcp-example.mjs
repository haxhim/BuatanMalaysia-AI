// A small, offline MCP server for testing the connection without credentials.
import { createInterface } from 'node:readline';
const tools = [
  {
    name: 'local_time',
    description: 'Show the current date and time in a time zone.',
    inputSchema: {
      type: 'object',
      properties: {
        timeZone: { type: 'string', title: 'Time zone', default: 'Asia/Kuala_Lumpur' },
      },
      required: ['timeZone'],
      additionalProperties: false,
    },
  },
  {
    name: 'count_text',
    description: 'Count words and characters without uploading your text.',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string', title: 'Text' } },
      required: ['text'],
      additionalProperties: false,
    },
  },
];
for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    continue;
  }
  if (msg.id === undefined) continue;
  const { id, method, params } = msg;
  let result;
  if (method === 'initialize')
    result = {
      protocolVersion: '2025-11-25',
      capabilities: { tools: {} },
      serverInfo: { name: 'buma-local', version: '1.0.0' },
    };
  if (method === 'tools/list') result = { tools };
  if (method === 'tools/call') {
    const { timeZone, text } = params.arguments;
    try {
      if (params.name === 'local_time' && typeof timeZone === 'string') {
        const value = new Intl.DateTimeFormat('en-MY', {
          timeZone,
          dateStyle: 'full',
          timeStyle: 'long',
        }).format(Date.now());
        result = { content: [{ type: 'text', text: value }] };
      }
      if (params.name === 'count_text' && typeof text === 'string') {
        const counts = {
          words: text.trim() ? text.trim().split(/\s+/u).length : 0,
          characters: Array.from(text).length,
        };
        result = {
          content: [{ type: 'text', text: JSON.stringify(counts) }],
          structuredContent: counts,
        };
      }
    } catch {
      result = { isError: true, content: [{ type: 'text', text: 'Check the time zone name.' }] };
    }
  }
  process.stdout.write(
    JSON.stringify({
      jsonrpc: '2.0',
      id,
      ...(result ? { result } : { error: { code: -32601, message: 'Method not found' } }),
    }) + '\n',
  );
}
