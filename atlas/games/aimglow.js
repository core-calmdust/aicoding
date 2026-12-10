/* =====================================================================
   The glowing aim arrow of the flicking games (2026-12-09 ユーザー「カーリングで作った矢印を引っ張る系ゲームの矢印全般に導入して、
   以前のものと入れ替えて（サイズ感などはそれぞれ調整）」). First made for カーリングリバーシ (atlas/games/icereversi.js:
   2026-12-08「引っ張ってる時の矢印がベクター感丸出し」, 2026-12-09「矢印の先や後ろの丸がベクター感丸出しにならないように、矢印の先が>の形の
   グローな矢印に」), now shared by icereversi, carrom, crokinole, botao and golf.

   The arrow: a soft coloured glow, a bright core that fades in from the tail, a thin bright line, chevrons of light running
   along it (faster with the strength), a faint shadow under it, and an open chevron of light for the head with a halo.
   Also the pull's elastic band with a glowing knob, and the soft ring where the path meets something (icereversi).

   AtlasAimGlow(TH, o) → { arrow(a), head(h), band(b), ring(x, y, r, col), dispose() }
     o.group  the THREE.Group the meshes go into (the game's guides group: the game clears it as it always did)
     o.at(x, y) → [wx, wy, wz]  a point of the game's plane (its own units) in o.group's space, at the arrow's height
     o.u      (a number or a function) the game's units per curling cell (sizes below are in cells: a curling disc is 0.4 cells in radius) — the
              「サイズ感」 of each game: its piece radius / 0.4, more or less
     o.lift   world units per lift step (default 1: the curling board's own); o.kick(ms) redraws (the atlas's demand loop)
     o.xray   drawn over everything (no depth test); o.dark: the opacity of a soft dark bed under the arrow (a bright, busy ground)
   arrow(a): a = { x, y (the tail, where the arrow leaves the piece), dx, dy (unit direction), len (tail → tip, game units),
     p (strength 0…1: the colour cool → hot, the width), col (a THREE.Color / hex: in place of the heat colour, e.g. a hint),
     w, hs (optional widths in cells: the body, the head), kind ('aim' / 'hit' / …: its own materials, so several show at
     once — 2026-12-10 ユーザー「キャロムなどの当たった駒の向きを表現するバーも今回導入したものとデザイン性を合わせて」), speed,
     shadow, chev, head (false: without — head false: the band of light alone, for where a struck piece goes) }
   head(h): h = { x, y (the point), dx, dy, r (cells), col, kind } only the chevron head with its halo
   band(b): b = { x0, y0, x1, y1, p, col } the pull from where it started to the pointer, thinner as it stretches
   ===================================================================== */
(function () {
  'use strict';
  const TEXC = new WeakMap();   // textures, once per copy of THREE
  function texSet(TH) {
    let T = TEXC.get(TH); if (T) return T; T = {}; TEXC.set(TH, T);
    function texOf(k, w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new TH.CanvasTexture(c); if (TH.SRGBColorSpace) t.colorSpace = TH.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = TH.RepeatWrapping; return (T[k] = t); }
    const ribbon = (k, core, fade) => texOf(k, 256, 64, (x, w, h) => { for (let i = 0; i < w; i++) { const u = i / (w - 1), a = (core ? Math.min(1, .15 + 1.2 * Math.pow(u, .8)) : .35 + .65 * u) * (fade ? Math.min(1, u / .12, (1 - u) / .35) : 1), g = x.createLinearGradient(0, 0, 0, h);
      if (core) { g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.3, `rgba(255,255,255,${a * .85})`); g.addColorStop(.5, `rgba(255,255,255,${a})`); g.addColorStop(.7, `rgba(255,255,255,${a * .85})`); g.addColorStop(1, 'rgba(255,255,255,0)'); }
      else { g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); }
      x.fillStyle = g; x.fillRect(i, 0, 1, h); } });
    ribbon('rg', false); ribbon('rc', true); ribbon('rb', true); ribbon('rl', true);
    ribbon('rgf', false, true); ribbon('rcf', true, true); ribbon('rlf', true, true);   // (no head: the band fades out at its end)
    texOf('chev', 64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round'; x.shadowColor = 'rgba(255,255,255,.9)'; x.shadowBlur = 6; x.beginPath(); x.moveTo(22, 14); x.lineTo(42, 32); x.lineTo(22, 50); x.stroke(); }, true);
    texOf('glow', 64, 64, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
    // the head: an open chevron of light (a blurred wide stroke under a bright thin one); its point sits at 0.8 of the width
    const chevHead = (k, lw, blur, a) => texOf(k, 128, 128, (x, w) => { x.clearRect(0, 0, w, w); x.strokeStyle = `rgba(255,255,255,${a})`; x.lineCap = 'round'; x.lineJoin = 'round'; x.shadowColor = '#fff'; x.shadowBlur = blur;
      for (let i = 0; i < (blur > 10 ? 2 : 1); i++) { x.lineWidth = lw; x.beginPath(); x.moveTo(w * .34, w * .16); x.lineTo(w * .8, w * .5); x.lineTo(w * .34, w * .84); x.stroke(); } });
    chevHead('chg', 22, 26, .9); chevHead('chc', 9, 5, 1);
    texOf('orb', 128, 128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.16, 'rgba(255,255,255,.95)'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(.55, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
    texOf('sring', 128, 128, (x, w) => { const img = x.createImageData(w, w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const r = Math.hypot(i + .5 - w / 2, j + .5 - w / 2) / (w / 2), a = Math.exp(-Math.pow((r - .6) / .09, 2)) * .95 + Math.exp(-Math.pow((r - .6) / .25, 2)) * .3 + (r < .6 ? .08 : 0), k = (j * w + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = Math.round(255 * Math.min(1, r > .98 ? 0 : a)); } x.putImageData(img, 0, 0); });
    return T;
  }

  window.AtlasAimGlow = function (TH, o) {
    const U = () => (typeof o.u === 'function' ? o.u() : o.u) || 1;
    const T = texSet(TH), LZ = o.lift || 1, kick = o.kick || (() => {});
    const rib = (map, op) => new TH.MeshBasicMaterial({ map, color: 0xffffff, transparent: true, opacity: op, toneMapped: false, depthWrite: false });
    const xr = m => { if (o.xray) m.depthTest = false; return m; };   // (drawn over what stands in front: golf's hills and trees)
    // the arrow's materials, one set per kind of arrow (each its colour and its own copy of the running chevrons): 'aim' the
    // flick, 'hit' where a piece that is struck goes (carrom's men, …), 'ball' (botao's ball) — so both show at once
    const SETS = {};
    function setOf(k) {
      if (SETS[k]) return SETS[k];
      const chev = T.chev.clone(); chev.needsUpdate = true;
      const S = { chev, glow: rib(T.rg, .8), core: rib(T.rc, 1), line: rib(T.rl, .9), glowF: rib(T.rgf, .8), coreF: rib(T.rcf, 1), lineF: rib(T.rlf, .9), chevM: rib(chev, .75), halo: rib(T.glow, .7),
        shadow: new TH.MeshBasicMaterial({ color: 0x001428, transparent: true, opacity: .12, depthWrite: false }),
        dark: new TH.MeshBasicMaterial({ map: T.rg, color: 0x001428, transparent: true, opacity: o.dark || 0, depthWrite: false }), darkH: new TH.MeshBasicMaterial({ map: T.chg, color: 0x001428, transparent: true, opacity: (o.dark || 0) * 1.2, depthWrite: false }),
        hGlow: rib(T.chg, .95), hCore: rib(T.chc, 1), speed: 1.2, mesh: null };
      Object.values(S).forEach(m => { if (m && m.isMaterial) xr(m); });
      return (SETS[k] = S);
    }
    const M = { band: rib(T.rb, .95), orbHalo: rib(T.orb, .55), knob: rib(T.orb, 1), ring: rib(T.sring, .9) };
    Object.values(M).forEach(xr);
    const plane = new TH.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
    const WHITE = new TH.Color(0xffffff);
    const heat = p => new TH.Color().setHSL(.55 - .55 * Math.max(0, Math.min(1, p)), .95, .56);
    // world units per game unit, near (x, y)
    const kw = (x, y) => { const a = o.at(x, y), b = o.at(x + 1, y); return Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; };
    // a flat strip from (x0,y0) to (x1,y1), wid game units wide, its texture's u running tail → head
    function strip(x0, y0, x1, y1, wid, mat, lift, ro) {
      const a = o.at(x0, y0), b = o.at(x1, y1), ln = Math.hypot(b[0] - a[0], b[2] - a[2]); if (ln < 1e-4) return null;
      const m = new TH.Mesh(plane, mat); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + lift * LZ, (a[2] + b[2]) / 2);
      m.scale.set(ln, 1, wid * kw(x0, y0)); m.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]); m.renderOrder = ro || 7; o.group.add(m); return m;
    }
    // a flat square of light centred at (x, y), r game units from its centre to its side, turned to (dx, dy)
    function spr(mat, x, y, r, lift, ro, dx, dy) {
      const a = o.at(x, y), m = new TH.Mesh(plane, mat), s = 2 * r * kw(x, y); m.position.set(a[0], a[1] + lift * LZ, a[2]); m.scale.set(s, 1, s);
      if (dx != null) { const b = o.at(x + dx, y + dy); m.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]); }
      m.renderOrder = ro || 7; o.group.add(m); return m;
    }
    let raf = 0;
    function tick() { raf = 0; const t = performance.now() / 1000; let any = false;
      Object.values(SETS).forEach(S => { if (!S.mesh || !S.mesh.parent) { S.mesh = null; return; } S.chev.offset.x = -(t * S.speed) % 1; any = true; });
      if (!any) return; kick(60); raf = requestAnimationFrame(tick); }
    const colOf = (c, p) => c == null ? heat(p) : c.isColor ? c.clone() : new TH.Color(c);
    // a.kind: the set ('aim' by default); a.shadow false: no shadow under it; a.chev false: no running chevrons
    function arrow(a) {
      const S = setOf(a.kind || 'aim'), u = U(), p = Math.max(0, Math.min(1, a.p || 0)), dx = a.dx, dy = a.dy, col = colOf(a.col, p);
      const hs = (a.hs != null ? a.hs : .42 + .14 * p) * u, w = (a.w != null ? a.w : .2 + .1 * p) * u;
      const nh = a.head === false, sx0 = a.x, sy0 = a.y, hx = a.x + dx * a.len, hy = a.y + dy * a.len, ex = nh ? hx : hx - dx * hs * .35, ey = nh ? hy : hy - dy * hs * .35;
      S.glow.color.copy(col); S.core.color.copy(col.clone().lerp(WHITE, .15)); S.glowF.color.copy(col); S.coreF.color.copy(nh ? col : S.core.color); S.glowF.opacity = nh ? 1 : .8; S.chevM.color.copy(col.clone().lerp(WHITE, .8)); S.halo.color.copy(col);   // (no head: its full colour, so it reads over the pieces)
      const sh = .055 * u; if (a.shadow !== false) strip(sx0 + sh, sy0 + sh * 1.1, ex + sh, ey + sh * 1.1, w * .5, S.shadow, .03);
      if (o.dark) strip(sx0, sy0, ex, ey, w * 2.6, S.dark, .034, 6);   // (a bright, busy ground: a soft dark bed under the light)
      strip(sx0, sy0, ex, ey, w * 2.1, nh ? S.glowF : S.glow, .036);
      strip(sx0, sy0, ex, ey, w * .62, nh ? S.coreF : S.core, .04); strip(sx0, sy0, ex, ey, w * .16, nh ? S.lineF : S.line, .041);
      const cl = Math.hypot(ex - sx0, ey - sy0); S.mesh = null;
      if (a.chev !== false && cl > .3 * u) { S.chev.repeat.set(Math.max(1, Math.round(cl * (nh ? .8 : 1) / (.34 * u))), 1); const k = nh ? .8 : 1; S.mesh = strip(sx0, sy0, sx0 + (ex - sx0) * k, sy0 + (ey - sy0) * k, w * .62, S.chevM, .043); }
      if (!nh) {
        S.hGlow.color.copy(col); S.hCore.color.copy(col.clone().lerp(WHITE, .55));
        const hr = hs * 1.2, hcx = hx - dx * hr * .6, hcy = hy - dy * hr * .6;
        spr(S.halo, hx - dx * hs * .45, hy - dy * hs * .45, hs * .9, .038, 7);
        if (o.dark) spr(S.darkH, hcx, hcy, hr * 1.12, .037, 6, dx, dy);
        spr(S.hGlow, hcx, hcy, hr, .044, 8, dx, dy); spr(S.hCore, hcx, hcy, hr, .046, 9, dx, dy);
      }
      S.speed = a.speed != null ? a.speed : 1.2 + 2.4 * p;
      if (S.mesh && !raf) raf = requestAnimationFrame(tick);
      kick(120);
    }
    // only the head: an open chevron of light with its halo, its point at (x, y), r its size in cells (botao's ball when you
    // are not aiming: where to send it)
    function head(h) {
      const S = setOf(h.kind || 'head'), u = U(), col = colOf(h.col, 0), hs = (h.r || .5) * u, hr = hs * 1.2, dx = h.dx, dy = h.dy;
      S.halo.color.copy(col); S.hGlow.color.copy(col); S.hCore.color.copy(col.clone().lerp(WHITE, .55));
      spr(S.halo, h.x - dx * hs * .45, h.y - dy * hs * .45, hs * .9, .038, 7);
      spr(S.hGlow, h.x - dx * hr * .6, h.y - dy * hr * .6, hr, .044, 8, dx, dy); spr(S.hCore, h.x - dx * hr * .6, h.y - dy * hr * .6, hr, .046, 9, dx, dy);
      kick(120);
    }
    function band(b) {
      const u = U(), p = Math.max(0, Math.min(1, b.p || 0)), hc = colOf(b.col, p);
      M.band.color.copy(hc.clone().lerp(WHITE, .2));
      strip(b.x0, b.y0, b.x1, b.y1, (.16 - .08 * p) * u, M.band, .03);
      M.orbHalo.color.copy(hc); M.knob.color.copy(hc.clone().lerp(WHITE, .35));
      spr(M.orbHalo, b.x1, b.y1, .5 * u, .028); spr(M.knob, b.x1, b.y1, .26 * u, .034, 8); spr(M.knob, b.x0, b.y0, .13 * u, .033, 8);
    }
    function ring(x, y, r, col) { M.ring.color.set(col == null ? 0xffffff : col); return spr(M.ring, x, y, r, .016, 6); }
    function dispose() { cancelAnimationFrame(raf); raf = 0; Object.values(M).forEach(m => m.dispose()); Object.values(SETS).forEach(S => Object.values(S).forEach(m => { if (m && (m.isMaterial || m.isTexture)) m.dispose(); })); plane.dispose(); }
    return { arrow, head, band, ring, heat, dispose };
  };
})();
