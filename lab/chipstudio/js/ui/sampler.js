/* BIT8YTE — the SAMPLER: the PCM library of the sample players (the S-DSP, Paula, the SPU) in a plugin window
   ([12-19 こあ「サンプル編集画面はサンプラーみたいなプラグインのような見た目に、プラグインを出すのと同じように、サイズも変更
   できるように」]). Opened from an instrument's サンプル module; one window, raised again when open. Its corner sets its
   width and height (Plugs o.free), the size button its scale, as on every plugin.
   - left: the library (import, the built-in kit, ↑ ↓, delete; the chip's sound RAM; a search past 8 sounds; each row its
     number, name, size, loop mark, a lamp when the song uses it, ▶ on hover; a double-click plays it);
   - right: the sample's display (its waveform, the loop's span, whose start is dragged on it; the name, rate, length and
     root in the glass), the controls (name and rate, the root and its fine tune, loop and its start, the gain) and a
     keyboard of three octaves round the root: a key plays the sample at that pitch, through the chip.
   It is the library of the kind it was opened for (the chip's RAM, its rate list), whatever channel is picked after;
   it closes when the project no longer has that chip. Every change is one undo step (a drag: one for the whole drag). */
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
  find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
};
const KIND = { brr: { acc: '#7fe0c2', chip: 'S-DSP', hw: 'SFC' }, paula: { acc: '#ff9e6b', chip: 'Paula', hw: 'AMIGA' }, vag: { acc: '#9db4ff', chip: 'SPU', hw: 'PS1' } };
const isSmp = k => !!KIND[k];
const BLACK = [1, 3, 6, 8, 10];

class Sampler extends window.StudioSamples {
  constructor(app, el, kind) { super(app, el); this.kind = kind; this.q = ''; }
  // the library of its kind (not the channel picked now)
  pcm() { return true; } sfc() { return true; } amg() { return this.kind === 'paula'; } spu() { return this.kind === 'vag'; } adpcm() { return false; }
  entry() { return this.list()[this.sel]; }
  root(e) { return e && e.root != null ? +e.root : 60; }
  xk(e) { return !!(e && e.kit && CS.PCM_XKIT && CS.PCM_XKIT[e.kit]); }
  // a knob's change: one undo step for a drag, the chip's samples sent again when it ends
  put(fn, ph) { window.Plugs.edit('all', fn, ph, live => { this.drawWave(); if (!live) { this.app.sendChips(); this.app.panel.refresh(); this.info(); } }); }
  usedSet() { const P = this.proj(); return new Set(this.spu() ? CS.psxUsed(P) : this.amg() ? CS.amigaUsed(P) : CS.sfcUsed(P)); }

  render() {
    const B = this.el, L = this.list(); B.innerHTML = '';
    if (this.sel >= L.length) this.sel = Math.max(0, L.length - 1);
    const left = h('div', 'smL'), right = h('div', 'smR'); B.append(left, right);
    /* ---------- the library ---------- */
    const ib = (ico, title, fn, dis) => { const b = h('button', 'smib', ICON[ico]); b.title = title; b.onclick = fn; b.disabled = !!dis; return b; };
    const tb = h('div', 'smtb');
    tb.append(ib('add', T('smpImport'), () => this.pickFile()), ib('kit', T('pcmKitAdd'), () => this.addKit()), h('span', 'sp'),
      ib('up', T('smpUp'), () => this.move(-1), this.sel <= 0), ib('dn', T('smpDn'), () => this.move(1), this.sel >= L.length - 1), ib('del', T('smpDel'), () => this.remove(), !L.length));
    left.append(tb);
    const mem = h('div', 'smmem'); mem.append(...this.memBar()); left.append(mem);
    if (L.length > 8) {
      const fb = h('label', 'smfind'); fb.innerHTML = ICON.find; const fi = h('input'); fi.type = 'search'; fi.placeholder = T('smpFind'); fi.value = this.q; fi.spellcheck = false;
      fi.oninput = () => { this.q = fi.value; this.filter(); }; fi.onkeydown = e => e.stopPropagation(); fb.append(fi); left.append(fb);
    }
    const ul = h('div', 'smlist'); left.append(ul); this.ul = ul;
    if (!L.length) ul.append(h('p', 'hint', T('pcmNone')));
    const used = this.usedSet();
    L.forEach((e, k) => {
      const r = h('div', 'smrow' + (k === this.sel ? ' on' : '') + (used.has(k) ? ' used' : '')); r.dataset.k = k;
      const lp = e.loop != null && e.loop >= 0, sz = this.spu() ? CS.vagOf(e).bytes : this.amg() ? CS.paulaOf(e).bytes : CS.brrOf(e).bytes;
      const nm = h('span', 'nm'); nm.textContent = e.name || ('pcm' + k);
      const pl = h('button', 'smpl', ICON.play); pl.title = T('smpAud'); pl.onclick = ev => { ev.stopPropagation(); this.audition(k); };
      r.append(h('code', '', k.toString(16).toUpperCase().padStart(2, '0')), h('i', 'lamp'), nm, h('em', '', (sz / 1024).toFixed(1) + 'K'), h('b', 'lp', lp ? '⟲' : ''), pl);
      r.title = (e.name || '') + '\n' + T('smpRowH');
      r.onclick = () => { if (this.sel === k) return; this.sel = k; this.render(); };
      r.ondblclick = () => this.audition(k);
      ul.append(r);
    });
    this.filter();
    const on = ul.querySelector('.smrow.on'), st0 = this.ulTop || 0; ul.scrollTop = st0; ul.onscroll = () => { this.ulTop = ul.scrollTop; };   // (kept across the redraws an edit makes)
    if (on) requestAnimationFrame(() => { const y = on.getBoundingClientRect().top - ul.getBoundingClientRect().top + ul.scrollTop, hh = on.offsetHeight; if (y < ul.scrollTop || y + hh > ul.scrollTop + ul.clientHeight) ul.scrollTop = y - ul.clientHeight / 2 + hh / 2; });
    /* ---------- the sample ---------- */
    const e = this.entry();
    if (!e) { right.append(h('div', 'smnone', T('pcmNone'))); return; }
    const xk = this.xk(e), sr = e.sr || 22050, n0 = CS.pcmFloat(e).length;
    // the display: the waveform, the loop, the glass
    const cv = window.Plugs.canvas('pdisp smwave'); this.cv = cv;
    const hd = h('div', 'smhd'), nmB = h('b', ''); nmB.textContent = e.name || ('pcm' + this.sel); nmB.title = T('smpRenameH'); nmB.ondblclick = () => this.rename(nmB, e); this.infoEl = h('span', 'smtags'); hd.append(h('code', '', this.sel.toString(16).toUpperCase().padStart(2, '0')), nmB, this.infoEl);
    this.rootEl = h('div', 'smroot');
    const scr = window.Plugs.screen(cv, hd, this.rootEl); scr.classList.add('smscr'); right.append(scr);
    this.loopDrag(cv, e, xk);
    // the controls
    const ctl = h('div', 'smctl');
    const R0 = this.spu() ? CS.PCM_RATES.concat([44100]) : CS.PCM_RATES, rates = R0.includes(sr) ? R0 : R0.concat([sr]).sort((a, b) => a - b);
    const rs = h('select', 'smsel'); for (const r of rates) { const o = h('option', '', (r / 1000).toFixed(r % 1000 ? 2 : 0) + ' kHz'); o.value = r; rs.append(o); } rs.value = sr; rs.disabled = xk;
    rs.onchange = () => this.edit(() => { e.sr = +rs.value; }); rs.title = T(xk ? 'pcmRateXH' : e.kit ? 'pcmRateKitH' : 'pcmRateH');
    const fld = (lab, el) => { const w = h('label', 'smfld'); w.append(h('span', '', lab), el); return w; };
    // the level
    const gn = window.Plugs.knob({ label: 'GAIN', size: 's', min: 10, max: 200, step: 1, def: 100, title: T('pcmGainH'),
      get: () => Math.round((e.g != null ? e.g : 1) * 100), fmt: v => v + '%',
      set: (v, ph) => this.put(() => { if (v === 100) delete e.g; else e.g = v / 100; }, ph) });
    // the root: the note it sounds at its own rate (a select) and its fine tune (a knob)
    const rt = h('select', 'smsel'); for (let p = 24; p <= 108; p++) { const o = h('option', '', CS.noteName(p)); o.value = p; rt.append(o); }
    rt.value = Math.max(24, Math.min(108, Math.round(this.root(e)))); rt.title = T('spcRootH');
    rt.onchange = () => this.edit(() => { const f = this.root(e) - Math.round(this.root(e)); e.root = +rt.value + f; });
    const fine = window.Plugs.knob({ label: 'FINE', size: 's', min: -50, max: 50, step: 1, def: 0, bip: 0, title: T('spcRootH'),
      get: () => Math.round((this.root(e) - Math.round(this.root(e))) * 100), fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '¢',
      set: (v, ph) => this.put(() => { e.root = Math.round(this.root(e)) + v / 100; }, ph) });
    ctl.append(window.Plugs.sec('SAMPLE', fld('RATE', rs), gn), window.Plugs.sec('PITCH', fld('ROOT', rt), fine));
    // the loop: on / off and where it starts (ms; also dragged on the display)
    const lp = window.Plugs.led({ label: 'LOOP', title: T('smpLoop'), get: () => e.loop != null && e.loop >= 0, set: on => this.edit(() => { e.loop = on ? 0 : -1; }) });
    const secs = n0 / sr * 1000;
    const ls = window.Plugs.knob({ label: 'START', size: 's', min: 0, max: Math.max(1, Math.round(secs)), step: 1, def: 0, title: T('spcLoopAtH') + '\n' + T('smpLoopDragH'),
      get: () => Math.round(Math.max(0, e.loop) / sr * 1000), fmt: v => v + ' ms', dis: () => !(e.loop >= 0) || xk,
      set: (v, ph) => this.put(() => { if (e.loop >= 0) e.loop = Math.max(0, Math.min(n0 - 16, Math.round(v / 1000 * sr))); }, ph) });
    this.lsK = ls;
    ctl.append(window.Plugs.sec('LOOP', lp, ls));
    right.append(ctl);
    // the keyboard: three octaves round the root, the root marked; the big pad plays the sample at its root
    const kb = h('div', 'smkb'), pad = h('button', 'smpad', ICON.play)   /* [12-19 こあ「試聴の文字は不要」] */; pad.title = T('smpAud');
    pad.onclick = () => this.audition(this.sel);
    const keys = h('div', 'smkeys'); keys.title = T('smpKeysH');
    const r0 = Math.round(this.root(e)), lo = Math.max(0, (Math.floor(r0 / 12) - 1) * 12), hi = lo + 36;
    const whites = []; for (let p = lo; p < hi; p++) if (!BLACK.includes(p % 12)) whites.push(p);
    const ww = 100 / whites.length;
    for (let p = lo; p < hi; p++) {
      const bl = BLACK.includes(p % 12), k = h('button', 'smk' + (bl ? ' bk' : '') + (p === r0 ? ' rt' : ''));
      if (bl) { const wi = whites.indexOf(p - 1); k.style.left = ((wi + 1) * ww - ww * 0.3) + '%'; k.style.width = (ww * 0.6) + '%'; }
      else { k.style.left = whites.indexOf(p) * ww + '%'; k.style.width = ww + '%'; if (p % 12 === 0) k.append(h('small', '', CS.noteName(p))); }
      k.onpointerdown = ev => { if (ev.button !== 0) return; ev.preventDefault(); this.audition(this.sel, p); k.classList.add('hit'); setTimeout(() => k.classList.remove('hit'), 180); };
      keys.append(k);
    }
    kb.append(pad, keys); right.append(kb);
    this.info();
    requestAnimationFrame(() => this.drawWave());
  }
  // the name in the glass, typed over (Enter or leaving it keeps it, Esc gives up)
  rename(b, e) {
    if (b.querySelector('input')) return; const i = h('input', 'smname'); i.value = e.name || ''; i.maxLength = 24; i.spellcheck = false; b.textContent = ''; b.append(i); i.focus(); i.select();
    let done = false; const fin = ok => { if (done) return; done = true; const v = i.value.trim(); if (ok && v && v !== e.name) this.edit(() => { e.name = v; }); else this.render(); };
    i.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); else if (ev.key === 'Escape') fin(false); }; i.onblur = () => fin(true);
  }
  /* [12-19 こあ「サウンド RAM などをセクション別にグラフに（余裕がないと赤く）コンパクトに」] the chip's sound RAM as one
     bar of its parts (the samples, the echo / reverb's area, the program / the system's), each its colour; the bar and the
     total turn amber past 85 %, red past 95 % (and over the size); below, the parts in a line */
  memBar() {
    const P = this.proj(), s = this.app.song(), kb = n => (n / 1024).toFixed(n < 10240 ? 1 : 0) + 'K';
    let cap, parts;
    if (this.amg()) { cap = CS.AMIGA_CHIP; parts = [['SMP', CS.amigaRam(P), 'var(--pa)', T('amgRamH')]]; }
    else if (this.spu()) { const R = CS.psxRam(P, s); cap = CS.SPU_RAM; parts = [['SMP', R.smp, 'var(--pa)', T('psxRamH')], ['REV', R.rev, '#b48cff'], ['SYS', R.sys, '#5d6876']]; }
    else { const R = CS.sfcRam(P, s); cap = CS.SPC_RAM; parts = [['SMP', R.smp, 'var(--pa)', T('spcRamH')], ['ECHO', R.echo, '#b48cff'], ['PRG', R.prog, '#5d6876']]; }
    const all = parts.reduce((a, q) => a + q[1], 0), r = all / cap, lv = r > 0.95 ? ' red' : r > 0.85 ? ' amb' : '';
    const box = h('div', 'smram' + lv); box.title = parts[0][3] || '';
    const top = h('div', 'smrt'); top.append(h('b', '', 'RAM'), h('span', 'sp'), h('em', '', kb(all) + ' / ' + kb(cap)), h('i', 'pc', Math.round(r * 100) + '%'));
    const bar = h('div', 'smrb'); let x = 0;
    for (const [n, v, c] of parts) { if (!v) continue; const w = Math.min(100 - x, v / cap * 100); if (w <= 0) break; const seg = h('i', ''); seg.style.left = x + '%'; seg.style.width = w + '%'; seg.style.background = c; seg.title = n + ' ' + kb(v); bar.append(seg); x += w; }
    const lg = h('div', 'smrl'); for (const [n, v, c] of parts) { const d = h('span', ''); d.innerHTML = '<i></i>' + n + ' <b>' + kb(v) + '</b>'; d.firstChild.style.background = c; lg.append(d); }
    box.append(top, bar, lg); return [box];
  }
  // the search: rows whose name has the words
  filter() {
    if (!this.ul) return; const q = this.q.trim().toLowerCase();
    for (const r of this.ul.querySelectorAll('.smrow')) r.hidden = !!q && !r.querySelector('.nm').textContent.toLowerCase().includes(q);
  }
  // the glass's numbers: rate, length, size, loop; the root
  info() {
    const e = this.entry(); if (!e || !this.infoEl) return;
    const sr = e.sr || 22050, sz = this.spu() ? CS.vagOf(e).bytes : this.amg() ? CS.paulaOf(e).bytes : CS.brrOf(e).bytes, r = this.root(e), c = Math.round((r - Math.round(r)) * 100);
    const tag = t => h('i', '', t);
    this.infoEl.innerHTML = ''; this.infoEl.append(tag((sr / 1000).toFixed(sr % 1000 ? 2 : 0) + ' kHz'), tag((CS.pcmSecs(e) * 1000).toFixed(0) + ' ms'), tag((sz / 1024).toFixed(1) + ' KB'));
    if (e.loop != null && e.loop >= 0) this.infoEl.append(tag('⟲ ' + Math.round(e.loop / sr * 1000) + ' ms'));
    this.rootEl.innerHTML = '<small>ROOT</small><b>' + CS.noteName(Math.round(r)) + '</b>' + (c ? '<em>' + (c > 0 ? '+' : '−') + Math.abs(c) + '¢</em>' : '');
  }
  // the waveform (min / max a pixel, mirrored round the middle), the loop's span lit, its start a handle
  drawWave() {
    const cv = this.cv, e = this.entry(); if (!cv || !cv.isConnected || !e) return;
    const g = cv.fit(), W = cv.W, H = cv.H; if (!g || !W || !H) return;
    const acc = KIND[this.kind].acc, x = CS.pcmFloat(e), gain = e.g != null ? e.g : 1, n = x.length, mid = H / 2 + 8, amp = (H - 34) / 2;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#06080c'; g.fillRect(0, 0, W, H);
    // the grid: tenths of the length, the middle line
    g.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 1; i < 10; i++) g.fillRect(Math.round(W * i / 10), 26, 1, H - 26);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, Math.round(mid), W, 1);
    const lp = e.loop != null && e.loop >= 0, lx = lp ? e.loop / Math.max(1, n) * W : W;
    if (lp) { const gr = g.createLinearGradient(lx, 0, W, 0); gr.addColorStop(0, 'rgba(255,255,255,.07)'); gr.addColorStop(1, 'rgba(255,255,255,.025)'); g.fillStyle = gr; g.fillRect(lx, 26, W - lx, H - 26); }
    if (n) {
      g.beginPath();
      const top = [], bot = [];
      for (let px = 0; px < W; px++) {
        const i0 = Math.floor(px * n / W), i1 = Math.max(i0 + 1, Math.floor((px + 1) * n / W)); let a = 1, b = -1;
        for (let i = i0; i < i1 && i < n; i++) { const v = x[i] * gain; if (v < a) a = v; if (v > b) b = v; }
        if (b < a) { a = b = 0; }
        top.push(mid - Math.max(-1, Math.min(1, b)) * amp); bot.push(mid - Math.max(-1, Math.min(1, a)) * amp);
      }
      g.moveTo(0, top[0]); for (let px = 1; px < W; px++) g.lineTo(px, top[px]); for (let px = W - 1; px >= 0; px--) g.lineTo(px, bot[px] + 1); g.closePath();
      g.globalAlpha = 0.28; g.fillStyle = acc; g.fill(); g.globalAlpha = 1; g.strokeStyle = acc; g.lineWidth = 1; g.stroke();
    }
    // clipping above 100 %: the rails
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, Math.round(mid - amp) - 1, W, 1); g.fillRect(0, Math.round(mid + amp) + 1, W, 1);
    if (lp) {   // the loop's start: a line and a grip at the top
      g.fillStyle = acc; g.fillRect(Math.round(lx) - 1, 26, 2, H - 26);
      g.beginPath(); g.moveTo(lx - 7, 26); g.lineTo(lx + 7, 26); g.lineTo(lx, 34); g.closePath(); g.fill();
      g.font = '700 9px ' + getComputedStyle(cv).getPropertyValue('--mono'); g.fillStyle = acc; g.textBaseline = 'top';
      const t = 'LOOP', tw = g.measureText(t).width; g.fillText(t, Math.min(W - tw - 4, lx + 9), 28);
    }
  }
  // the loop's start dragged on the display (a click near the line grabs it; elsewhere it jumps there)
  loopDrag(cv, e, xk) {
    const n = () => CS.pcmFloat(e).length, at = ev => { const [px] = cv.xy(ev); return Math.max(0, Math.min(n() - 16, Math.round(px / cv.clientWidth * n()))); };
    cv.onpointermove = ev => { if (cv.hasPointerCapture && cv.hasPointerCapture(ev.pointerId)) return; const ok = e.loop >= 0 && !xk; cv.style.cursor = ok ? (Math.abs(cv.xy(ev)[0] - e.loop / n() * cv.clientWidth) < 8 ? 'ew-resize' : 'col-resize') : 'default'; };
    cv.onpointerdown = ev => {
      if (ev.button !== 0 || !(e.loop >= 0) || xk) return; ev.preventDefault(); cv.setPointerCapture(ev.pointerId);
      this.put(() => {}, 'start'); this.put(() => { e.loop = at(ev); }, 'move');
      const mv = m => { this.put(() => { e.loop = at(m); }, 'move'); if (this.lsK) this.lsK.upd(); this.info(); };
      const up = () => { cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); this.put(() => {}, 'end'); if (this.lsK) this.lsK.upd(); };
      cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    };
  }
}

const Win = {
  smp: null,
  // open (or raise) the sampler on sample k of the library of channel kind `kind`
  open(app, kind, k) {
    if (!isSmp(kind) || !window.Plugs) return;
    const P = window.Plugs, K = KIND[kind];
    if (P.isOpen('sampler') && this.smp) {
      const W = P.wins.sampler; if (this.smp.kind !== kind) { this.smp.kind = kind; this.look(W); }
      if (k != null) this.smp.sel = k; this.smp.render(); W.raise(); W.flash(); return W;
    }
    const body = h('div', 'smpw'), S = this.smp = new Sampler(app, body, kind); if (k != null) S.sel = k;
    const W = P.win({ id: 'sampler', name: 'SAMPLER', kind: 'BIT8YTE · ' + K.hw + ' ' + K.chip, acc: K.acc, w: 900, body, help: T('smpWinH'),
      free: { w: 900, h: 520, minW: 640, minH: 400 },
      valid: () => app.channels().some(c => c.kind === S.kind),
      sync: () => { S.render(); },
      resized: () => S.drawWave(),
      onClose: () => { if (this.smp === S) this.smp = null; } });
    return W;
  },
  look(W) { const K = KIND[this.smp.kind]; W.el.style.setProperty('--pa', K.acc); const s = W.el.querySelector('.pwnm small'); if (s) s.textContent = 'BIT8YTE · ' + K.hw + ' ' + K.chip; },
};
Win.Sampler = Sampler;
window.StudioSampler = Win;
})();
