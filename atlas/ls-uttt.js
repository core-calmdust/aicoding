/* =====================================================================
   Ultimate Tic-Tac-Toe — the lessons on the 3D table (atlas/lessons3d.js DATA.uttt, 2026-12-05).
   board/uttt/lessons.json (the same file as the 2D lessons, progress the full game's 'aicoding-uttt-lessons' { id: { best, clear } }),
   told by レンジリル (the guide of atlas/rules/uttt.js and the 3D puzzles). Every answer and every reason is the 2D's:
   P.ok the right moves, the words of board/uttt/app.js lsWhyText / lsNgText over the board facts of board/uttt/ls-facts.js (UtttLsFacts.fact:
   the board a move wins, where it sends, the opponent's reply r and the board tb it takes; s_force*: the defender's most stubborn
   reply, engine duelReply). The hint frames the small boards board/uttt/app.js lsHintMarks frames (UtttLsFacts.hint — never the answer).
   No coordinates on the 3D board: the answer is the green cell, yours the red one, the opponent's reply r gold; the moves are named
   by a dot of their mark's colour. Texts: board/uttt/i18n-ut.js + i18n-ut-more.js (a sandbox). The 2D's warm-up items (ramp) are left
   out, as the other 3D lessons.
   AtlasLsUttt.make(H) → the DATA object (H: the helpers of lessons3d.js — getJ, J, put, L, fill).
   ===================================================================== */
(function () {
  'use strict';
  const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const TURN = { ja: '{c}の番です。', en: '{c} to move.', zh: '轮到{c}。', 'zh-TW': '輪到{c}。', ko: '{c} 차례입니다.', es: 'Juega {c}.', fr: '{c} au trait.', pt: 'Joga {c}.', de: '{c} ist am Zug.', ru: 'Ход: {c}.', tr: 'Sıra {c} tarafında.', id: 'Giliran {c}.', hi: '{c} की बारी।', ar: 'دور {c}.' };
  const SPOT = k => `<i class="ls-spot ${k}"></i>`;
  const js = u => new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  function make(H) {
    const { getJ, J, put, fill } = H;
    const D = {
      LKEY: 'aicoding-uttt-lessons', data: null, I: null,
      load() {
        const ld = u => fetch(u).then(r => r.text()).catch(() => '');
        return this.p || (this.p = Promise.all([getJ('../board/uttt/lessons.json?v=1'), ld('../board/uttt/i18n-ut.js?v=2'), ld('../board/uttt/i18n-ut-more.js?v=3'),
          window.UtttEngine ? null : js('../board/uttt/engine.js?v=2'), window.UtttLsFacts ? null : js('../board/uttt/ls-facts.js?v=1')])
          .then(([d, a, b]) => { const w = { I18N: {} }; LANGS.forEach(l => { w.I18N[l] = {}; });
            for (const tx of [a, b]) { try { new Function('window', 'I18N', tx)(w, w.I18N); } catch (e) { console.warn('[lessons3d] uttt texts', e); } }
            this.I = w.I18N; this.data = d; return this; })
          .catch(e => { this.p = null; throw e; }));
      },
      tx(k, lang, v) { const I = this.I || {}; let x = I[lang] && I[lang][k]; if (x === undefined) x = I.en && I.en[k]; if (x === undefined) x = (I.ja && I.ja[k]) || ''; return v && typeof x === 'string' ? fill(x, v) : x; },
      mini: sp => window.AtlasMini && AtlasMini.uttt ? AtlasMini.uttt(sp) : '',
      list(kind, lang) {
        if (kind === 'open') return [];
        const d = this.data, pr = J(this.LKEY, {});
        return d.steps.map((s, i) => ({ key: String(i), cat: s.course, catName: this.tx('course.' + s.course, lang) || s.course, title: this.tx('ls.' + s.id + '.title', lang), sub: this.tx('ls.' + s.id + '.sub', lang),
          svg: s.problems && s.problems[0] ? this.mini(s.problems[0].s) : '', st: pr[s.id] ? (pr[s.id].clear ? 'pass' : 'try') : '', full: false }));
      },
      // the values of a lesson text (board/uttt/app.js lsVals): x your move, m the answer, b the board of your move, t where it sends, r the
      // opponent's reply, tb the board that reply takes; rp: the reply to show in gold
      vals(id, spec, u, best, lang) {
        const E = window.UtttEngine, F = window.UtttLsFacts.fact(E, id, spec, u), bn = this.tx('bname', lang) || [];
        const v = { x: SPOT('ng'), m: SPOT('ok'), b: bn[E.mB(u)] || '', t: F.t >= 0 ? bn[F.t] || '' : this.tx('ls.anywhere', lang), t0: F.t, r: F.r != null ? SPOT('hl') : '', tb: F.tb != null ? bn[F.tb] || '' : '', k: F.k, rp: F.r != null ? F.r : null, tbI: F.tb != null ? F.tb : null };
        return v;
      },
      why(id, spec, u, lang) { const v = this.vals(id, spec, u, u, lang); v.m = SPOT('ok'); return this.tx('ls.' + id + '.why', lang, v); },
      ngText(id, spec, u, best, lang) {
        const E = window.UtttEngine, v = this.vals(id, spec, u, best, lang);
        if (/^s_force/.test(id) && v.k === 'slow') {   // the defender's most stubborn reply after the wrong move (the exact prover)
          const n = id === 's_force2' ? 2 : 3, q = E.Pos.from(spec).play(u), R = E.duelReply(q.spec(), [], n - 1);
          if (R && R.move != null && R.move >= 0) { v.r = SPOT('hl'); v.rp = R.move; } else v.r = ''; v.n = n - 1;
        }
        const k = v.k === 'take' && v.t0 < 0 ? 'takeFree' : v.k === 'miss' && id === 'b_big' ? 'missBig' : v.k;
        let main = this.tx('ls.ng.' + k, lang, v); if (!main || /^ls\.ng\./.test(main)) main = this.tx('ls.ng.ok', lang, v);
        return { html: main + ' ' + this.tx('ls.ng.ans', lang, v), rp: /^(lose|take|takeFree|slow)$/.test(k) ? v.rp : null };   // (gold: only a reply the words name)
      },
      lesson(key, lang) {
        const d = this.data, s = d.steps[+key]; if (!s) return null;
        const id = s.id, T = (k, v) => this.tx('ls.' + id + '.' + k, lang, v), nm = c => this.tx(c === 2 ? 'p2' : 'p1', lang) || (c === 2 ? '○' : '×');
        const probs = s.problems.map(P => {
          const me = P.s.side === 2 ? 2 : 1, E = window.UtttEngine, h = window.UtttLsFacts.hint(E, id, P.s);
          const o = { pos: { spec: P.s, me }, kind: 'best', P, ans: P.best, ok: P.ok.slice(), own: false, ckls: true,
            hintMk: (h.zones || []).map(b => ({ zone: b, cls: h.ng ? 'ng' : 'hl' })),
            ask: '<b>' + fill(TURN[lang] || TURN.en, { c: nm(me) }) + '</b> ' + T('goal'), hintTx: T('hint') };
          o.good = u => { o._rp = null; return this.why(id, P.s, u == null ? P.best : u, lang); };
          o.ng = u => { if (u == null || P.ok.includes(u)) { const L = E.Pos.from(P.s).moves().filter(x => !P.ok.includes(x)); u = L[0]; }   // (asked for the answer itself: the words for a wrong move)
            if (u == null) return ''; const r = this.ngText(id, P.s, u, P.best, lang); o._rp = r.rp; return r.html; };
          return o;
        });
        return { id, title: T('title'), intro: T('intro'), ramp: null, RU: () => '', probs,
          save: pts => { const pr = J(this.LKEY, {}), o = pr[id] || { best: 0, clear: false }, pass = pts >= 75; pr[id] = { best: Math.max(o.best || 0, pts), clear: !!o.clear || pass }; put(this.LKEY, pr); return pass; } };
      },
      points(P, u) { return P.ok.includes(u) ? 20 : 0; },   // (= board/uttt/app.js problemPoints: every problem has its answer set, 20 points)
      introPos(c) { const s = this.data.steps.find(x => x.id === c.id), P = s && s.problems && s.problems[0]; return P ? { pos: { spec: P.s, me: P.s.side === 2 ? 2 : 1, lock: true } } : null; },
    };
    return D;
  }
  const API = { make };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AtlasLsUttt = API;
})();
