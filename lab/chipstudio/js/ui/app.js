/* BIT8YTE — the page: state, undo, saving, the header, the channel list, the dialogs (BITBOX import, NSF / BITBOX
   / WAV export, song settings), the transport and the keys. The roll (roll.js) and the side panel (inst.js) call back
   into the App for every change, so all edits go through begin()/commit() (undo) and reach the sound at once. */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
// what the lane under the roll shows: the velocities, or one of the channel's automation lines (CS.AUTO_KEYS)
const LANES = ['vel', 'vol', 'exp', 'mod', 'pb', 'pan'];
const CHIP_COL = { '2A03': '#ff7a6b', VRC6: '#ffb84d', VRC7: '#b68cff', FDS: '#4fd6ff', MMC5: '#7fe08a', N163: '#ff7bd5', '5B': '#d4e85a', DMG: '#9bd35a', HuC6280: '#ff9f43', PSG: '#6fb8ff', SCC: '#ff6f91', OPLL: '#c79bff', YM2612: '#5f8bff', SN76489: '#8fe3c8', YM2203: '#ffa36b', YM2608: '#6be0ff', YM2610: '#ff6b9e', YM2151: '#b98cff', PCM8: '#ffd36b', SID: '#8a9bff', 'S-DSP': '#7fe0c2', Paula: '#ff9e6b', SPU: '#9db4ff', AY8910: '#7ec4ff', K005289: '#ffd166' };
const SNAPS = [['bar', 0, 'Bar'], ['4', 4, '1/4'], ['8', 2, '1/8'], ['8t', 4 / 3, '1/8T'], ['16', 1, '1/16'], ['16t', 2 / 3, '1/16T'], ['32', 0.5, '1/32'], ['f', 0, 'Frame']];
const CYC = '#ffcd50';   // the loop playback's range on the rulers
const BB_CHIPS = ['2A03', 'VRC6'];
const TL_UH = 34, TL_CH = 32;   // the track list's unit and chip headers (px, as css/studio.css #tracks sets them)   // the chips a BITBOX game plays (the NSF takes them all)

/* ---------------- saving (IndexedDB) ---------------- */
const DB = {
  db: null,
  open() { if (this.p) return this.p; this.p = new Promise(res => { try { const r = indexedDB.open('chipstudio', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { this.db = r.result; res(true); }; r.onerror = () => res(false); } catch (e) { res(false); } }); return this.p; },
  get(k) { return this.open().then(ok => ok ? new Promise(res => { const q = this.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }) : null); },
  set(k, v) { return this.open().then(ok => { if (!ok) return; const t = this.db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); }); },
};

class App {
  constructor() {
    this.P = CS.newProject();
    this.S = { song: 0, ch: 'P1', inst: 0, layer: 0, sel: new Set(), toolL: 'select', snap: '16', vel: 100, len: 6, ghost: true, follow: true, followA: true, mute: new Set(), solo: new Set(), pos: 0, stage: 'flat', recQ: true, fold: {}, view: 'roll' };
    this.undoS = []; this.redoS = []; this.playing = false; this.playAt = 0; this.lit = null; this.clip = null;
    this.audio = window.StudioAudio;
    this.audio.onPos = d => this.onPos(d); this.audio.onEnd = d => { if (d.sid !== this.sid) return; this.playing = false; if (this.autoRec) this.autoRec.stopped(); this.ui(); };
    // [12-18] the parallel playback's helpers gone (failed, or turned off): the worklet alone plays on from where it was
    this.audio.onParLost = () => { const e = this.audio.parErr; if (e) this.notice(T('parErr', { e })); if (this.playing && !this.recording && !this.demoPrev) this.play(Math.max(0, Math.round(this.livePos()))); };
    // the left button works with the tool picked; the right button, held, opens the ring of tools (toolring.js)
    this.ring = new window.StudioRing(this);
    this.meter = new window.StudioMeter(this);   // the meters' window (js/ui/meter.js), opened from the small scope
    try { const t = localStorage.getItem('chipstudio-tool'); if (window.StudioRing.ICON[t]) this.S.toolL = t; } catch (e) {}
    this.roll = new window.StudioRoll(this, $('#roll'), $('#lane'));
    this.zhere = null;   // the box the pointer was last over (the keys' zoom works there)
    addEventListener('pointermove', e => { this.mouseAt = [e.clientX, e.clientY]; const b = e.target && e.target.closest && e.target.closest('.ovw,.rollw,.lanew,.trkw'); if (b) this.zhere = b; }, { passive: true });
    try { const v = localStorage.getItem('chipstudio-view'); if (v === 'tracker' || v === 'mixer') this.S.view = v; } catch (e) {}
    // [12-16 こあ] the wheel turns faders and knobs only when asked (Magic Mouse misfires; Mixer.wheel), kept between visits
    try { this.S.mixWheel = localStorage.getItem('chipstudio-mixwheel') === '1'; } catch (e) {}
    this.S.ghostA = 0.16; try { const g = parseFloat(localStorage.getItem('chipstudio-ghostA')); if (g >= 0.04 && g <= 0.6) this.S.ghostA = g; } catch (e) {}
    // [12-18 こあ] show only the picked chip: the tracker's columns and the roll's faint notes (S.sameChip, off by default, kept between visits)
    try { this.S.sameChip = localStorage.getItem('chipstudio-samechip') === '1'; this.S.mixSame = localStorage.getItem('chipstudio-mixsame') === '1'; } catch (e) {}   // (the mixer's own switch: S.mixSame)
    this.trk = new window.StudioTracker(this, $('#trk')); this.mix = new CS.Mixer(this);
    // files dropped anywhere on the page (dropFile picks the importer by the file's kind)
    const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
    addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; document.body.classList.add('dropping'); });
    addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
    addEventListener('drop', e => { document.body.classList.remove('dropping'); if (!hasFiles(e)) return; e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) this.dropFile(f); });
    try { const f = JSON.parse(localStorage.getItem('chipstudio-follow') || 'null'); if (f) { this.S.follow = f.r !== false; this.S.followA = f.a !== false; } } catch (e) {}
    this.S.laneMode = 'vel'; try { const m = localStorage.getItem('chipstudio-lane'); if (LANES.includes(m)) this.S.laneMode = m; } catch (e) {}
    try { this.S.arrOpen = localStorage.getItem('chipstudio-arr') !== '0'; } catch (e) { this.S.arrOpen = true; }
    this.arrFold(this.S.arrOpen, true); this.arr = new window.StudioArrange(this, $('#ov')); this.aclip = null;
    this.midi = new window.StudioMidi(this); this.midi.auto(); this.recording = false; this.recArmed = false; this.posStamp = 0;
    try { const m = localStorage.getItem('chipstudio-recmode'); if (m === 'step' || m === 'live') this.S.recMode = m; } catch (e) {}
    if (!this.S.recMode) this.S.recMode = 'live';
    // automation recording (autorec.js): off, touch or latch
    this.S.autoRec = 'off'; try { const m = localStorage.getItem('chipstudio-autorec'); if (m === 'touch' || m === 'latch') this.S.autoRec = m; } catch (e) {}
    this.autoRec = new window.StudioAutoRec(this);
    this.S.metro = false; this.S.countIn = 4;   // metronome, and the bars played before the position when recording
    try { const m = JSON.parse(localStorage.getItem('chipstudio-metro') || '{}'); if (typeof m.on === 'boolean') this.S.metro = m.on; if ([0, 1, 2, 4].includes(m.count)) this.S.countIn = m.count; } catch (e) {}
    try { const f = JSON.parse(localStorage.getItem('chipstudio-fold') || '{}'); if (f && typeof f === 'object') this.S.fold = f; } catch (e) {}
    // the bus tracks closed with × (12-17: the others are shown)
    try { const b = JSON.parse(localStorage.getItem('chipstudio-busrows') || '{}'); this.S.busHide = new Set(b.hide || []); } catch (e) { this.S.busHide = new Set(); }
    // the quantize's settings (qplan.js), kept between visits
    this.S.q = CS.QDEF || { q: 'grid', str: 100, sw: 50, rng: 100, end: 1 }; try { this.S.q = CS.qNorm(JSON.parse(localStorage.getItem('chipstudio-quant') || 'null')); } catch (e) {}
    this.panel = new window.StudioPanel(this, $('#side'));
    this.header(); this.keys(); this.applyLang(); this.setView(this.S.view, true);
    DB.get('current').then(p => { if (p && p.songs) { try { this.load(CS.normalize(p), true); } catch (e) { console.warn(e); this.load(CS.newProject(), true); } } else this.load(this.demo(), true); });
    if (matchMedia('(max-width: 760px)').matches) this.toast(T('pcOnly'), 4000);
  }
  /* ---------- the model ---------- */
  proj() { return this.P; }
  song() { return this.P.songs[this.S.song] || this.P.songs[0]; }
  channels() { return CS.channels(this.P); }
  chan() { return CS.chan(this.S.ch) || this.channels()[0]; }
  track(id) { const s = this.song(); id = id || this.S.ch; if (CS.isBusId(id)) return this.busTrack(id); if (!s.tracks[id]) s.tracks[id] = { notes: [] }; return s.tracks[id]; }
  // a track to read (not made when missing); a bus row's is its stand-in
  trackOf(id) { return CS.isBusId(id) ? this.busTrack(id) : this.song().tracks[id]; }
  /* [12-17 こあ「バストラックも用意して欲しい、オートメーション用」] a bus row's stand-in track: no notes, auto.vol is
     song.busAuto[key] (read and written through), mix the bus fader's value (or the master's) */
  busTrack(id) {
    const k = CS.busKeyOf(id), sg = () => this.song(), get = () => { const B = sg().busAuto; return B && B[k] && B[k].length ? B[k] : undefined; };
    const drop = () => { const B = sg().busAuto; if (B) { delete B[k]; if (!Object.keys(B).length) delete sg().busAuto; } };
    /* [12-18 こあ] the MASTER's stand-in also holds the inserts' lines ('p:mfx.…', song.mfxAuto: mfx.js) */
    const mx = k === CS.BUS_M, isM = p => mx && CS.isMfxKey(p) && !!CS.mfxPar(p.slice(2));
    const mg = p => { const M = sg().mfxAuto; return M && M[p] && M[p].length ? M[p] : undefined; };
    const mdrop = p => { const M = sg().mfxAuto; if (M) { delete M[p]; if (!Object.keys(M).length) delete sg().mfxAuto; } };
    const keys = () => { const o = get() ? ['vol'] : []; const M = mx && sg().mfxAuto; if (M) for (const p in M) if (isM(p) && mg(p)) o.push(p); return o; };
    const auto = new Proxy({}, {
      get: (t, p) => (p === 'vol' ? get() : isM(p) ? mg(p) : undefined),
      set: (t, p, v) => { if (p === 'vol') { if (v && v.length) { const S = sg(); (S.busAuto || (S.busAuto = {}))[k] = v; } else drop(); } else if (isM(p)) { if (v && v.length) { const S = sg(); (S.mfxAuto || (S.mfxAuto = {}))[p] = v; } else mdrop(p); } return true; },
      deleteProperty: (t, p) => { if (p === 'vol') drop(); else if (isM(p)) mdrop(p); return true; },
      has: (t, p) => (p === 'vol' ? !!get() : isM(p) && !!mg(p)),
      ownKeys: () => keys(),
      getOwnPropertyDescriptor: (t, p) => { const v = p === 'vol' ? get() : isM(p) ? mg(p) : undefined; return v ? { value: v, enumerable: true, configurable: true, writable: true } : undefined; },
    });
    const A = this; return { notes: [], auto, bus: k, get mix() { return k === CS.BUS_M ? CS.masterOf(A.P) : CS.busVal(sg(), k); } };
  }
  // the grid in 16ths (0 = frames); snapping and lengths go through the song's tempo map (CS.TM)
  gs() { const s = this.song(), k = SNAPS.find(x => x[0] === this.S.snap) || SNAPS[4]; if (k[0] === 'bar') return s.bar; if (k[0] === 'f') return 0; return k[1]; }
  tm() { return CS.TM(this.song()); }
  snapT(t, round) { return this.tm().snap(t, this.gs(), round); }
  grid(t) { return this.tm().glen(t != null ? t : this.S.pos, this.gs()); }
  chipColor(c) { return CHIP_COL[c] || '#aaa'; }
  // what the sound needs of the project: its hardware, chips and samples
  sndProj() { return { hw: CS.hwOf(this.P), chips: this.P.chips, units: this.P.units, samples: this.P.samples, pcm: this.P.pcm, master: this.P.master, declick: this.P.declick, mfx: this.P.mfx }; }   // (pcm: the MD's DAC and the ADPCM machines' samples)
  // the output stage, one the project's hardware has (a GB project has no Famicom stage)
  /* [12-19 こあ「各トラックに DAC をつけたので出力はデフォルトをフラットに」「マスターでかかるならマスター向けのプラグインに」]
     the machine's output stage (its line out's filters) is the master's fixed OUTPUT slot (mixer.js outSlot): the
     project's proj.out = { on, k } (k: one of the hardware's stages), off by default = flat. The soft knee is always there. */
  stageOf(p) { const st = CS.HW[CS.hwOf(p)].stages, o = p.out; if (!o || !o.on) return 'flat'; const k = st.indexOf(o.k) >= 0 && o.k !== 'flat' ? o.k : st[0], a = o.a != null ? Math.max(0, Math.min(1, +o.a)) : 1; return a < 1 ? k + '@' + a : k; }   // ("@a": the OUT window's AMOUNT, render.js setStage)
  fitStage() { const k = this.stageOf(this.P); if (k !== this.S.stage) { this.S.stage = k; this.audio.post({ type: 'stage', k }); } if (this.mix && this.mix.outUpd) this.mix.outUpd(); if (window.Plugs && window.Plugs.wins.out) window.Plugs.wins.out.sync(); }
  setOut(fn) { this.begin('all'); const st = CS.HW[CS.hwOf(this.P)].stages, o = Object.assign({ on: false, k: st[0] }, this.P.out); fn(o); if (!o.on && o.k === st[0]) delete this.P.out; else this.P.out = o; this.commit(); this.fitStage(); this.save(); }
  playPos() { return this.playing ? this.playAt : this.S.pos; }
  litPitch() { return this.lit; }
  // a length from frame t, as bars.beats.16ths (and +frames): 0.1.0 is a beat
  fmtLen(t, d) {
    const s = this.song(), tm = this.tm(), a = tm.step(t), st = tm.step(t + d) - a, i = Math.floor(st + 1e-9), r = Math.round(t + d - tm.at(a + i));
    const b = Math.floor(i / s.bar), q = i - b * s.bar; return b + '.' + Math.floor(q / 4) + '.' + (q % 4) + (r ? '+' + r : '');
  }
  /* the help tag beside a drag: tag({ title, color, rows: [[label, value, delta?]], cv, x, y }) with (x, y) on the
     canvas cv (the tag sits below right of it, turned to stay on the screen). The drawing loop calls tagBegin() before
     a frame and tagEnd() after it: a frame that showed none puts it away. */
  tagBegin() { this.tagOn = false; }
  tagEnd() { if (!this.tagOn) { const el = $('#dtag'); if (el && !el.hidden) el.hidden = true; } }
  tag(o) {
    const el = $('#dtag'); if (!el) return; this.tagOn = true;
    const key = JSON.stringify([o.title, o.color, o.rows]);
    if (el.dataset.k !== key) {
      el.dataset.k = key; el.innerHTML = ''; el.style.setProperty('--dc', o.color || 'var(--ac)');
      const hd = h('h5'); hd.append(h('i'), document.createTextNode(o.title)); const dl = h('dl');
      for (const [l, v, d] of o.rows) { dl.append(h('dt', '', l)); const dd = h('dd', d ? 'd' : ''); dd.textContent = v; dl.append(dd); }
      el.append(hd, dl);
    }
    el.hidden = false; const r = o.cv.getBoundingClientRect(), w = el.offsetWidth, hh = el.offsetHeight;
    let x = r.left + o.x + 18, y = r.top + o.y + 16;
    if (x + w > innerWidth - 8) x = r.left + o.x - w - 14; if (y + hh > innerHeight - 8) y = r.top + o.y - hh - 12;
    el.style.left = Math.max(6, x) + 'px'; el.style.top = Math.max(6, y) + 'px';
  }
  fmtTime(f) { if (f < 0) return '-' + this.fmtTime(-f); const s = f / CS.FPS; const m = Math.floor(s / 60); return m + ':' + (s - m * 60).toFixed(2).padStart(5, '0'); }
  fmtPos(t) { const s = this.song(), tm = this.tm(), st = tm.step(t) + 1e-9, i = Math.floor(st), b = Math.floor(i / s.bar), q = i - b * s.bar, r = Math.round(t - tm.at(i)); return (b + 1) + '.' + (Math.floor(q / 4) + 1) + (q % 4 || r ? '.' + (q % 4 + 1) + (r ? '+' + r : '') : ''); }
  rowName(p) { const k = this.chan().kind; if (k === 'dpcm') { const s = CS.smpOf(this.P, this.chan())[p]; return s ? s.name : '#' + p; } if (k === 'noise') return '#' + p.toString(16).toUpperCase(); if (CS.isDrumK(k)) return CS.drumName(k, p); return CS.noteName(p); }
  bpm() { return 3600 / CS.FPS * CS.FPS / (4 * this.song().t16) * (CS.FPS / 60); }
  load(p, quiet) {
    this.P = p; this.S.song = 0; this.S.sel.clear(); if (this.arr) { this.arr.sel = null; this.arr.fit = true; } this.S.inst = 0; this.S.layer = this.velLayer(0); this.S.pos = 0;
    const first = this.channels().find(c => (this.song().tracks[c.id] || { notes: [] }).notes.length) || this.channels()[0]; this.S.ch = first.id;
    this.pickUsedInst();
    this.undoS = []; this.redoS = []; this.stop();
    if (this.trk) { this.trk.row = 0; this.trk.top = 0; this.trk.left = 0; this.trk.blk = null; this.trk.pend = null; this.trk.B = null; }
    this.audio.post({ type: 'project', proj: this.sndProj() }); this.fitStage();
    this.audio.init(true);   // (the sound made ready now, not at the first play: 12-17 こあ「初回再生に時間がかかる」)
    this.fitView(); this.refreshAll(); if (!quiet) this.save();
  }
  // the instrument the channel uses most (what a new note there most likely wants)
  // the instrument for the channel: the one its notes use most, else the first made for its family
  instFits(k) { return CS.instFits(this.P.insts[k], this.chan().kind); }
  pickUsedInst() {
    const kind = this.chan().kind; if (kind === 'dpcm') return;
    const c = {}; for (const n of this.track().notes) if (CS.instFits(this.P.insts[n.i], kind)) c[n.i] = (c[n.i] || 0) + 1;
    const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0];
    if (k != null) { this.S.inst = +k; this.S.layer = this.velLayer(); return; }
    if (this.instFits(this.S.inst)) return;
    const j = this.P.insts.findIndex(I => CS.instFits(I, kind)); if (j >= 0) { this.S.inst = j; this.S.layer = this.velLayer(); }
  }
  // the layer of the instrument picked that a note drawn now plays (the input velocity): the one the panel opens on
  velLayer(k) { const I = this.P.insts[k != null ? k : this.S.inst]; return I ? CS.layerOf(I, this.S.vel) : 0; }
  // before a new note: an instrument of the channel's family (a new one when the module has none yet, its own undo step)
  ensureInst() {
    const kind = this.chan().kind; if (kind === 'dpcm' || this.instFits(this.S.inst)) return this.S.inst;
    this.pickUsedInst(); if (this.instFits(this.S.inst)) { this.panel.refresh(['list', 'ed']); return this.S.inst; }
    const fam = CS.famOf(kind); this.editProj(() => { this.P.insts.push(CS.newInst(this.P, fam, CS.famName(fam) + ' ' + (this.P.insts.filter(x => x.kind === fam).length + 1))); this.S.inst = this.P.insts.length - 1; this.S.layer = 0; });
    return this.S.inst;
  }
  fitView() { const s = this.song(), R = this.roll; R.zx = Math.max(0.6, Math.min(8, (R.cv._w - 72) / Math.max(s.bar * s.t16 * 5, Math.min(s.len, s.bar * s.t16 * 8) + s.bar * s.t16))); R.sx = -R.preT(); R.centerOn(this.track().notes); }
  // the first visit's tune (the FC demo); the demo songs of every hardware are in the demo dialog (demoDialog)
  demo() { return CS.normalize(CS.clone(CS.demoFC())); }
  /* ---------- undo ---------- */
  begin(scope) { this.pend = { scope: scope || 'song', song: this.S.song, before: this.snap(scope || 'song') }; }
  snap(scope) { return JSON.stringify(scope === 'insts' ? this.P.insts : scope === 'all' ? this.P : this.song()); }
  put(scope, song, json) {
    const v = JSON.parse(json);
    if (scope === 'insts') this.P.insts = v; else if (scope === 'all') { this.P = v; } else this.P.songs[song] = v;
  }
  commit() {
    const pd = this.pend; this.pend = null; if (!pd) return;
    if (pd.scope === 'song') this.normalizeTrack();
    if (pd.scope !== 'insts') { CS.busClean(this.song()); CS.mfxAutoClean(this.song()); }
    if (pd.scope !== 'insts' && this.syncLinks()) this.normalizeTrack();
    const after = this.snap(pd.scope); if (after === pd.before) { this.changed(); return; }
    this.undoS.push({ scope: pd.scope, song: pd.song, before: pd.before, after }); if (this.undoS.length > 200) this.undoS.shift(); this.redoS = [];
    this.changed(); this.ui();
  }
  undo() { const u = this.undoS.pop(); if (!u) return; this.put(u.scope, u.song, u.before); this.redoS.push(u); this.S.song = Math.min(u.song, this.P.songs.length - 1); this.afterHistory(); }
  redo() { const u = this.redoS.pop(); if (!u) return; this.put(u.scope, u.song, u.after); this.undoS.push(u); this.S.song = Math.min(u.song, this.P.songs.length - 1); this.afterHistory(); }
  afterHistory() { this.S.sel.clear(); if (this.S.inst >= this.P.insts.length) this.S.inst = 0; if (!this.instFits(this.S.inst)) this.pickUsedInst(); this.audio.post({ type: 'project', proj: this.sndProj() }); this.fitStage(); this.refreshAll(); this.changed(); }
  editProj(fn, scope) { this.begin(scope || 'all'); fn(); this.commit(); this.panel.refresh(); this.refreshTracks(); this.roll.dirty = true; }
  editNotes(fn) { this.begin(); fn(); this.commit(); this.panel.refresh(['note']); this.roll.dirty = true; }
  beginInst() { this.begin('insts'); }
  commitInst(src) { this.commit(); if (src && src.isWin) this.panel.refresh(['ed']); else if (window.StudioInstWin) window.StudioInstWin.sync(); }   // (an edit in one editor shows in the other: the side panel, the plugin window)
  instTouched() { this.sendSong(); this.roll.dirty = true; }
  touched() { this.syncLinks(); this.sendSong(); this.roll.dirty = true; if (this.mix) this.mix.follow(); }
  /* ---------- linked patterns (CS.links): one phrase in several places of a channel ---------- */
  syncLinks() { const s = this.song(); return !!(s.links && CS.links.sync(s, this.S.sel)); }
  // the place that holds the selection (all of it), or the one at the play position
  linkOfSel() {
    const s = this.song(), ch = this.S.ch, sel = [...this.S.sel];
    if (!sel.length) return CS.links.find(s, ch, this.playing ? this.playAt : this.S.pos);
    const f = CS.links.find(s, ch, Math.min(...sel.map(n => n.t)));
    return f && sel.every(n => n.t >= f.a && n.t < f.a + f.L.len) ? f : null;
  }
  // a linked copy right after the place (the selection's bars become a place first); the copy is selected, so again and
  // again lays the phrase out bar after bar
  linkDup() {
    if (this.roll.echo()) return;
    const s = this.song(), ch = this.S.ch, tm = this.tm(), sel = [...this.S.sel];
    let f = this.linkOfSel();
    if (!f && !sel.length) { this.toast(T('linkPick')); return; }
    if (!f) {
      const t0 = Math.min(...sel.map(n => n.t)), t1 = Math.max(...sel.map(n => n.t + 1));
      const a = tm.at(Math.floor(tm.step(t0) / s.bar + 1e-9) * s.bar), e = tm.at(Math.ceil(tm.step(t1) / s.bar - 1e-9) * s.bar);
      if (!CS.links.free(s, ch, a, e - a)) { this.toast(T('linkOverlap'), 2600); return; }
      f = { L: null, a, len: e - a };
    }
    const len = f.L ? f.L.len : f.len;
    let b = f.a + len, guard = 0; while (!CS.links.free(s, ch, b, len) && guard++ < 512) b += len;
    this.begin();
    const L = f.L || CS.links.make(s, ch, f.a, len);
    const add = CS.links.place(s, L, L.at.indexOf(f.a), b);
    this.S.sel = new Set(add); this.commit(); this.syncLen(); this.onSel(); this.roll.dirty = true;
    this.toast(T('linkMade', { n: CS.links.name(L), k: L.at.length }));
  }
  unlink() {
    const f = this.linkOfSel(); if (!f) { this.toast(T('linkPick')); return; }
    this.begin(); CS.links.unlink(this.song(), f.L, f.k); this.commit(); this.onSel(); this.roll.dirty = true;
  }
  // the roll's tag: move a place, or copy it (linked) with Ctrl / Alt
  movePlace(L, k, b, copy) {
    const s = this.song();
    if (b === L.at[k]) return;
    if (!CS.links.free(s, L.ch, b, L.len, copy ? null : { L, k })) { this.toast(T('linkOverlap'), 2600); return; }
    this.begin(); const ns = copy ? CS.links.place(s, L, k, b) : CS.links.move(s, L, k, b);
    this.S.sel = new Set(ns); this.commit(); this.syncLen(); this.onSel();
  }
  /* ---------- the arrangement (arrange.js; the edits are CS.arr) ---------- */
  // open: the arrangement at its own height (a divider under it); folded: a thin overview of the song
  arrFold(open, first) {
    this.S.arrOpen = open; try { localStorage.setItem('chipstudio-arr', open ? '1' : '0'); } catch (e) {}
    $('.ovw').classList.toggle('mini', !open); $('.arrsp').hidden = !open;
    if (!first) { this.ui(); this.roll.dirty = true; }
  }
  // the block to work on: the selection, else the bar of the play position in the current channel
  arrBlock() {
    const A = this.arr; let B = A.block(); if (B) return B;
    const R = this.channels(), r = Math.max(0, R.findIndex(c => c.id === this.S.ch)), b = A.barOf(this.playPos());
    A.setSel({ r0: r, r1: r, b0: b, b1: b + 1, ar: r, ab: b }); return A.block();
  }
  // an instrument for each channel a paste reaches that cannot play the notes' own (made, as its own undo step, if the
  // module has none of its family yet)
  arrInsts(clip, ids) {
    const P = this.P, pick = {};
    clip.rows.forEach((r, k) => {
      const ch = CS.chan(ids[k]); if (!ch || ch.kind === 'dpcm' || pick[ch.id] != null || !r.notes.some(n => !CS.instFits(P.insts[n.i], ch.kind))) return;
      const c = {}; for (const n of (this.song().tracks[ch.id] || { notes: [] }).notes) if (CS.instFits(P.insts[n.i], ch.kind)) c[n.i] = (c[n.i] || 0) + 1;
      let j = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; j = j != null ? +j : P.insts.findIndex(I => CS.instFits(I, ch.kind));
      if (j < 0) { const fam = CS.famOf(ch.kind); this.editProj(() => { P.insts.push(CS.newInst(P, fam, CS.famName(fam) + ' ' + (P.insts.filter(x => x.kind === fam).length + 1))); }); j = this.P.insts.length - 1; }
      pick[ch.id] = j;
    });
    return { inst: (n, ch) => (ch.kind === 'dpcm' || CS.instFits(this.P.insts[n.i], ch.kind) ? n.i : pick[ch.id] != null ? pick[ch.id] : n.i) };
  }
  // after an arrangement edit: undo step, length, the views
  arrDone(sel, r) {
    this.S.sel.clear(); this.commit(); this.syncLen(); this.onSel(); this.refreshTracks(); this.panel.refresh(['note']);
    if (sel) this.arr.setSel(sel);
    if (r && r.skip) this.toast(T('arrSkip', { n: r.skip }), 3000);
    else if (r && r.linked != null && (r.linked || r.plain)) this.toast(r.plain ? T('arrLinkPart', { n: r.linked, m: r.plain }) : T('arrLinked', { n: r.linked }), 2600);
    this.roll.dirty = true;
  }
  /* ---------- automation points: copy and paste (autoedit.js grab / paste), one clipboard for the lane under the roll
     and the arrangement's tracks. Pasted where the play position is (from a menu: where it was opened), on the channel
     picked, into the line shown (another kind of line: read across its range) ---------- */
  autoName(k, id) {
    if (!CS.isPar(k)) return T('lane' + k[0].toUpperCase() + k.slice(1));
    const D = CS.parDef(k, id || this.S.ch) || CS.parDef(k); return D ? (D.n[0] === '@' ? T(D.n.slice(1)) : D.n) : k.slice(2);
  }
  // a parameter's name with the part of the panel it is on: "SID フィルター · CUT"
  autoGroup(k, id) { const D = CS.isPar(k) && (CS.parDef(k, id || this.S.ch) || CS.parDef(k)); if (!D) return ''; const G = { voice: T('voice'), chord: T('chordArp'), ay: 'PSG', fds: 'FDS MOD', fm4: T('fm4'), sid: 'SID', sidFlt: T('sidFlt'), spc: T('spcEnv'), psx: T('spcEnv') }; return G[D.g] || D.gl || ''; }
  autoLong(k, id) { const g = this.autoGroup(k, id); return (g ? g + ' · ' : '') + this.autoName(k, id); }
  /* ---------- [12-17 こあ「任意のパラメータをオートメーション」] the parameter lines (CS.PARAMS): the channel's, the
     list of lines (its last row picks a knob: learn), a line taken out (−), a knob that trims its line ---------- */
  parLines(id) { id = id || this.S.ch; const tr = this.trackOf(id); return tr && tr.auto ? Object.keys(tr.auto).filter(k => CS.isPar(k) && CS.autoFits(k, id) && tr.auto[k] && tr.auto[k].length) : []; }
  hasLine(id, k) { const tr = this.trackOf(id); return !!(tr && tr.auto && tr.auto[k] && tr.auto[k].length); }
  /* the list of lines as a menu under its button: each line (a colour mark, its name, − where the line has points),
     then "pick a parameter…". o = { list (keys; null: none), cur, has(k), pick(k), del(k), learn() } */
  autoMenu(btn, o) {
    const m = $('#menu'); m.innerHTML = ''; m.classList.remove('secm'); m.dataset.k = 'auto';
    const col = k => (k ? (window.StudioAutoEdit.look(k, this.S.ch) || {}).c || '#888' : 'transparent');
    let par = false;
    for (const k of o.list) {
      if (k && CS.isPar(k) && !par) { par = true; m.append(h('hr')); }
      const row = h('div', 'row arow' + (k === o.cur ? ' on' : '')), dot = h('i', 'adot'), nm = h('span', 'anm');
      dot.style.background = k === 'vel' ? 'var(--ac)' : col(k); nm.textContent = k ? (o.name ? o.name(k) : this.autoName(k)) : T('arrAutoOff');
      if (k && CS.isPar(k)) { const g = h('small', 'agr'); g.textContent = this.autoGroup(k); nm.append(g); }
      row.append(dot, nm); row.title = k && CS.isPar(k) ? this.autoLong(k) : '';
      if (k && k !== 'vel' && o.has(k)) { const d = h('button', 'adel', '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>'); d.title = T('autoDelLine', { k: o.name ? o.name(k) : this.autoName(k) }); d.onclick = e => { e.stopPropagation(); m.hidden = true; o.del(k); }; row.append(d); }
      row.onclick = () => { m.hidden = true; o.pick(k); };
      m.append(row);
    }
    m.append(h('hr'));
    const lr = h('button', 'row alearn', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 12l3.5-3.5M12 5v2"/></svg><span></span>'); lr.lastChild.textContent = T('learnPick'); lr.title = T('learnPickH');
    lr.onclick = () => { m.hidden = true; o.learn(); }; if (o.learn) m.append(lr);
    m.hidden = false; const r = btn.getBoundingClientRect(), mr = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(innerWidth - mr.width - 4, r.left)) + 'px';
    m.style.top = (r.bottom + mr.height + 4 < innerHeight ? r.bottom + 2 : Math.max(4, r.top - mr.height - 2)) + 'px';
  }
  // a line taken out of the channels (one undo step): the built-in ones go back to their resting value, a parameter's leaves the list
  autoDelLine(k, ids) {
    const song = this.song(), had = ids.filter(id => this.hasLine(id, k)); if (!had.length) return;
    this.begin(); for (const id of had) { const tr = this.trackOf(id); delete tr.auto[k]; if (!Object.keys(tr.auto).length) delete tr.auto; } this.commit(); this.touched();
    this.roll.ae.sel.clear(); if (this.arr) this.arr.ae.sel.clear();
    this.toast(T('autoDelDone', { k: this.autoName(k, had[0]) }), 1800); this.ui(); if (this.arr) { this.arr.pickerUI(); this.arr.draw(); } this.panel.follow();
  }
  laneMenuOpen() {
    const S = this.S, id = S.ch;
    this.autoMenu($('#laneSel'), { list: this.laneList(), cur: this.laneK(), has: k => this.hasLine(id, k), pick: k => this.setLane(k), del: k => this.autoDelLine(k, [id]), learn: () => this.learnStart('lane') });
  }
  /* learn: the next click on a knob of the sound's panel (or a channel's fader / panner on the mixer) picks what the
     line moves; the line starts flat at the knob's value. Esc, the bar's button or a second pick of the list's row stops it */
  learnStart(where, id) {
    this.learn = { where, id }; document.body.classList.add('learn');
    if (window.StudioSplit.folded($('#sideSplit'))) this.sideFold(true);
    let b = $('#learnBar'); if (!b) { b = h('div', '', ''); b.id = 'learnBar'; document.body.append(b); }
    b.innerHTML = ''; const ic = h('i', 'lbi'), tx = h('span', ''), x = h('button', 'tb sm', ''); tx.textContent = id === '@' + CS.BUS_M ? T('learnBarM') : T('learnBar', { ch: CS.trackName(this.song(), this.chan()) }); x.textContent = T('cancel'); x.onclick = () => this.learnEnd();
    b.append(ic, tx, x); b.hidden = false;
    /* [12-17 こあ「選べないところはグレー・ボカシ」] everything that cannot be picked goes grey and soft (.lrn-off on
       the outermost parts holding nothing pickable), again as the page changes while learning */
    this.learnMark(); this.learn.mo = new MutationObserver(() => { if (this.learn && !this.learn.rq) this.learn.rq = requestAnimationFrame(() => { if (this.learn) { this.learn.rq = 0; this.learnMark(); } }); });
    this.learn.mo.observe(document.body, { childList: true, subtree: true });
    /* [12-17 こあ「フルスクリーンで Esc キャンセルすると画面が戻る」] full screen: the keyboard lock keeps Esc for the
       page (it stops learning), a long press of Esc leaves full screen (Chrome / Edge; elsewhere Esc leaves it) */
    this.kbLock();
  }
  learnEnd() {
    const L = this.learn; this.learn = null; document.body.classList.remove('learn'); const b = $('#learnBar'); if (b) b.hidden = true;
    if (L) { if (L.mo) L.mo.disconnect(); if (L.rq) cancelAnimationFrame(L.rq); this.kbLock(); }
    document.querySelectorAll('.lrn-off').forEach(e => e.classList.remove('lrn-off'));
  }
  learnMark() {
    const PICK = App.LEARN_PICK, KEEP = '#learnBar,#menu,#toast,#dtag,script,style,link';
    const walk = el => { for (const c of el.children) { if (c.matches(KEEP) || c.matches(PICK)) continue; if (c.querySelector(PICK)) { c.classList.remove('lrn-off'); walk(c); } else c.classList.add('lrn-off'); } };
    walk(document.body);
  }
  // the click while learning (capture: before the knob turns)
  learnClick(e) {
    const L = this.learn, t = e.target; if (!L || !t.closest || t.closest('#learnBar')) return;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    const show = k => { if (L.where === 'arr' && this.arr) { this.arr.setAk(k); this.arr.draw(); } else this.setLane(k); };
    /* [12-18 こあ「マスター：パラメータを選ぶでプラグインを選べるように」] a knob of a master insert's window: a line
       on the MASTER row (song.mfxAuto), flat at the knob's travel */
    const mk = t.closest('.pw [data-mk]');
    if (mk) {
      stop(); const info = mk.mkOf && mk.mkOf(); if (!info) { this.toast(T('learnNo'), 2200); return; } if (info.no) { this.toast(info.no, 2800); return; }
      const id = '@' + CS.BUS_M, k = info.k; this.learnEnd();
      if (!this.hasLine(id, k)) { this.begin(); this.busTrack(id).auto[k] = [[0, Math.round(info.u * 10) / 10]]; this.commit(); this.touched(); }
      this.busSet(CS.BUS_M, true); if (this.arr) { this.arr.setAkOf(id, k); this.arr.draw(); }
      this.toast(T('learnAdded', { k: this.autoLong(k, id) }), 2200); if (window.Plugs) window.Plugs.refresh(); return;
    }
    const pk = t.closest('#side [data-pk]');
    if (pk) {
      stop(); const id = this.S.ch, k = 'p:' + pk.dataset.pk;
      if (!CS.autoFits(k, id)) { this.toast(T('learnNo'), 2200); return; }
      if (!this.hasLine(id, k)) { const D = CS.parDef(k, id), v = Math.max(D.lo, Math.min(D.hi, +pk.dataset.v || 0)); this.begin(); const tr = this.track(id); (tr.auto || (tr.auto = {}))[k] = [[0, v]]; this.commit(); this.touched(); }
      this.learnEnd(); show(k); this.toast(T('learnAdded', { k: this.autoLong(k, id) }), 2200); this.panel.follow(); return;
    }
    const lk = t.closest(App.LEARN_LK);
    if (t.closest('.lrn-off')) { stop(); this.toast(T('learnNo'), 2200); return; }
    if (lk && lk.dataset.lk === 'bus') {   // a bus fader (or the master's): its bus track, with a line from the fader's value
      stop(); const k = lk.dataset.bus, id = '@' + k; this.learnEnd();
      if (!CS.busPts(this.song(), k)) { const p = this.playPos(); this.begin(); this.busTrack(id).auto.vol = [[0, CS.busAt(this.song(), k, p != null ? p : this.S.pos || 0, this.P)]]; this.commit(); this.touched(); }
      this.busSet(k, true); if (this.arr) this.arr.setAkOf(id, 'vol'); this.toast(T('learnAdded', { k: (k === CS.BUS_M ? 'MASTER' : 'BUS ' + (T('chipName')[k.replace(/_\d+$/, '')] || k)) + ' · ' + this.autoName('vol') }), 2200); return;
    }
    if (lk) { stop(); const id = lk.closest('[data-ch]').dataset.ch, k = lk.dataset.lk; this.learnEnd(); if (id !== this.S.ch) this.pickChannel(id); show(k); this.toast(T('learnAdded', { k: this.autoName(k, id) }), 2200); return; }
    if (t.closest('#side .knob, #side .seg, #side .led, #side .adsr, #side canvas')) { stop(); this.toast(T('learnNo'), 2200); }
  }
  /* a knob with a line on the channel: turning it moves the whole line by as much (one undo step), as the fader trims
     its volume line. While the song plays with automation recording on, it writes the line instead (autorec.js), and
     a knob without a line starts one (from its value) */
  parTrimBegin(k, cur) {
    const id = this.S.ch; if (!CS.autoFits(k, id)) return null;
    const tr = this.song().tracks[id], P = tr && tr.auto && tr.auto[k], D = CS.parDef(k, id), at = this.playPos();
    const now = P && P.length ? Math.max(D.lo, Math.min(D.hi, Math.round(CS.autoAt(P, at) / D.st) * D.st)) : cur;
    if (this.playing && this.autoRec && this.autoRec.on() && !(tr && tr.echo && tr.echo.src)) return { rec: true, id, k, v0: now, def: now };
    if (!(P && P.length)) return null;
    this.begin(); return { id, k, D, v0: now, orig: P.map(q => q.slice()) };
  }
  parTrimSet(T0, v) {
    if (T0.rec) { this.autoRec.write(T0.id, T0.k, v, 'fader', T0.def); return; }
    const D = T0.D, dv = v - T0.v0; this.track(T0.id).auto[T0.k] = T0.orig.map(q => { const r = q.slice(); r[1] = Math.max(D.lo, Math.min(D.hi, q[1] + dv)); return r; });
    this.touched();
  }
  parTrimEnd(T0) { if (T0.rec) this.autoRec.release(T0.id, T0.k); else { CS.autoClean(this.track(T0.id)); this.commit(); this.touched(); } this.roll.dirty = true; }
  autoCopy(ed, V, cut) {
    const C = ed.grab(V); if (!C) return false;
    this.autoClip = C; this.clipLast = 'auto'; if (cut) ed.del(V);
    this.toast(T(cut ? 'autoCutN' : 'autoCopied', { n: C.pts.length, k: this.autoName(C.k) }), 1600); this.roll.dirty = true; return true;
  }
  autoPaste(ed, V, at) {
    const C = this.autoClip; if (!C || !V) return false;
    if (!CS.autoFits(V.k, V.id)) { this.toast(T(CS.isPar(V.k) ? 'autoNoPar' : 'autoNoPan'), 2400); return true; }
    this.begin(); const n = ed.paste(V, C, at); this.commit(); this.touched();
    if (n && C.k !== V.k) this.toast(T('autoPastedAs', { a: this.autoName(C.k, C.id), b: this.autoName(V.k, V.id) }), 2200);
    return true;
  }
  // where a paste by key lands: the play position (playing: where it plays), snapped; left of the view: the view's start
  autoPos(sx) { return this.snapT(this.playing ? this.playAt : Math.max(this.S.pos, sx || 0), true); }
  // the lane under the roll: the line it shows, or (showing velocities) the clipboard's own line where the channel has it
  laneAutoPaste(at) {
    if (!this.autoClip) return false;
    if (this.laneK() === 'vel') {
      const k = this.autoClip.k; if (!CS.autoFits(k, this.S.ch)) { this.toast(T(CS.isPar(k) ? 'autoNoPar' : 'autoNoPan'), 2400); return true; }
      if (CS.isPar(k) && !this.hasLine(this.S.ch, k)) {   // (a parameter's line the channel has not: the paste makes it)
        const V = Object.assign(this.roll.laneV(), { k }, window.StudioAutoEdit.geom(k, 8, this.roll.lane._h - 6, this.S.ch)), r = this.autoPaste(this.roll.ae, V, at != null ? at : this.autoPos(this.roll.sx));
        this.setLane(k); return r;
      }
      this.setLane(k);
    }
    return this.autoPaste(this.roll.ae, this.roll.laneV(), at != null ? at : this.autoPos(this.roll.sx));
  }
  arrCopy(cut) {
    const B = this.arrBlock(); if (!B) return; this.clipLast = 'arr';
    this.aclip = CS.arr.grab(this.song(), B.ids, B.a, B.e); this.aclip.bars = B.b1 - B.b0;
    if (cut) { this.begin(); CS.arr.clear(this.song(), B.ids, B.a, B.e); this.arrDone(null); }
    else this.toast(T('arrCopied', { r: B.ids.length, b: B.b1 - B.b0 }), 1600);
  }
  // the clipboard at the block's top left (its rows into the rows from there down)
  arrPaste(link, at) {
    const C = this.aclip; if (!C) { this.toast(T('arrNoClip'), 2000); return; }
    const B = at || this.arrBlock(); if (!B) return;
    const R = this.channels(), ids = C.rows.map((x, k) => this.arr.rowId(B.r0 + k)), t = this.arr.barAt(B.b0);
    const opt = this.arrInsts(C, ids); this.begin();
    const r = link ? CS.arr.pasteLink(this.song(), C, ids, t, opt) : CS.arr.paste(this.song(), C, ids, t, opt);
    const r1 = Math.min(this.arr.rows().length - 1, B.r0 + C.rows.length - 1);
    this.arrDone({ r0: B.r0, r1, b0: B.b0, b1: B.b0 + (C.bars || 1), ar: B.r0, ab: B.b0 }, r);
  }
  // the block again right after itself (link: as linked copies); the copy is picked, so again and again lays it out
  arrDup(link) {
    const B = this.arrBlock(); if (!B) return;
    const keep = this.aclip, w = B.b1 - B.b0; this.aclip = CS.arr.grab(this.song(), B.ids, B.a, B.e); this.aclip.bars = w;
    this.arrPaste(link, { r0: B.r0, b0: B.b1 }); this.aclip = keep || this.aclip;
  }
  /* [12-17 こあ「リージョン、ノートを選択してMでミュート」] M on picked notes (the roll) or on the regions picked in the
     arrangement: their notes muted (note.mu: kept, shown grey, not played nor exported); all muted already: unmuted.
     A muted note is part of its phrase, so a linked place's twins follow. */
  muteNotes(arr) {
    arr = arr.filter(Boolean); if (!arr.length) return false; const on = arr.some(n => !n.mu);
    this.begin(); for (const n of arr) { if (on) n.mu = 1; else delete n.mu; } this.commit();
    this.panel.refresh(['note']); this.refreshTracks(); this.roll.dirty = true;
    this.toast(T(on ? 'muOn' : 'muOff', { n: arr.length }), 1600); return true;
  }
  arrMute() {
    const B = this.arr.block(); if (!B) return false; const s = this.song(), N = [];
    for (const id of B.ids) { const tr = s.tracks[id]; if (!tr || (tr.echo && tr.echo.src)) continue; for (const n of tr.notes) if (n.t >= B.a && n.t < B.e) N.push(n); }
    return this.muteNotes(N);
  }
  arrClear() { const B = this.arrBlock(); if (!B) return; this.begin(); CS.arr.clear(this.song(), B.ids, B.a, B.e); this.arrDone(null); }
  // a drag of the block: dr rows down, db bars on (copy: the source stays)
  arrMove(dr, db, copy) {
    const B = this.arr.block(); if (!B) return;
    const dst = B.rs.map(r => this.arr.rowId(r + dr)), at = this.arr.barAt(B.b0 + db);
    const clip = CS.arr.grab(this.song(), B.ids, B.a, B.e), opt = this.arrInsts(clip, dst);
    this.begin(); const r = CS.arr.move(this.song(), B.ids, B.a, B.e, dst, at, copy, opt);
    this.arrDone({ r0: B.r0 + dr, r1: B.r1 + dr, b0: B.b0 + db, b1: B.b1 + db, ar: B.r0 + dr, ab: B.b0 + db }, r);
  }
  // bars in before the block (as many as it is wide), or the block's bars out — in every channel
  arrBars(dir) {
    const B = this.arrBlock(); if (!B) return; const s = this.song(), w = B.b1 - B.b0;
    this.begin(); CS.arr.bars(s, B.b0, dir > 0 ? w : -w);
    if (this.S.pos > s.len) this.S.pos = 0;
    this.arrDone(dir > 0 ? B : { r0: B.r0, r1: B.r1, b0: B.b0, b1: B.b0 + 1, ar: B.r0, ab: B.b0 });
  }
  /* ---------- regions drawn by hand (song.regions; CS.arr) ---------- */
  // a region's parameters (transpose, fine tune, delay, loop: CS.RP_KEYS), from its hand region (arr.regions' R)
  rpOf(Rg) { const o = {}; if (Rg && Rg.R) { for (const k of CS.RP_KEYS) if (Rg.R[k]) o[k] = Rg.R[k]; if (Rg.R.nm) o.nm = Rg.R.nm; } return o; }
  regAdd(id, at, n) { this.begin(); CS.arr.regAdd(this.song(), id, at, n); this.lenTo(this.arr.barAt(at + n)); this.commit(); this.roll.dirty = true; }
  // the region and its notes gone
  /* the scissors on a region: it becomes two at bar c (both drawn by hand, so the cut stays); a linked place leaves its
     link first; a note that rings across the cut is cut too */
  regSplit(id, Rg, c) {
    const song = this.song(), tc = this.arr.barAt(c); this.begin();
    if (Rg.L) { const k = Rg.L.at.findIndex(t => this.arr.barOf(t) === Rg.a); if (k >= 0) CS.links.unlink(song, Rg.L, k); }
    const rp = this.rpOf(Rg); CS.arr.regCut(song, id, Rg.a, Rg.e); CS.arr.addRegs(song, id, [Object.assign({ at: Rg.a, n: c - Rg.a }, rp), Object.assign({ at: c, n: Rg.e - c }, rp)], 0);
    const tr = this.track(id), add = [];
    for (const m of tr.notes) if (m.t < tc && m.t + m.d > tc && m.t >= this.arr.barAt(Rg.a)) { const k = CS.clone(m); k.t = tc; k.d = m.t + m.d - tc; m.d = tc - m.t; if (k.fx) { delete k.fx.port; delete k.fx.ns; delete k.fx.nss; if (!Object.keys(k.fx).length) delete k.fx; } add.push(k); }
    if (add.length) { tr.notes.push(...add); this.sortTrack(tr); }
    this.commit(); this.touched(); this.roll.dirty = true;
  }
  // the glue on a region: it and the next region of its row become one (linked places leave their links)
  regGlue(id, Rg) {
    const song = this.song(), A = this.arr, nb = Math.max(A.nBars(), Rg.e + 1), list = A.regions(song, id, nb + 64, new Set(A.secs().map(q => q.at))).list.filter(q => q.a >= Rg.e).sort((p, q) => p.a - q.a), nx = list[0];
    if (!nx) return; this.begin();
    for (const q of [Rg, nx]) if (q.L) { const k = q.L.at.findIndex(t => A.barOf(t) === q.a); if (k >= 0) CS.links.unlink(song, q.L, k); }
    CS.arr.regAdd(song, id, Rg.a, nx.e - Rg.a); this.commit(); this.touched(); this.roll.dirty = true;
  }
  /* a region's edge dragged: it becomes bars a2..e2 (drawn by hand, so it keeps that size); a linked place leaves its
     link first. Shrunk: the notes that start in the bars left out are deleted, a note over the new end stops there */
  regResize(id, Rg, a2, e2) {
    if (a2 === Rg.a && e2 === Rg.e) return;
    const song = this.song(), A = this.arr; this.begin();
    if (Rg.L) { const k = Rg.L.at.findIndex(t => A.barOf(t) === Rg.a); if (k >= 0) CS.links.unlink(song, Rg.L, k); }
    const tr = this.track(id), ta = A.barAt(Rg.a), te = A.barAt(Rg.e), na = A.barAt(a2), ne = A.barAt(e2);
    tr.notes = tr.notes.filter(m => !(m.t >= ta && m.t < te && (m.t < na || m.t >= ne)));
    if (e2 < Rg.e) for (const m of tr.notes) if (m.t >= na && m.t < ne && m.t + m.d > ne) m.d = Math.max(1, ne - m.t);
    const rp = this.rpOf(Rg); CS.arr.regCut(song, id, Rg.a, Rg.e); CS.arr.addRegs(song, id, [Object.assign({ at: 0, n: e2 - a2 }, rp)], a2); this.lenTo(ne);
    this.commit(); this.touched(); this.roll.dirty = true;
  }
  regErase(id, a, e) { this.begin(); CS.arr.clear(this.song(), [id], this.arr.barAt(a), this.arr.barAt(e)); this.arrDone(null); }
  regFromSel() { const B = this.arrBlock(); if (!B) return; this.begin(); for (const id of B.ids) CS.arr.regAdd(this.song(), id, B.b0, B.b1 - B.b0); this.lenTo(this.arr.barAt(B.b1)); this.commit(); this.roll.dirty = true; }
  // the song long enough to hold frame e (to the bar; inside an undo step)
  lenTo(e) { const s = this.song(), tm = this.tm(); if (e > s.len) s.len = tm.at(Math.ceil(tm.step(e) / s.bar - 1e-9) * s.bar); }
  /* ---------- sections (song.sections; CS.arr) ---------- */
  secEdit(fn) { this.begin(); const s = this.song(); if (!Array.isArray(s.sections)) s.sections = []; fn(s); CS.arr.secClean(s); this.commit(); this.roll.dirty = true; }
  secSet(k, o) { this.secEdit(s => { const S = CS.arr.secs(s, this.arr.nBars())[k]; if (S) Object.assign(s.sections[S.k], o); }); }
  // a section from bar b (to b1: the one after starts there again), named and coloured after the ones there are
  secAdd(b, b1) {
    this.secEdit(s => {
      const nb = this.arr.nBars(), cur = CS.arr.secAt(s, b, nb), used = s.sections.length;
      s.sections = s.sections.filter(x => !(x.at > b && b1 != null && x.at < b1));
      if (b1 != null && b1 < nb && !s.sections.some(x => x.at === b1)) { const back = cur || CS.arr.secAt(s, b1, nb); if (back) s.sections.push({ at: b1, name: back.name, color: back.color }); }
      const ex = s.sections.find(x => x.at === b); if (ex) return;
      s.sections.push({ at: b, name: T('secNames')[Math.min(used, T('secNames').length - 1)] || 'A', color: used % 10 });
    });
  }
  // bars: the section's bars go too (in every channel), else only its mark (the bars join the one before)
  secDel(k, bars) {
    const nb = this.arr.nBars(), S = CS.arr.secs(this.song(), nb)[k]; if (!S) return;
    if (!bars) { this.secEdit(s => { s.sections.splice(S.k, 1); }); return; }
    this.begin(); CS.arr.bars(this.song(), S.at, -(S.end - S.at)); if (this.S.pos > this.song().len) this.S.pos = 0; this.arrDone({ r0: 0, r1: 0, b0: S.at, b1: S.at + 1, ar: 0, ab: S.at });
  }
  // a section to bar `to` (copy: a copy goes there); the song makes room, so nothing is written over
  secMove(k, to, copy) {
    const s = this.song(), nb = this.arr.nBars(), ids = Object.keys(s.tracks), S = CS.arr.secs(s, nb)[k]; if (!S) return;
    const clip = CS.arr.grab(s, ids, this.arr.barAt(S.at), this.arr.barAt(S.end)), opt = this.arrInsts(clip, ids);
    this.begin(); const at = CS.arr.secMove(s, k, to, copy, nb, ids, opt);
    if (at === false) { this.pend = null; return; }
    const n = this.channels().length; this.arrDone({ r0: 0, r1: n - 1, b0: at, b1: at + (S.end - S.at), ar: 0, ab: at });
  }
  secAuto() { this.secEdit(s => { s.sections = CS.arr.autoSections(s, null, T('secNames')[0]); }); this.toast(T('secAutoDone', { n: this.song().sections.length }), 2000); }
  /* ---------- notes ---------- */
  sortTrack(tr) { tr.notes.sort((a, b) => a.t - b.t || a.p - b.p); }
  addNote(n) { const tr = this.track(); tr.notes.push(n); this.sortTrack(tr); this.touched(); return n; }
  removeNotes(arr) { const tr = this.track(), del = new Set(arr); tr.notes = tr.notes.filter(n => !del.has(n)); for (const n of arr) this.S.sel.delete(n); this.touched(); }
  duplicateNotes(arr) { const tr = this.track(); const c = arr.map(n => CS.clone(n)); tr.notes.push(...c); this.sortTrack(tr); return c; }
  // one voice a channel: notes that start on one tick are a chord (they share one length: the length of the one being
  // edited), and a chord or note that runs into the next is cut where the next starts. Of two notes on the same tick and
  // pitch the one just drawn / moved stays. DPCM plays one sample at a time.
  normalizeTrack() {
    const s = this.song();
    for (const id in s.tracks) {
      const tr = s.tracks[id]; this.sortTrack(tr); const N = tr.notes, out = [], mono = (CS.chan(id) || {}).kind === 'dpcm';
      for (let i = 0; i < N.length; i++) {
        const n = N[i]; n.t = Math.max(0, Math.round(n.t)); n.d = Math.max(1, Math.round(n.d)); n.v = Math.max(0, Math.min(127, Math.round(n.v)));
        const k = out.findIndex(m => m.t === n.t && (mono || m.p === n.p));
        if (k >= 0) { if (this.S.sel.has(out[k]) && !this.S.sel.has(n)) continue; out.splice(k, 1); }
        out.push(n);
      }
      out.sort((a, b) => a.t - b.t || a.p - b.p);
      const groups = []; for (const n of out) { const g = groups[groups.length - 1]; if (g && g[0].t === n.t) g.push(n); else groups.push([n]); }
      for (const g of groups) if (g.length > 1) { const se = g.filter(m => this.S.sel.has(m)), d = Math.max(...(se.length && se.length < g.length ? se : g).map(m => m.d)); for (const m of g) m.d = d; }
      // (a muted note is not played, so it cuts nothing that sounds: a played note is cut by the next played one)
      const live = gr => gr.some(m => !m.mu);
      for (let i = 0; i + 1 < groups.length; i++) {
        let j = i + 1; if (live(groups[i])) while (j < groups.length && !live(groups[j])) j++; if (j >= groups.length) continue;
        const nt = groups[j][0].t; for (const m of groups[i]) if (m.t + m.d > nt && !(m.fx && m.fx.hold)) m.d = nt - m.t;
      }
      tr.notes = out;
      for (const n of [...this.S.sel]) if (!out.includes(n) && id === this.S.ch) this.S.sel.delete(n);
    }
  }
  syncLen() { const s = this.song(); let end = 0; for (const id in s.tracks) for (const n of s.tracks[id].notes) end = Math.max(end, n.t + n.d); const tm = CS.TM(s); for (const R of s.regions || []) end = Math.max(end, tm.at((R.at + R.n) * s.bar)); if (end > s.len) { s.len = tm.at(Math.ceil(tm.step(end) / s.bar - 1e-9) * s.bar); this.changed(); } }
  /* ---------- quantize (Q, js/core/qplan.js) [12-17 こあ] ----------
     the notes picked in the roll (or the tracker); with none, the regions picked in the arrangement (their notes, every
     channel of the block). The settings live on the edit bar over the roll and in its panel (qUI). */
  qGrid() { const q = this.S.q.q, v = CS.QVALS.find(x => x[0] === q); return q === 'grid' || !v ? this.gs() : v[1]; }
  qLabel() { const q = this.S.q.q; if (q !== 'grid') return (SNAPS.find(x => x[0] === q) || [0, 0, q === '2' ? '1/2' : q])[2]; const k = SNAPS.find(x => x[0] === this.S.snap) || SNAPS[4]; return k[0] === 'f' ? T('qFrames') : k[0] === 'bar' ? T('qBar') : k[2]; }
  qUI() { if (this.qz) this.qz.ui(); }
  qSet(patch) { this.S.q = CS.qNorm(Object.assign({}, this.S.q, patch)); try { localStorage.setItem('chipstudio-quant', JSON.stringify(this.S.q)); } catch (e) {} this.qUI(); this.roll.dirty = true; }
  // what Q works on now: { notes, ids (the channels), how: 'notes' | 'regions' }, or null
  qTargets(fromArr) {
    const S = this.S, s = this.song();
    if (!fromArr && S.sel.size && !this.roll.echo()) return { notes: [...S.sel], ids: [S.ch], how: 'notes' };
    const B = this.arr && this.arr.sel ? this.arr.block() : null; if (!B) return null; const N = [], ids = [];
    for (const id of B.ids) { const tr = s.tracks[id]; if (!tr || (tr.echo && tr.echo.src)) continue; let any = false; for (const n of tr.notes) if (n.t >= B.a && n.t < B.e) { N.push(n); any = true; } if (any) ids.push(id); }
    return { notes: N, ids, how: 'regions' };
  }
  // where the notes would go (the roll draws it while the quantize's controls are pointed at)
  qPreview() { const Q = this.qTargets(); const g = this.qGrid(); return Q && g > 0 ? CS.qPlan(Q.notes, this.tm(), g, this.S.q) : []; }
  quantize(fromArr) {
    const Q = this.qTargets(fromArr);
    if (!Q || !Q.notes.length) { this.toast(T(Q ? 'qEmpty' : 'qNone'), 2200); return; }
    const g = this.qGrid(); if (!(g > 0)) { this.toast(T('qFrame'), 2600); return; }
    this.begin(); const n = CS.quantize(Q.notes, this.tm(), g, this.S.q); const s = this.song();
    for (const id of Q.ids) if (s.tracks[id]) this.sortTrack(s.tracks[id]);
    this.commit(); this.panel.refresh(['note']); this.refreshTracks(); this.roll.dirty = true;
    const o = this.S.q, sw = o.sw > 50 ? ' · ' + T('qSw') + ' ' + o.sw + '%' : '';
    this.toast(n ? T(Q.how === 'regions' ? 'qDoneR' : 'qDone', { n, q: this.qLabel(), s: o.str }) + sw : T('qSame', { q: this.qLabel() }), 2200);
  }
  transpose(k) { const lim = this.chan().kind === 'noise' ? 15 : CS.isDrumK(this.chan().kind) ? CS.drumN(this.chan().kind) - 1 : this.chan().kind === 'dpcm' ? CS.smpOf(this.P, this.chan()).length - 1 : 127; this.editNotes(() => { for (const n of this.S.sel) n.p = Math.max(0, Math.min(lim, n.p + k)); }); }
  shiftInst(k, dir) { for (const s of this.P.songs) for (const id in s.tracks) for (const n of s.tracks[id].notes) { if (dir > 0 && n.i >= k) n.i++; else if (dir < 0) { if (n.i === k) n.i = Math.max(0, k - 1); else if (n.i > k) n.i--; } } }
  instUsed(k) { return this.P.songs.some(s => Object.values(s.tracks).some(t => t.notes.some(n => n.i === k))); }
  /* ---------- the sound ---------- */
  ensureAudio() { this.audio.init(); this.audio.resume(); }
  sendSong() { if (this.sendQ) return; this.sendQ = true; requestAnimationFrame(() => { this.sendQ = false; this.audio.post({ type: 'song', song: this.comp() }); this.save(); }); }
  changed() { this.sendSong(); this.save(); this.roll.dirty = true; }
  save() { clearTimeout(this.saveT); this.saveT = setTimeout(() => { DB.set('current', this.P); }, 700); }
  // count: bars to play before `from` (a count-in; before the song's top the metronome counts alone)
  play(from, count) {
    this.ensureAudio();
    let at = from != null ? from : this.S.pos, pre = 0;
    if (count) { const tm = this.tm(), s = this.song(), b = tm.step(at) - count * s.bar; if (b >= 0) at = tm.at(b); else { pre = Math.round(-b * (tm.at(4) - tm.at(0)) / 4); at = 0; } }
    this.audio.post({ type: 'project', proj: this.sndProj() });
    this.sendMute();
    this.sid = (this.sid | 0) + 1; this.audio.post({ type: 'play', sid: this.sid, song: this.comp(), at, pre, beats: this.beats(pre), metro: this.S.metro });
    this.playing = true; this.playAt = at - pre; this.ui(); this.meter.onPlay();
  }
  // the metronome's beats (frames; true on a bar's first beat), and before the top as many as a count-in needs
  beats(pre) {
    const s = this.song(), tm = this.tm(), out = [], bpb = Math.max(1, Math.round(s.bar / 4));
    if (pre > 0) { const bf = tm.at(4) - tm.at(0); for (let j = Math.ceil(pre / bf); j >= 1; j--) out.push([-j * bf, j % bpb === 0]); }
    for (let k = 0; ; k++) { const t = tm.at(k * 4); if (t >= s.len || k > 20000) break; out.push([t, (k * 4) % s.bar === 0]); }
    return out;
  }
  setMetro(on, count) {
    if (on != null) { this.S.metro = on; this.audio.post({ type: 'metro', on }); }
    if (count != null) this.S.countIn = count;
    try { localStorage.setItem('chipstudio-metro', JSON.stringify({ on: this.S.metro, count: this.S.countIn })); } catch (e) {}
    this.ui();
  }
  /* [12-17 こあ] the sound's latency (Audio.setLatency makes the context again): the worklet starts empty, so the project,
     the output stage, the mutes, the metronome and the song go to it again; a song that played plays on from where it was */
  setLatency(k) {
    if (k === this.audio.hint) return;
    if (this.demoPrev) this.demoStop(true);
    const was = this.playing && !this.recording, at = this.playAt;
    if (this.playing) this.stop();
    const p = this.audio.setLatency(k);
    this.meter.rejoin();
    this.audio.post({ type: 'project', proj: this.sndProj() }); this.audio.post({ type: 'stage', k: (this.S.stage = this.stageOf(this.P)) });
    this.audio.post({ type: 'metro', on: this.S.metro }); this.sendMute(); this.sendSong();
    if (was) this.play(Math.max(0, Math.round(at)));
    return p;
  }
  stop() { if (this.recording) this.recStop(); this.sid = (this.sid | 0) + 1; this.audio.post({ type: 'stop', sid: this.sid }); this.playing = false; this.autoRec.stopped(); this.ui(); this.roll.dirty = true; }
  /* ---------- recording (MIDI) ---------- */
  // the frame being heard now: the last position the worklet sent, moved on by the time since
  livePos() {
    if (!this.playing) return this.S.pos;
    const s = this.song(); let t = this.playAt + Math.max(0, Math.min(0.1, (performance.now() - this.posStamp) / 1000)) * CS.FPS;
    const C = this.cycF(); if (C && this.playAt < C[1] && t >= C[1]) t = C[0] + (t - C[1]);
    if (t >= s.len && s.loop >= 0 && s.len > s.loop) t = s.loop + (t - s.loop) % (s.len - s.loop);
    return Math.max(0, t);
  }
  /* REC arms input: nothing a key plays is written unless it is on. Live: the song plays and what is played lands at the
     play position. Step: the song stands, a key (or a chord) is written at the position, which then moves a grid on. */
  recToggle() {
    if (this.recArmed) { this.recArmed = false; this.midi.allOff(); this.recStop(); this.ui(); return; }
    if (this.roll.echo()) { this.toast(T('echoLocked'), 2600); return; }
    this.ensureAudio(); if (!this.midi.on) this.midi.toggle();
    this.recArmed = true;
    if (this.S.recMode === 'live') { this.recording = true; this.begin('song'); const from = this.playing ? this.playAt : this.S.pos; this.recFrom = from; this.play(from, this.S.countIn); }
    else this.toast(T('stepOn'), 2600);
    this.ui();
  }
  stepArmed() { return this.recArmed && this.S.recMode === 'step'; }
  setAutoRec(m) {
    if (!['off', 'touch', 'latch'].includes(m) || m === this.S.autoRec) return;
    if (m === 'off') this.autoRec.stopped(); this.S.autoRec = m; try { localStorage.setItem('chipstudio-autorec', m); } catch (e) {}
    this.toast(T('ar_' + m)); this.ui();
  }
  setRecMode(m) {
    if (m === this.S.recMode) return; const was = this.recArmed;
    if (was) this.recToggle(); this.S.recMode = m; try { localStorage.setItem('chipstudio-recmode', m); } catch (e) {}
    if (was) this.recToggle(); this.ui();
  }
  // step input in the roll: a note at the position, a grid long (keys held together make a chord there)
  stepNote(t, p, vel) {
    if (this.roll.echo()) { this.toast(T('echoLocked'), 2600); return null; }
    this.ensureInst(); this.begin(); const tr = this.track(), n = { t, d: this.grid(t), p, v: vel, i: this.S.inst };
    tr.notes.push(n); this.sortTrack(tr);
    const keep = [...this.S.sel].filter(m => m.t === t); this.S.sel = new Set(keep.concat(n));
    this.commit(); this.syncLen(); this.onSel(); this.roll.dirty = true; return n;
  }
  stepAdvance(t) {
    this.S.pos = t + this.grid(t);
    const R = this.roll, vis = (R.cv._w - 72) / R.zx; if (this.S.pos > R.sx + vis * 0.9 || this.S.pos < R.sx) { R.sx = Math.max(0, this.S.pos - vis * 0.1); R.clampScroll(); }
    this.posUI(); this.roll.dirty = true;
  }
  recStop() { if (!this.recording) return; this.recording = false; this.recArmed = false; this.midi.allOff(); if (this.pend && this.pend.scope === 'song') this.commit(); else { this.normalizeTrack(); this.changed(); } this.syncLen(); this.ui(); this.roll.dirty = true; this.panel.refresh(['note']); }
  recNote(n) { const tr = this.track(); tr.notes.push(n); this.sortTrack(tr); this.recTouched(); return n; }
  recTouched() { this.sendSong(); this.roll.dirty = true; }
  toggle() {
    if (this.playing) { this.stop(); return; }
    const C = this.cycF(), p = this.S.pos; this.play(C && (p < C[0] || p >= C[1]) ? C[0] : null);   // the loop on: from its start, unless the position is in it
  }
  /* the ruler's part (the roll and the arrangement): a press near an end of the range takes that end ('a' / 'b'); a
     drag from elsewhere (past a few pixels; a click moves the play position) makes a new range. The ends go to the
     bars (Ctrl: to the grid). tx: the view's frame → x */
  cycHit(x, tx) {
    const c = this.song().cyc; if (!c || !(c.b > c.a)) return null;
    const tm = this.tm(), xa = tx(tm.at(c.a)), xb = tx(tm.at(c.b));
    return Math.abs(x - xb) <= 6 ? 'b' : Math.abs(x - xa) <= 6 ? 'a' : null;
  }
  // a double click on the ruler inside the range: the loop off (or on again)
  cycDbl(x, tx) { const c = this.song().cyc; if (!c || !(c.b > c.a)) return false; const tm = this.tm(); if (x < tx(tm.at(c.a)) || x > tx(tm.at(c.b))) return false; this.cycToggle(); return true; }
  // a frame → 16ths on a bar (dir: −1 the bar it is in, 1 the next bar line, 0 the nearest) or on the grid (fine)
  cycSnap(t, fine, dir) {
    const tm = this.tm(), s = this.song(); t = Math.max(0, t);
    if (fine) return tm.step(this.snapT(t, true));
    const b = tm.step(t) / s.bar; return (dir < 0 ? Math.floor(b + 1e-6) : dir > 0 ? Math.ceil(b - 1e-6) : Math.round(b)) * s.bar;
  }
  // D: { k: 'new' | 'a' | 'b', t0 (new: where the drag began) }; t: the frame under the pointer now
  cycDrag(D, t, fine) {
    const s = this.song(), c = s.cyc || { a: 0, b: 0 }; let a, b;
    if (D.k === 'new') { const lo = Math.min(D.t0, t), hi = Math.max(D.t0, t); a = this.cycSnap(lo, fine, -1); b = this.cycSnap(hi, fine, 1); if (b <= a) { const tm = this.tm(), ta = tm.at(a); b = fine ? tm.step(ta + this.grid(ta)) : a + s.bar; } }
    else { const v = this.cycSnap(t, fine, 0); a = D.k === 'a' ? v : c.a; b = D.k === 'b' ? v : c.b; if (a === b) return; if (a > b) { [a, b] = [b, a]; D.k = D.k === 'a' ? 'b' : 'a'; } }
    if (s.cyc && s.cyc.on && s.cyc.a === a && s.cyc.b === b) return;
    this.dragCyc = true; s.cyc = { a, b, on: true }; this.cycChanged();
  }
  cycUp() { this.dragCyc = false; this.cycChanged(); }
  // the help tag while the range is dragged
  cycTag(cv, x, y) { const R = this.cycF(true); if (R) this.tag({ title: T('dtCyc'), color: CYC, rows: [[T('dtPos'), this.fmtPos(R[0])], [T('dtEndPos'), this.fmtPos(R[1])], [T('dtLenL'), this.fmtLen(R[0], R[1] - R[0]), true]], cv, x, y }); }
  // the range on a ruler (x0..x1 the ruler's visible part): bright while the loop is on, grey while it is off
  cycBand(g, tx, x0, x1, y, h) {
    const c = this.song().cyc; if (!c || !(c.b > c.a)) return;
    const tm = this.tm(), on = !!c.on, xa = tx(tm.at(c.a)), xb = tx(tm.at(c.b)); if (xb < x0 || xa > x1) return;
    const a = Math.max(x0, xa), b = Math.min(x1, xb), col = on ? '255,205,80' : '150,160,176';
    g.fillStyle = 'rgba(' + col + ',' + (on ? .16 : .08) + ')'; g.fillRect(a, y, b - a, h);
    g.fillStyle = 'rgba(' + col + ',' + (on ? .95 : .45) + ')'; g.fillRect(a, y + h - 4, b - a, 3);
    for (const [xe, d] of [[xa, 1], [xb, -1]]) if (xe >= x0 - 1 && xe <= x1 + 1) { const xr = Math.round(xe); g.fillRect(d > 0 ? xr : xr - 2, y + 2, 2, h - 3); g.fillRect(d > 0 ? xr : xr - 5, y + 2, 5, 2); }
  }
  /* ---------- the loop playback (song.cyc { a, b, on }: 16ths, dragged on the ruler; the button by the play button) ---------- */
  // the song as the worklet plays it: with the loop range when the loop is on
  comp() { const C = CS.compile(this.P, this.song()), R = this.cycF(); if (R) C.range = R; return C; }
  // the range in frames while the loop is on (inside the song; null when it is off or empty)
  cycF(on) {
    const s = this.song(), c = s.cyc; if (!c || (!c.on && !on)) return null;
    const tm = this.tm(), a = Math.round(tm.at(c.a)), b = Math.min(s.len, Math.round(tm.at(c.b)));
    return b > a ? [a, b] : null;
  }
  // a new range (16ths; a drag on the ruler turns the loop on), or the loop switched on / off
  setCycle(a, b) {
    const s = this.song(); a = Math.max(0, a); if (b < a) [a, b] = [b, a];
    s.cyc = { a, b, on: true }; this.cycChanged();
  }
  cycToggle() {
    const s = this.song(), tm = this.tm();
    if (!s.cyc || !(s.cyc.b > s.cyc.a)) {   // none yet: the 4 bars from the bar being played (and a word on the drag)
      const b0 = Math.floor(tm.step(Math.max(0, this.playPos() || 0)) / s.bar + 1e-6), nb = Math.max(1, Math.round(tm.step(s.len) / s.bar)), a = Math.min(b0, nb - 1);
      s.cyc = { a: a * s.bar, b: Math.min(nb, a + 4) * s.bar, on: true }; this.toast(T('cycHint'), 3200);
    } else s.cyc.on = !s.cyc.on;
    this.cycChanged();
  }
  cycChanged() {
    this.sendSong(); this.save(); this.ui(); this.roll.dirty = true;
    // playing past the new range's end: back to its start (before it, the song plays on into it)
    const C = this.cycF(); if (C && this.playing && !this.dragCyc && this.playAt >= C[1]) this.play(C[0]);
  }
  seek(t) { this.S.pos = t; if (this.playing) this.play(t); this.ui(); this.roll.dirty = true; }
  // , and . : the play position to the start of the bar before / after (from a bar's start: the whole bar), brought
  // into the editor when it leaves it
  barStep(d) {
    const s = this.song(), tm = this.tm(), b = tm.step(Math.max(0, this.playPos() || 0)) / s.bar;
    const k = Math.max(0, d < 0 ? Math.ceil(b - 1e-6) - 1 : Math.floor(b + 1e-6) + 1);
    this.seekShow(tm.at(k * s.bar));
  }
  // the play position to frame t, brought into the editor (and the arrangement) when it leaves it
  seekShow(t) {
    this.seek(t);
    if (this.S.view !== 'mixer' && this.arr) { const R = this.roll, tk = this.S.view === 'tracker' && this.trk; if (tk || t < R.sx || t > R.xt(R.cv._w) - 4 / R.zx) this.arr.go(t); }
    if (this.arr && this.S.followA) this.arr.follow(t);
  }
  /* ---------- [12-17 こあ「他に必要そうなショートカット割り当てがあればそれも追加で」] the keys added with the key
     dialog's two panes: sections, the loop from the selection, the play from the selection, velocity / length of the
     notes picked, rename, zoom to fit ---------- */
  // the bar the play position is in (a fraction: 16ths over the bar)
  barNow() { const s = this.song(); return this.tm().step(Math.max(0, this.playPos() || 0)) / s.bar; }
  // ⇧, / ⇧. : to the start of the section before / after (from a section's start: the one before; the song's start counts)
  secStep(d) {
    const s = this.song(), nb = this.arr ? this.arr.nBars() : 1, b = this.barNow(), at = [0, ...CS.arr.secs(s, nb).map(x => x.at)];
    const k = d < 0 ? Math.max(-1, ...at.filter(x => x < b - 1e-6)) : Math.min(Infinity, ...at.filter(x => x > b + 1e-6));
    if (!isFinite(k) || k < 0) return false;
    this.seekShow(this.tm().at(k * s.bar));
  }
  // ⌥' : a section mark at the bar being played (named and coloured as the arrangement's menu does)
  secAddHere() {
    const s = this.song(), nb = this.arr ? this.arr.nBars() : 1, b = Math.min(nb - 1, Math.floor(this.barNow() + 1e-6));
    if ((s.sections || []).some(x => x.at === b)) { this.toast(T('secHere'), 1800); return; }
    this.secAdd(b); if (this.arr) this.arr.draw();
  }
  // where a selection starts and ends (frames): the regions picked in the arrangement (when it has the focus, or no
  // note is picked), else the notes picked; null with nothing picked
  selSpan() {
    const A = this.arr, s = this.song(), tm = this.tm(), N = [...this.S.sel];
    if (A && A.sel && (A.focused() || !N.length)) return [tm.at(A.sel.b0 * s.bar), tm.at(A.sel.b1 * s.bar), true];
    if (N.length) return [Math.min(...N.map(n => n.t)), Math.max(...N.map(n => n.t + n.d)), false];
    return null;
  }
  // ⇧↵ : play from the selection's start
  playSel() { const P = this.selSpan(); this.play(P ? P[0] : this.S.pos); }
  // ⌘U : the loop range to the selection (the regions' bars; the notes: the bars they are in), the loop on
  cycSel() {
    const P = this.selSpan(); if (!P) return false; const s = this.song();
    let a = this.cycSnap(P[0], false, -1), b = this.cycSnap(P[1], false, 1); if (b <= a) b = a + s.bar;
    this.setCycle(a, b);
  }
  // ⌥↑ / ⌥↓ : the notes picked louder / softer (8 a press); ⌥⇧→ / ⌥⇧← : longer / shorter by a grid step
  velStep(d) {
    const sel = [...this.S.sel]; if (!sel.length) return false;
    this.editNotes(() => sel.forEach(n => { n.v = Math.max(1, Math.min(127, Math.round(n.v) + d * 8)); }));
    if (sel.length === 1) this.toast(T('velNow', { v: sel[0].v }), 1200);
  }
  lenStep(d) {
    const sel = [...this.S.sel]; if (!sel.length) return false;
    this.editNotes(() => sel.forEach(n => { const g = this.grid(n.t + n.d - 1); n.d = Math.max(1, n.d + d * g); })); this.syncLen();
  }
  // ⇧N : the region picked in the arrangement (one), else the track being edited (its name in the track list, else
  // in the inspector)
  renameKey() {
    const A = this.arr, q = A && A.sel;
    if (A && q && A.focused()) { const Rg = A.regionAt(q.r0, q.b0), ch = A.rows()[q.r0]; if (Rg && ch) { A.regRename(ch, Rg, q.r0); return; } }
    const c = this.chan(); if (!c) return false;
    const nm = document.querySelector('#tracks .trk[data-ch="' + c.id + '"] .tn');
    if (nm && nm.offsetParent) { this.renameTrack(c, nm); return; }
    if (this.insp && this.insp.tk && this.insp.tk.sub.offsetParent) { this.insp.tk.sub.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return; }
    return false;
  }
  // ⇧Z : the box under the pointer shows all of it (the arrangement: the whole song; the roll: the notes picked, else
  // the track's notes)
  zoomFit() {
    const S = this.S, A = this.arr, R = this.roll, box = this.zhere;
    const arr = box ? box.classList.contains('ovw') : A && A.focused();
    if (arr && S.arrOpen && A && !A.mini) { A.fit = true; A.draw(); return; }
    if (S.view !== 'roll') return false;
    const N = S.sel.size ? [...S.sel] : this.track().notes;
    if (!N.length) { this.fitView(); R.drawNow(); return; }
    const t0 = Math.min(...N.map(n => n.t)), t1 = Math.max(...N.map(n => n.t + n.d)), w = R.cv._w - R.kw(), pad = Math.max(2, (t1 - t0) * 0.04);
    R.zx = Math.max(0.15, Math.min(40, w / (t1 - t0 + pad * 2))); R.sx = t0 - pad; R.centerOn(N); R.clampScroll(); R.drawNow();
  }
  // S / M: the solo / mute of the channel being edited (added to the others: the button on the track is the one that
  // solos it alone)
  toggleMS(a) {
    const S = this.S, id = S.ch, set = a === 'solo' ? S.solo : S.mute; set.has(id) ? set.delete(id) : set.add(id);
    this.sendMute(); this.refreshTracks(); if (S.view === 'mixer' && this.mix) this.mix.build(); this.roll.dirty = true;
  }
  // ↑ / ↓ with no note picked: the channel above / below
  chanStep(d) {
    const R = this.channels(), k = R.findIndex(c => c.id === this.S.ch), n = R[Math.max(0, Math.min(R.length - 1, k + d))];
    if (!n || n.id === this.S.ch) return; this.pickChannel(n.id); if (this.arr) this.arr.showRow(R.indexOf(n));
  }
  onPos(d) {
    // [12-17 こあ「再生時にメーターが動かないことがある」] a report the worklet made before it took this play (or stop)
    // still said "stopped" and stopped the page while the song played on: only this play's reports count
    // [12-19 こあ「メーターが上がったままになる（再生停止中）」] stopped, the reports still move the meters (what the keys
    // play, the chips' tails falling to nothing): they were only read during a play and stood where the play left them
    if (!this.playing) { this.meters(d.st, d.pre || d.pk); this.drawScope(d.scope); this.meter.pre(d.pre || d.pk); return; }
    if (d.sid !== this.sid) return;
    if (!d.playing) { this.playing = false; this.autoRec.stopped(); this.ui(); return; }
    const lat = this.audio.ctx ? (this.audio.ctx.outputLatency || this.audio.ctx.baseLatency || 0) : 0;
    const pt = d.tick - 1 - lat * CS.FPS; this.playAt = d.tick < 0 ? pt : Math.max(0, pt); this.posStamp = performance.now();
    if (this.recFrom != null && this.playAt >= this.recFrom) this.recFrom = null;   // the count-in is over: what is played is written from here
    const st = d.st && d.st[this.S.ch]; this.lit = st && st[2] && st[0] > 0 ? Math.round(st[1]) : null;
    this.autoRec.tick(); this.meters(d.st, d.pre || d.pk); this.drawScope(d.scope); this.posUI(); this.meter.pre(d.pre || d.pk);
    if (this.S.follow && this.S.view === 'roll') { const R = this.roll, vis = (R.cv._w - 72) / R.zx;   // (a roll not shown is not scrolled: hidden, it is 10 px wide, so it scrolled at every report and the arrangement was drawn whole each time)
      if (this.playAt < R.sx || this.playAt > R.sx + vis * 0.92) { R.sx = Math.max(-R.preT(), this.playAt - vis * 0.08); R.clampScroll(); } }
    if (this.S.followA && this.arr) this.arr.follow(this.playAt);
    this.roll.posMoved();   // (the play lines only: a view that scrolled with follow is drawn whole, roll.js drawPos)
  }
  sendMute() {
    const S = this.S, ids = CS.CHX.map(c => c.id).filter(id => S.solo.size ? !S.solo.has(id) : S.mute.has(id)); this.audio.post({ type: 'mute', ids });
    const bm = S.busMute || new Set(), bs = S.busSolo || new Set(), keys = [...new Set(CS.channels(this.P).map(CS.busKey))].filter(k => bs.size ? !bs.has(k) : bm.has(k));
    this.audio.post({ type: 'bus', keys });   // the buses kept silent (the mixer's bus M / S)
  }
  // a note by hand: the current channel, the current instrument at the velocity given
  preview(p, on, vel, chord) {
    if (p == null || !on) { this.audio.post({ type: 'live', ch: this.S.ch, ev: null }); this.lit = null; this.roll.dirty = true; return; }
    this.ensureAudio(); vel = vel != null ? vel : this.S.vel;
    const I = this.tryInst || (!this.recording && this.keyInst) || this.P.insts[this.S.inst] || this.P.insts[0];
    const li = CS.layerOf(I, vel), L = I.layers[li];   // (keyInst: the preset picked in the library, played from the keys while it is open)
    const vol = this.chan().kind === 'dpcm' ? 15 : (L.velVol === false ? 15 : CS.velVol(vel, L.curve || 1));
    this.audio.post({ type: 'live', ch: this.S.ch, ev: [0, p, 0, 0, vol, 0, 0, 0, -1, 0, chord || null], insts: [CS.resolve(I)[li]], pure: !!(this.tryPure || (I === this.keyInst && this.keyInst)) });   // (pure: a preset, heard in the middle at 0 dB whatever the track's settings)
    this.lit = p; this.roll.dirty = true;
  }
  // the PC keyboard as a piano (Z row from C4, Q row from C5): the key's note, or undefined
  pcKey(code) { return PCKEYS[code]; }
  // an instrument not in the project (a preset) heard on the channel: one note, let go after ms
  audition(I, p, ms, pure) { this.tryInst = I; this.tryPure = !!pure; this.preview(p, true, this.S.vel); this.tryInst = null; this.tryPure = false; clearTimeout(this.audT); this.audT = setTimeout(() => this.preview(null), ms || 700); }
  auditionLayer(ii, li) {
    const I = this.P.insts[ii]; const L = I.layers[li], b = li + 1 < I.layers.length ? I.layers[li + 1].from - 1 : 127, v = Math.round((L.from + b) / 2);
    const k = this.chan().kind, p = k === 'noise' ? 4 : k === 'opllr' ? 4 : k === 'opnar' ? 5 : k === 'dpcm' ? 0 : k === 'tri' ? 57 : 72;
    const keep = this.S.inst; this.S.inst = ii; this.preview(p, true, v); this.S.inst = keep;
    clearTimeout(this.audT); this.audT = setTimeout(() => this.preview(null), 600);
  }
  /* ---------- the tracker view ---------- */
  // the tracker and the piano roll show the same notes: switching keeps the place (the cursor row <-> the play position)
  setView(v, first) {
    const S = this.S, T2 = this.trk, was = S.view; S.view = v === 'tracker' || v === 'mixer' ? v : 'roll';
    if (S.view !== 'mixer') this.editView = S.view;
    try { localStorage.setItem('chipstudio-view', S.view); } catch (e) {}
    window.StudioSplit.profile(S.view === 'mixer' ? 'mixer' : '');   // the mixer keeps its own size of the editor box
    const tk = S.view === 'tracker', mx = S.view === 'mixer', rl = S.view === 'roll';
    $('.rollw').hidden = !rl; $('.lanew').hidden = !rl; $('.lanesp').hidden = !rl; $('.trkw').hidden = !tk; $('.mixw').hidden = !mx; $('.trkonly').hidden = !tk; $('#ebar').classList.toggle('mx', mx); $('#ebar').classList.toggle('tk', tk);
    if (mx) { this.mix.build(); this.trkUI(); this.ui(); this.roll.dirty = true; return; }
    if (was === 'mixer' && !first) { first = true; if (rl) this.roll.resize(); }
    if (tk) { T2.resize(); T2.row = Math.max(0, Math.min(T2.nRows() - 1, T2.tr(first ? 0 : Math.max(S.pos, this.roll.sx)))); T2.B = null; T2.syncCh(); T2.top = Math.max(0, T2.row - 4); T2.scrollTo(); if (!first) $('#trk').focus(); }
    else if (!first) { this.roll.resize(); const t = T2.rt(T2.row), R = this.roll, vis = (R.cv._w - 72) / R.zx; if (t < R.sx || t > R.sx + vis) { R.sx = Math.max(0, t - vis * 0.1); R.clampScroll(); } }
    this.trkUI(); this.ui(); this.roll.dirty = true;
  }
  trkUI() {
    const o = $('#octSel'), st = $('#stepSel'); o.innerHTML = ''; st.innerHTML = '';
    for (let i = 0; i <= 7; i++) { const e = h('option', '', T('octN', { n: i })); e.value = i; o.append(e); }
    for (let i = 0; i <= 16; i++) { const e = h('option', '', T('stepN', { n: i })); e.value = i; st.append(e); }
    {
      o.onchange = () => { this.trk.oct = +o.value; this.trk.keep(); o.blur(); }; st.onchange = () => { this.trk.step = +st.value; this.trk.keep(); st.blur(); };
    }
    o.value = this.trk.oct; st.value = this.trk.step; $('#trkHelp').title = T('trkHelp') + (CS.hwPans(CS.hwOf(this.P)) ? ' ' + T('trkPan') : '');
  }
  /* ---------- the header ---------- */
  header() {
    const S = this.S;
    $('#btnPlay').onclick = () => this.toggle();
    $('#btnHome').onclick = () => { this.S.pos = 0; if (this.playing) this.play(0); this.roll.sx = 0; this.roll.dirty = true; this.ui(); };
    $('#btnFollow').onclick = () => this.setFollow('r', !S.follow);
    $('#btnSameChip').onclick = () => (S.view === 'mixer' ? this.setMixSame(!S.mixSame) : this.setSameChip(!S.sameChip));
    $('#btnMetro').onclick = () => this.setMetro(!S.metro);
    $('#btnCyc').onclick = () => this.cycToggle();
    { const ci = $('#countSel'); for (const n of [0, 1, 2, 4]) { const o = document.createElement('option'); o.value = n; o.textContent = n ? T('countN', { n }) : T('countNone'); ci.append(o); } ci.value = S.countIn; ci.onchange = () => { this.setMetro(null, +ci.value); ci.blur(); }; }
    $('#btnRec').onclick = () => this.recToggle();
    { const ar = $('#autoRecSel'); for (const m of ['off', 'touch', 'latch']) { const o = document.createElement('option'); o.value = m; o.dataset.i18n = 'ar_' + m; o.textContent = T('ar_' + m); ar.append(o); } ar.onchange = () => { this.setAutoRec(ar.value); ar.blur(); }; }
    { const rm = $('#recMode'); for (const [v, k] of [['live', 'recLive'], ['step', 'recStep']]) { const o = document.createElement('option'); o.value = v; o.dataset.i18n = k; o.textContent = T(k); rm.append(o); } rm.value = this.S.recMode; rm.onchange = () => { this.setRecMode(rm.value); rm.blur(); }; }
    $('#btnMidi').onclick = () => { this.ensureAudio(); this.midi.toggle(); };
    $('#btnView').onclick = () => this.setView(S.view === 'tracker' ? 'roll' : 'tracker');
    $('#btnMix').onclick = () => this.setView(S.view === 'mixer' ? this.editView || 'roll' : 'mixer');
    $('#btnArr').onclick = () => this.arrFold(!S.arrOpen);
    $('#btnSide').onclick = () => this.sideFold(); addEventListener('studio-layout', () => this.ui());
    // the lane under the roll: velocity or one of the automation lines
    $('#laneSel').onclick = () => { const m = $('#menu'); if (!m.hidden && m.dataset.k === 'auto') { m.hidden = true; return; } this.laneMenuOpen(); };
    // learning: the knob's click picks it (caught before the knob takes it); Esc stops
    document.addEventListener('pointerdown', e => this.learnClick(e), true);
    document.addEventListener('keydown', e => { if (this.learn && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.learnEnd(); } }, true);
    document.addEventListener('keydown', e => { if (this.ccLearn && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.ccLearnEnd(); } }, true);
    // the edit bar's tool button opens the ring of tools under it
    $('#btnTool').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); this.ring.show(r.left + r.width / 2, r.bottom + 96); };
    $('#btnUndo').onclick = () => this.undo(); $('#btnRedo').onclick = () => this.redo();
    const sn = $('#snapSel'); for (const [k, , lab] of SNAPS) { const o = h('option', '', lab); o.value = k; sn.append(o); } sn.value = S.snap; sn.onchange = () => { S.snap = sn.value; S.len = this.grid(0); this.roll.dirty = true; this.qUI(); };
    this.insp = new window.StudioInsp(this); this.qz = new window.StudioQuant(this);
    const vi = $('#velIn'); vi.oninput = () => { S.vel = +vi.value; $('#velOut').textContent = vi.value; if (!S.sel.size) { const li = this.velLayer(); if (li !== S.layer) { S.layer = li; this.panel.refresh(['ed']); } } };   // the panel shows the layer the next note will play
    $('#songSel').onchange = e => { const v = e.target.value; if (v === '+') { this.addSong(); return; } this.pickSong(+v); };
    $('#btnGear').onclick = e => this.gearMenu(e.currentTarget);
    $('#scope').onclick = () => this.meter.toggle();
    $('#unitAdd').onclick = () => this.unitDialog();
    // [12-17 こあ「F キーでフルスク（割り当て可能）、右上アイコンにも」]
    $('#btnFull').onclick = () => this.fullToggle();
    const fsc = () => { const on = !!(document.fullscreenElement || document.webkitFullscreenElement); $('#btnFull').classList.toggle('on', on); $('#btnFull').title = T(on ? 'fullOff' : 'full'); this.kbLock(); };
    document.addEventListener('fullscreenchange', fsc); document.addEventListener('webkitfullscreenchange', fsc);
    // [12-16 こあ「この部分をワンセットで中央寄せ」] the LCD, its options and the view buttons as one set in the header's
    // middle: on the screen's centre when the sides leave room, else in the middle of the space between them
    const top = $('#top'), mid = $('#top .tsd.c'), lft = $('#top .tsd.l'), rgt = $('#top .tsd.r');
    // [12-18 こあ「ノートだと上のメーターが小さく表示されて隣のボタンと被らないように」] the scope gives up width when the
    // header is short of room (120 down to 44 px), and goes only when even that does not fit
    const sc = $('#scope'), SCW = 120, SCMIN = 44;
    const centre = () => {
      const cs = getComputedStyle(top), g = parseFloat(cs.columnGap) || 0, W = top.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const cur = sc.hidden ? 0 : sc.offsetWidth, L = lft.scrollWidth, S = mid.scrollWidth, R0 = rgt.scrollWidth - cur - (sc.hidden ? 0 : parseFloat(getComputedStyle(rgt).columnGap) || 0);
      const room = W - L - R0 - S - 4 * g - (parseFloat(getComputedStyle(rgt).columnGap) || 0) - 8, w = Math.min(SCW, Math.floor(room));
      if (w >= SCMIN) { sc.hidden = false; if (sc.offsetWidth !== w) { sc.style.width = w + 'px'; sc.width = w; } } else sc.hidden = true;
      const R = rgt.scrollWidth, free = W - L - R - S - 4 * g;   // the two spacer columns share it
      const want = (W - S) / 2 - L - 2 * g;   // the left spacer that puts the set on the centre
      top.style.setProperty('--tg', free <= 0 ? '0px' : (want >= 0 && want <= free ? want : free / 2) + 'px');
    };
    new ResizeObserver(centre).observe(top); for (const e of [lft, mid, rgt]) new ResizeObserver(centre).observe(e);
    this.lcdUI();
    $('#btnFile').onclick = e => this.fileMenu(e.currentTarget);
    document.addEventListener('pointerdown', e => { const m = $('#menu'); if (!m.hidden && !m.contains(e.target) && !e.target.closest('#btnFile,#btnGear,#laneSel,.arrauto,.tak,.itk .isub')) m.hidden = true; }, true);
  }
  /* the browser keeps Ctrl/⌘+W (close the tab) for itself; only in full screen can the keyboard lock (Chrome / Edge)
     pass it to the page, so the window-close key (and Esc while learning) is locked there */
  kbLock() {
    const kb = navigator.keyboard; if (!kb || !kb.lock) return;
    const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    try { if (!fs) { kb.unlock(); return; } const k = ['KeyW']; if (this.learn) k.push('Escape'); kb.lock(k).catch(() => {}); } catch (e) {}
  }
  fullToggle() {
    const d = document, el = d.documentElement, on = d.fullscreenElement || d.webkitFullscreenElement;
    try { if (on) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (r && r.catch) r.catch(() => {}); } } catch (e) {}
  }
  help() { this.dialog(T('help'), h('div', 'help', T('helpBody') + '<br>' + T('helpArr') + '<br>' + T('helpReg') + '<br>' + T('helpSec') + '<br>' + T('helpRing')), [[T('close')]]); }
  setLang(l) { return T.set(l).then(() => { this.applyLang(); this.trkUI(); this.toolUI(true); this.refreshAll(); }).catch(() => {}); }
  // the gear: the song's settings, the keys, the language, the help, back to the site
  gearMenu(btn) {
    const m = $('#menu'); if (!m.hidden && m.dataset.k === 'gear') { m.hidden = true; return; }
    m.innerHTML = ''; m.dataset.k = 'gear';
    const item = (k, fn) => { const b = h('button', 'row', '<span>' + T(k) + '</span>'); b.onclick = () => { m.hidden = true; fn(); }; m.append(b); return b; };
    item('songSet', () => this.songDialog()).querySelector('span').textContent += '…';
    item('keysSet', () => this.keyDialog()).querySelector('span').textContent += '…';
    item('k_meter', () => this.meter.toggle());
    m.append(h('hr'));
    const lr = h('label', 'row lang'); const ls = h('select'); for (const l of T.langs) { const o = h('option', '', T.names[l]); o.value = l; ls.append(o); } ls.value = T.lang();
    ls.onchange = () => { m.hidden = true; this.setLang(ls.value); }; lr.append(h('span', '', T('lang')), ls); m.append(lr);
    // [12-19 こあ「言語の下に文字のサイズを選べるスライダー（現在の設定を中として）」] five steps, the middle one as it was;
    // every size in the page's CSS is calc(…px * var(--fz)), so only the words grow (the layout's widths stay)
    { const FZ = App.FZ, fr = h('label', 'row fzr'), fs = h('input'), fl = h('em', 'fzv'), cur = App.fzIdx();
      fs.type = 'range'; fs.min = 0; fs.max = FZ.length - 1; fs.step = 1; fs.value = cur; fs.style.setProperty('--pct', (cur / (FZ.length - 1) * 100) + '%');
      const lab = i => { const L = T('fzL'); return Array.isArray(L) ? L[i] : Math.round(FZ[i] * 100) + '%'; }; fl.textContent = lab(cur);
      fs.oninput = () => { const i = +fs.value; fs.style.setProperty('--pct', (i / (FZ.length - 1) * 100) + '%'); fl.textContent = lab(i); App.fzSet(FZ[i]); };
      fs.onchange = () => { dispatchEvent(new Event('resize')); };
      const ticks = h('span', 'fzt'); for (let i = 0; i < FZ.length; i++) ticks.append(h('i'));
      const sw = h('span', 'fzs'); sw.append(fs, ticks);
      fr.append(h('span', '', T('fz')), sw, fl); m.append(fr); }
    item('help', () => this.help());
    m.append(h('hr'));
    item('backHome', () => { location.href = '../../'; });
    m.hidden = false; const r = btn.getBoundingClientRect(), w = m.getBoundingClientRect().width;
    m.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.right - w)) + 'px'; m.style.top = (r.bottom + 6) + 'px';
  }
  static fzIdx() { const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fz')) || 1; let k = 0; App.FZ.forEach((v, i) => { if (Math.abs(v - z) < Math.abs(App.FZ[k] - z)) k = i; }); return k; }
  static fzSet(z) { document.documentElement.style.setProperty('--fz', z); try { if (z === 1) localStorage.removeItem('chipstudio-fz'); else localStorage.setItem('chipstudio-fz', z); } catch (e) {} }
  // the instrument panel on the right shown or folded away (as dragging its divider right down does)
  sideFold(on) { window.StudioSplit.toggle($('#sideSplit'), on); this.ui(); dispatchEvent(new Event('resize')); }
  /* ---------- the LCD: where the song is, its tempo and bars ---------- */
  // the tempo at frame t (the tempo map's change before it; a groove counts at its average)
  tempoAt(t) {
    const s = this.song(), st = this.tm().step(Math.max(0, t || 0)), L = CS.tempoSegs(s); let g = L[0];
    for (const c of L) if (c.at <= st) g = c;
    const f = g.groove ? g.groove.reduce((a, b) => a + b, 0) / g.groove.length : g.t16;
    return CS.FPS * 60 / (4 * f);
  }
  lcdUI() {
    const tp = $('#lcdTempo'), sg = $('#lcdSig');
    tp.onclick = () => this.songDialog(); sg.onclick = () => this.songDialog();
    // the wheel over the tempo: a frame a 16th faster or slower (over the bar: a 16th more or less), as one undo step
    const wheel = (el, f) => el.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) < 1) return; const now = Date.now(); if (this.lcdWT && now - this.lcdWT < 90) return; this.lcdWT = now; f(e.deltaY < 0 ? 1 : -1); }, { passive: false });
    wheel(tp, d => { const s = this.song(); if (s.groove || (s.tempo && s.tempo.length)) { this.songDialog(); return; } const v = Math.max(1, Math.min(30, s.t16 - d)); if (v === s.t16) return; this.retime(() => { s.t16 = v; }); });
    wheel(sg, d => { const s = this.song(), v = Math.max(2, Math.min(64, s.bar + d)); if (v === s.bar) return; this.begin(); s.bar = v; this.commit(); this.touched(); this.refreshAll(); });
  }
  // the tempo changed with the notes kept in their place in the beat (as the song dialog does by default)
  // (the notes, the automation points, the linked places, the loop and the end all keep their 16th)
  retime(f) { const put = this.retimeKeep(); this.begin(); f(); put(); this.commit(); this.touched(); this.refreshAll(); }
  // where everything is in 16ths now; the function returned puts it back there on the tempo map as it is then (the
  // tempo timeline calls it on every step of a drag)
  retimeKeep() {
    const s = this.song(), old = CS.TM(s), st = t => old.step(t), pos = [], pts = [], lk = [];
    for (const id in s.tracks) {
      const tr = s.tracks[id]; for (const n of tr.notes) pos.push([n, st(n.t), st(n.t + n.d)]);
      if (tr.auto) for (const k in tr.auto) for (const q of tr.auto[k] || []) pts.push([q, st(q[0])]);
    }
    for (const L of s.links || []) lk.push([L, L.at.map(st), st(L.at[0] + L.len) - st(L.at[0])]);
    const lenS = st(s.len), loopS = s.loop >= 0 ? st(s.loop) : -1;
    return () => {
    const tm = CS.TM(s);
    for (const [n, a, b] of pos) { n.t = tm.at(a); n.d = Math.max(1, tm.at(b) - n.t); }
    for (const [q, a] of pts) q[0] = tm.at(a);
    for (const [L, at, w] of lk) { L.at = at.map(x => tm.at(x)); L.len = Math.max(1, tm.at(at[0] + w) - L.at[0]); const tr = s.tracks[L.ch]; if (tr) L.sig = CS.links.sig(CS.links.inReg(tr, L.at[0], L.len), L.at[0], L.len); }
    s.len = tm.at(lenS); if (loopS >= 0) s.loop = tm.at(loopS);
    };
  }
  applyLang() {
    document.documentElement.lang = T.lang();
    document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = T(e.dataset.i18n); });
    document.querySelectorAll('#countSel option').forEach(o => { const n = +o.value; o.textContent = n ? T('countN', { n }) : T('countNone'); });
    document.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = T(e.dataset.i18nTitle); e.setAttribute('aria-label', T(e.dataset.i18nTitle)); });
    this.qUI(); if (this.insp) this.insp.lang(); if (this.meter) this.meter.applyLang();
  }
  // F3: the lane under the roll steps through the lines this channel has points on (VEL, then each automation with
  // points, in order; a channel with none: VEL and VOL), and the arrangement's tracks show the same line
  // follow the play position: 'r' the roll (and tracker), 'a' the arrangement, each its own (localStorage chipstudio-follow)
  // the mixer's own "picked chip only" (the same button while the mixer is shown; kept apart from the editors')
  setMixSame(on) { const S = this.S; S.mixSame = !!on; try { localStorage.setItem('chipstudio-mixsame', on ? '1' : '0'); } catch (e) {} if (S.view === 'mixer' && this.mix) this.mix.build(); this.ui(); this.toast(T('sameChipMix') + ' ' + (on ? 'ON' : 'OFF'), 900); }
  setSameChip(on) { const S = this.S; S.sameChip = !!on; try { localStorage.setItem('chipstudio-samechip', on ? '1' : '0'); } catch (e) {} if (this.trk) { this.trk.B = null; this.trk.blk = null; this.trk.pend = null; this.trk.left = 0; this.trk.syncCh(); this.trk.scrollTo(); } this.roll.dirty = true; this.ui(); this.toast(T('sameChip') + ' ' + (on ? 'ON' : 'OFF'), 900); }
  setFollow(k, on) { const S = this.S; if (k === 'a') S.followA = !!on; else S.follow = !!on; try { localStorage.setItem('chipstudio-follow', JSON.stringify({ r: S.follow, a: S.followA })); } catch (e) {} this.ui(); if (this.arr) this.arr.pickerUI(); this.toast(T(k === 'a' ? 'followA' : 'followR') + ' ' + (on ? 'ON' : 'OFF'), 900); }
  // [12-17 こあ「F3 はフォーカスを当ててる側のウインドウだけ」] with the arrangement focused (onArr) only its tracks' line
  // steps (off, then each line some track has points on); otherwise only the lane under the roll
  autoToggle(onArr) {
    const S = this.S, song = this.song();
    if (onArr && this.arr) {
      const ids = this.arr.rows().map(c => c.id), has = LANES.filter(k => k !== 'vel' && ids.some(id => { const tr = song.tracks[id]; return CS.autoFits(k, id) && tr && tr.auto && tr.auto[k] && tr.auto[k].length; }));
      for (const id of ids) for (const k of this.parLines(id)) if (!has.includes(k)) has.push(k);
      const list = [null].concat(has.length ? has : ['vol']), m = list[(list.indexOf(this.arr.ak) + 1) % list.length];
      this.arr.setAk(m); this.arr.draw(); this.toast(m ? this.autoName(m) : T('laneVel'), 1000); return;
    }
    const tr = song.tracks[S.ch], has = LANES.filter(k => k !== 'vel' && CS.autoFits(k, S.ch) && tr && tr.auto && tr.auto[k] && tr.auto[k].length).concat(this.parLines());
    const list = ['vel'].concat(has.length ? has : ['vol']), m = list[(list.indexOf(this.laneK()) + 1) % list.length];
    this.setLane(m);
    this.toast(this.autoName(m), 1000);
  }
  // the lane shown: the one picked, where the channel has it (the pan only on stereo hardware), else the velocities
  // (a parameter's line: where the channel has it)
  laneK() { const m = this.S.laneMode; if (CS.isPar(m)) return this.hasLine(this.S.ch, m) && CS.autoFits(m, this.S.ch) ? m : 'vel'; return CS.autoFits(m, this.S.ch) ? m : 'vel'; }
  laneList() { return LANES.filter(m => CS.autoFits(m, this.S.ch)).concat(this.parLines()); }
  setLane(m) { if (!LANES.includes(m) && !CS.isPar(m)) return; this.S.laneMode = m; try { localStorage.setItem('chipstudio-lane', m); } catch (e) {} this.roll.ae.hover = null; this.roll.ae.sel.clear(); this.ui(); this.roll.dirty = true; }
  /* ---------- [12-17 こあ「オートメーションに MIDI の CC も好きにセット、定番のものは標準でその通りに」] the line's MIDI
     controller, under the lane's picker: the number (drag up / down, the wheel, the marks; double-click: the standard
     one), a click opens the list (the common ones, then all, with their names and the lines already on each), the
     plug button learns it from the next controller moved (CS.ccOf / track.cc) ---------- */
  CC_LIST() { const o = [-1]; for (let n = 0; n < 120; n++) o.push(n); o.push(CS.CC_PB); return o; }
  ccText(v) { return v < 0 ? T('ccNone') : v === CS.CC_PB ? T('ccPb') : 'CC ' + v + (CS.ccName(v) ? ' · ' + CS.ccName(v) : ''); }
  ccTitle(k, v) { const d = CS.ccDef(k); return T('ccH', { k: this.autoName(k) }) + '\n' + this.ccText(v) + (v === d ? ' · ' + T('ccStd') : '\n' + T('ccStd') + ': ' + this.ccText(d)) + '\n\n' + T('ccHow'); }
  // set line k's controller on the picked channel (one undo step); the other lines on the same one are named
  ccSet(k, v, quiet) {
    const id = this.S.ch, tr0 = this.song().tracks[id]; if (CS.ccOf(tr0, k) === v) { this.laneUI(); return; }
    this.begin(); const tr = this.track(); (tr.cc || (tr.cc = {}))[k] = v; CS.autoClean(tr); this.commit(); this.touched(); this.laneUI();
    if (quiet) return; const also = v >= 0 ? this.ccUsers(id, v).filter(x => x !== k) : [];
    this.toast(this.autoName(k) + ' ← ' + this.ccText(v) + (also.length ? '\n' + T('ccAlso', { k: also.map(x => this.autoName(x)).join('・') }) : ''), also.length ? 3200 : 1600);
  }
  // the lines of channel id on controller v
  ccUsers(id, v) { const tr = this.song().tracks[id]; return this.laneList().filter(k => k !== 'vel' && CS.autoFits(k, id) && CS.ccOf(tr, k) === v); }
  ccRow(o, k) {
    const S = this.S, id = S.ch, tr = this.song().tracks[id], list = this.CC_LIST(), cur = CS.ccOf(tr, k), def = CS.ccDef(k), learning = this.ccLearn && this.ccLearn.id === id && this.ccLearn.k === k;
    const w = h('div', 'lo lcc' + (cur !== def ? ' own' : '')); w.title = this.ccTitle(k, cur);
    const f = this.insp.num({ val: list.indexOf(cur), min: 0, max: list.length - 1, def: list.indexOf(def), px: 6, blank: false, fmt: i => CS.ccLabel(list[i]), title: w.title,
      // (typed: the controller's number, "PB" for the pitch bend, "-" for none)
      text: i => (list[i] < 0 ? '-' : list[i] === CS.CC_PB ? 'PB' : String(list[i])), parse: t => { const s = t.trim().replace(/^cc\s*/i, ''); if (/^pb/i.test(s)) return list.indexOf(CS.CC_PB); if (/^[-−–]$|^(none|なし)$/i.test(s)) return 0; const n = parseInt(s, 10); const i = list.indexOf(n); return i >= 0 ? i : null; },
      start: () => {}, set: i => { this._ccPend = list[i]; }, end: () => { const v = this._ccPend; this._ccPend = null; if (v != null) this.ccSet(k, v); },
      click: el => this.ccMenu(el, k) });
    const b = h('button', 'lccl' + (learning ? ' on' : ''), '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="8" cy="11" r="1.1"/><circle cx="16" cy="11" r="1.1"/><circle cx="9.6" cy="15" r="1.1"/><circle cx="14.4" cy="15" r="1.1"/><circle cx="12" cy="16.4" r="1.1"/><path d="M10.5 3.6v2.6h3V3.6"/></svg>');
    b.type = 'button'; b.title = T('ccLearnH'); b.setAttribute('aria-pressed', !!learning); b.onclick = () => (learning ? this.ccLearnEnd() : this.ccLearnStart(k));
    w.append(h('span', '', 'CC'), f, b); o.append(w);
  }
  // the list: none / the bend wheel, the common controllers, then 0-119; the current one ticked, the standard one marked,
  // the lines already on one named
  ccMenu(el, k) {
    const m = $('#menu'), id = this.S.ch, tr = this.song().tracks[id], cur = CS.ccOf(tr, k), def = CS.ccDef(k); m.innerHTML = ''; m.classList.remove('secm'); m.dataset.k = 'cc';
    const hd = h('div', 'mh'); hd.textContent = T('ccH', { k: this.autoName(k) }); m.append(hd);
    const sc = h('div', 'ccsc'); m.append(sc);
    let at = null;
    const row = v => {
      const r = h('div', 'row ccr' + (v === cur ? ' on' : '')), n = h('b', 'ccn'), nm = h('span', 'ccnm'), u = this.ccUsers(id, v).filter(x => x !== k);
      n.textContent = v < 0 ? '—' : v === CS.CC_PB ? 'PB' : String(v); nm.textContent = v < 0 ? T('ccNone') : v === CS.CC_PB ? T('ccPb') : CS.ccName(v);
      r.append(n, nm);
      if (v === def) r.append(h('small', 'ccstd', T('ccStd')));
      if (v >= 0 && u.length) { const t = h('small', 'ccuse'); t.textContent = u.map(x => this.autoName(x)).join('・'); t.title = T('ccAlso', { k: t.textContent }); r.append(t); }
      r.onclick = () => { m.hidden = true; this.ccSet(k, v); };
      if (v === cur && !at) at = r; sc.append(r); return r;
    };
    const lr = h('div', 'row ccr cclearn', '<b class="ccn"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M10.5 3.6v2.6h3V3.6"/></svg></b><span class="ccnm"></span>'); lr.lastChild.textContent = T('ccLearn'); lr.title = T('ccLearnH');
    lr.onclick = () => { m.hidden = true; this.ccLearnStart(k); }; sc.append(lr);
    row(-1); row(CS.CC_PB);
    const sub = t => { const g = h('div', 'mh ccg'); g.textContent = t; sc.append(g); };
    sub(T('ccCommon')); for (const v of [1, 2, 4, 7, 10, 11, 64, 71, 72, 73, 74, 75, 76, 77, 78, 91, 93]) row(v);
    sub(T('ccAll')); const was = at; at = null; for (let v = 0; v < 120; v++) row(v); if (was) at = was;
    m.hidden = false; const r = el.getBoundingClientRect(), mr = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(innerWidth - mr.width - 4, r.left)) + 'px';
    m.style.top = Math.max(4, Math.min(innerHeight - mr.height - 4, r.bottom + 2)) + 'px';
    if (at) sc.scrollTop = Math.max(0, at.offsetTop - sc.clientHeight / 2 + at.offsetHeight / 2);
  }
  // learn: the next controller moved (or the bend wheel) on a MIDI input becomes the line's (midi.js → ccLearned)
  ccLearnStart(k) {
    this.ccLearn = { id: this.S.ch, k }; this.laneUI();
    const go = () => this.toast(T('ccLearnGo', { k: this.autoName(k) }), 4000);
    if (this.midi && !this.midi.on) this.midi.toggle(true).then(ok => { if (ok) go(); else this.ccLearnEnd(); }); else if (!this.midi || !this.midi.supported) { this.toast(T('midiNo'), 3500); this.ccLearnEnd(); } else go();
  }
  ccLearnEnd() { if (!this.ccLearn) return; this.ccLearn = null; this.laneUI(); }
  ccLearned(v) {
    const L = this.ccLearn; if (!L) return; this.ccLearn = null;
    if (L.id !== this.S.ch) { this.laneUI(); return; }
    this.ccSet(L.k, v); this.laneUI();
  }
  // the lane's picker, and under it the settings of the line it shows: modulation speed / depth, bend range / steps
  laneUI() {
    const S = this.S, sel = $('#laneSel'), k = this.laneK(), tr = this.song().tracks[S.ch], o = $('#laneOpt'), list = this.laneList();
    const cl = this.ccLearn, key = k + '|' + T.lang() + '|' + S.ch + '|' + list.join() + '|' + (tr ? [tr.modR, tr.modD, tr.pbr, tr.pbs].join() : '') + '|' + (k === 'vel' ? '' : CS.ccOf(tr, k) + (tr && tr.cc && tr.cc[k] != null ? '*' : '')) + '|' + (cl ? cl.id + cl.k : '');
    if (sel.dataset.key === key) return; sel.dataset.key = key;
    // the button that opens the list (autoMenu): the line shown, its colour
    const par = CS.isPar(k); sel.firstChild.textContent = this.autoName(k);
    sel.title = T('laneSel') + '\n' + (par ? this.autoLong(k) + '\n' + T('laneParH') : T('lane' + k[0].toUpperCase() + k.slice(1) + 'H')) + (k === 'vel' ? '' : '\n\n' + T('laneEditH'));
    sel.className = 'lsel lm-' + (par ? 'par' : k); o.innerHTML = '';
    if (par) { const g = h('span', 'lgrp'); g.textContent = this.autoGroup(k); o.append(g); }
    if (k !== 'vel') this.ccRow(o, k);
    /* [12-17 こあ「ピッチベンド：マウス上下ドラッグ方式（左側と同じ）に」] a value of a list as the inspector's field
       (StudioInsp.num: drag up / down, the wheel, the up / down mark, double-click for the default) */
    const pick = (label, title, vals, cur, def, fmt, set) => {
      const w = h('div', 'lo'); w.title = title; let i0 = vals.indexOf(cur); if (i0 < 0) i0 = vals.indexOf(def);
      const f = this.insp.num({ val: i0, min: 0, max: vals.length - 1, def: vals.indexOf(def), px: 10, blank: false, fmt: i => fmt(vals[i]), title,
        // (typed: a number, taken to the nearest of the list)
        text: i => String(vals[i]), parse: t => { const x = parseFloat(String(t).replace(/[−–]/g, '-').replace(/,/g, '.').replace(/^[^\d.+-]+/, '')); if (!isFinite(x)) return null; let b = 0; vals.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(vals[b] - x)) b = i; }); return b; },
        start: () => this.begin(), set: i => { set(vals[i]); CS.autoClean(this.track()); this.touched(); }, end: () => { this.commit(); this.laneUI(); } });
      w.append(h('span', '', label), f); o.append(w);
    };
    if (k === 'mod') {
      pick(T('modRateS'), T('modRate'), [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32], CS.modRate(tr), CS.modRate(null), v => String(v), v => { this.track().modR = v; });
      pick(T('modDepthS'), T('modDepth'), [0.1, 0.2, 0.25, 0.5, 0.75, 1, 1.5, 2], CS.modDepth(tr), CS.modDepth(null), v => v + ' ' + T('semiU'), v => { this.track().modD = v; });
    } else if (k === 'pb') {
      pick('±', T('pbRange'), [1, 2, 3, 4, 5, 7, 12, 24], CS.pbRange(tr), CS.pbRange(null), v => v + ' ' + T('semiU'), v => { this.track().pbr = v; });
      const b = h('button', 'lo st' + (tr && tr.pbs ? ' on' : ''), T('pbStepS')); b.title = T('pbStep'); b.setAttribute('aria-pressed', !!(tr && tr.pbs));
      b.onclick = () => { this.begin(); const t2 = this.track(); t2.pbs = !t2.pbs; CS.autoClean(t2); this.commit(); this.touched(); this.laneUI(); };
      o.append(b);
    }
  }
  ui() {
    const S = this.S;
    this.laneUI();
    $('#btnPlay').classList.toggle('on', this.playing);
    $('#btnFollow').setAttribute('aria-pressed', S.follow); { const mx = S.view === 'mixer', b = $('#btnSameChip'), t = T(mx ? 'sameChipMixH' : 'sameChipH'); b.setAttribute('aria-pressed', !!(mx ? S.mixSame : S.sameChip)); if (b.title !== t) { b.title = t; b.setAttribute('aria-label', t); } } $('#btnRec').setAttribute('aria-pressed', this.recArmed); $('#btnRec').classList.toggle('live', this.recording); $('#btnRec').classList.toggle('step', this.stepArmed()); $('#recMode').value = S.recMode; { const ar = $('#autoRecSel'); ar.value = S.autoRec; ar.classList.toggle('arm', S.autoRec !== 'off'); } $('#btnMetro').setAttribute('aria-pressed', S.metro); $('#btnCyc').setAttribute('aria-pressed', !!this.cycF()); $('#countSel').value = S.countIn;
    $('#btnMidi').setAttribute('aria-pressed', !!(this.midi && this.midi.on)); $('#btnMidi').classList.toggle('has', !!(this.midi && this.midi.inputs.length)); $('#btnView').setAttribute('aria-pressed', S.view === 'tracker'); $('#btnMix').setAttribute('aria-pressed', S.view === 'mixer'); $('#btnArr').setAttribute('aria-pressed', !!S.arrOpen); $('#btnSide').setAttribute('aria-pressed', !window.StudioSplit.folded($('#sideSplit'))); this.toolUI();
    $('#btnUndo').disabled = !this.undoS.length; $('#btnRedo').disabled = !this.redoS.length;
    this.posUI();
  }
  posUI() {
    const t = Math.round(this.playPos()), s = this.song(); const pb = this.fmtPos(t), pt = this.fmtTime(t), eb = $('#posBar'), et = $('#posTime'); if (eb.textContent !== pb) eb.textContent = pb; if (et.textContent !== pt) et.textContent = pt;
    // the faders of channels with a volume line stand where the line is at the play position (playing or not: a seek,
    // a bar step and an edit of the line move them too)
    if (this.mix) this.mix.follow();
    if (this.panel) this.panel.follow();   // (the sound's knobs with a line: its value here)
    this.busFollow();
    const b = this.tempoAt(t), bs = b >= 100 ? b.toFixed(1) : b.toFixed(2); if ($('#bpmOut').textContent !== bs) $('#bpmOut').textContent = bs;
    const sig = s.bar % 4 === 0 ? s.bar / 4 + '/4' : s.bar + '/16'; if ($('#sigOut').textContent !== sig) $('#sigOut').textContent = sig;
    const sub = T('t16S', { n: s.t16 }); if ($('#sigSub').textContent !== sub) $('#sigSub').textContent = sub;
  }
  refreshSongs() {
    const sel = $('#songSel'); sel.innerHTML = '';
    this.P.songs.forEach((s, k) => { const o = h('option', '', CS.songTitle(s)); o.value = k; sel.append(o); });
    const o = h('option', '', '＋ ' + T('addSong')); o.value = '+'; sel.append(o); sel.value = this.S.song;
  }
  refreshAll() { if (window.Plugs) window.Plugs.refresh(); this.hwUi(); this.refreshSongs(); this.refreshTracks(); this.panel.refresh(); if (this.S.view === 'mixer' && this.mix) this.mix.build(); this.ui(); this.roll.clampScroll(); this.roll.dirty = true; this.sendSong(); }
  pickSong(k) { this.S.song = k; this.S.sel.clear(); if (this.arr) { this.arr.sel = null; this.arr.fit = true; } this.S.pos = 0; if (this.trk) { this.trk.row = 0; this.trk.top = 0; this.trk.blk = null; this.trk.pend = null; } this.pickUsedInst(); if (this.playing) this.play(0); this.fitView(); this.refreshAll(); }
  addSong() { this.editProj(() => { const s = CS.newSong('song' + (this.P.songs.length + 1)); const cur = this.song(); s.t16 = cur.t16; s.bar = cur.bar; this.P.songs.push(s); this.S.song = this.P.songs.length - 1; }); this.refreshAll(); }
  setLoop(t) { this.song().loop = t; this.roll.dirty = true; }
  setEnd(t) { this.song().len = t; this.roll.dirty = true; }
  commitSong() { this.begin(); this.commit(); }
  onSel() { this.panel.refresh(['note']); const n = [...this.S.sel][0]; if (n && this.chan().kind === 'dpcm' && this.panel.samples.sel !== n.p) { this.panel.samples.sel = n.p; this.panel.samples.render(); } if (n && this.P.insts[n.i]) { const li = CS.layerOf(this.P.insts[n.i], n.v); if (n.i !== this.S.inst || li !== this.S.layer) { this.S.inst = n.i; this.S.layer = li; this.panel.refresh(['list', 'ed']); } } }
  instPicked() {
    // picking an instrument while notes are selected gives them that instrument
    if (this.S.sel.size) this.editNotes(() => { for (const n of this.S.sel) n.i = this.S.inst; });
    this.panel.refresh(); this.roll.dirty = true;
  }
  layerPicked() { this.roll.dirty = true; }
  onView() {}
  // the hardware in the header: its picture and name beside the song, and a hairline of its chips' colours under the bar
  hwUi() {
    const k = CS.hwOf(this.P), H = CS.HW[k]; let b = $('#hwBadge'); CS.curHw = k;
    if (!b) { b = h('div', 'hwb'); b.id = 'hwBadge'; const g = $('#top .grp.song'); if (g) g.prepend(b); }
    if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = CS.hwArt(k) + '<b>' + T('hwName')[k] + '</b>'; }
    b.title = T('hwDesc')[k]; b.style.setProperty('--c', H.multi ? '#5ee0c0' : CHIP_COL[H.chips[0]]);
    // the hairline: the chips (a stack: the chips switched on in its units)
    const cols = (H.multi ? CS.chipList(this.P).filter(x => x.on).map(x => x.chip) : H.chips).map(c => CHIP_COL[c]); document.documentElement.style.setProperty('--hwbar', cols.length > 1 ? 'linear-gradient(90deg,' + cols.join(',') + ')' : cols[0]);
  }
  /* ---------- the channel list ---------- */
  // a channel's row in the list: its scope, meter, name, note count, mute / solo, compact fader
  trackRow(c, song) {
    const S = this.S;
    const tr = song.tracks[c.id], n = tr ? tr.notes.length : 0;
    const row = h('div', 'trk' + (c.id === S.ch ? ' on' : '')); row.style.setProperty('--c', CHIP_COL[c.chip]); row.dataset.ch = c.id;
    const ec = tr && tr.echo && tr.echo.src ? CS.trackName(song, CS.chan(tr.echo.src) || { id: tr.echo.src, short: tr.echo.src }) : null;
    const own = tr && tr.name, esc = x => String(x).replace(/[<&]/g, q => (q === '<' ? '&lt;' : '&amp;'));
    const nm = h('span', 'tn' + (own ? ' own' : '')); nm.innerHTML = `<b><i class="kg" data-k="${CS.glyphOf(c.kind)}"></i>${esc(own || c.short)}</b><small>${ec ? '<i class="ec">ECHO ← ' + ec + '</i>' : (own ? c.short + ' · ' : '') + CS.kindLabel(c)}</small>`;
    // [12-19 こあ「ノート数はここに表示しなくて良い（ゴチャついて見える）」] the count only in the name's tooltip
    nm.title = (own ? own + ' (' + c.short + ')\n' : '') + (n && !ec ? T('trkCount') + ': ' + n + '\n' : '') + T('trkRename'); nm.ondblclick = e => { e.stopPropagation(); this.renameTrack(c, nm); };
    const m = h('button', 'ms' + (S.mute.has(c.id) ? ' on' : ''), 'M'); m.title = T('mute');
    const so = h('button', 'ms so' + (S.solo.has(c.id) ? ' on' : ''), 'S'); so.title = T('solo');
    m.onclick = e => { e.stopPropagation(); S.mute.has(c.id) ? S.mute.delete(c.id) : S.mute.add(c.id); this.sendMute(); this.refreshTracks(); };
    so.onclick = e => { e.stopPropagation(); if (e.altKey) { const only = S.solo.size === 1 && S.solo.has(c.id); S.solo.clear(); if (!only) S.solo.add(c.id); } else S.solo.has(c.id) ? S.solo.delete(c.id) : S.solo.add(c.id); this.sendMute(); this.refreshTracks(); };
    const mt = h('i', 'mt'); mt.dataset.ch = c.id;
    const osc = h('canvas', 'osc'); osc.dataset.ch = c.id; osc.dataset.kind = c.kind; this.oscWatch(osc);
    row.append(osc, mt, nm, m, so, this.mix.mini(c));
    /* [12-17 こあ「オートメーションは各トラックで幅を出した時に表示」] a tall row: its own automation line, picked here;
       the row's foot dragged up or down sets its height (arrange.js) */
    if (this.arr) row.append(this.arr.akButton(c));
    // (the row is the arrangement's track header: a click picks the channel and its whole row, as in the arrangement)
    row.onclick = e => { if (this.arr) this.arr.headDown(c.id, e); else this.pickChannel(c.id); };
    row.oncontextmenu = e => { e.preventDefault(); if (this.arr) this.arr.headDown(c.id, { button: 2, shiftKey: e.shiftKey, clientX: e.clientX, clientY: e.clientY }); };
    return row;
  }
  /* ---------- [12-17 こあ「バストラックも用意して欲しい、オートメーション用」] the bus tracks: a row in the
     arrangement for a chip's bus (or the master), its volume line drawn there (song.busAuto, the mixer's bus fader
     over time). Shown by default; × closes one, the chip header's Σ, the mixer's bus name or a pick on the bus fader
     (learn) opens it again ---------- */
  busShown(k) { return !this.S.busHide.has(k); }   // [12-17 こあ「標準でバストラックを出しておいて」] shown unless closed with ×
  busSet(k, on) {
    const S = this.S; if (on) S.busHide.delete(k); else S.busHide.add(k);
    try { localStorage.setItem('chipstudio-busrows', JSON.stringify({ hide: [...S.busHide] })); } catch (e) {}
    this.refreshTracks();
    if (on && this.arr && !this.arr.mini) { const id = '@' + k, r = this.arr.rows().findIndex(c => c.id === id); if (r >= 0) { if (this.arr.rhOf(r) < 56) this.arr.setFk(id, 56 / this.arr.rh() + 0.01, true); this.refreshTracks(); this.arr.showRow(this.arr.rows().findIndex(c => c.id === id)); } }
  }
  busRowOf(k, chip, copy) { return { id: '@' + k, bus: k, chip: chip || null, copy: copy || 1, short: k === CS.BUS_M ? 'MASTER' : 'BUS', kind: 'bus' }; }
  /* [12-17 こあ「バストラック：音量メーター、アイコンなど通常トラックと同じ仕様で」「色は音源の色で」] a bus row as a
     channel's: the chip's colour, a meter (the loudest of its channels × the bus level), a Σ glyph and the name, its
     level now, M S and the bus fader (the compact one, on a tall row) */
  busRow(c) {
    const S = this.S, k = c.bus, M = k === CS.BUS_M, row = h('div', 'trk bus' + (M ? ' mst' : '')); row.dataset.ch = c.id;
    row.style.setProperty('--c', M ? '#ffffff' : CHIP_COL[c.chip] || '#9fe8c8');
    const cn = M ? T('busTrkM') : (T('chipName')[c.chip] || c.chip) + ((c.copy || 1) > 1 ? '\u00B2' : '');
    const nm = h('span', 'tn'); nm.innerHTML = `<b><i class="kg" data-k="bus"></i>${M ? 'MASTER' : 'BUS'}</b>${M ? '' : '<small></small>'}`; if (!M) nm.lastChild.textContent = cn; nm.title = cn + '\n' + T('busTrkH');
    const db = h('em', 'tc bdb'); const show = () => { const p = this.playPos(); const v = CS.masterDb(CS.busAt(this.song(), k, p != null ? p : S.pos || 0, this.P)); if (db.textContent !== v) db.textContent = v; }; show(); row._show = show;
    const mt = h('i', 'mt'); mt.dataset.bus = k;
    row.append(mt, nm, db);
    const bm = S.busMute || (S.busMute = new Set()), bs = S.busSolo || (S.busSolo = new Set());
    if (!M) {
      const m = h('button', 'ms' + (bm.has(k) ? ' on' : ''), 'M'), so = h('button', 'ms so' + (bs.has(k) ? ' on' : ''), 'S'); m.title = T('busMute'); so.title = T('busSolo');
      m.onclick = e => { e.stopPropagation(); bm.has(k) ? bm.delete(k) : bm.add(k); this.sendMute(); this.refreshTracks(); if (S.view === 'mixer') this.mix.build(); };
      so.onclick = e => { e.stopPropagation(); if (e.altKey) { const only = bs.size === 1 && bs.has(k); bs.clear(); if (!only) bs.add(k); } else bs.has(k) ? bs.delete(k) : bs.add(k); this.sendMute(); this.refreshTracks(); if (S.view === 'mixer') this.mix.build(); };
      row.append(m, so);
    } else row.append(h('i', 'msx'), h('i', 'msx'));   // (the master: no M S, their room kept so the faders line up)
    row.append(h('i', 'brk'), this.mix.busMini(k));   // (a tall row: the fader and the line's button on a line of their own)
    if (this.arr) row.append(this.arr.akButton(c));
    return row;
  }
  // the bus rows' values follow the play position
  busFollow() { for (const r of document.querySelectorAll('#tracks .trk.bus')) if (r._show) r._show(); }
  refreshTracks() {
    const B = $('#tracks'); for (const cv of B.querySelectorAll('canvas.osc')) { if (this.oscRO) this.oscRO.unobserve(cv); if (this.oscIO) this.oscIO.unobserve(cv); }
    B.innerHTML = ''; const S = this.S, song = this.song(), P = this.P, U = CS.unitsOf(P);
    /* [12-17 こあ「アレンジウインドウと左側の音源を完全に融合（Logic 形式）」] the list is the arrangement's track headers:
       each row beside its row of regions. The arrangement takes the rows' order and the headers' heights between them
       from here (tlay: the channels shown; tgap[r]: the header height above row r; tgapAll: all of it) */
    const lay = [], ids = [], gap = [], busRows = {}; let gh = 0; const hdr = px => { gh += px; }, rowOf = id => { gap.push(gh); ids.push(id); };
    // a group: the hardware's chips (one; a stack: one a unit, under the unit's own header)
    const groups = U ? U : [{ hw: CS.hwOf(P), copy: 1, chips: P.chips, single: true }];
    const leave = (pred) => { const cc = CS.chan(S.ch); if (!cc || pred(cc)) { const f = this.channels()[0]; if (f) S.ch = f.id; } };
    for (const u of groups) {
      const HC = CS.HW[u.hw].chips, cpn = u.copy || 1, sup = cpn > 1 ? '²' : '';
      const isOn = chip => (u.single ? CS.chipOn(P, chip) : !!u.chips[chip]);
      if (!u.single) {   // the unit: its hardware, the copy, a button that takes it off the stack
        const uh = h('div', 'unit'); uh.style.setProperty('--c', CHIP_COL[HC[0]]);
        uh.append(h('i', 'ua', CS.hwArt(u.hw)), h('b', '', T('hwName')[u.hw] + sup));
        const x = h('button', 'ux', '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'); x.title = T('unitDel'); x.disabled = U.length < 2;
        /* [12-19 こあ「トラック上にリージョンが乗っている音源を × で消すとき、本当に消すかポップアップ」] a unit whose channels
           hold notes (in any song) asks first */
        const unitGo = () => { this.editProj(() => { P.units = P.units.filter(v => v !== u); P.units = CS.normUnits(P.units); leave(c => !CS.chOn(P, c)); }); this.sendChips(); this.refreshAll(); };
        x.onclick = () => {
          const ids = CS.CHX.filter(c => c.hw === u.hw && c.copy === cpn).map(c => c.id), n = P.songs.reduce((a, s) => a + ids.reduce((b, id) => b + ((s.tracks[id] || { notes: [] }).notes.length), 0), 0);
          if (!n) return unitGo();
          this.ask(T('unitDelQ', { hw: T('hwName')[u.hw] + sup, n }), { title: T('unitDelT'), danger: true, ok: T('unitDelOk') }).then(ok => { if (ok && P.units.includes(u)) unitGo(); });
        };
        uh.append(x); B.append(uh); hdr(TL_UH);
      }
      // the chips switched on first (in their usual order), then the ones off
      const rank = c => HC.indexOf(c) + (isOn(c) ? 0 : 100), chips = HC.slice().sort((a, b) => rank(a) - rank(b));
      for (const cp of chips) {
        const on = isOn(cp), fk = (u.single ? '' : u.hw + cpn + ':') + cp, fold = on && !!S.fold[fk];
        const mine = CS.CHX.filter(c => c.hw === u.hw && c.copy === cpn && c.chip === cp);
        const hd = h('div', 'chip' + (on ? '' : ' off') + (fold ? ' fold' : '') + (u.single ? '' : ' inu')); hd.style.setProperty('--c', CHIP_COL[cp]);
        // a click on the chip's name folds its channels away (the one being edited stays in sight)
        const fb = h('button', 'fold', '<svg viewBox="0 0 24 24"><path d="M8 10l4 4 4-4"/></svg>'); fb.title = T('fold'); fb.disabled = !on;
        const b = h('b', '', (cp === 'AY8910' && u.hw === 'bubble' ? 'AY \u00D72' : (T('chipName')[cp] || cp)) + sup);   // (the bubble board's two AYs: short, beside the LPF button)
        if (cp === 'AY8910' && u.hw === 'bubble') b.title = T('chipName')[cp];
        const tg2 = () => { if (!on) return; S.fold[fk] = !S.fold[fk]; try { localStorage.setItem('chipstudio-fold', JSON.stringify(S.fold)); } catch (e) {} this.refreshTracks(); };
        fb.onclick = tg2; b.onclick = tg2; hd.append(fb, b);
        if (fold) { const used = mine.filter(x => (song.tracks[x.id] || { notes: [] }).notes.length).length; if (used) hd.append(h('em', 'fc', String(used))); }
        if (cp === 'N163' && on) {   // how many N163 channels: more channels share the chip's time, each gets quieter and its wave shorter
          const ns = h('select', 'nch'); ns.title = T('n163ch'); for (let i = 1; i <= 8; i++) { const o = h('option', '', i + 'ch'); o.value = i; ns.append(o); }
          ns.value = CS.n163Count(u.chips); ns.onclick = e => e.stopPropagation();
          ns.onchange = () => { this.editProj(() => { u.chips.N163 = +ns.value; leave(c => !CS.chOn(P, c)); }); this.sendChips(); };
          hd.append(ns);
        }
        if (cp === 'YM2612' && on) {   // the YM2612: six FM voices, or five and the DAC (samples from the PCM library)
          const ns = h('select', 'nch'); ns.title = T('ymModeH'); for (const [v, lab] of [['6', '6ch'], ['d', '5ch+DAC']]) { const o = h('option', '', lab); o.value = v; ns.append(o); }
          ns.value = CS.mdDac(u.chips) ? 'd' : '6'; ns.onclick = e => e.stopPropagation();
          ns.onchange = () => { this.editProj(() => { u.chips.YM2612 = ns.value === 'd' ? 'd' : true; if (ns.value === 'd' && !(P.pcm && P.pcm.length) && CS.pcmKit) P.pcm = CS.pcmKit(); leave(c => !CS.chOn(P, c)); }); this.sendChips(); this.refreshAll(); };
          hd.append(ns);
        }
        if (cp === 'SID' && on) {   // the SID: the first chip (6581: its bent filter, a little overdriven) or the later one (8580)
          const ns = h('select', 'nch'); ns.title = T('sidModelH'); for (const v of ['6581', '8580']) { const o = h('option', '', v); o.value = v; ns.append(o); }
          ns.value = u.chips.SID === '8580' ? '8580' : '6581'; ns.onclick = e => e.stopPropagation();
          ns.onchange = () => { this.editProj(() => { u.chips.SID = ns.value === '8580' ? '8580' : true; }); this.sendChips(); };
          hd.append(ns);
        }
        if (cp === 'S-DSP' && on) {   // the S-DSP: the sound RAM the song takes (64 KB), the song's echo
          const R = CS.sfcRam(P, song), ram = h('em', 'ram' + (R.all > CS.SPC_RAM ? ' warn' : ''), (R.all / 1024).toFixed(0) + 'K'); ram.title = T('spcRam', { kb: (R.all / 1024).toFixed(1), smp: (R.smp / 1024).toFixed(1), echo: (R.echo / 1024).toFixed(0) }) + '\n' + T('spcRamH');
          const eb = h('button', 'nch echo' + (CS.echoOf(song).on ? ' on' : ''), 'ECHO'); eb.title = T('spcEchoSetH'); eb.onclick = e => { e.stopPropagation(); this.echoDialog(); };
          hd.append(ram, eb);
        }
        if (cp === 'SPU' && on) {   // the SPU: the sound RAM the song takes (512 KB: the samples, the reverb's work area), the song's reverb
          const R = CS.psxRam(P, song), ram = h('em', 'ram' + (R.all > CS.SPU_RAM ? ' warn' : ''), (R.all / 1024).toFixed(0) + 'K'); ram.title = T('psxRam', { kb: (R.all / 1024).toFixed(1), smp: (R.smp / 1024).toFixed(1), rev: (R.rev / 1024).toFixed(0) }) + '\n' + T('psxRamH');
          const rb = h('button', 'nch echo' + (CS.psxRevOf(song).on ? ' on' : ''), 'REV'); rb.title = T('psxRevSetH'); rb.onclick = e => { e.stopPropagation(); this.reverbDialog(); };
          hd.append(ram, rb);
        }
        if (cp === 'Paula' && on) {   // Paula: the chip RAM the samples take (512 KB), the stereo separation, the song's LED filter
          const kb = CS.amigaRam(P) / 1024, ram = h('em', 'ram' + (kb * 1024 > CS.AMIGA_CHIP ? ' warn' : ''), kb.toFixed(0) + 'K'); ram.title = T('amgRam', { kb: kb.toFixed(1) }) + '\n' + T('amgRamH');
          const ns = h('select', 'nch sep'); ns.title = T('amgSepH'); for (const v of [100, 75, 50, 0]) { const o = h('option', '', v + '%'); o.value = String(v); ns.append(o); }
          ns.value = String(CS.paulaSep(u.chips)); ns.onclick = e => e.stopPropagation();
          ns.onchange = () => { this.editProj(() => { u.chips.Paula = ns.value === '100' ? true : ns.value; }); this.sendChips(); };
          const lb = h('button', 'nch echo' + (song.led ? ' on' : ''), 'LED'); lb.title = T('amgLedH'); lb.setAttribute('aria-pressed', !!song.led);
          lb.onclick = e => { e.stopPropagation(); this.begin(); if (song.led) delete song.led; else song.led = 1; this.commit(); this.refreshTracks(); };
          if (kb * 1024 > CS.AMIGA_CHIP) hd.append(ram); hd.append(ns, lb);   // (the RAM only once it is over: the header is narrow; the sample list always shows it)
        }
        if (cp === 'AY8910' && on && u.hw === 'bubble') {   // the bubble-memory board: the low pass on the second AY's outputs (the song's)
          const lb = h('button', 'nch echo' + (song.bflt ? ' on' : ''), 'LPF'); lb.title = T('bubFltH'); lb.setAttribute('aria-pressed', !!song.bflt);
          lb.onclick = e => { e.stopPropagation(); this.begin(); if (song.bflt) delete song.bflt; else song.bflt = 1; this.commit(); this.refreshTracks(); };
          hd.append(lb);
        }
        if (cp === 'OPLL' && on) {   // the OPLL: nine FM voices, or six and the rhythm section (bass drum, snare, tom, cymbal, hi-hat)
          const ns = h('select', 'nch'); ns.title = T('opllModeH'); for (const [v, lab] of [['9', '9ch'], ['r', '6ch+R']]) { const o = h('option', '', lab); o.value = v; ns.append(o); }
          ns.value = CS.opllRhythm(u.chips) ? 'r' : '9'; ns.onclick = e => e.stopPropagation();
          ns.onchange = () => { this.editProj(() => { u.chips.OPLL = ns.value === 'r' ? 'r' : true; leave(c => !CS.chOn(P, c)); }); this.sendChips(); };
          hd.append(ns);
        }
        // a chip switched on or off (a stack: its first chip too, while some other chip of the stack stays on)
        const canOff = u.single ? cp !== HC[0] : !on || CS.channels(P).some(c => !(c.hw === u.hw && c.copy === cpn && c.chip === cp));
        if (!u.single || cp !== HC[0]) {
          const tg = h('button', 'sw2' + (on ? ' on' : '')); tg.setAttribute('aria-pressed', on); tg.title = T('chipToggle'); tg.disabled = !canOff;
          tg.onclick = () => { this.editProj(() => { u.chips[cp] = on ? false : cp === 'N163' ? 4 : cp === 'OPLL' ? 'r' : cp === 'YM2612' ? 'd' : true; if (!u.chips[cp]) delete u.chips[cp]; leave(c => !CS.chOn(P, c)); }); this.sendChips(); this.refreshAll(); };
          hd.append(tg);
        }
        const bk = CS.busKey({ chip: cp, copy: cpn });
        if (on) { const sb = h('button', 'bsb' + (this.busShown(bk) ? ' on' : ''), '\u03A3'); sb.title = T('busTrkShow'); sb.setAttribute('aria-pressed', this.busShown(bk)); sb.onclick = e => { e.stopPropagation(); this.busSet(bk, !this.busShown(bk)); }; hd.insertBefore(sb, hd.querySelector('.sw2')); }
        B.append(hd); hdr(TL_CH);
        if (!on) continue;
        for (const c of mine) {
          if (!CS.chOn(P, c)) continue;
          if (S.fold[fk] && c.id !== S.ch) continue;
          B.append(this.trackRow(c, song)); rowOf(c.id);
        }
        if (this.busShown(bk)) { const bc = this.busRowOf(bk, cp, cpn); busRows[bc.id] = bc; B.append(this.busRow(bc)); rowOf(bc.id); }
      }
    }
    // the master's bus track last (or a button that opens it)
    if (this.busShown(CS.BUS_M)) { const bc = this.busRowOf(CS.BUS_M); busRows[bc.id] = bc; B.append(this.busRow(bc)); rowOf(bc.id); }
    else { const mb = h('button', 'bmadd', '<i class="bsg">\u03A3</i><span></span>'); mb.lastChild.textContent = T('busTrkAddM'); mb.title = T('busTrkH'); mb.onclick = () => this.busSet(CS.BUS_M, true); B.append(mb); }
    this.tRows = ids.map(id => busRows[id] || CS.chan(id)).filter(Boolean); this.tgap = gap; this.tgapAll = gh;
    // the stack's + (a unit more): at the top left of the arrangement
    const ua = $('#unitAdd'); if (ua) { ua.hidden = !U; if (!ua.dataset.art) { ua.dataset.art = 1; ua.innerHTML = CS.hwArt('multi') + '<svg viewBox="0 0 24 24" class="pl"><path d="M12 5v14M5 12h14"/></svg><span data-i18n="unitAdd"></span>'; ua.lastChild.textContent = T('unitAdd'); } }   // [12-17 こあ「機種追加は画像＋アイコンで。追従ボタンと1行に」]
    this.inspTrack(); this.inspOpts();
    if (this.arr) { this.arr.trow = null; this.arr.draw(); }
  }
  /* ---------- the inspector (the left column, insp.js): the region, the track, the notes and at the bottom the
     settings that were under the channel list [12-17 こあ] ---------- */
  inspOpts() {
    if (!this.insp) return; const S = this.S;
    this.insp.opts(B => {
      const gh = h('label', 'ck ghost'); const gi = h('input'); gi.type = 'checkbox'; gi.checked = S.ghost; gh.append(gi, h('span', '', T('ghost')));
      // [12-16 こあ] how strong the other channels' notes are drawn (S.ghostA, kept between visits)
      const ga = h('label', 'gha'); const gr = h('input'); gr.type = 'range'; gr.min = 4; gr.max = 60; gr.step = 1; gr.value = Math.round(S.ghostA * 100); ga.title = T('ghostA'); ga.append(h('span', '', T('ghostA')), gr, h('em', '', gr.value + '%')); ga.classList.toggle('off', !S.ghost);
      gr.oninput = () => { S.ghostA = gr.value / 100; ga.querySelector('em').textContent = gr.value + '%'; try { localStorage.setItem('chipstudio-ghostA', S.ghostA); } catch (e) {} this.roll.dirty = true; };
      gi.onchange = () => { S.ghost = gi.checked; ga.classList.toggle('off', !S.ghost); this.roll.dirty = true; };
      const rq = h('label', 'ck ghost'); const rqi = h('input'); rqi.type = 'checkbox'; rqi.checked = S.recQ; rq.append(rqi, h('span', '', T('recQ'))); rqi.onchange = () => { S.recQ = rqi.checked; };
      // the declick (proj.declick, on unless false): each chip's DC centred and short fades at stop / jump (render.js setDeclick)
      const dk = h('label', 'ck ghost'); const dki = h('input'); dki.type = 'checkbox'; dki.checked = this.P.declick !== false; dk.title = T('declickH'); dk.append(dki, h('span', '', T('declick')));
      dki.onchange = () => { this.begin('all'); if (dki.checked) delete this.P.declick; else this.P.declick = false; this.audio.post({ type: 'project', proj: this.sndProj() }); this.commit(); this.save(); };
      const mw = h('label', 'ck ghost'); const mwi = h('input'); mwi.type = 'checkbox'; mwi.checked = !!S.mixWheel; mw.append(mwi, h('span', '', T('mixWheel')));
      mwi.onchange = () => { S.mixWheel = mwi.checked; try { localStorage.setItem('chipstudio-mixwheel', S.mixWheel ? '1' : '0'); } catch (e) {} };
      // [12-17 こあ] the sound's latency: the browser's three presets or a target in ms, and what the device really adds
      const lt = h('label', 'sel stg lat'); lt.title = T('latencyH'); const ls = h('select'), A = this.audio;
      const og = (lb, ks) => { const g = h('optgroup'); g.label = lb; for (const k of ks) { const o = h('option', '', /^[\d.]+$/.test(k) ? Math.round(k * 1000) + ' ms' : T('lat_' + k)); o.value = k; g.append(o); } ls.append(g); };
      og(T('latAuto'), A.LAT.filter(k => !/^[\d.]+$/.test(k))); og(T('latFix'), A.LAT.filter(k => /^[\d.]+$/.test(k)));
      ls.value = A.hint; lt.append(h('span', '', T('latency')), ls);
      const lm = h('div', 'latnow'), ms = x => (x * 1000).toFixed(1);
      const show = () => {
        const L = A.latency(); if (!L) { lm.textContent = T('latIdle'); lm.title = ''; return; }
        lm.textContent = T('latNow', { ms: ms(L.base + L.out) }); lm.title = T('latNowH', { b: ms(L.base), o: ms(L.out), sr: L.sr });
      };
      show(); clearInterval(this.latT); this.latT = setInterval(() => { if (!lm.isConnected) { clearInterval(this.latT); return; } show(); }, 1000);
      ls.onchange = () => { const p = this.setLatency(ls.value); if (p) p.then(show); show(); };
      // [12-18 こあ「マルチコア化」] the song rendered ahead on several cores (js/core/par.js); the site's one choice (MTEngine)
      const pc = h('label', 'ck ghost'); const pci = h('input'); pci.type = 'checkbox'; pc.title = T('parH'); pc.append(pci, h('span', '', T('par')));
      const pm = h('div', 'latnow parnow');
      const pshow = () => {
        const X = A.parState(), M = window.MTEngine; pci.checked = X.on || (X.can && !!M && M.want()); pci.disabled = !X.can && !(M && M.can);
        pm.textContent = X.on ? T('parOn', { n: X.n, ms: X.ahead }) + (X.under ? ' · ' + T('parLate', { k: X.under }) : '') : X.can || (M && M.can) ? T('parOff') : T('parNo');
      };
      pci.onchange = () => {
        const M = window.MTEngine, on = pci.checked;
        if (!on) { if (M) M.set(false); A.parSet(false); pshow(); return; }
        if (A.parCan()) { if (M) M.set(true); A.parSet(true); pshow(); return; }
        pci.checked = false;   // the page must be isolated first: a reload (the song is saved before it)
        this.ask(T('parReload'), { title: T('parReloadT'), ok: T('parReloadOk'), kind: 'info' }).then(ok => { if (!ok || !M) return; clearTimeout(this.saveT); DB.set('current', this.P).then(() => M.set(true, true), () => M.set(true, true)); });
      };
      A.onPar = () => { if (pm.isConnected) pshow(); };
      pshow(); clearInterval(this.parT); this.parT = setInterval(() => { if (!pm.isConnected) { clearInterval(this.parT); return; } pshow(); }, 1000);
      B.append(gh, ga, rq, dk, mw, lt, lm, pc, pm);
    });
  }
  inspTrack() { if (this.insp) this.insp.track(); }
  setTool(k, t) { if (!window.StudioRing.ICON[t]) return; this.S.toolL = t; try { localStorage.setItem('chipstudio-tool', t); } catch (e) {} this.ui(); this.roll.dirty = true; }
  // the edit bar's tool button: the tool's icon and name (its tooltip: what it does, the ring, its key)
  toolUI(force) {
    const b = $('#btnTool'), t = this.S.toolL; if (!force && b.dataset.t === t && b.dataset.lang === T.lang()) return; b.dataset.t = t; b.dataset.lang = T.lang();
    b.querySelector('.ti').innerHTML = window.StudioRing.ICON[t]; $('#toolName').textContent = T('tool_' + t);
    const k = window.StudioKeys.keysOf('tool_' + t)[0];
    b.title = T('tool_' + t + 'H') + (k ? ' (' + window.StudioKeys.label(k) + ')' : '') + '\n' + T('toolPick');
  }
  // double-click a channel's name: type a name of its own for this song (empty: back to PU1 …)
  renameTrack(c, nm) {
    const song = this.song(), tr = song.tracks[c.id], b = nm.querySelector('b'); if (!b) return;
    const inp = h('input', 'tnin'); inp.value = (tr && tr.name) || ''; inp.placeholder = c.short; inp.maxLength = CS.NAME_MAX; inp.spellcheck = false;
    b.replaceWith(inp); inp.focus(); inp.select();
    let done = false; const fin = ok => {
      if (done) return; done = true;
      if (ok && inp.value.trim() !== ((tr && tr.name) || '')) this.editProj(() => { const t2 = song.tracks[c.id] || (song.tracks[c.id] = { notes: [] }); CS.setTrackName(t2, inp.value); });
      else this.refreshTracks();
      this.roll.dirty = true; if (this.S.view === 'mixer') this.mix.build();
    };
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); };
    inp.onblur = () => fin(true); inp.onclick = e => e.stopPropagation(); inp.ondblclick = e => e.stopPropagation();
  }
  pickChannel(id) { const S = this.S; if (S.ch === id || CS.isBusId(id)) return; S.ch = id; S.sel.clear(); this.pickUsedInst(); this.roll.clampScroll(); this.roll.centerOn(this.track().notes); this.refreshTracks(); this.panel.refresh(); if (S.view === 'mixer') this.mix.build(); if (this.arr && !this.arr.mini) { const r = this.arr.rows().findIndex(c => c.id === id); if (r >= 0) this.arr.showRow(r); } this.roll.dirty = true; }
  /* (12-17 こあ「UI 側が重い、ミキサーの移動とか」: while the song plays these run ~30 times a second, and every change
     to the page there makes the browser rebuild its layers; so only what changed is written, and nothing is read back
     from the layout) */
  meters(st, pk) {
    if (!st) return;
    if (this.S.view === 'mixer') this.mix.meters(st, pk);
    let M = this.mtEls; if (!M || !M.length || !M[0].isConnected) M = this.mtEls = [...document.querySelectorAll('#tracks .mt')];
    let bl = null;   // (a bus's meter: the loudest of its channels, times the bus's level now; the master's: of them all)
    const busLv = () => { if (bl) return bl; bl = {}; const S = this.S, p = this.playPos(), t = p != null ? p : S.pos || 0, sg = this.song(); let all = 0;
      for (const id in st) { const c = CS.chan(id); if (!c) continue; const k = CS.busKey(c), v = st[id][0] / 15; if (!(v > (bl[k] || 0))) continue; bl[k] = v; }
      for (const k in bl) { bl[k] = this.mix.busSilent(k) ? 0 : Math.min(1, bl[k] * CS.busAt(sg, k, t, this.P) / 100); if (bl[k] > all) all = bl[k]; }
      bl[CS.BUS_M] = Math.min(1, all * CS.busAt(sg, CS.BUS_M, t, this.P) / 100); return bl; };
    for (const e of M) { const bk = e.dataset.bus, s = bk ? null : st[e.dataset.ch], v = (bk ? busLv()[bk] || 0 : s ? s[0] / 15 : 0).toFixed(2); if (e._v !== v) { e._v = v; e.style.setProperty('--v', v); } }
    this.oscs(st);
  }
  /* an oscilloscope's canvas, watched: its size (a ResizeObserver: not read from the layout at each drawing) and
     whether it is in view (an IntersectionObserver: the ones scrolled out of the list are not drawn). Its context is
     the software one (willReadFrequently): a small canvas drawn often, not a layer of its own for the compositor
     (46 of them, and the names over them, made the page's layers to rebuild at each frame) */
  oscWatch(cv) {
    if (!this.oscRO && window.ResizeObserver) this.oscRO = new ResizeObserver(es => { for (const e of es) { const b = e.contentRect; e.target._cw = b.width; e.target._ch = b.height; } });
    if (!this.oscIO && window.IntersectionObserver) this.oscIO = new IntersectionObserver(es => { for (const e of es) e.target._vis = e.isIntersecting; });
    if (this.oscRO) this.oscRO.observe(cv); if (this.oscIO) this.oscIO.observe(cv);
    cv._g = cv.getContext('2d', { willReadFrequently: true });
  }
  /* each channel's oscilloscope, behind its name: the wave its registers make now (pulse at its duty, triangle, saw,
     the N163 / FDS wave in its RAM, FM as a sine, noise at its period, DPCM as the sample's stretch now playing),
     over 1/60 s at the channel's level (behind its name, faint, so the text stays readable). Drawn from the state the worklet sends, so it costs the audio nothing. */
  oscs(st) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), seed = (this.oscSeed = ((this.oscSeed || 1) * 1103515245 + 12345) >>> 0);
    let O = this.oscEls;
    if (!O || !O.length || !O[0].isConnected) {   // (the list was made again)
      O = this.oscEls = [...document.querySelectorAll('#tracks canvas.osc')];
    }
    for (const cv of O) {
      if (cv._vis === false) continue;
      const s = st[cv.dataset.ch], kind = cv.dataset.kind; this.oscCh = cv.dataset.ch;
      if (cv._cw == null) { cv._cw = cv.clientWidth; cv._ch = cv.clientHeight; }
      const W = Math.round(cv._cw * dpr), H = Math.round(cv._ch * dpr); if (!W || !H) continue;
      const g = cv._g || (cv._g = cv.getContext('2d', { willReadFrequently: true }));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv._blank = true; }
      const lvl = !s || !s[2] ? 0 : kind === 'tri' ? (s[0] > 0 ? 1 : 0) : kind === 'dpcm' ? 1 : Math.min(1, s[0] / 15);
      // quiet notes are drawn a little larger than their level (square root), so a soft part is still seen moving
      const wave = this.oscWave(kind, s, W, seed, lvl > 0 ? Math.max(0.2, Math.sqrt(lvl)) : 0);
      if (!wave) { if (!cv._blank) { g.clearRect(0, 0, W, H); cv._blank = true; } continue; }   // (a silent one stays blank, untouched)
      g.clearRect(0, 0, W, H); cv._blank = false;
      g.strokeStyle = cv._col || (cv._col = getComputedStyle(cv).color); g.lineWidth = 1.3 * dpr; g.lineJoin = 'round'; g.beginPath();
      const mid = H / 2, amp = H * 0.42;
      for (let x = 0; x < W; x++) { const y = mid - wave[x] * amp; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    }
  }
  // W samples of a channel's wave over 1/60 s, -1…1 times its level; null when silent
  oscWave(kind, s, W, seed, lvl) {
    if (!s || lvl <= 0) return null;
    const f = s[3], out = new Float32Array(W), T = 1 / 60;
    const ph = x => (x / W * T * f) % 1;
    if (kind === 'pulse' || kind === 'mpulse' || kind === 'vpulse' || kind === 'ay' || kind === 'sn') {
      if (!f) return null; const duty = kind === 'ay' || kind === 'sn' ? 0.5 : kind === 'vpulse' ? ((s[4] & 7) + 1) / 16 : [0.125, 0.25, 0.5, 0.75][s[4] & 3];
      for (let x = 0; x < W; x++) out[x] = (ph(x) < duty ? 1 : -1) * lvl;
    } else if (kind === 'sid') {   // the SID: its waves (the noise as random levels, a pulse or sawtooth or triangle)
      if (!f) return null; const w = s[4] & 15; let r = seed || 1, v = 0; const hold = Math.max(1, Math.round(W / 120));
      for (let x = 0; x < W; x++) { const p = ph(x); let o = w & 4 ? (p < 0.5 ? 1 : -1) : w & 2 ? 2 * p - 1 : w & 1 ? (p < 0.5 ? 4 * p - 1 : 3 - 4 * p) : 0; if (w & 8) { if (x % hold === 0) { r = (r * 1664525 + 1013904223) >>> 0; v = (r >>> 8) / 8388608 - 1; } o = w & 7 ? o * 0.6 + v * 0.4 : v; } out[x] = o * lvl; }
    } else if (kind === 'tri') { if (!f) return null; for (let x = 0; x < W; x++) { const p = ph(x); out[x] = (p < 0.5 ? 4 * p - 1 : 3 - 4 * p) * lvl; } }
    else if (kind === 'saw') { if (!f) return null; for (let x = 0; x < W; x++) out[x] = (2 * ph(x) - 1) * lvl; }
    else if (kind === 'fm4') { if (!f) return null; const b = 0.25 + (s[0] / 15) * 0.35; for (let x = 0; x < W; x++) { const a = ph(x) * 2 * Math.PI; out[x] = Math.sin(a + b * 2.2 * Math.sin(a)) * lvl; } }
    else if (kind === 'fm') { if (!f) return null; for (let x = 0; x < W; x++) { const a = ph(x) * 2 * Math.PI; out[x] = (Math.sin(a) * 0.85 + Math.sin(2 * a) * 0.15) * lvl; } }
    else if (kind === 'n163' || kind === 'fds' || kind === 'gbwave' || kind === 'pcewave' || kind === 'sccwave' || kind === 'kwave') {
      const w = s[5]; if (!f || !w || !w.length) return null; const mx = kind === 'fds' ? 63 : kind === 'pcewave' ? 31 : kind === 'sccwave' ? 255 : 15;
      for (let x = 0; x < W; x++) out[x] = ((w[Math.floor(ph(x) * w.length) % w.length] / mx) * 2 - 1) * lvl;
    } else if (CS.isDrumK(kind)) {
      // the drums that sound: the kick and toms a low swell, the snare, hats and cymbal a noise on top
      const d = s[1] | 0; if (!d) return null; let r = seed || 1, v = 0; const low = (d & (kind === 'opnar' ? 0x24 : 0x14)) ? 1 : 0, hi = (d & (kind === 'opnar' ? 0x1B : 0x0B)) ? 1 : 0, hold = Math.max(1, Math.round(W / 90));
      for (let x = 0; x < W; x++) { if (x % hold === 0) { r = (r * 1664525 + 1013904223) >>> 0; v = (r >>> 8) / 8388608 - 1; } out[x] = (low * Math.sin(x / W * 2 * Math.PI * 3) * 0.75 + hi * v * (low ? 0.45 : 1)) * lvl; }
    } else if (kind === 'noise') {
      // the period index (0 low … 15 high) sets how long each random level holds
      const hold = Math.max(1, Math.round(W / (8 + (s[1] | 0) * 10))); let r = seed || 1, v = 0;
      for (let x = 0; x < W; x++) { if (x % hold === 0) { r = (r * 1664525 + 1013904223) >>> 0; v = (r >>> 31) ? 1 : -1; } out[x] = v * lvl; }
    } else if (kind === 'brr') {   // the S-DSP: its sample (as BRR) where the note has got to, at the note's rate; or the noise
      if (s[6] === -2) { let r = seed || 1, v = 0; const hold = Math.max(1, Math.round(W / 160)); for (let x = 0; x < W; x++) { if (x % hold === 0) { r = (r * 1664525 + 1013904223) >>> 0; v = (r >>> 8) / 8388608 - 1; } out[x] = v * lvl; } return out; }
      const e = CS.pcmOf(this.P)[s[6]], Bk = e && CS.brrOf ? CS.brrOf(e) : null; if (!Bk || !f) return null;
      if (!Bk.__x) Object.defineProperty(Bk, '__x', { value: CS.brr.decode(Bk, Bk.blocks * 16), enumerable: false });
      const y = Bk.__x, rate = Bk.sr * f / (440 * Math.pow(2, (Bk.root - 69) / 12)), n = rate * T, at = Math.floor(s[7] * n), lp = Bk.loopB * 16, len = y.length - lp;
      if (at >= y.length && Bk.loopB < 0) return null;
      for (let x = 0; x < W; x++) { let i = at + Math.floor(x / W * n); if (i >= y.length) { if (Bk.loopB < 0) { out[x] = 0; continue; } i = lp + (i - y.length) % Math.max(1, len); } out[x] = y[i] / 32768 * lvl; }
    } else if (kind === 'vag') {   // the SPU: its sample (as SPU-ADPCM) where the note has got to, at the note's rate; or the noise
      if (s[6] === -2) { let r = seed || 1, v = 0; const hold = Math.max(1, Math.round(W / 160)); for (let x = 0; x < W; x++) { if (x % hold === 0) { r = (r * 1664525 + 1013904223) >>> 0; v = (r >>> 8) / 8388608 - 1; } out[x] = v * lvl; } return out; }
      const Q = CS.psxSrc ? CS.psxSrc(CS.pcmOf(this.P), s[6]) : null, Vk = Q && Q.V; if (!Vk || !f) return null;
      if (!Vk.__x) Object.defineProperty(Vk, '__x', { value: CS.vag.decode(Vk, Vk.blocks * 28), enumerable: false });
      const y = Vk.__x, rate = Vk.sr * f / (440 * Math.pow(2, (Vk.root - 69) / 12)), n = rate * T, at = Math.floor(s[7] * n), lp = Vk.loopB * 28, len = y.length - lp;
      if (at >= y.length && Vk.loopB < 0) return null;
      for (let x = 0; x < W; x++) { let i = at + Math.floor(x / W * n); if (i >= y.length) { if (Vk.loopB < 0) { out[x] = 0; continue; } i = lp + (i - y.length) % Math.max(1, len); } out[x] = y[i] / 32768 * lvl; }
    } else if (kind === 'paula') {   // Paula: its 8-bit sample where the note has got to, at the note's rate
      const e = CS.pcmOf(this.P)[s[6]], Pd = e && CS.paulaOf ? CS.paulaOf(e) : null; if (!Pd || !f) return null;
      const y = Pd.d, rate = Pd.sr * f / (440 * Math.pow(2, (Pd.root - 69) / 12)), n = rate * T, at = Math.floor(s[7] * n), ls = Pd.ls, len = Pd.len - ls;
      if (at >= Pd.len && ls < 0) return null;
      for (let x = 0; x < W; x++) { let i = at + Math.floor(x / W * n); if (i >= Pd.len) { if (ls < 0) { out[x] = 0; continue; } i = ls + (i - Pd.len) % Math.max(1, len); } out[x] = y[i] / 128 * lvl; }
    } else if (kind === 'dpcm' && CS.isPcmCh(CS.chan(this.oscCh))) {   // a PCM sample: its stretch now playing
      const e = CS.pcmOf(this.P)[s[6]]; if (!e) return null; const y = CS.pcmFloat(e), sr = e.sr || 22050, n = sr * T, at = Math.floor(s[7] * sr * T);
      if (at >= y.length && !(e.loop >= 0)) return null;
      for (let x = 0; x < W; x++) { let i = at + Math.floor(x / W * n); if (i >= y.length) { if (!(e.loop >= 0)) { out[x] = 0; continue; } i = e.loop + (i - y.length) % Math.max(1, y.length - e.loop); } out[x] = y[i]; }
    } else if (kind === 'dpcm') {
      const sm = (this.P.samples || [])[s[6]]; if (!sm || !sm.data || !sm.data.length) return null;
      const key = sm.data.length + ':' + (sm.dac != null ? sm.dac : 64) + ':' + sm.data[0] + ':' + sm.data[sm.data.length - 1];
      if (!sm.__dec || sm.__dec.key !== key) Object.defineProperty(sm, '__dec', { value: { key, y: CS.dmc.decode(sm.data, sm.dac != null ? sm.dac : 64) }, configurable: true, writable: true, enumerable: false });
      const y = sm.__dec.y, rate = CS.dmc.RATES[sm.rate & 15], n = rate * T, at = Math.floor(s[7] * rate * T);
      if (at >= y.length && !sm.loop) return null;
      for (let x = 0; x < W; x++) { let i = at + Math.floor(x / W * n); if (i >= y.length) { if (!sm.loop) { out[x] = 0; continue; } i %= y.length; } out[x] = (y[i] - 64) / 64; }
    } else return null;
    return out;
  }
  drawScope(sc) {
    const cv = $('#scope'); if (!sc || !cv) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H); g.strokeStyle = '#5ee0c0'; g.lineWidth = 1.2; g.beginPath();
    let mean = 0; for (const v of sc) mean += v; mean /= sc.length;
    // a rising zero crossing keeps the wave still
    let s0 = 0; for (let i = 1; i < sc.length - W; i++) if (sc[i - 1] < mean && sc[i] >= mean) { s0 = i; break; }
    for (let x = 0; x < W; x++) { const v = (sc[s0 + x * 2 >= sc.length ? sc.length - 1 : s0 + x * 2] - mean) * 1.6; const y = H / 2 - v * H / 2; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
  /* ---------- menus and dialogs ---------- */
  fileMenu(btn) {
    const m = $('#menu'); m.innerHTML = '';
    const item = (k, fn, ico) => { const b = h('button', 'row', (ico || '') + '<span>' + T(k) + '</span>'); b.onclick = () => { m.hidden = true; fn(); }; m.append(b); };
    item('newProj', () => this.newDialog());
    item('openDemo', () => { this.demoDialog(); });
    item('open', () => this.openFile());
    item('save', () => this.saveFile());
    m.append(h('hr'));
    // only what fits the project's hardware: the Famicom's own files (BITBOX, FamiTracker, NSF in; NSF, the ROM, BITBOX,
    // FamiTracker out) on a Famicom project; VGM on the others; MIDI, WAV and video on all
    const fc = CS.hwOf(this.P) === 'fc';
    if (fc) { item('importBB', () => this.importDialog()); item('importFT', () => this.ftImport()); }
    item('importMidi', () => this.midiImport());
    if (fc) item('importNSF', () => this.nsfImport());
    m.append(h('hr'));
    if (fc) { item('exportNsf', () => this.nsfDialog()); item('exportRom', () => this.romDialog()); item('exportBB', () => this.bbDialog()); item('exportFT', () => this.ftExport()); }
    if (CS.vgm && CS.vgm.fits(this.P)) item('exportVgm', () => this.vgmExport());
    item('exportMidi', () => this.midiExport());
    item('exportWav', () => this.wavExport());
    item('exportVideo', () => this.videoDialog());
    const r = btn.getBoundingClientRect(); m.style.left = r.left + 'px'; m.style.top = (r.bottom + 6) + 'px'; m.hidden = false;
  }
  dialog(title, body, buttons) {
    const D = $('#dlg'), C = D.querySelector('.card'); C.innerHTML = ''; C.className = 'card';
    const hd = h('h3', '', title); C.append(hd, body);
    // [12-19 こあ「閉じるボタンじゃなくてばつボタン型に」] every dialog closes with × at its top right: a 閉じる button
    // leaves the bar for it (what it did, the × does), and the × does what 取り消し does where there is one
    const L = buttons || [[T('close')]], quit = L.find(b => b[0] === T('close')) || L.find(b => b[0] === T('cancel'));
    const shut = () => { if (quit && quit[1] && quit[1]() === false) return; D.hidden = true; };
    const x = h('button', 'dlgx', '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'); x.title = T('close'); x.setAttribute('aria-label', T('close')); x.onclick = shut; hd.append(x);
    const bar = h('div', 'btns');
    for (const [lab, fn, primary] of L) { if (lab === T('close')) continue; const b = h('button', 'tb' + (primary ? ' go' : ''), lab); b.onclick = () => { if (fn && fn() === false) return; D.hidden = true; }; bar.append(b); }
    if (bar.childNodes.length) C.append(bar); D.hidden = false;
    D.onclick = e => { if (e.target === D) shut(); };
    return C;
  }
  // the studio's own confirm / alert: a small card above any dialog (never the browser's box).
  // ask() resolves true on the main button, 'alt' on o.alt's; notice() has one button. Enter = main, Esc = cancel; the
  // keys go nowhere else while it is up
  ask(msg, o) {
    o = o || {}; const A = $('#ask'); if (A._done) A._done(false);
    return new Promise(res => {
      const kind = o.kind || (o.one ? 'err' : o.danger ? 'del' : 'q');
      const C = h('div', 'acard ' + kind); C.setAttribute('role', o.one ? 'alertdialog' : 'dialog'); C.setAttribute('aria-modal', 'true');
      const ic = h('i', 'aic'); ic.innerHTML = { q: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.1-2.4 3.7"/><path d="M12 17.2v.1" stroke-width="2.6"/></svg>', del: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 4h4M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/></svg>', err: '<svg viewBox="0 0 24 24"><path d="M12 3.5L21.5 20h-19z"/><path d="M12 10v4.5"/><path d="M12 17.3v.1" stroke-width="2.6"/></svg>', info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.6v.1" stroke-width="2.6"/></svg>' }[kind];
      const tx = h('div', 'atx'); if (o.title) tx.append(h('b', '', o.title));
      String(msg == null ? '' : msg).split('\n').forEach((l, i) => { const pl = h('p', i ? 'sub' : '', l); if (l) tx.append(pl); });
      const bar = h('div', 'btns');
      const no = o.one ? null : h('button', 'tb', o.cancel || T('cancel'));
      const yes = h('button', 'tb ' + (o.danger ? 'del' : 'go'), o.ok || T('ok'));
      const alt = o.alt ? h('button', 'tb', o.alt) : null;
      if (no) bar.append(no); if (alt) { alt.onclick = () => done('alt'); bar.append(alt); } bar.append(yes);
      C.append(ic, tx, bar); A.replaceChildren(C);
      const back = document.activeElement;
      const key = e => {
        e.stopPropagation(); if (e.key === 'Tab') return;
        if (e.key === 'Escape') { e.preventDefault(); done(!!o.one); }
        else if (e.key === 'Enter' && (e.target === A || e.target === yes || e.target === document.body || !A.contains(e.target))) { e.preventDefault(); done(true); }
        else if (e.key !== 'Enter' && e.key !== ' ') e.preventDefault();
      };
      const done = v => {
        if (A._done !== done) return; A._done = null;
        removeEventListener('keydown', key, true); removeEventListener('keyup', stop, true);
        A.classList.remove('on'); A.hidden = true; A.replaceChildren();
        if (back && back.isConnected && back.focus) try { back.focus({ preventScroll: true }); } catch (e) { }
        res(v);
      };
      const stop = e => e.stopPropagation();
      A._done = done;
      yes.onclick = () => done(true); if (no) no.onclick = () => done(false);
      A.onpointerdown = e => { if (e.target === A) { C.classList.remove('nudge'); void C.offsetWidth; C.classList.add('nudge'); } };
      addEventListener('keydown', key, true); addEventListener('keyup', stop, true);
      A.hidden = false; requestAnimationFrame(() => A.classList.add('on'));
      yes.focus({ preventScroll: true });
    });
  }
  notice(msg, o) { return this.ask(msg, Object.assign({ one: true }, o)); }
  toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(this.toastT); this.toastT = setTimeout(() => { t.hidden = true; }, ms || 2200); }
  download(name, data, type) { const b = new Blob(Array.isArray(data) ? data : [data], { type: type || 'application/octet-stream' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  // keeps Japanese and other letters; only what file systems refuse becomes _
  safeName(s) { return [...String(s || '').replace(/[\\/:*?"<>|\x00-\x1f]+/g, '_').replace(/^[\s.]+|[\s.]+$/g, '')].slice(0, 40).join('') || 'bit8yte'; }
  saveFile() { this.download(this.safeName(this.P.title) + '.bit8yte.json', JSON.stringify(this.P), 'application/json'); this.toast(T('saved')); }
  pickFile(accept, fn) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => { const f = i.files[0]; if (f) fn(f); }; i.click(); }
  openFile() { this.pickFile('.json,application/json', f => this.openJson(f)); }
  openJson(f) { f.text().then(t => { try { this.load(CS.normalize(JSON.parse(t))); } catch (e) { this.notice(String(e)); } }); }
  /* a file dropped on the page goes where its kind says: a project, a BITBOX music.js, a FamiTracker module or text,
     a MIDI file, an NSF (an audio file is a DPCM sample: the sample panel takes those itself) */
  dropFile(f) {
    const n = f.name.toLowerCase(), ext = n.slice(n.lastIndexOf('.') + 1);
    if (ext === 'json') return this.openJson(f);
    if (ext === 'js') return this.bbFile(f);
    if (['ftm', '0cc', 'dnm', 'txt'].includes(ext)) return this.ftFile(f);
    if (['mid', 'midi', 'rmi', 'smf'].includes(ext)) return this.midiFile(f);
    if (['nsf', 'nsfe'].includes(ext)) return this.nsfFile(f);
    this.toast(T('dropWhat'), 3000);
  }
  /* ---------- FamiTracker text modules ---------- */
  ftNotes(list) { return list.map(k => { const [a, b, c] = k.split(':'); return a === 'fx' ? T('ftw_fx', { e: b, n: c }) : a === 'volMid' ? T('ftw_volMid', { n: b }) : T('ftw_' + a); }); }
  ftReport(title, list) {
    const body = h('div', 'help'); body.append(h('p', '', T('ftLost')));
    const ul = h('ul', 'ftw'); for (const s of this.ftNotes(list)) ul.append(h('li', '', s)); body.append(ul);
    this.dialog(title, body);
  }
  ftImport() { this.pickFile('.ftm,.0cc,.dnm,.txt,text/plain', f => this.ftFile(f)); }
  ftFile(f) {
    f.arrayBuffer().then(b => {
      try {
        // a binary module starts with its name; anything else is taken as the text export
        const u = new Uint8Array(b), bin = /^(Dn-)?FamiTracker Module/.test(String.fromCharCode(...u.subarray(0, 21)));
        const r = bin ? CS.ftm.importFtm(u) : CS.ft.importText(new TextDecoder().decode(u)); if (!r.proj.songs.some(s => Object.values(s.tracks).some(x => x.notes.length))) throw new Error(T('ftEmpty'));
        this.load(CS.normalize(r.proj)); this.toast(T('imported', { g: r.proj.title, n: r.proj.songs.length }), 3000);
        if (r.warn.length) this.ftReport(T('importFT'), r.warn);
      } catch (e) { this.notice(String(e.message || e)); }
    });
  }
  midiImport() { this.pickFile('.mid,.midi,.rmi,.smf,audio/midi', f => this.midiFile(f)); }
  midiFile(f) {
    f.arrayBuffer().then(b => {
      let M; try { M = CS.smf.read(new Uint8Array(b)); } catch (e) { this.notice(String(e.message || e)); return; }
      this.midiDialog(M, f.name.replace(/\.[^.]+$/, ''));
    });
  }
  /* ---------- NSF: the file's own driver is run, and what it plays read back as notes (io/nsfin.js, io/nsfnotes.js) ---------- */
  nsfImport() { this.pickFile('.nsf,.nsfe,audio/x-nsf', f => this.nsfFile(f)); }
  nsfFile(f) {
    f.arrayBuffer().then(b => {
      let info; try { info = CS.nsfIn.parse(new Uint8Array(b)); } catch (e) { this.notice(T('nsfBad')); return; }
      this.nsfDialog2(info, f.name.replace(/\.[^.]+$/, ''));
    });
  }
  nsfDialog2(info, fname) {
    const body = h('div', 'form nsfin'), esc = x => String(x).replace(/[<&]/g, c => (c === '<' ? '&lt;' : '&amp;'));
    const chips = ['2A03'].concat(Object.keys(info.chips)).map(k => T('chipName')[k] || k).join(' + ');
    const head = h('p', 'nsfh', `<b>${esc(info.title || fname)}</b>${info.author ? ' · ' + esc(info.author) : ''}<small>${T('nsfInfo', { n: info.songs, c: chips })}</small>`); body.append(head);
    const dest = h('select'); for (const [v, k] of [['new', 'midiNew'], ['add', 'midiAdd']]) { const o = h('option', '', T(k)); o.value = v; dest.append(o); }
    const r1 = h('label', 'fr'); r1.append(h('span', '', T('midiDest')), dest); body.append(r1);
    // the songs: all, or the ones picked
    const list = h('div', 'mparts nsfl'), boxes = [];
    const all = h('label', 'nsfs all'), ab = h('input'); ab.type = 'checkbox'; ab.checked = true; all.append(ab, h('span', '', T('nsfAll')));
    list.append(all);
    for (let k = 0; k < info.songs; k++) {
      const r = h('label', 'nsfs'), c = h('input'); c.type = 'checkbox'; c.checked = true; boxes.push(c);
      const nm = info.names[k] || T('nsfSong', { n: k + 1 }), tm = info.times[k] > 0 ? ' <small>' + Math.floor(info.times[k] / 60000) + ':' + String(Math.floor(info.times[k] / 1000) % 60).padStart(2, '0') + '</small>' : '';
      r.append(c, h('span', '', '<code>' + String(k + 1).padStart(2, '0') + '</code> ' + esc(nm) + tm)); list.append(r);
      c.onchange = () => { ab.checked = boxes.every(x => x.checked); };
    }
    ab.onchange = () => { for (const c of boxes) c.checked = ab.checked; };
    const r2 = h('div', 'fr col'); const lab = h('span', '', T('nsfSongs')); const q = h('i', 'hq', '?'); q.title = T('nsfHelp'); lab.append(q); r2.append(lab, list); body.append(r2);
    this.dialog(T('importNSF'), body, [[T('cancel')], [T('midiGo'), () => {
      const songs = boxes.map((c, k) => (c.checked ? k : -1)).filter(k => k >= 0); if (!songs.length) return false;
      this.nsfRead(info, songs, dest.value === 'add', fname); return true;
    }, true]]);
  }
  // each song's driver run in turn (a long song takes a moment), then the whole set turned into one project
  nsfRead(info, songs, add, fname) {
    const runs = []; let k = 0, bad = 0;
    const step = () => {
      if (k < songs.length) {
        this.toast(T('nsfBusy', { i: k + 1, n: songs.length }), 60000);
        setTimeout(() => {
          try { const r = CS.nsfIn.run(info, songs[k]); bad += r.cpuBad; runs.push({ song: songs[k], dec: CS.nsfIn.decode(r, info) }); } catch (e) { console.warn(e); }
          k++; step();
        }, 20);
        return;
      }
      let P; try { P = CS.nsfNotes.build(info, runs, { name: n => T('nsfSong', { n: n + 1 }) }); } catch (e) { this.notice(String(e.message || e)); return; }
      if (!P.title || P.title === 'NSF') P.title = fname;
      const notes = P.songs.reduce((a, s) => a + Object.values(s.tracks).reduce((b, t) => b + t.notes.length, 0), 0);
      if (add) {
        this.editProj(() => {
          const Q = this.P, i0 = Q.insts.length, s0 = Q.samples.length;
          Q.insts.push(...P.insts); Q.samples.push(...P.samples);
          for (const kc in P.chips) { if (kc === 'N163') Q.chips.N163 = Math.max(CS.n163Count(Q.chips), CS.n163Count(P.chips)); else if (P.chips[kc]) Q.chips[kc] = kc === 'OPLL' && (P.chips.OPLL === 'r' || Q.chips.OPLL === 'r') ? 'r' : true; }
          for (const s of P.songs) { for (const id in s.tracks) for (const n of s.tracks[id].notes) { if ((CS.chan(id) || {}).kind === 'dpcm') n.p += s0; else n.i += i0; } Q.songs.push(s); }
          this.S.song = Q.songs.length - P.songs.length;
        });
        this.sendChips(); this.refreshAll();
      } else this.load(CS.normalize(P));
      this.toast(T('nsfDone', { s: P.songs.length, i: P.insts.length, n: notes }) + (bad ? '　' + T('nsfCpu') : ''), 4500);
    };
    step();
  }
  // which channel and instrument each MIDI part goes to, into a new project or as a new song of this one
  midiDialog(M, fname) {
    const body = h('div', 'form midi'), nCh = CS.smf.tempoChanges(M), bpm = Math.round(60e6 / CS.smf.avgTempo(M));
    const dest = h('select'); for (const [v, k] of [['new', 'midiNew'], ['add', 'midiAdd']]) { const o = h('option', '', T(k)); o.value = v; dest.append(o); }
    const r1 = h('label', 'fr'); r1.append(h('span', '', T('midiDest')), dest); body.append(r1);
    const tsel = h('select'); { const a = h('option', '', T('midiTempoKeep', { n: nCh })); a.value = 'keep'; const b2 = h('option', '', T('midiTempoOne', { b: bpm })); b2.value = 'one'; tsel.append(a, b2); tsel.value = nCh > 64 ? 'one' : 'keep'; tsel.disabled = nCh === 0; }
    const r2 = h('label', 'fr'); r2.append(h('span', '', T('midiTempo')), tsel); body.append(r2);
    const tbl = h('div', 'mparts'); body.append(tbl);
    const fresh = () => CS.newProject(CS.hwOf(this.P), CS.clone(this.P.units || null)), target = () => dest.value === 'add' ? this.P : fresh();
    let rows = [];
    const build = () => {
      const P = target(), map = CS.smf.guess(M, P); tbl.innerHTML = ''; rows = [];
      tbl.append(h('div', 'mph', `<span>${T('midiPart')}</span><span>${T('midiCh')}</span><span>${T('midiInst')}</span>`));
      for (const part of M.parts) {
        const r = h('div', 'mp');
        const nm = (part.name || 'Track ' + (part.track + 1)) + (M.parts.filter(x => x.track === part.track).length > 1 ? ' · ch' + (part.ch + 1) : '');
        const info = T('midiInfo', { n: part.notes.length, r: part.drums ? T('midiDrums') : CS.noteName(part.lo) + '–' + CS.noteName(part.hi) }) + (part.poly > 1 ? ' · ' + T('midiPoly', { n: part.poly }) : '');
        const lab = h('div', 'mpn'); lab.append(h('b', '', nm.replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;')), h('small', '', info));
        const cs = h('select'); const o0 = h('option', '', '—'); o0.value = ''; cs.append(o0);
        for (const x of CS.chipList(P)) { const g = h('optgroup'); g.label = (T('chipName')[x.chip] || x.chip) + (x.copy > 1 ? '\u00B2' : ''); for (const c of CS.CHX.filter(y => y.hw === x.hw && y.copy === x.copy && y.chip === x.chip)) { const o = h('option', '', c.short); o.value = c.id; g.append(o); } cs.append(g); }
        cs.value = map[part.key] || '';
        const is = h('select'); const fill = () => { const kind = (CS.chan(cs.value) || {}).kind; is.innerHTML = ''; const a = h('option', '', T('midiAuto')); a.value = '-1'; is.append(a); P.insts.forEach((I, k) => { if (!CS.instFits(I, kind)) return; const o = h('option', '', I.name); o.value = k; is.append(o); }); is.disabled = !cs.value || kind === 'dpcm'; };
        cs.onchange = fill; fill();
        r.append(lab, cs, is); tbl.append(r); rows.push({ part, cs, is, P });
      }
    };
    dest.onchange = build; build();
    body.append(h('p', 'hint', T('midiHint')));
    this.dialog(T('importMidi'), body, [[T('cancel')], [T('midiGo'), () => {
      const map = {}, insts = {}; for (const r of rows) { map[r.part.key] = r.cs.value; insts[r.part.key] = +r.is.value; }
      if (!Object.values(map).some(Boolean)) return false;
      const add = dest.value === 'add', P = add ? this.P : fresh();
      const go = () => {
        const res = CS.smf.toSong(M, P, map, insts, add ? fname : (M.title || fname), { tempo: tsel.value }); CS.fixKinds(P);
        // turn on the chips the chosen channels need
        for (const id of Object.values(map)) { const c = CS.chan(id); if (!c) continue; const u = CS.unitOf(P, c), K = u ? u.chips : P.chips; if (!u && c.chip === CS.baseChip(P)) continue; if (c.chip === 'N163') K.N163 = Math.max(CS.n163Count(K), c.idx + 1); else if (c.chip === 'OPLL') { const ids = Object.values(map).map(x => (CS.chan(x) || {}).nid); K.OPLL = ids.includes('LR') || ids.includes('UR') || !ids.some(x => /^[LU][789]$/.test(x)) ? 'r' : true; } else K[c.chip] = true; }
        if (add) { P.songs.push(res.song); this.S.song = P.songs.length - 1; }
        else { P.title = M.title || fname; P.songs = [res.song]; }
        return res;
      };
      let res;
      if (add) { this.editProj(() => { res = go(); }); this.sendChips(); this.refreshAll(); }
      else { res = go(); this.load(CS.normalize(P)); }
      this.toast(T('midiDone', { n: res.song ? Object.values(res.song.tracks).reduce((a, t) => a + t.notes.length, 0) : 0 }) + (res.warn.length ? '　' + res.warn.map(w => T('midiW_' + w)).join('・') : ''), 4500);
    }, true]]);
  }
  midiExport() {
    const s = this.song(), bin = CS.smf.write(this.P, s); this.download(this.safeName(CS.songTitle(s)) + '.mid', bin, 'audio/midi'); this.toast(T('exported'), 2500);
  }
  ftExport() {
    const r = CS.ft.exportText(this.P); this.download(this.safeName(this.P.title) + '.txt', r.text, 'text/plain');
    this.toast(T('exported'), 2500); if (r.warn.length) this.ftReport(T('exportFT'), r.warn);
  }
  /* the S-DSP's echo of this song (song.dspEcho): on, the delay (16 ms a step, 2 KB of the sound RAM a step), the
     feedback, the volume left and right, the FIR's eight taps (a preset or drawn), its response and the loop's gain
     (at 1 or more the echo grows by itself, as on the machine). Changes are heard at once; each is one undo step. */
  echoDialog() { window.FXWIN.echo(); }   // (a plugin window: js/ui/fxwin.js)
  /* the SPU's reverb of this song (song.psxRev): on, the preset (the work area's size and the 32 registers of the system
     library's, as the hardware notes give them), the return left and right; the voices sent to it are the instruments'
     (REV). Changes are heard at once; each is one undo step. */
  reverbDialog() { window.FXWIN.reverb(); }
  songDialog() {
    const s = this.song(), body = h('div', 'form'), tm0 = CS.TM(s);
    const row = (lab, el, tip) => { const r = h('label', 'fr'); const sp = h('span', '', lab); r.append(sp, el); if (tip) { const q = h('i', 'hq', '?'); q.title = tip; sp.append(q); } body.append(r); return el; };
    const inp = (v, type) => { const i = h('input'); i.type = type || 'text'; i.value = v; return i; };
    const nm = row(T('name'), inp(CS.songTitle(s))); nm.maxLength = CS.TITLE_MAX; const t16 = row(T('t16'), inp(s.t16, 'number')); t16.min = 1; t16.max = 30;
    const bpm = h('em', 'note'); const upd = () => { bpm.textContent = T('bpm') + ' ≈ ' + (CS.FPS * 60 / (4 * (+t16.value || 6))).toFixed(1); }; upd(); t16.oninput = upd; body.append(bpm);
    // a groove: frames per 16th taking turns (7 5 = a swing); a tempo change list: from a bar and 16th on
    const grv = row(T('groove'), inp((s.groove || []).join(' ')), T('grooveH')); grv.placeholder = '7 5';
    const bar = row(T('bar'), inp(s.bar, 'number')); bar.min = 2; bar.max = 64;
    const tl = h('div', 'tchg'); const tlist = (s.tempo || []).map(c => ({ bar: Math.floor(c.at / s.bar) + 1, six: c.at % s.bar + 1, val: c.groove ? c.groove.join(' ') : String(c.t16) }));
    const drawT = () => {
      tl.innerHTML = '';
      tlist.forEach((c, k) => {
        const r = h('div', 'trow'); const b = inp(c.bar, 'number'), x = inp(c.six, 'number'), v = inp(c.val); b.min = 1; x.min = 1; x.max = 64; v.placeholder = '6 / 7 5';
        b.oninput = () => { c.bar = +b.value; }; x.oninput = () => { c.six = +x.value; }; v.oninput = () => { c.val = v.value; };
        const del = h('button', 'ib xs', '×'); del.onclick = () => { tlist.splice(k, 1); drawT(); };
        r.append(h('span', '', T('tcBar')), b, h('span', '', T('tc16')), x, h('span', '', T('tcVal')), v, del); tl.append(r);
      });
      const add = h('button', 'tb', '＋ ' + T('tcAdd')); add.onclick = () => { const last = tlist[tlist.length - 1]; tlist.push({ bar: last ? last.bar + 4 : 5, six: 1, val: String(s.t16) }); drawT(); }; tl.append(add);
    };
    drawT(); { const r = h('div', 'fr col'); const sp = h('span', '', T('tempoChg')); const q = h('i', 'hq', '?'); q.title = T('tempoChgH'); sp.append(q); r.append(sp, tl); body.append(r); }
    const mvw = h('label', 'ck'); const mvi = h('input'); mvi.type = 'checkbox'; mvi.checked = true; mvw.append(mvi, h('span', '', T('tcMove'))); body.append(mvw);
    const lenB = tm0.step(s.len) / s.bar, lpB = s.loop >= 0 ? tm0.step(s.loop) / s.bar + 1 : 1;
    const len = row(T('length'), inp(+lenB.toFixed(2), 'number')); len.step = 0.25; len.min = 0.25;
    const lp = row(T('loop'), inp(+lpB.toFixed(2), 'number')); lp.step = 0.25; lp.min = 1;
    const nl = h('label', 'ck'); const nli = h('input'); nli.type = 'checkbox'; nli.checked = s.loop < 0; nl.append(nli, h('span', '', T('noLoop'))); body.append(nl);
    const acts = h('div', 'nacts');
    const dup = h('button', 'tb', T('dupSong')); dup.onclick = () => { $('#dlg').hidden = true; this.editProj(() => { const c = CS.clone(s); c.name = s.name + '2'; if (c.title) c.title = (s.title + ' 2').slice(0, CS.TITLE_MAX); this.P.songs.splice(this.S.song + 1, 0, c); this.S.song++; }); this.refreshAll(); };
    const del = h('button', 'tb warn', T('delSong')); del.disabled = this.P.songs.length < 2; del.onclick = () => this.ask(T('delSongQ', { s: CS.songTitle(this.song()) }), { danger: true, ok: T('delOk') }).then(ok => { if (!ok) return; $('#dlg').hidden = true; this.editProj(() => { this.P.songs.splice(this.S.song, 1); this.S.song = Math.max(0, this.S.song - 1); }); this.refreshAll(); });
    acts.append(dup, del); body.append(acts);
    const nums = str => String(str || '').split(/[\s,]+/).map(x => Math.round(+x)).filter(x => x >= 1 && x <= 60).slice(0, 16);
    this.dialog(T('songSet'), body, [[T('cancel')], [T('ok'), () => {
      this.begin();
      CS.setSongTitle(s, nm.value);
      // the notes keep their place in the beat (their 16th) when the tempo map changes, unless asked not to
      const old = CS.TM(s), pos = mvi.checked ? [] : null;
      if (pos) for (const id in s.tracks) for (const n of s.tracks[id].notes) pos.push([n, old.step(n.t), old.step(n.t + n.d)]);
      s.t16 = Math.max(1, Math.min(30, Math.round(+t16.value) || s.t16));
      s.bar = Math.max(2, Math.min(64, Math.round(+bar.value) || s.bar));
      const gv = nums(grv.value); if (gv.length > 1 || (gv.length === 1 && gv[0] !== s.t16)) s.groove = gv.length > 1 ? gv : null; else s.groove = null;
      if (gv.length === 1) s.t16 = gv[0];
      if (!s.groove) delete s.groove;
      const tc = tlist.map(c => { const at = (Math.max(1, Math.round(c.bar) || 1) - 1) * s.bar + Math.max(1, Math.min(s.bar, Math.round(c.six) || 1)) - 1; const v = nums(c.val); if (!v.length || at <= 0) return null; return v.length > 1 ? { at, groove: v } : { at, t16: v[0] }; }).filter(Boolean).sort((a, b) => a.at - b.at);
      if (tc.length) s.tempo = tc; else delete s.tempo;
      const nw = CS.TM(s);
      if (pos) for (const [n, a, b] of pos) { n.t = nw.at(a); n.d = Math.max(1, nw.at(b) - n.t); }
      s.len = Math.max(nw.at(1), nw.at((+len.value || 1) * s.bar)); s.loop = nli.checked ? -1 : Math.max(0, Math.min(s.len - 1, nw.at(((+lp.value || 1) - 1) * s.bar)));
      this.commit(); this.refreshAll();
    }, true]]);
  }
  /* ---------- BITBOX ---------- */
  loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => { s.remove(); res(); }; s.onerror = () => rej(new Error(src)); document.head.append(s); }); }
  bbLib() { if (window.Chip && window.Chip.compileSong) return Promise.resolve(window.Chip); return this.loadScript('../../bitbox/js/chip.js?v=' + Date.now()).then(() => window.Chip); }
  importDialog() {
    const top = h('div', 'bbfile'), fb = h('button', 'tb', '<svg viewBox="0 0 24 24"><path d="M12 15V4M7 9l5-5 5 5M5 15v5h14v-5"/></svg><span>' + T('bbFromFile') + '</span>');
    fb.onclick = () => { $('#dlg').hidden = true; this.pickFile('.js,text/javascript', f => this.bbFile(f)); };
    top.append(fb, h('small', '', T('bbFromFileH')));
    const body = h('div', 'games'); body.append(top);
    for (const g of CS.BB_GAMES) {
      const b = h('button', 'gm', `<b>${g[2]}</b><small>${g[0]}</small>`);
      b.onclick = () => { $('#dlg').hidden = true; this.importGame(g); };
      body.append(b);
    }
    this.dialog(T('pickGame'), body, [[T('cancel')]]);
  }
  /* a music.js from a file (one exported here, a game's own, or edited by hand). It is a script, so it runs in a sandboxed
     frame of its own (scripts only, no access to this page or its storage) with BITBOX's chip.js beside it, as it would
     in the game; what it leaves in a window.<Name>Music comes back as data and is read like a game's. */
  bbFile(f) {
    f.text().then(code => {
      this.toast(T('loading'), 8000);
      this.bbRun(code).then(([name, M]) => {
        const known = CS.BB_GAMES.find(x => x[1] === name), g = known ? [known[0], name, known[2]] : [null, name, f.name.replace(/\.js$/i, '').replace(/^music$/i, name.replace(/Music$/, '') || 'music')];
        return this.bbLib().then(Chip => {
          const { proj, warn } = CS.bitbox.importGame(M, Chip, g);
          this.load(CS.normalize(proj));
          this.toast(T('imported', { g: g[2], n: proj.songs.length }) + (warn.length ? '　' + T('warnArpX', { s: warn.join(', ') }) : ''), 4000);
        });
      }).catch(e => this.notice(T('bbFileBad') + '\n' + String(e && e.message || e)));
    });
  }
  bbRun(code) {
    return new Promise((res, rej) => {
      const fr = document.createElement('iframe'); fr.setAttribute('sandbox', 'allow-scripts'); fr.style.display = 'none';
      const chip = new URL('../../bitbox/js/chip.js?v=' + Date.now(), location.href).href;
      fr.srcdoc = '<!DOCTYPE html><script src="' + chip + '"><\/script><script>(' + function () {
        const before = new Set(Object.keys(window));
        addEventListener('message', e => {
          if (e.source !== parent) return;
          try {
            const s = document.createElement('script'); s.textContent = e.data.code; let err = null; const oe = ev => { err = ev.message; }; addEventListener('error', oe); document.head.append(s); removeEventListener('error', oe);
            const keys = Object.keys(window).filter(k => !before.has(k) && window[k] && typeof window[k] === 'object' && window[k].songs && window[k].insts);
            if (!keys.length) { parent.postMessage({ err: err || 'no window.<Name>Music' }, '*'); return; }
            const k = keys.find(x => /Music$/.test(x)) || keys[0], M = window[k];
            if (!Object.keys(M.songs).length) { parent.postMessage({ err: 'no songs in window.' + k }, '*'); return; }
            let data; try { data = structuredClone(M); } catch (x) { data = JSON.parse(JSON.stringify(M, (kk, v) => (typeof v === 'function' ? undefined : ArrayBuffer.isView(v) ? Array.from(v) : v))); }
            parent.postMessage({ name: k, M: data }, '*');
          } catch (x) { parent.postMessage({ err: String(x && x.message || x) }, '*'); }
        });
        parent.postMessage({ ready: 1 }, '*');
      } + ')();<\/script>';
      let done = false; const end = () => { done = true; removeEventListener('message', on); clearTimeout(tm); fr.remove(); };
      const on = e => {
        if (e.source !== fr.contentWindow || !e.data) return;
        if (e.data.ready) { fr.contentWindow.postMessage({ code }, '*'); return; }
        end(); if (e.data.err) rej(new Error(e.data.err)); else res([e.data.name, e.data.M]);
      };
      const tm = setTimeout(() => { if (!done) { end(); rej(new Error('timeout')); } }, 15000);
      addEventListener('message', on); document.body.append(fr);
    });
  }
  importGame(g) {
    this.toast(T('loading'), 8000);
    this.bbLib().then(Chip => this.loadScript('../../bitbox/games/' + g[0] + '/music.js?v=' + Date.now()).then(() => {
      const M = window[g[1]]; if (!M) throw new Error('no ' + g[1]);
      const { proj, warn } = CS.bitbox.importGame(M, Chip, g);
      this.load(CS.normalize(proj));
      this.toast(T('imported', { g: g[2], n: proj.songs.length }) + (warn.length ? '　' + T('warnArpX', { s: warn.join(', ') }) : ''), 4000);
    })).catch(e => { this.notice(String(e)); });
  }
  sendChips() { this.audio.post({ type: 'project', proj: this.sndProj() }); this.sendSong(); }
  usesOther() { return Object.keys(this.P.chips || {}).filter(k => this.P.chips[k] && !BB_CHIPS.includes(k)); }
  bbDialog() {
    const body = h('div', 'form'), bb = this.P.bitbox || {};
    const sel = h('select'); const o0 = h('option', '', '— (StudioMusic)'); o0.value = ''; sel.append(o0);
    for (const g of CS.BB_GAMES) { const o = h('option', '', g[2]); o.value = g[0]; sel.append(o); }
    sel.value = bb.game || '';
    const r = h('label', 'fr'); r.append(h('span', '', T('exportGame')), sel); body.append(r);
    body.append(h('p', 'hint', T('bbOnly')));
    const out = () => { const g = CS.BB_GAMES.find(x => x[0] === sel.value); return CS.bitbox.exportGame(this.P, { global: g ? g[1] : 'StudioMusic' }); };
    this.dialog(T('exportBB'), body, [[T('cancel')], [T('tryBB'), () => this.tryInBitbox(sel.value, out())], [T('exportBB'), () => { const r2 = out(); this.download('music.js', r2.text, 'text/javascript'); const fw = r2.warn.filter(x => / fx$/.test(x)).map(x => x.slice(0, -3)); this.toast(T('exported') + (fw.length ? '　' + T('bbFxLost', { s: fw.join(', ') }) : ''), fw.length ? 5000 : 2200); }, true]]);
  }
  // the game plays these songs instead of its own until the tab is closed (bitbox/js/chip.js reads it with ?studio=1)
  tryInBitbox(game, r) {
    if (!game) { this.toast(T('exportGame') + '?'); return false; }
    const g = CS.BB_GAMES.find(x => x[0] === game);
    try { localStorage.setItem('chipstudio-bitbox', JSON.stringify({ game, global: g[1], music: r.obj, at: Date.now() })); } catch (e) { this.notice(String(e)); return false; }
    window.open('../../bitbox/?g=' + game + '&studio=1', '_blank'); this.toast(T('bbTried'));
  }
  nsfDialog() {
    const body = h('div', 'form');
    // NSF: names in 31 ASCII bytes. NSFe: the same program plus UTF-8 names, each song's name and length
    const fr = h('label', 'fr'), fmt = h('select'); fr.append(h('span', '', T('nsfFormat')), fmt); body.append(fr);
    for (const [v, k] of [['nsf', 'nsfPlain'], ['nsfe', 'nsfeExt']]) { const o = h('option', '', T(k)); o.value = v; fmt.append(o); }
    fmt.value = this.P.nsfFormat || 'nsf';
    const row = (lab, v) => { const r = h('label', 'fr'); const i = h('input'); i.value = v || ''; r.append(h('span', '', lab), i); body.append(r); return i; };
    const ti = row(T('nsfTitle'), this.P.title), au = row(T('author'), this.P.author), co = row(T('copyright'), this.P.copyright);
    // NSF keeps only ASCII in its header: Japanese there says so (NSFe keeps it)
    const warn = h('p', 'nsfw'); warn.textContent = T('nsfAscii'); body.append(warn);
    const lim = () => { const e = fmt.value === 'nsfe'; for (const i of [ti, au, co]) i.maxLength = e ? 255 : 31; warn.hidden = e || [ti, au, co].every(i => /^[\x20-\x7E]*$/.test(i.value.normalize('NFKC'))); }; lim(); fmt.onchange = lim; for (const i of [ti, au, co]) i.oninput = lim;
    const list = h('div', 'songs'); const cks = this.P.songs.map((s, k) => { const l = h('label', 'ck'); const c = h('input'); c.type = 'checkbox'; c.checked = true; l.append(c, h('span', '', (k + 1) + '. ' + CS.songTitle(s))); list.append(l); return c; });
    body.append(list);
    this.dialog(T('exportNsf'), body, [[T('cancel')], [T('exportNsf'), () => {
      this.P.title = ti.value; this.P.author = au.value; this.P.copyright = co.value; this.save();
      const songs = cks.map((c, k) => c.checked ? k : -1).filter(k => k >= 0); if (!songs.length) return false;
      const e = fmt.value === 'nsfe'; this.P.nsfFormat = fmt.value;
      try { const r = CS.nsf[e ? 'buildNsfe' : 'build'](this.P, { songs }); this.download(this.safeName(this.P.title) + (e ? '.nsfe' : '.nsf'), r.file); this.toast(T('exported') + ' (' + Math.round(r.size / 1024) + ' KB)'); } catch (e) { this.notice(String(e)); }
    }, true]]);
  }
  /* .nes ROM: a cartridge with a player screen (CS.nesrom). One expansion chip (its board), no FDS. The size and what
     stands in the way are worked out as songs are ticked. */
  romDialog() {
    const body = h('div', 'form');
    const row = (lab, v) => { const r = h('label', 'fr'); const i = h('input'); i.value = v || ''; i.maxLength = 28; r.append(h('span', '', lab), i); body.append(r); return i; };
    const ti = row(T('nsfTitle'), this.P.title), au = row(T('author'), this.P.author), co = row(T('copyright'), this.P.copyright);
    const list = h('div', 'songs'); const cks = this.P.songs.map((s, k) => { const l = h('label', 'ck'); const c = h('input'); c.type = 'checkbox'; c.checked = true; l.append(c, h('span', '', (k + 1) + '. ' + CS.songTitle(s))); list.append(l); return c; });
    body.append(list);
    const st = h('span', 'romst'), q = h('i', 'hq', '?'); q.title = T('romHelp'); const sr = h('p', 'romrow'); sr.append(st, q); body.append(sr);
    const songs = () => cks.map((c, k) => c.checked ? k : -1).filter(k => k >= 0);
    const opts = () => ({ songs: songs(), title: ti.value, author: au.value, copyright: co.value });
    const why = e => {
      const m = String(e && e.message || e), q = m.split(':');
      if (q[1] === 'FDS') return T('romFDS'); if (q[1] === 'MULTI') return T('romMulti', { c: q[2] }); if (q[1] === 'DPCM') return T('romDPCM');
      if (q[1] === 'LONG') return T('romLong', { n: Math.ceil(+q[2] / 1024), m: Math.floor(+q[3] / 1024) }); if (q[1] === 'SONGS') return T('romSongs');
      if (m === 'ROM: no songs') return T('romNone'); return m;
    };
    let tm = 0, okNow = false;
    const check = () => { clearTimeout(tm); st.textContent = T('loading'); st.className = 'romst'; tm = setTimeout(() => {
      try { if (!songs().length) throw new Error('ROM: no songs'); const r = CS.nesrom.build(this.P, opts()); okNow = true;
        st.textContent = T('romInfo', { b: T('romBoard')[r.chip] || r.chip, m: r.mapper, k: Math.round(r.size / 1024), n: songs().length, p: Math.round(r.bytes / Math.max(1, r.plain) * 100) }); }
      catch (e) { okNow = false; st.textContent = why(e); st.className = 'romst bad'; }
    }, 60); };
    for (const c of cks) c.onchange = check; check();
    this.dialog(T('exportRom'), body, [[T('cancel')], [T('exportRom'), () => {
      this.P.title = ti.value; this.P.author = au.value; this.P.copyright = co.value; this.save();
      if (!songs().length) return false;
      try { const r = CS.nesrom.build(this.P, opts()); this.download(this.safeName(this.P.title) + '.nes', r.file); this.toast(T('exported') + ' (' + Math.round(r.size / 1024) + ' KB)'); }
      catch (e) { st.textContent = why(e); st.className = 'romst bad'; return false; }
    }, true]]);
  }
  /* the song as a music video (js/ui/video.js, the looks in js/ui/vstyles.js): the look is picked from cards, each a
     still of this song in that look, over a moving preview of the song's first seconds (silent, drawn as the export
     will draw it); then the song, the format, the size and the frame rate */
  videoDialog() {
    const body = h('div', 'form vidform'), self = this;
    const pref = JSON.parse(localStorage.getItem('chipstudio-video') || '{}'), LIST = CS.VSTYLE_LIST || ['roll'];
    let style = LIST.includes(pref.style) ? pref.style : 'roll';
    // the preview and the looks
    const top = h('div', 'vtop'), pv = h('div', 'vprev'), cv = h('canvas'), pst = h('span', 'vpst'); cv.width = 1120; cv.height = 630; pv.append(cv, pst);
    const list = h('div', 'vsts'), PW = 192, PH = 108;
    const cards = LIST.map(id => {
      const b = h('button', 'vst'), th = h('canvas'), tx = h('span', 'vstt'), w = T('vidSt')[id] || { n: id, d: '' }; b.type = 'button'; th.width = PW; th.height = PH;
      tx.append(h('b', '', w.n), h('small', '', w.d)); b.append(th, tx); b.title = w.d;
      b.onclick = () => { if (busy) return; style = id; mark(); mk(); }; list.append(b); return { id, b, th };
    });
    const mark = () => cards.forEach(c => c.b.classList.toggle('on', c.id === style));
    top.append(pv, list); body.append(top);
    const sel = (lab, opts, v) => { const r = h('label', 'fr'), s = h('select'); for (const [val, txt] of opts) { const o = h('option', '', txt); o.value = val; s.append(o); } s.value = v; r.append(h('span', '', lab), s); body.append(r); return s; };
    const song = sel(T('vidSong'), this.P.songs.map((s, k) => [k, (k + 1) + '. ' + CS.songTitle(s)]), this.S.song);
    const fmt = sel(T('vidFmt'), [['mp4', 'MP4'], ['webm', 'WebM']], pref.fmt || 'mp4');
    const size = sel(T('vidSize'), [['1080', '1920×1080'], ['720', '1280×720']], pref.h || '1080');
    const fps = sel(T('vidFps'), [['60', '60 fps'], ['30', '30 fps']], pref.fps || '60');
    const st = h('span', 'romst'), q = h('i', 'hq', '?'); q.title = T('vidHelp'); const sr = h('p', 'romrow'); sr.append(st, q); body.append(sr);
    const bar = h('div', 'vbar'), fill = h('i'); bar.append(fill); bar.hidden = true; body.append(bar);
    let sup = null, busy = false, stop = false;
    // the preview: the song's first seconds in the chosen look, round and round while the dialog is open
    const cs = getComputedStyle(document.documentElement), UI = cs.getPropertyValue('--ui').trim() || 'sans-serif', MONO = cs.getPropertyValue('--mono').trim() || 'monospace';
    const g = cv.getContext('2d', { alpha: false }); let snd = null, scn = null, t0 = 0, tok = 0;
    const opt = () => ({ ui: UI, mono: MONO, style, chipColor: c => this.chipColor(c) });
    const blank = () => { g.fillStyle = '#0b0f15'; g.fillRect(0, 0, cv.width, cv.height); for (const c of cards) { const x = c.th.getContext('2d'); x.fillStyle = '#0f141c'; x.fillRect(0, 0, PW, PH); } };
    const mk = () => { scn = snd ? CS.video.scene(style, this.P, this.P.songs[+song.value], snd, cv.width, cv.height, opt()) : null; t0 = performance.now(); };
    const thumbs = () => { const s = this.P.songs[+song.value], t = Math.min(snd.secs - 0.9, 8); for (const c of cards) { try { CS.video.scene(c.id, this.P, s, snd, PW, PH, Object.assign(opt(), { style: c.id })).draw(c.th.getContext('2d', { alpha: false }), t); } catch (e) { console.warn('video: thumb', c.id, e); } } };
    const load = async () => {
      const my = ++tok; snd = scn = null; blank(); pst.hidden = false; pst.textContent = T('vidPrevWait');
      const s = this.P.songs[+song.value];
      try {
        const x = await CS.video.preview(this.P, s, this.S.stage, 14, () => my !== tok || gone());
        if (my !== tok) return; snd = x;
        const text = CS.video.scene('blocks', this.P, s, snd, 16, 9, opt()).text();
        await Promise.all(['400', '500', '600', '700'].flatMap(w => [UI, MONO].map(f => document.fonts.load(w + ' 20px ' + f, text).catch(() => null))));
        if (my !== tok) return; mk(); thumbs(); pst.hidden = true;
      } catch (e) { if (my === tok && String(e && e.message) !== 'cancel') { pst.textContent = T('vidPrevNone'); console.warn('video: preview', e); } }
    };
    const gone = () => !body.isConnected || $('#dlg').hidden;
    const tick = () => {
      if (gone()) return;
      if (scn && !busy) { try { scn.draw(g, ((performance.now() - t0) / 1000) % snd.secs); } catch (e) { console.warn('video: preview', e); scn = null; } }
      requestAnimationFrame(tick);
    };
    mark(); blank(); requestAnimationFrame(tick); setTimeout(load, 30);
    const show = () => {
      if (!sup) { st.textContent = T('loading'); st.className = 'romst'; return; }
      for (const o of fmt.options) o.disabled = !sup[o.value] && !(sup.realtime && sup.realtime.includes(o.value));
      if (fmt.selectedOptions[0] && fmt.selectedOptions[0].disabled) { const ok = [...fmt.options].find(o => !o.disabled); if (ok) fmt.value = ok.value; }
      const C = CS.compile(this.P, this.P.songs[+song.value]), secs = CS.wav.span(C) / CS.FPS;
      const live = !sup[fmt.value];
      st.className = 'romst' + (!sup.mp4 && !sup.webm && !sup.realtime ? ' bad' : '');
      st.textContent = !sup.mp4 && !sup.webm && !sup.realtime ? T('vidNone') : T('vidInfo', { t: Math.floor(secs / 60) + ':' + String(Math.floor(secs % 60)).padStart(2, '0'), a: fmt.value === 'mp4' && !live ? (sup.mp4Audio === 'aac' ? 'AAC' : 'Opus') : 'Opus' }) + (live ? '　' + T('vidLive') : '');
    };
    CS.video.support().then(s => { sup = s; show(); });
    for (const x of [fmt, size, fps]) x.onchange = show; song.onchange = () => { show(); load(); }; show();
    const C = this.dialog(T('exportVideo'), body, [[T('cancel'), () => { if (busy) { stop = true; return false; } }], [T('exportVideo'), () => {
      if (busy || !sup) return false;
      const o = { fmt: fmt.value, h: +size.value, fps: +fps.value, style };
      localStorage.setItem('chipstudio-video', JSON.stringify({ fmt: o.fmt, h: size.value, fps: fps.value, style }));
      const live = !sup[o.fmt]; if (live && !sup.realtime) return false;
      busy = true; stop = false; bar.hidden = false; fill.style.width = '0%'; body.classList.add('busy');
      for (const x of [song, fmt, size, fps]) x.disabled = true; goBtn.disabled = true;
      const W8 = { sound: [0, 0.25], video: [0.25, 0.95], mux: [0.95, 1] };
      Object.assign(o, { stage: this.S.stage, chipColor: c => this.chipColor(c), ui: UI, mono: MONO, stop: () => stop, mime: sup.realtime,
        onp: (ph, p) => { const w = W8[ph]; fill.style.width = ((w[0] + (w[1] - w[0]) * p) * 100).toFixed(1) + '%'; st.className = 'romst'; st.textContent = T('vidPh')[ph] + '　' + Math.round(p * 100) + '%'; } });
      const s = this.P.songs[+song.value];
      (live ? CS.video.record(this.P, s, o) : CS.video.make(this.P, s, o)).then(r => {
        self.download(self.safeName(CS.songTitle(s)) + '.' + r.ext, r.parts, r.mime); let n = 0; for (const x of r.parts) n += x.size || x.length || 0;
        self.toast(T('exported') + ' (' + (n / 1048576).toFixed(1) + ' MB)', 3000); $('#dlg').hidden = true;
      }).catch(e => {
        if (String(e && e.message) === 'cancel') { $('#dlg').hidden = true; return; }
        st.className = 'romst bad'; st.textContent = String(e && e.message) === 'VIDEO:codec' ? T('vidNone') : T('vidErr') + ' ' + (e && e.message || e);
      }).finally(() => { busy = false; bar.hidden = true; body.classList.remove('busy'); for (const x of [song, fmt, size, fps]) x.disabled = false; goBtn.disabled = false; });
      return false;
    }, true]]);
    C.classList.add('wide', 'viddlg');
    const goBtn = C.querySelector('.btns .go');
    const D = $('#dlg'), oc = D.onclick; D.onclick = e => { if (busy) return; if (oc) oc(e); };
  }
  vgmExport() {
    try { const v = CS.vgm.render(this.P, this.song()), om = CS.vgm.omits ? CS.vgm.omits(this.P) : []; this.download(this.safeName(CS.songTitle(this.song())) + '.vgm', v, 'audio/x-vgm'); this.toast(om.length ? T('vgmOmit', { c: om.map(c => T('chipName')[c] || c).join('・') }) : T('exported'), om.length ? 5000 : 2200); }
    catch (e) { this.notice(String(e.message || e)); }
  }
  /* a new project: the hardware it is made for is picked here and stays (its channels, its instruments, its files) */
  newDialog() {
    const body = h('div', 'hwpick'); let pick = CS.hwOf(this.P);
    const tick = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    // a stack's units: how many of each hardware (0 … CS.MAX_COPY); this project's own when it is a stack
    const cnt = {}; for (const k of CS.HW_LIST) cnt[k] = 0; for (const u of CS.unitsOf(this.P) || [{ hw: 'fc' }, { hw: 'gb' }]) cnt[u.hw]++;
    const stackUnits = () => { const U = []; for (const k of CS.HW_LIST) for (let i = 1; i <= cnt[k]; i++) U.push({ hw: k, copy: i, chips: CS.unitChips(k) }); return U; };
    const isBase = (k, c) => (CS.HW[k].base || [CS.HW[k].chips[0]]).includes(c.chip) && !(c.chip === 'YM2612' && c.kind === 'dpcm');   // the DAC takes FM6's place
    const baseN = k => CS.CH.filter(c => c.hw === k && isBase(k, c)).length;
    let multiNum = null;
    const cards = CS.HW_PICK.map(k => {
      const H = CS.HW[k], multi = !!H.multi, base = multi ? null : H.chips[0], b = h('button', 'hwc' + (k === pick ? ' on' : '') + (multi ? ' multi' : '')); b.type = 'button';
      const nBase = multi ? 0 : baseN(k), nExp = multi ? 0 : CS.CH.filter(c => c.hw === k && !isBase(k, c) && !CS.isDrumK(c.kind) && !(c.chip === 'YM2612' && c.kind === 'dpcm')).length;   // the most voices at once (the OPLL's drums take three of its nine)
      b.style.setProperty('--c', multi ? '#5ee0c0' : CHIP_COL[base]); b.title = T('hwDesc')[k];
      const art = h('div', 'hwa', CS.hwArt(k)); art.append(h('i', 'ok', tick));
      const st = H.stereo ? '<svg viewBox="0 0 24 24"><circle cx="7" cy="12" r="4"/><circle cx="17" cy="12" r="4"/></svg>STEREO' : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg>MONO';
      const num = h('div', 'hwn', multi ? '' : `<em>${nBase}</em><span>CH</span>` + (nExp ? `<small>+${nExp} EXP</small>` : '')); if (multi) multiNum = num;
      const tags = h('div', 'hwt', `<span class="cp">${multi ? 'STACK' : base === '2A03' ? '2A03' : (T('chipName')[base] || base)}</span><span class="st">${st}</span>`);
      const files = h('div', 'hwf'); for (const f of CS.HW_FILES[k] || []) files.append(h('span', '', f));
      b.append(art, h('div', 'hww', CS.hwWave(k, 240, 26)), h('div', 'hwi', '<b>' + T('hwName')[k] + '</b>'), num, tags, files);
      b.onclick = () => { pick = k; cards.forEach(x => x.classList.toggle('on', x === b)); stack.hidden = !multi; };
      b.ondblclick = () => { if (go() !== false) $('#dlg').hidden = true; };
      body.append(b); return b;
    });
    // the stack: each hardware's count, − and +
    const stack = h('div', 'stackp'); stack.hidden = pick !== 'multi';
    const head = h('p', 'sth', T('stackH')); stack.append(head); const row = h('div', 'str'); stack.append(row);
    const show = () => {
      let n = 0, any = 0; for (const k of CS.HW_LIST) { n += cnt[k] * baseN(k); any += cnt[k]; }
      multiNum.innerHTML = `<em>${n}</em><span>CH</span><small>${any} ${T('stackUnits')}</small>`;
      for (const k of CS.HW_LIST) { const e = row.querySelector(`[data-k="${k}"]`); e.querySelector('em').textContent = cnt[k]; e.classList.toggle('on', cnt[k] > 0); e.querySelector('.mn').disabled = !cnt[k] || any <= 1; e.querySelector('.pl').disabled = cnt[k] >= CS.MAX_COPY; }
    };
    for (const k of CS.HW_LIST) {
      const e = h('div', 'stu'); e.dataset.k = k; e.style.setProperty('--c', CHIP_COL[CS.HW[k].chips[0]]);
      const mn = h('button', 'mn', '−'), pl = h('button', 'pl', '+'); mn.type = pl.type = 'button';
      mn.onclick = () => { cnt[k]--; show(); }; pl.onclick = () => { cnt[k]++; show(); };
      e.append(h('i', 'ua', CS.hwArt(k)), h('b', '', T('hwName')[k]), mn, h('em', '', '0'), pl); row.append(e);
    }
    stack.append(h('p', 'stn', T('stackNote')));
    body.append(stack); show();
    body.append(h('p', 'hint', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>' + T('hwHint')));
    const go = () => { if (pick === 'multi' && !stackUnits().length) return false; this.load(pick === 'multi' ? CS.newProject('multi', stackUnits()) : CS.newProject(pick)); };
    this.dialog(T('newProj'), body, [[T('cancel')], [T('hwGo'), go, true]]).classList.add('hwdlg');
  }
  /* a stack: another unit (the hardware's first chip on; its instruments join the project's when it has none of
     their family). The same hardware a second time: its channels are named with a ². */
  unitDialog() {
    const P = this.P, U = CS.unitsOf(P), body = h('div', 'hwpick small');
    for (const k of CS.HW_LIST) {
      const have = U.filter(u => u.hw === k).length, base = CS.HW[k].chips[0], b = h('button', 'hwc'); b.type = 'button'; b.disabled = have >= CS.MAX_COPY;
      b.style.setProperty('--c', CHIP_COL[base]); b.title = T('hwDesc')[k];
      b.append(h('div', 'hwa', CS.hwArt(k)), h('div', 'hwi', '<b>' + T('hwName')[k] + (have ? '²' : '') + '</b>'), h('div', 'hwt', `<span class="cp">${T('chipName')[base] || base}</span>` + (have >= CS.MAX_COPY ? `<span class="st">${T('stackMax')}</span>` : '')));
      b.onclick = () => {
        let cp = 1; while (U.some(u => u.hw === k && u.copy === cp)) cp++;
        this.editProj(() => { P.units.push({ hw: k, copy: cp, chips: CS.unitChips(k) }); P.units = CS.normUnits(P.units); CS.mergeInsts(P, k); });
        $('#dlg').hidden = true; this.sendChips(); this.refreshAll(); this.toast(T('unitAdded', { n: T('hwName')[k] + (cp > 1 ? '²' : '') }));
      };
      body.append(b);
    }
    this.dialog(T('unitAdd'), body, [[T('cancel')]]).classList.add('hwdlg');
  }
  /* the demo songs: the hardware on the left, its songs on the right (CS.DEMOS). A song can be heard here before it is
     opened (the preview plays it through the worklet with its own hardware; the project comes back when it stops). */
  demoDialog() {
    const body = h('div', 'demopick'), side = h('div', 'dside'), main = h('div', 'dmain'); body.append(side, main);
    let hw = CS.hwOf(this.P), pick = null, rows = [];
    const made = d => d._p || (d._p = d.make());
    const bpm = s => { const g = s.groove && s.groove.length ? s.groove.reduce((a, b) => a + b, 0) / s.groove.length : s.t16 || 6; return Math.round(CS.FPS * 60 / (4 * g)); };
    const dur = s => { const t = Math.round(s.len / CS.FPS); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
    const sel = k => { pick = (CS.DEMOS[hw] || [])[k] || null; rows.forEach((r, j) => r.classList.toggle('on', j === k)); goBtn.disabled = !pick; };
    const hwBtns = CS.HW_PICK.map(k => {
      const n = (CS.DEMOS[k] || []).length, b = h('button', 'dhw' + (n ? '' : ' none')); b.type = 'button';
      b.style.setProperty('--c', CS.HW[k].multi ? '#5ee0c0' : CHIP_COL[CS.HW[k].chips[0]] || '#9aa');
      const tx = h('span', 'dht'); tx.append(h('b', '', T('hwName')[k]), h('small', '', n ? T('demoCount', { n }) : '—'));
      b.append(h('span', 'dha', CS.hwArt ? CS.hwArt(k) : ''), tx);
      b.onclick = () => show(k); side.append(b); return [k, b];
    });
    const show = k => {
      hw = k; for (const [kk, b] of hwBtns) b.classList.toggle('on', kk === k);
      main.innerHTML = ''; rows = []; pick = null;
      const list = CS.DEMOS[k] || [];
      if (!list.length) { main.append(h('p', 'dnone', T('demoNone'))); if (goBtn) goBtn.disabled = true; return; }
      list.forEach((d, i) => {
        const p = made(d), s = p.songs[0], row = h('div', 'drow'); row.tabIndex = 0;
        const pl = h('button', 'dplay'); pl.type = 'button'; pl.title = T('demoPlay');
        pl.onclick = e => { e.stopPropagation(); sel(i); if (this.demoPrev === d) this.demoStop(); else this.demoPlay(d, row); };
        const info = h('div', 'dinfo'), meta = [d.chip, T('demoGenre')[d.genre] || d.genre, d.key, bpm(s) + ' BPM', dur(s)].filter(Boolean).join(' · ');
        info.append(h('b', '', d.title), h('span', 'dmeta', meta));
        if (s.sections && s.sections.length) info.append(h('span', 'dsec', s.sections.map(x => x.name).join(' › ')));
        row.append(pl, info, h('i', 'dprog'));
        row.onclick = () => sel(i); row.ondblclick = () => { if (go() !== false) $('#dlg').hidden = true; };
        row.onkeydown = e => { if (e.key === 'Enter') row.ondblclick(); else if (e.key === ' ') { e.preventDefault(); pl.onclick(e); } };
        main.append(row); rows.push(row);
        if (this.demoPrev === d) { this.demoRow = row; row.classList.add('play'); }
      });
      sel(0);
    };
    const go = () => {
      if (!pick) return false;
      const cur = this.P, used = cur.songs.some(x => Object.values(x.tracks || {}).some(t => t.notes && t.notes.length));
      const open = () => { this.demoStop(); const p = CS.normalize(CS.clone(pick.make())); p.demo = pick.id; this.load(p); this.toast(T('demoOpened', { s: pick.title })); };
      if (!used || (cur.demo && !this.undoS.length)) { open(); return; }
      const d = pick; this.ask(T('openDemoW'), { title: T('openDemoT', { s: d.title }), ok: T('demoOpen'), alt: T('saveOpen'), kind: 'info' }).then(ok => { if (!ok || $('#dlg').hidden || pick !== d) return; if (ok === 'alt') this.saveFile(); $('#dlg').hidden = true; open(); });
      return false;
    };
    const C = this.dialog(T('demos'), body, [[T('close'), () => { this.demoStop(); }], [T('demoOpen'), go, true]]);
    C.classList.add('demo'); body.after(h('p', 'hint dhint', T('demoHint')));
    const goBtn = C.querySelector('.btns .go');
    const D = $('#dlg'), oc = D.onclick; D.onclick = e => { if (e.target === D) this.demoStop(); if (oc) oc(e); };
    show(CS.DEMOS[hw] && CS.DEMOS[hw].length ? hw : CS.HW_PICK.find(k => (CS.DEMOS[k] || []).length) || hw);
  }
  // a demo heard in the dialog: its hardware and song go to the worklet (the project's own come back in demoStop)
  demoPlay(d, row) {
    this.ensureAudio(); if (this.playing) this.stop(); if (this.demoPrev) this.demoStop(true);
    const p = d._p || (d._p = d.make()), s = p.songs[0], hw = CS.hwOf(p);
    this.audio.post({ type: 'project', proj: { hw, chips: p.chips, units: p.units, samples: p.samples, pcm: p.pcm, master: p.master } });
    this.audio.post({ type: 'stage', k: this.stageOf(p) }); this.audio.post({ type: 'mute', ids: [] });
    this.audio.last = null; const sid = this.sid = (this.sid | 0) + 1; this.audio.post({ type: 'play', sid, song: CS.compile(p, s), at: 0, pre: 0, beats: null, metro: false });
    this.demoPrev = d; this.demoRow = row; row.classList.add('play');
    const bar = row.querySelector('.dprog'), t0 = performance.now(), len = s.len, loop = s.loop;
    const step = () => {
      if (this.demoPrev !== d) { bar.style.width = '0'; return; }
      // the frame heard now: the worklet's, once it reports (else counted from the press)
      const a = this.audio.last; let f = a && a.sid === sid && a.playing && a.tick >= 0 ? a.tick : (performance.now() - t0) / 1000 * CS.FPS;
      if (f >= len && loop >= 0) f = loop + (f - loop) % (len - loop);
      bar.style.width = Math.min(100, 100 * f / len) + '%'; requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  demoStop(keep) {
    if (!this.demoPrev) return; this.demoPrev = null; if (this.demoRow) { this.demoRow.classList.remove('play'); this.demoRow = null; }
    this.sid = (this.sid | 0) + 1; this.audio.post({ type: 'stop', sid: this.sid });
    if (keep) return;
    this.audio.post({ type: 'project', proj: this.sndProj() }); this.audio.post({ type: 'stage', k: (this.S.stage = this.stageOf(this.P)) }); this.sendMute(); this.sendSong();
  }
  /* [12-16 こあ] the WAV's rate (44.1 / 48 / 96 kHz) and depth (16-bit dithered, 24-bit, 32-bit float), kept between visits */
  wavExport() {
    const body = h('div', 'form'), pref = (() => { try { return JSON.parse(localStorage.getItem('chipstudio-wav') || '{}'); } catch (e) { return {}; } })();
    const sel = (lab, opts, v) => { const r = h('label', 'fr'), s = h('select'); for (const [val, txt] of opts) { const o = h('option', '', txt); o.value = val; s.append(o); } s.value = v; r.append(h('span', '', lab), s); body.append(r); return s; };
    const sr = sel(T('wavRate'), [['44100', '44.1 kHz'], ['48000', '48 kHz'], ['96000', '96 kHz']], String(pref.sr || 44100));
    const bits = sel(T('wavBits'), [['16', '16 bit'], ['24', '24 bit'], ['32', '32 bit float']], String(pref.bits || 16));
    body.append(h('p', 'hint', T('wavHelp')));
    this.dialog(T('exportWav'), body, [[T('cancel')], [T('exportWav'), () => {
      const o = { sr: +sr.value, bits: +bits.value }; try { localStorage.setItem('chipstudio-wav', JSON.stringify(o)); } catch (e) {}
      this.toast(T('loading')); const name = this.safeName(this.song().name) + '.wav';
      this.wavJob(this.P, this.song(), { stage: this.S.stage, sr: o.sr, bits: o.bits }).then(w => { this.download(name, w, 'audio/wav'); this.toast(T('exported')); }, err => this.notice(String((err && err.message) || err)));
    }, true]]);
  }
  /* [12-18 こあ「マルチコア化」] the WAV export in helper threads (js/ui/wworker.js, CS.wav.part / mix): a stack's units shared
     out among them, a single machine on one; the page stays free and the bytes are the one-thread export's. Without
     workers (or when one fails): here, as before */
  wavJob(P, song, o) {
    const here = () => new Promise(res => setTimeout(() => res(CS.wav.render(P, song, o)), 30));
    if (typeof Worker !== 'function') return here();
    const proj = P, plan = CS.parPlan(proj, CS.isMulti(proj) ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1, CS.unitsOf(proj).length)) : 1);
    const me = [...document.scripts].map(x => x.src).find(u => /\/js\/ui\/app\.js/.test(u)) || location.href, V = window.CS_V || 1;
    // the page's own core scripts (their ?v=), without the songs and the sound presets
    const scripts = [...document.scripts].map(x => x.src).filter(u => /\/js\/core\/(?!demo|presets)[^/]+\.js|\/js\/io\/wav\.js/.test(u));
    const ws = [];
    const job = (own, i) => new Promise((res, rej) => {
      const w = new Worker(new URL('wworker.js?v=' + V, me).href); ws.push(w);
      w.onmessage = e => { const d = e.data; if (d.type === 'done') res(d.r); else if (d.type === 'err') rej(new Error(d.msg)); };
      w.onerror = e => rej(new Error((e && e.message) || 'worker'));
      w.postMessage({ scripts, proj, song, o, own, first: i === 0, cache: this.audio.kc || null });
    });
    return Promise.all(plan.filter((own, i) => own.length || i === 0).map(job)).then(res => { ws.forEach(w => w.terminate()); return CS.wav.mix(proj, song, o, res); },
      err => { ws.forEach(w => w.terminate()); console.warn('chipstudio wav workers', err); return here(); });
  }
  /* ---------- keys ---------- */
  keys() {
    // a sideways swipe (trackpad) that nothing here can scroll further is stopped, so that it never becomes the
    // browser's back / forward (the CSS overscroll-behavior does it in Chrome; this is for the others)
    document.addEventListener('wheel', e => {
      const dx = e.deltaX; if (!dx || Math.abs(dx) <= Math.abs(e.deltaY) || e.defaultPrevented) return;
      for (let el = e.target; el && el !== document.documentElement; el = el.parentElement) {
        if (el.scrollWidth > el.clientWidth + 1) { const st = getComputedStyle(el).overflowX; if ((st === 'auto' || st === 'scroll') && (dx < 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1)) return; }
      }
      e.preventDefault();
    }, { passive: false });
    document.addEventListener('keyup', e => { if (this.trk && this.trk.prevCode === e.code) { this.trk.prevCode = null; this.preview(null); } if (PCKEYS[e.code] != null) this.midi.noteOff(PCKEYS[e.code]); });
    window.addEventListener('blur', () => { if (this.midi) this.midi.allOff(); });
    document.addEventListener('keydown', e => {
      const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'select' || tag === 'textarea' || (this.keyGrab && !$('#dlg').hidden)) return;
      const S = this.S, mod = e.ctrlKey || e.metaKey;
      // the window in front (plugins, meters) closes first; with none open the key goes on (Ctrl+W: the browser's)
      if (window.StudioKeys.find(e) === 'winClose') { if (window.Plugs && window.Plugs.closeTop()) e.preventDefault(); return; }
      if (this.arr && this.arr.key(e)) return;
      if (S.view === 'tracker' && !this.recording && this.trk.key(e)) return;
      // while recording, the PC keyboard is a piano: Z row from C4, Q row from C5 (black keys on the row above each)
      if (this.recArmed && !mod && !e.altKey && PCKEYS[e.code] != null) { e.preventDefault(); if (!e.repeat) this.midi.noteOn(PCKEYS[e.code], S.vel); return; }
      const a = window.StudioKeys.find(e); if (!a) return;
      if (this.act(a, e) !== false) e.preventDefault();
    });
  }
  // what a key of the key map does (keys.js) in the roll and everywhere else (the arrangement does its own first);
  // false: nothing done, the key goes on to the browser
  act(a, e) {
    const S = this.S, sel = [...S.sel];
    if (a.startsWith('tool_')) { this.setTool('toolL', a.slice(5)); return; }
    switch (a) {
      case 'play': this.toggle(); return;
      case 'home': $('#btnHome').click(); return;
      case 'rec': this.recToggle(); return;
      case 'barPrev': case 'barNext': this.barStep(a === 'barNext' ? 1 : -1); return;
      case 'mute': if (S.view === 'roll' && sel.length && !this.roll.echo()) { this.muteNotes(sel); return; } this.toggleMS(a); return;
      case 'solo': this.toggleMS(a); return;
      case 'metro': this.setMetro(!S.metro); return;
      case 'cycle': this.cycToggle(); return;
      case 'autoRec': this.setAutoRec({ off: 'touch', touch: 'latch', latch: 'off' }[S.autoRec]); return;
      case 'follow': if (this.arr && this.arr.focused()) this.setFollow('a', !S.followA); else this.setFollow('r', !S.follow); return;   // (the side with the focus)
      case 'full': this.fullToggle(); return;
      case 'undo': this.undo(); return;
      case 'redo': this.redo(); return;
      case 'link': this.linkDup(); return;
      case 'unlink': this.unlink(); return;
      case 'selAll': S.sel = new Set(this.roll.notes()); this.onSel(); this.roll.dirty = true; return;
      case 'copy': case 'cut': {
        if (this.laneK() !== 'vel' && S.view === 'roll' && this.roll.autoSelOf().size) { this.autoCopy(this.roll.ae, this.roll.laneV(), a === 'cut'); return; }
        if (!sel.length) return false; this.clipLast = 'note'; const t0 = Math.min(...sel.map(n => n.t)); this.clip = sel.map(n => Object.assign(CS.clone(n), { t: n.t - t0 }));
        if (a === 'cut') { this.begin(); this.removeNotes(sel); this.commit(); this.panel.refresh(['note']); }
        return;
      }
      case 'paste': case 'pasteLink': {
        if (this.clipLast === 'auto' && S.view === 'roll' && this.laneAutoPaste()) return;
        if (!this.clip || this.roll.echo()) return false; const at = this.roll.snap(this.playing ? this.playAt : Math.max(this.S.pos, this.roll.sx));
        const kind = this.chan().kind, fit = kind === 'dpcm' || this.clip.every(n => CS.instFits(this.P.insts[n.i], kind)), ii = fit ? -1 : this.ensureInst();
        this.begin(); const add = this.clip.map(n => Object.assign(CS.clone(n), { t: n.t + at }, ii >= 0 && !CS.instFits(this.P.insts[n.i], kind) ? { i: ii } : {})); const tr = this.track(); tr.notes.push(...add); this.sortTrack(tr); S.sel = new Set(add); this.commit(); this.syncLen(); this.onSel(); return;
      }
      case 'dup': {
        if (!sel.length) return false; const t0 = Math.min(...sel.map(n => n.t)), t1 = Math.max(...sel.map(n => n.t + n.d)), w = this.roll.snap(t1 + this.grid(t1) - 1) - this.roll.snap(t0) || t1 - t0;
        this.begin(); const add = sel.map(n => Object.assign(CS.clone(n), { t: n.t + w })); const tr = this.track(); tr.notes.push(...add); this.sortTrack(tr); S.sel = new Set(add); this.commit(); this.syncLen(); this.onSel(); return;
      }
      case 'del':
        if (this.laneK() !== 'vel' && S.view === 'roll' && this.roll.autoSelOf().size) { this.roll.autoDelete(); return; }
        if (!sel.length) return false; this.begin(); this.removeNotes(sel); this.commit(); this.panel.refresh(['note']); return;
      case 'quant': this.quantize(); return;
      case 'desel': S.sel.clear(); this.onSel(); this.roll.dirty = true; $('#dlg').hidden = true; $('#menu').hidden = true; return;
      case 'up': case 'down': if (!sel.length) { this.chanStep(a === 'up' ? -1 : 1); return; }
      // falls through: the notes picked go up or down
      case 'upX': case 'downX':
        if (!sel.length) return false; this.transpose((a[0] === 'u' ? 1 : -1) * (a.endsWith('X') ? 12 : 1)); return;
      case 'left': case 'right': case 'leftX': case 'rightX': {
        if (!sel.length) return false; const g = a.endsWith('X') ? 1 : this.grid(Math.min(...sel.map(n => n.t))), k = a.startsWith('left') ? -g : g;
        if (Math.min(...sel.map(n => n.t)) + k < 0) return; this.editNotes(() => sel.forEach(n => { n.t += k; })); return;
      }
      case 'zoomXIn': return this.zoomBy('h', 1);
      case 'zoomXOut': return this.zoomBy('h', -1);
      case 'zoomYIn': return this.zoomBy('v', 1);
      case 'zoomYOut': return this.zoomBy('v', -1);
      case 'viewArr': this.arrFold(!S.arrOpen); return;
      case 'viewTrk': this.setView(S.view === 'tracker' ? 'roll' : 'tracker'); return;
      case 'autoView': this.autoToggle(); return;
      case 'viewSide': this.sideFold(); return;
      case 'meter': this.meter.toggle(); return;
      case 'viewMix': this.setView(S.view === 'mixer' ? this.editView || 'roll' : 'mixer'); return;
      case 'end': this.seekShow(this.song().len); return;
      case 'playSel': this.playSel(); return;
      case 'secPrev': case 'secNext': return this.secStep(a === 'secNext' ? 1 : -1);
      case 'secAdd': this.secAddHere(); return;
      case 'cycSel': return this.cycSel();
      case 'velUp': case 'velDown': return this.velStep(a === 'velUp' ? 1 : -1);
      case 'lenUp': case 'lenDown': return this.lenStep(a === 'lenUp' ? 1 : -1);
      case 'rename': return this.renameKey();
      case 'zoomFit': return this.zoomFit();
      case 'save': this.saveFile(); return;
      case 'open': this.openFile(); return;
      case 'keysDlg': this.keyDialog(); return;
      case 'ring': { const p = this.mouseAt || [innerWidth / 2, innerHeight / 2]; this.ring.show(p[0], p[1]); return; }
    }
    return false;
  }
  /* the keys' zoom (⌘/Ctrl + arrows): the box the pointer is over (else the one with the focus, else the editor
     below), moved along its zoom slider as a step of the wheel over it would */
  zoomBy(dir, s) {
    const S = this.S, box = this.zhere, A = this.arr, R = this.roll, K = this.trk;
    let z = null;
    const pick = b => b && (b.classList.contains('ovw') ? (S.arrOpen && A && !A.mini ? A.zoom : null) : b.classList.contains('trkw') ? (S.view === 'tracker' ? K.zoom : null) : (b.classList.contains('rollw') || b.classList.contains('lanew')) && S.view === 'roll' ? R.zoom : null);
    z = pick(box) || (document.activeElement && document.activeElement.id === 'ov' ? pick($('.ovw')) : null) || (S.view === 'tracker' ? K.zoom : S.view === 'roll' ? R.zoom : S.arrOpen ? A.zoom : null);
    const ax = z && z[dir]; if (!ax) return false;
    ax.put(ax.pos() + s * 0.06); R.dirty = true;
  }
  /* ---------- the key map's dialog ---------- */
  /* [12-17 こあ「左側でカテゴリを選んで、右側で設定みたいなリッチなUIに」] two panes: the groups on the left (with
     their icons and counts; all, and the ones changed), the actions on the right as rows with their keys as key caps.
     Click a key's box and press the new key (Backspace: none, Esc: cancel); a key another action had moves here (a
     word says from where). A changed row shows its default and a button to go back to it. The search finds actions by
     name and by key. */
  keyDialog() {
    const K = window.StudioKeys, nm = a => T(a.startsWith('tool_') ? a : 'k_' + a), hint = a => { const k = a.startsWith('tool_') ? a + 'H' : 'kh_' + a, t = T(k); return t !== k ? t : ''; };
    const st = this.keyUI || (this.keyUI = { g: 'all', q: '' });
    const root = h('div', 'kyd'), top = h('div', 'kyt'), qw = h('label', 'kyqw', KEY_ICON.find), q = h('input', 'kyq');
    q.type = 'search'; q.placeholder = T('keysFind'); q.value = st.q; q.spellcheck = false; qw.append(q);
    const cnt = h('span', 'kycn'); top.append(qw, cnt);
    const main = h('div', 'kym'), side = h('div', 'kys'), list = h('div', 'kyl'); main.append(side, list); root.append(top, main);
    // a combo as key caps (⌘ ⇧ Z), each its own
    const caps = c => {
      const f = document.createDocumentFragment(), p = c.split('+'), code = p.pop();
      for (const m of p) f.append(h('kbd', 'mod', m === 'Mod' ? (K.MAC ? '⌘' : 'Ctrl') : m === 'Alt' ? (K.MAC ? '⌥' : 'Alt') : K.MAC ? '⇧' : 'Shift'));
      f.append(h('kbd', '', K.label(code))); return f;
    };
    const capsTxt = c => [...caps(c).childNodes].map(x => x.textContent).join(' ');
    const match = a => { const w = st.q.trim().toLowerCase(); if (!w) return true; return (nm(a) + ' ' + hint(a) + ' ' + K.keysOf(a).map(c => K.label(c) + ' ' + capsTxt(c)).join(' ')).toLowerCase().includes(w); };
    const inG = (a, g) => g === 'all' ? true : g === 'chg' ? K.changed(a) : K.GROUP[a] === g;
    const drawSide = () => {
      side.innerHTML = '';
      for (const g of ['all', ...K.GROUPS, 'chg']) {
        const n = K.ACTIONS.filter(a => inG(a, g) && match(a)).length, b = h('button', 'kyc' + (st.g === g ? ' on' : '') + (n ? '' : ' none'));
        b.innerHTML = KEY_ICON[g] + '<span>' + T(g === 'all' ? 'keysAll' : g === 'chg' ? 'keysChg' : 'kg_' + g) + '</span><em>' + n + '</em>'; b.dataset.g = g;
        if (g === 'chg') side.append(h('i', 'kysep'));
        b.onclick = () => { st.g = g; draw(); }; side.append(b);
      }
    };
    const row = a => {
      const ks = K.keysOf(a), chg = K.changed(a), r = h('div', 'kyr' + (chg ? ' chg' : '')), tx = h('div', 'kyn'), ht = hint(a);
      tx.append(h('b', '', nm(a))); if (chg) { const d = K.defOf(a); tx.append(h('small', 'kydf', T('keyDef') + ' ' + (d.length ? d.map(c => K.label(c)).join(' / ') : '—'))); } else if (ht) tx.append(h('small', '', ht));
      r.append(tx);
      for (let i = 0; i < 2; i++) {
        const b = h('button', 'kys1' + (ks[i] ? '' : ' none')); if (ks[i]) b.append(caps(ks[i])); else b.innerHTML = KEY_ICON.plus; b.title = T('keysH');
        b.onclick = () => grab(b, a, i); r.append(b);
      }
      const x = h('button', 'kyx', KEY_ICON.back); x.title = T('keyDefB'); x.disabled = !chg; x.onclick = () => { K.set(a, K.defOf(a)); draw(); this.toolUI(true); }; r.append(x);
      return r;
    };
    const drawList = () => {
      const keep = list.scrollTop; list.innerHTML = '';
      const A = K.ACTIONS.filter(a => inG(a, st.g) && match(a)); cnt.textContent = T('keysN', { n: A.length });
      if (!A.length) { list.append(h('div', 'kye', T(st.g === 'chg' && !st.q ? 'keysNoChg' : 'presetNone'))); return; }
      // one group: its title large with its icon; several: a heading before each
      const gs = K.GROUPS.filter(g => A.some(a => K.GROUP[a] === g));
      for (const g of gs) {
        const hd = h('div', 'kyh' + (st.g === g ? ' one' : '')); hd.dataset.g = g; hd.innerHTML = KEY_ICON[g] + '<span>' + T('kg_' + g) + '</span>'; list.append(hd);
        for (const a of A) if (K.GROUP[a] === g) list.append(row(a));
      }
      list.scrollTop = keep;
    };
    const draw = () => { drawSide(); drawList(); };
    q.oninput = () => { st.q = q.value; if (!K.ACTIONS.some(a => inG(a, st.g) && match(a))) st.g = 'all'; list.scrollTop = 0; draw(); };   // (nothing in the group picked: all the groups)
    q.onkeydown = e => { if (e.key === 'Escape' && q.value) { e.preventDefault(); e.stopPropagation(); q.value = ''; q.oninput(); } };
    const grab = (b, a, i) => {
      list.querySelectorAll('.kys1.wait').forEach(x => x.classList.remove('wait'));
      b.classList.add('wait'); b.textContent = T('keyPress'); this.keyGrab = true;
      const on = e => {
        if ($('#dlg').hidden || !b.isConnected) { done(); return; }   // (the dialog closed while waiting)
        e.preventDefault(); e.stopPropagation();
        if (e.key === 'Escape') { done(); draw(); return; }
        const L = K.keysOf(a);
        if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && L[i]) { L.splice(i, 1); K.set(a, L); done(); draw(); this.toolUI(true); return; }
        const c = K.combo(e); if (!c) return;
        const was = K.owner(c); L[i] = c; K.set(a, L.filter((x, j) => x && (j === i || x !== c)));
        done(); draw(); this.toolUI(true); if (was && was !== a) this.toast(T('keyMoved', { k: K.label(c), a: nm(was) }), 2600);
      };
      const done = () => { removeEventListener('keydown', on, true); this.keyGrab = false; };
      addEventListener('keydown', on, true);
    };
    draw();
    this.dialog(T('keysSet'), root, [[T('keysReset'), () => { this.ask(T('keysResetQ'), { ok: T('keysReset') }).then(ok => { if (!ok || $('#dlg').hidden) return; K.reset(); draw(); this.toolUI(true); }); return false; }], [T('close'), () => { this.keyGrab = false; this.toolUI(true); }, true]]);
    const C = $('#dlg').querySelector('.card'); C.classList.add('keydlg'); const hq = h('i', 'hq', '?'); hq.title = T('keysH'); C.querySelector('h3').append(hq);
  }
}
App.FZ = [0.86, 0.93, 1, 1.08, 1.16];
// the key dialog's icons (24 × 24, drawn with the page's stroke): its groups, and the search / add / back marks
const KEY_ICON = {
  all: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>',
  trans: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/></svg>',
  mark: '<svg viewBox="0 0 24 24"><path d="M5 21V4"/><path d="M5 4h12l-3 4 3 4H5"/></svg>',
  track: '<svg viewBox="0 0 24 24"><path d="M6 4v16M12 4v16M18 4v16"/><path d="M4 14h4M10 8h4M16 16h4"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M13.5 7l3 3"/></svg>',
  move: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>',
  view: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  tool: '<svg viewBox="0 0 24 24"><path d="M5 3l5.5 15 2.2-6.3L19 9.5z"/><path d="M13 13l6 6"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg>',
  chg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>',
  find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M4 5v5h5"/><path d="M4.5 10A8 8 0 1 1 6 17"/></svg>'
};
// what learning can pick: the sound panel's knobs, a channel's fader and panner (the bus faders: with the bus rows)
App.LEARN_LK = '[data-lk="vol"],[data-lk="pan"],[data-lk="bus"]';
App.LEARN_PICK = '#side [data-pk],.pw [data-mk],.mxfs,.peqscr canvas,.peqnav button,' + App.LEARN_LK;   // (the master's inserts: their knobs, the slots that open them, the EQ's band picking)
const PCKEYS = {};
['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma'].forEach((c, k) => { PCKEYS[c] = 60 + k; });
['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI'].forEach((c, k) => { PCKEYS[c] = 72 + k; });
// (CS_BOOT, index.html: scripts that failed to load are fetched again first; an error while starting shows a card)
const boot = () => { window.studio = new App(); if (window.Plugs) window.Plugs.init(window.studio); };
window.addEventListener('DOMContentLoaded', () => { if (window.CS_BOOT) window.CS_BOOT(boot); else boot(); });
})();
