/* DEMOLITION DROP — the printed art of the cabinet (SVG strings; cabinet.js turns them into pictures).
   Print style shared with the other BITBOX cabinets: ink outline, flat colour, one shade tone, a highlight.
   Hanna (yellow hardhat, orange ponytail, red shirt, blue overalls, brown boots) and her hammer BIG BETTY, Mr. Krush,
   his crew, the tenants, the two bosses' machines and the loot. claude/bitbox-wreck-spec.md §8. */
(function () {
'use strict';
const OL = '#22172e';
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
// a filled shape, its shade clipped inside it, an optional highlight, then the ink line over all
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 'w' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>` +
    `<g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.6}"/>` : ''}${opt.extra || ''}</g>` +
    `<path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const rect = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`;
const eye = (x, y, rx = 5, ry = 7.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x + rx * 0.3}" cy="${y - ry * 0.4}" rx="${rx * 0.42}" ry="${ry * 0.34}" fill="#fff"/>`;
// a limb: ink stroke with a coloured stroke inside
const limb = (d, w, col, shade) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` + (shade ? `<path d="${d}" fill="none" stroke="${shade}" stroke-width="${w * 0.35}" stroke-linecap="round" transform="translate(2 2.5)" opacity=".8"/>` : '');
const C = { skin: '#ffd2a8', skinS: '#f0a878', hat: '#ffd23f', hatS: '#e8a312', hair: '#ff8a2a', hairS: '#d8571a', shirt: '#e8344e', shirtS: '#b0203a', ovr: '#2f6fd8', ovrS: '#1f4aa0', boot: '#8a4a26', bootS: '#5e2e16', steel: '#b8c0d0', steelS: '#7a8498', wood: '#c98a4a', woodS: '#94602e' };

/* ---------------- Hanna ---------------- */
// her face (centred at 0,0, r ≈ 30): hardhat, ponytail flying (dir: where the wind blows it, -1 up / 1 behind)
function hannaHead(o = {}) {
  const wind = o.wind || 'back';
  const tail = wind === 'up'
    ? shaded('M-24 -2C-44 -16 -60 -40 -62 -72C-50 -56 -38 -48 -22 -44C-34 -34 -32 -16 -24 -2Z', C.hair, C.hairS, 'M-62 -72C-58 -50 -46 -36 -30 -30L-26 -40C-42 -46 -54 -56 -62 -72Z')
    : shaded('M-26 -2C-48 -6 -66 4 -78 22C-58 14 -44 18 -30 22C-24 14 -24 6 -26 -2Z', C.hair, C.hairS, 'M-78 22C-58 12 -42 16 -30 22L-28 16C-44 10 -62 12 -78 22Z');
  return `<g>${tail}
    ${shaded(ell(0, 4, 30, 29), C.skin, C.skinS, 'M-30 8C-20 36 22 38 30 8L30 40L-30 40Z')}
    ${shaded('M-30 -2C-30 -14 -20 -22 -6 -22C-2 -14 6 -10 18 -10C24 -6 28 0 30 4C26 -8 20 -26 0 -28C-20 -28 -32 -16 -30 -2Z', C.hair, C.hairS, 'M-30 -2C-30 -10 -26 -16 -20 -20L-22 -6Z')}
    ${eye(-8, 8, 4.6, 7)}${eye(12, 8, 4.6, 7)}
    <path d="M-16 -4l10 3M20 -4l-10 3" ${sw(3.4)}/>
    ${o.grin ? `<path d="M-6 22Q2 32 12 22Z" fill="#fff" ${sw(3)}/>` : `<path d="M-4 22Q2 26 8 21" fill="none" ${sw(3)}/>`}
    <ellipse cx="-20" cy="18" rx="6" ry="3.4" fill="#ff7a8a" opacity=".55"/><ellipse cx="24" cy="18" rx="5" ry="3" fill="#ff7a8a" opacity=".55"/>
    ${shaded('M-36 -10C-36 -40 -18 -54 2 -54C24 -54 38 -38 38 -10Z', C.hat, C.hatS, 'M14 -52C30 -46 38 -30 38 -10L24 -10C26 -28 22 -42 14 -52Z', { hi: 'M-24 -24C-22 -38 -12 -46 -2 -48C-12 -40 -18 -32 -18 -22Z', hiA: 0.7 })}
    <path d="M2 -54L2 -12" ${sw(3)} opacity=".7"/>
    ${shaded(rect(-42, -14, 86, 10, 5), C.hat, C.hatS, 'M-42 -8h86v6h-86Z')}
  </g>`;
}
// BIG BETTY: the sledgehammer, drawn lying along +x from its grip end at (0,0), length L
function hammer(L = 120, headH = 40) {
  return `<g>${limb(`M0 0L${L - 18} 0`, 9, C.wood, C.woodS)}
    <path d="M6 -6v12M16 -6v12M26 -6v12" stroke="#22172e" stroke-width="2" opacity=".55"/>
    ${shaded(rect(L - 26, -headH / 2, 34, headH, 5), C.steel, C.steelS, `M${L - 26} ${headH / 2 - 10}h34v10h-34Z`, { hi: rect(L - 22, -headH / 2 + 4, 8, headH - 16, 3), hiA: 0.8 })}
    <path d="M${L - 26} ${-headH / 2 + 4}h-6v${headH - 8}h6" fill="#e8344e" ${sw(3)}/>
  </g>`;
}
// POUND: dropping feet first, hammer swung up overhead, ponytail streaming up
function hannaPound() {
  return svg(220, 350, `
    <path d="M60 150V60M160 150V70M40 210V140M180 220V150" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>
    <g transform="translate(110 128) rotate(-72)">${hammer(110, 54)}</g>
    ${limb('M84 214L50 172L102 130', 11, C.skin, C.skinS)}${limb('M136 214L170 172L118 130', 11, C.skin, C.skinS)}
    ${limb('M84 214L66 192', 15, C.shirt, C.shirtS)}${limb('M136 214L154 192', 15, C.shirt, C.shirtS)}
    ${shaded(ell(110, 128, 15, 11), C.skin, C.skinS, '')}
    <g transform="translate(0 60)">
    <g transform="translate(110 128)">${hannaHead({ wind: 'up', grin: 1 })}</g>
    ${shaded('M84 160C84 152 92 148 110 148C128 148 136 152 136 160L140 206C130 214 90 214 80 206Z', C.shirt, C.shirtS, 'M120 148C132 150 136 154 136 160L140 206C134 210 128 212 120 212Z')}
    ${shaded('M90 172h40l6 40c-12 8-40 8-52 0Z', C.ovr, C.ovrS, 'M118 172h12l6 40c-4 3-10 5-18 6Z')}
    <path d="M94 172l-6 -22M126 172l6 -22" ${sw(4)}/><path d="M94 172l-6 -22M126 172l6 -22" stroke="${C.ovr}" stroke-width="3"/>
    <circle cx="96" cy="178" r="3.4" fill="#ffd23f" ${sw(2)}/><circle cx="124" cy="178" r="3.4" fill="#ffd23f" ${sw(2)}/>
    ${limb('M96 210C80 222 70 240 82 262', 17, C.ovr, C.ovrS)}${limb('M124 210C140 222 150 240 138 262', 17, C.ovr, C.ovrS)}
    ${shaded('M64 258c0-8 8-12 18-12s16 4 16 12v14h-34Z', C.boot, C.bootS, 'M64 266h34v6h-34Z')}
    ${shaded('M122 258c0-8 6-12 16-12s18 4 18 12v14h-34Z', C.boot, C.bootS, 'M122 266h34v6h-34Z')}
    </g>
  `);
}
// standing, hammer on her shoulder, thumbs up
function hannaStand() {
  return svg(240, 290, `<g transform="translate(40 0)">
    <g transform="translate(66 142) rotate(-122)">${hammer(118, 42)}</g>
    ${limb('M76 132C62 128 56 140 60 152', 13, C.shirt, C.shirtS)}
    ${shaded('M66 160C66 150 76 142 98 142C120 142 130 150 130 160L134 206C124 214 76 214 64 206Z', C.shirt, C.shirtS, 'M110 142C124 144 130 150 130 160L134 206C128 210 120 212 112 212Z')}
    ${shaded('M72 170h52l8 42c-16 8-52 8-68 0Z', C.ovr, C.ovrS, 'M112 170h12l8 42c-6 3-12 5-20 6Z')}
    <path d="M78 170l-6 -24M118 170l6 -24" ${sw(4)}/><path d="M78 170l-6 -24M118 170l6 -24" stroke="${C.ovr}" stroke-width="3"/>
    <circle cx="80" cy="176" r="3.4" fill="#ffd23f" ${sw(2)}/><circle cx="116" cy="176" r="3.4" fill="#ffd23f" ${sw(2)}/>
    ${limb('M126 152C146 156 150 136 148 120', 13, C.shirt, C.shirtS)}
    ${shaded(ell(148, 114, 10, 9), C.skin, C.skinS, '')}${shaded(rect(144, 92, 8, 20, 4), C.skin, C.skinS, '')}
    ${shaded(ell(62, 154, 10, 9), C.skin, C.skinS, '')}
    <g transform="translate(98 106)">${hannaHead({ grin: 1 })}</g>
    ${limb('M84 210L80 252', 17, C.ovr, C.ovrS)}${limb('M112 210L118 252', 17, C.ovr, C.ovrS)}
    ${shaded('M62 254c0-8 8-12 18-12s14 4 14 12v14h-32Z', C.boot, C.bootS, 'M62 262h32v6h-32Z')}
    ${shaded('M106 254c0-8 6-12 14-12s18 4 18 12v14h-32Z', C.boot, C.bootS, 'M106 262h32v6h-32Z')}
  </g>`);
}

/* ---------------- Mr. Krush ---------------- */
function krush() {
  return svg(220, 270, `
    ${shaded('M40 268C36 200 56 150 110 150C164 150 184 200 180 268Z', '#3a3550', '#26223a', 'M130 152C164 160 184 200 180 268L140 268C146 220 144 180 130 152Z', { extra: '<path d="M60 268L64 170M84 268L86 156M136 268L134 156M160 268L156 170" stroke="#5c5678" stroke-width="2.4"/>' })}
    ${shaded('M92 152L110 200L128 152Z', '#fff', '#dcd6e8', '')}
    ${shaded('M104 160h12l6 52l-12 14l-12-14Z', '#ffd23f', '#e8a312', 'M110 160h6l6 52l-12 14Z')}
    <path d="M96 152L110 196L84 186Z" fill="#26223a" ${sw(3.4)}/><path d="M124 152L110 196L136 186Z" fill="#26223a" ${sw(3.4)}/>
    <circle cx="160" cy="200" r="5" fill="#ffd23f" ${sw(2.4)}/><path d="M160 205c-4 14-14 20-26 20" fill="none" stroke="#ffd23f" stroke-width="2.6"/>
    ${shaded(ell(110, 104, 46, 48), '#ffcfa0', '#e8a070', 'M110 152C140 150 156 130 156 104L160 160L100 160Z', { hi: ell(86, 80, 10, 8), hiA: 0.5 })}
    ${shaded('M64 92C60 60 80 46 110 46C140 46 160 60 156 92C150 78 140 72 132 70C124 80 96 80 88 70C80 72 70 78 64 92Z', '#7a7690', '#5c5878', '')}
    <path d="M78 96l18 6M142 96l-18 6" ${sw(5)}/>
    ${eye(90, 108, 4, 5.5)}${eye(130, 108, 4, 5.5)}
    ${shaded('M110 122C96 120 76 124 70 136C84 132 96 134 110 132C124 134 136 132 150 136C144 124 124 120 110 122Z', '#5c5878', '#3a3550', '')}
    <path d="M94 142Q110 150 126 142" fill="none" ${sw(3.4)}/>
    ${shaded(ell(110, 118, 8, 6), '#f0a070', '#d08050', '')}
    ${shaded('M44 46h132l-8 12h-116Z', '#26223a', '#14101e', '')}${shaded(rect(66, 0, 88, 52, 6), '#3a3550', '#26223a', 'M130 0h24v52h-24Z', { extra: '<path d="M66 38h88v8h-88Z" fill="#e8344e"/>' })}
    <g transform="translate(184 178) rotate(14)">${shaded(rect(-20, -30, 40, 60, 3), '#2f6fd8', '#1f4aa0', '', { extra: '<path d="M-14 -20h28M-14 -10h20M-14 0h28M-14 10h16" stroke="#cfe2ff" stroke-width="2"/>' })}</g>
    ${shaded(ell(176, 196, 13, 11), '#ffcfa0', '#e8a070', '')}
  `);
}

/* ---------------- the crew ---------------- */
function goon() {
  return svg(170, 210, `
    ${limb('M60 150L54 192', 20, '#6a6a7a', '#4a4a5a')}${limb('M110 150L116 192', 20, '#6a6a7a', '#4a4a5a')}
    ${shaded('M38 196c0-8 10-12 22-12s18 4 18 12v10h-40Z', '#3a3550', '#26223a', '')}${shaded('M92 196c0-8 8-12 20-12s20 4 20 12v10h-40Z', '#3a3550', '#26223a', '')}
    ${limb('M44 104C26 116 24 138 32 150', 19, '#8a8a9a', '#6a6a7a')}${limb('M126 104C144 116 146 138 138 150', 19, '#8a8a9a', '#6a6a7a')}
    ${shaded(ell(32, 154, 13, 12), '#ffcfa0', '#e8a070', '')}${shaded(ell(138, 154, 13, 12), '#ffcfa0', '#e8a070', '')}
    ${shaded('M40 100C40 88 60 82 85 82C110 82 130 88 130 100L126 158C110 166 60 166 44 158Z', '#8a8a9a', '#6a6a7a', 'M106 84C124 88 130 94 130 100L126 158C120 161 112 163 104 164Z', { extra: '<path d="M56 116h58" stroke="#ffd23f" stroke-width="8"/><path d="M56 128h58" stroke="#ffd23f" stroke-width="3"/>' })}
    ${shaded(ell(85, 56, 32, 30), '#ffcfa0', '#e8a070', 'M85 86C104 86 117 72 117 56L120 90L80 90Z')}
    ${eye(74, 60, 3.6, 5)}${eye(96, 60, 3.6, 5)}<path d="M66 52l14 4M104 52l-14 4" ${sw(4.4)}/>
    <path d="M74 76h22" ${sw(3.4)}/><path d="M60 64c-2 10 4 22 10 26M110 64c2 10-4 22-10 26" fill="none" stroke="#3a3550" stroke-width="3" opacity=".6"/>
    ${shaded('M48 44C48 18 66 8 85 8C104 8 122 18 122 44Z', '#ff8a2a', '#d8571a', 'M104 10C118 16 122 30 122 44L110 44C110 30 108 18 104 10Z', { hi: 'M60 34C62 22 70 16 78 14C72 20 68 28 68 36Z', hiA: 0.7 })}
    ${shaded(rect(40, 40, 90, 9, 4), '#ff8a2a', '#d8571a', '')}
    <g transform="translate(140 96) rotate(16)">${shaded(rect(-14, -8, 30, 16, 2), '#c8502e', '#94381e', '', { extra: '<path d="M-14 0h30M0 -8v8" stroke="#ffb090" stroke-width="1.6"/>' })}</g>
  `);
}
function rat() {
  return svg(170, 110, `
    <path d="M30 76C10 70 4 52 16 40" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M30 76C10 70 4 52 16 40" fill="none" stroke="#e89aa8" stroke-width="4" stroke-linecap="round"/>
    ${shaded('M30 80C26 54 50 36 86 38C116 40 140 54 150 72C140 86 60 92 30 80Z', '#8a8298', '#6a6278', 'M30 80C60 88 130 84 150 72L150 92L30 92Z', { hi: 'M60 48C74 42 92 42 104 46C90 46 76 50 66 56Z' })}
    ${shaded(ell(110, 40, 14, 16), '#8a8298', '#6a6278', '', { extra: `<path d="${ell(112, 42, 7, 9)}" fill="#e89aa8"/>` })}
    ${eye(132, 58, 3.6, 5)}<circle cx="152" cy="70" r="5" fill="#e8344e" ${sw(2.4)}/>
    <path d="M148 76l16 -4M148 78l16 4M146 66l14 -8" stroke="${OL}" stroke-width="1.6"/>
    ${limb('M60 84L56 96', 7, '#e89aa8')}${limb('M118 84L122 96', 7, '#e89aa8')}
    <path d="M134 80l4 6l4 -6" fill="#fff" ${sw(2)}/>
  `);
}
function welder() {
  return svg(200, 220, `
    ${limb('M64 160L60 200', 18, '#2f5a6a', '#1e3e4a')}${limb('M104 160L110 200', 18, '#2f5a6a', '#1e3e4a')}
    ${shaded('M44 202c0-8 8-12 18-12s16 4 16 12v10h-34Z', '#3a3550', '#26223a', '')}${shaded('M94 202c0-8 8-12 18-12s18 4 18 12v10h-36Z', '#3a3550', '#26223a', '')}
    ${shaded('M44 112C44 100 62 94 84 94C106 94 124 100 124 112L120 166C104 174 64 174 48 166Z', '#3f7a8a', '#2f5a6a', 'M104 96C120 100 124 106 124 112L120 166C114 169 106 171 98 172Z', { extra: '<path d="M58 140h52" stroke="#ffd23f" stroke-width="6"/>' })}
    ${limb('M120 118C138 124 146 136 146 146', 16, '#3f7a8a', '#2f5a6a')}
    <g transform="translate(150 146) rotate(30)">${shaded(rect(-6, -4, 34, 10, 4), '#b8c0d0', '#7a8498', '')}</g>
    <circle cx="178" cy="166" r="6" fill="#fff6a0"/><path d="M172 158l-10 -12M180 170l12 6M178 158l4 -14M170 172l-8 10" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>
    ${limb('M48 118C34 130 34 150 46 160', 16, '#3f7a8a', '#2f5a6a')}
    ${shaded(ell(84, 64, 34, 34), '#5a5670', '#3a3550', 'M84 98C106 98 118 82 118 64L122 100L80 100Z', { hi: 'M60 46C66 36 78 32 88 32C78 36 70 42 66 52Z' })}
    ${shaded(rect(62, 54, 44, 18, 4), '#1a1a2a', '#000', '', { extra: '<path d="M66 58h14v10h-14Z" fill="#7cf0a8" opacity=".85"/><path d="M88 58h14v10h-14Z" fill="#7cf0a8" opacity=".85"/>' })}
    <path d="M70 84h28M74 90h20" stroke="#3a3550" stroke-width="2.4"/>
  `);
}
function tinbot() {
  return svg(160, 190, `
    <path d="M80 30V10" ${sw(4)}/><circle cx="80" cy="8" r="7" fill="#e8344e" ${sw(3)}/>
    ${shaded(rect(40, 28, 80, 60, 12), '#b8c0d0', '#7a8498', 'M100 28h20v60h-20Z', { hi: rect(48, 34, 10, 40, 4), hiA: 0.8 })}
    ${shaded(rect(52, 44, 56, 26, 8), '#1a1a2a', '#000', '', { extra: '<circle cx="68" cy="57" r="7" fill="#ffd23f"/><circle cx="92" cy="57" r="7" fill="#ffd23f"/><circle cx="70" cy="55" r="2.4" fill="#fff"/><circle cx="94" cy="55" r="2.4" fill="#fff"/>' })}
    <path d="M64 80h32" stroke="${OL}" stroke-width="3" stroke-dasharray="4 3"/>
    ${shaded(rect(46, 94, 68, 52, 8), '#9aa4b8', '#6a7488', 'M96 94h18v52h-18Z', { extra: '<circle cx="80" cy="118" r="10" fill="#e8344e" stroke="#22172e" stroke-width="3"/><path d="M58 104h10M58 110h10" stroke="#22172e" stroke-width="2"/>' })}
    ${limb('M46 108C30 112 26 126 32 136', 9, '#b8c0d0', '#7a8498')}${limb('M114 108C130 112 134 126 128 136', 9, '#b8c0d0', '#7a8498')}
    <path d="M64 146c0 12 -10 14 -10 24c0 8 14 8 14 0M96 146c0 12 10 14 10 24c0 8 -14 8 -14 0" fill="none" ${sw(4)}/>
    <path d="M64 146c0 12 -10 14 -10 24M96 146c0 12 10 14 10 24" fill="none" stroke="#b8c0d0" stroke-width="2"/>
    ${shaded(rect(44, 170, 30, 14, 6), '#5a5670', '#3a3550', '')}${shaded(rect(86, 170, 30, 14, 6), '#5a5670', '#3a3550', '')}
  `);
}
function dozy() {
  return svg(200, 150, `
    ${shaded('M44 50h70l14 40h-84Z', '#ffd23f', '#e8a312', 'M100 50h14l14 40h-28Z', { extra: '<path d="M60 58h36v24h-36Z" fill="#a8e0ff" stroke="#22172e" stroke-width="3"/><path d="M66 62l8 -2l-6 14Z" fill="#fff" opacity=".7"/>' })}
    ${shaded(rect(30, 86, 130, 34, 8), '#ffd23f', '#e8a312', 'M30 108h130v12h-130Z', { extra: '<path d="M44 92h20l-8 12h-20Z" fill="#22172e"/><path d="M76 92h20l-8 12h-20Z" fill="#22172e"/><path d="M108 92h20l-8 12h-20Z" fill="#22172e"/>' })}
    ${shaded('M150 70h10c14 0 22 20 22 46v12h-22Z', '#9aa4b8', '#6a7488', 'M168 76c8 8 14 22 14 40v12h-10Z')}
    ${shaded(rect(26, 116, 140, 28, 14), '#3a3550', '#26223a', '', { extra: '<circle cx="46" cy="130" r="9" fill="#7a7690"/><circle cx="96" cy="130" r="9" fill="#7a7690"/><circle cx="146" cy="130" r="9" fill="#7a7690"/>' })}
    ${eye(74, 70, 4, 5)}${eye(88, 70, 4, 5)}
    <path d="M40 40c0 -12 8 -16 14 -16" fill="none" ${sw(4)}/><circle cx="56" cy="24" r="6" fill="#e8344e" ${sw(3)}/>
  `);
}
function tenant() {
  return svg(160, 230, `
    ${shaded('M44 112C40 96 58 88 80 88C102 88 120 96 116 112L128 210C106 222 54 222 32 210Z', '#ffb3c7', '#e88aa6', 'M100 90C114 94 120 102 116 112L128 210C120 214 110 216 100 218Z', { extra: '<path d="M80 96L70 210M80 96L96 210" stroke="#fff" stroke-width="5" opacity=".6"/><path d="M40 160h82" stroke="#e8344e" stroke-width="6"/>' })}
    ${limb('M44 112C22 96 20 70 26 54', 13, '#ffb3c7', '#e88aa6')}${limb('M116 112C138 96 140 70 134 54', 13, '#ffb3c7', '#e88aa6')}
    ${shaded(ell(26, 48, 10, 10), '#ffe0c4', '#f0b890', '')}${shaded(ell(134, 48, 10, 10), '#ffe0c4', '#f0b890', '')}
    ${shaded(ell(80, 58, 30, 30), '#ffe0c4', '#f0b890', 'M80 88C98 88 110 74 110 58L114 92L76 92Z')}
    ${eye(70, 58, 4, 6)}${eye(92, 58, 4, 6)}
    <path d="M74 74Q81 84 88 74Z" fill="#fff" ${sw(3)}/>
    ${[[56, 30], [72, 22], [90, 22], [106, 30], [62, 40], [100, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#e8e4f4" ${sw(3)}/>`).join('')}
    ${shaded(rect(54, 212, 22, 12, 5), '#ffd23f', '#e8a312', '')}${shaded(rect(86, 212, 22, 12, 5), '#ffd23f', '#e8a312', '')}
    <path d="M14 34l-8 -8M14 46h-10M146 34l8 -8M146 46h10" stroke="#e8344e" stroke-width="3.4" stroke-linecap="round"/>
  `);
}
function cat() {
  return svg(120, 100, `
    <path d="M96 70C116 64 118 40 104 34" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M96 70C116 64 118 40 104 34" fill="none" stroke="#ff9a3a" stroke-width="5" stroke-linecap="round"/>
    ${shaded('M24 86C20 64 34 52 60 52C86 52 100 64 96 86Z', '#ff9a3a', '#d86a1a', 'M24 80h72v10h-72Z', { extra: '<path d="M44 56l4 12M60 54v12M76 56l-4 12" stroke="#d86a1a" stroke-width="4"/>' })}
    ${shaded('M20 50L18 16L38 30C46 26 56 26 64 30L84 16L82 50C82 64 70 72 52 72C34 72 20 64 20 50Z', '#ff9a3a', '#d86a1a', 'M20 54C24 66 36 72 52 72C68 72 80 64 82 54L82 76H20Z')}
    ${eye(40, 48, 3.4, 5)}${eye(62, 48, 3.4, 5)}<path d="M48 58l3 3l3 -3" fill="none" ${sw(2.4)}/>
  `);
}

/* ---------------- the bosses' machines ---------------- */
// THE BULL: Big Bruno's bulldozer with bull horns on the cab, Bruno at the wheel
function bull() {
  return svg(300, 210, `
    ${shaded(rect(20, 150, 230, 50, 25), '#3a3550', '#26223a', '', { extra: [40, 85, 130, 175, 220].map(x => `<circle cx="${x + 5}" cy="175" r="12" fill="#7a7690" stroke="#22172e" stroke-width="3"/>`).join('') })}
    ${shaded('M30 104h170l18 50h-200Z', '#e8344e', '#b0203a', 'M30 140h188v14h-188Z', { extra: '<path d="M50 114h120" stroke="#ffd23f" stroke-width="6"/>' })}
    ${shaded('M88 40h80l10 66h-100Z', '#e8344e', '#b0203a', 'M150 40h18l10 66h-28Z')}
    ${shaded('M98 52h58l6 42h-70Z', '#a8e0ff', '#7ab8e0', '', { hi: 'M104 56l12 -2l-14 30Z', hiA: 0.8 })}
    <g transform="translate(126 82)">${shaded(ell(0, -6, 16, 15), '#ffcfa0', '#e8a070', '')}${shaded('M-18 -14C-18 -30 18 -30 18 -14Z', '#ffd23f', '#e8a312', '')}${eye(-6, -6, 2.6, 3.6)}${eye(7, -6, 2.6, 3.6)}<path d="M-6 4h12" ${sw(2.6)}/></g>
    ${shaded('M90 44C70 40 56 26 54 8C66 22 80 28 96 30Z', '#fff4dc', '#d8c8a0', '')}${shaded('M166 44C186 40 200 26 202 8C190 22 176 28 160 30Z', '#fff4dc', '#d8c8a0', '')}
    ${shaded('M214 92h24c20 0 40 28 44 70l2 30h-70Z', '#b8c0d0', '#7a8498', 'M250 96c14 12 28 34 32 66l2 30h-22Z', { extra: '<path d="M216 120h50M216 148h60" stroke="#7a8498" stroke-width="3"/>' })}
    ${limb('M200 112L222 108', 10, '#7a7690')}
    <path d="M10 160c-6 -6 -6 -16 2 -22M4 178c-8 -4 -10 -12 -6 -18" fill="none" stroke="#c8b8a0" stroke-width="5" stroke-linecap="round" opacity=".8"/>
  `);
}
// THE KRUSHER: the giant drill, its glass dome open, Mr. Krush inside
function krusher() {
  return svg(240, 320, `
    ${shaded('M70 190h100l-50 126Z', '#b8c0d0', '#7a8498', 'M120 190h50l-50 126Z', { extra: '<path d="M72 206l96 -4M80 230l80 -6M90 254l60 -6M100 278l40 -6M108 300l22 -4" stroke="#22172e" stroke-width="4"/><path d="M76 214l90 -4M86 238l70 -6M96 262l50 -6" stroke="#fff" stroke-width="2" opacity=".6"/>' })}
    ${shaded(rect(40, 120, 160, 76, 14), '#3a3550', '#26223a', 'M40 176h160v20h-160Z', { extra: '<path d="M40 136h160" stroke="#ffd23f" stroke-width="10" stroke-dasharray="16 12"/><circle cx="64" cy="164" r="8" fill="#e8344e" stroke="#22172e" stroke-width="3"/><circle cx="176" cy="164" r="8" fill="#7cf0a8" stroke="#22172e" stroke-width="3"/><path d="M90 158h60v14h-60Z" fill="#ffd23f" stroke="#22172e" stroke-width="3"/>' })}
    <text x="120" y="170" font-family="Arial Black, sans-serif" font-size="12" font-weight="900" text-anchor="middle" fill="#22172e">KRUSH</text>
    ${shaded('M56 122C56 70 86 40 120 40C154 40 184 70 184 122Z', '#a8e0ff', '#7ab8e0', '', { hi: 'M74 100C78 74 94 58 110 54C98 66 88 82 86 104Z', hiA: 0.8 })}
    <g transform="translate(120 98)">${shaded(ell(0, 0, 22, 22), '#ffcfa0', '#e8a070', '')}${shaded('M-26 -18h52l-4 6h-44Z', '#26223a', '#14101e', '')}${shaded(rect(-16, -46, 32, 30, 4), '#3a3550', '#26223a', '', { extra: '<path d="M-16 -24h32v6h-32Z" fill="#e8344e"/>' })}${eye(-8, 0, 2.6, 3.6)}${eye(8, 0, 2.6, 3.6)}<path d="M-10 -8l7 2M10 -8l-7 2" ${sw(3)}/>${shaded('M0 6C-8 6 -16 8 -18 14C-10 12 -4 12 0 14C4 12 10 12 18 14C16 8 8 6 0 6Z', '#5c5878', '#3a3550', '')}</g>
    <path d="M18 150c-10 -8 -10 -20 0 -28M222 150c10 -8 10 -20 0 -28" fill="none" stroke="#ff8a2a" stroke-width="6" stroke-linecap="round"/>
  `);
}

/* ---------------- loot and props ---------------- */
const crate = () => svg(100, 100, `${shaded(rect(6, 6, 88, 88, 4), '#c98a4a', '#94602e', 'M6 74h88v20h-88Z', { extra: '<path d="M10 10L90 90M90 10L10 90" stroke="#94602e" stroke-width="10"/><path d="M6 30h88M6 70h88" stroke="#22172e" stroke-width="3"/>' })}`);
const cash = () => svg(100, 110, `${shaded('M30 30C14 50 10 80 20 96C40 108 62 108 80 96C90 80 86 50 70 30Z', '#7cc86a', '#4e9a46', 'M60 30C78 50 88 80 80 96C70 102 60 105 50 106Z')}<path d="M30 30L38 14L50 24L62 12L70 30Z" fill="#7cc86a" ${sw(4)}/><path d="M28 32Q50 40 72 32" fill="none" ${sw(5)}/><text x="50" y="84" font-family="Arial Black, sans-serif" font-size="38" font-weight="900" text-anchor="middle" fill="#fff" stroke="#22172e" stroke-width="3">$</text>`);
const helmet = () => svg(110, 80, `${shaded('M14 60C14 26 34 10 56 10C78 10 96 26 96 60Z', C.hat, C.hatS, 'M76 14C90 22 96 40 96 60H82C84 40 82 24 76 14Z', { hi: 'M28 44C30 30 40 20 50 18C42 26 38 34 38 46Z', hiA: 0.7 })}${shaded(rect(4, 56, 102, 12, 6), C.hat, C.hatS, '')}`);
const bomb = () => svg(110, 120, `${shaded(rect(14, 40, 82, 70, 10), '#e8344e', '#b0203a', 'M74 40h22v70h-22Z', { extra: '<path d="M14 58h82M14 92h82" stroke="#22172e" stroke-width="3"/>' })}${shaded(rect(30, 56, 50, 22, 4), '#1a1a2a', '#000', '', { extra: '<text x="55" y="73" font-family="monospace" font-size="18" font-weight="900" text-anchor="middle" fill="#ff5050">0:05</text>' })}<path d="M40 40C40 20 60 14 70 24" fill="none" ${sw(4)}/><path d="M70 24l10 -10" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/><circle cx="84" cy="10" r="6" fill="#fff6a0"/>`);
const jack = () => svg(100, 110, `${shaded(rect(20, 84, 60, 18, 4), '#3a3550', '#26223a', '')}${shaded('M30 84L50 30L70 84Z', '#ffd23f', '#e8a312', 'M50 30L70 84H56Z')}${shaded(rect(34, 18, 32, 14, 3), '#b8c0d0', '#7a8498', '')}<path d="M70 70h22" ${sw(6)}/><path d="M70 70h22" stroke="#e8344e" stroke-width="3"/>`);
const mega = () => svg(90, 120, `${shaded(rect(16, 24, 58, 86, 10), '#e8344e', '#b0203a', 'M56 24h18v86h-18Z', { extra: '<path d="M30 50l14 -6l-4 14l14 -4l-18 26l4 -16l-12 4Z" fill="#ffd23f" stroke="#22172e" stroke-width="2.4"/>' })}${shaded(rect(24, 12, 42, 14, 4), '#b8c0d0', '#7a8498', '')}<text x="45" y="104" font-family="Arial Black, sans-serif" font-size="13" font-weight="900" text-anchor="middle" fill="#fff">MEGA</text>`);
// a chunk of broken concrete with rebar sticking out (scattered over the art)
function chunk(seed = 1) {
  let s = seed * 9301; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const n = 7, pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, d = 30 + r() * 16; pts.push([50 + Math.cos(a) * d, 50 + Math.sin(a) * d]); }
  const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';
  return svg(100, 100, `<path d="M40 30L30 4M62 40L80 10" stroke="#8a4a26" stroke-width="5" stroke-linecap="round"/>${shaded(d, '#b8b0a8', '#8a8278', `M0 60L100 ${50 + r() * 20}V100H0Z`, { hi: `M30 30L50 ${24 + r() * 6}L44 40Z`, hiA: 0.5 })}`);
}

window.WRECK_ART = { hannaPound, hannaStand, krush, goon, rat, welder, tinbot, dozy, tenant, cat, bull, krusher, crate, cash, helmet, bomb, jack, mega, chunk };
})();
