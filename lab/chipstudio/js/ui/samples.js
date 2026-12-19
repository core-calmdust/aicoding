/* BIT8YTE — the DPCM samples (shown in the side panel while the DPCM channel is picked): the list with the
   memory they take ($C000-$FFFF, 16 KB), each sample's name / rate / loop / start level and its waveform, and the
   import of recorded sound (WAV, MP3 … whatever the browser decodes) through CS.dmc, trimmed and levelled by ear. */
(function () {
'use strict';
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const ICON = {
  add: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  del: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  dn: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>',
  kit: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="14" rx="8" ry="3.2"/><path d="M4 14v3.5c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V14M8 4l3 7M16 4l-3 7"/></svg>',
};
const rateLabel = k => k + ' · ' + (CS.dmc.RATES[k] / 1000).toFixed(1) + ' kHz';

class Samples {
  constructor(app, el) { this.app = app; this.el = el; this.sel = 0; }
  proj() { return this.app.proj(); }
  pcm() { return CS.isPcmCh(this.app.chan()) || this.sfc(); }
  sfc() { const c = this.app.chan(); return !!c && (c.kind === 'brr' || c.kind === 'paula' || c.kind === 'vag'); }   // (the S-DSP, Paula, the SPU: their instruments play the library, the panel opened from them)
  amg() { const c = this.app.chan(); return !!c && c.kind === 'paula'; }
  spu() { const c = this.app.chan(); return !!c && c.kind === 'vag'; }
  adpcm() { const c = this.app.chan(); return !!(c && c.pcm); }   // (the OPN family's ADPCM: 4-bit, each note its level)
  // [12-19] the library shown: the PCM one for the sample players (the S-DSP, Paula and the SPU are not PCM channels to
  // CS.smpOf, which gave them the DPCM list: the 試聴, ↑ ↓ and delete of their library found nothing or the wrong sample)
  list() { const P = this.proj(); return this.pcm() ? (P.pcm || (P.pcm = [])) : CS.smpOf(P, this.app.chan()); }
  render() {
    if (this.pcm()) return this.renderPcm();
    const B = this.el, P = this.proj(), S = P.samples || (P.samples = []); B.innerHTML = '';
    if (this.sel >= S.length) this.sel = Math.max(0, S.length - 1);
    const hd = h('div', 'bh'); hd.append(h('b', '', T('samples')));
    const q = h('i', 'hq', '?'); q.title = T('samplesH'); hd.append(q);
    const ib = (ico, title, fn, dis) => { const b = h('button', 'ib', ICON[ico]); b.title = title; b.onclick = fn; b.disabled = !!dis; return b; };
    hd.append(h('span', 'sp'), ib('add', T('smpImport'), () => this.pickFile()), ib('up', T('smpUp'), () => this.move(-1), this.sel <= 0), ib('dn', T('smpDn'), () => this.move(1), this.sel >= S.length - 1), ib('del', T('smpDel'), () => this.remove(), !S.length));
    B.append(hd);
    // the memory: what fits at $C000 and what does not
    const L = CS.dmcLayout(S), used = L.used, over = L.map.filter(m => !m).length;
    const mem = h('div', 'smem'); const bar = h('i'); bar.style.width = Math.min(100, used / 163.84) + '%'; mem.append(bar);
    const mt = h('em', 'smt', (used / 1024).toFixed(1) + ' / 16 KB' + (over ? ' · ' + T('smpOver', { n: over }) : '')); if (over) mt.classList.add('warn');
    B.append(mem, mt);
    if (!S.length) { B.append(h('p', 'hint', T('smpNone'))); return; }
    const ul = h('div', 'slist');
    S.forEach((sm, k) => {
      const r = h('div', 'srow' + (k === this.sel ? ' on' : '') + (L.map[k] ? '' : ' over'));
      r.append(h('code', '', k.toString(16).toUpperCase().padStart(2, '0')), h('span', 'nm', ''), h('em', '', (sm.data || []).length + 'B · ' + (sm.rate != null ? sm.rate : 15)));
      r.children[1].textContent = sm.name || ('sample' + k);
      r.onclick = () => { this.sel = k; this.render(); };
      r.ondblclick = () => this.audition(k);
      ul.append(r);
    });
    B.append(ul);
    const sm = S[this.sel]; if (!sm) return;
    const ed = h('div', 'sed');
    const row = (lab, el) => { const w = h('label', 'nf'); w.append(h('span', '', lab), el); ed.append(w); return el; };
    const nm = h('input'); nm.value = sm.name || ''; nm.maxLength = 24; nm.onchange = () => this.edit(() => { sm.name = nm.value.trim() || sm.name; });
    row(T('name'), nm);
    const rs = h('select'); for (let k = 0; k < 16; k++) { const o = h('option', '', rateLabel(k)); o.value = k; rs.append(o); } rs.value = sm.rate != null ? sm.rate : 15;
    rs.onchange = () => this.edit(() => { sm.rate = +rs.value; });
    row(T('smpRate'), rs).title = T('smpRateH');
    const dz = h('input'); dz.type = 'number'; dz.min = -1; dz.max = 127; dz.value = sm.dac != null ? sm.dac : -1; dz.onchange = () => this.edit(() => { const v = Math.round(+dz.value); if (v >= 0) sm.dac = Math.min(127, v); else delete sm.dac; });
    row(T('fxDz'), dz).title = T('fxDzH');
    const lp = h('label', 'ck'); const li = h('input'); li.type = 'checkbox'; li.checked = !!sm.loop; lp.append(li, h('span', '', T('smpLoop'))); li.onchange = () => this.edit(() => { sm.loop = li.checked; });
    ed.append(lp);
    const cv = h('canvas', 'swave'); ed.append(cv);
    const pb = h('button', 'tb', ICON.play + '<span>' + T('smpPlay') + '</span>'); pb.onclick = () => this.audition(this.sel);
    const dur = h('em', 'note', ((sm.data || []).length * 8 / CS.dmc.RATES[sm.rate != null ? sm.rate : 15] * 1000).toFixed(0) + ' ms');
    const acts = h('div', 'nacts'); acts.append(pb, dur); ed.append(acts);
    B.append(ed);
    requestAnimationFrame(() => this.wave(cv, CS.dmc.decode(sm.data || [], sm.dac != null ? sm.dac : 64)));
  }
  wave(cv, d, a, b) {
    const W = cv.clientWidth || 260, H = cv.clientHeight || 64, dpr = devicePixelRatio || 1; cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0b0f15'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, H / 2, W, 1);
    if (!d || !d.length) return;
    g.strokeStyle = '#4fd6ff'; g.lineWidth = 1; g.beginPath();
    for (let x = 0; x < W; x++) {
      const i0 = Math.floor(x * d.length / W), i1 = Math.max(i0 + 1, Math.floor((x + 1) * d.length / W)); let lo = 127, hi = 0;
      for (let i = i0; i < i1 && i < d.length; i++) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); }
      const y0 = H - 2 - hi / 127 * (H - 4), y1 = H - 2 - lo / 127 * (H - 4); g.moveTo(x + .5, y0); g.lineTo(x + .5, y1 + 1);
    }
    g.stroke();
    if (a != null) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, a * W, H); g.fillRect(b * W, 0, W - b * W, H); g.fillStyle = '#5ee0c0'; g.fillRect(a * W, 0, 1.5, H); g.fillRect(b * W - 1.5, 0, 1.5, H); }
  }
  edit(fn) { this.app.editProj(fn, 'all'); this.app.sendChips(); this.render(); }
  // the sample on the DPCM channel, as a note would play it
  audition(k, note) {
    const A = this.app, at = r => (note != null ? note : Math.round(r));   // (note: the sampler's keys play it at a pitch)
    if (this.amg()) {   // Paula: the sample at its root, through the chip
      const e = this.list()[k], Pk = e && CS.paulaOf(e); if (!Pk) return;
      const I = { kind: 'paula', name: e.name, layers: [CS.layer({ spc: Object.assign({}, CS.SPC_DEF, { smp: k, kit: 0 }), vol: CS.mac([15]) })] };
      A.audition(I, at(Pk.root), Math.min(4000, Pk.ls >= 0 ? 1200 : CS.pcmSecs(e) * 1000 + 60)); return;
    }
    if (this.spu()) {   // the SPU: the sample at its root, through the chip (no reverb)
      const e = this.list()[k], Vk = e && CS.vagOf(e); if (!Vk) return;
      const I = { kind: 'vag', name: e.name, layers: [CS.layer({ spc: Object.assign({}, CS.SPC_DEF, { smp: k, kit: 0, echo: 0 }), psx: Object.assign({}, CS.PSX_DEF, { rr: 8 }), vol: CS.mac([15]) })] };
      A.audition(I, at(Vk.root), Math.min(4000, Vk.loopB >= 0 ? 1200 : CS.pcmSecs(e) * 1000 + 60)); return;
    }
    if (this.sfc()) {   // the S-DSP: the sample at its root, through the chip (no echo)
      const e = this.list()[k], Bk = e && CS.brrOf(e); if (!Bk) return;
      const I = { kind: 'brr', name: e.name, layers: [CS.layer({ spc: Object.assign({}, CS.SPC_DEF, { smp: k, kit: 0, echo: 0, rel: 0 }), vol: CS.mac([15]) })] };
      A.audition(I, at(Bk.root), Math.min(4000, Bk.loopB >= 0 ? 1200 : CS.pcmSecs(e) * 1000 + 60)); return;
    }
    if (A.chan().kind !== 'dpcm') return; const sm = this.list()[k]; if (!sm) return; A.preview(k, true);
    const ms = this.pcm() ? CS.pcmSecs(sm) * 1000 : (sm.data || []).length * 8 / CS.dmc.RATES[sm.rate != null ? sm.rate : 15] * 1000;
    clearTimeout(this.auT); this.auT = setTimeout(() => A.preview(null), Math.min(this.pcm() ? 8000 : 4000, ms + 60));
  }
  // notes play samples by number: removing or moving one renumbers the DPCM notes of every song
  // (the 2A03's DPCM tracks for its samples; every PCM channel's, a stack's second unit's too, for the PCM library)
  tracksOf(s) { const pcm = this.pcm(); return Object.keys(s.tracks).filter(id => { const c = CS.chan(id); return c && c.kind === 'dpcm' && CS.isPcmCh(c) === pcm; }).map(id => s.tracks[id]); }
  renumber(map) {
    const P = this.proj();
    for (const s of P.songs) for (const tr of this.tracksOf(s)) { tr.notes = tr.notes.filter(n => map(n.p) != null); for (const n of tr.notes) n.p = map(n.p); }
    // the S-DSP's instruments name their sample (a kit: its first, the notes the rest)
    const sfc = P.insts.map(I => (I && (I.kind === 'brr' || I.kind === 'paula' || I.kind === 'vag') ? I : null)), base = CS.SFC_KIT_BASE;   // (Paula's and the SPU's kits start at the same note)
    for (const s of P.songs) for (const id in s.tracks) { const c = CS.chan(id); if (!c || (c.kind !== 'brr' && c.kind !== 'paula' && c.kind !== 'vag')) continue; const tr = s.tracks[id];
      tr.notes = tr.notes.filter(n => { const I = sfc[n.i], S = I && I.layers[0] && I.layers[0].spc; if (!S || !S.kit) return true; const m = map(S.smp + n.p - base); if (m == null) return false; n.p = m - (map(S.smp) != null ? map(S.smp) : S.smp) + base; return true; }); }
    for (const I of sfc) if (I) for (const L of I.layers) if (L.spc && !L.spc.noi) { const m = map(L.spc.smp); L.spc.smp = m != null ? m : Math.max(0, L.spc.smp - 1); }
  }
  remove() {
    const P = this.proj(), L = this.list(), k = this.sel; if (!L[k]) return;
    const used = P.songs.some(s => this.tracksOf(s).some(tr => tr.notes.some(n => n.p === k))) || (this.sfc() && (CS.sfcUsed(P).includes(k) || (CS.amigaUsed && CS.amigaUsed(P).includes(k)) || (CS.psxUsed && CS.psxUsed(P).includes(k)))); const go = () => this.edit(() => { L.splice(k, 1); this.renumber(p => (p === k ? null : p > k ? p - 1 : p)); this.sel = Math.max(0, k - 1); });
    if (!used) return go();
    const S0 = L[k]; this.app.ask(T('smpDelUsed'), { danger: true, ok: T('delOk') }).then(ok => { if (ok && this.list()[k] === S0) go(); });
  }
  move(dir) {
    const L = this.list(), a = this.sel, b = a + dir; if (b < 0 || b >= L.length) return;
    this.edit(() => { const t = L[a]; L[a] = L[b]; L[b] = t; this.renumber(p => (p === a ? b : p === b ? a : p)); this.sel = b; });
  }

  /* ---------- the PCM library (the MD's DAC and the other sample players): 16-bit sounds, each at its own rate ---------- */
  renderPcm() {
    const B = this.el, P = this.proj(), S = P.pcm || (P.pcm = []); B.innerHTML = '';
    if (this.sel >= S.length) this.sel = Math.max(0, S.length - 1);
    const hd = h('div', 'bh'); hd.append(h('b', '', T('pcmLib')));
    const sfc = this.sfc(), amg = this.amg(), spu = this.spu(), q = h('i', 'hq', '?'); q.title = T(spu ? 'psxLibH' : amg ? 'amgLibH' : sfc ? 'pcmLibSH' : this.adpcm() ? (this.app.chan().pcm === 'p' ? 'pcmLibXH' : 'pcmLibAH') : 'pcmLibH'); hd.append(q);
    const ib = (ico, title, fn, dis) => { const b = h('button', 'ib', ICON[ico]); b.title = title; b.onclick = fn; b.disabled = !!dis; return b; };
    hd.append(h('span', 'sp'), ib('kit', T('pcmKitAdd'), () => this.addKit()), ib('add', T('smpImport'), () => this.pickFile()), ib('up', T('smpUp'), () => this.move(-1), this.sel <= 0), ib('dn', T('smpDn'), () => this.move(1), this.sel >= S.length - 1), ib('del', T('smpDel'), () => this.remove(), !S.length));
    B.append(hd);
    B.append(...this.memBar());
    const usedS = spu ? new Set(CS.psxUsed(P)) : amg ? new Set(CS.amigaUsed(P)) : sfc ? new Set(CS.sfcUsed(P)) : null;
    if (!S.length) { B.append(h('p', 'hint', T('pcmNone'))); return; }
    const ul = h('div', 'slist');
    S.forEach((e, k) => {
      const r = h('div', 'srow' + (k === this.sel ? ' on' : '') + (usedS && !usedS.has(k) ? ' idle' : ''));
      const lp = e.loop != null && e.loop >= 0 ? ' ⟲' : '', inf = spu ? (CS.vagOf(e).bytes / 1024).toFixed(1) + 'K' + lp : amg ? (CS.paulaOf(e).bytes / 1024).toFixed(1) + 'K' + lp : sfc ? (CS.brrOf(e).bytes / 1024).toFixed(1) + 'K' + lp : (CS.pcmSecs(e) * 1000).toFixed(0) + 'ms';
      r.append(h('code', '', k.toString(16).toUpperCase().padStart(2, '0')), h('span', 'nm', ''), h('em', '', inf + ' · ' + ((e.sr || 22050) / 1000).toFixed(1) + 'k'));
      r.children[1].textContent = e.name || ('pcm' + k);
      r.onclick = () => { this.sel = k; this.render(); };
      r.ondblclick = () => this.audition(k);
      ul.append(r);
    });
    B.append(ul);
    const e = S[this.sel]; if (!e) return;
    const ed = h('div', 'sed');
    const row = (lab, el, tip) => { const w = h('label', 'nf'); w.append(h('span', '', lab), el); if (tip) w.title = tip; ed.append(w); return el; };
    const nm = h('input'); nm.value = e.name || ''; nm.maxLength = 24; nm.onchange = () => this.edit(() => { e.name = nm.value.trim() || e.name; });
    row(T('name'), nm);
    const R0 = spu ? CS.PCM_RATES.concat([44100]) : CS.PCM_RATES, rs = h('select'), rates = R0.includes(e.sr || 22050) ? R0 : R0.concat([e.sr]).sort((a, b) => a - b);   // (the SPU plays 44.1 kHz)
    for (const r of rates) { const o = h('option', '', (r / 1000).toFixed(r % 1000 ? 2 : 0) + ' kHz'); o.value = r; rs.append(o); } rs.value = e.sr || 22050;
    rs.onchange = () => this.edit(() => { e.sr = +rs.value; });
    const xk = !!(e.kit && CS.PCM_XKIT && CS.PCM_XKIT[e.kit]); rs.disabled = xk;   // (an instrument made for the S-DSP: its rate is its loop's)
    row(T('smpRate'), rs, T(xk ? 'pcmRateXH' : e.kit ? 'pcmRateKitH' : 'pcmRateH'));
    const gw = h('span', 'pair'), gn = h('input'), gl = h('b', 'gv', Math.round((e.g != null ? e.g : 1) * 100) + '%'); gn.type = 'range'; gn.min = 10; gn.max = 200; gn.value = Math.round((e.g != null ? e.g : 1) * 100);
    gn.oninput = () => { gl.textContent = gn.value + '%'; }; gn.onchange = () => this.edit(() => { const v = +gn.value / 100; if (v === 1) delete e.g; else e.g = v; });
    gw.append(gn, gl); row(T('smpGain'), gw, T(this.adpcm() ? 'pcmGainAH' : 'pcmGainH'));
    const lp = h('label', 'ck'); const li = h('input'); li.type = 'checkbox'; li.checked = e.loop != null && e.loop >= 0; lp.append(li, h('span', '', T('smpLoop'))); li.onchange = () => this.edit(() => { e.loop = li.checked ? 0 : -1; });
    ed.append(lp);
    if (sfc) {   // the S-DSP plays a sample at pitches: the note it sounds at its own rate, and where the loop starts
      const n0 = CS.pcmFloat(e).length, sr = e.sr || 22050;
      const rt = h('select'); for (let p = 24; p <= 108; p++) { const o = h('option', '', CS.noteName(p)); o.value = p; rt.append(o); }
      const root = e.root != null ? +e.root : 60; rt.value = Math.max(24, Math.min(108, Math.round(root)));
      const fine = h('input'); fine.type = 'number'; fine.min = -50; fine.max = 50; fine.step = 1; fine.value = Math.round((root - Math.round(root)) * 100); fine.className = 'num';
      const set = () => this.edit(() => { e.root = +rt.value + Math.max(-50, Math.min(50, +fine.value || 0)) / 100; });
      rt.onchange = set; fine.onchange = set;
      const pr = h('span', 'pair'); pr.append(rt, fine, h('small', '', T('cents'))); row(T('spcRoot'), pr, T('spcRootH'));
      if (li.checked) {
        const ls = h('input'); ls.type = 'number'; ls.min = 0; ls.max = Math.round(n0 / sr * 1000); ls.step = 1; ls.value = Math.round(e.loop / sr * 1000); ls.className = 'num';
        ls.onchange = () => this.edit(() => { e.loop = Math.max(0, Math.min(n0 - 16, Math.round(+ls.value / 1000 * sr))); });
        const lw = h('span', 'pair'); lw.append(ls, h('small', '', 'ms')); row(T('spcLoopAt'), lw, T('spcLoopAtH')); ls.disabled = xk;
      }
    }
    const cv = h('canvas', 'swave'); ed.append(cv);
    const pb = h('button', 'tb', ICON.play + '<span>' + T('smpPlay') + '</span>'); pb.onclick = () => this.audition(this.sel);
    const acts = h('div', 'nacts'); acts.append(pb, h('em', 'note', (CS.pcmSecs(e) * 1000).toFixed(0) + ' ms')); ed.append(acts);
    B.append(ed);
    requestAnimationFrame(() => { const x = CS.pcmFloat(e), g = e.g != null ? e.g : 1, d = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) d[i] = Math.max(0, Math.min(127, Math.round(64 + x[i] * g * 63))); this.wave(cv, d); });
  }
  // the memory the library takes: the chip's sound RAM (its bar and its numbers), else the PCM's size and length
  memBar() {
    const P = this.proj(), S = this.list(), sfc = this.sfc(), amg = this.amg(), spu = this.spu();
    if (amg) {   // the chip RAM: the samples the song's instruments use (the A500's 512 KB)
      const n = CS.amigaRam(P), mem = h('div', 'smem'); const bar = h('i'); bar.style.width = Math.min(100, n / CS.AMIGA_CHIP * 100) + '%'; mem.append(bar);
      const mt = h('em', 'smt', T('amgRam', { kb: (n / 1024).toFixed(1) })); mt.title = T('amgRamH'); if (n > CS.AMIGA_CHIP) { mt.classList.add('warn'); mem.classList.add('warn'); }
      return [mem, mt];
    } else if (spu) {   // the sound RAM: the samples the song's notes use (their copies for high notes too), the reverb's work area (512 KB)
      const R = CS.psxRam(P, this.app.song()), mem = h('div', 'smem'); const bar = h('i'); bar.style.width = Math.min(100, R.all / CS.SPU_RAM * 100) + '%'; mem.append(bar);
      const mt = h('em', 'smt', T('psxRam', { kb: (R.all / 1024).toFixed(1), smp: (R.smp / 1024).toFixed(1), rev: (R.rev / 1024).toFixed(0) })); mt.title = T('psxRamH'); if (R.all > CS.SPU_RAM) { mt.classList.add('warn'); mem.classList.add('warn'); }
      return [mem, mt];
    } else if (sfc) {   // the sound RAM: the samples the song's instruments use, the echo's delay, the program (64 KB)
      const R = CS.sfcRam(P, this.app.song()), mem = h('div', 'smem'); const bar = h('i'); bar.style.width = Math.min(100, R.all / CS.SPC_RAM * 100) + '%'; mem.append(bar);
      const mt = h('em', 'smt', T('spcRam', { kb: (R.all / 1024).toFixed(1), smp: (R.smp / 1024).toFixed(1), echo: (R.echo / 1024).toFixed(0) })); mt.title = T('spcRamH'); if (R.all > CS.SPC_RAM) { mt.classList.add('warn'); mem.classList.add('warn'); }
      return [mem, mt];
    } else { let bytes = 0, secs = 0; for (const e of S) { const n = CS.pcmFloat(e).length; bytes += n; secs += n / (e.sr || 22050); }
      return [h('em', 'smt', T('pcmMem', { kb: (bytes / 1024).toFixed(1), s: secs.toFixed(1) }))]; }
  }
  // the built-in kit (the sounds it does not have yet) at the end of the library
  addKit() {
    const P = this.proj(), have = new Set((P.pcm || []).filter(e => e.kit).map(e => e.kit)), add = (this.spu() ? CS.pcmFor('ps1') : this.amg() ? CS.pcmFor('amiga') : this.sfc() ? CS.pcmFor('sfc') : CS.pcmKit()).filter(e => !have.has(e.kit));
    if (!add.length) { this.app.toast(T('pcmKitHave')); return; }
    this.edit(() => { P.pcm = (P.pcm || []).concat(add); this.sel = P.pcm.length - add.length; });
    this.app.toast(T('pcmKitAdded', { n: add.length }));
  }
  importPcm(au, file) {
    const A = this.app, x = CS.dmc.mono(au), sr = au.sampleRate, secs = x.length / sr;
    const body = h('div', 'form sform');
    const row = (lab, el, tip) => { const r = h('label', 'fr'); const sp = h('span', '', lab); r.append(sp, el); if (tip) { const q = h('i', 'hq', '?'); q.title = tip; sp.append(q); } body.append(r); return el; };
    const nm = row(T('name'), h('input')); nm.value = file.replace(/\.[^.]+$/, '').slice(0, 24);
    const rs = row(T('smpRate'), h('select'), T('pcmImpRateH')); for (const r of this.spu() ? CS.PCM_RATES.concat([44100]) : CS.PCM_RATES) { const o = h('option', '', (r / 1000).toFixed(r % 1000 ? 2 : 0) + ' kHz'); o.value = r; rs.append(o); } rs.value = 22050;
    const gn = h('input'); gn.type = 'range'; gn.min = 10; gn.max = 200; gn.value = 100; const gl = h('b', 'gv', '100%'); const gw = h('span', 'pair'); gw.append(gn, gl); row(T('smpGain'), gw);
    const nz = h('label', 'ck'); const nzi = h('input'); nzi.type = 'checkbox'; nzi.checked = true; nz.append(nzi, h('span', '', T('smpNorm'))); body.append(nz);
    const cv = h('canvas', 'swave big'); body.append(cv);
    const tw = h('div', 'trim'); const ta = h('input'), tb = h('input'); for (const t of [ta, tb]) { t.type = 'range'; t.min = 0; t.max = 1000; } ta.value = 0; tb.value = 1000; tw.append(h('span', '', T('smpTrim')), ta, tb); body.append(tw);
    const info = h('p', 'hint'); body.append(info);
    const MAX = 8;   // seconds: a project keeps its sounds, so not whole songs
    const src = new Uint8Array(Math.min(4000, x.length)); for (let i = 0; i < src.length; i++) { const j = Math.floor(i * x.length / src.length); src[i] = Math.max(0, Math.min(127, 64 + x[j] * 63)); }
    let res = null;
    const run = () => {
      const a = Math.min(+ta.value, +tb.value - 5) / 1000, b = Math.max(+tb.value, +ta.value + 5) / 1000, to = +rs.value;
      gl.textContent = gn.value + '%';
      let y = x.subarray(Math.floor(a * x.length), Math.floor(b * x.length)); const cut = y.length / sr > MAX; if (cut) y = y.subarray(0, MAX * sr);
      y = CS.pcmResample(Float32Array.from(y), sr, to);
      let pk = 0; for (const v of y) pk = Math.max(pk, Math.abs(v)); const g = (nzi.checked && pk > 0 ? 0.97 / pk : 1) * +gn.value / 100;
      const o = new Float32Array(y.length); for (let i = 0; i < y.length; i++) o[i] = Math.max(-1, Math.min(1, y[i] * g));
      res = { x: o, sr: to };
      info.textContent = T('pcmInfo', { ms: (o.length / to * 1000).toFixed(0), kb: (o.length / 1024).toFixed(1) }) + (cut ? '　' + T('pcmCut', { s: MAX }) : '');
      this.wave(cv, src, a, b);
    };
    for (const e of [rs, gn, nzi, ta, tb]) e.oninput = e.onchange = () => { clearTimeout(this.runT); this.runT = setTimeout(run, 40); };
    const listen = () => {   // as the 8-bit DAC will put it out
      if (!res) return; const C = window.AudioContext || window.webkitAudioContext; const ctx = this.ctx || (this.ctx = new C()); ctx.resume && ctx.resume();
      const bf = ctx.createBuffer(1, res.x.length, Math.max(8000, res.sr)), ch = bf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.round(res.x[i] * 127) / 128;
      const s = ctx.createBufferSource(); s.buffer = bf; s.playbackRate.value = res.sr / bf.sampleRate; s.connect(ctx.destination); s.start();
    };
    this.app.dialog(T('smpImport'), body, [[T('cancel')], [T('smpPlay'), () => { listen(); return false; }], [T('smpAdd'), () => {
      if (!res || !res.x.length) return false; const P = this.proj();
      this.edit(() => { P.pcm = P.pcm || []; P.pcm.push({ name: nm.value.trim() || 'sample', sr: res.sr, d: CS.pcmEncode(res.x), loop: -1 }); this.sel = P.pcm.length - 1; });
      A.toast(T('smpAdded'));
    }, true]]);
    requestAnimationFrame(run);
  }
  /* ---------- import ---------- */
  pickFile() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.wav,.mp3,.ogg,.flac,.aif,.aiff';
    i.onchange = () => { const f = i.files[0]; if (!f) return; f.arrayBuffer().then(buf => this.decode(buf)).then(au => (this.pcm() ? this.importPcm(au, f.name) : this.importDialog(au, f.name))).catch(e => { this.app.notice(T('smpBad') + '\n' + (e && e.message || e)); }); };
    i.click();
  }
  decode(buf) {
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ctx = new C(1, 2, 44100);
    return new Promise((res, rej) => { const p = ctx.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
  }
  importDialog(au, file) {
    const A = this.app, x = CS.dmc.mono(au), sr = au.sampleRate, secs = x.length / sr;
    const body = h('div', 'form sform');
    const row = (lab, el, tip) => { const r = h('label', 'fr'); const sp = h('span', '', lab); r.append(sp, el); if (tip) { const q = h('i', 'hq', '?'); q.title = tip; sp.append(q); } body.append(r); return el; };
    const nm = row(T('name'), h('input')); nm.value = file.replace(/\.[^.]+$/, '').slice(0, 24);
    const rs = row(T('smpRate'), h('select'), T('smpRateH')); for (let k = 0; k < 16; k++) { const o = h('option', '', rateLabel(k)); o.value = k; rs.append(o); } rs.value = 15;
    const gn = h('input'); gn.type = 'range'; gn.min = 10; gn.max = 200; gn.value = 100; const gl = h('b', 'gv', '100%'); const gw = h('span', 'pair'); gw.append(gn, gl); row(T('smpGain'), gw, T('smpGainH'));
    const nz = h('label', 'ck'); const nzi = h('input'); nzi.type = 'checkbox'; nzi.checked = true; nz.append(nzi, h('span', '', T('smpNorm'))); body.append(nz);
    const cv = h('canvas', 'swave big'); body.append(cv);
    const tw = h('div', 'trim'); const ta = h('input'), tb = h('input'); for (const t of [ta, tb]) { t.type = 'range'; t.min = 0; t.max = 1000; } ta.value = 0; tb.value = 1000; tw.append(h('span', '', T('smpTrim')), ta, tb); body.append(tw);
    const info = h('p', 'hint'); body.append(info);
    let res = null;
    const src = new Uint8Array(Math.min(4000, x.length)); for (let i = 0; i < src.length; i++) { const j = Math.floor(i * x.length / src.length); src[i] = Math.max(0, Math.min(127, 64 + x[j] * 63)); }
    const run = () => {
      const a = Math.min(+ta.value, +tb.value - 5) / 1000, b = Math.max(+tb.value, +ta.value + 5) / 1000;
      gl.textContent = gn.value + '%';
      res = CS.dmc.encode(x, sr, +rs.value, { start: a * secs, end: b * secs, gain: +gn.value / 100, normalize: nzi.checked });
      const ms = res.bits / CS.dmc.RATES[+rs.value] * 1000;
      info.textContent = T('smpInfo', { b: res.data.length, ms: ms.toFixed(0) }) + (res.cut ? '　' + T('smpCut') : '');
      this.wave(cv, src, a, b);
    };
    for (const e of [rs, gn, nzi, ta, tb]) e.oninput = e.onchange = () => { clearTimeout(this.runT); this.runT = setTimeout(run, 40); };
    const listen = () => {   // the encoded sound, as the counter would put it out
      if (!res) return; const d = CS.dmc.decode(res.data, res.dac), fs = CS.dmc.RATES[+rs.value];
      const C = window.AudioContext || window.webkitAudioContext; const ctx = this.ctx || (this.ctx = new C()); ctx.resume && ctx.resume();
      const bf = ctx.createBuffer(1, Math.min(d.length, res.bits), Math.max(8000, Math.round(fs)));
      const ch = bf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (d[i] - 64) / 128;
      const s = ctx.createBufferSource(); s.buffer = bf; s.playbackRate.value = fs / bf.sampleRate; s.connect(ctx.destination); s.start();
    };
    this.app.dialog(T('smpImport'), body, [[T('cancel')], [T('smpPlay'), () => { listen(); return false; }], [T('smpAdd'), () => {
      if (!res) return false; const P = this.proj();
      this.edit(() => { P.samples = P.samples || []; P.samples.push({ name: nm.value.trim() || 'sample', data: res.data, rate: +rs.value, loop: false, dac: res.dac }); this.sel = P.samples.length - 1; });
      A.toast(T('smpAdded'));
    }, true]]);
    requestAnimationFrame(run);
  }
}
window.StudioSamples = Samples;
})();
