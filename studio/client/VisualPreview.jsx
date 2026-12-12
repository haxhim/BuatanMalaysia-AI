import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowUp,
  Check,
  FileImage,
  Files,
  GripVertical,
  Image as ImageIcon,
  Pencil,
  Type,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { useStudio, Btn, Icon, Tool } from "./ui";
import { Preview, savedPreviewBase, usePreviewRoute } from "./Preview";
import { pageLocation } from "../public/app-runtime.js";
import { artworkIn, isArtworkPath, pageRoute } from "../public/app-files.js";
import { assetReference, assetType } from "../shared/project-paths.js";
import {
  applyVisualEdits,
  createVisualModel,
} from "../shared/visual-source.js";
import "./visual-editor.css";

const fresh = () => ({ text: {}, images: {}, alts: {} });
const hasEdits = (draft) =>
  Object.values(draft).some((entries) => Object.keys(entries).length);
const imageFile = (name) => assetType(name).startsWith("image/");
const groups = {
  text: ["Text", Type],
  image: ["Image", ImageIcon],
  section: ["Section", GripVertical],
};
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function sourceImage(src, sourceFile, files) {
  if (isArtworkPath(src) && imageFile(src)) return src;
  if (typeof src !== "string" || !src || src.length > 1800) return "";
  try {
    const origin = "https://project.invalid";
    const url = new URL(src, origin + "/" + sourceFile);
    if (url.origin !== origin) return "";
    const path = decodeURIComponent(url.pathname.slice(1));
    return imageFile(path) && assetReference.test(files[path] || "")
      ? path
      : "";
  } catch {
    return "";
  }
}

// The popover sits outside the clipped preview pane. Its position never changes the iframe's layout.
function FloatingEditor({
  stageRef,
  rect,
  children,
  onDismiss,
  chooseElement,
}) {
  const { t } = useStudio();
  const popover = useRef(null);
  useLayoutEffect(() => {
    const card = popover.current;
    // Uploads replace the iframe. Observe its stable parent so a detached
    // frame cannot move the Apply button mid-click with a zero-sized rect.
    const frame = stageRef.current?.querySelector(".preview-frame");
    if (!card || !frame) return;
    function place() {
      const box = (frame.querySelector("iframe") || frame).getBoundingClientRect();
      if (!box.width || !box.height) return;
      const viewport = window.visualViewport;
      const left = viewport?.offsetLeft || 0,
        top = viewport?.offsetTop || 0;
      const right = left + (viewport?.width || window.innerWidth),
        bottom = top + (viewport?.height || window.innerHeight);
      const width = card.offsetWidth,
        height = card.offsetHeight,
        gap = 9;
      const anchor = rect || { x: 8, y: 8, width: 0, height: 0 };
      const ax = box.left + anchor.x,
        ay = box.top + anchor.y,
        axEnd = ax + anchor.width,
        ayEnd = ay + anchor.height;
      let x, y;
      if (box.left - left >= width + gap * 2) {
        x = box.left - width - gap;
        y = clamp(
          ay,
          Math.max(top + gap, box.top),
          Math.min(bottom, box.bottom) - height - gap,
        );
      } else {
        x =
          axEnd + width + gap * 2 < right
            ? axEnd + gap
            : ax - width - gap >= left
              ? ax - width - gap
              : ax;
        if (ayEnd + height + 2 * gap <= Math.min(box.bottom, bottom))
          y = ayEnd + gap;
        else if (ay - height - gap >= Math.max(box.top, top))
          y = ay - height - gap;
        else
          y =
            ay + anchor.height / 2 <
            (box.top + Math.min(box.bottom, bottom)) / 2
              ? Math.min(box.bottom, bottom) - height - gap
              : Math.max(box.top, top) + gap;
      }
      card.style.transform =
        "translate3d(" +
        Math.round(clamp(x, left + gap, right - width - gap)) +
        "px," +
        Math.round(clamp(y, top + gap, bottom - height - gap)) +
        "px,0)";
      card.style.visibility = "visible";
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(card);
    observer.observe(frame);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
    };
  }, [stageRef, rect]);
  useLayoutEffect(() => {
    if (chooseElement) popover.current?.querySelector("select")?.focus();
  }, [chooseElement]);
  return createPortal(
    <section
      role="dialog"
      aria-modal="false"
      aria-label={t("Visual inspector")}
      className="ve-popover"
      ref={popover}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onDismiss();
        }
      }}
    >
      {children}
    </section>,
    document.body,
  );
}

export function VisualPreview({
  projectId,
  files,
  refresh,
  mobile,
  onMobile,
  onRefresh,
  onLog,
  dirty,
  saving,
  onSave,
  journal,
  onPendingChange,
}) {
  const { t } = useStudio();
  const [selection, setSelection] = useState(null),
    [anchor, setAnchor] = useState(null);
  const [chooser, setChooser] = useState(false),
    [tab, setTab] = useState("text"),
    [segmentId, setSegmentId] = useState(""),
    [imageId, setImageId] = useState("");
  const [draft, setDraft] = useState(fresh),
    [status, setStatus] = useState(null);
  const stageRef = useRef(null),
    controller = useRef(null),
    selected = useRef(null),
    scratch = useRef(draft),
    mounted = useRef(true),
    picker = useRef(null);
  const keyboardEntry = useRef(false);
  const { route, navigate } = usePreviewRoute(projectId, false, files, beforePageChange);
  const page = pageLocation(files, route)?.file ?? "index.html";
  const pages = useMemo(
    () =>
      Object.keys(files)
        .filter((path) => path.endsWith(".html") && pageLocation(files, path)?.file === path)
        .sort((a, b) =>
          a === "index.html" ? -1 : b === "index.html" ? 1 : a.localeCompare(b),
        ),
    [files],
  );
  const imagePaths = useMemo(
    () =>
      [
        ...new Set([
          ...Object.keys(files).filter(
            (path) => imageFile(path) && assetReference.test(files[path]),
          ),
          ...artworkIn(files).filter(imageFile),
        ]),
      ].sort(),
    [files],
  );
  const source = useMemo(() => {
    if (!Object.hasOwn(files, page)) return {};
    try {
      return { model: createVisualModel(files, page) };
    } catch (error) {
      return { error: error.message };
    }
  }, [files, page]);
  const model = source.model,
    pending = hasEdits(draft);
  const segments = selection?.segments || [],
    images = selection?.images || [],
    block = selection?.block;
  const segment = segments.find((item) => item.id === segmentId) || segments[0],
    image = images.find((item) => item.id === imageId) || images[0];
  const available = [
    ...(segments.length ? ["text"] : []),
    ...(images.length ? ["image"] : []),
    ...(block ? ["section"] : []),
  ];
  const activeTab = available.includes(tab) ? tab : available[0];
  const selectedPath =
    image &&
    (draft.images[image.id] ??
      sourceImage(image.src, image.sourceFile || page, files));
  const thumb =
    selectedPath &&
    (isArtworkPath(selectedPath)
      ? selectedPath
      : "/api/projects/" +
        encodeURIComponent(projectId) +
        "/media?file=" +
        encodeURIComponent(selectedPath) +
        "&v=" +
        String(files[selectedPath] || "").slice(6));
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      onPendingChange(false);
    };
  }, [onPendingChange]);
  useEffect(() => {
    if (!status || status.error) return;
    const timer = setTimeout(() => setStatus(null), 3400);
    return () => clearTimeout(timer);
  }, [status]);
  function report(message, error = false) {
    setStatus(message ? { message, error } : null);
  }
  function editDraft(next, projectNow = true) {
    scratch.current = next;
    setDraft(next);
    onPendingChange(hasEdits(next));
    if (projectNow) {
      if (hasEdits(next)) controller.current?.preview(next);
      else controller.current?.clearPreview();
    }
  }
  function update(group, id, value, original, projectNow = true) {
    const entries = { ...scratch.current[group] };
    if (value === original) delete entries[id];
    else entries[id] = value;
    report("");
    editDraft({ ...scratch.current, [group]: entries }, projectNow);
  }
  function askDiscard() {
    return (
      !hasEdits(scratch.current) ||
      window.confirm(t("Discard the unapplied visual edit?"))
    );
  }
  function closeEditor(returnFocus = false) {
    editDraft(fresh());
    controller.current?.endEdit();
    selected.current = null;
    setSelection(null);
    setAnchor(null);
    setChooser(false);
    if (returnFocus && keyboardEntry.current) picker.current?.focus();
    keyboardEntry.current = false;
  }
  function dismiss(reason) {
    if (reason === "outside" && !askDiscard()) {
      if (selected.current) {
        controller.current?.select(selected.current.id, segmentId);
        controller.current?.preview(scratch.current);
      }
      return;
    }
    const changed = hasEdits(scratch.current);
    closeEditor(true);
    if (changed) report("Unapplied edit discarded.");
  }
  function choose(item) {
    if (!item?.id) return;
    const previous = selected.current;
    if (previous && previous.id !== item.id && !askDiscard()) {
      controller.current?.select(previous.id, segmentId);
      controller.current?.preview(scratch.current);
      return;
    }
    if (previous?.id !== item.id) editDraft(fresh());
    selected.current = item;
    setSelection(item);
    setChooser(false);
    if (item.rect) setAnchor(item.rect);
    if (previous?.id !== item.id) {
      setSegmentId(item.segmentId || "");
      setImageId("");
      const directText =
        Boolean(item.segmentId) ||
        /^(h[1-6]|p|em|span|strong|a|button|label|li|summary|figcaption)$/.test(
          item.tag,
        );
      setTab(
        item.tag === "img"
          ? "image"
          : directText && item.segments.length
            ? "text"
            : item.images.length
              ? "image"
              : item.block
                ? "section"
                : "text",
      );
      report("");
    } else if (item.segmentId) setSegmentId(item.segmentId);
  }
  function inlineText({ id, segmentId: partId, text }) {
    const part =
      selected.current?.id === id &&
      selected.current.segments.find((entry) => entry.id === partId);
    if (!part || typeof text !== "string") return;
    setSegmentId(partId);
    setTab("text");
    update("text", partId, text, part.text, false);
  }
  function position({ id, rect }) {
    if (selected.current?.id !== id || !rect) return;
    setAnchor((old) =>
      old &&
      ["x", "y", "width", "height"].every((key) => old[key] === rect[key])
        ? old
        : rect,
    );
  }
  function beforePageChange() {
    if (!askDiscard()) return false;
    closeEditor();
    report("");
    return true;
  }
  function apply(move) {
    if (!model || (!move && !hasEdits(scratch.current))) return;
    if (move && hasEdits(scratch.current)) {
      report(
        "Apply or discard the current edit before moving a section.",
        true,
      );
      return;
    }
    try {
      const beforeId = selected.current?.id || move?.id;
      const result = applyVisualEdits(
        files,
        model,
        move
          ? { move, selectionId: move.id }
          : { ...scratch.current, selectionId: beforeId },
      );
      const changed = journal.write(files, result.files, {
        page,
        selectionId: beforeId,
      });
      closeEditor(true);
      if (changed)
        report(
          move ? "Section moved in the draft." : "Edit applied to the draft.",
        );
    } catch (error) {
      report(error.message, true);
    }
  }
  function undo() {
    try {
      const previous = journal.undo();
      closeEditor();
      navigate(previous.page);
      report("Visual change undone.");
    } catch (error) {
      report(error.message, true);
    }
  }
  async function save() {
    if (await onSave()) report("Project saved.");
  }
  async function upload(file) {
    if (!file || !image) return;
    const target = selected.current,
      asset = image;
    try {
      const path = await journal.upload(file);
      if (!mounted.current || selected.current?.id !== target?.id) return;
      update(
        "images",
        asset.id,
        path,
        sourceImage(asset.src, asset.sourceFile || page, files),
        Object.hasOwn(files, path),
      );
      report("Image uploaded. Apply it to the selected element.");
    } catch (error) {
      if (mounted.current) report(error.message, true);
    }
  }
  function ready() {
    queueMicrotask(() => {
      const port = controller.current,
        chosen = selected.current;
      if (!port || !chosen) return;
      port.select(chosen.id, segmentId);
      if (hasEdits(scratch.current)) port.preview(scratch.current);
    });
  }
  function changeTab(key) {
    setTab(key);
    report("");
  }
  const visual = {
    model,
    controller,
    onEdit: choose,
    onPosition: position,
    onInlineText: inlineText,
    onDismiss: dismiss,
    onApply: () => apply(),
    onMove: apply,
    onReady: ready,
    onError: (error) =>
      report(
        typeof error === "string"
          ? error
          : error?.message || "Visual editing is unavailable for this page.",
        true,
      ),
  };
  const popup = Boolean(selection || chooser);
  return (
    <>
      <div className="workspace-panel-head ve-heading">
        <Icon name="preview" />
        <h2>{t("Live preview")}</h2>
        {pages.length > 1 && (
          <label className="ve-page" title={t("Preview page")}>
            <Files size={15} aria-hidden="true" />
            <select
              aria-label={t("Preview page")}
              value={pageLocation(files, route)?.path || ""}
              onChange={(e) => navigate(e.target.value)}
            >
              {pages.map((path) => (
                <option key={path} value={pageLocation(files, path)?.path}>
                  {"/" + pageRoute(path)}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="preview-tools">
          <button
            type="button"
            className="tool"
            aria-label={t("Undo visual change")}
            title={t("Undo visual change")}
            disabled={!journal.canUndo || pending || journal.uploading}
            onClick={undo}
          >
            <Undo2 size={16} aria-hidden="true" />
          </button>
          <Tool
            icon="save"
            label={t("Save")}
            disabled={!dirty || pending || saving || journal.uploading}
            onClick={save}
          />
          <span className="vline" />
          <Tool
            icon="desktop"
            label={t("Desktop viewport")}
            aria-pressed={!mobile}
            onClick={() => onMobile(false)}
          />
          <Tool
            icon="mobile"
            label={t("Mobile viewport")}
            aria-pressed={mobile}
            onClick={() => onMobile(true)}
          />
          <Tool
            icon="refresh"
            label={t("Refresh preview")}
            onClick={onRefresh}
          />
          <a
            className="tool"
            href={savedPreviewBase(projectId) + route}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("Open saved preview")}
            title={t("Open saved preview")}
          >
            <Icon name="external" size={16} />
          </a>
        </div>
      </div>
      <div className="preview-well ve-stage" ref={stageRef}>
        <button
          type="button"
          className="ve-keyboard"
          ref={picker}
          onClick={() => {
            if (!askDiscard()) return;
            closeEditor();
            keyboardEntry.current = true;
            if (model) {
              setChooser(true);
              report("");
            } else
              report(
                source.error || "Visual editing is unavailable for this page.",
                true,
              );
          }}
        >
          {t("Choose element to edit")}
        </button>
        <Preview
          projectId={projectId}
          files={files}
          refresh={refresh}
          mobile={mobile}
          onLog={onLog}
          route={route}
          onRouteChange={navigate}
          visual={visual}
        />
        {status && !popup && (
          <div
            className={"ve-toast" + (status.error ? " bad" : "")}
            role={status.error ? "alert" : "status"}
          >
            {status.error ? (
              <Icon name="warning" size={14} />
            ) : (
              <Check size={14} aria-hidden="true" />
            )}
            {t(status.message)}
            {status.error && (
              <button
                type="button"
                aria-label={t("Dismiss")}
                onClick={() => report("")}
              >
                <X size={13} />
              </button>
            )}
          </div>
        )}
      </div>
      {popup && (
        <FloatingEditor
          stageRef={stageRef}
          rect={anchor}
          onDismiss={() => dismiss("escape")}
          chooseElement={chooser}
        >
          <div className="ve-pop-head">
            <span className="ve-mark">
              <Pencil size={14} aria-hidden="true" />
            </span>
            <strong>
              {t(
                chooser
                  ? "Choose element to edit"
                  : activeTab === "text"
                    ? "Edit text"
                    : activeTab === "image"
                      ? "Edit image"
                      : "Edit section",
              )}
            </strong>
            {selection && <code>{selection.tag}</code>}
            <button
              type="button"
              className="tool ve-close"
              aria-label={t("Close editor")}
              title={t("Close editor")}
              onClick={() => dismiss("close")}
            >
              <X size={16} />
            </button>
          </div>
          {chooser ? (
            <label className="ve-field">
              {t("Selected element")}
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value)
                    controller.current?.select(e.target.value);
                }}
              >
                <option value="" disabled>
                  {t("Select an element")}
                </option>
                {model?.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label || n.tag}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              {available.length > 1 && (
                <div
                  className="ve-tabs"
                  role="tablist"
                  aria-label={t("Element properties")}
                >
                  {available.map((key, index) => {
                    const [label, Symbol] = groups[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === key}
                        tabIndex={activeTab === key ? 0 : -1}
                        onClick={() => changeTab(key)}
                        onKeyDown={(event) => {
                          if (!["ArrowLeft", "ArrowRight"].includes(event.key))
                            return;
                          event.preventDefault();
                          const n =
                            (index +
                              (event.key === "ArrowLeft" ? -1 : 1) +
                              available.length) %
                            available.length;
                          changeTab(available[n]);
                          event.currentTarget.parentElement.children[n].focus();
                        }}
                      >
                        <Symbol size={13} aria-hidden="true" />
                        {t(label)}
                      </button>
                    );
                  })}
                </div>
              )}
              {activeTab === "text" && segment && (
                <div className="ve-fields">
                  {segments.length > 1 && (
                    <label className="ve-field">
                      {t("Text segment")}
                      <select
                        value={segment.id}
                        onChange={(e) => {
                          setSegmentId(e.target.value);
                          controller.current?.select(
                            selection.id,
                            e.target.value,
                          );
                        }}
                      >
                        {segments.map((entry, index) => (
                          <option key={entry.id} value={entry.id}>
                            {index +
                              1 +
                              " · " +
                              (draft.text[entry.id] ?? entry.text)
                                .trim()
                                .slice(0, 55)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label className="ve-field">
                    {t("Text content")}
                    <textarea
                      rows="2"
                      value={draft.text[segment.id] ?? segment.text}
                      onChange={(e) =>
                        update("text", segment.id, e.target.value, segment.text)
                      }
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.shiftKey &&
                          !e.nativeEvent.isComposing
                        ) {
                          e.preventDefault();
                          apply();
                        }
                      }}
                    />
                  </label>
                </div>
              )}
              {activeTab === "image" && image && (
                <div className="ve-fields">
                  {images.length > 1 && (
                    <label className="ve-field">
                      {t("Image layer")}
                      <select
                        value={image.id}
                        onChange={(e) => setImageId(e.target.value)}
                      >
                        {images.map((entry, index) => (
                          <option key={entry.id} value={entry.id}>
                            {index +
                              1 +
                              " · " +
                              t(
                                entry.kind === "image"
                                  ? "Image"
                                  : "Section background",
                              )}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <div className="ve-image-row">
                    <span
                      className="ve-thumb"
                      aria-hidden="true"
                      style={
                        thumb
                          ? {
                              backgroundImage:
                                "url(" + JSON.stringify(thumb) + ")",
                            }
                          : undefined
                      }
                    >
                      {!thumb && <FileImage size={17} />}
                    </span>
                    <label className="ve-field">
                      {t(
                        image.kind === "background"
                          ? "Section background"
                          : "Project image",
                      )}
                      <select
                        aria-label={t("Project image")}
                        value={selectedPath || ""}
                        disabled={journal.uploading}
                        onChange={(e) =>
                          update(
                            "images",
                            image.id,
                            e.target.value,
                            sourceImage(
                              image.src,
                              image.sourceFile || page,
                              files,
                            ),
                          )
                        }
                      >
                        <option value="" disabled>
                          {t("Choose an image")}
                        </option>
                        {imagePaths.map((path) => (
                          <option key={path} value={path}>
                            {path}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="ve-upload" title={t("Upload image")}>
                      <Upload size={16} aria-hidden="true" />
                      <input
                        type="file"
                        aria-label={t("Upload image")}
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        disabled={journal.uploading}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          upload(file);
                        }}
                      />
                    </label>
                  </div>
                  {image.kind === "image" && (
                    <label className="ve-field">
                      {t("Image description")}
                      <input
                        value={draft.alts[image.id] ?? image.alt ?? ""}
                        onChange={(e) =>
                          update(
                            "alts",
                            image.id,
                            e.target.value,
                            image.alt || "",
                          )
                        }
                      />
                    </label>
                  )}
                </div>
              )}
              {activeTab === "section" && block && (
                <div className="ve-section">
                  <span>{block.label}</span>
                  <button
                    className="tool"
                    type="button"
                    aria-label={t("Move section up")}
                    title={t("Move section up")}
                    disabled={!block.canMoveUp || pending || journal.uploading}
                    onClick={() => apply({ id: block.id, direction: "up" })}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    className="tool"
                    type="button"
                    aria-label={t("Move section down")}
                    title={t("Move section down")}
                    disabled={
                      !block.canMoveDown || pending || journal.uploading
                    }
                    onClick={() => apply({ id: block.id, direction: "down" })}
                  >
                    <ArrowDown size={16} />
                  </button>
                </div>
              )}
              {!available.length && (
                <p className="ve-hint">
                  {t("Choose text, an image or an authored section to edit.")}
                </p>
              )}
              {(activeTab === "text" || activeTab === "image" || pending) && (
                <div className="ve-commit">
                  <Btn
                    icon="check"
                    variant="primary"
                    disabled={!pending || journal.uploading}
                    onClick={() => apply()}
                  >
                    {t("Apply")}
                  </Btn>
                  <button
                    type="button"
                    className="ve-discard"
                    disabled={!pending || journal.uploading}
                    onClick={() => dismiss("discard")}
                  >
                    {t("Discard edit")}
                  </button>
                </div>
              )}
            </>
          )}
          {status && (
            <p
              className={"ve-note" + (status.error ? " bad" : "")}
              role={status.error ? "alert" : "status"}
            >
              {t(status.message)}
            </p>
          )}
        </FloatingEditor>
      )}
    </>
  );
}
