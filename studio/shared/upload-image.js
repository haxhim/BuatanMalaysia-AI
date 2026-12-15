// Parse passive raster containers without decoding pixel data on the server.
import { crc32 } from "./checksum.js";
import { maxAssetBytes } from "./project-paths.js";
export const uploadImageBytes = maxAssetBytes;
export const projectMediaBytes = 12 * 1024 * 1024;
const maxPixels = 64_000_000;
const extensions = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
export const uploadExtension = (mime) =>
  Object.hasOwn(extensions, mime) ? extensions[mime] : "";
const ascii = (data, offset, length) =>
  String.fromCharCode(...data.subarray(offset, offset + length));
const be16 = (data, i) => data[i] * 256 + data[i + 1];
const le16 = (data, i) => data[i] + data[i + 1] * 256;
const le24 = (data, i) => le16(data, i) + data[i + 2] * 65536;
const canvas = (width, height) =>
  width > 0 && height > 0 && width * height <= maxPixels;

function png(data, view) {
  if (
    data.length < 57 ||
    ![137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => data[i] === b) ||
    view.getUint32(8) !== 13 ||
    ascii(data, 12, 4) !== "IHDR" ||
    !canvas(view.getUint32(16), view.getUint32(20))
  )
    return false;
  const allowedDepths = {
    0: [1, 2, 4, 8, 16],
    2: [8, 16],
    3: [1, 2, 4, 8],
    4: [8, 16],
    6: [8, 16],
  };
  if (
    !allowedDepths[data[25]]?.includes(data[24]) ||
    data[26] ||
    data[27] ||
    data[28] > 1
  )
    return false;
  let payload = 0;
  for (let i = 8; i + 12 <= data.length; ) {
    const size = view.getUint32(i),
      type = ascii(data, i + 4, 4),
      end = i + size + 12;
    if (
      end > data.length ||
      (type === "IHDR" && i !== 8) ||
      crc32(data.subarray(i + 4, end - 4)) !== view.getUint32(end - 4)
    )
      return false;
    if (type === "IDAT") payload += size;
    if (type === "IEND")
      return size === 0 && payload > 0 && end === data.length;
    i = end;
  }
  return false;
}

function jpeg(data) {
  if (data.length < 16 || data[0] !== 0xff || data[1] !== 0xd8) return false;
  let hasFrame = false,
    hasScan = false;
  for (let i = 2; i < data.length; ) {
    if (data[i++] !== 0xff) return false;
    while (data[i] === 0xff) i++;
    const tag = data[i++];
    if (tag === 0xd9) return hasScan && i === data.length;
    if (tag === 1) continue;
    if (
      tag === 0 ||
      tag === 0xd8 ||
      (tag >= 0xd0 && tag <= 0xd7) ||
      i + 2 > data.length
    )
      return false;
    const size = be16(data, i);
    if (size < 2 || i + size > data.length) return false;
    if (tag >= 0xc0 && tag <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(tag)) {
      if (
        size < 11 ||
        !data[i + 7] ||
        size !== 8 + 3 * data[i + 7] ||
        !canvas(be16(data, i + 5), be16(data, i + 3))
      )
        return false;
      hasFrame = true;
    }
    if (tag === 0xda) {
      if (!hasFrame || size < 8 || !data[i + 2] || size !== 6 + 2 * data[i + 2])
        return false;
      i += size;
      const start = i;
      // A scan can contain stuffed 0xFF bytes and restart markers. Other markers
      // begin the next segment, including a second scan in a progressive JPEG.
      while (i + 1 < data.length) {
        if (data[i] !== 0xff) {
          i++;
          continue;
        }
        const next = data[i + 1];
        if (next === 0xff) {
          i++;
          continue;
        }
        if (next === 0 || (next >= 0xd0 && next <= 0xd7)) {
          i += 2;
          continue;
        }
        break;
      }
      if (i === start) return false;
      hasScan = true;
      continue;
    }
    i += size;
  }
  return false;
}

function webp(data, view) {
  if (
    data.length < 26 ||
    ascii(data, 0, 4) !== "RIFF" ||
    ascii(data, 8, 4) !== "WEBP" ||
    view.getUint32(4, true) + 8 !== data.length
  )
    return false;
  let hasFrame = false,
    extended = false;
  for (let i = 12; i < data.length; ) {
    if (i + 8 > data.length) return false;
    const tag = ascii(data, i, 4),
      size = view.getUint32(i + 4, true),
      p = i + 8,
      end = p + size + (size & 1);
    if (end > data.length) return false;
    if (tag === "VP8X") {
      if (
        i !== 12 ||
        size !== 10 ||
        !canvas(le24(data, p + 4) + 1, le24(data, p + 7) + 1)
      )
        return false;
      extended = true;
    } else if (tag === "VP8L") {
      if (size < 6 || data[p] !== 0x2f) return false;
      const bits = view.getUint32(p + 1, true);
      if (
        bits >>> 29 !== 0 ||
        !canvas((bits & 16383) + 1, ((bits >>> 14) & 16383) + 1)
      )
        return false;
      hasFrame = true;
    } else if (tag === "VP8 ") {
      if (
        size < 11 ||
        data[p] & 1 ||
        data[p + 3] !== 0x9d ||
        data[p + 4] !== 1 ||
        data[p + 5] !== 0x2a ||
        !canvas(le16(data, p + 6) & 16383, le16(data, p + 8) & 16383)
      )
        return false;
      hasFrame = true;
    } else if (tag === "ANMF") {
      if (
        !extended ||
        size < 25 ||
        !canvas(le24(data, p + 6) + 1, le24(data, p + 9) + 1) ||
        !["VP8 ", "VP8L", "ALPH"].includes(ascii(data, p + 16, 4))
      )
        return false;
      hasFrame = true;
    }
    i = end;
  }
  return hasFrame;
}

function gif(data) {
  if (
    data.length < 15 ||
    !["GIF87a", "GIF89a"].includes(ascii(data, 0, 6)) ||
    !canvas(le16(data, 6), le16(data, 8))
  )
    return false;
  const colorTable = (bits) => (bits & 128 ? 3 * (1 << ((bits & 7) + 1)) : 0);
  let i = 13 + colorTable(data[10]),
    frames = 0;
  function blocks() {
    let contents = 0;
    while (i < data.length) {
      const n = data[i++];
      if (n === 0) return contents;
      i += n;
      contents += n;
    }
    return -1;
  }
  while (i < data.length) {
    const type = data[i++];
    if (type === 0x3b) return frames > 0 && i === data.length;
    if (type === 0x21) {
      if (i >= data.length) return false;
      i++;
      if (blocks() < 0) return false;
      continue;
    }
    if (
      type !== 0x2c ||
      i + 10 > data.length ||
      !canvas(le16(data, i + 4), le16(data, i + 6))
    )
      return false;
    i += 9 + colorTable(data[i + 8]);
    const codeSize = data[i++];
    if (!(codeSize >= 2 && codeSize <= 8) || blocks() < 1) return false;
    frames++;
  }
  return false;
}
export function validUploadImage(bytes, mime) {
  return bytes?.length <= uploadImageBytes && validRaster(bytes, mime);
}
// Image providers can return larger files than the editor's upload limit.
// Validate the container and pixel count independently of the transport cap.
export function validRaster(bytes, mime) {
  if (
    !(bytes instanceof Uint8Array) ||
    !bytes.length ||
    bytes.length > projectMediaBytes ||
    !uploadExtension(mime)
  )
    return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (mime === "image/png") return png(bytes, view);
  if (mime === "image/jpeg") return jpeg(bytes);
  if (mime === "image/webp") return webp(bytes, view);
  return gif(bytes);
}
