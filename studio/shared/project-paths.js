export const maxAssetBytes = 4 * 1024 * 1024;
export const assetMimeTypes = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
};
export const assetType = (path) => {
  const ext = path.split(".").pop().toLowerCase();
  return Object.hasOwn(assetMimeTypes, ext) ? assetMimeTypes[ext] : "";
};
export const assetReference = /^asset:[a-f0-9]{64}$/;
export function validProjectPath(path) {
  if (typeof path !== "string" || path.length > 180) return false;
  const parts = path.split("/");
  return (
    parts.length <= 6 &&
    parts.slice(0, -1).every((part) => /^[a-zA-Z0-9][\w-]{0,55}$/.test(part)) &&
    /^[a-zA-Z0-9][\w .-]{0,100}\.[a-zA-Z0-9]+$/.test(parts.at(-1)) &&
    (/\.(html|css|js|json|txt|md|sql)$/.test(path) || !!assetType(path)) &&
    (!path.startsWith("data/") || path.endsWith(".json")) &&
    (!path.startsWith("database/") || /\.(json|md|sql)$/.test(path)) &&
    (!path.endsWith(".sql") || path.startsWith("database/"))
  );
}
