import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { strToU8, unzipSync, zipSync } from "fflate";
import { templateLibraryRoute } from "../server/template-library.js";
import {
  archiveLimits,
  readTemplateArchive,
} from "../shared/template-archive.js";
import { localDatabase } from "../server/local-db.mjs";
import { dbOps } from "../server/core.js";
import { assetBytes, sourceEntries } from "../server/project-media.js";
import { projectArchive } from "../server/project-archive.js";
import { api } from "../server/api.js";
import { publishedApp } from "../server/deployment.js";

const text = strToU8;
const stockArtwork = new Uint8Array(
  readFileSync(new URL("../public/art/corporate.webp", import.meta.url)),
);
const stockFont = new Uint8Array(
  readFileSync(
    new URL("../public/art/fonts/baskervville-400.woff2", import.meta.url),
  ),
);
const kit = zipSync({
  "_host/art/corporate.webp": stockArtwork,
  "_host/art/fonts/baskervville-400.woff2": stockFont,
  "_host/art/fonts/baskervville-LICENSE.txt": text(
    "Current built-in font license",
  ),
  "_host/start.mjs": text("// clean Studio runtime"),
  "_host/app-runtime.js": text("// clean browser host"),
  "package.json": text('{"name":"buatanmalaysia-app"}'),
  "README.md": text("# Run the app"),
  ".env.example": text("PORT=4174"),
  Dockerfile: text("FROM node:24"),
  "compose.yaml": text("services: {}"),
  "database/schema.sql": text("SELECT 1;"),
  "starters/blank-ms.sqlite": text("starter ms"),
  "starters/blank-en.sqlite": text("starter en"),
  "starters/corporate-ms.sqlite": text("corporate ms"),
});
async function setup(t) {
  const folder = mkdtempSync(join(tmpdir(), "buatan-library-"));
  const env = { ...localDatabase(folder), loadAppKit: async () => kit };
  t.after(() => {
    env.close();
    rmSync(folder, { recursive: true, force: true });
  });
  const db = dbOps(env.DB);
  for (const id of ["owner", "other", "guest"])
    await db.run(
      "INSERT INTO users(id,name,institution,role,created) VALUES(?,?,'personal',?,0)",
      id,
      id,
      id === "guest" ? "guest" : "student",
    );
  async function route(
    path = "",
    data,
    {
      user = "owner",
      raw = false,
      method = data === undefined ? "GET" : "POST",
      language = "en",
    } = {},
  ) {
    const req = new Request(
      "https://studio.test/api/templates" + (path ? "/" + path : ""),
      {
        method,
        headers: {
          "content-type": raw ? "application/zip" : "application/json",
        },
        ...(raw
          ? { body: data }
          : data === undefined
            ? {}
            : { body: JSON.stringify(data) }),
      },
    );
    const u = {
      id: user,
      role: user === "guest" ? "guest" : "student",
      institution: "personal",
    };
    return templateLibraryRoute(
      new URL(req.url).pathname.slice(5).split("/"),
      raw ? undefined : data,
      { db, env, u, req, language },
      projectArchive,
    );
  }
  async function checked(path, data, options, status = 201) {
    const response = await route(path, data, options);
    assert.equal(response.status, status);
    return response.json();
  }
  return { db, env, folder, route, checked };
}
function pngFixture() {
  // Uncompressed PNG scanlines place this valid RGB image across the SQLite chunk boundary.
  const w = 360,
    h = 300,
    line = 1 + w * 3,
    scanlines = Buffer.alloc(h * line);
  for (let y = 0; y < h; y++)
    for (let x = 1; x < line; x++)
      scanlines[y * line + x] = (x * 3 + y * 7) & 255;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w, 0);
  header.writeUInt32BE(h, 4);
  header[8] = 8;
  header[9] = 2;
  const chunk = (name, data) => {
    const type = Buffer.from(name),
      fields = Buffer.alloc(8 + data.length + 4);
    fields.writeUInt32BE(data.length);
    type.copy(fields, 4);
    data.copy(fields, 8);
    let crc = -1;
    for (const b of fields.subarray(4, -4)) {
      crc ^= b;
      for (let i = 0; i < 8; i++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    fields.writeUInt32BE((crc ^ -1) >>> 0, fields.length - 4);
    return fields;
  };
  return Uint8Array.from(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(scanlines, { level: 0 })),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}

test("A wrapped static template preserves nested sources, UTF-8 BOM, line endings, images and fonts through export, reimport and clone", async (t) => {
  const { db, folder, route, checked } = await setup(t);
  const png = pngFixture(),
    font = new Uint8Array(
      readFileSync(
        new URL("../public/art/fonts/dm-sans-variable.woff2", import.meta.url),
      ),
    );
  const original = {
    "index.html": text(
      '\uFEFF<!doctype html>\r\n<html lang="ms-MY"><head><title>Kedai &amp; Kertas</title></head><body>✦</body></html>\r\n',
    ),
    "pages/contact.html": text("<main>Hubungi kami</main>"),
    "assets/site.css": text("body { font-family: Buku; }\r\n"),
    "assets/app.js": text('window.addEventListener("load", () => {});\n'),
    "assets/cover.png": png,
    "assets/fonts/dm.woff2": font,
    "assets/second-cover.png": png,
    "database/install.sql": text("SELECT 1;\n"),
    "data/content.json": text('[{"id":"page"}]\n'),
    "README.md": text("# Catatan\r\n"),
  };
  const archive = zipSync(
    Object.fromEntries(
      Object.entries(original).map(([name, bytes]) => [
        "My design/" + name,
        bytes,
      ]),
    ),
  );
  const saved = await checked("import", archive, { raw: true });
  assert.equal(saved.name, "Kedai & Kertas");
  assert.equal(saved.language, "ms");
  assert.equal(saved.template, "blank");
  const snapshot = await db.one(
      "SELECT files FROM user_templates WHERE id=?",
      saved.id,
    ),
    files = JSON.parse(snapshot.files);
  assert.match(files["assets/cover.png"], /^asset:[a-f0-9]{64}$/);
  assert.equal(files["assets/cover.png"], files["assets/second-cover.png"]);
  const hash = files["assets/cover.png"].slice(6);
  assert.deepEqual(
    (
      await db.all(
        "SELECT part,length(content) AS bytes FROM template_asset_parts WHERE hash=? ORDER BY part",
        hash,
      )
    ).map((r) => [r.part, r.bytes]),
    [
      [0, 262144],
      [1, png.length - 262144],
    ],
  );
  const again = localDatabase(folder);
  try {
    assert.deepEqual(await assetBytes(dbOps(again.DB), hash), png);
  } finally {
    again.close();
  }
  const zipResponse = await route(saved.id + "/export");
  assert.equal(zipResponse.headers.get("content-type"), "application/zip");
  assert.match(zipResponse.headers.get("content-disposition"), /Kedai/);
  const exported = new Uint8Array(await zipResponse.arrayBuffer());
  const entries = unzipSync(exported);
  for (const [name, bytes] of Object.entries(original))
    assert.deepEqual(entries["source/" + name], bytes, name);
  assert.ok(
    entries.Dockerfile &&
      entries["database/starter.sqlite"] &&
      entries["AGENTS.md"],
  );
  const restored = await checked("import?name=Second", exported, { raw: true });
  const restoredMap = JSON.parse(
    (await db.one("SELECT files FROM user_templates WHERE id=?", restored.id))
      .files,
  );
  assert.deepEqual(restoredMap, files);
  assert.equal(restored.name, "Second");
  assert.equal(restored.language, "ms");
  assert.equal(
    (
      await db.one(
        "SELECT COUNT(*) n FROM template_asset_parts WHERE hash=?",
        hash,
      )
    ).n,
    2,
  );
  const { id: project } = await checked(restored.id + "/create", {
    name: "My public copy",
    deploy: true,
  });
  const deployed = await db.one(
    "SELECT p.name,p.owner,p.files,d.files AS published FROM projects p JOIN deployments d ON p.id=d.project WHERE p.id=?",
    project,
  );
  assert.equal(deployed.owner, "owner");
  assert.equal(deployed.name, "My public copy");
  assert.equal(deployed.files, deployed.published);
  assert.deepEqual(
    await sourceEntries(db, JSON.parse(deployed.files)),
    original,
  );
});

test("Saving a project creates immutable private snapshots with the original base and language; published clones have isolated records", async (t) => {
  const { db, checked, route } = await setup(t);
  const files = {
    "index.html": '<html lang="ms"><title>Arus</title></html>',
    "README.md": "Arahan asal",
  };
  await db.run(
    "INSERT INTO projects(id,owner,name,description,template,files,updated) VALUES('original','owner','Arus','Penerangan','corporate',?,0)",
    JSON.stringify(files),
  );
  const saved = await checked("from-project", { projectId: "original" });
  assert.deepEqual(
    [saved.name, saved.template, saved.language, saved.description],
    ["Arus", "corporate", "ms", "Penerangan"],
  );
  await db.run(
    "UPDATE projects SET files=? WHERE id='original'",
    JSON.stringify({ ...files, "README.md": "Berubah" }),
  );
  await db.run(
    "INSERT INTO app_enquiries(id,project,stage,name,email,topic,message,created) VALUES('e','original','live','Owner','person@example.invalid','Topic','Personal inbox',0)",
  );
  for (const [path, body] of [
    ["from-project", { projectId: "original" }],
    [saved.id + "/create", {}],
    [saved.id + "/export", undefined],
  ]) {
    await assert.rejects(route(path, body, { user: "other" }), { status: 404 });
  }
  const otherList = await checked("", undefined, { user: "other" }, 200);
  assert.deepEqual(otherList.templates, []);
  const ownerList = await checked("", undefined, {}, 200);
  assert.deepEqual(ownerList.templates, [saved]);
  assert.ok(!Object.hasOwn(ownerList.templates[0], "files"));
  const { id } = await checked(saved.id + "/create", {
    description: "New scope",
    deploy: true,
  });
  const copy = await db.one("SELECT * FROM projects WHERE id=?", id);
  assert.equal(copy.name, "Arus");
  assert.equal(copy.description, "New scope");
  assert.equal(copy.template, "corporate");
  assert.equal(copy.sample, 0);
  assert.deepEqual(JSON.parse(copy.files), files);
  assert.equal(
    (await db.one("SELECT COUNT(*) n FROM app_enquiries WHERE project=?", id))
      .n,
    0,
  );
  const portable = new Uint8Array(
    await (await route(saved.id + "/export")).arrayBuffer(),
  );
  const reimported = await checked("import", portable, {
    raw: true,
    user: "other",
  });
  assert.equal(reimported.template, "corporate");
  assert.equal(reimported.language, "ms");
});

test("Wrapped canonical imports preserve source/ and ignore only recognized packaging files; imported packages cannot replace the host", async (t) => {
  const { route, checked } = await setup(t);
  const suppliedStart = text("// placeholder supplied by archive author");
  const archive = {
    "Demo/app.json": text(
      '{"name":"Draf","description":"Versi dua","language":"ms","template":"sales"}',
    ),
    "Demo/source/index.html": text(
      '<html lang="ms"><title>Draf</title></html>',
    ),
    "Demo/source/AGENTS.md": text("My source guide"),
    "Demo/package.json": text('{"name":"other-host"}'),
    "Demo/Dockerfile": text("# different Dockerfile"),
    "Demo/_host/start.mjs": suppliedStart,
    "Demo/database/starter.sqlite": text("old generated database"),
    "Demo/source/database/my.sql": text("-- draft, read-only source"),
    "Demo/.env.example": text("SAMPLE="),
  };
  const saved = await checked("import", zipSync(archive), { raw: true });
  const entries = unzipSync(
    new Uint8Array(await (await route(saved.id + "/export")).arrayBuffer()),
  );
  assert.deepEqual(entries["_host/start.mjs"], text("// clean Studio runtime"));
  assert.deepEqual(entries.Dockerfile, text("FROM node:24"));
  assert.deepEqual(entries["source/AGENTS.md"], text("My source guide"));
  await assert.rejects(
    route(
      "import",
      zipSync({ ...archive, "Demo/backend.py": text("unsupported source") }),
      { raw: true },
    ),
    /backend.py/,
  );
});

test("Native companion media use their original bytes across revisions of built-in artwork and fonts", async (t) => {
  const { db, checked, route } = await setup(t);
  const image = new Uint8Array(
    readFileSync(new URL("../public/art/sales.webp", import.meta.url)),
  );
  const font = new Uint8Array(
    readFileSync(
      new URL("../public/art/fonts/dm-sans-variable.woff2", import.meta.url),
    ),
  );
  const source = text(
    '<html lang="en"><img src="/art/corporate.webp"><style>@font-face{font-family:Author;src:url(/art/fonts/baskervville-400.woff2)}</style></html>',
  );
  const base = {
    "source/index.html": source,
    "app.json": text(
      '{"format":"buatanmalaysia-template","version":1,"name":"Original art","language":"en","template":"blank"}',
    ),
    "package.json": text("{}"),
    "_host/start.mjs": text("// generated"),
  };
  const original = {
    "_host/art/corporate.webp": image,
    "_host/art/fonts/baskervville-400.woff2": font,
    "_host/art/fonts/baskervville-LICENSE.txt": text("Archived licence"),
  };
  const row = await checked("import", zipSync({ ...base, ...original }), {
    raw: true,
  });
  const files = JSON.parse(
    (await db.one("SELECT files FROM user_templates WHERE id=?", row.id)).files,
  );
  assert.equal(files["art/fonts/baskervville-LICENSE.txt"], "Archived licence");
  assert.deepEqual(
    await assetBytes(db, files["art/corporate.webp"].slice(6)),
    image,
  );
  assert.deepEqual(
    await assetBytes(db, files["art/fonts/baskervville-400.woff2"].slice(6)),
    font,
  );
  const exported = unzipSync(
    new Uint8Array(await (await route(row.id + "/export")).arrayBuffer()),
  );
  for (const [path, bytes] of Object.entries(original)) {
    assert.deepEqual(
      exported["source/" + path.slice(6)],
      bytes,
      "source/" + path.slice(6),
    );
    assert.deepEqual(exported[path], bytes, path);
  }
  const repeated = await checked("import", zipSync(exported), { raw: true });
  assert.deepEqual(
    JSON.parse(
      (await db.one("SELECT files FROM user_templates WHERE id=?", repeated.id))
        .files,
    ),
    files,
  );
  const stock = await checked(
    "import",
    zipSync({
      ...base,
      "_host/art/corporate.webp": stockArtwork,
      "_host/art/fonts/baskervville-400.woff2": stockFont,
    }),
    { raw: true },
  );
  assert.deepEqual(
    Object.keys(
      JSON.parse(
        (await db.one("SELECT files FROM user_templates WHERE id=?", stock.id))
          .files,
      ),
    ),
    ["index.html"],
  );
});

test("Import rejects unsafe or incompatible ZIPs with a useful path and no partial template or media writes", async (t) => {
  const { db, route } = await setup(t),
    index = text("<html></html>");
  const fixed = { "index.html": index };
  const invalid = [
    [zipSync({ "pages/about.html": index }), /index.html/],
    [
      zipSync({ ...fixed, "other.html": new Uint8Array([0xff, 0xfe]) }),
      /UTF-8/,
    ],
    [zipSync({ ...fixed, "styles.css": new Uint8Array([0, 65]) }), /binary/],
    [
      zipSync({ ...fixed, "/outside.png": new Uint8Array(12) }),
      /relative paths/,
    ],
    [
      zipSync({ ...fixed, "images/../a.png": new Uint8Array(12) }),
      /relative paths/,
    ],
    [zipSync({ ...fixed, "INDEX.HTML": index }), /Duplicate ZIP/],
    [
      zipSync({ ...fixed, "server/app.py": text("# script") }),
      /server\/app.py/,
    ],
    [zipSync({ ...fixed, "image.png": index }), /media type/],
    [zipSync({ ...fixed, "large.js": new Uint8Array(100001) }), /100 KB/],
    [zipSync({ ...fixed, "database.sqlite": index }), /database.sqlite/],
    [zipSync({ ...fixed, "static/NUL.txt": index }), /Windows, Mac and Linux/],
    [
      zipSync({ "Design/index.html": index, "other/readme.md": index }),
      /other\/readme.md/,
    ],
    [
      zipSync({
        ...fixed,
        "assets/photo.png": pngFixture(),
        "assets/font.woff2": index,
      }),
      /font.woff2/,
    ],
    [new Uint8Array([80, 75, 3, 4]), /complete/],
    [new Uint8Array(archiveLimits.compressed + 1), /16 MiB/],
  ];
  const corrupt = zipSync(
    { "index.html": text("corresponding check") },
    { level: 0 },
  );
  corrupt[Buffer.from(corrupt).indexOf("corresponding check")] = 65;
  invalid.push([corrupt, /checksum/]);
  const largeCount = { "index.html": index };
  for (let i = 0; i < 256; i++) largeCount["p" + i + ".html"] = index;
  invalid.push([zipSync(largeCount), /256 entries/]);
  const sameTarget = zipSync({
    ...fixed,
    "Case/site.css": text(""),
    "case/SITE.css": text(""),
  });
  invalid.push([sameTarget, /Duplicate ZIP/]);
  for (const [archive, error] of invalid)
    await assert.rejects(route("import", archive, { raw: true }), error);
  assert.equal((await db.one("SELECT COUNT(*) n FROM user_templates")).n, 0);
  assert.equal(
    (await db.one("SELECT COUNT(*) n FROM template_asset_parts")).n,
    0,
  );
});

test("Stored and streaming descriptors from standard ZIP writers are checked before import", async () => {
  const textSource = text("<!doctype html><title>Stream</title>");
  for (const level of [0, 6])
    assert.equal(
      readTemplateArchive(zipSync({ "index.html": textSource }, { level }))
        .files["index.html"],
      new TextDecoder().decode(textSource),
    );
  const { Zip, ZipDeflate, ZipPassThrough } = await import("fflate");
  for (const writer of [ZipDeflate, ZipPassThrough]) {
    const chunks = [],
      zip = new Zip((error, part) => {
        if (error) throw error;
        chunks.push(part);
      });
    const entry = new writer("index.html");
    zip.add(entry);
    entry.push(textSource, true);
    zip.end();
    const archive = Buffer.concat(chunks);
    assert.equal(
      readTemplateArchive(archive).files["index.html"],
      new TextDecoder().decode(textSource),
    );
  }
});

test("Guest projects enforce the shared quota on clone, including overlapping deployment requests", async (t) => {
  const { db, route, checked } = await setup(t);
  const template = await checked(
    "import",
    zipSync({ "index.html": text("<html>Hello</html>") }),
    { raw: true, user: "guest" },
  );
  for (let i = 0; i < 11; i++)
    await db.run(
      "INSERT INTO projects(id,owner,name,description,template,files,updated) VALUES(?,'guest','Demo','','blank','{}',0)",
      "prior-" + i,
    );
  const calls = await Promise.allSettled(
    Array.from({ length: 2 }, () =>
      route(template.id + "/create", { deploy: true }, { user: "guest" }),
    ),
  );
  assert.deepEqual(calls.map((v) => v.status).sort(), [
    "fulfilled",
    "rejected",
  ]);
  assert.equal(calls.find((v) => v.status === "rejected").reason.status, 409);
  assert.equal(
    (await db.one("SELECT COUNT(*) n FROM projects WHERE owner='guest'")).n,
    12,
  );
  assert.equal((await db.one("SELECT COUNT(*) n FROM deployments")).n, 1);
});

test("Studio API imports a guest ZIP, launches the clone and returns the original binary through the live site and both downloads", async (t) => {
  const { env } = await setup(t),
    bytes = pngFixture(),
    origin = "https://studio.test";
  const archive = zipSync({
    "index.html": text('<html lang="ms"><img src="images/cover.png"></html>'),
    "images/cover.png": bytes,
  });
  const send = (
    path,
    { method = "GET", data, zip = false, cookie = "", headers = {} } = {},
  ) =>
    api(
      new Request(origin + path, {
        method,
        headers: {
          origin,
          "x-studio-request": "1",
          "content-type": zip ? "application/zip" : "application/json",
          cookie,
          ...headers,
        },
        ...(data === undefined
          ? {}
          : { body: zip ? data : JSON.stringify(data) }),
      }),
      env,
    );
  const options = { method: "POST", data: archive, zip: true };
  assert.equal((await send("/api/templates/import", options)).status, 401);
  const auth = await send("/api/auth/guest", { method: "POST", data: {} }),
    cookie = auth.headers.get("set-cookie").split(";")[0];
  assert.equal(auth.status, 201);
  assert.equal(
    (
      await send("/api/templates/import", {
        ...options,
        cookie,
        headers: { "x-studio-request": "" },
      })
    ).status,
    415,
  );
  assert.equal(
    (
      await send("/api/templates/import", {
        ...options,
        cookie,
        headers: { origin: "https://outside.invalid" },
      })
    ).status,
    403,
  );
  const imported = await send("/api/templates/import?name=Lampiran", {
    ...options,
    cookie,
  });
  assert.equal(imported.status, 201);
  const { id: template } = await imported.json();
  const created = await send("/api/templates/" + template + "/create", {
    method: "POST",
    cookie,
    data: { name: "My live site", deploy: true },
  });
  assert.equal(created.status, 201);
  const { id } = await created.json(),
    project = "/api/projects/" + id;
  const config = await (await send(project + "/deployment", { cookie })).json(),
    base = origin + config.deployment.path;
  const photo = await publishedApp(
    new Request(base + "_media?file=images%2Fcover.png"),
    env,
  );
  assert.equal(photo.status, 200);
  assert.equal(photo.headers.get("content-type"), "image/png");
  assert.deepEqual(new Uint8Array(await photo.arrayBuffer()), bytes);
  const saved = await send("/api/templates/from-project", {
    cookie,
    method: "POST",
    data: { projectId: id, name: "Another snapshot" },
  });
  assert.equal(saved.status, 201);
  const all = await (await send("/api/templates", { cookie })).json();
  assert.equal(all.templates.length, 2);
  for (const [endpoint, source] of [
    [project + "/template-export", "source/"],
    [project + "/export", ""],
  ]) {
    const result = await send(endpoint, { cookie });
    assert.equal(result.status, 200);
    const zip = new Uint8Array(await result.arrayBuffer());
    assert.deepEqual(unzipSync(zip)[source + "images/cover.png"], bytes);
    const again = await send("/api/templates/import", {
      ...options,
      cookie,
      data: zip,
    });
    assert.equal(again.status, 201, await again.text());
  }
});
