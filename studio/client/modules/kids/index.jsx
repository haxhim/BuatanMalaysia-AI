import React, { useEffect, useId, useRef, useState } from "react";
import {
  ArrowDownToLine,
  Check,
  Dices,
  Download,
  LoaderCircle,
  MousePointerClick,
  Redo2,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Star,
  Undo2,
  Wind,
} from "lucide-react";
import { colours, motifs, Motif, original, Wau } from "./Wau";
import { Kampung } from "./Kampung";
import "./style.css";

const stamps = colours.length * motifs;
const targets = [
  [22, 32],
  [52, 20],
  [78, 40],
];

function readDesign(value) {
  const a = value?.wau;
  return Array.isArray(a) &&
    a.length === original.length &&
    original.every((_, i) => Number.isInteger(a[i]) && a[i] >= 0 && a[i] < stamps)
    ? a
    : null;
}

function equal(a, b) {
  return a?.every((n, i) => n === b[i]);
}

// Reuse only the vector artwork. The file needs no scripts, styles or external resources.
function postcard(background, kite) {
  const scene = background.cloneNode(true);
  scene.setAttribute("width", "1440");
  scene.setAttribute("height", "960");
  scene.setAttribute("viewBox", "0 0 900 600");
  const wau = kite.cloneNode(true);
  wau.setAttribute("width", "540");
  wau.setAttribute("height", "480");
  wau.setAttribute("x", "180");
  wau.setAttribute("y", "18");
  const tilt = document.createElementNS(scene.namespaceURI, "g");
  tilt.setAttribute("transform", "rotate(-9 450 260)");
  tilt.append(wau);
  scene.append(tilt);
  for (const node of [scene, ...scene.querySelectorAll("*")]) {
    for (const name of ["style", "class", "role", "aria-label", "tabindex", "aria-hidden"]) {
      node.removeAttribute(name);
    }
  }
  const file = new Blob([new XMLSerializer().serializeToString(scene)], { type: "image/svg+xml" });
  const link = document.createElement("a");
  link.download = "wau-bulan.svg";
  link.href = URL.createObjectURL(file);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

function Brushes({ t, stamp, setStamp, surprise }) {
  const colour = Math.floor(stamp / motifs);
  const kind = stamp % motifs;
  const names = [t("Flower"), t("Leaf"), t("Star"), t("Diamond")];
  const paints = [
    t("Mango yellow"),
    t("Chilli red"),
    t("Rose pink"),
    t("Orchid purple"),
    t("Ocean blue"),
    t("Sky blue"),
    t("Jade green"),
    t("Midnight blue"),
  ];
  return (
    <div className="bm-kids-tools">
      <section>
        <h3>
          <span>1</span>
          {t("Choose a motif")}
        </h3>
        <div className="bm-kids-motifs">
          {names.map((name, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={kind === i}
              onClick={() => setStamp(colour * motifs + i)}
            >
              <svg
                aria-hidden="true"
                viewBox="-54 -54 108 108"
                fill={["#ff835b", "#55d3a1", "#ffce34", "#b797ff"][i]}
                stroke="#22265a"
                strokeWidth="4"
                strokeLinejoin="round"
              >
                <Motif kind={i} />
              </svg>
              {name}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>
          <span>2</span>
          {t("Pick a colour")}
        </h3>
        <div className="bm-kids-paints">
          {colours.map((hex, i) => (
            <button
              key={hex}
              type="button"
              title={paints[i]}
              aria-label={paints[i]}
              aria-pressed={colour === i}
              onClick={() => setStamp(i * motifs + kind)}
            >
              <span style={{ backgroundColor: hex }}>
                {colour === i && <Check size={21} strokeWidth={3.5} />}
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="bm-kids-hint">
        <h3>
          <span>3</span>
          {t("Tap your wau")}
        </h3>
        <p>{t("Tap one wing and watch the pattern appear on both sides!")}</p>
      </section>
      <button type="button" className="bm-kids-surprise" onClick={surprise}>
        <Dices size={20} />
        {t("Surprise me!")}
      </button>
    </div>
  );
}

function Challenge({ t, caught, wind, setWind, restart }) {
  return (
    <div className="bm-kids-tools bm-kids-challenge">
      <div role="status">
        <div className="bm-kids-stars" aria-hidden="true">
          {targets.map((_, i) => (
            <Star key={i} size={42} fill={caught.includes(i) ? "#ffca2a" : "none"} />
          ))}
        </div>
        <h3>{caught.length === targets.length ? t("You got all three!") : t("Catch the stars")}</h3>
        <p>
          {caught.length === targets.length
            ? t("Land to decorate your wau again or take home a postcard.")
            : t("Tap a star in the sky. Your wau will swoop over to catch it.")}
        </p>
        <strong>
          {t("Stars caught")} {caught.length} / {targets.length}
        </strong>
      </div>
      <div>
        <h3>
          <Wind size={21} />
          {t("Wind speed")}
        </h3>
        <div className="bm-kids-wind">
          {[t("Gentle"), t("Breezy"), t("Strong")].map((name, i) => (
            <button type="button" key={i} aria-pressed={wind === i} onClick={() => setWind(i)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="bm-kids-surprise" onClick={restart}>
        <RotateCcw size={18} />
        {t("Play again")}
      </button>
    </div>
  );
}

export default function Panel({ value, save, busy, lang, t }) {
  const id = useId().replace(/[^a-z0-9_-]/gi, "");
  const background = useRef(null);
  const kite = useRef(null);
  const writing = useRef(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [history, setHistory] = useState({ past: [], future: [] });
  const [stamp, setStamp] = useState(2);
  const [flying, setFlying] = useState(false);
  const [target, setTarget] = useState(null);
  const [caught, setCaught] = useState([]);
  const [wind, setWind] = useState(1);
  const { past, future } = history;
  const baseline = saved ?? readDesign(value);
  const design = history.current ?? baseline ?? original;
  const clean = equal(baseline, design);
  const seeking = target !== null && !caught.includes(target);
  const [x, y] = targets[target] ?? [48, 42];

  useEffect(() => {
    if (!seeking) return;
    const timer = setTimeout(() => setCaught((list) => [...list, target]), 700);
    return () => clearTimeout(timer);
  }, [seeking, target]);

  function change(next) {
    if (equal(next, design)) return;
    setHistory({ past: [...past.slice(-23), design], current: next, future: [] });
  }

  function paint(i) {
    change(design.map((n, j) => (j === i ? stamp : n)));
  }

  function resetFlight() {
    setCaught([]);
    setTarget(null);
  }

  async function persist() {
    if (busy || writing.current || clean) return;
    writing.current = true;
    setSaving(true);
    try {
      if (await save({ wau: design.slice() })) setSaved(design);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="bm-kids" lang={lang}>
      <div className="bm-kids-header">
        <div>
          <h2>
            {t("My Wau Bulan")}
            <Sparkles aria-hidden="true" size={28} />
          </h2>
          <p>{t("Design your own moon kite and fly it over the rice fields.")}</p>
        </div>
        <div className="bm-kids-actions">
          <button
            type="button"
            className="bm-kids-download"
            title={t("Download an SVG postcard")}
            onClick={() => postcard(background.current, kite.current)}
          >
            <Download size={17} />
            {t("Postcard")} <span>{t("SVG")}</span>
          </button>
          <button
            type="button"
            className="bm-kids-save"
            disabled={busy || saving || clean}
            aria-busy={saving}
            onClick={persist}
          >
            {saving ? (
              <LoaderCircle className="bm-kids-loader" size={18} />
            ) : clean ? (
              <Check size={18} />
            ) : (
              <Save size={18} />
            )}
            <span aria-live="polite">{saving ? t("Saving…") : clean ? t("Saved") : t("Save")}</span>
          </button>
        </div>
      </div>

      <div className="bm-kids-board">
        <div className="bm-kids-sky" data-flying={flying}>
          <svg
            ref={background}
            className="bm-kids-landscape"
            width="100%"
            height="100%"
            aria-hidden="true"
          >
            <Kampung id={`bm-kids-${id}`} />
          </svg>
          <div
            className="bm-kids-position"
            style={
              flying ? { left: x + "%", top: y + "%", "--sway": ["7s", "4s", "2.2s"][wind] } : undefined
            }
          >
            <svg
              ref={kite}
              role={flying ? "img" : "group"}
              aria-label={t("Wau Bulan canvas")}
              viewBox="-275 -211 550 450"
              className="bm-kids-wau"
              overflow="visible"
            >
              <path
                d="M0 13C160 225-56 276 300 760S430 1180 570 1750"
                fill="none"
                stroke="#213954"
                strokeWidth="2"
                pointerEvents="none"
              />
              <Wau design={design} paint={flying ? null : paint} t={t} />
            </svg>
          </div>
          {flying ? (
            targets.map(
              ([left, top], i) =>
                !caught.includes(i) && (
                  <button
                    key={i}
                    type="button"
                    className="bm-kids-target"
                    aria-label={t("Catch star") + " " + (i + 1)}
                    style={{ left: left + "%", top: top + "%" }}
                    aria-disabled={seeking}
                    onClick={() => !seeking && setTarget(i)}
                  >
                    <Star size={44} fill="#ffdb2b" stroke="#b56704" strokeWidth={1.8} />
                  </button>
                ),
            )
          ) : (
            <div className="bm-kids-history">
              <button
                type="button"
                title={t("Undo")}
                aria-label={t("Undo")}
                disabled={!past.length}
                onClick={() =>
                  setHistory({
                    past: past.slice(0, -1),
                    current: past.at(-1),
                    future: [design, ...future],
                  })
                }
              >
                <Undo2 size={20} />
              </button>
              <button
                type="button"
                title={t("Redo")}
                aria-label={t("Redo")}
                disabled={!future.length}
                onClick={() =>
                  setHistory({ past: [...past, design], current: future[0], future: future.slice(1) })
                }
              >
                <Redo2 size={20} />
              </button>
              <button
                type="button"
                title={t("Reset wau")}
                aria-label={t("Reset wau")}
                disabled={equal(original, design)}
                onClick={() => change(original)}
              >
                <RotateCcw size={18} />
              </button>
            </div>
          )}
          {flying && (
            <div className="bm-kids-counter" aria-hidden="true">
              <Star size={20} fill="#ffca2a" />
              {caught.length} / {targets.length}
            </div>
          )}
          {!flying && (
            <div className="bm-kids-pointer" aria-hidden="true">
              <MousePointerClick size={26} />
            </div>
          )}
          <button
            type="button"
            className="bm-kids-fly"
            onClick={() => {
              resetFlight();
              setFlying(!flying);
            }}
          >
            {flying ? <ArrowDownToLine size={23} /> : <Send size={22} />}
            {flying ? t("Land my wau") : t("Fly my wau!")}
          </button>
        </div>

        {flying ? (
          <Challenge t={t} caught={caught} wind={wind} setWind={setWind} restart={resetFlight} />
        ) : (
          <Brushes
            t={t}
            stamp={stamp}
            setStamp={setStamp}
            surprise={() => change(original.map(() => Math.floor(Math.random() * stamps)))}
          />
        )}
      </div>
    </div>
  );
}
