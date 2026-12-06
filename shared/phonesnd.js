// PhoneSnd — on phones / tablets the device's silent switch decides whether the site makes sound.
//
// Every page that makes sound includes this early in <head> (before any AudioContext / <audio> starts):
//     <script src="../shared/phonesnd.js?v=4"></script>
// (v4, 2026-12-07: 5. a sound asked for while its context does not produce sound is held, and dropped if it would come out
//  late; a context is restarted only when its clock really stands still; the output delay is measured — see 5. below and
//  the page soundcheck/ for checking an iPhone whose sound has gone late)
// It does four things (4. also makes the sound start on the first real tap on iPhone — see below):
//   1. navigator.audioSession.type = 'ambient' (iOS 17+): Web Audio and media elements follow the silent switch
//      and mix with other apps' audio — on every device, PC included (no effect where unsupported).
//   2. On touch devices — matchMedia('(hover: none) and (pointer: coarse)') — the sound / BGM toggle buttons of
//      menu bars, header bars and the rules-tour panel are hidden (display:none; they stay in the DOM so the
//      game code that refers to them keeps working). html gets the class .phone-snd.
//   3. There, sound is always on: a "sound off" saved earlier ('atlas-sfx' = '0', 'wyrm-mute' = '1',
//      'atlas-hist-bgm' = '0') is ignored — localStorage.getItem returns the "on" value for those keys — so nobody
//      is left muted without a button to turn it back on. Games keeping their own flag check PhoneSnd.phone.
//   PC keeps its buttons and its saved setting unchanged.
(function () {
'use strict';
if (window.PhoneSnd) return;
try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
// 4. Sound comes back after an interruption, and starts on the first real tap (every device).
//    Every AudioContext the page makes is tracked. What iOS Safari (WebKit) actually does — the rules below follow it:
//    - A context may only start inside a user activation: touchend of a TAP, click, keydown, a mouse button press — and,
//      in recent WebKit, for 5 s after one (transient activation). touchstart / pointerdown of a finger is NOT one
//      (WebKit bug 149367), and neither is the touchend of a touch that was DRAGGED (WebKit bugs 212117, 248265).
//    - resume() outside one is not rejected: its promise just waits, and the context stays 'suspended'.
//    - Once a context has started inside an activation it is unlocked for good: later resume() calls work without one.
//    - After the page was hidden, a context can say 'running' while its clock stands still and nothing comes out
//      (WebKit bugs 263627, 276687): suspend() → resume() restarts it.
//    So (2026-12-06 ユーザー「音はしばらく触ってたりすると出たりします」 iPhone — the old code "unlocked" on pointerdown,
//    which iOS ignores, and restarted with suspend().then(resume), whose resume ran outside the tap):
//    - On a real activation (a tap's touchend, click, key, mouse press) every context that should run and is not running
//      is resumed with a silent 1-sample buffer started in the same handler; one that says 'running' but was hidden since
//      its last check, or whose clock does not move, is restarted (suspend + resume, synchronously, + the silent buffer).
//      300 ms later the clock is checked: only a context seen running with its clock moving counts as unlocked.
//    - A drag or a finger press only retries resume() (it may work during the 5 s after a tap); it never restarts.
//    - Games that make or rebuild their context outside a tap (on a finger press, a drag, a timer) get a locked one. On touch
//      devices, once a page has done that (or closed a context of its own), each tap also keeps one spare context unlocked
//      (then suspended, so it costs nothing); the next `new AudioContext()` without options is handed that spare.
//    - A context the game suspends on purpose while the page is shown (paused, sound off on PC) is left alone until the
//      game resumes it (earlier every click resumed it: COMET OUTBURST+'s pause, the PC sound toggles).
//    - Closed contexts are dropped. PhoneSnd.audio.log keeps the last 80 steps (tools/phonesnd-test.js reads it).
const AUDIO = { log: [], list: () => [] };
(function () {
  const Base = window.AudioContext || window.webkitAudioContext;
  if (!Base || Base.__keep) return;
  const P = Base.prototype, sp0 = P.suspend, rs0 = P.resume, cl0 = P.close;
  const all = new Set(), S = new WeakMap();
  const wall = () => Date.now() / 1000;   // (shared/focusgate.js holds performance.now while the page is hidden)
  const touchDev = (navigator.maxTouchPoints || 0) > 0 || 'ontouchend' in document;
  let made = 0, seq = 0, spare = null, leaving = false, lastReal = -1e9, wantSpare = false;
  const log = (ev, c, x) => { const st = c && S.get(c); AUDIO.log.push({ t: Math.round(performance.now()), ev, id: st ? st.id : 0, state: c ? c.state : '', x: x || '' }); if (AUDIO.log.length > 80) AUDIO.log.shift(); };
  const sp = c => { try { const p = sp0.call(c); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  const rs = c => { try { const p = rs0.call(c); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  function track(c) {
    const st = { id: ++seq, want: 'run', ok: false, stale: false, t: 0, at: wall(), tries: 0, busy: 0, pend: [], lag: 0, fix: -1e9 };
    S.set(c, st); all.add(c);
    try { st.t = c.currentTime; } catch (e) {}
    // the game's own suspend() while the page is shown = on purpose (pause, sound off): leave it until the game resumes
    c.suspend = function () { if (!document.hidden && !leaving) st.want = 'stop'; return sp0.apply(c, arguments); };
    c.resume = function () { st.want = 'run'; return rs0.apply(c, arguments); };
    c.close = function () { if (!st.spare) wantSpare = true; all.delete(c); if (spare === c) spare = null; st.pend.length = 0; return cl0.apply(c, arguments); };
    try { c.addEventListener('statechange', () => { if (c.state === 'closed') { all.delete(c); st.pend.length = 0; } log('state', c); if (st.busy > 0) { if (c.state === 'suspended') st.sawS = true; else if (c.state === 'running' && st.sawS) { st.busy = 0; st.sawS = false; } } if (c.state === 'running') flush(c, st); }); } catch (e) {}
    return st;
  }
  // 5. (v4, 2026-12-07 ユーザー「すごい遅延が音に起きる事がある」iPhone) A sound must play when it is asked for, or not at all.
  //    A source started while its context is not producing sound (suspended, being restarted, or 'running' on a clock that
  //    stands still after the page was hidden) used to wait on the frozen clock and then play when the context ran again —
  //    seconds late, often several at once. Now such a start is held: when the context runs again, a sound held for no more
  //    than FRESH seconds is started then (its times are still right: the clock did not move), an older short one is dropped.
  //    Long sounds (a loop, a buffer or a note longer than 2 s, a note with no stop: music, ambience) are always kept.
  const FRESH = 0.25, LONG = 2;
  function frozen(c, st) {   // 'running' but the clock has not moved since the page came back
    if (!st.stale) return false;
    const dt = wall() - st.at; if (dt < 0.15) return false;
    let ct = 0; try { ct = c.currentTime; } catch (e) { return false; }
    return ct - st.t < dt * 0.5;
  }
  function holding(c, st) { return c.state !== 'running' || st.busy > 0 || frozen(c, st); }
  function flush(c, st) {
    if (!st.pend.length || holding(c, st)) return;
    const now = wall(), list = st.pend.splice(0);
    let played = 0, dropped = 0;
    for (const p of list) {
      const long = p.long();
      if (now - p.w > FRESH && !long) { dropped++; continue; }
      try { p.s0.apply(p.n, p.a); if (p.stop) p.t0.apply(p.n, p.stop); played++; } catch (e) {}
    }
    log('flush', c, played + '/' + dropped);
  }
  (function guard() {
    const seen = new Set();
    const protos = ['AudioScheduledSourceNode', 'AudioBufferSourceNode', 'OscillatorNode', 'ConstantSourceNode']
      .map(k => window[k] && window[k].prototype).filter(Boolean);
    const H = new WeakMap();   // node → its held record
    for (const pr of protos) {
      if (!Object.prototype.hasOwnProperty.call(pr, 'start')) continue;
      const s0 = pr.start, t0 = pr.stop; if (seen.has(s0)) continue; seen.add(s0);
      pr.start = function () {
        const c = this.context, st = c && S.get(c);
        if (!st || !holding(c, st) || (this.buffer && this.buffer.length <= 1)) return s0.apply(this, arguments);
        const n = this, a = [...arguments], when = +a[0] || 0;
        const rec = { n, a, w: wall(), s0, t0, stop: null,
          long: () => { if (n.loop) return true; if (n.buffer) return n.buffer.duration > LONG && !(a[2] > 0 && a[2] <= LONG);
            return !rec.stop || ((+rec.stop[0] || 0) - when > LONG); } };
        H.set(n, rec); st.pend.push(rec); if (st.pend.length > 48) st.pend.shift();
        if (st.pend.length === 1) log('hold', c);
      };
      if (t0) pr.stop = function () { const r = H.get(this); if (r && r.n === this && r.stop === null && this.context && S.get(this.context) && S.get(this.context).pend.includes(r)) { r.stop = [...arguments]; return; } return t0.apply(this, arguments); };
    }
  })();
  // the delay between what the context renders and what is heard (what the browser reports; WebKit/Chrome)
  function lagOf(c) {
    let ts = null; try { if (c.getOutputTimestamp && c.state === 'running') { const o = c.getOutputTimestamp(); if (o && o.contextTime > 0) ts = c.currentTime - o.contextTime; } } catch (e) {}
    const out = typeof c.outputLatency === 'number' ? c.outputLatency : null, base = typeof c.baseLatency === 'number' ? c.baseLatency : null;
    return { ts, out, base, v: ts != null ? ts : out };
  }
  // a silent buffer started inside the activation opens the output (the classic iOS unlock)
  function blip(c) {
    try { const b = c.createBuffer(1, 1, c.sampleRate || 44100), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); log('blip', c); } catch (e) {}
  }
  // the clock moved as it should since the last look (running contexts only)
  function stalled(c, st) {
    const dt = wall() - st.at; if (dt < 0.3) return false;
    let ct = 0; try { ct = c.currentTime; } catch (e) { return false; }
    return st.ran && c.state === 'running' && ct - st.t < dt * 0.5;
  }
  function look(c, st) { try { st.t = c.currentTime; } catch (e) {} st.at = wall(); st.ran = c.state === 'running'; }
  function verify(c, st, then) {
    const t0 = (() => { try { return c.currentTime; } catch (e) { return 0; } })(), w0 = wall();
    setTimeout(() => {
      let ct = 0; try { ct = c.currentTime; } catch (e) {}
      const good = c.state === 'running' && ct > t0 + (wall() - w0) * 0.3;
      if (good) { st.ok = true; st.stale = false; }
      if (st.busy > 0 && (good || c.state !== 'running')) st.busy = 0;
      log(good ? 'ok' : 'notyet', c, (ct - t0).toFixed(3));
      look(c, st); flush(c, st); if (then) then(good);
    }, 300);
  }
  function Keep(...a) {
    // hand out the unlocked spare (only for a plain context: no options, or the default latency)
    const plain = !a.length || (a.length === 1 && a[0] && typeof a[0] === 'object' && Object.keys(a[0]).every(k => k === 'latencyHint' && a[0][k] === 'interactive'));
    if (spare && plain && spare.state !== 'closed') {
      const c = spare, st = S.get(c); spare = null; made++; st.want = 'run'; st.spare = false; rs(c); log('claim', c); return c;
    }
    const c = new Base(...a); made++; track(c);
    if (wall() - lastReal > 1) wantSpare = true;   // made outside a tap (a drag, a timer): it starts locked — keep a spare from now on
    log('new', c, wantSpare ? 'outside' : 'in-tap'); return c;
  }
  Keep.prototype = Base.prototype; Keep.__keep = true;
  try { Object.setPrototypeOf(Keep, Base); } catch (e) {}
  window.AudioContext = Keep; if (window.webkitAudioContext) window.webkitAudioContext = Keep;
  // act: a real user activation (tap / click / key / mouse press) — or not (a drag, a finger press: resume only)
  function act(real, why) {
    if (document.hidden) return;
    if (real) lastReal = wall();
    for (const c of [...all]) {
      const st = S.get(c);
      if (c.state === 'closed') { all.delete(c); continue; }
      if (st.want !== 'run') continue;
      if (c === spare) continue;
      if (c.state !== 'running') {
        if (real) { rs(c); blip(c); log('resume', c, why); verify(c, st); }
        else if (st.tries < 40) { st.tries++; rs(c); }   // (in recent WebKit this works for 5 s after a tap)
      } else if (real && (frozen(c, st) || stalled(c, st))) {
        // restart only a context whose clock really stands still (v4: before, every context came back through suspend →
        // resume on the first tap after the page was shown, even when it was fine; sounds asked for meanwhile waited for it)
        const lbl = why + (st.stale ? ' stale' : ' clock'); st.busy = wall(); st.sawS = false; sp(c); rs(c); blip(c); st.stale = false; look(c, st); log('restart', c, lbl); verify(c, st);
      } else if (real && lagFix(c, st, why)) {
      } else if (st.stale) {   // (the clock is measured from when the page came back: a finger press must not move that mark)
        if (wall() - st.at >= 0.15 && !frozen(c, st)) { st.stale = false; log('fine', c, why); look(c, st); flush(c, st); }
      } else { if (stalled(c, st)) st.stale = true; look(c, st); }
    }
    // the spare (touch devices, once the page has made a context of its own)
    if (real && touchDev && wantSpare && !spare && all.size < 6) {
      try {
        const c = new Base(), st = track(c); st.spare = true; spare = c; rs(c); blip(c); log('spare', c, why);
        verify(c, st, good => { if (spare === c && st.spare) { if (good) sp(c); else { spare = null; all.delete(c); try { cl0.call(c); } catch (e) {} } } });
      } catch (e) { spare = null; }
    }
  }
  // a context that renders far ahead of what is heard (the reported output delay above LAG s): on a real tap, restart it once
  // (suspend → resume reopens the output), at most every 10 s. What it reports before and after is logged (lag / lagfix).
  const LAG = 0.35;
  function lagFix(c, st, why) {
    const l = lagOf(c); if (l.v == null) return false;
    st.lag = Math.max(st.lag, l.v);
    if (l.v <= LAG || wall() - st.fix < 10) return false;
    st.fix = wall(); st.busy = wall(); st.sawS = false; log('lagfix', c, why + ' ' + Math.round(l.v * 1000) + 'ms');
    sp(c); rs(c); blip(c);
    verify(c, st, () => { const k = lagOf(c); log('lag', c, k.v == null ? '-' : Math.round(k.v * 1000) + 'ms'); });
    return true;
  }
  function soft() {   // the page came back: try (works for unlocked contexts; the rest wait for a tap)
    if (document.hidden) return;
    for (const c of all) {
      const st = S.get(c); if (c === spare || st.want !== 'run' || c.state === 'closed') continue;
      if (c.state !== 'running') rs(c);
      // v4: look at the clock now and again shortly: a context whose clock moves is fine, it is not restarted on the next tap
      look(c, st);
      setTimeout(() => { if (document.hidden || !st.stale || c.state !== 'running') return; if (!frozen(c, st) && wall() - st.at >= 0.15) { st.stale = false; log('fine', c, 'shown'); flush(c, st); } }, 400);
    }
  }
  // a touch is a tap when the finger did not travel (WebKit: a dragged touchend is not an activation)
  const T = new Map();
  addEventListener('touchstart', e => { for (const t of e.changedTouches) T.set(t.identifier, { x: t.clientX, y: t.clientY, m: false }); }, { capture: true, passive: true });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { const o = T.get(t.identifier); if (o && Math.hypot(t.clientX - o.x, t.clientY - o.y) > 10) o.m = true; } }, { capture: true, passive: true });
  addEventListener('touchend', e => { let tap = false; for (const t of e.changedTouches) { const o = T.get(t.identifier); T.delete(t.identifier); if (o && !o.m) tap = true; } act(tap, tap ? 'tap' : 'drag'); }, { capture: true, passive: true });
  addEventListener('touchcancel', e => { for (const t of e.changedTouches) T.delete(t.identifier); }, { capture: true, passive: true });
  addEventListener('click', () => act(true, 'click'), { capture: true, passive: true });
  addEventListener('keydown', e => { if (e.key !== 'Escape') act(true, 'key'); }, { capture: true, passive: true });
  addEventListener('pointerdown', e => act(e.pointerType === 'mouse', e.pointerType === 'mouse' ? 'mouse' : 'press'), { capture: true, passive: true });
  const away = () => { for (const c of all) { const st = S.get(c); st.stale = true; st.ok = false; } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { away(); log('hidden'); } else { leaving = false; log('shown'); soft(); } });
  addEventListener('pagehide', () => { leaving = true; away(); });
  addEventListener('pageshow', () => { leaving = false; soft(); });
  addEventListener('focus', soft);
  AUDIO.list = () => [...all].map(c => { const st = S.get(c); return { id: st.id, state: c.state, want: st.want, ok: st.ok, stale: st.stale, busy: st.busy > 0, held: st.pend.length, spare: c === spare, time: +c.currentTime.toFixed(3) }; });
  AUDIO.lag = () => [...all].filter(c => c !== spare).map(c => { const st = S.get(c), l = lagOf(c), r = v => (v == null ? null : Math.round(v * 1000)); return { id: st.id, state: c.state, ms: r(l.v), out: r(l.out), base: r(l.base), max: r(st.lag) }; });
  // a restart that never reports back (no statechange, no verify) must not hold sounds for good
  setInterval(() => { for (const c of all) { const st = S.get(c); if (st.busy > 0 && wall() - st.busy > 1.5) { st.busy = 0; log('unbusy', c); flush(c, st); } else if (st.pend.length) flush(c, st); } }, 500);
})();
let phone = false;
try { phone = matchMedia('(hover: none) and (pointer: coarse)').matches; } catch (e) {}
window.PhoneSnd = { phone, audio: AUDIO };
if (!phone) return;
// saved "off" values are read as "on"
const ON = { 'atlas-sfx': '1', 'wyrm-mute': '0', 'atlas-hist-bgm': '1' };
try {
  const ls = window.localStorage, get = Storage.prototype.getItem;
  Storage.prototype.getItem = function (k) {
    if (this === ls && Object.prototype.hasOwnProperty.call(ON, k)) return ON[k];
    return get.apply(this, arguments);
  };
} catch (e) {}
// the toggles (menu bars / header bars of the portal and the games, the rules-tour speaker, Historia's BGM,
// and the sound rows of the settings dialogs: puzzle games, and the card games whose sound button lives there)
const HIDE = [
  '#sndBtn', '#sfxBtn', '#atlasSnd', '#btnSound', '#btnSnd', '#gSnd', 'button#snd',
  '.rgd-act .sfx', '.hs-mute',
  '#sound-toggle-button', '#sound-toggle', '#mobile-mute-btn', '#pc-mute-btn',
  '#setBody .set[data-k=sound]', 'label.sw:has(> input[data-k=snd])', '#setBody .rl:has(input[data-k=sound])',
];
const de = document.documentElement;
de.classList.add('phone-snd');
const st = document.createElement('style'); st.id = 'phonesnd-css';
// one rule per selector: a selector the browser does not know (:has on old Safari) drops only its own rule
st.textContent = HIDE.map(s => 'html.phone-snd ' + s + '{display:none!important}').join('\n');
(document.head || de).appendChild(st);
})();
