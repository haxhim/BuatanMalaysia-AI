import { check } from "./core.js";

export async function boundedBytes(req, limit, largeMessage, emptyMessage) {
  check(
    Number(req.headers.get("content-length") || 0) <= limit,
    413,
    largeMessage,
  );
  check(req.body, 400, emptyMessage);
  const reader = req.body.getReader(),
    chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > limit) {
        await reader.cancel();
        check(false, 413, largeMessage);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  check(length > 0, 400, emptyMessage);
  const out = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}
