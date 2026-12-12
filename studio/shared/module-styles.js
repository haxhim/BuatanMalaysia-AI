const palettes = {
  sun: ["#fff8df", "#ffe49b", "#5536bc", "#ffcd39", "#ff856a"],
  violet: ["#f4f0ff", "#e6deff", "#5532ba", "#beafff", "#ff956b"],
  ocean: ["#eaf6ff", "#cfe8ff", "#104fa8", "#79ccff", "#ffba45"],
  jade: ["#edfaf5", "#c5eedf", "#09604e", "#71dfbd", "#ffb755"],
  rose: ["#fff1f4", "#ffdae5", "#a22a56", "#ffa5bc", "#fec549"],
  amber: ["#fff3df", "#ffe0b1", "#994215", "#ffb749", "#99d9c5"],
};

const rows = `
.row { display: flex; align-items: center; gap: 12px; padding: 14px 4px; }
.row + .row { border-top: 1px solid var(--line); }
.row > span:first-of-type { flex: 1; }
small { display: block; margin-top: .23em; color: var(--muted); font-size: .88rem; }
`;

const activityStyles = {
  quiz: `
h2 { font-size: clamp(1.22rem, 3.6vw, 1.72rem); line-height: 1.25; margin-bottom: 20px; }
.answers { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.answers button { text-align: left; justify-content: flex-start; padding: 12px; border-bottom-width: 3px; }
.answers button:last-child:nth-child(odd) { grid-column: 1 / -1; }
.answers b { display: grid; place-items: center; width: 31px; height: 31px; flex: none; border-radius: 10px; background: var(--tint); }
.answers button:nth-child(2) b { background: #ffe3c5; }
.answers button:nth-child(3) b { background: #cbf3e9; }
.answers button:nth-child(4) b { background: #efdeff; }
.answers .right b, .answers .wrong b { background: white !important; }
.answers .right { color: #07583e; border-color: #339467; background: #e3faf1; }
.answers .wrong { color: #992f28; border-color: #cb665d; background: #fff0e9; }
.feedback { margin-top: 18px; scroll-margin-bottom: 40px; }
.correct { color: #056645; }
.incorrect { color: #9d3626; }
.feedback p { margin-top: 5px; }
.feedback button { margin-top: 14px; }
@media (max-width: 440px) {
  .answers { grid-template-columns: 1fr; gap: 8px; }
  .answers button { padding: 8px; }
}
`,
  cards: `
.flash {
  padding: 30px 18px 20px;
  width: 100%;
  min-height: clamp(175px, 34vh, 280px);
  border: 2px solid var(--ink);
  border-radius: 18px;
  background: var(--paper);
  box-shadow: 0 5px white, 0 7px var(--ink), 0 12px var(--pop), 0 14px var(--ink);
  flex-direction: column;
  gap: 24px;
}
.flash[aria-expanded="true"] { background: var(--tint); }
.flash span { line-height: 1.24; max-width: 36ch; }
.flash .front { font-size: clamp(1.35rem, 4.2vw, 2.15rem); letter-spacing: -.03em; }
.flash .back { font-size: clamp(1.12rem, 3vw, 1.42rem); }
.flash small { font-size: .9rem; color: var(--accent); }
article { margin-bottom: 16px; }
#rating { margin-top: 30px; display: flex; flex-wrap: wrap; gap: 10px; scroll-margin-bottom: 32px; }
#rating button { flex: 1 1 9rem; }
`,
  checklist: rows + `
.row { cursor: pointer; padding-inline: 8px; }
.row:has(:checked) { background: #effbf6; }
.row:has(:checked) strong { text-decoration: line-through; color: #12604a; }
input { width: 24px; height: 24px; accent-color: #12604a; margin: 0; cursor: pointer; }
`,
  budget: rows + `
.totals { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; background: var(--paper); border-radius: 14px; padding: 16px; }
.totals > * { font-size: .85rem; font-weight: 700; }
.totals strong { display: block; font-size: clamp(1.12rem, 3vw, 1.6rem); margin-top: .45em; letter-spacing: -.04em; }
@media (min-height: 500px) {
  .totals { position: sticky; top: 0; z-index: 1; box-shadow: 0 4px 0 white; }
  .cost { scroll-margin-top: 180px; }
}
input { color: var(--ink); font: inherit; font-size: 1rem; font-weight: 700; border: 1px solid #9ea4b9; border-radius: 9px; min-height: 42px; padding: 6px; width: 100%; max-width: 8rem; text-align: right; }
input:invalid { border-color: #b93122; background: #ffedee; }
#limit { display: block; margin-top: .3em; }
#balance { color: #115e42; }
#balance.excess, .error { color: #a12029; }
.error { margin: 12px 0; }
.amount { font-size: .84rem; font-weight: 700; display: flex; flex: none; align-items: center; gap: 6px; white-space: nowrap; }
.cost { max-width: 7rem; }
@media (max-width: 520px) {
  .totals { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .totals label { grid-column: 1 / -1; display: flex; gap: 10px; align-items: center; justify-content: space-between; }
  .row { align-items: flex-start; flex-direction: column; gap: 6px; }
}
`,
  board: `
.board { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 10px; align-items: start; }
.lane { background: #f4f5fa; padding: 8px; border-radius: 14px; min-height: 110px; }
.lane:nth-child(2) { background: #fff2d3; }
.lane:nth-child(3) { background: #dcf9ea; }
h2 { display: flex; align-items: center; justify-content: space-between; gap: 5px; font-size: .88rem; margin: 4px; }
h2 span { background: white; padding: 2px 8px; border-radius: 9px; }
article { border-radius: 9px; background: #fff; margin-top: 10px; padding: 12px; box-shadow: 0 1px 3px #18234016; font-size: .94rem; }
small { display: block; color: var(--muted); font-size: .84rem; margin-top: 5px; }
select { width: 100%; margin-top: 12px; color: var(--accent); font: inherit; font-size: .86rem; font-weight: 700; background: var(--paper); padding: 5px; min-height: 40px; border: 1px solid var(--line); border-radius: 8px; cursor: pointer; }
@media (max-width: 800px) {
  .board { grid-template-columns: 1fr; }
  .lane { min-height: 0; }
  article label { display: grid; grid-template-columns: 1fr 10rem; column-gap: 14px; }
  select { grid-column: 2; grid-row: 1 / 3; align-self: center; margin: 0; }
}
@media (max-width: 510px) {
  article label { display: block; }
  select { margin-top: 10px; }
}
`,
  sequence: rows + `
ol { padding: 0; margin: 0; counter-reset: place; }
.row { padding: 9px 3px; counter-increment: place; }
.row::before { display: grid; place-items: center; content: counter(place); font-weight: 800; border-radius: 9px; background: var(--tint); width: 30px; height: 30px; }
.row.right::before { content: "✓"; background: #cbf3e9; }
.row.wrong::before { content: "×"; background: #ffdfdb; }
.row div { display: flex; gap: 5px; }
.row button { font-size: 1.25rem; padding: 0; width: 42px; }
.row button:disabled { opacity: .35; }
#check { margin-top: 12px; }
#hint { margin-top: 10px; }
@media (max-width: 380px) { .row { gap: 7px; } .row div { flex-direction: column; } }
`,
};

export function moduleStyles(kind, theme, learn) {
  const [paper, tint, accent, pop, second] = Object.hasOwn(palettes, theme)
    ? palettes[theme] : palettes.ocean;
  return `:root {
  --paper: ${paper};
  --tint: ${tint};
  --accent: ${accent};
  --pop: ${pop};
  --second: ${second};
  --ink: #1c2341;
  --muted: #49536c;
  --line: #d9deea;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body {
  margin: 0;
  background-color: var(--paper);
  background-image: radial-gradient(${learn ? "#27215415" : "#2721540e"} 1px, transparent 1px);
  background-size: 18px 18px;
  color: var(--ink);
  font: 1rem/1.45 system-ui, sans-serif;
  overflow-wrap: anywhere;
}
main { max-width: ${kind === "board" ? 1080 : 810}px; margin: auto; padding: clamp(14px, 3.5vw, 36px) clamp(12px, 4vw, 42px) 42px; }
h1, h2, p { margin: 0; }
${learn ? 'h1, h2, button { font-family: ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif; }' : ""}
h1 { font-size: clamp(1.6rem, 5vw, 2.85rem); line-height: 1.08; letter-spacing: -.045em; font-weight: 850; text-wrap: balance; }
header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: clamp(10px, 2.8vw, 27px) 0; }
header p { margin-top: 8px; color: var(--muted); font-size: .96rem; max-width: 55ch; }
.mascot { flex: none; width: clamp(72px, 21vw, 180px); }
nav, nav strong, button, .meter { display: flex; gap: 9px; align-items: center; }
nav { justify-content: space-between; }
nav strong { color: var(--accent); font-size: .92rem; }
nav svg { flex: none; width: 17px; }
nav strong svg { fill: currentColor; width: 22px; }
button {
  justify-content: center;
  cursor: pointer;
  border: 1.5px solid var(--line);
  border-radius: 12px;
  background: white;
  color: var(--ink);
  padding: 10px 16px;
  min-height: 44px;
  font: inherit;
  line-height: 1.25;
  font-weight: 750;
  overflow-wrap: anywhere;
}
button.primary { background: var(--accent); color: white; border-color: var(--accent); }
button:disabled { cursor: default; }
#reset { padding: 6px 12px; font-size: .85rem; background: transparent; border-color: #1b254333; min-height: 38px; white-space: nowrap; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
[tabindex="-1"]:focus { outline: 0; }
@media (hover: hover) {
  button:enabled:hover { border-color: var(--accent); box-shadow: 0 3px 0 var(--tint); }
  button.primary:hover { filter: brightness(1.15); }
}
#activity {
  background: white;
  border: ${learn ? "2px solid var(--ink)" : "1px solid var(--line)"};
  border-radius: ${learn ? 23 : 16}px;
  box-shadow: ${learn ? "0 5px 0 var(--ink)" : "0 9px 30px #1723410b"};
  padding: clamp(15px, 3.7vw, 30px);
}
.meter { margin-bottom: 18px; gap: 13px; color: var(--muted); font-size: .84rem; font-weight: 650; }
.meter strong { white-space: nowrap; color: var(--accent); }
progress { appearance: none; height: 9px; width: 1px; flex: 1; border: none; border-radius: 99px; background: var(--tint); overflow: hidden; }
progress::-webkit-progress-bar { background: var(--tint); }
progress::-webkit-progress-value { background: var(--accent); border-radius: 99px; }
progress::-moz-progress-bar { background: var(--accent); }
#finish { text-align: center; padding: 24px 14px; margin-top: 16px; background: var(--paper); border-radius: 15px; }
#finish strong { display: block; font-size: 1.45rem; font-weight: 800; color: var(--accent); }
#finish button { margin: 16px auto 0; }
#score { display: block; font-size: 2rem; }
@media (prefers-reduced-motion: no-preference) {
  button { transition: transform .15s, border-color .15s; }
  button:enabled:active { transform: translateY(2px); }
  article, .feedback, #finish, .flash span { animation: arrive .28s ease-out; }
  .complete .mascot { animation: celebrate .75s ease-in-out; }
  @keyframes arrive { from { opacity: .4; transform: translateY(6px); } }
  @keyframes celebrate { 25% { transform: translateY(-9px) rotate(10deg); } 60% { transform: rotate(-8deg); } }
}
@media (max-width: 450px) {
  header::before { content: ""; float: right; width: 82px; height: 56px; }
  .mascot { width: 77px; position: absolute; right: 0; top: 0; }
  header { position: relative; display: flow-root; margin: 16px 0; }
  header p { font-size: .9rem; }
}
${activityStyles[kind]}`;
}
