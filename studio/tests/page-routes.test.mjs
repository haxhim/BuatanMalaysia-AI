import assert from "node:assert/strict";
import test from "node:test";
import { pageFile, pageRoute } from "../public/app-files.js";
import { billingPortalFiles } from "../shared/billing-portal.js";
import { templatesFor } from "../shared/templates.js";

test("public routes map to source pages without exposing private or non-page files", () => {
  const files = Object.fromEntries([
    "index.html", "home.html", "guides.html", "guides/index.html", "guides/first lesson.html",
    "info/index.html", "private.js", "data/index.html", "database/private.html",
  ].map(name => [name, ""]));
  for (const [file, route] of [
    ["index.html", ""], ["home.html", "home"], ["guides.html", "guides"],
    ["guides/index.html", "guides/"], ["guides/first lesson.html", "guides/first lesson"],
    ["info/index.html", "info/"],
  ]) {
    assert.equal(pageRoute(file), route);
    assert.equal(pageFile(files, "/" + route), file);
    assert.equal(pageFile(files, file), file);
  }
  assert.equal(pageFile(files, "info"), "info/index.html");
  assert.equal(pageFile(files, "home/"), "home.html");
  for (const path of ["unknown", "data", "data/", "database/private", "private.js", "../index.html", "//home"]) {
    assert.equal(pageFile(files, path), null, path);
  }
});

test("every local navigation link in every English and Malay starter leads to a clean page", () => {
  const origin = "https://example.test";
  for (const language of ["en", "ms"]) {
    for (const [template, starter] of Object.entries(templatesFor(language))) {
      const files = billingPortalFiles(starter.files, template);
      assert.equal(pageFile(files, "/"), "index.html", language + "/" + template);
      for (const [file, html] of Object.entries(files).filter(([name]) => name.endsWith(".html"))) {
        const base = new URL(pageRoute(file), origin + "/");
        for (const [, href] of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/gi)) {
          const url = new URL(href, base);
          if (url.origin !== origin) continue;
          const path = decodeURIComponent(url.pathname);
          const source = pageFile(files, path);
          const link = language + "/" + template + "/" + file + " -> " + href;
          assert.ok(source, link);
          assert.equal("/" + pageRoute(source), path, link);
        }
      }
    }
  }
});
