// Imported only by the disposable Docker regression image. No live GitHub traffic.
import { readFile } from "node:fs/promises";

const repository = "haxhim/BuatanMalaysia-AI";
const latest = "https://api.github.com/repos/" + repository + "/releases/latest";
const releases = JSON.parse(await readFile(new URL("./releases.json", import.meta.url)));
const originalFetch = globalThis.fetch;

globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    return originalFetch(input, options);
  }
  let mode = "good";
  try {
    mode = (await readFile("/tmp/fixture-update-mode", "utf8")).trim();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const selected = mode === "broken" ? releases.broken : releases.good;
  const assetUrl = "https://github.com/" + repository + "/releases/download/v" + selected.version + "/BuatanMalaysia-AI.zip";
  if (url.href === latest) {
    return Response.json({
      tag_name: "v" + selected.version, draft: false, prerelease: false,
      html_url: "https://github.com/" + repository + "/releases/tag/v" + selected.version,
      assets: [{
        name: "BuatanMalaysia-AI.zip", browser_download_url: assetUrl,
        size: selected.size, digest: "sha256:" + (mode === "corrupt" ? "0".repeat(64) : selected.sha256),
      }],
    });
  }
  if (url.href === assetUrl) {
    const bytes = await readFile(new URL("./" + selected.file, import.meta.url));
    return new Response(bytes, {
      headers: { "content-type": "application/zip", "content-length": String(bytes.length) },
    });
  }
  throw Error("The isolated update fixture received an unexpected network request");
};
