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
   Drawn in a modern retro-pop style: one heavy ink line around every shape, flat bright colours with one hard shade,
   big glossy eyes (two-tone iris, a large tilted catch-light and a star glint), chunky white shine on the hair,
   solid pink cheeks with a dot of light, a wide open grin; little four-point sparkles around her. */
const HAIR = '#b0582a', HAIR_D = '#6e2c14', SKIN = '#ffe6d2', SKIN_D = '#ffb294', INK_W = 5.5;
// a four-point sparkle
const spark = (x, y, r, c) => `<path d="M${x} ${y - r}C${x + r * 0.16} ${y - r * 0.16} ${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}C${x + r * 0.16} ${y + r * 0.16} ${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}C${x - r * 0.16} ${y + r * 0.16} ${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}C${x - r * 0.16} ${y - r * 0.16} ${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z" fill="${c}" stroke="${OL}" stroke-width="${Math.max(1.2, r * 0.22).toFixed(1)}" stroke-linejoin="round"/>`;
// one big glossy eye: white, a two-tone iris (deep blue cap over bright cyan), a tall pupil, a large tilted catch-light,
// a small round one and a star glint; a heavy lash line with two flicks at the outer corner
function aEye(x, y, flip) {
  const k = flip ? -1 : 1, id = 'ic' + (++uid);
  return `<clipPath id="${id}"><ellipse cx="${x + k}" cy="${y + 1}" rx="9.6" ry="13.4"/></clipPath>
    <path d="M${x - 11} ${y - 4}C${x - 11} ${y - 16} ${x + 11} ${y - 16} ${x + 11} ${y - 4}L${x + 11} ${y + 6}C${x + 11} ${y + 17} ${x - 11} ${y + 17} ${x - 11} ${y + 6}Z" fill="#fff"/>
    <ellipse cx="${x + k}" cy="${y + 1}" rx="9.6" ry="13.4" fill="#22c4ff"/>
    <g clip-path="url(#${id})"><path d="M${x - 12} ${y - 14}L${x + 14} ${y - 14}L${x + 14} ${y - 1}C${x + 6} ${y + 3} ${x - 4} ${y + 3} ${x - 12} ${y - 1}Z" fill="#1d3fb8"/>
      <ellipse cx="${x + k}" cy="${y + 12}" rx="8" ry="4" fill="#9ff6ff"/></g>
    <ellipse cx="${x + k}" cy="${y + 1}" rx="9.6" ry="13.4" fill="none" stroke="${OL}" stroke-width="2"/>
    <ellipse cx="${x + k * 1.4}" cy="${y + 2}" rx="4.4" ry="7.2" fill="${OL}"/>
    <ellipse cx="${x + k * 3.6}" cy="${y - 5}" rx="3.8" ry="5.6" fill="#fff" transform="rotate(${k * 24} ${x + k * 3.6} ${y - 5})"/>
    <circle cx="${x - k * 4}" cy="${y + 6}" r="1.9" fill="#fff"/>
    ${spark(x + k * 3, y + 8, 3.2, '#fff').replace(/stroke="[^"]*" stroke-width="[^"]*"/, '')}
    <path d="M${x - 13} ${y - 7}C${x - 7} ${y - 18} ${x + 7} ${y - 18} ${x + 13} ${y - 8}" fill="none" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
    <path d="M${x + k * 12} ${y - 9}L${x + k * 17} ${y - 13}M${x + k * 12} ${y - 5}L${x + k * 17} ${y - 6}" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>
    <path d="M${x + k * 6} ${y + 16}L${x + k * 10} ${y + 13}" stroke="${OL}" stroke-width="2" stroke-linecap="round"/>`;
}
// a closed, smiling eye (a bold ^) with a lash flick
const aHappy = (x, y, flip) => { const k = flip ? -1 : 1; return `<path d="M${x - 10} ${y + 4}C${x - 6} ${y - 9} ${x + 6} ${y - 9} ${x + 10} ${y + 4}" fill="none" ${sw(5)}/><path d="M${x + k * 10} ${y + 4}L${x + k * 14} ${y}" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>`; };
// cheeks: a solid pink oval with a dot of light
const aBlush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8.4" ry="5" fill="#ff7fa8"/><circle cx="${x + 3}" cy="${y - 1.6}" r="1.6" fill="#fff"/>`;
function lumiBody(pose) {
  const cheer = pose === 'cheer';
  // ponytail: a big bouncy tail with a chunky white shine and a pink scrunchie
  const tail = shaded('M66 64C44 54 18 60 8 80C4 92 8 106 16 116C14 104 20 96 28 94C22 108 26 122 38 130C36 118 42 108 52 104C58 96 64 84 66 64Z', HAIR, HAIR_D, 'M8 100C20 112 34 122 44 128L44 140L0 140Z', { w: INK_W, hi: 'M20 78C28 70 42 66 54 69C46 71 40 73 34 77C30 79 26 82 22 86Z', hiC: '#fff', hiA: 0.95 })
    + `<path d="M24 94C32 90 40 90 48 94" fill="none" stroke="${HAIR_D}" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="64" cy="72" rx="8" ry="11" fill="#ff4d8d" ${sw(3.6)} transform="rotate(-20 64 72)"/><path d="M60 65q3 4 1 11" fill="none" stroke="#ffc2d9" stroke-width="2.4" stroke-linecap="round"/>`;
  // back hair: the mass behind the face, falling to the shoulders
  const back = shaded('M54 78C50 52 70 30 100 30C130 30 150 52 146 78C148 98 146 116 138 130L62 130C54 116 52 98 54 78Z', HAIR, HAIR_D, 'M50 112L150 112L150 140L50 140Z', { w: INK_W });
  // the coat: bright yellow, a hard orange shade, a white streak of light, collar, toggles, a little ghost pin
  const coat = shaded('M58 128C56 150 52 176 50 206L156 206C152 176 148 150 144 128C130 120 74 120 58 128Z', '#ffd629', '#ffa41b', 'M120 118L170 118L170 210L132 210C134 176 130 146 120 118Z', { w: INK_W, hi: 'M66 138C64 152 62 168 62 184L69 184C69 168 71 152 74 138Z', hiA: 0.85 })
    + `<path d="M76 126L100 150L124 126" fill="#fff27a" ${sw(4)}/><path d="M100 150V204" stroke="${OL}" stroke-width="3.6"/>
    <path d="M92 130L100 138L108 130" fill="#ff4d6d" ${sw(2.8)}/>
    <rect x="104" y="160" width="9" height="13" rx="4" fill="#ff6a1f" ${sw(2.6)}/><rect x="104" y="181" width="9" height="13" rx="4" fill="#ff6a1f" ${sw(2.6)}/>
    <g transform="translate(80 168)"><path d="M-9 4C-9 -6 -5 -11 0 -11C5 -11 9 -6 9 4L6 2L3 5L0 2L-3 5L-6 2Z" fill="#fff" ${sw(2.6)}/><circle cx="-3" cy="-3" r="1.6" fill="${OL}"/><circle cx="3" cy="-3" r="1.6" fill="${OL}"/></g>`;
  // face: round cheeks, a small soft chin, a neck under it
  const face = `<path d="M92 118L92 132L112 132L112 118Z" fill="${SKIN_D}" ${sw(3.6)}/>`
    + shaded('M58 76C58 50 80 40 102 40C124 40 146 52 146 78C146 100 136 118 118 126C110 130 102 130 96 127C74 118 58 100 58 76Z', SKIN, SKIN_D, 'M62 104C76 118 96 121 114 119C102 125 92 127 84 123Z', { w: INK_W });
  // bangs: chunky swept strands with points, side locks; bold white shine strokes across the crown
  const tips = [[143, 84], [130, 90], [115, 88], [100, 91], [85, 86], [70, 92]], vals = [[136, 66], [122, 70], [107, 68], [92, 70], [78, 66]];
  let bd = 'M57 66C62 46 82 40 102 40C124 40 142 48 147 66';
  tips.forEach((t, i) => { const v = i ? vals[i - 1] : [147, 66]; bd += `Q${v[0] + 2} ${(v[1] + t[1]) / 2 + 4} ${t[0]} ${t[1]}`; const n = vals[i]; if (n) bd += `Q${t[0] - 3} ${t[1] - 10} ${n[0]} ${n[1]}`; });
  bd += 'Q62 80 57 66Z';
  const bangs = shaded(bd, HAIR, HAIR_D, 'M56 78L148 78L148 96L56 96Z', { w: 4.2,
      extra: `<path d="M72 64C78 60 85 58 92 58L90 63C84 63 79 65 74 68Z M98 57C104 56 110 56 116 57L114 62C109 61 104 61 99 62Z M122 58C127 59 132 61 136 64L132 67C129 65 125 63 121 63Z" fill="#fff" opacity=".95"/>
        <path d="M96 58Q92 70 100 80M120 58Q120 68 124 76" fill="none" stroke="${HAIR_D}" stroke-width="2.4" stroke-linecap="round"/>` })
    + shaded('M59 64C50 86 52 110 62 126C64 116 66 104 66 92C68 84 69 76 70 70Z', HAIR, HAIR_D, 'M50 100L70 100L70 130L50 130Z', { w: 4.2, hi: 'M58 84C57 92 57 98 59 104L61 100C60 95 60 90 61 85Z', hiC: '#fff', hiA: 0.9 })
    + shaded('M145 64C154 86 152 110 142 126C140 116 138 104 138 92C136 84 135 76 134 70Z', HAIR, HAIR_D, 'M136 100L156 100L156 130L136 130Z', { w: 4.2 });
  const grin = `<path d="M98 110C99 126 121 127 122 110Z" fill="#b3123f" ${sw(3.6)}/><path d="M100 111L120 111L119 115L101 115Z" fill="#fff"/><path d="M104 121C108 125 114 125 118 120C114 118 108 118 104 121Z" fill="#ff7aa8"/>`;
  const features = cheer
    ? `${aHappy(89, 98, true)}${aEye(123, 97)}${aBlush(76, 112)}${aBlush(136, 112)}${grin}`
    : `${aEye(89, 97, true)}${aEye(123, 97)}${aBlush(76, 112)}${aBlush(136, 112)}${grin}`;
  // cap: pushed back so the bangs show, a white stripe, a star badge, the brim jutting forward (to the right)
  const cap = shaded('M58 58C58 34 78 18 102 18C126 18 146 34 146 58C122 50 82 50 58 58Z', '#ff8a1c', '#e0560f', 'M120 14L162 14L162 70L128 54C130 40 126 26 120 14Z', { w: INK_W, hi: 'M70 42C76 30 88 23 100 23L98 28C88 29 80 35 76 44Z', hiA: 0.9 })
    + `<path d="M60 48C84 40 120 40 144 48" fill="none" stroke="#fff" stroke-width="5.5"/><path d="M60 48C84 40 120 40 144 48" fill="none" stroke="${OL}" stroke-width="1.5" opacity=".35"/>
    <path d="M124 54C144 50 168 52 182 62C168 68 146 68 126 64Z" fill="#e0560f" ${sw(4.4)}/><path d="M132 58C148 56 162 57 172 61" fill="none" stroke="#ff8a1c" stroke-width="3" stroke-linecap="round"/>
    <circle cx="102" cy="16" r="5.4" fill="#fff27a" ${sw(3)}/>
    <g transform="translate(86 33)"><circle r="9.5" fill="#fff" ${sw(2.8)}/><path d="M0 -6.5L1.8 -2L6.6 -2L2.8 1L4.2 5.8L0 3L-4.2 5.8L-2.8 1L-6.6 -2L-1.8 -2Z" fill="#ffd629" ${sw(1.6)}/></g>`;
  // the arm and the flashlight, held out ahead (ride) or raised high (cheer)
  const torch = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="-4" y="-8.5" width="40" height="17" rx="5" fill="#9aa0b5" ${sw(4)}/><rect x="2" y="-5" width="26" height="4" rx="2" fill="#fff" opacity=".8"/>
      <rect x="10" y="-8.5" width="7" height="17" fill="#ff4d6d" ${sw(2.4)}/>
      <path d="M36 -12L52 -17L52 17L36 12Z" fill="#c3c8ff" ${sw(4)}/><path d="M50 -15L50 15" stroke="#fff27a" stroke-width="5"/><path d="M52 -17L52 17" stroke="${OL}" stroke-width="3.5"/></g>`;
  const sleeve = (d) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="23" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffd629" stroke-width="13" stroke-linecap="round"/>`;
  const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="10.5" fill="${SKIN}" ${sw(4)}/>`;
  const arm = cheer
    ? `${sleeve('M132 138C146 120 152 96 154 76')}${torch(150, 66, -78)}${hand(154, 72)}${sleeve('M66 138C52 126 46 114 44 100')}${hand(44, 96)}`
    : `${sleeve('M128 140C146 142 160 134 170 124')}${torch(176, 118, -16)}${hand(174, 122)}`;
  const sparks = cheer ? `${spark(30, 40, 9, '#ff7aa8')}${spark(196, 24, 7, '#7ee8ff')}${spark(206, 104, 6, '#fff27a')}` : `${spark(26, 36, 8, '#ff7aa8')}${spark(214, 70, 7, '#7ee8ff')}${spark(170, 22, 5, '#fff27a')}`;
  return sparks + tail + back + coat + face + features + bangs + cap + arm;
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
// BOLTON: a green iron gremlin. A big hex bolt screwed into the top of his head, bolts through his temples, riveted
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
    <path d="M44 66L66 76M106 66L84 76" stroke="${OL}" stroke-width="6" stroke-linecap="round"/>
    <path d="M48 76C54 72 62 74 66 80C60 88 50 86 48 76Z" fill="#fff27a" ${sw(3)}/><circle cx="58" cy="80" r="4" fill="${OL}"/><circle cx="57" cy="78" r="1.4" fill="#fff"/>
    <path d="M102 76C96 72 88 74 84 80C90 88 100 86 102 76Z" fill="#fff27a" ${sw(3)}/><circle cx="92" cy="80" r="4" fill="${OL}"/><circle cx="91" cy="78" r="1.4" fill="#fff"/>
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
