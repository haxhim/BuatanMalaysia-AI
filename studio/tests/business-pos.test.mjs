import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Script } from "node:vm";
import { businessPos } from "../shared/business-pos.js";
import { dbOps, safeFiles } from "../server/core.js";
import { publicFiles, validateApp } from "../server/app-data.js";
import { publishedApp } from "../server/deployment.js";
import { localDatabase } from "../server/local-db.mjs";

const base = "https://pos.test/apps/register/";
const product = "pos-products", ledger = "pos-sales";
const account = () => ({
  name: "Kedai Melur",
  email: randomUUID() + "@example.test",
  password: randomUUID(),
});

async function setup(t, language) {
  const folder = mkdtempSync(join(tmpdir(), "business-pos-"));
  let env = localDatabase(folder);
  t.after(() => {
    env.close();
    rmSync(folder, { recursive: true, force: true });
  });
  const db = dbOps(env.DB);
  const { name, description, files } = businessPos(language);
  const source = JSON.stringify(safeFiles(files));
  await db.run("INSERT INTO users(id,name,institution,role,created) VALUES('owner','Owner','personal','student',0)");
  await db.run(
    "INSERT INTO projects(id,owner,name,description,template,files,updated) VALUES('pos','owner',?,?,'blank',?,0)",
    name, description, source,
  );
  await db.run("INSERT INTO deployments(project,id,files,revision,updated) VALUES('pos','register',?,1,0)", source);
  function visitor() {
    let cookie = "";
    return async (action, payload = {}, status = 200) => {
      const response = await publishedApp(new Request(base + "_api", {
        method: "POST", headers: { "x-app-request": "1", "content-type": "application/json", cookie },
        body: JSON.stringify({ action, payload }),
      }), env);
      cookie = response.headers.get("set-cookie")?.split(";")[0] || cookie;
      assert.equal(response.status, status, action);
      return response.json();
    };
  }
  return {
    visitor,
    db,
    serve: request => publishedApp(request, env),
    reopen() {
      env.close();
      env = localDatabase(folder);
    },
  };
}

test("Business POS is an independent bilingual blank app with no public inventory or credentials", () => {
  for (const language of ["ms-MY", "en"]) {
    const { name, description, files } = businessPos(language);
    assert.match(name, /POS/);
    assert.ok(description);
    validateApp(safeFiles(files));
    new Script(files["app.js"]);
    assert.deepEqual(Object.keys(publicFiles(files)).sort(), ["app.js", "index.html", "styles.css"]);
    assert.deepEqual(JSON.parse(files["database/collections.json"]).collections, {});
    assert.deepEqual(JSON.parse(files["database/schema.json"]).tables, {});
    assert.match(files["index.html"], language === "en" ? /lang="en"/ : /lang="ms"/);
    assert.match(files["README.md"], language === "en" ? /Create a POS account/ : /Daftar akaun POS/);
    assert.match(files["AGENTS.md"], /pos-products[\s\S]+pos-sales/);
    assert.match(files["AGENTS.md"], /pos\.catalog/);
    assert.match(files["app.js"], /request\("pos\.catalog", \{\}\)/);
    assert.doesNotMatch(files["app.js"], /innerHTML|localStorage|sessionStorage|fetch\(|shop\.pay|billing\.|https?:/);
    assert.doesNotMatch(files["index.html"], /<input[^>]*password[^>]*value=|(?:href|src)="https?:/i);
    assert.match(files["styles.css"], /@media print/);
  }
});

test("Live SQLite persists private sales and products across sessions and a host restart", async t => {
  const host = await setup(t, "ms");
  const first = host.visitor(), other = host.visitor(), owner = account();
  const { user } = await first("signup", owner);
  const data = { name: "Produk sulit " + randomUUID(), price: 310 };
  const { id } = await first("records.save", { collection: product, data });
  const sale = {
    id: randomUUID(), collection: ledger,
    data: { shop: owner.name, created: Date.now(), items: [{ ...data, id, quantity: 2 }], total: 620, cash: 1000, change: 380 },
  };
  await first("records.save", sale);
  await first("records.save", sale);
  await first("records.save", { collection: product, id, data: { ...data, price: 420 } });
  for (const collection of [product, ledger]) {
    await other("records.list", { collection }, 403);
    await other("records.save", { collection, data }, 403);
  }
  await other("signup", account());
  for (const row of [{ id, collection: product, data }, sale]) {
    assert.equal((await other("records.list", { collection: row.collection })).total, 0);
    await other("records.save", row, 404);
    await other("records.remove", row, 404);
  }
  const bundle = await (await host.serve(new Request(base + "_bundle"))).text();
  for (const privateText of [data.name, owner.email, owner.password, owner.name, sale.id])
    assert.ok(!bundle.includes(privateText));
  await first("logout");
  await first("records.list", { collection: product }, 403);
  host.reopen();
  const next = host.visitor();
  assert.equal((await next("login", owner)).user.id, user.id);
  assert.equal((await next("records.list", { collection: product })).records[0].data.price, 420);
  const sales = await next("records.list", { collection: ledger });
  assert.equal(sales.total, 1);
  assert.deepEqual(sales.records[0].data, sale.data);
});

test("Only signed-in cashiers at linked counters see retail fields and stale prices cannot be recorded", async t => {
  const {db,visitor} = await setup(t,"en");
  const cashier = visitor();
  const product = {id:"tea",name:"Tea",priceSen:400,description:"Owner notes"};
  const state = JSON.stringify({panel:{catalog:[product],sales:[{title:"private"}]}});
  await db.run("INSERT INTO user_integrations(id,owner,module_id,source,digest,manifest,state,updated) VALUES('store','owner','buma-business','local','test','{}',?,0)",state);
  await db.run("INSERT INTO business_library(integration,kind,id,name,price_sen,description) VALUES('store','products',?,?,?,?)",product.id,product.name,product.priceSen,product.description);
  const files = businessPos("en").files;
  files["data/buma-pos.json"] = JSON.stringify({version:1});
  await db.run("UPDATE deployments SET files=? WHERE project='pos'",JSON.stringify(files));
  await cashier("pos.catalog",{},403);
  await cashier("signup",account());
  assert.deepEqual(await cashier("pos.catalog"), {products:[]});
  await db.run("INSERT INTO business_counters(project,integration) VALUES('pos','store')");
  assert.deepEqual(await cashier("pos.catalog"), {products:[{id:"tea",name:"Tea",priceSen:400}]});
  const sale={collection:ledger,data:{items:[{id:"tea",name:"Tea",shared:true,price:400,quantity:1}]}};
  await cashier("records.save",sale);
  await db.run("UPDATE business_library SET price_sen=450,revision=revision+1 WHERE integration='store'");
  await cashier("records.save",sale,409);
  await db.run("UPDATE user_integrations SET enabled=0 WHERE id='store'");
  assert.deepEqual(await cashier("pos.catalog"),{products:[]});
  await cashier("records.save",sale,409);
  assert.equal((await cashier("records.list",{collection:ledger})).total,1);
});

// Optional UI checks exercise the real host bridge and published iframe, with no Studio server or build.
// BUMA_POS_BROWSER=chrome,firefox,webkit node --test tests/business-pos.test.mjs
for (const engine of (process.env.BUMA_POS_BROWSER || "").split(",").filter(Boolean)) {
  test("POS checkout in the published sandbox · " + engine, async t => {
    const playwright = await import("@playwright/test");
    const { default: config } = await import("../playwright.config.mjs");
    const { use } = config.projects.find(project => project.name.toLowerCase() === engine);
    const browser = await playwright[use.browserName].launch({ channel: use.channel, ...use.launchOptions });
    t.after(() => browser.close());
    for (const language of ["en", "ms"]) {
      await t.test(language, async t => {
        const host = await setup(t, language);
        const mobile = language === "ms";
        const page = await browser.newPage({ viewport: { width: mobile ? 375 : 1260, height: 830 } });
        page.setDefaultTimeout(6500);
        const problems = [];
        const attempts = [];
        let sharedCatalog = null;
        page.on("pageerror", error => problems.push(error.message));
        // A loopback server lets every engine process the real HttpOnly Set-Cookie headers.
        const server = createServer(async (req, res) => {
          const url = new URL(req.url, origin);
          if (["/app-runtime.js", "/app-files.js"].includes(url.pathname)) {
            res.writeHead(200, { "Content-Type": "text/javascript" });
            return res.end(readFileSync(new URL("../public" + url.pathname, import.meta.url)));
          }
          let raw = "";
          req.setEncoding("utf8");
          for await (const chunk of req) raw += chunk;
          const body = raw && JSON.parse(raw);
          // Model an older export, a connected counter and a failed refresh independently of Studio.
          if (body?.action === "pos.catalog") {
            res.writeHead(sharedCatalog ? 200 : 404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify(sharedCatalog
              ? { products: sharedCatalog }
              : { error: "App action unavailable." }));
          }
          const response = await host.serve(new Request(url, {
            method: req.method, headers: req.headers, body: raw || undefined,
          }));
          if (body?.action === "records.save" && body.payload.collection === ledger) {
            attempts.push(body.payload);
            // Simulate a lost reply after SQLite committed the sale.
            if (attempts.length === 1) {
              res.writeHead(503, { "Content-Type": "application/json" });
              return res.end('{"error":"Offline"}');
            }
          }
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(await response.text());
        });
        await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
        const origin = "http://127.0.0.1:" + server.address().port;
        t.after(async () => {
          await page.close();
          server.close();
        });
        await page.route(url => url.origin !== origin, route => {
          problems.push(route.request().url());
          return route.abort();
        });
        await page.goto(origin + new URL(base).pathname);
        const frame = page.frameLocator("#published-app");
        const find = selector => frame.locator(selector);
        const click = selector => find(selector).click();
        const fill = (selector, value) => find(selector).fill(value);
        const text = selector => find(selector).innerText();
        const fits = async () => {
          assert.ok(await find("html").evaluate(el => el.scrollWidth <= el.clientWidth), "Horizontal overflow");
        };
        const shop = account();
        const authenticate = async (who, signup) => {
          if (signup) {
            await click("#switch");
            await fill("#store", who.name);
          }
          await fill("[name=email]", who.email);
          await fill("#password", who.password);
          await click("#enter");
          await find("#app").waitFor();
        };
        await find("#welcome").waitFor();
        await fits();
        await authenticate(shop, true);
        assert.ok(await find("#sources").isHidden());
        await fits();
        await click("#new-product");
        await fill("#product-name", "Kopi <b>O</b>");
        await fill("#price", "1.005");
        await click("#product-form .primary");
        await find("#product-error").waitFor();
        await fill("#price", "3,10");
        await click("#product-form .primary");
        await find(".pick").waitFor();
        await fill("#search", "zzz");
        await find("#no-match").waitFor();
        await fill("#search", "KOPI");
        assert.equal(await text(".pick strong"), "Kopi <b>O</b>");
        await click(".pick");
        assert.ok(await find("#empty-basket").isHidden());
        await click(".stepper button:last-child");
        assert.equal(await text("#total"), "RM 6.20");
        await fill("#cash", "6.19");
        assert.ok(await find("#checkout").isDisabled());
        assert.equal(await text("#balance"), "RM 0.01");
        await click("#exact");
        assert.equal(await text("#balance"), "RM 0.00");
        await fill("#cash", "10");
        assert.equal(await text("#balance"), "RM 3.80");
        await click("#checkout");
        await find("#notice").waitFor();
        await click("#checkout");
        await find("#receipt").waitFor();
        assert.equal(attempts.length, 2);
        assert.deepEqual(attempts[1], attempts[0]);
        assert.match(await text("#paper"), /RM 3\.80/);
        await click("#print");
        await find("#print-help").waitFor();
        await page.emulateMedia({ media: "print" });
        assert.ok(await find("#paper").isVisible());
        assert.ok(await find("#print").isHidden());
        assert.ok(await find("#app").isHidden());
        if (engine === "chrome") {
          const pdf = await page.pdf({ format: "A4" });
          assert.ok(pdf.length > 5000, "Receipt rendered in a browser PDF");
        }
        await page.emulateMedia({ media: "screen" });
        await fits();
        await click("#done");
        await find("#empty-basket").waitFor();
        await click(".pick");
        await click("#exact");
        await click(".edit");
        await fill("#price", "4.50");
        await click("#product-form .primary");
        await find("#editor").waitFor({ state: "hidden" });
        assert.equal(await text("#total"), "RM 4.50");
        assert.equal(await find("#cash").inputValue(), "");
        await click(".stepper button:first-child");
        await find("#empty-basket").waitFor();
        assert.ok(await find("#checkout").isDisabled());
        await page.reload();
        await find(".pick").waitFor();
        assert.equal(await text(".price"), "RM 4.50");
        await click("#history-tab");
        await find(".sale").waitFor();
        await fits();
        assert.equal(await text("#all-sales"), "RM 6.20");
        assert.equal(await text("#sale-count"), "1");
        await click(".sale");
        assert.match(await text("#paper"), /2 × RM 3\.10/);
        await click("#done");
        // Force pagination. None of these earlier sales should inflate today's figure.
        const prior = { ...attempts[0].data, created: Date.UTC(2020, 0, 2) };
        const { member } = await host.db.one("SELECT member FROM app_records WHERE id=?", attempts[0].id);
        await host.db.batch(Array.from({ length: 200 }, () => [
          "INSERT INTO app_records(id,project,stage,member,collection,data,updated) VALUES(?,'pos','live',?,?,?,?)",
          randomUUID(), member, ledger, JSON.stringify(prior), prior.created,
        ]));
        await click("#counter-tab");
        await click("#history-tab");
        await find("#more").waitFor();
        assert.equal(await text("#sale-count"), "201");
        assert.equal(await text("#today"), "RM 6.20");
        assert.equal(await text("#all-sales"), "RM 1,246.20");
        await click("#more");
        assert.equal(await find(".sale").count(), 60);
        await click("#logout");
        await find("#welcome").waitFor();
        assert.doesNotMatch(await find("body").textContent(), /Kedai Melur|Kopi <b>/);
        await authenticate(account(), true);
        await find("#empty").waitFor();
        await click("#history-tab");
        await find("#no-sales").waitFor();
        assert.equal(await text("#all-sales"), "RM 0.00");
        await click("#logout");
        // Identical IDs represent distinct products in the shared and private catalogs.
        const shared = { id: prior.items[0].id, name: "Teh " + "M".repeat(90), priceSen: 200 };
        sharedCatalog = [shared];
        await authenticate(shop, false);
        await find("#sources").waitFor();
        const sharedPick = '[data-origin="shared"] .pick';
        const privatePick = '[data-origin="private"] .pick';
        assert.equal(await find('.card[data-origin="shared"] .edit').count(), 0);
        assert.equal(await find(".pick").count(), 2);
        await click(sharedPick);
        await click(privatePick);
        assert.equal(await text("#total"), "RM 6.50");
        await click('[data-cash="10"]');
        shared.priceSen = 250;
        await click("#checkout");
        await find("#review").waitFor();
        assert.equal(attempts.length, 2);
        assert.ok(await find("#checkout").isDisabled());
        assert.equal(await text("#total"), "RM 6.50");
        await click("#review");
        assert.equal(await text("#total"), "RM 7.00");
        assert.equal(await find("#cash").inputValue(), "");
        sharedCatalog = null;
        await click("#exact");
        await click("#checkout");
        await find("#catalog-error").waitFor();
        assert.equal(attempts.length, 2);
        sharedCatalog = [shared];
        await click("#checkout");
        await find("#receipt").waitFor();
        assert.equal(attempts.length, 3);
        assert.deepEqual(attempts[2].data.items.map(i => [i.price, !!i.shared]), [[250, true], [450, false]]);
        const privateStock = await host.db.all("SELECT data FROM app_records WHERE member=? AND collection=?", member, product);
        assert.deepEqual(privateStock.map(r => JSON.parse(r.data)), [{ name: "Kopi <b>O</b>", price: 450 }]);
        await click("#done");
        await click(sharedPick);
        sharedCatalog = [];
        await click("#refresh-catalog");
        await find("#review").waitFor();
        await click("#review");
        await find("#empty-basket").waitFor();
        await click("#history-tab");
        await find("#history").waitFor();
        await fill("#find-sale", "Teh");
        assert.equal(await find(".sale").count(), 1);
        await click(".sale");
        assert.match(await text("#paper"), /RM 2\.50/);
        await click("#done");
        await click("#counter-tab");
        // Revoking the app session must clear the UI before accepting a stale write.
        await host.db.run("DELETE FROM app_visitors WHERE member=?", member);
        await click(".pick");
        await click("#exact");
        await click("#checkout");
        await find("#welcome").waitFor();
        assert.equal(attempts.length, 3);
        assert.doesNotMatch(await find("body").textContent(), /Kedai Melur|Kopi <b>/);
        assert.deepEqual(problems, []);
      });
    }
  });
}
