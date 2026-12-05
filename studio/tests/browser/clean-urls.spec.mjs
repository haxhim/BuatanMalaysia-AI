import { expect, test } from "@playwright/test";

const home = `<!doctype html><html><body><h1>Home</h1>
<a href="pages/contact.html?from=home#form">Get in touch</a>
<a href="pages/contact/">Contact alias</a><a href="guide/index.html">Handbook</a><a href="/guide.html">Guide overview</a>
<a href="https://example.org/report.html?day=1">External report</a>
<a href="docs/catalog.txt">Download catalog</a>
<script>const link=document.createElement("a"); link.href="pages/New%20lead.html"; link.textContent="New lead"; document.body.append(link);</script></body></html>`;
const contact = `<!doctype html><html><body><h1>Contact</h1><p id="query"></p>
<label id="form">Message <input></label><a href="#footer">Jump down</a>
<div style="height:125vh"></div><h2 id="footer">Footer</h2>
<button onclick="StudioApp.navigate('../guide/index.html?chapter=2#next')">Read handbook</button>
<a href="../index.html">Home</a><script>document.querySelector("#query").textContent=StudioApp.query</script></body></html>`;
const files = {
  "index.html": home,
  "pages/contact.html": contact,
  "pages/New lead.html": "<h1>New lead</h1>",
  "guide.html": "<h1>Guide overview</h1>",
  "guide/index.html":
    '<h1 id="next">Handbook</h1><a href="chapter.html">Chapter</a><a href="../index.html">Home</a>',
  "guide/chapter.html": "<h1>Chapter</h1>",
  "docs/catalog.txt": "Editable download",
};
async function project(page, baseURL) {
  const headers = { origin: baseURL, "x-studio-request": "1" };
  expect(
    (await page.request.post("/api/auth/guest", { headers, data: {} })).ok(),
  ).toBe(true);
  const created = await page.request.post("/api/projects", {
    headers,
    data: { name: "Legacy site", template: "blank", deploy: false },
  });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  const path = "/api/projects/" + id;
  const result = await (await page.request.get(path)).json();
  const saved = await page.request.patch(path, {
    headers,
    data: { files, revision: result.project.revision },
  });
  expect(saved.ok()).toBe(true);
  const { revision } = await saved.json();
  const deploy = await page.request.post(path + "/deployment", {
    headers,
    data: { revision },
  });
  expect(deploy.ok()).toBe(true);
  const { deployment } = await deploy.json();
  return { id, base: deployment.path };
}

test("published links, SDK navigation, bookmarks and history use clean public pages", async ({
  page,
  baseURL,
}) => {
  const { base } = await project(page, baseURL);
  const canonical = (route) => new URL(base + route, baseURL).href;
  const frame = page.frameLocator("#published-app");
  const link = (name) => frame.getByRole("link", { name, exact: true });
  await page.goto(base + "index.html");
  await expect(page).toHaveURL(canonical(""));
  await expect(link("Get in touch")).toHaveAttribute(
    "href",
    base + "pages/contact?from=home#form",
  );
  await expect(link("Contact alias")).toHaveAttribute(
    "href",
    base + "pages/contact",
  );
  await expect(link("Handbook")).toHaveAttribute("href", base + "guide/");
  await expect(link("Guide overview")).toHaveAttribute("href", base + "guide");
  await expect(link("New lead")).toHaveAttribute(
    "href",
    base + "pages/New%20lead",
  );
  await expect(link("External report")).toHaveAttribute(
    "href",
    "https://example.org/report.html?day=1",
  );
  await expect(link("Download catalog")).toHaveAttribute(
    "href",
    "docs/catalog.txt",
  );
  await link("Get in touch").click();
  await expect(page).toHaveURL(canonical("pages/contact?from=home#form"));
  await expect(frame.locator("#query")).toHaveText("?from=home");
  await frame.getByLabel("Message").fill("Still here");
  await link("Jump down").click();
  await expect(page).toHaveURL(canonical("pages/contact?from=home#footer"));
  await expect(frame.getByLabel("Message")).toHaveValue("Still here");
  await expect(frame.locator("#footer")).toBeInViewport();
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(canonical("pages/contact?from=home#form"));
  await expect(frame.getByLabel("Message")).toHaveValue("Still here");
  await page.evaluate(() => history.forward());
  await expect(page).toHaveURL(canonical("pages/contact?from=home#footer"));
  await frame.getByRole("button", { name: "Read handbook" }).click();
  await expect(page).toHaveURL(canonical("guide/?chapter=2#next"));
  await expect(link("Chapter")).toHaveAttribute("href", base + "guide/chapter");
  await link("Chapter").click();
  await expect(page).toHaveURL(canonical("guide/chapter"));
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(canonical("guide/?chapter=2#next"));
  await expect(frame.getByRole("heading", { name: "Handbook" })).toBeVisible();
  await page.evaluate(() => history.forward());
  await expect(page).toHaveURL(canonical("guide/chapter"));
  await expect(frame.getByRole("heading", { name: "Chapter" })).toBeVisible();
  await page.goto(base + "pages/New%20lead.html?origin=bookmark#hello");
  await expect(page).toHaveURL(
    canonical("pages/New%20lead?origin=bookmark#hello"),
  );
  await expect(frame.getByRole("heading", { name: "New lead" })).toBeVisible();
});

test("the builder and saved preview show clean routes while edits still target HTML source", async ({
  page,
  baseURL,
}) => {
  const { id } = await project(page, baseURL);
  const preview = "#/preview/" + id + "/";
  const frame = page.frameLocator('iframe[title="Application preview"]');
  const picker = page.getByLabel("Preview page", { exact: true });
  await page.goto("/?lang=en#/project/" + id);
  await expect(picker.locator("option")).toHaveText([
    "/",
    "/guide",
    "/guide/chapter",
    "/guide/",
    "/pages/contact",
    "/pages/New lead",
  ]);
  await expect(
    frame.getByRole("link", { name: "Get in touch" }),
  ).toHaveAttribute("href", "/" + preview + "pages/contact?from=home#form");
  await picker.selectOption("guide/");
  await expect(frame.getByRole("heading", { name: "Handbook" })).toBeVisible();
  await frame.getByRole("link", { name: "Chapter" }).click();
  await expect(picker).toHaveValue("guide/chapter");
  await expect(
    page.getByRole("link", { name: "Open saved preview" }),
  ).toHaveAttribute("href", "/" + preview + "guide/chapter");
  await page.evaluate(() => history.back());
  await expect(picker).toHaveValue("guide/");
  await expect(frame.getByRole("heading", { name: "Handbook" })).toBeVisible();
  await page.evaluate(() => history.forward());
  await expect(picker).toHaveValue("guide/chapter");
  await expect(frame.getByRole("heading", { name: "Chapter" })).toBeVisible();
  await page.goto("/" + preview + "pages/contact.html?from=legacy#form");
  await expect(page).toHaveURL(
    new URL("/" + preview + "pages/contact?from=legacy#form", baseURL).href,
  );
  await expect(frame.locator("#query")).toHaveText("?from=legacy");
  await frame.getByLabel("Message").fill("Preserved");
  await frame.getByRole("link", { name: "Jump down" }).click();
  await expect(page).toHaveURL(
    new URL("/" + preview + "pages/contact?from=legacy#footer", baseURL).href,
  );
  await expect(frame.getByLabel("Message")).toHaveValue("Preserved");
  await frame.getByRole("button", { name: "Read handbook" }).click();
  await expect(page).toHaveURL(
    new URL("/" + preview + "guide/?chapter=2#next", baseURL).href,
  );
  await expect(frame.getByRole("heading", { name: "Handbook" })).toBeVisible();
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(
    new URL("/" + preview + "pages/contact?from=legacy#footer", baseURL).href,
  );
  await expect(frame.getByRole("heading", { name: "Contact" })).toBeVisible();
  const saved = await (await page.request.get("/api/projects/" + id)).json();
  expect(saved.project.files["index.html"]).toBe(home);
  expect(saved.project.files["pages/contact.html"]).toBe(contact);
});
