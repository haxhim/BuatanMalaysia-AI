import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipSync, unzipSync, strToU8 } from "fflate";
import { annotatedPng } from "./raster-fixture.mjs";
import { crc32 } from "../shared/checksum.js";
import { uploadImageBytes, validUploadImage } from "../shared/upload-image.js";
import { api } from "../server/api.js";
import { publishedApp } from "../server/deployment.js";
import { localDatabase } from "../server/local-db.mjs";
import { dbOps } from "../server/core.js";
import { mediaHash } from "../server/project-media.js";

const icon = Buffer.from(
  readFileSync(new URL("../public/brand/icon.png", import.meta.url)),
);
const gif = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
  "base64",
);
function fixture(t) {
  const temp = mkdtempSync(join(tmpdir(), "studio-media-upload-")),
    state = localDatabase(temp);
  t.after(() => {
    state.close();
    rmSync(temp, { recursive: true, force: true });
  });
  const db = dbOps(state.DB),
    kit = zipSync({
      "_host/start.mjs": strToU8("// host"),
      "package.json": strToU8("{}"),
      "README.md": strToU8("Test"),
      "compose.yaml": strToU8("services: {}"),
      Dockerfile: strToU8("FROM node:24"),
    });
  const env = { ...state, loadAppKit: async () => kit };
  function browser() {
    let cookie = "";
    async function request(
      path,
      {
        method = "GET",
        data,
        bytes,
        mime = "application/json",
        headers = {},
      } = {},
    ) {
      const req = new Request("https://studio.test" + path, {
        method,
        headers: {
          cookie,
          origin: "https://studio.test",
          "content-type": mime,
          "x-studio-request": "1",
          "x-app-request": "1",
          ...headers,
        },
        ...(bytes === undefined && data === undefined
          ? {}
          : { body: bytes ?? JSON.stringify(data) }),
      });
      const resp = await (path.startsWith("/apps/") ? publishedApp : api)(
        req,
        env,
      );
      const session = resp.headers.get("set-cookie");
      if (session) cookie = session.split(";")[0];
      return resp;
    }
    const upload = (
      id,
      revision,
      name,
      bytes,
      mime = "image/png",
      headers = {},
    ) =>
      request(
        "/api/projects/" +
          id +
          "/media-upload?" +
          new URLSearchParams({ name, revision }),
        { method: "POST", bytes, mime, headers },
      );
    async function call(path, method = "GET", data, status = 200) {
      const res = await request(path, { method, data }),
        result = await res.json();
      assert.equal(res.status, status, path + " " + (result.error || ""));
      return result;
    }
    return {
      request,
      upload,
      call,
      guest: () => call("/api/auth/guest", "POST", {}, 201),
    };
  }
  return { db, browser };
}
test("Raw uploads preserve saved text, deduplicate exact images, reject stale or foreign revisions and round-trip on deployment", async (t) => {
  const { browser, db } = fixture(t),
    owner = browser(),
    other = browser(),
    anon = browser();
  await owner.guest();
  await other.guest();
  const { id } = await owner.call(
      "/api/projects",
      "POST",
      { template: "blank", name: "Visual fixture", deploy: true },
      201,
    ),
    p = "/api/projects/" + id;
  const { project: before } = await owner.call(p);
  assert.equal((await anon.upload(id, 1, "x.png", icon)).status, 401);
  assert.equal((await other.upload(id, 1, "x.png", icon)).status, 404);
  assert.equal(
    (
      await owner.upload(id, 1, "x.png", icon, "image/png", {
        origin: "https://outside.invalid",
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await owner.upload(id, 1, "x.png", icon, "image/png", {
        "x-studio-request": "",
      })
    ).status,
    415,
  );
  const r = await owner.upload(id, 1, "Lakaran Séjuk.PNG", icon);
  assert.equal(r.status, 201);
  const added = await r.json();
  assert.match(
    added.path,
    /^assets\/uploads\/lakaran-sejuk-[a-f0-9]{12}\.png$/,
  );
  assert.equal(added.reference, "asset:" + (await mediaHash(icon)));
  assert.equal(added.revision, 2);
  const { project: saved } = await owner.call(p);
  assert.deepEqual(saved.files, {
    ...before.files,
    [added.path]: added.reference,
  });
  assert.equal(saved.revision, 2);
  const duplicate = await owner.upload(id, 2, "other.png", icon);
  assert.equal(duplicate.status, 200);
  assert.deepEqual(await duplicate.json(), { ...added, created: false });
  assert.equal((await owner.upload(id, 1, "again.png", icon)).status, 409);
  assert.equal((await owner.upload(id, 2, "../unused.png", icon)).status, 400);
  assert.equal(
    (await other.request(p + "/media?file=" + encodeURIComponent(added.path)))
      .status,
    404,
  );
  const privateAsset = await owner.request(
    p + "/media?file=" + encodeURIComponent(added.path),
  );
  assert.equal(privateAsset.headers.get("content-type"), "image/png");
  assert.ok(Buffer.from(await privateAsset.arrayBuffer()).equals(icon));
  const live = (await owner.call(p + "/deployment")).deployment.path;
  assert.equal(
    (
      await owner.request(
        live + "_media?file=" + encodeURIComponent(added.path),
      )
    ).status,
    404,
  );
  const fake = await mediaHash(gif);
  await owner.call(
    p,
    "PATCH",
    {
      revision: 2,
      files: { ...saved.files, "assets/other.gif": "asset:" + fake },
    },
    400,
  );
  const files = {
    ...saved.files,
    "index.html": '<html><img src="/' + added.path + '"></html>',
    "styles.css": 'main{background-image:url("/' + added.path + '")}',
  };
  const { revision } = await owner.call(p, "PATCH", { revision: 2, files });
  await owner.call(p + "/deployment", "POST", { revision });
  assert.ok(
    Buffer.from(
      await (
        await owner.request(
          live + "_media?file=" + encodeURIComponent(added.path),
        )
      ).arrayBuffer(),
    ).equals(icon),
  );
  const archive = new Uint8Array(
    await (await owner.request(p + "/template-export")).arrayBuffer(),
  );
  assert.ok(
    Buffer.from(unzipSync(archive)["source/" + added.path]).equals(icon),
  );
  const imported = await other.request("/api/templates/import", {
    method: "POST",
    bytes: archive,
    mime: "application/zip",
  });
  assert.equal(imported.status, 201);
  const { id: cloned } = await other.call(
    "/api/templates/" + (await imported.json()).id + "/create",
    "POST",
    { deploy: true },
    201,
  );
  assert.deepEqual(
    (await other.call("/api/projects/" + cloned)).project.files,
    files,
  );
  assert.equal(
    (
      await db.one(
        "SELECT count(*) n FROM template_asset_parts WHERE hash=?",
        added.reference.slice(6),
      )
    ).n,
    1,
  );
});

test("Competing media uploads grant one file and leave the losing upload out of storage", async (t) => {
  const { browser, db } = fixture(t),
    owner = browser();
  await owner.guest();
  const { id } = await owner.call(
    "/api/projects",
    "POST",
    { name: "Race", template: "blank" },
    201,
  );
  const a = annotatedPng(icon, icon.length + 256, 65),
    b = annotatedPng(icon, icon.length + 256, 66);
  const responses = await Promise.all([
    owner.upload(id, 1, "Image.png", a),
    owner.upload(id, 1, "Image.png", b),
  ]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  const lost = responses[0].status === 409 ? a : b;
  const hash = await mediaHash(lost);
  assert.equal(
    (
      await db.one(
        "SELECT COUNT(*) n FROM template_asset_parts WHERE hash=?",
        hash,
      )
    ).n,
    0,
  );
  const { project } = await owner.call("/api/projects/" + id),
    added = await responses.find((r) => r.ok).json();
  const collision = "assets/uploads/image-" + hash.slice(0, 12) + ".png";
  await owner.call("/api/projects/" + id, "PATCH", {
    files: { ...project.files, [collision]: added.reference },
    revision: 2,
  });
  const next = await owner.upload(id, 3, "Image.png", lost);
  assert.equal(next.status, 201);
  assert.equal((await next.json()).path, collision.replace(".png", "-2.png"));
});

test("PNG, JPEG, WebP, GIF and the 4 MiB upper boundary are checked before project storage", async (t) => {
  const { browser, db } = fixture(t),
    owner = browser();
  await owner.guest();
  const { id } = await owner.call(
    "/api/projects",
    "POST",
    { name: "Boundary", template: "blank" },
    201,
  );
  const photo = readFileSync(
    new URL("../docs/screenshots/template-designs.jpg", import.meta.url),
  );
  assert.ok(validUploadImage(photo, "image/jpeg"));
  assert.ok(
    validUploadImage(
      readFileSync(new URL("../public/art/sales.webp", import.meta.url)),
      "image/webp",
    ),
  );
  assert.ok(validUploadImage(gif, "image/gif"));
  const damaged = Buffer.from(icon);
  damaged[35] ^= 16;
  const oversizedCanvas = Buffer.from(icon);
  oversizedCanvas.writeUInt32BE(10000, 16);
  oversizedCanvas.writeUInt32BE(10000, 20);
  oversizedCanvas.writeUInt32BE(crc32(oversizedCanvas.subarray(12, 29)), 29);
  for (const [image, mime, error] of [
    [strToU8("<svg></svg>"), "image/png", 422],
    [icon, "image/jpeg", 422],
    [icon, "image/svg+xml", 415],
    [icon.subarray(0, 20), "image/png", 422],
    [damaged, "image/png", 422],
    [oversizedCanvas, "image/png", 422],
    [Buffer.concat([photo, Buffer.alloc(2)]), "image/jpeg", 422],
    [Buffer.concat([icon, Buffer.alloc(1)]), "image/png", 422],
    [annotatedPng(icon, uploadImageBytes + 1), "image/png", 413],
  ])
    assert.equal(
      (await owner.upload(id, 1, "image", image, mime)).status,
      error,
    );
  assert.equal(
    (await db.one("SELECT COUNT(*) n FROM template_asset_parts")).n,
    0,
  );
  let revision = 1;
  const originals = new Map();
  for (const salt of [71, 72, 73]) {
    const bytes = annotatedPng(icon, uploadImageBytes, salt);
    const response = await owner.upload(id, revision, "large.png", bytes);
    assert.equal(response.status, 201);
    const image = await response.json();
    originals.set(image.path, bytes);
    revision = image.revision;
  }
  assert.equal(
    (await owner.upload(id, revision, "extra.gif", gif, "image/gif")).status,
    413,
  );
  assert.equal(
    (await db.one("SELECT SUM(length(content)) sum FROM template_asset_parts"))
      .sum,
    3 * uploadImageBytes,
  );
  assert.equal((await owner.call("/api/projects/" + id)).project.revision, 4);
  const archive = await owner.request(
    "/api/projects/" + id + "/template-export",
  );
  const bytes = new Uint8Array(await archive.arrayBuffer());
  const source = unzipSync(bytes);
  for (const [path, original] of originals)
    assert.ok(Buffer.from(source["source/" + path]).equals(original));
  const importer = browser();
  await importer.guest();
  const imported = await importer.request("/api/templates/import", {
    method: "POST",
    bytes,
    mime: "application/zip",
  });
  assert.equal(imported.status, 201);
});
