/* BITBOX CONSOLE — the portal: a display rack of the console editions (こあ 2026-12-12「BITBOXコンソールのページをポー
   タル化。カセットとボックスを本物っぽくデザインして展示、プレー、DLできるスタイル。FC / NES・MD / GEN のタブ。将来
   検索・ソートも。カッコよく」, AES / MVS も).
   Everything is drawn from RETRO_SYSTEMS / RETRO_GAMES (games.js): each game is a boxed copy standing on the rack with its
   cartridge in front; picking one opens the showcase — the box in 3D (drag to turn it, the back has the screenshot and the
   blurb), the cartridge, the details, ▶ play and the ROM download.
   The package designs are this site's own (no console maker's marks): every console gets a BITBOX "series" trade dress
   (8-BIT / 16-BIT / 24-BIT bands, the BITBOX cube) and its own cartridge shell (fc / md / aes, drawn in SVG here).
   The shells follow the real cartridges' outlines and the packages the period's formats (こあ 2026-12-12「FC,GENとも
   ファミコン、メガドラのカセットと形状は同じに」「外箱も当時の感じを」): FC / NES a printed card box (paper grain, a
   little faded, worn edges), MD / GEN a plastic case with the printed sleeve under clear film.
   Search + sort are built in and show by themselves once the catalogue is big enough (TOOLS_MIN; ?tools=1 forces them).
   app.js calls RetroPortal.init(api) on the lobby and RetroPortal.render() when the language changes.            */
(function () {
'use strict';
const SYS = window.RETRO_SYSTEMS, GAMES = window.RETRO_GAMES.filter((g) => !g.dev || /[?&]dev=1/.test(location.search));
const SYSBY = Object.fromEntries(SYS.map((s) => [s.id, s]));
const KEY_W = 960, KEY_H = 1280;          // the size every front painting is drawn at (tools/retro-boxart.html)
const GAP = () => (window.innerWidth <= 560 ? 16 : 40);   // px between slots on a shelf (portal.css .row gap)
const TOOLS_MIN = 8;                      // search + sort appear when there are this many titles
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
let api = null;                           // { T, esc, lang(), titleOf, avail, checkRom }
const $ = (id) => document.getElementById(id);
const T = (k) => api.T(k);
const esc = (s) => api.esc(s);
const fmt = (k, o) => T(k).replace(/\{(\w+)\}/g, (m, n) => (n in o ? o[n] : m));
const params = new URLSearchParams(location.search);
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
  const by = {
    new: (a, b) => (b.released || '').localeCompare(a.released || '') || sortKey(a).localeCompare(sortKey(b), api.lang()),
    title: (a, b) => sortKey(a).localeCompare(sortKey(b), api.lang()) || so(a) - so(b),
    sys: (a, b) => so(a) - so(b) || (b.released || '').localeCompare(a.released || '') || sortKey(a).localeCompare(sortKey(b), api.lang()),
  }[sort] || (() => 0);
  return L.sort(by);
}

/* ---------------- package: the box (6 faces, CSS 3D) ---------------- */
const logoOf = (g) => (api.lang() === 'ja' ? g.box.logo.ja : g.box.logo.en);
const CUBE = '<svg class="cube" viewBox="0 0 24 26" aria-hidden="true"><path d="M12 1 22.4 7 12 13 1.6 7z" fill="#ffd23f"/><path d="M1.6 7 12 13v12L1.6 19z" fill="#ff3d6e"/><path d="M22.4 7 12 13v12l10.4-6z" fill="#22b8e8"/><path d="M12 4.6 14 5.8 12 7 10 5.8z" fill="#fff8dc"/></svg>';
function boxHTML(g, k, cls = '') {
  const S = SYSBY[g.sys], b = S.box, w = b.w * k, h = b.h * k, d = b.d * k, u = w / 100;
  const t = esc(titleOf(g)), logo = logoOf(g), plat = esc(S.tab);
  const front = `<img class="ka" src="${g.box.key}" alt="" draggable="false" decoding="async">
    <div class="td-top"><span class="bitn">${S.bits}<small>-BIT</small></span><i class="st"></i><span class="sr">${CUBE}<b>BITBOX</b><i>CONSOLE SERIES</i></span></div>
    <img class="lg" src="${logo}" alt="${t}" draggable="false" decoding="async">
    <div class="td-bot"><span class="pl">${g.players}P</span><span class="cd">${esc(g.code)}</span><span class="rc">ROM CARTRIDGE</span><span class="pf">${plat}</span></div><i class="tx"></i><i class="hg"></i><i class="gl"></i>`;
  const shot = (g.shots && g.shots[0]) || g.box.key;
  const back = `<div class="bk-in"><div class="bk-h"><span class="bitn">${S.bits}<small>-BIT</small></span><b>${t}</b></div>
    <div class="bk-shot"><img src="${shot}" alt="" draggable="false" loading="lazy"></div>
    <p class="bk-d">${esc(T('d_' + g.series))}</p>
    <div class="bk-f"><span>${g.players}P</span><span>${g.mbit} Mbit</span><span>${esc(T('g_' + g.genre))}</span></div>
    <div class="bk-bar"><i></i><span>${esc(g.code)}<br>© 2026 CALMDUST · BITBOX</span></div></div>`;
  const spine = `<span class="sp-c">${CUBE}</span><span class="sp-l"><img src="${logo}" alt="" draggable="false" decoding="async"></span><span class="sp-b">${S.bits}</span>`;
  return `<div class="bx s-${g.sys} ${cls}" style="--w:${w.toFixed(1)}px;--h:${h.toFixed(1)}px;--d:${d.toFixed(1)}px;--u:${u.toFixed(2)}px;--sc:${S.color}">
    <div class="fc fr">${front}</div><div class="fc bk">${back}</div><div class="fc lf">${spine}</div>
    <div class="fc rt"><span>${esc(g.code)}</span></div><div class="fc tp"></div><div class="fc bt"></div></div>`;
}

/* ---------------- cartridges (SVG): three shells, the label printed from the box art ---------------- */
// the part of the front painting the label shows: a band of the label's shape around g.box.y
function art(g, x, y, w, h) {
  const vh = Math.min(KEY_H, KEY_W * h / w), vy = Math.max(0, Math.min(KEY_H - vh, g.box.y * KEY_H - vh / 2)), vw = vh * w / h, vx = (KEY_W - vw) / 2;
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}" preserveAspectRatio="xMidYMid slice"><image href="${g.box.key}" width="${KEY_W}" height="${KEY_H}"/></svg>`;
}
const ridges = (x0, x1, y0, n, gap, dark, lite) => Array.from({ length: n }, (_, i) => `<path d="M${x0} ${y0 + i * gap}H${x1}" stroke="${dark}" stroke-width="1.6"/><path d="M${x0} ${y0 + i * gap + 1.3}H${x1}" stroke="${lite}" stroke-width=".8"/>`).join('');
function cartSVG(g) {
  const S = SYSBY[g.sys], id = 'c' + (++uid), col = g.cart.color, ink = g.cart.ink, logo = logoOf(g), t = esc(titleOf(g));
  const shade = `<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
    <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".42" stop-color="#000" stop-opacity="0"/></linearGradient>`;
  if (S.cart === 'fc') {
    // the 8-bit shell, front view, to the real proportions (≈ 108 × 71 mm): a wide body with chamfered top corners, the
    // narrower edge-connector tab below it, a raised frame and the label sticker over most of the face. No maker marks.
    const body = 'M8 0H192L200 8V112Q200 114.5 197.5 114.5H186.5V128Q186.5 131 183.5 131H16.5Q13.5 131 13.5 128V114.5H2.5Q0 114.5 0 112V8Z';
    const L = { x: 13.8, y: 12.4, w: 172.4, h: 86.4 };
    return `<svg class="cart k-fc" viewBox="0 0 200 131" role="img" aria-label="${t}"><defs>${shade}<clipPath id="${id}l"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="1.6"/></clipPath></defs>
      <path d="${body}" fill="${col}"/><path d="${body}" fill="url(#${id}s)"/>
      <path d="M8.6 1.2H191.4L198.8 8.6V112" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>
      <path d="M1.2 8.6V112.6" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1"/>
      <path d="M13.5 114.5H186.5" stroke="#000" stroke-opacity=".18" stroke-width="1"/><path d="M14.6 115.6H185.4" stroke="#fff" stroke-opacity=".3" stroke-width=".7"/>
      <path d="M13.5 114.5V128Q13.5 131 16.5 131H183.5Q186.5 131 186.5 128V114.5" fill="#000" fill-opacity=".07"/>
      <rect x="8.3" y="7.7" width="183.4" height="94.6" rx="3.4" fill="#000" fill-opacity=".13"/><rect x="8.9" y="8.3" width="182.2" height="93.4" rx="3" fill="${col}"/>
      <rect x="8.9" y="8.3" width="182.2" height="93.4" rx="3" fill="url(#${id}s)" opacity=".7"/>
      <g clip-path="url(#${id}l)"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="#fff"/>${art(g, L.x, L.y, L.w, L.h)}<rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="url(#${id}t)"/>
        <image href="${logo}" x="44" y="13.5" width="112" height="43"/>
        <rect x="${L.x}" y="89" width="${L.w}" height="9.8" fill="#f4ecd9"/><path d="M${L.x} 89H40L36 98.8H${L.x}Z" fill="${ink}"/>
        <path d="M44 91.2H${(L.x + L.w - 40).toFixed(1)}M46 93.9H${(L.x + L.w - 42).toFixed(1)}M48 96.6H${(L.x + L.w - 44).toFixed(1)}" stroke="${ink}" stroke-opacity=".55" stroke-width=".9"/>
        <text x="25.5" y="96.2" text-anchor="middle" class="lb b" fill="#fff">${S.bits}-BIT</text><text x="${(L.x + L.w - 3).toFixed(1)}" y="96.2" text-anchor="end" class="lb" fill="#3a3024">${esc(g.code)}</text>
        <rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="#fff8e6" fill-opacity=".06"/></g>
      <rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="1.6" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".8"/>
      <text x="100" y="109.6" text-anchor="middle" class="emb s" fill="#000" fill-opacity=".14">BITBOX</text></svg>`;
  }
  if (S.cart === 'md') {
    // the 16-bit shell, front view, to the real outline: straight sides rising into wide rounded shoulders, a moulded
    // panel at the top, the label below it, grip ribs on both sides, the lock notch in the left edge and the lip at the foot.
    const body = 'M4 150V138H8.5V129H4V72C4 30 28 6 66 6H134C172 6 196 30 196 72V150Q196 152 194 152H190.5L188.5 156H11.5L9.5 152H6Q4 152 4 150Z';
    const L = { x: 30, y: 58, w: 140, h: 88 };
    const grip = (x) => [0, 1, 2, 3].map((i) => `<rect x="${x}" y="${96 + i * 8}" width="15" height="3.6" rx="1.8" fill="#000" fill-opacity=".55"/><path d="M${x + 1.5} ${100.3 + i * 8}H${x + 13.5}" stroke="#fff" stroke-opacity=".13" stroke-width=".8"/>`).join('');
    return `<svg class="cart k-md" viewBox="0 0 200 156" role="img" aria-label="${t}"><defs>${shade}<clipPath id="${id}l"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="2.4"/></clipPath>
      <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fd0ff"/><stop offset=".5" stop-color="${S.color}"/><stop offset="1" stop-color="#173c8a"/></linearGradient>
      <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".48" stop-color="#d6e6ff"/><stop offset=".52" stop-color="#4a8cff"/><stop offset="1" stop-color="#d9ecff"/></linearGradient></defs>
      <path d="${body}" fill="${col}"/><path d="${body}" fill="url(#${id}s)"/>
      <path d="M5.4 70C5.4 31 29 7.4 66 7.4H134C171 7.4 194.6 31 194.6 70" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.2"/>
      <path d="M52 14H148Q156 14 158 22L163.4 45Q164.4 50 159.4 50H40.6Q35.6 50 36.6 45L42 22Q44 14 52 14Z" fill="#000" fill-opacity=".38"/>
      <path d="M38 49.2H162" stroke="#fff" stroke-opacity=".14" stroke-width="1"/>
      <text x="100" y="34" text-anchor="middle" class="emb" fill="#fff" fill-opacity=".16">BITBOX</text>
      <text x="100" y="44.5" text-anchor="middle" class="emb s" fill="#fff" fill-opacity=".12">16-BIT</text>
      <rect x="${L.x - 2.5}" y="${L.y - 2.5}" width="${L.w + 5}" height="${L.h + 5}" rx="4" fill="#000" fill-opacity=".45"/>
      <g clip-path="url(#${id}l)"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="#000"/>${art(g, L.x, L.y + 13, L.w, L.h - 13)}<rect x="${L.x}" y="${L.y + 13}" width="${L.w}" height="${L.h - 13}" fill="url(#${id}t)"/>
        <rect x="${L.x}" y="${L.y}" width="${L.w}" height="13" fill="#0b0b10"/><rect x="${L.x}" y="${L.y + 10.4}" width="${L.w}" height="2.6" fill="url(#${id}c)"/>
        <text x="${L.x + 6}" y="${L.y + 8.8}" class="lb b" fill="url(#${id}m)">${S.bits}-BIT</text><text x="${L.x + L.w - 5}" y="${L.y + 8}" text-anchor="end" class="lb" fill="#9aa">${esc(g.code)}</text>
        <image href="${logo}" x="${L.x + 14}" y="${L.y + 14}" width="${L.w - 28}" height="${((L.w - 28) * 420 / 1100).toFixed(1)}"/></g>
      ${grip(9)}${grip(176)}
      <path d="M11.5 152H188.5" stroke="#000" stroke-opacity=".5" stroke-width="1"/></svg>`;
  }
  // aes: the big long shell
  const body = 'M10 8H250Q256 8 256 14V146Q256 152 250 152H10Q4 152 4 146V14Q4 8 10 8Z';
  return `<svg class="cart k-aes" viewBox="0 0 260 160" role="img" aria-label="${t}"><defs>${shade}<clipPath id="${id}l"><rect x="22" y="18" width="216" height="98" rx="4"/></clipPath></defs>
    <path d="${body}" fill="${col}"/><path d="${body}" fill="url(#${id}s)"/>
    <g clip-path="url(#${id}l)"><rect x="22" y="18" width="216" height="98" fill="#000"/>${art(g, 22, 18, 216, 98)}<rect x="22" y="18" width="216" height="98" fill="url(#${id}t)"/>
      <rect x="22" y="18" width="216" height="4" fill="${S.color}"/><image href="${logo}" x="64" y="24" width="132" height="50"/></g>
    ${ridges(20, 240, 128, 4, 5, 'rgba(0,0,0,.5)', 'rgba(255,255,255,.1)')}</svg>`;
}

/* ---------------- the rack ---------------- */
function scale(inner) {   // px per box unit: the boxes keep their true relative sizes; phones get two to a shelf
  const W = window.innerWidth, maxW = Math.max(...SYS.map((s) => s.box.w)) + 26;
  if (W < 640) return Math.min(1, (inner / 2 - GAP() - 2) / maxW);
  return W < 1100 ? 1.25 : 1.5;
}
function slotHTML(g, k) {
  // the package is the button that opens the showcase; ▶ PLAY sits under the name (こあ 2026-12-12「あそぶボタンはこの画面にも直接」)
  const S = SYSBY[g.sys], ok = api.avail[g.rom];
  const play = S.emu ? `<a class="rbtn go sp" href="?g=${g.id}" data-play="${g.id}" aria-disabled="${ok === false}"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>${esc(T('play'))}</a>` : '';
  return `<div class="slot s-${g.sys}" data-id="${g.id}" style="--sc:${S.color};--sw:${((S.box.w + 26) * k).toFixed(0)}px">
    <button class="pk" aria-label="${esc(titleOf(g))} — ${esc(S.tab)}"><span class="pkg"><span class="turn">${boxHTML(g, k)}</span><span class="ct">${cartSVG(g)}</span><span class="pool"></span></span></button>
    <span class="cap"><span class="chip">${esc(S.tab)}</span><span class="nm">${esc(titleOf(g))}</span>${ok === false ? `<span class="soon">${esc(T('notReady'))}</span>` : ''}${play}</span></div>`;
}
function renderTabs() {
  const n = (id) => GAMES.filter((g) => id === 'all' || g.sys === id).length;
  const tabs = [{ id: 'all', tab: T('all'), color: '#cfc6ff' }, ...SYS];
  $('rtabs').innerHTML = tabs.map((s) => `<button role="tab" class="rt-b${st.tab === s.id ? ' on' : ''}" data-tab="${s.id}" aria-selected="${st.tab === s.id}" style="--sc:${s.color}">
    <i class="led"></i><span class="tl">${esc(s.tab)}</span>${s.id !== 'all' ? `<small>${s.bits}-BIT</small>` : ''}<b>${n(s.id)}</b></button>`).join('');
}
function renderTools() {
  const show = GAMES.length >= TOOLS_MIN || params.has('tools');
  const el = $('rtools'); el.hidden = !show; if (!show) return;
  const s = st.sort || (st.tab === 'all' ? 'sys' : 'new');
  el.innerHTML = `<label class="rs"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input id="rq" type="search" value="${esc(st.q)}" placeholder="${esc(T('searchPh'))}" aria-label="${esc(T('search'))}"></label>
    <label class="ro"><span>${esc(T('sort'))}</span><select id="rsort">${['new', 'title', 'sys'].map((v) => `<option value="${v}"${v === s ? ' selected' : ''}>${esc(T('s_' + v))}</option>`).join('')}</select></label>`;
  $('rq').addEventListener('input', (e) => { st.q = e.target.value; renderRack(); });
  $('rsort').addEventListener('change', (e) => { st.sort = e.target.value; LS.set('retro-sort', st.sort); renderRack(); });
}
let rows = [];
function renderRack() {
  const L = query(), R = $('rack');
  R.className = 'rack t-' + st.tab;
  R.style.setProperty('--rc', st.tab === 'all' ? '#8f7bff' : SYSBY[st.tab].color);
  if (!L.length) {
    const S = SYSBY[st.tab], empty = S && !GAMES.some((g) => g.sys === S.id);
    R.innerHTML = `<div class="shelf"><div class="row empty"><div class="ghost" style="--sc:${S ? S.color : '#8f7bff'}"><span>${esc(empty ? 'COMING SOON' : '—')}</span></div><p>${esc(empty ? T('soonShelf') : T('none'))}</p></div><div class="plank"></div></div>`;
    rows = []; return;
  }
  // rows of the rack: as many slots as fit the width, a plank under each row
  const inner = Math.min(R.clientWidth || window.innerWidth, 1260) - 8, k = scale(inner);
  const wOf = (g) => (SYSBY[g.sys].box.w + 26) * k + GAP();
  rows = []; let cur = [], used = 0;
  for (const g of L) { const w = wOf(g); if (cur.length && used + w > inner) { rows.push(cur); cur = []; used = 0; } cur.push(g); used += w; }
  if (cur.length) rows.push(cur);
  R.innerHTML = rows.map((r) => `<div class="shelf"><div class="row">${r.map((g) => slotHTML(g, k)).join('')}</div><div class="plank"></div></div>`).join('');
  if (lastId) { const b = R.querySelector(`.slot[data-id="${lastId}"]`); if (b) { b.classList.add('was'); requestAnimationFrame(() => { b.scrollIntoView({ block: 'center' }); b.querySelector('.pk').focus({ preventScroll: true }); }); } }
}
function render() {
  document.querySelectorAll('#lobby [data-t]').forEach((e) => { e.textContent = T(e.dataset.t); });
  renderTabs(); renderTools(); renderRack();
  if (cur) openDetail(cur, true);
}

/* ---------------- the showcase (detail) ---------------- */
let cur = null, ang = 24, drag = null, histOpen = false;
function detailHTML(g) {
  const S = SYSBY[g.sys], ok = api.avail[g.rom], k = window.innerWidth <= 860 ? Math.min((window.innerWidth - 130) / S.box.w, (window.innerHeight * 0.44 - 60) / S.box.h) : Math.min(2.1, (window.innerHeight - 240) / S.box.h);
  const others = GAMES.filter((o) => o.series === g.series && o.id !== g.id);
  const DL = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>';
  const row = (l, v) => `<div><dt>${esc(l)}</dt><dd>${v}</dd></div>`;
  const rel = g.released ? new Date(g.released + 'T00:00:00').toLocaleDateString(api.lang(), { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
  return `<div class="rd-card s-${g.sys}" style="--sc:${S.color}" role="dialog" aria-modal="true" aria-labelledby="rdT">
    <button class="rd-x" id="rdX" aria-label="${esc(T('close'))}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <div class="rd-stage" id="rdStage"><div class="rd-spot"></div>
      <div class="rd-turn" id="rdTurn" style="--ry:${ang}deg">${boxHTML(g, k, 'big')}</div>
      <div class="rd-cart">${cartSVG(g)}</div>
      <div class="rd-flip"><button data-a="24" class="on">${esc(T('front'))}</button><button data-a="204">${esc(T('back2'))}</button></div>
      <p class="rd-hint">${esc(T(matchMedia('(pointer: coarse)').matches ? 'turnT' : 'turnM'))}</p></div>
    <div class="rd-info">
      <div class="rd-chip"><i class="led"></i>${esc(S.tab)}<small>${S.bits}-BIT</small></div>
      <h2 id="rdT">${esc(titleOf(g))}</h2>
      <p class="rd-d">${esc(T('d_' + g.series))}</p>
      <div class="rd-acts">${S.emu ? `<a class="rbtn go" href="?g=${g.id}" aria-disabled="${ok === false}"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>${esc(T('play'))}</a>` : ''}
        <a class="rbtn" href="${g.rom}" download="${g.file}" aria-disabled="${ok !== true}">${DL}${esc(T('dl'))}</a></div>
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
  if (!refresh) $('rdX').focus({ preventScroll: true });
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
    const b = e.target.closest('.pk'); if (b) openDetail(b.closest('.slot').dataset.id);
  });
  $('rack').addEventListener('keydown', (e) => {   // arrow keys walk the rack
    const p = e.target.closest('.pk'); if (!p) return; const b = p.closest('.slot');
    const pos = rows.map((r) => r.map((g) => g.id)); let ri = pos.findIndex((r) => r.includes(b.dataset.id)), ci = pos[ri].indexOf(b.dataset.id);
    if (e.key === 'ArrowRight') ci++; else if (e.key === 'ArrowLeft') ci--; else if (e.key === 'ArrowDown') ri++; else if (e.key === 'ArrowUp') ri--; else return;
    e.preventDefault(); if (ri < 0 || ri >= pos.length) return;
    if (ci < 0 && ri > 0 && e.key === 'ArrowLeft') { ri--; ci = pos[ri].length - 1; } else if (ci >= pos[ri].length && e.key === 'ArrowRight' && ri < pos.length - 1) { ri++; ci = 0; }
    ci = Math.max(0, Math.min(pos[ri].length - 1, ci));
    const n = $('rack').querySelector(`.slot[data-id="${pos[ri][ci]}"] .pk`); if (n) n.focus();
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
