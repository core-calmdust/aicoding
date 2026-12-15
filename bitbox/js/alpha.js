/* BITBOX — the ALPHA / PRE-ALPHA mark (window.BBAlpha). A game still being made but already open to play stands in the hall as an
   alpha (games.js alpha: true; こあ2 2026-12-13「他のゲームはアルファとして公開。筐体にアルファの文字を大きめにどこかに」):
   its cabinet carries a printed sash across the marquee's corner, a sticker on the front beside the coin entry and one on
   each side, and its row in the game list a small tag. One look for every game (the platform's mark, not the game's
   own art): signal red-orange with a cream α in a disc and ALPHA / VERSION in the BITBOX logo's letters.
   The letters are Tilt Warp (Andy Clymer, SIL Open Font License 1.1) — the face of the BiTBOX logo — kept here as
   outlines (font units, y down, baseline 0, cap height 680) so no font has to load; the α is drawn from its o.
   kind: 'alpha' (games.js alpha: true) or 'pre' (games.js pre: true, PRE-ALPHA — こあ2 2026-12-15「既存のBitBoxで
   AlphaになってるタイトルはPreに変更」; the site's stage word for WYRMSPHERE in 開発室). Same look, the word changes. */
(function () {
'use strict';
const G = {
  'A': [657, 'M0 0Q52 -168 104.5 -340Q157 -512 209 -680Q268 -680 328.5 -680Q389 -680 448 -680Q500 -512 552.5 -340Q605 -168 657 0Q614 0 569.5 0Q525 0 481 0Q471 -32 462 -64.5Q453 -97 443 -129Q386 -129 328.5 -129Q271 -129 214 -129Q204 -97 195 -64.5Q186 -32 176 0Q133 0 88.5 0Q44 0 0 0ZM258 -278Q293 -278 328.5 -278Q364 -278 399 -278Q382 -337 364 -397Q346 -457 329 -516Q312 -457 293.5 -397Q275 -337 258 -278Z'],
  'L': [483, 'M65 0Q65 -168 65 -340Q65 -512 65 -680Q109 -680 153 -680Q197 -680 240 -680Q240 -551 240 -419.5Q240 -288 240 -159Q293 -159 347 -159Q401 -159 453 -159Q453 -120 453 -79.5Q453 -39 453 0Q357 0 259 0Q161 0 65 0Z'],
  'P': [593, 'M65 0Q65 -168 65 -340Q65 -512 65 -680Q127 -680 189.5 -680Q252 -680 313 -680Q390 -680 447 -650.5Q504 -621 536 -568Q568 -515 568 -444Q568 -374 536.5 -321Q505 -268 450.5 -239Q396 -210 327 -210Q305 -210 283.5 -210Q262 -210 240 -210Q240 -158 240 -105Q240 -52 240 0Q197 0 153 0Q109 0 65 0ZM313 -523Q295 -523 276.5 -523Q258 -523 240 -523Q240 -483 240 -442.5Q240 -402 240 -362Q260 -362 281.5 -362Q303 -362 323 -362Q354 -362 373.5 -385Q393 -408 393 -442Q393 -477 372 -500Q351 -523 313 -523Z'],
  'H': [693, 'M240 0Q197 0 153 0Q109 0 65 0Q65 -168 65 -340Q65 -512 65 -680Q109 -680 153 -680Q197 -680 240 -680Q240 -619 240 -557.5Q240 -496 240 -435Q293 -435 347 -435Q401 -435 453 -435Q453 -496 453 -557.5Q453 -619 453 -680Q497 -680 541 -680Q585 -680 628 -680Q628 -512 628 -340Q628 -168 628 0Q585 0 541 0Q497 0 453 0Q453 -68 453 -137.5Q453 -207 453 -274Q401 -274 347 -274Q293 -274 240 -274Q240 -207 240 -137.5Q240 -68 240 0Z'],
  'V': [647, 'M178 -680Q215 -566 251.5 -450Q288 -334 325 -220Q362 -334 399 -450Q436 -566 473 -680Q516 -680 560 -680Q604 -680 647 -680Q593 -512 537.5 -340Q482 -168 428 0Q376 0 323.5 0Q271 0 219 0Q165 -168 109.5 -340Q54 -512 0 -680Q44 -680 89 -680Q134 -680 178 -680Z'],
  'E': [528, 'M65 0Q65 -168 65 -340Q65 -512 65 -680Q166 -680 269 -680Q372 -680 473 -680Q473 -642 473 -602Q473 -562 473 -524Q415 -524 356.5 -524Q298 -524 240 -524Q240 -499 240 -474.5Q240 -450 240 -425Q293 -425 347 -425Q401 -425 453 -425Q453 -388 453 -350Q453 -312 453 -274Q401 -274 347 -274Q293 -274 240 -274Q240 -245 240 -215Q240 -185 240 -156Q298 -156 356.5 -156Q415 -156 473 -156Q473 -118 473 -78Q473 -38 473 0Q372 0 269 0Q166 0 65 0Z'],
  'R': [626, 'M65 0Q65 -168 65 -340Q65 -512 65 -680Q125 -680 185.5 -680Q246 -680 306 -680Q382 -680 439 -651.5Q496 -623 527.5 -571.5Q559 -520 559 -451Q559 -392 535 -346Q511 -300 470 -271Q510 -204 550.5 -135.5Q591 -67 631 0Q582 0 533 0Q484 0 435 0Q404 -56 372.5 -114Q341 -172 309 -228Q292 -228 274.5 -228Q257 -228 240 -228Q240 -172 240 -114Q240 -56 240 0Q197 0 153 0Q109 0 65 0ZM306 -522Q290 -522 273.5 -522Q257 -522 240 -522Q240 -485 240 -448Q240 -411 240 -374Q259 -374 278 -374Q297 -374 316 -374Q346 -374 365 -395.5Q384 -417 384 -448Q384 -480 363.5 -501Q343 -522 306 -522Z'],
  'S': [538, 'M512 -205Q512 -205 512 -205Q512 -205 512 -205Q512 -129 472.5 -81.5Q433 -34 366.5 -13Q300 8 218 5.5Q136 3 51 -20Q51 -63 51 -106Q51 -149 51 -192Q129 -164 193 -157Q257 -150 295 -162.5Q333 -175 333 -205Q333 -226 312 -239.5Q291 -253 257.5 -264Q224 -275 187 -289.5Q150 -304 116.5 -326.5Q83 -349 62 -385.5Q41 -422 41 -477Q41 -545 77 -592Q113 -639 174.5 -663Q236 -687 314.5 -687Q393 -687 477 -663Q477 -620 477 -577Q477 -534 477 -491Q407 -521 348.5 -527.5Q290 -534 255 -521.5Q220 -509 220 -481Q220 -461 241 -448Q262 -435 295.5 -424.5Q329 -414 366 -399.5Q403 -385 436.5 -361.5Q470 -338 491 -300.5Q512 -263 512 -205Z'],
  'I': [315, 'M70 0Q70 -168 70 -340Q70 -512 70 -680Q114 -680 158 -680Q202 -680 245 -680Q245 -512 245 -340Q245 -168 245 0Q202 0 158 0Q114 0 70 0Z'],
  'O': [736, 'M368 16Q368 16 368 16Q368 16 368 16Q295 16 233 -10.5Q171 -37 126 -85Q81 -133 56 -198.5Q31 -264 31 -341Q31 -418 56 -483Q81 -548 126 -595.5Q171 -643 233 -669.5Q295 -696 368 -696Q441 -696 502.5 -669.5Q564 -643 609.5 -595.5Q655 -548 680 -483Q705 -418 705 -341Q705 -264 680 -198.5Q655 -133 609.5 -85Q564 -37 502.5 -10.5Q441 16 368 16ZM368 -146Q368 -146 368 -146Q368 -146 368 -146Q417 -146 452 -170.5Q487 -195 506.5 -239Q526 -283 526 -341Q526 -399 506.5 -442Q487 -485 452 -509.5Q417 -534 368 -534Q320 -534 284.5 -510Q249 -486 229.5 -442.5Q210 -399 210 -341Q210 -283 229.5 -239Q249 -195 284.5 -170.5Q320 -146 368 -146Z'],
  'N': [693, 'M65 0Q65 -168 65 -340Q65 -512 65 -680Q109 -680 153.5 -680Q198 -680 241 -680Q294 -585 348.5 -488Q403 -391 456 -296Q456 -391 456 -488Q456 -585 456 -680Q499 -680 542 -680Q585 -680 628 -680Q628 -512 628 -340Q628 -168 628 0Q585 0 540.5 0Q496 0 452 0Q399 -95 344.5 -192Q290 -289 237 -384Q237 -289 237 -192Q237 -95 237 0Q194 0 151 0Q108 0 65 0Z'],
  'T': [542, 'M184 0Q184 -129 184 -260.5Q184 -392 184 -521Q146 -521 107 -521Q68 -521 30 -521Q30 -560 30 -600.5Q30 -641 30 -680Q149 -680 271 -680Q393 -680 512 -680Q512 -641 512 -600.5Q512 -560 512 -521Q475 -521 436 -521Q397 -521 359 -521Q359 -392 359 -260.5Q359 -129 359 0Q316 0 272 0Q228 0 184 0Z'],
  '-': [420, 'M48 -330L372 -330L372 -186L48 -186Z'],
  o: [600, 'M300 16Q300 16 300 16Q300 16 300 16Q242 16 192 -4.5Q142 -25 105 -62.5Q68 -100 47.5 -150Q27 -200 27 -259Q27 -318 47.5 -368Q68 -418 105 -455Q142 -492 192 -512.5Q242 -533 300 -533Q359 -533 408.5 -512.5Q458 -492 495 -455Q532 -418 552.5 -368Q573 -318 573 -259Q573 -200 552.5 -150Q532 -100 495 -62.5Q458 -25 408.5 -4.5Q359 16 300 16ZM300 -133Q300 -133 300 -133Q300 -133 300 -133Q349 -133 378.5 -168.5Q408 -204 408 -259Q408 -315 378.5 -349.5Q349 -384 300 -384Q251 -384 221.5 -349.5Q192 -315 192 -259Q192 -204 221.5 -168.5Q251 -133 300 -133Z'],
};
const P = {};   // Path2D per letter, made once
const path = ch => P[ch] || (P[ch] = new Path2D(G[ch][1]));
const CAP = 680;
const INK = '#1b0f22', CREAM = '#fff4dc', RED0 = '#ff6a3a', RED1 = '#e3124c';
// the width of a word set at cap height ch, letters spaced by sp (a fraction of ch)
function measure(word, ch, sp = 0) { let w = 0; for (const c of word) w += G[c][0] / CAP * ch; return w + Math.max(0, word.length - 1) * sp * ch; }
// fill word with its left baseline at x, y
function word(g, text, x, y, ch, sp = 0) {
  const k = ch / CAP;
  for (const c of text) { g.save(); g.translate(x, y); g.scale(k, k); g.fill(path(c)); g.restore(); x += G[c][0] * k + sp * ch; }
}
// the α: Tilt Warp's o for the bowl, and a stroke of the same weight down its right side that runs out past the
// x-height at the top and flicks to the right at the foot (x-height 533 font units). Its box: 0..700 wide, -560..16 tall
function alphaGlyph(g, x, y, ch) {
  const k = ch / CAP; g.save(); g.translate(x, y); g.scale(k, k);
  g.fill(path('o'));
  const s = new Path2D('M452 -500Q470 -545 515 -560L650 -560Q600 -520 590 -440L590 -190Q590 -118 630 -118L700 -118L700 0Q672 12 612 12Q520 12 470 -70Q452 -104 452 -170Z');
  g.fill(s); g.restore();
}
const TOP = kind => kind === 'pre' ? 'PRE-ALPHA' : 'ALPHA';
// the sticker's sizes at height h (its top word's cap height and baseline, its width without the rim)
function lay(h, kind) {
  const pre = kind === 'pre', capA = h * (pre ? 0.3 : 0.4), capV = h * 0.13;
  const tw = Math.max(measure(TOP(kind), capA, pre ? 0.03 : 0.02), measure('VERSION', capV, 0.42));
  const pad = h * 0.16, disc = h * 0.74;
  return { pre, capA, capV, tw, pad, disc, by: h * (pre ? 0.08 : 0.1), w: pad + disc + h * 0.14 + tw + pad * 1.35 };
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const A = {
  measure, word, alphaGlyph,
  // the sticker's width for a height of 1 (rim included), so a place can size it to the room it has
  ratio(kind) { return lay(1, kind).w + 0.12; },
  // the sticker: h tall, centred on (cx, cy), turned by rot. A pill with an ink rim and a cream keyline, the α disc on
  // the left, ALPHA over VERSION on the right. Returns its width.
  badge(g, cx, cy, h, rot = 0, kind = 'alpha') {
    const L = lay(h, kind), { capA, capV, pad, disc, w } = L, x0 = -w / 2, y0 = -h / 2, T = TOP(kind), sp = L.pre ? 0.03 : 0.02;
    g.save(); g.translate(cx, cy); g.rotate(rot);
    // a soft shadow under the sticker, then the ink rim
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = h * 0.12; g.shadowOffsetY = h * 0.05;
    g.fillStyle = INK; rr(g, x0 - h * 0.06, y0 - h * 0.06, w + h * 0.12, h + h * 0.12, h * 0.56); g.fill(); g.restore();
    const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, RED0); gr.addColorStop(1, RED1);
    g.fillStyle = gr; rr(g, x0, y0, w, h, h * 0.5); g.fill();
    // a gloss over the top half and the cream keyline inside the edge
    g.save(); rr(g, x0, y0, w, h, h * 0.5); g.clip();
    const gl = g.createLinearGradient(0, y0, 0, y0 + h * 0.55); gl.addColorStop(0, 'rgba(255,255,255,.32)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fillRect(x0, y0, w, h * 0.55);
    // hazard hatching, faint, along the bottom
    g.fillStyle = 'rgba(80,0,20,.16)'; for (let x = x0 - h; x < x0 + w + h; x += h * 0.22) { g.beginPath(); g.moveTo(x, y0 + h); g.lineTo(x + h * 0.11, y0 + h); g.lineTo(x + h * 0.11 + h * 0.2, y0 + h * 0.8); g.lineTo(x + h * 0.2, y0 + h * 0.8); g.fill(); }
    g.restore();
    g.strokeStyle = CREAM; g.lineWidth = h * 0.035; rr(g, x0 + h * 0.07, y0 + h * 0.07, w - h * 0.14, h - h * 0.14, h * 0.43); g.stroke();
    // the α disc
    const dx = x0 + pad + disc / 2;
    g.fillStyle = INK; g.beginPath(); g.arc(dx, 0, disc / 2 + h * 0.025, 0, Math.PI * 2); g.fill();
    g.fillStyle = CREAM; g.beginPath(); g.arc(dx, 0, disc / 2 - h * 0.02, 0, Math.PI * 2); g.fill();
    const ac = disc * 0.78, aw = 700 / CAP * ac; g.fillStyle = INK; alphaGlyph(g, dx - aw / 2 - ac * 0.01, ac * 0.405, ac);
    // ALPHA (an ink drop under cream) and VERSION
    const tx = dx + disc / 2 + h * 0.14, by = y0 + h * 0.5 + L.by;
    g.fillStyle = INK; word(g, T, tx + h * 0.03, by + h * 0.04, capA, sp);
    g.fillStyle = CREAM; word(g, T, tx, by, capA, sp);
    g.fillStyle = INK; word(g, 'VERSION', tx + h * 0.012, y0 + h * 0.84 + h * 0.015, capV, 0.42);
    g.fillStyle = CREAM; word(g, 'VERSION', tx, y0 + h * 0.84, capV, 0.42);
    g.restore();
    return w;
  },
  // the sash across the top right corner of a sheet w×h (the marquee): a band b wide at 45°, ink edges and cream
  // keylines, "α ALPHA" along it (PRE-ALPHA: the word alone, smaller, so it fits the corner)
  sash(g, w, h, b, kind = 'alpha') {
    const d = b * 2.35;   // how far in from the corner the band's middle crosses the top and right edges
    g.save();
    const mx = w - d / 2, my = d / 2;   // the band's middle point (on the corner's diagonal)
    g.translate(mx, my); g.rotate(Math.PI / 4);
    const L = d * 2.2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = b * 0.25; g.shadowOffsetY = b * 0.08;
    g.fillStyle = INK; g.fillRect(-L / 2, -b / 2 - b * 0.07, L, b + b * 0.14); g.restore();
    const gr = g.createLinearGradient(0, -b / 2, 0, b / 2); gr.addColorStop(0, RED0); gr.addColorStop(1, RED1);
    g.fillStyle = gr; g.fillRect(-L / 2, -b / 2, L, b);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-L / 2, -b / 2, L, b * 0.4);
    g.fillStyle = CREAM; g.fillRect(-L / 2, -b / 2 + b * 0.09, L, b * 0.04); g.fillRect(-L / 2, b / 2 - b * 0.13, L, b * 0.04);
    if (kind === 'pre') {
      const cap = b * 0.35, sp = 0.05, tw = measure('PRE-ALPHA', cap, sp), x = -tw / 2, by = cap / 2;
      g.fillStyle = INK; word(g, 'PRE-ALPHA', x + b * 0.03, by + b * 0.035, cap, sp);
      g.fillStyle = CREAM; word(g, 'PRE-ALPHA', x, by, cap, sp);
      g.restore(); return;
    }
    const cap = b * 0.46, tw = measure('ALPHA', cap, 0.06), ac = cap * 1.05, aw = 700 / CAP * ac, gap = cap * 0.35, all = aw + gap + tw;
    let x = -all / 2; const by = cap / 2;
    g.fillStyle = INK; alphaGlyph(g, x + b * 0.03, by + b * 0.035, ac); word(g, 'ALPHA', x + aw + gap + b * 0.03, by + b * 0.035, cap, 0.06);
    g.fillStyle = CREAM; alphaGlyph(g, x, by, ac); word(g, 'ALPHA', x + aw + gap, by, cap, 0.06);
    g.restore();
  },
};
window.BBAlpha = A;
})();
