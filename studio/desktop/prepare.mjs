// Prepare a self-contained desktop runtime from our verified payload and
// the official Node 24 distribution on the build machine. No first-run download.
import {
  readFile,
  rm,
  copyFile,
  chmod,
  realpath,
  writeFile,
} from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractStudioRelease } from "../scripts/studio-updates.mjs";

const folder = path.dirname(fileURLToPath(import.meta.url));
const runtime = path.join(folder, "runtime");
const version = JSON.parse(
  await readFile(path.join(folder, "../release.json"), "utf8"),
).version;
const bytes = await readFile(path.join(folder, "Buma-Studio.runtime"));
const digest = createHash("sha256").update(bytes).digest("hex");
if (
  process.env.BUMA_RUNTIME_SHA256 &&
  digest !== process.env.BUMA_RUNTIME_SHA256
)
  throw new Error("Studio update payload checksum mismatch");
if (process.versions.node.split(".")[0] !== "24")
  throw new Error("Use the official Node.js 24 binary for desktop packaging.");
const node = await realpath(process.env.BUMA_BUILD_NODE || process.execPath);
const target = process.env.BUMA_BUILD_ARCH || process.arch;
if (process.platform === "darwin") {
  const { execFileSync } = await import("node:child_process");
  const arch = execFileSync("/usr/bin/lipo", ["-archs", node], {
    encoding: "utf8",
  }).trim();
  if (arch !== (target === "x64" ? "x86_64" : "arm64"))
    throw new Error("Mismatched Mac runtime");
}
const bin = path.dirname(node);
let license;
for (const name of ["LICENSE", "../LICENSE", "LICENSE.txt"]) {
  const text = await readFile(path.join(bin, name), "utf8").catch(() => "");
  if (text.includes("Node.js")) {
    license = text;
    break;
  }
}
if (!license) {
  // Some CI archives omit the license alongside the Windows binary.
  const response = await fetch(
    "https://raw.githubusercontent.com/nodejs/node/v" +
      process.versions.node +
      "/LICENSE",
    {
      signal: AbortSignal.timeout(30000),
      redirect: "error",
    },
  );
  if (!response.ok) throw Error("Missing Node.js license");
  license = await response.text();
  if (!license.includes("Node.js")) throw Error("Missing Node.js license");
}
await rm(runtime, { recursive: true, force: true });
await extractStudioRelease(bytes, runtime, version);
const dest = path.join(
  runtime,
  process.platform === "win32" ? "node.exe" : "node",
);
await copyFile(node, dest);
await chmod(dest, 0o755);
await writeFile(path.join(runtime, "NODE-LICENSE.txt"), license);
console.log("Prepared Studio", version, process.platform, target, digest);
