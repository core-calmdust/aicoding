/* はちみつスイーパー — ネクタ（案内役のミツバチ）と盤のハチ（2026-12-05 ユーザーが見本3案から「B もちふわ」を選択：頭がいちばん大きい
   2頭身、ツヤのある大きな目・ほっぺ・小さな口、先が丸い短い触角、白いふわふわの襟、太くやわらかいしま、小さな丸い羽、針なし。
   ネクタは赤い水玉のスカーフ）。SVG で描く（viewBox 0 0 120 120）。
   NectaBee.inner(expr, {pose, acc})  … <g> の中身。expr: happy にっこり / surp びっくり / sad がっかり / cheer 応援 / sleep ねむり / cross ぷんぷん
                                         pose: 'pot' はちみつ壺・'wave' 手を振る・'cheer' 応援（既定は expr）。acc:false でスカーフなし（盤のハチ）
   NectaBee.svg(expr, opts, cls)       … <svg> ひとつ
   NectaBee.face(expr, cls)            … 頭とスカーフだけ（ヒント・結果カード・レッスンの小さな顔、32〜48px）
   NectaBee.img(mood)                  … 盤用の Image（0 ねむり・1 ぷんぷん・2 にっこり）。読み込めたら window に 'nectabee' イベント */
(function () {
  const INK = '#4a2e14', Y1 = '#ffe27a', Y2 = '#ffc93a', Y3 = '#f0a81c', ST = '#6b4320', CH = '#ff9aa8';
  const D = { head: { r: 33, y: 52 }, body: { rx: 19, ry: 15, y: 92 } };
  let N = 0; const uid = () => 'nb' + (N++).toString(36);
  function eyes(e) {
    const hy = D.head.y + D.head.r * .08, dx = D.head.r * .42, er = D.head.r * .2; let s = '';
    for (const sx of [-1, 1]) {
      const x = 60 + sx * dx;
      if (e === 'happy' || e === 'cheer' || e === 'sleep') { const up = e !== 'sleep'; s += `<path d="M${x - er} ${hy + (up ? 2 : -1)} Q${x} ${hy + (up ? -er * 1.2 : er * 1.1)} ${x + er} ${hy + (up ? 2 : -1)}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`; continue; }
      const big = e === 'surp' ? 1.18 : 1, ry = er * 1.22 * big, rx = er * big, yy = hy + (e === 'sad' ? 2 : 0);
      s += `<ellipse cx="${x}" cy="${yy}" rx="${rx}" ry="${ry}" fill="${INK}"/><ellipse cx="${x}" cy="${yy + ry * .45}" rx="${rx * .7}" ry="${ry * .35}" fill="#8a5a2c" opacity=".55"/><circle cx="${x - rx * .3}" cy="${yy - ry * .38}" r="${rx * .42}" fill="#fff"/><circle cx="${x + rx * .38}" cy="${yy + ry * .3}" r="${rx * .18}" fill="#fff"/>`;
      const xi = x - sx * er, xo = x + sx * er * 1.1, b = yy - ry;   // the brow's inner / outer end
      if (e === 'sad') s += `<path d="M${xi} ${b - 7} L${xo} ${b - 2}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
      if (e === 'cross') s += `<path d="M${xi} ${b} L${xo} ${b - 6}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    }
    return s;
  }
  function mouth(e) {
    const y = D.head.y + D.head.r * .5, x = 60;
    if (e === 'happy') return `<path d="M${x - 4.5} ${y - 1} Q${x} ${y + 5} ${x + 4.5} ${y - 1}" fill="${INK}"/><path d="M${x - 2.5} ${y + 1.6} Q${x} ${y + 3.4} ${x + 2.5} ${y + 1.6}" fill="#ff7a8a"/>`;
    if (e === 'cheer') return `<path d="M${x - 6} ${y - 2} Q${x} ${y + 8} ${x + 6} ${y - 2} Z" fill="${INK}"/><path d="M${x - 3.4} ${y + 2.4} Q${x} ${y + 5.6} ${x + 3.4} ${y + 2.4}" fill="#ff7a8a"/>`;
    if (e === 'surp') return `<ellipse cx="${x}" cy="${y + 1}" rx="3" ry="3.8" fill="${INK}"/>`;
    if (e === 'sad') return `<path d="M${x - 4} ${y + 2} Q${x} ${y - 2.5} ${x + 4} ${y + 2}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
    if (e === 'cross') return `<path d="M${x - 4} ${y + 1.5} L${x - 1.3} ${y - .5} L${x + 1.3} ${y + 1.5} L${x + 4} ${y - .5}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<ellipse cx="${x}" cy="${y + 1}" rx="2" ry="1.5" fill="${INK}"/>`;
  }
  function antennae(e) {
    const top = D.head.y - D.head.r, droop = e === 'sad' || e === 'sleep', up = e === 'surp' || e === 'cheer'; let s = '';
    for (const sx of [-1, 1]) {
      const x0 = 60 + sx * 9, y0 = top + 4, x1 = 60 + sx * (droop ? 24 : up ? 13 : 18), y1 = top - (droop ? 2 : up ? 15 : 11);
      s += `<path d="M${x0} ${y0} Q${60 + sx * (droop ? 16 : 10)} ${top - (droop ? 8 : 9)} ${x1} ${y1}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${x1}" cy="${y1}" r="4.4" fill="${Y2}" stroke="${INK}" stroke-width="2"/><circle cx="${x1 - 1.3}" cy="${y1 - 1.3}" r="1.3" fill="#fff"/>`;
    }
    return s;
  }
  const wings = () => { const y = D.body.y - D.body.ry * .7; return '<g class="nwing">' + [-1, 1].map(sx => { const cx = 60 + sx * (D.body.rx + 3); return `<ellipse cx="${cx}" cy="${y}" rx="11" ry="8" transform="rotate(${sx * 28} ${cx} ${y})" fill="#f4fbff" stroke="#9cc4e6" stroke-width="2"/><ellipse cx="${60 + sx * (D.body.rx + 1)}" cy="${y - 2}" rx="4" ry="2.2" fill="#fff" transform="rotate(${sx * 28} ${cx} ${y})"/>`; }).join('') + '</g>'; };
  function body() {
    const id = uid(), { rx, ry, y } = D.body;
    let o = `<defs><clipPath id="${id}"><ellipse cx="60" cy="${y}" rx="${rx}" ry="${ry}"/></clipPath><radialGradient id="${id}r" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${Y1}"/><stop offset=".6" stop-color="${Y2}"/><stop offset="1" stop-color="${Y3}"/></radialGradient></defs>`;
    o += `<ellipse cx="60" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id}r)"/><g clip-path="url(#${id})"><path d="M${60 - rx} ${y - ry * .15} Q60 ${y + ry * .25} ${60 + rx} ${y - ry * .15} L${60 + rx} ${y + ry * .25} Q60 ${y + ry * .65} ${60 - rx} ${y + ry * .25}Z" fill="${ST}"/><path d="M${60 - rx} ${y + ry * .7} Q60 ${y + ry * 1.1} ${60 + rx} ${y + ry * .7} L${60 + rx} ${y + ry * 1.2} L${60 - rx} ${y + ry * 1.2}Z" fill="${ST}"/></g>`;
    o += `<ellipse cx="60" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="2.6"/>` + [-1, 1].map(sx => `<ellipse cx="${60 + sx * 8}" cy="${y + ry - 1}" rx="5" ry="3.4" fill="${ST}" stroke="${INK}" stroke-width="2"/>`).join('');
    return o;
  }
  function head(e) {
    const id = uid(), { r, y } = D.head, cr = e === 'cross' ? '#ff6b6b' : CH;
    let s = `<defs><radialGradient id="${id}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#fff2b8"/><stop offset=".55" stop-color="${Y1}"/><stop offset="1" stop-color="${Y2}"/></radialGradient></defs>`;
    s += `<circle cx="60" cy="${y}" r="${r}" fill="url(#${id})" stroke="${INK}" stroke-width="2.8"/><ellipse cx="${60 - r * .38}" cy="${y - r * .5}" rx="${r * .3}" ry="${r * .14}" fill="#fff" opacity=".55" transform="rotate(-25 ${60 - r * .38} ${y - r * .5})"/>`;
    s += [-1, 1].map(sx => `<ellipse cx="${60 + sx * r * .64}" cy="${y + r * .38}" rx="${r * .17}" ry="${r * .11}" fill="${cr}" opacity="${e === 'cross' ? .8 : .7}"/>`).join('');
    return s + eyes(e) + mouth(e);
  }
  // the white fluffy collar (B もちふわ): a row of soft puffs where the head meets the body, below the scarf so it shows
  const collar = () => { const cy = D.head.y + D.head.r + 2, w = D.body.rx * 1.12; let o = ''; for (let i = 0; i <= 8; i++) o += `<circle cx="${60 - w + 2 * w * i / 8}" cy="${cy + Math.sin(i / 8 * Math.PI) * 3}" r="4.4" fill="#fffaf0" stroke="#e8cf9a" stroke-width="1.1"/>`; return o; };
  const scarf = () => { const sy = D.head.y + D.head.r - 8, rx = D.body.rx; return `<path d="M${60 - rx * 1.05} ${sy - 3} Q60 ${sy + 6} ${60 + rx * 1.05} ${sy - 3} L${60 + rx} ${sy + 4} Q60 ${sy + 13} ${60 - rx} ${sy + 4}Z" fill="#e8574a" stroke="${INK}" stroke-width="2.2"/><path d="M68 ${sy + 6} l9 14 l-8 1 l-4 -12" fill="#d8443a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="54" cy="${sy + 4}" r="1.5" fill="#fff"/><circle cx="62" cy="${sy + 5.5}" r="1.5" fill="#fff"/>`; };
  function arms(pose) {
    const y = D.body.y - D.body.ry * .2, x = D.body.rx;
    const arm = (sx, up, cls) => up ? `<g${cls ? ` class="${cls}"` : ''}><path d="M${60 + sx * (x - 3)} ${y} Q${60 + sx * (x + 8)} ${y - 8} ${60 + sx * (x + 9)} ${y - 18}" stroke="${INK}" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="M${60 + sx * (x - 3)} ${y} Q${60 + sx * (x + 8)} ${y - 8} ${60 + sx * (x + 9)} ${y - 18}" stroke="${Y2}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`
      : `<ellipse cx="${60 + sx * (x - 1)}" cy="${y + 4}" rx="4.4" ry="5.4" fill="${Y2}" stroke="${INK}" stroke-width="2"/>`;
    if (pose === 'cheer') return arm(-1, false) + `<g class="nhand">${arm(1, true)}<circle cx="${60 + x + 9}" cy="${y - 22}" r="7" fill="#ff9aa8" stroke="${INK}" stroke-width="1.6"/><circle cx="${60 + x + 9}" cy="${y - 22}" r="3" fill="#fff" opacity=".7"/></g>`;
    if (pose === 'wave') return arm(-1, false) + arm(1, true, 'nhand');
    if (pose === 'surp') return arm(-1, true) + arm(1, true);
    if (pose === 'pot') return '';
    return arm(-1, false) + arm(1, false);
  }
  const pot = () => { const y = D.body.y + 2; return `<g class="npot"><path d="M44 ${y - 6} Q42 ${y + 16} 60 ${y + 18} Q78 ${y + 16} 76 ${y - 6}Z" fill="#c98a4a" stroke="${INK}" stroke-width="2.4"/><rect x="45" y="${y - 10}" width="30" height="6" rx="3" fill="#a86c34" stroke="${INK}" stroke-width="2"/><path d="M47 ${y - 7} Q50 ${y + 3} 53 ${y - 6} Q57 ${y + 1} 60 ${y - 6}" fill="${Y2}" stroke="${INK}" stroke-width="1.6"/><path d="M52 ${y + 8} h16" stroke="#fff4d6" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>` + [-1, 1].map(sx => `<ellipse cx="${60 + sx * 15}" cy="${y + 1}" rx="4.4" ry="5" fill="${Y2}" stroke="${INK}" stroke-width="2"/>`).join('') + '</g>'; };
  function extra(e) {
    const { r, y } = D.head;
    if (e === 'cross') return [-1, 1].map(sx => `<g transform="translate(${60 + sx * (r + 6)} ${y - r * .7})"><circle r="5" fill="#fff" stroke="#c9b8a8" stroke-width="1.4"/><circle cx="${sx * 5}" cy="-5" r="3.6" fill="#fff" stroke="#c9b8a8" stroke-width="1.4"/></g>`).join('');   // ぷんぷん: the steam
    if (e === 'sleep') return `<text x="${60 + r * .7}" y="${y - r * .65}" font-size="13" font-weight="900" fill="#7a92c8" font-family="sans-serif">z</text><text x="${60 + r * .95}" y="${y - r}" font-size="9" font-weight="900" fill="#7a92c8" font-family="sans-serif">z</text>`;
    if (e === 'sad') return `<path d="M${60 + r * .5} ${y + r * .2} q-2.4 4 0 5.4 q2.4 -1.4 0 -5.4z" fill="#8fd0ff" stroke="#4a8fc8" stroke-width="1"/>`;
    if (e === 'surp') return `<path d="M${60 + r + 4} ${y - r * .6} l3 -6 M${60 + r + 8} ${y - r * .2} l6 -2" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
    if (e === 'happy' || e === 'cheer') return `<path d="M${60 - r - 6} ${y - r * .5} l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5z" fill="#ffd23a" stroke="#d99a12" stroke-width=".8"/>`;
    return '';
  }
  function inner(e, o = {}) {
    const pose = o.pose || e;
    let s = `<ellipse cx="60" cy="${D.body.y + D.body.ry + 3}" rx="${D.body.rx}" ry="4" fill="rgba(90,50,0,.18)"/>`;
    s += wings() + body() + `<g class="nhead">${antennae(e)}${head(e)}</g>`;
    s += collar(); if (o.acc !== false) s += scarf();
    s += arms(pose);   // after the head: a raised hand (waving, cheering) shows beside the face
    if (pose === 'pot') s += pot();
    return s + (o.fx === false ? '' : extra(e));
  }
  const svg = (e, o, cls) => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 120 120" aria-hidden="true">${inner(e, o)}</svg>`;
  // the face: the head, the antennae and the scarf (no body), cut close so it reads at 32 px
  const face = (e, cls) => `<svg class="${cls || 'nface'}" viewBox="14 0 92 100" aria-hidden="true"><g class="nhead">${antennae(e)}${head(e)}</g>${collar()}${scarf()}</svg>`;
  // the board's bees: images of the SVG (canvas sprites), ready a moment after the page opens
  const IMG = {}, MOODS = ['sleep', 'cross', 'happy'];
  function img(m) {
    const k = MOODS[m] || 'sleep'; if (IMG[k]) return IMG[k].ok ? IMG[k] : null;
    const im = new Image(); IMG[k] = im; im.ok = false;
    im.onload = () => { im.ok = true; try { dispatchEvent(new Event('nectabee')); } catch (e) {} };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="480" height="480">${inner(k, { acc: false })}</svg>`);
    return null;
  }
  MOODS.forEach((_, i) => img(i));
  window.NectaBee = { inner, svg, face, img };
})();
