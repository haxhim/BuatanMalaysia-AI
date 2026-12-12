import React, { useMemo, useRef, useState } from "react";
import { Check, PenLine, Save, TriangleAlert } from "lucide-react";
import Experiment from "./Experiment";
import Log from "./Log";
import {
  localDay, maxBytes, maxItems, newItem, nextId, readProject, titleLimit, validDay,
} from "./model";
import "./style.css";

export default function Panel({ value, save, busy, lang, t }) {
  const today = localDay();
  const initial = useMemo(() => readProject(value, today), [value, today]);
  const [draft, setDraft] = useState(null);
  const [saved, setSaved] = useState(null);
  const [writing, setWriting] = useState(false);
  const [open, setOpen] = useState(null);
  const pending = useRef(false);
  const panel = useRef(null);
  // Keep the accepted copy visible until the parent supplies fresh state.
  const source = JSON.stringify(initial);
  const baseline = saved?.source === source ? saved.data : initial;
  const project = draft ?? baseline;
  const { bus, items } = project;
  const json = JSON.stringify(project);
  const dirty = draft !== null && json !== JSON.stringify(baseline);
  const sample = !saved && !Array.isArray(value?.items);
  const locked = busy || writing;
  const full = items.length >= maxItems;
  const recorded = items.find((item) => item.bus === bus);
  const invalid = project.title?.trim() === "" || !validDay(project.presentation) ||
    items.some((item) => item.title?.trim() === "" || !validDay(item.due));
  const tooLarge = new TextEncoder().encode(json).length > maxBytes;
  const blocked = locked || invalid || tooLarge || (!dirty && !sample);

  function update(patch) {
    if (locked || pending.current) return;
    const next = { ...project, ...patch };
    setDraft(JSON.stringify(next) === JSON.stringify(baseline) ? null : next);
  }

  async function persist() {
    if (pending.current || blocked) return;
    pending.current = true;
    setWriting(true);
    try {
      if (await save(project)) {
        setSaved({ source, data: project });
        setDraft(null);
      }
    } finally {
      pending.current = false;
      setWriting(false);
    }
  }

  function focusField(selector) {
    requestAnimationFrame(() => {
      const field = panel.current?.querySelector(selector);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "nearest" });
    });
  }

  function add(trial) {
    if (locked || full) return;
    const id = nextId(items);
    const item = trial === null
      ? newItem(id, today)
      : newItem(id, today, "run", false, "done", trial);
    update({ items: [item, ...items] });
    setOpen(id);
    focusField(trial === null ? ".bm-uni-editor input" : ".bm-uni-editor textarea");
  }

  const saveButton = (label) => (
    <button type="button" className="bm-uni-action bm-uni-save" disabled={blocked} onClick={persist}>
      <Save size={16} />{label}
    </button>
  );

  return (
    <div className="bm-uni" ref={panel} lang={lang}>
      <fieldset disabled={locked} aria-busy={Boolean(locked)} aria-label={t("Final year project")}>
        <div className="bm-uni-toolbar">
          <label className="bm-uni-title">
            <span className="bm-uni-eyebrow">{t("Final year project")}<PenLine size={13} /></span>
            <input type="text" required maxLength={titleLimit} aria-label={t("Project title")}
              placeholder={t("Project title")} value={project.title ?? t("Campus bus study")}
              onChange={(event) => update({ title: event.target.value })} />
          </label>
          <div className="bm-uni-tools">
            <span role="status" className="bm-uni-state">
              {!locked && (dirty ? t("Unsaved changes") : sample ? t("Sample") : <><Check size={14} />{t("Saved")}</>)}
            </span>
            {saveButton(locked ? t("Saving…") : t("Save"))}
          </div>
        </div>
        {(invalid || tooLarge) && <div className="bm-uni-warning" role="alert">
          <TriangleAlert size={15} />{tooLarge ? t("Shorten the notes before saving.") : t("Fill in all titles and dates before saving.")}
        </div>}
        <div className="bm-uni-spread">
          <Experiment bus={bus} t={t} changeBus={(time) => update({ bus: time })}
            full={full} recorded={recorded} record={() => {
              if (!recorded) return add(bus);
              setOpen(recorded.id);
              focusField(".bm-uni-editor textarea");
            }} />
          <Log project={project} update={update} today={today} t={t} lang={lang}
            open={open} setOpen={setOpen} add={add} replay={(time) => {
              update({ bus: time });
              focusField('input[type="range"]');
              panel.current?.querySelector(".bm-uni-experiment")?.scrollIntoView({ block: "nearest" });
            }} />
        </div>
        {dirty && <div className="bm-uni-bottom">
          <span>{invalid ? t("Fill in all titles and dates before saving.") : t("Unsaved changes")}</span>
          {saveButton(t("Save changes"))}
        </div>}
      </fieldset>
    </div>
  );
}
