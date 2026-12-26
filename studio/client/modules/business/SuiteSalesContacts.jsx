import React, { useState } from "react";
import { ChevronRight, Inbox, Link2, MessageCircle, Plus } from "lucide-react";
import { api } from "../../ui";
import { captureLead, leadRating, outreachChannels, purchaseWindows } from "../../../shared/business-leads.js";
import { CopyButton } from "./GuidedSteps.jsx";
import { rm, todayMY } from "./model.js";
import { contactPreview, contactSheet, destination, entries, grade, matches, openDeal, qualifyMessage, recordStage, stages, sum } from "./SuiteSalesModel.js";
import { Actions, Box, Field, Form, Links, List, Metrics, Product, Search, useRecord, useSales, Writer } from "./SuiteSalesUI.jsx";

const contact = { name: "", phone: "", email: "", owner: "", source: "", intent: "later",
  answer: "", budgetSen: "", thresholdSen: 0, consent: [] };

function LeadEditor({ lead, form, startDeal, stopped = false }) {
  const { t, store } = useSales();
  const data = lead.data;
  const routing = form?.data || data;
  const score = leadRating(data.intent, data.budgetSen, routing.thresholdSen, data.answer);
  const owner = score >= 70 && routing.priorityOwner ? routing.priorityOwner : routing.owner;
  const consent = data.consent || [];
  const duplicate = lead.rows.find(row => row.id !== lead.saved?.id &&
    ["Email", "WhatsApp"].some(channel => destination(data, channel) &&
      destination(row.data, channel) === destination(data, channel)));
  const linked = lead.saved && entries(store.rows, "deal").some(row => row.data.leadId === lead.saved.id);
  function changeAddress(key, value) {
    // A different address always requires a new channel opt-in.
    lead.patch({ [key]: value, consent: consent.filter(item => key === "phone" ? item === "Email" : item !== "Email") });
  }
  function submit() {
    try {
      const result = captureLead(form || { id: data.formId, data }, {
        ...data, budgetSen: data.budgetSen || 0, consent: stopped ? [] : consent,
      });
      lead.save({ ...result, created: data.created, notes: data.notes || "" });
    } catch (err) {
      lead.fail(err.message);
    }
  }
  return <Box title={form?.data.name || t(lead.saved ? "Contact details" : "New contact")}
    extra={<span className="sx-pill">{score} / 100 · {t(grade(score))}</span>}>
    {form && <p>{routing.welcome}</p>}
    <Form record={lead} submit={submit}>
      <div className="sx-fields">
        <Field record={lead} name="name" label="Contact name" required wide />
        <Field record={lead} name="phone" type="tel" label="Phone" maxLength={40}
          change={value => changeAddress("phone", value)} required={!data.email} />
        <Field record={lead} name="email" type="email" label="Email" maxLength={254}
          change={value => changeAddress("email", value)} required={!data.phone} />
        {!form && <>
          <Field record={lead} name="source" label="Lead source" />
          <Field record={lead} name="owner" label="Sales owner" />
        </>}
        <Field record={lead} name="answer" type="area" maxLength={1200} label={routing.question || "What are you looking for?"} wide />
        <Field record={lead} name="intent" label="Purchase timing" options={purchaseWindows} />
        <Field record={lead} name="budgetSen" type="money" label="Budget (RM)" />
        {!form && <Field record={lead} name="notes" label="Private notes" type="area" wide />}
      </div>
      {duplicate && <p className="sx-warning">{t("Another contact shares this address.")} {duplicate.data.name}</p>}
      {form && <p><strong>{t("Assigned to")}</strong> · {owner}</p>}
      <small>{t("Record permission only for channels the customer agreed to. Clear a tick to opt out.")}</small>
      <div className="sx-actions">
        {outreachChannels.map(channel => <label key={channel} className="sx-check">
          <input type="checkbox" disabled={stopped || !(channel === "Email" ? data.email : data.phone)}
            checked={!stopped && consent.includes(channel)} onChange={e => lead.patch({
              consent: e.target.checked ? [...consent, channel] : consent.filter(v => v !== channel),
            })} />
          {t(channel)}
        </label>)}
      </div>
      {linked && <small>{t("This contact is linked to a deal.")}</small>}
      <Actions record={lead} label={lead.saved ? "Save contact" : "Capture lead"} newLabel="New contact" canDelete={!linked} />
      {lead.saved && !lead.dirty && <>
        {form && <p>{routing.thanks}</p>}
        {startDeal ? <button type="button" onClick={() => startDeal(lead.saved)}><Plus size={15}/>{t("Create deal")}</button>
          : <Links tools={{ deals: "CRM & deals", automations: "Follow-ups" }} />}
      </>}
    </Form>
  </Box>;
}

function FormResponses({ form }) {
  const { t } = useSales();
  const lead = useRecord("lead", contact);
  const responses = lead.rows.filter(row => row.data.formId === form.id);
  return <div className="sx-stack">
    <LeadEditor {...{ lead, form }} />
    <List title="Form responses" rows={responses} active={lead.saved?.id} choose={row => lead.open(row)}
      empty="No responses yet." subtitle={row => row.data.owner} detail={row => row.data.score + " / 100"} />
    <small>{t("A complete answer adds 20 points. Timing adds 10, 30 or 50. Budget adds 10 below the target or 30 at the target and above.")}</small>
  </div>;
}

export function Leads() {
  const { t, store } = useSales();
  const form = useRecord("leadForm", {
    name: "", source: "", owner: "", priorityOwner: "", thresholdSen: 0, published: false,
    welcome: t("Tell us what you need and how we can reach you."),
    question: t("What are you looking for?"), thanks: t("Thank you. We received your enquiry."),
  });
  const ads = entries(store.rows, "ad");
  const leads = entries(store.rows, "lead");
  const saved = form.saved;
  const published = saved?.data.published && saved.data.token;
  const link = published && new URL("/api/lead-forms/" + encodeURIComponent(published), location.origin).href;
  function save() {
    if (!form.data.question.trim() || !form.data.owner.trim()) return form.fail("Enter a question and sales owner.");
    form.save({ ...form.data, source: form.data.source.trim() || form.data.name.trim() });
  }
  return <div className="sx-columns">
    <div className="sx-stack">
      <Box title={t(saved ? "Edit form" : "Create a lead form")}>
        <Form record={form} submit={save}>
          <div className="sx-fields">
            <Field record={form} name="name" label="Form title" required />
            <Field record={form} name="source" label="Lead source" />
            <Field record={form} name="welcome" label="Welcome message" type="area" maxLength={450} rows={2} wide />
            <Field record={form} name="question" label="Qualification question" required maxLength={250} wide />
            <Field record={form} name="thanks" label="Thank-you message" maxLength={250} wide />
            <Field record={form} name="owner" label="Sales owner" required />
            <Field record={form} name="priorityOwner" label="Priority owner (70+)" />
            <Field record={form} name="thresholdSen" type="money" label="Target budget (RM)" required />
            <Field record={form} name="adId" label="Source ad" options={[["", t("None")], ...ads.map(row => [row.id, row.data.name])]} />
          </div>
          <label className="sx-check"><input type="checkbox" checked={form.data.published}
            onChange={e => form.patch({ published: e.target.checked })}/>{t("Allow submissions by link")}</label>
          <small>{t("Anyone with the link can submit if they can reach this Studio address. Saving with sharing off revokes the link.")}</small>
          <Actions record={form} label="Save form" newLabel="New form" />
        </Form>
        {link && <div className="sx-stack">
          <a href={link} target="_blank" rel="noreferrer"><Link2 size={16}/> {link}</a>
          <CopyButton t={t} label="Copy form link" text={link} />
        </div>}
      </Box>
      <List title="Saved forms" rows={form.rows} active={saved?.id} choose={row => form.open(row)}
        empty="Save your first form to start taking enquiries."
        subtitle={row => t(row.data.published ? "Shared by link" : "Private")}
        detail={row => leads.filter(item => item.data.formId === row.id).length + " · " + t("Leads")} />
    </div>
    {saved ? <FormResponses key={saved.id} form={saved} />
      : <Box title={t("Form preview")} className="sx-preview">
        <strong>{form.data.name || t("Form title")}</strong><p>{form.data.welcome}</p>
        {[t("Contact name"), t("Phone") + " / " + t("Email"), form.data.question,
          t("Purchase timing"), t("Budget (RM)"), t("Channel permissions")].map((field, i) =>
          <div className="sx-step" key={i}><span>{i + 1}</span>{field}</div>)}
        <p>{form.data.thanks}</p>
        <Links tools={{ deals: "CRM & deals" }}/>
      </Box>}
  </div>;
}

const emptyDeal = { name: "", leadId: "", customer: "", owner: "", amountSen: "", stage: "new", due: "", next: "", notes: "" };
function fromLead(row) {
  return row ? { leadId: row.id, customer: row.data.name, owner: row.data.owner, amountSen: row.data.budgetSen || "" }
    : { leadId: "", customer: "" };
}

function ContactImport({ contacts }) {
  const { store, t } = useSales();
  const [sheet, setSheet] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [count, setCount] = useState(0);
  const { accepted, rejected } = sheet ? contactPreview(sheet, contacts) : {};
  const labels = { name: "Contact name", phone: "Phone", email: "Email", source: "Lead source", owner: "Sales owner" };
  async function read(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSheet(null);
    setBusy(true);
    setError("");
    setCount(0);
    try {
      if (file.size > 256000) throw new Error("Use a CSV file with headers and up to 200 contacts.");
      setSheet(contactSheet(await file.text()));
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }
  async function commit() {
    if (busy || store.busy || !accepted.length) return;
    setBusy(true);
    setError("");
    try {
      for (const item of accepted) {
        await store.save("lead", item);
        setCount(n => n + 1);
      }
      setSheet(null);
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }
  return <details className="sx-box">
    <summary>{t("Import contacts from CSV")}</summary>
    <fieldset disabled={busy || store.loading || store.busy}>
      <p>{t("Map a name and phone or email. Duplicates and invalid rows are skipped. Marketing permissions start off.")}</p>
      <input type="file" aria-label={t("Import contacts from CSV")} accept=".csv,.tsv" onChange={read}/>
      {sheet && <>
        <div className="sx-fields">{Object.entries(labels).map(([name, label]) =>
          <label key={name}>{t(label)}
            <select value={sheet.mapping[name]} onChange={e => setSheet({
              ...sheet, mapping: { ...sheet.mapping, [name]: Number(e.target.value) },
            })}>
              <option value="-1">{t("None")}</option>
              {sheet.columns.map((name, i) => <option key={i} value={i}>{i + 1} · {name}</option>)}
            </select>
          </label>)}</div>
        {accepted.slice(0, 3).map(item => <small key={item.phone || item.email}>{item.name} · {item.email || item.phone}</small>)}
        {!!rejected.length && <small>{t("Skipped rows")} · {rejected.join(", ")}</small>}
        <button className="sx-primary" type="button" disabled={!accepted.length} onClick={commit}>
          {t("Import contacts")} · {accepted.length}
        </button>
      </>}
      {count > 0 && <p role="status">{t("Contacts imported")} · {count}</p>}
      {error && <p className="sx-error" role="alert">{t(error)}</p>}
    </fieldset>
  </details>;
}

export function Deals() {
  const { t, openTool } = useSales();
  const [view, setView] = useState("pipeline");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const lead = useRecord("lead", contact);
  const deal = useRecord("deal", emptyDeal);
  const today = todayMY();
  const shown = deal.rows.filter(({ data }) => (!filter || data.owner === filter) &&
    matches(search, data.name, data.customer, data.owner, data.next));
  const contacts = lead.rows.filter(({ data }) => matches(search, data.name, data.phone, data.email, data.owner, data.source));
  const active = shown.filter(row => openDeal(row.data));
  const won = shown.filter(row => row.data.stage === "won");
  const owners = [...new Set(deal.rows.map(row => row.data.owner).filter(Boolean))];
  const overdue = row => row.data.due && row.data.due <= today && openDeal(row.data);
  function select(view) {
    setSearch("");
    setView(view);
  }
  function submit() {
    const data = deal.data;
    if (!data.owner.trim() || !data.customer.trim()) return deal.fail("Enter a customer and sales owner.");
    deal.save(recordStage(data, deal.saved, today));
  }
  return <>
    <div className="sx-line">
      <div className="sx-actions">
        {Object.entries({ pipeline: "Pipeline", contacts: "Contacts" }).map(([id, title]) =>
          <button key={id} type="button" aria-pressed={view === id} onClick={() => select(id)}>{t(title)}</button>)}
      </div>
      <Links tools={{ leads: "Lead forms", automations: "Follow-ups" }}/>
    </div>
    <div className="sx-filters">
      <Search value={search} setValue={setSearch}/>
      {view === "pipeline" && <select aria-label={t("Sales owner")} value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">{t("All owners")}</option>
        {owners.map(owner => <option key={owner}>{owner}</option>)}
      </select>}
    </div>
    {view === "contacts" ? <div className="sx-columns">
      <LeadEditor lead={lead} startDeal={row => {
        if (deal.open(null, { ...emptyDeal, ...fromLead(row) })) select("pipeline");
      }}/>
      <div className="sx-stack">
        <List title="Contacts" rows={contacts} active={lead.saved?.id} choose={row => lead.open(row)}
          subtitle={row => [row.data.source, row.data.owner, row.data.email || row.data.phone].filter(Boolean).join(" · ")}
          detail={row => row.data.score + " / 100"} empty="Capture a lead here, in a form or from WhatsApp." />
        <ContactImport contacts={lead.rows}/>
      </div>
    </div> : <>
      <Metrics items={[["Open deals", active.length], ["Pipeline value", rm(sum(active, "amountSen"))],
        ["Won", rm(sum(won, "amountSen"))], ["Due today or earlier", active.filter(overdue).length]]} />
      <div className="sx-board">
        {Object.entries(stages).map(([key, label]) => {
          const rows = shown.filter(row => row.data.stage === key);
          return <section key={key} data-stage={key}>
            <div className="sx-line"><strong>{t(label)}</strong><span>{rows.length}</span></div>
            <small>{rm(sum(rows, "amountSen"))}</small>
            {rows.map(row => <button type="button" aria-pressed={row.id === deal.saved?.id} key={row.id}
              onClick={() => deal.open(row)}>
              <strong>{row.data.name}</strong><small>{row.data.customer}</small>
              <b>{rm(row.data.amountSen)}</b><small>{row.data.owner}</small>
              {row.data.next && <span>{row.data.next}</span>}
              {row.data.due && <small className={overdue(row) ? "sx-due" : ""}>{row.data.due}</small>}
            </button>)}
          </section>;
        })}
      </div>
      <Box title={t(deal.saved ? "Deal details" : "New deal")}>
        <Form record={deal} submit={submit}>
          <div className="sx-fields sx-deal">
            <Field record={deal} name="name" label="Deal name" required />
            <Field record={deal} name="leadId" label="CRM contact"
              options={[["", t("Manual entry")], ...lead.rows.map(row => [row.id, row.data.name + " · " + (row.data.email || row.data.phone)])]}
              change={id => deal.patch(fromLead(lead.rows.find(row => row.id === id)))} />
            <Field record={deal} name="customer" label="Customer" readOnly={!!deal.data.leadId} required />
            <Field record={deal} name="owner" label="Sales owner" required />
            <Field record={deal} name="stage" label="Stage" options={stages} />
            <Field record={deal} name="amountSen" label="Deal value (RM)" type="money" required />
            <Field record={deal} name="due" label="Follow-up date" type="date" />
            <Field record={deal} name="next" label="Next action" maxLength={200} />
            <Field record={deal} name="notes" label="Private notes" type="area" rows={2} wide />
          </div>
          <Actions record={deal} label="Save deal" newLabel="New deal" />
        </Form>
        {deal.saved && <div className="sx-actions">
          {deal.saved.data.history?.map(({ stage, date }, i) => <span className="sx-pill" key={i}>{t(stages[stage])} · {date}</span>)}
          {deal.saved.data.stage === "won" && <button type="button" onClick={() => openTool("invoices")}>
            {t("Prepare invoice")}<ChevronRight size={15}/>
          </button>}
        </div>}
      </Box>
    </>}
  </>;
}

export function Chatbot() {
  const { business, products, t } = useSales();
  const lead = useRecord("lead", { ...contact, source: "WhatsApp" });
  const draft = useRecord("chatDraft", { text: "", response: "", productId: "", answerId: "" });
  const [inbox, setInbox] = useState(null);
  const [share, setShare] = useState(false);
  const [picked, setPicked] = useState(null);
  const knowledge = business?.knowledge?.items || [];
  const { text, productId, answerId, response } = draft.data;
  const selected = products.find(p => p.id === productId);
  const answer = knowledge.find(k => k.id === answerId);
  const facts = [selected && selected.name + " · " + rm(selected.priceSen) + " " + selected.description,
    answer && answer.name + " · " + answer.description].filter(Boolean).join("\n");
  const { stopped, intent, budgetSen } = qualifyMessage(text);
  const manual = stopped || (picked && (picked.status === "manual" || qualifyMessage(picked.text).stopped));
  const prompt = [t("Write a short WhatsApp reply using only the facts below. Ask one question about buying needs or timing. Refer uncertain details to a person."),
    facts, share && text && t("Customer message") + "\n" + text].filter(Boolean).join("\n\n");

  function load(channel) {
    draft.run(async () => {
      const response = await api("integrations/" + business.integration + "/business/" + channel);
      setInbox(response.messages || []);
    });
  }
  function select(item) {
    if (!lead.open(null)) return;
    draft.patch({ text: item?.text || "", response: "" });
    setPicked(item);
    setShare(false);
  }
  function capture() {
    const phone = /^\d{7,15}$/.test(picked?.from) ? "+" + picked.from : "";
    const existing = phone && lead.rows.find(row => destination(row.data, "WhatsApp") === phone.slice(1));
    if (!lead.open(existing || null)) return;
    lead.patch({ phone: existing?.data.phone || phone, answer: text.slice(0, 1200), intent, budgetSen,
      consent: manual ? [] : existing?.data.consent || [] });
  }
  return <div className="sx-columns">
    <div className="sx-stack">
      <Box title={t("WhatsApp enquiries")} extra={<Inbox size={18}/>}>
        <p>{t("Load messages from this installation or paste an enquiry. Drafts stay here until you copy them.")}</p>
        <div className="sx-actions">
          <button type="button" disabled={draft.locked} onClick={() => load("baileys")}>Baileys QR</button>
          <button type="button" disabled={draft.locked} onClick={() => load("inbox")}>Meta Cloud API</button>
        </div>
        {draft.error && <p className="sx-error" role="alert">{t(draft.error)}</p>}
        {inbox && (inbox.length ? <div className="sx-list">
          {inbox.map(item => <button type="button" key={item.id} aria-pressed={picked?.id === item.id} onClick={() => select(item)}>
            <span><strong>{item.from}</strong><small>{item.text.slice(0, 110)}</small></span>
          </button>)}
        </div> : <p>{t("No messages in this inbox.")}</p>)}
        {picked && <div className="sx-line"><small>{picked.from}</small>
          <button type="button" onClick={() => select(null)}>{t("Clear selection")}</button></div>}
        <Field record={draft} name="text" label="Customer message" type="area" maxLength={4096}
          change={value => { draft.patch({ text: value }); setShare(false); }}/>
        {manual ? <p className="sx-warning">{t("Human handover or opt-out detected. Review the original chat and clear marketing permissions.")}</p>
          : <small>{t("Estimated timing")} · {t(purchaseWindows[intent])} {budgetSen ? " · " + rm(budgetSen) : ""}</small>}
        <button className="sx-primary" type="button" onClick={capture} disabled={!text.trim()}>
          <MessageCircle size={16}/>{t("Review lead details")}
        </button>
        <small>{t("Check the suggested amount, timing and contact before saving.")}</small>
      </Box>
      {!manual && <Box title={t("Prepare a reply")}>
        <div className="sx-fields">
          <Product record={draft}/>
          <Field record={draft} name="answerId" label="Knowledge base"
            options={[["", t("None")], ...knowledge.map(item => [item.id, item.name])]} />
        </div>
        {facts && <button type="button" onClick={() => draft.patch({ response: facts + "\n" + t("When would you like to order?") })}>
          {t("Use selected facts")}
        </button>}
        <label className="sx-check"><input type="checkbox" checked={share} onChange={e => setShare(e.target.checked)}/>
          {t("Include this message in the AI prompt")}</label>
        <Writer key={[picked?.id, share, productId, answerId].join("/")} prompt={prompt} apply={response => draft.patch({ response })} />
        <Field record={draft} name="response" label="Review reply" type="area" rows={4} maxLength={4096}/>
        {response && <CopyButton t={t} text={response} label="Copy reply" />}
      </Box>}
      <Links areas={{ whatsapp: "WhatsApp AI", knowledge: "Knowledge base" }}/>
    </div>
    <LeadEditor lead={lead} stopped={!!manual}/>
  </div>;
}
