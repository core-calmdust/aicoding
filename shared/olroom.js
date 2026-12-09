/* =====================================================================
   OLRoom — a room's own settings in the 2D games' online dialogs (2026-12-09 ユーザー「部屋で対戦するときは種目や盤を選べるようにしたい
   （他のゲームで選択の自由度が低い場合は同じく対応）」). Rated games keep their fixed rules; a room's maker picks what the offline
   game lets you pick (go: the board size, the rule, komi, handicap, colours …).
   The settings travel as one short string, "id=value;…" (64 characters at most), on the room (rooms/<code>.o) and on its games
   (games/<gid>.o) — the published rules let a room / a game carry a short string of their own. Each game's online.js copies it
   from the room to the games it makes (join, rematch, a resumed room) and reads it back with OLRoom.parse.
   Use: const R = OLRoom.make({ key: '<game>-room-opts', spec: () => [{ id, label, items: [{ v, name, tag }], def }] });
        R.html() — the rows for the room pane · R.bind(root) — their clicks / changes · R.str() — the string to create the room with
        R.tag(o) — the settings as a short line (a room's row, the room card) · OLRoom.parse(o) → { id: value } | null
   An item's tag is how the line says it ('' says nothing: the default). A row with up to 4 items is a segmented switch (the
   dialog's .ol-tc look), with more a select.
   ===================================================================== */
(function () {
  'use strict';
  const RE = /^[a-z0-9_]+=[a-z0-9_.*-]+(;[a-z0-9_]+=[a-z0-9_.*-]+)*$/i;
  const ok = o => typeof o === 'string' && o.length <= 64 && RE.test(o);
  function parse(o) {
    if (!ok(o)) return null;
    const r = {}; for (const kv of o.split(';')) { const i = kv.indexOf('='); r[kv.slice(0, i)] = kv.slice(i + 1); }
    return r;
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CSS = `.ol-ro{display:flex;flex-direction:column;gap:7px;margin:2px 0 10px}
.ol-ro .ol-ror{display:grid;grid-template-columns:minmax(64px,auto) 1fr;align-items:center;gap:8px}
.ol-ro .ol-rol{font-size:12px;letter-spacing:.04em;opacity:.78;white-space:nowrap}
.ol-ro .ol-tc{margin:0}.ol-ro .ol-tc button{padding:6px 4px}
.ol-ro select{font:inherit;font-size:13.5px;width:100%;min-width:0;padding:7px 10px;border-radius:9px;border:1px solid var(--line,rgba(128,128,128,.45));background:var(--panel2,rgba(0,0,0,.18));color:inherit;cursor:pointer}
.ol-ro select option{color:#222;background:#fff}
html.atlas-skin:not(.atlas-2d) .ol-ro select{background:#fff;border:1.5px solid #ead9b6;border-radius:99px;color:#2b3044;font-weight:800;padding:7px 14px}
html.atlas-skin:not(.atlas-2d) .ol-ro .ol-rol{color:#8a8070;font-weight:900;opacity:1}
@media (max-width:420px){.ol-ro .ol-ror{grid-template-columns:1fr;gap:4px}}`;
  function css() { if (document.getElementById('olRoCss')) return; const s = document.createElement('style'); s.id = 'olRoCss'; s.textContent = CSS; document.head.appendChild(s); }
  function make(o) {
    const key = o.key;
    const spec = () => (o.spec() || []).filter(x => x && /^[a-z0-9_]+$/i.test(x.id) && Array.isArray(x.items) && x.items.length > 1);
    const has = (x, v) => x.items.some(i => String(i.v) === String(v));
    const def = x => (x.def != null && has(x, x.def) ? String(x.def) : String(x.items[0].v));
    function get() {
      let m = {}; try { m = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) {}
      const r = {}; for (const x of spec()) r[x.id] = has(x, m[x.id]) ? String(m[x.id]) : def(x); return r;
    }
    function set(id, v) { const m = get(); m[id] = String(v); try { localStorage.setItem(key, JSON.stringify(m)); } catch (e) {} if (o.onChange) o.onChange(m); }
    const str = () => { const m = get(); return spec().map(x => x.id + '=' + m[x.id]).join(';'); };
    function html() {
      css();
      const m = get();
      return '<div class="ol-ro">' + spec().map(x => {
        const cur = m[x.id];
        const ctl = x.items.length <= 4 && !x.select
          ? `<div class="ol-tc" role="radiogroup" aria-label="${esc(x.label)}">${x.items.map(i => `<button type="button" role="radio" data-ro="${esc(x.id)}" data-rov="${esc(i.v)}" class="${String(i.v) === cur ? 'sel' : ''}" aria-checked="${String(i.v) === cur}"><b>${esc(i.name)}</b></button>`).join('')}</div>`
          : `<select data-ro="${esc(x.id)}" aria-label="${esc(x.label)}">${x.items.map(i => `<option value="${esc(i.v)}"${String(i.v) === cur ? ' selected' : ''}>${esc(i.name)}</option>`).join('')}</select>`;
        return `<div class="ol-ror"><span class="ol-rol">${esc(x.label)}</span>${ctl}</div>`;
      }).join('') + '</div>';
    }
    function bind(root) {
      if (!root) return;
      root.querySelectorAll('.ol-ro button[data-ro]').forEach(b => b.onclick = e => {
        e.stopPropagation(); set(b.dataset.ro, b.dataset.rov);
        root.querySelectorAll(`.ol-ro button[data-ro="${b.dataset.ro}"]`).forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-checked', String(x === b)); });
      });
      root.querySelectorAll('.ol-ro select[data-ro]').forEach(s => s.onchange = () => set(s.dataset.ro, s.value));
    }
    function tag(os) {
      const m = parse(os); if (!m) return '';
      return spec().filter(x => m[x.id] != null).map(x => { const i = x.items.find(y => String(y.v) === m[x.id]); return !i ? '' : i.tag != null ? i.tag : i.name; }).filter(Boolean).join(' · ');
    }
    return { html, bind, str, tag, get };
  }
  window.OLRoom = { make, parse, ok };
})();
