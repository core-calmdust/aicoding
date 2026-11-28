// HimeJan game — the hand/round state machine (4-player riichi), with character skills.
// Drives 4 agents (human UI or BOT) through async calls and reports every step to a UI hook.
//
//   const g = new MJGame({ agents:[a0,a1,a2,a3], chars:[c0..c3], rules:{ length:'south'|'east', skills:true }, seed, ui: async (ev, data) => {} });
//   await g.run();
//
// Agent:  agent.turn(g, seat, opts)  -> {act:'tsumo'|'discard'|'riichi'|'ankan'|'kakan'|'kyuushu'|'skill', id, t}
//         agent.react(g, seat, opts) -> {act:'ron'|'pon'|'chi'|'minkan'|'pass', use:[ids]}
(function (root) {
'use strict';
const MJ = root.MJ || (typeof require !== 'undefined' ? require('./engine.js') : null);
const SK = root.MJSkills || (typeof require !== 'undefined' ? require('./skills.js') : null);
const T = id => id >> 2;

function rng(seed) {
  let a = seed >>> 0;
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const WIND = [27, 28, 29, 30];

class MJGame {
  constructor(o) {
    this.agents = o.agents;
    this.chars = o.chars || [null, null, null, null];
    // costSplit (ユーザー 2026-11-15: 別々方式で遊んでみたい): each of the two skills' costs rises on its own; the one free use is shared
    this.rules = Object.assign({ length: 'south', skills: true, start: 25000, ret: 30000, aka: true, costSplit: true }, o.rules || {});
    this.ui = o.ui || (async () => {});
    this.rand = rng(o.seed == null ? (Math.random() * 2 ** 32) >>> 0 : o.seed);
    this.scores = [0, 1, 2, 3].map(() => this.rules.start);
    this.round = 0;          // 0 East, 1 South, 2 West
    this.kyoku = 0;          // the hand within the round (0-3)
    // 起家 (the first dealer): drawn at random (ユーザー 2026-11-14: the player does not always start as East); o.oya fixes it
    this.oya0 = o.oya != null ? o.oya : Math.floor(Math.random() * 4);
    this.honba = 0;
    this.kyotaku = 0;        // points on the table (riichi sticks, skill costs)
    this.skillUses = [0, 0, 0, 0];
    this.skillFree = [false, false, false, false];   // the one free use of the game is spent
    this.over = false;
    this.log = [];
    this.lastRoundIdx = this.rules.length === 'east' ? 0 : 1;
    this.aborted = false;
  }

  // ---------------------------------------------------------------- helpers
  get dealer() { return (this.oya0 + this.kyoku) % 4; }   // the dealer's seat
  seatWind(s) { return WIND[(s - this.dealer + 4) % 4]; }
  roundWind() { return WIND[this.round]; }
  isDealer(s) { return s === this.dealer; }
  liveLeft() { return this.liveEnd - this.livePos; }
  // A seat has one or two skills: her own (slot 0) and, with a partner — a sister of the same family — the partner's (slot 1).
  // (ユーザー 2026-11-15) The cost is shared by the two: the first use in a game is free for one of them (never for a skill
  // with noFree — 封じ), and every later use costs more by the count of uses, whichever skill it is:
  // the skill's base on the 2nd use, ×2 on the 3rd, ×4 on the 4th … (封じ: half its base on the 1st, the base on the 2nd, …). Paid into the pot.
  slot(s, i) {
    const c = this.chars[s]; if (!c) return null;
    const id = i ? (c.skill2 !== c.skill ? c.skill2 : null) : c.skill;   // (the same skill twice is one skill)
    return id && SK.get(id) ? { sk: SK.get(id), tier: (i ? c.tier2 : c.tier) | 0 } : null;
  }
  skillCost(s, i) {
    const n = this.skillUses[s];
    const sl = this.slot(s, i | 0), sk = sl && sl.sk;
    const noFree = !!(sk && sk.noFree);
    if (!noFree && !this.skillFree[s]) return 0;
    const base = SK.costOf ? SK.costOf((this.rules.costs && sk && this.rules.costs[sk.id]) || (sk && sk.cost) || 1000, sl.tier) : ((this.rules.costs && sk && this.rules.costs[sk.id]) || (sk && sk.cost) || 1000);   // (the skill's rarity adds a little: skills.js COST_K)
    // rules.costSplit (on by default; off = one count for both, as before): each skill's cost rises with its own paid uses only —
    // base, ×2, ×4 … (封じ: half, base, ×2 …); the one free use of the game is still shared
    if (this.rules.costSplit) { const p = this.paidUses ? this.paidUses[s][i | 0] : 0; return (noFree ? base / 2 : base) * Math.pow(2, p); }
    if (noFree) return base / 2 * Math.pow(2, n);
    return base * Math.pow(2, Math.max(0, n - 1));
  }
  skillOf(s, i) { const sl = this.slot(s, i | 0); return sl ? sl.sk : null; }
  // i: the slot (0 / 1); left out = either
  canSkill(s, timing, i) {
    if (i == null) return this.canSkill(s, timing, 0) || this.canSkill(s, timing, 1);
    const p = this.P[s];
    if (!this.rules.skills) return false;
    const sk = this.skillOf(s, i);
    if (!sk || p.skUsed[i]) return false;
    if ((sk.timing || 'turn') !== (timing || 'turn')) return false;
    if (sk.can && !sk.can(this, s)) return false;
    return this.scores[s] >= this.skillCost(s, i);
  }
  doraInds() { return this.doraIdx.map(i => T(this.dead[i])); }
  uraInds() { return this.doraIdx.map(i => T(this.dead[i + 1])); }
  visibleCount(t, seat) {      // copies of type t visible to seat (rivers, melds, dora, own hand)
    let n = 0;
    for (const p of this.P) {
      for (const r of p.river) if (T(r.id) === t && !r.taken) n++;
      for (const m of p.melds) for (const id of m.tiles) if (T(id) === t) n++;
    }
    for (const t2 of this.doraInds()) if (t2 === t) n++;
    if (seat != null) for (const id of this.P[seat].hand) if (T(id) === t) n++;
    return n;
  }

  async emit(ev, data) { this.log.push([ev, data]); await this.ui(ev, data || {}); }

  // ---------------------------------------------------------------- game
  async run() {
    await this.emit('game-start', { scores: this.scores.slice() });
    while (!this.over) {
      await this.playHand();
      this.checkEnd();
    }
    // leftover sticks go to the top
    const rank = this.ranking();
    if (this.kyotaku) { this.scores[rank[0]] += this.kyotaku; this.kyotaku = 0; }
    await this.emit('game-end', { scores: this.scores.slice(), rank: this.ranking() });
    return this.ranking();
  }
  ranking() { const o = s => (s - this.oya0 + 4) % 4; return [0, 1, 2, 3].sort((a, b) => this.scores[b] - this.scores[a] || o(a) - o(b)); }   // (ties: the nearer to 起家 first)

  checkEnd() {
    if (this.scores.some(s => s < 0)) { this.over = true; return; }
    const r = this.lastResult;
    const last = this.round >= this.lastRoundIdx && this.kyoku === 3;
    const dealerKeeps = r && r.renchan;
    const top = Math.max(...this.scores);
    if (last) {
      if (dealerKeeps) {
        // agari-yame / tenpai-yame: dealer is top with >= return points
        if (this.ranking()[0] === this.dealer && this.scores[this.dealer] >= this.rules.ret) { this.over = true; return; }   // (2026-11-18: was seat 3 fixed, so it only ended when the dealer happened to be seat 3)
        return;
      }
      if (top >= this.rules.ret) { this.over = true; return; }
      if (this.round >= this.lastRoundIdx + 1) { this.over = true; return; }   // west 4 ends regardless
    } else if (this.round > this.lastRoundIdx && top >= this.rules.ret) { this.over = true; return; } // sudden death in west
    if (this.round > this.lastRoundIdx + 1) { this.over = true; return; }
    if (!dealerKeeps) {
      this.kyoku++;
      if (this.kyoku === 4) { this.kyoku = 0; this.round++; }
      if (this.round > this.lastRoundIdx + 1) this.over = true;
    }
  }

  // ---------------------------------------------------------------- hand
  async playHand() {
    const wall = [];
    for (let i = 0; i < 136; i++) wall.push(i);
    for (let i = wall.length - 1; i > 0; i--) { const j = (this.rand() * (i + 1)) | 0; [wall[i], wall[j]] = [wall[j], wall[i]]; }
    // (2026-11-29 大百科の麻雀のレジューム) nextWall: the wall of a hand being played again after the page was reloaded — the same deal; wall0: kept for that
    if (this.nextWall && this.nextWall.length === 136) wall.splice(0, 136, ...this.nextWall); this.nextWall = null; this.wall0 = wall.slice();
    this.wall = this.testWall ? this.testWall.slice() : wall;   // (testWall: tools/test-rules.js only)
    this.dead = wall.slice(122);          // 14: [0..3] rinshan, [4]+2k dora indicators, [5]+2k ura
    this.livePos = 0; this.liveEnd = 122;
    this.rinshanPos = 0;
    this.doraIdx = [4];
    this.kans = 0;
    this.kanSeats = new Set();
    this.firstGo = true;                   // no calls yet & within the first go-around
    this.turnCount = 0;
    this.lastResult = null;
    this.P = [0, 1, 2, 3].map(s => ({
      seat: s, hand: [], melds: [], river: [], riichi: false, dblRiichi: false, ippatsu: false, riichiTurn: -1,
      furitenTemp: false, furitenRiichi: false, discards: new Set(), skUsed: [false, false], fx: {}, firstTurn: true,
    }));
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const s = (this.dealer + k) % 4; for (let n = 0; n < 4; n++) this.P[s].hand.push(this.draw()); }
    for (let k = 0; k < 4; k++) { const s = (this.dealer + k) % 4; this.P[s].hand.push(this.draw()); }
    for (const p of this.P) p.hand.sort((a, b) => a - b);
    await this.emit('hand-start', { round: this.round, kyoku: this.kyoku, honba: this.honba, kyotaku: this.kyotaku, scores: this.scores.slice() });

    let cur = this.dealer;
    // deal-time skills: each player with one decides now, in turn order from the dealer
    if (this.rules.skills) {
      for (let k = 0; k < 4; k++) {
        const s = (this.dealer + k) % 4;
        const ag = this.agents[s];
        for (let i = 0; i < 2; i++) {
          if (!this.canSkill(s, 'deal', i)) continue;
          const sl = this.slot(s, i);
          const yes = ag.dealSkill ? await ag.dealSkill(this, s, { cost: this.skillCost(s, i), skill: sl.sk.id, tier: sl.tier, slot: i }) : false;
          if (yes && this.canSkill(s, 'deal', i)) await this.useSkill(s, i);
        }
      }
    }
    let drawn = this.draw();
    this.P[cur].hand.push(drawn);
    let rinshan = false;
    await this.emit('draw', { seat: cur, id: drawn });

    for (;;) {
      // ----- turn of `cur` (has 14 - 3*melds tiles)
      const res = await this.turn(cur, drawn, rinshan);
      rinshan = false;
      if (res.end) return;
      if (res.kan) {                      // ankan / kakan done -> rinshan draw (chankan handled inside)
        if (res.end) return;
        drawn = this.drawRinshan();
        this.P[cur].hand.push(drawn);
        rinshan = true;
        await this.emit('draw', { seat: cur, id: drawn, rinshan: true });
        continue;
      }
      // discard happened: res.id
      const d = res.id;
      const call = await this.callPhase(cur, d);
      if (call.end) return;
      if (call.caller != null) {
        cur = call.caller;
        if (call.minkan) {
          drawn = this.drawRinshan();
          this.P[cur].hand.push(drawn);
          rinshan = true;
          await this.emit('draw', { seat: cur, id: drawn, rinshan: true });
        } else drawn = null;
        continue;
      }
      { const ab = this.midAbort(); if (ab) { await this.abort(ab); return; } }   // 四風連打 / 四家立直
      // next player
      if (this.liveLeft() === 0) { await this.exhaustive(); return; }
      if (this.kans >= 4 && this.kanSeats.size > 1) { await this.abort('suukaikan'); return; }
      cur = (cur + 1) % 4;
      if (cur === this.dealer) this.firstGo = false;
      drawn = this.drawFor(cur);
      this.P[cur].hand.push(drawn);
      await this.emit('draw', { seat: cur, id: drawn });
    }
  }

  // (2026-11-18, ユーザー「未実装ルールに対応」) after a discard nobody called or ronned:
  //   四風連打 — the four first discards are all the same wind, with no call before them
  //   四家立直 — all four are in riichi (the fourth's stick is down and stays on the table)
  midAbort() {
    if (this.firstGo && this.P.every(q => q.river.length === 1 && !q.melds.length)) {
      const w0 = T(this.P[0].river[0].id);
      if (w0 >= 27 && w0 <= 30 && this.P.every(q => T(q.river[0].id) === w0)) return 'suufon';
    }
    if (this.P.every(q => q.riichi)) return 'suucha';
    return null;
  }
  draw() { return this.wall[this.livePos++]; }
  // skill "lure": the next draws become effective tiles when one is left in the live wall
  drawFor(s) {
    const p = this.P[s];
    if (p.fx.lure > 0) {
      p.fx.lure--;
      const m = p.melds.length, c = MJ.countsIds(p.hand), sh = MJ.shanten(c, m);
      const W = p.fx.lureW || 1;           // higher tiers compare more candidates and keep the widest
      let pick = -1, pickUk = -1, found = 0;
      const seenT = new Set();
      for (let i = this.livePos; i < this.liveEnd && found < W; i++) {
        const t = T(this.wall[i]);
        if (c[t] >= 4 || seenT.has(t)) continue;
        seenT.add(t);
        c[t]++;
        // 14 tiles: best shanten after the best discard, and the widest acceptance at that shanten
        let best = 9, uk = 0;
        for (let d = 0; d < 34; d++) if (c[d]) {
          c[d]--;
          const s2 = MJ.shanten(c, m);
          if (s2 < best) { best = s2; uk = 0; }
          if (s2 === best && W > 1) { let u = 0; for (let x = 0; x < 34; x++) if (c[x] < 4) { c[x]++; if (MJ.shanten(c, m) < s2) u += 4 - c[x] + 1; c[x]--; } uk = Math.max(uk, u); }
          c[d]++;
        }
        c[t]--;
        if (best < sh) { found++; if (uk > pickUk) { pickUk = uk; pick = i; } }
      }
      if (pick >= 0) [this.wall[pick], this.wall[this.livePos]] = [this.wall[this.livePos], this.wall[pick]];
    }
    return this.draw();
  }
  drawRinshan() {
    const id = this.dead[this.rinshanPos++];
    this.liveEnd--;                       // haitei moves one tile earlier
    return id;
  }
  async revealDora() {
    if (this.doraIdx.length >= 5) return;
    this.doraIdx.push(4 + this.doraIdx.length * 2);
    await this.emit('dora', { inds: this.doraInds() });
  }

  // ---------------------------------------------------------------- one turn (after a draw or a call)
  async turn(s, drawn, rinshan) {
    const p = this.P[s];
    const afterCall = drawn == null;
    for (;;) {
      this.curDrawn = drawn; this.curSeat = s;
      const opts = { drawn, rinshan, afterCall };
      const c = MJ.countsIds(p.hand);
      if (!afterCall) {
        const ag = this.agariFor(s, T(drawn), true, { rinshan });
        opts.canTsumo = !!ag; opts.tsumoRes = ag;
        const sealed = this.P.some((q, i) => i !== s && q.fx.seal);   // skill "seal": no riichi for the others this hand
        if (!p.riichi && p.melds.every(m => m.type === 'ankan')) {
          const rd = this.riichiDiscards(p);
          // tenpai but riichi not allowed: tell the player why
          const why = sealed ? 'sealed' : this.scores[s] < 1000 ? 'points' : this.liveLeft() < 4 ? 'wall' : '';
          if (why) { if (rd.length) opts.riichiBlocked = why; }
          else opts.riichi = rd;
        }
        opts.ankans = []; opts.kakans = [];
        if (this.liveLeft() > 0 && this.kans < 4) {
          for (let t = 0; t < 34; t++) if (c[t] === 4 && (!p.riichi || this.riichiKanOk(p, t, drawn))) opts.ankans.push(t);
          if (!p.riichi) for (const m of p.melds) if (m.type === 'pon' && c[m.t] >= 1) opts.kakans.push(m.t);
        }
        if (this.firstGo && p.firstTurn) {
          let k = 0; for (let t = 0; t < 34; t++) if (MJ.isYao(t) && c[t]) k++;
          opts.canKyuushu = k >= 9;
        }
      }
      opts.canSkills = [this.canSkill(s, 'turn', 0), this.canSkill(s, 'turn', 1)];
      opts.canSkill = opts.canSkills[0] || opts.canSkills[1];
      opts.forbid = afterCall ? this.kuikae(p) : [];
      opts.mustTsumogiri = p.riichi && !afterCall;
      const a = await this.agents[s].turn(this, s, opts);

      if (a.act === 'skill' && opts.canSkill) {
        const i = a.slot != null && opts.canSkills[a.slot | 0] ? a.slot | 0 : opts.canSkills[0] ? 0 : 1;
        await this.useSkill(s, i);
        if (p.fx.swapped) { drawn = p.fx.swapped; p.fx.swapped = null; }
        continue;
      }
      if (a.act === 'tsumo' && opts.canTsumo) { await this.agari([s], null, true, { rinshan }); return { end: true }; }
      if (a.act === 'kyuushu' && opts.canKyuushu) { await this.abort('kyuushu', s); return { end: true }; }
      if ((a.act === 'ankan' && opts.ankans && opts.ankans.includes(a.t)) || (a.act === 'kakan' && opts.kakans && opts.kakans.includes(a.t))) {
        const r = await this.doKan(s, a.act, a.t);
        return r;
      }
      // discard (or riichi)
      let id = a.id;
      if (opts.mustTsumogiri) id = drawn;
      if (!p.hand.includes(id)) id = afterCall ? p.hand.find(x => !opts.forbid.includes(T(x))) : (drawn != null ? drawn : p.hand[p.hand.length - 1]);
      if (afterCall && opts.forbid.includes(T(id))) id = p.hand.find(x => !opts.forbid.includes(T(x))) || id;
      let declare = false;
      if (a.act === 'riichi' && opts.riichi && opts.riichi.some(x => T(x) === T(id))) declare = true;
      await this.discard(s, id, drawn, declare);
      return { id };
    }
  }

  riichiDiscards(p) {
    const out = [];
    const seen = new Set();
    for (const id of p.hand) {
      const t = T(id); if (seen.has(t)) continue; seen.add(t);
      const h = p.hand.slice(); h.splice(h.indexOf(id), 1);
      const c = MJ.countsIds(h);
      if (MJ.shanten(c, p.melds.length) === 0 && MJ.waits(c, p.melds.length).length) out.push(id);
    }
    return out;
  }
  riichiKanOk(p, t, drawn) {
    if (T(drawn) !== t) return false;
    const before = p.hand.filter(x => x !== drawn);
    const w1 = MJ.waits(MJ.countsIds(before), p.melds.length).join();
    const c = MJ.countsIds(before); c[t] -= 3;
    const w2 = MJ.waits(c, p.melds.length + 1).join();
    return w1 === w2 && w1.length > 0;
  }
  kuikae(p) {
    const m = p.melds[p.melds.length - 1];
    if (!m || !m.justCalled) return [];
    const ct = T(m.called);
    const out = [ct];
    if (m.type === 'chi') {
      const lo = m.t, pos = ct - lo;
      if (pos === 0 && lo % 9 <= 5) out.push(lo + 3);
      if (pos === 2 && lo % 9 >= 1) out.push(lo - 1);
    }
    // never forbid everything
    const left = p.hand.filter(id => !out.includes(T(id)));
    return left.length ? out : [];
  }

  async discard(s, id, drawn, declare) {
    const p = this.P[s];
    p.hand.splice(p.hand.indexOf(id), 1);
    p.hand.sort((a, b) => a - b);
    for (const m of p.melds) m.justCalled = false;
    if (p.ippatsu && !declare) p.ippatsu = false;
    const r = { id, tsumogiri: id === drawn, riichi: declare, taken: false, turn: this.turnCount++ };
    p.river.push(r);
    p.discards.add(T(id));
    p.furitenTemp = false;
    if (declare) {
      p.riichi = true; p.riichiPending = true; p.ippatsu = true; p.riichiTurn = p.river.length - 1;
      if (this.firstGo && p.firstTurn) p.dblRiichi = true;
    }
    p.firstTurn = false;
    // own discard furiten for riichi players
    if (p.riichi) {
      const w = MJ.waits(MJ.countsIds(p.hand), p.melds.length);
      if (w.some(t => p.discards.has(t))) p.furitenRiichi = true;
    }
    await this.emit('discard', { seat: s, id, tsumogiri: r.tsumogiri, riichi: declare });
  }

  // furiten: any wait in own discards / temp / riichi
  isFuriten(s) {
    const p = this.P[s];
    if (p.furitenTemp || p.furitenRiichi) return true;
    const w = MJ.waits(MJ.countsIds(p.hand), p.melds.length);
    return w.some(t => p.discards.has(t));
  }

  agariFor(s, winT, tsumo, extra) {
    const p = this.P[s];
    const closedIds = p.hand.slice();
    if (!tsumo) closedIds.push(extra.ronId);
    const closed = closedIds.map(T);
    const c = MJ.counts(closed);
    if (MJ.shanten(c, p.melds.length) !== -1) return null;
    let aka = 0;
    for (const id of closedIds) if (MJ.RED.has(id)) aka++;
    for (const m of p.melds) for (const id of m.tiles) if (MJ.RED.has(id)) aka++;
    const melds = p.melds.map(m => ({ type: m.type, t: m.t, tiles: m.tiles }));
    const live0 = this.liveLeft() === 0;
    const o = {
      closed, melds, win: winT, tsumo, seatWind: this.seatWind(s), roundWind: this.roundWind(), dealer: this.isDealer(s),
      riichi: p.riichi, dblRiichi: p.dblRiichi, ippatsu: p.riichi && p.ippatsu,
      haitei: tsumo && live0 && !extra.rinshan, houtei: !tsumo && live0 && !extra.chankan,
      rinshan: !!extra.rinshan, chankan: !!extra.chankan,
      tenhou: tsumo && this.firstGo && p.firstTurn && this.isDealer(s),
      chiihou: tsumo && this.firstGo && p.firstTurn && !this.isDealer(s) && p.melds.length === 0,
      doraInd: this.doraInds(), uraInd: this.uraInds(), aka,
      skillHan: p.fx.hanup ? 1 : 0, skillFu: p.fx.hanup ? p.fx.hanup.fu : 0,
    };
    const r = MJ.evaluate(o);
    if (!r) return null;
    r.aka = aka;
    return r;
  }

  // ---------------------------------------------------------------- calls after a discard
  async callPhase(from, id) {
    const t = T(id);
    const opts = [];
    for (let k = 1; k <= 3; k++) {
      const s = (from + k) % 4;
      const p = this.P[s];
      const o = { seat: s, tile: id, from };
      const ag = this.agariFor(s, t, false, { ronId: id });
      if (ag && !this.isFuriten(s)) { o.canRon = true; o.ronRes = ag; }
      if (!p.riichi && this.liveLeft() > 0) {
        const same = p.hand.filter(x => T(x) === t);
        if (same.length >= 2) o.pons = this.ponOptions(same);
        if (same.length === 3 && this.kans < 4) o.minkan = same.slice();
        if (k === 1 && t < 27) o.chis = this.chiOptions(p.hand, t);
        if (o.chis && !o.chis.length) delete o.chis;
      }
      if (o.canRon || o.pons || o.minkan || o.chis) opts.push(o);
    }
    if (!opts.length) { this.settleRiichi(from); return {}; }
    // ask the BOTs first (they answer at once); a ron there wins at once (ユーザー 2026-11-14): the player is then not offered
    // a pon / chi for that tile — only a ron of their own, if they have one (double ron). Otherwise the player is asked as usual.
    const answers = new Array(opts.length).fill(null);
    const isBot = i => !this.agents[opts[i].seat].interactive;
    await Promise.all(opts.map((o, i) => isBot(i) ? this.agents[o.seat].react(this, o.seat, o).then(a => { answers[i] = a; }) : null));
    const botRon = opts.some((o, i) => isBot(i) && o.canRon && answers[i] && answers[i].act === 'ron');
    await Promise.all(opts.map((o, i) => {
      if (isBot(i)) return null;
      if (botRon) return o.canRon ? this.agents[o.seat].react(this, o.seat, { seat: o.seat, tile: o.tile, from: o.from, canRon: true, ronRes: o.ronRes }).then(a => { answers[i] = a; }) : null;
      return this.agents[o.seat].react(this, o.seat, o).then(a => { answers[i] = a; });
    }));
    // ron(s)
    const rons = [];
    opts.forEach((o, i) => {
      if (answers[i] && answers[i].act === 'ron' && o.canRon) rons.push(o.seat);
      else if (o.canRon) { this.P[o.seat].furitenTemp = true; if (this.P[o.seat].riichi) this.P[o.seat].furitenRiichi = true; }
    });
    if (rons.length === 3) { await this.abort('sanchahou'); return { end: true }; }
    if (rons.length) {
      rons.sort((a, b) => ((a - from + 4) % 4) - ((b - from + 4) % 4));
      await this.agari(rons, from, false, { ronId: id });
      return { end: true };
    }
    this.settleRiichi(from);
    // pon / kan first, then chi
    let pick = null;
    opts.forEach((o, i) => {
      const a = answers[i]; if (!a) return;
      if ((a.act === 'pon' && o.pons) || (a.act === 'minkan' && o.minkan)) pick = pick && pick.pri >= 2 ? pick : { o, a, pri: 2 };
      else if (a.act === 'chi' && o.chis && (!pick || pick.pri < 1)) pick = { o, a, pri: 1 };
    });
    if (!pick) return {};
    const s = pick.o.seat, p = this.P[s];
    const a = pick.a;
    let use;
    if (a.act === 'pon') use = (a.use && pick.o.pons.some(u => u.join() === a.use.join())) ? a.use : pick.o.pons[0];
    else if (a.act === 'minkan') use = pick.o.minkan;
    else use = (a.use && pick.o.chis.some(u => u.join() === a.use.join())) ? a.use : pick.o.chis[0];
    for (const x of use) p.hand.splice(p.hand.indexOf(x), 1);
    const tiles = use.concat([id]).sort((x, y) => x - y);
    const type = a.act === 'minkan' ? 'minkan' : a.act;
    const lo = Math.min(...tiles.map(T));
    p.melds.push({ type, t: lo, tiles, called: id, from, justCalled: true });
    this.P[from].river[this.P[from].river.length - 1].taken = true;
    for (const q of this.P) q.ippatsu = false;
    this.firstGo = false;
    if (type === 'minkan') { this.kans++; (this.kanSeats = this.kanSeats || new Set()).add(s); }
    // 包 (パオ, 2026-11-18): calling the third dragon set / the fourth wind set makes the player who discarded it liable
    if (type !== 'chi' && !p.pao) {
      const n = (a, b) => p.melds.filter(m => m.type !== 'chi' && m.t >= a && m.t <= b).length;
      if (lo >= 31 && n(31, 33) === 3) p.pao = { seat: from, yaku: 'daisangen' };
      else if (lo >= 27 && lo <= 30 && n(27, 30) === 4) p.pao = { seat: from, yaku: 'daisuushii' };
    }
    await this.emit('call', { seat: s, from, type, tiles, called: id });
    if (type === 'minkan') await this.revealDora();
    return { caller: s, minkan: type === 'minkan' };
  }
  settleRiichi(s) {
    const p = this.P[s];
    if (p.riichiPending) {
      p.riichiPending = false;
      this.scores[s] -= 1000; this.kyotaku += 1000;
      this.emit('riichi-stick', { seat: s, scores: this.scores.slice(), kyotaku: this.kyotaku });
    }
  }
  ponOptions(same) {
    // prefer keeping a red five in hand when possible
    const out = [];
    const reds = same.filter(x => MJ.RED.has(x)), plain = same.filter(x => !MJ.RED.has(x));
    if (plain.length >= 2) out.push(plain.slice(0, 2));
    if (reds.length && plain.length) out.push([reds[0], plain[0]]);
    return out.length ? out : [same.slice(0, 2)];
  }
  chiOptions(hand, t) {
    const out = [];
    const n = t % 9, pick = tt => hand.find(x => T(x) === tt && !MJ.RED.has(x)) ?? hand.find(x => T(x) === tt);
    const has = tt => hand.some(x => T(x) === tt);
    if (n >= 2 && has(t - 2) && has(t - 1)) out.push([pick(t - 2), pick(t - 1)]);
    if (n >= 1 && n <= 7 && has(t - 1) && has(t + 1)) out.push([pick(t - 1), pick(t + 1)]);
    if (n <= 6 && has(t + 1) && has(t + 2)) out.push([pick(t + 1), pick(t + 2)]);
    // must leave a legal discard (kuikae)
    return out.filter(u => {
      const rest = hand.slice(); for (const x of u) rest.splice(rest.indexOf(x), 1);
      const lo = Math.min(t, ...u.map(T)), pos = t - lo;
      const ban = [t]; if (pos === 0 && lo % 9 <= 5) ban.push(lo + 3); if (pos === 2 && lo % 9 >= 1) ban.push(lo - 1);
      return rest.some(x => !ban.includes(T(x)));
    });
  }

  async doKan(s, kind, t) {
    const p = this.P[s];
    for (const q of this.P) q.ippatsu = false;
    this.firstGo = false;
    if (kind === 'ankan') {
      const tiles = p.hand.filter(x => T(x) === t);
      p.hand = p.hand.filter(x => T(x) !== t);
      p.melds.push({ type: 'ankan', t, tiles, from: s });
      this.kans++; (this.kanSeats = this.kanSeats || new Set()).add(s);
      await this.emit('call', { seat: s, from: s, type: 'ankan', tiles });
      await this.revealDora();
      return { kan: true };
    }
    // kakan: chankan chance
    const id = p.hand.find(x => T(x) === t);
    const opts = [];
    for (let k = 1; k <= 3; k++) {
      const q = (s + k) % 4;
      const ag = this.agariFor(q, t, false, { ronId: id, chankan: true });
      if (ag && !this.isFuriten(q)) opts.push({ seat: q, tile: id, from: s, canRon: true, ronRes: ag, chankan: true });
    }
    if (opts.length) {
      const ans = await Promise.all(opts.map(o => this.agents[o.seat].react(this, o.seat, o)));
      const rons = opts.filter((o, i) => ans[i] && ans[i].act === 'ron').map(o => o.seat);
      opts.forEach((o, i) => { if (!(ans[i] && ans[i].act === 'ron')) { this.P[o.seat].furitenTemp = true; if (this.P[o.seat].riichi) this.P[o.seat].furitenRiichi = true; } });
      if (rons.length) { await this.agari(rons, s, false, { ronId: id, chankan: true }); return { end: true }; }
    }
    p.hand.splice(p.hand.indexOf(id), 1);
    const m = p.melds.find(m => m.type === 'pon' && m.t === t);
    m.type = 'kakan'; m.tiles.push(id); m.added = id;
    this.kans++; (this.kanSeats = this.kanSeats || new Set()).add(s);
    await this.emit('call', { seat: s, from: m.from, type: 'kakan', tiles: m.tiles, added: id });
    await this.revealDora();
    return { kan: true };
  }

  // ---------------------------------------------------------------- payments
  // move points with skill modifiers (wareme doubles, guard halves the payer's side)
  pay(from, to, amt, ron) {
    let m = 1;
    const F = this.P[from].fx, Tt = this.P[to].fx;
    if (F.wareme) m *= 2;
    if (Tt.wareme) m *= Tt.wareme;
    if (F.guard) m *= F.guard;
    if (ron && F.seal) m *= F.seal;
    const v = m === 1 ? amt : Math.ceil(amt * m / 100) * 100;
    this.scores[from] -= v; this.scores[to] += v;
    return v;
  }

  async agari(winners, from, tsumo, extra) {
    const results = [];
    const delta = [0, 0, 0, 0];
    const before = this.scores.slice();
    let sticksTaken = false, first = true;
    for (const w of winners) {
      const p = this.P[w];
      const winId = tsumo ? p.hand[p.hand.length - 1] : extra.ronId;
      const res = this.agariFor(w, T(winId), tsumo, Object.assign({}, extra, { rinshan: extra.rinshan }));
      if (!res) continue;
      const dealer = this.isDealer(w);
      const pays = MJ.payments(res.base, dealer, tsumo);
      const potMul = p.fx.pot || 1;
      const hb = first ? this.honba * potMul : 0; first = false;
      const moves = [];
      // 包: the liable player pays the whole of that yakuman on a tsumo, half of it on a ron by someone else (the rest as usual)
      const py = p.pao && res.yakuman && res.yakuman.find(y => y[0] === p.pao.yaku);
      const pz = py && !(!tsumo && from === p.pao.seat) ? p.pao.seat : -1;
      if (pz >= 0) {
        res.pao = pz;
        const paoBase = 8000 * py[1], restBase = res.base - paoBase, full = MJ.payments(paoBase, dealer, false).ron;
        if (tsumo) {
          moves.push([pz, this.pay(pz, w, full + Math.ceil(hb * 3) * 100), 'pao']);
          if (restBase > 0) { const pr = MJ.payments(restBase, dealer, true); for (let q = 0; q < 4; q++) if (q !== w) moves.push([q, this.pay(q, w, dealer ? pr.all : (this.isDealer(q) ? pr.dealer : pr.other))]); }
        } else {
          const half = Math.ceil(full / 2 / 100) * 100;
          moves.push([pz, this.pay(pz, w, half), 'pao']);
          moves.push([from, this.pay(from, w, full - half + (restBase > 0 ? MJ.payments(restBase, dealer, false).ron : 0) + Math.ceil(hb * 3) * 100, true)]);
        }
      } else if (tsumo) {
        for (let q = 0; q < 4; q++) if (q !== w) {
          const amt = (dealer ? pays.all : (this.isDealer(q) ? pays.dealer : pays.other)) + Math.ceil(hb) * 100;
          moves.push([q, this.pay(q, w, amt)]);
        }
      } else {
        moves.push([from, this.pay(from, w, pays.ron + Math.ceil(hb * 3) * 100, true)]);
      }
      // shugi skill: +500 from each other player per red / ura / ippatsu
      if (p.fx.shugi) {
        const ura = (res.list.find(x => x[0] === 'ura') || [0, 0])[1];
        const ip = res.list.some(x => x[0] === 'ippatsu') ? 1 : 0;
        const n = (res.aka || 0) + ura + ip;
        if (n) for (let q = 0; q < 4; q++) if (q !== w) moves.push([q, this.pay(q, w, p.fx.shugi * n), 'shugi']);
        res.shugi = n;
      }
      if (!sticksTaken) {
        sticksTaken = true;
        const k = this.kyotaku;
        this.scores[w] += k; res.kyotaku = k; this.kyotaku = 0;
        if (p.fx.pot && k) {           // jackpot: the other three add the pot again between them
          const each = Math.ceil(k * (potMul - 1) / 3 / 100) * 100;
          for (let q = 0; q < 4; q++) if (q !== w) { this.scores[q] -= each; this.scores[w] += each; }
          res.kyotaku += each * 3;
        }
      }
      const hand = p.hand.slice(); if (!tsumo) hand.push(winId);
      results.push({ seat: w, from, tsumo, res, moves, hand, melds: p.melds.map(m => Object.assign({}, m)), winId, ura: this.uraInds() });
    }
    for (let i = 0; i < 4; i++) delta[i] = this.scores[i] - before[i];
    const dealerWon = winners.includes(this.dealer);
    this.lastResult = { type: 'agari', renchan: dealerWon };
    if (dealerWon) this.honba++; else this.honba = 0;
    await this.emit('agari', { results, delta, scores: this.scores.slice(), dora: this.doraInds(), ura: this.uraInds() });
  }

  async exhaustive() {
    const tenpai = this.P.map(p => MJ.shanten(MJ.countsIds(p.hand), p.melds.length) === 0 && MJ.waits(MJ.countsIds(p.hand), p.melds.length).some(t => MJ.countsIds(p.hand)[t] < 4));
    const n = tenpai.filter(Boolean).length;
    const before = this.scores.slice();
    // 流し満貫 (2026-11-18): every discard a terminal or an honour and none of them called — paid as a mangan tsumo,
    // in place of the tenpai payments (the dealer still keeps the deal when tenpai)
    const yao = t => t >= 27 || t % 9 === 0 || t % 9 === 8;
    const nagashi = [0, 1, 2, 3].filter(s => { const r = this.P[s].river; return r.length && r.every(x => !x.taken && yao(T(x.id))); });
    if (nagashi.length) {
      for (const w of nagashi) { const dl = this.isDealer(w); for (let q = 0; q < 4; q++) if (q !== w) this.pay(q, w, dl ? 4000 : (this.isDealer(q) ? 4000 : 2000)); }
    } else if (n > 0 && n < 4) {
      const get = 3000 / n, give = 3000 / (4 - n);
      // pair each non-tenpai payer with tenpai receivers
      for (let a = 0; a < 4; a++) if (!tenpai[a]) for (let b = 0; b < 4; b++) if (tenpai[b]) this.pay(a, b, give / n);
    }
    const delta = this.scores.map((v, i) => v - before[i]);
    const renchan = tenpai[this.dealer];
    this.lastResult = { type: 'ryuukyoku', renchan };
    this.honba++;
    await this.emit('ryuukyoku', { tenpai, delta, scores: this.scores.slice(), hands: this.P.map(p => p.hand.slice()), nagashi: nagashi.length ? nagashi : null });
  }
  async abort(kind, seat) {
    this.lastResult = { type: 'abort', renchan: true };
    this.honba++;
    for (const p of this.P) if (p.riichiPending) p.riichiPending = false;
    await this.emit('ryuukyoku', { abort: kind, seat, tenpai: [false, false, false, false], delta: [0, 0, 0, 0], scores: this.scores.slice(), hands: this.P.map(p => p.hand.slice()) });
  }

  // ---------------------------------------------------------------- skills
  async useSkill(s, i) {
    i = i | 0;
    const cost = this.skillCost(s, i);
    const { sk, tier } = this.slot(s, i);
    this.scores[s] -= cost; this.kyotaku += cost;
    if (cost > 0) { if (!this.paidUses) this.paidUses = [[0, 0], [0, 0], [0, 0], [0, 0]]; this.paidUses[s][i]++; }
    if (!sk.noFree && !this.skillFree[s]) this.skillFree[s] = true;
    this.skillUses[s]++;
    this.P[s].skUsed[i] = true;
    const info = await sk.use(this, s, SK.val(sk, tier));
    // slot 1 is the partner's skill: `by` is who uses it (the cut-in shows her)
    await this.emit('skill', { seat: s, slot: i, skill: sk.id, tier, cost, info: info || {}, scores: this.scores.slice(), kyotaku: this.kyotaku, char: this.chars[s], by: (i && this.chars[s].partner) || this.chars[s] });
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = MJGame;
else root.MJGame = MJGame;
})(typeof window !== 'undefined' ? window : globalThis);
