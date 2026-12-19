/* BIT8YTE — the master's OUT as a plugin window ([12-19 こあ「DAC のようにウインドウを開いて、かかり具合（比率）を
   調整できる形に」]): the machine's line out (render.js STAGES: its high-pass(es) and low-pass) on the whole mix.
   The slot (mixer.js outSlot): the dot switches it, a click opens this window, a right-click its menu. The window: the
   hardware's line outs as the presets, its response (flat dashed, the model at full faint, what is heard lit, the corners
   marked) and AMOUNT, how far the corners move from flat toward the model's (CS.stageAt). Its settings are the
   project's (proj.out = { on, k, a }); each change is one undo step (a drag: one) and is heard at once. */
(function () {
'use strict';
const h = window.PlugH, P = window.Plugs, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ACC = '#5ee0c0';
let app0 = null;
const A = () => P.app || app0;
const stages = () => CS.HW[CS.hwOf(A().P)].stages.filter(k => k !== 'flat');
const cur = () => { const o = A().P.out || {}, L = stages(); return { on: !!o.on, k: L.indexOf(o.k) >= 0 ? o.k : L[0], a: o.a != null ? clamp(+o.a, 0, 1) : 1 }; };
const name = x => { const t = T('st_' + x); return t === 'st_' + x ? x.toUpperCase() : t; };
// a change: one undo step ('all': the project's), the stage sent, the slot and the window shown again
const change = (fn, ph) => P.edit('all', () => { const v = cur(); fn(v); const o = { on: v.on, k: v.k }; if (v.a < 1) o.a = Math.round(v.a * 1000) / 1000; if (!o.on && o.k === stages()[0] && o.a == null) delete A().P.out; else A().P.out = o; }, ph, () => { A().fitStage(); const W = P.wins.out; if (W) W.sync(); });
const fmtHz = v => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + ' kHz' : Math.round(v) + ' Hz');

function open(app) { if (app) app0 = app; return P.open('out', win); }
function win() {
  const body = h('div', 'pout'), fr = P.canvas('pdisp ofr');
  const col = h('div', 'pcol'); col.style.flex = '1'; col.append(h('span', 'plbl', 'RESPONSE'), P.screen(fr));
  const kAmt = P.knob({ label: 'AMOUNT', size: 'xl', min: 0, max: 100, def: 100, step: 1, title: T('outAmtH'), fmt: x => Math.round(x) + '%',
    get: () => Math.round(cur().a * 100), set: (x, ph) => change(v => { v.a = x / 100; }, ph) });
  const st = h('div', 'pstage'); st.append(col, P.rail('OUTPUT', kAmt)); body.append(st);
  // the corners now (and the model's at full)
  const rd = h('div', 'poutr'); body.append(rd);
  const mn = h('b', '', ''), foot = h('div', ''); foot.style.display = 'contents'; foot.append(h('span', '', 'MODEL'), mn, h('span', 'sp'), h('span', 'pnote', T('outNote')));
  const sync = () => {
    kAmt.upd(); const v = cur(), s = CS.stageAt(v.k, v.a), m = CS.STAGES[v.k]; mn.textContent = name(v.k);
    rd.innerHTML = '';
    const cell = (lab, now, full) => { const c = h('div', 'poutc'); c.append(h('small', '', lab), h('b', '', now), h('em', '', full)); rd.append(c); };
    cell('LOW CUT', fmtHz(s[0]), '100% ' + fmtHz(m[0]));
    if (m[1]) cell('LOW CUT 2', s[1] ? fmtHz(s[1]) : 'OFF', '100% ' + fmtHz(m[1]));
    cell('HIGH CUT', fmtHz(s[2]), '100% ' + fmtHz(m[2]));
  };
  let drK = '';
  const draw = () => {
    const v = cur(), dk = [v.on, v.k, v.a, fr.clientWidth, fr.clientHeight, devicePixelRatio, ((fr.closest('.pw') || {}).style || {}).zoom].join();
    if (dk === drK) return; drK = dk;
    const g = fr.fit(), W = fr.W, H = fr.H; if (!W) return;
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, H);
    const fX = f => Math.log(f / 20) / Math.log(1000) * W, dY = d => clamp(10 + (3 - d) / 27 * (H - 24), 0, H - 14);
    g.font = '600 9px "JetBrains Mono", monospace';
    for (const d of [3, 0, -3, -6, -12, -18, -24]) { const y = Math.round(dY(d)) + 0.5; g.strokeStyle = d === 0 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillStyle = 'rgba(200,210,222,.3)'; g.fillText((d > 0 ? '+' : '') + d, 4, y - 2); }
    for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const x = Math.round(fX(f)) + 0.5; g.strokeStyle = 'rgba(255,255,255,.035)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillStyle = 'rgba(200,210,222,.3)'; g.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), x + 2, H - 3); }
    const resp = s => f => { let m = 1; const hp = c => { const r = f / c; m *= r / Math.sqrt(1 + r * r); }; hp(s[0]); if (s[1]) hp(s[1]); const r = f / s[2]; m /= Math.sqrt(1 + r * r); return 20 * Math.log10(Math.max(1e-9, m)); };
    const line = fn => { g.beginPath(); for (let x = 0; x <= W; x++) { const y = dY(fn(20 * Math.pow(1000, x / W))); if (x) g.lineTo(x, y); else g.moveTo(x, y); } };
    // flat, the model at full, what is heard
    line(resp(CS.STAGES.flat)); g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
    line(resp(CS.STAGES[v.k])); g.strokeStyle = 'rgba(94,224,192,.28)'; g.lineWidth = 1.2; g.stroke();
    const s = CS.stageAt(v.k, v.a), on = v.on;
    line(resp(on ? s : CS.STAGES.flat)); g.save(); if (on) { g.shadowColor = ACC; g.shadowBlur = 8; } g.strokeStyle = on ? ACC : 'rgba(200,210,222,.5)'; g.lineWidth = 2; g.stroke(); g.restore();
    if (on) for (const c of [s[0], s[1], s[2]]) { if (!c || c < 20 || c > 20000) continue; const x = fX(c), y = dY(resp(s)(c)); g.fillStyle = ACC; g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill(); }
    g.font = '700 9px Outfit, sans-serif'; g.textAlign = 'right'; g.fillStyle = on ? ACC : 'rgba(200,210,222,.6)'; g.fillText(on ? name(v.k).toUpperCase() + ' · ' + Math.round(v.a * 100) + '%' : 'FLAT', W - 8, 13);
    g.fillStyle = 'rgba(94,224,192,.5)'; g.fillText('100%', W - 8, 25); g.textAlign = 'left';
  };
  return {
    id: 'out', name: 'OUT', kind: 'BIT8YTE · LINE OUT', acc: ACC, w: 640, body, foot, help: T('outSlotH'),
    power: { get: () => cur().on, set: on => change(v => { v.on = on; }) },
    presets: stages().map(k => ({ n: name(k), v: { k } })),
    norm: x => ({ k: x.k, a: cur().a }),
    get: () => { const v = cur(); return { k: v.k, a: v.a }; },
    set: x => change(v => { v.k = x.k; if (x.a != null) v.a = x.a; else v.on = true; }),
    valid: () => !!A().P && stages().length > 0,
    sync, tick: draw, resized: () => { drK = ''; draw(); }, onClose: () => setTimeout(() => { const M = A().mix; if (M && M.outUpd) M.outUpd(); }, 0),
  };
}
// [12-19 こあ: 起動時に「Cannot read properties of null (reading 'P')」] the mixer's slot is drawn before any window has opened
// (Plugs.app unset): it binds the app here first
const bind = a => { if (a) app0 = a; };
window.OUTUI = { open, change, cur, name, bind };
})();
