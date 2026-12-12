export const corporateDesign = `
:root { --ink:#0e2928; --deep:#0d3531; --accent:#396b4d; --line:#cfd8ce; --ground:#f5f6ef; --lime:#d9f78b; --mute:#48625b; }
body { font:16px/1.55 "DM Sans","Segoe UI",system-ui,sans-serif; color:var(--ink); background:#fafbf6; }
.wrap { width:min(100% - clamp(2rem,8vw,9rem),78rem); }
.mast { background:#fbfcf5; border-bottom:1px solid var(--line); }
.mast .wrap { min-height:4.5rem; display:flex; align-items:center; gap:1.5rem; justify-content:space-between; padding-block:.72rem; }
.brand { display:inline-flex; gap:.52rem; align-items:center; text-decoration:none; font-size:clamp(1.35rem,2vw,1.7rem); font-weight:720; letter-spacing:-.075em; white-space:nowrap; }
.brand-mark { display:inline-block; width:1.7rem; height:1.64rem; background:repeating-linear-gradient(123deg,#164e42 0 4px,transparent 4px 7px); clip-path:polygon(40% 0,88% 0,100% 78%,83% 100%,0 100%); }
.nav,.foot-nav { display:flex; flex-wrap:wrap; align-items:center; gap:.45rem clamp(.65rem,1.8vw,1.55rem); }
.nav a,.foot-nav a { font-size:.84rem; font-weight:620; color:#28413c; text-decoration:none; }
.nav a:hover,.nav a[aria-current="page"],.foot-nav a:hover { text-decoration:underline; text-underline-offset:.3rem; }
.nav .contact { border-radius:2rem; padding:.65rem 1.1rem; background:var(--deep); color:white; }
.nav .contact::after { content:" ↗"; margin-left:.45rem; }
.mast { background:#fafbf6; border:0; }
.mast .wrap { min-height:5rem; }
.brand-mark { background:repeating-linear-gradient(123deg,#126e54 0 5px,transparent 5px 8px); }
.hero {
  isolation:isolate; position:relative; overflow:hidden; color:white; background:#08362d;
  border-radius:clamp(1.25rem,2.45vw,2.8rem); margin-inline:clamp(.75rem,1.6vw,2rem);
}
.hero-media,.hero::before { position:absolute; inset:0; width:100%; height:100%; }
.hero-media { object-fit:cover; object-position:67% 56%; z-index:-2; }
.hero::before {
  content:""; z-index:-1;
  background:linear-gradient(93deg,#001e19f5 0%,#00281ed9 30%,#002c2242 74%,#03302712),linear-gradient(0deg,#031f1bb5,transparent 45%);
}
.hero .wrap { position:relative; }
.hero-copy { padding-block:clamp(4rem,6.7vw,7.2rem); position:relative; }
.hero-label { display:flex; align-items:center; gap:.65rem; color:#deff9c; font-size:.72rem; font-weight:670; text-transform:uppercase; letter-spacing:.135em; margin-bottom:1.5rem; }
.hero-label::before { content:""; width:.48rem; height:.48rem; border-radius:50%; background:var(--lime); box-shadow:0 0 0 5px #d9f78b2b; margin-left:4px; }
.hero h1 { max-width:14ch; font-weight:560; font-size:clamp(3.1rem,6.65vw,7.1rem); line-height:.98; letter-spacing:-.068em; text-wrap:balance; }
.hero-copy p { max-width:43ch; color:#e8f2eb; font-size:clamp(1rem,1.35vw,1.19rem); margin-block:1.5rem 2rem; }
.hero-actions { display:flex; gap:1rem 1.6rem; flex-wrap:wrap; align-items:center; }
@media (min-width:801px) { .hero-actions { max-width:calc(100% - 18rem); } }
.solar-map { position:absolute; width:48%; right:-5%; top:0; color:#e1ffac99; pointer-events:none; }
.planner-jump {
  display:flex; position:absolute; right:0; bottom:clamp(2rem,5vw,5rem); align-items:center;
  gap:1rem; color:white; padding:1rem 1.1rem; text-decoration:none; font-weight:580;
  font-size:.94rem; border:1px solid #ffffff73; border-radius:1.1rem; background:#0835249c;
  backdrop-filter:blur(15px); box-shadow:0 12px 35px #00201538;
}
.planner-jump svg { width:2.4rem; color:var(--lime); }
.planner-jump b { margin-left:1rem; font-size:1.35rem; font-weight:400; }
.planner-jump:hover { background:#0b3e31; }
.intro-media,.edit-feature img,.service-feature,.service-feature img { border-radius:1.3rem; }
#planner .section-top h2 { font-weight:570; letter-spacing:-.055em; }
.fields input,.fields select,.fields textarea { border-radius:.7rem; }
@media (max-width:800px){
  .hero .wrap { width:calc(100% - 2.8rem); }
  .hero-copy { padding:clamp(9.5rem,38vw,15.5rem) 0 1.8rem; }
  .hero::before { background:linear-gradient(0deg,#00231efc 2%,#022f28ec 39%,#032a2480 70%,transparent 98%); }
  .hero-media { height:72%; object-position:66% 60%; }
  .hero h1 { font-size:clamp(2.5rem,10.4vw,4rem); }
  .hero-copy p { font-size:.98rem; margin:1.2rem 0 1.4rem; }
  .hero-label { font-size:.62rem; margin-bottom:1rem; }
  .solar-map { width:80%; right:-16%; top:-15%; }
  .planner-jump { position:relative; bottom:auto; padding:.65rem 0 1.25rem; border:0; border-radius:0; box-shadow:none; border-top:1px solid #ffffff4a; background:transparent; backdrop-filter:none; font-size:.86rem; gap:.7rem; }
  .planner-jump svg { width:1.9rem; }
  .planner-jump b { margin-left:auto; }
  .hero-actions { gap:.85rem 1.3rem; }
}
.action { display:inline-flex; align-items:center; justify-content:center; gap:1.12rem; width:fit-content; padding:.85rem 1.25rem; background:var(--lime); color:#122f24; border:0; border-radius:2.2rem; text-decoration:none; font-weight:700; font-size:.91rem; line-height:1.25; }
.action::after,.inline::after { content:"↗"; font-size:1.12em; }
.action:hover { background:#ebfcb9; }
.action.dark { color:white; background:var(--deep); }
.action.dark:hover { background:#225343; }
.inline { width:fit-content; display:inline-flex; gap:.6rem; align-items:center; font-weight:660; font-size:.9rem; text-decoration-thickness:1px; text-underline-offset:.25rem; }
.hero-actions .inline { color:#f7faed; }
.section { padding-block:clamp(3.1rem,6vw,6.1rem); }
h2 { font-size:clamp(2rem,3.9vw,4rem); line-height:1.04; font-weight:540; letter-spacing:-.061em; }
h3 { font-size:clamp(1.22rem,2vw,1.66rem); font-weight:600; line-height:1.17; letter-spacing:-.041em; }
.lede { color:var(--mute); max-width:60ch; margin-top:1rem; font-size:1.05rem; }
.section-top { display:grid; grid-template-columns:minmax(0,1.1fr) minmax(12rem,.7fr); gap:1.4rem 3rem; align-items:end; margin-bottom:1.8rem; }
.section-top p { max-width:48ch; margin:0; color:var(--mute); }
.grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr)); gap:1.1rem; margin-top:1.7rem; }
.card { padding:1.35rem 1.35rem 1.5rem; border-top:3px solid #5e876b; background:#f0f3e7; }
.card p,.split p { max-width:62ch; color:var(--mute); margin-block:.75rem 1rem; }
.band { background:#e9eedf; border-block:1px solid var(--line); }
.split, .editorial-band { display:grid; grid-template-columns:.82fr 1.18fr; gap:clamp(1.5rem,6vw,7rem); align-items:start; }
.intro { background:#e6eedf; border-bottom:1px solid var(--line); }
.intro .wrap { display:grid; grid-template-columns:minmax(0,1fr) minmax(13rem,.64fr); gap:clamp(2rem,6vw,6rem); align-items:stretch; }
.intro-copy { align-self:center; padding-block:clamp(2.5rem,5vw,4.6rem); }
.crumb { display:flex; gap:.65rem; align-items:center; color:#476152; font-size:.75rem; letter-spacing:.03em; margin-bottom:1.1rem; }
.crumb a { text-underline-offset:.15rem; }
.intro h1 { font-size:clamp(2.65rem,5vw,5.45rem); line-height:.98; letter-spacing:-.067em; font-weight:530; max-width:17ch; }
.intro p { margin-top:1rem; max-width:52ch; color:#3e5649; }
.intro-media { width:100%; height:100%; min-height:15rem; max-height:25rem; object-fit:cover; }
.service-layout { display:grid; grid-template-columns:minmax(12rem,.7fr) minmax(0,1.7fr); border:1px solid #bdcbbf; background:#fbfcf5; }
.service-choices { padding:clamp(1rem,2vw,1.6rem); border-right:1px solid var(--line); }
.choice { width:100%; border:0; border-bottom:1px solid var(--line); border-radius:0; padding:.88rem .45rem; background:transparent; color:var(--ink); display:flex; align-items:center; justify-content:space-between; gap:.65rem; text-align:left; font-weight:650; }
.choice::after { content:"↗"; }
.choice:hover, .choice[aria-pressed="true"] { background:var(--deep); color:var(--lime); padding-inline:.8rem; }
.service-feature { display:grid; grid-template-columns:minmax(0,1fr) minmax(11rem,.7fr); }
.service-copy { padding:clamp(1.35rem,3vw,2.4rem); }
.service-copy h3 { font-size:clamp(1.6rem,2.8vw,2.65rem); }
.service-copy p { margin:.65rem 0 1rem; color:var(--mute); }
.service-copy ul,.article ul { padding-left:1.25rem; margin-block:.65rem 1.35rem; }
.service-copy li + li { margin-top:.25rem; }
.service-feature img { width:100%; height:100%; min-height:15.5rem; object-fit:cover; }
.planner-state { padding:.9rem 1.1rem; color:var(--mute); }
.planner-state .inline { background:none; border:0; color:var(--ink); text-decoration:underline; }
.edit-feature { position:relative; background:var(--deep); color:#f8faed; }
.edit-feature .wrap { display:grid; grid-template-columns:1fr 1.03fr; align-items:stretch; }
.edit-feature .story { padding:clamp(2rem,5vw,4.4rem) clamp(1.5rem,5vw,4.3rem) clamp(2rem,5vw,4.4rem) 0; align-self:center; }
.story .genre, .journal-card small { font-size:.75rem; font-weight:710; letter-spacing:.09em; text-transform:uppercase; }
.story .genre { color:#c4e693; margin-bottom:1rem; }
.story p { color:#d5e2d6; max-width:44ch; margin:.8rem 0 1.3rem; }
.edit-feature img { width:100%; height:100%; object-fit:cover; min-height:19rem; }
.article { width:min(100% - 2rem,48rem); margin-inline:auto; }
.article h2 { font-size:clamp(1.6rem,2.7vw,2.3rem); margin:2rem 0 .7rem; }
.article h2:first-child { margin-top:0; }
.article p { line-height:1.7; color:#355147; }
.article .inline { margin-top:1.5rem; }
.search-row { display:flex; flex-wrap:wrap; align-items:end; gap:.7rem 1.2rem; border-bottom:1px solid var(--line); padding-bottom:1rem; }
.search-row label { display:grid; gap:.3rem; min-width:min(100%,22rem); font-weight:610; font-size:.84rem; }
.search-row output { font-size:.85rem; color:var(--mute); }
.note-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1.25rem; margin-top:1.6rem; }
.journal-card { background:white; border:1px solid var(--line); }
.journal-card img { width:100%; aspect-ratio:2.3/1; object-fit:cover; }
.journal-card div { padding:1.15rem 1.3rem 1.5rem; }
.journal-card small { color:var(--accent); }
.journal-card h3 { margin:.45rem 0; }
.journal-card p { color:var(--mute); margin-bottom:.8rem; }
.role-list details { border-top:1px solid #9dab9b; padding:.88rem 0; }
.role-list details:last-child { border-bottom:1px solid #9dab9b; }
.role-list summary { font-weight:660; font-size:1.1rem; }
.role-list p { color:var(--mute); margin:.6rem 0; max-width:63ch; }
.form-panel { background:white; border:1px solid var(--line); padding:clamp(1.2rem,3.4vw,2.6rem); }
.form-panel button { margin-top:1.2rem; }
.reach { background:#bad7a9; color:#12362a; padding-block:clamp(2rem,4vw,3.2rem); }
.reach .wrap { display:flex; gap:1.2rem; flex-wrap:wrap; justify-content:space-between; align-items:center; }
.reach h2 { font-size:clamp(1.8rem,3.1vw,3.15rem); max-width:24ch; }
.foot { background:#112d29; color:#eef5df; }
.foot .wrap { display:flex; justify-content:space-between; flex-wrap:wrap; gap:1.2rem; align-items:center; padding-block:1.55rem; }
.foot-brand { font-size:1.18rem; letter-spacing:-.045em; font-weight:700; }
.foot-nav a { color:#deebd8; }
@media (max-width:920px) { .mast .wrap { flex-wrap:wrap; gap:.4rem 1rem; } .service-feature { grid-template-columns:1fr; } .service-feature img { height:9rem; min-height:0; order:-1; } }
@media (max-width:720px) { .section-top,.split,.editorial-band { grid-template-columns:1fr; } .intro .wrap { gap:1rem; grid-template-columns:1fr .55fr; } .intro-media { min-height:13rem; } .edit-feature .wrap { grid-template-columns:1fr .85fr; } .service-layout { grid-template-columns:1fr; } .service-choices { border-right:0; border-bottom:1px solid var(--line); display:flex; gap:.4rem; flex-wrap:wrap; } .choice { width:fit-content; padding:.44rem .66rem; border:1px solid var(--line); } .choice[aria-pressed="true"],.choice:hover { padding-inline:.66rem; } .service-feature { grid-template-columns:1fr minmax(8rem,.65fr); } .service-feature img { height:100%; min-height:12rem; order:initial; } }
@media (max-width:500px) { .nav { gap:.5rem .8rem; } .nav a { font-size:.78rem; } .nav .contact { padding:.32rem .65rem; } .hero-copy p { font-size:1rem; } .intro .wrap, .edit-feature .wrap, .note-grid { grid-template-columns:1fr; } .intro .wrap { gap:0; } .intro-media { min-height:0; max-height:10rem; } .service-feature { grid-template-columns:1fr; } .service-feature img { order:-1; min-height:0; height:9rem; } .edit-feature .story { padding:2.2rem 0 1.5rem; } .edit-feature img { min-height:0; height:13rem; margin-bottom:1.2rem; } }
`;
export const salesDesign = `
@font-face { font-family:"Baskervville"; src:url("/art/fonts/baskervville-400.woff2") format("woff2"); font-weight:400; font-style:normal; font-display:swap; }
@font-face { font-family:"Baskervville"; src:url("/art/fonts/baskervville-400-italic.woff2") format("woff2"); font-weight:400; font-style:italic; font-display:swap; }
:root { --ink:#2d261e; --paper:#f6f1e6; --line:#cfc4ae; --accent:#8a5037; --moss:#38462e; --chestnut:#462c21; }
body { color:var(--ink); background:var(--paper); font:16px/1.55 "DM Sans","Segoe UI",system-ui,sans-serif; }
h1,h2,h3,.wordmark,.price,.hero-price { font-family:"Baskervville",Georgia,serif; font-weight:450; }
h1,h2,h3 { font-kerning:normal; }
h1 { font-size:clamp(3.3rem,6.5vw,6.5rem); line-height:.94; letter-spacing:-.063em; max-width:12ch; }
h2 { font-size:clamp(2.25rem,4.3vw,4.5rem); line-height:1; letter-spacing:-.057em; }
h3 { font-size:clamp(1.48rem,2.2vw,2.12rem); letter-spacing:-.042em; line-height:1.14; }
.wrap { width:min(100% - clamp(2rem,8vw,8rem),74rem); }
.mast { background:#fbf7ed; border-bottom:1px solid var(--line); }
.mast .wrap,.foot .wrap { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:.6rem 1.5rem; padding-block:.82rem; }
.wordmark { display:inline-block; color:inherit; text-decoration:none; font-size:clamp(1.8rem,2.6vw,2.45rem); letter-spacing:-.09em; font-style:italic; line-height:1.1; }
.mast nav,.foot nav { display:flex; gap:.7rem 1.5rem; align-items:center; flex-wrap:wrap; }
.mast nav a,.foot nav a { font-weight:540; font-size:.84rem; text-decoration:none; }
.mast nav a:hover,.foot nav a:hover { text-decoration:underline; }
.button,.mast nav .buy { display:inline-flex; width:fit-content; justify-content:center; align-items:center; gap:.85rem; background:var(--chestnut); color:#fff8e9; border:1px solid var(--chestnut); border-radius:.18rem; font:620 .9rem/1.2 "DM Sans","Segoe UI",sans-serif; text-decoration:none; padding:.88rem 1.15rem; }
.button:hover,.mast nav .buy:hover { background:#593b29; text-decoration:none; }
.mast nav .buy { padding:.55rem .8rem; font-size:.83rem; }
.product-hero {
  position:relative; isolation:isolate; overflow:hidden; background:#f6efdf;
  background-image:radial-gradient(#b8a37d66 .8px, transparent .95px);
  background-size:17px 17px; padding:clamp(4rem,7vw,7rem) 0 clamp(3rem,5vw,5.8rem);
  border-bottom:1px solid var(--line);
}
.product-hero::before { content:""; background:radial-gradient(ellipse at center,#fcf7ea 20%,#fcf7eac7 56%,transparent 80%); position:absolute; inset:0; z-index:-1; }
.hero-words {
  display:grid; justify-items:center; text-align:center; gap:1.15rem;
  width:min(52%,55rem); margin:auto; position:relative; z-index:1;
}
.product-name { display:flex; align-items:center; gap:.85rem; font-size:.74rem; letter-spacing:.2em; text-transform:uppercase; font-weight:700; color:#8c4027; }
.product-name::before,.product-name::after { content:""; width:2.6rem; height:1px; background:#b36246; }
.hero-words h1 { font-size:clamp(3.2rem,5.65vw,6.55rem); max-width:16ch; text-wrap:balance; line-height:1.025; }
.hero-words h1 em { display:block; font-weight:400; color:#9b4427; }
.hero-words .summary { max-width:36ch; line-height:1.65; color:#574939; font-size:clamp(.98rem,1.3vw,1.14rem); }
.offerline { display:flex; gap:.8rem 1.3rem; align-items:center; flex-wrap:wrap; justify-content:center; margin-top:.55rem; }
.hero-price { font-size:1.52rem; letter-spacing:-.045em; }
.button,.mast nav .buy { border-radius:3rem; }
.offerline .button { padding:.95rem 1.4rem; background:#83391e; border-color:#83391e; }
.offerline .button:hover { background:#592817; }
.cover-gallery { position:absolute; inset:0; width:100%; max-width:1730px; pointer-events:none; }
.cover-gallery figure {
  margin:0; position:absolute; width:29%; height:79%; padding:clamp(7px,1vw,16px);
  background:#fffdf7; box-shadow:0 18px 42px #47271026, 0 2px 5px #3a200f1c;
}
.cover-gallery img { height:100%; width:100%; object-fit:cover; }
.hero-photo { left:-5%; top:11%; transform:rotate(-9deg); }
.hero-photo img { object-position:63% center; }
.hero-detail { right:-6%; top:16%; transform:rotate(11deg); }
.hero-detail img { object-position:62% center; }
.hero-detail::after { content:""; position:absolute; top:-6%; left:28%; width:6%; height:22%; min-width:11px; border:3px solid #b97739; border-bottom-color:#edb378; border-radius:2rem; box-shadow:1px 2px 2px #4420056b; }
.hero-detail::before { content:""; position:absolute; top:1%; left:30%; width:2%; height:12%; border:2px solid #bb7a3f; border-radius:2rem; }
.book-spec { display:flex; justify-content:center; align-items:center; gap:1.1rem; color:#715844; font-weight:650; letter-spacing:.1em; font-size:.72rem; text-transform:uppercase; margin-top:2.25rem; }
.book-spec span+span { padding-left:1.1rem; border-left:1px solid #b99f78; }
.inside-photo img,.order-form,.preview-panel,.page-sample { border-radius:12px; }
.features .feature h3 { color:#79391d; }
.specs { background:#3d3325; }
@media(max-width:800px) {
  .product-hero { padding:2.6rem 0 1.9rem; }
  .hero-words { width:calc(100% - 2.25rem); gap:.9rem; }
  .hero-words h1 { font-size:clamp(2.35rem,10.7vw,4.4rem); max-width:17ch; }
  .hero-words .summary { font-size:.94rem; }
  .offerline { gap:.7rem .95rem; }
  .hero-price { font-size:1.32rem; }
  .offerline .button { padding:.85rem 1rem; font-size:.85rem; }
  .cover-gallery { position:relative; margin:2.2rem auto 0; width:96%; height:clamp(13rem,55vw,18rem); }
  .cover-gallery figure { padding:.46rem; }
  .cover-gallery .hero-photo { width:65%; left:1%; top:1%; height:95%; z-index:1; transform:rotate(-5deg); }
  .cover-gallery .hero-detail { width:42%; right:1%; top:9%; transform:rotate(8deg); }
  .book-spec { font-size:.66rem; gap:.75rem; margin-top:1.6rem; }
  .book-spec span+span { padding-left:.75rem; }
}
.section { padding-block:clamp(3.25rem,6.4vw,5.9rem); scroll-margin-top:1rem; }
.material-intro { display:flex; flex-wrap:wrap; align-items:end; justify-content:space-between; gap:1.25rem; margin-bottom:1.6rem; }
.material-intro h2 { max-width:17ch; }
.material-intro a { font-size:.89rem; font-weight:630; }
.material-layout { display:grid; grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr); gap:clamp(1.5rem,4.8vw,4.8rem); align-items:center; }
.inside-photo { margin:0; }
.inside-photo img { width:100%; aspect-ratio:1.45; object-fit:cover; }
.inside-photo figcaption { font-size:.78rem; color:#675c4a; margin-top:.4rem; }
.features { border-top:1px solid var(--line); }
.feature { padding:.85rem 0 1rem; border-bottom:1px solid var(--line); }
.feature p { color:#514b3f; margin-top:.45rem; font-size:.93rem; }
.specs { background:#4b3a29; color:#f8f0dc; }
.specs .wrap,.reserve-layout,.questions { display:grid; grid-template-columns:minmax(0,.83fr) minmax(0,1.17fr); align-items:start; gap:clamp(1.4rem,7vw,6rem); }
.specs h2 { max-width:10ch; }
.specs table { width:100%; border-collapse:collapse; font-size:.94rem; }
.specs tr { border-bottom:1px solid #73614b; }
.specs td,.specs th { text-align:start; vertical-align:top; padding:.54rem .25rem; }
.specs th { width:34%; font-weight:610; padding-right:1rem; color:#ddceb6; }
.order-lead { margin-bottom:1.1rem; max-width:47rem; }
.order-lead p { color:#574e42; max-width:49ch; margin-top:.7rem; }
.preview-panel { background:#e8dec7; border:1px solid #c9bfa7; padding:clamp(1rem,2.8vw,2rem); }
.preview-panel h3 { margin-bottom:.7rem; }
.page-sample { background:#faf5e7; border-left:5px solid #aca38b; box-shadow:3px 6px 14px #4c3d251c; padding:1.05rem; display:flex; flex-direction:column; min-height:13rem; }
.sample-initials { align-self:end; color:#6b563b; min-height:1.5em; font:italic 1.28rem Georgia,serif; }
.sample-writing { margin-top:.25rem; min-height:8rem; flex:1; align-self:stretch; width:100%; resize:vertical; font:1rem/1.65 Georgia,serif; border:0; border-radius:0; padding:.2rem .45rem; background-color:transparent; }
.page-sample[data-pattern="dots"] .sample-writing { background-image:radial-gradient(#b4ab93 .8px,transparent .9px); background-size:12px 12px; }
.page-sample[data-pattern="ruled"] .sample-writing { background-image:repeating-linear-gradient(transparent,transparent 25px,#c2bba5 25px,#c2bba5 26px); }
.preview-caption { color:#5b513e; font-size:.83rem; margin-top:.75rem; }
.order-form { border:1px solid var(--line); border-top:3px solid var(--chestnut); background:#fffcf2; padding:clamp(1.15rem,3.2vw,2.4rem); }
.order-form .fields { margin-top:1.05rem; }
.option-line { display:flex; align-items:center; flex-wrap:wrap; justify-content:space-between; gap:.5rem .9rem; padding-block:.75rem; border-block:1px solid var(--line); }
.option-line label { display:inline-flex; align-items:center; gap:.55rem; }
.option-line input { width:auto; accent-color:var(--moss); }
.option-line small { color:#5a4c3b; }
.form-summary { display:flex; justify-content:space-between; align-items:baseline; gap:.6rem; margin-top:1.1rem; border-top:1px solid var(--line); padding-top:.75rem; font-size:.93rem; }
.form-summary output { font:500 1.75rem Georgia,serif; }
.order-actions { margin-top:.8rem; display:flex; flex-wrap:wrap; align-items:center; gap:.75rem; }
.order-actions .pay-chip { background:transparent; color:var(--ink,#332d24); border:1px solid currentColor; }
.order-actions button:disabled { opacity:.55; cursor:default; }
.order-note,.edition-description,.catalog-state { font-size:.84rem; color:#655b4e; margin:.55rem 0 0; }
.catalog-state button { border:0; font:inherit; color:inherit; text-decoration:underline; background:none; }
.faq { border-top:1px solid var(--line); }
details { padding:.8rem 0; border-bottom:1px solid var(--line); }
summary { font-weight:620; }
details p { color:#554d42; padding:.6rem 0 .15rem; max-width:57ch; }
.foot { background:var(--chestnut); color:#fff6e0; }
.foot .wrap { padding-block:1.5rem; }
@media(max-width:760px){ .material-layout,.specs .wrap,.reserve-layout,.questions { grid-template-columns:1fr; } .preview-panel { max-width:none; } .page-sample { min-height:9rem; } .sample-writing { min-height:6rem; } }
@media(max-width:550px){ .mast nav { gap:.48rem .75rem; } .mast nav a,.mast nav .buy { font-size:.8rem; } }
`;
