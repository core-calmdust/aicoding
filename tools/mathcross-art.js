/* さんすうクロス — the illustrations (v5 2026-12-01): drawn here as SVG (paths, gradients, paper grain, watercolour bleed,
   ink lines with a slight hand wobble, soft shading), rendered large in headless Chrome and saved as WebP in mathcross/art/.
   No outside images. node tools/mathcross-art.js  (needs playwright + sharp)
     masc-<mood>-<season>.webp  256×256  moods: normal happy think wow cheer blink · seasons: spring summer autumn winter
     ch-<id>.webp               480×288  the eight chapters of the puzzle book */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = require('/opt/npm-tools/node_modules/sharp'); }
const OUT = path.join(__dirname, '..', 'mathcross', 'art'); fs.mkdirSync(OUT, { recursive: true });

/* shared filters: paper grain, watercolour edge, ink wobble, soft shadow */
const DEFS = `
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .27 0 0 0 0 .15 0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="wc" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation=".6" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="11" result="g"/><feColorMatrix in="g" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -.6 1.25" result="ga"/><feComposite in="b" in2="ga" operator="in"/></filter>
<filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>`;
const INK = '#2f2b45';

/* ---------------- Tasmaru ---------------- */
function masc(mood, season) {
  const W = 256, eyesOpen = mood !== 'happy' && mood !== 'blink' && mood !== 'cheer';
  const eyeL = 104, eyeR = 152, eyeY = mood === 'think' ? 118 : 124;
  const eyes = eyesOpen
    ? [eyeL, eyeR].map(x => `<g><ellipse cx="${x}" cy="${eyeY}" rx="${mood === 'wow' ? 11 : 9.5}" ry="${mood === 'wow' ? 13.5 : 12}" fill="${INK}"/><ellipse cx="${x + 3}" cy="${eyeY - 4.5}" rx="3.6" ry="4.2" fill="#fff"/><circle cx="${x - 3}" cy="${eyeY + 5}" r="1.8" fill="#fff" opacity=".7"/></g>`).join('')
    : mood === 'blink' ? [eyeL, eyeR].map(x => `<path d="M${x - 10} ${eyeY + 2}q10 6 20 0" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')
    : [eyeL, eyeR].map(x => `<path d="M${x - 11} ${eyeY + 4}q11 -14 22 0" stroke="${INK}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`).join('');
  const brows = mood === 'think' ? `<path d="M90 96q12-8 24-2" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M142 100q12-2 22 4" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : mood === 'wow' ? `<path d="M92 98q12-8 24-4M140 94q12-4 24 4" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>` : '';
  const mouth = mood === 'happy' || mood === 'cheer' ? `<path d="M112 146q16 22 32 0z" fill="#d85a46" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M120 155q8 6 16 0" fill="#f29a8c"/>`
    : mood === 'wow' ? `<ellipse cx="128" cy="152" rx="9" ry="11" fill="#d85a46" stroke="${INK}" stroke-width="4"/>`
    : mood === 'think' ? `<path d="M118 150q8-4 18 2" stroke="${INK}" stroke-width="4.2" fill="none" stroke-linecap="round"/>`
    : `<path d="M114 146q14 12 28 0" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  // arms: stubby, the right one holds the pencil (raised in cheer, at the cheek in think)
  const armR = mood === 'cheer' ? 'M196 128q26-22 22-52' : mood === 'think' ? 'M190 140q10-6 4-28' : 'M196 150q22 4 26 22';
  const armL = mood === 'cheer' ? 'M60 128q-26-22-22-52' : 'M60 150q-20 6-22 24';
  const penAt = mood === 'cheer' ? 'translate(216 62) rotate(-20)' : mood === 'think' ? 'translate(190 104) rotate(-160)' : 'translate(222 168) rotate(30)';
  const pencil = `<g transform="${penAt}"><rect x="-6" y="-48" width="12" height="46" rx="2" fill="url(#penG)" stroke="${INK}" stroke-width="2.4"/><path d="M-6-2l6 15 6-15z" fill="#efcf9f" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M-2.2 8 0 13 2.2 8z" fill="${INK}"/><rect x="-6" y="-58" width="12" height="10" rx="2" fill="#c9ccd6" stroke="${INK}" stroke-width="2.4"/><rect x="-6" y="-70" width="12" height="12" rx="4" fill="#f08aa0" stroke="${INK}" stroke-width="2.4"/><path d="M-2-46v42" stroke="#fff" stroke-opacity=".5" stroke-width="2"/></g>`;
  const acc = {
    winter: `<g filter="url(#ink)"><path d="M58 172q70 26 140 0l2 18q-72 26-144 0z" fill="url(#scarfG)" stroke="${INK}" stroke-width="3"/><path d="M164 182l10 44h-20l-6-38z" fill="#c4473a" stroke="${INK}" stroke-width="3"/>${[72, 86, 100, 114, 128, 142, 156, 170, 184].map(x => `<path d="M${x} ${178 + Math.sin(x / 20) * 4}v14" stroke="#f6d5c5" stroke-width="3" opacity=".8"/>`).join('')}<path d="M156 226l-2 8M162 226v9M168 226l2 8" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></g>`,
    spring: `<g transform="translate(176 52)" filter="url(#ink)">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="9" ry="13" transform="rotate(${a}) translate(0 -11)" fill="url(#sakG)" stroke="${INK}" stroke-width="2"/>`).join('')}<circle r="5" fill="#f2b63a" stroke="${INK}" stroke-width="2"/></g>`,
    summer: `<g filter="url(#ink)"><ellipse cx="128" cy="66" rx="86" ry="18" fill="url(#strawG)" stroke="${INK}" stroke-width="3"/><path d="M84 64q44-60 88 0z" fill="url(#strawG)" stroke="${INK}" stroke-width="3"/><path d="M86 58q42 10 84 0" stroke="#d0543d" stroke-width="7" fill="none"/>${[100, 116, 132, 148].map(x => `<path d="M${x} 40l4 18" stroke="#c9a05a" stroke-width="1.6" opacity=".7"/>`).join('')}</g>`,
    autumn: `<g transform="translate(182 50) rotate(28)" filter="url(#ink)"><path d="M0-22C16-12 18 8 0 22C-18 8-16-12 0-22z" fill="url(#leafG)" stroke="${INK}" stroke-width="2.6"/><path d="M0-22V30M0-4l9-7M0 6l-8-6" stroke="#8a3f1f" stroke-width="2"/></g>`,
  }[season];
  const sparkles = mood === 'cheer' ? [[40, 40], [216, 30], [28, 120], [232, 110]].map(([x, y], i) => `<path transform="translate(${x} ${y}) scale(${1 - i * .12})" d="M0-12L3-3 12 0 3 3 0 12-3 3-12 0-3-3z" fill="#f2c14e" stroke="${INK}" stroke-width="1.6"/>`).join('') : '';
  const body = `
    <ellipse cx="128" cy="236" rx="74" ry="12" fill="#3a2a10" opacity=".22" filter="url(#soft)"/>
    <g filter="url(#ink)">
      <path d="${armL}" stroke="${INK}" stroke-width="20" stroke-linecap="round" fill="none"/><path d="${armL}" stroke="url(#bodyG)" stroke-width="13" stroke-linecap="round" fill="none"/>
      <path d="${armR}" stroke="${INK}" stroke-width="20" stroke-linecap="round" fill="none"/><path d="${armR}" stroke="url(#bodyG)" stroke-width="13" stroke-linecap="round" fill="none"/>
      <path d="M100 226v14M156 226v14" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M100 226v14M156 226v14" stroke="#efe2c4" stroke-width="11" stroke-linecap="round"/>
      <rect x="54" y="58" width="148" height="172" rx="44" fill="url(#bodyG)" stroke="${INK}" stroke-width="5"/>
      <rect x="64" y="68" width="128" height="40" rx="20" fill="#fff" opacity=".45"/>
      <path d="M62 196q66 40 132 0v8q0 26-44 26h-44q-44 0-44-26z" fill="#d9c49a" opacity=".45"/>
      <g transform="translate(128 40)"><path d="M0 22V-6" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M0 22V-6" stroke="url(#plusG)" stroke-width="6" stroke-linecap="round"/><path d="M-14 6H14" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M-14 6H14" stroke="url(#plusG)" stroke-width="6" stroke-linecap="round"/></g>
    </g>
    <rect x="54" y="58" width="148" height="172" rx="44" fill="#fff" filter="url(#grain)" opacity=".9"/>
    ${brows}${eyes}
    <ellipse cx="86" cy="146" rx="13" ry="7.5" fill="#f39a92" opacity=".55" filter="url(#glow)"/><ellipse cx="170" cy="146" rx="13" ry="7.5" fill="#f39a92" opacity=".55" filter="url(#glow)"/>
    ${mouth}${pencil}${acc}${sparkles}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}"><defs>${DEFS}
    <radialGradient id="bodyG" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#fffdf6"/><stop offset=".6" stop-color="#fbf1da"/><stop offset="1" stop-color="#ecd9b1"/></radialGradient>
    <linearGradient id="plusG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f9cf0"/><stop offset="1" stop-color="#4553a6"/></linearGradient>
    <linearGradient id="penG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f7c948"/><stop offset=".5" stop-color="#f2b630"/><stop offset="1" stop-color="#d9962a"/></linearGradient>
    <linearGradient id="scarfG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e0604a"/><stop offset="1" stop-color="#c4473a"/></linearGradient>
    <radialGradient id="sakG"><stop offset="0" stop-color="#fff0f4"/><stop offset="1" stop-color="#f3a8bd"/></radialGradient>
    <linearGradient id="strawG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dd95"/><stop offset="1" stop-color="#d9b25e"/></linearGradient>
    <linearGradient id="leafG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2a24a"/><stop offset="1" stop-color="#c4562a"/></linearGradient>
  </defs>${body}</svg>`;
}

/* ---------------- the chapter scenes (480 × 288, watercolour washes under ink lines, paper grain on top) ---------------- */
const wash = (d, c, o = 1) => `<path d="${d}" fill="${c}" opacity="${o}" filter="url(#wc)"/>`;
const sky = (a, b) => `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const SCENES = {
  first: () => [sky('#d9ecf6', '#f6f1df'), `<rect width="480" height="288" fill="url(#sky)"/>
    ${wash('M0 214q120-40 240-6t240-10V288H0z', '#bfdc9d')}${wash('M0 240q140-24 260 0t220-4V288H0z', '#9ccb7c')}
    <circle cx="380" cy="70" r="34" fill="#f8dc7a" opacity=".9" filter="url(#wc)"/>
    <g filter="url(#ink)" stroke="${INK}" stroke-width="3" stroke-linecap="round">
      <path d="M210 236q-2-40 4-78" fill="none" stroke-width="5"/>
      <path d="M212 176c-34 0-56-22-58-46 30-2 54 14 58 46z" fill="#7cc066"/><path d="M212 176c-14-14-30-24-50-40" fill="none" stroke-width="2"/>
      <path d="M214 160c30-6 50-30 46-56-28 4-46 24-46 56z" fill="#93d077"/><path d="M216 156c10-18 24-32 40-46" fill="none" stroke-width="2"/>
      <g transform="translate(300 120) rotate(32)"><rect x="-11" y="-80" width="22" height="98" rx="4" fill="#f2b630"/><path d="M-11 18l11 26 11-26z" fill="#efcf9f" stroke-linejoin="round"/><path d="M-4 36l4 8 4-8z" fill="${INK}"/><rect x="-11" y="-98" width="22" height="18" rx="3" fill="#c9ccd6"/><rect x="-11" y="-118" width="22" height="20" rx="7" fill="#f08aa0"/></g>
      <path d="M182 238q28 6 60 0" fill="none" stroke-width="2.4"/>
    </g>
    ${[[70, 70], [120, 50], [100, 100]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0-7L2-2 7 0 2 2 0 7-2 2-7 0-2-2z" fill="#f2c14e" opacity=".8"/>`).join('')}`],
  rings: () => [sky('#d8eef0', '#f5f1e4'), `<rect width="480" height="288" fill="url(#sky)"/>
    ${wash('M0 220q240-30 480 0V288H0z', '#a9d8d6')}${wash('M60 250q180-20 360 0', '#7fc0c0', .6)}
    <g filter="url(#ink)" fill="none" stroke-width="18">
      <circle cx="160" cy="140" r="58" stroke="${INK}"/><circle cx="160" cy="140" r="58" stroke="#4f9fa8" stroke-width="11"/>
      <circle cx="240" cy="140" r="58" stroke="${INK}"/><circle cx="240" cy="140" r="58" stroke="#e0604a" stroke-width="11"/>
      <circle cx="320" cy="140" r="58" stroke="${INK}"/><circle cx="320" cy="140" r="58" stroke="#5b6abf" stroke-width="11"/>
      <path d="M196 96a58 58 0 0 1 8 14" stroke="#4f9fa8" stroke-width="11"/>
    </g>
    ${[[160, 140], [240, 140], [320, 140]].map(([x, y]) => `<ellipse cx="${x - 20}" cy="${y - 44}" rx="16" ry="5" fill="#fff" opacity=".6" transform="rotate(-25 ${x - 20} ${y - 44})"/>`).join('')}`],
  times: () => [sky('#e3e6f8', '#f7f2e4'), `<rect width="480" height="288" fill="url(#sky)"/>
    ${wash('M0 236q240-24 480 0V288H0z', '#c2c9ee')}
    ${wash('M160 60c-60 0-90 50-70 96 10 24 40 38 70 38h160c30 0 60-14 70-38 20-46-10-96-70-96-12-26-40-40-80-40s-68 14-80 40z', '#8ccd74')}
    <g filter="url(#ink)" stroke="${INK}" stroke-width="3">
      <path d="M232 250V176q-2-24-26-40M240 186q8-22 34-34" fill="none" stroke-width="10" stroke="#8a6a4a"/><path d="M226 250V176M246 250V186" fill="none"/>
      ${[[170, 100], [214, 80], [262, 90], [306, 108], [194, 136], [282, 140], [238, 120], [330, 150]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="13" fill="url(#appleG)"/><path d="M0-12q4-8 10-8" fill="none" stroke-width="2.4"/><ellipse cx="-4" cy="-4" rx="4" ry="3" fill="#fff" opacity=".6" stroke="none"/></g>`).join('')}
    </g>
    <text x="400" y="88" font-family="Fredoka, sans-serif" font-weight="700" font-size="64" fill="#5b6abf" opacity=".85">×</text>`, `<radialGradient id="appleG" cx=".35" cy=".35"><stop offset="0" stop-color="#ff8a72"/><stop offset="1" stop-color="#c63f2e"/></radialGradient>`],
  links: () => [sky('#e8e2f6', '#f6f1e6'), `<rect width="480" height="288" fill="url(#sky)"/>
    ${wash('M0 200l70-60 60 40 60-70V288H0z', '#b6a6dc')}${wash('M290 288V130l60 50 60-60 70 80v88z', '#b6a6dc')}${wash('M0 260q240-30 480 0V288H0z', '#8fd0e8', .7)}
    <g filter="url(#ink)" stroke="${INK}" stroke-width="3" fill="none">
      <path d="M100 150q140 90 280 0" stroke-width="5"/><path d="M100 128q140 90 280 0" stroke-width="3"/>
      ${Array.from({ length: 13 }, (_, i) => { const x = 110 + i * 21.6, t = (x - 100) / 280, y = 150 + Math.sin(t * Math.PI) * 67; return `<path d="M${x} ${y - 22}v22" stroke-width="2.4"/><rect x="${x - 9}" y="${y - 2}" width="18" height="7" fill="#c99a62" stroke-width="2"/>`; }).join('')}
      <path d="M100 100v80M380 100v80" stroke-width="8" stroke="#7a5cb8"/>
    </g>
    <circle cx="420" cy="54" r="20" fill="#f8dc7a" filter="url(#wc)"/>`],
  divide: () => [sky('#f7e3ea', '#f8f1e4'), `<rect width="480" height="288" fill="url(#sky)"/>
    ${wash('M60 230q180 40 360 0v20q-180 40-360 0z', '#e7c3cf')}
    <g filter="url(#ink)" stroke="${INK}" stroke-width="3">
      <ellipse cx="240" cy="214" rx="150" ry="34" fill="#fff8f2"/>
      <path d="M120 196v-58a120 34 0 0 0 240 0v58a120 34 0 0 1-240 0z" fill="url(#cakeG)"/>
      <ellipse cx="240" cy="138" rx="120" ry="34" fill="#fffaf6"/>
      <path d="M150 150q20 18 40 4q20 18 40 4q20 18 40 4q20 18 40 4q20 16 34 6" fill="none" stroke="#f3a8bd" stroke-width="7"/>
      <path d="M240 138L120 138M240 138l84 24M240 138l84-24" stroke-width="2.6"/>
      ${[[200, 126], [262, 130], [228, 146], [292, 140]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="9" fill="url(#appleG)"/><path d="M0-9q2-6 6-7" fill="none" stroke-width="2" stroke="#4f8f4a"/></g>`).join('')}
    </g>
    <text x="392" y="80" font-family="Fredoka, sans-serif" font-weight="700" font-size="60" fill="#b8577a" opacity=".85">÷</text>`, `<linearGradient id="cakeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7d7a8"/><stop offset="1" stop-color="#e1ae6e"/></linearGradient><radialGradient id="appleG" cx=".35" cy=".35"><stop offset="0" stop-color="#ff8a72"/><stop offset="1" stop-color="#c63f2e"/></radialGradient>`],
  big: () => [sky('#fbe4cf', '#f8efe2'), `<rect width="480" height="288" fill="url(#sky)"/>
    ${wash('M0 220L90 120l60 60 70-110 90 120 50-50 120 120V288H0z', '#d8a271')}${wash('M0 250L120 180l80 50 90-60 190 90V288H0z', '#c4703a', .55)}
    <g filter="url(#ink)" stroke="${INK}" stroke-width="3" fill="none"><path d="M0 220L90 120l60 60 70-110 90 120 50-50 120 120"/><path d="M196 104l24-34 24 32-12-6-12 10-12-8z" fill="#fffaf0"/><path d="M220 70v-30" stroke-width="3"/><path d="M220 40l26 9-26 9z" fill="#e0604a"/>
      <path d="M60 260q60-30 120-10t120-10t120 8" stroke-dasharray="10 10" stroke-width="3.5" stroke="#5b6abf"/></g>
    <circle cx="96" cy="58" r="26" fill="#f6c15a" filter="url(#wc)"/>`],
  order: () => [sky('#f5ecd2', '#faf4e6'), `<rect width="480" height="288" fill="url(#sky)"/>
    ${wash('M40 250h400v24H40z', '#e6d3a0')}
    <g filter="url(#ink)" stroke="${INK}" stroke-width="3.5" font-family="Fredoka, sans-serif" font-weight="700" text-anchor="middle">
      ${[[110, 170, '#b8902a', '+'], [190, 94, '#5b6abf', '×'], [190, 170, '#fffaf0', ''], [270, 170, '#b8902a', '−'], [350, 170, '#5b6abf', '÷'], [270, 94, '#fffaf0', '']].map(([x, y, c, ch]) => `<rect x="${x - 36}" y="${y - 36}" width="72" height="72" rx="14" fill="${c}"/><rect x="${x - 28}" y="${y - 30}" width="56" height="16" rx="8" fill="#fff" opacity=".35" stroke="none"/>${ch ? `<text x="${x}" y="${y + 17}" font-size="48" fill="#fff" stroke="none">${ch}</text>` : ''}`).join('')}
      <path d="M190 40v-18" stroke="#e0604a" stroke-width="5" stroke-linecap="round"/><circle cx="190" cy="20" r="8" fill="#e0604a"/>
    </g>
    <path d="M226 74q40-30 70-6" fill="none" stroke="#e0604a" stroke-width="3" stroke-dasharray="6 6"/>`],
  master: () => [sky('#2b2a46', '#4a4570'), `<rect width="480" height="288" fill="url(#sky)"/>
    ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 480}" cy="${(i * 53) % 180}" r="${.8 + (i % 4) * .5}" fill="#fffaf0" opacity="${.4 + (i % 3) * .2}"/>`).join('')}
    <circle cx="390" cy="60" r="28" fill="#fdf3c8" filter="url(#wc)"/><circle cx="402" cy="52" r="26" fill="#2f2d4c"/>
    ${wash('M0 236q120-40 240-10t240-20V288H0z', '#3d3a62')}
    <g filter="url(#ink)" stroke="#1d1b2e" stroke-width="3.5">
      <path d="M180 176l18-52 34 40 32-40 34 40 20-52 10 64z" fill="url(#crownG)"/><rect x="180" y="176" width="150" height="26" rx="6" fill="#d89a2b"/>
      ${[[200, 189], [255, 189], [310, 189]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="7" fill="${['#e0604a', '#5b6abf', '#4f9fa8'][i]}"/>`).join('')}
      ${[[198, 124], [264, 124], [328, 124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#fdf3c8"/>`).join('')}
    </g>
    <ellipse cx="255" cy="150" rx="120" ry="60" fill="#f6d36b" opacity=".12" filter="url(#soft)"/>`, `<linearGradient id="crownG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#d89a2b"/></linearGradient>`],
};
function scene(id) {
  const [defs, body, more] = SCENES[id]();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 288" width="480" height="288"><defs>${DEFS}${defs}${more || ''}</defs>${body}<rect width="480" height="288" fill="#fff" filter="url(#grain)" opacity=".55"/></svg>`;
}

(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ deviceScaleFactor: 2 });
  async function render(svg, w, h, file, size) {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<html><body style="margin:0;background:transparent"><link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@700&display=swap" rel="stylesheet">${svg}</body></html>`);
    await page.waitForTimeout(150);
    const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
    await sharp(png).resize(size[0], size[1]).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(OUT, file));
  }
  for (const mood of ['normal', 'happy', 'think', 'wow', 'cheer', 'blink']) for (const se of ['spring', 'summer', 'autumn', 'winter']) await render(masc(mood, se), 256, 256, `masc-${mood}-${se}.webp`, [256, 256]);
  for (const id of Object.keys(SCENES)) await render(scene(id), 480, 288, `ch-${id}.webp`, [480, 288]);
  if (process.argv.includes('--svg')) { fs.writeFileSync('/tmp/masc.svg', masc('normal', 'winter')); fs.writeFileSync('/tmp/scene.svg', scene('times')); }
  await browser.close();
  const files = fs.readdirSync(OUT); console.log(files.length + ' files, ' + Math.round(files.reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1024) + ' KB');
})();
