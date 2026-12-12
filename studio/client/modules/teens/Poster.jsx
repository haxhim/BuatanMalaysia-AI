import React, { memo, useEffect, useId, useRef } from "react";

// Paper, tile, ink, headline, petals, highlights.
export const palettes = [
  ["#5424d9", "#ad8bff", "#1c073f", "#d6ff44", "#ff76c4", "#fff7d6"],
  ["#ee512e", "#ffb786", "#341233", "#fff3d8", "#ffaedd", "#faff60"],
  ["#1033ac", "#5f94ff", "#081538", "#b4ffec", "#ff8748", "#fffce7"],
  ["#ffb6d6", "#f877ac", "#32164d", "#3e118e", "#ff532f", "#ffffba"],
  ["#11513f", "#429d7d", "#0a2830", "#ffe873", "#6ce8cc", "#fff6d6"],
];

export const motifs = [
  "00011000 00011000 00111100 01100110 11001011 11000011 01100110 00111100",
  "01100110 11100111 11011011 00111100 00111100 11011011 11100111 01100110",
  "11000001 11100011 01110111 00111110 10011100 11001000 11100001 01110011",
  "10011001 01011010 00100100 11011011 11011011 00100100 01011010 10011001",
].map((rows) => rows.replaceAll(" ", ""));

export function tilePath(bits) {
  return Array.from(bits, (bit, i) =>
    bit === "1" ? `M${i % 8} ${Math.floor(i / 8)}h1v1h-1z` : "",
  ).join("");
}

const angles = Array.from({ length: 12 }, (_, i) => i * 30);
const rings = Array.from({ length: 15 }, (_, i) => 78 + i * 6);
const glint = "M0 -1Q.06 -.08 1 0Q.06 .08 0 1Q-.06 .08 -1 0Q-.06 -.08 0 -1Z";

function Headline({ children, top, color, ink }) {
  const width = Math.min(696, Array.from(children).length * 175);
  return (
    <g transform={`translate(390 ${top}) skewX(-8) scale(1 1.16)`}>
      {[true, false].map((shadow) => (
        <text
          key={String(shadow)}
          y={shadow ? 10 : 0}
          textAnchor="middle"
          fontFamily="Arial Black, Arial, sans-serif"
          fontWeight="900"
          fontSize="200"
          letterSpacing="-6"
          textLength={width || 1}
          lengthAdjust="spacingAndGlyphs"
          paintOrder="stroke"
          strokeLinejoin="round"
          stroke={shadow ? ink : color}
          strokeWidth={shadow ? 20 : 10}
          fill={shadow ? ink : color}
        >
          {children}
        </text>
      ))}
    </g>
  );
}

// Both views follow one clock. Moving just the SVG layer avoids re-rendering the
// editor every frame and keeps the current angle in a downloaded snapshot.
export function useSpin({ speed, direction, rotation }, playing) {
  const small = useRef(null);
  const large = useRef(null);
  const angle = useRef(0);
  useEffect(() => {
    function draw() {
      const transform = `rotate(${angle.current})`;
      small.current?.setAttribute("transform", transform);
      large.current?.setAttribute("transform", transform);
    }
    if (!playing) {
      angle.current = rotation;
      draw();
      return;
    }
    let previous, frame;
    function tick(now) {
      if (previous !== undefined) {
        angle.current = (angle.current + (now - previous) * speed * direction * 0.006) % 360;
        draw();
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, direction, rotation]);
  return { small, large, angle };
}

function Disc({ layer, rotation, petal, ink, bright, paper, star, leaf }) {
  return (
    <g ref={layer} transform={`rotate(${rotation})`}>
      {angles.map((a) => <use key={a} href={leaf} transform={`rotate(${a})`} />)}
      <circle r="177" fill={ink} stroke={bright} strokeWidth="5" />
      {rings.map((r) => (
        <circle key={r} r={r} fill="none" stroke={star} strokeWidth={r % 24 === 0 ? 2 : 1.2} opacity=".44" />
      ))}
      <g fill="none" stroke={bright} strokeWidth="5" strokeLinecap="round">
        <path d="M-136 -40A142 142 0 0 1 -66 -126M-113 -42A121 121 0 0 1 -87 -83" />
        <path d="M147 14A148 148 0 0 1 95 113M122 26A125 125 0 0 1 73 101" />
      </g>
      <circle r="68" fill={petal} stroke={ink} strokeWidth="5" />
      {angles.filter((a) => a % 60 === 0).map((a) => (
        <ellipse key={a} cy="-31" rx="12" ry="26" fill={ink} transform={`rotate(${a})`} />
      ))}
      <circle r="14" fill={bright} stroke={ink} strokeWidth="5" />
      <circle r="5" fill={paper} />
      <path d={glint} fill={bright} transform="translate(87 -75) scale(31)" />
    </g>
  );
}

export const Poster = memo(function Poster({ design, label, layer, svgRef }) {
  const id = "batik" + useId().replace(/[^a-z0-9]/gi, "");
  const [paper, tile, ink, type, petal, bright] = palettes[design.palette];
  const { pattern, rotation } = design;
  const [title, subtitle, heading, footer] = [design.title, design.subtitle, design.heading, design.footer]
    .map((text) => text.trim().toUpperCase());
  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      width="1600"
      height="2000"
      viewBox="0 0 800 1000"
      role="img"
      aria-label={label}
      fontFamily="Arial, sans-serif"
      fontWeight="bold"
    >
      <defs>
        <pattern id={id + "dots"} width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.6" fill={ink} opacity=".32" />
        </pattern>
        <pattern id={id + "tiles"} width="252" height="252" patternUnits="userSpaceOnUse">
          <path id={id + "mark"} fill={tile} d={tilePath(pattern)} transform="translate(7 7) scale(14)" />
          <use href={"#" + id + "mark"} transform="translate(252 0) scale(-1 1)" />
          <use href={"#" + id + "mark"} transform="translate(0 252) scale(1 -1)" />
          <use href={"#" + id + "mark"} transform="translate(252 252) scale(-1 -1)" />
        </pattern>
        <g id={id + "leaf"} stroke={ink} strokeWidth="5" strokeLinejoin="round">
          <path d="M0 -153Q-124 -215 0 -285Q124 -215 0 -153Z" fill={petal} />
          <path d="M0 -154Q-70 -221 0 -265Q70 -221 0 -154Z" fill="none" strokeWidth="3" />
          <path d="M0 -160Q-43 -205 0 -246Q43 -205 0 -160Z" fill={bright} />
          <path d="M0 -178Q-21 -201 0 -227Q21 -201 0 -178Z" fill={ink} />
          <circle cy="-244" r="5" fill={ink} stroke="none" />
          <g transform="rotate(15)">
            <path d="M0 -149Q-34 -190 0 -251Q34 -190 0 -149" fill={type} />
            <path d="M0 -176V-218" strokeWidth="4" />
            <circle cy="-267" r="7" fill={type} strokeWidth="3" />
          </g>
        </g>
        <g id={id + "wave"} fill="none" strokeWidth="5" stroke={bright}>
          {[11, 16, 8, 20, 11, 6, 14, 9, 17, 12, 6].map((h, i) => (
            <path key={i} d={`M${i * 9} ${-h}v${2 * h}`} />
          ))}
        </g>
      </defs>
      <rect width="800" height="1000" fill={paper} />
      <rect width="800" height="1000" fill={`url(#${id}dots)`} />
      <g transform="translate(22 248)">
        <rect width="756" height="504" fill={`url(#${id}tiles)`} />
      </g>
      <g fill={bright} textAnchor="middle" letterSpacing="4" fontSize="23">
        <use href={"#" + id + "wave"} x="41" y="43" />
        <use href={"#" + id + "wave"} x="669" y="43" />
        <text y="51" x="400" textLength={Math.min(468, Array.from(heading).length * 20) || 1} lengthAdjust="spacingAndGlyphs">{heading}</text>
        <path d="M40 941H760" fill="none" stroke={bright} strokeWidth="3" />
        <path d={glint} transform="translate(55 968) scale(17)" />
        <path d={glint} transform="translate(745 968) scale(17)" />
        <text y="976" x="400" textLength={Math.min(614, Array.from(footer).length * 20) || 1} lengthAdjust="spacingAndGlyphs">{footer}</text>
      </g>
      <Headline top={250} color={type} ink={ink}>{title}</Headline>
      <g transform="translate(400 500)">
        <Disc {...{ layer, rotation, ink, bright, paper, petal }} star={tile} leaf={"#" + id + "leaf"} />
      </g>
      <Headline top={906} color={type} ink={ink}>{subtitle}</Headline>
      {[[136, 347, 62], [648, 658, 74], [702, 600, 29], [81, 405, 25]].map(([x, y, size]) => (
        <path key={x} d={glint} transform={`translate(${x} ${y}) scale(${size})`} fill={bright} stroke={ink} strokeWidth=".05" />
      ))}
    </svg>
  );
});

export async function downloadPoster(svg, format, filename) {
  const source = new XMLSerializer().serializeToString(svg);
  let blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  if (format === "png") {
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext("2d").drawImage(image, 0, 0);
      blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename + "." + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
