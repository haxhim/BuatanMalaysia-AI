import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useStudio, Icon, Empty, api } from "./ui";
import { mountProject } from "../public/app-runtime.js";

export function Preview({
  files,
  projectId,
  refresh = 0,
  mobile = false,
  onLog,
  route: controlledRoute,
  onRouteChange,
  visual,
}) {
  const ref = useRef(null),
    callbacks = useRef({ onLog, onRouteChange, visual }),
    scroll = useRef(null);
  const { t, lang } = useStudio();
  const [localRoute, setLocalRoute] = useState("index.html"),
    [load, setLoad] = useState(null);
  useLayoutEffect(() => {
    callbacks.current = { onLog, onRouteChange, visual };
  }, [onLog, onRouteChange, visual]);
  const requested = controlledRoute ?? localRoute;
  const route = Object.hasOwn(files, requested.split(/[?#]/)[0])
    ? requested
    : "index.html";
  const builder = Boolean(visual?.model);
  const frame = useMemo(
    () => ({ files, route, projectId, refresh, lang, builder }),
    [files, route, projectId, refresh, lang, builder],
  );
  const status = load?.frame === frame ? load.status : "loading";
  useEffect(() => {
    const { files, route, projectId, lang, builder } = frame;
    if (!ref.current || !Object.hasOwn(files, "index.html")) return;
    let active = true,
      close,
      controller;
    const edit = callbacks.current.visual;
    const options = {
      files,
      route,
      lang,
      mediaBase: projectId
        ? "/api/projects/" + encodeURIComponent(projectId) + "/media"
        : null,
      navigate: (next) =>
        (callbacks.current.onRouteChange || setLocalRoute)(next),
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
          controller = mountBuilderProject(ref.current, {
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
        })
        .catch((error) => {
          if (!active) return;
          callbacks.current.visual?.onError(error.message);
          close = mountProject(ref.current, options);
        });
    } else close = mountProject(ref.current, options);
    return () => {
      active = false;
      if (controller) {
        scroll.current = { projectId, route, pos: controller.getScroll() };
        if (edit.controller.current === controller)
          edit.controller.current = null;
        controller.close();
      }
      close?.();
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
      <iframe
        title={t("Application preview")}
        sandbox="allow-scripts allow-forms"
        referrerPolicy="no-referrer"
        ref={ref}
      />
    </div>
  );
}
