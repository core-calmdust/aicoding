/* BITBOX - the tutorial lines in dot letters on the game screen, in every language (こあ2 2026-12-13「もっとインゲームっぽい
   フォントにしたい」: the HTML caption laid over the screen looked like a web page). claude/bitbox-spec.md §2.
   - Languages the 7×7 arcade font spells (English, Indonesian, and with the accented capitals and the Russian ones in
     core.js: es fr pt de tr ru) are wrapped in it: BB.TF.lines gives { l } and the game draws them with D.text.
   - The others (ja in a game with no jpfont of its own, zh, zh-TW, ko, hi, ar) give { u: 1, l }: lines of 16-dot
     letters (js/tutfont/<lang>.js, made by tools/bitbox-tutfont.py), 18 dots apart, drawn with BB.TF.text / measured
     with BB.TF.w. ASCII inside them (key letters, numbers) and the arrows come from the file too, as tall as the letters
     (こあ2 2026-12-13, a common rule: never the small 7×7 font beside kana); in Japanese full width too (Ｚ, ５: 12-19). hi and ar come as whole shaped words; ar is laid out right to left.
   - A letter or word that is not in the file (a line changed and the tool was not run again) is rendered with the
     device's font and thresholded to dots, so nothing is ever missing.
   Each finished line is kept as a little canvas per colour (drop shadow in '0' at +1, +1, like D.text): a frame costs
   one drawImage a line (bitbox-spec §3: nothing per dot each frame). */
(function () {
'use strict';
const DATA = {}, ASK = {}, HAS = ['ja', 'zh', 'zh-TW', 'ko', 'hi', 'ar'];
const CJK = /[　-鿿豈-﫿＀-￯]/;
// no line starts with these, none ends with the second set (kinsoku)
const NOHEAD = '、。，．,.！？!?：:；;）)」』】〉》”’ーっゃゅょァィゥェォッャュョぁぃぅぇぉ…・%', NOTAIL = '（(「『【〈《“‘';
let lang = 'en', cache = new Map(), memo = new Map(), V = 1;
const TF = {
  get lang() { return lang; },
  // the hall: the language in use (loads its letters if it has a file)
  setLang(l, v) { if (v) V = v; lang = l; TF.need(l); },
  need(l) {
    if (!HAS.includes(l) || DATA[l] || ASK[l]) return;
    ASK[l] = 1; const s = document.createElement('script'); s.src = 'js/tutfont/' + l + '.js?v=' + V; s.async = true;
    s.onerror = () => { ASK[l] = 0; }; document.head.appendChild(s);
  },
  def(l, d) { DATA[l] = d; cache.clear(); memo.clear(); },
  ready(l) { return !HAS.includes(l || lang) || !!DATA[l || lang]; },
  // ‘ ’ “ ” … – and no-break spaces as the arcade font spells them
  plain(s) { return String(s).normalize('NFC').replace(/[‘’]/g, "'").replace(/[“”„]/g, '"').replace(/…/g, '...').replace(/[–−]/g, '-').replace(/[  ]/g, ' '); },
  g7(s) { s = TF.plain(s).toUpperCase(); for (const ch of s) if (ch !== ' ' && !BB.FONT[ch]) return null; return s; },
  // a line set for a box maxW dots wide: { l } in the arcade font when it spells it all, else { u: 1, l }
  lines(str, maxW) {   // (the games ask every frame: kept per line, width and language)
    const mk = lang + '\u0001' + maxW + '\u0001' + str; let r = memo.get(mk);
    if (!r) { if (memo.size > 32) memo.clear(); r = TF._lines(str, maxW); memo.set(mk, r); }
    return r;
  },
  _lines(str, maxW) {
    const up = !HAS.includes(lang) && TF.g7(str);
    if (up) {
      const n = Math.max(4, Math.floor((maxW + 1) / 8)), l = []; let cur = '';
      for (const w of up.split(' ')) { const t = cur ? cur + ' ' + w : w; if (t.length > n && cur) { l.push(cur); cur = w; } else cur = t; }
      if (cur) l.push(cur);
      return { l };
    }
    // lines of even length: the narrowest box that still takes the same number of lines (no word left alone on the last)
    let s = TF.plain(str);
    // ja: the key letters and numbers full width, a kana's size and width (こあ2 2026-12-19「Aとか数字を2バイトもじにしてほしい」)
    if (lang === 'ja') s = s.replace(/[A-Za-z0-9]/g, c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0));
    let l = wrap(s, maxW);
    for (let w = maxW - 8; w >= maxW * 0.6; w -= 8) { const t = wrap(s, w); if (t.length > l.length) break; l = t; }
    return { u: 1, l };
  },
  w(line) { let w = 0; for (const t of toks(line)) w += t.w; return w; },
  // a line of 16-dot letters, its top at y; o: { a: 'l'|'c'|'r' }
  text(line, x, y, c, o) {
    const col = BB.PAL[c] || c, k = line + '\u0001' + col;
    let cv = cache.get(k);
    if (!cv) { if (cache.size > 48) cache.clear(); cv = paint(line, col); cache.set(k, cv); }
    const a = o && o.a, x0 = Math.round(a === 'c' ? x - cv.lw / 2 : a === 'r' ? x - cv.lw : x);
    BB.D.g.drawImage(cv, x0 - 1, Math.round(y) - 6);
    return cv.lw;
  },
};

/* ---- pieces of a line: { w, draw(g, x, y) } where y is the line's top ---- */
const ASC = ch => ch.charCodeAt(0) < 128 || !!BB.FONT[ch.toUpperCase()];
function toks(line) {
  const d = DATA[lang], grp = [], sp = d && d.sp ? d.sp : 8;
  const parts = d && d.w ? line.split(/( )/) : [...line];   // words for hi / ar, letters for the rest
  for (const p of parts) {
    if (p === '') continue;
    if (p === ' ') { grp.push([{ w: sp }]); continue; }
    if (d && d.w && d.w[p]) { grp.push([word(d, p)]); continue; }
    if (d && d.w) {   // a word not baked: in the arcade font if it spells it, else the device font
      // key letters, numbers, arrows: the file's letters at the script's height (not the 7×7 font: the same size as the words)
      const one = ch => d.g && d.g[ch] ? glyph(d.g[ch]) : BB.FONT[ch.toUpperCase()] ? asc(ch.toUpperCase()) : null;
      if (![...p].every(one)) { grp.push([dev(p)]); continue; }
      if (!d.rtl) { grp.push([...p].map(one)); continue; }
      // right to left: the marks round a Latin word go with the sentence's direction (the period of "Z." to the left)
      const m = p.match(/^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/);
      for (const ch of m[1]) grp.push([one(ch)]);
      if (m[2]) grp.push([...m[2]].map(one));
      for (const ch of m[3]) grp.push([one(ch)]);
      continue;
    }
    const g = d && d.g && d.g[p];
    grp.push([g ? glyph(g) : ASC(p) ? asc(p.toUpperCase()) : dev(p)]);
  }
  if (d && d.rtl) grp.reverse();   // right to left: the words' order turns round, the letters inside one ASCII word do not
  return [].concat(...grp);
}
const asc = ch => ({ w: 8, a: 1, draw(g, x, y) { const f = BB.FONT[ch]; if (!f) return; const n = f.length / 7, t = n === 10 ? -2 : 0; for (let r = 0; r < n; r++) for (let q = 0; q < 7; q++) if (f[r * 7 + q] === '#') g.fillRect(x + q, y + 4 + t + r, 1, 1); } });
function glyph(h) {
  const half = h.endsWith('|8'), hx = half ? h.slice(0, -2) : h;
  return { w: half ? 8 : 16, draw(g, x, y) { for (let r = 0; r < 16; r++) { const b = parseInt(hx.substr(r * 4, 4), 16); if (b) for (let q = 0; q < 16; q++) if (b & (0x8000 >> q)) g.fillRect(x + q, y + r, 1, 1); } } };
}
function word(d, p) {
  const [W, hx] = d.w[p].split(':'), w = +W, n = (w + 3) >> 2;
  return { w, draw(g, x, y) { for (let r = 0; r < d.h; r++) { const s = hx.substr(r * n, n); for (let q = 0; q < n; q++) { const b = parseInt(s[q], 16); if (b) for (let i = 0; i < 4; i++) if (b & (8 >> i)) g.fillRect(x + q * 4 + i, y + d.top + r, 1, 1); } } } };
}
// the device's own font, rendered once and cut to dots (alpha over half): what the file does not have
const DEV = new Map();
function dev(p) {
  let m = DEV.get(p);
  if (!m) {
    const big = CJK.test(p), fs = big ? 16 : 13, c = document.createElement('canvas'); c.width = p.length * fs * 2 + 8; c.height = 24;
    const g = c.getContext('2d'); g.font = fs + 'px sans-serif'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
    if (DATA[lang] && DATA[lang].rtl) g.direction = 'rtl';
    g.fillText(p, DATA[lang] && DATA[lang].rtl ? c.width - 4 : 4, big ? 18 : 17);
    const im = g.getImageData(0, 0, c.width, 24).data; let x0 = c.width, x1 = -1; const dots = [];
    for (let y = 0; y < 24; y++) for (let x = 0; x < c.width; x++) if (im[(y * c.width + x) * 4 + 3] > 127) { dots.push(x, y); if (x < x0) x0 = x; if (x > x1) x1 = x; }
    m = { w: x1 < 0 ? 8 : x1 - x0 + 1, dots, x0 }; DEV.set(p, m);
  }
  return { w: m.w + (CJK.test(p) ? 0 : 1), draw(g, x, y) { for (let i = 0; i < m.dots.length; i += 2) g.fillRect(x + m.dots[i] - m.x0, y + m.dots[i + 1] - 2, 1, 1); } };
}
function paint(line, col) {
  const T = toks(line), lw = T.reduce((s, t) => s + t.w, 0), c = document.createElement('canvas');
  c.width = lw + 3; c.height = 30; c.lw = lw;
  const g = c.getContext('2d');
  for (const [fill, dx] of [[BB.PAL['0'], 1], [col, 0]]) {
    g.fillStyle = fill; let x = 1 + dx;
    for (const t of T) { if (t.draw) t.draw(g, x, 6 + dx); x += t.w; }
  }
  return c;
}

/* ---- wrapping: at spaces where the language has them, else between letters (keeping an ASCII run together) ---- */
function units(s) {
  const d = DATA[lang], u = [];
  if (d && d.w || !CJK.test(s)) { const p = s.split(' '); p.forEach((w, i) => { if (w) u.push(w); if (i < p.length - 1) u.push(' '); }); return u; }
  let run = '';
  for (const ch of s) {
    if (ch.charCodeAt(0) < 128 && ch !== ' ') { run += ch; continue; }
    if (run) { u.push(run); run = ''; }
    u.push(ch);
  }
  if (run) u.push(run);
  return u;
}
function wrap(s, maxW) {
  const U = units(s), out = []; let cur = [], cw = 0;
  const wOf = t => TF.w(t), push = () => { while (cur.length && cur[cur.length - 1] === ' ') cur.pop(); if (cur.length) out.push(cur.join('')); cur = []; cw = 0; };
  for (let i = 0; i < U.length; i++) {
    const t = U[i]; if (t === ' ' && !cur.length) continue;
    const w = wOf(t);
    if (cw + w > maxW && cur.length) {
      // kinsoku: a closing mark stays on this line (hanging past the edge by one letter); an opening one goes down
      if (NOHEAD.includes(t[0]) && cw + w <= maxW + 16) { cur.push(t); cw += w; continue; }
      let carry = [];
      while (cur.length > 1 && NOTAIL.includes(cur[cur.length - 1])) carry.unshift(cur.pop());
      push(); cur = carry; cw = carry.reduce((a, b) => a + wOf(b), 0);
      if (t === ' ') continue;
    }
    if (w > maxW && t.length > 1 && !cur.length) {   // one word wider than the box: by letters
      for (const ch of t) { const cwid = wOf(ch); if (cw + cwid > maxW && cur.length) push(); cur.push(ch); cw += cwid; }
      continue;
    }
    cur.push(t); cw += w;
  }
  push();
  return out;
}

window.BB.TF = TF;
})();
