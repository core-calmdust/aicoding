/* =====================================================================
   Pinball — sound. Every mechanical sound is synthesised (no samples): coils, rubbers, steel on steel, the ball rolling
   on wood, on clear plastic and on wire, each placed left/right by where it happens, through a small cabinet reverb.
   The rules' award sounds are tuned chimes (the table's key). The music is a file (per table), looped with a crossfade.
   ===================================================================== */
(function (root) {
  'use strict';
  function PinAudio(api) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    let ctx = null, master, sfx, mus, rev, revIn, noiseB, unlocked = false, musicBuf = null, musicSrc = null, musicGain = null, musicOn = true, musicWant = false;
    const T = api.T, W = T.W;
    const VOL = { sfx: +(localStorage.getItem('pin-sfx') || .9), mus: +(localStorage.getItem('pin-mus') || .55) };

    function init() {
      if (ctx) return; ctx = new AC({ latencyHint: 'interactive' });
      master = ctx.createGain(); master.gain.value = 1;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .15;
      master.connect(comp); comp.connect(ctx.destination);
      sfx = ctx.createGain(); sfx.gain.value = VOL.sfx; sfx.connect(master);
      mus = ctx.createGain(); mus.gain.value = VOL.mus; mus.connect(master);
      // a short, dark reverb (the cabinet and the room)
      rev = ctx.createConvolver(); rev.buffer = impulse(.9, 3.2); revIn = ctx.createGain(); revIn.gain.value = .22; revIn.connect(rev); const rf = ctx.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 3800; rev.connect(rf); rf.connect(sfx);
      noiseB = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      rollInit();
      loadMusic();
    }
    function impulse(sec, decay) { const n = Math.round(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay) * (i < 40 ? i / 40 : 1); } return b; }
    // an output chain for one sound: gain → pan → sfx (+ a send to the reverb)
    function out(x, g, wet) {
      const gn = ctx.createGain(); gn.gain.value = g;
      let node = gn;
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = x == null ? 0 : Math.max(-.8, Math.min(.8, (x / W - .5) * 1.5)); gn.connect(p); node = p; }
      node.connect(sfx); if (wet) { const s = ctx.createGain(); s.gain.value = wet; node.connect(s); s.connect(revIn); }
      return gn;
    }
    function env(param, t, a, peak, d, end) { param.cancelScheduledValues(t); param.setValueAtTime(end != null ? 0 : 0, t); param.linearRampToValueAtTime(peak, t + a); param.exponentialRampToValueAtTime(Math.max(1e-4, end || 1e-4), t + a + d); }
    function noise(dest, t, dur, type, f, q, g, a, d) {
      const s = ctx.createBufferSource(); s.buffer = noiseB; s.loop = true; const ofs = Math.random() * 1.5;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || .7;
      const e = ctx.createGain(); env(e.gain, t, a || .001, g, d || dur);
      s.connect(fl); fl.connect(e); e.connect(dest); s.start(t, ofs, dur + .05); return { s, fl, e };
    }
    function tone(dest, t, type, f0, f1, g, a, d, slide) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + (slide || d));
      const e = ctx.createGain(); env(e.gain, t, a || .002, g, d); o.connect(e); e.connect(dest); o.start(t); o.stop(t + a + d + .05); return o;
    }
    // a struck metal part: a few inharmonic partials
    function metal(dest, t, f, g, d) { [1, 2.76, 5.4, 8.93].forEach((k, i) => tone(dest, t, 'sine', f * k, null, g / (1 + i * 1.6), .0008, d / (1 + i * .7))); }

    /* ---------------- the sounds ---------------- */
    const last = {};
    const rate = (k, dt) => { const n = ctx.currentTime; if (last[k] && n - last[k] < dt) return false; last[k] = n; return true; };
    const S = {
      flip(side, on, x) {
        const t = ctx.currentTime, o = out(x, 1, .25);
        if (on) { noise(o, t, .06, 'lowpass', 900, .8, .9, .001, .05); tone(o, t, 'sine', 120, 55, .8, .001, .07); noise(o, t + .012, .03, 'bandpass', 3200, 2, .25, .001, .02); }
        else { noise(o, t, .04, 'lowpass', 1400, .8, .35, .001, .035); tone(o, t, 'sine', 90, 60, .3, .001, .04); }
      },
      flipStop(v, x) { if (!rate('fs' + x, .05)) return; const t = ctx.currentTime, o = out(x, Math.min(1, v / 40) * .5, .15); noise(o, t, .03, 'bandpass', 1800, 1.5, .6, .001, .025); },
      bumper(x) {
        const t = ctx.currentTime, o = out(x, 1, .35);
        tone(o, t, 'sine', 160, 70, 1, .001, .09); noise(o, t, .09, 'lowpass', 1800, .7, .8, .001, .08);
        noise(o, t + .004, .05, 'bandpass', 4200, 3, .35, .001, .04); metal(o, t + .002, 830, .12, .18);
      },
      sling(x) { const t = ctx.currentTime, o = out(x, 1, .3); tone(o, t, 'sine', 140, 60, .8, .001, .08); noise(o, t, .07, 'bandpass', 1300, 1.2, .9, .001, .06); noise(o, t + .01, .04, 'highpass', 3500, .7, .2, .001, .03); },
      target(x, v) { const t = ctx.currentTime, o = out(x, Math.min(1, .4 + v / 2500), .2); noise(o, t, .04, 'bandpass', 2400, 2.5, .7, .001, .03); tone(o, t, 'triangle', 620, 420, .25, .001, .05); },
      drop(x) { const t = ctx.currentTime, o = out(x, 1, .25); noise(o, t, .05, 'bandpass', 1600, 2, .7, .001, .04); tone(o, t + .02, 'sine', 180, 90, .5, .001, .07); },
      dropReset(x) { const t = ctx.currentTime, o = out(x, .9, .3); tone(o, t, 'sine', 110, 50, .9, .001, .12); noise(o, t, .1, 'lowpass', 900, .7, .7, .001, .09); },
      rollover(x) { if (!rate('ro', .03)) return; const t = ctx.currentTime, o = out(x, .5, .1); noise(o, t, .02, 'bandpass', 3000, 3, .6, .001, .015); tone(o, t, 'square', 1900, null, .04, .001, .01); },
      spinner(x) { const t = ctx.currentTime, o = out(x, .55, .15); noise(o, t, .018, 'bandpass', 5200, 4, .7, .0005, .012); metal(o, t, 2200, .05, .04); },
      gate(x) { if (!rate('gate', .08)) return; const t = ctx.currentTime, o = out(x, .5, .2); metal(o, t, 1300, .18, .12); },
      scoop(x) { const t = ctx.currentTime, o = out(x, 1, .4); tone(o, t, 'sine', 95, 45, 1, .002, .16); noise(o, t, .12, 'lowpass', 700, .8, .8, .002, .1); metal(o, t + .01, 300, .15, .25); },
      eject(x) { const t = ctx.currentTime, o = out(x, 1, .35); tone(o, t, 'sine', 130, 60, 1, .001, .1); noise(o, t, .08, 'lowpass', 1500, .7, .9, .001, .07); },
      kicker(x) { this.eject(x); },
      metalHit(x, v) { if (!rate('mh', .02)) return; const k = Math.min(1, v / 3000); if (k < .04) return; const t = ctx.currentTime, o = out(x, .2 + k * .8, .3); metal(o, t, 1500 + Math.random() * 500, .25, .1 + k * .25); noise(o, t, .02, 'highpass', 4000, .7, .3 * k, .0005, .015); },
      rubberHit(x, v) { if (!rate('rh', .03)) return; const k = Math.min(1, v / 2500); if (k < .05) return; const t = ctx.currentTime, o = out(x, .3 + k * .7, .2); tone(o, t, 'sine', 220, 120, .5 * k, .001, .05); noise(o, t, .03, 'lowpass', 1100, .7, .5 * k, .001, .025); },
      woodHit(x, v) { if (!rate('wh', .03)) return; const k = Math.min(1, v / 2500); if (k < .05) return; const t = ctx.currentTime, o = out(x, .3 + k * .7, .25); tone(o, t, 'triangle', 340, 200, .35 * k, .001, .05); noise(o, t, .03, 'bandpass', 900, 1.2, .6 * k, .001, .03); },
      plasticHit(x, v) { if (!rate('ph', .03)) return; const k = Math.min(1, v / 2500); if (k < .05) return; const t = ctx.currentTime, o = out(x, .3 + k * .6, .25); noise(o, t, .03, 'bandpass', 2600, 2, .6 * k, .001, .03); tone(o, t, 'triangle', 900, 700, .12 * k, .001, .04); },
      ballHit(x, v) { if (!rate('bb', .02)) return; const k = Math.min(1, v / 2000); const t = ctx.currentTime, o = out(x, .3 + k * .7, .3); metal(o, t, 2600, .3 * k + .05, .12); },
      land(x, v) { if (!rate('ld', .05)) return; const k = Math.min(1, v / 1500); if (k < .1) return; const t = ctx.currentTime, o = out(x, k, .25); tone(o, t, 'sine', 120, 60, .8, .001, .08); noise(o, t, .05, 'lowpass', 1300, .7, .6, .001, .04); },
      drain() { const t = ctx.currentTime, o = out(W * .45, .9, .5); tone(o, t, 'sine', 80, 40, 1, .002, .25); noise(o, t, .2, 'lowpass', 600, .7, .6, .002, .18); },
      plungePull() { const t = ctx.currentTime, o = out(W * .95, .35, .1); noise(o, t, .25, 'bandpass', 700, 4, .25, .05, .2); },
      plunge(k) { const t = ctx.currentTime, o = out(W * .95, .5 + k * .5, .3); noise(o, t, .05, 'lowpass', 2000, .7, .9, .001, .04); tone(o, t, 'sine', 150, 70, .7, .001, .06); metal(o, t + .005, 700, .1, .2); },
      nudge() { const t = ctx.currentTime, o = out(null, .9, .4); tone(o, t, 'sine', 70, 40, 1, .003, .18); noise(o, t, .12, 'lowpass', 400, .7, .8, .002, .1); },
      tilt() { const t = ctx.currentTime, o = out(null, 1, .6); for (let i = 0; i < 3; i++) tone(o, t + i * .16, 'sawtooth', 110, 104, .35, .005, .14); },
      // awards: chimes in the table's key (D major), brighter for bigger awards
      chime(n, lvl) { const t = ctx.currentTime, o = out(null, .55, .5); const notes = [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66]; const seq = { s: [0, 2], m: [0, 2, 4], l: [0, 2, 4, 6], x: [0, 2, 4, 6, 4, 6] }[lvl || 's']; seq.forEach((k, i) => { const f = notes[(k + (n || 0)) % notes.length]; const tt = t + i * .085; tone(o, tt, 'sine', f, null, .32, .002, .9); tone(o, tt, 'sine', f * 2, null, .08, .002, .5); tone(o, tt, 'triangle', f * 3.01, null, .03, .002, .25); }); },
      bell(f, g) { const t = ctx.currentTime, o = out(null, g || .5, .6); metal(o, t, f || 880, .4, 1.6); },
      whoosh() { const t = ctx.currentTime, o = out(null, .6, .4); const n = noise(o, t, .7, 'bandpass', 400, 1.2, .6, .25, .45); n.fl.frequency.exponentialRampToValueAtTime(3200, t + .6); },
      // the round's last seconds: a clockwork tick
      tick() { const t = ctx.currentTime, o = out(null, .4, .2); metal(o, t, 2600, .16, .07); tone(o, t, 'square', 1900, null, .04, .001, .025); },
      // a solenoid throwing a part (the diverter, the dome's doors, the comet rising): a hard clack and a short metal ring
      coil(x, k) { if (!rate('coil' + x, .08)) return; const t = ctx.currentTime, o = out(x, .7 * (k || 1), .25); noise(o, t, .03, 'bandpass', 1500, 1.6, .9, .0005, .025); tone(o, t, 'sine', 150, 80, .55, .001, .05); metal(o, t + .004, 980, .08, .14); },
      // a geared motor (the comet's carriage starting, the orrery's arm): a short whirring rise
      motor(x, d) { const t = ctx.currentTime, o = out(x, .35, .25), D = d || .5; const os = tone(o, t, 'sawtooth', 70, 140, .12, .05, D, D); const n = noise(o, t, D, 'bandpass', 900, 3, .18, .05, D * .8); n.fl.frequency.exponentialRampToValueAtTime(1800, t + D); },
      // the magnet catching: a low hum that swells, a clank as the ball meets the bell
      magnet(x) { const t = ctx.currentTime, o = out(x, .9, .4); tone(o, t, 'sine', 100, 100, .35, .02, .55); tone(o, t, 'triangle', 200, 196, .12, .02, .5); metal(o, t + .02, 1250, .22, .3); noise(o, t, .04, 'lowpass', 1400, .7, .6, .001, .03); },
      // the orrery's ride: the arm's gears whirr up and round and down
      ride(x, d) { const t = ctx.currentTime, o = out(x, .5, .35), D = d || 3.4; const a = ctx.createOscillator(); a.type = 'sawtooth'; a.frequency.setValueAtTime(60, t); a.frequency.linearRampToValueAtTime(150, t + D * .5); a.frequency.linearRampToValueAtTime(70, t + D); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 2; const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.12, t + .3); e.gain.setValueAtTime(.12, t + D - .4); e.gain.linearRampToValueAtTime(0, t + D); a.connect(f); f.connect(e); e.connect(o); a.start(t); a.stop(t + D + .1); for (let k = 0; k < 8; k++) metal(o, t + .25 + k * (D - .5) / 8, 3000 + k * 120, .025, .05); },
      // a ball taken into the dome (a deep clunk, the ball rolling away inside) and one let back out
      locked(x) { const t = ctx.currentTime, o = out(x, 1, .45); tone(o, t, 'sine', 90, 40, .9, .002, .2); noise(o, t, .12, 'lowpass', 600, .7, .7, .002, .1); const n = noise(o, t + .12, .8, 'bandpass', 500, 2, .22, .05, .7); n.fl.frequency.exponentialRampToValueAtTime(220, t + .9); metal(o, t + .9, 700, .1, .3); },
      rumble(d) { const t = ctx.currentTime, o = out(null, .8, .5); tone(o, t, 'sine', 48, 38, .9, .2, d || 1.4); noise(o, t, d || 1.4, 'lowpass', 160, .7, .5, .2, d || 1.4); },
    };

    /* ---------------- the ball rolling: one voice per ball, noise shaped by speed and surface ---------------- */
    const voices = new Map();
    function rollInit() {}
    function rollVoice(id) {
      let v = voices.get(id); if (v) return v;
      const s = ctx.createBufferSource(); s.buffer = noiseB; s.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; lp.Q.value = .8;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 6;
      const gL = ctx.createGain(); gL.gain.value = 0; const gW = ctx.createGain(); gW.gain.value = 0;
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      s.connect(lp); lp.connect(gL); s.connect(bp); bp.connect(gW);
      const dst = pan || sfx; gL.connect(dst); gW.connect(dst); if (pan) pan.connect(sfx);
      s.start(0, Math.random() * 1.5); v = { s, lp, bp, gL, gW, pan }; voices.set(id, v); return v;
    }
    function rollUpdate() {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime, seen = new Set();
      api.world.balls.forEach(b => {
        if (b.mode === 'gone') return; seen.add(b.id); const v = rollVoice(b.id);
        const sp = Math.hypot(b.vx, b.vy), k = Math.min(1, sp / 2200);
        const onRail = b.mode === 'rail', wire = onRail && b.rail && (b.rail.wire || (b.rail.wireFrom != null && b.s / b.rail.len > b.rail.wireFrom));
        const air = !onRail && b.z > 1.5, held = b.mode === 'held';
        const us = onRail ? Math.min(1, Math.abs(b.u || 0) / 2200) : k;
        const wood = held || air ? 0 : (onRail ? (wire ? .05 : .5) : 1) * (.05 + us * .95) * .5;
        const wr = held ? 0 : wire ? .35 * us : 0;
        v.gL.gain.setTargetAtTime(wood, t, .03); v.gW.gain.setTargetAtTime(wr, t, .03);
        v.lp.frequency.setTargetAtTime((onRail ? 900 : 260) + us * (onRail ? 1800 : 900), t, .04);
        v.bp.frequency.setTargetAtTime(2200 + us * 2200, t, .05);
        if (v.pan) v.pan.pan.setTargetAtTime(Math.max(-.8, Math.min(.8, (b.x / W - .5) * 1.5)), t, .05);
      });
      voices.forEach((v, id) => { if (!seen.has(id)) { v.gL.gain.setTargetAtTime(0, t, .05); v.gW.gain.setTargetAtTime(0, t, .05); setTimeout(() => { try { v.s.stop(); } catch (e) {} }, 400); voices.delete(id); } });
    }

    /* ---------------- music: decoded, looped with a crossfade ---------------- */
    const MUSIC = (api.theme && api.theme.music) || ('audio/bgm-' + T.meta.name + '.mp3');
    function loadMusic() { fetch(MUSIC).then(r => r.ok ? r.arrayBuffer() : null).then(a => a && new Promise((res, rej) => ctx.decodeAudioData(a, res, rej))).then(b => { musicBuf = b; if (musicWant) startMusic(); }).catch(() => {}); }
    let loopTimer = null;
    function startMusic(at) {
      if (!musicBuf || !musicOn) return; stopMusic(.6);
      const play = (when, fadeIn) => {
        const s = ctx.createBufferSource(); s.buffer = musicBuf; const g = ctx.createGain(); g.gain.setValueAtTime(fadeIn ? 0 : 1, when); if (fadeIn) g.gain.linearRampToValueAtTime(1, when + fadeIn);
        s.connect(g); g.connect(mus); s.start(when); musicSrc = s; musicGain = g;
        const XF = 1.2, next = when + musicBuf.duration - XF;
        g.gain.setValueAtTime(1, next); g.gain.linearRampToValueAtTime(0, next + XF);
        clearTimeout(loopTimer); loopTimer = setTimeout(() => play(next, XF), Math.max(0, (next - ctx.currentTime - .5) * 1000));
      };
      play(ctx.currentTime + .05, at || 1.2);
    }
    function stopMusic(fade) { clearTimeout(loopTimer); if (musicSrc) { const g = musicGain, s = musicSrc, t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + (fade || .4)); try { s.stop(t + (fade || .4) + .05); } catch (e) {} musicSrc = null; } }

    /* ---------------- the events from the physics ---------------- */
    const ballX = id => { const b = api.world.balls.find(q => q.id === id); return b ? b.x : null; };
    const devX = id => { const d = T.bumpers.find(q => q.id === id) || T.targets.find(q => q.id === id) || T.drops.find(q => q.id === id) || T.rollovers.find(q => q.id === id); return d ? (d.x != null ? d.x : (d.a[0] + d.b[0]) / 2) : null; };
    return {
      unlock() { init(); if (ctx.state !== 'running') ctx.resume(); unlocked = true; },
      play(n, o) { if (!ctx || !unlocked) return; o = o || {}; if (S[n]) S[n](o.x != null ? o.x : o.n, o.v != null ? o.v : o.lvl); },
      chime(n, lvl) { if (ctx && unlocked) S.chime(n, lvl); },
      flip(side, on) { if (!ctx || !unlocked) return; S.flip(side, on, side === 'left' ? W * .3 : W * .62); },
      music(on) { musicWant = on !== false; if (!ctx) return; if (musicWant) { if (!musicSrc) startMusic(); } else stopMusic(1.2); },
      pause(p) { if (!ctx) return; if (p) ctx.suspend(); else ctx.resume(); },
      setVol(k, v) { VOL[k] = v; localStorage.setItem('pin-' + k, v); if (k === 'sfx' && sfx) sfx.gain.value = v; if (k === 'mus' && mus) mus.gain.value = v; },
      get vol() { return VOL; },
      event(e) {
        if (!ctx || !unlocked) return;
        const x = e.x != null ? e.x : ballX(e.ball);
        switch (e.type) {
          case 'sw':
            if (e.dev === 'bumper') S.bumper(e.x); else if (e.dev === 'sling') S.sling(x); else if (e.dev === 'target') S.target(devX(e.id), e.v || 800);
            else if (e.dev === 'drop') S.drop(devX(e.id)); else if (e.dev === 'rollover') S.rollover(devX(e.id)); else if (e.dev === 'spinner') S.spinner(30);
            else if (e.dev === 'scoop') S.scoop(x); else if (e.dev === 'kicker' && e.fired) S.kicker(x);
            else if (e.dev === 'mover') S.target(x, (e.v || 800) * 1.2); else if (e.dev === 'magnet') S.magnet(x); break;
          case 'diverter': S.coil(80); break;
          case 'lift': S.coil(238, e.on ? 1 : .6); break;
          case 'mover': S.coil(238, e.on ? .8 : .5); if (e.on) S.motor(238, .45); break;
          case 'carry': S.ride(x, 3.4); break;
          case 'locked': S.locked(238); break;
          case 'hit': { const v = e.v || 0; if (e.snd === 'metal') S.metalHit(x, v); else if (e.snd === 'rubber') S.rubberHit(x, v); else if (e.snd === 'plastic') S.plasticHit(x, v); else if (e.snd === 'ball') S.ballHit(x, v); else if (e.snd === 'flipper') S.rubberHit(x, v * .8); else if (e.snd === 'wood') S.woodHit(x, v); break; }
          case 'flipStop': { const f = T.flippers.find(q => q.id === e.id); S.flipStop(e.v, f ? f.x : null); break; }
          case 'gate': S.gate(x); break;
          case 'dropReset': S.dropReset(devX(e.id)); break;
          case 'eject': S.eject(x); break;
          case 'land': S.land(x, e.v); break;
          case 'drain': S.drain(); break;
          case 'plunge': S.plunge(e.k); break;
          case 'launch': S.plunge(1); break;
        }
      },
      tick() { rollUpdate(); },
    };
  }
  root.PinAudio = PinAudio;
})(typeof self !== 'undefined' ? self : this);
