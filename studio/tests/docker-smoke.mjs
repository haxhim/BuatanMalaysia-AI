import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { unzipSync } from "fflate";
import { pageRoute } from "../public/app-files.js";
import { attendanceSchema } from "./attendance-proposal.mjs";

const run = promisify(execFile);
const archive =
  process.argv[2] ||
  fileURLToPath(new URL("../../BuatanMalaysia-AI.zip", import.meta.url));
const scratch = await mkdtemp(path.join(os.tmpdir(), "buatan-docker-smoke-"));
const runId = "bmtest-" + randomUUID().replaceAll("-", "").slice(0, 16);
const active = [];

async function verifyPageUrls(visitor, base, files) {
  for (const file of Object.keys(files).filter((name) => name.endsWith(".html"))) {
    const path = base + pageRoute(file);
    const response = await visitor.request(path);
    assert.equal(response.status, 200, path);
    assert.equal(new URL(response.url).pathname, path);
    assert.match(await response.text(), /published-app/);
    const bookmark = await visitor.request(base + file + "?from=bookmark");
    const resolved = new URL(bookmark.url);
    assert.equal(bookmark.status, 200);
    assert.equal(resolved.pathname + resolved.search, path + "?from=bookmark");
    await bookmark.arrayBuffer();
  }
}

async function extract(bytes, target) {
  for (const [name, content] of Object.entries(unzipSync(bytes))) {
    assert(
      !name.includes("\\") &&
        !path.isAbsolute(name) &&
        !name.split("/").includes(".."),
      "Unexpected archive path",
    );
    const destination = path.join(target, name);
    if (name.endsWith("/")) await mkdir(destination, { recursive: true });
    else {
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, content);
    }
  }
}

async function freePort() {
  const probe = net.createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address();
  await new Promise((resolve, reject) =>
    probe.close((error) => (error ? reject(error) : resolve())),
  );
  return port;
}

async function waitForPage(url, marker) {
  let last;
  for (let attempt = 0; attempt < 90; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
      if (response.ok && (await response.text()).includes(marker)) return;
      last = "HTTP " + response.status;
    } catch (error) {
      last = error.cause?.message || error.message;
    }
    await delay(500);
  }
  throw Error("Service did not become ready at " + url + " (" + last + ")");
}

async function startStack(
  cwd,
  service,
  variable,
  internalPort,
  marker,
  label = service,
) {
  const port = await freePort(),
    name = runId + "-" + label;
  const env = { ...process.env, [variable]: String(port), COMPOSE_PROJECT_NAME: name, BMAI_NO_BROWSER: "1" };
  async function launcher(action) {
    const windows = process.platform === "win32";
    const executable = windows ? "powershell.exe" : "sh";
    const args = windows
      ? ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(cwd, "install.ps1"), action]
      : [path.join(cwd, "install.sh"), action];
    const result = await run(executable, args, { cwd: scratch, env, maxBuffer: 8 * 1024 * 1024 });
    return result.stdout;
  }
  const compose = async (...args) => {
    try {
      return (
        await run(
          "docker",
          [
            "compose",
            "--project-name",
            name,
            "--file",
            path.join(cwd, "compose.yaml"),
            ...args,
          ],
          { cwd, env, maxBuffer: 8 * 1024 * 1024 },
        )
      ).stdout.trim();
    } catch (error) {
      throw Error(
        "docker compose " +
          args.join(" ") +
          " failed for " +
          name +
          "\n" +
          (error.stderr || error.message),
        { cause: error },
      );
    }
  };
  const config = JSON.parse(await compose("config", "--format", "json"));
  assert.equal(config.name, name);
  assert(config.services[service], "Missing Compose service " + service);
  assert(
    !config.services[service].container_name,
    "Explicit container name would bypass test isolation",
  );
  const named = new Set();
  for (const [key, volume] of Object.entries(config.volumes || {})) {
    assert(
      !volume.external && volume.name.startsWith(name + "_"),
      "Test requires a project-scoped volume",
    );
    named.add(key);
  }
  assert(
    config.services[service].volumes?.some(
      (mount) => mount.type === "volume" && named.has(mount.source),
    ),
    "Missing durable named database volume",
  );
  assert(
    !config.services[service].volumes.some((mount) => mount.type === "bind"),
    "Test stack must have no host bind mounts",
  );
  assert.equal(
    await compose("ps", "--all", "--quiet"),
    "",
    "Test stack must start empty",
  );
  // Compose only manages volumes declared under this new, random project name.
  active.push({ compose, name });
  const origin = "http://127.0.0.1:" + port;
  if (service === "studio") {
    const output = await launcher("install");
    assert(output.includes("BuatanMalaysia AI") && output.includes(origin), "Installer must show its name and working URL");
    assert((await launcher("status")).includes(origin), "Status must report the mapped local URL");
  } else {
    await compose("up", "--build", "--detach", service);
  }
  const binding = await compose("port", service, String(internalPort));
  const address = binding.match(/:(\d+)\s*$/m);
  assert.equal(
    Number(address?.[1]),
    port,
    "Compose must honour the configured host port",
  );
  await waitForPage(origin + "/", marker);
  return {
    origin,
    compose,
    launcher,
    stop: () => compose("stop", service),
    async recreate() {
      const before = await compose("ps", "--quiet", service);
      assert(before);
      await compose("up", "--detach", "--force-recreate", "--no-deps", service);
      const after = await compose("ps", "--quiet", service);
      assert(after);
      assert.notEqual(before, after, "Compose must replace the container");
      assert.equal(
        await compose("port", service, String(internalPort)),
        binding,
      );
      await waitForPage(origin + "/", marker);
    },
  };
}

function client(origin) {
  const cookies = new Map();
  async function request(route, method = "GET", body, lang = "en", contentType = "application/json") {
    const url = new URL(route, origin);
    assert.equal(url.origin, origin);
    const response = await fetch(url, {
      method,
      headers: {
        origin,
        cookie: [...cookies]
          .map(([key, value]) => key + "=" + value)
          .join("; "),
        "content-type": contentType,
        "x-studio-language": lang,
        "x-studio-request": "1",
        "x-app-request": "1",
      },
      ...(body === undefined ? {} : { body: contentType === "application/json" ? JSON.stringify(body) : body }),
    });
    for (const item of response.headers.getSetCookie()) {
      const pair = item.split(";")[0],
        start = pair.indexOf("=");
      if (start > 0) cookies.set(pair.slice(0, start), pair.slice(start + 1));
    }
    return response;
  }
  async function json(route, method, body, lang) {
    const response = await request(route, method, body, lang),
      object = await response.json();
    assert(
      response.ok,
      method +
        " " +
        route +
        " returned " +
        response.status +
        " " +
        (object.error || ""),
    );
    return object;
  }
  return {
    request,
    json,
    action: (base, action, payload = {}) =>
      json(base + "_api", "POST", { action, payload }),
  };
}

const buyer = {
  name: "Aina",
  email: "aina@docker-test.invalid",
  password: "independent-docker-test",
};
async function placeOrder(person, base) {
  const { products } = await person.action(base, "shop.catalog");
  assert(products.length);
  const p = products[0];
  await person.action(base, "cart.set", { product: p.id, quantity: 2 });
  const result = await person.action(base, "shop.checkout", {
    name: buyer.name,
    email: buyer.email,
    address: "Jalan Reka, Ipoh",
    method: "cod",
    requestId: randomUUID(),
  });
  assert.equal(result.order.total, p.price * 2);
  assert.equal(result.order.status, "placed");
  return result.order;
}
async function verifyOrder(person, base, expected) {
  assert.equal((await person.action(base, "session")).user.email, buyer.email);
  const { orders } = await person.action(base, "shop.orders");
  assert.deepEqual(
    orders.map((entry) => entry.id),
    [expected.id],
  );
  const { order } = await person.action(base, "shop.order", {
    id: expected.id,
  });
  assert.equal(order.total, expected.total);
  assert.equal(order.items[0].quantity, 2);
}

try {
  await extract(await readFile(archive), scratch);
  const studio = await startStack(
    path.join(scratch, "BuatanMalaysia-AI"),
    "studio",
    "STUDIO_PORT",
    4173,
    "BuatanMalaysia AI",
  );
  const owner = client(studio.origin);
  await owner.json("/api/auth/guest", "POST", {});
  assert.equal((await owner.json("/api/overview")).docker, true);
  assert.equal((await owner.json("/api/overview")).chatGPT, true);
  const attempt = await owner.json("/api/connections/chatgpt/start", "POST", {});
  await owner.json("/api/connections/chatgpt/cancel", "POST", attempt);
  await owner.json("/api/auth/register", "POST", {
    name: "Test studio owner",
    email: "owner@docker-test.invalid",
    password: "isolated-studio-owner",
  });
  const apps = new Map();
  for (const language of ["en", "ms"])
    for (const template of [
      "membership",
      "corporate",
      "sales",
      "shop",
      "system",
    ]) {
      const { id } = await owner.json(
        "/api/projects",
        "POST",
        {
          name: template + " " + language,
          template,
          ...(language === "ms" ? { deploy: true } : {}),
        },
        language,
      );
      const route = "/api/projects/" + id;
      const state = await owner.json(route + "/deployment");
      assert.equal(state.host, "docker");
      const base = state.deployment.path;
      assert.match(base, /^\/apps\/[a-z0-9-]+\/$/);
      const appURL = studio.origin + base;
      const page = await owner.request(base);
      assert.equal(page.status, 200);
      assert.match(await page.text(), /published-app/);
      const bundle = await owner.json(base + "_bundle");
      assert.match(
        bundle.files["index.html"],
        new RegExp('<html[^>]+lang="' + language + '"'),
      );
      assert(
        !Object.keys(bundle.files).some(
          (name) => name.startsWith("data/") || name.startsWith("database/"),
        ),
      );
      await verifyPageUrls(owner, base, bundle.files);
      apps.set(language + "/" + template, {
        base,
        route,
        revision: state.deployment.revision,
      });
      console.log(language + " " + template + "  " + appURL);
    }
  assert.equal(new Set([...apps.values()].map((app) => app.base)).size, 10);
  const exampleZip = await owner.request("/examples/Kelas-Mengaji-Merlimau.zip");
  assert.equal(exampleZip.status, 200);
  assert.match(exampleZip.headers.get("content-type"), /application\/zip/);
  const imported = await owner.request("/api/templates/import", "POST", await exampleZip.arrayBuffer(), "ms", "application/zip");
  assert.equal(imported.status, 201);
  const exampleTemplate = await imported.json();
  const example = await owner.json("/api/templates/" + exampleTemplate.id + "/create", "POST", { name: "Kelas visual", deploy: true });
  const exampleRoute = "/api/projects/" + example.id;
  const exampleApp = (await owner.json(exampleRoute + "/deployment")).deployment.path;
  const { project: originalExample } = await owner.json(exampleRoute);
  const picture = await readFile(new URL("../public/brand/icon.png", import.meta.url));
  const upload = await owner.request(exampleRoute + "/media-upload?name=kelas.png&revision=" + originalExample.revision, "POST", picture, "ms", "image/png");
  assert.equal(upload.status, 201);
  const media = await upload.json();
  const { project: exampleWithImage } = await owner.json(exampleRoute);
  assert.equal(exampleWithImage.files["index.html"], originalExample.files["index.html"]);
  const liveMedia = exampleApp + "_media?file=" + encodeURIComponent(media.path);
  assert.equal((await owner.request(liveMedia)).status, 404);
  const files = {
    ...exampleWithImage.files,
    "index.html": originalExample.files["index.html"].replace("bersama.</em>", "di Merlimau.</em>"),
    "styles.css": originalExample.files["styles.css"].replace("images/kelas-merlimau.webp", media.path),
    "database/schema.json": JSON.stringify(attendanceSchema),
  };
  assert.notEqual(files["index.html"], originalExample.files["index.html"]);
  assert.notEqual(files["styles.css"], originalExample.files["styles.css"]);
  const savedExample = await owner.json(exampleRoute, "PATCH", { revision: media.revision, files });
  assert.equal((await owner.json(exampleApp + "_bundle")).files["index.html"], originalExample.files["index.html"]);
  await owner.json(exampleRoute + "/deployment", "POST", { revision: savedExample.revision });
  assert.equal((await owner.json(exampleApp + "_bundle")).files["index.html"], files["index.html"]);
  assert.deepEqual(Buffer.from(await (await owner.request(liveMedia)).arrayBuffer()), picture);
  const exampleExport = unzipSync(new Uint8Array(await (await owner.request(exampleRoute + "/package")).arrayBuffer()));
  assert.deepEqual(Buffer.from(exampleExport["source/" + media.path]), picture);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(exampleExport["source/database/schema.json"])), attendanceSchema);
  const pupil = client(studio.origin);
  await pupil.action(exampleApp, "signup", { name: "Pelajar", email: "pelajar@example.test", password: "docker-pupil-only" });
  const { row: attendance } = await pupil.action(exampleApp, "tables.create", { table: "attendance", data: { day: "2026-12-06", status: "hadir" } });
  assert.equal((await pupil.action(exampleApp, "tables.list", { table: "attendance" })).rows[0].id, attendance.id);
  console.log("Merlimau visual example, image and published revision  " + studio.origin + exampleApp);
  const draft = await owner.json("/api/projects", "POST", {
    name: "Private draft",
    template: "blank",
    deploy: false,
  });
  assert.equal(
    (await owner.json("/api/projects/" + draft.id + "/deployment")).deployment,
    null,
  );
  const member = apps.get("en/membership"),
    reader = client(studio.origin);
  const dbRoute = member.route + "/database";
  const initialLogin = await owner.json(dbRoute + "/preset/reveal", "POST", {});
  const sampleReader = client(studio.origin);
  await sampleReader.action(member.base, "login", {
    email: initialLogin.preset.email,
    password: initialLogin.password,
  });
  const updatedLogin = await owner.json(dbRoute + "/preset/reset", "POST", {
    version: initialLogin.preset.version,
  });
  assert.equal((await sampleReader.action(member.base, "session")).user, null);
  await sampleReader.action(member.base, "login", {
    email: initialLogin.preset.email,
    password: updatedLogin.password,
  });
  const systemApp = apps.get("ms/system");
  const systemLogin = await owner.json(
    systemApp.route + "/database/preset/reveal",
    "POST",
    { slot: "admin" },
  );
  const systemAdmin = client(studio.origin);
  await systemAdmin.action(systemApp.base, "login", {
    email: systemLogin.preset.email,
    password: systemLogin.password,
  });
  assert.equal(
    (await systemAdmin.action(systemApp.base, "system.overview")).metrics
      .admins,
    1,
  );
  const memberData = {
    name: "Workshop member",
    email: "member@docker-test.invalid",
    password: "docker-workshop-password",
  };
  await reader.action(member.base, "signup", memberData);
  const { resources } = await reader.action(member.base, "members.content");
  assert(resources[0]?.body);
  const record = {
    collection: "reading-check",
    data: { guide: resources[0].id },
  };
  const saved = await reader.action(member.base, "records.save", record);
  const other = apps.get("ms/membership");
  assert.equal((await reader.action(other.base, "session")).user, null);
  assert.equal((await owner.json(other.route + "/deployment")).members, 0);

  const shop = apps.get("ms/shop"),
    shopper = client(studio.origin);
  await shopper.action(shop.base, "signup", buyer);
  const originalOrder = await placeOrder(shopper, shop.base);
  let revision = member.revision,
    latest;
  for (let i = 1; i <= 2; i++) {
    const { project } = await owner.json(member.route);
    assert.equal(project.revision, revision);
    latest = "docker-revision-" + i;
    const files = {
      ...project.files,
      "index.html": project.files["index.html"].replace(
        "</head>",
        '<meta name="smoke-release" content="' + latest + '"></head>',
      ),
    };
    const changed = await owner.json(member.route, "PATCH", {
      revision,
      files,
    });
    revision++;
    assert.equal(changed.revision, revision);
    assert(
      !(await owner.json(member.base + "_bundle")).files["index.html"].includes(
        latest,
      ),
    );
    const published = await owner.json(member.route + "/deployment", "POST", {
      revision,
    });
    assert.equal(published.deployment.path, member.base);
    assert.equal(published.deployment.revision, revision);
    assert(
      (await owner.json(member.base + "_bundle")).files["index.html"].includes(
        latest,
      ),
    );
  }
  await studio.recreate();
  assert.equal((await pupil.action(exampleApp, "tables.list", { table: "attendance" })).rows[0].data.status, "hadir");
  await owner.json(exampleRoute + "/deployment", "DELETE");
  const restored = await owner.json(member.route + "/deployment");
  assert.equal(restored.host, "docker");
  assert.equal(restored.deployment.path, member.base);
  assert.equal(restored.deployment.revision, revision);
  assert.equal(restored.members, 1);
  assert(
    (await owner.json(member.base + "_bundle")).files["index.html"].includes(
      latest,
    ),
  );
  assert.equal(
    (await reader.action(member.base, "session")).user.email,
    memberData.email,
  );
  const restoredRecords = await reader.action(member.base, "records.list", {
    collection: record.collection,
  });
  assert.equal(restoredRecords.records[0].id, saved.id);
  assert.deepEqual(restoredRecords.records[0].data, record.data);
  await verifyOrder(shopper, shop.base, originalOrder);
  console.log(
    "Studio restored two published edits, member data and the order at their original URLs.",
  );

  const exported = await owner.request(shop.route + "/package");
  assert.equal(exported.status, 200);
  const appDir = path.join(scratch, "separate-app");
  await extract(new Uint8Array(await exported.arrayBuffer()), appDir);
  const installed = await startStack(
    appDir,
    "app",
    "APP_PORT",
    4174,
    "published-app",
  );
  assert.notEqual(installed.origin, studio.origin);
  const standalone = client(installed.origin),
    base = "/apps/app/";
  console.log("Standalone shop  " + installed.origin + base);
  const bundle = await standalone.json(base + "_bundle");
  assert.match(bundle.files["index.html"], /lang="ms"/);
  assert(bundle.files["pages/cart.html"]);
  await verifyPageUrls(standalone, base, bundle.files);
  assert.equal((await standalone.action(base, "session")).user, null);
  await standalone.action(base, "signup", buyer);
  assert.deepEqual((await standalone.action(base, "shop.orders")).orders, []);
  const independentOrder = await placeOrder(standalone, base);
  assert.notEqual(independentOrder.id, originalOrder.id);
  await installed.recreate();
  await verifyOrder(standalone, base, independentOrder);
  await verifyOrder(shopper, shop.base, originalOrder);
  console.log(
    "The separately installed app kept its own customer and order after recreation.",
  );
  await installed.stop();
  for (const [key, deployment] of apps) {
    if (key === "ms/shop") continue;
    const [language, template] = key.split("/");
    const download = await owner.request(deployment.route + "/template-export");
    assert.equal(download.status, 200);
    const folder = path.join(scratch, language + "-" + template);
    await extract(new Uint8Array(await download.arrayBuffer()), folder);
    const exportedApp = await startStack(
      folder,
      "app",
      "APP_PORT",
      4174,
      "published-app",
      language + "-" + template,
    );
    const visitor = client(exportedApp.origin);
    const { files } = await visitor.json(base + "_bundle");
    await verifyPageUrls(visitor, base, files);
    assert(files["index.html"].includes('lang="' + language + '"'));
    if (template === "membership") {
      await visitor.action(base, "signup", memberData);
      assert(
        (await visitor.action(base, "members.content")).resources.length > 0,
      );
    } else if (template === "corporate") {
      const services = await visitor.action(base, "content.list", {
        collection: "services",
      });
      assert(services.items.length > 0);
      assert(
        (
          await visitor.action(base, "enquiry", {
            name: "Studio test",
            email: "studio@docker-test.invalid",
            topic: services.items[0].id,
            message: "A project enquiry",
          })
        ).id,
      );
    } else if (template === "sales") {
      const { items } = await visitor.action(base, "content.list", {
        collection: "editions",
      });
      const edition = items[0];
      const reservation = await visitor.action(base, "sales.reserve", {
        name: "Studio test",
        email: "studio@docker-test.invalid",
        edition: edition.id,
        quantity: 1,
        initials: "AR",
        quotedTotal: edition.price + edition.initialsPrice,
        requestId: randomUUID(),
      });
      assert.equal(reservation.total, edition.price + edition.initialsPrice);
    } else if (template === "system") {
      await visitor.action(base, "signup", memberData);
      const note = await visitor.action(base, "records.save", {
        collection: "laras-documents",
        data: {
          title: "Docker document",
          body: "Saved in the standalone installation",
        },
      });
      assert.equal(
        (
          await visitor.action(base, "records.list", {
            collection: "laras-documents",
          })
        ).records[0].id,
        note.id,
      );
      assert.equal(
        (await visitor.action(base, "billing.options")).plans[0].price,
        4900,
      );
    } else {
      await visitor.action(base, "signup", buyer);
      await verifyOrder(visitor, base, await placeOrder(visitor, base));
    }
    console.log("Standalone " + key + "  " + exportedApp.origin + base);
    await exportedApp.stop();
  }
  const otherOwner = client(studio.origin);
  await otherOwner.json("/api/auth/guest", "POST", {});
  const separate = await otherOwner.json("/api/projects", "POST", {
    name: "Separate workspace",
    template: "blank",
    deploy: true,
  });
  const separateApp = (
    await otherOwner.json("/api/projects/" + separate.id + "/deployment")
  ).deployment;
  assert.equal((await owner.json("/api/system")).canShutdown, true);
  assert.equal(
    (await owner.request("/api/system/shutdown", "POST", {})).status,
    400,
  );
  const controlCode = await studio.compose(
    "exec",
    "-T",
    "studio",
    "npm",
    "run",
    "--silent",
    "system:code",
  );
  await owner.json("/api/system/unlock", "POST", { code: controlCode });
  assert.equal((await owner.json("/api/system")).active, 11);
  assert.equal((await otherOwner.json("/api/system")).active, 1);
  const deactivated = await owner.json("/api/system/deactivate", "POST", {
    scope: "installation",
  });
  assert.equal(deactivated.changed, 11);
  for (const app of [...apps.values(), { base: separateApp.path }])
    assert.equal((await owner.request(app.base)).status, 404);
  await owner.json(member.route + "/deployment", "POST", { revision });
  await owner.json("/api/system/lock", "POST", {});
  assert.equal((await owner.json("/api/system")).operator, false);
  const stopping = await owner.request("/api/system/shutdown", "POST", { confirm: true });
  assert.equal(stopping.status, 202);
  assert.equal((await stopping.json()).stopping, true);
  for (let attempt = 0; attempt < 25; attempt++) {
    if (
      await studio.compose(
        "ps",
        "--all",
        "--status",
        "exited",
        "--quiet",
        "studio",
      )
    )
      break;
    await delay(400);
  }
  await delay(1200);
  assert.equal(
    await studio.compose(
      "ps",
      "--all",
      "--format",
      "{{.State}} {{.ExitCode}}",
      "studio",
    ),
    "exited 0",
  );
  await assert.rejects(
    fetch(studio.origin, { signal: AbortSignal.timeout(1500) }),
  );
  assert((await studio.launcher("start")).includes(studio.origin));
  await waitForPage(studio.origin, "BuatanMalaysia AI");
  assert.equal((await owner.json("/api/system")).operator, false);
  assert.equal((await owner.request(separateApp.path)).status, 404);
  assert.equal(
    (await reader.action(member.base, "session")).user.email,
    memberData.email,
  );
  assert.equal((await owner.json(dbRoute + "/members")).total, 2);
  await studio.launcher("off");
  await assert.rejects(fetch(studio.origin, { signal: AbortSignal.timeout(1500) }));
  assert((await studio.launcher("start")).includes(studio.origin));
  assert.equal((await owner.json(dbRoute + "/members")).total, 2);
  console.log(
    "Host controls and the terminal off command stopped the isolated Studio. Starting it restored its URL, saved login and publication choices.",
  );
} finally {
  const failures = [];
  for (const { compose, name } of active.reverse()) {
    try {
      await compose("down", "--volumes", "--remove-orphans", "--rmi", "local");
    } catch (error) {
      failures.push(
        new Error("Failed to clean isolated stack " + name, { cause: error }),
      );
    }
  }
  await rm(scratch, { recursive: true, force: true });
  if (failures.length)
    throw new AggregateError(failures, "Docker smoke cleanup failed");
}
