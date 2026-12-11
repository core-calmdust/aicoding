/* =====================================================================
   Breakthrough — the lessons on the 3D table (atlas/lessons3d.js DATA.breakthrough, 2026-12-05).
   board/breakthrough/lessons.json (the same file as the 2D lessons, progress the full game's 'aicoding-breakthrough-lessons'
   { id: { best, clear } }), told by ビショパカ (Bishpaca, the guide of atlas/rules/breakthrough.js and the 3D puzzles
   atlas/games/breakthrough-pz.js: calm and polite, a soft 「パカ」 only when something goes well).
   Every answer and every reason is the 2D's, fixed by the engine's exact solver (board/breakthrough/tools/gen_content.js →
   verify_content.js): P.ok the one right move, P.ng[move] = { k, r, n } what the opponent does after a wrong move —
   recap (takes back with r) · nocap (no capture) · lose (r starts a breakthrough in n) · esc / escT (r blocks / takes and no win
   within n is left) · slow (still a win, but r makes it take n) · turn (r answers and the opponent breaks through in n) · lost
   (r reaches the goal). P.look = the pieces the hint rings (never the answer alone).
   No coordinates on the 3D board: the answer is the green move, yours the red one, the opponent's reply r gold.
   Other languages: the 2D words (board/breakthrough/i18n-bt.js) with the moves named by their marks (a dot of the mark's colour).
   AtlasLsBreakthrough.make(H) → the DATA object (H: the helpers of lessons3d.js — getJ, J, put, L, fill).
   ===================================================================== */
(function () {
  'use strict';
  const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  // ---------- ビショパカ's words (ja) ----------
  const JA = {
    intro: {
      b_cap: 'こんにちは、ビショパカです。まずは<b>ただで取る</b>練習から始めましょう。相手の駒は<b>斜め前</b>にあるときだけ取れます。<br>取れる駒が2つ以上あるときは、取ったマスの斜め前に相手の駒がいないか確かめてください。いれば、すぐに取り返されてしまいます。',
      b_stop: '今度は守りです。相手の駒がキミの陣地の近くまで来たら、放っておくと数手でゴールされてしまいます。<br>止めるときは<b>どの駒で取るか</b>まで考えましょう。取ったあとに守りの穴が空くと、そこから別の駒に入られます。',
      b_win2: 'ゴールの一歩手前まで来た駒は、次の手で必ずゴールできます。<br>ですから<b>取られずにその段まで進めれば</b>勝ちです。進んだ先の斜め前に、相手の駒がいないマスを探してみてください。',
      s_break: 'ここからは<b>作戦</b>のレッスンです。駒1つだけでは、相手の前進は止められません。横を回られるか、正面から斜めにすり抜けられてしまうんです（考案者の解説より）。<br>攻める側は、<b>守り手が足りない場所に駒を集める</b>と突破できます。',
      s_wall: '横に並んだ駒、縦に並んだ駒の列は、相手がすり抜けられない形です。斜めの並びはすり抜けられやすいんです（考案者の解説より）。<br>取れないときは、<b>入ってくる道をふさぐ</b>手で守りましょう。',
      s_trade: '取り返される取り方でも、損とは限りません。<b>交換で相手の守り手を減らせば</b>、残った駒が抜けていけることがあります。<br>1つ対1つの交換で守りの形を崩す、その一手を探してみましょう。',
      s_tempo: 'ブレイクスルーには<b>パスがありません</b>。終盤は、形を崩さずに指せる手、<b>手待ち</b>を多く持つほうが有利です。<br>手番を渡すと、相手は先に形を崩すしかなくなります。これをツークツワンクといいます。',
      s_race: '守りが崩れたら、あとは<b>競走</b>です。前に相手の駒が1つもない駒は、もう止められません。<br><b>ゴールまでの段数</b>を数えて、自分が先に着くか、相手の駒を止める必要があるかを読みましょう。',
    },
    ask: {
      b_cap: ['<b>{c}の番です。</b>取り返されない取り方はどれでしょう？', '<b>{c}の番です。</b>取ったあとのマスの斜め前、空いているのはどの取り方ですか？', '<b>{c}の番です。</b>ただで1つ得する取り方を探してください。', '<b>{c}の番です。</b>取れる駒を見比べて、安全な1つを選びましょう。'],
      b_stop: ['<b>{c}の番です。</b>突破されない手はどれでしょう？', '<b>{c}の番です。</b>迫ってくる駒を止める、ただ一つの手を探してください。', '<b>{c}の番です。</b>どの駒で取れば、守りが続きますか？', '<b>{c}の番です。</b>自陣に近い相手の駒をよく見て、守りの手を選びましょう。'],
      b_win2: ['<b>{c}の番です。</b>2手で突破できる手はどれでしょう？', '<b>{c}の番です。</b>取られずにゴールの一歩手前へ進める駒を探してください。', '<b>{c}の番です。</b>進んだ先で取られないマスはどこですか？', '<b>{c}の番です。</b>次でゴールに届く一歩を選びましょう。'],
      s_break: ['<b>{c}の番です。</b>{n}手で突破できる最初の一手はどれでしょう？', '<b>{c}の番です。</b>守り手が足りない場所を見つけて、{n}手で突破してください。', '<b>{c}の番です。</b>攻め手と守り手を数えて、{n}手で抜ける一手を探しましょう。'],
      s_wall: ['<b>{c}の番です。</b>突破されない手はどれでしょう？', '<b>{c}の番です。</b>相手がすり抜けてくる道をふさぐ手を探してください。', '<b>{c}の番です。</b>守りの列に穴が空かない手はどれですか？'],
      s_trade: ['<b>{c}の番です。</b>{n}手で突破できる最初の一手はどれでしょう？', '<b>{c}の番です。</b>交換で守り手を減らして、{n}手で突破してください。', '<b>{c}の番です。</b>取り返されても道が開く取り方を探しましょう。'],
      s_tempo: ['<b>{c}の番です。</b>{n}手で勝てる最初の一手はどれでしょう？', '<b>{c}の番です。</b>形を崩さずに手番を渡す一手を探してください。', '<b>{c}の番です。</b>相手が先に崩れるしかなくなる手はどれですか？'],
      s_race: ['<b>{c}の番です。</b>{n}手で勝てる最初の一手はどれでしょう？', '<b>{c}の番です。</b>ゴールまでの段数を数えて、{n}手で勝ちきってください。', '<b>{c}の番です。</b>競走に勝つ一手、相手を止める一手、どちらが必要でしょう？'],
    },
    askLast: {
      b_cap: ['<b>{c}の番です。</b>これが最後の問題です。取り返されない取り方を選んでください。'],
      b_stop: ['<b>{c}の番です。</b>最後の問題です。突破を止める手を見つけてください。'],
      b_win2: ['<b>{c}の番です。</b>最後の問題です。取られずに進める一歩はどれでしょう？'],
      s_break: ['<b>{c}の番です。</b>最後の問題です。{n}手で突破する道を読みきってください。'],
      s_wall: ['<b>{c}の番です。</b>最後の問題です。すき間をふさぐ一手を探しましょう。'],
      s_trade: ['<b>{c}の番です。</b>最後の問題です。道を開く交換を見つけてください。'],
      s_tempo: ['<b>{c}の番です。</b>最後の問題です。手番を渡して、{n}手で勝ちましょう。'],
      s_race: ['<b>{c}の番です。</b>最後の問題です。段数を数えて、競走に勝ちきってください。'],
    },
    hint: {
      b_cap: ['金の輪の駒を見てください。取ったあと、そのマスの斜め前に相手の駒はいますか？', '取れる駒はいくつかあります。金の輪のあたりで、取り返しが来ない取り方を探しましょう。'],
      b_stop: ['金の輪の駒が、キミの陣地に迫っています。どの駒で止めれば、守りに穴が空きませんか？', '迫ってくる駒は取るほかに止められません。取ったあと、別の駒に入られないかも確かめてください。'],
      b_win2: ['金の輪の駒を見てください。進んだ先の斜め前に、相手の駒がいないマスはどこでしょう？', '相手の守り手が届かない段を探すと、道が見えてきます。'],
      s_break: ['金の輪の駒のまわりで、攻め手と守り手の数を比べてみてください。', '守り手が1つしかない場所があれば、そこに2つで向かうと抜けられます。'],
      s_wall: ['金の輪の駒が、すり抜けをねらっています。どのマスがふさがれば止まるでしょう？', '横か縦に並べると、相手は通れません。斜めのすき間を探してください。'],
      s_trade: ['金の輪の駒を見てください。取り返されたあと、どの守り手がいなくなりますか？', '1つ対1つの交換で、守りの形に穴が空く場所を探しましょう。'],
      s_tempo: ['金の輪のあたりは、どちらも先に動きたくない形です。戦いから離れた駒で、形を崩さずに指せる手は？', '相手の番にしたとき、相手のどの手も形を崩すことになれば成功です。'],
      s_race: ['金の輪の駒の、ゴールまでの段数を数えてみてください。相手の先頭とどちらが近いでしょう？', 'ただ進むだけで間に合うか、先に相手の駒を止めるべきか、段数で決まります。'],
    },
    cheer: ['お見事です、パカ。', '正解です。', 'さすがです、パカ。', 'いい一手ですね。', 'その通りです。', 'よく読めました、パカ。'],
    push: ['この調子で、次の問題へ進みましょう。', '次の局面も、同じ見方で考えてみてください。', '目が慣れてきましたね。もう1問どうぞ。', 'いい流れです。次も落ち着いていきましょう。'],
    soft: ['大丈夫です。ここで覚えておきましょう。', 'よくある見落としです。一緒に確かめましょう。', 'ここは見落としやすいところです。盤をもう一度見てみましょう。', '気にしなくて大丈夫です。理由を見てみましょう。'],
    w: {
      b_cap: ['緑の取り方なら、取ったマスの斜め前に相手の駒がいません。ただで1つ得しました。', 'この取り方は取り返されません。駒の数で一歩リードです。'],
      b_stop: ['これで迫ってきた駒が止まりました。ほかの手では、どれも間に合わないんです。', 'ただ一つの守りを見つけましたね。守りの列にも穴が空いていません。'],
      b_win2: ['取られない段まで進めたので、次の手で必ずゴールできます。', 'その一歩には相手の守り手が届きません。次で突破です。'],
      s_break: ['守り手より多い攻め手で向かったので、{n}手で突破できます。', 'その一手から{n}手で抜けられます。守り手が足りない場所を、うまく突けました。'],
      s_wall: ['すり抜けられる道がふさがりました。これで守りが続きます。', '並んだ列はすり抜けられません。ただ一つの守りです。'],
      s_trade: ['取り返されても守り手が1つ減って、{n}手で突破できます。', 'その交換で守りの形が崩れました。残った駒が{n}手で抜けていきます。'],
      s_tempo: ['形を崩さずに手番を渡せたので、相手が先に崩れるしかありません。{n}手で勝てます。', '上手な手待ちです。パスのないゲームならではの勝ち方ですね。'],
      s_race: ['段数を数えると、こちらが先に着きます。{n}手で勝ちです。', '競走を読みきりましたね。{n}手でゴールに届きます。'],
    },
    // a wrong move: what the opponent's gold reply does (the 2D's P.ng facts); 赤 = your move, 緑 = the answer
    n: {
      recap: ['赤の手で取ると、金色の手ですぐに取り返されてしまいます。緑の手なら、取ったあとの斜め前に相手の駒がいません。', '赤の取り方は、金色の手で取り返されます。差し引きゼロです。緑の取り方なら、ただで1つ得します。'],
      nocap: ['赤の手では、駒を取れていません。緑の手なら、取り返されずに1つ取れます。', '赤の手は取りではありませんでした。緑の手が、ただで取れる手です。'],
      lose: ['赤の手のあと、相手は金色の手から{n}手で突破してしまいます。緑の手が、ただ一つの守りです。', '赤の手では守りが間に合いません。金色の手から{n}手で突破されます。止められるのは緑の手だけです。'],
      esc: ['赤の手には、相手が金色の手で応じて守りが間に合います。{n}手では突破できません。緑の手から読んでみてください。', '赤の手だと、金色の受けで道がふさがります。{n}手以内には届かないんです。緑の手なら抜けられます。'],
      escT: ['赤の手には、相手が金色の手で取ってきて、攻め手が足りなくなります。{n}手では突破できません。緑の手なら届きます。', '赤の手のあと、金色の手で攻めの駒を取られます。そこから{n}手では抜けられません。緑の手を見てください。'],
      slow: ['赤の手でも勝てますが、相手が金色の手で粘ると{n}手かかります。緑の手がいちばんの近道です。', '赤の手も悪くはありません。ただ金色の受けで{n}手かかってしまいます。緑の手なら、もっと早く届きます。'],
      turn: ['赤の手のあと、相手が金色の手で応じて、逆に相手が{n}手で突破してしまいます。緑の手が正解です。', '赤の手では攻めが遅れて、金色の手から相手に{n}手で抜けられます。緑の手を見てください。'],
      lost: ['赤の手のあと、相手が金色の手でゴールしてしまいます。緑の手が正解です。', '赤の手では間に合わず、金色の手で突破されます。先に緑の手が必要でした。'],
      gen: ['赤の手は正解ではありません。緑の手を見てください。'],
    },
  };
  const SPOT = k => `<i class="ls-spot ${k}"></i>`;
  function voice(seed) {   // each list in its own order per lesson (the permutation numbered by the seed), a line never twice in a lesson while unused ones are left
    const used = new Set(), perm = new Map();
    const order = list => { let o = perm.get(list); if (o) return o; const n = list.length; let F = 1; for (let i = 2; i <= n; i++) F *= i;
      let r = (seed * 37 + n * 11) % F; const rest = list.slice(); o = [];
      for (let i = n; i > 0; i--) { F /= i; const j = Math.floor(r / F); r %= F; o.push(rest.splice(j, 1)[0]); }
      perm.set(list, o); return o; };
    return { v(list) { const o = order(list), x = o.find(t => !used.has(t)) || o[0]; used.add(x); return x; } };
  }
  const fill0 = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => v[k] !== undefined ? v[k] : m);
  const NAMES = { ja: ['白', '黒'] };
  // the words for move u: { right, rp, html } (ja: ビショパカ's; else the 2D words, the moves named by their marks). tx: the 2D text getter, V: the voice
  function words(id, P, u, lang, tx, V, last) {
    const right = P.ok.includes(u), n = P.k || 0;
    if (right) {
      if (lang === 'ja') return { right, rp: null, html: `${V.v(JA.cheer)} ${fill0(V.v(JA.w[id]), { n })}${last ? '' : ' ' + V.v(JA.push)}` };
      return { right, rp: null, html: tx('ls.' + id + '.why', lang, { m: SPOT('ok'), n }) };
    }
    const f = (P.ng && P.ng[u]) || { k: 'gen' }, rp = f.r != null && f.r >= 0 ? f.r : null, v = { n: f.n != null ? f.n : n };
    if (lang === 'ja') return { right, rp, html: `${V.v(JA.soft)} ${fill0(V.v(JA.n[f.k] || JA.n.gen), v)}` };
    return { right, rp, html: tx('ls.ng.' + f.k, lang, Object.assign(v, { x: SPOT('ng'), r: SPOT('hl'), m: SPOT('ok') })) };
  }
  function make(H) {
    const { getJ, J, put, fill } = H;
    const D = {
      LKEY: 'aicoding-breakthrough-lessons', data: null, I: null, JA,
      load() {
        const ld = u => fetch(u).then(r => r.text()).catch(() => '');
        return this.p || (this.p = Promise.all([getJ('../board/breakthrough/lessons.json?v=1'), ld('../board/breakthrough/i18n-bt.js?v=2')])
          .then(([d, a]) => { const w = { I18N: {} }; LANGS.forEach(l => { w.I18N[l] = {}; }); try { new Function('window', 'I18N', a)(w, w.I18N); } catch (e) { console.warn('[lessons3d] breakthrough texts', e); }
            this.I = w.I18N; this.data = d; return this; })
          .catch(e => { this.p = null; throw e; }));
      },
      tx(k, lang, v) { const I = this.I || {}; let x = I[lang] && I[lang][k]; if (x === undefined) x = I.en && I.en[k]; if (x === undefined) x = (I.ja && I.ja[k]) || ''; return v ? fill(x, v) : x; },
      mini: sp => window.AtlasMini && AtlasMini.breakthrough ? AtlasMini.breakthrough(sp) : '',
      list(kind, lang) {
        if (kind === 'open') return [];
        const d = this.data, pr = J(this.LKEY, {});
        return d.steps.map((s, i) => ({ key: String(i), cat: s.course, catName: this.tx('course.' + s.course, lang) || s.course, title: this.tx('ls.' + s.id + '.title', lang), sub: this.tx('ls.' + s.id + '.sub', lang),
          svg: s.problems && s.problems[0] ? this.mini(s.problems[0].s) : '', st: pr[s.id] ? (pr[s.id].clear ? 'pass' : 'try') : '', full: false }));
      },
      lesson(key, lang) {
        const d = this.data, s = d.steps[+key]; if (!s) return null;
        const ja = lang === 'ja', id = s.id, V = voice(+key * 3 + 5), N = s.problems.length;
        const T = (k, v) => this.tx('ls.' + id + '.' + k, lang, v), tx = (k, l, v) => this.tx(k, l, v);
        const probs = s.problems.map((P, pi) => {
          const last = pi === N - 1, me = P.s.side === 2 ? 2 : 1, c = (NAMES.ja)[me - 1], n = P.k || 0;
          const o = { pos: { spec: P.s, me }, kind: 'best', P, ans: P.best, ok: P.ok.slice(), own: ja, ckls: true, dHint: true, hint: (P.look || []).slice(),
            ask: ja ? fill0(V.v(last ? JA.askLast[id] : JA.ask[id]), { c, n }) : T('goal', { n }), hintTx: ja ? V.v(JA.hint[id]) : T('hint') };
          o.good = u => { o._rp = null; return words(id, P, u == null ? P.best : u, lang, tx, V, last).html; };
          o.ng = u => { if (u == null || P.ok.includes(u)) u = Object.keys(P.ng || {}).map(Number)[0];   // (asked for the answer itself: the words for a wrong move)
            const r = words(id, P, u, lang, tx, V, last); o._rp = r.rp; return r.html; };   // (gold: the opponent's reply the words name)
          return o;
        });
        return { id, title: T('title'), intro: ja ? JA.intro[id] : T('intro'), ramp: null, RU: () => '', probs,
          save: pts => { const pr = J(this.LKEY, {}), o = pr[id] || { best: 0, clear: false }, pass = pts >= 75; pr[id] = { best: Math.max(o.best || 0, pts), clear: !!o.clear || pass }; put(this.LKEY, pr); return pass; } };
      },
      points(P, u) { return P.ok.includes(u) ? 20 : 0; },   // (= board/breakthrough/app.js: one right move per problem, 20 points)
      introPos(c) { const s = this.data.steps.find(x => x.id === c.id), P = s && s.problems && s.problems[0]; return P ? { pos: { spec: P.s, me: P.s.side === 2 ? 2 : 1, lock: true } } : null; },
    };
    return D;
  }
  const API = { make, JA, words };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AtlasLsBreakthrough = API;
})();
