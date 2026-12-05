import { parse, parseFragment } from "parse5";
import postcss from "postcss";
import valueParser from "postcss-value-parser";
import { isArtworkPath } from "../public/app-files.js";
import { validProjectPath, assetType } from "./project-paths.js";

const origin = "https://draft.invalid/";
const excluded = new Set(
  "script style noscript template textarea iframe object embed svg math head title meta link base".split(
    " ",
  ),
);
const structural = new Set(
  "section article aside figure li details fieldset".split(" "),
);
const selectableParents = new Set(
  "h1 h2 h3 h4 h5 h6 p button a label figcaption summary dt dd li legend blockquote th td".split(
    " ",
  ),
);
const dataOf = new WeakMap();
const sourceError = () => {
  throw Error("The source changed. Select the element again.");
};
const cleanText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const encodedAttr = (value, quote) =>
  cleanText(value).replaceAll(quote, quote === "'" ? "&#39;" : "&quot;");
const attrValue = (node, name) =>
  node.attrs?.find((item) => item.name === name)?.value;
function localPath(from, ref) {
  if (
    typeof ref !== "string" ||
    ref.includes("\\") ||
    /^(?:\/\/|[a-z][\w+.-]*:)/i.test(ref)
  )
    return null;
  try {
    const url = new URL(ref, new URL(from, origin));
    return url.origin === new URL(origin).origin
      ? decodeURIComponent(url.pathname.slice(1))
      : null;
  } catch {
    return null;
  }
}
function projectImage(files, from, value) {
  if (typeof value !== "string" || !value || /[?#\u0000-\u001f]/.test(value))
    throw Error("Choose a project image.");
  if (isArtworkPath(value) && value.endsWith(".webp")) return value;
  const path = Object.hasOwn(files, value) ? value : localPath(from, value);
  if (
    !path ||
    !validProjectPath(path) ||
    !Object.hasOwn(files, path) ||
    !assetType(path).startsWith("image/")
  )
    throw Error("Choose a project image.");
  return "/" + path;
}
function relativeImage(files, from, value) {
  const chosen = projectImage(files, from, value);
  if (isArtworkPath(chosen)) return chosen;
  const left = from.split("/").slice(0, -1),
    right = chosen.slice(1).split("/");
  while (left.length && right.length && left[0] === right[0]) {
    left.shift();
    right.shift();
  }
  return [...left.map(() => ".."), ...right.map(encodeURIComponent)].join("/");
}
function attrRange(source, node, name) {
  const loc = node.sourceCodeLocation.attrs?.[name];
  if (!loc) return null;
  const raw = source.slice(loc.startOffset, loc.endOffset);
  const match = /^[^\s=/>]+\s*=\s*(["']?)/.exec(raw);
  if (!match) return { start: loc.startOffset, end: loc.endOffset, full: true };
  return {
    start: loc.startOffset + match[0].length,
    end: loc.endOffset - (match[1] ? 1 : 0),
    quote: match[1],
  };
}
function tagInsert(source, node) {
  const end = node.sourceCodeLocation.startTag.endOffset;
  return source[end - 2] === "/" ? end - 2 : end - 1;
}
// Translate CSS value offsets in an HTML style attribute back to its literal source, including entities.
function attrOffsets(raw, decoded) {
  if (raw === decoded) return (offset) => offset;
  let i = 0,
    value = "";
  const offsets = [0];
  while (i < raw.length) {
    const token = /^&(?:#(?:x[\da-f]+|\d+);?|[a-z][\da-z]*;?)/i.exec(
      raw.slice(i),
    )?.[0];
    let next, length;
    if (token) {
      next = parseFragment('<i x="' + token + '"></i>').childNodes[0].attrs[0]
        .value;
      length = token.length;
    } else if (raw.startsWith("\r\n", i)) {
      next = "\n";
      length = 2;
    } else {
      next = raw[i] === "\r" ? "\n" : raw[i];
      length = 1;
    }
    value += next;
    i += length;
    for (let n = 1; n <= next.length; n++)
      offsets.push(n === next.length ? i : i - length);
  }
  return value === decoded ? (offset) => offsets[offset] : null;
}
function walk(root, visit) {
  if (visit(root) === false) return;
  for (const child of root.childNodes || []) walk(child, visit);
}
function rangeApply(source, edits) {
  const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
  let boundary = source.length;
  const parts = [];
  for (const edit of sorted) {
    if (edit.start < 0 || edit.end > boundary || edit.start > edit.end)
      sourceError();
    parts.push(source.slice(edit.end, boundary), edit.value);
    boundary = edit.start;
  }
  parts.push(source.slice(0, boundary));
  return parts.reverse().join("");
}
function pickAttrName(html) {
  let name = "data-bm-visual-ref";
  while (html.toLowerCase().includes(name)) name += "x";
  return name;
}
function rawTextPreview(value) {
  return value.replace(/\s+/g, " ").trim().slice(0, 64);
}
function cssTargets(selector) {
  const m = /(::?before|::?after)\s*$/i.exec(selector);
  return {
    selector: (m ? selector.slice(0, m.index) : selector).trim() || "*",
    pseudo: m ? "::" + m[1].replace(/^:+/, "").toLowerCase() : "",
  };
}
function srcsetUrls(set, value) {
  // An uploaded replacement has one source image. Retain each candidate's density/width descriptor.
  let index = 0,
    out = "";
  while (index < set.length) {
    const space = /^[,\t\n\f\r ]*/.exec(set.slice(index))[0];
    out += space;
    index += space.length;
    if (index === set.length) break;
    let end = index;
    while (end < set.length && !/[\t\n\f\r ]/.test(set[end])) end++;
    let urlEnd = end;
    while (urlEnd > index && set[urlEnd - 1] === ",") urlEnd--;
    out += value + set.slice(urlEnd, end);
    index = end;
    if (urlEnd !== end) continue;
    while (index < set.length && set[index] !== ",") out += set[index++];
  }
  return out || value;
}
function cssUrl(value) {
  return 'url("' + value.replaceAll("\\", "\\\\").replaceAll('"', '\\"') + '")';
}

export function createVisualModel(files, page = "index.html") {
  const html = files[page];
  if (typeof html !== "string" || !page.endsWith(".html"))
    throw Error("Choose an HTML page.");
  const document = parse(html, { sourceCodeLocationInfo: true });
  const attribute = pickAttrName(html);
  const elements = new Map(),
    texts = new Map(),
    images = new Map(),
    sources = new Map([[page, html]]);
  const groups = new Map(),
    byParent = new Map(),
    annotations = [];
  const body = document.childNodes
    .find((n) => n.tagName === "html")
    ?.childNodes.find((n) => n.tagName === "body");
  const rawIds = new WeakMap();
  function read(node, parent = null) {
    if (node.nodeName === "#text" && parent && node.sourceCodeLocation) {
      const loc = node.sourceCodeLocation,
        raw = html.slice(loc.startOffset, loc.endOffset);
      const leading = raw.match(/^[\t\n\f\r ]*/)[0],
        trailing = raw.match(/[\t\n\f\r ]*$/)[0];
      const text = node.value.replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, "");
      if (!text) return;
      const id = "t" + texts.size;
      const entry = {
        id,
        text,
        owner: parent.id,
        index: node.parentNode.childNodes
          .filter((c) => c.nodeName === "#text")
          .indexOf(node),
        leading: node.value.match(/^[\t\n\f\r ]*/)[0],
        trailing: node.value.match(/[\t\n\f\r ]*$/)[0],
        start: loc.startOffset + leading.length,
        end: loc.endOffset - trailing.length,
      };
      texts.set(id, entry);
      parent.directText.push(id);
      return;
    }
    if (excluded.has(node.tagName)) return;
    let current = parent;
    if (node.tagName && node.sourceCodeLocation?.startTag) {
      const nodeId = "e" + elements.size,
        tag = node.tagName;
      current = {
        id: nodeId,
        tag,
        node,
        parent: parent?.id || null,
        children: [],
        directText: [],
        start: node.sourceCodeLocation.startOffset,
        end: node.sourceCodeLocation.endOffset,
      };
      elements.set(nodeId, current);
      rawIds.set(node, nodeId);
      parent?.children.push(nodeId);
      const list = byParent.get(current.parent) || [];
      list.push(current);
      byParent.set(current.parent, list);
      const at = tagInsert(html, node);
      annotations.push({
        start: at,
        end: at,
        value: " " + attribute + '="' + nodeId + '"',
      });
    }
    for (const child of node.childNodes || []) read(child, current);
  }
  if (body) read(body);
  function descendants(el) {
    const list = [];
    function visit(n) {
      list.push(n);
      for (const child of n.children) visit(elements.get(child));
    }
    visit(el);
    return list;
  }
  for (const el of elements.values()) {
    const own = attrValue(el.node, "aria-label") || attrValue(el.node, "alt");
    const getSample = el.directText.length
      ? texts.get(el.directText[0]).text
      : "";
    const hint = rawTextPreview(own || getSample);
    el.label =
      el.tag +
      (attrValue(el.node, "id") ? " #" + attrValue(el.node, "id") : "") +
      (hint ? " · " + hint : "");
    if (el.tag !== "img") continue;
    const picture =
      el.node.parentNode?.tagName === "picture" ? el.node.parentNode : null;
    const sourceNodes = picture
      ? picture.childNodes.filter(
          (n) => n.tagName === "source" && rawIds.has(n),
        )
      : [];
    const id = "i" + images.size;
    images.set(id, {
      id,
      kind: "image",
      src: attrValue(el.node, "src") || "",
      alt: attrValue(el.node, "alt") || "",
      sourceFile: page,
      owner: el.id,
      sourceIds: sourceNodes.map((n) => rawIds.get(n)),
    });
  }
  function scanCSS(
    css,
    context,
    offset,
    translate = (x) => x,
    inlineOwner = null,
    quote = null,
  ) {
    let root;
    try {
      root = postcss.parse(css);
    } catch {
      return;
    }
    root.walkDecls(/^background(?:-image)?$/i, (decl) => {
      const selectors =
        decl.parent.type === "rule"
          ? decl.parent.selectors.map(cssTargets)
          : [];
      if (!inlineOwner && !selectors.length) return;
      const conditions = [];
      for (let p = decl.parent; p; p = p.parent)
        if (p.type === "atrule" && /^(media|supports)$/i.test(p.name))
          conditions.push({ kind: p.name.toLowerCase(), query: p.params });
      const start =
        decl.source.start.offset + decl.prop.length + decl.raws.between.length;
      const end = decl.source.end.offset;
      const value = css.slice(start, end);
      let index = 0;
      valueParser(value).walk((token) => {
        if (token.type !== "function" || token.value.toLowerCase() !== "url")
          return;
        const src =
          token.nodes.length === 1 &&
          ["word", "string"].includes(token.nodes[0].type)
            ? token.nodes[0].value
            : valueParser.stringify(token.nodes).trim();
        const id = "i" + images.size,
          left = translate(start + token.sourceIndex),
          right = translate(start + token.sourceEndIndex);
        if (left == null || right == null) return false;
        images.set(id, {
          id,
          kind: "background",
          src,
          alt: "",
          sourceFile: context,
          owner: inlineOwner,
          selectors,
          conditions,
          index: index++,
          start: offset + left,
          end: offset + right,
          quote,
        });
        return false;
      });
    });
  }
  walk(document, (node) => {
    if (!node.tagName) return;
    if (node.tagName === "template" || node.tagName === "noscript")
      return false;
    if (node.tagName === "style" && node.sourceCodeLocation?.endTag) {
      const a = node.sourceCodeLocation.startTag.endOffset,
        b = node.sourceCodeLocation.endTag.startOffset;
      scanCSS(html.slice(a, b), page, a);
    }
    if (
      node.tagName === "link" &&
      (attrValue(node, "rel") || "")
        .toLowerCase()
        .split(/\s+/)
        .includes("stylesheet")
    ) {
      const path = localPath(page, attrValue(node, "href"));
      if (
        path &&
        path !== page &&
        typeof files[path] === "string" &&
        !sources.has(path)
      ) {
        sources.set(path, files[path]);
        scanCSS(files[path], path, 0);
      }
    }
    const owner = rawIds.get(node),
      style = attrValue(node, "style");
    if (owner && style) {
      const loc = attrRange(html, node, "style");
      if (loc && !loc.full) {
        const translate = attrOffsets(html.slice(loc.start, loc.end), style);
        if (translate)
          scanCSS(
            "x{" + style + "}",
            page,
            loc.start,
            (index) => translate(index - 2),
            owner,
            loc.quote,
          );
      }
    }
  });
  const blocks = [];
  for (const [parent, siblings] of byParent) {
    const group = siblings.filter((el) => {
      if (structural.has(el.tag)) return true;
      if (!parent) return false;
      const parentTag = elements.get(parent).tag;
      if (el.tag === "div" || el.tag === "a") {
        return (
          parentTag === "main" ||
          (el.children.length > 0 &&
            siblings.filter((c) => c.tag === el.tag && c.children.length)
              .length > 1)
        );
      }
      return false;
    });
    if (!group.length) continue;
    group.forEach((el, i) => {
      const heading = descendants(el).find((n) => /^h[1-6]$/.test(n.tag));
      const title =
        heading &&
        descendants(heading)
          .flatMap((n) => n.directText)
          .map((k) => texts.get(k).text)
          .join(" ");
      const block = {
        id: el.id,
        tag: el.tag,
        label: rawTextPreview(title || el.label),
        parentId: parent,
        canMoveUp: i > 0,
        canMoveDown: i + 1 < group.length,
      };
      groups.set(el.id, { group, block });
      blocks.push(block);
    });
  }
  const publicImage = (i) => ({
    id: i.id,
    kind: i.kind,
    src: i.src,
    alt: i.alt,
    sourceFile: i.sourceFile,
  });
  function describe(handle, backgroundIds = []) {
    const el = elements.get(handle);
    if (!el) return null;
    let cur = el;
    while (cur && !groups.has(cur.id)) cur = elements.get(cur.parent);
    const block = cur ? groups.get(cur.id).block : null;
    const inside = descendants(el),
      rangeIds = new Set(inside.map((n) => n.id));
    const candidates = new Set(backgroundIds);
    const imgs = [...images.values()];
    let available = imgs.filter(
      (img) =>
        (img.kind === "image" && rangeIds.has(img.owner)) ||
        (img.kind === "background" &&
          (candidates.has(img.id) || rangeIds.has(img.owner))),
    );
    if (!available.some((i) => i.kind === "image") && cur && el.id !== cur.id) {
      const region = new Set(descendants(cur).map((n) => n.id));
      const regionImages = imgs.filter(
        (i) => i.kind === "image" && region.has(i.owner),
      );
      if (regionImages.length === 1)
        available = [...regionImages, ...available];
    }
    const sorted = inside
      .flatMap((n) => n.directText.map((k) => texts.get(k)))
      .sort((a, b) => a.start - b.start);
    return {
      id: handle,
      tag: el.tag,
      label: el.label,
      segments: sorted.map(({ id, text }) => ({ id, text })),
      images: available.map(publicImage),
      block,
    };
  }
  const nodes = [...elements.values()]
    .filter(
      (el) =>
        !["html", "body", "source", "br", "hr", "path", "wbr"].includes(el.tag),
    )
    .map(({ id, tag, label }) => ({ id, tag, label }));
  const model = { page, nodes, blocks, describe };
  const wire = {
    attribute,
    elements: [...elements.values()].map((el) => ({
      id: el.id,
      parent: el.parent,
      semantic: selectableParents.has(el.tag),
    })),
    blocks: blocks.map(({ id, parentId }) => ({ id, parentId })),
    text: [...texts.values()].map(
      ({ id, owner, index, leading, trailing, text }) => ({
        id,
        owner,
        index,
        leading,
        trailing,
        text,
      }),
    ),
    images: [...images.values()].map(
      ({ id, kind, owner, sourceIds, selectors, conditions, index }) => ({
        id,
        kind,
        owner,
        sourceIds,
        selectors,
        conditions,
        index,
      }),
    ),
  };
  dataOf.set(model, {
    html,
    annotated: rangeApply(html, annotations),
    elements,
    texts,
    images,
    sources,
    groups,
    wire,
  });
  return model;
}

export function visualFrameData(model) {
  const data = dataOf.get(model);
  if (!data) sourceError();
  return { html: data.annotated, wire: data.wire };
}
export function visualAssetPath(files, model, id, value) {
  const image = dataOf.get(model)?.images.get(id);
  if (!image) sourceError();
  return projectImage(files, image.sourceFile, value);
}

export function applyVisualEdits(files, model, changes = {}) {
  const data = dataOf.get(model);
  if (!data || files[model.page] !== data.html) sourceError();
  const edits = new Map();
  function add(file, start, end, value) {
    if (files[file] !== data.sources.get(file)) sourceError();
    if (files[file].slice(start, end) === value) return;
    const list = edits.get(file) || [];
    list.push({ start, end, value });
    edits.set(file, list);
  }
  function attr(el, name, value) {
    const node = el.node,
      range = attrRange(data.html, node, name);
    if (attrValue(node, name) === value) return;
    if (!range || range.full) {
      const at = tagInsert(data.html, node);
      add(
        model.page,
        range?.start ?? at,
        range?.end ?? at,
        (range ? "" : " ") + name + '="' + encodedAttr(value, '"') + '"',
      );
    } else if (range.quote)
      add(model.page, range.start, range.end, encodedAttr(value, range.quote));
    else
      add(
        model.page,
        range.start,
        range.end,
        '"' + encodedAttr(value, '"') + '"',
      );
  }
  for (const [id, value] of Object.entries(changes.text || {})) {
    const part = data.texts.get(id);
    if (!part || typeof value !== "string") sourceError();
    if (part.text !== value)
      add(model.page, part.start, part.end, cleanText(value));
  }
  for (const [id, value] of Object.entries(changes.images || {})) {
    const image = data.images.get(id);
    if (!image) sourceError();
    const url = relativeImage(files, image.sourceFile, value);
    if (image.kind === "background") {
      const token = cssUrl(url);
      add(
        image.sourceFile,
        image.start,
        image.end,
        image.owner ? encodedAttr(token, image.quote || '"') : token,
      );
    } else {
      const el = data.elements.get(image.owner);
      attr(el, "src", url);
      for (const imageEl of [
        el,
        ...image.sourceIds.map((k) => data.elements.get(k)),
      ]) {
        const set = attrValue(imageEl.node, "srcset");
        if (set !== undefined) attr(imageEl, "srcset", srcsetUrls(set, url));
      }
    }
  }
  for (const [id, value] of Object.entries(changes.alts || {})) {
    const image = data.images.get(id);
    if (!image || image.kind !== "image" || typeof value !== "string")
      sourceError();
    attr(data.elements.get(image.owner), "alt", value);
  }
  let result = edits.size ? { ...files } : files;
  for (const [file, spans] of edits)
    result[file] = rangeApply(files[file], spans);
  let selectionId = changes.selectionId || null;
  if (changes.move) {
    const moving = edits.has(model.page)
      ? createVisualModel(result, model.page)
      : model;
    const tree = dataOf.get(moving),
      m = changes.move,
      group = tree.groups.get(m.id)?.group;
    if (!group || group.length < 2)
      throw Error("Choose two blocks in the same group.");
    const from = group.findIndex((n) => n.id === m.id);
    let to;
    if (m.direction === "up" || m.direction === "down")
      to = from + (m.direction === "up" ? -1 : 1);
    else {
      const target = group.findIndex((n) => n.id === m.target);
      if (target < 0 || !["before", "after"].includes(m.position))
        throw Error("Choose two blocks in the same group.");
      to =
        target +
        (m.position === "after" ? 1 : 0) -
        (from < target || (from === target && m.position === "after") ? 1 : 0);
    }
    if (to < 0 || to >= group.length)
      throw Error("The block cannot move further.");
    if (to !== from) {
      const sequence = [...group],
        item = sequence.splice(from, 1)[0];
      sequence.splice(to, 0, item);
      const source = result[model.page],
        spans = [];
      let offset = 0,
        selectedStart = null;
      const selected = tree.elements.get(selectionId) || item;
      for (let i = 0; i < group.length; i++) {
        const slot = group[i],
          entry = sequence[i],
          value = source.slice(entry.start, entry.end);
        if (selected.start >= entry.start && selected.start < entry.end)
          selectedStart = slot.start + offset + selected.start - entry.start;
        if (slot !== entry)
          spans.push({ start: slot.start, end: slot.end, value });
        offset += value.length - (slot.end - slot.start);
      }
      result = { ...result, [model.page]: rangeApply(source, spans) };
      if (selectedStart !== null) {
        const next = dataOf.get(createVisualModel(result, model.page));
        selectionId =
          [...next.elements.values()].find((n) => n.start === selectedStart)
            ?.id || null;
      }
    }
  }
  return { files: result, selectionId };
}
