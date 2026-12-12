// Package the existing Studio mascot at native desktop icon sizes.
// Regenerate from studio/ with node scripts/build-launcher-icons.mjs.
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const source = sharp("public/brand/mascot-3d.png");
const png = (size) => source.clone().resize(size, size).png().toBuffer();
const sizes = [16, 32, 48, 64, 128, 256, 512, 1024];
const images = new Map(
  await Promise.all(sizes.map(async (size) => [size, await png(size)])),
);
await writeFile("scripts/buma.png", images.get(256));

// Modern Windows icon entries wrap a PNG of each size in one ICO directory.
const entries = sizes.filter((size) => size <= 256);
const directory = Buffer.alloc(6 + 16 * entries.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(entries.length, 4);
let offset = directory.length;
for (const [n, size] of entries.entries()) {
  const at = 6 + n * 16;
  directory[at] = directory[at + 1] = size % 256;
  directory.writeUInt16LE(1, at + 4);
  directory.writeUInt16LE(32, at + 6);
  directory.writeUInt32LE(images.get(size).length, at + 8);
  directory.writeUInt32LE(offset, at + 12);
  offset += images.get(size).length;
}
await writeFile(
  "scripts/buma.ico",
  Buffer.concat([directory, ...entries.map((s) => images.get(s))]),
);

// ICNS uses big-endian chunk lengths including the eight-byte type/size header.
function chunk(type, data) {
  const header = Buffer.alloc(8);
  header.write(type, 0, "ascii");
  header.writeUInt32BE(8 + data.length, 4);
  return Buffer.concat([header, data]);
}
const types = {
  icp4: 16,
  icp5: 32,
  icp6: 64,
  ic07: 128,
  ic08: 256,
  ic09: 512,
  ic10: 1024,
};
const icons = Object.entries(types).map(([type, size]) =>
  chunk(type, images.get(size)),
);
await writeFile("scripts/buma.icns", chunk("icns", Buffer.concat(icons)));
