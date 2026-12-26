import { test, expect } from "@playwright/test";
import {demoBooks,todayMY} from "../../client/modules/business/model.js";
import { directory } from "../../client/modules/business/SuiteHomeData.js";

test("Business opens every department on desktop and mobile without navigating away",async ({page},info)=>{
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto("/?lang=en#/business");
  const tools=page.locator(".bs-directory [data-tool]");
  await expect(tools).toHaveCount(27);
  expect(directory.size).toBe(27);
  const capture=async name=>{
    if(process.env.BUSINESS_SHOTS && info.project.name==="Chrome")
      await page.screenshot({path:process.env.BUSINESS_SHOTS+"/"+name+".png"});
  };
  await page.evaluate(()=>document.fonts.ready);
  await capture("overview");
  await page.locator(".bs-launch").click();
  await expect(page.locator(".bs-dialog[open] [data-tool]")).toHaveCount(27);
  await capture("directory");
  await page.keyboard.press("Escape");
  await expect(page.locator(".bs-dialog .bs-directory")).toHaveCount(0);
  await page.locator(".bs-directory [data-tool=ceo]").click();
  const picker=page.locator(".bs-bar select");
  for(const width of [1440,375]){
    await page.setViewportSize({width,height:width===375?810:960});
    for(const [id,tool] of directory){
      await picker.selectOption(id);
      await expect(picker).toHaveValue(id);
      await expect(page.locator(".bs-bar")).toHaveAttribute("data-division",tool.group);
      await expect(page.locator(".bs-active > :last-child")).toBeVisible();
      await expect(page.locator(".bs-load")).toHaveCount(0);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      expect.soft(overflow,id+" / "+width).toBeLessThanOrEqual(0);
      if(["ceo","invoices","staff","deals"].includes(id))await capture(id+"-"+width);
    }
  }
  expect(errors).toEqual([]);
});

test("A won deal becomes a saved invoice in the same Business installation",async ({page})=>{
  await page.goto("/?lang=en#/business");
  await page.locator(".bs-directory [data-tool=deals]").click();
  const sales=page.locator(".sx-deal");
  await sales.getByLabel("Deal name").fill("Weekend market booth");
  await sales.getByLabel("Customer").fill("Melaka Coffee");
  await sales.getByLabel("Sales owner").fill("Aiman");
  await sales.getByLabel("Stage").selectOption("won");
  await sales.getByLabel("Deal value").fill("235.50");
  const create=()=>page.waitForResponse(r=>r.url().endsWith("/business/records") && r.request().method()==="POST",{timeout:6000});
  const pending=create();
  await page.getByRole("button",{name:"Save deal",exact:true}).click();
  const {row:deal}=await (await pending).json();
  expect(deal.data.stage).toBe("won");
  await page.locator(".bs-bar select").selectOption("invoices");
  await page.getByRole("button",{name:"New invoice",exact:true}).click();
  await page.getByLabel("Fill from a won deal").selectOption(deal.id);
  await expect(page.getByLabel(/^Customer\b/)).toHaveValue("Melaka Coffee");
  const issue=create();
  await page.getByRole("button",{name:"Issue invoice",exact:true}).click();
  const {row:invoice}=await (await issue).json();
  expect(invoice.data).toMatchObject({status:"issued",dealId:deal.id,amountSen:23550});
  await page.reload();
  await page.locator(".bs-directory [data-tool=invoices]").click();
  await expect(page.getByText(invoice.data.number,{exact:false}).first()).toBeVisible();
});

test("A guest publishes a lead form, receives a Malay enquiry, then revokes the link", async ({page,browser})=>{
  await page.goto("/?lang=en#/business");
  await page.locator(".bs-directory [data-tool=leads]").click();
  const form=page.locator(".sx-sales");
  await form.getByLabel("Form title").fill("Coffee tasting");
  await form.getByLabel("Sales owner").fill("Aiman");
  await form.getByLabel("Target budget").fill("100");
  const share=form.getByLabel("Allow submissions by link");
  await share.check();
  const save=form.getByRole("button",{name:"Save form",exact:true});
  await save.click();
  const link=form.locator('a[href*="/api/lead-forms/"]');
  await expect(link).toBeVisible();
  const url=await link.getAttribute("href");
  const visitor=await browser.newPage();
  try{
    await visitor.goto(url+"?lang=ms");
    await visitor.locator('input[name="name"]').fill("Ana Example");
    await visitor.locator('input[name="email"]').fill("ana@example.invalid");
    await visitor.locator('textarea[name="answer"]').fill("Kopi susu");
    await visitor.getByRole("button",{name:"Hantar pertanyaan"}).click();
    await expect(visitor.getByText("Thank you. We received your enquiry.")).toBeVisible();
    await page.locator(".bs-bar button").last().click();
    await expect(form.getByText("1 · Leads")).toBeVisible();
    await share.uncheck();
    await save.click();
    await expect(link).toHaveCount(0);
    const revoked=await visitor.request.get(url);
    expect(revoked.status()).toBe(404);
    await page.locator(".bs-bar select").selectOption("deals");
    await page.getByRole("button",{name:"Contacts",exact:true}).click();
    await expect(form.getByText("Ana Example",{exact:true}).first()).toBeVisible();
  }finally{await visitor.close()}
});

test("Dashboard keeps the shop books when browsing tools, switching themes and switching language",async ({page,baseURL},info)=>{
  const shots=process.env.BUSINESS_SHOTS && info.project.name==="Chrome";
  const capture=async name=>{
    if(shots)await page.screenshot({path:process.env.BUSINESS_SHOTS+"/"+name+".png",animations:"disabled"});
  };
  await page.setViewportSize({width:1600,height:1360});
  await page.goto("/?lang=en#/business");
  await expect(page.locator(".bs-directory")).toBeVisible();
  const {installed}=await (await page.request.get("/api/integrations")).json();
  const path="/api/integrations/"+installed.find(row=>row.manifest.id==="buma-business").id+"/state";
  const {revision,state}=await (await page.request.get(path)).json();
  const books=demoBooks(todayMY().slice(0,7),s=>s);
  const saved=await page.request.put(path,{headers:{origin:baseURL,"x-studio-request":"1"},data:{revision,state:{...state,panel:books}}});
  expect(saved.ok()).toBeTruthy();
  await page.reload();
  const due=page.locator(".bo-due strong");
  await expect(due).toHaveText("RM 108.00");
  await page.evaluate(()=>document.fonts.ready);
  await capture("buma-business");
  const theme=page.getByRole("button",{name:"Switch theme"});
  await theme.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme","dark");
  await capture("buma-business-dark");
  await theme.click();
  await page.setViewportSize({width:390,height:1150});
  await page.goto("/?lang=ms#/business");
  await expect(page.locator(".bs-dir-head h3")).toContainText("Direktori alat");
  await expect(due).toHaveText("RM 108.00");
  await capture("buma-business-mobile");
  await page.locator(".bs-search input").fill("HRIS");
  await page.locator(".bs-search input").press("Enter");
  await expect(page.locator(".bs-bar select")).toHaveValue("staff");
  await expect(page.locator(".bs-launch")).toBeVisible();
  await page.locator(".bs-bar button").first().click();
  await expect(due).toHaveText("RM 108.00");
  expect((await (await page.request.get(path)).json()).state.panel).toEqual(books);
});

test("A follow-up rule needs separate consent for automatic delivery and guest sessions cannot enable it",async ({page})=>{
  let attempts=0;
  page.on("request",req=>{if(req.url().endsWith("/business/followups"))attempts++});
  await page.goto("/?lang=en#/business");
  await page.locator(".bs-directory [data-tool=automations]").click();
  const panel=page.locator(".sx-sales");
  await panel.getByLabel("Rule name").fill("Welcome");
  await panel.getByLabel("Message",{exact:true}).fill("Hello {name}");
  await panel.getByRole("button",{name:"Enable local rule",exact:true}).click();
  const automatic=panel.getByRole("button",{name:"Enable automatic delivery",exact:true});
  await expect(automatic).toBeVisible();
  expect(attempts).toBe(0);
  page.once("dialog",dialog=>dialog.dismiss());
  await automatic.click();
  expect(attempts).toBe(0);
  page.once("dialog",dialog=>dialog.accept());
  const denied=page.waitForResponse(r=>r.url().endsWith("/business/followups"));
  await automatic.click();
  expect((await denied).status()).toBe(403);
  expect(attempts).toBe(1);
  await expect(automatic).toBeVisible();
});
