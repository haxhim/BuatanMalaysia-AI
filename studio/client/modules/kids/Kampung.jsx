import React from "react";

function Palm({ x, y, scale = 1, side = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale * side} ${scale})`}>
      <path d="M-8 0Q-7-74 21-129Q2-58 9 0" fill="#945537" />
      <path
        d="M-3-15L4-20M-3-37L4-40M0-61L8-65M7-87L13-90M14-106L19-109"
        fill="none"
        stroke="#e39248"
        strokeWidth="4"
      />
      <g transform="translate(20 -125)">
        {[-106, -62, -16, 42, 96, 143].map((turn, i) => (
          <path
            key={turn}
            transform={`rotate(${turn}) scale(${i === 0 ? 0.68 : 1} 1)`}
            fill={["#0f8969", "#087e69", "#39ad62", "#0d8465", "#06695b", "#075c56"][i]}
            d="M-3 0Q14-43 64-22Q48-24 42-18L34-23 37-17 29-14 20-19 23-11Q4-7-3 0"
          />
        ))}
        <circle r="7" fill="#c47b31" />
        <circle cx="-9" cy="3" r="6" fill="#9d5927" />
      </g>
    </g>
  );
}

function House() {
  return (
    <g transform="translate(17 403)">
      <path stroke="#845038" strokeWidth="6" d="M18 43V76M58 43V76M82 43V76M130 43V76" />
      <path fill="#ed8c46" d="M12 28L41-6H133V60H12Z" />
      <path fill="#a85838" d="M70 24H137V60H70Z" />
      <path fill="#683748" d="M0 30L41-13L82 30H71L41 0L11 30Z" />
      <path fill="#df4a30" d="M41-13H115L154 30H82Z" />
      <path d="M41-13H115L154 30H82Z" fill="none" stroke="#882c36" strokeWidth="3" />
      <path d="M54-9L82 22M73-9L101 22M92-9L120 22M108-9L136 22" stroke="#ff8d55" strokeWidth="3" />
      <path fill="#473b50" d="M31 27H51V60H31ZM78 34H94V51H78ZM109 34H125V51H109Z" />
      <path d="M40 27V60M86 34V51M117 34V51M7 59H143" stroke="#ffbd6c" strokeWidth="3" />
      <path d="M26 64H54M21 70H53M16 76H52" stroke="#a36a47" strokeWidth="4" />
      <circle cx="41" cy="14" r="5" fill="#663647" />
    </g>
  );
}

function Cloud({ x, y, scale }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        fill="#fff"
        d="M0 0Q5-19 23-19Q27-44 55-39C63-94 147-87 147-33Q176-40 184-17Q207-19 213 0Z"
      />
      <path d="M23 11H109M124 11H155" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function Rice({ x, side }) {
  return (
    <g transform={`translate(${x} 616) scale(${side} 1)`}>
      {[-45, -14, 16, 41, 69].map((turn, i) => (
        <g key={turn} transform={`rotate(${turn}) scale(${1 - i * 0.07})`}>
          <path d="M1 0Q-18-27-22-89Q10-54 5 0" fill={i % 2 ? "#219754" : "#007251"} />
          <path d="M0 0Q14-61 1-128" stroke="#6b9929" strokeWidth="4" fill="none" />
          {[0, 1, 2, 3].map((n) => (
            <path
              key={n}
              fill={n % 2 ? "#ffbb20" : "#ffe36c"}
              transform={`translate(${7 - n} ${-61 - n * 14})`}
              d="M0 0Q-13-3-13-19Q-1-17 0 0Q1-14 13-20Q15-3 0 0"
            />
          ))}
        </g>
      ))}
    </g>
  );
}

// Keep the horizon continuous and the sun, house and palms in proportion on tall screens.
export function Kampung({ id }) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#5dccff" />
          <stop offset=".58" stopColor="#b4edff" />
          <stop offset=".78" stopColor="#fff4c7" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
      <svg width="100%" height="100%" viewBox="0 0 900 600" preserveAspectRatio="xMinYMin meet">
        <g transform="translate(115 142)">
          <circle r="66" fill="#fff9c9" opacity=".23" />
          <path
            d="M0-68V-82M0 68V82M68 0H82M-68 0H-82M48 48L58 58M48-48L58-58M-48-48L-58-58M-48 48L-58 58"
            stroke="#fffa9c"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle r="53" fill="#ffb91d" />
          <circle cy="-4" r="49" fill="#ffe34a" />
          <g fill="#663a37">
            <ellipse cx="-17" cy="-2" rx="4.3" ry="7" />
            <ellipse cx="17" cy="-2" rx="4.3" ry="7" />
          </g>
          <path d="M-8 9Q0 21 8 9" fill="none" stroke="#663a37" strokeWidth="4" strokeLinecap="round" />
          <path d="M-31 10H-25M25 10H31" stroke="#ff9454" strokeWidth="10" strokeLinecap="round" />
          <path
            d="M-31-25Q-24-36-10-37"
            fill="none"
            stroke="#fff5a3"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </g>
      </svg>
      <svg width="100%" height="100%" viewBox="0 0 900 600" preserveAspectRatio="none">
        <g className="bm-kids-clouds">
          <Cloud x={-74} y={225} scale={1.05} />
          <Cloud x={730} y={171} scale={1.1} />
          <Cloud x={672} y={275} scale={0.51} />
          <Cloud x={16} y={315} scale={0.62} />
        </g>
        <path
          d="M699 200q13-6 21 7q3-14 18-15M753 219q10-3 16 6q2-9 12-11M806 258q14-3 21 9q6-11 18-12"
          fill="none"
          stroke="#2980b5"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M0 340Q118 327 292 425Q390 393 523 414Q681 305 900 340V600H0Z" fill="#86d6c7" />
        <path d="M0 391Q158 336 341 451Q510 444 693 381Q810 333 900 304V600H0Z" fill="#50beb1" />
        <path d="M0 362Q139 374 296 459Q488 486 658 435Q788 389 900 433V600H0Z" fill="#2ba288" />
        <path d="M0 449Q242 432 501 461Q701 435 900 402V600H0Z" fill="#89ce40" />
        <path d="M0 433Q232 460 421 491Q694 427 900 448V600H0Z" fill="#cee743" />
        <path d="M0 472Q264 464 464 500Q712 462 900 473V600H0Z" fill="#9ad647" />
        <path d="M0 506Q308 519 529 490Q771 458 900 499V600H0Z" fill="#f7da33" />
        <path d="M0 544Q385 477 900 547V600H0Z" fill="#a0ce2d" />
        <path d="M0 564L417 510L149 600H0ZM900 559L496 510L805 600H900Z" fill="#66b739" />
        <path
          d="M0 493L149 497M716 483L856 480M65 518L241 513M550 464L702 451M603 512L811 523"
          stroke="#fff380"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M0 527Q242 560 440 602H0ZM900 538Q716 521 530 600H900Z" fill="#3caa55" />
      </svg>
      <svg width="100%" height="100%" viewBox="0 0 900 600" preserveAspectRatio="xMinYMax meet">
        <Palm x={171} y={474} scale={0.84} />
        <Palm x={179} y={476} scale={0.54} side={-1} />
        <House />
        <Rice x={38} side={1} />
      </svg>
      <svg width="100%" height="100%" viewBox="0 0 900 600" preserveAspectRatio="xMaxYMax meet">
        <Palm x={815} y={466} scale={1.1} side={-1} />
        <Palm x={826} y={470} scale={0.75} />
        <Rice x={872} side={-1} />
      </svg>
    </g>
  );
}
