/* GHOST TRAIN — the printed art of the cabinet (instruction cards, marquee, side art): Lumi, her cart and the ghosts of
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

/* ---------- Lumi: orange cap, brown ponytail, yellow raincoat, the flashlight held out in front ----------
   Drawn as an anime heroine: a soft face with a small chin, big glossy eyes (two-tone iris, lash line, two catch-lights),
   swept bangs and side locks under the cap, a full ponytail with a shine band, blush strokes. */
const HAIR = '#9a4a28', HAIR_D = '#5e2614', HAIR_L = '#d98a52', SKIN = '#ffe0c8', SKIN_D = '#f2a98a';
// one anime eye facing a little to the right: white, two-tone iris, pupil, lash line with a flick, two catch-lights
function aEye(x, y, flip) {
  const id = 'ir' + (++uid), k = flip ? -1 : 1;
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#173a7a"/><stop offset=".55" stop-color="#2a7fd4"/><stop offset="1" stop-color="#7fe0ff"/></linearGradient></defs>
    <path d="M${x - 10} ${y - 6}C${x - 10} ${y - 15} ${x + 10} ${y - 15} ${x + 10} ${y - 6}L${x + 10} ${y + 6}C${x + 10} ${y + 15} ${x - 10} ${y + 15} ${x - 10} ${y + 6}Z" fill="#fff"/>
    <ellipse cx="${x + k * 1}" cy="${y + 1}" rx="8.2" ry="12.4" fill="url(#${id})"/>
    <ellipse cx="${x + k * 1}" cy="${y + 2}" rx="4" ry="6.4" fill="#0b1a3a"/>
    <path d="M${x - 6} ${y + 7}C${x - 2} ${y + 11} ${x + 4} ${y + 11} ${x + 8} ${y + 6}" fill="none" stroke="#bff4ff" stroke-width="1.6" opacity=".9"/>
    <ellipse cx="${x + k * 3.4}" cy="${y - 4}" rx="3.2" ry="4" fill="#fff"/><circle cx="${x - k * 3.2}" cy="${y + 5}" r="1.6" fill="#fff"/>
    <path d="M${x - 12} ${y - 8}C${x - 6} ${y - 16} ${x + 6} ${y - 16} ${x + 12} ${y - 9}" fill="none" stroke="${OL}" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M${x + k * 11} ${y - 9}L${x + k * 15} ${y - 12}" stroke="${OL}" stroke-width="2.4" stroke-linecap="round"/>
`;
}
// a closed happy eye (^) with a little lash
const aHappy = (x, y) => `<path d="M${x - 9} ${y + 3}C${x - 5} ${y - 7} ${x + 5} ${y - 7} ${x + 9} ${y + 3}" fill="none" ${sw(3.6)}/><path d="M${x + 9} ${y + 3}L${x + 12} ${y}" stroke="${OL}" stroke-width="2.4" stroke-linecap="round"/>`;
// blush: a soft oval with three short strokes
const aBlush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="4.4" fill="#ff8fb0" opacity=".55"/><path d="M${x - 4} ${y + 1.5}l2 -4M${x} ${y + 1.5}l2 -4M${x + 4} ${y + 1.5}l2 -4" stroke="#ff5f8f" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>`;
function lumiBody(pose) {
  const cheer = pose === 'cheer';
  // ponytail: a full, curling tail streaming back, a shine band, a red scrunchie
  const tail = shaded('M66 64C44 54 18 60 8 80C4 92 8 106 16 116C14 104 20 96 28 94C22 108 26 122 38 130C36 118 42 108 52 104C58 96 64 84 66 64Z', HAIR, HAIR_D, 'M8 100C20 112 34 122 44 128L44 140L0 140Z', { w: 4, hi: 'M22 74C32 68 44 66 54 70C44 72 34 76 26 82Z', hiC: HAIR_L, hiA: 0.9 })
    + `<path d="M22 92C30 88 40 88 48 92M30 110C36 104 44 100 52 100" fill="none" stroke="${HAIR_D}" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="64" cy="72" rx="7" ry="10" fill="#ff4d6d" ${sw(3)} transform="rotate(-20 64 72)"/><path d="M61 66q3 4 1 10" fill="none" stroke="#ffb3c7" stroke-width="2" stroke-linecap="round"/>`;
  // back hair: the mass behind the face, falling to the shoulders
  const back = shaded('M54 78C50 52 70 30 100 30C130 30 150 52 146 78C148 98 146 116 138 130L62 130C54 116 52 98 54 78Z', HAIR, HAIR_D, 'M50 112L150 112L150 140L50 140Z', { w: 4 });
  // the coat: yellow, collar, buttons, a hood seam
  const coat = shaded('M58 128C56 150 52 176 50 206L156 206C152 176 148 150 144 128C130 120 74 120 58 128Z', '#ffd23f', '#f29b1d', 'M120 118L170 118L170 210L132 210C134 176 130 146 120 118Z', { hi: 'M66 136C64 152 62 168 62 184L70 184C70 168 72 152 76 136Z', hiA: 0.55 })
    + `<path d="M76 126L100 150L124 126" fill="#fff27a" ${sw(3.5)}/><path d="M100 150V204" stroke="${OL}" stroke-width="3"/>
    <path d="M92 130L100 138L108 130" fill="#ff4d6d" ${sw(2.4)}/>
    <circle cx="108" cy="166" r="3.6" fill="#d9561c" ${sw(2)}/><circle cx="108" cy="186" r="3.6" fill="#d9561c" ${sw(2)}/>`;
  // face: round cheeks, a small soft chin a little to the right (she looks ahead), a neck under it
  const face = `<path d="M92 118L92 132L112 132L112 118Z" fill="${SKIN_D}" ${sw(3)}/>`
    + shaded('M58 76C58 50 80 40 102 40C124 40 146 52 146 78C146 100 136 118 118 126C110 130 102 130 96 127C74 118 58 100 58 76Z', SKIN, SKIN_D, 'M60 100C74 116 94 120 112 118C100 124 92 126 84 122Z', { w: 3.6 });
  // bangs: swept strands over the forehead, two side locks framing the face (with a shine on each)
  // bangs: soft strands swept to one side (each strand bows, then curls to a point), side locks framing the face
  const tips = [[143, 84], [130, 90], [115, 88], [100, 90], [85, 86], [70, 92]], vals = [[136, 66], [122, 70], [107, 68], [92, 70], [78, 66]];
  let bd = 'M57 66C62 46 82 40 102 40C124 40 142 48 147 66';
  tips.forEach((t, i) => { const v = i ? vals[i - 1] : [147, 66]; bd += `Q${v[0] + 2} ${(v[1] + t[1]) / 2 + 4} ${t[0]} ${t[1]}`; const n = vals[i]; if (n) bd += `Q${t[0] - 3} ${t[1] - 10} ${n[0]} ${n[1]}`; });
  bd += 'Q62 80 57 66Z';
  const bangs = shaded(bd, HAIR, HAIR_D, 'M56 76L148 76L148 96L56 96Z', { w: 3.2, hi: 'M76 54C90 48 114 47 130 52C114 52 94 54 80 60Z', hiC: HAIR_L, hiA: 0.85,
      extra: `<path d="M96 46Q92 60 100 76M120 48Q120 62 124 74M76 52Q72 64 78 72" fill="none" stroke="${HAIR_D}" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>` })
    + shaded('M59 64C50 86 52 110 62 126C64 116 66 104 66 92C68 84 69 76 70 70Z', HAIR, HAIR_D, '', { w: 3, hi: 'M59 82C57 94 58 104 61 112C61 102 62 92 64 84Z', hiC: HAIR_L, hiA: 0.8 })
    + shaded('M145 64C154 86 152 110 142 126C140 116 138 104 138 92C136 84 135 76 134 70Z', HAIR, HAIR_D, '', { w: 3, hi: 'M146 82C148 94 147 104 143 112C143 102 142 92 141 84Z', hiC: HAIR_L, hiA: 0.8 });
  const features = cheer
    ? `${aHappy(89, 98)}${aHappy(123, 98)}${aBlush(78, 112)}${aBlush(134, 112)}
       <path d="M99 111C101 124 119 124 121 111Z" fill="#c81e3a" ${sw(2.8)}/><path d="M104 118C108 122 113 122 116 118" fill="#ff7aa8"/><path d="M101 112L119 112" stroke="#fff" stroke-width="2" opacity=".9"/>`
    : `${aEye(89, 97, true)}${aEye(123, 97)}${aBlush(78, 112)}${aBlush(134, 112)}
       <path d="M110 109l1.6 1.6" stroke="${SKIN_D}" stroke-width="2.2" stroke-linecap="round"/>
       <path d="M103 117C106 123 114 123 117 116C113 118 107 118 103 117Z" fill="#c81e3a" ${sw(2.2)}/><path d="M106 120C109 122 112 122 114 120" fill="none" stroke="#ff7aa8" stroke-width="2" stroke-linecap="round"/>`;
  // cap: pushed back on the head so the bangs show, a stripe, the brim jutting forward (to the right)
  const cap = shaded('M58 58C58 34 78 18 102 18C126 18 146 34 146 58C122 50 82 50 58 58Z', '#f29b1d', '#d9561c', 'M120 14L162 14L162 70L128 54C130 40 126 26 120 14Z', { hi: 'M72 40C78 30 88 24 100 24C90 28 82 34 78 42Z', hiA: 0.6 })
    + `<path d="M60 48C84 40 120 40 144 48" fill="none" stroke="#fff27a" stroke-width="5"/><path d="M60 48C84 40 120 40 144 48" fill="none" stroke="${OL}" stroke-width="1.5" opacity=".4"/>
    <path d="M124 54C144 50 168 52 182 62C168 68 146 68 126 64Z" fill="#d9561c" ${sw(3.5)}/><path d="M132 58C148 56 162 57 172 61" fill="none" stroke="#f29b1d" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="102" cy="16" r="5" fill="#fff27a" ${sw(2.5)}/>
    <g transform="translate(84 34)"><path d="M0 -7L2 -2L7 -2L3 1L4.5 6L0 3L-4.5 6L-3 1L-7 -2L-2 -2Z" fill="#fff27a" ${sw(1.6)}/></g>`;
  // the arm and the flashlight, held out ahead (ride) or raised high (cheer)
  const torch = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="-4" y="-8" width="40" height="16" rx="5" fill="#9aa0b5" ${sw(3.2)}/><rect x="2" y="-5" width="26" height="4" rx="2" fill="#fff" opacity=".6"/>
      <rect x="10" y="-8" width="6" height="16" fill="#ff4d6d" ${sw(2)}/>
      <path d="M36 -12L52 -16L52 16L36 12Z" fill="#c3c8ff" ${sw(3.2)}/><path d="M50 -14L50 14" stroke="#fff27a" stroke-width="5"/><path d="M52 -16L52 16" stroke="${OL}" stroke-width="3"/></g>`;
  const arm = cheer
    ? `<path d="M132 138C146 120 152 96 154 76" fill="none" stroke="${OL}" stroke-width="21" stroke-linecap="round"/><path d="M132 138C146 120 152 96 154 76" fill="none" stroke="#ffd23f" stroke-width="13" stroke-linecap="round"/>
       ${torch(150, 66, -78)}<circle cx="154" cy="72" r="10" fill="${SKIN}" ${sw(3.4)}/>
       <path d="M66 138C52 126 46 114 44 100" fill="none" stroke="${OL}" stroke-width="21" stroke-linecap="round"/><path d="M66 138C52 126 46 114 44 100" fill="none" stroke="#ffd23f" stroke-width="13" stroke-linecap="round"/><circle cx="44" cy="96" r="10" fill="${SKIN}" ${sw(3.4)}/>`
    : `<path d="M128 140C146 142 160 134 170 124" fill="none" stroke="${OL}" stroke-width="21" stroke-linecap="round"/><path d="M128 140C146 142 160 134 170 124" fill="none" stroke="#ffd23f" stroke-width="13" stroke-linecap="round"/>
       ${torch(176, 118, -16)}<circle cx="174" cy="122" r="10" fill="${SKIN}" ${sw(3.4)}/>`;
  return tail + back + coat + face + features + bangs + cap + arm;
}
function lumi(pose) { return svg(240, 210, lumiBody(pose)); }

/* ---------- the cart: red coaster car, gold stripe, a star badge, the headlamp; Lumi rides in it ---------- */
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
// Lumi in the cart on a stretch of track, the flashlight out front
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
// RAIL IMP: a green gremlin in a conductor's cap, grinning, a spanner over its shoulder
function imp() {
  return svg(140, 140, `<path d="M96 46L118 18L126 24L108 52Z" fill="#9aa0b5" ${sw(3.5)}/><path d="M112 14C120 8 132 12 132 22L124 22L118 18Z" fill="#9aa0b5" ${sw(3.5)}/>
    <path d="M42 112L34 132L52 132L56 116M84 116L88 132L106 132L98 112" fill="#164a2a" ${sw(4)}/>
    ${shaded('M70 34C102 34 118 54 118 80C118 106 98 122 70 122C42 122 22 106 22 80C22 54 38 34 70 34Z', '#45d6a0', '#2f8a3a', 'M92 26L140 26L140 130L92 130C104 96 104 60 92 26Z', { w: 4.5, hi: 'M34 66C36 56 44 48 54 46C46 52 40 58 40 68Z', hiA: 0.7 })}
    <path d="M22 70L6 58L10 80Z M118 70L134 58L130 80Z" fill="#45d6a0" ${sw(3.5)}/>
    <path d="M46 72C52 62 62 64 64 72C58 80 50 80 46 72Z" fill="#fff" ${sw(3)}/><circle cx="57" cy="72" r="4.5" fill="${OL}"/>
    <path d="M76 72C78 64 88 62 94 72C90 80 82 80 76 72Z" fill="#fff" ${sw(3)}/><circle cx="84" cy="72" r="4.5" fill="${OL}"/>
    <path d="M44 92C54 108 86 108 96 92Z" fill="${OL}"/><path d="M50 94L56 101L62 95L68 102L74 95L80 101L86 95L90 94" fill="#fff" stroke="#fff" stroke-width="1"/>
    <path d="M30 40C40 16 100 16 110 40Z" fill="#0e4a73" ${sw(4)}/><path d="M24 40L116 40C120 40 120 48 116 48L24 48C20 48 20 40 24 40Z" fill="#1a7fa8" ${sw(3.5)}/>
    <rect x="58" y="24" width="24" height="10" rx="3" fill="#ffd23f" ${sw(2.5)}/>`);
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
// THE RINGMASTER: a big ghost in a tall top hat (raised: the face shows), red cape, moustache, cane, juggling
function ringmaster(raised = true) {
  const hy = raised ? -36 : 0;
  return svg(240, 300, `<g transform="translate(0 40)">
    ${shaded('M70 96L170 96L214 236C190 246 160 240 120 244C80 240 50 246 26 236Z', '#c81e3a', '#7a0f2a', 'M120 90L230 90L230 260L130 260C134 200 130 140 120 90Z', { w: 4.5 })}
    <path d="M100 100L140 100L136 236L104 236Z" fill="#7a0f2a" ${sw(3.5)}/>${[124, 152, 180, 208].map(y => `<circle cx="120" cy="${y}" r="4" fill="#ffd23f" ${sw(2)}/>`).join('')}
    <path d="M186 130L206 240" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M186 130L206 240" stroke="#d8d2b8" stroke-width="5" stroke-linecap="round"/><circle cx="185" cy="126" r="9" fill="#ffd23f" ${sw(3)}/>
    ${shaded('M120 40C152 40 172 62 172 90C172 118 150 134 120 134C90 134 68 118 68 90C68 62 88 40 120 40Z', '#ffffff', '#c3c8ff', 'M148 34L180 34L180 140L140 140C154 108 156 70 148 34Z', { w: 4.5, hi: 'M84 70C86 58 96 50 106 48C98 54 92 62 90 72Z', hiA: 0.9 })}
    ${raised ? `${eye(104, 86, 7, 10)}${eye(136, 86, 7, 10)}<path d="M108 112C112 124 128 124 132 112Z" fill="${OL}"/><path d="M114 116C116 122 124 122 126 116Z" fill="#ff4d6d"/>` : `<path d="M96 86h16M128 86h16" ${sw(4.5)}/>`}
    <path d="M120 102C110 96 96 98 88 108C84 102 82 100 76 102C84 110 96 112 120 106C144 112 156 110 164 102C158 100 156 102 152 108C144 98 130 96 120 102Z" fill="${OL}"/>
    <g transform="translate(0 ${hy})">
      <path d="M74 54L166 54C172 54 172 64 166 64L74 64C68 64 68 54 74 54Z" fill="#2b2350" ${sw(4)}/>
      ${shaded('M88 4L152 4L148 56L92 56Z', '#2b2350', '#1a1028', 'M130 0L160 0L160 60L132 60Z', { w: 4, hi: 'M96 10L104 10L102 48L96 48Z', hiA: 0.35 })}
      <path d="M91 38L149 38L148 50L92 50Z" fill="#c81e3a" ${sw(3)}/><path d="M146 30C154 22 160 24 160 32C154 30 150 34 146 38Z" fill="#ffd23f" ${sw(2.5)}/>
    </g>
    <circle cx="30" cy="40" r="13" fill="#ff4d6d" ${sw(3.5)}/><circle cx="26" cy="36" r="4" fill="#fff" opacity=".7"/>
    <circle cx="52" cy="14" r="11" fill="#ffd23f" ${sw(3.5)}/><circle cx="48" cy="10" r="3.4" fill="#fff" opacity=".7"/>
    <circle cx="20" cy="76" r="10" fill="#7ee8ff" ${sw(3.5)}/>
    <path d="M70 120C56 116 46 100 40 86" fill="none" stroke="${OL}" stroke-width="18" stroke-linecap="round"/><path d="M70 120C56 116 46 100 40 86" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/>
    <circle cx="40" cy="84" r="11" fill="#fff" ${sw(3.5)}/></g>`);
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

window.GHOST_ART = { OL, lumi, ride, cart, sheety, popcorn, imp, peekaboo, balloon, ringmaster, manor, battery, candyApple, cottonCandy, ticket, flashlight, gap, fork, lever, button };
})();
