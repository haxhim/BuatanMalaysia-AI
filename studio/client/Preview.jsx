import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useStudio, Icon, Empty, api } from "./ui";
import { mountProject, pageLocation } from "../public/app-runtime.js";

export function savedPreviewBase(projectId) {
  if (!projectId) return "/";
  return (
    location.pathname +
    location.search +
    "#/preview/" +
    encodeURIComponent(projectId) +
    "/"
  );
}

function locationRoute(projectId, standalone) {
  if (!projectId) return null;
  if (standalone) {
    const base = "#/preview/" + encodeURIComponent(projectId);
    if (location.hash === base) return "";
    if (location.hash.startsWith(base + "/"))
      return location.hash.slice(base.length + 1);
    return null;
  }
  const base = "#/project/" + encodeURIComponent(projectId);
  const workspace = location.hash.split("?")[0];
  if (workspace !== base && !workspace.startsWith(base + "/")) return null;
  const entry = history.state?.projectPreview;
  return entry?.id === projectId ? entry.route : "";
}

function writeRoute(projectId, standalone, route, replace) {
  // Classroom review snapshots navigate locally without changing the classroom URL.
  if (!projectId) return;
  const url = standalone ? savedPreviewBase(projectId) + route : location.href;
  const state = standalone
    ? history.state
    : {
        ...history.state,
        projectPreview: { id: projectId, route },
      };
  history[replace ? "replaceState" : "pushState"](state, "", url);
}

export function usePreviewRoute(projectId, standalone, files, beforeChange) {
  const [route, setRoute] = useState(
    () => locationRoute(projectId, standalone) ?? "",
  );
  const active = useRef(route);
  const before = useRef(beforeChange);
  useLayoutEffect(() => {
    before.current = beforeChange;
  }, [beforeChange]);
  const resolved = pageLocation(files, route);
  const output = resolved?.route ?? (standalone ? route : "");
  useEffect(() => {
    if (!projectId) return;
    function readLocation() {
      const raw = locationRoute(projectId, standalone);
      if (raw === null) return;
      const next = pageLocation(files, raw)?.route ?? (standalone ? raw : "");
      if (active.current !== next && before.current?.() === false) {
        writeRoute(projectId, standalone, active.current, true);
        return;
      }
      active.current = next;
      setRoute(next);
      if (raw !== next) writeRoute(projectId, standalone, next, true);
    }
    readLocation();
    addEventListener("popstate", readLocation);
    addEventListener("hashchange", readLocation);
    return () => {
      removeEventListener("popstate", readLocation);
      removeEventListener("hashchange", readLocation);
    };
  }, [files, projectId, standalone]);
  function navigate(raw) {
    const next = pageLocation(files, raw)?.route;
    if (next === undefined) return false;
    if (next === active.current) return true;
    if (before.current?.() === false) return false;
    writeRoute(projectId, standalone, next, false);
    active.current = next;
    setRoute(next);
    return true;
  }
  return { route: output, navigate };
}

export function Preview(props) {
  return props.route === undefined ? (
    <SavedPreview {...props} />
  ) : (
    <PreviewCanvas {...props} />
  );
}

function SavedPreview(props) {
  const { route, navigate } = usePreviewRoute(
    props.projectId,
    true,
    props.files,
  );
  return <PreviewCanvas {...props} route={route} onRouteChange={navigate} />;
}

function PreviewCanvas({
  files,
  projectId,
  refresh = 0,
  mobile = false,
  onLog,
  route: requested,
  onRouteChange,
  visual,
}) {
  const ref = useRef(null),
    callbacks = useRef({ onLog, onRouteChange, visual }),
    scroll = useRef(null),
    moveFragment = useRef(null);
  const { t, lang } = useStudio();
  const [load, setLoad] = useState(null);
  const destination = pageLocation(files, requested);
  const route = destination ? destination.path + destination.search : null;
  const hash = destination?.hash || "";
  const fragment = useRef(hash);
  useLayoutEffect(() => {
    fragment.current = hash;
    moveFragment.current?.(hash);
  }, [hash]);
  useLayoutEffect(() => {
    callbacks.current = { onLog, onRouteChange, visual };
  }, [onLog, onRouteChange, visual]);
  const builder = Boolean(visual?.model);
  const frame = useMemo(
    () => ({ files, route, projectId, refresh, lang, builder }),
    [files, route, projectId, refresh, lang, builder],
  );
  const status = load?.frame === frame ? load.status : "loading";
  useEffect(() => {
    const { files, route, projectId, lang, builder } = frame;
    if (!ref.current || route === null || !Object.hasOwn(files, "index.html"))
      return;
    let active = true,
      close,
      controller;
    // A fresh frame starts with replacement navigation. Rewriting an active srcdoc
    // would add a second history entry for the same click in the top-level browser.
    const surface = document.createElement("iframe");
    surface.title = t("Application preview");
    surface.setAttribute("sandbox", "allow-scripts allow-forms");
    surface.referrerPolicy = "no-referrer";
    ref.current.append(surface);
    const edit = callbacks.current.visual;
    const options = {
      files,
      route: route + fragment.current,
      publicBase: savedPreviewBase(projectId),
      lang,
      mediaBase: projectId
        ? "/api/projects/" + encodeURIComponent(projectId) + "/media"
        : null,
      navigate: (next) => callbacks.current.onRouteChange(next),
      request: async (action, payload) => {
        if (!projectId)
          throw Error(
            t("Open this project in the builder to use its database."),
          );
        try {
          return await api("projects/" + projectId + "/runtime", "POST", {
            action,
            payload,
          });
        } catch (error) {
          throw Error(t(error.message));
        }
      },
      log: (kind, text) => {
        if (!active) return;
        if (kind === "ready")
          setLoad((previous) =>
            previous?.frame === frame && previous.status === "error"
              ? previous
              : { frame, status: "ready" },
          );
        if (kind === "error") setLoad({ frame, status: "error" });
        callbacks.current.onLog?.(kind, text);
      },
    };
    if (builder) {
      import("../shared/visual-bridge.js")
        .then(({ mountBuilderProject }) => {
          if (!active) return;
          controller = mountBuilderProject(surface, {
            ...options,
            model: edit.model,
            scroll:
              scroll.current?.projectId === projectId &&
              scroll.current?.route === route
                ? scroll.current.pos
                : undefined,
            onEdit: (item) => callbacks.current.visual?.onEdit(item),
            onPosition: (value) => callbacks.current.visual?.onPosition(value),
            onInlineText: (value) =>
              callbacks.current.visual?.onInlineText(value),
            onApply: () => callbacks.current.visual?.onApply(),
            onDismiss: (reason) => callbacks.current.visual?.onDismiss(reason),
            onMove: (move) => callbacks.current.visual?.onMove(move),
            onReady: () => {
              if (active) {
                setLoad({ frame, status: "ready" });
                callbacks.current.visual?.onReady();
              }
            },
            onError: (error) => {
              if (active) callbacks.current.visual?.onError(error);
            },
          });
          edit.controller.current = controller;
          moveFragment.current = controller.setFragment;
        })
        .catch((error) => {
          if (!active) return;
          callbacks.current.visual?.onError(error.message);
          close = mountProject(surface, options);
          moveFragment.current = close.setFragment;
        });
    } else {
      close = mountProject(surface, options);
      moveFragment.current = close.setFragment;
    }
    return () => {
      active = false;
      moveFragment.current = null;
      if (controller) {
        scroll.current = { projectId, route, pos: controller.getScroll() };
        if (edit.controller.current === controller)
          edit.controller.current = null;
        controller.close();
      }
      close?.();
      surface.remove();
    };
  }, [frame, t]);
  if (!Object.hasOwn(files, "index.html"))
    return (
      <Empty
        icon="preview"
        title={t("Preview unavailable")}
        detail={t("Add index.html in Code to run this browser project.")}
      />
    );
  if (route === null)
    return (
      <Empty
        icon="preview"
        title={t("Preview unavailable")}
        detail={t("Page unavailable.")}
      />
    );
  return (
    <div className={"preview-frame " + (mobile ? "phone" : "")}>
      {status === "loading" && (
        <span className="preview-status">
          <Icon name="loading" size={14} />
          {t("Starting preview…")}
        </span>
      )}
      {status === "error" && (
        <span className="preview-status bad">
          {t("Preview error. Check the console.")}
        </span>
      )}
      <div ref={ref} style={{ display: "contents" }} />
    </div>
  );
}
