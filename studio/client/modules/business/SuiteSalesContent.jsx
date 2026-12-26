import React, { useState } from "react";
import { ArrowUpRight, Copy, FileText, Link2, Megaphone } from "lucide-react";
import { CopyButton } from "./GuidedSteps.jsx";
import { Delivery } from "./SuiteDelivery.jsx";
import { rm, todayMY } from "./model.js";
import { adStats, entries, matches, safeMedia, sum } from "./SuiteSalesModel.js";
import { Actions, Box, Field, Form, Links, List, Metrics, Product, Search, useRecord, useSales, Writer } from "./SuiteSalesUI.jsx";

const platforms = { Facebook: "Facebook", Instagram: "Instagram", TikTok: "TikTok", Google: "Google", Threads: "Threads" };
const goals = { enquiry: "Lead generation", traffic: "Website visits", chat: "WhatsApp chats", sale: "Sales" };
const creativeTypes = { copy: "Ad copy", image: "Image", video: "Video" };
const states = { draft: "Draft", ready: "Ready for review", hold: "On hold", archived: "Archived" };
const noResults = { spendSen: 0, impressions: 0, clicks: 0, results: 0, history: [] };
const productBrief = product => [product.name, rm(product.priceSen), product.description].filter(Boolean).join(" · ");

function MediaLink({ url }) {
  const { t } = useSales();
  const value = safeMedia(url);
  return value && <a href={value} target="_blank" rel="noreferrer">
    <Link2 size={15}/>{t("Open media")} · {new URL(value).hostname}<ArrowUpRight size={14}/>
  </a>;
}

export function CreativePicker({ record, target }) {
  const { store, t } = useSales();
  const rows = entries(store.rows, "creative");
  const selected = rows.find(row => row.id === record.data.creativeId);
  if (!rows.length) return null;
  return <>
    <Field record={record} name="creativeId" label="Creative library"
      options={[["", t("None")], ...rows.map(row => [row.id, row.data.name])]} />
    {selected && <div className="sx-actions">
      {selected.data.copy && <button type="button" onClick={() => record.patch({ [target]: selected.data.copy })}>
        <FileText size={15}/>{t("Insert saved copy")}
      </button>}
      <MediaLink url={selected.data.url} />
    </div>}
  </>;
}

export function Creatives() {
  const { store, books, t } = useSales();
  const asset = useRecord("creative", { name: "", type: "copy", folder: "", tags: "", copy: "", url: "", brief: "" });
  const { data } = asset;
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const filtered = asset.rows.filter(({ data }) => (!type || data.type === type)
    && matches(search, data.name, data.folder, data.tags, data.copy));
  const ads = entries(store.rows, "ad").filter(row => asset.saved && row.data.creativeId === asset.saved.id);
  const campaigns = entries(store.rows, "campaign").filter(row => asset.saved && row.data.creativeId === asset.saved.id);
  const posts = books?.posts || [];
  const prompt = [t("Prepare one concise piece of promotional copy with a clear next step. Use only the supplied facts. Return the copy alone."),
    data.name, data.brief, data.copy].filter(Boolean).join("\n");
  function submit() {
    if (data.type !== "copy" && !safeMedia(data.url)) return asset.fail("Enter a valid HTTPS media link.");
    if (data.type === "copy" && !data.copy.trim()) return asset.fail("Enter some copy first.");
    asset.save({ ...data, url: data.type === "copy" ? "" : safeMedia(data.url) });
  }
  return <div className="sx-columns">
    <Box title={t(asset.saved ? "Edit creative" : "New creative")}>
      <Form record={asset} submit={submit}>
        <div className="sx-fields">
          <Field record={asset} name="name" label="Creative name" required />
          <Field record={asset} name="type" label="Format" options={creativeTypes} />
          <Field record={asset} name="folder" label="Folder" />
          <Field record={asset} name="tags" label="Tags" />
          <Product record={asset} change={product => ({ brief: productBrief(product), name: data.name || product.name })} />
          {!!posts.length && <Field record={asset} name="postId" label="Import calendar draft" change={id => {
            const post = posts.find(p => p.id === id);
            asset.patch({ postId: id, ...(post && { name: data.name || post.title, copy: post.caption }) });
          }} options={[["", t("Choose a post")], ...posts.map(post => [post.id, post.title + " · " + post.date])]} />}
        </div>
        {data.type !== "copy" && <>
          <Field record={asset} name="url" type="url" label="Media link (HTTPS)" required maxLength={2048} placeholder="https://" />
          <small>{t("Keep the original file. Buma saves a reference and opens it only when you click.")}</small>
          <MediaLink url={data.url}/>
        </>}
        <Field record={asset} name="brief" label="Creative brief" type="area" rows={2} />
        <Field record={asset} name="copy" label="Copy or caption" type="area" required={data.type === "copy"} rows={5} />
        <Writer key={asset.saved?.id} prompt={prompt} apply={copy => asset.patch({ copy })}/>
        {data.copy && <CopyButton t={t} text={data.copy} label="Copy text" />}
        <Actions record={asset} label="Save creative" newLabel="New creative" canDelete={!ads.length && !campaigns.length}/>
      </Form>
    </Box>
    <div className="sx-stack">
      <List title="Creative library" rows={filtered} active={asset.saved?.id} choose={row => asset.open(row)}
        empty="No matching creatives." subtitle={row => [row.data.folder, row.data.tags, row.data.copy?.slice(0, 65)].filter(Boolean).join(" · ")}
        detail={row => t(creativeTypes[row.data.type])}>
        <div className="sx-filters">
          <Search value={search} setValue={setSearch}/>
          <select value={type} aria-label={t("Format")} onChange={e => setType(e.target.value)}>
            <option value="">{t("All formats")}</option>
            {Object.entries(creativeTypes).map(([key, value]) => <option key={key} value={key}>{t(value)}</option>)}
          </select>
        </div>
      </List>
      {asset.saved && <Box title={t("Creative performance")}>
        <Metrics items={[["Ads", ads.length], ["Spend", rm(sum(ads, "spendSen"))], ["Results", sum(ads, "results")]]}/>
        {[...ads, ...campaigns].map(row => <p key={row.id}>{row.data.name} · {row.data.channel}</p>)}
      </Box>}
      <Links areas={{ poster: "Poster Generator", posts: "Content calendar" }} tools={{ ads: "Ad planner", campaigns: "Campaigns" }}/>
    </div>
  </div>;
}

export function Ads() {
  const { t, store } = useSales();
  const ad = useRecord("ad", {
    name: "", channel: "Instagram", goal: "enquiry", offer: "", audience: "", copy: "",
    budgetSen: "", targetSen: "", start: todayMY(), end: "", status: "draft", ...noResults,
  });
  const { data, saved } = ad;
  const [search, setSearch] = useState("");
  const stats = adStats(data);
  const cap = data.budgetSen > 0 && data.spendSen >= data.budgetSen;
  const filtered = ad.rows.filter(row => matches(search, row.data.name, row.data.channel, row.data.offer));
  const leads = entries(store.rows, "lead").filter(row => saved && row.data.adId === saved.id);
  const brief = [data.name, data.channel + " · " + t(goals[data.goal]), data.offer, data.audience,
    data.start + (data.end ? " – " + data.end : ""), rm(data.budgetSen || 0), data.copy].join("\n");
  const prompt = [t("Write a short ad with a headline, a benefit and a call to action. Improve the current angle using only the facts provided. Return only the ad."),
    data.channel, t(goals[data.goal]), data.offer, data.audience, data.copy, t(stats.decision)].filter(Boolean).join("\n");
  function submit() {
    if (!data.offer.trim()) return ad.fail("Describe the offer.");
    if (data.status === "ready" && !data.copy.trim()) return ad.fail("Enter some copy first.");
    if (data.clicks > data.impressions) return ad.fail("Clicks cannot exceed impressions.");
    if (data.end && data.end < data.start) return ad.fail("The end date must follow the start date.");
    const status = cap && data.status !== "archived" ? "hold" : data.status;
    const history = [...data.history.slice(-39), { date: todayMY(), status, spendSen: data.spendSen,
      results: data.results, decision: stats.decision }];
    ad.save({ ...data, status, history });
  }
  function duplicate() {
    ad.open(null, { ...data, ...noResults, name: (data.name.slice(0, 95) + " · B").trim(),
      status: "draft", created: "", start: todayMY(), end: "" });
  }
  return <>
    <div className="sx-line">
      <p>{t("Enter results from your ad platform. Plans marked ready can be shared as paused drafts through a configured connector.")}</p>
      <Links areas={{ marketing: "Marketing studio", poster: "Poster Generator" }} tools={{ creatives: "Creative library" }}/>
    </div>
    <div className="sx-columns">
      <Box title={t(saved ? "Ad details" : "Plan a new ad")}>
        <Form record={ad} submit={submit}>
          <div className="sx-fields">
            <Field record={ad} name="name" label="Ad name" required/>
            <Field record={ad} name="status" label="Plan status" options={states}/>
            <Field record={ad} name="channel" label="Platform" options={platforms}/>
            <Field record={ad} name="goal" label="Goal" options={goals}/>
            <Product record={ad} change={product => ({ offer: productBrief(product), name: data.name || product.name })}/>
            <CreativePicker record={ad} target="copy"/>
            <Field record={ad} name="offer" label="Offer" type="area" rows={2} required wide/>
            <Field record={ad} name="audience" label="Audience and location" maxLength={400} wide/>
            <Field record={ad} name="copy" label="Ad copy" type="area" rows={4} wide/>
          </div>
          <Writer key={saved?.id} prompt={prompt} apply={copy => ad.patch({ copy })}/>
          <div className="sx-fields">
            <Field record={ad} name="budgetSen" label="Budget cap (RM)" type="money" min="0.01" required />
            <Field record={ad} name="targetSen" label="Target per result (RM)" type="money" />
            <Field record={ad} name="start" label="Start date" type="date" required/>
            <Field record={ad} name="end" label="End date" type="date" min={data.start} />
          </div>
          <h4>{t("Reported results")}</h4>
          <div className="sx-fields">
            <Field record={ad} name="spendSen" label="Spend (RM)" type="money" required/>
            {[["impressions", "Impressions"], ["clicks", "Clicks"], ["results", "Results"]].map(([key, label]) =>
              <Field key={key} record={ad} name={key} label={label} type="number" min="0" max="999999999" required/>)}
          </div>
          <Actions record={ad} label="Save ad" newLabel="New ad" />
        </Form>
      </Box>
      <div className="sx-stack">
        <Box title={t("Performance check")} extra={<Megaphone size={18}/>}>
          <Metrics items={[["Cost per result", stats.costSen == null ? "—" : rm(stats.costSen)],
            ["Click rate", stats.ctr], ["Budget used", stats.used + "%"]]}/>
          <progress value={Math.min(100, stats.used)} max="100" aria-label={t("Budget used")}/>
          <p className={cap ? "sx-warning" : "sx-note"}>{t(stats.decision)}</p>
          {cap && <small>{t("Saving puts this plan on hold. Pause the live ad in your ad account.")}</small>}
          {saved && <small>{leads.length} · {t("Form responses")}</small>}
          {data.copy && <blockquote>{data.copy}</blockquote>}
          <div className="sx-actions">
            <CopyButton t={t} text={brief} label="Copy brief" />
            {saved && <button type="button" onClick={duplicate}><Copy size={15}/>{t("Create variant")}</button>}
          </div>
          {saved && !ad.dirty && saved.data.status === "ready" && !cap && <Delivery row={saved}/>}
          {!!data.history.length && <details><summary>{t("Review history")}</summary>
            {data.history.slice().reverse().map((entry, i) => <p key={i}>
              {entry.date} · {t(states[entry.status])} · {rm(entry.spendSen)} · {entry.results} {t("Results")}<br/>{t(entry.decision)}
            </p>)}
          </details>}
        </Box>
        <List title="Saved ads" rows={filtered} active={saved?.id} choose={row => ad.open(row)}
          empty="Saved ads appear here." subtitle={row => row.data.channel + " · " + t(states[row.data.status])}
          detail={row => rm(row.data.spendSen)}>
          <Search value={search} setValue={setSearch}/>
        </List>
        <Links tools={{ leads: "Lead forms" }}/>
      </div>
    </div>
  </>;
}
