// Original cut-paper characters. All paths are included in the editable HTML.
const faces = {
  deer: `<path d="M40 34Q4 35 9 4Q32 4 40 34M60 34Q96 35 91 4Q68 4 60 34" fill="#cd7333"/>
    <path d="M25 30Q50 8 75 30L87 64Q50 107 13 64Z" fill="#e9964a"/>
    <path d="M45 32l5 12 5-12M20 62Q49 41 80 62Q50 109 20 62" fill="#ffe4ac" stroke="none"/>`,
  tiger: `<g fill="#f88b2f"><circle cx="20" cy="24" r="15"/><circle cx="80" cy="24" r="15"/>
    <rect x="9" y="16" width="82" height="68" rx="32"/></g>
    <path fill="#42253b" d="M49 16l2 18 5-18M30 20l9 10-2-12M69 20l-9 10 2-12M10 50l10 5-10 3M90 50l-10 5 10 3"/>
    <ellipse cx="50" cy="67" rx="23" ry="15" fill="#fff5cb" stroke="none"/>`,
  otter: `<g fill="#915531"><circle cx="20" cy="37" r="13"/><circle cx="80" cy="37" r="13"/>
    <rect x="11" y="15" width="78" height="72" rx="32"/></g>
    <ellipse cx="50" cy="67" rx="36" ry="20" fill="#ffe6c1"/>
    <path d="M26 62L6 55M26 67L4 68M74 62L94 55M74 67L96 68" fill="none"/>`,
  frog: `<path d="M12 44C0 10 40 2 47 28L53 28C60 2 100 10 88 44C119 99-19 99 12 44Z" fill="#78d985"/>
    <circle cx="28" cy="41" r="12" fill="white"/><circle cx="72" cy="41" r="12" fill="white"/>
    <path d="M30 62Q50 80 70 62" fill="none"/>`
};
export const creatures = Object.fromEntries(Object.entries(faces).map(([key,face])=>[
  key,`<g stroke="#392637" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${face}
  <path d="M29 42v6M71 42v6" stroke-width="6"/>
  ${key==="frog" ? "" : '<path d="M44 57Q50 53 56 57L50 63Z" fill="#392637"/><path d="M42 66q4 5 8-3 4 8 8 3" fill="none"/>'}
  <path d="M18 54h5m54 0h5" stroke="#ff8376" stroke-width="5"/></g>`
]));

function bloom(petals, colour, heart, radius) {
  return `<g transform="translate(50 50)" fill="${colour}" stroke="#652443" stroke-width="2.2">
  ${Array.from({length:petals},(_,i)=>`<ellipse transform="rotate(${i*360/petals})" cy="-23" rx="${radius}" ry="22"/>`).join("")}
  <circle r="15" fill="${heart}"/>
  ${Array.from({length:8},(_,i)=>`<circle transform="rotate(${45*i})" cy="-10" r="2" fill="#ffeb95" stroke="none"/>`).join("")}</g>`;
}
export const plants = {
  hibiscus: bloom(5,"#ff515c","#a52a4f",19)+'<path d="M50 50L74 27" stroke="#ffdc49" stroke-width="5"/><circle cx="74" cy="27" r="6" fill="#ffdc49"/>',
  lotus: bloom(10,"#ff94d4","#ffac32",10),
  frangipani: bloom(5,"#fffef6","#ffaf00",14),
  fern: `<g stroke="#08583f" fill="#4ec27c" stroke-linejoin="round" stroke-width="2.5">
  <path d="M21 93Q45 38 76 14" fill="none"/>
  ${[0,1,2,3].map(i=>`<path transform="translate(${31+i*11} ${75-i*16}) scale(${1-i*.1})" d="M0 0Q-22-8-11-36Q6-19 0 0Q22-17 40-5Q17 9 0 0Z"/>`).join("")}
  <path d="M68 23Q86 27 91 5Q72 5 68 23Z"/></g>`
};
export const picture = art => `<svg aria-hidden="true" viewBox="0 0 100 100">${art}</svg>`;
