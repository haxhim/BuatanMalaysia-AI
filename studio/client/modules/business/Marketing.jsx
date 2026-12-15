import React, { useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, CalendarPlus, Check, FilePenLine, FolderOpen, Globe, Megaphone,
  Plus, Radar, Save, Sparkles, Trash2,
} from "lucide-react";
import { makeId } from "./model";
import MetaGuide, { MetaTabs } from "./MetaGuide.jsx";
import { campaignFields, newGuide } from "./meta-guide.js";
import { ProductPicker } from "./Catalog.jsx";
import { marketingDraft, productKey } from "./catalog-data.js";
import { checkStep, fields, makePrompt, newProduct, profile, tools } from "./questions";
import { addDrafts, checkPanel, cleanSources, planPosts, productChange, readCaptions, readProjects, sourceLimit } from "./tools";
import { CopyButton, PlanEditor, Questions, Research } from "./GuidedSteps";

const icons = { market: Radar, website: Globe, ads: Megaphone, social: CalendarPlus, copy: FilePenLine };
const saveFailure = "Could not save. Your draft is still here.";
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default function Marketing({ value, save, busy, business, catalog, active = true, onCalendar, lang, t }) {
  const chosen = catalog?.selected;
  const selection = productKey(chosen);
  const [seen, setSeen] = useState(selection);
  const [preserved, setPreserved] = useState(false);
  const [original, setOriginal] = useState(() => marketingDraft(chosen));
  const [product, setProduct] = useState(original);
  const [task, setTask] = useState("market");
  const [step, setStep] = useState(0);
  const [manual, setManual] = useState(true);
  const [coach, setCoach] = useState(newGuide);
  const guide = useRef(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [query, setQuery] = useState(null);
  const [found, setFound] = useState(null);
  const [description, setDescription] = useState("");
  const [posts, setPosts] = useState([]);
  const working = useRef(false);
  const projects = readProjects(value);
  const { id, answers, results, sources } = product;
  const selected = projects?.find((entry) => entry.id === id);
  const conflict = id && !same(original, selected);
  const dirty = !same(product, original);
  const locked = busy || !!pending;
  const unsaved = dirty || posts.length > 0 || !!description || !!query || !!found?.length;
  const tool = tools[task];
  const steps = [["Product details", ...profile], ...tool.steps, ["Review & generate"]];
  const [title, ...ids] = steps[step];
  const last = step === steps.length - 1;
  const prompt = last ? makePrompt(task, product, lang, t) : "";
  const result = results[task] || "";
  const captions = task === "social" && result ? readCaptions(result) : null;
  const terms = query ?? answers.name.slice(0, 120);
  const canAsk = typeof business.ask === "function" && !!business.connectionName;

  function clear() {
    setDescription("");
    setError("");
    setMessage("");
    setConfirm(null);
  }
  function change(patch) {
    clear();
    if (patch.answers && campaignFields.some((key) => patch.answers[key] !== answers[key])) setCoach(newGuide());
    setProduct({ ...product, ...patch });
  }
  function load(next) {
    clear();
    setProduct(next);
    setOriginal(next);
    setCoach(newGuide());
    setPreserved(false);
    setStep(0);
    setPosts([]);
    setQuery(null);
    setFound(null);
  }
  function open(next) {
    if (unsaved) setConfirm({ type: "open", next });
    else load(next);
  }
  // A catalog item seeds a fresh project. A running request, unsaved input or
  // calendar drafts must not be rebound to a different product in the background.
  if (seen !== selection && !locked) {
    setSeen(selection);
    if (unsaved || confirm) setPreserved(true);
    else load(marketingDraft(chosen));
  }
  function showStep(index) {
    setStep(index);
    // Keep the next question visible after a long form or a list of search results.
    requestAnimationFrame(() => {
      const heading = guide.current;
      if (!heading || !heading.getClientRects().length) return;
      // A fast click or tab may have reached the new step before this frame.
      if (heading.parentElement.querySelector("input:focus, textarea:focus, select:focus")) return;
      heading.focus({ preventScroll: true });
      if (heading.getBoundingClientRect().top < 165) heading.scrollIntoView({ block: "center" });
    });
  }
  function go(index) {
    clear();
    if (index > step) {
      for (let i = 0; i < index; i++) {
        // Market research can start with a search and fill the first step later.
        if (i === 0 && task === "market" && index < steps.length - 1) continue;
        const issue = checkStep(task, i, answers);
        if (issue) {
          showStep(i);
          setError(issue);
          return;
        }
      }
    }
    showStep(index);
  }
  async function run(kind, failure, action) {
    if (locked || working.current) return;
    clear();
    working.current = true;
    setPending(kind);
    try {
      await action();
    } catch (error) {
      setError(error?.status ? error.message : failure);
    } finally {
      setPending("");
      working.current = false;
    }
  }
  async function persist(next, done) {
    const issue = checkPanel(next);
    if (issue) return setError(issue);
    await run("save", saveFailure, async () => {
      if (!(await save(next))) return setError(saveFailure);
      done();
    });
  }
  function saveProduct(remove = false) {
    if (!remove && !answers.name.trim()) {
      setStep(0);
      return setError("Enter a product or service name.");
    }
    if (conflict) return;
    const next = remove ? original : { ...product, id: id || makeId() };
    persist(productChange(value, next, remove), () => {
      if (remove) load(newProduct());
      else {
        setProduct(next);
        setOriginal(next);
      }
      setMessage(remove ? "Product project deleted." : "Product project saved.");
    });
  }
  function savePosts() {
    const batch = addDrafts(value, posts);
    if (batch.error) return setError(batch.error);
    persist(batch.next, () => {
      setPosts([]);
      setMessage("Drafts added to the content calendar.");
      onCalendar(posts[0].date);
    });
  }
  function search() {
    if (!terms.trim() || !business.search) return;
    run("search", "Search failed. Check the connection and try again.", async () => {
      setFound(null);
      setFound(cleanSources(await business.search(terms.trim())));
    });
  }
  function fill(source) {
    const include = sources.length < sourceLimit && !sources.includes(source);
    change({
      answers: {
        ...answers, name: source.title.slice(0, fields.name.max),
        offer: source.snippet || answers.offer,
      },
      sources: include ? [...sources, source] : sources,
    });
    showStep(0);
    setMessage("Check the imported product details against the original page.");
  }
  function describe() {
    run("details", "Could not draft product details. Review the excerpts and try again.", async () => {
      const text = await business.ask({
        task: "details",
        prompt: JSON.stringify({ product: answers.name || sources[0].title, sources }),
      });
      setDescription(text.trim().slice(0, 600));
    });
  }
  function ask() {
    if (prompt.length > 16000) return setError("Shorten the prompt to 16,000 characters by removing sources or shortening answers.");
    const failure = "AI did not return a result. Check your connection or copy the prompt.";
    run("ask", failure, async () => {
      const response = await business.ask({ task, prompt });
      if (typeof response !== "string" || !response.trim()) return setError(failure);
      change({ results: { ...results, [task]: response.trim() } });
    });
  }
  function prepare(ai) {
    clear();
    if (posts.length) return setConfirm({ type: "replace", ai });
    setPosts(planPosts(answers, t, ai ? captions : null));
  }
  function proceed() {
    if (confirm.type === "remove") saveProduct(true);
    if (confirm.type === "open") load(confirm.next);
    if (confirm.type === "replace") setPosts(planPosts(answers, t, confirm.ai ? captions : null));
    setConfirm(null);
  }
  const caution = {
    remove: "Delete this product project and its saved results? Existing calendar posts will stay.",
    open: "Discard unsaved project changes and calendar drafts to continue?",
    replace: "Replace your current calendar drafts with this plan?",
  };

  if (!active) return null;
  return (
    <section className="bm-studio" aria-label={t("Marketing studio")}>
      {chosen && <div className="bc-marketing">
        <ProductPicker {...{ catalog, t }} disabled={locked} />
        <button className="bm-outline" type="button" disabled={locked}
          onClick={() => open(marketingDraft(chosen))}>
          {t("Use selected product")}
        </button>
      </div>}
      {preserved && <p role="status" className="bm-summary">
        {chosen ? t("The selected product changed. Your draft is intact. Use the selected product when you are ready.")
          : t("This product is no longer in the catalog. Your draft is intact.")}
      </p>}
      <div className="bm-shelf">
        <label>
          <span><FolderOpen size={16} />{t("Product projects")} · {projects?.length ?? 0}</span>
          <select aria-label={t("Open product project")} value={id || ""} disabled={locked || !projects?.length}
            onChange={(e) => open(projects.find((item) => item.id === e.target.value) || newProduct())}>
            <option value="">{t("New product")}</option>
            {projects?.map((entry) => <option value={entry.id} key={entry.id}>
              {entry.answers.name}{entry.answers.brand && " · " + entry.answers.brand}
            </option>)}
          </select>
        </label>
        <div className="bm-wrap">
          <button type="button" disabled={locked} onClick={() => open(newProduct())}><Plus size={16} />{t("New product")}</button>
          {id && <button type="button" className="bm-remove" disabled={locked || !!conflict}
            onClick={() => setConfirm({ type: "remove" })}><Trash2 size={15} />{t("Delete project")}</button>}
          <button type="button" className="bm-primary" onClick={() => saveProduct()}
            disabled={locked || !!conflict || !projects || (!dirty && !!id)}>
            <Save size={16} />{t("Save project")}{dirty && " •"}
          </button>
        </div>
      </div>
      {(!projects || conflict) && <p className="bm-error" role="alert">
        {t("Product data changed or cannot be read. Reopen the dashboard before saving.")}
      </p>}
      {confirm && confirm.type !== "replace" && <Confirm {...{ t, proceed, setConfirm, locked }} text={caution[confirm.type]} />}
      {message && <div role="status" className="bm-summary">{t(message)}</div>}
      <div className="bm-workbench">
        <nav className="bm-tools" aria-label={t("Marketing tools")}>
          {Object.entries(tools).map(([key, item]) => {
            const Icon = icons[key];
            return (
              <button type="button" key={key} aria-pressed={task === key} disabled={locked}
                onClick={() => { clear(); setTask(key); setStep(0); }}>
                <Icon size={18} />{t(item.name)}
              </button>
            );
          })}
        </nav>
        <div className="bm-flow">
          <header>
            <h3>{t(tool.name)}</h3>
            <p>{t(tool.intro)}</p>
          </header>
          {task === "ads" && <MetaTabs {...{ t, manual }} locked={locked || !!confirm}
            select={(mode) => { clear(); setManual(mode); setStep(0); }} />}
          {task === "ads" && manual ? (
            <MetaGuide {...{ t, lang, business, answers, run, pending }} state={coach} setState={setCoach}
              change={(patch) => change({ answers: { ...answers, ...patch } })} locked={locked || !!confirm} />
          ) : <>
          <nav className="bm-steps" aria-label={t("Guide steps")}>
            {steps.map(([label], i) => <button type="button" key={label} disabled={locked}
              aria-current={step === i ? "step" : undefined} aria-label={t(label)} onClick={() => go(i)}>
              <span>{i < step ? <Check size={14} /> : i + 1}</span><b>{t(label)}</b>
            </button>)}
          </nav>
          <fieldset className="bm-workspace" disabled={locked || !!confirm} aria-busy={!!pending}>
            <h3 tabIndex={-1} ref={guide}>{t(title)}</h3>
            {!step && <p>{t("Use the same product across all five tools. Leave out private details, passwords and keys.")}</p>}
            {ids.length > 0 && <Questions {...{ ids, answers, lang, t }}
              change={(key, val) => change({ answers: { ...answers, [key]: val } })} />}
            {task === "market" && step === 2 && <>
              {sources.length > 0 && canAsk && <div className="bm-summary bm-stack">
                <p>{t("Send the product name and selected excerpts to draft a description with")} {business.connectionName}.</p>
                <button type="button" className="bm-outline" onClick={describe}>
                  <Sparkles size={16} />{pending === "details" ? t("Generating…") : t("Draft product details with AI")}
                </button>
                {description && <>
                  <label>{t("Check the description before replacing the offer.")}
                    <textarea rows={5} value={description} maxLength={600} onChange={e => setDescription(e.target.value)} />
                  </label>
                  <button type="button" className="bm-primary" disabled={!description.trim()} onClick={() => {
                    change({ answers: { ...answers, name: answers.name || sources[0].title.slice(0, fields.name.max), offer: description.trim() } });
                    showStep(0);
                  }}>{t("Apply product description")}</button>
                </>}
              </div>}
              <Research {...{ t, search, setQuery, found, sources, fill }}
                query={terms} available={typeof business.search === "function"} searching={pending === "search"}
                update={(list) => change({ sources: list })} />
            </>}
            {last && <>
              <p>{t("Only the prompt below goes to AI when you choose Generate. Check all claims before use.")}</p>
              {task === "market" && !sources.length && <div className="bm-notice">
                {t("No evidence selected. Treat all market claims as hypotheses.")}
              </div>}
              <label>{t("Your prompt")}<textarea rows={8} value={prompt} readOnly /></label>
              <div className="bm-line">
                <CopyButton t={t} text={prompt} label="Copy prompt" />
                <div className="bm-wrap">
                  <small>{canAsk ? business.connectionName : t("Choose a default AI connection first.")}</small>
                  <button type="button" className="bm-primary" disabled={!canAsk} onClick={ask}>
                    <Sparkles size={16} />{pending === "ask" ? t("Generating…") : t("Generate with AI")}
                  </button>
                </div>
              </div>
              {result && <div className="bm-result bm-stack">
                <div className="bm-line">
                  <strong>{t("Latest AI result")}</strong>
                  <div className="bm-wrap">
                    <CopyButton t={t} text={result} label="Copy result" />
                    <button type="button" onClick={() => change({ results: { ...results, [task]: "" } })}>
                      <Trash2 size={15} />{t("Clear result")}
                    </button>
                  </div>
                </div>
                <p>{t("Changes to your answers do not update this result. Generate again to refresh it.")}</p>
                {captions ? captions.map((entry, i) => <div key={i}><b>{entry.title}</b><div className="bm-answer">{entry.caption}</div></div>)
                  : <div className="bm-answer">{result}</div>}
              </div>}
              {task === "social" && <>
                {result && !captions && <p>{t("The reply is free text. Copy it into the editable drafts below.")}</p>}
                <div className="bm-wrap">
                  {captions && <button type="button" className="bm-primary" onClick={() => prepare(true)}>
                    <CalendarPlus size={16} />{t("Use AI captions")}
                  </button>}
                  <button type="button" className="bm-outline" onClick={() => prepare(false)}>
                    <FilePenLine size={16} />{t("Prepare drafts without AI")}
                  </button>
                </div>
              </>}
            </>}
            <div className="bm-line bm-next">
              {step > 0 && <button type="button" onClick={() => go(step - 1)}><ArrowLeft size={16} />{t("Back")}</button>}
              {!last && <button type="button" className="bm-primary" onClick={() => go(step + 1)}>
                {t("Next")}<ArrowRight size={16} />
              </button>}
            </div>
          </fieldset>
          {confirm?.type === "replace" && <Confirm {...{ t, proceed, setConfirm, locked }} text={caution.replace} />}
          {last && task === "social" && !!posts.length && <fieldset className="bm-workspace" disabled={locked || !!confirm}>
            <PlanEditor {...{ posts, setPosts, savePosts, t, locked }} />
          </fieldset>}
          </>}
          {error && <p role="alert" className="bm-error">{t(error)}</p>}
        </div>
      </div>
    </section>
  );
}

function Confirm({ t, proceed, setConfirm, text, locked }) {
  return <div className="bm-notice bm-line" role="alert">
    {t(text)}
    <div className="bm-wrap">
      <button type="button" disabled={locked} onClick={() => setConfirm(null)}>{t("Cancel")}</button>
      <button type="button" className="bm-danger" disabled={locked} onClick={proceed}>{t("Confirm")}</button>
    </div>
  </div>;
}
