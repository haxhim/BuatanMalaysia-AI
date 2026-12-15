export const businessPosStyles = `* { box-sizing: border-box; }
:root {
  --ink: #142f2b;
  --pine: #05634b;
  --deep: #083f35;
  --mint: #e5f6ef;
  --muted: #546860;
  --line: #dbe2dd;
  --lime: #d1f677;
  --wash: #f3f7f5;
  color: var(--ink);
  background: var(--wash);
  font: 15px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  font-variant-numeric: tabular-nums;
}
body, p, h1, h2, form { margin: 0; }
[hidden] { display: none !important; }
h1, h2, strong, b { overflow-wrap: anywhere; }
h1, h2 { line-height: 1.15; letter-spacing: -.035em; }
h1 { font-size: clamp(26px, 3vw, 34px); }
h2 { font-size: 21px; }
small { display: block; margin-top: 3px; font-size: 13px; }
.muted, small, .placeholder, #change { color: var(--muted); }
button, input { font: inherit; color: inherit; }
button, .brand, nav, .actions, .row, .bar, #basket h2 { display: flex; align-items: center; gap: 9px; }
button {
  cursor: pointer;
  background: transparent;
  border: none;
  padding: 0;
  justify-content: center;
  font-weight: 620;
  line-height: 1.25;
  border-radius: 11px;
  min-height: 42px;
  touch-action: manipulation;
}
button:disabled, [inert] { cursor: default; opacity: .5; }
button:active:not(:disabled) { transform: translateY(1px); }
:focus-visible { outline: 3px solid #359777; outline-offset: 3px; }
[tabindex="-1"]:focus { outline: none; }
.icon {
  width: 19px; height: 19px; flex: none;
  fill: none; stroke: currentColor; stroke-width: 1.8;
  stroke-linecap: round; stroke-linejoin: round;
}
.primary, .quiet { padding: 12px 17px; }
.primary { background: var(--pine); color: white; }
.primary:hover:not(:disabled) { background: #0a3c32; }
.quiet { border: 1px solid var(--line); background: white; }
.quiet:hover, .edit:hover { background: #eaf1eb; }
.link { color: var(--pine); font-size: 14px; }
.link:hover { text-decoration: underline; }
label { display: block; font-weight: 600; font-size: 14px; }
input {
  display: block;
  width: 100%; min-width: 0;
  border: 1px solid #cdd8d1;
  border-radius: 11px;
  padding: 12px 14px;
  background: white;
  font-size: 16px; font-weight: 400;
}
label input { margin-top: 7px; }
input::placeholder { color: #6b7a72; }
body[aria-busy] { cursor: progress; }
@media screen { body.checking { visibility: hidden; } }
body[aria-busy] :is(button,input) { pointer-events: none; }
body[aria-busy]::before {
  content: ""; position: fixed; z-index: 5; inset: 0 0 auto; height: 3px;
  background: var(--pine);
}
#notice {
  pointer-events: none;
  position: fixed; z-index: 6; left: 50%; transform: translateX(-50%); top: 12px;
  width: max-content; max-width: min(90%, 480px);
  border-radius: 12px; color: white; background: #8d3125;
  padding: 12px 18px; box-shadow: 0 4px 24px #35110d25;
}
#change.error, .error { color: #a1361f; }
#product-error:empty { display: none; }
.brand { font-size: 21px; font-weight: 750; letter-spacing: -.045em; white-space: nowrap; }
.brand svg { width: 36px; }
.row { justify-content: space-between; }
.actions { justify-content: flex-end; flex-wrap: wrap; }
.mobile { display: none; }

/* Sign-in */
#welcome {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.06fr);
  background: white; min-height: 100vh; min-height: 100dvh;
}
.poster {
  position: relative; isolation: isolate; overflow: hidden;
  display: flex; flex-direction: column; justify-content: space-between;
  padding: clamp(36px, 5vw, 88px);
  background: radial-gradient(ellipse at 40% 55%, #0d7b5d, transparent 67%), var(--deep);
  color: #fffdf2;
}
.poster::before {
  content: ""; position: absolute; inset: 0; z-index: -1;
  background: radial-gradient(#ffffff28 1px, transparent 1.5px) center/22px 22px;
  mask-image: linear-gradient(transparent, black 33%, black 70%, transparent);
}
.poster p { font-size: clamp(24px, 3.2vw, 52px); font-weight: 650; line-height: 1.08; letter-spacing: -.045em; max-width: 12ch; }
.register { align-self: center; width: min(100%, 450px); margin: 28px auto; }
.access { display: grid; place-items: center; padding: 42px 8%; }
#auth { display: grid; gap: 21px; width: min(100%, 375px); }
#auth h1 { font-size: clamp(30px, 3.3vw, 44px); }
#auth p { margin: -9px 0 9px; max-width: 38ch; }
#enter, #checkout { min-height: 51px; font-size: 16px; }
#enter { margin-top: 5px; }
#switch { margin-top: -12px; }

/* Counter */
.wrap { width: min(1380px, 93%); margin-inline: auto; }
header { background: linear-gradient(110deg, #07382f, #075941); color: white; box-shadow: 0 3px 16px #09362513; }
.bar { min-height: 76px; gap: 20px; }
nav { margin-left: clamp(4px, 2.5vw, 40px); gap: 4px; background: #002e2966; padding: 4px; border-radius: 15px; }
nav button { padding: 10px 16px; color: #c2e2d6; }
nav button:hover, #logout:hover { background: #ffffff16; }
nav [aria-pressed=true] { background: white; color: var(--deep); }
#shop { margin-left: auto; min-width: 0; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
#logout { flex: none; font-size: 14px; background: transparent; border-color: #ffffff42; }
#counter {
  display: grid; grid-template-columns: minmax(0, 1fr) clamp(345px, 33%, 430px);
  align-items: start; gap: clamp(24px, 3vw, 55px); padding-block: 34px 60px;
}
#catalog, dialog, #basket { min-width: 0; }
.count {
  display: inline-block; font-size: 14px; line-height: 25px; text-align: center;
  min-width: 26px; border-radius: 20px; padding: 0 7px;
  background: #e4eae3; color: var(--pine); vertical-align: middle; letter-spacing: normal;
}
.search { display: block; position: relative; margin: 18px 0; }
.search .icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--muted); }
.search input { padding-left: 46px; border-color: var(--line); border-radius: 14px; }
#sources { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
#sources button { font-size: 14px; color: var(--muted); padding: 8px 15px; min-height: 38px; border-radius: 22px; }
#sources [aria-pressed=true] { background: var(--deep); color: white; }
#sources #refresh-catalog { margin-left: auto; background: white; border: 1px solid var(--line); padding: 9px; color: var(--pine); }
#shared-hint, #catalog-error { font-size: 13px; margin-top: 10px; }
#shared-hint { color: var(--muted); }
#products:not(:empty) { margin-top: 16px; }
#products { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(170px, 100%), 1fr)); gap: 14px; }
.card, #basket, .stats div, #sales:not(:empty) {
  background: white; border: 1px solid var(--line); border-radius: 17px;
  box-shadow: 0 3px 6px #122e2604;
}
.card { position: relative; transition: border-color .15s, box-shadow .15s; }
.card:hover { border-color: #73b59f; box-shadow: 0 5px 16px #153a2e0d; }
.pick {
  display: flex; align-items: flex-start; justify-content: flex-start; flex-direction: column;
  text-align: left; padding: 16px; gap: 4px; width: 100%; height: 100%; min-height: 177px;
}
.pick strong { font-size: 17px; width: 100%; margin-top: 9px; letter-spacing: -.02em; }
.source { color: var(--muted); font-size: 12px; font-weight: 500; margin-bottom: 8px; }
.card[data-origin="shared"] .source { color: var(--pine); }
.card[data-origin="shared"] .source::before { content: "●"; font-size: 9px; margin-right: 5px; vertical-align: 1px; }
.stamp {
  display: grid; place-items: center; width: 44px; height: 44px;
  background: #d6f5e2; border-radius: 13px; color: #135940; font-size: 17px; letter-spacing: -.03em;
}
[data-tone="1"] { background: #ffead2; color: #824522; }
[data-tone="2"] { background: #ebe6fb; color: #524784; }
[data-tone="3"] { background: #dbeafa; color: #315e83; }
[data-tone="4"] { background: #eff4c4; color: #505e19; }
.price { margin-top: auto; display: flex; align-items: center; gap: 5px; justify-content: space-between; color: var(--pine); font-size: 17px; width: 100%; overflow-wrap: anywhere; }
.price::after { content: "+"; display: grid; flex: none; place-items: center; width: 30px; height: 30px; background: var(--mint); color: var(--pine); border-radius: 10px; font-size: 22px; font-weight: 500; }
.pick:hover .price::after { color: white; background: var(--pine); }
.edit { position: absolute; top: 8px; right: 7px; width: 42px; color: var(--muted); }
.edit .icon, .remove .icon { width: 17px; }
.placeholder { display: grid; place-items: center; text-align: center; gap: 8px; padding: 46px 12px; }
.placeholder h2 { color: var(--ink); margin-top: 10px; }
.placeholder p { max-width: 32ch; }
#empty { border: 1px dashed #acd0bf; border-radius: 19px; min-height: 340px; align-content: center; background: linear-gradient(#f6fcf9, #eaf6ef); }
dialog { width: min(92%, 420px); color: var(--ink); border: 0; border-radius: 22px; padding: 26px; }
dialog::backdrop { background: #0a291f69; }
#product-form { display: grid; gap: 21px; }

/* Basket */
#basket { --pad: clamp(18px, 2vw, 25px); padding: var(--pad); position: sticky; top: 18px; box-shadow: 0 10px 38px #164f3610; border-radius: 21px; }
.basket-head {
  color: white; background: radial-gradient(circle at 98% 130%, #12977573, transparent 45%), var(--deep);
  margin: calc(-1 * var(--pad)) calc(-1 * var(--pad)) 0; padding: 19px var(--pad);
  border-radius: 20px 20px 0 0;
}
.basket-head .link { color: white; min-height: 28px; }
#basket h2 .icon { width: 24px; height: 24px; }
#basket .count { background: var(--lime); }
#empty-basket { min-height: 220px; align-content: center; }
#empty-basket p { max-width: 24ch; }
#empty-basket .icon { width: 42px; height: 42px; stroke-width: 1.3px; margin-bottom: 6px; color: #719488; }
#items { max-height: max(155px, 100dvh - 525px); overflow: auto; }
.line { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 9px; padding: 15px 0; }
.line + .line { border-top: 1px solid var(--line); }
.line .error { overflow-wrap: anywhere; }
.line > :nth-child(even) { justify-self: end; }
.line small { margin: 0; }
.remove { width: 40px; color: var(--muted); }
.remove:hover { color: #993523; background: #fff0ea; }
.stepper { display: inline-flex; align-items: center; justify-self: start; border-radius: 11px; background: var(--wash); }
.stepper button { font-size: 19px; width: 40px; min-height: 40px; }
.stepper button:hover { background: #e6efe7; }
.stepper span { min-width: 26px; text-align: center; font-weight: 600; }
#payment { border-top: 1px dashed #c8d2cc; padding-top: 18px; }
.total { margin-bottom: 10px; font-size: 18px; }
#total { font-size: 30px; color: var(--deep); line-height: 1.2; font-weight: 740; text-align: right; letter-spacing: -.04em; overflow-wrap: anywhere; }
#review { background: #fff1cd; color: #753d03; padding: 11px; margin-bottom: 14px; width: 100%; }
#notes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; margin-top: 9px; }
#notes button { min-height: 36px; background: var(--wash); color: var(--pine); font-size: 12px; border: 1px solid var(--line); border-radius: 9px; }
#notes button:enabled:hover { background: var(--mint); border-color: #75bba6; }
#cash { font-size: 20px; font-weight: 620; padding-block: 10px; }
#change { margin: 15px 0; padding: 13px; border-radius: 10px; color: var(--deep); background: var(--mint); }
#change.error { background: #fff1e8; }
#balance { font-size: 17px; }
#checkout { width: 100%; }

/* History and receipts */
#history { max-width: 980px; padding-block: 36px; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin: 24px 0; color: var(--muted); }
.stats div { padding: 24px; }
.stats div:first-child { background: linear-gradient(115deg, var(--deep), #077e5e); color: white; }
.stats span { display: flex; gap: 8px; align-items: center; }
.stats .icon { width: 20px; height: 20px; }
.stats strong { display: block; font-size: clamp(21px, 2.5vw, 30px); margin-top: 6px; letter-spacing: -.03em; }
.stats div:first-child strong { color: var(--lime); }
.sale { padding: 18px 24px; width: 100%; display: grid; grid-template-columns: minmax(0, 1.4fr) 1fr 1fr 18px; text-align: left; border-radius: 0; }
.sale small { font-weight: 450; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.sale b { color: var(--pine); font-size: 17px; }
#sales { overflow: hidden; }
.sale + .sale { border-top: 1px solid var(--line); }
.sale span { color: var(--muted); font-weight: 450; }
.sale span:last-child { text-align: right; font-size: 24px; }
.sale b { text-align: right; }
.sale:hover { background: #e6f2e859; }
#more { margin: 12px auto; }
#receipt { width: min(92%, 435px); margin: 0 auto; padding: 35px 0; text-align: center; }
#receipt-title { font-size: 28px; color: var(--deep); }
.paid { display: grid; place-items: center; margin: 8px auto 19px; background: var(--pine); color: white; width: 52px; height: 52px; border-radius: 50%; box-shadow: 0 0 0 8px #d8f3e6; }
.paid .icon { width: 28px; height: 28px; stroke-width: 2.5; }
@media screen {
  #paper { border-top: 5px solid var(--pine); position: relative; }
  #paper::after { content: ""; position: absolute; inset: auto 0 -6px 0; height: 10px; background: radial-gradient(circle at 50% 0, white 6px, transparent 6.5px) 0 0 / 14px 10px; }
  #paper h2 { font-family: system-ui, sans-serif; font-size: 24px; color: var(--deep); }
  #paper .slip-items + .row { color: var(--pine); }
}
#paper {
  text-align: center; background: white;
  padding: 30px; margin: 23px 0; border-radius: 10px; box-shadow: 0 5px 25px #0b403411;
  font: 14px/1.45 ui-monospace, Menlo, Consolas, monospace;
}
#paper h2 { margin: 0 0 12px; }
#paper p:last-child { margin-top: 26px; }
#paper .row { text-align: left; margin-top: 7px; }
#paper .row strong { flex: none; }
.slip-items { margin-block: 15px; padding: 7px 0 14px; border-block: 1px dashed; }
.slip-items + .row { font-weight: 750; font-size: 17px; }
.slip-items .row { break-inside: avoid; align-items: flex-start; overflow-wrap: anywhere; }
#receipt button { flex: 1 1 auto; }
#print-help { text-align: left; background: #e1eee5; padding: 16px; margin-top: 16px; border-radius: 10px; }

@media (max-width: 890px) {
  .bar { gap: 10px; }
  nav { margin-left: 0; }
  nav button { padding-inline: 10px; }
  #products { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
}
@media (max-width: 760px) {
  #welcome { display: block; }
  .poster { flex-direction: row; align-items: center; padding: 10px 6%; }
  .register { width: 33%; max-width: 155px; margin: 0; }
  .poster p { display: none; }
  .access { padding: 32px 6%; }
  .wrap { width: 92%; }
  .bar { flex-wrap: wrap; padding-block: 12px; }
  .brand { font-size: 19px; }
  .brand svg { width: 31px; }
  #logout { padding-inline: 9px; }
  nav { order: 4; width: 100%; }
  nav button { flex: 1; font-size: 14px; }
  #counter { display: block; padding-block: 22px 75px; }
  #basket { margin-top: 24px; position: static; scroll-margin-top: 15px; }
  #empty { min-height: 235px; padding-block: 26px; }
  #empty-basket { min-height: 120px; padding-block: 20px; }
  #items { max-height: none; }
  .mobile { display: flex; }
  #jump { position: fixed; bottom: max(12px, env(safe-area-inset-bottom)); width: 92%; z-index: 2; box-shadow: 0 8px 25px #15372d33; min-height: 50px; }
  #jump.at-basket { display: none; }
  #history { padding-block: 24px; }
  .stats { grid-template-columns: 1fr 1fr; gap: 9px; }
  .stats div { padding: 15px; }
  .stats div:first-child { grid-column: span 2; }
  .sale { grid-template-columns: minmax(0,1fr) auto 12px; gap: 5px; padding: 15px; }
  .sale span:first-of-type { grid-row: 2; grid-column: span 3; font-size: 13px; }
}
@media (max-width: 460px) {
  #new-product { font-size: 14px; padding-inline: 11px; }
  .pick { padding: 12px; min-height: 145px; }
  .price { font-size: 15px; }
  .price::after { width: 26px; height: 26px; }
  #sources button { padding-inline: 10px; font-size: 13px; }
  #notes button { font-size: 11px; }
  .stamp { width: 37px; height: 37px; font-size: 19px; }
  .edit { top: 6px; right: 4px; }
  #paper { padding: 22px 14px; font-size: 13px; }
  #receipt .actions button { padding-inline: 10px; font-size: 14px; }
}
@media (max-width: 375px) {
  .bar { gap: 6px; }
  #logout .icon, nav .icon { display: none; }
  .line { gap: 6px; }
  .stepper button { width: 34px; }
  #total { font-size: 22px; }
  #payment label, #exact { font-size: 13px; }
  .stats { grid-template-columns: 1fr; }
  .stats div:first-child { grid-column: auto; }
}
@media print {
  :root, body, #paper, #paper small { color: black; background: white; }
  body > :not(#receipt), #receipt > :not(#paper), body::before { display: none !important; }
  #receipt, #paper { width: 100%; max-width: 100%; margin: 0; padding: 0; box-shadow: none; }
  #paper { font: 10pt/1.2 monospace; }
  #paper small { font: inherit; display: inline; padding-left: 1em; }
  #paper .row { margin: 4px 0; }
  .slip-items { margin-block: 9px; padding-block: 5px; }
  #paper:has(.slip-items > :nth-child(25)) { font-size: 8pt; }
  #paper:has(.slip-items > :nth-child(25)) .slip-items { columns: 2; column-gap: 24px; }
}
`;
