export const larasStyles = `
@font-face {
  font-family: DM Sans;
  src: url("/art/fonts/dm-sans-variable.woff2") format("woff2");
  font-weight: 100 1000;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: Baskervville;
  src: url("/art/fonts/baskervville-400.woff2") format("woff2");
  font-weight: 400;
  font-display: swap;
}
@font-face {
  font-family: Baskervville;
  src: url("/art/fonts/baskervville-400-italic.woff2") format("woff2");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
:root {
  --ink: #211c3c;
  --muted: #665f70;
  --paper: #fbfaff;
  --line: #dcd8d5;
  --violet: #6046b0;
  --lavender: #d9c7fc;
  --serif: Baskervville, Georgia, serif;
  font:
    16px/1.55 "DM Sans",
    system-ui,
    sans-serif;
  color: var(--ink);
  background: var(--paper);
}
* {
  box-sizing: border-box;
}
body {
  margin: 0;
}
main {
  min-height: 65vh;
}
button,
input,
textarea,
select {
  font: inherit;
  color: inherit;
}
button,
a {
  touch-action: manipulation;
}
a {
  color: inherit;
  text-decoration: none;
}
button {
  cursor: pointer;
}
button:disabled {
  opacity: 0.55;
  cursor: default;
}
[hidden] {
  display: none !important;
}
:focus-visible {
  outline: 3px solid #a183d8;
  outline-offset: 4px;
}
.wrap {
  width: min(1280px, calc(100% - clamp(40px, 11vw, 168px)));
  margin: auto;
}
.site-head {
  background:#fff;
  border-bottom: 1px solid var(--line);
}
.head-inner {
  min-height: 73px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}
.brand,
.demo-bar > span:first-child {
  display: inline-flex;
  align-items: center;
  gap: 11px;
}
.brand b {
  font: 400 30px/1 var(--serif);
  letter-spacing: -0.075em;
  white-space: nowrap;
}
.brand em {
  font-weight: 400;
}
.wordmark {
  position: relative;
  display: inline-block;
  width: 23px;
  height: 25px;
  flex: none;
  transform: skewY(-16deg);
}
.wordmark i {
  position: absolute;
  left: 0;
  display: block;
  height: 6px;
  width: 23px;
  background: #77618d;
}
.wordmark i:nth-child(1) {
  top: 2px;
  width: 16px;
}
.wordmark i:nth-child(2) {
  top: 10px;
  width: 20px;
}
.wordmark i:nth-child(3) {
  top: 18px;
}
.head-inner nav,
footer nav,
.hero-actions,
.section-head,
.work-heading,
.table-head,
.editor-bar,
.pager,
.actions,
.menu-btn {
  display: flex;
  align-items: center;
  gap: 20px;
}
.head-inner nav a,
.head-inner nav button,
footer nav {
  font-size: 0.82rem;
  font-weight: 650;
}
.head-inner nav a:hover,
.under:hover,
.logout:hover,
footer a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.nav-rule {
  height: 18px;
  border-left: 1px solid var(--line);
}
.logout,
.menu-btn {
  border: 0;
  background: transparent;
  padding: 7px 0;
}
.menu-btn {
  display: none;
}
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: fit-content;
  min-height: 42px;
  padding: 10px 17px;
  border: 1px solid transparent;
  border-radius: 6px;
  font:
    650 0.84rem/1.25 "DM Sans",
    sans-serif;
  white-space: normal;
  text-align: center;
}
.btn:hover {
  filter: brightness(1.08);
}
.dark,
.nav-primary {
  background: var(--ink);
  color: white;
}
.lilac {
  background: var(--lavender);
  color: #282235;
}
.line {
  border-color: #cfc9d3;
  background: transparent;
  color: var(--ink);
}
.under,
.danger {
  font-weight: 650;
  font-size: 0.86rem;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
}
.skip {
  position: absolute;
  left: -9999px;
  padding: 8px;
  background: white;
  z-index: 5;
}
.skip:focus {
  left: 8px;
  top: 8px;
}
.hero {
  overflow:hidden;
  isolation:isolate;
  position:relative;
  background:radial-gradient(ellipse at 80% 7%,#fbdfeb 0,transparent 26%),
    radial-gradient(ellipse at 67% 80%,#ab9af9 1%,transparent 45%),
    linear-gradient(122deg,#fbfaff 0%,#f1ebff 43%,#d8ceff 76%,#b7deff);
  border-bottom:1px solid #dad2f4;
}
.hero::after {
  content:"";
  z-index:-1;
  position:absolute;
  width:63vw;
  aspect-ratio:1;
  top:-36%;
  right:-13%;
  border:1px solid #ffffffa3;
  border-radius:50%;
  box-shadow:0 0 0 39px #ffffff16,0 0 0 40px #ffffff5c,0 0 0 79px #ffffff12,0 0 0 80px #ffffff73;
}
.hero-grid {
  display:grid;
  grid-template-columns:minmax(0,.88fr) minmax(0,1.12fr);
  align-items:center;
  gap:clamp(24px,5vw,78px);
  padding:clamp(85px,9vw,156px) 0;
}
.hero-copy .eyebrow {
  display:inline-flex;
  color:#5538a3;
  border:1px solid #d8cef3;
  border-radius:30px;
  padding:7px 12px;
  background:#ffffff8a;
  letter-spacing:.09em;
}
.hero-copy .eyebrow i { background:#7952e6; box-shadow:0 0 0 3px #8654fb26; }
.hero-copy .lilac,.nav-primary { background:#603bd7; color:white; border-radius:11px; }
.hero-copy .lilac { box-shadow:0 5px 15px #6539d632; }
.hero-copy .under { text-decoration:none; color:#4b376d; }
.hero-copy .under:hover { text-decoration:underline; }
.eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 22px;
  color: #d5c7ea;
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.13em;
}
.eyebrow i,
.paper-meta i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #c5a7eb;
}
.eyebrow.ink {
  color: #71617a;
}
.hero-copy h1,
.auth-copy h1,
.work h1,
.section-head h2,
.auth-box h2,
.plan h2 {
  font-family: var(--serif);
  font-weight: 400;
  letter-spacing: -0.065em;
  line-height: 0.98;
  margin: 0;
}
.hero-copy h1 { font-size:clamp(3.35rem,6.2vw,6.5rem); line-height:1.035; }
html[lang="ms"] .hero-copy h1 { font-size:min(5.3vw,5.25rem); }
.hero-copy h1 em { color:#6232c6; }
.hero-copy > p:not(.eyebrow) {
  font-size:clamp(1rem,1.29vw,1.2rem);
  line-height:1.6;
  max-width:35ch;
  color:#504766;
  margin:22px 0 27px;
}
.hero-actions { gap:19px; flex-wrap:wrap; }
.hero-actions .lilac { min-height:48px; }
.desk-wrap { position:relative; isolation:isolate; }
.paper-flight {
  position:absolute;
  width:clamp(132px,34%,220px);
  z-index:1;
  top:0; right:1%;
  transform:translateY(-78%);
  pointer-events:none;
  filter:drop-shadow(0 5px 6px #6645cb26);
}
.desk-wrap::before,.desk-wrap::after {
  content:""; position:absolute; inset:12% 1% -2% 6%; z-index:-1;
  background:#fefbffcc; transform:rotate(4.5deg); border:1px solid white; border-radius:18px;
}
.desk-wrap::after { z-index:-2; transform:rotate(8deg); background:#ffffff4d; }
.demo {
  overflow:hidden; background:#fff; border:1px solid #fff; border-radius:18px;
  color:var(--ink); box-shadow:0 26px 68px #40278438, 0 4px 12px #51418b16;
}
.demo-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 17px;
  background: #fdfcff;
  border-bottom: 1px solid #cfc9c7;
  color: #685e70;
  font-size: 0.68rem;
}
.demo-bar > span:first-child {
  gap: 7px;
  font-size: 0.81rem;
  color: #403748;
}
.demo-bar .wordmark {
  transform: scale(0.6) skewY(-16deg);
  width: 16px;
  height: 15px;
  transform-origin: left top;
}
.demo-shell {
  display: grid;
  grid-template-columns: 91px 1fr;
  min-height: 285px;
}
.demo-rail {
  display: flex;
  flex-direction: column;
  gap: 5px;
  border-right: 1px solid #d2ccce;
  background: #f5f3ff;
  padding: 23px 7px;
}
.demo-rail small {
  font-size: 0.5rem;
  letter-spacing: 0.12em;
  font-weight: 750;
  color: #685c70;
  margin: 0 0 6px 3px;
}
.demo-rail button {
  display: flex;
  align-items: center;
  gap: 5px;
  border: 0;
  background: none;
  padding: 6px 4px;
  color: #574e5b;
  font-size: 0.66rem;
  text-align: left;
  border-radius: 3px;
}
.demo-rail button[aria-pressed="true"] {
  background: #e2dcff;
  color: #302a39;
  font-weight: 680;
}
.sheet-icon {
  width: 8px;
  height: 10px;
  border: 1px solid currentColor;
  border-radius: 1px;
}
.demo-paper {
  padding: clamp(26px, 3vw, 52px) clamp(20px, 2.7vw, 45px);
  background: #fff;
}
.paper-meta {
  display: flex;
  align-items: center;
  gap: 7px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 0.53rem;
  font-weight: 700;
  color: #726479;
}
.paper-meta i {
  width: 5px;
  height: 5px;
  background: #8b729e;
}
.demo-paper h2 {
  font: 400 clamp(1.9rem, 3vw, 3.4rem) / 1.03 var(--serif);
  letter-spacing: -0.065em;
  margin: 18px 0 5px;
  max-width: 15ch;
}
.sample-sub {
  font-size: 0.67rem;
  font-weight: 650;
  color: #796e73;
}
.paper-rule {
  height: 1px;
  background: #d1c8b8;
  margin: 16px 0;
}
.demo-paper > p:last-child {
  font: 400 clamp(0.9rem, 1.2vw, 1.13rem) / 1.5 var(--serif);
  margin: 0;
  color: #49434a;
}
.workflow {
  padding: clamp(45px, 6vw, 82px) 0;
}
.section-head,
.work-heading,
.table-head,
.editor-bar {
  justify-content: space-between;
  flex-wrap: wrap;
}
.section-head .eyebrow {
  margin-bottom: 13px;
}
.section-head h2,
.auth-box h2,
.plan h2 {
  font-size: clamp(2rem, 3.3vw, 3.5rem);
}
.workflow-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 26px;
  margin-top: 30px;
}
.workflow-grid article {
  border:1px solid #e5dff4;
  border-radius:18px;
  padding:26px;
  background:white;
}
.workflow-grid article:nth-child(2) { background:#f1ecff; }
.workflow-grid article:nth-child(3) { background:#edf5ff; }
.workflow-grid .feature-sign { background:var(--ink); color:white; border:0; border-radius:10px; width:38px; height:38px; }
.auth-box, .plan, .editor { box-shadow:0 8px 34px #5138840b; }
.editor-bar { border-radius:12px; }

.feature-sign {
  display: inline-grid;
  place-items: center;
  width: 31px;
  height: 31px;
  border: 1px solid #cec0da;
  border-radius: 6px;
  color: #634c79;
  background: #ede7f3;
}
.workflow-grid h3 {
  font-size: 1rem;
  margin: 11px 0 3px;
}
.workflow-grid p,
.intro,
.auth-copy > p:last-child,
.auth-box > p,
.plan > p,
.versions > p {
  color: var(--muted);
  margin: 6px 0;
  max-width: 62ch;
  font-size: 0.91rem;
}
footer {
  background: #eeece6;
  border-top: 1px solid var(--line);
  padding: 21px 0;
}
footer .wrap {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.brand.small b {
  font-size: 23px;
}
.brand.small .wordmark {
  transform: scale(0.75) skewY(-16deg);
  width: 17px;
}
.auth-grid {
  display: grid;
  grid-template-columns: 1fr minmax(300px, 420px);
  align-items: center;
  gap: clamp(35px, 9vw, 140px);
  padding: clamp(45px, 8vw, 116px) 0;
}
.auth-copy h1,
.work h1 {
  font-size: clamp(3rem, 5vw, 5.5rem);
}
.auth-copy h1 em {
  color: #735f86;
}
.auth-copy > p:last-child {
  margin-top: 20px;
  max-width: 37ch;
}
.auth-box,
.plan,
.table-card,
.document-card,
.versions,
.metric {
  background: #fffefa;
  border: 1px solid var(--line);
  border-radius: 9px;
}
.auth-box,
.plan {
  padding: clamp(20px, 3vw, 42px);
}
form {
  display: grid;
  gap: 14px;
}
.auth-box form {
  margin: 22px 0;
}
.auth-box h2 {
  font-size: 2rem;
}
label {
  display: grid;
  gap: 5px;
  font-size: 0.8rem;
  font-weight: 650;
}
input,
textarea,
select {
  min-width: 0;
  max-width: 100%;
  border: 1px solid #cfc9d1;
  background: #fffefa;
  border-radius: 5px;
  padding: 9px 11px;
  font-size: 0.92rem;
  line-height: 1.45;
}
select {
  min-height: 40px;
}
textarea {
  resize: vertical;
}
small,
.crumb,
#save-state {
  font-size: 0.78rem;
  color: var(--muted);
}
.work {
  padding: clamp(34px, 5vw, 75px) 0 70px;
}
.work .eyebrow {
  margin-bottom: 10px;
}
.work h1 {
  font-size: clamp(2.6rem, 4.8vw, 5rem);
}
.work-heading {
  gap: 12px;
  margin: 0 0 23px;
}
.list-tools,
.plan-grid,
.metrics {
  display: grid;
  gap: 14px;
}
.list-tools {
  grid-template-columns: minmax(150px, 1fr) minmax(120px, 170px);
  margin-bottom: 18px;
}
.table-card,
.versions {
  padding: 18px;
  margin-top: 16px;
  min-width: 0;
}
.table-head {
  margin-bottom: 12px;
}
.table-head h2 {
  margin: 0;
  font-size: 1.1rem;
}
.doc-link,
.collection-row {
  display: flex;
  align-items: center;
  gap: 10px;
  justify-content: space-between;
  min-height: 58px;
  border-top: 1px solid var(--line);
  padding: 10px 3px;
}
.doc-link > span {
  min-width: 0;
  display: grid;
}
.doc-link strong,
.doc-link small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.doc-link:hover strong {
  color: var(--violet);
  text-decoration: underline;
}
.doc-link time {
  font-size: 0.74rem;
  color: var(--muted);
  white-space: nowrap;
}
.empty {
  padding: 32px 8px;
  text-align: center;
  color: var(--muted);
}
.empty p {
  margin: 0 0 12px;
}
.notice {
  border: 1px solid #d9cde4;
  background: #f0eaf4;
  border-radius: 5px;
  padding: 11px 13px;
  font-size: 0.86rem;
  color: #43324e;
}
.notice.error {
  background: #fff0e9;
  border-color: #deb7a6;
  color: #813d2b;
}
.crumb {
  margin: 0 0 16px;
}
.crumb a {
  text-decoration: underline;
}
.editor {
  max-width: 1000px;
}
.document-card {
  gap: 0;
  overflow: hidden;
}
.editor-bar {
  background: #f1edf2;
  border-bottom: 1px solid var(--line);
  padding: 12px 18px;
}
.editor-bar label {
  display: flex;
  gap: 8px;
  align-items: center;
}
.writing-paper {
  display: grid;
  gap: 18px;
  padding: clamp(16px, 4vw, 48px);
}
.writing-paper label {
  color: var(--muted);
}
.writing-paper input,
.writing-paper textarea {
  font-family: var(--serif);
  width: 100%;
  color: var(--ink);
  border-color: #e1dce0;
}
.writing-paper .title-input {
  font-size: clamp(1.6rem, 3vw, 2.7rem);
  letter-spacing: -0.05em;
}
.writing-paper textarea {
  font-size: 1.1rem;
  line-height: 1.7;
}
.pro-tag {
  font-size: 0.72rem;
  color: #5b4576;
  background: #eee6f6;
  border-radius: 4px;
  padding: 2px 7px;
}
.versions form {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  flex-wrap: wrap;
  margin: 14px 0;
}
.version-row {
  padding: 10px 0;
  border-top: 1px solid var(--line);
}
.version-row summary {
  cursor: pointer;
  font-weight: 600;
}
.version-row pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: inherit;
  color: var(--muted);
}
.danger {
  border: 0;
  background: transparent;
  color: #963f39;
  margin-top: 16px;
  padding: 5px 0;
}
.plan-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 26px;
}
.plan .price {
  display: block;
  font-size: clamp(1.65rem, 4vw, 2.8rem);
  line-height: 1.2;
  letter-spacing: -0.06em;
  margin: 15px 0 4px;
}
.plan .eyebrow {
  color: var(--muted);
}
.plan li {
  margin: 4px 0;
}
.plan.pro {
  background: #302b43;
  color: #fff8f2;
}
.plan.pro .eyebrow,
.plan.pro p {
  color: #dad0e4;
}
.plan.pro > .btn {
  margin-top: 14px;
}
.metrics {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 18px 0;
}
.metric {
  padding: 15px;
}
.metric span {
  display: block;
  font-size: 0.77rem;
  color: var(--muted);
}
.metric strong {
  font: 400 2.3rem/1.15 var(--serif);
}
.scroll {
  overflow-x: auto;
}
table {
  border-collapse: collapse;
  width: 100%;
  text-align: left;
  font-size: 0.82rem;
}
td,
th {
  padding: 9px 8px;
  border-bottom: 1px solid var(--line);
}
th {
  color: var(--muted);
  font-weight: 600;
}
.pager {
  gap: 7px;
  margin-top: 13px;
  justify-content: flex-end;
}
.pager span {
  margin-right: auto;
  font-size: 0.77rem;
}
.pager .btn {
  min-height: 32px;
  padding: 5px 9px;
}
.confirm {
  border: 1px solid var(--line);
  color: var(--ink);
  background: #fffefa;
  border-radius: 9px;
  padding: 22px;
  width: min(400px, calc(100vw - 28px));
}
.confirm::backdrop {
  background: #211b2f84;
}
.confirm h2 {
  font-size: 1.1rem;
  margin: 0 0 8px;
}
.confirm p {
  font-size: 0.86rem;
  color: var(--muted);
}
@media (max-width: 920px) {
  .hero-grid {
    gap: 32px;
  }
  .demo-shell {
    grid-template-columns: 75px 1fr;
  }
  .demo-rail small {
    font-size: 0.44rem;
  }
  .hero-copy h1 {
    font-size: clamp(3.5rem, 6.2vw, 5.5rem);
  }
  .wrap {
    width: calc(100% - 56px);
  }
}
@media (max-width: 700px) {
  .wrap {
    width: calc(100% - 36px);
  }
  .head-inner {
    min-height: 60px;
    position: relative;
  }
  .brand b {
    font-size: 26px;
  }
  .menu-btn {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 0.8rem;
  }
  .head-inner nav {
    display: none;
    position: absolute;
    top: calc(100% - 1px);
    left: -18px;
    right: -18px;
    z-index: 5;
    align-items: stretch;
    background: #f9f8f4;
    border-bottom: 1px solid var(--line);
    padding: 12px 18px;
    gap: 6px;
  }
  .head-inner nav.open {
    display: grid;
  }
  .head-inner nav a,
  .head-inner nav button {
    padding: 8px 6px;
    text-align: left;
  }
  .head-inner nav .nav-primary {
    padding: 9px 12px;
  }
  .nav-rule {
    display: none;
  }
  .hero-grid {
    display: block;
    padding: 53px 0 49px;
  }
  .hero-copy h1,html[lang="ms"] .hero-copy h1 { font-size:clamp(2.78rem,11.75vw,4.8rem); }
  .paper-flight { width:106px; right:2%; transform:translateY(-80%); }
  .hero .desk-wrap { margin-top:64px; }
  .hero-copy .eyebrow {
    margin-bottom: 17px;
  }
  .hero-copy > p:not(.eyebrow) {
    margin: 16px 0;
  }
  .hero-actions {
    gap: 13px;
  }
  .desk-wrap {
    margin: 35px 9px 0 0;
  }
  .demo-shell {
    grid-template-columns: 68px 1fr;
    min-height: 214px;
  }
  .demo-bar {
    padding: 7px 10px;
  }
  .demo-paper {
    padding: 18px 16px;
  }
  .demo-paper h2 {
    font-size: 1.65rem;
    margin-top: 13px;
  }
  .demo-paper > p:last-child {
    font-size: 0.84rem;
  }
  .paper-rule {
    margin: 10px 0;
  }
  .demo-rail {
    padding: 16px 4px;
  }
  .workflow-grid,
  .auth-grid,
  .plan-grid {
    grid-template-columns: 1fr;
  }
  .workflow-grid {
    gap: 12px;
    margin-top: 18px;
  }
  .auth-grid {
    gap: 22px;
    padding: 32px 0;
  }
  .auth-copy h1 {
    font-size: 3rem;
  }
  .auth-copy h1 br {
    display: none;
  }
  .auth-copy > .eyebrow {
    margin-bottom: 8px;
  }
  .metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .work-heading {
    align-items: flex-start;
  }
  .list-tools {
    grid-template-columns: 1fr 107px;
    gap: 6px;
  }
  .editor-bar {
    padding: 10px;
  }
  .section-head {
    gap: 10px;
  }
  .section-head h2 {
    font-size: 2.2rem;
  }
  .writing-paper textarea {
    font-size: 1rem;
  }
  .table-card,
  .versions {
    padding: 12px;
  }
  .desk-wrap:after {
    right: -1%;
  }
  .eyebrow {
    font-size: 0.61rem;
  }
}
`;
