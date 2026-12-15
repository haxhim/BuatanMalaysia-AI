import { channels, makeId, MAX_BYTES, readBooks, validRow } from "./model.js";
import { fields, schedule, tools } from "./questions.js";

export const sourceLimit = 5;

function publicLink(url) {
  if (typeof url !== "string" || url.length > 600) return false;
  try {
    const link = new URL(url);
    return ["https:", "http:"].includes(link.protocol) && !link.username && !link.password;
  } catch {
    return false;
  }
}

// Several PriceCatcher records share a catalogue URL.
export const sourceKey = ({ url, title, snippet }) => JSON.stringify([url, title, snippet]);

export function cleanSources(rows) {
  const entries = [];
  if (!Array.isArray(rows)) return entries;
  for (const row of rows) {
    if (!publicLink(row?.url)) continue;
    const link = new URL(row.url);
    link.hash = "";
    const url = link.href;
    if (url.length > 600) continue;
    const title = typeof row.title === "string" ? row.title.trim().slice(0, 180) : "";
    const snippet = typeof row.snippet === "string" ? row.snippet.trim().slice(0, 600) : "";
    const source = { title: title || link.hostname, url, snippet };
    if (!entries.some((item) => sourceKey(item) === sourceKey(source))) entries.push(source);
    if (entries.length >= 10) break;
  }
  return entries;
}

function validProject(item) {
  const { id, answers, sources, results } = item || {};
  return typeof id === "string" && id.trim() && id.length <= 64
    && answers && typeof answers.name === "string" && answers.name.trim()
    && Object.entries(fields).every(([key, field]) => typeof answers[key] === "string"
      && answers[key].length <= (field.max || 600) && (!field.options || field.options.includes(answers[key])))
    && Array.isArray(sources) && sources.length <= sourceLimit && sources.every((source) =>
      publicLink(source?.url) && typeof source.title === "string" && source.title.length <= 180
      && typeof source.snippet === "string" && source.snippet.length <= 600)
    && results && typeof results === "object" && !Array.isArray(results)
    && Object.entries(results).every(([key, text]) => Object.hasOwn(tools, key) && typeof text === "string");
}

export function readProjects(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const projects = value.productProjects === undefined ? [] : value.productProjects;
  if (!Array.isArray(projects) || !projects.every(validProject) ||
      new Set(projects.map((project) => project.id)).size !== projects.length) return null;
  return projects;
}

export function productChange(value, project, remove = false) {
  const projects = readProjects(value);
  if (!projects || !validProject(project)) return null;
  const index = projects.findIndex((entry) => entry.id === project.id);
  if (remove && index < 0) return null;
  const updated = projects.slice();
  if (remove) updated.splice(index, 1);
  else if (index < 0) updated.unshift(project);
  else updated[index] = project;
  return { ...value, productProjects: updated };
}

export function checkPanel(next) {
  if (!next || readBooks(next).damaged || !readProjects(next)) return "Some records are invalid. Editing is paused to protect your data.";
  return new TextEncoder().encode(JSON.stringify(next)).byteLength > MAX_BYTES
    ? "This would exceed 95 KiB. Shorten your answers or remove a result. Your records are unchanged." : "";
}

// Any unstructured provider response stays visible as text for manual editing.
export function readCaptions(text) {
  try {
    const data = JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
    if (Array.isArray(data) && data.length === 3 && data.every((row) =>
      typeof row?.title === "string" && row.title.trim() && row.title.length <= 80
      && typeof row.caption === "string" && row.caption.trim() && row.caption.length <= 1500)) {
      return data.map(({ title, caption }) => ({ title: title.trim(), caption: caption.trim() }));
    }
  } catch { /* Free-form text can still be copied. */ }
  return null;
}

export function planPosts(answers, t, captions = null) {
  const { name, brand, offer, audience, difference, price, theme, cta, time, channel } = answers;
  const titles = ["Introduction", "Customer question", "Invitation"];
  const notes = [
    [brand, name, theme, offer],
    [t("Who is {product} for?").replace("{product}", () => name), audience, difference || offer],
    [name, price, cta || t("Message us for more details.")],
  ];
  return schedule(answers).map((date, i) => ({
    id: makeId(), date, time, channel, status: "draft",
    title: captions ? captions[i].title : (t(titles[i]) + " · " + name).slice(0, 80),
    caption: captions ? captions[i].caption : notes[i].map((v) => v.trim()).filter(Boolean).join("\n\n").slice(0, 1500),
  }));
}

export function addDrafts(value, posts) {
  if (!posts.length || !posts.every((row) => row.status === "draft" && channels.posts.includes(row.channel) && validRow("posts", row)))
    return { error: "Check each post title, caption, date and time." };
  const { books, damaged } = readBooks(value);
  if (damaged) return { error: "Some records are invalid. Editing is paused to protect your data." };
  const all = [...books.posts];
  for (const post of posts) {
    if (all.some((row) => row.id === post.id || (row.date === post.date && row.time === post.time
      && row.channel === post.channel && row.caption.trim() === post.caption.trim())))
      return { error: "This caption is already scheduled for that channel and time." };
    all.push(post);
  }
  return { next: { ...value, posts: all } };
}
