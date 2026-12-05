// File rules used by the publisher, preview and downloadable host.
// Paths are relative to the project. A directory index keeps its trailing slash
// so the browser can resolve links and assets relative to that directory.
export function pageRoute(file) {
  const path = file.replace(/^\//, "");
  if (path === "index.html" || path.endsWith("/index.html")) return path.slice(0, -"index.html".length);
  return path.replace(/\.html$/, "");
}

export function pageFile(files, pathname) {
  const path = pathname.replace(/^\//, "");
  if (/^\/|\/\/|\\|(?:^|\/)\.{1,2}(?:\/|$)|^(?:data|database)\//.test(path)) return null;
  if (!path || path.endsWith("/")) {
    const index = path + "index.html";
    if (Object.hasOwn(files, index)) return index;
    const flat = path.slice(0, -1) + ".html";
    return path && Object.hasOwn(files, flat) ? flat : null;
  }
  if (path.endsWith(".html") && Object.hasOwn(files, path)) return path;
  if (Object.hasOwn(files, path + ".html")) return path + ".html";
  if (path === "data" || path === "database") return null;
  const index = path + "/index.html";
  return Object.hasOwn(files, index) ? index : null;
}

export const artworkPattern = String.raw`/art/(?:(?:(?:membership|corporate|shop|sales)|(?:member-shop|corporate-sales)/[a-z0-9][a-z0-9-]{0,63})\.webp|fonts/(?:barlow-condensed-700|baskervville-400(?:-italic)?|dm-sans-variable)\.woff2)`;
export const isArtworkPath = (name) =>
  new RegExp("^" + artworkPattern + "$").test(name);
export function artworkIn(files) {
  const text = Object.entries(files)
    .filter(([name]) => !/\.(?:md|sql)$/i.test(name))
    .map(([, contents]) => contents)
    .join("\n");
  return [...new Set(text.match(new RegExp(artworkPattern, "g")) || [])];
}
export function visibleSource(files) {
  return Object.fromEntries(
    Object.entries(files).filter(
      ([path]) =>
        !path.startsWith("data/") &&
        !path.startsWith("database/") &&
        !/\.(?:md|sql)$/i.test(path),
    ),
  );
}
