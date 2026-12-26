import { build } from "esbuild";
import { basename } from "node:path";
import { zipSync, strToU8 } from "fflate";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { isArtworkPath } from "../public/app-files.js";
import { buildStarterDatabases } from "./build-starter-databases.mjs";
import { buildVisualExample } from "./build-visual-example.mjs";

const buildResult = await build({
  entryPoints: {
    start: "scripts/app-host.mjs",
    members: "scripts/app-members.mjs",
  },
  outdir: "_host",
  outExtension: { ".js": ".mjs" },
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  banner: { js: "/*!\n" + (await readFile("../LICENSE", "utf8")).trimEnd() + "\n*/" },
  write: false,
});
const kit = {
  ...Object.fromEntries(
    buildResult.outputFiles.map((file) => [
      "_host/" + basename(file.path),
      file.contents,
    ]),
  ),
  "_host/app-runtime.js": new Uint8Array(
    await readFile("public/app-runtime.js"),
  ),
  "_host/app-files.js": new Uint8Array(await readFile("public/app-files.js")),
};
const migrations = [];
for (const name of (await readdir("drizzle"))
  .filter((n) => n.endsWith(".sql"))
  .sort()) {
  const sql = await readFile("drizzle/" + name, "utf8");
  migrations.push([name, sql]);
  kit["drizzle/" + name] = strToU8(sql);
}
kit["database/schema.sql"] = strToU8(
  migrations.map(([, sql]) => sql).join("\n"),
);
Object.assign(kit, await buildStarterDatabases(migrations));
for (const file of await readdir("public/art", { recursive: true })) {
  const asset = file.replaceAll("\\", "/");
  if (
    isArtworkPath("/art/" + asset) ||
    /^fonts\/[a-z-]+-LICENSE\.txt$/.test(asset)
  )
    kit["_host/art/" + asset] = new Uint8Array(
      await readFile("public/art/" + asset),
    );
}
kit["_host/activity.mjs"] = new Uint8Array(
  await readFile("scripts/app-activity.mjs"),
);
kit["compose.yaml"] = new Uint8Array(await readFile("docker/app-compose.yaml"));
kit["Dockerfile"] = new Uint8Array(await readFile("docker/app.Dockerfile"));
kit[".dockerignore"] = new Uint8Array(
  await readFile("docker/portable.dockerignore"),
);
kit["package.json"] = strToU8(
  JSON.stringify(
    {
      name: "buatanmalaysia-app",
      private: true,
      type: "module",
      engines: { node: ">=24" },
      scripts: {
        start: "node --env-file-if-exists=.env _host/start.mjs",
        "db:init": "node --env-file-if-exists=.env _host/start.mjs --init-db",
        "db:inspect":
          "node --env-file-if-exists=.env _host/activity.mjs --schema",
        activity: "node --env-file-if-exists=.env _host/activity.mjs",
        members: "node --env-file-if-exists=.env _host/members.mjs",
      },
    },
    null,
    2,
  ),
);
kit[".env.example"] = strToU8(
  "HOST=127.0.0.1\nPORT=4174\nAPP_PORT=4174\n# PUBLIC_ORIGIN=https://app.example.com\nCHIP_BRAND_ID=\nCHIP_SECRET_KEY=\nAPP_COD=true\n",
);
kit["README.md"] = strToU8(
  "# Run your app / Jalankan aplikasi\n\nInstall Node.js 24, extract this folder and run **npm start**. Open **http://127.0.0.1:4174/**. The host publishes the files in **source/** and sets up SQLite on first launch. Restart after editing files. Back up **.app-state/** while the server is stopped. Each installation starts with its own users, orders and enquiries. Run **npm run activity** on the host to read the customer inbox and orders.\n\nPasang Node.js 24, ekstrak folder ini dan jalankan **npm start**. Buka **http://127.0.0.1:4174/**. Pelayan memasang pangkalan data secara automatik. Sunting fail dalam **source/** dan mulakan semula pelayan. Sandarkan **.app-state/** semasa pelayan dihentikan. Jalankan **npm run activity** pada pelayan untuk melihat pertanyaan dan pesanan pelanggan.\n\nFor CHIP, copy **.env.example** to **.env** and enter your merchant Brand ID and secret. Use a public HTTPS **PUBLIC_ORIGIN** for checkout returns and callbacks. Never put merchant keys in project source. Untuk CHIP, simpan kunci pedagang dalam **.env** pada pelayan. Gunakan alamat HTTPS awam supaya CHIP dapat mengesahkan bayaran.\n",
);
kit["README.md"] = strToU8(
  new TextDecoder().decode(kit["README.md"]) +
    "\n## Project guide / Panduan projek\n\n[Project README](source/README.md) · [AI agent guide](AGENTS.md) · [SQLite schema](database/schema.sql). The fresh starter database is **database/starter.sqlite**. On first launch the host provisions **.app-state/studio.sqlite** and applies your exported source. Use **npm run db:init** to prepare it before serving and **npm run db:inspect** to list its tables and seed counts. Your live customer records stay in the running installation.\n\nPangkalan data templat asal berada di **database/starter.sqlite**. Jalankan **npm run db:init** untuk menyediakan SQLite daripada sumber yang dieksport. **npm run db:inspect** memaparkan jadual dan bilangan rekod benih. Lihat panduan projek dan ejen di atas untuk contoh perubahan dan ujian.\n",
);
const kitArchive = zipSync(kit, { level: 6 });
await writeFile("public/app-kit.zip", kitArchive);
await buildVisualExample(kitArchive);

// The standalone runner and its deployment files load only during a Docker export.
const runner = await build({
  entryPoints: ["scripts/automation-runner.mjs"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node24",
  write: false,
  minifySyntax: true,
});
const automationKit = {
  "runner.mjs": runner.outputFiles[0].contents,
  LICENSE: new Uint8Array(await readFile("../LICENSE")),
};
for (const name of ["Dockerfile", "compose.yaml", "compose.live.yaml", "compose.ai.yaml",
  "Caddyfile", ".dockerignore", "deploy.yml", "README.md"]) {
  automationKit[name] = new Uint8Array(await readFile("docker/automation/" + name));
}
await writeFile("public/automation/docker.zip", zipSync(automationKit, { level: 6 }));
