"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines, Check, ChevronDown, Copy, Disc3, Download, Eraser, FlipHorizontal2,
  Grid2X2, Images, Maximize2, Pause, Play, Plus, Redo2, RotateCcw, RotateCw,
  Save, Trash2, Type, Undo2, X,
} from "lucide-react";
import { downloadPoster, motifs, palettes, Poster, tilePath, useSpin } from "./Poster";
import "./style.css";

const limit = 12;
const fields = { heading: 24, title: 12, subtitle: 12, footer: 36 };

function starter(t) {
  return {
    heading: t("Music festival"), title: t("Batik"), subtitle: t("Hujan"),
    footer: t("Kuala Lumpur • 8 PM"), pattern: motifs[0], palette: 0,
    speed: 8, direction: 1, rotation: 0,
  };
}

function cleanText(value, length) {
  return Array.from(value.slice(0, length * 2).replace(/[\p{Cc}\p{Cs}\uFFFE\uFFFF]/gu, ""))
    .slice(0, length).join("");
}

// A portfolio only stores the editable design parameters, never SVG or image bytes.
function readPortfolio(value) {
  const list = [];
  if (!Array.isArray(value?.posters)) return list;
  for (const entry of value.posters) {
    if (list.length >= limit) break;
    const { id, design } = entry ?? {};
    if (typeof id !== "string" || !/^[a-z0-9-]{1,50}$/i.test(id) || list.some((p) => p.id === id)) continue;
    if (typeof design?.pattern !== "string" || !/^[01]{64}$/.test(design.pattern)) continue;
    const { palette, speed, direction, rotation } = design;
    const text = {};
    for (const [key, length] of Object.entries(fields)) {
      text[key] = typeof design[key] === "string" ? cleanText(design[key], length) : "";
    }
    list.push({
      id,
      design: {
        ...text, pattern: design.pattern,
        palette: Number.isInteger(palette) && palettes[palette] ? palette : 0,
        speed: Number.isInteger(speed) && speed >= 1 && speed <= 24 ? speed : 8,
        direction: direction === -1 ? -1 : 1,
        rotation: Number.isFinite(rotation) ? rotation % 360 : 0,
      },
    });
  }
  return list;
}

function historyFor(design) {
  return { past: [], current: design, future: [], original: design };
}

function IconButton({ label, icon: Icon, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} {...props}>
      <Icon size={17} aria-hidden="true" />
    </button>
  );
}

function TileEditor({ t, design, edit }) {
  const stroke = useRef(null);
  const [active, setActive] = useState(0);
  const { palette, pattern } = design;
  const colors = [t("Electric lime"), t("Sunset"), t("Blue lagoon"), t("Candy pink"), t("Jade")];
  const names = [t("Raindrop"), t("Blossom"), t("Wave"), t("Star")];
  function paint(cell, start) {
    const brush = stroke.current;
    if (!brush || cell < 0 || cell >= 64 || brush.bits[cell] === brush.bit) return;
    brush.bits[cell] = brush.bit;
    edit({ pattern: brush.bits.join("") }, !start);
  }
  function move(event) {
    if (stroke.current?.id !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(8 * (event.clientX - rect.left) / rect.width);
    const y = Math.floor(8 * (event.clientY - rect.top) / rect.height);
    if (x >= 0 && y >= 0 && x < 8 && y < 8) paint(y * 8 + x, false);
  }
  function start(event, i) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.parentElement.setPointerCapture(event.pointerId);
    stroke.current = { id: event.pointerId, bits: [...pattern], bit: pattern[i] === "1" ? "0" : "1" };
    setActive(i);
    paint(i, true);
  }
  function key(event, i) {
    const step = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (i + step + 64) % 64;
    setActive(next);
    event.currentTarget.parentElement.children[next].focus();
  }
  return (
    <>
      <div className="bt-label"><span>{t("Palette")}</span><span>{colors[palette]}</span></div>
      <div className="bt-palettes">
        {palettes.map(([base, , ink, title, petal], i) => (
          <button type="button" key={base} title={colors[i]} aria-label={colors[i]} aria-pressed={i === palette}
            onClick={() => edit({ palette: i })}>
            {[base, title, petal, ink].map((color) => <span key={color} style={{ backgroundColor: color }} />)}
            {palette === i && <Check size={13} strokeWidth={3} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div className="bt-label"><span>{t("Motif editor")}</span><span>8 × 8</span></div>
      <div className="bt-draw">
        <div className="bt-grid" role="group" aria-label={t("Draw a motif")}
          onPointerMove={move} onLostPointerCapture={() => { stroke.current = null; }}>
          {Array.from(pattern, (bit, i) => (
            <button type="button" key={i} aria-pressed={bit === "1"}
              aria-label={t("Pixel") + " " + (Math.floor(i / 8) + 1) + ", " + (i % 8 + 1)}
              tabIndex={i === active ? 0 : -1} onKeyDown={(event) => key(event, i)}
              onPointerDown={(event) => start(event, i)}
              onClick={(event) => {
                if (!event.detail) edit({ pattern: pattern.slice(0, i) + (bit === "1" ? "0" : "1") + pattern.slice(i + 1) });
              }} />
          ))}
        </div>
        <div className="bt-motifs">
          {motifs.map((bits, i) => (
            <button type="button" key={bits} aria-pressed={pattern === bits} aria-label={names[i]}
              title={names[i]} onClick={() => edit({ pattern: bits })}>
              <svg width="22" height="22" viewBox="0 0 8 8" fill="currentColor" aria-hidden="true">
                <path d={tilePath(bits)} />
              </svg>
              <span>{names[i]}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="bt-tools">
        <IconButton label={t("Rotate motif")} icon={RotateCw}
          onClick={() => edit({ pattern: [...pattern].map((_, i) => pattern[56 - 8 * (i % 8) + Math.floor(i / 8)]).join("") })} />
        <IconButton label={t("Flip motif")} icon={FlipHorizontal2}
          onClick={() => edit({ pattern: [...pattern].map((_, i) => pattern[i ^ 7]).join("") })} />
        <button type="button" onClick={() => edit({ pattern: "0".repeat(64) })}>
          <Eraser size={15} />{t("Clear grid")}
        </button>
      </div>
      <p>{t("Tap or drag across the grid to draw. The poster updates as you go.")}</p>
    </>
  );
}

function Lettering({ t, design, edit }) {
  const labels = {
    heading: t("Top caption"), title: t("First line"),
    subtitle: t("Second line"), footer: t("Bottom caption"),
  };
  return (
    <>
      {Object.entries(fields).map(([key, max]) => (
        <label className="bt-input" key={key}>
          <span className="bt-label">
            <span>{labels[key]}</span><span aria-hidden="true">{Array.from(design[key]).length} / {max}</span>
          </span>
          <input type="text" autoComplete="off" spellCheck="false" value={design[key]}
            onChange={(event) => edit({ [key]: cleanText(event.target.value, max) })} />
        </label>
      ))}
      <p>{t("Use a stage name. Keep your school and contact details off the poster.")}</p>
    </>
  );
}

function Motion({ t, design, edit, playing, toggle }) {
  return (
    <div className="bt-motion">
      <div className="bt-label"><span>{t("Spin direction")}</span></div>
      <div className="bt-choices">
        <button type="button" onClick={() => edit({ direction: -1 })} aria-pressed={design.direction === -1}>
          <RotateCcw size={18} />{t("Left")}
        </button>
        <button type="button" onClick={() => edit({ direction: 1 })} aria-pressed={design.direction === 1}>
          <RotateCw size={18} />{t("Right")}
        </button>
      </div>
      <label className="bt-input">
        <span className="bt-label"><span>{t("Spin speed")}</span><span>{design.speed} {t("rpm")}</span></span>
        <input type="range" min="1" max="24" value={design.speed}
          onChange={(event) => edit({ speed: Number(event.target.value) })} />
      </label>
      <button type="button" className="bt-play" onClick={toggle}>
        {playing ? <Pause size={16} /> : <Play size={16} />}
        {playing ? t("Pause motion") : t("Play motion")}
      </button>
      <p>{t("Pause on your favourite frame. PNG and SVG exports are still images.")}</p>
    </div>
  );
}

export default function Panel({ value, save, busy, lang, t }) {
  const posters = useMemo(() => readPortfolio(value), [value]);
  const [history, setHistory] = useState(() => historyFor(starter(t)));
  const [id, setId] = useState(null);
  const [tab, setTab] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pending, setPending] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState("");
  const saving = useRef(false);
  const preview = useRef(null);
  const large = useRef(null);
  const menu = useRef(null);
  const panel = useRef(null);
  const design = history.current;
  const dirty = Object.keys(design).some((key) => design[key] !== history.original[key]);
  const locked = busy || pending;
  const active = posters.find((p) => p.id === id);
  const tabs = [[Grid2X2, t("Motif")], [Type, t("Text")], [AudioLines, t("Motion")]];
  const spin = useSpin(design, playing);
  function toggle() {
    if (playing) edit({ rotation: spin.angle.current });
    setPlaying(!playing);
  }

  useEffect(() => {
    const outside = (event) => {
      if (menu.current && !menu.current.contains(event.target)) menu.current.open = false;
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  function edit(change, continuous = false) {
    if (locked) return;
    setMessage("");
    setHistory((h) => {
      if (Object.keys(change).every((key) => h.current[key] === change[key])) return h;
      const past = continuous ? h.past : [...h.past.slice(-59), h.current];
      return { ...h, past, current: { ...h.current, ...change }, future: [] };
    });
  }
  function step(undo) {
    setMessage("");
    const source = undo ? "past" : "future";
    const target = undo ? "future" : "past";
    setHistory((h) => ({
      ...h, current: h[source].at(-1), [source]: h[source].slice(0, -1), [target]: [...h[target], h.current],
    }));
  }
  function open(item) {
    if (dirty && !window.confirm(t("Discard unsaved changes to this poster?"))) return;
    setHistory(historyFor(item?.design ?? starter(t)));
    setPlaying(false);
    setId(item?.id ?? null);
    setTab(0);
    setMessage("");
    panel.current.scrollIntoView({ block: "start" });
  }
  async function write(removeId = null, copy = false) {
    if (locked || saving.current) return;
    if (removeId && !window.confirm(t("Delete this poster from your portfolio?"))) return;
    const nextId = removeId || (!copy && active?.id) || crypto.getRandomValues(new Uint32Array(4)).join("-");
    const next = posters.filter((p) => p.id !== nextId);
    const snapshot = playing ? { ...design, rotation: spin.angle.current } : design;
    if (!removeId) next.unshift({ id: nextId, design: snapshot });
    if (next.length > limit) {
      setMessage(t("Your portfolio is full. Delete a poster to make space."));
      return;
    }
    if (!removeId && playing) toggle();
    saving.current = true;
    setPending(true);
    setMessage("");
    try {
      if (!(await save({ posters: next }))) return;
      if (removeId) {
        if (removeId === id) setId(null);
        setMessage(t("Poster deleted"));
      } else {
        setHistory((h) => ({ ...h, original: snapshot }));
        setId(nextId);
        setMessage(t("Saved to portfolio"));
      }
    } catch {
      setMessage(t("Could not save. Your draft is still here."));
    } finally {
      saving.current = false;
      setPending(false);
    }
  }
  async function download(format) {
    menu.current.open = false;
    setExporting(true);
    setMessage("");
    try {
      const name = (design.title + "-" + design.subtitle).toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
      await downloadPoster(preview.current, format, name || "batik-hujan");
    } catch {
      setMessage(t("Export failed. Try again or choose another format."));
    } finally {
      setExporting(false);
    }
  }
  const controls = { t, design, edit };
  const label = (d) => [d.title, d.subtitle].join(" ").trim() || t("Untitled poster");
  return (
    <section className="bm-teens" lang={lang} ref={panel} aria-label={t("Poster studio")}>
      <div className="bt-studio">
        <div className="bt-bar">
          <div className="bt-brand">
            <Disc3 size={36} strokeWidth={2.2} />
            <div><span>{t("Poster studio")}</span><h2>{t("Batik Hujan")}</h2></div>
          </div>
          <div className="bt-history">
            <IconButton icon={Undo2} label={t("Undo")} disabled={locked || !history.past.length} onClick={() => step(true)} />
            <IconButton icon={Redo2} label={t("Redo")} disabled={locked || !history.future.length} onClick={() => step(false)} />
          </div>
          <div className="bt-actions">
            <details ref={menu} className="bt-export"
              onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) menu.current.open = false; }}
              onKeyDown={(event) => { if (event.key === "Escape") menu.current.open = false; }}>
              <summary><Download size={16} />{t("Export")}<ChevronDown size={14} /></summary>
              <div>
                <button type="button" onClick={() => download("png")} disabled={exporting}>{t("Download PNG")}<span>1600 × 2000</span></button>
                <button type="button" onClick={() => download("svg")} disabled={exporting}>{t("Download SVG")}<span>{t("Vector image")}</span></button>
              </div>
            </details>
            <button className="bt-save" type="button" disabled={locked} onClick={() => write()}>
              {active && !dirty && !pending ? <Check size={17} /> : <Save size={16} />}
              {pending ? t("Saving…") : t("Save")}
            </button>
          </div>
        </div>
        <div className="bt-body">
          <div className="bt-stage">
            <div className="bt-view">
              <Poster svgRef={preview} design={design} label={label(design)} layer={spin.small} />
            </div>
            <div className="bt-view-tools">
              <button type="button" disabled={locked} onClick={toggle} aria-pressed={playing}>
                {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
                {playing ? t("Pause") : t("Play")}
              </button>
              <span>1600 × 2000</span>
              <IconButton label={t("Enlarge poster")} icon={Maximize2} onClick={() => large.current.showModal()} />
            </div>
          </div>
          <fieldset className="bt-edit" disabled={locked} aria-label={t("Poster controls")}>
            <div className="bt-tabs">
              {tabs.map(([Icon, name], i) => (
                <button key={i} type="button" aria-pressed={i === tab} onClick={() => setTab(i)}>
                  <Icon size={16} />{name}
                </button>
              ))}
            </div>
            {tab === 0 && <TileEditor {...controls} />}
            {tab === 1 && <Lettering {...controls} />}
            {tab === 2 && <Motion {...controls} playing={playing} toggle={toggle} />}
          </fieldset>
        </div>
        <div role="status" className="bt-status">{message}</div>
        <div className="bt-shelf">
          <div className="bt-shelf-head">
            <h3><Images size={18} />{t("My portfolio")}<span>{posters.length} / {limit}</span></h3>
            <div>
              {active && <button type="button" disabled={locked} onClick={() => write(null, true)}><Copy size={15} />{t("Save a copy")}</button>}
              <button type="button" disabled={locked} onClick={() => open()}><Plus size={16} />{t("New poster")}</button>
            </div>
          </div>
          {!posters.length && <p>{t("Save a poster here to edit it again later.")}</p>}
          <div className="bt-library">
            {posters.map((item) => (
              <div key={item.id} className="bt-card">
                <button type="button" aria-pressed={item.id === id} aria-label={t("Edit poster") + " " + label(item.design)}
                  onClick={() => open(item)} disabled={locked}>
                  <Poster design={item.design} label={label(item.design)} />
                  <span>{label(item.design)}</span>
                </button>
                <IconButton label={t("Delete poster") + " " + label(item.design)} icon={Trash2} disabled={locked} onClick={() => write(item.id)} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <dialog ref={large} aria-label={t("Enlarge poster")}>
        <IconButton label={t("Close")} icon={X} onClick={() => large.current.close()} />
        <Poster design={design} label={label(design)} layer={spin.large} />
      </dialog>
    </section>
  );
}
