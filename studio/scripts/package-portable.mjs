import { build } from "esbuild";
import { zipSync, strToU8 } from "fflate";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import "./build-local.mjs";

const output = path.resolve(process.argv[2] || "../BuatanMalaysia-AI.zip");
const files = {};
const publicPaths = (await readFile("../scripts/public-files.txt", "utf8"))
  .split(/\r?\n/).filter(name => name.startsWith("studio/")).map(name => name.slice(7));
const add = async (from, to = from) => {
  files["BuatanMalaysia-AI/" + to] = new Uint8Array(await readFile(from));
};
for (const name of ["local-server", "studio-launcher", "admin-invite", "system-code"]) {
  const result = await build({
    entryPoints: ["scripts/" + name + ".mjs"],
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node24",
    write: false,
    banner: {
      js: 'import {createRequire as studioCreateRequire} from "node:module"; const require=studioCreateRequire(import.meta.url);',
    },
  });
  files["BuatanMalaysia-AI/scripts/" + name + ".mjs"] =
    result.outputFiles[0].contents;
}
await add("local-dist/index.html");
for (const name of await readdir("local-dist/assets"))
  if (name === "studio.js" || name === "studio.css" || name.endsWith(".woff2"))
    await add("local-dist/assets/" + name);
for (const name of publicPaths) {
  if (name.startsWith("public/")) await add(name, "local-dist/" + name.slice(7));
  if (name.startsWith("drizzle/") && name.endsWith(".sql")) await add(name);
  if (name.startsWith("docs/screenshots/")) await add(name);
}
await add(".env.example");
const readme = await readFile("../README.md", "utf8");
files["BuatanMalaysia-AI/README.md"] = strToU8(readme.replaceAll("studio/public/", "local-dist/"));
await add("../LICENSE", "LICENSE");
await add("release.json");
await add("docker/AGENTS.md", "AGENTS.md");
await add("../compose.yaml", "compose.yaml");
for (const name of ["install.sh", "install.cmd", "install.ps1"]) {
  const bytes = await readFile("../" + name);
  files["BuatanMalaysia-AI/" + name] = name === "install.sh"
    ? [bytes, { os: 3, attrs: 0o100755 * 65536 }]
    : bytes;
}
await add("docker/studio.Dockerfile", "Dockerfile");
await add("docker/portable.dockerignore", ".dockerignore");
await add("docs/VERIFICATION.md");
files["BuatanMalaysia-AI/package.json"] = strToU8(
  JSON.stringify(
    {
      name: "buatanmalaysia-ai-portable",
      license: "MIT",
      private: true,
      type: "module",
      engines: { node: ">=24" },
      scripts: {
        start: "node --env-file-if-exists=.env scripts/studio-launcher.mjs",
        "system:code": "node --env-file-if-exists=.env scripts/system-code.mjs",
        "admin:invite":
          "node --env-file-if-exists=.env scripts/admin-invite.mjs",
      },
    },
    null,
    2,
  ) + "\n",
);
await writeFile(output, zipSync(files, { level: 6 }));
console.log(
  "Created " + output + " with " + Object.keys(files).length + " files.",
);
