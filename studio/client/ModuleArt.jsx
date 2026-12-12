import React from "react";

// Small, self-contained scenes. All artwork is served by the Studio host.
function Spark({ x, y, r = 9, color = "#fff8de" }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${r / 10})`}
      fill={color}
      d="M0-12Q1-1 10 0 1 1 0 12Q-1 1-10 0-1-1 0-12Z"
    />
  );
}
function Holiday() {
  return (
    <>
      <circle cx="161" cy="75" r="68" fill="#fff7c6" />
      <path d="M43 140q41-47 92-15 71-59 133-31v92H0Z" fill="#f99848" />
      <path d="M34 176q75-53 130-21 42-41 120-39v68Z" fill="#108e90" />
      <path
        d="M13 62q3-9 15-7 6-28 30-8 12-3 18 15M177 39q4-8 14-7 7-21 23-5 17-4 22 12"
        fill="#fffce6"
      />
      <g stroke="#34346a" strokeWidth="2" strokeLinejoin="round">
        <path d="M203 77c21 26-65 5-81 66" fill="none" />
        <g transform="translate(198 48) rotate(24)">
          <path
            d="M-46 0Q-26-19 0-31 26-19 46 0Q24 14 10 11L0 30-10 11Q-24 14-46 0Z"
            fill="#fc5441"
          />
          <path
            d="M-32 0Q-21 31 0 22 21 31 32 0Q32 31 0 40-32 31-32 0Z"
            fill="#1185ad"
          />
          <path d="M0-31V38M-46 0H46M-19-22Q0-38 19-22" fill="none" />
          <path d="M0-23 6-6 22 0 6 6 0 21-6 6-22 0-6-6Z" fill="#ffdf58" />
          <circle r="5" fill="#feffdc" />
        </g>
      </g>
      <image
        className="mx-float"
        href="/brand/mascot-3d.png"
        x="26"
        y="23"
        width="153"
        height="157"
      />
      <Spark x={26} y={99} />
      <Spark x={116} y={17} r={6} />
      <Spark x={212} y={113} r={11} />
    </>
  );
}
function Pop() {
  return (
    <>
      <path d="M84-24 244 82 172 213 10 119Z" fill="#8652f3" />
      <g transform="translate(145 82) rotate(17)">
        {Array.from({ length: 11 }, (_, i) => (
          <ellipse
            key={i}
            rx={92 - i * 3}
            ry={59 - i * 3}
            transform={`rotate(${i * 10})`}
            fill="none"
            stroke="#d0b8ff"
            opacity=".65"
          />
        ))}
      </g>
      <g transform="translate(162 70) rotate(-32)">
        <circle r="61" fill="#241840" stroke="#ffabdf" strokeWidth="3" />
        {[56, 50, 46, 39, 35, 31].map((r) => (
          <circle key={r} r={r} fill="none" stroke="#bba8ff" opacity=".48" />
        ))}
        <path
          d="M-53-19Q-45-46-17-53L-5-15-15-7Zm106 38Q45 46 17 53L5 15 15 7Z"
          fill="#dac4ff"
          opacity=".28"
        />
        <circle r="23" fill="#ffaad7" />
        <circle r="15" fill="#ff577b" />
        <circle r="5" fill="#261c48" />
      </g>
      <g
        transform="translate(94 101) rotate(-13)"
        stroke="#26183f"
        strokeWidth="3"
      >
        <rect x="-61" y="-37" width="127" height="84" rx="10" fill="#292042" />
        <rect x="-64" y="-41" width="127" height="83" rx="9" fill="#d1fa5b" />
        <rect x="-55" y="-31" width="109" height="52" rx="6" fill="#fffbe4" />
        <path d="M-53-19H52M-53 8H52" stroke="#ff5987" strokeWidth="7" />
        <rect x="-42" y="-16" width="82" height="24" rx="12" fill="#32234f" />
        {[-28, 26].map((x) => (
          <circle
            key={x}
            cx={x}
            cy="-4"
            r="8"
            fill="#faf8e8"
            stroke="#ac99ea"
            strokeDasharray="4 3"
          />
        ))}
        <path d="M-39 42-35 28H34L38 42Z" fill="#91c536" />
        <path d="M-22 35H-16M15 35H21" />
      </g>
      <path
        d="m189 94 36-8-14 24 17-3-47 49 11-32-20 4Z"
        stroke="#24163e"
        strokeWidth="3"
        fill="#ecff65"
      />
      <Spark x={43} y={34} r={15} color="#e5ff6a" />
      <Spark x={21} y={53} r={5} />
      <Spark x={225} y={35} r={10} />
    </>
  );
}
function Campus() {
  return (
    <>
      <circle cx="161" cy="84" r="70" fill="#fff2b2" />
      <path d="M0 172Q52 103 130 124L252 84V180H0Z" fill="#31b5c1" />
      <path
        d="M31 49q12-4 16 6 6-11 17-9m120-19q9-4 15 3 3-8 12-6"
        fill="none"
        stroke="#164673"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g transform="translate(56 3)" strokeLinejoin="round">
        <path fill="#20496d" d="M0 85 82 36 164 85V96H0Z" />
        <path fill="#ff906b" d="M4 81 82 29 161 81Z" />
        <path
          d="M-5 84 82 26 169 84M7 90H156"
          fill="none"
          stroke="#f9fbef"
          strokeWidth="7"
        />
        <circle
          cx="82"
          cy="61"
          r="14"
          fill="#fff9db"
          stroke="#214971"
          strokeWidth="3"
        />
        <path
          d="M82 52V61L88 65"
          stroke="#214971"
          strokeWidth="2"
          fill="none"
        />
        <rect x="6" y="95" width="152" height="64" fill="#14416c" />
        {[11, 38, 65, 92, 119, 146].map((x) => (
          <g transform={`translate(${x} 93)`} key={x}>
            <path d="M-2 0H16V6H13V55H16V60H-2V55H1V6H-2Z" fill="#fff6dc" />
            <path d="M8 6H13V55H8Z" fill="#b8dfdf" />
          </g>
        ))}
        <path d="M0 153H164V160H0Z" fill="#fff6dc" />
        <path d="M-8 160H171V172H-8Z" fill="#1a5182" />
      </g>
      <path
        d="M17 178q-15-18 8-23-6-18 15-17 16-44 41-2 22-8 22 13 22-1 24 29Z"
        fill="#147f86"
      />
      <path d="M169 177q9-29 26-25 7-19 21-11-3-33 38-35v73Z" fill="#116376" />
      <Spark x={81} y={24} r={9} />
      <Spark x={224} y={72} r={13} />
    </>
  );
}
function Shop() {
  return (
    <>
      <circle cx="139" cy="93" r="78" fill="#b9f9d4" />
      <g fill="none" stroke="#fff" opacity=".35">
        {[90, 102, 114].map((r) => (
          <circle key={r} cx="139" cy="93" r={r} />
        ))}
      </g>
      <g stroke="#103d40" strokeWidth="3" strokeLinejoin="round">
        <path d="M63 41H205V153H63Z" fill="#ffe7af" />
        <path d="M142 85H185V153H142Z" fill="#22877c" />
        <path d="M78 85H131V122H78Z" fill="#76cac1" />
        <path
          d="M88 112 102 96M99 113 113 97M152 125V119"
          stroke="#fdffe4"
          strokeLinecap="round"
        />
        <path d="M60 35H206L220 74H46Z" fill="#fff7db" />
        {Array.from({ length: 7 }, (_, i) => (
          <path
            key={i}
            d={`M${60 + 20.85 * i} 35h20.85L${46 + 24.85 * (i + 1)} 74a12.425 12.425 0 0 1-24.85 0Z`}
            fill={i % 2 ? "#fff7db" : "#f77b48"}
          />
        ))}
        <g transform="rotate(-9 58 128)">
          <path
            d="M15 113 50 101 88 113 88 151 53 166 15 154Z"
            fill="#ffcd65"
          />
          <path d="M15 113 53 125 88 113M53 125V166" fill="none" />
          <path
            d="M32 107 68 119 68 131 76 128 76 117 41 104Z"
            fill="#fbf4de"
            strokeWidth="1"
          />
        </g>
        <g transform="translate(197 124) rotate(8)">
          <circle r="32" fill="#e2ff91" />
          <path
            d="M-17 11-4-3 2 3 15-12M2-12H15V0"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
      </g>
      <Spark x={28} y={69} r={11} />
      <Spark x={223} y={19} r={8} />
    </>
  );
}
export default function ModuleArt({ workspace }) {
  const Scene =
    {
      kids: Holiday,
      teens: Pop,
      uni: Campus,
      business: Shop,
      accounting: Shop,
      marketing: Pop,
    }[workspace] || Campus;
  return (
    <svg
      className="mx-art"
      viewBox="0 0 248 176"
      aria-hidden="true"
      focusable="false"
    >
      <Scene />
    </svg>
  );
}
