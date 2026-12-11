/* GHOST TRAIN — the printed art of the cabinet (instruction cards, marquee, side art): Stella, her cart and the ghosts of
   Moonlight Land drawn as flat cel illustrations, not pixels. Each entry returns an SVG string; cabinet.js turns them
   into images. All characters are originals of this game (claude/bitbox-spec.md §3.1). Outline OL, one shade, a highlight. */
(function () {
'use strict';
const OL = '#1e1030';                  // ink line
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
// fill a shape, then lay a shade (and a highlight) clipped to it
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 'g' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.7}"/>` : ''}${opt.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
const eye = (x, y, rx = 7, ry = 10.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x + rx * 0.32}" cy="${y - ry * 0.42}" rx="${rx * 0.44}" ry="${ry * 0.34}" fill="#fff"/><circle cx="${x - rx * 0.35}" cy="${y + ry * 0.42}" r="${rx * 0.2}" fill="#fff" opacity=".8"/>`;
const blush = (x, y, r = 9, c = '#ff7aa2') => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.58}" fill="${c}" opacity=".6"/>`;

/* ---------- Stella: orange cap, brown ponytail, yellow raincoat, the flashlight held out in front ----------
   Drawn as a Japanese anime heroine (こあ 2026-12-11「もっと日本のアニメっぽく」): a small round face with a soft chin,
   big tall eyes set low (gradient iris, a tall pupil, several catch-lights, a heavy lash line with a wing), a dot of a
   nose, a small mouth, bangs in pointed locks with a strand between the eyes, long side locks, an ahoge out of the cap,
   a ring of shine on the hair, soft blush with fine strokes; a low, chibi body. Fine ink lines. */
const HAIR = '#a35a32', HAIR_D = '#6b3420', HAIR_L = '#e8a874', SKIN = '#fff0e4', SKIN_D = '#ffc8b0', LINE = 3;
// one big anime eye (flip: the far side of the face)
function aEye(x, y, flip) {
  const k = flip ? -1 : 1, id = 'ir' + (++uid);
  return `<g transform="translate(${x} ${y}) scale(1.1) translate(${-x} ${-y})"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16225e"/><stop offset=".42" stop-color="#2a63cf"/><stop offset=".78" stop-color="#55c4ff"/><stop offset="1" stop-color="#c2f6ff"/></linearGradient></defs>
    <path d="M${x - 11} ${y - 7}C${x - 11} ${y - 15} ${x + 11} ${y - 15} ${x + 11} ${y - 7}L${x + 11} ${y + 5}C${x + 11} ${y + 15} ${x - 11} ${y + 15} ${x - 11} ${y + 5}Z" fill="#fff"/>
    <ellipse cx="${x + k * 0.6}" cy="${y + 1.5}" rx="9.2" ry="13.4" fill="url(#${id})" stroke="#13204e" stroke-width="1.2"/>
    <ellipse cx="${x + k * 0.6}" cy="${y - 0.5}" rx="4.3" ry="7.2" fill="#0a1030"/>
    <path d="M${x - 6} ${y + 9}C${x - 2} ${y + 13} ${x + 3} ${y + 13} ${x + 7} ${y + 9}" fill="none" stroke="#e4fcff" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>
    <ellipse cx="${x + k * 3.6}" cy="${y - 5.5}" rx="3.6" ry="5" fill="#fff"/><circle cx="${x - k * 4}" cy="${y + 5.5}" r="2" fill="#fff"/><circle cx="${x + k * 4.4}" cy="${y + 4}" r="1.1" fill="#fff"/>
    <path d="M${x - 9} ${y - 19}Q${x} ${y - 23} ${x + 10} ${y - 19}" fill="none" stroke="${OL}" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>
    <path d="M${x - 12.5} ${y - 8}C${x - 7} ${y - 17} ${x + 6} ${y - 17.5} ${x + 12.5} ${y - 10}" fill="none" stroke="${OL}" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M${x + k * 10.5} ${y - 12}L${x + k * 17} ${y - 15}L${x + k * 13.5} ${y - 8.5}Z" fill="${OL}" stroke="${OL}" stroke-width="1" stroke-linejoin="round"/>
    <path d="M${x - k * 12} ${y - 7}L${x - k * 13} ${y - 3}" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M${x + k * 3} ${y + 15}Q${x + k * 8.5} ${y + 13.5} ${x + k * 11} ${y + 8}" fill="none" stroke="${OL}" stroke-width="1.5" stroke-linecap="round"/></g>`;
}
// a closed, smiling eye (a soft ^) with a lash wing
const aHappy = (x, y, flip) => { const k = flip ? -1 : 1; return `<path d="M${x - 11} ${y + 3}C${x - 6} ${y - 8} ${x + 6} ${y - 8} ${x + 11} ${y + 3}" fill="none" stroke="${OL}" stroke-width="3.6" stroke-linecap="round"/><path d="M${x + k * 11} ${y + 3}L${x + k * 15} ${y + 1}" stroke="${OL}" stroke-width="2" stroke-linecap="round"/>`; };
// blush: a soft glow with three fine strokes
function aBlush(x, y) {
  const id = 'bl' + (++uid);
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#ff7fa4" stop-opacity=".75"/><stop offset="1" stop-color="#ff7fa4" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="${x}" cy="${y}" rx="11" ry="6.5" fill="url(#${id})"/><path d="M${x - 5} ${y + 2}l2.4 -4.4M${x - 1} ${y + 2}l2.4 -4.4M${x + 3} ${y + 2}l2.4 -4.4" stroke="#ff5f8f" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>`;
}
function lumiBody(pose) {
  const cheer = pose === 'cheer';
  // ponytail: a full tail swinging back in locks, a ring of shine, a pink scrunchie
  const tail = shaded('M70 66C48 54 20 60 10 82C5 94 9 108 18 118C16 106 22 98 30 96C24 110 28 124 40 132C38 120 44 110 54 106C62 96 68 84 70 66Z', HAIR, HAIR_D, 'M8 102C20 114 34 124 46 130L46 142L0 142Z', { w: LINE, hi: 'M24 78C32 72 44 69 56 71C46 73 38 76 31 81Z', hiC: HAIR_L, hiA: 0.95 })
    + `<path d="M26 94C34 90 42 90 50 94M34 112C40 106 46 103 54 102" fill="none" stroke="${HAIR_D}" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse cx="68" cy="72" rx="6.5" ry="9.5" fill="#ff5c8d" ${sw(2.4)} transform="rotate(-20 68 72)"/><path d="M65 67q2.4 3.6 1 9" fill="none" stroke="#ffc6da" stroke-width="1.8" stroke-linecap="round"/>`;
  // back hair, falling to the shoulders
  const back = shaded('M60 82C56 54 76 34 104 34C132 34 152 54 148 82C150 102 148 120 140 134L68 134C60 120 58 102 60 82Z', HAIR, HAIR_D, 'M56 114L152 114L152 140L56 140Z', { w: LINE });
  // the raincoat on a small body: a wide collar, toggles, a little ghost pin
  const coat = shaded('M70 128C68 150 66 178 64 206L146 206C144 178 142 150 140 128C128 121 82 121 70 128Z', '#ffd84a', '#f4a72a', 'M122 120L160 120L160 210L130 210C132 178 130 148 122 120Z', { w: LINE, hi: 'M76 138C75 154 73 170 72 186L78 186C78 170 80 154 82 138Z', hiA: 0.6 })
    + `<path d="M80 126L104 146L128 126L122 140L104 154L86 140Z" fill="#fff3a0" ${sw(2.4)}/><path d="M104 154V204" stroke="${OL}" stroke-width="2.2"/>
    <path d="M97 130L104 136L111 130" fill="#ff5c8d" ${sw(1.8)}/>
    <rect x="109" y="164" width="7" height="11" rx="3.5" fill="#ff7a2a" ${sw(1.8)}/><rect x="109" y="184" width="7" height="11" rx="3.5" fill="#ff7a2a" ${sw(1.8)}/>
    <g transform="translate(86 170)"><path d="M-7 3C-7 -5 -4 -9 0 -9C4 -9 7 -5 7 3L4.6 1.4L2.3 3.6L0 1.4L-2.3 3.6L-4.6 1.4Z" fill="#fff" ${sw(1.8)}/><circle cx="-2.4" cy="-2.6" r="1.2" fill="${OL}"/><circle cx="2.4" cy="-2.6" r="1.2" fill="${OL}"/></g>`;
  // face: small and round, the chin soft and a little to the right (she looks ahead)
  const face = `<path d="M97 120L97 134L112 134L112 120Z" fill="${SKIN_D}" ${sw(2.4)}/>`
    + shaded('M62 84C62 58 82 46 104 46C126 46 146 58 146 84C146 104 138 118 125 126C117 131 111 133 107 133C101 133 93 130 85 126C71 118 62 104 62 84Z', SKIN, SKIN_D, 'M66 104C78 118 94 124 112 123C102 129 94 130 86 127Z', { w: LINE });
  // bangs: pointed locks with gaps, one long strand between the eyes; side locks down past the chin
  const tips = [[146, 90], [133, 84], [121, 90], [106, 99], [93, 88], [79, 84], [65, 92]], vals = [[139, 68], [127, 70], [114, 66], [99, 70], [86, 66], [72, 70]];
  let bd = 'M61 70C64 50 84 42 104 42C126 42 144 50 148 70';
  tips.forEach((t, i) => { const v = i ? vals[i - 1] : [148, 70]; bd += `Q${v[0] + 1} ${(v[1] + t[1]) / 2 + 3} ${t[0]} ${t[1]}`; const n = vals[i]; if (n) bd += `Q${t[0] - 2} ${t[1] - 9} ${n[0]} ${n[1]}`; });
  bd += 'Q64 82 61 70Z';
  const ring = 'M74 60C80 56 86 55 92 55L91 59C86 59 81 60 76 63Z M98 54C104 53 110 53 116 54L115 58C110 57 104 57 99 58Z M122 55C128 56 133 58 137 61L134 64C131 62 126 60 121 59Z';
  const bangs = shaded(bd, HAIR, HAIR_D, 'M58 80L150 80L150 100L58 100Z', { w: 2.6,
      extra: `<path d="${ring}" fill="${HAIR_L}"/><path d="M99 60Q96 74 104 90M118 58Q119 70 122 82M84 58Q80 68 82 78" fill="none" stroke="${HAIR_D}" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>` })
    + shaded('M64 66C54 90 56 118 60 140C64 132 66 122 68 112C70 100 70 86 72 74Z', HAIR, HAIR_D, 'M50 104L74 104L74 142L50 142Z', { w: 2.6, hi: 'M62 86C60 96 60 104 61 112C62 104 63 96 65 88Z', hiC: HAIR_L, hiA: 0.9 })
    + shaded('M144 66C154 90 152 118 148 140C144 132 142 122 140 112C138 100 138 86 136 74Z', HAIR, HAIR_D, 'M134 104L158 104L158 142L134 142Z', { w: 2.6 });
  // brows: thin arcs seen through the bangs
  const brows = `<path d="M75 80Q85 75 96 79M114 79Q124 75 135 80" fill="none" stroke="${HAIR_D}" stroke-width="2" stroke-linecap="round" opacity=".85"/>`;
  const nose = `<path d="M109 110l1.4 1.8" stroke="#e8957a" stroke-width="1.8" stroke-linecap="round"/>`;
  const mouth = cheer
    ? `<path d="M98 117C99 129 113 129 115 117C110 119 103 119 98 117Z" fill="#d6304f" ${sw(1.8)}/><path d="M101 124C104 127 109 127 112 123C108 122 104 122 101 124Z" fill="#ff8fae"/>`
    : `<path d="M100 119C102 125 110 125 112 118C108 120 104 120 100 119Z" fill="#d6304f" ${sw(1.6)}/><path d="M103 122C105 124 108 124 110 121" fill="none" stroke="#ff8fae" stroke-width="1.6" stroke-linecap="round"/>`;
  const features = (cheer ? `${aHappy(85, 100, true)}${aEye(124, 98)}` : `${aEye(85, 98, true)}${aEye(124, 98)}`) + aBlush(73, 114) + aBlush(137, 114) + nose + mouth;
  // cap: pushed back so the bangs show, a stripe, a star badge, the brim jutting forward; an ahoge pokes out on top
  const ahD = 'M80 32C74 20 78 10 88 8C82 12 80 18 84 27', ahoge = `<path d="${ahD}" fill="none" stroke="${OL}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="${ahD}" fill="none" stroke="${HAIR}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cap = ahoge + shaded('M63 62C63 38 82 24 104 24C126 24 145 38 145 62C122 54 86 54 63 62Z', '#ff9a2e', '#e86a18', 'M122 18L160 18L160 72L128 58C130 44 127 30 122 18Z', { w: LINE, hi: 'M74 44C80 34 90 29 100 29C92 32 84 38 80 46Z', hiA: 0.6 })
    + `<path d="M65 52C88 45 120 45 143 52" fill="none" stroke="#fff6c0" stroke-width="4.4"/>
    <path d="M126 58C145 54 166 56 179 64C166 70 146 70 128 66Z" fill="#e86a18" ${sw(2.8)}/><path d="M134 61C148 59 161 60 170 63" fill="none" stroke="#ff9a2e" stroke-width="2" stroke-linecap="round"/>
    <g transform="translate(90 38)"><circle r="7.5" fill="#fff" ${sw(2)}/><path d="M0 -5L1.4 -1.6L5 -1.6L2.1 0.8L3.2 4.4L0 2.3L-3.2 4.4L-2.1 0.8L-5 -1.6L-1.4 -1.6Z" fill="#ffd23f" ${sw(1.1)}/></g>`;
  // the arm and the flashlight, held out ahead (ride) or raised high (cheer)
  const torch = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="-4" y="-7.5" width="38" height="15" rx="5" fill="#a9afc4" ${sw(2.6)}/><rect x="2" y="-4.5" width="24" height="3.4" rx="1.7" fill="#fff" opacity=".7"/>
      <rect x="10" y="-7.5" width="6" height="15" fill="#ff5c7a" ${sw(1.8)}/>
      <path d="M34 -11L49 -15L49 15L34 11Z" fill="#c9ceff" ${sw(2.6)}/><path d="M47 -13L47 13" stroke="#fff27a" stroke-width="4"/><path d="M49 -15L49 15" stroke="${OL}" stroke-width="2.6"/></g>`;
  const sleeve = (d) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="18" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffd84a" stroke-width="12.4" stroke-linecap="round"/>`;
  const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="8.4" fill="${SKIN}" ${sw(2.6)}/>`;
  const arm = cheer
    ? `${sleeve('M132 138C146 120 152 96 154 78')}${torch(150, 68, -78)}${hand(154, 74)}${sleeve('M76 138C62 128 56 116 52 102')}${hand(52, 98)}`
    : `${sleeve('M130 140C148 142 160 134 170 124')}${torch(176, 118, -16)}${hand(174, 122)}`;
  return tail + back + coat + face + features + bangs + brows + cap + arm;
}
function lumi(pose) { return svg(240, 210, lumiBody(pose)); }

/* ---------- the cart: red coaster car, gold stripe, a star badge, the headlamp; Stella rides in it ---------- */
function cartG() {
  return `<g>
    ${shaded('M14 150L246 150C252 150 256 154 256 160L250 214C249 220 244 224 238 224L30 224C24 224 19 220 18 214L8 160C8 154 10 150 14 150Z', '#ff4d6d', '#c81e3a', 'M8 196L260 196L260 230L8 230Z', { w: 4.5, hi: 'M22 158L120 158L118 166L24 166Z', hiA: 0.45 })}
    <path d="M12 172L254 172L252 184L14 184Z" fill="#ffd23f" ${sw(3)}/><path d="M16 176L250 176" stroke="#fff27a" stroke-width="2"/>
    <path d="M6 146L254 146C260 146 262 150 260 154L8 154C2 154 2 146 6 146Z" fill="#7a0f2a" ${sw(3.5)}/>
    <g transform="translate(70 200)"><circle r="16" fill="#ffd23f" ${sw(3)}/><path d="M0 -10L3 -3L10 -3L4 2L6 9L0 5L-6 9L-4 2L-10 -3L-3 -3Z" fill="#ff4d6d" ${sw(1.8)}/></g>
    <rect x="234" y="156" width="20" height="22" rx="6" fill="#fff27a" ${sw(3)}/><rect x="238" y="160" width="7" height="7" rx="2" fill="#fff"/>
    <g>${[52, 208].map(x => `<circle cx="${x}" cy="230" r="17" fill="#3d3a7a" ${sw(4)}/><circle cx="${x}" cy="230" r="8" fill="#9aa0b5" ${sw(2.5)}/><circle cx="${x - 3}" cy="227" r="2.4" fill="#fff"/>`).join('')}</g>
  </g>`;
}
// Stella in the cart on a stretch of track, the flashlight out front
function ride(pose = 'ride') {
  return svg(290, 262, `<g transform="translate(26 6)">${lumiBody(pose)}</g>${cartG()}
    <path d="M0 250L290 250" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M0 250L290 250" stroke="#c3c8ff" stroke-width="4" stroke-linecap="round"/>`);
}
function cart() { return svg(266, 252, cartG()); }

/* ---------- the ghosts ---------- */
// SHEETY: a round sheet ghost with a wavy hem, big eyes, tongue out
function sheety(lit) {
  const body = 'M70 12C104 12 124 38 124 72L124 118C118 128 110 128 104 118C98 128 88 128 82 118C76 128 66 128 60 118C54 128 44 128 38 118C32 128 22 128 16 118L16 72C16 38 36 12 70 12Z';
  return svg(140, 136, shaded(body, lit ? '#fff9c8' : '#ffffff', lit ? '#ffe27a' : '#c3c8ff', 'M96 0L150 0L150 140L100 140C108 100 108 50 96 0Z', { w: 4.5, hi: 'M32 52C34 36 46 24 60 22C50 30 42 40 40 54Z', hiA: 0.9 })
    + `${eye(54, 62, 8, 12)}${eye(86, 62, 8, 12)}${blush(40, 82, 9)}${blush(100, 82, 9)}
    <path d="M58 86C64 98 78 98 84 86Z" fill="${OL}"/><path d="M66 92C68 104 78 104 78 92Z" fill="#ff4d6d" ${sw(2.5)}/>`);
}
// POPCORN: a puff of popcorn with tiny eyes, all in a bunch
function popcorn() {
  const puff = 'M50 14C58 6 72 8 76 18C88 14 98 24 94 36C104 42 102 58 92 62C94 74 82 82 72 78C66 88 50 88 44 80C34 86 20 80 22 68C10 64 8 48 18 42C12 30 24 18 36 22C38 14 44 12 50 14Z';
  return svg(110, 96, shaded(puff, '#fff6dc', '#ffcf9e', 'M60 50C76 54 92 50 110 40L110 100L0 100L0 70C20 66 40 56 60 50Z', { w: 4, hi: 'M28 36C30 28 38 24 46 26C40 30 34 34 32 40Z', hiA: 1 })
    + `<path d="M40 28C44 34 50 34 54 30M70 24C72 30 78 32 82 28" fill="none" stroke="#ffcf9e" stroke-width="3" stroke-linecap="round"/>
    ${eye(44, 50, 5, 7.5)}${eye(64, 50, 5, 7.5)}${blush(34, 62, 6)}${blush(76, 62, 6)}<path d="M48 62q6 6 12 0" fill="none" ${sw(3)}/>`);
}
// BOLTON: a green iron gremlin. A big hex bolt screwed into the top of his head, a dark visor with two square LED eyes,
// bolts through his temples, riveted
// iron cheek plates, a steel jaw full of square teeth, a heavy spanner over his shoulder, stubby boots
function imp() {
  const rivet = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#d8d2b8" ${sw(1.8)}/><circle cx="${x - 0.8}" cy="${y - 0.8}" r="1" fill="#fff"/>`;
  const hex = (x, y, r, fill = '#c3c8ff', shade = '#8a91e0') => { const pts = [0, 1, 2, 3, 4, 5].map(i => [x + r * Math.cos(i * Math.PI / 3), y + r * 0.62 * Math.sin(i * Math.PI / 3)]); const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';
    return `<path d="M${x - r} ${y}L${x - r} ${y + 9}L${x - r / 2} ${y + 9 + r * 0.54}L${x + r / 2} ${y + 9 + r * 0.54}L${x + r} ${y + 9}L${x + r} ${y}Z" fill="${shade}" ${sw(3.5)}/><path d="M${x - r / 2} ${y + r * 0.54}L${x - r / 2} ${y + 9 + r * 0.54}M${x + r / 2} ${y + r * 0.54}L${x + r / 2} ${y + 9 + r * 0.54}" ${sw(2.5)}/><path d="${d}" fill="${fill}" ${sw(3.5)}/>`; };
  return svg(150, 150, `
    <path d="M100 60L126 22L134 28L110 66Z" fill="#9aa0b5" ${sw(3.5)}/><path d="M118 18C126 8 142 12 142 26L134 26L126 22Z" fill="#9aa0b5" ${sw(3.5)}/><path d="M104 58L126 26" stroke="#fff" stroke-width="2" opacity=".6"/>
    <path d="M44 120L36 140L58 140L60 124M88 124L90 140L112 140L104 120" fill="#164a2a" ${sw(4)}/><path d="M36 140L58 140L58 134L38 134Z M90 140L112 140L110 134L90 134Z" fill="#5d6278" ${sw(3)}/>
    <path d="M66 22L84 22L84 44L66 44Z" fill="#9aa0b5" ${sw(3.5)}/><path d="M66 28L84 30M66 35L84 37M66 42L84 44" stroke="${OL}" stroke-width="1.8" opacity=".6"/>
    ${hex(75, 16, 20)}<circle cx="75" cy="16" r="4.5" fill="#5d6278" ${sw(2)}/><path d="M62 12L70 8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
    ${shaded('M75 40C108 40 126 60 126 88C126 116 104 130 75 130C46 130 24 116 24 88C24 60 42 40 75 40Z', '#45d6a0', '#2f8a3a', 'M98 32L150 32L150 140L98 140C112 104 112 66 98 32Z', { w: 4.5, hi: 'M36 74C38 62 46 54 58 50C48 58 42 66 42 76Z', hiA: 0.7 })}
    <path d="M14 76L26 76L26 92L14 92Z M124 76L136 76L136 92L124 92Z" fill="#9aa0b5" ${sw(3)}/><path d="M8 72L16 72L16 96L8 96Z M134 72L142 72L142 96L134 96Z" fill="#c3c8ff" ${sw(3)}/>
    <path d="M30 86C30 80 40 78 44 84L44 104C38 106 32 102 30 96Z" fill="#9aa0b5" ${sw(3)}/><path d="M120 86C120 80 110 78 106 84L106 104C112 106 118 102 120 96Z" fill="#9aa0b5" ${sw(3)}/>
    ${rivet(37, 90)}${rivet(37, 99)}${rivet(113, 90)}${rivet(113, 99)}
    <path d="M36 64L114 64C118 64 120 68 119 72L116 88C115 92 112 94 108 94L42 94C38 94 35 92 34 88L31 72C30 68 32 64 36 64Z" fill="#1a1530" ${sw(4)}/>
    <path d="M40 68L110 68" stroke="#5d6278" stroke-width="2" stroke-linecap="round"/>
    <rect x="42" y="72" width="26" height="14" rx="2" fill="#7ee8ff" opacity=".35"/><rect x="82" y="72" width="26" height="14" rx="2" fill="#7ee8ff" opacity=".35"/>
    <rect x="47" y="74" width="16" height="10" rx="1.5" fill="#7ee8ff"/><rect x="87" y="74" width="16" height="10" rx="1.5" fill="#7ee8ff"/>
    <rect x="49" y="76" width="5" height="4" fill="#fff"/><rect x="89" y="76" width="5" height="4" fill="#fff"/>
    <path d="M47 81H63M87 81H103" stroke="#2ec4e6" stroke-width="1.4"/>
    <path d="M60 64L66 58L84 58L90 64" fill="#9aa0b5" ${sw(3)}/>
    ${shaded('M44 100L106 100C108 112 100 126 75 126C50 126 42 112 44 100Z', '#9aa0b5', '#5d6278', 'M40 116L110 116L110 130L40 130Z', { w: 4, hi: 'M50 103L100 103L99 106L51 106Z', hiA: 0.7 })}
    <path d="M52 104L98 104L96 116L54 116Z" fill="${OL}"/>
    ${[56, 64, 72, 80, 88].map(x => `<rect x="${x}" y="104" width="6" height="6" fill="#fff" stroke="${OL}" stroke-width="1"/>`).join('')}
    ${[60, 68, 76, 84].map(x => `<rect x="${x}" y="110" width="6" height="6" fill="#e6e3ff" stroke="${OL}" stroke-width="1"/>`).join('')}
    ${rivet(48, 120)}${rivet(102, 120)}`);
}
// PEEKABOO: a cyan ghost with one huge eye, seen only in the light
function peekaboo() {
  const body = 'M70 10C106 10 126 36 126 70L126 120C120 130 112 130 106 120C100 130 90 130 84 120C78 130 62 130 56 120C50 130 40 130 34 120C28 130 18 130 14 120L14 70C14 36 34 10 70 10Z';
  return svg(140, 136, shaded(body, '#7ee8ff', '#2ec4e6', 'M98 0L150 0L150 140L102 140C112 100 112 50 98 0Z', { w: 4.5, hi: 'M30 50C32 34 44 22 58 20C48 28 40 38 38 52Z', hiA: 0.85 })
    + `<ellipse cx="70" cy="66" rx="30" ry="27" fill="#fff" ${sw(4)}/><circle cx="74" cy="68" r="15" fill="${OL}"/><circle cx="74" cy="68" r="8" fill="#1a7fa8"/>
    <circle cx="80" cy="61" r="5" fill="#fff"/><circle cx="68" cy="74" r="2.4" fill="#fff" opacity=".8"/>
    <path d="M40 40L52 46M100 40L88 46" ${sw(4)}/><path d="M60 102q10 -6 20 0" fill="none" ${sw(3.5)}/>`);
}
// BALLOON: a white balloon ghost on a string, cheeks puffed
function balloon() {
  return svg(110, 160, `<path d="M55 104C50 120 62 130 54 146C50 152 56 158 58 156" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>
    ${shaded('M55 8C82 8 100 30 100 56C100 82 80 100 55 104C30 100 10 82 10 56C10 30 28 8 55 8Z', '#ffffff', '#c3c8ff', 'M78 0L120 0L120 120L60 120C88 90 92 40 78 0Z', { w: 4.5, hi: 'M24 44C26 30 36 20 48 18C38 26 32 34 30 46Z', hiA: 0.95 })}
    <path d="M47 104L63 104L58 112L52 112Z" fill="#ffffff" ${sw(3)}/>
    ${eye(42, 54, 6, 9)}${eye(68, 54, 6, 9)}${blush(30, 70, 8)}${blush(80, 70, 8)}<ellipse cx="55" cy="74" rx="7" ry="6" fill="${OL}"/>`);
}

/* ---------- the bosses ---------- */
// MR. MIDNIGHT: the showman of the dark. A towering ghost in a moon-banded top hat (raised: his face is open to the light),
// a high red collar, a tattered midnight cape, a purple waistcoat, sharp glowing eyes, a fanged grin, a long curled
// moustache and a pointed beard; a cane topped with a crescent moon in one glove, juggling balls in the other.
function midnight(raised = true) {
  const hy = raised ? 0 : 52, PURD = '#241640', PURK = '#120a22';
  const hem = (x0, x1, y0, n, d) => { let q = ''; for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, xm = x0 + (x1 - x0) * (t - 0.5 / n); q += `L${xm.toFixed(1)} ${y0 - d}L${x.toFixed(1)} ${y0 + (i % 2 ? 6 : 0)}`; } return q; };
  const cape = `M84 164L156 164C176 176 196 198 210 232L232 292${hem(232, 8, 292, 7, 26)}L30 232C44 198 64 176 84 164Z`;
  const lining = `M98 172L142 172C160 196 176 230 186 280${hem(186, 54, 280, 5, 20)}C64 230 80 196 98 172Z`;
  const glove = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-12 -2C-14 -14 -6 -20 0 -20C8 -20 14 -14 12 -2C12 8 6 14 0 14C-6 14 -12 8 -12 -2Z" fill="#fff" ${sw(3.5)}/><path d="M-6 -16L-6 -4M0 -18L0 -4M6 -16L6 -4" stroke="${OL}" stroke-width="1.6" stroke-linecap="round" opacity=".5"/><path d="M-13 10L13 10L11 20L-11 20Z" fill="#c81e3a" ${sw(3)}/></g>`;
  // a crescent opening to the upper right: the outer circle less a smaller one shifted that way
  const moon = (x, y, r, c = '#ffd23f') => {
    const ox = r * 0.5, oy = -r * 0.3, r2 = r * 0.8, d = Math.hypot(ox, oy), a = (r * r - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(r * r - a * a), ux = ox / d, uy = oy / d;
    const p1 = [x + a * ux - h * uy, y + a * uy + h * ux], p2 = [x + a * ux + h * uy, y + a * uy - h * ux], f = (p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2);
    return `<path d="M${f(p1)}A${r} ${r} 0 1 1 ${f(p2)}A${r2} ${r2} 0 1 0 ${f(p1)}Z" fill="${c}" ${sw(3)}/>`;
  };
  const eyeG = (x, y, k) => `<path d="M${x - k * 16} ${y - 10}C${x - k * 6} ${y - 6} ${x + k * 6} ${y - 2} ${x + k * 14} ${y + 2}C${x + k * 8} ${y + 12} ${x - k * 10} ${y + 10} ${x - k * 16} ${y - 10}Z" fill="#fff27a" ${sw(3.5)}/>
    <ellipse cx="${x + k * 1}" cy="${y + 2}" rx="3.2" ry="6.4" fill="#c81e3a"/><ellipse cx="${x + k * 1}" cy="${y + 2}" rx="1.4" ry="4.6" fill="${OL}"/><circle cx="${x - k * 6}" cy="${y - 3}" r="2" fill="#fff"/>`;
  const defs = `<radialGradient id="mmAura" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#b07ae0" stop-opacity=".55"/><stop offset=".6" stop-color="#6b2a7a" stop-opacity=".25"/><stop offset="1" stop-color="#6b2a7a" stop-opacity="0"/></radialGradient>
    <radialGradient id="mmEye" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient>`;
  return svg(240, 312, `<g transform="translate(0 12)"><ellipse cx="120" cy="170" rx="122" ry="138" fill="url(#mmAura)"/>
    ${shaded(cape, PURD, PURK, 'M120 150L250 150L250 300L150 300C168 250 150 200 120 150Z', { w: 4.5, hi: 'M60 206C48 230 40 254 36 276L46 270C50 250 56 228 66 210Z', hiC: '#6b2a7a', hiA: 0.9 })}
    ${shaded(lining, '#c81e3a', '#7a0f2a', 'M120 170L200 170L200 290L132 290C140 250 134 206 120 170Z', { w: 3.5 })}
    ${shaded('M108 236L132 236C140 254 132 270 140 286C130 296 120 288 116 296C112 280 100 268 108 236Z', '#e6e3ff', '#c3c8ff', 'M124 230L150 230L150 300L126 300C130 280 124 256 124 230Z', { w: 3.5 })}
    ${shaded('M92 164L148 164L142 238L120 258L98 238Z', '#6b2a7a', '#4a2a6e', 'M126 160L160 160L160 260L124 260C130 230 130 196 126 160Z', { w: 4, hi: 'M100 176L106 176L104 228L100 226Z', hiC: '#b07ae0', hiA: 0.7 })}
    <path d="M106 164L134 164L120 196Z" fill="#fff" ${sw(3)}/>
    ${[206, 222, 238].map(y => `<circle cx="120" cy="${y - 4}" r="4.2" fill="#ffd23f" ${sw(2.2)}/>`).join('')}
    <path d="M120 172L100 162L100 182Z" fill="#c81e3a" ${sw(3)}/><path d="M120 172L140 162L140 182Z" fill="#c81e3a" ${sw(3)}/><circle cx="120" cy="172" r="5" fill="#ff4d6d" ${sw(2.5)}/>
    ${shaded('M90 170L30 64L62 92L74 128Z', '#c81e3a', '#7a0f2a', 'M30 64L50 84L74 150L60 150Z', { w: 4 })}
    ${shaded('M150 170L210 64L178 92L166 128Z', '#c81e3a', '#7a0f2a', 'M210 64L190 84L166 150L180 150Z', { w: 4 })}
    <path d="M196 152L214 294" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M196 152L214 294" stroke="#d8d2b8" stroke-width="4.5" stroke-linecap="round"/><path d="M211 280L214 294" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>
    ${moon(194, 138, 17)}<circle cx="187" cy="130" r="3" fill="#fff" opacity=".8"/>
    <path d="M156 174C172 184 186 196 196 206" fill="none" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M156 174C172 184 186 196 196 206" fill="none" stroke="${PURD}" stroke-width="12" stroke-linecap="round"/>
    ${glove(198, 204, 125)}
    <path d="M84 176C66 176 54 168 44 152" fill="none" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M84 176C66 176 54 168 44 152" fill="none" stroke="${PURD}" stroke-width="12" stroke-linecap="round"/>
    ${glove(42, 146, -59)}
    <path d="M24 132C14 104 30 76 56 70" fill="none" stroke="#fff27a" stroke-width="2.4" stroke-dasharray="3 6" stroke-linecap="round" opacity=".8"/>
    <circle cx="24" cy="118" r="11" fill="#ff4d6d" ${sw(3.5)}/><circle cx="20" cy="114" r="3.4" fill="#fff" opacity=".75"/>
    <circle cx="36" cy="84" r="10" fill="#ffd23f" ${sw(3.5)}/><circle cx="32" cy="80" r="3" fill="#fff" opacity=".75"/>
    <circle cx="66" cy="62" r="9" fill="#7ee8ff" ${sw(3.5)}/><circle cx="63" cy="59" r="2.8" fill="#fff" opacity=".75"/>
    <path d="M110 160L130 160L120 186Z" fill="${OL}"/>
    ${shaded('M120 72C150 72 170 92 170 120C170 142 158 158 140 164C128 168 112 168 100 164C82 158 70 142 70 120C70 92 90 72 120 72Z', '#ffffff', '#c3c8ff', 'M150 64L184 64L184 172L136 172C156 140 160 100 150 64Z', { w: 4.5, hi: 'M86 104C88 90 98 80 110 78C100 86 94 94 92 106Z', hiA: 0.95 })}
    ${raised ? `<ellipse cx="96" cy="114" rx="22" ry="14" fill="url(#mmEye)"/><ellipse cx="144" cy="114" rx="22" ry="14" fill="url(#mmEye)"/>
      ${eyeG(98, 114, 1)}${eyeG(142, 114, -1)}
      <path d="M78 96L112 108M162 96L128 108" stroke="${OL}" stroke-width="7" stroke-linecap="round"/>
      <path d="M90 136C100 156 140 156 150 136C140 142 100 142 90 136Z" fill="${OL}" ${sw(3)}/>
      <path d="M94 138L98 146L102 140L106 149L110 141L114 150L118 141L122 150L126 141L130 150L134 141L138 149L142 140L146 146" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M108 150C114 154 126 154 132 150" fill="none" stroke="#c81e3a" stroke-width="3" stroke-linecap="round"/>`
    : `<path d="M74 110L166 110L166 124L74 124Z" fill="#8a91e0" opacity=".5"/><path d="M84 118L108 122M156 118L132 122" stroke="#fff27a" stroke-width="5" stroke-linecap="round"/>
      <path d="M90 136C100 156 140 156 150 136C140 142 100 142 90 136Z" fill="${OL}" ${sw(3)}/>
      <path d="M94 138L98 146L102 140L106 149L110 141L114 150L118 141L122 150L126 141L130 150L134 141L138 149L142 140L146 146" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>`}
    <path d="M120 132C108 126 94 128 84 136C78 138 70 134 68 126C66 120 72 116 76 120C72 124 76 130 82 128C92 120 108 118 120 126C132 118 148 120 158 128C164 130 168 124 164 120C168 116 174 120 172 126C170 134 162 138 156 136C146 128 132 126 120 132Z" fill="${OL}"/>
    <path d="M114 164L126 164L120 182Z" fill="${OL}"/>
    <g transform="translate(0 ${hy}) rotate(${raised ? -10 : 0} 120 66)">
      <path d="M66 58C66 52 174 52 174 58C174 66 66 66 66 58Z" fill="#2b2350" ${sw(4)}/><path d="M62 56L68 60M178 56L172 60" ${sw(4)}/>
      ${shaded('M90 -2C102 -6 138 -6 150 -2L144 58L96 58Z', '#2b2350', '#1a1028', 'M130 -10L160 -10L160 62L130 62Z', { w: 4, hi: 'M98 4L106 2L104 50L99 50Z', hiC: '#5b5fb5', hiA: 0.7 })}
      <path d="M94 36L146 36L145 52L95 52Z" fill="#6b2a7a" ${sw(3)}/><path d="M95 38L145 38" stroke="#b07ae0" stroke-width="2"/>
      ${moon(120, 44, 7)}
    </g>
    ${raised ? `<path d="M104 70C108 66 112 66 114 70M126 70C128 66 132 66 136 70" fill="none" stroke="#fff27a" stroke-width="2" stroke-linecap="round" opacity=".7"/>` : ''}</g>`, defs);
}
// THE MANOR: a crooked haunted house on wheels — three windows with ghost faces, the door a toothy mouth
function manor() {
  const win = (x, y, lit) => `<rect x="${x - 17}" y="${y - 17}" width="34" height="34" rx="3" fill="${lit ? '#fff27a' : '#241640'}" ${sw(4)}/>
    ${lit ? `<path d="M${x - 9} ${y + 12}C${x - 9} ${y - 10} ${x + 9} ${y - 10} ${x + 9} ${y + 12}Z" fill="#fff" ${sw(2.5)}/><circle cx="${x - 3}" cy="${y}" r="2.4" fill="${OL}"/><circle cx="${x + 4}" cy="${y}" r="2.4" fill="${OL}"/>`
      : `<path d="M${x} ${y - 16}V${y + 16}M${x - 16} ${y}H${x + 16}" ${sw(3)}/><rect x="${x - 14}" y="${y - 14}" width="12" height="12" fill="#ffd23f" opacity=".9"/>`}`;
  return svg(260, 270, `
    <path d="M196 30L196 88L216 88L216 30Z" fill="#6b2e1b" ${sw(4)}/><path d="M192 26L220 26L220 34L192 34Z" fill="#3a1a12" ${sw(3)}/>
    <path d="M204 22C200 10 212 4 208 -4" fill="none" stroke="#c3c8ff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    ${shaded('M30 100L230 100L224 236L36 236Z', '#6b2a7a', '#4a2a6e', 'M160 94L240 94L240 240L168 240Z', { w: 4.5 })}
    ${[118, 134, 150, 166, 182, 198, 214].map(y => `<path d="M34 ${y}L226 ${y}" stroke="#4a2a6e" stroke-width="2.4"/>`).join('')}
    ${shaded('M14 108L130 18L246 108L232 114L130 34L28 114Z', '#2b2350', '#1a1028', 'M130 10L260 10L260 120L130 120Z', { w: 4.5 })}
    <path d="M38 100L130 28L222 100Z" fill="#3d3a7a" ${sw(4)}/><path d="M70 82L130 36L190 82" fill="none" stroke="#2b2350" stroke-width="3"/>
    ${win(130, 66, true)}${win(76, 136, true)}${win(184, 136, false)}
    <path d="M104 160L156 160L156 236L104 236Z" fill="#1a1028" ${sw(4)}/>
    <path d="M108 186C116 176 144 176 152 186L152 212C144 220 116 220 108 212Z" fill="#7a0f2a" ${sw(3)}/>
    <path d="M108 186L114 196L120 186L126 196L132 186L138 196L144 186L150 196L152 186Z" fill="#fff" ${sw(2)}/><path d="M108 212L114 202L120 212L126 202L132 212L138 202L144 212L150 202L152 212Z" fill="#fff" ${sw(2)}/>
    <path d="M58 170C64 160 76 160 80 170M180 170C186 160 198 160 202 170" fill="none" ${sw(3)}/>
    ${[62, 198].map(x => `<circle cx="${x}" cy="244" r="22" fill="#2b2350" ${sw(4.5)}/><circle cx="${x}" cy="244" r="12" fill="#9aa0b5" ${sw(3)}/>${[0, 1, 2, 3].map(k => `<path d="M${x} 244L${x + Math.cos(k * 1.57 + 0.4) * 20} ${244 + Math.sin(k * 1.57 + 0.4) * 20}" stroke="${OL}" stroke-width="3"/>`).join('')}<circle cx="${x}" cy="244" r="4" fill="#ffd23f" ${sw(2)}/>`).join('')}
    <path d="M0 266L260 266" stroke="${OL}" stroke-width="7" stroke-linecap="round"/>`);
}

/* ---------- the items ---------- */
function battery() {
  return svg(70, 110, `<rect x="24" y="4" width="22" height="12" rx="3" fill="#9aa0b5" ${sw(3.5)}/>
    ${shaded('M14 14L56 14C60 14 62 16 62 20L62 98C62 102 60 104 56 104L14 104C10 104 8 102 8 98L8 20C8 16 10 14 14 14Z', '#ffd23f', '#f29b1d', 'M44 10L70 10L70 110L44 110Z', { w: 4, hi: 'M16 22L24 22L24 92L16 92Z', hiA: 0.5 })}
    <path d="M40 28L24 62L36 62L30 90L48 52L36 52Z" fill="#fff" ${sw(3)}/>`);
}
function candyApple() {
  return svg(90, 120, `<path d="M45 40L45 4" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M45 40L45 4" stroke="#e8c07a" stroke-width="4.5" stroke-linecap="round"/>
    ${shaded('M45 34C56 26 80 28 82 56C84 86 64 106 45 104C26 106 6 86 8 56C10 28 34 26 45 34Z', '#ff4d6d', '#c81e3a', 'M58 20L100 20L100 120L52 120C70 90 70 50 58 20Z', { w: 4.5, hi: 'M20 52C22 42 30 36 38 36C32 42 28 48 26 58Z', hiA: 0.95 })}
    <path d="M14 86C30 100 60 102 78 86L80 96C60 112 30 112 12 96Z" fill="#c81e3a" ${sw(3)} opacity=".9"/>`);
}
function cottonCandy() {
  const puff = 'M46 10C56 4 70 8 72 18C84 18 90 30 84 40C92 48 86 62 74 62C70 72 56 76 48 70C38 76 24 72 22 62C10 60 6 46 14 40C8 30 16 18 28 18C30 10 38 8 46 10Z';
  return svg(92, 120, `<path d="M46 66L46 114" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M46 66L46 114" stroke="#d8d2b8" stroke-width="4.5" stroke-linecap="round"/>
    ${shaded(puff, '#ffb3c7', '#ff7aa8', 'M60 30C76 36 88 34 100 26L100 90L0 90L0 60C26 60 46 46 60 30Z', { w: 4, hi: 'M24 32C26 24 34 18 42 18C36 22 30 28 28 36Z', hiA: 0.95 })}
    <path d="M30 40C38 34 46 36 52 42M50 24C58 22 64 26 66 32" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`);
}
function ticket() {
  return svg(120, 70, `<g transform="rotate(-8 60 35)">
    <path d="M10 14L110 14L110 26C104 26 104 44 110 44L110 56L10 56L10 44C16 44 16 26 10 26Z" fill="#ffb3c7" ${sw(3.5)}/>
    <path d="M30 18L30 52" stroke="${OL}" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M58 24L62 32L71 32L64 38L67 46L58 41L49 46L52 38L45 32L54 32Z" fill="#ff4d6d" ${sw(2)}/>
    <path d="M78 28L100 28M78 36L96 36M78 44L100 44" stroke="#b63a8c" stroke-width="3" stroke-linecap="round"/></g>`);
}
function flashlight() {
  return svg(130, 60, `<g transform="rotate(-14 65 30)"><rect x="8" y="20" width="70" height="24" rx="8" fill="#9aa0b5" ${sw(3.5)}/><rect x="16" y="24" width="52" height="5" rx="2" fill="#fff" opacity=".6"/>
    <rect x="30" y="20" width="10" height="24" fill="#ff4d6d" ${sw(2.5)}/><path d="M76 14L104 8L104 56L76 50Z" fill="#c3c8ff" ${sw(3.5)}/><path d="M100 10L100 54" stroke="#fff27a" stroke-width="7"/><path d="M104 8L104 56" stroke="${OL}" stroke-width="3.5"/></g>`);
}
// a broken rail with the gap (for "jump the gaps")
function gap() {
  const tie = x => `<rect x="${x}" y="58" width="10" height="16" fill="#6b2e1b" ${sw(2.5)}/>`;
  return svg(160, 90, `${[6, 30, 54, 96, 120, 144].map(tie).join('')}
    <path d="M0 56L62 56L70 66" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M0 56L62 56L70 66" fill="none" stroke="#c3c8ff" stroke-width="5" stroke-linecap="round"/>
    <path d="M160 56L98 56L90 64" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M160 56L98 56L90 64" fill="none" stroke="#c3c8ff" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 40C50 6 110 6 130 40" fill="none" stroke="#ff4d6d" stroke-width="5" stroke-dasharray="9 7" stroke-linecap="round"/><path d="M122 30L132 42L118 44Z" fill="#ff4d6d"/>
    <path d="M74 80L80 70L86 80" fill="#ffd23f" ${sw(2.5)}/>`);
}
// the fork: two tracks part, an arrow up and down
function fork() {
  return svg(160, 100, `<path d="M6 54L60 54C90 54 100 22 150 22M60 54C90 54 100 86 150 86" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/>
    <path d="M6 54L60 54C90 54 100 22 150 22M60 54C90 54 100 86 150 86" fill="none" stroke="#c3c8ff" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 22L40 6L50 22Z" fill="#ffd23f" ${sw(3)}/><path d="M30 80L40 96L50 80Z" fill="#ffd23f" ${sw(3)}/>`);
}

/* a lever (ball top) and a button, as drawn on the "how to play" diagram */
function lever() {
  return svg(100, 130, `<ellipse cx="50" cy="112" rx="40" ry="12" fill="#1a1530" ${sw(3)}/><ellipse cx="50" cy="108" rx="22" ry="7" fill="#3a3560" ${sw(2.5)}/>
    <rect x="45" y="52" width="10" height="56" fill="#c8ccdc" ${sw(3)}/><rect x="47" y="54" width="3" height="52" fill="#fff" opacity=".7"/>
    ${shaded('M50 12C66 12 76 24 76 38C76 52 66 62 50 62C34 62 24 52 24 38C24 24 34 12 50 12Z', '#ff3b5c', '#c81e3a', 'M56 0L90 0L90 70L40 70Z', { hi: 'M32 32C34 24 40 18 48 18C42 22 38 28 38 34Z', hiA: 0.9 })}`);
}
function button(c, c2) {
  return svg(100, 70, `<ellipse cx="50" cy="44" rx="44" ry="20" fill="#1a1530" ${sw(3)}/><path d="M14 36V42C14 52 30 60 50 60C70 60 86 52 86 42V36" fill="${c2}" ${sw(3)}/><ellipse cx="50" cy="34" rx="36" ry="16" fill="${c}" ${sw(3)}/><ellipse cx="42" cy="30" rx="16" ry="6" fill="#fff" opacity=".55"/>`);
}

window.GHOST_ART = { OL, lumi, ride, cart, sheety, popcorn, imp, peekaboo, balloon, midnight, manor, battery, candyApple, cottonCandy, ticket, flashlight, gap, fork, lever, button };
})();
