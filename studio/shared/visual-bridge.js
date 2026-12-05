import { mountProject } from "../public/app-runtime.js";
import { visualFrameData, visualAssetPath } from "./visual-source.js";

// This function runs in an opaque iframe. All dependencies must stay inside its serialized body.
function startVisualFrame(config, artwork) {
  const interactive = Boolean(config.pencil);
  const spec = config.pencil || config.visual,
    attr = spec.attribute,
    ms = spec.lang === "ms";
  const elements = new Map(spec.elements.map((e) => [e.id, e])),
    blocks = new Map(spec.blocks.map((b) => [b.id, b]));
  const texts = new Map(spec.text.map((t) => [t.id, t])),
    images = new Map(spec.images.map((i) => [i.id, i]));
  const handles = new Map(),
    textNodes = new Map(),
    textIds = new WeakMap(),
    textOwners = new Map();
  const selectable = new Set(spec.selectable);
  const port = interactive ? window[config.channel + "-pencil"] : null;
  if (interactive) delete window[config.channel + "-pencil"];
  const post = port?.postMessage.bind(port);
  const send = (kind, values = {}) => {
    if (interactive) post?.({ kind, ...values });
    else parent.postMessage({ channel: config.channel, kind, ...values }, "*");
  };
  const pathOf = (id) => handles.get(id);
  let selected = null,
    selectedBlock = null,
    dragging = null,
    destination = null,
    pointer = null,
    raf = 0,
    edgeFrame = 0;
  let overlay,
    ring,
    handle,
    marker,
    temporary,
    pencil,
    inline,
    hover,
    longPress,
    suppressTap = false,
    editSequence = 0;
  const bounds = (element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  };
  let restorers = [];
  function nearestBlock(id) {
    while (id && !blocks.has(id)) id = elements.get(id)?.parent;
    return id || null;
  }
  function permitted(image) {
    try {
      return (image.conditions || []).every((c) =>
        c.kind === "media"
          ? matchMedia(c.query).matches
          : CSS.supports(c.query),
      );
    } catch {
      return false;
    }
  }
  function matches(image, el) {
    if (image.owner) return el === pathOf(image.owner) ? [""] : [];
    if (!permitted(image)) return [];
    const out = new Set();
    for (const s of image.selectors || []) {
      try {
        if (el.matches(s.selector)) out.add(s.pseudo);
      } catch {}
    }
    return [...out];
  }
  function backgrounds(el) {
    const ancestors = [];
    for (let n = el; n && n !== document.documentElement; n = n.parentElement)
      ancestors.push(n);
    const ids = [];
    for (const item of images.values()) {
      if (item.kind !== "background") continue;
      if (ancestors.some((n) => matches(item, n).length)) ids.push(item.id);
    }
    return ids;
  }
  function layoutTools() {
    if (!ring) return;
    const node = pathOf(selected || hover?.id),
      block = pathOf(selectedBlock);
    if (interactive) {
      send("visual-position", {
        id: selected,
        rect: node && selected ? bounds(node) : null,
        scroll: { x: scrollX, y: scrollY },
      });
      if (pencil) pencil.hidden = true;
    }
    if (!node?.isConnected) {
      ring.hidden = true;
      handle.hidden = true;
      return;
    }
    let r = node.getBoundingClientRect();
    if (interactive && !selected && hover?.segmentId) {
      const textNode = textNodes.get(hover.segmentId);
      if (textNode?.isConnected) {
        const range = document.createRange();
        range.selectNodeContents(textNode);
        const textRect = range.getBoundingClientRect();
        if (textRect.width && textRect.height) r = textRect;
      }
    }
    const visible =
      r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
    ring.hidden = !visible;
    if (pencil && visible && !selected) {
      pencil.hidden = false;
      let x = r.right - 28,
        y = r.top - 26;
      // Keep short links and form controls fully clickable, including in a sticky header.
      if (y < 0) {
        if (r.bottom + 26 <= innerHeight) y = r.bottom;
        else if (r.right + 30 <= innerWidth) {
          x = r.right;
          y = Math.max(0, r.top);
        } else if (r.left >= 30) {
          x = r.left - 29;
          y = Math.max(0, r.top);
        } else y = Math.max(2, r.top);
      }
      pencil.style.left = Math.max(2, Math.min(innerWidth - 30, x)) + "px";
      pencil.style.top = Math.max(1, Math.min(innerHeight - 28, y)) + "px";
    }
    if (visible)
      Object.assign(ring.style, {
        top: r.top + "px",
        left: r.left + "px",
        width: r.width + "px",
        height: r.height + "px",
      });
    const movable =
      block &&
      [...blocks.values()].some(
        (b) =>
          b.parentId === blocks.get(selectedBlock)?.parentId &&
          b.id !== selectedBlock,
      );
    handle.hidden = !movable || (!visible && !pointer);
    if (!handle.hidden && !pointer) {
      const b = block.getBoundingClientRect();
      handle.style.top =
        Math.max(5, Math.min(innerHeight - 32, b.top + 6)) + "px";
      handle.style.left =
        Math.max(5, Math.min(innerWidth - 45, b.left + 7)) + "px";
    }
  }
  function schedule() {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        layoutTools();
      });
  }
  function choose(id, segmentId, scroll = false) {
    const node = pathOf(id);
    if (!node?.isConnected || !selectable.has(id)) return;
    if (interactive && !segmentId && elements.get(id)?.semantic)
      segmentId =
        [...textNodes].find(
          ([, n]) => n.isConnected && node.contains(n),
        )?.[0] || null;
    if (inline && (inline.id !== segmentId || selected !== id)) endInline();
    selected = id;
    editSequence++;
    selectedBlock = nearestBlock(id);
    if (scroll) node.scrollIntoView({ block: "nearest", inline: "nearest" });
    layoutTools();
    send("visual-select", {
      id,
      segmentId,
      backgrounds: backgrounds(node),
      rect: bounds(node),
      editSequence,
    });
    if (interactive && segmentId) beginInline(segmentId);
  }
  function hit(el, x, y) {
    const first = el?.closest?.("[" + attr + "]");
    if (!first) return;
    const original = first.getAttribute(attr);
    if (!handles.has(original) || pathOf(original) !== first) return;
    let id = original;
    if (first.tagName !== "IMG") {
      for (let el = first; el && el !== document.body; el = el.parentElement) {
        const candidate = el.getAttribute(attr);
        if (!candidate) continue;
        if (elements.get(candidate)?.semantic) {
          id = candidate;
          break;
        }
        if (blocks.has(candidate) || el.matches("main,header,nav,footer"))
          break;
      }
    }
    let segmentId = null;
    try {
      const pos = document.caretPositionFromPoint?.(x, y);
      const caret =
        pos?.offsetNode || document.caretRangeFromPoint?.(x, y)?.startContainer;
      segmentId = textIds.get(caret) || null;
    } catch {}
    if (!segmentId) {
      const matches = textOwners.get(original);
      if (matches?.length === 1) segmentId = matches[0];
    }
    if (!elements.get(id)?.semantic && !textOwners.has(original))
      segmentId = null;
    if (selectable.has(id)) return { id, segmentId };
  }
  function clicked(e) {
    if (e.composedPath().includes(overlay)) return;
    if (interactive) {
      if (suppressTap || inline?.span.contains(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        suppressTap = false;
        return;
      }
      if (selected && e.isTrusted) dismiss("outside");
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    const picked = hit(e.target, e.clientX, e.clientY);
    if (picked) choose(picked.id, picked.segmentId);
  }
  function endInline() {
    if (!inline) return;
    const { span, part, node, prefix, suffix } = inline;
    node.data = part.leading + part.text + part.trailing;
    if (span.isConnected) {
      span.replaceWith(node);
      prefix.remove();
      suffix.remove();
    }
    inline = null;
  }
  function editableText(span) {
    if (!span.querySelector("br,div,p")) return span.textContent;
    const copy = span.cloneNode(true);
    let last = copy.lastChild;
    while (last?.lastChild) last = last.lastChild;
    // WebKit adds a terminal caret placeholder <br>, even to a one-line text replacement.
    // Real soft breaks preceding it, and literal leading/trailing whitespace, are retained.
    if (last?.nodeName === "BR") last.remove();
    for (const line of copy.querySelectorAll("div,p"))
      if (line.previousSibling) line.before("\n");
    for (const br of copy.querySelectorAll("br")) br.replaceWith("\n");
    return copy.textContent;
  }
  function beginInline(segmentId) {
    const node = textNodes.get(segmentId),
      part = texts.get(segmentId);
    if (
      !node?.isConnected ||
      !part ||
      inline?.id === segmentId ||
      !pathOf(selected)?.contains(node)
    )
      return;
    // Keep sibling text, links and inline styling intact. Only this literal text segment becomes editable.
    const span = document.createElement("span");
    const prefix = document.createTextNode(part.leading),
      suffix = document.createTextNode(part.trailing);
    span.setAttribute("contenteditable", "plaintext-only");
    if (!span.isContentEditable && span.contentEditable !== "plaintext-only")
      span.contentEditable = "true";
    span.setAttribute("role", "textbox");
    span.setAttribute(
      "aria-label",
      ms ? "Sunting teks dalam pratonton" : "Edit text in preview",
    );
    span.style.cssText =
      "cursor:text;outline:none;min-width:0.25em;white-space:pre-wrap";
    const value = node.data.slice(
      part.leading.length,
      part.trailing.length ? -part.trailing.length : undefined,
    );
    node.replaceWith(prefix, span, suffix);
    span.textContent = value;
    inline = { id: segmentId, span, node, part, prefix, suffix };
    span.addEventListener("beforeinput", (e) => {
      // A native plaintext paragraph may insert two terminal line feeds for one soft break.
      // Insert that break explicitly; ordinary typing and IME composition retain browser editing.
      const inserted =
        e.inputType === "insertLineBreak" || e.inputType === "insertParagraph"
          ? "\n"
          : e.inputType === "insertFromPaste"
            ? (e.dataTransfer?.getData("text/plain") ?? e.data)
            : e.inputType === "insertText"
              ? e.data
              : "";
      const selection = getSelection();
      if (
        !/[\r\n]/.test(inserted || "") ||
        !e.isTrusted ||
        e.isComposing ||
        !e.cancelable ||
        !selection.rangeCount
      )
        return;
      const range = selection.getRangeAt(0);
      if (!span.contains(range.commonAncestorContainer)) return;
      e.preventDefault();
      range.deleteContents();
      const line = document.createTextNode(inserted.replace(/\r\n?/g, "\n"));
      range.insertNode(line);
      range.setStart(line, line.length);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      send("visual-inline", {
        id: selected,
        segmentId,
        text: editableText(span),
      });
    });
    span.addEventListener("input", (e) => {
      if (e.isTrusted && inline?.span === span)
        send("visual-inline", {
          id: selected,
          segmentId,
          text: editableText(span),
        });
    });
    span.addEventListener("keydown", (e) => {
      if (!e.isTrusted || e.isComposing) return;
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        e.stopImmediatePropagation();
        send("visual-inline", {
          id: selected,
          segmentId,
          text: editableText(span),
        });
        send("visual-apply", { id: selected, segmentId });
      }
    });
    span.focus({ preventScroll: true });
    const range = document.createRange();
    range.selectNodeContents(span);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
  function dismiss(reason, notify = true) {
    const previous = selected;
    endInline();
    restore();
    selected = null;
    selectedBlock = null;
    if (previous) hover = { id: previous };
    schedule();
    if (notify && previous) send("visual-dismiss", { id: previous, reason });
  }
  function restore() {
    for (const fn of restorers.reverse()) fn();
    restorers = [];
    if (temporary) temporary.textContent = "";
  }
  function setAttr(node, key, value) {
    if (!node) return;
    const old = node.getAttribute(key);
    restorers.push(() =>
      old === null ? node.removeAttribute(key) : node.setAttribute(key, old),
    );
    node.setAttribute(key, value);
  }
  function preview(msg) {
    restore();
    if (inline) {
      const value = msg.text?.[inline.id] ?? inline.part.text;
      if (typeof value === "string" && editableText(inline.span) !== value)
        inline.span.textContent = value;
    }
    for (const [id, value] of Object.entries(msg.text || {})) {
      const part = texts.get(id),
        node = textNodes.get(id);
      if (!node || !part || inline?.id === id || typeof value !== "string")
        continue;
      const before = node.data;
      restorers.push(() => (node.data = before));
      node.data = part.leading + value + part.trailing;
    }
    for (const [id, alt] of Object.entries(msg.alts || {})) {
      const item = images.get(id);
      if (item?.kind === "image" && typeof alt === "string")
        setAttr(pathOf(item.owner), "alt", alt);
    }
    const backgroundEdits = new Map();
    for (const [id, path] of Object.entries(msg.images || {})) {
      const item = images.get(id),
        url = artwork["file:" + path.replace(/^\//, "")] || artwork[path];
      if (!item || typeof url !== "string" || !/^data:image\//i.test(url))
        continue;
      if (item.kind === "image") {
        const el = pathOf(item.owner);
        setAttr(el, "src", url);
        for (const n of [el, ...(item.sourceIds || []).map(pathOf)])
          if (n?.hasAttribute("srcset")) setAttr(n, "srcset", url);
      } else {
        for (const [handle, el] of handles)
          for (const pseudo of matches(item, el)) {
            const key = handle + pseudo;
            if (!backgroundEdits.has(key))
              backgroundEdits.set(key, {
                handle,
                pseudo,
                image: getComputedStyle(el, pseudo || null).backgroundImage,
                urls: new Map(),
              });
            backgroundEdits.get(key).urls.set(item.index, url);
          }
      }
    }
    if (temporary)
      temporary.textContent = [...backgroundEdits.values()]
        .map((edit) => {
          let i = 0;
          const value = edit.image.replace(
            /url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)/gi,
            (old) => {
              const url = edit.urls.get(i++);
              return url ? 'url("' + url + '")' : old;
            },
          );
          return (
            "[" +
            attr +
            '="' +
            edit.handle +
            '"]' +
            edit.pseudo +
            "{background-image:" +
            value +
            "!important}"
          );
        })
        .join("\n");
    schedule();
  }
  function track(x, y) {
    destination = null;
    marker.hidden = true;
    // The grab handle floats above the page. Find the project element underneath it.
    let active = document.elementsFromPoint(x, y).find((el) => el !== overlay);
    if (!active) return;
    const from = blocks.get(dragging);
    while (active) {
      const id = active.getAttribute?.(attr),
        b = blocks.get(id);
      if (b && from && b.parentId === from.parentId && b.id !== from.id) {
        const r = active.getBoundingClientRect(),
          s = pathOf(dragging).getBoundingClientRect();
        const horizontal =
          (s.right <= r.left + 2 || r.right <= s.left + 2) &&
          Math.min(s.bottom, r.bottom) > Math.max(s.top, r.top) + 2;
        const before = horizontal
          ? x < r.left + r.width / 2
          : y < r.top + r.height / 2;
        destination = {
          id: dragging,
          target: id,
          position: before ? "before" : "after",
        };
        Object.assign(marker.style, {
          left: (horizontal ? (before ? r.left : r.right) : r.left) + "px",
          top: (horizontal ? r.top : before ? r.top : r.bottom) + "px",
          width: (horizontal ? 3 : r.width) + "px",
          height: (horizontal ? r.height : 3) + "px",
        });
        marker.hidden = false;
        return;
      }
      active = active.parentElement;
    }
  }
  function edgeScroll() {
    edgeFrame = 0;
    if (!pointer?.moved || !dragging) return;
    const { x, y } = pointer,
      edge = Math.min(36, innerHeight / 8);
    const distance =
      y < edge
        ? y - edge
        : y > innerHeight - edge
          ? y - (innerHeight - edge)
          : 0;
    if (!distance || x < 0 || x > innerWidth || y < 0 || y > innerHeight)
      return;
    const before = scrollY;
    scrollBy(0, Math.sign(distance) * Math.ceil(Math.abs(distance) / 3));
    if (before !== scrollY) {
      track(x, y);
      edgeFrame = requestAnimationFrame(edgeScroll);
    }
  }
  function finish(committed) {
    const move = destination;
    if (edgeFrame) cancelAnimationFrame(edgeFrame);
    edgeFrame = 0;
    dragging = null;
    destination = null;
    pointer = null;
    marker.hidden = true;
    schedule();
    if (committed && move)
      send("visual-move", { ...move, scroll: { x: scrollX, y: scrollY } });
  }
  function updatePointer(e) {
    if (e.pointerId !== pointer?.id) return false;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    if (
      !pointer.moved &&
      Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY) < 3
    )
      return false;
    pointer.moved = true;
    track(pointer.x, pointer.y);
    return true;
  }
  function install() {
    for (const node of document.querySelectorAll("[" + attr + "]"))
      handles.set(node.getAttribute(attr), node);
    for (const p of texts.values()) {
      const parent = pathOf(p.owner);
      const node =
        parent &&
        [...parent.childNodes].filter((n) => n.nodeType === 3)[p.index];
      if (
        node &&
        (!interactive || node.data === p.leading + p.text + p.trailing)
      ) {
        textNodes.set(p.id, node);
        textIds.set(node, p.id);
        const parts = textOwners.get(p.owner) || [];
        parts.push(p.id);
        textOwners.set(p.owner, parts);
      }
    }
    overlay = document.createElement("div");
    overlay.id = "bm-visual-tools";
    overlay.style.cssText =
      "all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important;display:block!important";
    const shadow = overlay.attachShadow({ mode: "open" }),
      style = document.createElement("style");
    style.textContent =
      ":host{pointer-events:none} [hidden]{display:none!important} .ring,.marker,.grab{position:fixed;box-sizing:border-box;margin:0}.ring{pointer-events:none;border:2px solid #326cd7;box-shadow:0 0 0 1px white;z-index:1}.marker{pointer-events:none;background:#3a78ee;box-shadow:0 0 0 1px white;z-index:3}.grab{pointer-events:auto;touch-action:none;z-index:2;min-width:34px;height:30px;padding:0 7px;line-height:1;cursor:grab;background:#194da0;color:white;border:1px solid white;border-radius:5px;font:700 20px/1 system-ui;box-shadow:0 2px 7px #15274455}.grab:active{cursor:grabbing}.grab:focus-visible{outline:3px solid #ffbd47;outline-offset:2px}";
    ring = document.createElement("i");
    ring.className = "ring";
    ring.hidden = true;
    marker = document.createElement("i");
    marker.className = "marker";
    marker.hidden = true;
    handle = document.createElement("button");
    handle.type = "button";
    handle.className = "grab";
    handle.textContent = "⠿";
    handle.setAttribute("aria-label", ms ? "Seret blok" : "Drag block");
    handle.title = ms ? "Seret blok" : "Drag block";
    handle.draggable = true;
    handle.hidden = true;
    shadow.append(style, ring, marker, handle);
    if (interactive) {
      pencil = document.createElement("button");
      pencil.type = "button";
      pencil.className = "grab pencil";
      pencil.hidden = true;
      pencil.setAttribute("aria-label", ms ? "Sunting elemen" : "Edit element");
      pencil.title = (ms ? "Sunting elemen" : "Edit element") + " (F2)";
      pencil.innerHTML =
        '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/></svg>';
      style.textContent +=
        ".pencil{display:grid;place-items:center;min-width:28px;width:28px;height:26px;padding:0;background:#3766c7;cursor:pointer}.pencil:active{cursor:pointer}";
      shadow.append(pencil);
      pencil.addEventListener("click", (e) => {
        if (e.isTrusted && hover) {
          e.preventDefault();
          choose(hover.id, hover.segmentId);
        }
      });
      function point(e) {
        if (
          !e.isTrusted ||
          pointer ||
          selected ||
          e.composedPath().includes(overlay)
        )
          return;
        const next = hit(e.target, e.clientX, e.clientY);
        if (next?.id !== hover?.id || next?.segmentId !== hover?.segmentId) {
          hover = next;
          schedule();
        }
      }
      addEventListener("pointermove", point, true);
      addEventListener("focusin", point, true);
      addEventListener(
        "pointerleave",
        (e) => {
          if (e.target === document.documentElement && !selected) {
            hover = null;
            schedule();
          }
        },
        true,
      );
      const cancelPress = () => {
        if (longPress) clearTimeout(longPress.timer);
        longPress = null;
      };
      addEventListener(
        "pointerdown",
        (e) => {
          if (e.isTrusted) suppressTap = false;
          if (
            !e.isTrusted ||
            e.pointerType === "mouse" ||
            !e.isPrimary ||
            e.composedPath().includes(overlay) ||
            inline?.span.contains(e.target)
          )
            return;
          cancelPress();
          const item = hit(e.target, e.clientX, e.clientY);
          if (!item) return;
          longPress = {
            x: e.clientX,
            y: e.clientY,
            timer: setTimeout(() => {
              suppressTap = true;
              hover = item;
              choose(item.id, item.segmentId);
              cancelPress();
            }, 500),
          };
        },
        true,
      );
      addEventListener(
        "pointermove",
        (e) => {
          if (
            longPress &&
            Math.hypot(e.clientX - longPress.x, e.clientY - longPress.y) > 9
          )
            cancelPress();
        },
        true,
      );
      addEventListener("pointerup", cancelPress, true);
      addEventListener("pointercancel", cancelPress, true);
      addEventListener("scroll", cancelPress, true);
      addEventListener(
        "contextmenu",
        (e) => {
          if (longPress || suppressTap) e.preventDefault();
        },
        true,
      );
      addEventListener(
        "keydown",
        (e) => {
          if (!e.isTrusted || e.isComposing) return;
          if (e.key === "Escape" && selected) {
            e.preventDefault();
            e.stopImmediatePropagation();
            dismiss("escape");
            return;
          }
          if (e.key === "F2") {
            const target =
              hover ||
              hit(document.activeElement) ||
              hit(document.querySelector("h1"));
            if (target) {
              e.preventDefault();
              choose(target.id, target.segmentId);
            }
          }
        },
        true,
      );
    }
    document.documentElement.append(overlay);
    temporary = document.createElement("style");
    document.head.append(temporary);
    handle.addEventListener("dragstart", (e) => {
      if (
        (interactive && !e.isTrusted) ||
        pointer ||
        !selectedBlock ||
        !e.dataTransfer
      ) {
        e.preventDefault();
        return;
      }
      dragging = selectedBlock;
      destination = null;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", dragging);
    });
    handle.addEventListener("dragend", () => {
      if (!pointer) finish(false);
    });
    handle.addEventListener("keydown", (e) => {
      if (
        (interactive && !e.isTrusted) ||
        !selectedBlock ||
        !["ArrowUp", "ArrowDown"].includes(e.key)
      )
        return;
      e.preventDefault();
      send("visual-move", {
        id: selectedBlock,
        direction: e.key === "ArrowUp" ? "up" : "down",
      });
    });
    handle.addEventListener("pointerdown", (e) => {
      if (
        (interactive && !e.isTrusted) ||
        e.button !== 0 ||
        !e.isPrimary ||
        !selectedBlock
      )
        return;
      // A long canvas can scroll its source out of view before a browser emits native dragstart.
      e.preventDefault();
      handle.focus({ preventScroll: true });
      dragging = selectedBlock;
      destination = null;
      pointer = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        moved: false,
      };
      handle.setPointerCapture(e.pointerId);
    });
    addEventListener(
      "pointermove",
      (e) => {
        if (interactive && !e.isTrusted) return;
        if (updatePointer(e) && !edgeFrame)
          edgeFrame = requestAnimationFrame(edgeScroll);
      },
      true,
    );
    addEventListener(
      "pointerup",
      (e) => {
        if (interactive && !e.isTrusted) return;
        if (e.pointerId !== pointer?.id) return;
        const moved = updatePointer(e);
        finish(moved);
      },
      true,
    );
    addEventListener(
      "pointercancel",
      (e) => {
        if (interactive && !e.isTrusted) return;
        if (e.pointerId === pointer?.id) finish(false);
      },
      true,
    );
    addEventListener(
      "dragover",
      (e) => {
        if (interactive && !e.isTrusted) return;
        if (!dragging) return;
        e.preventDefault();
        track(e.clientX, e.clientY);
        if (e.dataTransfer)
          e.dataTransfer.dropEffect = destination ? "move" : "none";
      },
      true,
    );
    addEventListener(
      "drop",
      (e) => {
        if (interactive && !e.isTrusted) return;
        if (!dragging) return;
        e.preventDefault();
        track(e.clientX, e.clientY);
        finish(true);
      },
      true,
    );
    addEventListener("click", clicked, true);
    if (!interactive) {
      addEventListener("auxclick", (e) => e.preventDefault(), true);
      addEventListener("submit", (e) => e.preventDefault(), true);
    }
    addEventListener("scroll", schedule, true);
    addEventListener("resize", schedule);
    addEventListener("load", schedule, true);
    send("visual-ready");
  }
  function command(msg) {
    if (msg.kind === "visual-select")
      choose(msg.id, msg.segmentId, Boolean(msg.scroll));
    if (
      interactive &&
      ["visual-preview", "visual-clear", "visual-end"].includes(msg.kind) &&
      (!selected || msg.editSequence !== editSequence)
    )
      return;
    if (msg.kind === "visual-preview") preview(msg);
    if (msg.kind === "visual-end") dismiss("outside", false);
    if (msg.kind === "visual-scroll") {
      scrollTo(msg.x, msg.y);
      schedule();
    }
    if (msg.kind === "visual-clear") {
      restore();
      if (inline) inline.span.textContent = inline.part.text;
      schedule();
    }
  }
  if (interactive) {
    port.onmessage = (e) => command(e.data);
    port.start();
  } else
    addEventListener("message", (e) => {
      if (e.source === parent && e.data?.channel === config.channel)
        command(e.data);
    });
  if (document.readyState === "loading")
    addEventListener("DOMContentLoaded", install, { once: true });
  else install();
}

function mountAuthoring(
  frame,
  {
    files,
    model,
    mediaBase,
    assets = [],
    lang = "en",
    selectedId = null,
    onSelect = () => {},
    onMove = () => {},
    onReady = () => {},
    onError = () => {},
    onEdit,
    onPosition,
    onInlineText,
    onApply,
    onDismiss,
    scroll: initialScroll,
    route = model.page,
    publicBase,
    request,
    navigate,
    checkout,
    log,
  },
  interactive,
) {
  const { html, wire } = visualFrameData(model);
  let send = () => {},
    ready = false,
    chosen = selectedId,
    staged = null,
    segment = null,
    scroll = initialScroll,
    editSequence = 0,
    awaitingSelection = false;
  const ids = new Set(model.nodes.map((el) => el.id)),
    blocks = new Map(model.blocks.map((b) => [b.id, b]));
  function select(id, segmentId) {
    chosen = id;
    segment = segmentId || null;
    if (ready && ids.has(id)) {
      awaitingSelection = true;
      send({ kind: "visual-select", id, segmentId, scroll: true });
    }
  }
  function restoreScroll(position) {
    if (
      !position ||
      !Number.isFinite(position.x) ||
      !Number.isFinite(position.y)
    )
      return;
    scroll = { x: position.x, y: position.y };
    if (ready) send({ kind: "visual-scroll", ...scroll });
  }
  const validRect = (r) =>
    r && ["x", "y", "width", "height"].every((k) => Number.isFinite(r[k]));
  function preview(changes = {}) {
    const urls = {};
    try {
      for (const [id, value] of Object.entries(changes.images || {}))
        urls[id] = visualAssetPath(files, model, id, value);
    } catch (error) {
      onError(error.message);
      return;
    }
    staged = {
      kind: "visual-preview",
      text: changes.text || {},
      alts: changes.alts || {},
      images: urls,
      editSequence,
    };
    if (ready && !awaitingSelection) send(staged);
  }
  const close = mountProject(frame, {
    route,
    publicBase,
    files,
    mediaBase,
    assets,
    request,
    navigate,
    checkout,
    log: (level, message) => {
      log?.(level, message);
      if (
        level === "error" &&
        (!interactive || message === "Preview could not start.")
      )
        onError(message);
    },
    [interactive ? "pencil" : "visual"]: {
      html,
      wire: { ...wire, lang, selectable: [...ids] },
      setup: startVisualFrame,
      connect: (fn) => {
        send = fn;
      },
      receive: (msg) => {
        if (msg.kind === "visual-ready") {
          ready = true;
          if (scroll) restoreScroll(scroll);
          if (chosen && ids.has(chosen)) {
            awaitingSelection = true;
            send({
              kind: "visual-select",
              id: chosen,
              segmentId: segment,
              scroll: false,
            });
          }
          if (staged && !awaitingSelection) send(staged);
          onReady();
          return;
        }
        if (msg.kind === "visual-select" && ids.has(msg.id)) {
          chosen = msg.id;
          editSequence = msg.editSequence;
          const replay = awaitingSelection && staged;
          awaitingSelection = false;
          if (replay) send({ ...replay, editSequence });
          const selection = model.describe(
            msg.id,
            Array.isArray(msg.backgrounds) ? msg.backgrounds : [],
          );
          if (
            msg.segmentId &&
            selection.segments.some((s) => s.id === msg.segmentId)
          )
            selection.segmentId = msg.segmentId;
          segment = selection.segmentId || null;
          if (validRect(msg.rect)) selection.rect = msg.rect;
          (interactive ? onEdit || onSelect : onSelect)(selection);
        }
        if (interactive && msg.kind === "visual-position") {
          if (
            msg.scroll &&
            Number.isFinite(msg.scroll.x) &&
            Number.isFinite(msg.scroll.y)
          )
            scroll = msg.scroll;
          if (chosen && msg.id === chosen && validRect(msg.rect))
            onPosition?.({ id: chosen, rect: msg.rect });
        }
        if (interactive && msg.id === chosen && chosen) {
          if (
            msg.kind === "visual-inline" &&
            msg.segmentId === segment &&
            typeof msg.text === "string" &&
            msg.text.length <= 64000
          )
            onInlineText?.({ id: chosen, segmentId: segment, text: msg.text });
          if (msg.kind === "visual-apply" && msg.segmentId === segment)
            onApply?.();
          if (
            msg.kind === "visual-dismiss" &&
            ["escape", "outside"].includes(msg.reason)
          ) {
            chosen = null;
            segment = null;
            awaitingSelection = false;
            if (msg.reason === "escape") staged = null;
            onDismiss?.(msg.reason);
          }
        }
        if (msg.kind === "visual-move") {
          if (
            msg.scroll &&
            Number.isFinite(msg.scroll.x) &&
            Number.isFinite(msg.scroll.y)
          )
            scroll = msg.scroll;
          const from = blocks.get(msg.id),
            to = blocks.get(msg.target);
          if (
            !from ||
            (interactive &&
              (!chosen || model.describe(chosen)?.block?.id !== from.id))
          )
            return;
          if (
            (msg.direction === "up" && from.canMoveUp) ||
            (msg.direction === "down" && from.canMoveDown)
          )
            onMove({ id: from.id, direction: msg.direction });
          else if (
            to &&
            from.id !== to.id &&
            from.parentId === to.parentId &&
            ["before", "after"].includes(msg.position)
          )
            onMove({ id: from.id, target: to.id, position: msg.position });
        }
      },
    },
  });
  return {
    close,
    setFragment: close.setFragment,
    select,
    preview,
    getScroll() {
      return scroll ? { ...scroll } : { x: 0, y: 0 };
    },
    restoreScroll,
    endEdit() {
      chosen = null;
      segment = null;
      staged = null;
      awaitingSelection = false;
      if (ready) send({ kind: "visual-end", editSequence });
    },
    clearPreview() {
      staged = null;
      if (ready) send({ kind: "visual-clear", editSequence });
    },
  };
}

export function mountVisualProject(frame, options) {
  return mountAuthoring(frame, options, false);
}
export function mountBuilderProject(frame, options) {
  return mountAuthoring(frame, options, true);
}
