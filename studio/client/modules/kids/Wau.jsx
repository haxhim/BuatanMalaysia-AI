import React from "react";

export const colours = [
  "#ffb51c",
  "#fc563e",
  "#ef488e",
  "#9048dc",
  "#2658d6",
  "#009edb",
  "#009e91",
  "#22326b",
];
const ink = "#22265a";
const cream = "#fff4cb";
const gold = "#ffcb38";
const coral = "#ff5239";

// Each stamp is a palette row and a motif column, independent of language.
export const original = [16, 25, 6, 9, 26, 3];
export const motifs = 4;
const eight = Array.from({ length: 8 }, (_, i) => i * 45);

export function Motif({ kind }) {
  switch (kind) {
    case 0:
      return (
        <>
          {eight.map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle})`}
              d="M0 4C-8 -5 -24 -36 0 -47C24 -36 8 -5 0 4"
            />
          ))}
          <circle r="15" fill={gold} />
          <circle r="7" fill={ink} stroke="none" />
        </>
      );
    case 1:
      return (
        <>
          <path d="M0 40Q-50 13 0 -48Q50 13 0 40Z" />
          <path
            d="M0 46V-27M0 17L-16 1M0 17L16 1M0 -6L-10 -16M0 -6L10 -16"
            fill="none"
            strokeWidth="4"
          />
        </>
      );
    case 2:
      return (
        <>
          <path d="M0-49 12-27 35-35 27-12 49 0 27 12 35 35 12 27 0 49 -12 27 -35 35 -27 12 -49 0 -27 -12 -35 -35 -12 -27Z" />
          <path d="M0-23 23 0 0 23 -23 0Z" fill={gold} />
          <circle r="6" fill={ink} stroke="none" />
        </>
      );
    default:
      return (
        <>
          {eight.slice(0, 4).map((angle) => (
            <path key={angle} transform={`rotate(${angle * 2})`} d="M0 -49L18 -23 0 -1 -18 -23Z" />
          ))}
          <path d="M0-17 17 0 0 17 -17 0Z" fill={gold} />
        </>
      );
  }
}

function Stamp({ x, y, stamp, size, angle = 0 }) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${angle}) scale(${size / 100})`}
      stroke={ink}
      fill={cream}
      strokeWidth="3.5"
    >
      <Motif kind={stamp % motifs} />
    </g>
  );
}

function Tassel({ x, y, turn = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} strokeWidth="2.8">
      <g className="bm-kids-tassel">
        <path d="M0 0V19" fill="none" />
        <path d="M-4 17Q-1 28-14 51L-6 49 1 56 6 48 13 50Q1 27 4 17Z" fill={coral} />
        <path d="M0 21L-2 44M4 27L6 43" stroke={gold} strokeWidth="2" />
        <circle cy="14" r="6.5" fill={gold} />
      </g>
    </g>
  );
}

function Rim({ shape, fill }) {
  return (
    <>
      <path d={shape} fill={fill} stroke={ink} strokeWidth="12" />
      <path d={shape} fill="none" stroke={gold} strokeWidth="6" />
      <path d={shape} fill="none" stroke={ink} strokeWidth="1.6" strokeDasharray="1 7" />
    </>
  );
}

const wing = "M0-144Q157-151 251-43Q132 32 0 2Z";
const tip = "M166-94Q204-79 239-44Q203-23 152-9Q176-46 166-94Z";
const moon = "M-165 10Q-125 83 0 65Q125 83 165 10C150 107 80 162 0 178C-80 162-150 107-165 10Z";
const spine =
  "M0-191Q38-158 39-105Q49-33 26 22Q22 48 48 78L0 109L-48 78Q-22 48-26 22Q-49-33-39-105Q-38-158 0-191Z";

function Zone({ id, paint, label, mirror, children }) {
  const interactive = paint && {
    tabIndex: 0,
    role: "button",
    "aria-label": label,
    className: "bm-kids-zone",
    onClick: () => paint(id),
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!e.repeat) paint(id);
      }
    },
  };
  return (
    <g {...interactive}>
      {children}
      {mirror && <g transform="scale(-1 1)">{children}</g>}
    </g>
  );
}

export function Wau({ design, paint, t }) {
  const fill = (i) => colours[Math.floor(design[i] / motifs)];
  return (
    <g stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <g pointerEvents="none">
        <path d="M0-196V188M-247-43Q0-222 247-43" fill="none" strokeWidth="6" />
        <path d="M-92-143Q0-177 92-143M-92-143H92" fill="none" />
        <Tassel x={-249} y={-43} turn={-9} />
        <Tassel x={249} y={-43} turn={9} />
        <Tassel x={0} y={173} />
      </g>
      <Zone id={2} paint={paint} label={t("Paint the crescent tail")}>
        <Rim shape={moon} fill={fill(2)} />
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M41 148Q111 121 145 59Q102 96 42 79" stroke={cream} strokeWidth="2.5" fill="none" />
            <Stamp x={76} y={105} size={52} angle={-22} stamp={design[2]} />
            <path d="M111 97Q102 83 133 77Q128 94 111 97" fill={gold} />
            <circle cx="100" cy="89" r="3.4" fill={cream} stroke="none" />
          </g>
        ))}
      </Zone>
      <Zone id={0} paint={paint} label={t("Paint both wings")} mirror>
        <Rim shape={wing} fill={fill(0)} />
        <path
          d="M41-131Q121-126 159-98Q177-39 146-12Q104-1 46-4"
          fill="none"
          stroke={cream}
          strokeWidth="3"
        />
        <path
          d="M49-120Q120-120 154-93Q120-81 95-103Q76-90 49-120Z
          M52-14Q100-31 145-20Q83-1 52-14Z"
          fill={gold}
        />
        <path d="M137-84Q164-78 150-37Q126-51 137-84Z" fill={cream} />
        <path d="M143-75L149-47" strokeWidth="2" />
        <circle cx="55" cy="-99" r="6.5" fill={coral} />
        <circle cx="136" cy="-32" r="5" fill={gold} />
        <Stamp x={94} y={-62} size={88} angle={24} stamp={design[0]} />
      </Zone>
      <Zone id={1} paint={paint} label={t("Paint both wingtips")} mirror>
        <path d={tip} fill={fill(1)} />
        <path d="M172-86Q181-47 162-16" fill="none" stroke={gold} strokeWidth="4" />
        <Stamp x={198} y={-48} size={52} angle={82} stamp={design[1]} />
        <circle cx="226" cy="-44" r="4" fill={gold} />
      </Zone>
      <Zone id={4} paint={paint} label={t("Paint the crown and spine")}>
        <Rim shape={spine} fill={fill(4)} />
        <path d="M0-177L12-152 0-142 -12-152Z" fill={gold} />
        <Stamp x={0} y={-128} size={46} stamp={design[4]} />
        <Stamp x={0} y={33} size={42} stamp={design[4]} />
        <circle cy="-192" r="7" fill={coral} />
      </Zone>
      <Zone id={5} paint={paint} label={t("Paint the tail centre")}>
        <Rim shape="M0 56Q73 108 0 166Q-73 108 0 56Z" fill={fill(5)} />
        <Stamp x={0} y={111} size={60} stamp={design[5]} />
      </Zone>
      <Zone id={3} paint={paint} label={t("Paint the centre medallion")}>
        <circle cy="-55" r="59" fill={gold} strokeWidth="5" />
        <circle cy="-55" r="52" fill={fill(3)} strokeWidth="3" />
        <circle cy="-55" r="48" fill="none" stroke={cream} strokeDasharray="1 7" />
        <Stamp x={0} y={-55} size={90} stamp={design[3]} />
      </Zone>
    </g>
  );
}
