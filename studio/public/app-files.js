// File rules used by the publisher, preview and downloadable host.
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
