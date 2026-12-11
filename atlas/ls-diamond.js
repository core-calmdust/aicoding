/* =====================================================================
   ダイヤモンドゲーム — the lessons on the 3D table (atlas/lessons3d.js DATA.diamond, 2026-11-30 担当G).
   The same lessons, words and board facts as the 2D page: board/diamond/lessons.json + board/diamond/lessons.js (DiaLessons),
   told by ビーダマライム / Marblob (the guide of atlas/rules/diamond.js). Progress is shared with the 2D page:
   'aicoding-diamond-lessons' { id: { best (right answers of 5), clear } }. The board shows no coordinates: the right
   move is the green road, yours the red one; the hint rings holes or marbles, never the answer itself.
   AtlasLsDiamond.make(H) → the DATA object (H: the helpers of lessons3d.js — getJ, J, put, fill).
   ===================================================================== */
(function () {
  'use strict';
  const loadJs = (u, ok) => ok() ? Promise.resolve() : new Promise(res => { const sc = document.createElement('script'); sc.src = u; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
  function make(H) {
    const { getJ, J, put } = H;
    const D = {
      LKEY: 'aicoding-diamond-lessons', data: null, I: null,
      load() {
        return this.p || (this.p = Promise.all([getJ('../board/diamond/lessons.json?v=1'), loadJs('../board/diamond/lessons.js?v=1', () => !!window.DiaLessons), loadJs('../board/diamond/engine.js?v=4', () => !!window.DiamondEngine)])
          .then(([d]) => { this.data = d; this.I = window.DiaLessons ? DiaLessons.X : {}; return this; })
          .catch(e => { this.p = null; throw e; }));
      },
      tx(k, lang, v) { return window.DiaLessons ? DiaLessons.t(lang, k, v) : k; },
      mini: spec => window.AtlasMini && AtlasMini.diamond ? AtlasMini.diamond(spec) : '',
      list(kind, lang) {
        if (kind === 'open') return [];
        const pr = J(this.LKEY, {});
        return this.data.steps.map((s, i) => ({ key: String(i), cat: s.course, catName: this.tx('course.' + s.course, lang), title: this.tx('ls.' + s.id + '.title', lang), sub: this.tx('ls.' + s.id + '.sub', lang),
          svg: s.problems[0] ? this.mini(s.problems[0].s) : '', st: pr[s.id] ? (pr[s.id].clear ? 'pass' : 'try') : '', full: false }));
      },
      lesson(key, lang) {
        const s = this.data.steps[+key]; if (!s) return null;
        const E = window.DiamondEngine, L = window.DiaLessons, id = s.id, T = k => this.tx('ls.' + id + '.' + k, lang);
        const probs = s.problems.map(P => ({
          pos: { spec: P.s, me: 0 }, kind: 'best', P, ans: P.best, ok: P.ok.slice(), own: true, ckls: true, dHint: true,
          hint: L.hintPts(E, id, P), ask: this.tx('ls.' + id + '.goal', lang, { N: P.N }), hintTx: L.hintTx(id, P, lang),
          good: u => L.say(E, id, P, u == null ? P.best : u, lang).html,
          ng: u => { if (u == null || P.ok.includes(u)) u = E.moves(L.state(E, P.s), 0).map(m => m.f + '.' + m.t).find(x => !P.ok.includes(x)); return L.say(E, id, P, u, lang).html; },
        }));
        return { id, title: T('title'), intro: T('intro'), ramp: null, RU: () => '', probs,
          save: pts => { const pr = J(this.LKEY, {}), o = pr[id] || { best: 0, clear: false }, k = Math.round(pts / 20), pass = k >= 4; pr[id] = { best: Math.max(o.best || 0, k), clear: !!o.clear || pass }; put(this.LKEY, pr); return pass; } };
      },
      points(P, u) { return P.ok.includes(u) ? 20 : 0; },
      introPos(c) { const s = this.data.steps.find(x => x.id === c.id), P = s && s.problems[0]; return P ? { pos: { spec: P.s, me: 0, lock: true } } : null; },
    };
    return D;
  }
  const API = { make };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AtlasLsDiamond = API;
})();
