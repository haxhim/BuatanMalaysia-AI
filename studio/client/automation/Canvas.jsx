import React, { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  CalendarClock,
  MousePointerClick,
  ShoppingBag,
  MessageSquareText,
  TextCursorInput,
  GitBranch,
  Sparkles,
  Inbox,
  Minus,
  Plus,
  Maximize,
  Network,
  Undo2,
  Redo2,
  LayoutTemplate,
  Container,
  X,
  Check,
  Unplug,
  GripVertical,
  ArrowUpRight,
  ArrowDown,
} from "lucide-react";
import { useStudio } from "../ui";
import {
  presetCount,
  transformOperations,
  nameOf,
  portLabels,
  ports,
  triggers,
  detailFor,
  coords,
  targets,
} from "./flow";
const symbols = {
  transform: TextCursorInput,
  manual: MousePointerClick,
  schedule: CalendarClock,
  enquiry: MessageSquareText,
  order: ShoppingBag,
  format: TextCursorInput,
  condition: GitBranch,
  ai: Sparkles,
  inbox: Inbox,
};

export function Mark({ type, size = 20 }) {
  const Icon = symbols[type] || ArrowDownToLine;
  return (
    <span className={"ba-mark ba-" + type}>
      <Icon aria-hidden="true" size={size} strokeWidth={1.9} />
    </span>
  );
}
export function IconButton({ icon: Icon, label, ...props }) {
  return (
    <button type="button" className="ba-icon" aria-label={label} title={label} {...props}>
      <Icon size={17} aria-hidden="true" />
    </button>
  );
}

const W = 194,
  H = 100;
const project = (n, tall) => (tall ? { x: n.y * 1.26, y: n.x * 0.655 } : { x: n.x, y: n.y });
const invert = (p, tall) => (tall ? coords(p.y / 0.655, p.x / 1.26) : coords(p.x, p.y));
function outlet(point, port, tall) {
  const side = port === "yes" ? -1 : port === "no" ? 1 : 0;
  return tall
    ? { x: point.x + side * 43, y: point.y + H / 2 }
    : { x: point.x + W / 2, y: point.y + side * 21 };
}
const inlet = (p, tall) => (tall ? { x: p.x, y: p.y - H / 2 } : { x: p.x - W / 2, y: p.y });

function curve(a, b, tall) {
  const d = Math.max(35, Math.abs(tall ? b.y - a.y : b.x - a.x) * 0.52);
  return (
    "M" +
    a.x +
    " " +
    a.y +
    " C" +
    [
      a.x + (tall ? 0 : d),
      a.y + (tall ? d : 0),
      b.x - (tall ? 0 : d),
      b.y - (tall ? d : 0),
      b.x,
      b.y,
    ].join(" ")
  );
}

function fit(nodes, w, h, tall) {
  const pts = nodes.map((n) => project(n, tall));
  const xs = pts.map((p) => p.x),
    ys = pts.map((p) => p.y);
  const right = Math.max(...xs),
    bottom = Math.max(...ys),
    left = Math.min(...xs),
    top = Math.min(...ys);
  const z = Math.max(
    0.12,
    Math.min(1.06, (w - 60) / (right - left + W), (h - 168) / (bottom - top + H)),
  );
  return { z, x: (w - (right + left) * z) / 2, y: (h - (top + bottom) * z) / 2 };
}

export function Canvas({
  flow,
  selected,
  select,
  move,
  connect,
  insert,
  arrange,
  undo,
  redo,
  templates,
  docker,
  steps,
  locked,
  source,
  setSource,
  mobileControls,
}) {
  const { t, data } = useStudio();
  const canvas = useRef(null),
    gesture = useRef(null);
  const [size, resize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState(null),
    [drag, setDrag] = useState(null),
    [line, setLine] = useState(null);
  const { w, h } = size,
    tall = w < 630;
  const camera = view || fit(flow.nodes, w, h, tall);
  const { x, y, z } = camera;
  const locate = ({ clientX, clientY }) => {
    const rect = canvas.current.getBoundingClientRect();
    return { x: (clientX - rect.left - x) / z, y: (clientY - rect.top - y) / z };
  };
  const point = (n) => (n.id === drag?.id ? drag : project(n, tall));
  const points = new Map(flow.nodes.map((n) => [n.id, point(n)]));
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: r }]) => {
      resize({ w: r.width, h: r.height });
      setView(null);
    });
    observer.observe(canvas.current);
    return () => observer.disconnect();
  }, []);
  const zoom = (factor) => {
    const nz = Math.max(0.12, Math.min(2, z * factor));
    setView({ x: w / 2 + ((x - w / 2) * nz) / z, y: h / 2 + ((y - h / 2) * nz) / z, z: nz });
  };
  const begin = (e, kind, node, port) => {
    e.stopPropagation();
    if (e.button !== 0 || !e.isPrimary || gesture.current || (locked && kind !== "pan")) return;
    delete e.currentTarget.dataset.dragged;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      handle: e.currentTarget,
      kind,
      node,
      port,
      camera,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origin: node && point(node),
    };
  };
  function update(e) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.startX,
      dy = e.clientY - g.startY;
    if (!g.moved && Math.hypot(dx, dy) < 4) return;
    g.moved = true;
    g.handle.dataset.dragged = "yes";
    if (g.kind === "pan") setView({ ...g.camera, x: g.camera.x + dx, y: g.camera.y + dy });
    if (g.kind === "move") {
      setView(g.camera);
      setDrag({ id: g.node.id, x: g.origin.x + dx / g.camera.z, y: g.origin.y + dy / g.camera.z });
    }
    if (g.kind === "line") setLine({ from: g.node.id, port: g.port, target: locate(e) });
  }
  function end(e) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    setDrag(null);
    setLine(null);
    if (e.type === "pointercancel" || locked) return;
    if (g.kind === "pan" && !g.moved) {
      select(null);
      return;
    }
    if (g.kind === "move" && g.moved) {
      move(
        g.node.id,
        invert(
          {
            x: g.origin.x + (e.clientX - g.startX) / g.camera.z,
            y: g.origin.y + (e.clientY - g.startY) / g.camera.z,
          },
          tall,
        ),
      );
    }
    if (g.kind === "line" && g.moved) {
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-node]")
        ?.dataset.node;
      if (target && target !== g.node.id) connect(g.node.id, g.port, target);
    }
  }
  function choose(n) {
    if (source) connect(source.from, source.port, n.id);
    else select(n.id);
  }
  const picking = line || source;
  const available = picking ? targets(flow, picking.from) : [];
  const drop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const type = e.dataTransfer.getData("application/buma-step");
    if (!locked && (Object.hasOwn(symbols, type) || transformOperations.includes(type))) {
      setView(camera);
      const edge = e.target.closest("[data-wire]")?.dataset.wire;
      insert(type, invert(locate(e), tall), edge ? flow.edges[Number(edge)] : null);
    }
  };
  const startWire = (n, port) =>
    setSource(source?.from === n.id && source.port === port ? null : { from: n.id, port });
  return (
    <div className={"ba-canvas" + (tall ? " ba-vertical" : "")}>
      <div
        className="ba-viewport"
        ref={canvas}
        role="region"
        aria-label={t("Workflow canvas")}
        style={{
          backgroundPosition: x + "px " + y + "px",
          backgroundSize: Math.max(z * 20, 11) + "px " + Math.max(z * 20, 11) + "px",
        }}
        onPointerDown={(e) => begin(e, "pan")}
        onPointerMove={update}
        onPointerUp={end}
        onPointerCancel={end}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("application/buma-step")) {
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
          }
        }}
        onDrop={drop}
        onKeyDown={(e) => {
          if (e.key === "Escape") select(null);
        }}
      >
        <div
          className="ba-plane"
          style={{
            visibility: w ? "visible" : "hidden",
            transform: "translate(" + x + "px," + y + "px) scale(" + z + ")",
          }}
        >
          <svg className="ba-cables" width={1} height={1} aria-hidden="true">
            {flow.edges.map((e) => (
              <path
                key={e.from + ":" + e.port}
                className={"ba-" + e.port}
                d={curve(outlet(points.get(e.from), e.port, tall), inlet(points.get(e.to), tall), tall)}
              />
            ))}
            {line && (
              <path
                className="ba-drawing"
                d={curve(outlet(points.get(line.from), line.port, tall), line.target, tall)}
              />
            )}
          </svg>
          {flow.edges.map((e, index) => {
            const from = outlet(points.get(e.from), e.port, tall),
              to = inlet(points.get(e.to), tall);
            const title =
              t("Disconnect") +
              " · " +
              t(portLabels[e.port]) +
              " → " +
              t(nameOf(flow.nodes.find((n) => n.id === e.to)));
            const Arrow = tall ? ArrowDown : ArrowUpRight;
            return (
              <button
                key={e.from + ":" + e.port}
                aria-label={title}
                title={title}
                data-wire={index}
                disabled={locked}
                className={"ba-edge ba-" + e.port}
                style={{ left: (from.x + to.x) / 2, top: (from.y + to.y) / 2 }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => connect(e.from, e.port, "")}
              >
                {e.port !== "next" ? (
                  <span>{t(portLabels[e.port])}</span>
                ) : (
                  <Arrow className="ba-edge-direction" size={14} />
                )}
                <X size={13} />
              </button>
            );
          })}
          {flow.nodes.map((n) => {
            const p = point(n),
              isTrigger = triggers.includes(n.type),
              isSelected = n.id === selected;
            const status = steps?.find((s) => s.node === n.id)?.status;
            const caption = detailFor(n, t, data.projects);
            const active = picking && available.some((v) => v.id === n.id);
            return (
              <div
                key={n.id}
                data-node={n.id}
                data-type={n.type}
                className={
                  "ba-node ba-" +
                  n.type +
                  (isSelected ? " selected" : "") +
                  (active ? " compatible" : "") +
                  (status ? " ba-ran ba-" + status : "") +
                  (drag?.id === n.id ? " moving" : "")
                }
                style={{ width: W, height: H, left: p.x - W / 2, top: p.y - H / 2 }}
              >
                <button
                  className="ba-node-body"
                  aria-pressed={isSelected}
                  disabled={locked}
                  onPointerDown={(e) => begin(e, "move", n)}
                  onClick={(e) => {
                    if (!e.detail || !e.currentTarget.dataset.dragged) choose(n);
                    delete e.currentTarget.dataset.dragged;
                  }}
                  onKeyDown={(e) => {
                    const delta = {
                      ArrowUp: [0, -12],
                      ArrowDown: [0, 12],
                      ArrowLeft: [-12, 0],
                      ArrowRight: [12, 0],
                    }[e.key];
                    if (delta) {
                      e.preventDefault();
                      setView(camera);
                      move(n.id, invert({ x: p.x + delta[0], y: p.y + delta[1] }, tall));
                    }
                  }}
                  title={caption}
                >
                  <Mark type={n.type} />
                  <b>{t(nameOf(n))}</b>
                  {status ? (
                    <span
                      className="ba-step-status"
                      title={t(status === "failed" ? "Failed" : "Completed")}
                    >
                      {status === "failed" ? <X size={13} /> : <Check size={13} />}
                    </span>
                  ) : (
                    <GripVertical className="ba-grip" size={15} aria-hidden="true" />
                  )}
                  <small>{caption}</small>
                </button>
                {!isTrigger && (
                  <button
                    className="ba-socket ba-in"
                    aria-label={t("Input") + " · " + t(nameOf(n))}
                    disabled={locked}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => choose(n)}
                  />
                )}
                {ports(n.type).map((port) => {
                  const action = t("Connect") + " · " + t(nameOf(n)) + " · " + t(portLabels[port]);
                  return (
                    <button
                      className={"ba-socket ba-out ba-" + port}
                      key={port}
                      disabled={locked}
                      title={action}
                      aria-label={action}
                      aria-pressed={source?.from === n.id && source.port === port}
                      onPointerDown={(e) => begin(e, "line", n, port)}
                      onClick={(e) => {
                        if (!e.detail || !e.currentTarget.dataset.dragged) startWire(n, port);
                        delete e.currentTarget.dataset.dragged;
                      }}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="ba-north">
        <button className="ba-float ba-templates" disabled={locked} onClick={templates}>
          <LayoutTemplate size={16} />
          {t("Templates")}
          <span aria-hidden="true" className="ba-count">
            {presetCount}
          </span>
        </button>
        <button
          className="ba-float ba-docker"
          disabled={locked}
          onClick={docker}
          title={t("Export Docker preset")}
          aria-label={t("Export Docker preset")}
        >
          <Container size={16} />
          <span>Docker</span>
        </button>
        <div className="ba-float">
          <IconButton icon={Undo2} label={t("Undo")} onClick={undo} disabled={!undo || locked} />
          <IconButton icon={Redo2} label={t("Redo")} onClick={redo} disabled={!redo || locked} />
        </div>
      </div>
      {source && (
        <div role="status" className="ba-pick ba-float">
          <Unplug size={16} />
          {t("Choose a step to connect or add one.")}
          <IconButton icon={X} label={t("Cancel")} onClick={() => setSource(null)} />
        </div>
      )}
      <div className="ba-south">
        <div className="ba-float">
          <IconButton icon={Minus} label={t("Zoom out")} onClick={() => zoom(0.8)} />
          <button className="ba-percent" title={t("Reset zoom")} onClick={() => zoom(1 / z)}>
            {Math.round(z * 100)}%
          </button>
          <IconButton icon={Plus} label={t("Zoom in")} onClick={() => zoom(1.25)} />
          <i />
          <IconButton icon={Maximize} label={t("Fit workflow")} onClick={() => setView(null)} />
          <IconButton icon={Network} label={t("Auto arrange")} onClick={arrange} disabled={locked} />
        </div>
        {mobileControls}
      </div>
    </div>
  );
}
