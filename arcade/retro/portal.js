/* BITBOX CONSOLE — the portal: a display rack of the console editions (こあ 2026-12-12「BITBOXコンソールのページをポー
   タル化。カセットとボックスを本物っぽくデザインして展示、プレー、DLできるスタイル。FC / NES・MD / GEN のタブ。将来
   検索・ソートも。カッコよく」, AES / MVS も).
   Everything is drawn from RETRO_SYSTEMS / RETRO_GAMES (games.js): each game is a boxed copy standing on the rack with its
   cartridge in front; picking one opens the showcase — the box in 3D (drag to turn it, the back has the screenshot and the
   blurb), the cartridge, the details, ▶ play and the ROM download.
   The package designs are this site's own (no console maker's marks): every console gets a BITBOX "series" trade dress
   (8-BIT / 16-BIT / 24-BIT bands, the BITBOX cube) and its own cartridge shell (fc / md / aes, drawn in SVG here).
   The shells follow the real cartridges' outlines and the packages the period's formats (こあ 2026-12-12「FC,GENとも
   ファミコン、メガドラのカセットと形状は同じに」「外箱も当時の感じを」「メガドラはこういう感じのカセット」＝日本の
   メガドライブのカセットの写真): FC / NES a printed card box (paper grain, a
   little faded, worn edges), MD / GEN a plastic case with the printed sleeve under clear film.
   Search + sort are always on the library's bar (since 2026-12-18; before, they waited for 8 titles).
   app.js calls RetroPortal.init(api) on the lobby and RetroPortal.render() when the language changes.            */
(function () {
'use strict';
const SYS = window.RETRO_SYSTEMS.filter((s) => !s.dev || /[?&]dev=1/.test(location.search)), GAMES = window.RETRO_GAMES.filter((g) => !g.dev || /[?&]dev=1/.test(location.search));
const SYSBY = Object.fromEntries(SYS.map((s) => [s.id, s]));
const KEY_W = 960, KEY_H = 1280;          // the size every front painting is drawn at (tools/retro-boxart.html)
// the library's tiles (lobby.css .rack): the narrowest a column may be, and the gap between them; every tile shows its
// package at one scale, so the consoles' boxes keep their true sizes against each other
const TILE_MIN = () => (window.innerWidth <= 600 ? 0 : 340), TILE_GAP = () => (window.innerWidth <= 600 ? 18 : 26);
// how far the cartridge hangs past the box's slot on a tile (lobby.css .slot .ct right), to centre and size the pair
const OVER = { neogeo: 0.3, pce: 0.06 };
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
let api = null;                           // { T, esc, lang(), titleOf, avail, checkRom }
const $ = (id) => document.getElementById(id);
const T = (k) => api.T(k);
const esc = (s) => api.esc(s);
const fmt = (k, o) => T(k).replace(/\{(\w+)\}/g, (m, n) => (n in o ? o[n] : m));
const st = { tab: LS.get('retro-tab', 'all'), q: '', sort: LS.get('retro-sort', '') };
if (st.tab !== 'all' && !SYSBY[st.tab]) st.tab = 'all';
let uid = 0;
// back from the player: point at the title that was played (set when ▶ is pressed; kept until the rack has settled)
let lastId = null;

/* ---------------- the catalogue: filter + sort (data only) ---------------- */
function titleOf(g) { return api.titleOf(g); }
function sortKey(g) { const l = api.lang(); return ((g.sortKey && g.sortKey[l]) || titleOf(g)).toLowerCase(); }
function haystack(g) {
  const S = SYSBY[g.sys];
  const EN = window.RETRO_I18N.en;
  return [...Object.values(g.title), ...Object.values(g.sortKey || {}), g.series, g.code, S.tab, T(g.sys + 'Sys'), EN[g.sys + 'Sys'], T('g_' + g.genre), EN['g_' + g.genre], ...(g.tags || [])].join(' ').toLowerCase();
}
function query() {
  const q = st.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let L = GAMES.filter((g) => SYSBY[g.sys] && (st.tab === 'all' || g.sys === st.tab) && q.every((w) => haystack(g).includes(w)));
  const sort = st.sort || (st.tab === 'all' ? 'sys' : 'new');
  const so = (g) => SYS.indexOf(SYSBY[g.sys]);
  // (by console: a series' versions together, the oldest series first, each in the consoles' order: こあ 2026-12-17
  // 「順番を揃えて欲しい」 = one shelf per game; consoles in RETRO_SYSTEMS order, FC・SFC・MD・PCE・AES)
  const first = {}; for (const g of GAMES) { const k = g.series || g.id, r = (g.released || '9') + ' ' + k; if (!first[k] || r < first[k]) first[k] = r; }
  const ser = (g) => first[g.series || g.id];
  const by = {
    new: (a, b) => (b.released || '').localeCompare(a.released || '') || sortKey(a).localeCompare(sortKey(b), api.lang()),
    title: (a, b) => sortKey(a).localeCompare(sortKey(b), api.lang()) || so(a) - so(b),
    sys: (a, b) => ser(a).localeCompare(ser(b)) || so(a) - so(b) || (b.released || '').localeCompare(a.released || '') || sortKey(a).localeCompare(sortKey(b), api.lang()),
  }[sort] || (() => 0);
  return L.sort(by);
}

/* ---------------- package: the box (6 faces, CSS 3D) ---------------- */
const logoOf = (g) => (api.lang() === 'ja' ? g.box.logo.ja : g.box.logo.en);
// BiTBOX in the logo's own letters with the pink dot (tools/bitbox-logo.py → images/bitbox-word[-ink].svg), so the packages'
// marks carry the same lettering as the logo: ink on the FC box's cream oval, cream on the MD box's dark band
const WORD = '<img class="bw" src="images/bitbox-word.svg?v=3" alt="BITBOX" draggable="false">';
const WORD_INK = '<img class="bw" src="images/bitbox-word-ink.svg?v=1" alt="BITBOX" draggable="false">';
const CUBE = '<svg class="cube" viewBox="0 0 24 26" aria-hidden="true"><path d="M12 1 22.4 7 12 13 1.6 7z" fill="#ffd23f"/><path d="M1.6 7 12 13v12L1.6 19z" fill="#ff3d6e"/><path d="M22.4 7 12 13v12l10.4-6z" fill="#22b8e8"/><path d="M12 4.6 14 5.8 12 7 10 5.8z" fill="#fff8dc"/></svg>';
function boxHTML(g, k, cls = '') {
  const S = SYSBY[g.sys], b = S.box, w = b.w * k, h = b.h * k, d = b.d * k, u = w / 100;
  if (b.form === 'card') return cardBoxHTML(g, S, w, h, d, u, cls);
  const t = esc(titleOf(g)), logo = logoOf(g), plat = esc(S.tab);
  const front = b.form === 'case' ? caseFront(g, S, t, logo) : b.form === 'sfc' ? sfcFront(g, t, logo) : b.form === 'hu' ? huFront(g, t, logo) : `<img class="ka" src="${g.box.key}" alt="" draggable="false" decoding="async">
    <div class="td-top"><span class="bitn">${S.bits}<small>-BIT</small></span><i class="st"></i><span class="sr">${CUBE}${WORD}<i>CONSOLE SERIES</i></span></div>
    <img class="lg" src="${logo}" alt="${t}" draggable="false" decoding="async">
    <div class="td-bot"><span class="pl">${g.players}P</span><span class="cd">${esc(g.code)}</span><span class="rc">ROM CARTRIDGE</span><span class="pf">${plat}</span></div><i class="tx"></i><i class="hg"></i><i class="gl"></i>`;
  // the back, as the period's 16- and 24-bit packages printed it (こあ 2026-12-13「メガドラやネオジオの裏箱も凝って欲しい」):
  // the series band, the logo and the pitch with the cast cut out beside them, a big screen shot with two more stacked
  // beside it, the numbered selling points, and the spec badges, barcode and small print at the foot
  const sh = (g.shots && g.shots.length ? g.shots : [g.box.key]), pick = (i) => sh[Math.min(i, sh.length - 1)];
  const pts = [1, 2, 3, 4].map((i) => { const k = 'p' + i + '_' + g.series, c = T(k); return c && c !== k ? `<li><b>${i}</b><span>${esc(c)}</span></li>` : ''; }).join('');
  const im = (src, c) => `<span class="${c}"><img src="${src}" alt="" draggable="false" loading="lazy"></span>`;
  const back = b.form === 'sfc' ? sfcBack(g, S, logo, sh) : `<div class="bk-in"><div class="bk-top">${CUBE}${WORD}<i>CONSOLE SERIES</i><span class="bk-tab">${plat}</span></div>
    <div class="bk-hd"><img class="bk-lg" src="${logo}" alt="" draggable="false" loading="lazy"><p class="bk-d" style="--fs:${pitchSize(T('d_' + g.series), 150)}">${esc(T('d_' + g.series))}</p></div>
    ${g.box.cast ? `<img class="bk-cast" src="${g.box.cast}" alt="" draggable="false" loading="lazy">` : ''}
    <div class="bk-sh">${im(pick(3), 'bk-big')}${im(pick(1), 'bk-sm a')}${im(pick(4), 'bk-sm b')}</div>
    <ol class="bk-pts">${pts}</ol>
    ${g.sys === 'neogeo' ? `<div class="bk-nt" style="--fs:${pitchSize(T('cn1') + T('cn2'), 90)}"><b>${esc(T('cnT'))}</b> ${esc(T('cn1'))} ${esc(T('cn2'))}</div>` : ''}
    <div class="bk-ft"><div class="bk-ic"><span><b>${g.players}</b><i>PLAYER</i></span><span><b>${g.mbit}</b><i>MEGA</i></span><span class="g">${esc(T('g_' + g.genre))}</span></div>
      <div class="bk-bar"><i></i><span>${esc(g.code)}</span></div></div>
    <span class="bk-co">${CUBE}BITBOX · © 2026 CALMDUST</span></div>`;
  // the spine (こあ 2026-12-13「16.24の帯のところはもっと工夫したデザインに」「ネオジオは側面のビットボックスアイコンのサイズがデカすぎる」):
  // a printed cap with a small cube and the series word, fine rules, the logo running down, the product number, and the
  // bit count as a badge (chrome on the 16-bit, gold on black on the 24-bit)
  const spine = `<span class="sp-c">${CUBE}<i>BITBOX</i></span><i class="sp-r"></i><span class="sp-l"><img src="${logo}" alt="" draggable="false" decoding="async"></span>
    <span class="sp-cd">${esc(g.code)}</span>${S.bits ? `<span class="sp-b"><b>${S.bits}</b><small>BIT</small></span>` : ''}`;
  return `<div class="bx s-${g.sys} ${cls}" style="--w:${w.toFixed(1)}px;--h:${h.toFixed(1)}px;--d:${d.toFixed(1)}px;--u:${u.toFixed(2)}px;--sc:${S.color};--bc:${g.box.band || S.color}">
    <div class="fc fr">${front}</div><div class="fc bk">${back}</div><div class="fc lf">${spine}</div>
    <div class="fc rt"><span>${esc(g.code)}</span></div><div class="fc tp"></div><div class="fc bt"></div></div>`;
}

// the Super Famicom's box as sold in Japan (こあ 2026-12-17 の写真: a slim portrait box, a solid colour band across the
// top with the console's wordmark on the left and its square badge on the right, the painting with the title over it,
// and a band at the foot: the copyright lines over the product number on the left, こあ 2026-12-17「左下側 (C) 2026
// Archetypes Inc. (C) 2026 CALMDUST という表記に」, the genre and the battery note on the right). The
// marks are ours (the BITBOX word and cube); no bit count (こあ「16bitの文字は不要です」).
function sfcFront(g, t, logo) {
  return `<div class="sf-hd"><span class="sf-wm">${WORD}<i>CONSOLE SERIES</i></span><span class="sf-bd">${CUBE}<i>BITBOX</i></span></div>
    <div class="sf-art"><img class="ka" src="${g.box.key}" alt="" draggable="false" decoding="async"><img class="lg" src="${logo}" alt="${t}" draggable="false" decoding="async"></div>
    <div class="sf-ft"><span class="sf-l"><i>© 2026 Archetypes Inc.</i><i>© 2026 CALMDUST</i><b>${esc(g.code)}</b></span><span class="sf-r"><b>${esc(T('g_' + g.genre))}</b><i>BATTERY BACKUP</i></span></div><i class="gl"></i>`;
}

// the back of the slim Super Famicom box (こあ 2026-12-19「SFC裏面パッケージを豪華にしてください」), laid out as the period's
// Japanese packages printed it for a tall box: the front's colour band with our series mark, the painting across the head
// with the title over it, the story in a framed panel, four screen shots each over its numbered selling point, then the
// cartridge notice in small print and, in the colour band at the foot, the spec badges, the copyright lines and the
// barcode sticker. The marks are ours (the BITBOX word and cube), never a maker's.
function sfcBack(g, S, logo, sh) {
  const pick = (i) => sh[Math.min(i, sh.length - 1)], d = T('d_' + g.series);
  const cells = [[0, 1], [1, 2], [2, 3], [4, 4]].map(([si, i]) => { const k = 'p' + i + '_' + g.series, c = T(k);
    return `<li><span class="sb-im"><img src="${pick(si)}" alt="" draggable="false" loading="lazy"><b>${i}</b></span><p>${c && c !== k ? esc(c) : ''}</p></li>`; }).join('');
  return `<div class="bk-in sbk"><div class="sb-hd"><span class="sb-wm">${CUBE}${WORD}<i>CONSOLE SERIES</i></span><span class="sb-tab">${esc(S.tab)}</span></div>
    <div class="sb-hero"><img class="ka" src="${g.box.key}" alt="" draggable="false" loading="lazy"><i class="sb-fd"></i><img class="sb-lg" src="${logo}" alt="" draggable="false" loading="lazy"></div>
    <div class="sb-st"><span class="sb-tg">STORY</span><p style="--fs:${pitchSize(d, 130)}">${esc(d)}</p></div>
    <ol class="sb-gr">${cells}</ol>
    <div class="sb-nt"><b>${esc(T('cnT'))}</b><p>${esc(T('cn1'))} ${esc(T('cn2'))}</p></div>
    <div class="sb-ft"><div class="sb-ic"><span><b>${g.players}</b><i>PLAYER</i></span><span><b>${g.mbit}</b><i>MEGA</i></span><span class="bu"><svg viewBox="0 0 20 12" aria-hidden="true"><rect x=".8" y="1.6" width="16" height="8.8" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="17.2" y="4.2" width="2" height="3.6" fill="currentColor"/><rect x="2.8" y="3.6" width="8" height="4.8" fill="currentColor"/></svg><i>BACKUP</i></span><span class="g">${esc(T('g_' + g.genre))}</span></div>
      <div class="sb-co"><i>© 2026 Archetypes Inc.</i><i>© 2026 CALMDUST</i></div>
      <div class="bk-bar"><i></i><span>${esc(g.code)}</span></div></div></div>`;
}

// the PC Engine card's case as sold in Japan, as in こあ's photo (2026-12-17「パッケージはCDケースと同じ」): a clear
// jewel case, a little wider than tall, the black hinge strip down the left, the printed insert under the lid all
// painting: the title over it, our mark at the top left, at the foot the copyright line on the left and the product
// number on the right. The marks are ours (the BITBOX word and cube), never a maker's.
function huFront(g, t, logo) {
  return `<i class="hu-hg"></i><div class="hu-in"><img class="ka" src="${g.box.key}" alt="" draggable="false" decoding="async"><i class="hu-sh"></i>
      <span class="hu-wm">${CUBE}${WORD}<i>CARD CONSOLE SERIES</i></span>
      <img class="lg" src="${logo}" alt="${t}" draggable="false" decoding="async">
      <span class="hu-ft"><i>© 2026 Archetypes Inc. · © 2026 CALMDUST</i><b>${esc(g.code)}</b></span></div><i class="gl"></i>`;
}

// the 24-bit hard case (こあ 2026-12-12 の参考写真): a tall black clamshell, the sleeve under its clear front — the painting
// (box.sleeve) to the edges, an info strip down the left (the MEGA count, a screen shot, the series line), the maker's mark
// top right and the round console badge at the foot of the strip, the title across the bottom. The marks are ours.
function caseFront(g, S, t, logo) {
  const shot = (g.shots && g.shots[0]) || g.box.key, id = 'cs' + (++uid);
  const en = (window.RETRO_I18N.en || {})['d_' + g.series] || '';
  // the strip printed as finely as the cart label's band (こあ 2026-12-13「横の帯：これはボックスも」): the blue print with
  // its line screen and a gold brocade, a double gold rule down the edge, the MEGA count and the player count, the tilted
  // screen shot, the English blurb in small type, the title set vertically, and the round console badge at the foot
  return `<div class="cs-sl"><img class="ka" src="${g.box.sleeve || g.box.key}" alt="" draggable="false" decoding="async">
    <div class="cs-st"><div class="cs-hd"><span class="cs-mg"><b>${g.mbit}</b><i>MEGA</i></span><span class="cs-pl"><b>${g.players}</b><i>PLAYER</i></span></div>
      <span class="cs-sh"><img src="${shot}" alt="" draggable="false" loading="lazy"></span>
      <p class="cs-en">${esc(en)}</p>
      <span class="cs-vt">${t}</span>
      <svg class="cs-bd" viewBox="-11.6 -11.6 23.2 23.6" aria-hidden="true">${aesBadge(id, S.color, CUBE_IN)}</svg></div>
    <span class="cs-mk">${CUBE}<b>BITBOX</b></span>
    <img class="cs-lg" src="${logo}" alt="${t}" draggable="false" decoding="async"></div><i class="gl"></i>`;
}

// the 8-bit era's card box (こあ 2026-12-12「ファミコンカセットの典型的なテンプレ」: a landscape box; the front is a solid colour
// frame round the painting with the title in the band underneath and the maker's oval mark at the right; the back has the
// pitch, screen shots, the notice box and the barcode sticker; the long sides carry the title and the product number).
// The marks are ours (the BITBOX oval), never a maker's.
// the pitch on the 8-bit back shares its column with the cast: a long one (German, Russian…) is set smaller so the
// header never runs into the screen shots. Width is weighed with wide (CJK) letters counting double.
const wlen = (t) => { let n = 0; for (const c of t) n += c.charCodeAt(0) > 0x2e80 ? 2 : 1; return n; };
function pitchSize(t, ref = 190) { return Math.max(0.7, Math.min(1, Math.sqrt(ref / wlen(t)))).toFixed(3); }
// the notice box grows upwards from its foot, so a long translation is set smaller to keep clear of the captions
function noticeSize(t) { return Math.max(1.3, 1.62 * Math.min(1, Math.sqrt(190 / wlen(t)))).toFixed(2); }
function cardBoxHTML(g, S, w, h, d, u, cls) {
  const t = esc(titleOf(g)), logo = logoOf(g), bc = g.box.color || S.color;
  const lum = ((n) => (0.2126 * (n >> 16) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255)(parseInt(bc.slice(1), 16)), lt = lum > 0.6 ? ' lt' : '';   // a white board (こあ 2026-12-12「白箱でもいいかも」) takes dark ink
  const mark = `<span class="cb-mk">${CUBE}${WORD_INK}</span>`;
  const front = `<div class="cb-art"><img src="${g.box.wide}" alt="" draggable="false" decoding="async"></div>
    <div class="cb-band"><img class="cb-ttl" src="${logo}" alt="${t}" draggable="false" decoding="async">${mark}</div><i class="tx"></i><i class="gl"></i>`;
  // the back as the period printed it (こあ 2026-12-13「殺風景なのでイラストを配置したりして豪華に」): the logo and the pitch,
  // the cast cut out over the corner, a row of numbered screen shots with the selling points, then the notice and the barcode
  const shots = (g.shots && g.shots.length ? g.shots : [g.box.wide]).slice(0, 4);
  const pts = shots.map((src, i) => { const c = T('p' + (i + 1) + '_' + g.series); return `<figure class="cb-pt"><div class="cb-sh"><img src="${src}" alt="" draggable="false" loading="lazy"><b>${i + 1}</b></div>${c && c !== 'p' + (i + 1) + '_' + g.series ? `<figcaption>${esc(c)}</figcaption>` : ''}</figure>`; }).join('');
  const back = `<div class="cb-bk"><div class="cb-hd"><img class="cb-bl" src="${logo}" alt="" draggable="false" loading="lazy">
    <p class="cb-d" style="--fs:${(1.95 * pitchSize(T('d_' + g.series))).toFixed(2)}">${esc(T('d_' + g.series))}</p>
    <div class="cb-nt"><span>${g.players}P</span><span>${g.mbit} Mbit</span><span>${esc(T('g_' + g.genre))}</span></div></div>
    ${g.box.cast ? `<img class="cb-cast" src="${g.box.cast}" alt="" draggable="false" loading="lazy">` : ''}
    <div class="cb-pts">${pts}</div>
    <div class="cb-cn" style="--fs:${noticeSize(T('cn1') + T('cn2'))}"><b>${esc(T('cnT'))}</b><p>${esc(T('cn1'))}</p><p>${esc(T('cn2'))}</p></div>
    <div class="cb-bar"><i></i><span>${esc(g.code)}</span></div><span class="cb-co">${CUBE}BITBOX · © 2026 CALMDUST</span><i class="tx"></i></div>`;
  const side = `<span class="cb-sc">${esc(g.code)}</span><img src="${logo}" alt="" draggable="false" decoding="async"><span class="cb-sb">${S.bits}-BIT</span><i class="tx"></i>`;
  const end = `<span class="cb-ec">${CUBE}</span><i class="tx"></i>`;
  return `<div class="bx cbx${lt} s-${g.sys} ${cls}" style="--w:${w.toFixed(1)}px;--h:${h.toFixed(1)}px;--d:${d.toFixed(1)}px;--u:${u.toFixed(2)}px;--sc:${S.color};--bc:${bc}">
    <div class="fc fr">${front}</div><div class="fc bk">${back}</div><div class="fc lf">${end}</div>
    <div class="fc rt">${end}</div><div class="fc tp">${side}</div><div class="fc bt">${side}</div></div>`;
}

/* ---------------- cartridges (SVG): three shells, the label printed from the box art ---------------- */
// the part of the front painting the label shows: a band of the label's shape around g.box.y
function art(g, x, y, w, h) {
  const vh = Math.min(KEY_H, KEY_W * h / w), vy = Math.max(0, Math.min(KEY_H - vh, g.box.y * KEY_H - vh / 2)), vw = vh * w / h, vx = (KEY_W - vw) / 2;
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}" preserveAspectRatio="xMidYMid slice"><image href="${g.box.key}" width="${KEY_W}" height="${KEY_H}"/></svg>`;
}
// the 8-bit label is wide and its upper half carries the logo, so it prints from the landscape painting (box.wide, 1600 × 870)
// instead: zoomed in, the hero (box.hero, the painting's fraction) set low in the label, under the logo
// (こあ 2026-12-12「カセットが耳しか出てない」).
const WIDE_W = 1600, WIDE_H = 870;
function artWide(g, x, y, w, h) {
  if (!g.box.wide) return art(g, x, y, w, h);
  const [fx, fy] = g.box.hero || [0.5, 0.5], vh = WIDE_H * 0.7, vw = vh * w / h;
  const vx = Math.max(0, Math.min(WIDE_W - vw, fx * WIDE_W - vw / 2)), vy = Math.max(0, Math.min(WIDE_H - vh, fy * WIDE_H - vh * 0.48));
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}" preserveAspectRatio="xMidYMid slice"><image href="${g.box.wide}" width="${WIDE_W}" height="${WIDE_H}"/></svg>`;
}
const ridges = (x0, x1, y0, n, gap, dark, lite) => Array.from({ length: n }, (_, i) => `<path d="M${x0} ${y0 + i * gap}H${x1}" stroke="${dark}" stroke-width="1.6"/><path d="M${x0} ${y0 + i * gap + 1.3}H${x1}" stroke="${lite}" stroke-width=".8"/>`).join('');
function cartSVG(g) {
  const S = SYSBY[g.sys], id = 'c' + (++uid), col = g.cart.color, ink = g.cart.ink, logo = logoOf(g), t = esc(titleOf(g));
  const shade = `<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
    <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".42" stop-color="#000" stop-opacity="0"/></linearGradient>`;
  if (S.cart === 'fc') {
    // the 8-bit shell traced from こあ's straight-on photo (2026-12-12「形状が違うのでもっと精査」「独創性は不要」):
    // 761 × 489 px → 200 × 128.5. A body with slightly rounded top corners and a bevelled rim on all four sides (mitred
    // at the corners; 6.3 left, 7.9 top, 6.6 right, 3.9 at the foot), a fine step line inside the rim, the label sticker
    // over most of the face (15.5–184.8 × 14.2–96.2), and the narrower connector tab (14.7–186.1) below the body (112.5).
    // The tab is flush with the front: one flat face down to the foot, no step at 112.5 (こあ 2026-12-14「実際のファミコン
    // カセットは一つの面になってます」「横のすぼみじゃ無くて、正面側の立体感のことです」); the rim bevels run round the whole outline.
    const L = { x: 15.5, y: 14.2, w: 169.3, h: 82 };
    const B = 112.5, H = 128.5, bl = 6.3, bt = 7.9, br = 6.6, bb = 3.9;
    const body = `M5 0H195Q200 0 200 5V${B - 1}Q200 ${B} 199 ${B}H186.1V${H - 1}Q186.1 ${H} 185.1 ${H}H15.7Q14.7 ${H} 14.7 ${H - 1}V${B}H1Q0 ${B} 0 ${B - 1}V5Q0 0 5 0Z`;
    const bevel = (pts, op, c = '#000') => `<path d="M${pts}Z" fill="${c}" fill-opacity="${op}"/>`;
    return `<svg class="cart k-fc" viewBox="0 0 200 ${H}" role="img" aria-label="${t}"><defs>${shade}<clipPath id="${id}l"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="2"/></clipPath><clipPath id="${id}b"><path d="${body}"/></clipPath></defs>
      <path d="${body}" fill="${col}"/>
      <g clip-path="url(#${id}b)">
        ${bevel(`0 0H200L${200 - br} ${bt}H${bl}`, .1)}${bevel(`0 0L${bl} ${bt}V${B - bb}L0 ${B}`, .17)}${bevel(`200 0V${B}L${200 - br} ${B - bb}V${bt}`, .06)}
        ${bevel(`0 ${B}L${bl} ${B - bb}H14.7V${B}`, .26)}${bevel(`200 ${B}L${200 - br} ${B - bb}H186.1V${B}`, .26)}
        ${bevel(`14.7 ${B}H${14.7 + bl * .6}V${H - bb}L14.7 ${H}`, .17)}${bevel(`186.1 ${B}H${186.1 - br * .6}V${H - bb}L186.1 ${H}`, .06)}${bevel(`14.7 ${H}L${14.7 + bl * .6} ${H - bb}H${186.1 - br * .6}L186.1 ${H}`, .26)}
        <path d="M2 .6H198" stroke="#fff" stroke-opacity=".45" stroke-width=".9"/>
        <path d="M${bl} ${B - bb}V${bt}H${200 - br}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".7"/>
        <rect x="${bl + 2.4}" y="${bt + 2.1}" width="${200 - bl - br - 4.8}" height="${B - bb - bt - 3.9}" rx="1.2" fill="none" stroke="#000" stroke-opacity=".14" stroke-width=".8"/>
        <rect x="${bl + 3}" y="${bt + 2.7}" width="${200 - bl - br - 6}" height="${B - bb - bt - 5.1}" rx="1" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".6"/>
      </g>
      <path d="${body}" fill="url(#${id}s)" opacity=".55"/>
      <rect x="${L.x + .5}" y="${L.y + .8}" width="${L.w}" height="${L.h}" rx="2" fill="#000" fill-opacity=".16"/>
      <g clip-path="url(#${id}l)"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="#fff"/>${artWide(g, L.x, L.y, L.w, L.h)}<rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="url(#${id}t)"/>
        <image href="${logo}" x="46" y="${L.y + 1.5}" width="108" height="41.2"/>
        <rect x="${L.x}" y="${L.y + L.h - 9.6}" width="${L.w}" height="9.6" fill="#f4ecd9"/>
        ${[7.4, 4.8, 2.2].map((dy, i) => { const c = L.x + L.w / 2, y = L.y + L.h - dy, a = 6 + i * 2, b = 25 - i; return `<path d="M${L.x + a} ${y}H${c - b}M${c + b} ${y}H${L.x + L.w - a}" stroke="${ink}" stroke-opacity=".55" stroke-width=".9"/>`; }).join('')}
        <g transform="translate(${L.x + L.w / 2 - 15.4} ${L.y + L.h - 8.2}) scale(.27)">${CUBE_IN}</g><image href="images/bitbox-word-ink.svg?v=1" x="${L.x + L.w / 2 - 8}" y="${L.y + L.h - 7.6}" width="24.3" height="6.28"/>
        <rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="#fff8e6" fill-opacity=".06"/></g>
      <rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="2" fill="none" stroke="#000" stroke-opacity=".2" stroke-width=".7"/></svg>`;
  }
  if (S.cart === 'md') {
    // the 16-bit shell as sold in Japan, traced from こあ's photo (250 × 161 px → 200 × 128.8): a black body a little wider than tall, the
    // label wrapping over the top edge and covering most of the face, a plain black band at the foot, and the ribbed grips
    // standing out on both sides, each split by the lock notch. No maker marks.
    const L = { x: 25, y: 0, w: 150, h: 112.8 };   // traced: 24.8–173.6 × 0–112.8 (wraps over the top edge)
    const grip = (x0, x1, out) => {   // out: the side the ribs face (-1 left, 1 right)
      const rx = out < 0 ? x0 : x1, r = 6;
      const seg = (y0, y1) => out < 0
        ? `M${x1} ${y0}H${x0 + r}Q${x0} ${y0} ${x0} ${y0 + r}V${y1 - r}Q${x0} ${y1} ${x0 + r} ${y1}H${x1}Z`
        : `M${x0} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}H${x0}Z`;
      const ribs = (y0, y1) => { let d = ''; for (let y = y0 + 7; y < y1 - 6; y += 2.6) d += `M${rx} ${y.toFixed(1)}h${-out * 3.4}`; return `<path d="${d}" stroke="#000" stroke-opacity=".75" stroke-width="1.1"/>`; };
      // traced from the photo: the grips run 1.6–116.8 (rounded ends); the left one is cut by the lock notch (71.2–80)
      const parts = out < 0 ? [[1.6, 71.2], [80, 116.8]] : [[1.6, 116.8]];
      return parts.map(([a, b]) => `<path d="${seg(a, b)}" fill="#1b1b20"/>${ribs(a, b)}<path d="M${out < 0 ? x1 - 2.6 : x0 + 2.6} ${a + 2}V${b - 2}" stroke="#fff" stroke-opacity=".12" stroke-width="2.2"/>`).join('');
    };
    return `<svg class="cart k-md" viewBox="0 0 200 129" role="img" aria-label="${t}"><defs>${shade}<clipPath id="${id}l"><path d="M${L.x} 0H${L.x + L.w}V${L.h - 4}Q${L.x + L.w} ${L.h} ${L.x + L.w - 4} ${L.h}H${L.x + 4}Q${L.x} ${L.h} ${L.x} ${L.h - 4}Z"/></clipPath>
      <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fd0ff"/><stop offset=".5" stop-color="${S.color}"/><stop offset="1" stop-color="#173c8a"/></linearGradient>
      <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".48" stop-color="#d6e6ff"/><stop offset=".52" stop-color="#4a8cff"/><stop offset="1" stop-color="#d9ecff"/></linearGradient></defs>
      ${grip(0, 14, -1)}${grip(186, 200, 1)}
      <rect x="13.2" y="0" width="173.6" height="128.8" rx="2.4" fill="${col}"/><rect x="13.2" y="0" width="173.6" height="128.8" rx="2.4" fill="url(#${id}s)"/>
      <path d="M14.6 127.8H185.4" stroke="#000" stroke-opacity=".5" stroke-width="1"/>
      <g clip-path="url(#${id}l)"><rect x="${L.x}" y="0" width="${L.w}" height="${L.h}" fill="#000"/>${art(g, L.x, 0, L.w, L.h - 15)}<rect x="${L.x}" y="0" width="${L.w}" height="${L.h - 15}" fill="url(#${id}t)"/>
        <image href="${logo}" x="${L.x + 15}" y="4" width="${L.w - 30}" height="${((L.w - 30) * 420 / 1100).toFixed(1)}"/>
        <rect x="${L.x}" y="${L.h - 15}" width="${L.w}" height="15" fill="#0b0b10"/><rect x="${L.x}" y="${L.h - 15}" width="${L.w}" height="2.4" fill="url(#${id}c)"/>
        <g transform="translate(${L.x + L.w / 2 - 15} ${L.h - 10.6}) scale(.27)">${CUBE.replace('<svg class="cube" viewBox="0 0 24 26" aria-hidden="true">', '').replace('</svg>', '')}</g><image href="images/bitbox-word.svg?v=3" x="${L.x + L.w / 2 - 7.6}" y="${L.h - 10.04}" width="24.3" height="6.28"/>
        <text x="${L.x + L.w - 5}" y="${L.h - 4.6}" text-anchor="end" class="lb" fill="#9aa">${esc(g.code)}</text></g>
      <path d="M${L.x} ${L.h - 4}Q${L.x} ${L.h} ${L.x + 4} ${L.h}H${L.x + L.w - 4}Q${L.x + L.w} ${L.h} ${L.x + L.w} ${L.h - 4}" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width=".8"/>
      <path d="M14 1H186" stroke="#fff" stroke-opacity=".25" stroke-width=".8"/></svg>`;
  }
  if (S.cart === 'hu') {
    // the PC Engine's card as in こあ's photos (2026-12-17「Huカードはこんなデザインです」): a thin white card, upright
    // (54 × 85 → 128 × 200), round-cornered; the top half black with the gold contacts along its upper edge, the printed
    // half below: our mark at the top left, the title, the painting, a line of small print, and at the foot the ribbed
    // tab the fingers pull it out by. The marks are ours (the BITBOX cube and word), never a maker's.
    const W = 128, H = 200, L = { x: 12, y: 112, w: 104, h: 62 };
    const body = `M8 0H${W - 8}Q${W} 0 ${W} 8V${H - 8}Q${W} ${H} ${W - 8} ${H}H8Q0 ${H} 0 ${H - 8}V8Q0 0 8 0Z`;
    const pins = Array.from({ length: 34 }, (_, i) => `<rect x="${12.6 + i * 3.06}" y="7.4" width="1.7" height="11" fill="url(#${id}p)"/>`).join('');
    const tab = Array.from({ length: 4 }, (_, i) => { const y = 186 + i * 2.6; return `<path d="M${50 + i * .4} ${y}H${78 - i * .4}" stroke="#000" stroke-opacity=".16" stroke-width="1"/><path d="M${50 + i * .4} ${y + .9}H${78 - i * .4}" stroke="#fff" stroke-width=".6"/>`; }).join('');
    return `<svg class="cart k-hu" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t}"><defs>${shade}<clipPath id="${id}l"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}"/></clipPath>
      <linearGradient id="${id}p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6a1e"/><stop offset=".5" stop-color="#f3d27a"/><stop offset="1" stop-color="#9c7a26"/></linearGradient>
      <linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1c20"/><stop offset="1" stop-color="#0c0c0f"/></linearGradient></defs>
      <path d="${body}" fill="${col}"/>
      <path d="M8 4H${W - 8}Q${W - 6} 4 ${W - 6} 6V${86}Q${W - 6} ${94} ${W - 14} ${94}H14Q6 94 6 86V6Q6 4 8 4Z" fill="url(#${id}k)"/>
      <rect x="9" y="5.6" width="${W - 18}" height="14.6" fill="#2a2414"/>${pins}<rect x="${W / 2 - .6}" y="6" width="1.2" height="13" fill="#0c0c0f"/>
      <path d="M8 20.6H${W - 8}" stroke="#000" stroke-opacity=".6" stroke-width=".8"/>
      <g transform="translate(12 99) scale(.36)">${CUBE_IN}</g><image href="images/bitbox-word-ink.svg?v=1" x="22.4" y="100.4" width="26" height="6.7"/>
      <text x="${W - 12}" y="106.4" text-anchor="end" class="lb" fill="${ink}">${esc(g.code)}</text>
      <g clip-path="url(#${id}l)"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="#000"/>${art(g, L.x, L.y, L.w, L.h)}<rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="url(#${id}t)"/>
        <image href="${logo}" x="${L.x + 8}" y="${L.y + 2}" width="${L.w - 16}" height="${((L.w - 16) * 420 / 1100).toFixed(1)}"/></g>
      <rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width=".5"/>
      <text x="${L.x}" y="181" class="lb b" fill="${ink}">CALMDUST</text><text x="${L.x + L.w}" y="181" text-anchor="end" class="lb" fill="#2a2a33">CARD</text>
      ${tab}
      <path d="${body}" fill="url(#${id}s)" opacity=".35"/>
      <path d="M8 .8H${W - 8}" stroke="#fff" stroke-opacity=".8" stroke-width=".8"/><path d="${body}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width=".8"/></svg>`;
  }
  if (S.cart === 'sfc') {
    // the Super Famicom shell as sold in Japan, traced from こあ's photos (2026-12-17「スーファミのカートリッジ（表裏）と箱
    // はこんな感じです」, 2026-12-19「スーファミのカセットのデザインは左右対称です」 with five carts laid flat; shape and build
    // only, no maker marks): a light grey body 200 × 150, a little wider than tall, and mirror-symmetric about its middle —
    // two seams running top to bottom (32 and 168) that part the side bands from the middle, the label sunk into the upper
    // half and centred (20–180 × 9–80), five edge slots cut into each band beside it, the lower middle panel with the long
    // ridged finger grip in three equal parts centred under the label, and the two screws low in the bands
    const W = 200, H = 150, L = { x: 20, y: 9, w: 160, h: 71 }, s1 = 32, s2 = W - 32, gy = 89, gh = 13, gx0 = 44, gx1 = W - 44;
    const body = `M4 0H${W - 4}Q${W} 0 ${W} 4V${H - 5}Q${W} ${H} ${W - 5} ${H}H5Q0 ${H} 0 ${H - 5}V4Q0 0 4 0Z`;
    // the slots cut into an edge: dark grooves, lit on their lower lip
    const slots = (x0, x1, y0, n, gap) => Array.from({ length: n }, (_, i) => { const y = y0 + i * gap;
      return `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="2.4" rx="1.2" fill="#000" fill-opacity=".34"/><path d="M${x0 + 1} ${y + 3}H${x1 - 1}" stroke="#fff" stroke-opacity=".55" stroke-width=".6"/>`; }).join('');
    const seam = (x, y0, y1) => `<path d="M${x} ${y0}V${y1}" stroke="#000" stroke-opacity=".3" stroke-width=".9"/><path d="M${x + .9} ${y0}V${y1}" stroke="#fff" stroke-opacity=".5" stroke-width=".6"/>`;
    const gripR = Array.from({ length: 5 }, (_, i) => { const y = gy + 2.6 + i * 2.2; return `<path d="M${gx0 + 6} ${y}H${gx1 - 6}" stroke="#000" stroke-opacity=".22" stroke-width=".8"/><path d="M${gx0 + 6} ${y + .8}H${gx1 - 6}" stroke="#fff" stroke-opacity=".28" stroke-width=".5"/>`; }).join('');
    const third = (gx1 - gx0) / 3, screw = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#000" fill-opacity=".22"/><circle cx="${x}" cy="${y}" r="1.7" fill="#d8d6de"/><circle cx="${x}" cy="${y}" r="1.7" fill="url(#${id}m)"/><path d="M${x - 1} ${y}H${x + 1}M${x} ${y - 1}V${y + 1}" stroke="#444" stroke-width=".5"/>`;
    return `<svg class="cart k-sfc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t}"><defs>${shade}<radialGradient id="${id}m" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#6a6874"/></radialGradient><clipPath id="${id}l"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="5"/></clipPath><clipPath id="${id}b"><path d="${body}"/></clipPath></defs>
      <path d="${body}" fill="${col}"/>
      <g clip-path="url(#${id}b)">
        <rect x="${s1}" y="${L.y + L.h + 3}" width="${s2 - s1}" height="${H}" fill="#000" fill-opacity=".05"/>
        <path d="M${s1} ${L.y + L.h + 3.4}H${s2}" stroke="#000" stroke-opacity=".16" stroke-width=".9"/><path d="M${s1} ${L.y + L.h + 4.4}H${s2}" stroke="#fff" stroke-opacity=".4" stroke-width=".6"/>
        ${seam(s1, 0, L.y - 2)}${seam(s2, 0, L.y - 2)}${seam(s1, L.y + L.h + 2, H)}${seam(s2, L.y + L.h + 2, H)}
        <path d="M0 2.4H${W}" stroke="#fff" stroke-opacity=".4" stroke-width=".7"/><path d="M${s1 + 1} 1.4H${s2}" stroke="#000" stroke-opacity=".12" stroke-width="1"/>
        ${slots(-1, 6.5, 12, 5, 6)}${slots(W - 6.5, W + 1, 12, 5, 6)}
        <rect x="${gx0}" y="${gy}" width="${gx1 - gx0}" height="${gh}" rx="${gh / 2}" fill="#000" fill-opacity=".2"/>
        <rect x="${gx0 + 1.4}" y="${gy + 1.4}" width="${gx1 - gx0 - 2.8}" height="${gh - 2.4}" rx="${(gh - 2.4) / 2}" fill="#000" fill-opacity=".08"/>
        ${gripR}
        <rect x="${gx0 + third}" y="${gy + 1.6}" width="${third}" height="${gh - 3}" fill="#fff" fill-opacity=".07"/>
        <path d="M${gx0 + third} ${gy + 1.8}V${gy + gh - 1.6}M${gx0 + 2 * third} ${gy + 1.8}V${gy + gh - 1.6}" stroke="#000" stroke-opacity=".18" stroke-width=".7"/>
        <path d="M${gx0 + gh / 2} ${gy + gh + .5}H${gx1 - gh / 2}" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/>
        ${screw(10, 140)}${screw(W - 10, 140)}
        <path d="M0 ${H - .8}H${W}" stroke="#000" stroke-opacity=".25" stroke-width="1.6"/>
        <rect x="${L.x - 2.4}" y="${L.y - 2.4}" width="${L.w + 4.8}" height="${L.h + 4.8}" rx="7" fill="#000" fill-opacity=".12"/>
        <path d="M${L.x - 2} ${L.y + L.h + 2.4}H${L.x + L.w + 2}" stroke="#fff" stroke-opacity=".55" stroke-width=".8"/>
      </g>
      <path d="${body}" fill="url(#${id}s)" opacity=".45"/>
      <g clip-path="url(#${id}l)"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="#000"/>${art(g, L.x, L.y, L.w, L.h - 11)}<rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h - 11}" fill="url(#${id}t)"/>
        <image href="${logo}" x="${L.x + 30}" y="${L.y + 2}" width="${L.w - 60}" height="${((L.w - 60) * 420 / 1100).toFixed(1)}"/>
        <rect x="${L.x}" y="${L.y + L.h - 11}" width="${L.w}" height="11" fill="#f2eff8"/><rect x="${L.x}" y="${L.y + L.h - 11}" width="${L.w}" height="1.4" fill="${ink}"/>
        <g transform="translate(${L.x + 5} ${L.y + L.h - 8.6}) scale(.27)">${CUBE_IN}</g><image href="images/bitbox-word-ink.svg?v=1" x="${L.x + 13}" y="${L.y + L.h - 8}" width="24.3" height="6.28"/>
        <text x="${L.x + L.w - 5}" y="${L.y + L.h - 3}" text-anchor="end" class="lb" fill="#6a6478">${esc(g.code)}</text></g>
      <rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="5" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".8"/></svg>`;
  }
  // aes: the 24-bit shell traced from こあ's straight-on photos (2026-12-12「ネオジオのカセットと箱はこんな感じ」; the camera's
  // keystone taken out): a broad black body 200 × 138, its top edge stepping up 4 at sloped shoulders to the raised plate
  // the label sits on (50–150), the label (51–149 × 1.5–53) split into a maker band on the left third and the painting,
  // and the ribbed grip across the foot (108–142) in three panels between raised bars. The maker band is ours: BITBOX,
  // the cube in a gold ring, 24-BIT (never a real maker's logo).
  const B = 'M3 4H36L50 0H150L164 4H197Q200 4 200 7V139Q200 142 197 142H3Q0 142 0 139V7Q0 4 3 4Z';
  const L = { x: 51, y: 1.5, w: 98, h: 51.5 }, mb = 32, ax = L.x + mb, aw = L.w - mb;
  const grooves = Array.from({ length: 9 }, (_, n) => { const y = 110.6 + n * 3.5; return `<path d="M0 ${y}H200" stroke="#000" stroke-opacity=".75" stroke-width="1.4"/><path d="M0 ${y + 1.25}H200" stroke="#fff" stroke-opacity=".15" stroke-width=".7"/>`; }).join('');
  const bars = [26, 100, 175].map((x) => `<rect x="${x - 1.4}" y="108" width="2.8" height="34" fill="${col}"/><rect x="${x - 1.4}" y="108" width=".7" height="34" fill="#fff" fill-opacity=".18"/><rect x="${x + .7}" y="108" width=".7" height="34" fill="#000" fill-opacity=".6"/>`).join('');
  const cube = CUBE.replace('<svg class="cube" viewBox="0 0 24 26" aria-hidden="true">', '').replace('</svg>', '');
  return `<svg class="cart k-aes" viewBox="0 0 200 142" role="img" aria-label="${t}"><defs>${shade}
      <clipPath id="${id}l"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="1.4"/></clipPath><clipPath id="${id}b"><path d="${B}"/></clipPath>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".09"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
      <radialGradient id="${id}r"><stop offset=".72" stop-color="#0c0a10"/><stop offset=".78" stop-color="#ffe9a8"/><stop offset=".88" stop-color="#e8b84a"/><stop offset="1" stop-color="#8a5e14"/></radialGradient></defs>
    <path d="${B}" fill="${col}"/><path d="${B}" fill="url(#${id}g)"/>
    <g clip-path="url(#${id}b)"><path d="M0 108H200" stroke="#000" stroke-opacity=".6" stroke-width="1.2"/><path d="M0 106.8H200" stroke="#fff" stroke-opacity=".08" stroke-width=".8"/>${grooves}${bars}
      <path d="M36 4L50 0H150L164 4" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".8"/><path d="M3 4.4H36M164 4.4H197" stroke="#fff" stroke-opacity=".12" stroke-width=".7"/></g>
    <path d="${B}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width=".8"/><path d="M1 139V7Q1 5 3 5" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width=".8"/>
    <g clip-path="url(#${id}l)">${aesBand(g, S, id, L.x, L.y, mb, L.h, cube)}
      ${art(g, ax, L.y, aw, L.h)}<rect x="${ax}" y="${L.y}" width="${aw}" height="${L.h}" fill="url(#${id}t)" opacity=".5"/>
      <rect x="${ax}" y="${L.y + L.h * .55}" width="${aw}" height="${L.h * .45}" fill="url(#${id}f)"/>
      <image href="${logo}" x="${ax + 5}" y="${L.y + L.h - (aw - 10) / 2.62 - 1}" width="${aw - 10}" height="${(aw - 10) / 2.62}"/></g>
    <rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="1.4" fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".5"/></svg>`.replace('</defs>', `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></linearGradient></defs>`);
}

// the maker band on the left of the 24-bit label, printed as finely as the period's (こあ 2026-12-12「横の帯部分はもっと
// 作り込んで」): a deep blue print with a fine line screen and a gold rule down its edge; the BITBOX mark at the head, the logo's own
// letters as they are (no chrome, こあ2 2026-12-19「カセットのBiTBOXロゴ、グラデとかを入れずにオリジナルのデザインのままに」); the round console badge (black enamel in a double gold ring, the cube, CONSOLE · 24-BIT set round the ring); a
// cream plate with the series line; the product number and the MEGA count at the foot. All ours, never a real maker's.
function aesBand(g, S, id, x, y, w, h, cube) {
  const cx = x + w / 2, cy = y + 24.4, gold = S.color;
  const screen = Array.from({ length: 40 }, (_, n) => `<path d="M${x - 50 + n * 2.2} ${y + h}L${x + n * 2.2} ${y}" stroke="#fff" stroke-opacity=".035" stroke-width=".5"/>`).join('');
  const T = (tx, ty, size, fill, txt, extra = '') => `<text x="${tx}" y="${ty}" text-anchor="middle" class="lb" fill="${fill}" style="font:900 ${size}px 'Arial Black','Helvetica Neue',Arial,sans-serif;letter-spacing:.25px${extra}">${txt}</text>`;
  return `<defs><linearGradient id="${id}bb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f3fb0"/><stop offset=".55" stop-color="#14287c"/><stop offset="1" stop-color="#0b1648"/></linearGradient>
      <linearGradient id="${id}ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".48" stop-color="#e9eef8"/><stop offset=".52" stop-color="#9fb2d6"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
      <linearGradient id="${id}gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c4"/><stop offset=".5" stop-color="${gold}"/><stop offset="1" stop-color="#8a5e14"/></linearGradient></defs>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}bb)"/>${screen}
    <rect x="${x + w - 1.1}" y="${y}" width="1.1" height="${h}" fill="url(#${id}gd)"/><rect x="${x + w - 1.6}" y="${y}" width=".3" height="${h}" fill="#000" fill-opacity=".35"/>
    <g transform="translate(${x + 2.6} ${y + 2.2}) scale(.24)">${cube}</g><image href="images/bitbox-word.svg?v=3" x="${x + 9.6}" y="${y + 3.1}" width="${(4.5 * 3.87).toFixed(2)}" height="4.5"/>
    <path d="M${x + 2.4} ${y + 10.2}H${x + w - 3.4}" stroke="url(#${id}gd)" stroke-width=".55"/>
    <g transform="translate(${cx} ${cy})">${aesBadge(id, gold, cube)}</g>
    <rect x="${x + 2.4}" y="${y + 37.6}" width="${w - 5.8}" height="5.4" rx=".5" fill="#fff8e6"/><rect x="${x + 2.4}" y="${y + 37.6}" width="${w - 5.8}" height="5.4" rx=".5" fill="none" stroke="#0a1440" stroke-width=".3"/>
    ${T(x + w / 2 - .5, y + 41.3, 2.5, '#0a1440', 'MEGA ROM', ';letter-spacing:.05px;font-size:2.25px')}
    <path d="M${x + 2.4} ${y + 45.4}H${x + w - 3.4}" stroke="#fff" stroke-opacity=".25" stroke-width=".3"/>
    <text x="${x + 2.6}" y="${y + 49.2}" class="lb" fill="#dfe6ff" style="font:700 2.3px 'Helvetica Neue',Arial,sans-serif;letter-spacing:.3px">${esc(g.code)}</text>
    <rect x="${x + w - 11.4}" y="${y + 46.3}" width="7.6" height="3.8" rx=".6" fill="url(#${id}gd)"/>${T(x + w - 7.6, y + 49.15, 2.3, '#1a1206', g.mbit + 'M', ';letter-spacing:.1px')}`;
}

// the round console badge of the 24-bit series, centred on 0 0 (radius 11.2 with its shadow): black enamel in a double
// gold ring, the cube, CONSOLE / MEGA · ROM set round the ring (no bit count on a cartridge: こあ 2026-12-13「8bit表記はいらない、カセットに」). Shared by the cart label's band and the case's strip.
function aesBadge(id, gold, cube) {
  const r = 10.6, arc = (rr, a0, a1, sweep) => { const p = (a) => `${(rr * Math.cos(a)).toFixed(2)} ${(rr * Math.sin(a)).toFixed(2)}`; return `M${p(a0)}A${rr} ${rr} 0 0 ${sweep} ${p(a1)}`; };
  const ring = (txt, path) => `<text class="lb" fill="${gold}" style="font:900 2.05px 'Arial Black',Arial,sans-serif;letter-spacing:.35px"><textPath href="#${id}${path}" startOffset="50%" text-anchor="middle">${txt}</textPath></text>`;
  return `<defs><linearGradient id="${id}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c4"/><stop offset=".5" stop-color="${gold}"/><stop offset="1" stop-color="#8a5e14"/></linearGradient>
      <radialGradient id="${id}en" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#2a2733"/><stop offset="1" stop-color="#050408"/></radialGradient>
      <path id="${id}ab" d="${arc(r - 2.6, Math.PI * 0.92, Math.PI * 0.08, 0)}"/><path id="${id}at" d="${arc(r - 2.6, Math.PI * 1.1, Math.PI * 1.9, 1)}"/></defs>
    <circle cy=".5" r="${r + .6}" fill="#000" fill-opacity=".45"/>
    <circle r="${r}" fill="url(#${id}bg)"/><circle r="${r - .9}" fill="#0b0a10"/><circle r="${r - 1.3}" fill="none" stroke="url(#${id}bg)" stroke-width=".35"/>
    <circle r="${r - 4.6}" fill="url(#${id}en)" stroke="url(#${id}bg)" stroke-width=".45"/>${ring('CONSOLE', 'at')}${ring('MEGA · ROM', 'ab')}
    <circle cx="${-r + 2.6}" r=".35" fill="${gold}"/><circle cx="${r - 2.6}" r=".35" fill="${gold}"/>
    <g transform="translate(-4.3 -4.9) scale(.36)">${cube}</g>
    <path d="M-5.2 -6.4Q-3 -8.2 .6 -8.1" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".5" stroke-linecap="round"/>`;
}
const CUBE_IN = CUBE.replace('<svg class="cube" viewBox="0 0 24 26" aria-hidden="true">', '').replace('</svg>', '');

/* ---------------- the library (こあ2 2026-12-18「AC版の一覧と同じレベルの、ロゴのカラーテーマを継承したしっかりしたUIに変更して、
   カセット・ボックスはより大きくみられるように。ドット絵的な文字は廃して、ポータルとして完成度が高いサイトに」) ----------------
   A grid of white tiles with the logo's ink rim, as BITBOX ARCADE's game list (bitbox/js/library.js): on each, the package
   stands big in a little photo studio in its console's colour (the box turned to show its spine, the cartridge leant in
   front), then the console chip, the title, the facts and ▶ play / details. The hero above carries the logo, the lead,
   the counts and a fan of one cartridge per console. */
let cols = 1;
function metrics(inner) {   // columns and px per box unit: the widest package pair fills its tile, the same scale on every tile
  const min = TILE_MIN(), gap = TILE_GAP();
  cols = min ? Math.max(1, Math.floor((inner + gap) / (min + gap))) : 1;
  const colW = (inner - gap * (cols - 1)) / cols;
  const shown = SYS.filter((S) => GAMES.some((g) => g.sys === S.id)), L = shown.length ? shown : SYS;
  const gw = Math.max(...L.map((S) => (S.box.w + 26) * (1 + (OVER[S.id] || 0.12)))), gh = Math.max(...L.map((S) => S.box.h));
  const k = Math.min((colW - (cols > 1 ? 44 : 34)) / gw, cols > 1 ? 1.9 : 1.75, (window.innerHeight * 0.62) / gh);
  return { k, gh };
}
const PLAY_SVG = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>';
function newest() { return GAMES.reduce((m, g) => ((g.released || '') > m ? g.released : m), ''); }
function slotHTML(g, k, gh) {
  // the package is the button that opens the showcase; ▶ play sits beside the details button (こあ 2026-12-12「あそぶボタンはこの画面にも直接」)
  const S = SYSBY[g.sys], ok = api.avail[g.rom], isNew = g.released && g.released === newest();
  const play = S.emu ? `<a class="rbtn go sp" href="?g=${g.id}" data-play="${g.id}" aria-disabled="${ok === false}">${PLAY_SVG}${esc(T('play'))}</a>` : '';
  const facts = [T('g_' + g.genre), fmt('players', { n: g.players }), g.mbit + ' Mbit'].map(esc).join('<i>·</i>');
  return `<article class="slot s-${g.sys}" data-id="${g.id}" style="--sc:${S.color};--sw:${((S.box.w + 26) * k).toFixed(0)}px;--ov:${OVER[S.id] || 0.12};--sh:${((cols > 1 ? gh : S.box.h + (S.id === 'neogeo' ? 6 : 0)) * k).toFixed(0)}px">
    <button class="pk" aria-label="${esc(titleOf(g))} — ${esc(S.tab)}"><span class="studio"><i class="sweep"></i>${isNew ? '<b class="nw">NEW</b>' : ''}</span><span class="pkg"><span class="turn">${boxHTML(g, k)}</span><span class="ct">${cartSVG(g)}</span><span class="pool"></span></span></button>
    <div class="cap"><div class="ctop"><span class="chip">${esc(S.tab)}</span>${S.bits ? `<span class="bits">${S.bits}-BIT</span>` : ''}${g.pre ? '<span class="pre">PRE-ALPHA</span>' : ''}<span class="cd">${esc(g.code)}</span></div>
      <h3 class="nm">${esc(titleOf(g))}</h3><p class="facts">${facts}</p>${ok === false ? `<p class="soon">${esc(T('notReady'))}</p>` : ''}
      <div class="acts">${play}<button class="rbtn more" data-more="${g.id}">${esc(T('details'))}</button></div></div></article>`;
}
function renderHero() {
  const nSys = new Set(GAMES.map((g) => g.sys)).size;
  $('rstats').innerHTML = `<span class="st t">${esc(fmt('titles', { n: GAMES.length }))}</span><span class="st s">${esc(fmt('systems', { n: nSys }))}</span>`;
  // a fan of cartridges, one for each console on the shelves, in the consoles' order; the titles are mixed so one series
  // doesn't run on (こあ2 2026-12-19「ぺったんが3本続いてるので、MVSのはトレインにしましょう」): each console takes, of its
  // titles, the series used least so far, and one that isn't its left neighbour's when it can
  const used = {}, one = [];
  for (const S of SYS) {
    const mine = GAMES.filter((g) => g.sys === S.id); if (!mine.length) continue;
    const prev = one.length ? one[one.length - 1].series : null;
    const g = mine.slice().sort((x, y) => (used[x.series] || 0) - (used[y.series] || 0) || (x.series === prev) - (y.series === prev))[0];
    used[g.series] = (used[g.series] || 0) + 1; one.push(g);
  }
  // fanned out like a hand of cards: the middle ones a little higher, each tipped away from the centre
  $('rfan').innerHTML = one.map((g, i) => {
    const t = one.length > 1 ? i / (one.length - 1) : 0.5, c = 1 - Math.abs(2 * t - 1), tf = `rotate(${((t - 0.5) * 26).toFixed(1)}deg)`;
    return `<button class="fc-c s-${g.sys}" data-go="${g.id}" tabindex="-1" style="left:${(1 + t * 57).toFixed(1)}%;bottom:${(6 + c * 24).toFixed(1)}%;z-index:${i + 1};--tf:${tf};transform:${tf}">${cartSVG(g)}</button>`;
  }).join('');
}
function renderTabs() {
  const n = (id) => GAMES.filter((g) => id === 'all' || g.sys === id).length;
  const tabs = [{ id: 'all', tab: T('all'), color: '#1d140c' }, ...SYS];
  $('rtabs').innerHTML = tabs.map((s) => `<button role="tab" class="rt-b${st.tab === s.id ? ' on' : ''}" data-tab="${s.id}" aria-selected="${st.tab === s.id}" style="--sc:${s.color}">
    ${s.id !== 'all' ? '<i class="led"></i>' : ''}<span class="tl">${esc(s.tab)}</span><b>${n(s.id)}</b></button>`).join('');
}
function renderTools() {
  // search and sort are always on hand (a portal; before 2026-12-18 they waited for 8 titles)
  const el = $('rtools'), s = st.sort || (st.tab === 'all' ? 'sys' : 'new');
  el.innerHTML = `<label class="rs"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input id="rq" type="search" value="${esc(st.q)}" placeholder="${esc(T('searchPh'))}" aria-label="${esc(T('search'))}"></label>
    <div class="ro" id="rso"><button type="button" class="ro-b" id="rsort" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(T('sort'))}"><svg viewBox="0 0 24 24"><path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/></svg><span>${esc(T('s_' + s))}</span><svg class="cv" viewBox="0 0 24 24"><path d="m6 9.5 6 6 6-6"/></svg></button>
      <ul class="ro-m" id="rsortM" role="listbox" aria-label="${esc(T('sort'))}" hidden>${SORTS.map((v) => `<li role="option" data-v="${v}" aria-selected="${v === s}" tabindex="-1"><i class="ro-i"></i><span>${esc(T('s_' + v))}</span><svg class="ck" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></li>`).join('')}</ul></div>`;
  $('rq').addEventListener('input', (e) => { st.q = e.target.value; renderRack(); });
  sortMenu();
}
// the sort order: the site's own menu, not the browser's (こあ2 2026-12-19「ここもUI化してください」 on the native list),
// worked as a listbox — click or Enter / Space / ↓ opens it on the current order, ↑ ↓ Home End move, Enter / Space picks,
// Esc or a click outside closes it
const SORTS = ['new', 'title', 'sys'];
function sortMenu() {
  const box = $('rso'), b = $('rsort'), m = $('rsortM'), items = [...m.children];
  const cur = () => st.sort || (st.tab === 'all' ? 'sys' : 'new');
  const focusAt = (i) => { const it = items[(i + items.length) % items.length]; items.forEach((x) => x.classList.toggle('hi', x === it)); it.focus({ preventScroll: true }); };
  const away = (e) => { if (!box.contains(e.target)) close(false); };
  const open = () => { if (!m.hidden) return; m.hidden = false; box.classList.add('open'); b.setAttribute('aria-expanded', 'true'); focusAt(Math.max(0, SORTS.indexOf(cur()))); document.addEventListener('pointerdown', away, true); };
  const close = (back) => { if (m.hidden) return; m.hidden = true; box.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', away, true); if (back) b.focus({ preventScroll: true }); };
  const pick = (v) => { close(true); if (v === cur()) return; st.sort = v; LS.set('retro-sort', v); renderTools(); renderRack(); $('rsort').focus({ preventScroll: true }); };
  b.addEventListener('click', () => (m.hidden ? open() : close(true)));
  b.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
  items.forEach((it) => { it.addEventListener('click', () => pick(it.dataset.v)); it.addEventListener('pointermove', () => { if (document.activeElement !== it) focusAt(items.indexOf(it)); }); });
  m.addEventListener('keydown', (e) => {
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') focusAt(i + 1); else if (e.key === 'ArrowUp') focusAt(i - 1);
    else if (e.key === 'Home') focusAt(0); else if (e.key === 'End') focusAt(items.length - 1);
    else if (e.key === 'Enter' || e.key === ' ') { if (i >= 0) pick(items[i].dataset.v); }
    else if (e.key === 'Escape') { close(true); e.stopPropagation(); }
    else if (e.key === 'Tab') { close(false); return; }
    else return;
    e.preventDefault();
  });
}
function renderRack() {
  const L = query(), R = $('rack');
  R.className = 'rack t-' + st.tab;
  if (!L.length) {
    const S = SYSBY[st.tab], empty = S && !GAMES.some((g) => g.sys === S.id);
    R.innerHTML = `<div class="empty"><div class="ghost" style="--sc:${S ? S.color : '#ffd23f'}"><span>${esc(empty ? 'COMING SOON' : '—')}</span></div><p>${esc(empty ? T('soonShelf') : T('none'))}</p></div>`;
    return;
  }
  const inner = Math.min(R.clientWidth || window.innerWidth, 1320), { k, gh } = metrics(inner);
  R.style.setProperty('--cols', cols);
  R.innerHTML = L.map((g) => slotHTML(g, k, gh)).join('');
  if (lastId) { const b = R.querySelector(`.slot[data-id="${lastId}"]`); if (b) { b.classList.add('was'); requestAnimationFrame(() => { b.scrollIntoView({ block: 'center' }); b.querySelector('.pk').focus({ preventScroll: true }); }); } }
}
function render() {
  document.querySelectorAll('#lobby [data-t]').forEach((e) => { e.textContent = T(e.dataset.t); });
  renderHero(); renderTabs(); renderTools(); renderRack();
  if (cur) openDetail(cur, true);
}

/* ---------------- the showcase (detail) ---------------- */
let cur = null, ang = 24, drag = null, histOpen = false;
function detailHTML(g) {
  const S = SYSBY[g.sys], ok = api.avail[g.rom], k = window.innerWidth <= 860 ? Math.min((window.innerWidth - 130) / S.box.w, (window.innerHeight * 0.44 - 60) / S.box.h) : Math.min(S.box.w > S.box.h ? 3.1 : 2.4, (window.innerHeight - 250) / S.box.h, 540 / S.box.w);   // landscape boxes (FC) by width
  const others = GAMES.filter((o) => o.series === g.series && o.id !== g.id && SYSBY[o.sys]).sort((a, b) => SYS.indexOf(SYSBY[a.sys]) - SYS.indexOf(SYSBY[b.sys]));
  const DL = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>';
  const row = (l, v) => `<div><dt>${esc(l)}</dt><dd>${v}</dd></div>`;
  const rel = g.released ? new Date(g.released + 'T00:00:00').toLocaleDateString(api.lang(), { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
  return `<div class="rd-card s-${g.sys}" style="--sc:${S.color}" role="dialog" aria-modal="true" aria-labelledby="rdT">
    <button class="rd-x" id="rdX" aria-label="${esc(T('close'))}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <div class="rd-stage" id="rdStage"><i class="sweep"></i><div class="rd-spot"></div>
      <div class="rd-turn" id="rdTurn" style="--ry:${ang}deg">${boxHTML(g, k, 'big')}</div>
      <div class="rd-cart">${cartSVG(g)}</div>
      <div class="rd-flip"><button data-a="24" class="on">${esc(T('front'))}</button><button data-a="204">${esc(T('back2'))}</button></div>
      <p class="rd-hint">${esc(T(matchMedia('(pointer: coarse)').matches ? 'turnT' : 'turnM'))}</p></div>
    <div class="rd-info">
      <div class="rd-tags"><span class="rd-chip">${esc(S.tab)}</span>${S.bits ? `<span class="rd-bits">${S.bits}-BIT</span>` : ''}<span class="rd-gen">${esc(T('g_' + g.genre))}</span><span class="rd-cd">${esc(g.code)}</span></div>
      <h2 id="rdT">${esc(titleOf(g))}</h2>${g.pre ? `<p class="rd-pre"><b>PRE-ALPHA</b><span>${esc(T('preNote'))}</span></p>` : ''}
      <p class="rd-d">${esc(T('d_' + g.series))}</p>
      <div class="rd-acts">${S.emu ? `<a class="rbtn go" href="?g=${g.id}" aria-disabled="${ok === false}">${PLAY_SVG}${esc(T('play'))}</a>` : ''}
        <a class="rbtn" href="${g.rom}" download="${g.file}" data-zip="${g.id}" aria-disabled="${ok !== true}">${DL}<span class="zl">${esc(T('dl'))}</span></a></div>
      ${ok === false ? `<p class="rd-soon">${esc(T('notReady'))}</p>` : ''}
      <p class="rd-note">${esc(T('dlNote'))}</p>
      <dl class="rd-spec">${row(T('dSys'), esc(T(g.sys + 'Sys')))}${row(T('dGenre'), esc(T('g_' + g.genre)))}${row(T('dPlayers'), esc(fmt('players', { n: g.players })))}${row(T('dRel'), esc(rel))}${row(T('dRom'), esc(g.mbit + ' Mbit · ' + g.spec))}${row(T('dCode'), esc(g.code))}</dl>
      <div class="rd-more">${g.arcade ? `<a class="rl" href="${g.arcade}">${CUBE}<span>${esc(T('arcadeV'))}</span></a>` : ''}
        ${others.map((o) => `<button class="rl" data-go="${o.id}" style="--sc:${SYSBY[o.sys].color}"><i class="led"></i><span>${esc(fmt('otherV', { s: SYSBY[o.sys].tab }))}</span></button>`).join('')}</div>
    </div></div>`;
}
function setAng(a, anim) { ang = a; const t = $('rdTurn'); if (!t) return; t.classList.toggle('anim', !!anim); t.style.setProperty('--ry', a + 'deg');
  const f = ((a % 360) + 360) % 360, back = f > 90 && f < 270; document.querySelectorAll('.rd-flip button').forEach((b) => b.classList.toggle('on', (b.dataset.a === '204') === back)); }
function openDetail(id, refresh) {
  const g = GAMES.find((x) => x.id === id); if (!g) return;
  const D = $('rdet');
  if (!refresh) { ang = 24; if (!histOpen) { history.pushState({ retroBox: id }, '', '#' + id); histOpen = true; } else history.replaceState({ retroBox: id }, '', '#' + id); }
  cur = id; D.innerHTML = '<div class="rd-bg"></div>' + detailHTML(g); D.hidden = false;
  document.documentElement.classList.add('rd-on');
  requestAnimationFrame(() => D.classList.add('on'));
  $('rdX').addEventListener('click', closeDetail);
  D.querySelector('.rd-bg').addEventListener('click', closeDetail);
  D.querySelectorAll('.rd-flip button').forEach((b) => b.addEventListener('click', () => { const tgt = +b.dataset.a, base = Math.round((ang - tgt) / 360) * 360; setAng(tgt + base, true); }));
  D.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => openDetail(b.dataset.go)));
  D.querySelectorAll('a.rbtn.go').forEach((a) => a.addEventListener('click', () => { try { sessionStorage.setItem('retro-last', id); } catch (e) {} }));
  const stg = $('rdStage');
  stg.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { x: e.clientX, a: ang, id: e.pointerId }; stg.setPointerCapture(e.pointerId); stg.classList.add('drag'); });
  stg.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; setAng(drag.a + (e.clientX - drag.x) * 0.55); });
  const up = () => { if (!drag) return; drag = null; stg.classList.remove('drag'); };
  stg.addEventListener('pointerup', up); stg.addEventListener('pointercancel', up);
  centerGroup();
  if (!refresh) $('rdX').focus({ preventScroll: true });
}
// phones (こあ 2026-12-13「イラストが横にずれて見えるのでセンター寄せで」「月が中央に来る感じ」): the box's front face is put
// in the middle of the stage, so the painting's centre (the moon) is the middle of the screen, and the cart, which hangs
// off the box's right side, is pulled in until it stays inside the stage.
function centerGroup() {
  const stg = $('rdStage'); if (!stg) return; stg.style.setProperty('--gx', '0px'); stg.style.setProperty('--cx', '0px');
  if (window.innerWidth > 860) return;
  const fr = stg.querySelector('#rdTurn .bx .fr'), ct = stg.querySelector('.rd-cart'); if (!fr || !ct) return;
  const s = stg.getBoundingClientRect(), k = s.width / stg.offsetWidth || 1, b = fr.getBoundingClientRect();
  const gx = (s.left + s.width / 2) - (b.left + b.right) / 2;
  const cr = s.left + (ct.offsetLeft + ct.offsetWidth) * k + gx, over = Math.max(0, cr - (s.right - 10 * k));   // the cart's layout box (tilt and entry animation left out)
  stg.style.setProperty('--gx', (gx / k).toFixed(1) + 'px'); stg.style.setProperty('--cx', ((gx - over) / k).toFixed(1) + 'px');
}
function hideDetail() {
  const D = $('rdet'); if (!cur) return; const id = cur; cur = null;
  D.classList.remove('on'); document.documentElement.classList.remove('rd-on');
  setTimeout(() => { if (!cur) { D.hidden = true; D.innerHTML = ''; } }, 220);
  const b = document.querySelector(`.slot[data-id="${id}"] .pk`); if (b) b.focus({ preventScroll: true });
}
function closeDetail() {
  if (!cur) return;
  if (histOpen && history.state && history.state.retroBox) {
    const id = cur; history.back();
    // the back step may not arrive (some browsers drop it): close directly after a moment (claude/game-conventions-addendum.md 戻るボタン)
    setTimeout(() => { if (cur === id) { histOpen = false; history.replaceState(null, '', location.pathname + location.search); hideDetail(); } }, 650);
  } else { histOpen = false; hideDetail(); }
}
window.addEventListener('popstate', (e) => {
  if (e.state && e.state.retroBox) { histOpen = true; openDetail(e.state.retroBox, false); return; }
  histOpen = false; hideDetail();
});

/* ---------------- input ---------------- */
function bind() {
  $('rtabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; st.tab = b.dataset.tab; LS.set('retro-tab', st.tab); renderTabs(); renderTools(); renderRack(); });
  $('rtabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const L = [...$('rtabs').querySelectorAll('[data-tab]')], i = L.indexOf(document.activeElement); if (i < 0) return;
    const n = L[(i + (e.key === 'ArrowRight' ? 1 : -1) + L.length) % L.length]; n.focus(); n.click(); e.preventDefault();
  });
  $('rack').addEventListener('click', (e) => {
    const a = e.target.closest('[data-play]'); if (a) { try { sessionStorage.setItem('retro-last', a.dataset.play); } catch (er) {} return; }
    const m = e.target.closest('[data-more]'); if (m) { openDetail(m.dataset.more); return; }
    const b = e.target.closest('.pk'); if (b) openDetail(b.closest('.slot').dataset.id);
  });
  $('rfan').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) openDetail(b.dataset.go); });
  $('rack').addEventListener('keydown', (e) => {   // arrow keys walk the grid: along it left / right, up and down a column
    const p = e.target.closest('.pk'); if (!p) return;
    const L = [...$('rack').querySelectorAll('.slot .pk')], i = L.indexOf(p);
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]; if (!d) return;
    e.preventDefault(); const n = L[i + d]; if (n) n.focus();
  });
  window.addEventListener('keydown', (e) => {
    if (!cur) return;
    if (e.key === 'Escape') { closeDetail(); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (e.target.closest && e.target.closest('input,select')) return; setAng(ang + (e.key === 'ArrowLeft' ? -30 : 30), true); e.preventDefault(); }
  });
  let rz = 0, lastW = window.innerWidth;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (window.innerWidth === lastW) return; lastW = window.innerWidth; renderRack(); if (cur) openDetail(cur, true); }, 150); });
}

window.RetroPortal = {
  init(a) {
    api = a;
    try { lastId = sessionStorage.getItem('retro-last'); sessionStorage.removeItem('retro-last'); } catch (e) {}
    bind(); render();
    // a link to one title (…/arcade/retro/#pettantan-md) opens its showcase
    const h = decodeURIComponent(location.hash.slice(1));
    if (h && GAMES.some((g) => g.id === h)) { history.replaceState(null, '', location.pathname + location.search); openDetail(h); }
    Promise.all(GAMES.map(api.checkRom)).then(() => { renderRack(); lastId = null; if (cur) openDetail(cur, true); });
  },
  render() { if (api) render(); },
};
})();
