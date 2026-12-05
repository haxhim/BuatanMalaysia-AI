import { crc32 } from "../shared/checksum.js";

export function annotatedPng(source, length, fill = 65) {
  const icon = Buffer.from(source);
  // Insert a valid tEXt chunk before the PNG end marker; preserve the original image.
  const content = Buffer.alloc(length - icon.length - 12, fill);
  Buffer.from("Notes\0").copy(content);
  const extra = Buffer.alloc(content.length + 12);
  extra.writeUInt32BE(content.length);
  extra.write("tEXt", 4);
  content.copy(extra, 8);
  extra.writeUInt32BE(crc32(extra.subarray(4, -4)), extra.length - 4);
  return Buffer.concat([icon.subarray(0, -12), extra, icon.subarray(-12)]);
}
