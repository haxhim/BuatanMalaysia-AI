// Every project receives its own editable stylesheet, including only its own theme.
const base = `
@font-face {
  font-family: "DM Sans";
  font-style: normal;
  font-weight: 100 1000;
  font-display: swap;
  src: url("/art/fonts/dm-sans-variable.woff2") format("woff2");
}
* {
  box-sizing: border-box;
}
html {
  color-scheme: light;
}
body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--paper);
  color: var(--ink);
  font: 16px/1.55 var(--body);
  -webkit-font-smoothing: antialiased;
}
main {
  flex: 1;
  overflow-wrap: anywhere;
}
button, a { touch-action: manipulation; }
.button, .nav-cta { transition: background-color .22s, color .22s, filter .22s; }
:is(.button,.arrow-link) :is(svg,span) { transition: transform .22s; }
:is(.button,.arrow-link):hover :is(svg,span) { transform: translateX(3px); }
main h1, main h2 { text-wrap: pretty; }
main .panel { border-radius: .55rem; }
.form-panel > p.eyeline { margin: 0 0 .9rem; }
.form-panel .button { width: 100%; }
.form-panel .form-next { font-size: .93rem; }
.form-panel .form-next a { font-weight: 680; }
.breadcrumb a { display: inline-flex; align-items: center; gap: .5rem; }
.breadcrumb svg { width: 1.05rem; }
input, select, textarea, .field { min-width: 0; }
input, select, textarea { max-width: 100%; }
.top .menu-toggle { font: 640 .9rem var(--body); }
.top .menu-toggle svg { width: 23px; height: 23px; }
.top .menu-toggle[aria-expanded=true] { text-decoration: underline; }
.top a, .top button { text-underline-offset: .32em; }
.site-footer { --focus: #ffdf95; }
a {
  color: inherit;
  text-underline-offset: 0.22em;
  text-decoration-thickness: 1px;
}
button,
input,
select,
textarea {
  font: inherit;
  color: inherit;
}
button,
select,
summary {
  cursor: pointer;
}
button:disabled {
  cursor: wait;
  opacity: 0.55;
}
[hidden] {
  display: none !important;
}
:focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 4px;
}
img {
  display: block;
  max-width: 100%;
}
h1,
h2,
h3,
p,
figure,
dl,
dd {
  margin: 0;
}
h1,
h2,
h3 {
  line-height: 1.05;
  text-wrap: balance;
}
p {
  color: var(--dim);
}
.wrap {
  width: min(1240px, calc(100% - clamp(2.5rem, 10vw, 12rem)));
  margin-inline: auto;
}
.narrow {
  max-width: 690px;
}
.skip {
  position: absolute;
  left: 1rem;
  top: -5rem;
  background: var(--ink);
  color: var(--paper);
  z-index: 20;
  padding: 0.6rem 1rem;
}
.skip:focus {
  top: 0.4rem;
}
.row,
.actions,
.footer-inner,
.section-head,
.cart-actions,
.marker-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.8rem;
}
.top .row,
.section-head,
.footer-inner {
  justify-content: space-between;
}
.top .row {
  min-height: 76px;
  position: relative;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  text-decoration: none;
  color: inherit;
}
nav {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: clamp(0.7rem, 2vw, 1.6rem);
}
nav a,
.nav-button {
  text-decoration: none;
  font-size: 0.86rem;
  font-weight: 640;
}
nav a:hover,
.nav-button:hover,
nav [aria-current="page"] {
  text-decoration: underline;
}
.nav-button,
.menu-toggle {
  background: none;
  border: 0;
  padding: 0.45rem 0;
  color: inherit;
}
.menu-toggle {
  display: none;
  align-items: center;
  gap: 0.4rem;
}
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  min-height: 45px;
  padding: 0.65rem 1.12rem;
  border: 1px solid var(--action);
  background: var(--action);
  color: var(--on-action);
  text-decoration: none;
  font-weight: 650;
  line-height: 1.2;
}
.button:hover {
  filter: brightness(0.92);
}
.button.secondary {
  border-color: var(--edge);
  background: transparent;
  color: var(--ink);
}
.button.secondary:hover {
  background: var(--soft);
}
.arrow-link {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.9rem;
  font-weight: 680;
}
.eyeline {
  color: var(--dim);
  font: 650 0.72rem/1.25 var(--body);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.section {
  padding-block: clamp(2.25rem, 6vw, 5rem);
}
.section-head {
  align-items: end;
  margin-bottom: clamp(1rem, 2.5vw, 2rem);
}
.section-head > div {
  display: grid;
  gap: 0.45rem;
}
.section-head p {
  max-width: 40rem;
}
.panel {
  padding: clamp(1.2rem, 3vw, 2rem);
  border: 1px solid var(--edge);
  background: var(--surface);
}
.spaced {
  margin-block: 1.35rem;
}
.stack {
  display: grid;
  gap: 1rem;
}
.details-row,
.summary-list li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.85rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--edge);
}
.summary-list {
  list-style: none;
  padding: 0;
  margin: 0.65rem 0;
}
.money,
.count,
.cart-count {
  font-variant-numeric: tabular-nums;
}
.cart-count {
  font-size: 0.78rem;
}
.footer-inner {
  gap: 1.15rem;
  padding-block: clamp(1.6rem, 4vw, 3.5rem);
}
.footer-inner p {
  font-size: 0.83rem;
  margin-top: 0.4rem;
}
.form-page {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(1.5rem, 7vw, 7rem);
  padding-block: clamp(2rem, 5.5vw, 5rem);
}
.form-aside img {
  width: 100%;
  height: clamp(330px, 44vw, 540px);
  object-fit: cover;
}
.form-panel {
  width: min(100%, 29rem);
}
.form-panel > p {
  margin: 0.8rem 0 1.35rem;
}
form {
  display: grid;
  gap: 0.95rem;
}
.field {
  display: grid;
  gap: 0.36rem;
  font-size: 0.91rem;
  font-weight: 650;
}
.field input,
.field textarea,
.field select,
.filter-input {
  width: 100%;
  min-height: 45px;
  padding: 0.65rem 0.8rem;
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--control);
  border-radius: 0;
  font-weight: 400;
}
.field textarea {
  resize: vertical;
}
form > .button {
  justify-self: start;
}
small,
.muted,
.form-next {
  color: var(--dim);
}
.form-next {
  margin-top: 1rem;
}
.form-note,
.feedback {
  padding: 0.75rem 1rem;
  background: var(--soft);
  color: var(--ink);
}
.feedback {
  position: fixed;
  z-index: 10;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: calc(100% - 2rem);
  box-shadow: 0 3px 18px #09201f25;
}
[data-error="true"] {
  background: #fff0e9;
  color: #842c19;
}
.breadcrumb {
  margin-bottom: 1.25rem;
  font-size: 0.85rem;
}
.breadcrumb a {
  color: var(--dim);
}
.empty-note {
  padding: 1.2rem 0;
  color: var(--dim);
}
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.8rem;
  padding: 1rem 0;
  margin: 1.2rem 0;
  border-block: 1px solid var(--edge);
}
.filters .field {
  flex: 1 1 10rem;
}
.filters .search-field {
  flex: 2.2 1 16rem;
}
.filters .button {
  min-height: 45px;
}
fieldset {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}
legend {
  padding: 0;
  font-weight: 650;
  margin-bottom: 0.5rem;
}
.radio {
  display: flex;
  gap: 0.6rem;
  align-items: center;
  padding: 0.35rem 0;
}
.text-link {
  color: var(--ink);
  background: transparent;
  border: 0;
  padding: 0.25rem 0;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  font-size: 0.88rem;
}
.order-id {
  overflow-wrap: anywhere;
  font-family: ui-monospace, monospace;
}
@media (max-width: 740px) {
  .top .row {
    min-height: 62px;
  }
  .js .menu-toggle {
    display: inline-flex;
  }
  .js #site-navigation {
    display: none;
    flex-basis: 100%;
    align-items: stretch;
    gap: 0;
    padding-bottom: 0.6rem;
  }
  .js #site-navigation[data-open="true"] {
    display: grid;
  }
  .js #site-navigation > * {
    text-align: left;
    padding: 0.62rem 0.55rem;
    justify-content: start;
  }
  .form-page {
    grid-template-columns: 1fr;
  }
  .form-aside {
    width: min(100%, 29rem);
    margin-inline: auto;
  }
  .form-aside img { height: clamp(110px, 32vw, 180px); }
  .field :is(input,textarea,select) { font-size: 1rem; }
  .details-row > * { min-width: 0; }
  .menu-toggle { min-height: 44px; }
  .form-panel {
    margin-inline: auto;
  }
}
@media (max-width: 520px) {
  .section-head {
    align-items: start;
  }
  .filters {
    align-items: stretch;
  }
  .filters .field {
    flex-basis: calc(50% - 0.8rem);
    min-width: 0;
  }
  .filters .search-field {
    flex-basis: 100%;
  }
  .footer-inner {
    align-items: start;
  }
  .footer-inner nav {
    gap: 0.5rem 1rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition: none !important;
  }
}
`;

const club = `
:root {
  --paper: #fcf9f1;
  --surface: #fffefa;
  --ink: #132f28;
  --dim: #4c6159;
  --accent: #a03e20;
  --edge: #d2d8c9;
  --soft: #e7ecdd;
  --action: #173f33;
  --on-action: #fffdf1;
  --control: #87968c;
  --gold: #ffda72;
  --focus: #c5400b;
  --body: "DM Sans", Arial, sans-serif;
}
h1, h2, h3 {
  font-weight: 670;
  letter-spacing: -.055em;
}
h1 { font-size: clamp(2.25rem, 5.1vw, 4.35rem); }
h2 { font-size: clamp(1.8rem, 3.8vw, 3.4rem); }
h3 { font-size: 1.15rem; }
.top { background: var(--paper); }
.brand {
  font: 790 clamp(1.32rem, 2.35vw, 1.8rem)/1 var(--body);
  letter-spacing: -.065em;
  gap: .48rem;
}
.club-symbol {
  width: 1.4em;
  flex-shrink: 0;
  color: #e5582b;
  transition: transform .45s;
}
.brand:hover .club-symbol { transform: rotate(45deg); }
.nav-cta, .button, .bill-panel :is(.bill-link,button) {
  border-radius: 3rem;
}
.top .nav-cta {
  background: var(--action);
  color: var(--on-action);
  padding: .72em 1.35em;
  text-decoration: none;
}
.top .nav-cta:hover { background: #245949; }
.top nav a[data-auth="guest"][href$="login"] {
  border-left: 1px solid var(--edge);
  padding-left: clamp(1rem, 2vw, 2rem);
}
.button { padding: .85em 1.32em; }
.eyeline { color: var(--accent); font-weight: 760; letter-spacing: .14em; }
.club-hero {
  position: relative;
  isolation: isolate;
  background: #102923;
  color: #fffbee;
  display: grid;
  align-items: center;
  min-height: clamp(452px, 47.3vw, 710px);
  --focus: var(--gold);
}
.club-hero > img {
  position: absolute;
  inset: 0;
  z-index: -2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 66% 45%;
}
.club-hero::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: linear-gradient(90deg, #091c17f5, #0b231edb 22%, #0e231ec2 39%, #13241b38 63%, transparent 86%),
              linear-gradient(0deg,#16160840, transparent 42%);
}
.hero-words { padding-block: clamp(2.75rem, 5.4vw, 6rem); }
.hero-words .eyeline {
  display: flex;
  align-items: center;
  gap: .55rem;
  color: var(--gold);
}
.hero-words .eyeline svg { width: 1.45em; height: 1.45em; }
.hero-words h1 {
  position: relative;
  margin: .25em 0 .43em -.047em;
  max-width: 51%;
  font-size: clamp(3rem, 7.25vw, 6.8rem);
  font-weight: 680;
  letter-spacing: -.075em;
  line-height: .99;
  text-wrap: initial;
}
.hero-words h1 em {
  display: block;
  position: relative;
  width: fit-content;
  max-width: 100%;
  font-style: normal;
  color: var(--gold);
}
.hero-words h1 em::after {
  content: "";
  position: absolute;
  inset: 100% -3% auto 36%;
  height: .15em;
  background: currentColor;
  transform: rotate(-3deg);
  clip-path: polygon(0 70%,8% 47%,24% 16%,46% 1%,68% 0,91% 14%,100% 35%,95% 38%,99% 56%,73% 36%,50% 42%,26% 65%,5% 100%,7% 80%);
}
.hero-words .lead-text {
  max-width: min(40%, 37ch);
  text-wrap: balance;
  font-size: clamp(1rem, 1.35vw, 1.22rem);
  line-height: 1.52;
  color: #f8f7ef;
}
.hero-words .actions { margin-top: clamp(1.4rem, 2.4vw, 2rem); gap: 1.5rem; }
.hero-words .button, .club-band .button {
  background: var(--gold);
  border-color: var(--gold);
  color: #122b24;
  font-weight: 730;
  gap: 1rem;
}
.hero-words .button:hover, .club-band .button:hover { background: #ffe6a0; filter:none; }
.hero-words .arrow-link { min-height: 44px; text-decoration: none; color: white; text-shadow: 0 1px 5px #112921; }
.hero-words .arrow-link:hover { text-decoration: underline; }
.makers-seal {
  position: absolute;
  width: clamp(94px, 10.65vw, 152px);
  bottom: 7%;
  right: max(5vw, calc(50% - 600px));
  color: #ffac7a;
  text-transform: uppercase;
  transform: rotate(13deg);
  pointer-events: none;
}
@media (max-width: 740px) {
  .top .brand { max-width: calc(100% - 5.5rem); overflow-wrap: anywhere; }
  .top nav a[data-auth="guest"][href$="login"] { border: 0; padding-left: .55rem; }
  .top .nav-cta { border-radius: .5rem; }
  .club-hero {
    --photo: clamp(259px, 82vw, 430px);
    min-height: auto;
    padding-top: calc(var(--photo) - 3.2rem);
  }
  .club-hero > img {
    height: var(--photo);
    object-position: 72% center;
  }
  .club-hero::before {
    height: var(--photo);
    background: linear-gradient(0deg,#102923 0%, #102923db 12%, #1029233d 34%, transparent 56%);
  }
  .hero-words { padding-block: 0 2.45rem; }
  .hero-words .eyeline { font-size: clamp(.59rem, 2.75vw, .76rem); letter-spacing:.105em; gap:.36rem; }
  .hero-words h1 { max-width: 100%; font-size: clamp(2.5rem, 14.6vw, 5rem); }
  .hero-words .lead-text { max-width: 46ch; font-size: .98rem; }
  html[lang="ms"] .hero-words h1 { font-size: min(15.5vw, 5rem); }
  .hero-words .actions { gap: .9rem; }
  .hero-words .button { font-size: .92rem; gap: .7rem; padding-inline: 1.12em; }
  .makers-seal { width: clamp(68px,19vw,98px); right: 5%; top: calc(var(--photo) - 6.4rem); }
}
@media (max-width: 384px) {
  .hero-words .actions { gap: .85rem; }
  .hero-words .button { padding-inline: .95rem; font-size:.84rem; gap:.35rem; }
  .hero-words .arrow-link { font-size:.81rem; gap:.3rem; }
  .hero-words .button svg, .hero-words .arrow-link span { display: none; }
}
.programme {
  background: var(--paper);
}
.programme-grid,
.resource-grid {
  display: grid;
  gap: clamp(0.9rem, 2.1vw, 1.7rem);
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.programme-card {
  display: grid;
  text-decoration: none;
  align-content: start;
}
.programme-card img {
  width: 100%;
  aspect-ratio: 1.4;
  object-fit: cover;
  transition: transform .5s;
}
.programme-art { overflow: hidden; border-radius: .8rem; }
.programme-card:hover img { transform: scale(1.05); }
.programme-card .programme-meta span:last-child {
  display: grid;
  border-radius: 50%;
  width: 2rem;
  aspect-ratio: 1;
  font-size: 1.15rem;
  color: var(--ink);
  background: var(--soft);
  place-items: center;
}
.programme-card:hover .programme-meta span:last-child { background: var(--gold); }
.programme-card, .resource-card { outline-offset: 4px; }
.programme .section { padding-block: clamp(2rem, 3.65vw, 4rem); }
.programme .section-head > div { gap: .65rem; }
.programme-card:hover h3 { color:var(--accent); }
.form-panel,.guide-card { border-radius:18px; }
input:not([type=checkbox]),textarea,select { border-radius:.65rem; }
.programme-meta {
  display: flex;
  gap: 0.65rem;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--edge);
  padding: 0.8rem 0;
}
.programme-meta span {
  color: var(--accent);
  font-size: 0.79rem;
  font-weight: 680;
}
.programme-card h3 {
  font-size: clamp(1.12rem, 2.2vw, 1.65rem);
  line-height: 1.15;
  padding: 0.72rem 0 0.4rem;
}
.club-band {
  background: var(--action);
  color: #fff;
  --focus: var(--gold);
}
.club-band .wrap {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: center;
  padding-block: clamp(2rem,4vw,4.2rem);
  flex-wrap: wrap;
}
.club-band p {
  color: #f7f1e2;
  margin-top: 0.35rem;
}
.club-band p.eyeline { color: var(--gold); margin: 0 0 .55rem; }
.site-footer {
  color: white;
  background: #112921;
}
.site-footer p {
  color: #e4eadd;
}
.club-pagehead {
  display: grid;
  gap: 0.6rem;
  border-bottom: 2px solid var(--ink);
  padding-bottom: 1.45rem;
  margin-bottom: 1.3rem;
}
.club-pagehead h1 {
  margin: 0;
}
.club-pagehead p {
  max-width: 57ch;
}
.dash-head {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(240px, 0.7fr);
  gap: clamp(1rem, 4vw, 4rem);
  align-items: center;
  margin-bottom: 2rem;
}
.dash-head h1 {
  margin: 0.35rem 0 0.65rem;
}
.member-pass {
  color: white;
  background: linear-gradient(115deg, #15342b, #255644);
  position: relative;
  overflow: hidden;
  padding: 1.7rem;
  min-height: 170px;
  display: grid;
  align-content: center;
  gap: .2rem;
}
.member-pass > * { position: relative; z-index: 1; overflow-wrap: anywhere; }
.member-pass::after {
  content: "";
  width: 10rem;
  aspect-ratio: 1;
  background: repeating-radial-gradient(circle, transparent 0 7px, #ffedab40 7px 8px);
  border-radius: 50%;
  position: absolute;
  right: -1.8rem;
  top: -3rem;
  pointer-events: none;
}
.member-pass .eyeline {
  color: var(--gold);
  margin-bottom: 1rem;
}
.member-pass strong {
  font-size: 1.5rem;
}
.member-pass small {
  color: #f4f7ed;
  overflow-wrap: anywhere;
}
.member-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-radius: 1rem;
  background: var(--soft);
  padding: .6rem 1.5rem;
  margin: 0 0 2rem;
}
.member-stats > div {
  padding: 0.8rem 1rem 0.85rem 0;
}
.member-stats > div + div {
  border-left: 1px solid var(--edge);
  padding-left: 1.25rem;
}
.member-stats strong {
  display: block;
  font: 650 clamp(1.9rem, 4vw, 3.3rem) / 1 var(--body);
  letter-spacing: -.05em;
}
.member-stats span {
  color: var(--dim);
  font-size: 0.87rem;
}
.featured-guide {
  display: grid;
  overflow: hidden;
  grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.2fr);
  background: var(--soft);
  align-items: stretch;
}
.featured-guide > img {
  width: 100%;
  height: 100%;
  min-height: 230px;
  max-height: 350px;
  object-fit: cover;
}
.featured-guide .feature-copy {
  align-self: center;
  display: grid;
  justify-items: start;
  gap: 0.8rem;
  padding: clamp(1.1rem, 3vw, 2.8rem);
}
.dash-shortcuts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .75rem;
  margin-bottom: 1.35rem;
}
.dash-shortcuts .button { font-size: .91rem; }
.dash-shortcuts .arrow-link { margin-left: auto; }
.resource-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
}
.resource-card {
  background: var(--surface);
  border-radius: .92rem;
  border: 1px solid var(--edge);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.resource {
  padding: 0;
}
.resource summary {
  list-style: none;
  display: block;
}
.resource summary::-webkit-details-marker {
  display: none;
}
.resource summary img {
  width: 100%;
  aspect-ratio: 1.9;
  object-fit: cover;
}
.resource summary > div,
.resource > p {
  padding: 0.85rem 1rem;
}
.resource summary strong {
  display: block;
  font-size: 1.04rem;
  line-height: 1.2;
  margin-top: 0.22rem;
}
.resource > p {
  white-space: pre-line;
  font-size: 0.92rem;
  border-top: 1px solid var(--edge);
}
.resource-meta {
  color: var(--accent);
  font-size: 0.8rem;
  font-weight: 650;
}
.marker-actions {
  padding: 0.68rem 1rem;
  border-top: 1px solid var(--edge);
  justify-content: space-between;
}
.marker-actions a {
  font-weight: 680;
  font-size: 0.86rem;
}
.marker-button {
  border: 1px solid var(--edge);
  background: var(--surface);
  padding: 0.38rem 0.7rem;
  min-height: 36px;
  font: 640 0.81rem var(--body);
  border-radius: 2rem;
}
.marker-button[aria-pressed="true"] {
  background: var(--gold);
  border-color: var(--ink);
}
.read-sheet {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.68fr);
  gap: clamp(1.3rem, 5vw, 5rem);
  align-items: start;
}
.read-sheet h1 {
  margin: 0.45rem 0 1rem;
}
.read-sheet .article-text {
  margin-top: 1.1rem;
}
.article-text p + p {
  margin-top: 1rem;
}
.article-text p {
  color: var(--ink);
}
.read-sheet figure img {
  width: 100%;
  aspect-ratio: 0.94;
  object-fit: cover;
}
.read-sheet figcaption {
  font-size: 0.8rem;
  color: var(--dim);
  margin-top: 0.5rem;
}
.reading-filter {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding: 0.6rem 0;
}
.reading-filter button {
  cursor: pointer;
}
.profile-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.72fr);
  gap: clamp(1rem, 4vw, 3rem);
  align-items: start;
}
.form-aside {
  position: relative;
}
.form-aside img, .read-sheet img, .featured-guide, .member-pass { border-radius: 1rem; }
.form-aside::after {
  content: "";
  border: 1px solid #fff8;
  position: absolute;
  inset: 12px;
  pointer-events: none;
  border-radius: .7rem;
}
.resource summary { border-radius: .92rem; }
.resource summary img { border-radius: .92rem .92rem 0 0; }
.resource summary > div { position: relative; padding-right: 2.6rem; }
.resource summary > div::after {
  content: "+";
  position: absolute;
  top: .88rem;
  right: 1rem;
  color: var(--action);
  font-size: 1.26rem;
}
.resource[open] summary > div::after { content:"−"; }
.resource summary:hover strong, .marker-button:hover { color:var(--accent); }
#resource-count { margin: 1rem 0; font-size: .85rem; }
.read-sheet .article-text { font-size: 1.07rem; line-height: 1.74; max-width: 62ch; }
.pass-layout { display:grid; grid-template-columns: minmax(0,.87fr) minmax(0,1fr); gap: 6%; }
.pass-visual img { width:100%; object-fit:cover; aspect-ratio: .84; border-radius:1rem; }
.pass-layout .bill-panel { margin: 1rem 0; }
.pass-layout .bill-panel h1 { font-size:clamp(2.4rem,4.6vw,4rem); }
.pass-layout .bill-panel h2 { font-size:clamp(1.55rem,2.5vw,2.25rem); }
.pass-layout .bill-card { background: var(--soft); border: 0; border-radius: .9rem; padding: 1.5rem; }
.pass-layout .bill-price { color: var(--action); }
@media (max-width:740px) {
  .pass-layout { grid-template-columns: 1fr; gap: 1.75rem; }
  .pass-visual img { height: 155px; object-position: center 62%; }
  .member-stats { padding: .55rem .8rem; }
  .member-stats > div { padding-right: .3rem; }
  .member-stats span { display:block; font-size:.8rem; }
  .dash-shortcuts .arrow-link { margin-left:0; }
  .dash-head,
  .read-sheet,
  .profile-panel {
    grid-template-columns: 1fr;
  }
  .read-sheet figure {
    order: -1;
  }
  .read-sheet figure img {
    aspect-ratio: 2.4;
  }
  .member-pass {
    max-width: 38rem;
  }
}
@media (max-width: 580px) {
  .programme-grid {
    grid-template-columns: 1fr;
  }
  .programme-card {
    grid-template-columns: 100px minmax(0, 1fr);
    column-gap: 1rem;
    align-items: center;
  }
  .programme-art { grid-row: 1/3; }
  .programme-card img {
    height: 96px;
    aspect-ratio: auto;
  }
  .programme-meta {
    padding: 0.3rem 0;
  }
  .programme-card h3 {
    padding: 0.35rem 0;
  }
  .featured-guide {
    grid-template-columns: 1fr;
  }
  .featured-guide > img {
    min-height: 0;
    aspect-ratio: 2.3;
  }
  .member-stats > div + div {
    padding-left: 0.6rem;
  }
}
`;

const retail = `
@font-face {
  font-family: "Baskervville";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("/art/fonts/baskervville-400.woff2") format("woff2");
}
@font-face {
  font-family: "Baskervville";
  font-style: italic;
  font-weight: 400;
  font-display: swap;
  src: url("/art/fonts/baskervville-400-italic.woff2") format("woff2");
}
:root {
  --paper: #fcf9f4;
  --surface: #fffcf7;
  --ink: #3c241f;
  --dim: #6b574b;
  --edge: #ded0c1;
  --soft: #f1e4d9;
  --action: #572a24;
  --on-action: #fffcf6;
  --control: #a38d7a;
  --focus: #006165;
  --body: "DM Sans", Arial, sans-serif;
  --display: "Baskervville", "Iowan Old Style", Georgia, serif;
  --copper: #9c432a;
}
h1,h2,h3 {
  font-family: var(--display);
  font-weight: 400;
  letter-spacing: -.055em;
  line-height: 1.07;
}
h1 { font-size: clamp(2.4rem, 5.5vw, 5.4rem); }
h2 { font-size: clamp(1.9rem, 3.9vw, 3.6rem); }
h3 { font-size: 1.4rem; letter-spacing: -.035em; }
.top { border-bottom: 1px solid var(--edge); }
.brand {
  font: 400 clamp(1.6rem, 3vw, 2.6rem)/1 var(--display);
  letter-spacing: -.072em;
  gap: .36em;
  align-items: center;
  white-space: nowrap;
}
.shop-symbol { width: 1.05em; color: var(--copper); }
.shop-name i { font-weight: 400; }
.top .row { gap: clamp(1rem, 2.4vw, 2rem); }
.top .brand { position: absolute; left: 50%; transform: translateX(-50%); }
.top nav { flex: 1; }
.top nav > a[data-auth] { margin-inline-start: auto; }
.top .cart-link, .top nav > [data-auth="guest"] {
  display: inline-flex;
  gap: .48rem;
  align-items: center;
  font-size: .86rem;
  font-weight: 590;
  text-decoration: none;
}
.top .cart-link { min-height: 44px; }
.top .cart-link:hover, .top nav > [data-auth="guest"]:hover { color: var(--copper); }
.cart-count {
  display: grid;
  place-content: center;
  background: var(--action);
  color: white;
  border-radius: 2rem;
  font-size:.72rem;
  padding: 0 .4em;
  min-width: 1.65em;
}
.button, .shop-intro .arrow-link { border-radius: .18rem; }
.eyeline { color: var(--copper); letter-spacing: .16em; }
.section-head h2 { letter-spacing: -.06em; }
.product-card:hover .product-copy h3 { color: var(--copper); }
.site-footer { background: #39231e; color: #fffbf5; }
.site-footer .shop-symbol, .site-footer p { color: #e2cdbb; }
.shop-editorial {
  display: grid;
  grid-template-columns: minmax(0,.82fr) minmax(0,1.18fr);
  background: #f1e0d2;
  border-bottom: 1px solid var(--edge);
}
.shop-editorial + .section { padding-top: clamp(2rem, 3.25vw, 4rem); }
.shop-intro {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(2rem, 4.8vw, 5rem) 2vw clamp(2rem, 4.8vw, 5rem) max(5vw, calc(50vw - 620px));
}
.shop-intro h1 {
  font-size: min(6.65vw, 6.85rem);
  line-height: 1;
  letter-spacing: -.067em;
  text-wrap: initial;
  margin: .32em 0 .3em -.045em;
  color: var(--action);
}
.shop-intro h1 em { font-weight: 400; color: var(--copper); display: block; }
.shop-intro .eyeline { display: flex; align-items: center; gap: .9rem; }
.shop-intro .eyeline::before { content: ""; width: 2rem; height: 1px; background: currentColor; }
.shop-intro .intro-side p { max-width: min(88%,33ch); font-size:clamp(.96rem,1.22vw,1.13rem); color: #554238; }
.shop-intro .arrow-link {
  margin-top: clamp(1.3rem, 2.3vw, 2rem);
  gap: clamp(1rem, 2.3vw, 2.4rem);
  text-decoration: none;
  background: var(--action);
  color: var(--on-action);
  padding: 1.04em 1.45em;
}
.shop-intro .arrow-link:hover { background: var(--copper); }
.botanical {
  position: absolute;
  z-index: -1;
  width: 36%;
  right: -7%;
  bottom: -10%;
  color: #a55a3650;
  pointer-events: none;
}
.shop-editorial figure {
  display: grid;
  grid-template-rows: minmax(min(41vw, 680px), 1fr) auto;
  margin: 0;
}
.shop-photo {
  position: relative;
  background: var(--soft);
}
#collection-art, #object-slide, #object-slide .photo-detail {
  position:absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
#object-slide:focus-visible { outline-offset: -6px; outline-color:white; }
#object-slide img { object-position: 50% 54%; }
.product-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #fffcf4;
  color: #3e261a;
  box-shadow: 0 0 0 6px #fffcf455, 0 3px 12px #41200f42;
  text-decoration: none;
  font-size: 1.4rem;
  transition: background-color .2s, color .2s, box-shadow .2s;
}
.product-pin:hover, .product-pin:focus-visible {
  z-index: 2;
  background: var(--action);
  color: white;
  box-shadow: 0 0 0 4px #fff6, 0 3px 12px #41200f42;
  --focus:white;
}
.product-pin span {
  position: absolute;
  bottom: calc(100% + .7rem);
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: min(15rem, 38vw);
  text-align: center;
  padding: .5rem .7rem;
  color: white;
  background: var(--ink);
  font: 580 .8rem var(--body);
  opacity: 0;
  pointer-events: none;
  transition: opacity .18s;
}
.product-pin:first-child span { transform: translateX(-32%); }
.product-pin:hover span, .product-pin:focus-visible span { opacity: 1; }
.photo-caption {
  display: flex;
  align-items:center;
  gap: .6rem;
  justify-content: space-between;
  background: #42251f;
  color: var(--on-action);
  padding: 1rem clamp(1.35rem, 3vw, 3rem);
  --focus: #ffe098;
}
.photo-caption > div:first-child {
  display: grid;
  gap: .12rem;
  font-size: clamp(.92rem, 1.24vw, 1.05rem);
  font-weight: 570;
}
#pin-hint { font-size: .78rem; color: #edd8c9; font-weight: 410; }
#gallery-controls { display: flex; gap: .65rem; }
#gallery-controls button {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border: 1px solid #fff8;
  border-radius: 50%;
  background: transparent;
  transition: color .22s, background-color .22s;
}
#gallery-controls button:hover { background: var(--paper); color: var(--ink); }
@media (max-width: 930px) {
  .top .row, .top nav { gap: 1rem; }
  .top nav > *, .top nav a, .top .cart-link, .top nav > [data-auth="guest"] { font-size:.8rem; }
  .top .brand { font-size:1.55rem; }
  .shop-intro { padding-left: 4vw; }
  .cart-link span:not(.cart-count) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}
@media (max-width: 740px) {
  .top .row { gap:0; }
  .top .brand { top: 17px; font-size: 1.54rem; }
  .js .menu-toggle { min-height: 62px; min-width: 44px; }
  .top .cart-link { min-width: 44px; justify-content: end; }
  .js #site-navigation { order: 5; }
  .top nav > a[data-auth] { margin-inline-start: 0; }
  .top nav > [data-auth="guest"] svg { display: none; }
  .menu-toggle span {
    position:absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .shop-editorial { grid-template-columns: minmax(0,1fr); }
  .shop-intro { padding: 2.3rem 6vw; }
  .shop-intro h1 { font-size: min(13vw, 4.7rem); }
  html[lang=ms] .shop-intro h1 { font-size: min(10.35vw, 4.3rem); }
  .shop-intro .intro-side p { max-width: min(84%, 42ch); }
  .shop-intro .arrow-link { padding-block: .88em; }
  .shop-editorial figure { grid-template-rows: 67vw auto; }
  .photo-caption { padding: 1rem 5vw; }
  #gallery-controls { gap: .4rem; }
}
@media (max-width: 360px) {
  #gallery-controls button { width: 36px; height: 36px; }
  .photo-caption { padding-inline: 1rem; }
  #pin-hint { font-size: .73rem; }
  #cart-summary { padding-inline: 1rem; }
  #checkout-link { padding-inline: .65rem; font-size: .92rem; }
}
.collection-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: clamp(1rem, 2.2vw, 2rem);
}
.product-card {
  text-decoration: none;
  color: var(--ink);
  display: grid;
  grid-template-rows: auto 1fr;
}
.photo-detail {
  position: relative;
  overflow: hidden;
  background: var(--soft);
  aspect-ratio: 1.08;
}
.photo-detail img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.35s;
}
.product-card:hover .photo-detail img {
  transform: scale(1.035);
}
.product-copy {
  padding: 0.8rem 0 0.9rem;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.32rem 0.55rem;
  align-items: baseline;
  align-content: start;
  border-bottom: 1px solid var(--edge);
}
.product-copy .eyeline {
  grid-column: 1 / -1;
  color: var(--copper);
  font-size: 0.67rem;
}
.product-copy h3 {
  grid-column: 1;
}
.product-copy .money {
  grid-column: 2;
  font-size: 0.9rem;
  color: var(--ink);
}
.collection-title {
  display: grid;
  gap: 0.65rem;
}
.collection-title > p {
  max-width: 56ch;
}
.result-line {
  display: flex;
  align-items: baseline;
  gap: 0.8rem;
  justify-content: space-between;
  margin: 0.55rem 0 1rem;
  font-size: 0.85rem;
  color: var(--dim);
}
.care-feature {
  display: grid;
  grid-template-columns: minmax(0, 0.7fr) minmax(0, 1fr);
  align-items: stretch;
  background: var(--soft);
  margin-bottom: clamp(2rem, 6vw, 5rem);
}
.care-feature img {
  width: 100%;
  height: 100%;
  aspect-ratio: 1.65;
  object-fit: cover;
  object-position: 50% 58%;
}
.care-feature > div {
  align-self: center;
  padding: clamp(1.2rem, 4vw, 4rem);
  display: grid;
  gap: 0.9rem;
  justify-items: start;
}
.detail-layout,
.checkout-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.86fr);
  align-items: start;
  gap: clamp(1.4rem, 5vw, 5.2rem);
}
.detail-layout h1 {
  font-size: clamp(2.7rem, 5vw, 4.8rem);
  margin: 0.6rem 0 0.65rem;
}
.detail-layout .photo-detail {
  aspect-ratio: 1;
}
.detail-layout form {
  margin-block: 1.25rem;
  grid-template-columns: minmax(4.75rem, .32fr) minmax(0, 1fr);
  align-items: end;
  gap: .8rem;
}
.detail-layout .button { justify-self: stretch; min-height: 46px; padding-inline: .5rem; }
.detail-layout .form-note { grid-column: 1 / -1; grid-row: 2; }
.detail-layout .price {
  font-size: 1.35rem;
  color: var(--ink);
  margin-bottom: 0.7rem;
}
.product-specs {
  margin-block: 1rem;
  border-top: 1px solid var(--edge);
}
.product-specs > div {
  display: grid;
  grid-template-columns: 6.7rem minmax(0, 1fr);
  gap: 0.65rem;
  padding: 0.55rem 0;
  font-size: 0.9rem;
  border-bottom: 1px solid var(--edge);
}
.product-specs dt {
  color: var(--dim);
}
.product-specs dd {
  color: var(--ink);
}
.material-row {
  display: grid;
  grid-template-columns: 110px minmax(0, 1.1fr) minmax(0, 1fr);
  gap: clamp(1rem, 3vw, 3rem);
  align-items: center;
  border-top: 1px solid var(--edge);
  padding: 1.25rem 0;
}
.material-row .photo-detail {
  aspect-ratio: 1;
}
.material-row h2 {
  font-size: clamp(1.5rem, 2.6vw, 2.45rem);
  margin: 0.25rem 0;
}
.material-row p {
  margin-bottom: 0.25rem;
}
.cart-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--edge);
  padding: 1rem 0;
}
.cart-line h3,
.cart-line p {
  margin: 0;
}
.cart-line h3 a { text-decoration: none; }
.cart-line h3 a:hover { text-decoration: underline; }
.line-description p { font-size: .92rem; margin-top: .25rem; }
.cart-actions {
  gap: 0.4rem;
  font-variant-numeric: tabular-nums;
}
.cart-actions span { min-width: 1.6rem; text-align: center; }
.cart-actions button {
  border: 1px solid var(--edge);
  background: var(--surface);
  min-height: 40px;
  min-width: 40px;
}
.cart-actions button:hover { background: var(--soft); }
.cart-actions button:last-child { font-size: .87rem; text-decoration: underline; border-color: transparent; background: none; }
.cart-line > .photo-detail {
  width: 70px;
  aspect-ratio: 1;
  flex-shrink: 0;
}
.cart-line .line-description {
  flex: 1 1 150px;
}
.cart-summary {
  margin-left: auto;
  background: var(--soft);
  max-width: 27rem;
  padding: .6rem 1.5rem 1.5rem;
}
.cart-summary .details-row, .checkout-layout .details-row { color: var(--ink); border-bottom: none; }
.cart-summary .button, #checkout-form .button { width: 100%; }
.checkout-layout, #cart-list { margin-top: 1.6rem; }
.checkout-layout h2 { font-size: clamp(1.75rem, 3vw, 2.55rem); }
.checkout-layout .panel { border-radius: .22rem; }
.checkout-layout aside { background: var(--soft); border: none; }
.checkout-layout aside > a { font-size: .88rem; }
.checkout-layout .summary-list { margin-bottom: 0; }
.checkout-layout .summary-list li { border-bottom: 1px dashed var(--control); }
.checkout-layout .summary-list strong { white-space: nowrap; }
.checkout-layout .radio { padding: .65rem; border: 1px solid var(--edge); margin-bottom: .4rem; cursor: pointer; }
.checkout-layout .radio:has(:checked) { border-color: var(--action); background: var(--paper); }
.checkout-layout input[type=radio] { accent-color: var(--action); }
.form-aside img {
  aspect-ratio: 0.85;
}
@media (max-width: 740px) {
  .detail-layout,
  .checkout-layout {
    grid-template-columns: 1fr;
  }
  .detail-layout .photo-detail {
    max-height: 440px;
  }
}
@media (max-width: 530px) {
  .product-pin {
    width: 34px;
    height: 34px;
  }
  .collection-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem 0.7rem;
  }
  .product-copy {
    grid-template-columns: 1fr;
  }
  .product-copy .money {
    grid-column: 1;
  }
  .product-copy h3 {
    font-size: 1.1rem;
  }
  .care-feature {
    grid-template-columns: 1fr;
  }
  .care-feature img {
    aspect-ratio: 2.2;
  }
  .material-row {
    grid-template-columns: 76px minmax(0, 1fr);
    gap: 0.75rem;
  }
  .material-row > :last-child {
    grid-column: 2;
  }
  .cart-line > .photo-detail {
    width: 52px;
  }
  #cart-list .cart-line { display: grid; grid-template-columns: 52px minmax(0, 1fr); }
  #cart-list .cart-actions { grid-column: 1 / -1; }
  #cart-list .money { grid-column: 1 / -1; text-align: right; }
  .product-specs > div { grid-template-columns: 5.6rem minmax(0, 1fr); }
}
`;

export function stylesFor(kind) {
  return base + (kind === "shop" ? retail : club);
}
