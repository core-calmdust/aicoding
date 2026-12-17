/* BIT8YTE — demos for the stack with the newer machines (CS.DEMOS.multi, after js/core/demos-multi2.js and the machines'
   own demo files), in the line of Saitone and toriena (こあ 2026-12-16: electronica, not game music), one pair of machines
   a song, each machine with its own job and every section a different set of voices. The voices are the ones the
   machines' own demos tuned (copied here, VOICES), the notes written for the pair.
     X68K + GG    BIT8YTER        chiptronica, G minor, 150 BPM: the Game Gear starts alone (a bouncing hook, chords
                                  spun at 60 Hz, a noise kit), the X68000's OPM and PCM8 take over (a growl bass, stabs,
                                  quartz pings, a sung theme whose echo the Game Gear throws left and right); the Freeze
                                  is the Game Gear's again.
     SFC + PC-88  LINEN ECHO      downtempo electronica, A minor, 112 BPM: the PC-88 alone at first (glass pings, SSG
                                  chords), then the SNES's samples in its echo — chopped keys, plucks, a synth bass, its
                                  kit — a sampled lead answered by the PC-88's FM; in the Phosphor the PC-88 alone again,
                                  its FM bass and an SSG kit, the SNES's choir only in the echo.
     AES + PC-98  PETAL RELAY     glitch house, B minor, ≈ 129 BPM: the two Yamaha machines trading the theme two bars at
                                  a time (each answered by the other's SSG echo on the other side), the AES's ADPCM kit
                                  with the PC-98's rhythm section between its hits, stutter keys left and right, a buzz
                                  break, then the two leads together in thirds.
   Written with the tools of js/core/demos.js (CS.demoSong, CS.demoCell) and js/core/demos-fc.js (CS.demoPat). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones, cellLine = CS.demoCell;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
// the voices, taken from the machines' own demos when these songs were written (Mint Circuit, Amber Phosphor, Lilac Window,
// Petal Engine, Quartz Garden, Glass Atrium) and kept here as they were then, so a later
// change to those songs does not change these: 'machine/name' → the instrument
const VOICES = {
  "x68k/Lead": {"color":"#ff6b8b","kind":"fm4","name":"Lead","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":16,"rel":-1},"duty":{"v":[6,5,4,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":1,"lfo":5,"ops":[{"ar":31,"dr":5,"sr":1,"rr":8,"sl":2,"tl":29,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":1,"rr":8,"sl":2,"tl":37,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":12,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "x68k/Harmony": {"color":"#5aa9ff","kind":"fm4","name":"Harmony","layers":[{"from":0,"name":"Normal","vol":{"v":[13],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":18,"rel":-1},"duty":{"v":[3],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":1,"lfo":5,"ops":[{"ar":31,"dr":5,"sr":1,"rr":8,"sl":2,"tl":29,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":1,"rr":8,"sl":2,"tl":37,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":12,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "x68k/Echo": {"color":"#66e0ff","kind":"fm4","name":"Echo","layers":[{"from":0,"name":"Normal","vol":{"v":[12,12,11,11,10,9,9,8,7,5,3,0],"loop":-1,"rel":8},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":18,"rel":-1},"duty":{"v":[2],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":1,"lfo":5,"ops":[{"ar":31,"dr":5,"sr":1,"rr":8,"sl":2,"tl":29,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":1,"rr":8,"sl":2,"tl":37,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":12,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "x68k/Quartz ping": {"color":"#7be07b","kind":"fm4","name":"Quartz ping","layers":[{"from":0,"name":"Normal","vol":{"v":[15,9,13,7,10,5,6,2,3,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":4,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":18,"sr":10,"rr":10,"sl":9,"tl":30,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":15,"sr":9,"rr":10,"sl":8,"tl":5,"ml":2,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":20,"sr":12,"rr":10,"sl":10,"tl":40,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":15,"sr":9,"rr":10,"sl":8,"tl":12,"ml":4,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}},{"from":116,"name":"Flick","vol":{"v":[15,9,13,7,10,5,6,2,3,0],"loop":-1,"rel":-1},"arp":{"v":[12,12,0],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":4,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":18,"sr":10,"rr":10,"sl":9,"tl":30,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":15,"sr":9,"rr":10,"sl":8,"tl":5,"ml":2,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":20,"sr":12,"rr":10,"sl":10,"tl":40,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":15,"sr":9,"rr":10,"sl":8,"tl":12,"ml":4,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}}]},
  "x68k/Glass": {"color":"#ff8fa3","kind":"fm4","name":"Glass","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":3,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":16,"sr":9,"rr":9,"sl":8,"tl":34,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":13,"sr":7,"rr":9,"sl":6,"tl":6,"ml":1,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":18,"sr":10,"rr":9,"sl":9,"tl":44,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":14,"sr":8,"rr":9,"sl":6,"tl":15,"ml":2,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}},{"from":116,"name":"Flick","vol":{"v":[15],"loop":-1,"rel":-1},"arp":{"v":[12,12,0],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":3,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":16,"sr":9,"rr":9,"sl":8,"tl":34,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":13,"sr":7,"rr":9,"sl":6,"tl":6,"ml":1,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":18,"sr":10,"rr":9,"sl":9,"tl":44,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":14,"sr":8,"rr":9,"sl":6,"tl":15,"ml":2,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}}]},
  "x68k/Stutter stab": {"color":"#ffb347","kind":"fm4","name":"Stutter stab","layers":[{"from":0,"name":"Normal","vol":{"v":[15,9,14,8,12,7,10,6,7,4,5,2,3,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[5,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":2,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":12,"sr":4,"rr":8,"sl":5,"tl":38,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":9,"sr":4,"rr":9,"sl":3,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":14,"sr":6,"rr":9,"sl":7,"tl":46,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":9,"sr":4,"rr":9,"sl":3,"tl":16,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "x68k/Growl bass": {"color":"#9d8cff","kind":"fm4","name":"Growl bass","layers":[{"from":0,"name":"Normal","vol":{"v":[15,15,15,14,14,13,13,12],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":12,"sr":5,"rr":10,"sl":5,"tl":30,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":2,"rr":10,"sl":2,"tl":4,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":10,"sr":4,"rr":10,"sl":4,"tl":50,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":2,"rr":10,"sl":2,"tl":14,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0}]}},{"from":116,"name":"Growl","vol":{"v":[15,15,15,14,14,13,13,12],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[9,7,5,4,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":12,"sr":5,"rr":10,"sl":5,"tl":30,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":2,"rr":10,"sl":2,"tl":4,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":10,"sr":4,"rr":10,"sl":4,"tl":50,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":2,"rr":10,"sl":2,"tl":14,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "x68k/60 Hz chord": {"color":"#ffa94d","kind":"fm4","name":"60 Hz chord","layers":[{"from":0,"name":"Normal","vol":{"v":[14,11,13,10,12,9,10,8,7,8,6,4,5,2,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":6,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":8,"sr":2,"rr":9,"sl":3,"tl":34,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":4,"sr":1,"rr":9,"sl":2,"tl":8,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":8,"sr":2,"rr":9,"sl":3,"tl":44,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":4,"sr":1,"rr":9,"sl":2,"tl":14,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0}]},"cspd":1,"cdir":2}]},
  "x68k/Noise hat": {"color":"#4fd1c5","kind":"fm4","name":"Noise hat","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":7,"fb":0,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":0,"sr":0,"rr":15,"sl":0,"tl":127,"ml":1,"dt":0,"ks":0,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":0,"sr":0,"rr":15,"sl":0,"tl":127,"ml":1,"dt":0,"ks":0,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":0,"sr":0,"rr":15,"sl":0,"tl":127,"ml":1,"dt":0,"ks":0,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":20,"sr":14,"rr":13,"sl":4,"tl":4,"ml":1,"dt":0,"ks":0,"dt2":0,"am":0,"ssg":0}],"ne":29}},{"from":112,"name":"Open","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":7,"fb":0,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":0,"sr":0,"rr":15,"sl":0,"tl":127,"ml":1,"dt":0,"ks":0,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":0,"sr":0,"rr":15,"sl":0,"tl":127,"ml":1,"dt":0,"ks":0,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":0,"sr":0,"rr":15,"sl":0,"tl":127,"ml":1,"dt":0,"ks":0,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":10,"sr":6,"rr":9,"sl":4,"tl":4,"ml":1,"dt":0,"ks":0,"dt2":0,"am":0,"ssg":0}],"ne":27}}]},
  "x68k/PCM8": {"color":"#c2e66b","name":"PCM8","layers":[{"from":0,"name":"Normal","vol":{"v":[0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sms/Lead": {"color":"#ff6b8b","kind":"pulse","name":"Lead","layers":[{"from":0,"name":"Bounce","vol":{"v":[15,12,14,12,11,10,10,9,9,8,8,7,6,5,4,3,2,1,0],"loop":-1,"rel":10},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":10,"rel":-1},"duty":null,"d":2,"velVol":true,"curve":1},{"from":118,"name":"Bite","vol":{"v":[15,15,13,15,13,12,11,11,10,10,9,8,7,6,5,4,3,2,1,0],"loop":-1,"rel":11},"arp":{"v":[12,0],"loop":-1,"rel":-1},"pit":{"v":[0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":8,"rel":-1},"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sms/60 Hz chord": {"color":"#5aa9ff","kind":"pulse","name":"60 Hz chord","layers":[{"from":0,"name":"Normal","vol":{"v":[13,10,6,12,9,8,9,7,5,6,4,2,3,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"cspd":1,"cdir":2}]},
  "sms/Run": {"color":"#66e0ff","kind":"pulse","name":"Run","layers":[{"from":0,"name":"Normal","vol":{"v":[13,10,11,8,6,4,2,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sms/Glitter": {"color":"#7be07b","kind":"pulse","name":"Glitter","layers":[{"from":0,"name":"Normal","vol":{"v":[12,5,9,4,7,3,4,1,2,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sms/Bass": {"color":"#ff8fa3","kind":"pulse","name":"Bass","layers":[{"from":0,"name":"Normal","vol":{"v":[15,15,14,14,13,12,11,9,7,4,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1},{"from":116,"name":"Punch","vol":{"v":[15,15,15,14,14,13,12,11,9,7,4,0],"loop":-1,"rel":-1},"arp":{"v":[12,0],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sms/Kick": {"color":"#ffb347","kind":"noise","name":"Kick","layers":[{"from":0,"name":"Normal","vol":{"v":[15,13,10,7,4,2,0],"loop":-1,"rel":-1},"arp":{"v":[8,10,12,13,14],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sms/Snare": {"color":"#9d8cff","kind":"noise","name":"Snare","layers":[{"from":0,"name":"Normal","vol":{"v":[15,13,6,12,10,9,7,6,5,4,3,2,1,0],"loop":-1,"rel":-1},"arp":{"v":[2,1,0,0,1,1,2],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sms/Hat": {"color":"#ffa94d","kind":"noise","name":"Hat","layers":[{"from":0,"name":"Normal","vol":{"v":[12,5,2,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sms/Open hat": {"color":"#4fd1c5","kind":"noise","name":"Open hat","layers":[{"from":0,"name":"Normal","vol":{"v":[11,10,9,8,7,6,5,4,3,2,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sms/Zip": {"color":"#c2e66b","kind":"noise","name":"Zip","layers":[{"from":0,"name":"Normal","vol":{"v":[12,11,10,9,8,7,6,5,4,3,2,1,0],"loop":-1,"rel":-1},"arp":{"v":[6,5,4,3,2,1,0,-1,-2,-3,-4,-5,-6],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "sfc/Lead": {"kind":"brr","color":"#ff6b8b","name":"Lead","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":16,"rel":-1},"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":11,"kit":0,"adsr":1,"a":15,"d":6,"sl":5,"sr":0,"gain":127,"rel":18,"echo":1,"noi":0,"pmod":0,"sur":0}},{"from":116,"name":"Accent","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":14,"rel":-1},"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":11,"kit":0,"adsr":1,"a":15,"d":5,"sl":6,"sr":0,"gain":127,"rel":18,"echo":1,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Echo": {"kind":"brr","color":"#5aa9ff","name":"Echo","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":16,"rel":-1},"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":12,"kit":0,"adsr":1,"a":13,"d":5,"sl":4,"sr":8,"gain":127,"rel":19,"echo":1,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Stutter ping": {"kind":"brr","color":"#66e0ff","name":"Stutter ping","layers":[{"from":0,"name":"Normal","vol":{"v":[15,15,15,0,12,12,0,9,9,0,6,0,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":25,"kit":0,"adsr":1,"a":15,"d":2,"sl":2,"sr":17,"gain":127,"rel":22,"echo":1,"noi":0,"pmod":0,"sur":0}},{"from":116,"name":"Flick","vol":{"v":[15,15,15,0,12,12,0,9,9,0,6,0,0],"loop":-1,"rel":-1},"arp":{"v":[12,12,0],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":25,"kit":0,"adsr":1,"a":15,"d":2,"sl":2,"sr":17,"gain":127,"rel":22,"echo":1,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Octave grain": {"kind":"brr","color":"#7be07b","name":"Octave grain","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":{"v":[0,12],"loop":0,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":25,"kit":0,"adsr":1,"a":15,"d":3,"sl":1,"sr":21,"gain":127,"rel":24,"echo":1,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Pluck": {"kind":"brr","color":"#ff8fa3","name":"Pluck","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":22,"kit":0,"adsr":1,"a":15,"d":3,"sl":2,"sr":16,"gain":127,"rel":21,"echo":1,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/E.Piano chop": {"kind":"brr","color":"#ffb347","name":"E.Piano chop","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":16,"kit":0,"adsr":1,"a":15,"d":4,"sl":3,"sr":14,"gain":127,"rel":20,"echo":1,"noi":0,"pmod":0,"sur":0}},{"from":116,"name":"Stutter","vol":{"v":[15,15,0,15,13,0,11,0,9,0,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":16,"kit":0,"adsr":1,"a":15,"d":4,"sl":4,"sr":12,"gain":127,"rel":20,"echo":1,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Pump strings": {"kind":"brr","color":"#9d8cff","name":"Pump strings","layers":[{"from":0,"name":"Normal","vol":{"v":[5,8,10,12,13,14,15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":17,"kit":0,"adsr":1,"a":13,"d":6,"sl":6,"sr":9,"gain":127,"rel":21,"echo":1,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Choir chop": {"kind":"brr","color":"#ffa94d","name":"Choir chop","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":10,"rel":-1},"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":18,"kit":0,"adsr":1,"a":13,"d":5,"sl":5,"sr":12,"gain":127,"rel":21,"echo":1,"noi":0,"pmod":0,"sur":0}},{"from":116,"name":"Stutter","vol":{"v":[15,15,15,0,12,12,0,9,9,0,6,0,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":18,"kit":0,"adsr":1,"a":14,"d":5,"sl":6,"sr":10,"gain":127,"rel":21,"echo":1,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Synth bass": {"kind":"brr","color":"#4fd1c5","name":"Synth bass","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":21,"kit":0,"adsr":1,"a":15,"d":5,"sl":4,"sr":14,"gain":127,"rel":23,"echo":0,"noi":0,"pmod":0,"sur":0}},{"from":116,"name":"Blip","vol":{"v":[15],"loop":-1,"rel":-1},"arp":{"v":[12,0],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":21,"kit":0,"adsr":1,"a":15,"d":5,"sl":5,"sr":13,"gain":127,"rel":23,"echo":0,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Drum kit": {"kind":"brr","color":"#c2e66b","name":"Drum kit","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":0,"kit":1,"adsr":1,"a":15,"d":7,"sl":7,"sr":0,"gain":127,"rel":0,"echo":0,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Kit (echo)": {"kind":"brr","color":"#ffe066","name":"Kit (echo)","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":0,"kit":1,"adsr":1,"a":15,"d":7,"sl":7,"sr":0,"gain":127,"rel":0,"echo":1,"noi":0,"pmod":0,"sur":0}}]},
  "sfc/Noise rise": {"kind":"brr","color":"#e07bff","name":"Noise rise","layers":[{"from":0,"name":"Normal","vol":{"v":[8,11,13,15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"spc":{"smp":10,"kit":0,"adsr":1,"a":15,"d":4,"sl":2,"sr":20,"gain":127,"rel":24,"echo":1,"noi":1,"pmod":0,"sur":0}}]},
  "pc88/Lead": {"color":"#ff6b8b","kind":"fm4","name":"Lead","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":18,"rel":-1},"duty":{"v":[6,5,4,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":6,"sr":1,"rr":8,"sl":2,"tl":30,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":7,"sr":1,"rr":8,"sl":2,"tl":36,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":10,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc88/Glass ping": {"color":"#5aa9ff","kind":"fm4","name":"Glass ping","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":3,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":16,"sr":8,"rr":8,"sl":8,"tl":32,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":12,"sr":6,"rr":9,"sl":6,"tl":4,"ml":1,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":18,"sr":10,"rr":8,"sl":9,"tl":42,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":13,"sr":7,"rr":9,"sl":6,"tl":14,"ml":2,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}},{"from":116,"name":"Flick","vol":{"v":[15],"loop":-1,"rel":-1},"arp":{"v":[12,12,0],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":3,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":16,"sr":8,"rr":8,"sl":8,"tl":32,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":12,"sr":6,"rr":9,"sl":6,"tl":4,"ml":1,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":18,"sr":10,"rr":8,"sl":9,"tl":42,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":13,"sr":7,"rr":9,"sl":6,"tl":14,"ml":2,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc88/Stutter stab": {"color":"#66e0ff","kind":"fm4","name":"Stutter stab","layers":[{"from":0,"name":"Normal","vol":{"v":[15,9,14,8,12,7,10,6,7,4,5,2,3,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[5,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":2,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":12,"sr":4,"rr":8,"sl":5,"tl":38,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":9,"sr":4,"rr":9,"sl":3,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":14,"sr":6,"rr":9,"sl":7,"tl":46,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":9,"sr":4,"rr":9,"sl":3,"tl":16,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc88/Bite bass": {"color":"#7be07b","kind":"fm4","name":"Bite bass","layers":[{"from":0,"name":"Normal","vol":{"v":[15,15,15,14,14,13,13,12],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":15,"sr":6,"rr":10,"sl":6,"tl":28,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":3,"rr":10,"sl":2,"tl":4,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":10,"sr":4,"rr":10,"sl":4,"tl":52,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":3,"rr":10,"sl":2,"tl":14,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0}]}},{"from":116,"name":"Punch","vol":{"v":[15,15,15,14,14,13,13,12],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[8,5,3,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":15,"sr":6,"rr":10,"sl":6,"tl":28,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":3,"rr":10,"sl":2,"tl":4,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":10,"sr":4,"rr":10,"sl":4,"tl":52,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":3,"rr":10,"sl":2,"tl":14,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc88/Grain": {"color":"#ff8fa3","kind":"fm4","name":"Grain","layers":[{"from":0,"name":"Normal","vol":{"v":[13,6,11,5,9,4,7,3,5,2,3,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[0,6],"loop":0,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":6,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":4,"sr":0,"rr":10,"sl":1,"tl":28,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":2,"rr":10,"sl":2,"tl":6,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":4,"sr":0,"rr":10,"sl":1,"tl":34,"ml":2,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":2,"rr":10,"sl":2,"tl":12,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc88/60 Hz chord": {"color":"#ffb347","kind":"ay","name":"60 Hz chord","layers":[{"from":0,"name":"Normal","vol":{"v":[14,11,13,10,12,9,10,8,7,8,6,4,5,2,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":1,"cspd":1,"cdir":2}]},
  "pc88/Glitter": {"color":"#9d8cff","kind":"ay","name":"Glitter","layers":[{"from":0,"name":"Normal","vol":{"v":[13,7,11,6,9,5,6,2,3,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":1}]},
  "pc88/Echo": {"color":"#ffa94d","kind":"ay","name":"Echo","layers":[{"from":0,"name":"Normal","vol":{"v":[12,12,11,11,10,9,9,8,7,5,3,0],"loop":-1,"rel":8},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":18,"rel":-1},"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":1}]},
  "pc88/SSG kick": {"color":"#4fd1c5","kind":"ay","name":"SSG kick","layers":[{"from":0,"name":"Normal","vol":{"v":[15,15,14,12,10,8,6,4,2,0],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[64,-32,-32,-28,-24,-20,-16],"loop":-1,"rel":-1},"duty":{"v":[3,1],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":0.45,"ay":3,"np":24}]},
  "pc88/SSG snare": {"color":"#c2e66b","kind":"ay","name":"SSG snare","layers":[{"from":0,"name":"Normal","vol":{"v":[15,13,12,10,9,8,7,6,5,4,3,2,1,0],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[24,-16,-12],"loop":-1,"rel":-1},"duty":{"v":[3,2],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":0.45,"ay":3,"np":7}]},
  "pc88/SSG hat": {"color":"#ffe066","kind":"ay","name":"SSG hat","layers":[{"from":0,"name":"Normal","vol":{"v":[12,8,4,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.45,"ay":2,"np":1}]},
  "pc88/SSG open hat": {"color":"#e07bff","kind":"ay","name":"SSG open hat","layers":[{"from":0,"name":"Normal","vol":{"v":[12,11,11,10,10,9,8,7,6,4,2,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.45,"ay":2,"np":1}]},
  "pc88/SSG tick": {"color":"#ff6b8b","kind":"ay","name":"SSG tick","layers":[{"from":0,"name":"Normal","vol":{"v":[10,4,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.45,"ay":2,"np":3}]},
  "aes/Lead": {"color":"#ff6b8b","kind":"fm4","name":"Lead","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":16,"rel":-1},"duty":{"v":[6,5,4,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":1,"lfo":5,"ops":[{"ar":31,"dr":5,"sr":1,"rr":8,"sl":2,"tl":29,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":6,"sr":1,"rr":8,"sl":2,"tl":37,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":3,"sr":0,"rr":8,"sl":1,"tl":12,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "aes/Glass ping": {"color":"#66e0ff","kind":"fm4","name":"Glass ping","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":3,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":16,"sr":9,"rr":9,"sl":8,"tl":32,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":13,"sr":7,"rr":9,"sl":6,"tl":5,"ml":1,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":18,"sr":10,"rr":9,"sl":9,"tl":42,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":14,"sr":8,"rr":9,"sl":6,"tl":14,"ml":2,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}},{"from":116,"name":"Flick","vol":{"v":[15],"loop":-1,"rel":-1},"arp":{"v":[12,12,0],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":3,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":16,"sr":9,"rr":9,"sl":8,"tl":32,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":13,"sr":7,"rr":9,"sl":6,"tl":5,"ml":1,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":18,"sr":10,"rr":9,"sl":9,"tl":42,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":14,"sr":8,"rr":9,"sl":6,"tl":14,"ml":2,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}}]},
  "aes/Stutter stab": {"color":"#7be07b","kind":"fm4","name":"Stutter stab","layers":[{"from":0,"name":"Normal","vol":{"v":[15,9,14,8,12,7,10,6,7,4,5,2,3,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[5,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":2,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":12,"sr":4,"rr":8,"sl":5,"tl":38,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":9,"sr":4,"rr":9,"sl":3,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":14,"sr":6,"rr":9,"sl":7,"tl":46,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":9,"sr":4,"rr":9,"sl":3,"tl":16,"ml":1,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "aes/Growl bass": {"color":"#ff8fa3","kind":"fm4","name":"Growl bass","layers":[{"from":0,"name":"Normal","vol":{"v":[15,15,15,14,14,13,13,12],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":12,"sr":5,"rr":10,"sl":5,"tl":30,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":2,"rr":10,"sl":2,"tl":4,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":10,"sr":4,"rr":10,"sl":4,"tl":50,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":2,"rr":10,"sl":2,"tl":14,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0}]}},{"from":116,"name":"Growl","vol":{"v":[15,15,15,14,14,13,13,12],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[9,7,5,4,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":5,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":12,"sr":5,"rr":10,"sl":5,"tl":30,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":2,"rr":10,"sl":2,"tl":4,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":10,"sr":4,"rr":10,"sl":4,"tl":50,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":2,"rr":10,"sl":2,"tl":14,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "aes/60 Hz chord": {"color":"#ffb347","kind":"ay","name":"60 Hz chord","layers":[{"from":0,"name":"Normal","vol":{"v":[14,11,13,10,12,9,10,8,7,8,6,4,5,2,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":1,"cspd":1,"cdir":2}]},
  "aes/Glitter": {"color":"#9d8cff","kind":"ay","name":"Glitter","layers":[{"from":0,"name":"Normal","vol":{"v":[13,7,11,6,9,5,6,2,3,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":1}]},
  "aes/Echo": {"color":"#ffa94d","kind":"ay","name":"Echo","layers":[{"from":0,"name":"Normal","vol":{"v":[12,12,11,11,10,9,9,8,7,5,3,0],"loop":-1,"rel":8},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":16,"rel":-1},"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":1}]},
  "aes/Noise rise": {"color":"#c2e66b","kind":"ay","name":"Noise rise","layers":[{"from":0,"name":"Normal","vol":{"v":[13,9,6,3,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":2,"np":1}]},
  "aes/ADPCM": {"color":"#ffe066","name":"ADPCM","layers":[{"from":0,"name":"Normal","vol":{"v":[0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "pc98/Lead": {"color":"#ff6b8b","kind":"fm4","name":"Lead","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":20,"rel":-1},"duty":{"v":[5,4,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":4,"ams":0,"pms":1,"lfo":4,"ops":[{"ar":28,"dr":5,"sr":1,"rr":7,"sl":2,"tl":34,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":26,"dr":3,"sr":0,"rr":7,"sl":1,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":8,"sr":2,"rr":7,"sl":3,"tl":40,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":26,"dr":3,"sr":0,"rr":7,"sl":1,"tl":18,"ml":2,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc98/Harmony": {"color":"#5aa9ff","kind":"fm4","name":"Harmony","layers":[{"from":0,"name":"Normal","vol":{"v":[13],"loop":-1,"rel":-1},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":22,"rel":-1},"duty":{"v":[3],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":4,"ams":0,"pms":1,"lfo":4,"ops":[{"ar":28,"dr":5,"sr":1,"rr":7,"sl":2,"tl":34,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":26,"dr":3,"sr":0,"rr":7,"sl":1,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":8,"sr":2,"rr":7,"sl":3,"tl":40,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":26,"dr":3,"sr":0,"rr":7,"sl":1,"tl":18,"ml":2,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc98/Glass ping": {"color":"#66e0ff","kind":"fm4","name":"Glass ping","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":2,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":15,"sr":8,"rr":8,"sl":8,"tl":34,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":11,"sr":6,"rr":9,"sl":6,"tl":6,"ml":1,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":18,"sr":10,"rr":8,"sl":9,"tl":44,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":12,"sr":7,"rr":9,"sl":6,"tl":16,"ml":2,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}},{"from":116,"name":"Flick","vol":{"v":[15],"loop":-1,"rel":-1},"arp":{"v":[12,12,0],"loop":-1,"rel":-1},"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":2,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":15,"sr":8,"rr":8,"sl":8,"tl":34,"ml":2,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":11,"sr":6,"rr":9,"sl":6,"tl":6,"ml":1,"dt":1,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":18,"sr":10,"rr":8,"sl":9,"tl":44,"ml":1,"dt":0,"ks":2,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":12,"sr":7,"rr":9,"sl":6,"tl":16,"ml":2,"dt":-1,"ks":2,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc98/Stutter keys": {"color":"#7be07b","kind":"fm4","name":"Stutter keys","layers":[{"from":0,"name":"Normal","vol":{"v":[15,10,14,9,12,8,10,7,8,5,6,3,3,1,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[4,3,2,1,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":3,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":14,"sr":5,"rr":8,"sl":5,"tl":36,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":9,"sr":4,"rr":8,"sl":3,"tl":6,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":16,"sr":6,"rr":8,"sl":7,"tl":44,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":9,"sr":4,"rr":8,"sl":3,"tl":14,"ml":2,"dt":-1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc98/Round bass": {"color":"#ff8fa3","kind":"fm4","name":"Round bass","layers":[{"from":0,"name":"Normal","vol":{"v":[15,15,15,14,14,13,13,12],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":4,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":16,"sr":6,"rr":10,"sl":6,"tl":30,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":3,"rr":10,"sl":2,"tl":4,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":12,"sr":5,"rr":10,"sl":5,"tl":50,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":3,"rr":10,"sl":2,"tl":16,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0}]}},{"from":116,"name":"Punch","vol":{"v":[15,15,15,14,14,13,13,12],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":{"v":[7,4,2,0],"loop":-1,"rel":-1},"d":2,"velVol":true,"curve":1,"fm":{"alg":4,"fb":4,"ams":0,"pms":0,"lfo":0,"ops":[{"ar":31,"dr":16,"sr":6,"rr":10,"sl":6,"tl":30,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":3,"rr":10,"sl":2,"tl":4,"ml":1,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":12,"sr":5,"rr":10,"sl":5,"tl":50,"ml":2,"dt":0,"ks":1,"dt2":0,"am":0,"ssg":0},{"ar":31,"dr":5,"sr":3,"rr":10,"sl":2,"tl":16,"ml":1,"dt":1,"ks":1,"dt2":0,"am":0,"ssg":0}]}}]},
  "pc98/60 Hz chord": {"color":"#ffb347","kind":"ay","name":"60 Hz chord","layers":[{"from":0,"name":"Normal","vol":{"v":[14,11,13,10,12,9,10,8,7,8,6,4,5,2,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":1,"cspd":1,"cdir":2}]},
  "pc98/Echo": {"color":"#ffa94d","kind":"ay","name":"Echo","layers":[{"from":0,"name":"Normal","vol":{"v":[12,12,11,11,10,9,9,8,7,5,3,0],"loop":-1,"rel":8},"arp":null,"pit":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,-1,-2,-2,-2,-2,-1,1,2,2],"loop":20,"rel":-1},"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":1}]},
  "pc98/Buzz": {"color":"#4fd1c5","kind":"ay","name":"Buzz","layers":[{"from":0,"name":"Normal","vol":{"v":[15,15,15,15,15,15,15,15,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.4,"ay":4,"env":10,"envX":0}]},
  "pc98/SSG shaker": {"color":"#c2e66b","kind":"ay","name":"SSG shaker","layers":[{"from":0,"name":"Normal","vol":{"v":[8,11,12,10,7,3,0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":0.45,"ay":2,"np":2}]},
  "pc98/Rhythm": {"color":"#e07bff","kind":"opnar","name":"Rhythm","layers":[{"from":0,"name":"Normal","vol":{"v":[15],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
  "pc98/ADPCM": {"color":"#ff6b8b","name":"ADPCM","layers":[{"from":0,"name":"Normal","vol":{"v":[0],"loop":-1,"rel":-1},"arp":null,"pit":null,"duty":null,"d":2,"velVol":true,"curve":1}]},
};
// [[key, name], …] → [[key, a copy of the instrument], …] (id: the demo the voices came from)
const take = (hw, id, keys) => keys.map(([key, name]) => { const I = VOICES[hw + '/' + name]; if (!I) throw new Error('demos-multi3: no voice ' + hw + '/' + name); return [key, JSON.parse(JSON.stringify(I))]; });
const project = (title, I, song, units, pcm, master) => Object.assign({ v: 1, av: 2, hw: 'multi', title, author: 'BIT8YTE', copyright: '', chips: {}, insts: I, samples: [], songs: [song], units }, pcm ? { pcm } : {}, master ? { master } : {});
const note = (S, id, at, p, v, i, l, pan, fx) => S.add(id, at, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: pan == null ? null : pan, fx }, { i });
// the chord's colour over its root at or above lo: its 3rd, its 7th (a 6th chord's 6th; a sus or a triad a flat 7th), its 9th
const colour = (S, b, h, lo) => { const c = chordOf(S.chordAt(b, h)); let r = c.pc; while (r < lo) r += 12; const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 10; return [r + c.iv[1], r + sev, r + 14]; };
// a chord grid (X accent, x hit, - held) voiced over channels, one tone each (an FM channel plays one note); pans by channel
const spread = (S, ids, b, grid, o) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    const ps = colour(S, b, k >= 8, o.lo || 62);
    ids.forEach((id, j) => { if (id) note(S, id, b * 16 + k, ps[j], (g[k] === 'X' ? o.acc : o.v) * (j === 1 ? 0.92 : 1), o.i, l, o.pans ? o.pans[j] : null, o.fx); });
  }
};
// the same grid as one chord on one channel (a chord instrument spins it at 60 Hz)
const voiced = (S, id, b, grid, o) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    S.add(id, b * 16 + k, { s: 0, l, ps: colour(S, b, k >= 8, o.lo || 62), v: g[k] === 'X' ? o.acc : o.v, slur: false, port: 0, gate: 1, pan: o.pan == null ? null : o.pan, fx: o.fx }, { i: o.i });
  }
};
// the bass's root near lo, and a grid of it: R root · O octave · F fifth · B flat 7th · N the next chord's root · - held;
// a lower-case letter the softer; K / S (and others in o.hit) a drum cut into the line
const rootOf = (S, b, h, lo) => { let r = chordOf(S.chordAt(b, h)).pc; while (r < lo) r += 12; while (r >= lo + 12) r -= 12; return r; };
const bassGrid = (S, id, b, grid, o) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) {
    const c = g[k]; if (c === '.' || c === '-') continue;
    if (o.hit && o.hit[c]) { note(S, id, b * 16 + k, o.hit[c][1], o.hit[c][2], o.hit[c][0]); continue; }
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    const h = k >= 8, r = rootOf(S, b, h, o.lo), n = h || (S.ch[b] || []).length < 2 ? rootOf(S, b + 1, false, o.lo) : rootOf(S, b, true, o.lo);
    const p = { R: r, O: r + 12, F: r + 7, B: r + 10, N: n }[c.toUpperCase()]; if (p == null) continue;
    note(S, id, b * 16 + k, p, c === c.toLowerCase() ? (o.v || 100) : (o.acc || 120), o.i, l, null, c === c.toUpperCase() && o.accFx ? o.accFx : null);
  }
};
// the OPNA's rhythm section: one character strikes one or more of its drums
const hits = (S, id, b, grid, kit, i) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) { const d = kit[g[k]]; if (d) S.add(id, b * 16 + k, { s: 0, l: 1, ps: d[0], v: d[1], slur: false, port: 0, gate: 1, pan: null }, { i }); }
};
const side = k => (k % 2 ? 100 : -100);
// the kit (CS.pcmKit: kick 0, punch 1, snare 2, clap 3, rim 4, hat 5, open hat 6, shaker 7, toms 8 / 9, crash 10) and a
// reversed crash after it (11): the swell into a section
const kitRev = () => {
  const kit = CS.pcmKit(), crash = CS.pcmFloat(kit[10]), rev = Float32Array.from(crash).reverse(), sr = kit[10].sr;
  const pcm = kit.concat([{ name: 'Reverse cymbal', d: CS.pcmEncode(rev), sr, loop: -1, g: 0.7 }]);
  pcm[7].g = 0.8; pcm[4].g = 0.9;
  return { pcm, len: rev.length / sr };
};

/* =====================================================================================================================
   1. BiT8YTER — X68K + GG. Chiptronica, G minor, straight 16ths at 150 BPM (6 frames a 16th).
   The X68000: X1 quartz pings, then the lead · X2 the harmony in the Twin · X3 / X4 the stabs left and right · X5 glass
   cells · X6 the growl bass · X7 60 Hz chords, the lead's echo in the Twin · X8 the OPM's noise hat, open on the off-beat
   · XP1 kick · XP2 snare and clap · XP3 shaker · XP4 rim and toms · XP5 crash and the reversed cymbal.
   The Game Gear: T1 the hook, runs, the lead's echo hopping sides · T2 chords spun at 60 Hz, glitter · T3 its bass in the
   Boot and the Freeze, runs in the Twin · TN its noise kit in the Boot and the Freeze, hats.
   ===================================================================================================================== */
function tinLantern() {
  const { I, K } = eset([].concat(
    take('x68k', 'quartz', [['LEAD', 'Lead'], ['HARM', 'Harmony'], ['XECHO', 'Echo'], ['QPING', 'Quartz ping'], ['XGLASS', 'Glass'], ['XSTAB', 'Stutter stab'], ['XBASS', 'Growl bass'], ['XARP', '60 Hz chord'], ['NHAT', 'Noise hat'], ['PCM', 'PCM8']]),
    take('sms', 'mint', [['HOOK', 'Lead'], ['SPIN', '60 Hz chord'], ['RUN', 'Run'], ['GLIT', 'Glitter'], ['GBASS', 'Bass'], ['GKICK', 'Kick'], ['GSNARE', 'Snare'], ['GHAT', 'Hat'], ['GOHAT', 'Open hat'], ['ZIP', 'Zip']])));
  const S = Song({ name: 'lantern', title: 'BiT8YTER', t16: 6 });
  const P = 'Gm9 | Ebmaj7 | Bbmaj7 | F6 | Gm9 | Ebmaj7 | Cm9 | Dsus4 D7';
  S.chords(`Gm9 | Gm9 | Ebmaj7 | Dsus4 D7 | ${P} | ${P} | Ebmaj7 | Ebmaj7 | Cm9 | Dsus4 D7 | ${P} | Gm9 | Ebmaj7 | Cm9 | Dsus4 D7`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const fillBar = b => b === 11 || b === 19 || b === 31 || b === 35;
  const { pcm, len } = kitRev(), swell = Math.min(15, Math.round(len / (6 / 60)));
  // ---- the Game Gear's hook (T1): bouncing 16ths up the chord; in the Boot and again in the Tin ----
  const HK = ['g5/1 . /1 bb5/1 d6/1 . /1 f6/1 . /1 a6/2 f6/1 d6/1 . /1 bb5/2 a5/2', 'bb5/1 . /1 d6/1 f6/1 . /1 a6/1 . /1 d7/2 a6/1 f6/1 . /1 d6/2 f6/2',
    'g5/1 . /1 bb5/1 d6/1 . /1 g6/1 . /1 bb6/2 g6/1 d6/1 . /1 bb5/2 d6/2', 'a5/1 . /1 d6/1 g6/1 . /1 a6/1 . /1 c7/2 a6/1 f#6/1 . /1 d6/2 a5/2'];
  S.bars('T1', 0, HK, { i: K.HOOK, v: 104, acc: 120 });
  for (const e of S.raw.T1) e.pan = side(Math.floor(e.s / 4));
  S.bars('T1', 32, HK, { i: K.HOOK, v: 104, acc: 120 });
  // the runs: cells of five 16ths, hopping sides, before the lead
  let r5 = cellLine(S, 'T1', 4, 12, 'x.xx.', ['R', '5', '9', '3+', '7'], { lo: 67, i: K.RUN, v: 94, acc: 114, pan: side });
  // ---- the lead (X1): leaps and slides, the bars answering each other; its echo on the Game Gear hopping sides ----
  const LD = ['g6/2 d6/1 g6/1 . /1 a6/1 bb6/2 a6/1 g6/1 . /1 f6/1 d6/2 f6/2', 'g6/4 ^bb6/2 g6/1 . /1 d6/2 eb6/2 f6/2 g6/2',
    'f6/2 d6/1 f6/1 . /1 a6/1 bb6/2 a6/1 f6/1 . /1 d6/1 c6/2 d6/2', 'c6/4 ^d6/2 f6/1 . /1 a6/2 g6/2 f6/2 d6/2',
    'bb6/2 a6/1 bb6/1 . /1 d7/1 c7/2 bb6/1 a6/1 . /1 g6/1 f6/2 g6/2', 'bb6/4 ^d7/2 bb6/1 . /1 g6/2 f6/2 eb6/2 d6/2',
    'eb6/2 g6/1 bb6/1 . /1 d7/1 c7/2 bb6/1 g6/1 . /1 eb6/1 d6/2 c6/2', 'd6/4 ^a6/2 g6/1 . /1 f#6/2 a6/2 c7/2 d7/2'];
  S.bars('X1', 12, LD, { i: K.LEAD, v: 108, acc: 122 });
  S.bars('X1', 24, LD.map((t, k) => (k === 7 ? 'd6/4 ^a6/2 g6/1 . /1 f#6/2 a6/2 d7/2 f#7/2' : t)), { i: K.LEAD, v: 112, acc: 124 });
  S.echo('X1', 'T1', 12, 20, 3, { vs: 0.72, i: K.HOOK });
  for (const e of S.raw.T1) if (e.s >= 12 * 16 && e.s < 20 * 16) e.pan = side(Math.floor(e.s / 2));
  S.harm('X1', 'X2', 24, 32, [0, 2, 3, 5, 7, 9, 10], -2, { vs: 0.84, i: K.HARM, pan: 0 });
  S.echo('X1', 'X7', 24, 32, 3, { vs: 0.74, i: K.XECHO, pan: 100 });
  // the Twin: T1 the runs again, against the lead (fewer)
  cellLine(S, 'T1', 24, 32, 'x..x.', ['9', 'R+', '5', '3+'], { lo: 79, i: K.GLIT, v: 84, acc: 100, k0: r5, pan: side });
  // the Freeze: the Game Gear's glitter stutters on T1
  for (let b = 20; b < 24; b++) pat(S, 'T1', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 76, 4), ord: [0, 2, 1, 3], mask: b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x.....x...x.....', vel: [100, 90, 110], i: K.GLIT, l: b === 23 ? [1] : [2], fx: b === 23 ? {} : { rtg: 3 } });
  // ---- X1 before the lead: quartz pings in cycles of 13; in the Freeze the X68000 keeps only glass (X5) ----
  pat(S, 'X1', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 69, 6), ord: [0, 2, 4, 1, 3], oct: [0, 0, 12, 0, 0, 0, 12], mask: 'x.xX.x.xx.X.x', vel: [92, 84, 100, 88], i: K.QPING, l: [1, 2, 1] });
  pat(S, 'X1', 32, 36, { tones: (b, h) => tones(S.chordAt(b, h), 69, 6), ord: [0, 3, 1, 4, 2], oct: [0, 12, 0, 0, 12], mask: 'x.xX.x.xx.X.x', vel: [92, 84, 100, 88], i: K.QPING, l: [1, 2, 1] });
  let g5 = cellLine(S, 'X5', 12, 20, 'x..x..x', ['9', '5', 'R+', '3+'], { lo: 72, i: K.XGLASS, v: 82, acc: 102, pan: side });
  g5 = cellLine(S, 'X5', 20, 24, 'x.x..x.', ['9', 'R+', '5+', '3+'], { lo: 74, i: K.XGLASS, v: 90, acc: 110, k0: g5, pan: side });
  cellLine(S, 'X5', 24, 32, 'x..x..x', ['9', '5', 'R+', '3+'], { lo: 72, i: K.XGLASS, v: 80, acc: 100, k0: g5, pan: side });
  // ---- X3 / X4: the stabs (the chord's 3rd and 7th), left and right ----
  const ST = ['X-..x-..x-.x-.x.', '..x-..x-.x-..x-.', 'x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (let b = 4; b < BARS; b++) {
    const s = sec(b); if (s === 3) continue;
    spread(S, ['X3', 'X4', null], b, fillBar(b) ? '..X-..x-..x-x-x-' : ST[(b + (s === 2 || s === 4 ? 2 : 0)) % 4], { i: K.XSTAB, v: s === 2 || s === 4 ? 84 : 94, acc: 110, lo: 62, pans: [-100, 100] });
  }
  // ---- X6: the growl bass; T3 the Game Gear's in the Boot and the Freeze ----
  const BA = ['R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 R/1 F/1 . /1 O/1 N/1', 'R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 B/1 O/1 . /1 F/1 N/1'];
  const FILL = 'R/1! R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 O/1 O/1 O/1 N/1 N/1 N/1 N/1';
  for (let b = 4; b < BARS; b++) if (sec(b) !== 3) S.line('X6', b, fillBar(b) ? FILL : BA[b % 2], { i: K.XBASS, v: 104, acc: 124, lo: 31 });
  S.line('T3', 2, 'R/2! . /14', { i: K.GBASS, v: 100, acc: 120, lo: 43 });
  S.line('T3', 3, 'R/2! . /6 R/1 . /3 O/1 R/1 F/1 N/1', { i: K.GBASS, v: 100, acc: 120, lo: 43 });
  for (let b = 20; b < 24; b++) S.line('T3', b, b === 23 ? 'R/1! . /3 R/1! . /3 R/1 R/1 O/1 O/1 R/1 O/1 R/1 O/1' : BA[b % 2], { i: K.GBASS, v: 104, acc: 124, lo: 43 });
  cellLine(S, 'T3', 28, 32, 'x.x..', ['R+', '5', '9', '3+'], { lo: 67, i: K.RUN, v: 84, acc: 100, pan: k => -side(k) });
  // ---- the chords: the Game Gear's spun at 60 Hz (T2), the X68000's under the lead (X7); glitter on T2 then ----
  const SPG = ['X-..x-..x-.x-.x.', '..x-..x-.x-..x-.', 'x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (const b of [0, 1, 2, 3]) voiced(S, 'T2', b, b === 3 ? '..x-..x-..x-x-x-' : '..x-......x-....', { i: K.SPIN, v: 80 + 4 * b, acc: 100, lo: 64, pan: 100 });
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 2) continue;
    if (s === 3) { voiced(S, 'T2', b, b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x-------x-------', { i: K.SPIN, v: 94, acc: 106, lo: 64, fx: b === 23 ? {} : { rtg: 4 } }); continue; }
    voiced(S, 'T2', b, SPG[b % 4], { i: K.SPIN, v: s === 4 ? 84 : 92, acc: 106, lo: 64, pan: 100 });
  }
  cellLine(S, 'T2', 12, 20, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 79, i: K.GLIT, v: 84, acc: 100, pan: () => 100 });
  const AR = ['x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (let b = 12; b < 20; b++) voiced(S, 'X7', b, AR[b % 2], { i: K.XARP, v: 88, acc: 102, lo: 72, pan: -100 });
  // ---- the drums: the Game Gear's noise kit alone in the Boot and the Freeze, its hats with the PCM8 otherwise ----
  const GD = { K: [K.GKICK, 0, 124], S: [K.GSNARE, 2, 116], s: [K.GSNARE, 2, 70], h: [K.GHAT, 0, 88, -100], H: [K.GHAT, 0, 112, 100], o: [K.GOHAT, 1, 96, 100], z: [K.ZIP, 3, 100] };
  for (let b = 0; b < BARS; b++) {
    const s = sec(b);
    const g = b < 2 ? 'h.h.h.h.h.h.h.hh' : b === 2 ? 'K.h.S.h.K.hKS.h.' : b === 3 ? 'K.h.S.hKK.h.S.SS'
      : s === 3 ? (b === 23 ? 'K.......S.S.SSSS' : b === 22 ? 'K.h.h.h.S.h.h.z.' : 'K.h.h.h.S.h.h.hs')
      : b === 35 ? 'h.h.h.h.h.......' : s === 2 || s === 4 ? 'hhHohhHhhhHohhHH' : 'h.Hoh.Hhh.Hoh.Hh';
    S.drums('TN', b, g, GD);
  }
  const A = { K: [K.PCM, 0, 122], k: [K.PCM, 0, 92], P: [K.PCM, 1, 116], S: [K.PCM, 2, 114], s: [K.PCM, 2, 70], C: [K.PCM, 3, 110], z: [K.PCM, 7, 84], Z: [K.PCM, 7, 104], r: [K.PCM, 4, 96], T: [K.PCM, 8, 108], t: [K.PCM, 9, 108], X: [K.PCM, 10, 112] };
  const HT = { h: [K.NHAT, 60, 84], H: [K.NHAT, 60, 106], o: [K.NHAT, 60, 118] };
  for (let b = 4; b < BARS; b++) {
    const s = sec(b), f = fillBar(b);
    if (s === 3) { S.drums('XP4', b, b === 23 ? '........t.t.T.T.' : '....r.......r..r', A); continue; }
    S.drums('XP1', b, b === 35 ? 'K...............' : f ? 'K...K...K...K...' : b % 4 === 3 ? 'K...K...K...K.k.' : 'K...K...K...K...', A);
    if (b < 35) S.drums('XP2', b, f ? '....S...S.s.CSSS' : s === 2 ? '....C.......C...' : b % 2 ? '....S.......S..s' : '....S.......S...', A);
    S.drums('XP3', b, s === 1 ? 'z.Zz.zZ.z.Zz.zZz' : '..z...z...z...z.', A);
    if (s === 2 || s === 4) S.drums('XP4', b, b % 2 ? '.......r.....r..' : '...r.......r....', A);
    if (f) S.drums('XP4', b, '........t.t.T.T.', A);
    if (b === 4 || b === 12 || b === 24) S.drums('XP5', b, 'X...............', A);
    if (s === 2 || s === 4) S.drums('X8', b, f ? 'h.Hhh.Hhh.HhHHHH' : '..o...o...o...o.', HT);
  }
  for (const b of [11, 23]) note(S, 'XP5', b * 16 + 16 - swell, 11, 110, K.PCM, swell);
  const song = S.done(BARS, 4, [[0, 'Boot', 4], [4, 'Run', 0], [12, 'Lantern', 1], [20, 'Freeze', 6], [24, 'Twin', 5], [32, 'Tin', 3]]);
  song.tracks.XP1.mix = 82; song.tracks.X8.mix = 80;
  return project('BiT8YTER', I, song, [{ hw: 'x68k', copy: 1, chips: { YM2151: true, PCM8: true } }, { hw: 'sms', copy: 1, chips: { SN76489: true } }], pcm);
}

/* =====================================================================================================================
   2. LINEN ECHO — SFC + PC-88. Downtempo electronica, A minor, straight 16ths at 112 BPM (8 frames a 16th).
   The SNES (in its echo): D1 pings, the sampled lead · D2 plucks, a choir chop in the Phosphor, the lead's echo in the
   Return · D3 / D4 chopped keys, pumped strings · D5 the synth bass · D6 the octave grain, a noise rise · D7 / D8 the kit.
   The PC-88 (mono): O1 glass pings, the FM answer to the lead, its harmony in the Return · O2 a stutter keys' top note,
   the grain in the Phosphor · O3 glass cells, the FM bass in the Phosphor · OS1 60 Hz chords · OS2 glitter, the echo ·
   OS3 ticks, the SSG kit in the Phosphor.
   ===================================================================================================================== */
function linenEcho() {
  const { I, K } = eset([].concat(
    take('sfc', 'atrium', [['LEAD', 'Lead'], ['ECHO', 'Echo'], ['PING', 'Stutter ping'], ['GRAIN', 'Octave grain'], ['PLUCK', 'Pluck'], ['EP', 'E.Piano chop'], ['STR', 'Pump strings'], ['VOX', 'Choir chop'], ['BASS', 'Synth bass'], ['KIT', 'Drum kit'], ['KITE', 'Kit (echo)'], ['RISE', 'Noise rise']]),
    take('pc88', 'amber', [['FLEAD', 'Lead'], ['FGLASS', 'Glass ping'], ['FSTAB', 'Stutter stab'], ['FBASS', 'Bite bass'], ['FGRAIN', 'Grain'], ['SARP', '60 Hz chord'], ['SGLIT', 'Glitter'], ['SECHO', 'Echo'], ['SKICK', 'SSG kick'], ['SSN', 'SSG snare'], ['SHAT', 'SSG hat'], ['SOHAT', 'SSG open hat'], ['STICK', 'SSG tick']])));
  const S = Song({ name: 'linen', title: 'Linen Echo', t16: 8 });
  const P = 'Am9 | Fmaj7 | Cmaj7 | G6 | Am9 | Fmaj7 | Dm9 | Esus4 E7';
  S.chords(`Am9 | Am9 | Fmaj7 | Esus4 E7 | ${P} | ${P} | Fmaj7 | Fmaj7 | Dm9 | Esus4 E7 | ${P} | Am9 | Fmaj7 | Dm9 | Esus4 E7`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const fillBar = b => b === 11 || b === 19 || b === 31 || b === 35;
  // ---- the lead (D1, a sampled pulse): phrases that rise and fall back, a slide into the held note ----
  const LD = ['. /2 e5/1 g5/1 a5/2 b5/2 c6/3 b5/1 g5/2 e5/2', 'a5/6 ^c6/2 . /2 e6/1 c6/1 a5/2 g5/2',
    '. /2 g5/1 b5/1 c6/2 d6/2 e6/3 d6/1 b5/2 g5/2', 'b5/6 ^d6/2 . /2 e6/1 d6/1 b5/2 g5/2',
    '. /2 c6/1 e6/1 g6/2 a6/2 b6/3 a6/1 g6/2 e6/2', 'e6/6 ^f6/2 . /2 c6/1 a5/1 c6/2 e6/2',
    '. /2 a5/1 c6/1 d6/2 e6/2 f6/3 e6/1 d6/2 a5/2', 'b5/4 ^a5/2 b5/2 g#5/2 b5/2 d6/2 e6/2'];
  S.bars('D1', 12, LD, { i: K.LEAD, v: 112, acc: 122 });
  S.bars('D1', 24, LD.map((t, k) => (k === 7 ? 'b5/4 ^a5/2 b5/2 g#5/2 b5/2 e6/2 g#6/2' : t)), { i: K.LEAD, v: 112, acc: 124 });
  // the PC-88's FM answers it, three 16ths behind; in the Return a third below it, and the SSG the echo
  S.echo('D1', 'O1', 12, 20, 3, { vs: 0.58, i: K.FLEAD });
  S.harm('D1', 'O1', 24, 32, [0, 2, 4, 5, 7, 9, 11], -2, { vs: 0.66, i: K.FLEAD });
  S.echo('D1', 'OS2', 24, 32, 3, { vs: 0.74, i: K.SECHO });
  // ---- D1 / O1 before and after: pings (the SNES's stutter, the PC-88's glass) ----
  pat(S, 'O1', 0, 12, { tones: (b, h) => tones(S.chordAt(b, h), 67, 6), ord: [0, 3, 1, 4, 2], oct: [0, 12, 0, 0, 12], mask: 'x..x.X..x.x', vel: [92, 84, 100], i: K.FGLASS, l: [1, 2] });
  pat(S, 'D1', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 72, 5), ord: [0, 2, 4, 1, 3], mask: '......x.....x...', vel: [92, 100], i: K.PING, l: [2] });
  pat(S, 'D1', 32, 36, { tones: (b, h) => tones(S.chordAt(b, h), 67, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask: 'x.xX.x..x.x', vel: [100, 90, 112], i: K.PING, l: [1, 2, 1] });
  pat(S, 'O1', 32, 36, { tones: (b, h) => tones(S.chordAt(b, h), 67, 6), ord: [0, 3, 1, 4, 2], oct: [0, 12, 0, 0, 12], mask: '..x...x...x..x..', vel: [88, 80, 96], i: K.FGLASS, l: [1, 2] });
  // ---- the Phosphor: the PC-88 alone (the SNES's choir in the echo): FM bass, grain, SSG kit, chords ----
  const FB = ['R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 R/1 F/1 . /1 O/1 N/1', 'R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 B/1 O/1 . /1 F/1 N/1'];
  for (let b = 20; b < 24; b++) S.line('O3', b, b === 23 ? 'R/1! R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 O/1 O/1 O/1 N/1 N/1 N/1 N/1' : FB[b % 2], { i: K.FBASS, v: 104, acc: 122, lo: 33 });
  for (let b = 20; b < 24; b++) pat(S, 'O2', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 62, 4), ord: [0, 2, 1, 3, 2], mask: b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x..x..x...x..x..', vel: [104, 92, 112], i: K.FGRAIN, l: [2, 1, 3] });
  pat(S, 'D2', 20, 23, { tones: (b, h) => tones(S.chordAt(b, h), 65, 4), ord: [0, 2, 1, 3], mask: 'X.......x...X...', vel: [118, 100], i: K.VOX, l: [4] });
  for (let k = 0; k < 16; k++) note(S, 'D6', 23 * 16 + k, 48 + k * 2, 52 + k * 4, K.RISE);
  const SD = { K: [K.SKICK, 36, 120], S: [K.SSN, 60, 112], s: [K.SSN, 60, 64], h: [K.SHAT, 0, 84], H: [K.SHAT, 0, 112], o: [K.SOHAT, 1, 100], t: [K.STICK, 0, 88] };
  for (let b = 20; b < 24; b++) S.drums('OS3', b, b === 23 ? 'K.h.S.hKK.h.SSSS' : b % 2 ? 'K.hoS.hKh.KoS.hH' : 'K.hoS.hhK.hoS.hs', SD);
  // ---- O3 under the lead: glass cells of seven; O2 a stutter keys' top note through the Thread and the Return ----
  let g7 = cellLine(S, 'O3', 12, 20, 'x..x.x.', ['9', 'R+', '5+', '3+'], { lo: 74, i: K.FGLASS, v: 84, acc: 100 });
  cellLine(S, 'O3', 28, 32, 'x..x.x.', ['9', 'R+', '5+', '3+'], { lo: 74, i: K.FGLASS, v: 84, acc: 100, k0: g7 });
  const TOPG = ['..x-....x-...x-.', '.x-...x-..x-....', '..x-...x-...x-..', 'x-....x-..x-.x-.'];
  for (let b = 4; b < 32; b++) { const s = sec(b); if (s === 1 || s === 4) spread(S, [null, null, 'O2'], b, TOPG[b % 4], { i: K.FSTAB, v: 82, acc: 96, lo: 64 }); }
  // ---- the SSG: 60 Hz chords in the Linen, under the lead and in the Phosphor (OS1); glitter in the Thread (OS2) ----
  const AR = ['x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (let b = 0; b < BARS; b++) {
    const s = sec(b);
    if (s === 1 || s === 4) continue;
    voiced(S, 'OS1', b, b < 2 ? 'x-------x---x---' : s === 3 && b === 23 ? 'x.x.x.x.xxxxxxxx' : AR[b % 2], { i: K.SARP, v: s === 0 ? 86 : 90, acc: 104, lo: 72 });
  }
  cellLine(S, 'OS2', 6, 12, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.SGLIT, v: 86, acc: 102 });
  cellLine(S, 'OS2', 32, 36, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.SGLIT, v: 86, acc: 102 });
  // ticks on OS3 outside the Phosphor (the SNES has the kit)
  for (let b = 0; b < BARS; b++) { if (sec(b) === 3) continue; S.drums('OS3', b, b < 2 ? 't.......t.....t.' : b < 4 ? 't...t...t...t.tt' : '..t...t...t...t.', SD); }
  // ---- the SNES's keys (D3 / D4: the chord's 3rd and 7th): chopped piano, pumped strings under the lead ----
  const two = (b, grid, inst, o) => {
    const g = grid.replace(/\s+/g, ''); o = o || {};
    for (let k = 0; k < 16; k++) {
      const c = g[k]; if (c !== 'x' && c !== 'X') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const t = colour(S, b, k >= 8, o.lo || 58), v = c === 'X' ? 120 : (o.v || 100);
      note(S, 'D3', b * 16 + k, t[0], v, inst, l); note(S, 'D4', b * 16 + k, t[o.top ? 2 : 1], v * 0.94, inst, l);
    }
  };
  const EPG = ['x-.x-.x.-x.x-.X-', '.x-.x-.xx-.x-.x.', 'x-.x-.x.-x.X--..', '.x-.x-.xx-.x-.X-'];
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 1) two(b, EPG[b % 4], K.EP);
    else if (s === 2) two(b, fillBar(b) ? 'x---x---x-x-XXXX' : 'x---x---x---x---', K.STR, { v: 96 });
    else if (s === 4) two(b, EPG[(b + 1) % 4], K.EP, { top: b % 2 });
    else if (s === 5) two(b, b === 35 ? 'x---------------' : 'x---x---x---x---', K.STR, { v: 96, top: 1 });
  }
  // ---- D5: the synth bass (the PC-88's in the Phosphor) ----
  const BS = ['R.O.r.oRr.O.f.oR', 'R.o.R.O.r.OrF.oN', 'R.O.r.oRr.OBr.oO', 'R.o.R.OrR.O.f.oN'];
  bassGrid(S, 'D5', 2, 'R-......R-...O..', { i: K.BASS, lo: 33 }); bassGrid(S, 'D5', 3, 'R-..O...R-..O.oN', { i: K.BASS, lo: 33 });
  for (let b = 4; b < BARS; b++) if (sec(b) !== 3) bassGrid(S, 'D5', b, b === 35 ? 'R-..............' : fillBar(b) ? 'R.O.r.oRO.o.O.oN' : BS[b % 4], { i: K.BASS, lo: 33 });
  // ---- D2: plucks in cycles of five; the lead's echo in the Return; D6 the octave grain ----
  pat(S, 'D2', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 62, 5), ord: [0, 2, 4, 1, 3, 2], mask: 'x.x.X', vel: [98, 88, 104, 92], i: K.PLUCK, l: [2, 1, 2] });
  pat(S, 'D2', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 62, 5), ord: [0, 3, 1, 4, 2], mask: 'x...x.x..', vel: [90, 82, 96], i: K.PLUCK, l: [2, 1] });
  S.echo('D1', 'D2', 24, 32, 2, { vs: 0.7, i: K.ECHO });
  pat(S, 'D2', 32, 36, { tones: (b, h) => tones(S.chordAt(b, h), 62, 5), ord: [0, 3, 1, 4, 2], mask: 'x.xX.x.', vel: [100, 88, 108], i: K.PLUCK, l: [2, 1] });
  const grain = (a, b, mask, vel) => pat(S, 'D6', a, b, { tones: (bar, h) => tones(S.chordAt(bar, h), 76, 5), ord: [4, 2, 0, 3, 1], mask, vel, i: K.GRAIN, l: [1] });
  grain(4, 12, '..x..x.', [92, 80, 100]); grain(12, 20, '......x.....x...', [84, 76]); grain(24, 32, '.x..x..', [90, 78, 98]); grain(32, 36, '..x.x..x.', [96, 84, 104]);
  // ---- D7 / D8: the kit, a half-time feel (the snare on the third beat), the rims in the echo ----
  const KN = { K: 36, S: 38, C: 39, r: 40, h: 41, o: 42, s: 43 };
  const kit = (id, b, grid, inst) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < 16; k++) { const c = g[k]; if (!(c in KN)) continue; const v = { K: 118, S: 106, C: 104, r: 88, h: 98, o: 106, s: 90 }[c]; note(S, id, b * 16 + k, KN[c], k % 4 ? v * 0.9 : v, inst == null ? K.KIT : inst); }
  };
  const D7 = ['K......KS.....r.', 'K.K....KS..K..r.', 'K......KS....K.K', 'K..K...KS.K...r.'];
  const D8 = ['h.h.h.hoh.h.h.hs', 'hshsh.hoh.hsh.ho', 'h.h.h.hoh.hsh.ho', 'hshsh.hohshsh.ho'];
  kit('D7', 2, 'K.......r.....r.', K.KITE); kit('D7', 3, 'K.....r.K.r.SSSS');
  for (let b = 4; b < BARS; b++) {
    const s = sec(b); if (s === 3) continue;
    kit('D7', b, b === 35 ? 'K...............' : fillBar(b) ? 'K......KS.S.SSSS' : (s === 4 ? D7[b % 4].replace(/S/, 'C') : D7[b % 4]));
    if (b < 35) kit('D8', b, fillBar(b) ? 'h.h.h.hohohohoho' : s === 2 ? D8[(b % 2) * 2 + 1] : D8[b % 4]);
  }
  for (let b = 20; b < 23; b++) kit('D8', b, '..r.....r...r...', K.KITE);
  const song = S.done(BARS, 4, [[0, 'Linen', 4], [4, 'Thread', 0], [12, 'Echo', 1], [20, 'Phosphor', 6], [24, 'Return', 5], [32, 'Fold', 3]],
    { D2: 35, D3: -45, D4: 45, D6: -30, D8: 20 });
  song.dspEcho = { on: 1, edl: 12, efb: 64, evl: 40, evr: 46, fir: CS.FIR_PRESETS.soft.slice() };
  return project('Linen Echo', I, song, [{ hw: 'sfc', copy: 1, chips: { 'S-DSP': true } }, { hw: 'pc88', copy: 1, chips: { YM2203: true } }], CS.sfcKit());
}

/* =====================================================================================================================
   3. PETAL RELAY — AES + PC-98. Glitch house, B minor, straight 16ths at ≈ 129 BPM (7 frames a 16th).
   The AES: Z1 pings, its half of the theme, the lead in the Duet · Z2 glass cells · Z3 the stabs' left · Z4 the growl bass ·
   ZS1 60 Hz chords · ZS2 glitter · ZS3 the PC-98's echo (left) · ZA1 kick · ZA2 snare and clap · ZA3 hats · ZA4 shaker
   and open hat · ZA5 rim and toms · ZA6 crash · ZB the reversed cymbal.
   The PC-98: W1 its half of the theme, the harmony in the Duet · W2 / W3 / W4 stutter keys left, middle, right · W5 glass
   right · W6 the bass in the Break · WS1 60 Hz chords · WS2 the AES's echo (right) · WS3 the buzz bass in the Break, a
   shaker · WR the rhythm section between the ADPCM's hits · WB the punch under the kick.
   ===================================================================================================================== */
function petalRelay() {
  const { I, K } = eset([].concat(
    take('aes', 'petal', [['ALEAD', 'Lead'], ['AGLASS', 'Glass ping'], ['ASTAB', 'Stutter stab'], ['ABASS', 'Growl bass'], ['AARP', '60 Hz chord'], ['AGLIT', 'Glitter'], ['AECHO', 'Echo'], ['ARISE', 'Noise rise'], ['APCM', 'ADPCM']]),
    take('pc98', 'lilac', [['WLEAD', 'Lead'], ['WHARM', 'Harmony'], ['WGLASS', 'Glass ping'], ['WSTAB', 'Stutter keys'], ['WBASS', 'Round bass'], ['WARP', '60 Hz chord'], ['WECHO', 'Echo'], ['BUZZ', 'Buzz'], ['SHK', 'SSG shaker'], ['RHY', 'Rhythm'], ['WPCM', 'ADPCM']])));
  const S = Song({ name: 'petalrelay', title: 'Petal Relay', t16: 7 });
  const P = 'Bm9 | Gmaj7 | Dmaj7 | A6 | Bm9 | Gmaj7 | Em9 | F#sus4 F#7';
  S.chords(`Bm9 | Bm9 | Gmaj7 | F#sus4 F#7 | ${P} | ${P} | Gmaj7 | Gmaj7 | Em9 | F#sus4 F#7 | ${P} | Bm9 | Gmaj7 | Em9 | F#sus4 F#7`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const fillBar = b => b === 11 || b === 19 || b === 31 || b === 35;
  const { pcm, len } = kitRev(), swell = Math.min(15, Math.round(len / (7 / 60)));
  // ---- the theme, traded two bars at a time: the AES (Z1), then the PC-98 (W1); each answered by the other's SSG ----
  const LD = ['f#6/3 a6/3 b6/2 c#7/1 b6/1 a6/2 f#6/4', '. /2 d6/2 f#6/2 b6/3 a6/3 f#6/4',
    'a6/3 c#7/3 d7/2 e7/1 d7/1 c#7/2 a6/4', '. /2 e6/2 a6/2 c#7/3 b6/3 a6/4',
    'd7/3 c#7/3 b6/2 a6/1 b6/1 f#6/2 d6/4', '. /2 b5/2 d6/2 f#6/3 g6/3 b6/4',
    'g6/3 f#6/3 e6/2 d6/1 e6/1 g6/2 b6/4', 'b6/4 ^c#7/4 a#6/2 f#6/2 e6/2 c#6/2'];
  for (let k = 0; k < 8; k += 2) {
    const a = 12 + k, mine = k % 4 === 0;
    S.bars(mine ? 'Z1' : 'W1', a, LD.slice(k, k + 2), { i: mine ? K.ALEAD : K.WLEAD, v: mine ? 108 : 118, acc: mine ? 122 : 127 });
    S.echo(mine ? 'Z1' : 'W1', mine ? 'WS2' : 'ZS3', a, a + 2, 3, { vs: 0.76, i: mine ? K.WECHO : K.AECHO, pan: mine ? 100 : -100, spill: 3 });
  }
  // the Duet: the AES the theme, the PC-98 a third below; the echoes on both sides
  S.bars('Z1', 24, LD.map((t, k) => (k === 7 ? 'b6/4 ^c#7/4 a#6/2 c#7/2 e7/2 f#7/2' : t)), { i: K.ALEAD, v: 112, acc: 124 });
  S.harm('Z1', 'W1', 24, 32, [1, 2, 4, 6, 7, 9, 11], -2, { vs: 0.84, i: K.WHARM });
  S.echo('Z1', 'WS2', 24, 32, 3, { vs: 0.7, i: K.WECHO, pan: 100 });
  // ---- Z1 before the theme: pings in cycles of 11; after the Duet again ----
  pat(S, 'Z1', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 69, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask: 'x.xX.x..x.x', vel: [92, 84, 104], i: K.AGLASS, l: [1, 2, 1] });
  pat(S, 'Z1', 32, 36, { tones: (b, h) => tones(S.chordAt(b, h), 69, 6), ord: [0, 3, 1, 4, 2], oct: [0, 12, 0, 12, 0, 0, 12], mask: 'x.xX.x..x.x', vel: [92, 84, 104], i: K.AGLASS, l: [1, 2, 1] });
  pat(S, 'W1', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 74, 4), ord: [0, 2, 1, 3], mask: '......x.......x.', vel: [88, 96], i: K.WGLASS, l: [2] });
  pat(S, 'W1', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 72, 4), ord: [0, 2, 1, 3], mask: '..x.....x.....x.', vel: [96, 88, 104], i: K.WGLASS, l: [2] });
  // ---- glass: the AES's cells of five on Z2 (left), the PC-98's of seven on W5 (right) ----
  let g5 = cellLine(S, 'Z2', 0, 12, 'x.xx.', ['9', '5', 'R+', '3+', '7'], { lo: 74, i: K.AGLASS, v: 92, acc: 114, pan: () => -100 });
  g5 = cellLine(S, 'Z2', 12, 20, 'x..x..x', ['9', '5', 'R+', '3+'], { lo: 74, i: K.AGLASS, v: 82, acc: 100, k0: g5, pan: () => -100 });
  cellLine(S, 'Z2', 24, 36, 'x.xx.', ['9', '5', 'R+', '3+', '7'], { lo: 74, i: K.AGLASS, v: 88, acc: 110, k0: g5, pan: () => -100 });
  let w7 = cellLine(S, 'W5', 2, 12, 'x..x.x.', ['9', 'R+', '5+', '3+'], { lo: 76, i: K.WGLASS, v: 86, acc: 104, pan: () => 100 });
  w7 = cellLine(S, 'W5', 20, 24, 'x.x..x.', ['9', 'R+', '5+', '3+'], { lo: 76, i: K.WGLASS, v: 92, acc: 110, k0: w7, pan: side });
  cellLine(S, 'W5', 24, 36, 'x..x.x.', ['9', 'R+', '5+', '3+'], { lo: 76, i: K.WGLASS, v: 84, acc: 102, k0: w7, pan: () => 100 });
  // ---- the stabs: the AES's on Z3 (left), the PC-98's keys over W2 (left) W4 (middle) W3 (right) — the middle not under
  // the theme ----
  const ST = ['..X-..x-.x-..x-.', '.x-..x-..X-..x-.', '..X-..x-..x-.x-x', '.x-..x-.x-..x-..'];
  spread(S, ['W2', 'W4', 'W3'], 3, '..........x-.x-x', { i: K.WSTAB, v: 84, acc: 100, lo: 62, pans: [-100, 0, 100] });
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 3) { spread(S, ['W2', 'W4', 'W3'], b, b === 23 ? '..x-..x-..x-x-x-' : 'X-..........x-..', { i: K.WSTAB, v: 90, acc: 104, lo: 62, pans: [-100, 0, 100] }); continue; }
    spread(S, s === 2 || s === 4 ? ['W2', null, 'W3'] : ['W2', 'W4', 'W3'], b, fillBar(b) ? '..X-..x-..x-x-x-' : ST[(b + (s === 2 ? 2 : 0)) % 4], { i: K.WSTAB, v: s === 2 ? 84 : 94, acc: 110, lo: 62, pans: [-100, 0, 100] });
    if (s !== 2) spread(S, [null, null, 'Z3'], b, ['x.....x.....x...', '..x.....x.....x.'][b % 2], { i: K.ASTAB, v: 82, acc: 96, lo: 64, pans: [0, 0, -100] });
  }
  for (let b = 12; b < 20; b++) spread(S, [null, null, 'Z3'], b, '...x.......x....', { i: K.ASTAB, v: 80, acc: 92, lo: 64, pans: [0, 0, -100] });
  // ---- the bass: the AES's growl (Z4); in the Break the PC-98's round bass (W6) with the SSG's buzz an octave up ----
  const BA = ['R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 R/1 F/1 . /1 O/1 N/1', 'R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 B/1 O/1 . /1 F/1 N/1'];
  const FILL = 'R/1! R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 O/1 O/1 O/1 N/1 N/1 N/1 N/1';
  S.line('Z4', 2, 'R/2! . /14', { i: K.ABASS, v: 104, acc: 120, lo: 30 });
  S.line('Z4', 3, 'R/2! . /6 R/1 . /3 O/1 R/1 F/1 N/1', { i: K.ABASS, v: 104, acc: 120, lo: 30 });
  for (let b = 4; b < BARS; b++) if (sec(b) !== 3) S.line('Z4', b, fillBar(b) ? FILL : BA[(b + 1) % 2], { i: K.ABASS, v: 104, acc: 124, lo: 30 });
  for (let b = 20; b < 24; b++) {
    S.line('W6', b, b === 23 ? 'R/1! . /3 R/1! . /3 R/1 R/1 O/1 O/1 R/1 O/1 N/1 N/1' : 'R/2! . /6 R/2! . /3 O/1 . /2', { i: K.WBASS, v: 104, acc: 120, lo: 30 });
    if (b < 23) S.line('WS3', b, 'R/1! . /2 R/1 . /2 R/1 . /1 O/1 . /2 R/1 . /1 F/1 O/1 N/1', { i: K.BUZZ, v: 100, acc: 116, lo: 42 });
  }
  // ---- the SSG's chords: the AES's (ZS1) in the Seed and the Relay, the PC-98's (WS1) in the Call and the Duet ----
  const AR = ['x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (let b = 0; b < BARS; b++) {
    const s = sec(b);
    if (s === 0) voiced(S, 'ZS1', b, b < 2 ? 'x-------x-------' : b === 3 ? 'x-.x-..x..x-x-x-' : 'x-.x-..x-.x-..x-', { i: K.AARP, v: 86, acc: 100, lo: 72, pan: -100 });
    else if (s === 1 || s === 5) voiced(S, 'ZS1', b, AR[b % 2], { i: K.AARP, v: 88, acc: 102, lo: 72, pan: -100 });
    else if (s === 3) voiced(S, 'ZS1', b, b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x-------x-------', { i: K.AARP, v: 92, acc: 104, lo: 72, fx: b === 23 ? {} : { rtg: 4 } });
    else voiced(S, 'WS1', b, AR[b % 2], { i: K.WARP, v: 88, acc: 102, lo: 72, pan: 100 });
  }
  let q7 = cellLine(S, 'ZS2', 8, 12, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.AGLIT, v: 84, acc: 100, pan: side });
  cellLine(S, 'ZS2', 32, 36, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.AGLIT, v: 84, acc: 100, k0: q7, pan: side });
  for (let k = 0; k < 16; k++) note(S, 'ZS3', 23 * 16 + k, 52 + k * 2, 50 + k * 4, K.ARISE);
  // ---- the drums: the ADPCM-A kit; the PC-98's rhythm section between (its hats, rims, toms); a shaker on its SSG ----
  const A = { K: [K.APCM, 0, 122], k: [K.APCM, 0, 92], P: [K.APCM, 1, 118], S: [K.APCM, 2, 116], s: [K.APCM, 2, 70], C: [K.APCM, 3, 108], h: [K.APCM, 5, 86], H: [K.APCM, 5, 114], o: [K.APCM, 6, 96], z: [K.APCM, 7, 84], r: [K.APCM, 4, 96], T: [K.APCM, 8, 108], t: [K.APCM, 9, 108], X: [K.APCM, 10, 112] };
  const R = { h: [[0], 76], H: [[0], 104], t: [[1], 92], T: [[2], 104], r: [[3], 96], s: [[4], 66], b: [[5], 96] };
  for (let b = 0; b < BARS; b++) {
    const s = sec(b), f = fillBar(b), odd = b % 2;
    if (b < 2) { S.drums('ZA4', b, 'z.z.z.z.z.z.zz.z', A); hits(S, 'WR', b, '......r.......r.', R, K.RHY); continue; }
    if (s === 3) {
      if (b === 23) { S.drums('ZA1', b, 'K.......K.K.K.KK', A); S.drums('ZA2', b, '....S...S.S.SSSS', A); }
      else { S.drums('ZA1', b, 'K.........K.....', A); S.drums('ZA5', b, '....r.......r..r', A); }
      hits(S, 'WR', b, b === 23 ? 'h.h.h.h.hhhhHHHH' : '..h...h...h...h.', R, K.RHY);
      continue;
    }
    S.drums('ZA1', b, b < 4 ? (b === 3 ? 'K.........K.K.KK' : 'K.........K.....') : b === 35 ? 'K...............' : f ? 'K.........K.....' : odd ? 'K.........K..k..' : 'K.k.......K.....', A);
    if (b < 35) S.drums('ZA2', b, b < 4 ? (b === 3 ? '....S.......S.SS' : '....S.......S...') : f ? '....S..s.sS.SSSS' : s === 4 ? (odd ? '....C..s.s..C...' : '....C.......C..s') : odd ? '....S..s.s..S...' : '....S.......S..s', A);
    S.drums('ZA3', b, s === 5 ? 'h.H.h.H.h.H.h.H.' : f ? 'hhHhhhHh........' : odd ? 'h.Hhh.H.h.Hhh.Hh' : 'h.Hh.hH.h.Hh.hHh', A);
    S.drums('ZA4', b, b < 4 ? '..............o.' : s === 2 ? '..z...z...z...o.' : s === 4 ? '..o...o...o...o.' : '..z...z...z.z.z.', A);
    if (b === 4 || b === 12 || b === 24) S.drums('ZA6', b, 'X...............', A);
    if (f) S.drums('ZA5', b, '........t.t.T.T.', A);
    else if (s === 2 || s === 4) S.drums('ZA5', b, odd ? '.......r.....r..' : '...r.......r....', A);
    if (b >= 4 && b < 35) hits(S, 'WR', b, f ? '.h.h.h.h.t.t.T.T' : s === 2 ? '.h.t.h.h.h.t.h.h' : '.h.h.h.t.h.h.h.b', R, K.RHY);
    if (b >= 4 && b < 35 && (s === 1 || s === 4)) S.drums('WS3', b, '.s..s..s.s..s..s', { s: [K.SHK, 0, 84] });
    if (b >= 4 && b < 35) S.drums('WB', b, f ? 'P.......P.......' : 'P.......P.....p.', { P: [K.WPCM, 1, 112], p: [K.WPCM, 1, 78] });
  }
  for (const b of [3, 11, 19, 23]) note(S, 'ZB', b * 16 + 16 - swell, 11, 110, K.APCM, swell);
  const song = S.done(BARS, 4, [[0, 'Seed', 4], [4, 'Relay', 0], [12, 'Call', 1], [20, 'Break', 6], [24, 'Duet', 5], [32, 'Petals', 3]], { Z3: -100, W2: -100, W3: 100 });
  song.tracks.WB.mix = 80;
  return project('Petal Relay', I, song, [{ hw: 'aes', copy: 1, chips: { YM2610: true } }, { hw: 'pc98', copy: 1, chips: { YM2608: true } }], pcm, 112);
}

CS.DEMOS = CS.DEMOS || {};
(CS.DEMOS.multi = CS.DEMOS.multi || []).push(
  { id: 'lantern', title: 'BiT8YTER', genre: 'chiptronica', key: 'Gm', chip: 'X68K + GG', make: tinLantern },
  { id: 'linen', title: 'Linen Echo', genre: 'downtempo', key: 'Am', chip: 'SFC + PC-88', make: linenEcho },
  { id: 'petalrelay', title: 'Petal Relay', genre: 'glitch', key: 'Bm', chip: 'AES + PC-98', make: petalRelay },
);
})(typeof globalThis !== 'undefined' ? globalThis : this);
