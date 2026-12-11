/* =====================================================================
   チャトラジ（4人制チャトランガ）on the portal's 3D table.
   · The board card: AI strength Lv.1–15, the rule (sizes): 1 同盟戦・棒サイコロ · 2 同盟戦・6面サイコロ · 3 同盟戦・サイコロなし ·
     4 4人ばらばら・点数戦.
   · Table play: start(ctx) plays with ../board/chaturaji/engine.js on the page and ../board/chaturaji/worker.js for the AI. You are red; your
     partner (green) and the two enemies are AIs (みんなで: every army on this device). The board turns so that your army is
     in front of you. Each turn: tap the long dice (or the roll button beside them) — they tumble onto the frame beside the
     army whose turn it is — then tap a glowing piece and a square. The end-turn button sits beside the dice too.
   · Moves: the piece lifts and glides (the horse and the boat leap in an arc), a taken piece topples and sinks, a king's fall
     rings a low gong, the boat triumph sends ripples through the sunk boats, a throne glows in its army's colour.
   · Puzzle / lesson mode (ctx.pz, atlas/puzzles.js 'ch', atlas/lessons3d.js): api.pz.
   Board, pieces, dice: atlas/models/chaturaji.js (Table3D.BOARDS / PIECES.chaturaji, Table3D.chaturaji).
   ===================================================================== */
(function () {
  'use strict';
  const BASE = '../board/chaturaji/', VER = '?v=4';
  // (2026-12-05 ユーザー「一人で二つ操作するモードが欲しい」) 5: the partnership game with stick dice, you playing red and green
  const SIZES = [1, 2, 3, 4, 5], RULE_OF = { 1: 'biruni', 2: 'cube', 3: 'nodice', 4: 'ffa', 5: 'biruni' }, DUO = 5;
  const I = () => window.CHT_I18N || {};
  const tr = (k, l, v) => { const o = I()[k]; let s = o ? (o[l] || o.en || o.ja) : k; if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => v[x] !== undefined ? v[x] : ''); return s; };
  const PL = { ja: 'ルール', en: 'Rules', zh: '规则', 'zh-TW': '規則', ko: '규칙', es: 'Reglas', fr: 'Règles', pt: 'Regras', de: 'Regeln', ru: 'Правила', tr: 'Kurallar', id: 'Aturan', hi: 'नियम', ar: 'القواعد' };
  const sizeName = (z, l) => tr('rule.s.' + (+z === DUO ? 'duo' : RULE_OF[z] || 'biruni'), l);
  // the rule list (five: a pulldown with a line each — adapter.sizePick / optInfo)
  const optInfo = (sid, v, l) => sid === 'bvSize' ? { name: tr(+v === DUO ? 'rule.duo' : 'rule.' + (RULE_OF[v] || 'biruni'), l), sub: tr(+v === DUO ? 'rule.duo.d' : 'rule.' + (RULE_OF[v] || 'biruni') + '.d', l) } : null;   // (short: the card's rule row has room for four only so — 2026-12-04 review)
  const LVD = {
    ja: ['駒の動かし方を覚えるところから', '王を守ることを覚えた人に', 'サイコロの確率を読める人に', '強い人向け。相手の次の目まで読む'],
    en: ['For learning how the pieces move', 'Once you keep your king safe', 'For players who read the odds of the dice', 'For strong players: it reads the next throws'],
    zh: ['从学习走法开始', '适合学会护王的人', '适合会算骰子概率的人', '高手向，会推算对手的下一掷'], 'zh-TW': ['從學習走法開始', '適合學會護王的人', '適合會算骰子機率的人', '高手向，會推算對手的下一擲'],
    ko: ['말 움직임을 익히는 단계', '왕을 지킬 줄 알게 되면', '주사위 확률을 읽는 사람에게', '강한 사람용. 상대의 다음 눈까지 읽음'],
    es: ['Para aprender a mover', 'Cuando ya proteges al rey', 'Para quien lee las probabilidades', 'Para fuertes: calcula las tiradas rivales'],
    fr: ['Pour apprendre les déplacements', 'Quand tu protèges ton roi', 'Pour qui lit les chances des dés', 'Pour joueurs forts : calcule les lancers adverses'],
    pt: ['Para aprender a mover', 'Quando já protege o rei', 'Para quem lê as chances dos dados', 'Para fortes: calcula as jogadas rivais'],
    de: ['Zum Lernen der Züge', 'Wenn du deinen König schützt', 'Für alle, die Würfelchancen lesen', 'Für Starke: rechnet die nächsten Würfe'],
    ru: ['Чтобы освоить ходы', 'Когда умеете беречь короля', 'Для тех, кто считает шансы костей', 'Для сильных: считает броски соперников'],
    tr: ['Hamleleri öğrenmek için', 'Şahını korumayı öğrenince', 'Zar olasılığını okuyanlara', 'Güçlüler için: rakibin zarlarını hesaplar'],
    id: ['Untuk belajar cara jalan', 'Saat sudah bisa menjaga raja', 'Untuk yang membaca peluang dadu', 'Untuk pemain kuat: menghitung lemparan lawan'],
    hi: ['चलना सीखने के लिए', 'जब राजा बचाना आ जाए', 'पासों की संभावना पढ़ने वालों के लिए', 'मज़बूत खिलाड़ियों के लिए: विरोधी के पासे सोचता है'],
    ar: ['لتعلّم التحريك', 'حين تتقن حماية الملك', 'لمن يقرأ احتمالات النرد', 'للأقوياء: يحسب رميات الخصم'],
  };
  // the AI's rating per level (claude/chaturaji-spec.md: a dice game — no ceiling level; fitted to the self-play ladder, Lv.1 600 → Lv.15 1225)
  const RATING = [0, 600, 675, 740, 800, 845, 885, 920, 960, 1005, 1045, 1085, 1125, 1160, 1195, 1225];   // (= board/chaturaji/app.js RT_LV: fitted to the self-play ladder — dice keep the ladder narrow)
  function levelInfo(n, lang) { const b = n <= 3 ? 0 : n <= 7 ? 1 : n <= 11 ? 2 : 3; return { name: 'Lv.' + n, desc: (LVD[lang] || LVD.en)[b], rating: RATING[n] }; }

  /* ---------- sound: wood and bone ---------- */
  const SND = (() => {
    let C = null;
    const ac = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {} try { C = C || window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    const tone = (a, t0, f0, f1, dur, vol, type) => { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .003); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02); };
    const noise = (a, t0, dur, vol, f, q) => { const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * dur | 0, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5); n.buffer = b; const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q || 2; const g = a.createGain(); g.gain.value = vol; n.connect(bp).connect(g).connect(a.destination); n.start(t0); };
    const at = f => { const a = ac(); if (a) try { f(a, a.currentTime + .005); } catch (e) {} };
    const knock = (a, t, f) => { noise(a, t, .07, .5, 900 * f, 2.4); tone(a, t, 230 * f, 110 * f, .09, .12); };
    return {
      pick: () => at((a, t) => tone(a, t, 900, 1200, .05, .035, 'triangle')),
      place: () => at((a, t) => knock(a, t, 1)),
      cap: () => at((a, t) => { knock(a, t, .8); knock(a, t + .07, 1.3); tone(a, t, 170, 70, .2, .12); }),
      clack: k => at((a, t) => { noise(a, t, .05, .35, 2200 + k * 300, 3); tone(a, t, 1700 + k * 200, 900, .04, .03, 'triangle'); }),
      shake: () => at((a, t) => { for (let i = 0; i < 5; i++) noise(a, t + i * .06, .04, .25, 2600, 3); }),
      gong: () => at((a, t) => { [98, 147, 196].forEach((f, i) => tone(a, t + i * .02, f, f * .98, 1.6, .09, 'sine')); tone(a, t, 523, 0, .8, .03, 'triangle'); }),
      boat: () => at((a, t) => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(a, t + i * .07, f, 0, .45, .05)); noise(a, t, .6, .08, 500, .7); }),
      throne: () => at((a, t) => { [440, 554, 659, 880].forEach((f, i) => tone(a, t + i * .09, f, 0, .6, .05, 'triangle')); }),
      win: () => at((a, t) => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(a, t + i * .1, f, 0, .5, .06, 'triangle')); }),
      lose: () => at((a, t) => { [440, 370, 294].forEach((f, i) => tone(a, t + i * .18, f, 0, .5, .05)); }),
    };
  })();

  let wk = null, wid = 0; const wcb = {}, wq = {};
  function worker() { if (wk) return wk; try { wk = new Worker(BASE + 'worker.js' + VER); wk.onmessage = e => { const f = wcb[e.data.id]; delete wcb[e.data.id]; if (f) f(e.data); };
    // (a worker that fails to load: answer the waiting questions on the page instead — never leave the table thinking for ever)
    wk.onerror = () => { const E = window.ChaturajiEngine, q = Object.assign({}, wq); wk = null; for (const id in q) { const f = wcb[id]; delete wcb[id]; delete wq[id]; if (f) { const r = E.think(E.fromJSON(q[id].s), q[id].lv, q[id].ms ? { ms: q[id].ms } : {}); f({ plan: r ? r.plan : [] }); } } }; } catch (e) { wk = null; } return wk; }
  function ask(q) { return new Promise(res => { const w = worker(), E = window.ChaturajiEngine; if (!w) { const r = E.think(E.fromJSON(q.s), q.lv, q.ms ? { ms: q.ms } : {}); return res({ plan: r ? r.plan : [] }); } const id = ++wid; wcb[id] = r => { delete wq[id]; res(r); }; wq[id] = q; w.postMessage(Object.assign({ id }, q)); }); }

  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true; const s = document.createElement('style');
    s.textContent = `.cjpill{display:inline-flex;align-items:center;gap:6px;padding:3px 9px 3px 5px;border-radius:99px;font-weight:700;font-size:13px;white-space:nowrap;opacity:.72;transition:opacity .2s,box-shadow .2s}
.cjpill.on{opacity:1;box-shadow:0 0 0 2px rgba(242,184,75,.9)}
.cjpill.out{opacity:.4;text-decoration:line-through}
.cjpill i{width:15px;height:15px;border-radius:50%;flex:none;box-shadow:inset -2px -3px 4px rgba(0,0,0,.35),inset 2px 2px 3px rgba(255,255,255,.45)}
.cjpill b{font-weight:600;opacity:.8;font-size:12px}
.cjteam i{margin-inline-end:-9px;border:2px solid rgba(255,255,255,.85);transition:transform .2s}.cjteam i:last-of-type{margin-inline-end:0}.cjteam i.cur{transform:scale(1.3);z-index:1}.cjteam i.out{opacity:.35}
@media (max-width:760px){.cjteam .lb{display:none}.cjteam{padding-inline-start:7px}}
.cjmsg .cjdot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-inline-end:6px;vertical-align:-1px;box-shadow:0 0 0 2px rgba(255,255,255,.85)}
.cjmsg{font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:36vw}
.cjtoast{position:fixed;left:50%;bottom:calc(var(--tbclear,18px) + 64px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:90;max-width:min(92vw,560px);padding:10px 18px;border-radius:99px;background:#3a1a2c;color:#fff;font-weight:700;font-size:14px;text-align:center;box-shadow:0 10px 24px -10px rgba(0,0,0,.5);pointer-events:none}
.cjdv{position:fixed;z-index:84;transform:translate(-50%,0);display:flex;gap:4px;pointer-events:none}.cjdv b{padding:2px 8px;border-radius:99px;background:#fbf3e0;color:#3a1a08;font-size:12px;font-weight:800;white-space:nowrap}.cjdv b.u{opacity:.45;text-decoration:line-through}
.cjdock{position:fixed;z-index:85;display:flex;gap:8px;transform:translate(-50%,-50%);pointer-events:none}
.cjdock button{pointer-events:auto;display:flex;align-items:center;gap:6px;height:42px;padding:0 16px;border-radius:99px;border:2px solid #fff3d0;background:linear-gradient(180deg,#ffd27a,#e0a02e);color:#3a1a08;font-weight:800;font-size:14px;box-shadow:0 6px 16px -6px rgba(0,0,0,.6);white-space:nowrap;cursor:pointer}
.cjdock button.end{background:linear-gradient(180deg,#fbf3e6,#d8c8b2)}
.cjdock button svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.cjdock button.roll{animation:chpulse 1.3s ease-in-out infinite}
@keyframes chpulse{50%{box-shadow:0 0 0 6px rgba(255,210,122,.35),0 6px 16px -6px rgba(0,0,0,.6)}}
.cjpromo{position:fixed;z-index:86;transform:translate(-50%,-110%);display:flex;gap:6px;padding:8px;border-radius:14px;background:rgba(30,12,24,.95);border:1px solid #f2b84b}
.cjpromo button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 10px;border-radius:10px;border:1px solid #6a3a52;background:none;color:#fff;font-size:12px;font-weight:700;cursor:pointer}
.cjpromo button:hover{border-color:#f2b84b}
.cjpromo i{width:26px;height:26px;border-radius:50%;display:block}`;
    document.head.appendChild(s);
  }
  const io = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const ICON_ROLL = '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v4h4"/></svg>', ICON_END = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';

  function start(ctx) {
    css();
    const T3 = ctx.Table3D, TH = window.THREE, E = window.ChaturajiEngine, D = T3.chaturaji, lang = ctx.lang;
    const t = (k, v) => tr(k, lang, v);
    const PZ = ctx.pz || null, pvp = ctx.mode === 'pvp', rated = ctx.mode === 'rated';
    const rule = PZ || rated ? 'biruni' : RULE_OF[+ctx.size] || 'biruni';
    const level = Math.max(1, Math.min(E.LV_MAX, +ctx.level || 4));
    const ME = PZ ? (PZ.me != null ? PZ.me : 3) : 3;
    const duo = !PZ && !pvp && !rated && +ctx.size === DUO, MATE = E.partner ? E.partner(ME) : (ME + 2) & 3;   // ひとりで2軍: you play red and green
    const board = D.board(); T3.show('chaturaji', board); if (ctx.pz && T3.play) T3.play(true);   // (puzzles and lessons: the play view, as a game — 2026-12-04 re-review: the camera stayed low and far)
    const U = board.userData, Y = U.top;
    // the board turns so that your army is in front of you; everything lives in G (local = the engine's squares)
    const G = new TH.Group(); board.add(G);
    let ROT = Math.PI / 2 * ME; board.rotation.y = ROT;
    // ひとりで2軍: the board turns to the army you are about to move (its pieces in front of you), as a second player would sit there
    let facing = ME;
    function faceTo(k) { if (!duo || k === facing) return Promise.resolve(); const a0 = ROT, a1 = a0 + Math.PI / 2 * (((k - facing) % 4 + 4) % 4 === 3 ? -1 : ((k - facing) % 4 + 4) % 4); facing = k; return anim(650, q => { board.rotation.y = a0 + (a1 - a0) * io(q); }).then(() => { ROT = a1; board.rotation.y = ROT; tagPos(); }); }
    const tall = innerHeight > innerWidth * 1.1;
    // (2026-12-05: puzzles and lessons look down more steeply — the marked squares and the pieces on them stay apart)
    if (T3.fit) T3.fit(PZ ? (tall ? { w: 10.4, d: 11, y: Y + .2, pitch: 1.22 } : { w: 10.2, d: 10.6, y: Y + .2, pitch: 1.18 }) : tall ? { w: 11.4, d: 12.6, y: Y + .3, pitch: 1.05 } : { w: 11.2, d: 12.2, y: Y + .3, pitch: .98 });
    const RS = !PZ && !rated && ctx.resume && ctx.resume.s0 && Array.isArray(ctx.resume.hist) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the saved game
    let st = null, s0 = null, hist = [], stopped = false, busy = false, over = false, sel = -1, msg = '', ply = 0, toastEl = null, toastT = 0, tok = 0;
    const humanSeat = k => PZ ? k === ME : pvp || k === ME || (duo && k === MATE);
    const human = k => st && humanSeat(st.ctrl[k] >= 0 ? st.ctrl[k] : k);
    const timers = [], later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const kick = ms => { if (T3.kick) T3.kick(ms || 160); };
    const anim = (dur, f) => new Promise(res => { const t0 = performance.now(); (function s(n) { if (stopped) return res(); const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); kick(120); if (k < 1) requestAnimationFrame(s); else res(); })(t0); });
    const sleep = ms => new Promise(r => later(r, ms));
    const P = i => D.pos(i);
    const faceOf = k => { const [dc, dr] = E.FWD[k]; return Math.atan2(dc, -dr); };
    // a point of the table (cur) → G's local square coordinates
    const toLocal = p => { const c = Math.cos(-ROT), s = Math.sin(-ROT); return { x: p.x * c + p.z * s, z: -p.x * s + p.z * c }; };
    const toWorld = (x, z) => { const c = Math.cos(ROT), s = Math.sin(ROT); return { x: x * c + z * s, z: -x * s + z * c }; };
    const project = (x, z, y) => { const w = toWorld(x, z); return T3.project ? T3.project(w.x, w.z, y) : null; };

    /* ---------- marks ---------- */
    const mk = new TH.Group(); G.add(mk);
    const basic = (color, op) => new TH.MeshBasicMaterial({ color, transparent: true, opacity: op, toneMapped: false, depthWrite: false });
    const MAT = { sel: basic(0xffd27a, .95), dest: basic(0xffd27a, .9), cap: basic(0xff8a5a, .9), last: basic(0xfff1c4, .32), hint: basic(0x7fe0ff, .95), ripple: basic(0xfff0c8, .8), ok: basic(0x4fd18b, .95), ng: basic(0xff6b5e, .95), can: basic(0xffd27a, .55), hintF: basic(0x7fe0ff, .3) };
    const GEO = { ring: new TH.TorusGeometry(.42, .03, 6, 40), dot: new TH.CircleGeometry(.14, 24), sq: new TH.PlaneGeometry(.92, .92), frame: new TH.RingGeometry(.43, .48, 4, 1), rip: new TH.RingGeometry(.36, .44, 40), seg: new TH.PlaneGeometry(1, .07), ringB: new TH.TorusGeometry(.43, .065, 8, 44) };
    GEO.ring.rotateX(Math.PI / 2); GEO.ringB.rotateX(Math.PI / 2); GEO.dot.rotateX(-Math.PI / 2); GEO.sq.rotateX(-Math.PI / 2); GEO.frame.rotateX(-Math.PI / 2); GEO.frame.rotateY(Math.PI / 4); GEO.rip.rotateX(-Math.PI / 2); GEO.seg.rotateX(-Math.PI / 2);
    function addMark(geo, m, i, y = .02) { const o = new TH.Mesh(geo, m), [x, z] = P(i); o.position.set(x, Y + y, z); o.renderOrder = 3; mk.add(o); return o; }
    function arrow(f, to, m) { const [x0, z0] = P(f), [x1, z1] = P(to), o = new TH.Mesh(GEO.seg, m); o.position.set((x0 + x1) / 2, Y + .03, (z0 + z1) / 2); o.scale.set(Math.hypot(x1 - x0, z1 - z0), 1, 1.6); o.rotation.y = -Math.atan2(z1 - z0, x1 - x0); o.renderOrder = 3; mk.add(o); addMark(GEO.frame, m, to, .035); }
    function clearMarks() { while (mk.children.length) mk.remove(mk.children[0]); kick(); }
    let hintM = null, lsMk = null, pzLock = false;
    function marks() {
      clearMarks(); if (stopped || !st) return;
      if (st.last && !PZ) { addMark(GEO.sq, MAT.last, st.last.f, .008); addMark(GEO.sq, MAT.last, st.last.t, .008); }
      const ms = canAct() ? E.moves(st) : [];
      if (ms.length && sel < 0) new Set(ms.map(m => m.f)).forEach(f => addMark(GEO.frame, MAT.can, f, .03));
      if (sel >= 0) { addMark(GEO.ring, MAT.sel, sel, .04); const seen = new Set(); ms.filter(m => m.f === sel).forEach(m => { if (seen.has(m.t)) return; seen.add(m.t); if (st.b[m.t]) addMark(GEO.ring, MAT.cap, m.t, .05); else addMark(GEO.dot, MAT.dest, m.t, .03); }); }
      if (lsMk) for (const [x, c] of lsMk) {   // lessons / puzzles: [square, 'ring'] · [{ m: 'f.t' }, 'ok' | 'ng']
        if (typeof x === 'number') { addMark(GEO.sq, MAT.hintF, x, .012); addMark(GEO.ringB, MAT.hint, x, .05); addMark(GEO.rip, MAT.hint, x, .045); continue; }   // (2026-12-05: the square of the task — a lit tile under a thick ring, readable from the play view)
        const [f, to] = String(x && x.m).split('.').map(Number); if (f >= 0 && to >= 0) arrow(f, to, MAT[c] || MAT.ok);
      }
      if (hintM) { addMark(GEO.sq, MAT.hintF, hintM.f, .012); addMark(GEO.ringB, MAT.hint, hintM.f, .05); if (hintM.t >= 0) { addMark(GEO.sq, MAT.hintF, hintM.t, .012); addMark(GEO.frame, MAT.hint, hintM.t, .04); } }
      kick(200);
    }
    // the selected piece floats a little
    let breath = 0;
    function lift(on) { cancelAnimationFrame(breath); Object.values(pcs).forEach(p => { if (p.position.y !== Y) p.position.y = Y; });
      const g = pcs[sel]; if (!on || !g) { kick(); return; } const t0 = performance.now(); (function s(n) { if (stopped || pcs[sel] !== g) return; const k = (n - t0) / 1000; g.position.y = Y + .1 + Math.sin(k * 3) * .025; kick(60); breath = requestAnimationFrame(s); })(t0); }

    /* ---------- pieces ---------- */
    let pcs = {};
    function mkPiece(v, i) { const k = E.seatOf(v), g = D.piece(k, E.typeOf(v)); g.scale.setScalar(1.18); const [x, z] = P(i); g.position.set(x, Y, z); g.rotation.y = faceOf(k); G.add(g); return g; }
    function rebuild() { Object.values(pcs).forEach(p => G.remove(p)); pcs = {}; for (let i = 0; i < 64; i++) if (st.b[i]) pcs[i] = mkPiece(st.b[i], i); kick(300); }
    function setupAnim() {   // the armies are set down one after another, the back row first
      Object.values(pcs).forEach(p => G.remove(p)); pcs = {}; let n = 0; const order = [];
      for (let i = 0; i < 64; i++) if (st.b[i]) order.push(i);
      order.sort((a, b) => E.seatOf(st.b[a]) - E.seatOf(st.b[b]) || (E.typeOf(st.b[a]) === 5) - (E.typeOf(st.b[b]) === 5));
      order.forEach(i => { const g = mkPiece(st.b[i], i); pcs[i] = g; g.visible = false; const d = 80 + (n++) * 45;
        later(() => { g.visible = true; anim(240, q => { g.position.y = Y + (1 - q) * (1 - q) * 1.2; }).then(() => { g.position.y = Y; squash(g); if (n < 34 || Math.random() < .3) SND.place(); }); }, d); });
      return 80 + n * 45 + 320;
    }
    function squash(g) { const s0 = g.scale.x; anim(170, k => { const s = 1 + Math.sin(k * Math.PI) * .06; g.scale.set(s0 * s, s0 / s, s0 * s); }).then(() => g.scale.setScalar(s0)); }
    function ripple(i, col, big) { const m = MAT.ripple.clone(); if (col !== undefined) m.color.set(col); const o = new TH.Mesh(GEO.rip, m), [x, z] = P(i); o.position.set(x, Y + .02, z); o.renderOrder = 4; G.add(o); anim(big ? 900 : 500, k => { const s = 1 + k * (big ? 2.6 : 1.4); o.scale.set(s, 1, s); m.opacity = (1 - k) * .85; }).then(() => { G.remove(o); m.dispose(); }); }
    async function topple(g, i) {   // a taken piece tips over and sinks into the board
      const ax = new TH.Vector3(Math.random() - .5, 0, Math.random() - .5).normalize(); const q0 = g.quaternion.clone();
      await anim(420, k => { g.quaternion.copy(q0); g.rotateOnWorldAxis(ax, k * 1.3); g.position.y = Y - k * k * .5; g.traverse(o => { if (o.material && o.material.transparent !== undefined && o.userData.fade !== false) { } }); });
      G.remove(g);
    }
    async function animMove(m) {
      const g = pcs[m.f]; if (!g) return; cancelAnimationFrame(breath); const victim = pcs[m.t];
      delete pcs[m.f]; pcs[m.t] = g;
      const [x0, z0] = P(m.f), [x1, z1] = P(m.t), d = Math.hypot(x1 - x0, z1 - z0), tp = E.typeOf(st.b[m.f]);
      const leap = tp === E.HO || tp === (st.o.em === 'swap' ? E.EL : E.BO), H = leap ? .55 + d * .12 : .22 + d * .03, dur = 260 + d * 70;
      await anim(90, q => { g.position.y = Y + q * .1; });
      await anim(dur, q => { const e = io(q); g.position.x = x0 + (x1 - x0) * e; g.position.z = z0 + (z1 - z0) * e; g.position.y = Y + .1 * (1 - q) + 4 * H * q * (1 - q); if (g.userData.sh) { const h = g.position.y - Y; g.userData.sh.position.y = .004 - h / g.scale.y; g.userData.sh.material.opacity = .55 / (1 + h * 2); } });
      g.position.set(x1, Y, z1); if (g.userData.sh) { g.userData.sh.position.y = .004; g.userData.sh.material.opacity = .55; }
      if (victim) { SND.cap(); ripple(m.t); topple(victim, m.t); } else SND.place();
      squash(g);
    }

    /* ---------- the dice ---------- */
    const DS = 1.45, DH = D.DW * DS / 2 + .005;   // (2026-12-04 review: the long dice were small, their marks hard to read)
    const dice = [D.die(), D.die()]; dice.forEach(d => { d.rotation.order = 'YXZ'; d.scale.setScalar(DS); d.visible = false; G.add(d); });
    // where the dice lie for army k: the frame beside its right half (seen from that army)
    function trayXZ(k, n) { const lx = .55 + n * 1.75, lz = 4.66 + (n ? .04 : -.03), c = Math.cos(-Math.PI / 2 * k), s = Math.sin(-Math.PI / 2 * k); return [lx * c + lz * s, -lx * s + lz * c]; }
    function placeDice(k, vals, used) {
      dice.forEach((d, n) => { const [x, z] = trayXZ(k, n); d.visible = !st || st.o.dice !== 'none'; d.position.set(x, Y + DH, z); d.rotation.y = -Math.PI / 2 * k + (n ? .07 : -.05); d.rotation.x = vals ? D.FACE_ROT[vals[n]] || 0 : 0; d.userData.body.material = used && used[n] ? dimM() : baseOf(d.userData.body.material); });
      kick(200);
    }
    let dimMat = null, dimBase = null; const baseOf = m => m === dimMat ? dimBase : m;
    const dimM = () => { if (dimMat) return dimMat; dimBase = baseOf(dice[0].userData.body.material); dimMat = dimBase.clone(); dimMat.color.set(0x8a7a66); return dimMat; };   // (no self-reference in userData: Material.clone copies it as JSON)
    function diceUsed() { if (!st || !st.dice) return; dice.forEach((d, n) => { const b = d.userData.body; const base = baseOf(b.material); b.material = st.used[n] ? dimM() : base; b.children.forEach(c => c.material = b.material); }); kick(); hud(); }
    async function rollAnim(k, vals) {
      SND.shake();
      const fr = dice.map((d, n) => { const [x, z] = trayXZ(k, n); return { x, z, y0: Y + 1.6 + n * .2, spin: (3 + Math.random() * 2) * Math.PI * 2 + (D.FACE_ROT[vals[n]] || 0), yaw: -Math.PI / 2 * k + (n ? .07 : -.05), w0: (Math.random() - .5) * 2 }; });
      dice.forEach((d, n) => { d.visible = true; const b = d.userData.body; b.material = baseOf(b.material); b.children.forEach(c => c.material = b.material); });
      let clacked = [0, 0];
      await anim(820, q => {
        dice.forEach((d, n) => { const f = fr[n], qq = Math.min(1, Math.max(0, (q - n * .06) / .94)), fall = qq < .62 ? qq / .62 : 1, b = qq >= .62 ? (qq - .62) / .38 : 0;
          const yb = Y + DH; let y = f.y0 + (yb - f.y0) * fall * fall; if (b) y = yb + Math.abs(Math.sin(b * Math.PI * 2)) * (1 - b) * .25;
          d.position.set(f.x - (1 - qq) * .45 * Math.sign(f.x) * (Math.abs(f.x) > 3 ? 1 : 0) + (1 - qq) * .3 * Math.sin(f.w0), y, f.z - (1 - qq) * .45 * Math.sign(f.z) * (Math.abs(f.z) > 3 ? 1 : 0));
          d.rotation.y = f.yaw + (1 - qq) * f.w0; d.rotation.x = f.spin * (1 - Math.pow(1 - qq, 2.4)) + (D.FACE_ROT[vals[n]] || 0) * 0;
          if (qq >= .62 && !clacked[n]) { clacked[n] = 1; SND.clack(n); }
          if (b > .48 && clacked[n] === 1) { clacked[n] = 2; SND.clack(n + 1); } });
      });
      placeDice(k, vals, null);
    }

    /* ---------- the dock: roll / end turn beside the dice ---------- */
    let dock = null, dockIv = 0, promoEl = null;
    function dockShow(kind) {
      if (stopped) return; dockHide();
      dock = document.createElement('div'); dock.className = 'cjdock';
      if (kind === 'roll') dock.innerHTML = `<button type="button" class="roll" data-a="roll">${ICON_ROLL}<span>${t('roll')}</span></button>`;
      else dock.innerHTML = `<button type="button" class="end" data-a="pass">${ICON_END}<span>${t('pass')}</span></button>`;
      dock.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.a === 'roll') userRoll(); else userPass(); };
      document.body.appendChild(dock); dockPos(); dockIv = setInterval(dockPos, 250);
    }
    function dockPos() { if (!dock || !st) return; const k = st.turn, [x0, z0] = trayXZ(k, 0), [x1, z1] = trayXZ(k, 1); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ox = Math.abs(cx) > Math.abs(cz) ? Math.sign(cx) : 0, oz = ox ? 0 : Math.sign(cz), p = project(cx + ox * 1.25, cz + oz * 1.25, Y); /* (outside the frame, beside the dice — never over them) */ if (p) { dock.style.left = Math.max(70, Math.min(innerWidth - 70, p.x)) + 'px'; dock.style.top = Math.max(60, Math.min(innerHeight - 80, p.y)) + 'px'; } }
    // the throw as a tag on the board beside the dice (2026-12-04 review: show the result on the board): 3＝馬 · 4＝象, a used die struck through
    let tagEl = null, tagIv = 0;
    function diceTag() {
      const on = !stopped && !over && st && st.dice && st.o.dice !== 'none' && !PZ;
      if (!on) { if (tagEl) tagEl.remove(); tagEl = null; clearInterval(tagIv); tagIv = 0; return; }
      if (!tagEl) { tagEl = document.createElement('div'); tagEl.className = 'cjdv'; document.body.appendChild(tagEl); tagIv = setInterval(tagPos, 250); }
      tagEl.innerHTML = st.dice.map((v, n) => `<b class="${st.used[n] ? 'u' : ''}">${v}＝${esc(E.DIE[st.o.dice][v].map(tp => t('p.' + tp)).join('/'))}</b>`).join(''); tagPos();
    }
    function tagPos() { if (!tagEl || !st) return; const k = st.turn, [x0, z0] = trayXZ(k, 0), [x1, z1] = trayXZ(k, 1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ox = Math.abs(cx) > Math.abs(cz) ? Math.sign(cx) : 0, oz = ox ? 0 : Math.sign(cz), p = project(cx + ox * 1.25, cz + oz * 1.25, Y); if (p) { tagEl.style.left = Math.max(90, Math.min(innerWidth - 90, p.x)) + 'px'; tagEl.style.top = Math.max(60, Math.min(innerHeight - 120, p.y + (dock ? 30 : -14))) + 'px'; } }   /* (beside the dice, outside the frame; under the dock when it shows) */
    function dockHide() { clearInterval(dockIv); if (dock) dock.remove(); dock = null; }
    function promoPick(cand) {
      if (promoEl) promoEl.remove(); const p = project(...P(cand[0].t), Y + .8); if (!p) return commit(cand[0]);
      promoEl = document.createElement('div'); promoEl.className = 'cjpromo'; promoEl.style.left = p.x + 'px'; promoEl.style.top = p.y + 'px';
      promoEl.innerHTML = cand.map((m, n) => `<button type="button" data-n="${n}"><i style="background:${D.CSS[st.turn]}"></i>${t('p.' + m.pr)}</button>`).join('');
      promoEl.onclick = e => { const b = e.target.closest('button'); if (!b) return; const m = cand[+b.dataset.n]; promoEl.remove(); promoEl = null; commit(m); };
      document.body.appendChild(promoEl); say(t('msg.promo'));
    }

    /* ---------- HUD ---------- */
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const seatName = k => PZ ? (k === ME ? t('you') : t('c.' + k)) : pvp || duo ? t('c.' + k) : k === ME ? t('you') : t('c.' + k);
    function hud() {
      if (stopped || !st || PZ) return;
      const pill = k => `<span class="cjpill ${st.turn === k && !over ? 'on' : ''}${st.ctrl[k] < 0 ? ' out' : ''}"><i style="background:${D.CSS[k]}"></i>${esc(seatName(k))}<b>${st.pts[k]}</b></span>`;
      // the throw as a chip beside the message (2026-12-04 review: show the result on the board too): 3＝馬 · 4＝象, a used die struck through
      if (duo) {   // ひとりで2軍: the two teams with their totals; the army to move is the large dot beside the message
        const tm = E.team(ME), tp = (x, lab) => { const ks = [0, 1, 2, 3].filter(k => E.team(k) === x); return `<span class="cjpill cjteam${E.team(st.turn) === x && !over ? ' on' : ''}">${ks.map(k => `<i class="${st.turn === k && !over ? 'cur' : ''}${st.ctrl[k] < 0 ? ' out' : ''}" style="background:${D.CSS[k]}"></i>`).join('')}<span class="lb">${esc(lab)}</span><b>${ks.reduce((a, k) => a + st.pts[k], 0)}</b></span>`; };
        ctx.hud(tp(tm, t('duo.us')) + `<span class="cjmsg"><i class="cjdot" style="background:${D.CSS[st.turn]}"></i>${esc(msg)}</span>` + tp(1 - tm, t('duo.them')));
      } else ctx.hud([0, 1].map(pill).join('') + `<span class="cjmsg">${esc(msg)}</span>` + [2, 3].map(pill).join(''));
      diceTag();
    }
    const say = m => { msg = m || ''; hud(); };
    function toast(m, ms) { if (toastEl) toastEl.remove(); clearTimeout(toastT); if (!m || stopped) return; toastEl = document.createElement('div'); toastEl.className = 'cjtoast'; toastEl.textContent = m; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, ms || 2400); }

    /* ---------- the flow ---------- */
    const canAct = () => !!st && !over && !busy && !st.done && human(st.turn) && st.ph === 'move' && !pzLock;
    function onTurn() { ply++; if (ctx.onTurn) ctx.onTurn(over ? -1 : human(st.turn) ? 0 : 1, { human: human(st.turn), ply }); }
    function events(ev, m) {
      if (!ev) return; const all = (ev.capv || []).concat(ev.boatv || []), king = all.find(v => E.typeOf(v) === E.K);
      if (ev.boat) { SND.boat(); ev.boat.forEach(i => ripple(i, 0x7fd0ff, true)); toast(t('ev.boat'), 3200); }
      if (king !== undefined) { SND.gong(); ripple(m.t, D.COL[E.seatOf(king)], true); toast(t('ev.king', { p: t('c.' + E.seatOf(king)) }), 2800); }
      if (ev.promo || ev.late) toast(t('ev.promo'), 1800);
      if (ev.throne !== undefined) { SND.throne(); ripple(m.t, D.COL[ev.throne], true); toast(t('ev.throne', { p: t('c.' + ev.throne) }), 2800); }
      if (ev.cmd !== undefined) { SND.throne(); ripple(m.t, D.COL[ev.cmd], true); toast(t('ev.cmd', { p: t('c.' + ev.cmd) }), 3000); }
      if (ev.swap) { SND.throne(); toast(t('ev.swap'), 3000); }
    }
    async function commit(m) {
      busy = true; sel = -1; hintM = null; lift(false); dockHide(); marks();
      await animMove(m); if (stopped) return;
      const k = st.turn, ev = E.apply(st, m); hist.push({ m: { f: m.f, t: m.t, pr: m.pr | 0 } });
      if (ev.promo || ev.late || ev.boat || ev.swap) rebuild();
      events(ev, m); diceUsed();
      if (PZ) { busy = false; marks(); const u = m.f + '.' + m.t + (m.pr ? '=' + m.pr : ''); if (pzRes) { const r = pzRes; pzRes = null; r(true); return; } if (PZ.moved) PZ.moved(u, Object.assign({ used: pzUsed() }, pzState())); return; }
      busy = false; marks(); hud();
      if (st.done) return finish();
      if (st.turn !== k || st.ph !== 'move') return endOfTurn();
      next();
    }
    function endOfTurn() { const my = tok; later(() => { if (!over && my === tok) { kick(); next(); } }, 420); }   // (the dice stay; the next army's tray takes them — a stale call after undo / a new position does nothing)
    function next0() { if (stopped || over) return; marks(); hud(); const k = st.turn; if (st.ph === 'roll') { say(t('duo.turn', { p: t('c.' + k) }) + ' · ' + t('msg.roll')); placeDice(k, null); dockShow('roll'); } else { say(t('duo.turn', { p: t('c.' + k) }) + ' · ' + t('msg.pick')); dockShow('end'); } }   // (after the board has turned)
    function next() {
      if (stopped || over) return; onTurn(); marks();
      const k = st.turn;
      if (st.ph === 'roll') {
        if (human(k)) { if (duo && k !== facing) { busy = true; dockHide(); return faceTo(k).then(() => { busy = false; next0(); }); } say(pvp ? t('turn', { p: seatName(k) }) + ' · ' + t('msg.roll') : duo ? t('duo.turn', { p: t('c.' + k) }) + ' · ' + t('msg.roll') : t('msg.roll')); placeDice(k, null); dockShow('roll'); return; }
        say(t('turn', { p: seatName(k) })); placeDice(k, null); later(() => aiRoll(), 380); return;
      }
      if (human(k)) { if (duo && k !== facing) { busy = true; return faceTo(k).then(() => { busy = false; next0(); }); } say(duo ? t('duo.turn', { p: t('c.' + k) }) + ' · ' + t('msg.pick') : t('msg.pick')); dockShow('end'); return; }
      aiTurn();
    }
    async function doRoll() {
      const k = st.turn, my = ++tok; busy = true; dockHide();
      const v = E.FACES[st.o.dice], vals = PZ && PZ.dice ? PZ.dice : [v[Math.floor(Math.random() * v.length)], v[Math.floor(Math.random() * v.length)]];
      await rollAnim(k, vals); if (stopped || my !== tok) return;
      E.roll(st, vals); hist.push({ r: vals }); busy = false; diceUsed();
      if (st.ph === 'move' && st.turn === k && st.used.some(u => u === 2)) toast(t('msg.lost'), 1800);
      if (st.done) return finish();
      if (st.turn !== k) return endOfTurn();
      next();
    }
    function userRoll() { if (stopped || over || busy || !st || st.ph !== 'roll' || !human(st.turn)) return; doRoll(); }
    function userPass() { if (!canAct()) return; sel = -1; lift(false); dockHide(); E.pass(st); hist.push({ p: 1 }); if (st.done) return finish(); endOfTurn(); }
    async function aiRoll() { if (stopped || over) return; await doRoll(); }
    async function aiTurn() {
      const my = ++tok, k = st.turn; busy = true; say(t('think')); const t0 = Date.now();
      const r = await ask({ cmd: 'think', s: E.toJSON(st), lv: level });
      const w = 380 - (Date.now() - t0); if (w > 0) await sleep(w);
      if (stopped || my !== tok || over) return; busy = false;
      for (const pm of (r.plan || [])) {
        const m = E.moves(st).find(x => x.f === pm.f && x.t === pm.t && (x.pr | 0) === (pm.pr | 0)); if (!m || st.turn !== k) break;
        busy = true; sel = -1; marks(); await animMove(m); if (stopped || my !== tok) return;
        const ev = E.apply(st, m); hist.push({ m: { f: m.f, t: m.t, pr: m.pr | 0 } }); if (ev.promo || ev.late || ev.boat || ev.swap) rebuild(); events(ev, m); diceUsed(); busy = false; marks(); hud();
        if (st.done) return finish();
        if (st.turn !== k || st.ph !== 'move') return endOfTurn();
        await sleep(240); if (stopped || my !== tok) return;
      }
      if (!st.done && st.turn === k && st.ph === 'move') { E.pass(st); hist.push({ p: 1 }); }
      if (st.done) return finish();
      endOfTurn();
    }
    function finish(resigned) {
      over = true; busy = false; sel = -1; lift(false); diceTag(); dockHide(); clearMarks(); if (ctx.onTurn) ctx.onTurn(-1);
      const d = st.done || {}, teamGame = !!st.team;
      let won = false, wt = '';
      if (teamGame) { won = !d.draw && d.win === E.team(ME); wt = d.draw ? t('res.draw') : t('res.winner', { p: t('team.' + d.win) }); }
      else { const rk = d.rank || E.ranking(st); won = !d.draw && rk[0] === ME; wt = d.draw ? t('res.draw') : t('res.winner', { p: seatName(rk[0]) }); }
      // the winners' kings rise a little
      if (!d.draw) Object.entries(pcs).forEach(([i, g], n) => { const v = st.b[i]; if (v && E.typeOf(v) === E.K && (teamGame ? E.team(E.seatOf(v)) === d.win : (d.rank || E.ranking(st))[0] === E.seatOf(v))) later(() => anim(520, k => { g.position.y = Y + Math.sin(k * Math.PI) * .5; }), n * 40); });
      const score = teamGame ? [0, 1].map(tm => t('team.' + tm) + ' ' + t('pts', { n: st.pts[tm] + st.pts[tm + 2] })).join(' · ') : (d.rank || E.ranking(st)).map((k, i) => t('res.rank', { i: i + 1 }) + ' ' + seatName(k)).join(' · ');
      if (pvp) { SND.win(); say(wt); return later(() => ctx.onEnd({ win: false, draw: !!d.draw, level, score, pvp: true, winnerText: wt }), 1400); }
      if (won) SND.win(); else SND.lose();
      say(won ? t('res.win') : d.draw ? t('res.draw') : t('res.lose'));
      later(() => ctx.onEnd({ win: won, draw: !!d.draw, level, score: resigned ? t('why.resign') : score }), 1400);
    }
    function onClick(ev) {
      if (stopped || over || busy || !st || pzLock) return;
      const p0 = T3.pick(ev, Y); if (!p0) return; const p = toLocal(p0);
      // the dice: tap to roll
      if (st.ph === 'roll' && human(st.turn)) { const k = st.turn; for (let n = 0; n < 2; n++) { const [x, z] = trayXZ(k, n); if (Math.abs(p.x - x) < 1.1 && Math.abs(p.z - z) < 1.1) { userRoll(); return; } } }
      if (!canAct()) return;
      const c = Math.floor(p.x + 4), r = 7 - Math.floor(p.z + 4); if (c < 0 || c > 7 || r < 0 || r > 7) { if (sel >= 0) { sel = -1; lift(false); marks(); } return; }
      const i = r * 8 + c, ms = E.moves(st);
      if (sel >= 0) { const cand = ms.filter(x => x.f === sel && x.t === i); if (cand.length) { if (cand.length > 1 && cand[0].pr) { promoPick(cand); return; } commit(cand[0]); return; } }
      if (st.b[i] && ms.some(m => m.f === i)) { sel = sel === i ? -1 : i; SND.pick(); lift(sel >= 0); marks(); say(sel >= 0 ? t('msg.dest') : t('msg.pick')); return; }
      if (sel >= 0) { sel = -1; lift(false); marks(); }
    }
    ctx.el.addEventListener('click', onClick);
    // Esc: with a piece picked, only drop the pick (the portal's Esc would leave the table); in a game under way, the first Esc only
    // warns — a second one within 2.5 s leaves (2026-12-04 review: one Esc closed the table and the game was gone)
    let escAt = 0;
    const onKey = e => { if (e.key === 'Escape' && (sel >= 0 || promoEl)) { e.preventDefault(); e.stopImmediatePropagation(); if (promoEl) { promoEl.remove(); promoEl = null; } sel = -1; lift(false); marks(); if (canAct()) dockShow('end'); return; }
      if (e.key === 'Escape' && !PZ && st && !over && !st.done && hist.length && Date.now() - escAt > 2500) { e.preventDefault(); e.stopImmediatePropagation(); escAt = Date.now(); toast(t('msg.esc'), 2400); return; }
      if ((e.key === ' ' || e.key === 'Enter') && st && st.ph === 'roll' && human(st.turn) && !busy && !over && !PZ) { e.preventDefault(); userRoll(); } };
    document.addEventListener('keydown', onKey, true);   // (capture: before the portal's own Esc)
    const onRz = () => dockPos(); addEventListener('resize', onRz);

    /* ---------- begin ---------- */
    // a puzzle / lesson: P = { b: [64], d: [a, b], me, o? } (board/chaturaji/puzzles.json · lessons.json)
    let pzRes = null, pzSpec = null;
    function pzState0(P0) { const s = E.newGame('biruni', P0.o || null); s.b = Int8Array.from(P0.b); s.turn = P0.me; s.ph = 'roll'; s.ctrl = [0, 1, 2, 3].map(k => E.kingOn(s, k) ? k : -1); if (s.ctrl[P0.me] < 0) s.ctrl[P0.me] = P0.me; s.kc = s.ctrl.map(c => c < 0 ? 1 : 0); E.roll(s, P0.d); return s; }
    const pzUsed = () => hist.filter(h => h.m).length;
    const pzState = () => ({ over: !st || st.turn !== ME || st.ph !== 'move' || !!st.done || pzUsed() >= 2, used: pzUsed(), pts: hist.length ? st.pts[ME] - (pzSpec && pzSpec.p0 || 0) : 0 });
    function pzLoad(spec, lock) {
      tok++; lsMk = null; pzLock = !!lock; pzSpec = typeof spec === 'string' ? JSON.parse(spec) : spec; st = pzState0(pzSpec); pzSpec.p0 = st.pts[ME]; s0 = E.toJSON(st); hist = []; sel = -1; hintM = null; busy = true; lift(false); dockHide();
      const d = setupAnim(); placeDice(ME, pzSpec.d, st.used); later(() => { busy = false; marks(); diceUsed(); if (PZ.ready) PZ.ready(); }, Math.min(d, 900));
    }
    function begin() {
      if (PZ) { pzLoad(PZ.cells || PZ.spec, PZ.lock); return; }
      st = E.newGame(rule, null); s0 = E.toJSON(st); hist = [];
      if (RS) { try { s0 = RS.s0; hist = JSON.parse(JSON.stringify(RS.hist)); st = replay(); ply = hist.filter(h => h.m).length; } catch (e) { console.warn('resume', e); st = E.newGame(rule, null); s0 = E.toJSON(st); hist = []; } }   // 途中セーブ: the start and every throw / move / pass
      const d = setupAnim(); say('');
      if (RS && st.dice && st.ph === 'move') placeDice(st.turn, st.dice, st.used);
      later(() => next(), d);
    }
    function replay() { const s = E.fromJSON(s0); for (const h of hist) { if (h.r) E.roll(s, h.r); else if (h.m) { const m = E.moves(s).find(x => x.f === h.m.f && x.t === h.m.t && (x.pr | 0) === (h.m.pr | 0)); if (m) E.apply(s, m); } else if (h.p) E.pass(s); } return s; }
    function undo() {   // back to just after the throw of your last turn (the dice stay as thrown)
      if (busy || over || !hist.length || PZ) return;
      const s = E.fromJSON(s0), at = [];
      hist.forEach((h, i) => { if (h.r) { E.roll(s, h.r); if (human(s.turn) || pvp) at.push(i + 1); } else if (h.m) { if (s.o.dice === 'none' && (pvp || human(s.turn))) at.push(i); const m = E.moves(s).find(x => x.f === h.m.f && x.t === h.m.t && (x.pr | 0) === (h.m.pr | 0)); if (m) E.apply(s, m); } else if (h.p) { if (s.o.dice === 'none' && (pvp || human(s.turn))) at.push(i); E.pass(s); } });
      const k = [...at].reverse().find(x => x < hist.length); if (!k) return;
      tok++; hist.length = k; st = replay(); sel = -1; hintM = null; lift(false); dockHide(); rebuild(); if (st.dice) placeDice(st.turn, st.dice, st.used); else dice.forEach(d => d.visible = false); marks(); next();
    }
    const api = {
      stop() { stopped = true; tok++; timers.forEach(clearTimeout); cancelAnimationFrame(breath); dockHide(); if (tagEl) tagEl.remove(); clearInterval(tagIv); if (promoEl) promoEl.remove(); ctx.el.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey, true); removeEventListener('resize', onRz); if (toastEl) toastEl.remove(); Object.values(GEO).forEach(g => g.dispose()); },
      get human() { return st ? human(st.turn) : true; },
      undo, canUndo: () => !busy && !over && !PZ && !rated && hist.some(h => h.m),
      hint: async () => { if (!canAct()) return; busy = true; const r = await ask({ cmd: 'think', s: E.toJSON(st), lv: E.LV_MAX, ms: 1200 }); busy = false; if (stopped) return; const m = r.plan && r.plan[0]; if (!m) return; hintM = { f: m.f, t: m.t }; marks(); toast(t('msg.hint')); },
      canHint: () => canAct() && !PZ && !rated, noResign: !!PZ,
      resign: () => { if (over || !st) return; tok++; st.done = st.team ? { win: 1 - E.team(ME), why: 'resign' } : { win: -1, why: 'resign', rank: E.ranking(st).filter(x => x !== ME).concat([ME]) }; finish(true); },
      canResign: () => !!st && !over && !PZ,
      canSave: () => !!st && !over && !busy && hist.length > 0,   // 途中セーブ: the start (E.toJSON) and the record (the rule is the saved size)
      snap: () => !st || over || PZ || rated || !hist.length ? null : { s0, hist: JSON.parse(JSON.stringify(hist)), ply: hist.filter(h => h.m).length },
      timeout: () => { if (over || !st) return; tok++; st.done = st.team ? { win: 1 - E.team(ME), why: 'resign' } : { win: -1, why: 'resign' }; finish(true); },
      // the puzzle / lesson hooks (atlas/puzzles.js 'ch', atlas/lessons3d.js)
      pz: PZ && {
        load: (spec, me, o) => pzLoad(spec, o && o.lock),
        wait: () => { busy = false; marks(); },
        play: u => new Promise(res => { const [ft, pr] = String(u).split('='), [f, to] = ft.split('.').map(Number), m = E.moves(st).find(x => x.f === f && x.t === to && (!pr || x.pr === +pr)); if (!m) return res(false); pzRes = res; commit(m); }),
        moves: () => hist.filter(h => h.m).map(h => h.m.f + '.' + h.m.t + (h.m.pr ? '=' + h.m.pr : '')),
        pass: () => { if (st && st.ph === 'move' && st.turn === ME) { E.pass(st); hist.push({ p: 1 }); } return pzState(); },
        undo(n = 1) { tok++; const keep = []; let cut = n; for (let i = hist.length - 1; i >= 0 && cut > 0; i--) { if (hist[i].m || hist[i].p) { hist.splice(i, 1); cut--; } } st = replay(); sel = -1; hintM = null; lsMk = null; lift(false); rebuild(); placeDice(ME, st.dice || pzSpec.d, st.used); marks(); },
        mark(u) { if (Array.isArray(u)) { lsMk = u.length ? u : null; hintM = null; marks(); return; } if (!u) { hintM = null; lsMk = null; marks(); return; } const [f, to] = String(u).split('.').map(Number); hintM = { f, t: to >= 0 && !isNaN(to) ? to : -1 }; marks(); },
        best: () => Promise.resolve(pzSpec && pzSpec.s && pzSpec.s[pzUsed()] ? pzSpec.s[pzUsed()].f + '.' + pzSpec.s[pzUsed()].t : null),
        state: () => Object.assign(pzState(), { st: st && E.toJSON(st) }),
        engine: () => st,
      },
      _debug: { pos: j => { tok++; st = E.fromJSON(j); hist.length = 0; sel = -1; hintM = null; over = false; lift(false); dockHide(); rebuild(); placeDice(st.turn, st.dice, st.used); hud(); next(); },   // (tests: board/chaturaji/tools/buttons3d.js)
        st: () => st, busy: () => ({ busy, tok, stopped, over, pend: Object.keys(wcb).length, wk: !!wk, level }), commit: m => commit(m), roll: () => userRoll(), at: i => { const [x, z] = P(i); return project(x, z, Y); }, dice: () => { const [x, z] = trayXZ(st.turn, 0); return project(x, z, Y); }, duo: () => ({ duo, facing, mine: [0, 1, 2, 3].filter(k => humanSeat(k)) }) },
    };
    window.__chaturajiTable = api;
    begin();
    return api;
  }

  /* =====================================================================
     パズル and レッスン on the table (the card's tabs: atlas/app.js calls dailyHtml / bookSheet / dailyNext and lessonHtml /
     lessonSheet / lessonNext, sets Atlas3D.chaturaji.pending and starts the table). The same puzzles, lessons, words and records as
     the 2D page (../board/chaturaji/puzzles.json · lessons.json · lessons.js; 'aicoding-chaturaji-puzzles' { 'theme:j': stars },
     'aicoding-chaturaji-daily', 'aicoding-chaturaji-lessons'), told by マユラン in the common guide panel (.rgd).
     ===================================================================== */
  const PZKEY = 'aicoding-chaturaji-puzzles', DKEY = 'aicoding-chaturaji-daily';
  const lsj = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };
  const lsput = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let PZD = null, pzP = null, LSD = null, lsP = null;
  const loadPz = () => pzP || (pzP = fetch(BASE + 'puzzles.json' + VER).then(r => r.json()).then(d => (PZD = d)).catch(() => (PZD = { themes: [] })));
  const loadScript = (src, ok) => ok() ? Promise.resolve() : new Promise(res => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
  const loadLs = () => lsP || (lsP = Promise.all([fetch(BASE + 'lessons.json' + VER).then(r => r.json()), loadScript(BASE + 'board.js' + VER, () => !!window.ChtBoard), loadScript(BASE + 'lessons.js' + VER, () => !!window.ChtLessons)]).then(([d]) => (LSD = d)).catch(() => (LSD = { steps: [] })));
  // the guide's words around the puzzles and lessons (マユラン's voice, 14 languages)
  const GV = {
    ja: { pz: 'パズル', ls: 'レッスン', book: '問題集', daily: '今日の一問', prog: '{a}/{b} 合格', list: '一覧', hint: 'ヒント', retry: 'やり直す', end: '手番を終える', next: '次へ', back: '一覧へ', ok: 'やったね、おみごと！', miss: 'あれ？ 目標には届かなかったみたい。「やり直す」でもう一回いこう。', hi: 'ケーン！ サイコロの目はもう決まってるよ。この番の1〜2手で目標を果たしてね。…わたしは目を数えるのが苦手だけど。', h1: '2つの目で動ける駒を全部見て、1手目が2手目の道を開けないか考えてみて。', h2: '光っている駒から始めてみて。', h3: '光っている駒を、光るマスへ。', lsHi: 'いっしょに練習しよう！ 説明のあと、5問のうち4問正解で合格だよ。', lsPass: '{k}/5 正解で合格！ 羽根を広げてお祝い… あっ、羽根がからまった。', lsFail: '{k}/5 正解。4問で合格だから、もう一回いってみよう！', start: '問題へ', stage: '{t} · No.{n}' },
    en: { pz: 'Puzzles', ls: 'Lessons', book: 'Puzzle book', daily: 'Today’s puzzle', prog: '{a}/{b} passed', list: 'List', hint: 'Hint', retry: 'Retry', end: 'End turn', next: 'Next', back: 'To the list', ok: 'Yay, well done!', miss: 'Oh, the goal wasn’t reached. Tap Retry and try again.', hi: 'Kee-aw! The dice are fixed. Reach the goal with this turn’s one or two moves.', h1: 'Look at every piece the two dice allow — does the first move open the way for the second?', h2: 'Start with the glowing piece.', h3: 'The glowing piece, to the glowing square.', lsHi: 'Practise with me! After the idea, get four of five right to pass.', lsPass: '{k}/5 — passed! Let’s fan our feathers… oops, mine got tangled.', lsFail: '{k}/5. Four to pass — let’s try once more!', start: 'To the questions', stage: '{t} · No.{n}' },
    zh: { pz: '谜题', ls: '课程', book: '题集', daily: '每日一题', prog: '{a}/{b} 合格', list: '列表', hint: '提示', retry: '重来', end: '结束回合', next: '下一题', back: '回列表', ok: '哎呀，漂亮！', miss: '哎呀，没达成目标。点「重来」再试一次吧。', hi: '咯咯！骰子点数已定。用本回合的1〜2步完成目标吧。', h1: '看看两个点数能走的所有子：第一步能给第二步开路吗？', h2: '从发光的子开始吧。', h3: '把发光的子走到发光的格子。', lsHi: '和我一起练习！讲解后5题答对4题合格。', lsPass: '{k}/5，合格！展开羽毛庆祝吧。', lsFail: '{k}/5。4题合格，再来一次吧。', start: '开始答题', stage: '{t} · No.{n}' },
    'zh-TW': { pz: '謎題', ls: '課程', book: '題集', daily: '每日一題', prog: '{a}/{b} 合格', list: '列表', hint: '提示', retry: '重來', end: '結束回合', next: '下一題', back: '回列表', ok: '哎呀，漂亮！', miss: '哎呀，沒達成目標。點「重來」再試一次吧。', hi: '咯咯！骰子點數已定。用本回合的1〜2步完成目標吧。', h1: '看看兩個點數能走的所有子：第一步能給第二步開路嗎？', h2: '從發光的子開始吧。', h3: '把發光的子走到發光的格子。', lsHi: '和我一起練習！講解後5題答對4題合格。', lsPass: '{k}/5，合格！展開羽毛慶祝吧。', lsFail: '{k}/5。4題合格，再來一次吧。', start: '開始答題', stage: '{t} · No.{n}' },
    ko: { pz: '퍼즐', ls: '레슨', book: '문제집', daily: '오늘의 문제', prog: '{a}/{b} 합격', list: '목록', hint: '힌트', retry: '다시', end: '턴 끝내기', next: '다음', back: '목록으로', ok: '어머, 훌륭해요!', miss: '어머, 목표에 닿지 못했어요. 「다시」로 한 번 더.', hi: '께엥! 주사위 눈은 정해져 있어요. 이번 턴의 1~2수로 목표를 이뤄요.', h1: '두 눈으로 움직일 말을 다 보고, 첫 수가 둘째 수의 길을 여는지 봐요.', h2: '빛나는 말부터 시작해요.', h3: '빛나는 말을 빛나는 칸으로.', lsHi: '저와 연습해요! 설명 뒤 5문제 중 4문제면 합격.', lsPass: '{k}/5 합격! 깃털을 펴고 축하해요.', lsFail: '{k}/5. 4문제면 합격이니 한 번 더 가요.', start: '문제로', stage: '{t} · No.{n}' },
    es: { pz: 'Problemas', ls: 'Lecciones', book: 'Libro de problemas', daily: 'Problema del día', prog: '{a}/{b} aprobadas', list: 'Lista', hint: 'Pista', retry: 'Otra vez', end: 'Terminar', next: 'Siguiente', back: 'A la lista', ok: '¡Vaya, espléndido!', miss: 'Ay, no llegaste a la meta. Pulsa «Otra vez».', hi: '¡Kiii-ao! Los dados están fijos. Cumple la meta con las jugadas de este turno.', h1: 'Mira todas las piezas que permiten los dados: ¿abre la primera jugada paso a la segunda?', h2: 'Empieza por la pieza que brilla.', h3: 'La pieza que brilla, a la casilla que brilla.', lsHi: '¡Practica conmigo! Tras la idea, cuatro de cinco para aprobar.', lsPass: '{k}/5: ¡aprobada! Abramos las plumas.', lsFail: '{k}/5. Con cuatro apruebas: otra vez, querido.', start: 'A las preguntas', stage: '{t} · N.º {n}' },
    fr: { pz: 'Problèmes', ls: 'Leçons', book: 'Recueil', daily: 'Problème du jour', prog: '{a}/{b} réussies', list: 'Liste', hint: 'Indice', retry: 'Rejouer', end: 'Finir le tour', next: 'Suivant', back: 'Vers la liste', ok: 'Ma foi, splendide !', miss: 'Oh, but non atteint. Touche « Rejouer ».', hi: 'Kiii-ao ! Les dés sont fixés. Atteins le but avec les coups de ce tour.', h1: 'Regarde toutes les pièces permises : le premier coup ouvre-t-il la voie au second ?', h2: 'Commence par la pièce qui brille.', h3: 'La pièce qui brille, sur la case qui brille.', lsHi: 'Entraîne-toi avec moi ! Après l’idée, quatre sur cinq pour réussir.', lsPass: '{k}/5 : réussie ! Déployons nos plumes.', lsFail: '{k}/5. Il en faut quatre : encore une fois, mon cher.', start: 'Aux questions', stage: '{t} · n° {n}' },
    pt: { pz: 'Problemas', ls: 'Lições', book: 'Livro de problemas', daily: 'Problema do dia', prog: '{a}/{b} aprovadas', list: 'Lista', hint: 'Dica', retry: 'De novo', end: 'Encerrar', next: 'Próximo', back: 'À lista', ok: 'Ora, esplêndido!', miss: 'Ah, a meta não foi alcançada. Toque em «De novo».', hi: 'Kiii-ao! Os dados estão fixos. Cumpra a meta com os lances deste turno.', h1: 'Veja todas as peças que os dados permitem: o primeiro lance abre caminho ao segundo?', h2: 'Comece pela peça que brilha.', h3: 'A peça que brilha, para a casa que brilha.', lsHi: 'Pratique comigo! Depois da ideia, quatro de cinco para passar.', lsPass: '{k}/5: aprovada! Abramos as penas.', lsFail: '{k}/5. Com quatro você passa: de novo, querido.', start: 'Às perguntas', stage: '{t} · N.º {n}' },
    de: { pz: 'Rätsel', ls: 'Lektionen', book: 'Rätselbuch', daily: 'Rätsel des Tages', prog: '{a}/{b} bestanden', list: 'Liste', hint: 'Tipp', retry: 'Nochmal', end: 'Zug beenden', next: 'Weiter', back: 'Zur Liste', ok: 'Ei, prächtig!', miss: 'Oh, Ziel verfehlt. Tippe „Nochmal“.', hi: 'Kiii-ao! Der Wurf steht fest. Erreiche das Ziel mit den Zügen dieser Runde.', h1: 'Schau alle erlaubten Figuren an: Öffnet der erste Zug den Weg für den zweiten?', h2: 'Beginne mit der leuchtenden Figur.', h3: 'Die leuchtende Figur aufs leuchtende Feld.', lsHi: 'Übe mit mir! Nach der Idee: vier von fünf zum Bestehen.', lsPass: '{k}/5 – bestanden! Federn auf zum Feiern.', lsFail: '{k}/5. Vier zum Bestehen – nochmal, Schätzchen.', start: 'Zu den Fragen', stage: '{t} · Nr. {n}' },
    ru: { pz: 'Задачи', ls: 'Уроки', book: 'Сборник', daily: 'Задача дня', prog: '{a}/{b} сдано', list: 'Список', hint: 'Подсказка', retry: 'Заново', end: 'Закончить ход', next: 'Дальше', back: 'К списку', ok: 'Ах, великолепно!', miss: 'Ой, цель не достигнута. Нажмите «Заново».', hi: 'Кии-ау! Бросок задан. Достигните цели ходами этого хода.', h1: 'Посмотрите на все фигуры костей: откроет ли первый ход путь второму?', h2: 'Начните со светящейся фигуры.', h3: 'Светящуюся фигуру — на светящуюся клетку.', lsHi: 'Тренируйтесь со мной! После идеи — четыре из пяти для зачёта.', lsPass: '{k}/5 — зачёт! Распустим перья.', lsFail: '{k}/5. Нужно четыре — ещё раз, дорогуша.', start: 'К вопросам', stage: '{t} · № {n}' },
    tr: { pz: 'Bulmacalar', ls: 'Dersler', book: 'Bulmaca kitabı', daily: 'Günün bulmacası', prog: '{a}/{b} geçti', list: 'Liste', hint: 'İpucu', retry: 'Tekrar', end: 'Turu bitir', next: 'Sonraki', back: 'Listeye', ok: 'Vay, harika!', miss: 'Ah, hedefe ulaşılmadı. «Tekrar»a dokun.', hi: 'Kii-ao! Zarlar belli. Bu turun hamleleriyle hedefe ulaş.', h1: 'Zarların izin verdiği taşlara bak: ilk hamle ikincisine yol açıyor mu?', h2: 'Parlayan taşla başla.', h3: 'Parlayan taşı parlayan kareye.', lsHi: 'Benimle çalış! Fikirden sonra beşte dört doğruyla geçersin.', lsPass: '{k}/5 — geçtin! Tüyleri açalım.', lsFail: '{k}/5. Dört gerekli, bir daha canım.', start: 'Sorulara', stage: '{t} · No.{n}' },
    id: { pz: 'Teka-teki', ls: 'Pelajaran', book: 'Buku soal', daily: 'Soal hari ini', prog: '{a}/{b} lulus', list: 'Daftar', hint: 'Petunjuk', retry: 'Ulangi', end: 'Akhiri giliran', next: 'Lanjut', back: 'Ke daftar', ok: 'Wah, hebat!', miss: 'Aduh, tujuan belum tercapai. Ketuk «Ulangi».', hi: 'Kiii-ao! Dadunya sudah ditentukan. Capai tujuan dengan langkah giliran ini.', h1: 'Lihat semua bidak yang diizinkan dadu: apakah langkah pertama membuka jalan langkah kedua?', h2: 'Mulailah dari bidak yang menyala.', h3: 'Bidak yang menyala, ke petak yang menyala.', lsHi: 'Berlatih bersamaku! Setelah gagasan, empat dari lima untuk lulus.', lsPass: '{k}/5 — lulus! Ayo kembangkan bulu.', lsFail: '{k}/5. Perlu empat — sekali lagi, Sayang.', start: 'Ke soal', stage: '{t} · No.{n}' },
    hi: { pz: 'पहेलियाँ', ls: 'पाठ', book: 'पहेली-पुस्तक', daily: 'आज की पहेली', prog: '{a}/{b} उत्तीर्ण', list: 'सूची', hint: 'संकेत', retry: 'फिर से', end: 'बारी खत्म', next: 'आगे', back: 'सूची पर', ok: 'वाह, शानदार!', miss: 'अरे, लक्ष्य नहीं मिला. «फिर से» दबाओ.', hi: 'कीं-आओ! पासे तय हैं. इस बारी की चालों से लक्ष्य पाओ.', h1: 'पासों से चलने वाले सब मोहरे देखो: क्या पहली चाल दूसरी का रास्ता खोलती है?', h2: 'चमकते मोहरे से शुरू करो.', h3: 'चमकता मोहरा, चमकते खाने पर.', lsHi: 'मेरे साथ अभ्यास करो! विचार के बाद पाँच में चार सही पर उत्तीर्ण.', lsPass: '{k}/5 — उत्तीर्ण! पंख फैलाकर जश्न मनाएँ.', lsFail: '{k}/5. चार चाहिए — एक बार और, प्यारे.', start: 'सवालों पर', stage: '{t} · No.{n}' },
    ar: { pz: 'ألغاز', ls: 'دروس', book: 'كتاب الألغاز', daily: 'لغز اليوم', prog: '{a}/{b} ناجح', list: 'القائمة', hint: 'تلميح', retry: 'أعد', end: 'إنهاء الدور', next: 'التالي', back: 'إلى القائمة', ok: 'يا للروعة!', miss: 'آه، لم يتحقق الهدف. اضغط «أعد».', hi: 'كيي-آو! النرد محدد. حقق الهدف بنقلات هذا الدور.', h1: 'انظر إلى كل القطع المسموحة: هل تفتح النقلة الأولى الطريق للثانية؟', h2: 'ابدأ بالقطعة المضيئة.', h3: 'القطعة المضيئة إلى المربع المضيء.', lsHi: 'تدرّب معي! بعد الفكرة، أربع من خمس للنجاح.', lsPass: '{k}/5 — نجحت! لنفرد الريش.', lsFail: '{k}/5. أربع للنجاح، مرة أخرى يا عزيزي.', start: 'إلى الأسئلة', stage: '{t} · رقم {n}' },
  };
  const gv = (l, k, v) => { let s = (GV[l] || GV.en)[k]; if (s == null) s = GV.en[k] || k; if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => v[x] !== undefined ? v[x] : ''); return s; };
  const escH = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pzRecs = (T, m) => T.list.map((_, j) => (m || lsj(PZKEY, {}))[T.id + ':' + j] || 0);
  const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const dailyRef = () => { if (!PZD || !PZD.themes.length) return null; const n = today(), Ti = n % PZD.themes.length, T = PZD.themes[Ti]; return { i: Ti, j: (n * 7919 + 13) % T.list.length, daily: true }; };
  const dailyDone = () => (lsj(DKEY, {}) || {})[today()] === 1;
  function firstOpen() { if (!PZD) return null; const m = lsj(PZKEY, {}); for (let i = 0; i < PZD.themes.length; i++) { const r = pzRecs(PZD.themes[i], m), j = r.findIndex(x => !x); if (j >= 0) return { i, j }; } return { i: 0, j: 0 }; }
  function dailyHtml(lang) {
    if (!PZD) loadPz().then(() => { const el = document.getElementById('bvPz'); if (el && el.querySelector('[data-chload]')) el.innerHTML = dailyHtml(lang); });
    const m = lsj(PZKEY, {}); let a = 0, all = 0; (PZD ? PZD.themes : []).forEach(T => { const r = pzRecs(T, m); a += r.filter(x => x > 0).length; all += r.length; });
    const pic = `<svg viewBox="0 0 64 48"><rect x="10" y="6" width="36" height="36" rx="3" fill="#e0b67c" stroke="#5a2a14" stroke-width="2"/><path d="M19 6v36M28 6v36M37 6v36M10 15h36M10 24h36M10 33h36" stroke="#3a2410" stroke-width="1"/><rect x="40" y="30" width="20" height="7" rx="2.5" fill="#fbf3e0" stroke="#8a6a3a" stroke-width="1.5"/><circle cx="46" cy="33.5" r="1.4" fill="#4a2a10"/><circle cx="51" cy="33.5" r="1.4" fill="#4a2a10"/><circle cx="56" cy="33.5" r="1.4" fill="#4a2a10"/><circle cx="23.5" cy="28.5" r="3.5" fill="#bf2c1c"/></svg>`;
    return `<button type="button" class="mxb cjbk mxwide" data-hbbook="1"${PZD ? '' : ' data-chload="1"'}><span class="pic">${pic}</span><span class="tx"><b>${escH(gv(lang, 'book'))}</b><small>${a}/${all || '…'}</small><span class="cjbar"><i style="width:${all ? a / all * 100 : 0}%"></i></span></span></button>`
      + `<button type="button" class="mxb pzd mxwide${dailyDone() ? ' pzok' : ''}" data-daily="daily"><span>${escH(gv(lang, 'daily'))}</span></button>`;
  }
  const dailyNext = () => dailyDone() ? (PZD ? firstOpen() : null) : 'daily';
  function sheetCss() {
    if (document.getElementById('chSheetCss')) return; const s = document.createElement('style'); s.id = 'chSheetCss';
    s.textContent = `.cjsheet{position:fixed;inset:0;z-index:95;background:rgba(20,8,16,.5);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s}.cjsheet.on{opacity:1}
.cjsheet .in{width:min(860px,94vw);max-height:86vh;overflow:auto;background:#fffaf2;border-radius:20px;padding:18px 18px 22px;box-shadow:0 20px 50px -20px rgba(0,0,0,.6);color:#3a2418}
.cjsheet .hd{display:flex;align-items:center;justify-content:space-between;font-weight:900;font-size:18px;margin-bottom:10px}.cjsheet .hd button{border:0;background:#f1e4cf;border-radius:50%;width:36px;height:36px;font-size:16px;cursor:pointer}
.cjsheet h4{margin:14px 0 6px;font-size:15px;color:#7a2453}.cjsheet h4 small{font-weight:600;color:#8a6a5a;margin-inline-start:8px}
.cjsheet .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:6px}
.cjsheet .grid button{height:46px;border-radius:10px;border:1px solid #e6d2b8;background:#fff;font-weight:800;font-size:14px;color:#5a3a28;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
.cjsheet .grid button small{font-size:10px;color:#e0a020;letter-spacing:-1px}.cjsheet .grid button.done{background:#fff4dc;border-color:#e8c46a}
.cjsheet .ls{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}.cjsheet .ls button{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;border:1px solid #e6d2b8;background:#fff;text-align:start;cursor:pointer;color:#3a2418}
.cjsheet .ls button svg{width:52px;height:52px;flex:none}.cjsheet .ls b{display:block;font-size:14px}.cjsheet .ls small{font-size:12px;color:#8a6a5a}.cjsheet .ls .st{margin-inline-start:auto;font-size:11px;font-weight:800;color:#2f7a43}
.mxb.cjbk{display:flex;align-items:center;gap:10px}.mxb.cjbk .pic svg{width:52px;height:40px}.mxb.cjbk .tx{display:flex;flex-direction:column;flex:1;min-width:0}.cjbar{display:block;height:5px;border-radius:3px;background:rgba(0,0,0,.1);overflow:hidden;margin-top:4px}.cjbar i{display:block;height:100%;background:#7a2453}`;
    document.head.appendChild(s);
  }
  function sheet(lang, title, html, bind) {
    sheetCss(); const old = document.getElementById('chSheet'); if (old) old.remove();
    const sh = document.createElement('div'); sh.className = 'cjsheet'; sh.id = 'chSheet'; sh.innerHTML = `<div class="in" role="dialog"><div class="hd"><span>${escH(title)}</span><button type="button" data-x="1" aria-label="✕">✕</button></div>${html}</div>`;
    document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
    const close = () => { sh.classList.remove('on'); setTimeout(() => sh.remove(), 220); };
    sh.addEventListener('click', e => { if (e.target === sh || e.target.closest('[data-x]')) { close(); return; } bind(e, close); });
  }
  function bookSheet(lang, go) {
    loadPz().then(() => {
      const m = lsj(PZKEY, {});
      const html = PZD.themes.map((T, i) => { const r = pzRecs(T, m); return `<h4>${escH(tr('pz.th.' + T.id, lang))}<small>${escH(tr('pz.th.' + T.id + '.sub', lang))}</small></h4><div class="grid">${T.list.map((_, j) => `<button type="button" class="${r[j] ? 'done' : ''}" data-pz="${i}:${j}">${j + 1}<small>${'★'.repeat(r[j] || 0)}</small></button>`).join('')}</div>`; }).join('');
      sheet(lang, gv(lang, 'book'), html, (e, close) => { const b = e.target.closest('[data-pz]'); if (!b) return; close(); const [i, j] = b.dataset.pz.split(':').map(Number); go({ i, j }); });
    });
  }
  function lessonHtml(lang) {
    if (!LSD) loadLs().then(() => { const el = document.getElementById('bvLs'); if (el && el.querySelector('[data-chload]')) el.innerHTML = lessonHtml(lang); });
    const pr = window.ChtLessons ? ChtLessons.progress() : lsj('aicoding-chaturaji-lessons', {}), n = LSD ? LSD.steps.length : 0, ok = LSD ? LSD.steps.filter(L => pr[L.id] && pr[L.id].clear).length : 0;
    const pic = `<svg viewBox="0 0 64 48"><path d="M10 18 32 8l22 10-22 10z" fill="#f7e8f0" stroke="#7a2453" stroke-width="2.2"/><path d="M18 22v8c0 3 6 6 14 6s14-3 14-6v-8" fill="none" stroke="#7a2453" stroke-width="2.2"/></svg>`;
    return `<button type="button" class="mxb cjbk mxwide" data-c4ls="list"${LSD ? '' : ' data-chload="1"'}><span class="pic">${pic}</span><span class="tx"><b>${escH(gv(lang, 'ls'))}</b><small>${escH(gv(lang, 'prog', { a: ok, b: n || '…' }))}</small><span class="cjbar"><i style="width:${n ? ok / n * 100 : 0}%"></i></span></span></button>`;
  }
  function lessonSheet(lang, go) {
    loadLs().then(() => {
      const X = window.ChtLessons, pr = X.progress(), B = window.ChtBoard;
      const html = ['basic', 'strategy'].map(c => `<h4>${escH(X.t(lang, 'course.' + c))}</h4><div class="ls">${LSD.steps.map((L, i) => L.course !== c ? '' : `<button type="button" data-ls="${L.id}">${L.icon ? X.icon(L) : B.svg({ b: L.problems[0].b }, { mini: true, rot: -90 * L.problems[0].me })}<span><b>${i + 1}. ${escH(X.t(lang, 'ls.' + L.id + '.title'))}</b><small>${escH(X.t(lang, 'ls.' + L.id + '.sub'))}</small></span><span class="st">${pr[L.id] && pr[L.id].clear ? '✓' : ''}</span></button>`).join('')}</div>`).join('');
      sheet(lang, gv(lang, 'ls'), html, (e, close) => { const b = e.target.closest('[data-ls]'); if (!b) return; close(); go(b.dataset.ls); });
    });
  }
  function lessonNext() { if (!LSD) return null; const pr = window.ChtLessons ? ChtLessons.progress() : {}; const L = LSD.steps.find(x => !(pr[x.id] && pr[x.id].clear)) || LSD.steps[0]; return L ? L.id : null; }
  // the guide panel (the rules course's .rgd look)
  function guidePanel(ctx, lang) {
    const R = window.AtlasRules && AtlasRules.chaturaji, img = R ? R.GUIDE : '', nm = R ? (R.NAME[lang] || R.NAME.en) : '';
    const el = document.createElement('div'); el.className = 'rgd';
    el.innerHTML = `<div class="rgd-in"><div class="pic"><img src="${img}" alt="" onerror="this.onerror=null;this.src='../images/atlas/av/peacock-0.webp'"></div><div class="bub"><div class="nm">${escH(nm)}<span class="pg"></span></div><div class="tx"></div><div class="cnt"></div></div></div><div class="rgd-act"></div>`;
    (ctx.panel || document.getElementById('bv') || document.body).appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    let typeT = 0;
    return {
      el, say(html) { const tx = el.querySelector('.tx'); tx.innerHTML = html; clearInterval(typeT); const nodes = []; (function w(n) { n.childNodes.forEach(c => { if (c.nodeType === 3) nodes.push([c, c.textContent]); else w(c); }); })(tx); nodes.forEach(([n]) => { n.textContent = ''; }); let ni = 0, ci = 0; typeT = setInterval(() => { for (let k = 0; k < 2; k++) { if (ni >= nodes.length) return clearInterval(typeT); const [n, s] = nodes[ni]; n.textContent = s.slice(0, ++ci); if (ci >= s.length) { ni++; ci = 0; } } }, 22); tx.onclick = () => { clearInterval(typeT); nodes.forEach(([n, s]) => { n.textContent = s; }); }; },
      pg(t) { el.querySelector('.pg').textContent = t ? ' ' + t : ''; },
      tip(h) { el.querySelector('.cnt').innerHTML = h ? `<span class="tag">${h}</span>` : ''; },
      buttons(list) { const a = el.querySelector('.rgd-act'); a.innerHTML = list.map((b, i) => `<button type="button" class="btn ${b.big ? 'big' : 'ghost sm'}" data-i="${i}"${b.off ? ' disabled' : ''}>${escH(b.label)}</button>`).join(''); a.querySelectorAll('button').forEach(x => { x.onclick = () => list[+x.dataset.i].go(); }); },
      stop() { clearInterval(typeT); el.remove(); },
    };
  }
  function puzzleRun(ctx, pend) {
    const lang = ctx.lang, E = window.ChaturajiEngine; let stopped = false, game = null, panel = null, ref = null, P = null, T = null, hl = 0, hinted = false, failed = false, done = false;
    const holder = { get human() { return 0; }, noBar: true, noUndo: true, noHint: true, noResign: true, canUndo: () => false, canHint: () => false, canResign: () => false, undo() {}, resign() {}, hint: () => Promise.resolve(false), inset: () => panel ? panel.el.offsetHeight + 16 : 180,
      stop() { stopped = true; if (game) game.stop(); if (panel) panel.stop(); } };
    loadPz().then(() => { if (stopped || !PZD.themes.length) return; ref = pend && pend.i != null ? pend : pend === 'daily' || !pend ? (dailyDone() && !pend ? firstOpen() : dailyRef()) : firstOpen(); load(); });
    function load() {
      T = PZD.themes[ref.i]; P = T.list[ref.j]; hl = 0; hinted = false; failed = false; done = false;
      if (game) game.stop(); if (!panel) panel = guidePanel(ctx, lang);
      game = start(Object.assign({}, ctx, { pz: { spec: P, me: P.me, dice: P.d, ready: () => {}, moved: (u, info) => moved(info) }, mode: 'puzzle' }));
      ctx.hud(`<span class="cjpill on"><i style="background:${window.Table3D.chaturaji.CSS[P.me]}"></i>${escH(tr('you', lang))}</span><span class="cjmsg">${escH(P.g === 'max' ? tr('pz.goal.max', lang, { n: P.n }) : tr('pz.goal.' + P.g, lang))}</span>`);
      panel.pg(gv(lang, 'stage', { t: (ref.daily ? gv(lang, 'daily') + ' · ' : '') + tr('pz.th.' + T.id, lang), n: ref.j + 1 }));
      panel.say(gv(lang, 'hi') + '<br><b>' + escH(P.g === 'max' ? tr('pz.goal.max', lang, { n: P.n }) : tr('pz.goal.' + P.g, lang)) + '</b>'); paintBtns();
    }
    function check(final) {
      const st = game.pz.engine(), me = P.me, h = st.pts[me] - (P.p0 || 0);
      if (P.g === 'king') return [0, 1, 2].some(k => !E.friend(st, k, me) && P.b.includes(E.PC(k, E.K)) && !E.kingOn(st, k));
      if (P.g === 'max') { let lost = 0; for (const v of P.b) if (v) lost++; let now = 0; for (let i = 0; i < 64; i++) if (st.b[i]) now++; return got() >= P.n; }
      if (P.g === 'boat') { let b0 = 0, b1 = 0; for (const v of P.b) if (v && E.typeOf(v) === E.BO) b0++; for (let i = 0; i < 64; i++) if (st.b[i] && E.typeOf(st.b[i]) === E.BO) b1++; return b0 - b1 >= 2; }
      if (P.g === 'safe') { if (!final) return false; const k = E.kingSq(st, me); if (k < 0) return false; for (let i = 0; i < 64; i++) { const v = st.b[i]; if (!v || E.friend(st, E.seatOf(v), me) || st.ctrl[E.seatOf(v)] < 0) continue; if (E.attacks(st, i, []).includes(k)) return false; } return true; }
      return false;
    }
    function got() { const st = game.pz.engine(); let s0 = 0, s1 = 0; for (const v of P.b) if (v && !E.friend(st, E.seatOf(v), P.me)) s0 += E.VAL[E.typeOf(v)]; for (let i = 0; i < 64; i++) { const v = st.b[i]; if (v && !E.friend(st, E.seatOf(v), P.me)) s1 += E.VAL[E.typeOf(v)]; } return s0 - s1; }
    function moved(info) { if (done) return; const fin = info.over; if (check(fin)) return solved(); if (fin) return miss(); game.pz.mark(null); hl = 0; paintBtns(); }
    function solved() {
      done = true; const stars = failed || hinted ? 2 : 3, m = lsj(PZKEY, {}), k = T.id + ':' + ref.j; if (!m[k] || m[k] < stars) m[k] = stars; lsput(PZKEY, m);
      if (ref.daily) { const d = lsj(DKEY, {}); d[today()] = 1; lsput(DKEY, d); }
      SND.win(); panel.say('<b>' + escH(gv(lang, 'ok')) + '</b> ' + '★'.repeat(stars)); paintBtns();
    }
    function miss() { done = true; failed = true; SND.lose(); panel.say(escH(gv(lang, 'miss'))); paintBtns(); }
    function hint() { if (done) return; hinted = true; hl = Math.min(3, hl + 1); const used = game.pz.moves().length, mv = P.s[used] || P.s[0]; if (hl === 1) { panel.say(escH(gv(lang, 'h1'))); return; } if (mv) game.pz.mark(hl >= 3 ? mv.f + '.' + mv.t : mv.f + '.-1'); panel.say(escH(gv(lang, hl >= 3 ? 'h3' : 'h2'))); }
    function retry() { failed = failed || game.pz.moves().length > 0; done = false; hl = 0; load(); failed = true; }
    function endTurn() { if (done) return; const s = game.pz.pass(); if (check(true)) solved(); else miss(); }
    function next() { const nx = ref.j + 1 < T.list.length ? { i: ref.i, j: ref.j + 1 } : ref.i + 1 < PZD.themes.length ? { i: ref.i + 1, j: 0 } : null; if (nx) { ref = nx; load(); } }
    function paintBtns() {
      panel.buttons([
        { label: gv(lang, 'list'), go: () => bookSheet(lang, r => { ref = r; load(); }) },
        { label: gv(lang, 'hint'), go: hint, off: done },
        { label: gv(lang, 'retry'), go: retry },
        done ? { label: gv(lang, 'next') + ' ▶', go: next, big: true } : { label: gv(lang, 'end'), go: endTurn, big: true },
      ]);
    }
    return holder;
  }
  function lessonRun(ctx, id) {
    const lang = ctx.lang, E = window.ChaturajiEngine; let stopped = false, game = null, panel = null, L = null, k = -1, res = [], judged = false;
    const holder = { get human() { return 0; }, noBar: true, noUndo: true, noHint: true, noResign: true, canUndo: () => false, canHint: () => false, canResign: () => false, undo() {}, resign() {}, hint: () => Promise.resolve(false), inset: () => panel ? panel.el.offsetHeight + 16 : 180,
      stop() { stopped = true; if (game) game.stop(); if (panel) panel.stop(); } };
    const X = () => window.ChtLessons, LT = (key, v) => X().t(lang, key, v);
    loadLs().then(() => { if (stopped) return; L = LSD.steps.find(s => s.id === id) || LSD.steps[0]; panel = guidePanel(ctx, lang); go(-1); });
    function boardOf(P, lock) { if (game) game.stop(); game = start(Object.assign({}, ctx, { pz: { spec: P, me: P.me, dice: P.d, lock, ready: () => { if (k < 0) game.pz.mark((P.ring || []).map(i => [i, 'ring'])); }, moved: (u, info) => moved(u) }, mode: 'puzzle' })); }
    function go(n) {
      k = n; judged = false; const P = L.problems[Math.max(0, k)];
      ctx.hud(`<span class="cjpill on"><i style="background:#7a2453"></i>${escH(gv(lang, 'ls'))}</span><span class="cjmsg">${escH(LT('ls.' + L.id + '.title'))}</span>`);
      if (k < 0) { boardOf(P, true); panel.pg(''); panel.say(escH(gv(lang, 'lsHi')) + '<br>' + escH(LT('ls.' + L.id + '.intro'))); panel.buttons([{ label: gv(lang, 'back'), go: () => lessonSheet(lang, i => { L = LSD.steps.find(s => s.id === i) || L; res = []; go(-1); }) }, { label: gv(lang, 'start') + ' ▶', go: () => go(0), big: true }]); return; }
      if (k >= L.problems.length) { const r = res.filter(x => x).length; X().save(L.id, r, L.problems.length); if (r >= 4) SND.win(); panel.pg(''); panel.say(escH(gv(lang, r >= 4 ? 'lsPass' : 'lsFail', { k: r }))); panel.buttons([{ label: gv(lang, 'back'), go: () => lessonSheet(lang, i => { L = LSD.steps.find(s => s.id === i) || L; res = []; go(-1); }) }, { label: (r >= 4 ? gv(lang, 'next') : LT('ls.again')) + ' ▶', go: () => { if (r >= 4) { const i = LSD.steps.indexOf(L); L = LSD.steps[(i + 1) % LSD.steps.length]; } res = []; go(-1); }, big: true }]); if (ctx.onDone) try { ctx.onDone(); } catch (e) {} return; }
      boardOf(P, false); panel.pg(LT('ls.q', { i: k + 1, n: L.problems.length })); panel.say('<b>' + escH(LT('ls.' + L.id + '.goal')) + '</b>');
      panel.buttons([{ label: gv(lang, 'hint'), go: () => { if (judged) return; game.pz.mark(X().hintPts(P).map(i => [i, 'ring'])); panel.say(escH(LT('ls.' + L.id + '.hint'))); } }, { label: gv(lang, 'next') + ' ▶', go: () => { if (judged) go(k + 1); }, big: true }]);
    }
    let before = null;
    function moved(u) {
      if (judged || k < 0) return; judged = true; const P = L.problems[k];
      // the position before the move: the problem itself (the first move of the turn)
      const s0 = E.newGame('biruni', P.o || null); s0.b = Int8Array.from(P.b); s0.turn = P.me; s0.ph = 'roll'; s0.ctrl = [0, 1, 2, 3].map(q => E.kingOn(s0, q) ? q : -1); if (s0.ctrl[P.me] < 0) s0.ctrl[P.me] = P.me; s0.kc = s0.ctrl.map(c => c < 0 ? 1 : 0); E.roll(s0, P.d);
      const [f, t] = u.split('=')[0].split('.').map(Number), m = { f, t };
      const r = X().say(E, L.id, P, s0, m, lang); res[k] = r.right; if (r.right) SND.win(); else SND.lose();
      panel.say(r.html);
      setTimeout(() => { if (stopped || !judged) return; boardOf(P, true); setTimeout(() => { if (!stopped && game) game.pz.mark([[{ m: P.best.f + '.' + P.best.t }, 'ok']].concat(r.right ? [] : [[{ m: u.split('=')[0] }, 'ng']])); }, 950); }, 900);
      if (r.right) { const k0 = k; setTimeout(() => { if (!stopped && k === k0) go(k + 1); }, 3600); }
    }
    return holder;
  }

  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.chaturaji = { mx: true, levels: 15, sides: false, modes: ['ai', 'rated', 'pvp'], table: true, tableModes: ['ai', 'pvp'], sizes: SIZES, size0: 1, sizePick: true, optInfo, sizeLabel: l => PL[l] || PL.en, sizeName, levelInfo, start: startAny, SND, RULE_OF, RATING,
    dailyHtml, dailyNext, bookSheet, lessonHtml, lessonSheet, lessonNext, pending: null, loadPz, loadLs };
  function startAny(ctx) {
    const AD = window.Atlas3D.chaturaji, pend = AD.pending; AD.pending = null;
    if (pend && pend.ls != null) return lessonRun(ctx, pend.ls);
    if (ctx.mode === 'puzzle' || pend) return puzzleRun(ctx, pend);
    return start(ctx);
  }
})();
