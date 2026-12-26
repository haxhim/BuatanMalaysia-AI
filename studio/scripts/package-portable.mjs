import { build } from "esbuild";
import { createHash } from "node:crypto";
import { zipSync, strToU8 } from "fflate";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { projectArchive } from "../server/project-archive.js";
import { templatesFor } from "../shared/templates.js";
import { prepareStarterDatabase } from "./export-database.mjs";
import "./build-local.mjs";

const output = path.resolve(process.argv[2] || "../BuatanMalaysia-AI.zip");
const files = {};
const publicPaths = (await readFile("../scripts/public-files.txt", "utf8"))
  .split(/\r?\n/).filter(name => name.startsWith("studio/")).map(name => name.slice(7));
const add = async (from, to = from) => {
  files["BuatanMalaysia-AI/" + to] = new Uint8Array(await readFile(from));
};
// The upstream WhatsApp wire dictionary includes a key-shaped string. Studio
// never uses that entry. Reserve its index and byte length in both the JS and
// WASM tables, without distributing the value or relaxing the release audit.
function redactWireEntry(data) {
  const bytes = Buffer.from(data);
  const marker = bytes.indexOf("ptt_oot_playback");
  const pos = bytes.indexOf("AIza", marker);
  if (marker >= 0 && pos > marker && pos < marker + 32 &&
      createHash("sha256").update(bytes.subarray(pos, pos + 39)).digest("hex") ===
        "7ab242f431236c83b2aeabba8d1ea0bb79619191ea1abacb68fdad4cf6a2c99f")
    bytes.write("unused-wire-dictionary-item".padEnd(39, "_"), pos);
  return bytes;
}
// The Baileys WASM runtime resolves both variants beside the local server.
for (const variant of ["simd", "nosimd"]) {
  const wasm = await readFile("node_modules/baileys-core/dist/wasm/" + variant + ".wasm");
  // Cargo embeds upstream build paths in panic messages. Remove only the
  // Cargo build prefix, preserving byte offsets and the host identity audit.
  const home = ["", "home", "runner"].join("/");
  const prefix = home + "/.cargo/";
  for (let i = wasm.indexOf(prefix); i !== -1; i = wasm.indexOf(prefix, i + home.length)) {
    wasm.write("/build/tools", i, home.length, "ascii");
  }
  if (!WebAssembly.validate(wasm)) throw new Error("Invalid packaged WebAssembly: " + variant);
  files["BuatanMalaysia-AI/scripts/wasm/" + variant + ".wasm"] = redactWireEntry(wasm);
}
await add("node_modules/baileys-core/THIRD_PARTY_LICENSES.md", "scripts/wasm/THIRD_PARTY_LICENSES.md");
await add("node_modules/@whiskeysockets/baileys/LICENSE", "scripts/wasm/BAILEYS-LICENSE");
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
    name === "local-server" ? redactWireEntry(result.outputFiles[0].contents) : result.outputFiles[0].contents;
}
await add("local-dist/index.html");
await add("scripts/mcp-example.mjs");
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
files["BuatanMalaysia-AI/README.md"] = strToU8(
  readme.replaceAll("studio/public/", "local-dist/").replaceAll("studio/docs/", "docs/"),
);
await add("../LICENSE", "LICENSE");
await add("release.json");
for (const name of ["buma-setup.html", "buma-shortcut.sh", "buma.icns", "buma.ico", "buma.png"])
  await add("scripts/" + name);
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
await add("docs/AUTOMATION.md");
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
// Preserve the Compose project names from the first public downloads so upgrades reuse their volumes.
const standaloneTemplates = [
  ["membership", "Ruang Reka", "5165e3e5-c39f-48ff-84bf-885119656bbd"],
  ["corporate", "Arus Rantau", "2ded195a-c8c3-4dd7-8f6e-365c1dc2c18b"],
  ["sales", "Larik Fieldbook", "f924283f-2c1c-4bb4-bea4-474db967a5ef"],
  ["shop", "Kedai Rona", "f7bb98b4-1523-434e-bd6c-291f3b3f6d38"],
  ["system", "Laras Studio", "laras-studio"],
];
const starters = templatesFor("ms");
const env = { loadAppKit: () => files["BuatanMalaysia-AI/local-dist/app-kit.zip"], prepareStarterDatabase };
for (const [template, name, id] of standaloneTemplates) {
  const starter = starters[template];
  const archive = await projectArchive(starter.files, {
    template, name, id, language: "ms", description: starter.description,
  }, { language: "ms", env });
  await writeFile("../templates/" + name.replaceAll(" ", "-") + ".zip", new Uint8Array(await archive.arrayBuffer()));
}
console.log(
  "Created " + output + " with " + Object.keys(files).length + " files.",
);
