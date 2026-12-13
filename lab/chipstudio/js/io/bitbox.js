/* CHIP STUDIO — BITBOX ARCADE songs in and out.
   In: a game's music.js (window.<Game>Music: insts, songs as MML, sfx) is compiled with BITBOX's own compiler
   (bitbox/js/chip.js compileSong) and every note lands on the piano roll as the game plays it. The game's instruments
   become one-layer instruments with the same macros, so nothing changes in the sound.
   Out: a drop-in music.js for the game (the same global name, its sound effects and its other fields kept), the songs
   written as frame-timed MML (`frames: true`: every length is in frames, `=n` absolute notes), and the articulation
   layers flattened into one BITBOX instrument each. Only 2A03 + VRC6 exist in the game's chip. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const BB_CH = ['P1', 'P2', 'TRI', 'NOI', 'DPCM', 'V1', 'V2', 'SAW'];
const SAMPLE_NAMES = ['Kick', 'Snare', 'Low tom', 'High tom', 'Taiko', 'Clap', 'Heavy snare', 'Heavy kick'];
CS.BB_GAMES = [
  ['mochi', 'MochiMusic', 'PETTANTAN!'], ['tatan', 'TatanMusic', 'PETTATATAN!'], ['ghost', 'GhostMusic', 'GHOST TRAIN'],
  ['zeppelin', 'ZepMusic', 'IRON ZEPPELIN'], ['sonar', 'SonarMusic', 'DEEP SONAR'], ['roller', 'RollerMusic', 'ROLLER BLAZE'],
  ['shadow', 'ShadowMusic', 'SHADOWPLAY'], ['fizz', 'FizzMusic', 'FIZZ FORCE'], ['hook', 'HookMusic', 'HOOK & LADDER'],
  ['flare', 'FlareMusic', 'FLARE DIVE'], ['wreck', 'WreckMusic', 'DEMOLITION DROP'], ['rapid', 'RapidMusic', 'RAPID RAFTERS'],
  ['handsup', 'HandsupMusic', 'HANDS UP!'], ['convoy', 'ConvoyMusic', 'CONVOY KING'],
];
const SONG_ORDER = ['title', 'story', 'start', 'st1', 'st2', 'st3', 'st4', 'st5', 'shrine', 'palace', 'bonus', 'boss', 'final', 'train', 'warning', 'clear', 'miss', 'over', 'entry', 'ending', 'allclear'];
const m = (v, loop, rel) => v && v.length ? { v: v.slice(), loop: loop != null ? loop : -1, rel: rel != null ? rel : -1 } : null;

function instIn(bi) {
  const L = { from: 0, name: 'Normal', vol: m(bi.vol, bi.loop, bi.rel), arp: m(bi.arp, bi.arpLoop), pit: m(bi.pit, bi.pitLoop), duty: m(bi.duty, bi.dutyLoop) };
  if (bi.d != null) L.d = bi.d; if (bi.mode) L.mode = 1; if (bi.arpX > 1) L.arpX = bi.arpX;
  return { name: bi.name, layers: [L] };
}

// M: the game's music object; Chip: BITBOX's chip.js (window.Chip); game: [id, global, title]
function importGame(M, Chip, game) {
  Chip.defineBank(M.insts, M.hw);
  const proj = CS.newProject();
  proj.title = game ? game[2] : 'BITBOX'; proj.chips = { VRC6: true };
  proj.insts = M.insts.map(instIn);
  proj.samples = Chip.SAMPLES.map((s, i) => ({ name: SAMPLE_NAMES[i] || 'Sample ' + i, data: Array.from(s.bits), rate: s.rate }));
  const names = Object.keys(M.songs).sort((a, b) => { const x = SONG_ORDER.indexOf(a), y = SONG_ORDER.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
  const warn = [];
  proj.songs = names.map(name => {
    const def = M.songs[name], S = Chip.compileSong(def, Chip.bank);
    const song = { name, t16: def.t16 || 6, bar: 16, len: S.len, loop: S.loop, tracks: {} };
    S.ch.forEach((ev, k) => {
      const notes = ev.filter(e => e[1] >= 0).map(e => {
        const n = { t: e[0], d: e[2], p: e[1], v: k === 4 ? 127 : Math.round(Math.min(15, e[4]) * 127 / 15), i: e[3] };
        const fx = {}; if (e[5]) { fx.vd = e[5]; fx.vs = e[6]; } if (e[7]) fx.port = e[7]; if (e[8] >= 0) fx.duty = e[8]; if (e[9]) fx.slur = 1;
        if (Object.keys(fx).length) n.fx = fx;
        return n;
      });
      song.tracks[BB_CH[k]] = { notes };
    });
    if (Object.values(def).length && M.insts.some(i => i.arpX > 1)) {
      const fast = new Set(M.insts.map((i, k) => i.arpX > 1 ? k : -1).filter(k => k >= 0));
      if (S.ch.some(ev => ev.some(e => fast.has(e[3])))) warn.push(name);
    }
    return song;
  });
  // what the export needs to write the game's music.js back
  proj.bitbox = { game: game ? game[0] : null, global: game ? game[1] : null, hw: !!M.hw, sfx: M.sfx || {}, extra: {}, insts: M.insts.map(i => JSON.parse(JSON.stringify(i))) };
  for (const k in M) if (!['insts', 'songs', 'sfx', 'hw'].includes(k)) { try { proj.bitbox.extra[k] = JSON.parse(JSON.stringify(M[k])); } catch (e) {} }
  return { proj, warn };
}

/* ---------------- out ---------------- */
// one BITBOX instrument per (instrument, layer) that the songs use
function flatInst(name, L) {
  const o = { name };
  if (L.vol) { o.vol = L.vol.v.slice(); if (L.vol.loop >= 0) o.loop = L.vol.loop; if (L.vol.rel >= 0) o.rel = L.vol.rel; }
  if (L.arp) { o.arp = L.arp.v.slice(); if (L.arp.loop >= 0) o.arpLoop = L.arp.loop; }
  if (L.pit) { o.pit = L.pit.v.slice(); if (L.pit.loop >= 0) o.pitLoop = L.pit.loop; }
  if (L.duty) { o.duty = L.duty.v.slice(); if (L.duty.loop >= 0) o.dutyLoop = L.duty.loop; }
  if (L.d != null && L.d !== 2) o.d = L.d;
  if (L.mode) o.mode = 1;
  if (!o.vol) o.vol = [15];
  return o;
}
function exportGame(proj, opts) {
  opts = opts || {};
  const bb = proj.bitbox || {};
  const glob = opts.global || bb.global || 'StudioMusic';
  // the game's own instruments come first and keep their names (its sound effects use them)
  const insts = (bb.insts || []).map(i => JSON.parse(JSON.stringify(i)));
  const names = new Set(insts.map(i => i.name)), key = new Map();
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const instName = (ii, li) => {
    const k = ii + ':' + li; if (key.has(k)) return key.get(k);
    const I = proj.insts[ii], L = I.layers[li];
    const base = (I.name || 'inst' + ii).replace(/[^A-Za-z0-9_]/g, '_') || 'inst' + ii;
    let nm = li ? base + '_' + li : base;
    const f = flatInst(nm, L);
    const prev = insts.find(x => x.name === nm);
    if (prev && !same(flatInst(nm, instIn(prev).layers[0]), f)) { let k2 = 2; while (names.has(nm + '_s' + k2)) k2++; nm = nm + '_s' + k2; f.name = nm; }
    if (!names.has(nm)) { insts.push(f); names.add(nm); }
    key.set(k, nm); return nm;
  };
  const songs = {}, warn = [];
  const ORDER = ['P1', 'P2', 'TRI', 'NOI', 'DPCM', 'V1', 'V2', 'SAW'], KEY = { TRI: 'T', NOI: 'N', DPCM: 'D', SAW: 'S' };
  for (const s of proj.songs) {
    const def = { frames: true, t16: s.t16 || 6, len: s.len };
    if (s.loop < 0) def.loop = false;
    const lines = {}, hasL = {};
    for (const id of ORDER) {
      const tr = s.tracks[id]; if (!tr || !tr.notes || !tr.notes.length) continue;
      // one note a tick (the channel is monophonic: of notes that start together, the last one is what sounds)
      const by = new Map(); for (const n of tr.notes) by.set(n.t, n);
      const ns = [...by.values()].filter(n => n.t < s.len).sort((a, b) => a.t - b.t);
      let mml = '', t = 0; const cur = { i: null, v: null, vd: 0, vs: 0, port: 0, duty: -1 };
      const rest = d => { while (d > 0) { const k = Math.min(d, 9999); mml += ' r' + k; d -= k; } };
      const putLoop = at => { if (!hasL[id] && s.loop >= 0 && s.loop >= t && s.loop <= at) { rest(s.loop - t); t = s.loop; mml += ' L'; hasL[id] = true; } };
      for (let j = 0; j < ns.length; j++) {
        const n = ns[j], next = j + 1 < ns.length ? ns[j + 1].t : s.len;
        putLoop(n.t);
        if (n.t > t) rest(n.t - t);
        const I = proj.insts[n.i]; const li = I ? CS.layerOf(I, n.v) : 0; const L = I ? I.layers[li] : {};
        const fx = n.fx || {};
        if (I) { const nm = instName(n.i, li); if (cur.i !== nm) { mml += ' @' + nm; cur.i = nm; } }
        const vol = id === 'DPCM' ? 15 : (L && L.velVol === false ? 15 : CS.velVol(n.v, (L && L.curve) || 1));
        if (cur.v !== vol) { mml += ' v' + vol; cur.v = vol; }
        if ((fx.vd || 0) !== cur.vd || (fx.vs || 0) !== cur.vs) { mml += ' ~' + (fx.vd || 0) + ',' + (fx.vs || 0); cur.vd = fx.vd || 0; cur.vs = fx.vs || 0; }
        if ((fx.port || 0) !== cur.port) { mml += ' p' + (fx.port || 0); cur.port = fx.port || 0; }
        const du = fx.duty != null ? fx.duty : -1; if (du !== cur.duty) { mml += du < 0 ? ' y-' : ' y' + du; cur.duty = du; }
        if (fx.slur) mml += ' &';
        const slot = Math.max(1, next - n.t);
        // a note held into the next one keeps its key-off time (' in chip.js): the next note retriggers it, as in the game
        if (n.d > slot) { mml += (id === 'NOI' ? ' #' : ' =') + n.p + ' ' + slot + "'" + n.d; t = n.t + slot; }
        else { mml += (id === 'NOI' ? ' #' : ' =') + n.p + ' ' + n.d; t = n.t + n.d; }
      }
      putLoop(s.len);
      if (t < s.len) rest(s.len - t);
      lines[id] = mml.trim();
    }
    // BITBOX takes the loop point from the first channel (in this order) that marks one: only that one keeps its L
    const first = ORDER.find(id => hasL[id]);
    for (const id of ORDER) if (lines[id] != null && hasL[id] && id !== first) lines[id] = lines[id].replace(/ L(?= |$)/, '').replace(/^L /, '');
    if (s.loop >= 0 && !first) {
      const free = ORDER.find(id => lines[id] == null);
      if (free) lines[free] = (s.loop ? 'r' + s.loop + ' ' : '') + 'L r' + Math.max(1, s.len - s.loop);
      else warn.push(s.name + ' loop');
    }
    for (const id of ORDER) if (lines[id] != null) def[KEY[id] || id] = lines[id];
    songs[s.name] = def;
  }
  const obj = Object.assign({}, bb.extra || {}, { hw: bb.hw != null ? bb.hw : true, insts, songs, sfx: bb.sfx || {} });
  const head = '/* ' + glob + ' — written by CHIP STUDIO (lab/chipstudio). Songs are frame-timed MML (frames: true) for bitbox/js/chip.js. */\n';
  return { text: head + 'window.' + glob + ' = ' + JSON.stringify(obj) + ';\n', warn, obj };
}
CS.bitbox = { importGame, exportGame, BB_CH };
})(typeof globalThis !== 'undefined' ? globalThis : this);
