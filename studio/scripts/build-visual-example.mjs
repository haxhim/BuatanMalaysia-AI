import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { dbOps } from "../server/core.js";
import { localDatabase } from "../server/local-db.mjs";
import { projectArchive } from "../server/project-archive.js";
import { storeAsset } from "../server/project-media.js";
import { prepareStarterDatabase } from "./export-database.mjs";
import { schemaAuthoringGuide } from "../shared/schema-authoring.js";
import { schemaPath } from "../shared/project-schema.js";

export async function buildVisualExample(kit) {
  const scratch = await mkdtemp(path.join(tmpdir(), "studio-visual-example-"));
  const state = localDatabase(scratch);
  try {
    const files = {};
    const db = dbOps(state.DB);
    for (const file of [
      "index.html",
      "styles.css",
      "pages/daftar.html",
      "kelas.js",
      "README.md",
    ])
      files[file] = await readFile(
        path.join("examples/merlimau", file),
        "utf8",
      );
    files[schemaPath] =
      JSON.stringify({ version: 1, tables: {} }, null, 2) + "\n";
    files["AGENTS.md"] =
      files["README.md"].split("## Gambar contoh")[0].trim() +
      "\n\n" +
      schemaAuthoringGuide("ms") +
      "\n";
    const image = "images/kelas-merlimau.webp";
    files[image] = await storeAsset(
      db,
      await readFile(path.join("examples/merlimau", image)),
    );
    const archive = await projectArchive(
      files,
      {
        id: "kelas-mengaji-merlimau",
        name: "Kelas Mengaji Merlimau",
        template: "blank",
        language: "ms",
        description:
          "Contoh penyuntingan visual dengan halaman program dan borang minat pengajian Al-Quran di Merlimau, Melaka.",
      },
      {
        db,
        language: "ms",
        env: { loadAppKit: () => kit, prepareStarterDatabase },
      },
    );
    await mkdir("public/examples", { recursive: true });
    await writeFile(
      "public/examples/Kelas-Mengaji-Merlimau.zip",
      new Uint8Array(await archive.arrayBuffer()),
    );
  } finally {
    state.close();
    await rm(scratch, { recursive: true, force: true });
  }
}
