import React, { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { outreachChannels } from "../../../shared/business-leads.js";
import { CopyButton } from "./GuidedSteps.jsx";
import { todayMY } from "./model.js";
import { audience, entries, followupQueue, personalised, stages } from "./SuiteSalesModel.js";
import { Actions, Box, Feedback, Field, Form, Links, List, Metrics, useRecord, useSales, Writer } from "./SuiteSalesUI.jsx";
import { CreativePicker } from "./SuiteSalesContent.jsx";
import { Delivery } from "./SuiteDelivery.jsx";

const triggers = { lead: "Lead captured", due: "Open deal follow-up", won: "Deal won" };
const modes = { draft: "Draft", active: "Review queue", paused: "Paused" };
const statuses = { accepted: "Accepted by provider", unknown: "Check provider", pending: "Sending…", due: "Due", waiting: "Upcoming", reviewed: "Reviewed", skipped: "Skipped" };
const fields = list => [...new Set(list.filter(Boolean))].sort().map(value => [value, value]);
const maxQueue = 300;

function Review({ record, queue, recurring, active }) {
  const { t } = useSales();
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState("");
  const { data, locked } = record;
  const size = Number(data.batchSize) || 10;
  const pages = Math.ceil(queue.length / size);
  const current = Math.min(Math.max(0, pages - 1), page);
  const batch = queue.slice(current * size, (current + 1) * size);
  const item = batch.find(row => row.key === selected) || batch[0];
  const lead = item?.lead.data;
  const preview = lead ? personalised(data.message, lead) : data.message;
  const subject = data.channel === "Email" ? (lead ? personalised(data.subject, lead) : data.subject) : "";
  const draft = [subject, preview].filter(Boolean).join("\n\n");
  const canReview = active && item && item.status !== "waiting";
  function mark(status) {
    if (!canReview) return;
    const log = { ...data.log };
    if (!status) delete log[item.key];
    else log[item.key] = { status, date: todayMY() };
    if (Object.keys(log).length > maxQueue) return record.fail("This review log is full. Start another rule.");
    record.save({ ...data, log });
  }
  return <Box title={t(active ? "Review queue" : "Audience preview")} extra={<span className="sx-pill">{data.channel}</span>}>
    <Metrics items={[["Eligible", queue.length], ["Due", queue.filter(item => item.status === "due").length],
      ["Reviewed", queue.filter(item => item.status === "reviewed").length]]}/>
    {!item ? <p>{t("No eligible contacts. Check consent, addresses and your filters.")}</p> : <>
      <div className="sx-list">
        {batch.map(row => <button type="button" key={row.key} aria-pressed={row.key === item.key} onClick={() => setSelected(row.key)}>
          <span><strong>{row.lead.data.name}</strong>
            <small>{row.due} {recurring && row.event.kind === "deal" ? " · " + row.event.data.name : ""}</small></span>
          <span>{t(statuses[row.status])}</span>
        </button>)}
      </div>
      {pages > 1 && <div className="sx-line">
        <button type="button" disabled={!current} aria-label={t("Previous batch")} onClick={() => setPage(current - 1)}><ChevronLeft size={16}/></button>
        <small>{t("Batch")} {current + 1} / {pages}</small>
        <button type="button" disabled={current + 1 === pages} aria-label={t("Next batch")} onClick={() => setPage(current + 1)}><ChevronRight size={16}/></button>
      </div>}
      <strong>{lead.name} · {data.channel === "Email" ? lead.email : lead.phone}</strong>
      {draft && <blockquote>{draft}</blockquote>}
      {active && <div className="sx-actions">
        {canReview && draft && <CopyButton t={t} text={draft} label="Copy draft"/>}
        {item.status === "due" && <>
          <button type="button" disabled={locked} onClick={() => mark("reviewed")}><Check size={15}/>{t("Mark reviewed")}</button>
          <button type="button" disabled={locked} onClick={() => mark("skipped")}><SkipForward size={15}/>{t("Skip")}</button>
        </>}
        {["accepted","unknown","pending"].includes(item.status) && <strong>{t(statuses[item.status])}</strong>}
        {["skipped", "reviewed"].includes(item.status) && <>
          <small>{data.log[item.key].date}</small>
          <button type="button" disabled={locked} onClick={() => mark(null)}><RotateCcw size={15}/>{t("Undo")}</button>
        </>}
      </div>}
      {!recurring && canReview && item.status === "due" && <Delivery row={record.saved} lead={item.lead}/>}
    </>}
  </Box>;
}

export default function Outreach() {
  const { store, t, tool, business } = useSales();
  const recurring = tool === "automations";
  const today = todayMY();
  const record = useRecord(recurring ? "followup" : "campaign", {
    name: "", channel: "WhatsApp", owner: "", source: "", stage: "", minScore: 0,
    message: "", subject: "", batchSize: 10, mode: "draft", log: {},
    ...(recurring ? { trigger: "lead", delay: 0 } : { date: today }),
  });
  const { data, saved } = record;
  const contacts = entries(store.rows, "lead");
  const deals = entries(store.rows, "deal");
  const { eligible, skipped } = audience(contacts, deals, data);
  const automatic = recurring && saved && record.rows.some(r=>r.id===saved.id && r.automatic);
  const handoffs = new Map(store.rows.filter(r=>saved && r.kind==="delivery" && r.data.recordId===saved.id)
    .map(r=>[r.data.eventKey || r.data.leadId,r.data.status]));
  const baseQueue = recurring ? followupQueue(data, contacts, deals, today)
    : eligible.map(lead => ({ key: lead.id, lead, due: data.date,
      status: data.log[lead.id]?.status || (data.date <= today ? "due" : "waiting") }));
  const queue = baseQueue.map(item=>handoffs.has(item.key)?{...item,status:handoffs.get(item.key)}:item);
  function toggleAuto(){
    if(!automatic && !window.confirm(t("Send this message automatically for new, opted-in events through the host connector? Existing events are excluded.") +
      "\n\n" + [data.channel,data.subject,data.message].filter(Boolean).join("\n")))return;
    record.run(async ()=>{
      await business.followups(saved,!automatic);
      await store.refresh();
    });
  }
  const ready = data.mode !== "draft";
  const active = data.mode === "active";
  const prompt = [t("Draft one short customer message. Keep {name} as a placeholder, use only the supplied offer and include an opt-out. Return the text alone."),
    data.channel, data.name, data.message].filter(Boolean).join("\n");
  function activate() {
    if (!data.message.trim()) return record.fail("Write a message before creating the queue.");
    if (data.channel === "Email" && !data.subject.trim()) return record.fail("Enter an email subject.");
    if (!recurring && !eligible.length) return record.fail("No eligible contacts. Check consent, addresses and your filters.");
    if (!recurring && eligible.length > maxQueue) return record.fail("Narrow this campaign to 300 eligible contacts or fewer.");
    record.save({ ...data, mode: "active", ...(recurring ? {} : { recipients: eligible.map(row => row.id) }) });
  }
  function edit() {
    if (!window.confirm(t("Return to draft and clear the review history?"))) return;
    record.save({ ...data, mode: "draft", log: {}, recipients: undefined });
  }
  return <>
    <div className="sx-line">
      <p>{t(recurring ? "Rules start in review mode. You can enable automatic delivery for new events on this device."
        : "Review each draft locally. Sending requires a configured connector and confirmation for each recipient.")}</p>
      <Links tools={{ deals: "CRM & deals", creatives: "Creative library" }} areas={{ whatsapp: "WhatsApp AI" }}/>
    </div>
    <div className="sx-columns">
      <div className="sx-stack">
        <Box title={t(recurring ? "Follow-up rule" : "Campaign details")}
          extra={<span className="sx-pill">{t(modes[data.mode])}</span>}>
          {ready ? <>
            <strong>{data.name}</strong>
            <p>{data.channel} · {recurring ? t(triggers[data.trigger]) + " + " + data.delay + " " + t("Days") : data.date}</p>
            <p>{[data.owner, data.source, data.stage && t(stages[data.stage]), t("Minimum score") + " " + data.minScore].filter(Boolean).join(" · ")}</p>
            <blockquote>{data.subject && data.channel==="Email" && <strong>{data.subject}<br/></strong>}{data.message}</blockquote>
            {recurring && active && <div className="sx-stack">
              <button type="button" disabled={record.locked} onClick={toggleAuto}>
                {automatic?<Pause size={15}/>:<Play size={15}/>}
                {t(automatic?"Stop automatic delivery":"Enable automatic delivery")}
              </button>
              <small>{t("Automatic delivery needs a host connector and an active local session. Editing the rule, pausing Studio or signing out stops it. Refresh to check handoffs.")}</small>
            </div>}
            <div className="sx-actions">
              <button type="button" className="sx-primary" disabled={record.locked}
                onClick={() => record.save({ ...data, mode: active ? "paused" : "active" })}>
                {active ? <Pause size={15}/> : <Play size={15}/>}{t(active ? "Pause" : "Resume")}
              </button>
              <button type="button" disabled={record.locked} onClick={edit}>{t("Return to draft")}</button>
              <button type="button" onClick={() => record.open(null)}>{t(recurring ? "New rule" : "New campaign")}</button>
            </div>
            <Feedback record={record}/>
          </> : <Form record={record} submit={activate}>
            <div className="sx-fields">
              <Field record={record} name="name" label={recurring ? "Rule name" : "Campaign name"} required />
              <Field record={record} name="channel" label="Channel" options={outreachChannels.map(item => [item, t(item)])} />
              {recurring ? <>
                <Field record={record} name="trigger" label="Trigger" options={triggers}
                  change={trigger => record.patch({ trigger, stage: "" })} />
                <Field record={record} name="delay" label="Wait (days)" type="number" min="0" max="365" required />
              </> : <Field record={record} name="date" label="Review date" type="date" required />}
              <Field record={record} name="batchSize" label="Batch size" type="number" min="1" max="50" required />
              <Field record={record} name="minScore" label="Minimum score" type="number" min="0" max="100" required />
              {(!recurring || data.trigger === "lead") && <Field record={record} name="stage" label="Stage"
                options={{ "": "All stages", ...stages }}/>}
              <Field record={record} name="owner" label="Sales owner"
                options={[["", t("All owners")], ...fields(contacts.map(row => row.data.owner))]}/>
              <Field record={record} name="source" label="Lead source"
                options={[["", t("All sources")], ...fields(contacts.map(row => row.data.source))]}/>
              <CreativePicker record={record} target="message"/>
            </div>
            {data.channel === "Email" && <Field record={record} name="subject" label="Email subject" maxLength={160}/>}
            <Field record={record} name="message" label="Message" type="area" rows={5} />
            <small>{t("Personalise with {name}, {owner} or {source}.")}</small>
            <Writer key={saved?.id} prompt={prompt} apply={message => record.patch({ message })}/>
            <Actions record={record} label={recurring ? "Enable local rule" : "Create review queue"}
              newLabel={recurring ? "New rule" : "New campaign"} />
            {!record.confirm && <button type="button" onClick={() => record.save()}>{t("Save draft")}</button>}
          </Form>}
          <small>{t(recurring
            ? "Review includes earlier events. Automatic delivery applies only to new matching events after you enable it."
            : "The queue saves selected contacts and checks current permission again when you refresh. Review dates use Malaysia time.")}</small>
        </Box>
        <List title={recurring ? "Saved rules" : "Saved campaigns"} rows={record.rows} active={saved?.id}
          choose={row => record.open(row)} empty="Your saved drafts and queues appear here."
          subtitle={row => row.data.channel} detail={row => t(modes[row.data.mode])}/>
      </div>
      <div className="sx-stack">
        {data.mode === "paused" ? <Box title={t("Paused")}><p>{t("Resume to review drafts.")}</p></Box>
          : <Review key={saved?.id} {...{ record, queue, recurring, active }}/>}
        <p>{t("Only opted-in addresses are included. Duplicates and conflicting permissions are excluded.")} {t("Excluded")} · {skipped}</p>
        {data.channel === "WhatsApp" && <p>{t("Confirm the WhatsApp reply window and template requirements in your inbox before sending.")}</p>}
      </div>
    </div>
  </>;
}
