export const memberTerms = {
  guide: ["Workshop guide", "Panduan bengkel"],
  minute: ["min read", "min bacaan"],
  oneGuide: ["guide", "panduan"],
  guideCount: ["guides", "panduan"],
  guideMissing: [
    "This guide is unavailable. Choose another in the library.",
    "Panduan ini tidak tersedia. Pilih panduan lain dalam pustaka.",
  ],
  saveGuide: ["Save guide", "Simpan panduan"],
  savedGuide: ["Saved", "Disimpan"],
  completeGuide: ["Mark as read", "Tandakan sudah dibaca"],
  completedGuide: ["Marked as read", "Ditanda sudah dibaca"],
  readGuide: ["Read guide", "Baca panduan"],
  resume: ["Continue reading", "Sambung membaca"],
  firstGuide: ["From the library", "Daripada pustaka"],
  emptySaved: [
    "Your shelf is empty. Save a guide from the library to return to it here.",
    "Rak anda masih kosong. Simpan panduan daripada pustaka untuk dibaca di sini.",
  ],
  emptyRead: [
    "Guides you mark as read will appear here.",
    "Panduan yang anda tandakan sudah dibaca akan dipaparkan di sini.",
  ],
  clayAlt: [
    "A potter shapes a vessel at the wheel.",
    "Pembuat tembikar membentuk bekas pada roda putar.",
  ],
  batikAlt: [
    "A batik maker draws a wax motif across indigo cloth.",
    "Pembuat batik melukis corak lilin pada kain indigo.",
  ],
  critiqueAlt: [
    "Three makers discuss a prototype at the workbench.",
    "Tiga pengkarya membincangkan prototaip di meja kerja.",
  ],
};

export const memberClient = String.raw`
const markerCollection = "ruang-reka-library";
const memberPhotos = {
  clay: ["/art/member-shop/clay.webp", copy.clayAlt],
  batik: ["/art/member-shop/batik.webp", copy.batikAlt],
  critique: ["/art/member-shop/critique.webp", copy.critiqueAlt],
};
let guides = [],
  marks = [];
function guidePhoto(guide, decorative = true) {
  const custom = importedPhoto(guide.photo);
  const [src, alt] = custom
    ? [custom, guide.title]
    : Object.hasOwn(memberPhotos, guide.photo)
      ? memberPhotos[guide.photo]
      : memberPhotos.clay;
  const img = element("img");
  img.src = src;
  img.alt = decorative ? "" : alt;
  img.loading = "lazy";
  return img;
}
function guideMeta(guide) {
  const minutes = Math.max(1, Math.ceil(guide.body.trim().split(/\s+/).length / 180));
  return (guide.topic || copy.guide) + " · " + minutes + " " + copy.minute;
}
function markerId(kind, guide) {
  if (kind === "recent") return "reading-recent-" + user.id;
  let hash = 14695981039346656037n;
  for (const byte of new TextEncoder().encode(guide)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 1099511628211n);
  }
  return kind + "-" + user.id + "-" + hash.toString(36);
}
function findMarker(kind, guide) {
  return marks.find(
    (record) => record.data?.kind === kind && (kind === "recent" || record.data.guide === guide),
  );
}
async function saveMarker(kind, guide) {
  const id = findMarker(kind, guide)?.id || markerId(kind, guide);
  const data = { kind, guide };
  await request("records.save", { collection: markerCollection, id, data });
  marks = [...marks.filter((record) => record.id !== id), { id, data }];
}
function markerButton(kind, guide, after) {
  const button = element("button", null, "marker-button");
  button.type = "button";
  function refresh() {
    const on = Boolean(findMarker(kind, guide.id));
    button.setAttribute("aria-pressed", String(on));
    button.textContent =
      kind === "saved"
        ? on
          ? copy.savedGuide
          : copy.saveGuide
        : on
          ? copy.completedGuide
          : copy.completeGuide;
    button.setAttribute("aria-label", button.textContent + " · " + guide.title);
  }
  refresh();
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const previous = findMarker(kind, guide.id);
      if (previous) {
        await request("records.remove", { collection: markerCollection, id: previous.id });
        marks = marks.filter((record) => record.id !== previous.id);
      } else await saveMarker(kind, guide.id);
      refresh();
      if (after) after();
    } catch (error) {
      announce(issue(error), true);
    } finally {
      button.disabled = false;
    }
  });
  return button;
}
function readLink(item, label, style = "arrow-link") {
  const link = element("a", label, style);
  link.href = pageUrl("guide", { id: item.id });
  return link;
}
function guideCard(item, after) {
  const card = element("article", null, "resource-card");
  const details = element("details", null, "resource");
  const summary = element("summary");
  const title = element("div");
  title.append(element("span", guideMeta(item), "resource-meta"), element("strong", item.title));
  summary.append(guidePhoto(item), title);
  const preview = item.body.split(/\n\s*\n/)[0] || item.summary || "";
  details.append(summary, element("p", preview));
  const actions = element("div", null, "marker-actions");
  actions.append(readLink(item, copy.readGuide), markerButton("saved", item, after));
  card.append(details, actions);
  return card;
}
function readingList() {
  const list = byId("resource-list"),
    search = byId("resource-search"),
    topic = byId("resource-topic");
  let kind = "saved";
  if (topic)
    for (const name of [...new Set(guides.map((item) => item.topic).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, locale),
    )) {
      const option = element("option", name);
      option.value = name;
      topic.append(option);
    }
  const switches = [...document.querySelectorAll("[data-shelf-kind]")];
  function draw() {
    const term = search?.value.trim().toLocaleLowerCase(locale) || "";
    const result = guides.filter((item) => {
      if (page === "shelf" && !findMarker(kind, item.id)) return false;
      return (
        (!topic?.value || topic.value === item.topic) &&
        [item.title, item.topic, item.summary, item.body]
          .join(" ")
          .toLocaleLowerCase(locale)
          .includes(term)
      );
    });
    list.replaceChildren(
      ...result.map((item) =>
        guideCard(
          item,
          page === "shelf"
            ? () => {
                if (kind === "saved") {
                  draw();
                  switches.find((button) => button.dataset.shelfKind === kind)?.focus();
                }
              }
            : null,
        ),
      ),
    );
    byId("resource-count").textContent = result.length
      ? result.length + " " + (result.length === 1 ? copy.oneGuide : copy.guideCount)
      : "";
    if (!result.length)
      list.append(
        element(
          "p",
          page === "shelf"
            ? kind === "saved"
              ? copy.emptySaved
              : copy.emptyRead
            : guides.length
              ? copy.noMatches
              : copy.noResources,
          "empty-note",
        ),
      );
  }
  for (const button of switches)
    button.addEventListener("click", () => {
      kind = button.dataset.shelfKind;
      for (const other of switches) other.setAttribute("aria-pressed", String(other === button));
      draw();
    });
  search?.addEventListener("input", draw);
  topic?.addEventListener("change", draw);
  draw();
}
function dashboard() {
  byId("guides-count").textContent = String(guides.length);
  byId("saved-count").textContent = String(
    guides.filter((item) => findMarker("saved", item.id)).length,
  );
  byId("read-count").textContent = String(
    guides.filter((item) => findMarker("completed", item.id)).length,
  );
  const last = findMarker("recent")?.data.guide;
  const latest = guides.find((item) => item.id === last);
  const item = latest || guides[0];
  const feature = byId("dash-feature");
  if (!item) {
    feature.append(element("p", copy.noResources));
    return;
  }
  const card = element("article", null, "featured-guide"),
    panel = element("div", null, "feature-copy");
  panel.append(
    element("p", latest ? copy.resume : copy.firstGuide, "eyeline"),
    element("h2", item.title),
    element("p", item.summary || guideMeta(item)),
    readLink(item, copy.readGuide),
  );
  card.append(guidePhoto(item), panel);
  feature.replaceChildren(card);
}
async function articlePage() {
  const article = byId("article"),
    item = guides.find((guide) => guide.id === query.get("id"));
  if (!item) {
    article.replaceChildren(element("h1", copy.guide), element("p", copy.guideMissing));
    return;
  }
  const sheet = element("article", null, "read-sheet"),
    main = element("div"),
    body = element("div", null, "article-text"),
    actions = element("div", null, "actions");
  for (const paragraph of item.body.split(/\n\s*\n/).filter(Boolean))
    body.append(element("p", paragraph));
  actions.append(markerButton("saved", item), markerButton("completed", item));
  main.append(element("p", guideMeta(item), "eyeline"), element("h1", item.title), actions, body);
  const figure = element("figure");
  figure.append(guidePhoto(item, false));
  sheet.append(main, figure);
  article.replaceChildren(sheet);
  document.title = item.title + " · Ruang Reka";
  try {
    await saveMarker("recent", item.id);
  } catch (error) {
    announce(issue(error), true);
  }
}
function displayMember() {
  for (const node of document.querySelectorAll("[data-member-name]")) node.textContent = user.name;
  for (const node of document.querySelectorAll("[data-member-email]"))
    node.textContent = user.email;
}
async function renderPage() {
  if (page === "home" || page === "plans") return;
  const area = byId("member-area");
  displayMember();
  if (page === "profile") {
    const form = byId("profile-form");
    form.elements.name.value = user.name;
    enableForm(form, "profile", async (values) => {
      user = (await request("profile", { name: values.name.trim() })).user;
      form.elements.name.value = user.name;
      displayMember();
      announce(copy.profileSaved, false, form);
    });
  } else {
    const [content, progress] = await Promise.all([
      request("members.content"),
      request("records.list", { collection: markerCollection }),
    ]);
    guides = content.resources;
    marks = progress.records;
    if (page === "dashboard") dashboard();
    else if (page === "guide") await articlePage();
    else readingList();
  }
  area.hidden = false;
  byId("member-loading").hidden = true;
}
`;
