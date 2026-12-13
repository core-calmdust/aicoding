/* CHIP STUDIO — the DPCM samples (shown in the side panel while the DPCM channel is picked): the list with the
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
};
const rateLabel = k => k + ' · ' + (CS.dmc.RATES[k] / 1000).toFixed(1) + ' kHz';

class Samples {
  constructor(app, el) { this.app = app; this.el = el; this.sel = 0; }
  proj() { return this.app.proj(); }
  render() {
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
  audition(k) {
    const A = this.app; if (A.chan().kind !== 'dpcm') return; A.preview(k, true); const sm = this.proj().samples[k];
    clearTimeout(this.auT); this.auT = setTimeout(() => A.preview(null), Math.min(4000, (sm.data || []).length * 8 / CS.dmc.RATES[sm.rate != null ? sm.rate : 15] * 1000 + 60));
  }
  // notes play samples by number: removing or moving one renumbers the DPCM notes of every song
  renumber(map) { for (const s of this.proj().songs) { const tr = s.tracks.DPCM; if (!tr) continue; tr.notes = tr.notes.filter(n => map(n.p) != null); for (const n of tr.notes) n.p = map(n.p); } }
  remove() {
    const P = this.proj(), k = this.sel; if (!P.samples[k]) return;
    const used = P.songs.some(s => (s.tracks.DPCM || { notes: [] }).notes.some(n => n.p === k)); if (used && !confirm(T('smpDelUsed'))) return;
    this.edit(() => { P.samples.splice(k, 1); this.renumber(p => (p === k ? null : p > k ? p - 1 : p)); this.sel = Math.max(0, k - 1); });
  }
  move(dir) {
    const P = this.proj(), a = this.sel, b = a + dir; if (b < 0 || b >= P.samples.length) return;
    this.edit(() => { const t = P.samples[a]; P.samples[a] = P.samples[b]; P.samples[b] = t; this.renumber(p => (p === a ? b : p === b ? a : p)); this.sel = b; });
  }
  /* ---------- import ---------- */
  pickFile() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.wav,.mp3,.ogg,.flac,.aif,.aiff';
    i.onchange = () => { const f = i.files[0]; if (!f) return; f.arrayBuffer().then(buf => this.decode(buf)).then(au => this.importDialog(au, f.name)).catch(e => { alert(T('smpBad') + '\n' + (e && e.message || e)); }); };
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
