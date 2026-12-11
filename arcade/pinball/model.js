/* =====================================================================
   Pinball — the 3D machine (three.js), built from a table's data (pinball/tables/*.js) and its theme (art, toys, colours).
   One playfield group in table units: Pt(x, y, z) mm → the group's local (x·S, z·S, −y·S); the group is tilted by the slope,
   so the physics' coordinates map straight onto the meshes. Static parts are merged per material (a few draw calls);
   the moving parts (flippers, balls, bumper caps, drop targets, spinner, gates, plunger, toys) are their own meshes.
   Lamps (the inserts) are two instanced meshes: the insert face and its light spill, coloured every frame by the rules.
   ===================================================================== */
(function (root) {
  'use strict';
  const S = .001;   // mm → m
  const D2R = Math.PI / 180;

  function M(THREE, lite) {
    const V3 = THREE.Vector3;
    const P = (x, y, z) => new V3(x * S, (z || 0) * S, -y * S);

    /* ---------------- a small mesher: triangles per material, merged into one geometry ---------------- */
    function Mesher() {
      const pos = [], nor = [], uv = [];
      return {
        tri(a, b, c, na, nb, nc, ua, ub, uc) { pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); nor.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z); uv.push((ua || [0, 0])[0], (ua || [0, 0])[1], (ub || [0, 0])[0], (ub || [0, 0])[1], (uc || [0, 0])[0], (uc || [0, 0])[1]); },
        quad(a, b, c, d, n, u) { this.tri(a, b, c, n, n, n, u && u[0], u && u[1], u && u[2]); this.tri(a, c, d, n, n, n, u && u[0], u && u[2], u && u[3]); },
        // add another geometry (transformed by a matrix)
        geo(g, m) {
          g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv; const nm = new THREE.Matrix3().getNormalMatrix(m); const v = new V3();
          for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); if (t) uv.push(t.getX(i), t.getY(i)); else uv.push(0, 0); }
        },
        build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere(); return g; },
        empty: () => pos.length === 0,
      };
    }
    const mat4 = (pos, rot, scl) => { const m = new THREE.Matrix4(); m.compose(pos || new V3(), rot || new THREE.Quaternion(), scl || new V3(1, 1, 1)); return m; };

    /* ---------------- procedural textures ---------------- */
    function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function woodTex(w, h, base, dark, seed) {
      const c = canvas(w, h), g = c.getContext('2d'); let s = seed || 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 140; i++) { const y = r() * h, a = .04 + r() * .12; g.strokeStyle = `rgba(${dark},${a})`; g.lineWidth = .6 + r() * 2.6; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += w / 24) g.lineTo(x, y + Math.sin(x / w * 6 + i) * 3 + Math.sin(x / w * 23 + i * 1.7) * 1.2); g.stroke(); }
      for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h; const gr = g.createRadialGradient(x, y, 0, x, y, 14 + r() * 26); gr.addColorStop(0, `rgba(${dark},.28)`); gr.addColorStop(1, `rgba(${dark},0)`); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 40, 9, 0, 0, Math.PI * 2); g.fill(); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
    }
    function brushedTex() {
      const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#bbb'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) { const y = Math.random() * 256, a = Math.random() * .18; g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${a})`; g.fillRect(0, y, 256, .7 + Math.random()); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    }

    /* ---------------- materials ---------------- */
    function materials(theme) {
      const std = (o) => new THREE.MeshStandardMaterial(o);
      const phy = (o) => { const q = Object.assign({}, o); ['clearcoat', 'clearcoatRoughness', 'transmission', 'ior', 'thickness'].forEach(k => delete q[k]); return new THREE.MeshStandardMaterial(q); };
      const walnut = woodTex(1024, 256, theme.wood || '#5b3a22', '30,16,8', 11);
      const brushed = brushedTex();
      const m = {
        wood: phy({ map: walnut, roughness: .38, metalness: 0, clearcoat: .7, clearcoatRoughness: .25 }),
        woodDark: std({ color: 0x2a1a10, roughness: .6 }),
        brass: std({ color: theme.brass || 0xd8ab55, metalness: 1, roughness: .26, roughnessMap: brushed }),
        brassDark: std({ color: 0x8a6a2c, metalness: 1, roughness: .38 }),
        steel: std({ color: 0xe8e8ec, metalness: 1, roughness: .17 }),
        steelDull: std({ color: 0xb8bcc4, metalness: 1, roughness: .32, roughnessMap: brushed }),
        chrome: std({ color: 0xffffff, metalness: 1, roughness: .04 }),
        rampMetal: std({ color: 0xc8ced6, metalness: .55, roughness: .34, roughnessMap: brushed, side: THREE.DoubleSide }),
        rubber: std({ color: theme.rubber || 0xf0ede4, roughness: .55 }),
        rubberBlack: std({ color: 0x151515, roughness: .5 }),
        rubberRed: std({ color: theme.flipperRubber || 0xb3242a, roughness: .45 }),
        flipper: phy({ color: 0xf6f3ea, roughness: .28, clearcoat: .6 }),
        plasticClear: phy({ color: 0xe6f0ff, roughness: .04, metalness: 0, transparent: true, opacity: .085, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1, envMapIntensity: 1.6 }),
        plasticEdge: std({ color: 0xd4e4ff, roughness: .1, transparent: true, opacity: .38, emissive: 0x18243a, depthWrite: false }),
        plasticTint: phy({ color: theme.rampTint || 0x7fb4ff, roughness: .08, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 }),
        whitePlastic: std({ color: 0xf4f1e8, roughness: .35 }),
        black: std({ color: 0x0c0c10, roughness: .7 }),
        hole: new THREE.MeshBasicMaterial({ color: 0x050403 }),
        ball: std({ color: 0xffffff, metalness: 1, roughness: .035 }),
        glass: std({ color: 0xffffff, roughness: .02, metalness: 0, transparent: true, opacity: .025, depthWrite: false, envMapIntensity: .5 }),
      };
      return m;
    }

    /* ---------------- shapes ---------------- */
    // a wall along a polyline: a ribbon of thickness t and height h (top face, both sides, end caps); z0 = its base
    function ribbon(me, pts, t, h, z0) {
      z0 = z0 || 0; const n = pts.length; if (n < 2) return;
      const L = [], R = [];
      for (let i = 0; i < n; i++) {
        const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        let k = 1;
        if (i > 0 && i < n - 1) { const d1x = p[0] - a[0], d1y = p[1] - a[1], l1 = Math.hypot(d1x, d1y) || 1; const nx1 = -d1y / l1, ny1 = d1x / l1; const nx = -dy, ny = dx; const c = nx * nx1 + ny * ny1; k = 1 / Math.max(.35, c); }
        const nx = -dy * t / 2 * k, ny = dx * t / 2 * k;
        L.push([p[0] + nx, p[1] + ny]); R.push([p[0] - nx, p[1] - ny]);
      }
      const up = new V3(0, 1, 0);
      for (let i = 0; i < n - 1; i++) {
        const l0 = L[i], l1 = L[i + 1], r0 = R[i], r1 = R[i + 1];
        const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], d = Math.hypot(dx, dy) || 1;
        const nL = P(-dy / d, dx / d, 0).normalize(), nR = nL.clone().negate();
        me.quad(P(l0[0], l0[1], z0), P(l1[0], l1[1], z0), P(l1[0], l1[1], z0 + h), P(l0[0], l0[1], z0 + h), nL);
        me.quad(P(r1[0], r1[1], z0), P(r0[0], r0[1], z0), P(r0[0], r0[1], z0 + h), P(r1[0], r1[1], z0 + h), nR);
        me.quad(P(l0[0], l0[1], z0 + h), P(l1[0], l1[1], z0 + h), P(r1[0], r1[1], z0 + h), P(r0[0], r0[1], z0 + h), up);
      }
      const cap = (i, s) => { const a = L[i], b = R[i]; const j = i === 0 ? 1 : n - 2; const dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], d = Math.hypot(dx, dy) || 1; const nn = P(dx / d, dy / d, 0).normalize(); me.quad(P(b[0], b[1], z0), P(a[0], a[1], z0), P(a[0], a[1], z0 + h), P(b[0], b[1], z0 + h), s ? nn : nn); };
      cap(0); cap(n - 1);
    }
    // a vertical cylinder into a mesher
    function cyl(me, x, y, r, h, z0, seg, rt) { const g = new THREE.CylinderGeometry(rt != null ? rt * S : r * S, r * S, h * S, seg || 20, 1, false); me.geo(g, mat4(P(x, y, (z0 || 0) + h / 2))); g.dispose(); }
    function torusAt(me, x, y, z, R, r, seg) { const g = new THREE.TorusGeometry(R * S, r * S, 8, seg || 28); const q = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2); me.geo(g, mat4(P(x, y, z), q)); g.dispose(); }
    // a tube along points (mm), radius r
    function tube(me, pts, r, closed, seg) { if (pts.length < 2) return; const curve = new THREE.CatmullRomCurve3(pts.map(p => P(p[0], p[1], p[2])), !!closed, 'centripetal'); const g = new THREE.TubeGeometry(curve, seg || Math.max(8, pts.length * 3), r * S, 8, !!closed); me.geo(g, new THREE.Matrix4()); g.dispose(); }
    // the outline round a set of posts (a rubber band): the convex hull, offset by the post radius
    function bandLoop(pts, rad) {
      const hull = (() => { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } up.pop(); lo.pop(); return lo.concat(up); })();
      const out = [], n = hull.length;
      if (n === 2) { const [a, b] = hull, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, base = Math.atan2(uy, ux); for (let k = 0; k <= 10; k++) { const t = base + Math.PI / 2 + Math.PI * k / 10; out.push([b[0] + Math.cos(t - Math.PI) * rad * -1, b[1] + Math.sin(t - Math.PI) * rad * -1]); } for (let k = 0; k <= 10; k++) { const t = base - Math.PI / 2 + Math.PI * k / 10; out.push([a[0] + Math.cos(t + Math.PI) * rad * -1, a[1] + Math.sin(t + Math.PI) * rad * -1]); } return out; }
      for (let i = 0; i < n; i++) {
        const p = hull[i], a = hull[(i - 1 + n) % n], b = hull[(i + 1) % n];
        const a1 = Math.atan2(p[1] - a[1], p[0] - a[0]) - Math.PI / 2, a2 = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.PI / 2;
        let da = a2 - a1; while (da > 0) da -= Math.PI * 2; while (da < -Math.PI * 2) da += Math.PI * 2;
        for (let k = 0; k <= 6; k++) { const t = a1 + da * k / 6; out.push([p[0] + Math.cos(t) * rad, p[1] + Math.sin(t) * rad]); }
      }
      return out;
    }
    // a flipper's 2D outline (an uneven capsule) in its local frame: the pivot at 0, along +x
    function flipperShape(f, inset) {
      const r0 = f.r0 - inset, r1 = f.r1 - inset, L = f.L, a = Math.asin((r0 - r1) / L), sh = new THREE.Shape();
      const N = 14;
      for (let i = 0; i <= N; i++) { const t = Math.PI / 2 + a + (Math.PI - 2 * a) * i / N; const x = Math.cos(t) * r0, y = Math.sin(t) * r0; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
      for (let i = 0; i <= N; i++) { const t = -Math.PI / 2 + a + (Math.PI - 2 * a) * i / N; sh.lineTo(L + Math.cos(t) * r1, Math.sin(t) * r1); }
      return sh;
    }

    /* ---------------- the machine ---------------- */
    function build(T, theme, art, opt) {
      opt = opt || {};
      const mats = materials(theme);
      const G = new THREE.Group(); G.name = 'machine';
      const pf = new THREE.Group(); pf.name = 'playfield'; pf.rotation.x = T.slope * D2R; G.add(pf);
      const W = T.W, H = T.H, BR = 13.5;
      const parts = {};   // material → mesher
      const me = k => parts[k] || (parts[k] = Mesher());

      /* the playfield: the art (a canvas), clear-coated */
      const pfTex = art.playfield(T, { lite });
      pfTex.anisotropy = 8; pfTex.colorSpace = THREE.SRGBColorSpace;
      const pfMat = new THREE.MeshStandardMaterial({ map: pfTex, roughness: .3, metalness: 0 });   // (a varnished board: one smooth layer, no clear-coat pass)
      const pfPlane = new THREE.Mesh(new THREE.PlaneGeometry(W * S, (H + 60) * S), pfMat);
      pfPlane.rotation.x = -Math.PI / 2; pfPlane.position.set(W / 2 * S, 0, -(H + 60) / 2 * S + 60 * S); pfPlane.receiveShadow = true; pf.add(pfPlane);
      // (the art's canvas spans y from −60 (under the apron) to H)

      /* walls */
      T.deco.forEach(d => {
        if (d.t === 'wall') {
          const st = d.style || '';
          if (st === 'rail') { ribbon(me('steel'), d.pts, 3, Math.min(d.h, 50)); return; }
          if (st === 'rampSide') { ribbon(me('plasticClear'), d.pts, 3, 34); return; }
          if (st === 'lane') { ribbon(me('wood'), d.pts, 6, 34); return; }
          ribbon(me('steelDull'), d.pts, Math.max(2, d.r * 1.2), Math.min(d.h, 34));
        } else if (d.t === 'post') {
          const st = d.style;
          if (st === 'rubberPost') { cyl(me('steel'), d.x, d.y, 2.6, 38, 0, 12); torusAt(me('rubber'), d.x, d.y, 12, d.r - 1.8, 2.2); cyl(me('whitePlastic'), d.x, d.y, 4.2, 6, 0, 16); }
          else if (st === 'metalPost') { cyl(me('chrome'), d.x, d.y, d.r, 34, 0, 18); cyl(me('chrome'), d.x, d.y, d.r * .6, 4, 34, 12, d.r * .3); }
          else if (st === 'star') { const g = new THREE.CylinderGeometry(d.r * 1.15 * S, d.r * 1.3 * S, 26 * S, 10, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = (Math.round(a / (Math.PI / 5)) % 2 === 0) ? 1 : .62; if (Math.hypot(x, z) > 1e-6) { p.setX(i, x * k); p.setZ(i, z * k); } } g.computeVertexNormals(); me(theme.starPost || 'starPost').geo(g, mat4(P(d.x, d.y, 13))); g.dispose(); cyl(me('steel'), d.x, d.y, 2.2, 36, 0, 10); }
          else cyl(me('rubber'), d.x, d.y, d.r, 30, 0, 18);
        } else if (d.t === 'band') {
          const loop = bandLoop(d.pts, 5 + d.r * .5);
          tube(me('rubber'), loop.map(p => [p[0], p[1], 12]), d.r, true, loop.length * 2);
        }
      });
      // slingshot rubbers (their kicking face is a band round the three posts) and their plastics
      const slingMeshes = [];
      T.slings.forEach(sl => {
        const tri = [sl.a, sl.b, sl.back || null].filter(Boolean);
        const posts = T.deco.filter(d => d.t === 'band').find(d => d.pts.some(p => Math.hypot(p[0] - sl.a[0], p[1] - sl.a[1]) < 1));
        const pts = posts ? posts.pts : [sl.a, sl.b];
        const loop = bandLoop(pts, 6.6);
        const g = Mesher(); tube(g, loop.map(p => [p[0], p[1], 12]), 3.4, true, loop.length * 2);
        const mesh = new THREE.Mesh(g.build(), mats.rubber); pf.add(mesh); slingMeshes.push({ sl, mesh, loop });
        // the plastic on top: the triangle, a little larger
        if (art.plastic) { const sh = new THREE.Shape(); const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; pts.forEach((p, i) => { const x = cx + (p[0] - cx) * 1.28, y = cy + (p[1] - cy) * 1.28; i ? sh.lineTo(x * S, y * S) : sh.moveTo(x * S, y * S); }); const pg = new THREE.ShapeGeometry(sh); const pm = new THREE.Mesh(pg, art.plastic(pts, 'sling')); pm.rotation.x = -Math.PI / 2; pm.position.y = 40 * S; pf.add(pm); }
      });

      /* bumpers */
      const bumpers = T.bumpers.map(b => {
        const grp = new THREE.Group(); grp.position.copy(P(b.x, b.y, 0));
        const base = new THREE.Mesh(new THREE.CylinderGeometry(30 * S, 31 * S, 3 * S, 32), mats.whitePlastic); base.position.y = 1.5 * S; grp.add(base);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(b.r * S, b.r * S, 26 * S, 32, 1, true), mats.whitePlastic); body.position.y = 16 * S; grp.add(body);
        const skirt = new THREE.Mesh(new THREE.CylinderGeometry((b.r + 6) * S, (b.r + 8) * S, 4 * S, 32), mats.steelDull); skirt.position.y = 6 * S; grp.add(skirt);
        const ring = new THREE.Mesh(new THREE.CylinderGeometry((b.r + 3) * S, (b.r + 3) * S, 3 * S, 32), mats.chrome); ring.position.y = 31 * S; grp.add(ring);
        const capM = new THREE.MeshStandardMaterial({ color: theme.bumperCap || 0xffb030, emissive: new THREE.Color(theme.bumperCap || 0xffb030), emissiveIntensity: .25, roughness: .2, transparent: true, opacity: .92 });
        const cap = new THREE.Mesh(new THREE.SphereGeometry((b.r + 3) * S, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), capM); cap.scale.y = .5; cap.position.y = 32.5 * S; grp.add(cap);
        if (art.bumperTop) { const top = new THREE.Mesh(new THREE.CircleGeometry((b.r + 1) * S, 32), art.bumperTop(b)); top.rotation.x = -Math.PI / 2; top.position.y = 44.5 * S; grp.add(top); }
        pf.add(grp); return { b, grp, ring, capM, flash: 0 };
      });

      /* stand-up targets and drop targets */
      const targets = T.targets.map(t => {
        const mx = (t.a[0] + t.b[0]) / 2, my = (t.a[1] + t.b[1]) / 2, len = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]), ang = Math.atan2(t.b[1] - t.a[1], t.b[0] - t.a[0]);
        const grp = new THREE.Group(); grp.position.copy(P(mx, my, 0)); grp.rotation.y = ang;
        const face = new THREE.Mesh(new THREE.BoxGeometry((len + 4) * S, 26 * S, 4 * S), art.targetMat ? art.targetMat(t) : mats.whitePlastic); face.position.y = 17 * S; grp.add(face);
        const stem = new THREE.Mesh(new THREE.BoxGeometry(6 * S, 10 * S, 6 * S), mats.black); stem.position.set(0, 5 * S, 4 * S); grp.add(stem);
        pf.add(grp); return { t, grp, face, hit: 0 };
      });
      const drops = T.drops.map(t => {
        const mx = (t.a[0] + t.b[0]) / 2, my = (t.a[1] + t.b[1]) / 2, len = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]), ang = Math.atan2(t.b[1] - t.a[1], t.b[0] - t.a[0]);
        const grp = new THREE.Group(); grp.position.copy(P(mx, my, 0)); grp.rotation.y = ang;
        const face = new THREE.Mesh(new THREE.BoxGeometry((len - 1) * S, 28 * S, 5 * S), art.dropMat ? art.dropMat(t) : mats.whitePlastic); face.position.y = 14 * S; grp.add(face);
        pf.add(grp); return { t, grp, face, y: 0 };
      });
      // the drop bank's slot plate
      if (T.drops.length) { const a = T.drops[0].a, b = T.drops[T.drops.length - 1].b, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const pl = new THREE.Mesh(new THREE.BoxGeometry((len + 10) * S, 1.2 * S, 12 * S), mats.black); pl.position.copy(P(mx, my, .6)); pl.rotation.y = ang; pf.add(pl); }

      /* spinners and gates */
      const spinners = T.spinners.map(sp => {
        const mx = (sp.a[0] + sp.b[0]) / 2, my = (sp.a[1] + sp.b[1]) / 2, len = Math.hypot(sp.b[0] - sp.a[0], sp.b[1] - sp.a[1]), ang = Math.atan2(sp.b[1] - sp.a[1], sp.b[0] - sp.a[0]);
        const grp = new THREE.Group(); grp.position.copy(P(mx, my, 36)); grp.rotation.y = ang;
        const brk = new THREE.Mesh(new THREE.BoxGeometry((len + 4) * S, 3 * S, 3 * S), mats.steel); grp.add(brk);
        [-1, 1].forEach(k => { const leg = new THREE.Mesh(new THREE.BoxGeometry(2.5 * S, 36 * S, 3 * S), mats.steel); leg.position.set(k * (len / 2 + 1) * S, -18 * S, 0); grp.add(leg); });
        const plate = new THREE.Group(); const pm = new THREE.Mesh(new THREE.BoxGeometry((len - 6) * S, 20 * S, 1.6 * S), art.spinnerMat ? art.spinnerMat() : mats.steel); pm.position.y = -11 * S; plate.add(pm); grp.add(plate);
        pf.add(grp); return { sp, plate };
      });
      const gates = T.gates.map(gt => {
        const mx = (gt.a[0] + gt.b[0]) / 2, my = (gt.a[1] + gt.b[1]) / 2, len = Math.hypot(gt.b[0] - gt.a[0], gt.b[1] - gt.a[1]), ang = Math.atan2(gt.b[1] - gt.a[1], gt.b[0] - gt.a[0]);
        const grp = new THREE.Group(); grp.position.copy(P(mx, my, 30)); grp.rotation.y = ang;
        const wire = new THREE.Group(); const gm = Mesher(); tube(gm, [[-len / 2 + 2, 0, 0], [-len / 2 + 2, 0, -24], [len / 2 - 2, 0, -24], [len / 2 - 2, 0, 0]].map(p => [p[0], p[1], p[2]]), 1, false, 24);
        const wm = new THREE.Mesh(gm.build(), mats.steel); wm.rotation.x = Math.PI / 2; wire.add(wm); grp.add(wire);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(len * S, 2 * S, 2 * S), mats.steel); grp.add(bar);
        pf.add(grp); return { gt, wire };
      });

      /* scoops (a hole, a metal lip at the back) */
      T.scoops.forEach(sc => {
        const hole = new THREE.Mesh(new THREE.CircleGeometry(sc.r * S, 32), mats.hole); hole.rotation.x = -Math.PI / 2; hole.position.copy(P(sc.x, sc.y, .3)); pf.add(hole);
        const lip = new THREE.Mesh(new THREE.TorusGeometry((sc.r + 1) * S, 1.6 * S, 8, 32, Math.PI * 1.2), mats.steel); lip.rotation.x = -Math.PI / 2; lip.rotation.z = -Math.PI * .1; lip.position.copy(P(sc.x, sc.y, 1)); pf.add(lip);
      });
      T.kickers.forEach(k => { const m = new THREE.Mesh(new THREE.CircleGeometry(9 * S, 24), mats.black); m.rotation.x = -Math.PI / 2; m.position.copy(P(k.x, k.y - 20, .3)); pf.add(m); });

      /* a rail's support: the nearest wall within reach (a post up from its top, a bracket across); out past the top arch, a
         post down to the playfield; otherwise none (nothing ever stands in a lane) */
      const wallSegs = T.prims.filter(q => q.t === 's' && (q.kind === 'wall') && q.h >= 25 && q.vis !== false);
      function support(me2, p, r, half) {
        let best = null, bd = 1e9;
        for (const q of wallSegs) { const ex = q.bx - q.ax, ey = q.by - q.ay, L2 = ex * ex + ey * ey || 1, t = Math.max(0, Math.min(1, ((p[0] - q.ax) * ex + (p[1] - q.ay) * ey) / L2)), x = q.ax + ex * t, y = q.ay + ey * t, d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = [x, y, q.h]; } }
        const reach = (half || 17) + 26;
        if (best && bd < reach && best[2] < p[2] - 4) {
          const hw = half || 17, ux = (best[0] - p[0]) / (bd || 1), uy = (best[1] - p[1]) / (bd || 1), ez = p[2] + (half ? 20 : 14);
          const ex = p[0] + ux * Math.min(hw, bd), ey = p[1] + uy * Math.min(hw, bd);
          cyl(me2, best[0], best[1], 1.7, ez - best[2], best[2], 8);
          if (bd > hw + 1) tube(me2, [[best[0], best[1], ez], [ex, ey, ez]], 1.3, false, 3);
        }
      }
      /* rails: clear ramps and wireforms */
      const railMeshes = [];
      T.rails.forEach(r => {
        const path = r.path, n = path.length, wf = Math.max(1, Math.round((r.wireFrom != null ? (r.wireFrom < 1 ? r.wireFrom * (n - 1) : r.wireFrom) : n)));
        const w = r.width / 2, floor = Mesher(), side = Mesher(), wire = Mesher(), WH = r.style === 'metal' ? 24 : 30;
        const frame = i => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; };
        // the plastic part: a floor and two walls
        for (let i = 0; i < Math.min(wf, n - 1); i++) {
          const p0 = path[i], p1 = path[i + 1], f0 = frame(i), f1 = frame(i + 1);
          const L0 = [p0[0] + f0[0] * w, p0[1] + f0[1] * w], R0 = [p0[0] - f0[0] * w, p0[1] - f0[1] * w], L1 = [p1[0] + f1[0] * w, p1[1] + f1[1] * w], R1 = [p1[0] - f1[0] * w, p1[1] - f1[1] * w];
          const up = new V3(0, 1, 0);
          const v0 = r.cum[i] / 120, v1 = r.cum[i + 1] / 120;
          floor.quad(P(L0[0], L0[1], p0[2] - 1), P(R0[0], R0[1], p0[2] - 1), P(R1[0], R1[1], p1[2] - 1), P(L1[0], L1[1], p1[2] - 1), up, [[0, v0], [1, v0], [1, v1], [0, v1]]);
          [[L0, L1, f0], [R1, R0, f0]].forEach(([a, b, f], k) => { const z0 = k ? p1[2] : p0[2], z1 = k ? p0[2] : p1[2], n2 = P(f[0] * (k ? -1 : 1), f[1] * (k ? -1 : 1), 0).normalize(); side.quad(P(a[0], a[1], z0 - 1), P(b[0], b[1], z1 - 1), P(b[0], b[1], z1 + WH), P(a[0], a[1], z0 + WH), n2); });
        }
        // the plastic walls' rolled top edges (they catch the light and draw the ramp's shape)
        if (wf > 1) { const ed = Mesher(); [1, -1].forEach(k => { const pts = path.slice(0, Math.min(wf, n - 1) + 1).map((p, i) => { const f = frame(i); return [p[0] + f[0] * w * k, p[1] + f[1] * w * k, p[2] + WH]; }); tube(ed, pts, r.style === 'metal' ? 2 : 1.4, false, pts.length * 2); const lo = path.slice(0, Math.min(wf, n - 1) + 1).map((p, i) => { const f = frame(i); return [p[0] + f[0] * w * k, p[1] + f[1] * w * k, p[2] - 1]; }); tube(ed, lo, .9, false, lo.length * 2); }); const em = new THREE.Mesh(ed.build(), r.style === 'metal' ? mats.chrome : mats.plasticEdge); if (r.style !== 'metal') em.renderOrder = 3; pf.add(em); }
        // the wireform: four wires (two under the ball, two at the sides)
        if (wf < n - 1) {
          const seg = path.slice(Math.max(0, wf - 1));
          const off = (dx, dz) => seg.map((p, j) => { const i = Math.max(0, wf - 1) + j, f = frame(i); return [p[0] + f[0] * dx, p[1] + f[1] * dx, p[2] + dz]; });
          [[-9, 0], [9, 0], [-17, 14], [17, 14]].forEach(([dx, dz]) => tube(wire, off(dx, dz), 1.5, false, seg.length * 3));
          // supports every ~10 points: a post up from the nearest wall (never one standing in a lane) and a bracket across to the wire
          for (let j = 4; j < seg.length - 2; j += 9) { const p = seg[j]; if (p[2] < 14) continue; support(wire, p, r); }
        }
        // the ramp's own posts (from the nearest wall, as the wireform's)
        for (let i = 8; i < wf; i += 14) { const p = path[i]; if (p[2] > 14) support(me('steel'), p, r, w); }
        // the table's extra hangers for this rail ([x, y, z] on the rail → a strut to a point [x2, y2, z2])
        (r.hang || []).forEach(h => { tube(me('brass'), [[h[0], h[1], h[2]], [h[3], h[4], h[5]]], 1.8, false, 4); });
        const metal = r.style === 'metal';
        const fm = new THREE.Mesh(floor.build(), metal ? (art.rampFloor ? art.rampFloor(r) : mats.rampMetal) : r.style === 'tint' ? mats.plasticTint : mats.plasticClear); if (!metal) fm.renderOrder = 2; pf.add(fm);
        const sm = new THREE.Mesh(side.build(), metal ? mats.rampMetal : mats.plasticClear); if (!metal) sm.renderOrder = 3; pf.add(sm);
        if (!wire.empty()) pf.add(new THREE.Mesh(wire.build(), mats.steel));
        railMeshes.push({ r, fm, sm });
      });

      /* a diverter's branch (a wireform from the fork) and its flap: a brass blade on a coil bracket at the fork */
      const diverters = [];
      T.rails.forEach(r => {
        const br = r.branch; if (!br) return;
        const seg = br.path, n = seg.length, wire = Mesher();
        const frame = i => { const a = seg[Math.max(0, i - 1)], b = seg[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; };
        const off = (dx, dz) => seg.map((p, i) => { const f = frame(i); return [p[0] + f[0] * dx, p[1] + f[1] * dx, p[2] + dz]; });
        [[-9, 0], [9, 0], [-17, 14], [17, 14]].forEach(([dx, dz]) => tube(wire, off(dx, dz), 1.5, false, n * 3));
        for (let j = 6; j < n - 2; j += 10) { const p = seg[j]; if (p[2] > 14) support(wire, p, br); }
        pf.add(new THREE.Mesh(wire.build(), mats.steel));
        // the flap: pivots at the fork on the branch's outer side; lies along the main rail (off) or swings across it (on)
        const p0 = seg[0], q1 = seg[Math.min(n - 1, 3)], a = r.path;
        const mt = (() => { let best = 0, bd = 1e9; a.forEach((p, i) => { const d = Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]); if (d < bd) { bd = d; best = i; } }); const u = a[Math.min(a.length - 1, best + 2)], v = a[Math.max(0, best - 2)]; return Math.atan2(u[1] - v[1], u[0] - v[0]); })();
        const bt = Math.atan2(q1[1] - p0[1], q1[0] - p0[0]);
        const grp = new THREE.Group(); grp.position.copy(P(p0[0], p0[1], p0[2] + 2)); pf.add(grp);
        const flap = new THREE.Group(); grp.add(flap);
        const bl = new THREE.Mesh(new THREE.BoxGeometry(46 * S, 20 * S, 2.2 * S), mats.brass); bl.position.set(23 * S, 10 * S, 0); flap.add(bl);
        const hinge = new THREE.Mesh(new THREE.CylinderGeometry(2.6 * S, 2.6 * S, 26 * S, 12), mats.chrome); hinge.position.y = 12 * S; flap.add(hinge);
        // the coil housing on a short arm beside the fork
        const coil = new THREE.Mesh(new THREE.CylinderGeometry(6 * S, 6 * S, 18 * S, 16), mats.brass); coil.position.set(0, 30 * S, 0); grp.add(coil);
        const wrap = new THREE.Mesh(new THREE.CylinderGeometry(6.4 * S, 6.4 * S, 10 * S, 16), new THREE.MeshStandardMaterial({ color: 0x8a3b1c, roughness: .45, metalness: .6 })); wrap.position.set(0, 30 * S, 0); grp.add(wrap);
        // (a group's rotation.y = θ turns its +x onto the playfield's direction θ, as for the targets)
        grp.position.copy(P(p0[0] - Math.cos(mt) * 20, p0[1] - Math.sin(mt) * 20, p0[2] + 2));   // the hinge a little before the fork
        diverters.push({ r, flap, a0: mt, a1: bt });
      });

      /* moving targets (a carriage in a slot: the face rises out of the playfield) */
      const movers = T.movers.map(M => {
        const ex = M.p1[0] - M.p0[0], ey = M.p1[1] - M.p0[1], el = Math.hypot(ex, ey), ang = Math.atan2(ey, ex);
        const slot = new THREE.Mesh(new THREE.BoxGeometry((el + M.w + 10) * S, 1 * S, 9 * S), mats.hole || mats.black); slot.position.copy(P((M.p0[0] + M.p1[0]) / 2, (M.p0[1] + M.p1[1]) / 2, .2)); slot.rotation.y = ang; pf.add(slot);
        const grp = new THREE.Group(); grp.rotation.y = ang; pf.add(grp);
        const face = new THREE.Mesh(new THREE.BoxGeometry((M.w + 2) * S, 26 * S, 5 * S), art.moverMat ? art.moverMat(M) : mats.whitePlastic); face.position.y = 15 * S; grp.add(face);
        const stem = new THREE.Mesh(new THREE.BoxGeometry(8 * S, 8 * S, 7 * S), mats.black); stem.position.y = 3 * S; grp.add(stem);
        const extra = art.moverDeco ? art.moverDeco(THREE, grp, M, S) : null;
        return { M, grp, face, extra, hit: 0 };
      });
      /* up-posts and raised blades */
      const bladeM = new THREE.MeshStandardMaterial({ color: 0xd2a650, metalness: .55, roughness: .32 });
      const lifts = T.lifts.map(L => {
        const grp = new THREE.Group(); pf.add(grp); const lm = Mesher();
        for (let i = 0; i + 1 < L.pts.length; i++) { const a = L.pts[i], b = L.pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); tube(lm, [[a[0], a[1], 25], [b[0], b[1], 25]], 1.6, false, 4); const bx = new THREE.Mesh(new THREE.BoxGeometry(len * S, 24 * S, 3.4 * S), bladeM); bx.position.copy(P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 12)); bx.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); grp.add(bx); }
        L.pts.forEach(p => { cyl(lm, p[0], p[1], 3.6, 30, 0, 14); }); grp.add(new THREE.Mesh(lm.build(), mats.chrome));
        return { L, grp };
      });

      /* flippers */
      const flippers = T.flippers.map(f => {
        const grp = new THREE.Group(); grp.position.copy(P(f.x, f.y, 0));
        const bat = new THREE.Mesh(new THREE.ExtrudeGeometry(flipperShape(f, 2.4), { depth: 17, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1, bevelSegments: 2, curveSegments: 10 }), mats.flipper);
        bat.geometry.scale(S, S, S); bat.rotation.x = -Math.PI / 2; bat.position.y = 3 * S; grp.add(bat);
        // the rubber ring round the bat
        const outl = flipperShape(f, 2.2).getPoints(28).map(p => [p.x, p.y]);
        const rm = Mesher(); tube(rm, outl.map(p => [p[0], p[1], 0]), 3, true, outl.length * 2);
        const rub = new THREE.Mesh(rm.build(), mats.rubberRed); rub.rotation.x = -Math.PI / 2; rub.rotation.z = 0; rub.position.y = 11.5 * S;
        // (the tube was made in the playfield frame: x right, y up-table → flip it into the bat's local frame)
        rub.rotation.set(0, 0, 0); rub.scale.set(1, 1, 1);
        rub.geometry.applyMatrix4(new THREE.Matrix4().makeRotationX(0)); grp.add(rub);
        if (art.flipperTop) { const tp = new THREE.Mesh(new THREE.ShapeGeometry(flipperShape(f, 4)), art.flipperTop(f)); tp.geometry.scale(S, S, S); tp.rotation.x = -Math.PI / 2; tp.position.y = 21.3 * S; grp.add(tp); }
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.2 * S, 4.2 * S, 2 * S, 16), mats.chrome); cap.position.y = 22 * S; grp.add(cap);
        pf.add(grp); return { f, grp };
      });
      // (the rubber's tube is in playfield coordinates relative to the pivot (x right, y up-table, z up): P maps y→−z, which is what
      //  the bat's local frame needs after its own −90° about x — so the rubber group is left unrotated)

      /* the plunger */
      let plunger = null;
      if (T.plunger) {
        const pl = T.plunger, grp = new THREE.Group();
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(8 * S, 8 * S, 10 * S, 20), mats.rubberBlack); tip.rotation.x = Math.PI / 2; tip.position.z = -5 * S; grp.add(tip);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(3.4 * S, 3.4 * S, 130 * S, 12), mats.chrome); rod.rotation.x = Math.PI / 2; rod.position.z = 60 * S; grp.add(rod);
        const spring = Mesher(); const sp = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * Math.PI * 2 * 12; sp.push([Math.cos(t) * 7, Math.sin(t) * 7, 0 + i * .7]); }
        const knob = new THREE.Mesh(new THREE.SphereGeometry(14 * S, 24, 16), art.knobMat || mats.brass); knob.scale.z = 1.5; knob.position.z = 150 * S; grp.add(knob);
        grp.position.copy(P(pl.x, pl.y, 14)); pf.add(grp); plunger = { grp, base: grp.position.clone() };
      }

      /* lamps: the insert faces + their light spill (instanced, coloured by the rules) */
      const lamps = T.lamps;
      const shapeGeo = {
        circle: new THREE.CircleGeometry(1, 28),
        arrow: (() => { const s = new THREE.Shape(); s.moveTo(0, 1); s.lineTo(.62, -.15); s.lineTo(.26, -.15); s.lineTo(.26, -1); s.lineTo(-.26, -1); s.lineTo(-.26, -.15); s.lineTo(-.62, -.15); s.lineTo(0, 1); return new THREE.ShapeGeometry(s); })(),
        tri: (() => { const s = new THREE.Shape(); s.moveTo(0, 1); s.lineTo(.87, -.5); s.lineTo(-.87, -.5); s.lineTo(0, 1); return new THREE.ShapeGeometry(s); })(),
        rect: new THREE.PlaneGeometry(2, 2),
        star: (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .45 : 1; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } return new THREE.ShapeGeometry(s); })(),
      };
      const byShape = {};
      lamps.forEach((l, i) => { const k = shapeGeo[l.shape] ? l.shape : 'circle'; (byShape[k] = byShape[k] || []).push(i); });
      const lampFace = [], lampMeta = new Array(lamps.length);
      const insMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: .96 });
      Object.keys(byShape).forEach(k => {
        const idx = byShape[k], im = new THREE.InstancedMesh(shapeGeo[k], insMat, idx.length); im.renderOrder = 1;
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
        idx.forEach((li, j) => { const l = lamps[li], sz = (l.size || 9) * S; e.set(-Math.PI / 2, 0, (l.rot || 0) * D2R - Math.PI / 2); q.setFromEuler(e); m.compose(P(l.x, l.y, .25), q, new V3(sz * (l.sx || 1), sz * (l.sy || 1), 1)); im.setMatrixAt(j, m); im.setColorAt(j, new THREE.Color(0, 0, 0)); lampMeta[li] = { im, j }; });
        im.instanceMatrix.needsUpdate = true; pf.add(im); lampFace.push(im);
      });
      // the spill: a soft round glow under each insert (additive)
      const glowTex = (() => { const c = canvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
      const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMat, lamps.length); glow.renderOrder = 4;
      { const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); lamps.forEach((l, i) => { const sz = (l.size || 9) * 4.2 * S; m.compose(P(l.x, l.y, .8), q, new V3(sz, sz, 1)); glow.setMatrixAt(i, m); glow.setColorAt(i, new THREE.Color(0, 0, 0)); }); glow.instanceMatrix.needsUpdate = true; }
      pf.add(glow);
      const lampCol = new THREE.Color(), dim = new THREE.Color();
      function setLamps(get) {   // get(i, lamp) → [r, g, b, k] (k: brightness 0…1)
        const used = new Set();
        lamps.forEach((l, i) => {
          const v = get(i, l) || null, base = l.color || [1, 1, 1];
          const k = v ? v[3] : 0, c = v ? v : base;
          // an unlit insert: its own colour, dark (a tinted plastic over a black playfield hole)
          dim.setRGB(base[0] * .15 + .025, base[1] * .15 + .025, base[2] * .15 + .025);
          lampCol.setRGB(c[0], c[1], c[2]).multiplyScalar(.5 + 2.6 * k).lerp(dim, 1 - Math.min(1, k * 1.6));
          const mm = lampMeta[i]; mm.im.setColorAt(mm.j, lampCol); used.add(mm.im);
          lampCol.setRGB(c[0], c[1], c[2]).multiplyScalar(k * (l.glow || .55) * 1.6); glow.setColorAt(i, lampCol);
        });
        used.forEach(im => { im.instanceColor.needsUpdate = true; }); glow.instanceColor.needsUpdate = true;
      }

      /* theme toys and plastics */
      const toys = art.toys ? art.toys(THREE, pf, P, mats, T) : { update() {} };

      /* the merged statics */
      Object.keys(parts).forEach(k => { if (parts[k].empty()) return; const mat = mats[k] || (art.mats && art.mats[k]) || mats.steel; const m = new THREE.Mesh(parts[k].build(), mat); m.castShadow = false; m.receiveShadow = false; if (mat.transparent) m.renderOrder = 3; pf.add(m); });

      /* the cabinet: walnut sides, the front, brass side rails and lockdown bar, the glass; the backbox */
      const cab = new THREE.Group(); pf.add(cab);
      const CW = 34;   // the side walls' thickness (mm)
      const sideH = 110;
      const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), m); b.position.copy(P(x, y, z)); cab.add(b); return b; };
      box(CW, sideH + 60, H + 140, -CW / 2, (H - 120) / 2 + 10, sideH / 2 - 60, mats.wood);
      box(CW, sideH + 60, H + 140, W + CW / 2, (H - 120) / 2 + 10, sideH / 2 - 60, mats.wood);
      box(W + CW * 2, sideH + 60, 40, W / 2, -110, sideH / 2 - 60, mats.wood);
      box(W + CW * 2, sideH + 60, 30, W / 2, H + 15, sideH / 2 - 60, mats.wood);
      box(W + CW * 2, 20, H + 160, W / 2, (H - 120) / 2 + 10, -70, mats.woodDark);
      // brass side rails and the lockdown bar
      box(CW + 6, 10, H + 140, -CW / 2, (H - 120) / 2 + 10, sideH + 5, mats.brass);
      box(CW + 6, 10, H + 140, W + CW / 2, (H - 120) / 2 + 10, sideH + 5, mats.brass);
      const lock = box(W + CW * 2 + 8, 22, 46, W / 2, -112, sideH + 4, mats.brass);
      // the apron (covers the drain end) with its cards
      const apron = Mesher();
      { const sh = new THREE.Shape(); const pts = [[0, -60], [W - 40, -60], [W - 40, 44], [380, 44], [330, 30], [146, 30], [96, 44], [0, 44]]; pts.forEach((p, i) => i ? sh.lineTo(p[0] * S, p[1] * S) : sh.moveTo(p[0] * S, p[1] * S)); const g = new THREE.ExtrudeGeometry(sh, { depth: 3 * S, bevelEnabled: false }); apron.geo(g, mat4(P(0, 0, 30), new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -Math.PI / 2))); g.dispose(); }
      const apronG = apron.build();
      { const ps = apronG.attributes.position, uv = apronG.attributes.uv; for (let i = 0; i < ps.count; i++) uv.setXY(i, ps.getX(i) / S / W, (-ps.getZ(i) / S + 60) / 104); uv.needsUpdate = true; }
      const apronM = new THREE.Mesh(apronG, art.apronMat ? art.apronMat(T) : mats.whitePlastic); pf.add(apronM);
      // the apron's front wall down to the playfield
      box(W - 40, 30, 3, (W - 40) / 2, -58, 15, mats.whitePlastic).parent.remove(cab.children[cab.children.length - 1]);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry((W + 4) * S, (H + 80) * S), mats.glass); glass.rotation.x = -Math.PI / 2; glass.position.copy(P(W / 2, (H - 80) / 2, sideH - 4)); glass.renderOrder = 9; glass.visible = false; pf.add(glass);   // (a full-screen transparent layer that was all but invisible: off)
      // the backbox: a walnut box standing at the top end, the backglass and the display
      const bb = new THREE.Group(); G.add(bb);
      const top = P(W / 2, H + 20, sideH - 60).applyAxisAngle(new V3(1, 0, 0), T.slope * D2R);
      bb.position.copy(top);
      const BW = W + CW * 2 + 10, BH = 520, BD = 120;
      const bx = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), m); b.position.set(x * S, y * S, z * S); bb.add(b); return b; };
      bx(BW, BH, BD, 0, BH / 2, -BD / 2, mats.wood);
      bx(BW + 8, 10, BD + 8, 0, BH + 5, -BD / 2, mats.brass);
      const bgTex = art.backglass ? art.backglass({ lite }) : null;
      const bgl = new THREE.Mesh(new THREE.PlaneGeometry((BW - 50) * S, (BH - 170) * S), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false })); bgl.position.set(0, (BH - 160 + 170) / 2 * S + 40 * S, 1 * S); bb.add(bgl);
      if (bgTex) bgTex.colorSpace = THREE.SRGBColorSpace;
      const dmdC = canvas(opt.dmdW || 768, opt.dmdH || 192), dmdT = new THREE.CanvasTexture(dmdC); dmdT.colorSpace = THREE.SRGBColorSpace; dmdT.generateMipmaps = false; dmdT.minFilter = THREE.LinearFilter;
      const dmd = new THREE.Mesh(new THREE.PlaneGeometry((BW - 140) * S, (BW - 140) / 4 * S), new THREE.MeshBasicMaterial({ map: dmdT, toneMapped: false })); dmd.position.set(0, 75 * S, 2 * S); bb.add(dmd);
      bx(BW - 120, (BW - 120) / 4 + 14, 4, 0, 75, -1, mats.black);
      // short brass feet
      [[-CW, -100], [W + CW, -100], [-CW, H], [W + CW, H]].forEach(([x, y]) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(16 * S, 20 * S, 40 * S, 20), mats.brass); f.position.copy(P(x, y, -100)); pf.add(f); });

      /* balls */
      const ballGeo = new THREE.SphereGeometry(BR * S, lite ? 24 : 40, lite ? 16 : 28);
      const ballMeshes = new Map();
      const shadowTex = (() => { const c = canvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.55, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
      const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
      function ballMesh(id) {
        let o = ballMeshes.get(id); if (o) return o;
        const m = new THREE.Mesh(ballGeo, mats.ball); m.renderOrder = 5;
        const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat); sh.rotation.x = -Math.PI / 2; sh.renderOrder = 1;
        const sh2 = sh.clone();
        pf.add(m); pf.add(sh); pf.add(sh2); o = { m, sh, sh2, q: new THREE.Quaternion() }; ballMeshes.set(id, o); return o;
      }
      const tmpQ = new THREE.Quaternion(), tmpV = new V3();

      /* every frame: copy the physics state onto the meshes */
      function update(world, dt, now) {
        // flippers
        flippers.forEach(o => { o.grp.rotation.y = o.f.a; });
        // balls
        const seen = new Set();
        world.balls.forEach(b => {
          if (b.mode === 'held') return;
          const o = ballMesh(b.id); seen.add(b.id);
          o.m.visible = o.sh.visible = o.sh2.visible = true;
          o.m.position.copy(P(b.x, b.y, b.z + BR));
          // rolling: integrate the spin (table frame → mesh frame: x → x, y → −z, z → y)
          const wx = b.wx, wy = b.wz, wz = -b.wy, w = Math.hypot(wx, wy, wz);
          if (w > 1e-4) { tmpV.set(wx / w, wy / w, wz / w); tmpQ.setFromAxisAngle(tmpV, w * dt); o.m.quaternion.premultiply(tmpQ); }
          // two soft shadows (the GI lamps are many; two offsets read as a real cabinet)
          const hz = b.z, sc = (BR * 2.3 + hz * .5) * S, sx = b.x + 4 + hz * .3, sy = b.y - 6 - hz * .4;
          o.sh.position.copy(P(sx, sy, (b.mode === 'rail' ? b.z : 0) + .5)); o.sh.scale.set(sc, sc * 1.15, 1); o.sh.material.opacity = 1;
          o.sh2.position.copy(P(b.x - 7, b.y + 4, (b.mode === 'rail' ? b.z : 0) + .45)); o.sh2.scale.set(sc * .9, sc, 1);
        });
        ballMeshes.forEach((o, id) => { if (!seen.has(id)) { o.m.visible = o.sh.visible = o.sh2.visible = false; if (!world.balls.some(b => b.id === id)) { pf.remove(o.m); pf.remove(o.sh); pf.remove(o.sh2); ballMeshes.delete(id); } } });
        // bumpers: the ring snaps down when they fire
        bumpers.forEach(o => { const t = now - (o.b.p && o.lastT || 0); o.flash = Math.max(0, o.flash - dt * 7); o.ring.position.y = (31 - 6 * Math.min(1, o.flash * 1.6)) * S; o.capM.emissiveIntensity = .25 + o.flash * 2.4 + (o.lit || 0); });
        // drop targets
        drops.forEach(o => { const want = o.t.down ? -30 : 0; o.y += (want - o.y) * Math.min(1, dt * (o.t.down ? 30 : 14)); o.grp.position.y = o.y * S; });
        targets.forEach(o => { o.hit = Math.max(0, o.hit - dt * 8); o.face.position.z = -o.hit * 2.5 * S; });
        spinners.forEach(o => { o.plate.rotation.x = o.sp.ang; });
        gates.forEach(o => { o.wire.rotation.x = -o.gt.open * 1.2; });
        diverters.forEach(o => { const k = o.r.div; let da = o.a1 - o.a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; o.flap.rotation.y = o.a0 + da * k; });
        movers.forEach(o => { const M = o.M; o.grp.position.copy(P(M.x, M.y, (M.h - 1) * 30)); o.grp.visible = M.h > .01; o.hit = Math.max(0, o.hit - dt * 8); o.face.position.z = -o.hit * 2 * S; if (o.extra && o.extra.update) o.extra.update(M, dt, now); });
        lifts.forEach(o => { o.grp.position.y = (o.L.h - 1) * 31 * S; o.grp.visible = o.L.h > .01; });
        slingMeshes.forEach(o => { const k = Math.max(0, 1 - (world.t - (o.sl.t || -9)) * 14); o.mesh.position.set(0, 0, 0); if (k > 0) { const a = o.sl.a, b = o.sl.b, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); const nx = dy / d, ny = -dx / d; o.mesh.position.copy(P(-nx * k * 3, -ny * k * 3, 0)); } });
        if (plunger && T.plunger) { plunger.grp.position.copy(plunger.base).add(P(0, T.plunger.pos, 0)); }
        toys.update && toys.update(world, dt, now);
      }
      return { G, pf, mats, update, setLamps, bumpers, targets, drops, movers, lifts, diverters, dmd: { canvas: dmdC, tex: dmdT, mesh: dmd }, backbox: bb, P, S, toys, flippers, glass, pfMat, dispose() { G.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } };
    }
    return { build, P, S, Mesher, woodTex };
  }

  root.PinModel = M;
})(typeof self !== 'undefined' ? self : this);
