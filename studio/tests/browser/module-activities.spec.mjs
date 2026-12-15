import { expect, test } from "@playwright/test";
import { moduleDocument } from "../../shared/module-project.js";

const words = (en, ms) => ({ en, ms });
const templates = ["quiz", "cards", "sequence", "budget", "board", "checklist"].map((activity) => ({
  id: activity,
  activity,
  name: words("Activity", "Aktiviti"),
  goal: words("Complete two steps", "Selesaikan dua langkah"),
  items: [1, 2].map((i) => ({
    text: words("Step " + i, "Langkah " + i),
    detail: words("Hint " + i, "Petunjuk " + i),
    ...(activity === "budget" ? { amount: i * 10 } : {}),
    ...(activity === "quiz" ? {
      choices: [words("Yes", "Ya"), words("No", "Tidak")],
      answer: i - 1,
    } : {}),
  })),
}));
const pack = { name: "Buma", theme: "sun", workspace: "kids", templates };

for (const [lang, width] of [["ms", 680], ["en", 320]]) {
  test("All six activities run offline in an opaque frame at " + width + "px", async ({ page }) => {
    const errors = [], requests = [];
    page.on("pageerror", (error) => errors.push(error.message));
    // Anchor srcdoc to a local document. Some Chromium builds crash when a
    // sandboxed frame is assigned to the initial, site-less about:blank.
    await page.route("**/activity-test", route => route.fulfill({
      contentType: "text/html", body: "<!doctype html><body></body>",
    }));
    await page.goto("/activity-test");
    page.on("request", (request) => requests.push(request.url()));
    await page.context().setOffline(true);
    await page.setContent('<iframe sandbox="allow-scripts" height="540" width="' + width + '"></iframe>');
    const frame = page.frameLocator("iframe");
    const find = (selector) => frame.locator(selector);
    const count = find("#count");

    for (const { id, items } of templates) {
      await test.step(id, async () => {
        await page.locator("iframe").evaluate((iframe, html) => new Promise((resolve) => {
          iframe.onload = () => resolve();
          iframe.srcdoc = html;
        }), moduleDocument(pack, id, lang));
        expect(await find("html").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        const reset = frame.getByRole("button", { name: lang === "ms" ? "Set semula" : "Reset" });
        if (id === "budget") {
          await expect(find("#remaining")).toHaveText("RM 0");
          await find("#limit").fill("25");
          await expect(find("#over")).toBeVisible();
          await expect(find("#remaining")).toHaveText("RM 5");
          await find(".cost").last().fill("-1");
          await expect(frame.getByRole("alert")).toBeVisible();
          await find(".cost").last().fill("5");
          await expect(find("#left")).toBeVisible();
          await expect(find("#remaining")).toHaveText("RM 10");
          await reset.click();
          await expect(find("#remaining")).toHaveText("RM 0");
          return;
        }
        await expect(count).toHaveText("0 / 2");
        if (id === "quiz") {
          await find("article:visible .answers button").first().click();
          await expect(find("article:visible .correct")).toBeVisible();
          await find("article:visible .feedback button").click();
          await find("article:visible .answers button").first().click();
          await expect(find("article:visible .incorrect")).toContainText(items[1].choices[1][lang]);
          await find("article:visible .feedback button").click();
          await expect(find("#score")).toHaveText("1 / 2");
        }
        if (id === "cards") {
          const flash = find("article:visible .flash");
          await flash.press("Enter");
          await expect(flash).toContainText(items[0].detail[lang]);
          await find("#again").click();
          for (const item of items.slice().reverse()) {
            await expect(flash).toContainText(item.text[lang]);
            await flash.click();
            await find("#got").click();
          }
        }
        if (id === "sequence") {
          await find("#check").click();
          await expect(find("#hint")).toBeVisible();
          await find(".up").last().click();
          await expect(find("li").first()).toContainText(items[0].text[lang]);
          await find("#check").click();
        }
        if (id === "board") {
          const first = find(".lane").first().getByRole("combobox").first();
          await first.selectOption({ index: 1 });
          await find(".lane").nth(1).getByRole("combobox").selectOption({ index: 2 });
          await first.selectOption({ index: 2 });
          await expect(find(".lane").last().locator("article")).toHaveCount(2);
        }
        if (id === "checklist") {
          await frame.getByRole("checkbox").first().check();
          await expect(count).toHaveText("1 / 2");
          await frame.getByRole("checkbox").last().check();
        }
        await expect(count).toHaveText("2 / 2");
        await expect(find("#finish")).toBeVisible();
        await find("#repeat").click();
        await expect(count).toHaveText("0 / 2");
      });
    }
    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
  });
}
