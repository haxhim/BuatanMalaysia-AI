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
}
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
  width: min(1200px, calc(100% - clamp(2rem, 8vw, 7.2rem)));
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
    display: none;
  }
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
@font-face {
  font-family: "Barlow Condensed";
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url("/art/fonts/barlow-condensed-700.woff2") format("woff2");
}
:root {
  --paper: #fff9ec;
  --surface: #fff;
  --ink: #131f42;
  --dim: #4e596d;
  --accent: #3145be;
  --edge: #c6cbd7;
  --soft: #e9edf8;
  --action: #273dd6;
  --on-action: #fff;
  --control: #8b96b0;
  --lime: #e6fc69;
  --focus: #b54a05;
  --body: "DM Sans", Arial, sans-serif;
  --display: "Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif;
}
h1,
h2 {
  font-family: var(--display);
  font-weight: 750;
  text-transform: uppercase;
  letter-spacing: -0.035em;
}
h1 {
  font-size: clamp(2.65rem, 6vw, 5.1rem);
}
h2 {
  font-size: clamp(1.9rem, 3.5vw, 3rem);
}
h3 {
  font-size: 1.15rem;
  letter-spacing: -0.025em;
}
.top {
  background: var(--paper);
  color: #1b2454;
}
.top .club-symbol i { background: var(--action); }
.top .nav-cta { background: var(--ink); border-color: var(--ink); color: white; padding-inline: 1rem; }
.top .nav-cta:hover { background: var(--action); text-decoration: none; }
.brand {
  font: 720 1.65rem/1 var(--body);
  letter-spacing: -0.065em;
}
.club-symbol {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  gap: 2px;
  transform: rotate(-18deg);
}
.club-symbol i {
  display: block;
  background: var(--lime);
  width: 6px;
  height: 22px;
  border-radius: 5px;
}
.club-symbol i:nth-child(2) {
  height: 32px;
}
.nav-cta {
  border: 1px solid var(--lime);
  padding: 0.47rem 0.82rem;
  color: var(--lime);
  border-radius: 2rem;
}
.button {
  border-radius: 2rem;
}
.club-hero {
  --gutter: max(4vw, (100vw - 1200px)/2);
  isolation: isolate;
  position: relative;
  background: #283ed1;
  display: grid;
  align-items: center;
  color: white;
  overflow: hidden;
}
.club-hero::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(105deg,#263bcb 0%, #263bcb 44%,transparent 70%),
    radial-gradient(circle,#fff3 1.05px,transparent 1.45px) 0 0/16px 16px;
}
.club-hero > img {
  position: absolute;
  right: var(--gutter);
  width: min(44vw, 580px);
  top: 13%;
  height: 73%;
  object-position: 69% center;
  object-fit: cover;
  transform: rotate(3deg);
  border: clamp(6px,.82vw,12px) solid #fffbed;
  box-shadow: 7px 9px 0 #182589;
  border-radius: 12px;
}
.club-hero::after {
  content:"";
  position:absolute;
  width:clamp(82px,11vw,170px);
  height:clamp(24px,3vw,42px);
  top:10%;
  right:calc(var(--gutter) + min(16vw,210px));
  transform:rotate(-7deg);
  opacity:.85;
  background:repeating-linear-gradient(90deg,#fcede0 0 1px, #ffdda0 2px 6px);
  clip-path:polygon(0 0,100% 0,98% 20%,100% 45%,98% 60%,100% 100%,0 100%,2% 68%,0 54%,2% 30%);
}
.print-flower, .print-arrow { position:absolute; pointer-events:none; z-index:1; }
.print-flower {
  width:clamp(78px,9.6vw,146px);
  right:calc(var(--gutter) - 1.4vw);
  bottom:7%;
  transform:rotate(13deg);
  filter:drop-shadow(3px 4px #14234b);
}
.print-arrow { color:var(--lime); width:min(8vw,110px); left:43%; bottom:11%; }
.hero-words {
  padding-block: clamp(3.7rem, 6.7vw, 7rem);
  position: relative;
}
.hero-words .eyeline {
  color: white;
  display: flex;
  align-items: center;
  gap: .65rem;
}
.hero-words .eyeline::before {
  content: "";
  width: .66rem;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--lime);
}
.hero-words h1 {
  margin: 1rem 0 1.55rem;
  max-width: 50%;
  line-height: .87;
  letter-spacing: -.035em;
  font-size: min(9.5vw,8.6rem);
}
html[lang=en] .hero-words h1 { font-size:min(8.9vw,8rem); }
.hero-words h1 em { display:block; font-style:normal; color:var(--lime); }
.hero-words .lead-text {
  max-width: min(40%,39ch);
  font-size: clamp(1rem,1.35vw,1.2rem);
  color:#f6f6ff;
}
.hero-words .actions { margin-top:1.7rem; max-width:44%; }
.hero-words .button { background:var(--lime); border-color:var(--lime); color:#132144; }
.hero-words .button:hover { background:white; border-color:white; }
.hero-words .arrow-link { color:white; margin-left:.4rem; }
@media (max-width: 800px) {
  .club-hero { display:flex; flex-direction:column; }
  .hero-words { order:-1; padding:2.4rem 0 0; }
  .hero-words h1,html[lang=en] .hero-words h1 { font-size:clamp(3.38rem,16vw,6.2rem); max-width:none; margin:.9rem 0 1.2rem; }
  .hero-words .lead-text { max-width:45ch; }
  .hero-words .actions { max-width:none; gap:1rem; margin-top:1.3rem; }
  .hero-words .arrow-link { margin:0; }
  .club-hero > img { position:relative; inset:auto; height:clamp(205px,57vw,320px); width:88%; margin:3.1rem 0 3rem; transform:rotate(2deg); }
  .club-hero::after { top:auto; bottom:calc(clamp(205px,57vw,320px) + 2.2rem); right:40%; }
  .print-flower { right:3%; bottom:2%; }
  .print-arrow { bottom:calc(clamp(205px,57vw,320px) + 2.1rem); left:auto; right:6%; width:12%; transform:scaleY(-1); }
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
  border-radius:18px;
  width: 100%;
  aspect-ratio: 1.65;
  object-fit: cover;
  transition: filter 0.24s;
}
.programme-card:hover img { filter:brightness(.92); }
.programme-card:hover h3 { color:var(--accent); }
.resource-card,.form-panel,.guide-card { border-radius:18px; }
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
  background: #283e9f;
  color: #fff;
}
.club-band .wrap {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: center;
  padding-block: 2rem;
  flex-wrap: wrap;
}
.club-band p {
  color: #e8ecff;
  margin-top: 0.35rem;
}
.club-band .button {
  background: var(--lime);
  border-color: var(--lime);
  color: var(--ink);
}
.site-footer {
  color: white;
  background: #131f42;
}
.site-footer p {
  color: #c3cce4;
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
  background: #253897;
  position: relative;
  overflow: hidden;
  padding: 1.5rem;
  display: grid;
  gap: 0.76rem;
}
.member-pass::after {
  content: "";
  width: 8rem;
  aspect-ratio: 1;
  border: 1.3rem solid #ffffff19;
  border-radius: 50%;
  position: absolute;
  right: -1.8rem;
  top: -3rem;
  pointer-events: none;
}
.member-pass .eyeline {
  color: var(--lime);
}
.member-pass strong {
  font-size: 1.5rem;
}
.member-pass small {
  color: #eef1ff;
  overflow-wrap: anywhere;
}
.member-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-block: 1px solid var(--ink);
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
  font: 750 clamp(1.9rem, 4vw, 3.3rem) / 1 var(--display);
}
.member-stats span {
  color: var(--dim);
  font-size: 0.87rem;
}
.featured-guide {
  display: grid;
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
  gap: 1.2rem;
  margin-bottom: 1.35rem;
}
.resource-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
}
.resource-card {
  background: var(--surface);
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
  background: var(--lime);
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
  box-shadow: 12px 12px 0 var(--lime);
}
@media (max-width: 740px) {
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
  .programme-card img {
    grid-row: 1/3;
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
  --paper: #fbf7ee;
  --surface: #fffdf7;
  --ink: #28291f;
  --dim: #5e5d4d;
  --edge: #d4ccbb;
  --soft: #efe8d9;
  --action: #24443a;
  --on-action: #fff;
  --control: #a89e87;
  --focus: #236a9e;
  --body: "DM Sans", Arial, sans-serif;
  --display: "Baskervville", "Iowan Old Style", Georgia, serif;
  --copper: #9e4827;
}
h1,
h2 {
  font-family: var(--display);
  font-weight: 400;
  letter-spacing: -0.047em;
}
h1 {
  font-size: clamp(2.75rem, 6.4vw, 6rem);
}
h2 {
  font-size: clamp(1.9rem, 3.75vw, 3.5rem);
}
h3 {
  font: 450 1.4rem/1.1 var(--display);
  letter-spacing: -0.035em;
}
.top {
  border-bottom: 1px solid var(--edge);
  background: var(--paper);
}
.brand {
  font: 400 clamp(1.65rem, 3vw, 2.45rem) / 1 var(--display);
  letter-spacing: -0.075em;
}
.shop-name i {
  font-weight: 400;
}
.button { border-radius:2rem; }
.top a[href$="cart"] { padding:.55rem 1rem; background:var(--action); border-radius:2rem; color:white; }
.top .shop-name { color:var(--action); }
.top .shop-name i { color:var(--copper); }
.cart-line,.form-panel,.photo-detail { border-radius:12px; }
.product-card .photo-detail { overflow:hidden; border-radius:18px; }
.product-card:hover .product-copy h3 { color:var(--copper); }

.site-footer {
  background: #253c34;
  color: #fff;
}
.site-footer p {
  color: #e0e9db;
}
.shop-editorial {
  display:grid;
  grid-template-columns: .84fr 1.16fr;
  align-items:center;
  gap:5%;
  padding-block:clamp(2.75rem,5vw,5.5rem);
  border-bottom:1px solid var(--edge);
}
.shop-intro { min-width:0; }
.shop-intro h1 {
  font-size:clamp(3.5rem,6.1vw,6rem);
  line-height:.99;
  letter-spacing:-.06em;
  max-width:11ch;
  text-wrap:pretty;
}
.shop-intro h1 em { font-weight:400; color:var(--copper); display:block; }
.shop-intro .eyeline { display:flex; align-items:center; gap:.8rem; margin-bottom:1.35rem; color:var(--copper); }
.shop-intro .eyeline::before { content:""; width:2.5rem; height:1px; background:currentColor; }
.shop-intro .intro-side { margin-top:1.6rem; }
.shop-intro .intro-side p { max-width:36ch; font-size:clamp(.96rem,1.25vw,1.12rem); }
.shop-intro .arrow-link {
  margin-top:1.6rem;
  display:inline-flex;
  gap:1.6rem;
  align-items:center;
  text-decoration:none;
  border-radius:3rem;
  background:var(--action);
  color:white;
  padding:.9rem 1.4rem;
}
.shop-intro .arrow-link:hover { background:var(--copper); }
.shop-editorial figure { position:relative; margin:0; }
.botanical { position:absolute; color:#495f3b; width:14%; left:1%; top:5%; transform:rotate(-24deg); }
.shop-photo {
  position:relative;
  overflow:hidden;
  background:var(--soft);
  aspect-ratio:1.27;
  border-radius:52% 52% 7px 7px / 55% 55% 7px 7px;
}
.shop-photo::before { content:""; position:absolute; z-index:1; inset:10px; border:1px solid #fff6dc9c; border-radius:inherit; pointer-events:none; }
.shop-photo img { width:100%; height:100%; object-fit:cover; }
.shop-photo .product-pin { box-shadow:0 0 0 6px #fff8, 0 2px 16px #17251e35; }
@media(max-width:740px){
  .shop-editorial { grid-template-columns:1fr; padding:2.2rem 0 2rem; gap:2.3rem; }
  .shop-intro h1 { font-size:clamp(2.8rem,12vw,4.6rem); max-width:15ch; text-wrap:balance; }
  .shop-intro .eyeline { margin-bottom:1rem; }
  .shop-intro .intro-side { margin-top:1rem; }
  .shop-intro .intro-side p { max-width:42ch; }
  .shop-intro .arrow-link { margin-top:1.1rem; font-size:.92rem; padding:.78rem 1.15rem; }
  .shop-photo { aspect-ratio:1.32; }
}
.product-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #fffdf4eb;
  color: #233329;
  border: 1px solid #fff;
  box-shadow: 0 2px 8px #17251e30;
  text-decoration: none;
  font-size: 1.35rem;
}
.product-pin:hover,
.product-pin:focus-visible {
  background: #253c34;
  color: #fff;
}
.product-pin span {
  position: absolute;
  bottom: calc(100% + 0.35rem);
  left: 50%;
  transform: translateX(-50%);
  padding: 0.3rem 0.6rem;
  color: white;
  background: #253c34;
  white-space: nowrap;
  font: 600 0.75rem var(--body);
  opacity: 0;
  pointer-events: none;
}
.product-pin:hover span,
.product-pin:focus-visible span {
  opacity: 1;
}
.photo-caption {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.9rem;
  justify-content: space-between;
  font-size: 0.75rem;
  color: var(--dim);
  padding: 0.45rem 0;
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
  align-content: start;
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
  background: #e6e6d5;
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
}
.detail-layout .price {
  font-size: 1.35rem;
  color: var(--ink);
  margin-bottom: 0.7rem;
}
.field .quantity {
  width: 6rem;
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
.cart-line .quantity-tools {
  display: flex;
  gap: 0.35rem;
  align-items: center;
}
.cart-actions {
  gap: 0.4rem;
}
.cart-actions button {
  border: 1px solid var(--edge);
  background: var(--surface);
  min-height: 36px;
  min-width: 36px;
}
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
  padding: 1rem 1.3rem;
}
.checkout-layout aside {
  background: var(--soft);
}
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
}
`;

export function stylesFor(kind) {
  return base + (kind === "shop" ? retail : club);
}
