/* ぺったんたん！ — the printed art of the cabinet (instruction cards, marquee, side art): the cast drawn as flat cel
   illustrations, not pixels. Each entry returns an SVG string; cabinet.js turns them into images.
   All characters are originals of this game (claude/bitbox-spec.md §3.1). Outline OL, one shade tone, a highlight. */
(function () {
'use strict';
const OL = '#2a1838';                  // ink line
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}"><defs>${defs}</defs>${body}</svg>`;
let uid = 0;
// fill a shape, then lay a shade (and a highlight) clipped to it
function shaded(d, fill, shade, shadeD, opt = {}) {
  const id = 'c' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
  <path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})">${shadeD ? `<path d="${shadeD}" fill="${shade}"/>` : ''}${opt.hi ? `<path d="${opt.hi}" fill="${opt.hiC || '#fff'}" opacity="${opt.hiA || 0.7}"/>` : ''}${opt.extra || ''}</g>
  <path d="${d}" fill="none" ${sw(opt.w || 4)}/>`;
}
const eye = (x, y, rx = 7, ry = 10.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${OL}"/><ellipse cx="${x + rx * 0.32}" cy="${y - ry * 0.42}" rx="${rx * 0.44}" ry="${ry * 0.34}" fill="#fff"/><circle cx="${x - rx * 0.35}" cy="${y + ry * 0.42}" r="${rx * 0.2}" fill="#fff" opacity=".8"/>`;
const blush = (x, y, r = 9) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.58}" fill="#ff7aa2" opacity=".55"/><path d="M${x - r * 0.5} ${y - 1}l3 -3M${x - 1} ${y - 1}l3 -3M${x + r * 0.45} ${y - 1}l3 -3" stroke="#ff4f86" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;

/* ---------- uchiwa fan: night-blue paper, gold moon, a sakura petal, bamboo handle ---------- */
function fanG(x, y, r, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="-3.2" y="${r * 0.7}" width="6.4" height="${r * 1.05}" rx="3" fill="#e2b76a" ${sw(3)}/>
    <path d="M-3 ${r * 1.15}h6M-3 ${r * 1.4}h6" stroke="#a9772e" stroke-width="1.6"/>
    ${shaded(`M0 ${r * 0.86}C${-r * 0.55} ${r * 0.86} ${-r} ${r * 0.42} ${-r} ${-r * 0.06}C${-r} ${-r * 0.62} ${-r * 0.52} ${-r} 0 ${-r}C${r * 0.52} ${-r} ${r} ${-r * 0.62} ${r} ${-r * 0.06}C${r} ${r * 0.42} ${r * 0.55} ${r * 0.86} 0 ${r * 0.86}Z`, '#4b4fb8', '#3a3c94', `M${r * 0.1} ${-r * 1.2}L${r * 1.3} ${-r * 0.3}L${r * 1.3} ${r}L${-r * 0.2} ${r}Z`, { w: 3.5, extra: `<circle cx="${r * 0.18}" cy="${-r * 0.22}" r="${r * 0.42}" fill="#ffd54a"/><circle cx="${r * 0.36}" cy="${-r * 0.32}" r="${r * 0.36}" fill="#4b4fb8" opacity="0"/>
      <path d="M${-r * 0.55} ${r * 0.25}q${r * 0.14} ${-r * 0.2} ${r * 0.3} 0q${-r * 0.14} ${r * 0.2} ${-r * 0.3} 0z" fill="#ffb3cf"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = -Math.PI * 0.95 + i * Math.PI * 0.95 / 8 * 2; return `<path d="M0 ${r * 0.8}L${Math.cos(a) * r * 1.2} ${r * 0.8 + Math.sin(a) * r * 1.4}" stroke="#2c2d78" stroke-width="1.2" opacity=".55"/>`; }).join('')}` })}
  </g>`;
}

/* ---------- Pyon: a chibi moon rabbit ---------- */
function pyon(pose = 'jump') {
  const jump = pose === 'jump';
  // ears (lean apart), head, body
  const earL = 'M78 74C62 50 58 20 68 8C78 -2 92 14 95 38C97 54 95 66 92 76Z';
  const earR = 'M128 76C126 58 132 28 146 14C158 4 168 18 160 42C155 58 146 70 138 80Z';
  const head = 'M110 64C150 64 178 88 178 122C178 156 148 174 110 174C72 174 42 156 42 122C42 88 70 64 110 64Z';
  const body = jump ? 'M84 166C80 186 86 208 110 210C134 210 142 188 136 166Z' : 'M82 166C78 190 86 212 110 212C134 212 142 190 138 166Z';
  const s = [];
  // tail
  s.push(`<circle cx="${jump ? 146 : 142}" cy="198" r="13" fill="#fff" ${sw(4)}/>`);
  // feet
  if (jump) {
    s.push(shaded('M88 200C76 204 68 216 76 224C84 230 98 222 102 210Z', '#fff', '#ddd6f0', 'M70 218L104 214L104 232L70 232Z'));
    s.push(shaded('M124 204C130 216 146 226 154 218C160 210 148 198 134 196Z', '#fff', '#ddd6f0', 'M120 214L160 210L160 232L120 232Z'));
    s.push('<path d="M76 220q4 4 10 2M144 220q4 2 9 -3" fill="none" stroke="#ff9cb9" stroke-width="3" stroke-linecap="round"/>');
  } else {
    s.push(shaded('M84 204C72 206 70 220 82 222L104 222C108 214 102 204 96 204Z', '#fff', '#ddd6f0', 'M70 216L110 216L110 230L70 230Z'));
    s.push(shaded('M136 204C148 206 150 220 138 222L116 222C112 214 118 204 124 204Z', '#fff', '#ddd6f0', 'M110 216L150 216L150 230L110 230Z'));
  }
  s.push(shaded(body, '#fff', '#ddd6f0', 'M122 160L150 160L150 220L110 220Z'));
  // ears
  s.push(shaded(earL, '#fff', '#ddd6f0', 'M90 0L110 0L110 90L90 90Z', { extra: '<path d="M80 66C70 46 68 24 74 16C80 10 86 22 88 40C89 52 88 60 86 68Z" fill="#ffb7cb"/>' }));
  s.push(shaded(earR, '#fff', '#ddd6f0', 'M150 0L180 0L170 90L140 90Z', { extra: '<path d="M134 70C134 54 138 34 146 24C152 18 156 26 152 40C148 52 142 62 138 72Z" fill="#ffb7cb"/>' }));
  // head
  s.push(shaded(head, '#fff', '#ddd6f0', 'M180 90C170 140 140 170 60 176L190 190Z', { hi: 'M62 96C70 80 88 72 104 72C86 78 74 88 66 104Z', hiA: 1 }));
  // face
  s.push(eye(88, 120), eye(132, 120));
  s.push(blush(70, 140), blush(150, 140));
  s.push(`<path d="M102 138q4 5 8 0q4 5 8 0" fill="none" ${sw(3)}/>`);
  s.push(`<path d="M106 131l4 3l4 -3z" fill="#ff8fb0" ${sw(1.5)}/>`);
  // scarf + bell
  s.push(shaded('M74 164C92 176 128 176 146 164L150 176C130 190 90 190 70 176Z', '#e8344e', '#b61f3a', 'M110 160L160 160L160 200L110 200Z', { w: 3.5 }));
  s.push(shaded(jump ? 'M132 176C146 182 162 178 172 168C168 182 156 194 140 190Z' : 'M130 178C140 188 146 200 142 210C134 204 128 194 126 184Z', '#e8344e', '#b61f3a', 'M150 170L180 170L180 200L150 200Z', { w: 3.5 }));
  s.push(`<circle cx="110" cy="186" r="9" fill="#ffcf3a" ${sw(3)}/><path d="M104 186h12M110 186v6" stroke="${OL}" stroke-width="2.2" stroke-linecap="round"/><circle cx="107" cy="182" r="2.2" fill="#fff"/>`);
  // arms
  if (jump) {
    s.push(shaded('M86 178C74 180 60 186 52 196C54 206 68 204 88 190Z', '#fff', '#ddd6f0', 'M40 196L100 196L100 210L40 210Z', { w: 3.5 }));
    s.push(fanG(170, 112, 26, 24));
    s.push(shaded('M136 172C150 166 160 150 160 138C166 134 172 140 170 150C168 162 156 176 140 182Z', '#fff', '#ddd6f0', 'M150 160L180 160L180 190L140 190Z', { w: 3.5 }));
  } else {
    s.push(shaded('M84 172C74 176 68 186 72 194C78 198 86 190 90 182Z', '#fff', '#ddd6f0', '', { w: 3.5 }));
    s.push(shaded('M136 172C146 176 152 186 148 194C142 198 134 190 130 182Z', '#fff', '#ddd6f0', '', { w: 3.5 }));
  }
  return svg(220, 236, `<g transform="translate(0 4)">${s.join('')}</g>`);
}

/* ---------- Kurobane, the bailiff tengu ---------- */
function tengu() {
  const s = [];
  // wings
  const wing = (m) => `<g transform="${m}">${shaded('M0 0C-30 -30 -78 -40 -104 -22C-92 -16 -86 -8 -86 0C-100 2 -108 12 -110 22C-94 18 -84 22 -78 30C-90 38 -94 50 -92 60C-70 44 -40 40 -10 34Z', '#2b2a5c', '#1b1a40', 'M-120 10L0 10L0 80L-120 80Z', { w: 4, extra: '<path d="M-20 -10C-46 -20 -70 -20 -88 -14M-24 12C-50 10 -74 14 -92 22M-26 28C-50 32 -66 40 -80 52" fill="none" stroke="#4b4a8c" stroke-width="3" stroke-linecap="round"/>' })}</g>`;
  s.push(wing('translate(82 120)'), wing('translate(138 120) scale(-1 1)'));
  // robe
  s.push(shaded('M70 124C64 160 58 196 62 220L158 220C162 196 156 160 150 124C136 114 84 114 70 124Z', '#33367a', '#24275e', 'M112 110L170 110L170 230L112 230Z', { extra: '<path d="M96 124L110 200L124 124Z" fill="#f4efe0"/><path d="M110 124V212" stroke="#1b1a40" stroke-width="3"/>' }));
  // bonten (the yamabushi pom-poms) down the chest
  for (const y of [146, 172]) s.push(`<circle cx="92" cy="${y}" r="8" fill="#ffb02e" ${sw(3)}/><circle cx="128" cy="${y}" r="8" fill="#ffb02e" ${sw(3)}/><circle cx="90" cy="${y - 3}" r="2.5" fill="#fff6c8"/><circle cx="126" cy="${y - 3}" r="2.5" fill="#fff6c8"/>`);
  // one-tooth geta
  s.push(`<rect x="72" y="220" width="30" height="8" rx="2" fill="#a06a3a" ${sw(3)}/><rect x="83" y="228" width="8" height="10" fill="#7a4a24" ${sw(3)}/>`);
  s.push(`<rect x="118" y="220" width="30" height="8" rx="2" fill="#a06a3a" ${sw(3)}/><rect x="129" y="228" width="8" height="10" fill="#7a4a24" ${sw(3)}/>`);
  // leaf fan (yatsude) in the right hand
  s.push(`<g transform="translate(188 108) rotate(18)"><path d="M0 0V44" ${sw(4)}/><path d="M0 0V44" stroke="#8a5a2a" stroke-width="2"/>
    ${[-70, -40, -12, 14, 42, 70].map(a => `<path transform="rotate(${a})" d="M0 0C-8 -16 -6 -34 0 -44C6 -34 8 -16 0 0Z" fill="#4fb54a" ${sw(3)}/><path transform="rotate(${a})" d="M0 -4V-36" stroke="#2f7a2e" stroke-width="1.6"/>`).join('')}</g>`);
  s.push(shaded('M150 130C162 136 172 146 176 156C172 164 162 160 154 150Z', '#33367a', '#24275e', ''));
  s.push(`<circle cx="174" cy="156" r="8" fill="#e0523e" ${sw(3)}/>`);
  // black hair (shaggy)
  s.push(shaded('M62 76C54 52 72 26 110 24C148 26 166 52 158 76C166 92 160 110 150 118L70 118C60 110 54 92 62 76Z', '#1f1d3d', '#141230', '', { extra: '<path d="M78 36C90 30 104 28 118 30" fill="none" stroke="#3d3a78" stroke-width="4" stroke-linecap="round"/>' }));
  // red face
  s.push(shaded('M72 64C72 50 88 44 110 44C132 44 148 50 148 64L148 94C148 112 132 122 110 122C88 122 72 112 72 94Z', '#e0523e', '#b83a2e', 'M120 40L160 40L160 130L120 130Z', { hi: 'M80 62C82 54 92 50 100 50C92 54 86 60 84 70Z', hiA: 0.45 }));
  // brows: white, thick, stern
  s.push(`<path d="M78 74C86 66 98 66 104 74L100 80C94 76 86 76 80 80Z" fill="#fff" ${sw(3)}/><path d="M142 74C134 66 122 66 116 74L120 80C126 76 134 76 140 80Z" fill="#fff" ${sw(3)}/>`);
  // eyes: narrowed, golden
  s.push(`<path d="M82 90C88 84 98 84 102 90C96 94 88 94 82 90Z" fill="#ffd24a" ${sw(3)}/><circle cx="93" cy="89.5" r="3" fill="${OL}"/>`);
  s.push(`<path d="M138 90C132 84 122 84 118 90C124 94 132 94 138 90Z" fill="#ffd24a" ${sw(3)}/><circle cx="127" cy="89.5" r="3" fill="${OL}"/>`);
  // the long nose
  s.push(shaded('M104 94C118 88 150 90 178 96C182 98 182 104 178 106C150 110 120 112 106 108Z', '#e85a45', '#b83a2e', 'M100 104L190 100L190 120L100 120Z', { w: 3.5, hi: 'M114 96C134 94 156 95 172 98C152 98 130 99 116 100Z', hiA: 0.55 }));
  s.push(`<path d="M98 114q12 6 22 0" fill="none" ${sw(3)}/>`);
  // tokin cap
  s.push(shaded('M94 34L110 14L126 34L120 42L100 42Z', '#22203f', '#141230', '', { w: 3.5, extra: '<path d="M100 36h20" stroke="#4b4a8c" stroke-width="2"/>' }));
  s.push(`<path d="M106 18l4 -8l4 8" fill="#e0523e" ${sw(2.5)}/>`);
  return svg(300, 244, `<g transform="translate(40 0)">${s.join('')}</g>`);
}

/* ---------- the Mochi King: a kagami-mochi tyrant ---------- */
function king() {
  const s = [];
  // base stand (sanbō)
  s.push(shaded('M30 196L190 196L180 236L40 236Z', '#e9c27a', '#c49a50', 'M110 190L200 190L200 240L110 240Z', { extra: '<path d="M90 236q20 -22 40 0" fill="#8a5a2a"/>' }));
  s.push(`<rect x="22" y="186" width="176" height="14" rx="3" fill="#f1d08c" ${sw(4)}/>`);
  // the paper (shihōbeni) under the mochi
  s.push(`<path d="M40 192L110 150L180 192Z" fill="#fff" ${sw(3)}/><path d="M50 192L110 156L170 192" fill="none" stroke="#e8344e" stroke-width="3"/>`);
  // lower mochi: the grinning face
  s.push(shaded('M110 108C168 108 196 132 196 160C196 186 160 198 110 198C60 198 24 186 24 160C24 132 52 108 110 108Z', '#fbf6e6', '#e2d8bc', 'M24 168C60 196 160 196 196 168L196 210L24 210Z', { hi: 'M40 142C50 124 74 116 96 116C74 122 56 132 46 150Z', hiA: 0.9 }));
  // red eyes, angry brows
  s.push(`<path d="M56 136L92 146" ${sw(6)}/><path d="M164 136L128 146" ${sw(6)}/>`);
  s.push(`<ellipse cx="76" cy="152" rx="13" ry="8" fill="${OL}"/><ellipse cx="78" cy="152" rx="7" ry="5" fill="#ff2a3a"/><circle cx="80" cy="150" r="2" fill="#fff"/>`);
  s.push(`<ellipse cx="144" cy="152" rx="13" ry="8" fill="${OL}"/><ellipse cx="142" cy="152" rx="7" ry="5" fill="#ff2a3a"/><circle cx="144" cy="150" r="2" fill="#fff"/>`);
  // the grin full of fangs
  s.push(`<path d="M58 168C80 186 140 186 162 168C150 192 70 192 58 168Z" fill="#5a1022" ${sw(4)}/>`);
  s.push(`<path d="M66 172l6 9l6 -7l7 10l7 -9l8 10l8 -10l8 10l7 -10l8 9l6 -9l6 6" fill="#fff" ${sw(2)}/>`);
  // upper mochi
  s.push(shaded('M110 62C150 62 170 80 170 98C170 116 144 124 110 124C76 124 50 116 50 98C50 80 70 62 110 62Z', '#fbf6e6', '#e2d8bc', 'M50 104C80 124 140 124 170 104L170 140L50 140Z', { hi: 'M64 86C72 74 88 70 102 70C88 74 76 80 70 92Z', hiA: 0.9 }));
  // daidai crown: an orange with gold spikes
  s.push(`<path d="M74 66L80 36L94 56L110 26L126 56L140 36L146 66Z" fill="#ffcf3a" ${sw(4)}/><circle cx="80" cy="36" r="4" fill="#ff4d6d" ${sw(2)}/><circle cx="110" cy="26" r="5" fill="#ff4d6d" ${sw(2)}/><circle cx="140" cy="36" r="4" fill="#ff4d6d" ${sw(2)}/>`);
  s.push(shaded('M110 44C124 44 132 52 132 62C132 72 122 76 110 76C98 76 88 72 88 62C88 52 96 44 110 44Z', '#ff9a1f', '#e0700a', 'M114 40L140 40L140 80L114 80Z', { hi: 'M96 54C98 50 104 48 108 48C102 52 100 56 98 60Z', hiA: 0.8 }));
  s.push(`<path d="M106 44C104 36 110 32 118 34C116 40 112 44 106 44Z" fill="#4fb54a" ${sw(2.5)}/>`);
  return svg(220, 244, s.join(''));
}

/* ---------- the yokai ---------- */
function oni() {
  const s = [];
  // club (kanabō) held upright
  s.push(`<rect x="160" y="20" width="22" height="150" rx="10" fill="#8b8fa8" ${sw(4)}/><rect x="166" y="160" width="10" height="56" rx="4" fill="#6a4426" ${sw(3.5)}/>`);
  for (let y = 34; y < 160; y += 22) s.push(`<circle cx="164" cy="${y}" r="3.2" fill="#d8dcf0" ${sw(1.6)}/><circle cx="178" cy="${y + 11}" r="3.2" fill="#d8dcf0" ${sw(1.6)}/>`);
  // legs, tiger loincloth
  s.push(shaded('M70 176L64 222L94 222L98 186Z', '#2f9ee0', '#1f74b4', 'M80 170L110 170L110 230L80 230Z'));
  s.push(shaded('M122 186L126 222L156 222L150 176Z', '#2f9ee0', '#1f74b4', 'M140 170L170 170L170 230L140 230Z'));
  s.push(shaded('M62 162C80 154 140 154 158 162L162 192C140 200 80 200 58 192Z', '#ffc531', '#e09a10', '', { extra: '<path d="M70 160l6 14l-4 14M92 156l4 18l-4 18M114 156l4 18l-4 18M136 158l4 16l-4 16" stroke="' + OL + '" stroke-width="5" fill="none" stroke-linecap="round"/>' }));
  // torso
  s.push(shaded('M54 104C54 86 80 78 110 78C140 78 166 86 166 104L162 160C140 168 80 168 58 160Z', '#38aef0', '#2384c8', 'M120 70L180 70L180 170L120 170Z', { extra: '<path d="M90 112q20 10 40 0M84 136q26 10 52 0" fill="none" stroke="#1f74b4" stroke-width="3" stroke-linecap="round"/>' }));
  // arms with iron bracelets
  s.push(shaded('M58 100C40 110 34 136 40 156C46 164 58 160 60 150C58 134 62 120 70 112Z', '#38aef0', '#2384c8', 'M30 130L70 130L70 170L30 170Z'));
  s.push(`<rect x="36" y="140" width="26" height="9" rx="3" fill="#a7abc4" ${sw(3)}/>`);
  s.push(shaded('M162 100C174 106 178 118 176 132L166 132C164 122 160 116 154 112Z', '#38aef0', '#2384c8', ''));
  s.push(`<circle cx="170" cy="136" r="12" fill="#38aef0" ${sw(4)}/><rect x="158" y="120" width="24" height="8" rx="3" fill="#a7abc4" ${sw(3)}/>`);
  // head
  s.push(shaded('M110 22C144 22 160 42 160 66C160 90 140 104 110 104C80 104 60 90 60 66C60 42 76 22 110 22Z', '#38aef0', '#2384c8', 'M150 30L170 30L170 110L120 110Z', { hi: 'M72 52C76 40 88 32 100 30C88 36 80 44 76 58Z', hiA: 0.45 }));
  // spiky purple hair
  s.push(`<path d="M62 56L58 30L74 40L76 16L92 32L102 8L114 30L128 10L134 32L150 18L150 40L164 34L158 58C140 44 80 44 62 56Z" fill="#6a3fb0" ${sw(4)}/><path d="M80 36l4 10M104 26l2 12M128 28l-2 12" stroke="#9a6ee0" stroke-width="3" stroke-linecap="round"/>`);
  // horns
  s.push(`<path d="M74 36C66 22 62 8 66 -2C76 8 84 20 88 32Z" fill="#f4ecd0" ${sw(3.5)}/><path d="M146 36C154 22 158 8 154 -2C144 8 136 20 132 32Z" fill="#f4ecd0" ${sw(3.5)}/>`);
  // brows, glaring yellow eyes, fanged grin
  s.push(`<path d="M76 58L102 66M144 58L118 66" ${sw(7)}/>`);
  s.push(`<path d="M80 72C86 66 98 66 102 74C94 78 86 78 80 72Z" fill="#ffe14a" ${sw(3)}/><circle cx="92" cy="72" r="3.4" fill="${OL}"/>`);
  s.push(`<path d="M140 72C134 66 122 66 118 74C126 78 134 78 140 72Z" fill="#ffe14a" ${sw(3)}/><circle cx="128" cy="72" r="3.4" fill="${OL}"/>`);
  s.push(`<path d="M88 86C100 94 120 94 132 86C128 98 92 98 88 86Z" fill="#5a1022" ${sw(3.5)}/><path d="M94 90l4 -10l4 11M118 91l4 -11l4 10" fill="#fff" ${sw(2)}/>`);
  return svg(220, 236, `<g transform="translate(0 10)">${s.join('')}</g>`);
}
function wisp() {
  return svg(120, 130, `${shaded('M60 8C66 30 100 50 100 82C100 106 82 122 60 122C38 122 20 106 20 82C20 58 40 46 48 30C50 40 54 44 58 46C56 32 56 20 60 8Z', '#4fd2ff', '#22a0e0', 'M64 60L110 60L110 130L50 130Z', { hi: 'M32 82C32 66 40 56 48 50C42 62 40 72 40 84Z', hiA: 0.8 })}
    ${eye(46, 86, 5.5, 8)}${eye(74, 86, 5.5, 8)}${blush(34, 100, 7)}${blush(86, 100, 7)}<path d="M54 100q6 5 12 0" fill="none" ${sw(3)}/>`);
}
function tanuki() {
  const s = [];
  s.push(shaded('M30 70C30 44 46 30 70 30C94 30 110 44 110 70L112 112C112 128 96 136 70 136C44 136 28 128 28 112Z', '#a0643a', '#7a4826', 'M80 30L130 30L130 140L80 140Z'));
  s.push(`<path d="M34 46C28 34 34 20 46 22C50 30 48 40 44 46Z" fill="#7a4826" ${sw(3.5)}/><path d="M106 46C112 34 106 20 94 22C90 30 92 40 96 46Z" fill="#7a4826" ${sw(3.5)}/>`);
  s.push(`<path d="M44 92C44 82 56 78 70 78C84 78 96 82 96 92L96 116C96 126 84 130 70 130C56 130 44 126 44 116Z" fill="#f6e2c4" ${sw(3)}/>`);
  s.push(`<ellipse cx="54" cy="62" rx="13" ry="10" fill="#4a2a18"/><ellipse cx="86" cy="62" rx="13" ry="10" fill="#4a2a18"/>${eye(55, 62, 5, 7)}${eye(85, 62, 5, 7)}`);
  s.push(`<ellipse cx="70" cy="76" rx="6" ry="4" fill="${OL}"/><path d="M64 82q6 5 12 0" fill="none" ${sw(2.5)}/>${blush(46, 80, 6)}${blush(94, 80, 6)}`);
  s.push(`<path d="M62 30C58 14 70 4 86 6C84 20 74 28 62 30Z" fill="#5cc24a" ${sw(3)}/><path d="M64 28C70 20 76 14 84 10" stroke="#2f7a2e" stroke-width="2" fill="none"/>`);
  return svg(140, 146, s.join(''));
}
function daruma() {
  const s = [];
  s.push(shaded('M70 10C104 10 126 36 126 72C126 108 104 132 70 132C36 132 14 108 14 72C14 36 36 10 70 10Z', '#e8344e', '#b61f3a', 'M84 0L140 0L140 140L60 140Z', { hi: 'M26 60C28 36 44 20 62 16C46 26 36 40 32 62Z', hiA: 0.45, extra: '<path d="M38 104C52 116 88 116 102 104L104 124C88 134 52 134 36 124Z" fill="#ffcf3a"/><path d="M62 116h16M70 108v16" stroke="#b61f3a" stroke-width="3"/>' }));
  s.push(shaded('M70 34C92 34 104 46 104 62C104 80 90 92 70 92C50 92 36 80 36 62C36 46 48 34 70 34Z', '#fff7ea', '#ecdcc4', 'M80 30L110 30L110 100L70 100Z', { w: 3.5, extra: '<path d="M38 62C38 46 50 36 70 36C90 36 102 46 102 62" fill="none" stroke="#ffcf3a" stroke-width="4"/>' }));
  s.push(`<path d="M46 50q8 -6 16 0M78 50q8 -6 16 0" fill="none" ${sw(4)}/>`);
  s.push(`<circle cx="56" cy="62" r="8" fill="#fff" ${sw(3)}/><circle cx="56" cy="62" r="3.6" fill="${OL}"/><circle cx="84" cy="62" r="8" fill="#fff" ${sw(3)}/><circle cx="84" cy="62" r="3.6" fill="${OL}"/>`);
  s.push(`<path d="M52 80C58 74 64 76 70 80C76 76 82 74 88 80" fill="none" ${sw(3)}/><path d="M64 86q6 3 12 0" fill="none" ${sw(2.5)}/>`);
  return svg(140, 142, s.join(''));
}
function kasa() {
  const s = [];
  s.push(`<rect x="66" y="96" width="8" height="34" fill="#a06a3a" ${sw(3)}/><rect x="52" y="128" width="36" height="8" rx="2" fill="#a06a3a" ${sw(3)}/><rect x="66" y="136" width="8" height="8" fill="#7a4a24" ${sw(2.5)}/>`);
  s.push(shaded('M70 8L130 92C100 104 40 104 10 92Z', '#e8344e', '#b61f3a', 'M70 0L140 0L140 110L70 110Z', { extra: '<path d="M70 8L40 98M70 8L100 98M70 8V102" stroke="#8a1028" stroke-width="2.5"/>' }));
  s.push(`<circle cx="70" cy="58" r="16" fill="#fff" ${sw(3.5)}/><circle cx="73" cy="58" r="8" fill="${OL}"/><circle cx="76" cy="54" r="3" fill="#fff"/>`);
  s.push(`<path d="M60 82C64 92 70 100 78 102C82 94 80 86 76 82Z" fill="#ff7aa2" ${sw(3)}/>`);
  return svg(140, 150, s.join(''));
}
/* ---------- items ---------- */
function dango() {
  const ball = (cy, c, sh) => shaded(`M40 ${cy - 17}C50 ${cy - 17} 57 ${cy - 10} 57 ${cy}C57 ${cy + 10} 50 ${cy + 17} 40 ${cy + 17}C30 ${cy + 17} 23 ${cy + 10} 23 ${cy}C23 ${cy - 10} 30 ${cy - 17} 40 ${cy - 17}Z`, c, sh, `M44 ${cy - 20}L64 ${cy - 20}L64 ${cy + 20}L34 ${cy + 20}Z`, { w: 3.5, hi: `M29 ${cy - 4}C30 ${cy - 10} 34 ${cy - 13} 38 ${cy - 14}C34 ${cy - 10} 32 ${cy - 6} 32 ${cy - 2}Z`, hiA: 0.9 });
  return svg(80, 140, `<path d="M40 4V136" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M40 4V136" stroke="#e2b76a" stroke-width="3.5" stroke-linecap="round"/>
    ${ball(28, '#ffb3cf', '#f08ab0')}${ball(62, '#fffaf0', '#e8dcc6')}${ball(96, '#a8dc6a', '#7cb848')}
    <path d="M34 60q6 4 12 0" fill="none" ${sw(2)}/><circle cx="34" cy="56" r="2" fill="${OL}"/><circle cx="46" cy="56" r="2" fill="${OL}"/>`);
}
function moonMochi() {
  return svg(120, 120, `${shaded('M60 10C92 10 110 30 110 60C110 90 92 110 60 110C28 110 10 90 10 60C10 30 28 10 60 10Z', '#fffaf0', '#e8dcc6', 'M70 0L130 0L130 130L40 130Z', { hi: 'M22 54C24 34 38 22 54 18C40 28 32 40 30 56Z', hiA: 1, extra: '<circle cx="78" cy="40" r="6" fill="#dcd2f2" opacity=".6"/><circle cx="40" cy="80" r="4" fill="#dcd2f2" opacity=".6"/>' })}
    <rect x="44" y="44" width="32" height="32" rx="3" fill="#e8344e" ${sw(3)}/><rect x="49" y="49" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M54 56h12M60 52v16M54 64h12" stroke="#fff" stroke-width="2.5"/>`);
}
const fruit = {
  kaki: () => svg(100, 100, `${shaded('M50 22C78 22 90 40 90 58C90 78 72 90 50 90C28 90 10 78 10 58C10 40 22 22 50 22Z', '#ff9a1f', '#e0700a', 'M60 10L100 10L100 100L40 100Z', { hi: 'M20 52C22 40 30 32 40 30C32 36 26 44 26 54Z', hiA: 0.8 })}<path d="M34 24L50 14L66 24L58 30L50 26L42 30Z" fill="#4fb54a" ${sw(3)}/><path d="M50 16V6" ${sw(4)}/>`),
  momo: () => svg(100, 100, `${shaded('M50 18C70 22 90 40 88 62C86 82 68 92 50 92C32 92 14 82 12 62C10 40 30 22 50 18Z', '#ffb3c8', '#f07aa0', 'M54 10L100 10L100 100L54 100Z', { hi: 'M22 50C24 38 32 30 42 26C34 34 28 42 28 52Z', hiA: 0.9, extra: '<path d="M50 20C44 44 46 70 50 92" fill="none" stroke="#e8608a" stroke-width="2.5"/>' })}<path d="M50 20C40 8 24 8 18 14C26 22 40 24 50 20Z" fill="#4fb54a" ${sw(3)}/>`),
  taiyaki: () => svg(120, 90, `${shaded('M10 46C14 24 40 14 70 18C80 20 90 24 96 30L114 16C116 30 116 52 114 70L96 58C88 70 70 76 50 74C26 72 8 64 10 46Z', '#d98a3a', '#b0642a', 'M10 54L120 54L120 90L10 90Z', { extra: '<path d="M36 34q8 8 0 16M50 30q8 10 0 20M64 28q8 12 0 22M78 30q8 10 0 20" fill="none" stroke="#a0581f" stroke-width="2.5"/>' })}<circle cx="24" cy="40" r="4" fill="${OL}"/><circle cx="25" cy="39" r="1.4" fill="#fff"/>`),
  sakura: () => svg(110, 90, `${shaded('M14 50C14 28 34 18 55 18C76 18 96 28 96 50C96 64 80 72 55 72C30 72 14 64 14 50Z', '#ffb3cf', '#f08ab0', 'M60 10L110 10L110 80L60 80Z', { hi: 'M24 44C26 34 34 28 44 26C36 32 30 38 30 46Z', hiA: 0.9 })}<path d="M10 56C30 82 80 82 100 56C100 74 80 84 55 84C30 84 10 74 10 56Z" fill="#5cc24a" ${sw(3.5)}/><path d="M30 70q26 10 50 0" stroke="#2f7a2e" stroke-width="2" fill="none"/>`),
  carrot: () => svg(80, 120, `${shaded('M40 28C54 28 62 38 60 50L44 110C42 116 38 116 36 110L20 50C18 38 26 28 40 28Z', '#ff8a1f', '#e0620a', 'M44 20L80 20L80 120L44 120Z', { extra: '<path d="M26 52h10M30 68h10M34 84h8" stroke="#c4500a" stroke-width="2.5" stroke-linecap="round"/>' })}<path d="M40 30C32 18 30 6 34 2C40 10 42 20 40 30ZM40 30C46 16 56 8 62 8C60 18 50 26 40 30Z" fill="#4fb54a" ${sw(3)}/>`),
};
function fan() { return svg(120, 140, fanG(60, 54, 40, -12)); }
function crow() {
  return svg(120, 90, `${shaded('M16 50C24 30 50 20 74 26C86 18 100 20 104 30L118 36L104 42C100 56 84 66 64 66C44 66 26 62 16 50Z', '#2b2a5c', '#1b1a40', 'M10 56L120 56L120 90L10 90Z')}<path d="M104 30L118 36L104 42Z" fill="#ffcf3a" ${sw(3)}/><circle cx="94" cy="32" r="3.4" fill="#fff"/><circle cx="95" cy="32" r="1.8" fill="${OL}"/><path d="M40 40C56 30 70 34 78 44" fill="none" stroke="#4b4a8c" stroke-width="3"/>`);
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

window.MOCHI_ART = { OL, pyon, tengu, king, oni, wisp, tanuki, daruma, kasa, dango, moonMochi, fruit, fan, crow, lever, button };
})();
