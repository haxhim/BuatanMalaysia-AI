export function starterStyles(kind) {
  const kids = ["cartoon", "game", "animation"].includes(kind);
  const arts = ["poster", "chat", "portfolio"].includes(kind);
  const campus = ["research", "study", "viva"].includes(kind);
  const [ink, paper, accent, tint, highlight] = kids
    ? ["#222245", "#fff9df", "#5136b6", "#f2edff", "#ffba32"]
    : arts
      ? ["#231735", "#f4efff", "#5931b7", "#e9deff", "#ff7144"]
      : campus
        ? ["#162a46", "#eef5ff", "#194e9d", "#e0edff", "#75c0fb"]
        : ["#13372f", "#f1f7f1", "#0a624c", "#daf0e4", "#eca83d"];
  return `:root {
  --ink: ${ink};
  --paper: ${paper};
  --accent: ${accent};
  --tint: ${tint};
  --highlight: ${highlight};
  --muted: #535d6f;
  --line: #d3dae3;
  --display: ${kids ? 'ui-rounded, "Arial Rounded MT Bold", ' : ""}system-ui, sans-serif;
}
* { box-sizing: border-box; min-width: 0; }
[hidden] { display: none !important; }
body {
  margin: 0;
  font: 1rem/1.48 system-ui, sans-serif;
  color: var(--ink);
  background: var(--paper);
  ${kids || arts ? "background-image: radial-gradient(#30124616 1px, transparent 1px); background-size: 16px 16px;" : ""}
  overflow-wrap: anywhere;
}
main { width: min(100%, 980px); margin: auto; padding: clamp(14px, 4vw, 42px); }
header { margin: 0 0 clamp(15px, 3vw, 26px); }
header p { max-width: 64ch; color: var(--muted); }
.eyebrow { display: flex; gap: 9px; align-items: center; color: var(--accent); font-size: .75rem; font-weight: 800; text-transform: uppercase; letter-spacing: .105em; }
.eyebrow span { width: 13px; height: 13px; flex: none; background: var(--highlight); border-radius: 4px 50% 4px 50%; transform: rotate(28deg); }
h1, h2, h3, p, figure { margin: 0; }
h1, h2, h3 { font-family: var(--display); line-height: 1.12; letter-spacing: -.04em; text-wrap: balance; }
h1 { margin: 6px 0 9px; font-size: clamp(1.78rem, 5.1vw, 3rem); font-weight: 850; }
h2 { font-size: clamp(1.23rem, 3vw, 1.6rem); }
h3 { font-size: 1.08rem; }
small, .muted { color: var(--muted); font-size: .87rem; }
button, input, select, textarea {
  font: inherit;
  color: var(--ink);
  background: white;
  border: 1px solid #acb6c5;
  border-radius: 10px;
  min-height: 44px;
  padding: 9px 12px;
}
button, select, input[type=range] { cursor: pointer; }
button { font-size: .93rem; font-weight: 730; line-height: 1.3; overflow-wrap: anywhere; }
button:disabled { opacity: .47; cursor: default; }
button.primary, button[aria-pressed=true] { background: var(--accent); color: white; border-color: var(--accent); }
button:enabled:hover { border-color: var(--accent); box-shadow: 0 2px 0 var(--tint); }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
label { display: grid; gap: 5px; font-size: .86rem; font-weight: 720; }
input, select, textarea { display: block; width: 100%; font-size: 1rem; font-weight: 450; }
input:user-invalid { border-color: #b03126; }
textarea { resize: vertical; min-height: 76px; }
input[type=range] { accent-color: var(--accent); margin: 0; padding: 0; }
.panel {
  padding: clamp(14px, 3vw, 24px);
  border-radius: 19px;
  background: white;
  border: ${kids ? "2px solid var(--ink)" : "1px solid var(--line)"};
  box-shadow: ${kids ? "0 4px var(--ink)" : "0 7px 22px #13213a08"};
}
.stack { display: grid; gap: 14px; align-content: start; }
.bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.split { justify-content: space-between; }
.grow { flex: 1 1 140px; }
.grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr)); }
.pair { display: grid; gap: 18px; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); align-items: start; }
.tag { border-radius: 30px; padding: 5px 11px; background: var(--tint); color: var(--accent); font-size: .81rem; font-weight: 750; }
.metric { font-size: clamp(1.25rem, 3vw, 1.85rem); letter-spacing: -.04em; font-weight: 790; font-variant-numeric: tabular-nums; }
.error { color: #a22d20; font-weight: 650; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
svg { display: block; width: 100%; }
@media (max-width: 610px) {
  .pair { grid-template-columns: 1fr; }
  header p { font-size: .92rem; }
}
@media (prefers-reduced-motion: no-preference) {
  button { transition: transform .14s, box-shadow .14s; }
  button:enabled:active { transform: translateY(2px); }
}
`;
}
