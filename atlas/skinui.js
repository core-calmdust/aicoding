/* atlas/skinui.js — the portal's own UI takes the worn skin's tone (2026-12-08 ユーザー：アイコン・ゲームカード・各ページの
   カラーがクリーム色のままなので、スキンに合わせて変わるようにしたい（ダメなら戻せるように）).
   The portal's cards, sheets, pills, chips and lines are painted in a cream / sand family (#fff6e2, #fffdf7, #efe3c8 …, warm
   shadows and the page dots). With a skin on, every such colour in the portal's style sheets is re-hued to the skin's tone:
   same lightness, the skin's hue, the cream's chroma scaled by how colourful the skin is (a white-marble skin gives near-white
   paper, the snowfield a pale blue, the card table a pale green). Accents (coral buttons, gold, the category colours), text,
   pictures and the 3D view are left alone.
   How: each cream colour in a declaration becomes var(--kuN, <the original colour>) in place (CSSOM, same rule, same order,
   same specificity — so the cascade is exactly the old one). --kuN is defined only while a skin is worn and the switch is on;
   otherwise the fallback is the original colour, byte for byte.
   To turn it off (back to the cream UI): set OFF below to true — or, for one browser, localStorage 'atlas-skinui' = '0'. */
(function () {
  'use strict';
  const OFF = false;
  let off = OFF; try { if (localStorage.getItem('atlas-skinui') === '0') off = true; } catch (e) {}
  const root = document.documentElement;
  if (off) { root.classList.add('skui-off'); window.AtlasSkinUI = { off: true }; return; }

  // sheets left as they are: the Historia book is its own parchment; the loading screen and fonts have nothing to re-hue
  const SKIP = /historia\.css|loading\.css|\/fonts\/|fonts\.googleapis/;
  // rules left as they are: the game equipment — boards, stones and pieces (2026-12-09 ユーザー：盤の色にスキンの色が反映されて見づらい。
  // 盤の色は変えない) — and the Cream sample in Dress-up (always the real cream). Museum match (名局): the board (.mxwood go/shogi/xiangqi,
  // .mxlt/.mxdk chess, .mxck* checkers, .mxrv* reversi, .mxbg* backgammon, their lines/points/coordinates) and the pieces on it and in hand.
  const FIXED = /\.skp\.def|\.mx(?:lt|dk|wood|go|sh|hoshi|xq|xf|xm|xr|st|sg|tk|tg|tb|tw|xp|xt|xg|ck[a-z]*|cm|ct|hk|xk|dot|coord|rv[a-z]*|rd|rf|bg[a-z0-9]*)(?![\w-])/;

  /* ---- colour maths (sRGB ↔ OKLab / OKLCH) ---- */
  const lin = c => (c /= 255) <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const gam = c => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  function toLch(r, g, b) {
    r = lin(r); g = lin(g); b = lin(b);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    let H = Math.atan2(B, A) * 180 / Math.PI; if (H < 0) H += 360;
    return [L, Math.hypot(A, B), H];
  }
  function fromLch(L, C, H) {
    const h = H * Math.PI / 180, A = C * Math.cos(h), B = C * Math.sin(h);
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
    return [gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gam(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)];
  }
  // in gamut: lower the chroma until every channel fits
  function rgbOf(L, C, H) {
    for (let i = 0; i < 24; i++, C *= 0.85) { const o = fromLch(L, C, H); if (o.every(v => v >= -0.5 && v <= 255.5)) return o.map(v => Math.max(0, Math.min(255, Math.round(v)))); }
    const o = fromLch(L, 0, H); return o.map(v => Math.max(0, Math.min(255, Math.round(v))));
  }
  const hex = n => n.toString(16).padStart(2, '0');

  /* ---- which colours are "the cream" ---- */
  // opaque (or nearly): light, warm, soft — paper, pills, tracks, sand lines. Translucent: warm browns used as shadows / dots.
  const memo = new Map();
  function isCream(r, g, b, a) { const k = r + ',' + g + ',' + b + ',' + (a < 0.9 ? 1 : 0); let v = memo.get(k); if (v === undefined) memo.set(k, v = cream(r, g, b, a)); return v; }
  function cream(r, g, b, a) {
    if (r === g && g === b) return false;
    const [L, C, H] = toLch(r, g, b);
    if (H < 40 || H > 112 || C < 0.006) return false;
    if (L >= 0.8) return C <= 0.105;
    return a < 0.9 && C <= 0.14 && C >= 0.02;   // (warm shadows rgba(120,80,20,.28), the page dots)
  }

  /* ---- the colour table: every distinct cream colour found gets one variable ---- */
  const table = new Map();   // 'r,g,b,a' → { n, r, g, b, a }
  let added = false;
  function slot(r, g, b, a) {
    const k = r + ',' + g + ',' + b + ',' + a;
    let e = table.get(k); if (!e) { e = { n: table.size, r, g, b, a }; table.set(k, e); added = true; }
    return e.n;
  }
  const COLOR = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)/g;
  function rewrite(v) {
    if (v.indexOf('--ku') >= 0 || (v.indexOf('#') < 0 && v.indexOf('rgb') < 0)) return null;
    let hit = false;
    const out = v.replace(COLOR, (m, h, r, g, b, a) => {
      let al = 1;
      if (h) { if (h.length <= 4) h = h.split('').map(c => c + c).join(''); r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16); if (h.length === 8) al = parseInt(h.slice(6, 8), 16) / 255; }
      else { r = Math.round(+r); g = Math.round(+g); b = Math.round(+b); if (a != null) al = /%$/.test(a) ? parseFloat(a) / 100 : +a; }
      if (!isCream(r, g, b, al)) return m;
      hit = true; return 'var(--ku' + slot(r, g, b, Math.round(al * 1000) / 1000) + ',' + m + ')';
    });
    return hit ? out : null;
  }

  /* ---- walk the style sheets and rewrite their declarations in place ---- */
  const done = new WeakSet();
  function rules(list) {
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if (r.cssRules && !(r instanceof CSSKeyframesRule)) rules(r.cssRules);   // @media / @supports / @layer
      const st = r.style; if (!st || !(r instanceof CSSStyleRule)) continue;
      if (/data-skin|skdark|atlas-skin|skui/.test(r.selectorText) || FIXED.test(r.selectorText)) continue;   // (already written for the skins / boards and pieces: see FIXED)
      const tx = st.cssText; if (tx.indexOf('#') < 0 && tx.indexOf('rgb') < 0) continue;   // (most rules hold no colour at all)
      // property by property, never cssText = … : a shorthand holding var() (body{background:var(--cream)}) serializes its longhands
      // as empty, and writing the text back dropped them (the cream page went white once a skin had been worn, 2026-12-08)
      for (let j = 0; j < st.length; j++) {
        const p = st[j], v = st.getPropertyValue(p); if (!v) continue;
        const nv = rewrite(v); if (nv) st.setProperty(p, nv, st.getPropertyPriority(p));
      }
    }
  }
  function sheet(s) {
    if (!s || done.has(s)) return;
    const own = s.ownerNode; if (own && (own.id === 'skuiVars' || SKIP.test(own.href || ''))) return;
    let list; try { list = s.cssRules; } catch (e) { return; }   // (another origin)
    if (!list) return;
    done.add(s); rules(list);
  }
  // nothing is touched until a skin is worn (the cream users pay nothing)
  function scan() { if (!root.dataset.skin) return; for (const s of document.styleSheets) sheet(s); if (added) paint(); }

  /* ---- the skin's tone → the values of --kuN ---- */
  let varsEl = null, lastKey = '';
  function tone() {
    const cs = root.style, bg = cs.getPropertyValue('--sk-bg').trim(), hd = cs.getPropertyValue('--sk-hdrs').trim();   // (set inline by skins.js / the first-paint script: no style recalculation)
    if (!root.dataset.skin || !bg) return null;
    const lc = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c); return m ? toLch(parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)) : null; };
    const a = lc(bg), b = lc(hd) || a; if (!a) return null;
    // hue: the page and header colours together (weighted by how colourful each is); strength: the more colourful one
    const x = a[1] * Math.cos(a[2] * Math.PI / 180) + b[1] * Math.cos(b[2] * Math.PI / 180), y = a[1] * Math.sin(a[2] * Math.PI / 180) + b[1] * Math.sin(b[2] * Math.PI / 180);
    let H = Math.atan2(y, x) * 180 / Math.PI; if (H < 0) H += 360;
    const k = Math.max(0.14, Math.min(1.15, Math.max(a[1], b[1]) / 0.024));
    return { H, k, key: bg + hd };
  }
  function paint() {
    added = false;
    const t = tone();
    if (!varsEl) { varsEl = document.createElement('style'); varsEl.id = 'skuiVars'; (document.head || root).appendChild(varsEl); }
    if (!t) { if (lastKey) { varsEl.textContent = ''; lastKey = ''; } return; }
    const key = t.key + '|' + table.size; if (key === lastKey) return; lastKey = key;
    let css = '';
    for (const e of table.values()) {
      const [L, C] = toLch(e.r, e.g, e.b), o = rgbOf(L, C * t.k, t.H);
      css += '--ku' + e.n + ':' + (e.a >= 1 ? '#' + o.map(hex).join('') : 'rgba(' + o.join(',') + ',' + e.a + ')') + ';';
    }
    varsEl.textContent = 'html[data-skin]:not(.skui-off){' + css + '}';
  }

  /* ---- now, and for every sheet that comes later (museum.css, the modules' own <style>) ---- */
  scan(); paint();
  const watchNode = n => {
    if (n.nodeName === 'LINK' && /stylesheet/.test(n.rel)) { if (n.sheet) scan(); n.addEventListener('load', scan); }
    else if (n.nodeName === 'STYLE' && n.id !== 'skuiVars') scan();
  };
  new MutationObserver(ms => {
    let any = false;
    for (const m of ms) {
      if (m.type === 'attributes') { any = true; continue; }
      for (const n of m.addedNodes) { if (n.nodeName === 'LINK' || n.nodeName === 'STYLE') { watchNode(n); any = true; } else if (n.parentNode && n.parentNode.nodeName === 'STYLE') any = true; }
    }
    if (any) { scan(); paint(); }
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-skin'] });
  addEventListener('load', () => { scan(); paint(); });
  window.AtlasSkinUI = { off: false, refresh: () => { lastKey = ''; scan(); paint(); }, size: () => table.size };
})();
