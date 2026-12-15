/* CONVOY KING — the screens around the road (attached to the game object): the attract loop (title, how to drive, the
   gang, BEST 10), the mode select, the name entry, the story, the stage card and the screens between stages.
   claude/bitbox-convoy-spec.md §6. Theme: the American highway of the 80s — green guide signs on gantries, chrome,
   neon motel signs, CB radio, the bill of lading. Everything written on the screen is arcade English (14 languages share it). */
(function () {
'use strict';
const G = window.ConvoyGame; if (!G) return;
const { D, IN } = BB;
const SC = window.ConvoyScenery, STAGES = window.ConvoyStages;
const H = G._h, { clamp, drawRot, SW, SH, OY, PB } = H;
const C = () => window.BBCard;

const OPEN = [
  { sc: 'town', l: ['HOPE SPRINGS IS DRY.', 'THE HYENAS HOLD THE ROAD.', 'NO CONVOY GETS THROUGH.'] },
  { sc: 'buck', l: ['BUT ONE MAN STILL DRIVES IT -', 'BUCK BRANNIGAN,', 'THE CONVOY KING!'] },
  { sc: 'load', l: ['WATER. MAGNETS. POWDER.', 'SWING THE LOAD', 'AND CLEAR THE ROAD!'] },
];
const END = [
  { sc: 'flee', l: ['THE HYENAS SCATTER', 'INTO THE DUST.'] },
  { sc: 'town2', l: ['HOPE SPRINGS DRINKS', 'FOR THE FIRST TIME', 'IN A YEAR.'] },
  { sc: 'road', l: ['THE ROAD IS LONG -', 'AND THE KING', 'KEEPS ON TRUCKING.'] },
];
const ROUTE = ['ROUTE 99', 'CANYON PASS', 'INTERSTATE 8', 'RAIL RUN', "JACKAL'S DEN"];
const MILES = [480, 360, 240, 120, 30];
const ORDERS = ['KEEP IT ROLLING', 'MIND THE BRIDGE', 'LIGHTS ON IN THE TUNNELS', 'WATCH THE RAILS', 'LAST LEG - HOPE SPRINGS'];

Object.assign(G, {
  /* ---------------- the logo ---------------- */
  // CONVOY in chrome over KING in gold, a crown on the K: the dot version (the printed one is cab/cabinet.js)
  logo(cx, y) {
    const C_ = C(), t = this.S ? this.S.frame || 0 : 0;
    const sc = { s: 3, fill: ['7', 'D', '6', '6', '5', '8', '9'], hi: '7', lo: '3', ol: '0', ol2: 'q', sh: 'r', sd: 2, a: 'c', sp: 1 };
    const sk = { s: 5, fill: ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: 'D', lo: 'd', ol: '0', ol2: 'r', sh: '0', sd: 3, a: 'c', sp: 1 };
    C_.big('CONVOY', cx, y - 44, sc);
    const w = C_.w('KING', sk); C_.big('KING', cx, y - 18, sk);
    // the crown on the K
    const kx = Math.round(cx - w / 2) + 2, ky = y - 28;
    D.rect(kx, ky + 4, 18, 5, '0'); D.rect(kx + 1, ky + 5, 16, 3, 'm'); for (const [px, h] of [[0, 6], [6, 8], [12, 6]]) { D.rect(kx + 1 + px, ky + 5 - h, 4, h, 'm'); D.px(kx + 2 + px, ky + 4 - h, 'q'); }
    D.px(kx + 8, ky + 6, 'p'); D.px(kx + 3, ky + 6, 'y');
    // a glint running across the chrome
    const gx = ((t * 3) % 360) - 60; for (let k = 0; k < 5; k++) { const xx = cx - 72 + gx + k; if (xx > cx - 72 && xx < cx + 72) D.px(xx, y - 44 + k * 4, '7'); }
  },

  /* ---------------- attract ---------------- */
  drawAttract() {
    const S = this.S, t = S.t, f = S.frame;
    D.clear('0');
    if (S.mode === 'title') {
      this.demoRoad();
      // the logo panel: a dark band with chrome rules
      C().dim(SW, SH, '0', 11, 20, 116); D.rect(0, 116, SW, 1, '8'); D.rect(0, 19, SW, 1, '8');
      this.logo(120, 92);
      if ((t >> 5) % 2 === 0) { D.rect(60, 196, 120, 14, '0'); D.text('PUSH START', 120, 199, 'l', { a: 'c' }); }
      D.rect(0, 270, SW, 50, '0'); D.rect(0, 270, SW, 1, '2');
      D.text('NORMAL ' + D.num(this.hi('normal')), 120, 276, 'n', { a: 'c' }); D.text('ARCADE ' + D.num(this.hi('arcade')), 120, 286, 'p', { a: 'c' });
      D.text('© 2026 CALMDUST', 120, 302, '8', { a: 'c' });
      D.rect(0, 0, SW, 16, '0'); D.text('1UP', 4, 0, 'p'); D.text(D.num(0), 4, 8, '7'); D.text('HI-SCORE', 132, 0, 'n', { a: 'c' }); D.text(D.num(this.hi('normal')), 132, 8, '7', { a: 'c' });
    } else if (S.mode === 'howplay') {
      this.demoRoad();
      C().dim(SW, SH, '0', 12, 0, SH);
      D.text('HOW TO DRIVE', 120, 8, 'm', { a: 'c', s: 2 });
      const k = t % 360;
      // the demonstration: the rig swings its trailers through two bikers
      D.rect(8, 28, 224, 150, '0'); D.frame(8, 28, 224, 150, '2');
      this.howDemo(k, f);
      D.text(k < 120 ? '← → STEER  X THROTTLE' : k < 240 ? 'HOLD A INTO A TURN - LET GO!' : '↑: DUMP THE LAST CARGO', 120, 182, k < 120 ? '7' : k < 240 ? 'l' : 'x', { a: 'c' });
      const rows = [['tr_water', 'y', 'WATER', 'WASHES THEM OUT'], ['tr_magnet', 'm', 'MAGNET', 'PULLS THEM IN'], ['tr_tnt', 'q', 'TNT', 'BLOWS THEM UP']];
      rows.forEach((r, i) => { const y = 200 + i * 22; D.g.save(); D.g.translate(16, y - 4); D.g.scale(0.5, 0.5); D.spr(r[0], 0, 0); D.g.restore(); D.text(r[2], 34, y, r[1]); D.text(r[3], 96, y, '7'); });
      D.text('TRAILERS ARE YOUR ARMOUR.', 120, 270, '8', { a: 'c' }); D.text('SWING TOO FAR -', 120, 284, '7', { a: 'c' }); D.text('JACKKNIFE!', 120, 296, (f >> 3) & 1 ? 'p' : 'q', { a: 'c' });
    } else if (S.mode === 'cast') {
      this.menuBg(f);
      D.text('- THE HYENAS -', 120, 10, 'n', { a: 'c', s: 2 });
      const rows = [['spike0', 'SPIKE', 'CHAIN RIDER', 100, 'ANY SWING'], ['torch0', 'TORCH', 'FIREBOMBER', 150, 'ANY SWING'], ['sidecar', 'SIDECAR', 'GUNNER', 300, 'RAM IT'], ['rod', 'HOT ROD', 'RAMMER', 500, 'SWING HARD'], ['buggy', 'HARPOONER', 'DUNE BUGGY', 400, 'SWING TO SNAP'], ['van', 'BULWARK', 'ARMOURED VAN', 1000, 'HIT IT 3 TIMES']];
      rows.forEach((r, i) => {
        if (t < 16 + i * 24) return; const y = 36 + i * 42;
        const sp = BB.SPR[r[0]]; D.rect(14, y - 2, 36, 36, '1'); D.spr(r[0], 32 - (sp.w >> 1), y + 16 - (sp.h >> 1));
        D.text(r[1], 58, y, 'n'); D.text(r[2], 58, y + 10, '8'); D.text(r[4], 58, y + 22, '6'); D.text(String(r[3]), 232, y, '7', { a: 'r' });
      });
    } else {
      this.menuBg(f);
      const bd = S.board || 'normal';
      D.text('BEST 10', 120, 12, 'm', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 120, 34, bd === 'arcade' ? 'p' : bd === 'easy' ? 'C' : 'n', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 58 + i * 22, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 30, y, c); D.text(r.n, 70, y, c); D.text(D.num(r.s, 7), 214, y, c, { a: 'r' }); });
    }
  },
  // the road behind the title: the demo rig weaving up route 99
  demoRoad() {
    const A = this.demo; if (!A) return;
    const S0 = { cam: A.cam, frame: A.frame };
    D.g.save(); D.g.beginPath(); D.g.rect(0, 16, SW, PB - 16); D.g.clip();
    D.g.translate(0, 0);
    SC.draw(STAGES[0], S0, 'desert');
    this.drawRig(A);
    D.g.restore();
  },
  howDemo(k, f) {
    const g = D.g; g.save(); g.beginPath(); g.rect(9, 29, 222, 148); g.clip();
    // a strip of road, the rig in the middle swinging its trailers; two bikes come up beside it and are swatted
    for (let y = 29; y < 178; y += 2) { D.rect(60, y, 120, 2, '9'); if ((((y + f * 2) >> 3) & 3) < 2) D.rect(119, y, 2, 2, 'D'); }
    const sw = k < 120 ? Math.sin(k / 20) * 0.2 : k < 240 ? Math.sin((k - 120) / 14) * 0.9 : 0.1;
    const cx = 120 + (k < 120 ? Math.sin(k / 20) * 16 : 0), cy = 70;
    drawRot('rig', cx, cy, -sw * 0.3);
    let hx = cx, hy = cy + 8, a = sw;
    for (const n of ['tr_magnet', 'tr_water']) { const ex = Math.sin(-a) * -1, ey = Math.cos(a); drawRot(n, hx + ex * 15, hy + ey * 15, a); hx += ex * 36; hy += ey * 36; a *= 1.3; }
    if (k >= 120 && k < 240) for (const s of [-1, 1]) { const bx = 120 + s * 40, by = 120 - s * 10, hit = (s < 0 ? sw < -0.6 : sw > 0.6); if (!hit) drawRot('spike0', bx, by, 0); else C().disc(bx, by, 6, (f & 2) ? 'l' : 'n'); }
    if (k >= 240) { for (let i = 0; i < 12; i++) { const r = ((f * 3 + i * 9) % 60); D.rect(hx - 4 + (i % 5 - 2) * r / 6, hy + r, 2, 1, 'x'); } }
    g.restore();
  },
  menuBg(f) {
    // a night highway seen from above, slowly passing
    for (let y = 0; y < SH; y += 2) { D.rect(0, y, SW, 2, 'I'); D.rect(70, y, 100, 2, '1'); if ((((y - f) >> 3) & 3) < 2) D.rect(119, y, 2, 2, '3'); }
    for (let i = 0; i < 9; i++) { const y = ((i * 40 + f * 0.5) % 360) - 20; D.rect(58, y, 3, 3, 'n'); D.rect(179, y + 20, 3, 3, 'n'); }
  },
  drawSelect() {
    const S = this.S, t = S.t; D.clear('0'); this.menuBg(S.frame);
    D.text('SELECT MODE', 120, 16, 'm', { a: 'c', s: 2 });
    const rows = [['EASY', 'CONTINUE x 2', 'ONE TRIP'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'THE FULL RUN'], ['ARCADE', 'NO CONTINUE', 'MEANER HYENAS']];
    if (this.startTutorial) rows.push(['TRAINING', 'LEARN BY DRIVING', 'SHORT LESSONS']);
    rows.forEach((r, i) => {
      const y = 46 + i * 56, on = S.sel === i;
      D.rect(20, y, 200, 48, on ? '2' : '0'); D.frame(20, y, 200, 48, on ? 'm' : '9');
      drawRot('rig', 42 + (on ? Math.round(Math.sin(t / 8) * 2) : 0), y + 24, 0, on ? null : '9');
      D.text(r[0], 66, y + 8, on ? 'm' : '8', { s: 2 }); D.text(r[1], 66, y + 26, on ? 'n' : '9'); D.text(r[2], 66, y + 36, on ? '7' : '9');
    });
    D.text('A / START = GO', 120, 290, '8', { a: 'c' });
    if (S.tutDone > 0) { S.tutDone--; this.banner('TRAINING CLEAR!', 'm'); }
  },
  banner(txt, c) { const w = D.tw(txt, 2) + 20; D.rect(120 - w / 2, 140, w, 26, '0'); D.frame(120 - w / 2, 140, w, 26, c); D.text(txt, 120, 146, c, { a: 'c', s: 2 }); },
  drawEntry() {
    const S = this.S, t = S.t; D.clear('0'); this.menuBg(S.frame);
    D.text('NEW RECORD!', 120, 40, 'm', { a: 'c', s: 2 });
    D.text('ENTER YOUR HANDLE', 120, 80, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 120, 98, 'n', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 92 + i * 22, on = i === S.ni; D.text(S.name[i], x, 140, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 158, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT  A NEXT  B BACK', 120, 196, '8', { a: 'c' }); D.text('START = DONE', 120, 210, '8', { a: 'c' });
    drawRot('rig', 120, 260, 0);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },

  /* ---------------- the story ---------------- */
  drawStory() {
    const S = this.S, pages = S.mode === 'opening' ? OPEN : END, pg = pages[Math.min(S.sp, pages.length - 1)], t = S.t;
    D.clear('0');
    D.g.save(); D.g.beginPath(); D.g.rect(0, 0, SW, 210); D.g.clip(); if (S.mode === 'opening') this.openArt(pg.sc, t); else this.storyPic(pg.sc, t); D.g.restore();
    D.rect(0, 210, SW, 110, '0'); D.rect(0, 210, SW, 1, 'n'); D.rect(0, 212, SW, 1, 'o');
    let shown = Math.floor(t * 0.8);
    if (this.ja && this.ja() && this.jaStory) this.jaStory(S, pages, t);
    else pg.l.forEach((l, i) => { const s = l.slice(0, Math.max(0, shown)); shown -= l.length; D.text(s, 120, 228 + i * 16, i === 2 ? 'm' : '7', { a: 'c' }); });
    if ((t >> 4) & 1) D.text('A NEXT  START SKIP', 236, 308, '9', { a: 'r', sh: false });
  },
  storyPic(sc, t) {
    const C_ = C(), f = this.S.frame;
    const sky = (top, bot) => { for (let y = 0; y < 210; y += 6) D.rect(0, y, SW, 6, y < 70 ? top[0] : y < 120 ? top[1] : bot); };
    if (sc === 'town' || sc === 'town2') {
      const wet = sc === 'town2';
      sky(wet ? ['A', 'z'] : ['o', 'n'], wet ? 'x' : 'm');
      C_.disc(180, 70, 22, wet ? 'l' : 'l'); C_.disc(180, 70, 18, wet ? 'D' : 'm');
      D.rect(0, 150, SW, 60, wet ? 'i' : 'c'); for (let x = 0; x < SW; x += 7) D.px(x, 152 + (x * 13) % 40, wet ? 'h' : 'd');
      // the water tower and the low houses of the town
      D.rect(60, 70, 4, 80, '1'); D.rect(96, 70, 4, 80, '1'); D.rect(72, 100, 2, 50, '1'); D.rect(49, 46, 62, 28, '1'); D.rect(51, 48, 58, 24, wet ? 'y' : 'F'); D.rect(51, 48, 58, 3, wet ? 'x' : 'E');
      D.text('HOPE', 80, 54, '1', { a: 'c', sh: false }); D.text('SPRINGS', 80, 62, '1', { a: 'c', sh: false });
      if (wet) for (let i = 0; i < 12; i++) { const x = 58 + (i * 37) % 44, y = 76 + ((f * 2 + i * 23) % 70); D.rect(x, y, 1, 3, 'x'); }
      for (let i = 0; i < 5; i++) { const x = 120 + i * 24; D.rect(x, 128, 20, 22, '1'); D.rect(x + 1, 129, 18, 21, wet ? 'F' : 'e'); D.rect(x + 6, 138, 5, 6, wet ? 'l' : '1'); }
      if (!wet) { D.rect(10, 176, 24, 14, '1'); D.text('DRY', 22, 179, 'q', { a: 'c', sh: false }); }
      else for (let i = 0; i < 6; i++) { const x = 20 + i * 36, y = 168 + Math.abs(Math.sin((f + i * 20) / 10)) * -8; D.rect(x, y, 5, 10, '1'); D.rect(x + 1, y - 4, 3, 4, 'b'); }
    } else if (sc === 'buck') {
      sky(['I', 'v'], 'u');
      for (let i = 0; i < 30; i++) D.px((i * 71) % SW, (i * 37) % 90, '6');
      D.rect(0, 150, SW, 60, 'f');
      // the THUNDER MULE side on, chrome stacks smoking, Buck in the window
      const x = 40 + Math.min(0, (t - 60) * 0) , y = 100;
      D.rect(x, y + 20, 160, 30, '1'); D.rect(x + 2, y + 22, 100, 26, 'E'); D.text('HOPE', x + 52, y + 28, 'z', { a: 'c', sh: false }); D.text('SPRINGS H2O', x + 52, y + 37, 'z', { a: 'c', sh: false });
      D.rect(x + 104, y, 54, 50, '1'); D.rect(x + 106, y + 2, 50, 46, 'q'); D.rect(x + 106, y + 2, 50, 4, 'p'); D.rect(x + 112, y + 8, 22, 16, 'z'); D.rect(x + 113, y + 9, 20, 4, 'x');
      D.rect(x + 118, y + 12, 10, 10, 'b'); D.rect(x + 116, y + 10, 14, 4, 'd'); D.rect(x + 120, y + 16, 2, 2, '1'); D.rect(x + 124, y + 16, 2, 2, '1'); D.rect(x + 119, y + 20, 8, 1, 'e');
      D.rect(x + 100, y - 16, 4, 40, '8'); D.rect(x + 100, y - 18, 4, 2, '7');
      for (let i = 0; i < 6; i++) { const r = ((f + i * 10) % 60); D.rect(x + 100 - r / 3, y - 22 - r, 4 + r / 10, 4, r < 30 ? '9' : '2'); }
      for (const wx of [x + 20, x + 60, x + 90, x + 140]) { C_.disc(wx, y + 52, 9, '0'); C_.disc(wx, y + 52, 4, '8'); }
      D.rect(x + 152, y + 30, 8, 14, '8'); D.rect(x + 154, y + 32, 4, 4, 'l');
    } else if (sc === 'load') {
      sky(['G', 'b'], 'c');
      D.rect(0, 120, SW, 90, 'E');
      const items = [['tr_water', 'y', 'WATER'], ['tr_magnet', 'm', 'MAGNET'], ['tr_tnt', 'q', 'TNT']];
      items.forEach((it, i) => { const x = 50 + i * 70, y = 110 - (t > 20 + i * 20 ? 0 : 30); if (t < 10 + i * 20) return; drawRot(it[0], x, y, 0); D.text(it[2], x, y + 26, it[1], { a: 'c' }); });
    } else if (sc === 'flee') {
      sky(['o', 'n'], 'G');
      D.rect(0, 120, SW, 90, 'c');
      for (let i = 0; i < 6; i++) { const x = ((i * 50 + t * (1.2 + i * 0.1)) % 300) - 30, y = 140 + i * 10; drawRot('spike0', x, y, Math.PI / 2); for (let k = 1; k < 5; k++) D.rect(x - 8 - k * 5, y + (k & 1), 3, 2, 'E'); }
    } else {
      sky(['A', 'y'], 'x');
      C_.disc(120, 120, 30, 'l'); C_.disc(120, 120, 26, 'm'); D.rect(0, 120, SW, 90, 'c');
      for (let y = 120; y < 210; y += 2) { const w = 4 + (y - 120) * 0.9; D.rect(120 - w, y, w * 2, 2, '9'); if (((y + f) >> 2) & 1) D.rect(119, y, 2, 2, 'm'); }
      drawRot('rig', 120, 196 - Math.min(40, t * 0.2), 0);
    }
  },

  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに（全ゲーム）」, bitbox-spec §2):
     town: Hope Springs baking in the heat (the air shimmers), the water tower's gauge on EMPTY, one last drop out of the tap
       into a bucket (PLINK); a tumbleweed rolls through; then dust on the road — the Hyenas tear past the town sign, YIP YIP
       YAHOO!, and knock it flat. buck: a truck stop at night, the neon EAT sign buzzing; the THUNDER MULE parked; the cab
       light comes on, the headlights flare, the stacks blast smoke (VRRROOOM), the air horn (HONK HONK!) and away it rolls.
     load: the three loads drop on to the yard one by one, stamped (WATER, MAGNET, TNT); then from above the rig on the road,
       its trailer swinging out — SWING! — knocking the Hyenas' spikes and bikes off the road (WHAM!). */
  hyenaBike(x, y, t, i, flip) {
    // side view: a dirt bike with a hunched rider in a hyena mask
    const s = flip ? -1 : 1, C_ = C(); x = Math.round(x); y = Math.round(y);
    C_.disc(x - 8 * s, y, 4, '0'); C_.disc(x + 8 * s, y, 4, '0'); C_.disc(x - 8 * s, y, 1.5, '8'); C_.disc(x + 8 * s, y, 1.5, '8');
    D.rect(x - 8, y - 5, 16, 3, '9'); D.rect(x - 2, y - 8, 6, 4, 'q'); D.rect(x + 6 * s - (s < 0 ? 2 : 0), y - 10, 2, 6, '8');
    D.rect(x - 4, y - 16, 6, 9, 'e'); D.rect(x - 3 + 3 * s, y - 21, 6, 6, 'd'); D.px(x + 3 * s + (s > 0 ? 2 : -1), y - 19, 'p'); D.rect(x - 2 + 3 * s, y - 23, 2, 2, 'd'); D.rect(x + 1 + 3 * s, y - 23, 2, 2, 'd');
    if ((t + i * 5) & 2) D.rect(x - 14 * s - (s < 0 ? 0 : 4), y - 2, 4, 2, '9');
  },
  openArt(sc, t) {
    const C_ = C(), f = this.S.frame, g = D.g;
    const sky = (top, bot) => { for (let y = 0; y < 210; y += 6) D.rect(0, y, SW, 6, y < 70 ? top[0] : y < 120 ? top[1] : bot); };
    if (sc === 'town') {
      sky(['o', 'n'], 'm');
      C_.disc(180, 60, 22, 'l'); C_.disc(180, 60, 18, 'D');
      // the heat shimmer over the ground
      D.rect(0, 150, SW, 60, 'c'); for (let x = 0; x < SW; x += 7) D.px(x, 152 + (x * 13) % 40, 'd');
      for (let y = 136; y < 150; y += 3) for (let x = (y * 5) % 12; x < SW; x += 24) D.rect(x + Math.sin((t + y) / 6) * 3, y, 8, 1, 'l');
      // the water tower with its gauge, the tap and the bucket
      D.rect(60, 70, 4, 80, '1'); D.rect(96, 70, 4, 80, '1'); D.rect(72, 100, 2, 50, '1'); D.rect(49, 46, 62, 28, '1'); D.rect(51, 48, 58, 24, 'F'); D.rect(51, 48, 58, 3, 'E');
      D.text('HOPE', 80, 52, '1', { a: 'c', sh: false }); D.text('SPRINGS', 80, 60, '1', { a: 'c', sh: false });
      D.rect(103, 50, 5, 20, '1'); D.rect(104, 68 - 1, 3, 1, 'q'); C_.alpha(C_.pulse(t, 32, 0.25), () => D.text('EMPTY', 106, 36 + C_.bob(t, 32, 1), 'q', { a: 'c', sh: '0' }));
      D.rect(73, 146, 8, 3, '8'); const dp = (t % 90); if (dp < 30) D.rect(77, 150 + dp * 0.6, 1, 2, 'x'); if (dp >= 30 && dp < 54) C_.pop('PLINK', 92, 154, 'x', dp - 30, 24, { rise: 5 });
      D.rect(72, 166, 10, 10, '9'); D.rect(72, 166, 10, 2, '8');
      for (let i = 0; i < 5; i++) { const x = 120 + i * 24; D.rect(x, 128, 20, 22, '1'); D.rect(x + 1, 129, 18, 21, 'e'); D.rect(x + 6, 138, 5, 6, '1'); }
      // the town sign at the roadside (knocked flat when the Hyenas pass)
      const flat = t > 236, fk = flat ? Math.min(1, (t - 236) / 10) : 0;
      g.save(); g.translate(206, 186); g.rotate(fk * 1.4); D.rect(-1, -26, 3, 26, '1'); D.rect(-16, -36, 32, 14, 'j'); D.frame(-15, -35, 30, 12, 'D'); D.text('HOPE', 0, -32, 'D', { a: 'c', sh: false }); g.restore();
      // the tumbleweed
      if (t > 40 && t < 200) { const x = -16 + (t - 40) * 1.8, y = 182 - Math.abs(Math.sin(t / 8)) * 10; drawRot('tumble', x, y, t * 0.2); }
      // the Hyenas: dust on the horizon at 160, then tearing through from the right at 200
      if (t > 160 && t < 220) for (let i = 0; i < 6; i++) C_.disc(250 - (t - 160) * 0.8 + i * 6, 146 - (i % 3) * 3, 3 + (t - 160) / 20, 'd');
      if (t > 200) {
        for (let i = 0; i < 5; i++) { const x = 270 - (t - 200 - i * 8) * 3.2; if (x < -30 || x > 280) continue; this.hyenaBike(x, 192 - (i % 2) * 6, t, i, true); for (let j = 0; j < 3; j++) C_.disc(x + 18 + j * 8, 190 - j * 2, 3 + j, 'd'); }
        if (t < 300) C_.pop('YIP YIP YAHOO!', 120 + Math.sin(t / 5) * 2, 104, 'p', (t - 200) % 40, 38, { squash: 1 });
      }
    } else if (sc === 'buck') {
      sky(['I', 'v'], 'u');
      for (let i = 0; i < 30; i++) D.px((i * 71) % SW, (i * 37) % 90, (f + i * 7) % 40 < 3 ? '7' : '6');
      D.rect(0, 150, SW, 60, 'f');
      // the truck stop: a diner box and its buzzing neon EAT sign
      D.rect(150, 96, 90, 54, '1'); D.rect(152, 98, 86, 50, '2'); for (let i = 0; i < 4; i++) D.rect(158 + i * 20, 112, 14, 12, (f >> 5) + i & 3 ? 'm' : 'n');
      const buzz = (f % 97) < 5 || (f % 131) < 3; D.rect(180, 66, 44, 22, '1'); D.frame(181, 67, 42, 20, buzz ? '2' : 'p'); if (!buzz) { D.text('EAT', 202, 73, 'p', { a: 'c', sh: false }); g.save(); g.globalAlpha = 0.15; C_.disc(202, 77, 26, 'p'); g.restore(); }
      // the THUNDER MULE, side on, facing right: cab light at 30, headlights at 60, the stacks at 90, horn at 150, away at 200
      const go = Math.max(0, t - 200), x = Math.round(-30 + go * go * 0.02), y = 100;
      if (t > 60) { g.save(); g.globalAlpha = 0.28; g.fillStyle = BB.PAL.l; g.beginPath(); g.moveTo(x + 158, y + 34); g.lineTo(x + 260, y + 20); g.lineTo(x + 260, y + 60); g.closePath(); g.fill(); g.restore(); }
      D.rect(x, y + 20, 160, 30, '1'); D.rect(x + 2, y + 22, 100, 26, 'E'); D.text('HOPE', x + 52, y + 28, 'z', { a: 'c', sh: false }); D.text('SPRINGS H2O', x + 52, y + 37, 'z', { a: 'c', sh: false });
      D.rect(x + 104, y, 54, 50, '1'); D.rect(x + 106, y + 2, 50, 46, 'q'); D.rect(x + 106, y + 2, 50, 4, 'p'); D.rect(x + 112, y + 8, 22, 16, t > 30 ? 'l' : 'z'); D.rect(x + 113, y + 9, 20, 4, t > 30 ? 'D' : 'x');
      D.rect(x + 118, y + 12, 10, 10, 'b'); D.rect(x + 116, y + 10, 14, 4, 'd'); D.rect(x + 120, y + 16, 2, 2, '1'); D.rect(x + 124, y + 16, 2, 2, '1'); D.rect(x + 119, y + 20, 8, 1, 'e');
      D.rect(x + 100, y - 16, 4, 40, '8'); D.rect(x + 100, y - 18, 4, 2, '7'); if (((f >> 2) % 9) === 0) D.rect(x + 101, y - 14, 1, 30, '7');
      if (t > 90) for (let i = 0; i < 8; i++) { const r = ((f * (t < 130 ? 2 : 1) + i * 8) % 60); D.rect(x + 100 - r / 3 - go * 0.3, y - 22 - r, 4 + r / 8, 4, r < 30 ? '9' : '2'); }
      for (const wx of [x + 20, x + 60, x + 90, x + 140]) { C_.disc(wx, y + 52, 9, '0'); C_.disc(wx, y + 52, 4, '8'); const a = go * 0.3; D.px(wx + Math.cos(a) * 3, y + 52 + Math.sin(a) * 3, '7'); }
      D.rect(x + 152, y + 30, 8, 14, '8'); D.rect(x + 154, y + 32, 4, 4, t > 60 ? 'l' : '2');
      if (t > 90 && t < 140) C_.alpha(C_.fa(t, 90, 140, 8), () => D.text('VRRROOOM', x + 90 + Math.sin(t * 1.3) * 1.5, y - 50, 'n', { a: 'c', sh: '0' }));
      if (t > 150 && t < 196) { C_.pop('HONK! HONK!', 120, 36, 'l', t - 150, 46, { s: 2, squash: 1 }); for (let i = 0; i < 3; i++) D.rect(x + 108 + i * 4, y - 9 - Math.sin(t / 2) * 1.5 - i * 3, 6, 1, 'l'); }
    } else {
      // load: the three loads stamped on to the yard, then the rig on the road from above, swinging its trailer
      if (t < 160) {
        sky(['G', 'b'], 'c'); D.rect(0, 120, SW, 90, 'E'); for (let x = 0; x < SW; x += 20) D.rect(x, 120, 1, 90, 'F');
        const items = [['tr_water', 'y', 'WATER'], ['tr_magnet', 'm', 'MAGNET'], ['tr_tnt', 'q', 'TNT']];
        items.forEach((it, i) => { const t0 = 10 + i * 30; if (t < t0) return; const k = C_.bounce(C_.k(t, t0, t0 + 20)), x = 50 + i * 70, y = Math.round(130 - (1 - k) * 140); drawRot(it[0], x + 2, y + 2, 0, '1'); drawRot(it[0], x, y, 0); if (k >= 1) { D.text(it[2], x, y + 30, it[1], { a: 'c' }); if (t < t0 + 44) C_.pop('CLUNK!', x, y - 30, '7', t - t0 - 20, 24, { rise: 6 }); } });
        if (t > 110) C_.big('LOADED!', 120, 40, { s: 2, ital: 3, fill: ['7', 'l', 'l', 'm', 'm', 'n', 'n'], ol: '0', sh: '0', sd: 1, a: 'c', fx: i => t < 110 + i * 2 ? { hide: 1 } : null });
      } else {
        const q = t - 160, roll = q * 3;
        this.roadStrip(0, 210, f, roll);
        const sw = Math.sin(q / 14) * 0.9, rx = 120, ry = 150;
        // the Hyenas' things in the road, knocked flying when the trailer's swing reaches them
        const things = [['spike0', 80, 20, -1], ['sidecar', 168, 60, 1], ['spike0', 70, 100, -1], ['buggy', 172, 150, 1]];
        things.forEach(([nm, tx, at, side], i) => {
          const ty = -20 + (q - at) * 3; if (q < at || ty > 230) return;
          const hitQ = at + 50, hit = q > hitQ;
          if (!hit) drawRot(nm, tx, ty, Math.PI);
          else { const a = q - hitQ; drawRot(nm, tx + side * a * 4, ty - a * 2, a * 0.4); if (a < 20) C_.spark(tx, ty + 4, 4, 'l', 'n'); if (a < 26) C_.pop('WHAM!', tx, ty - 16, 'l', a, 26, { rise: 6 }); }
        });
        const tx = rx + Math.sin(sw) * 34, ty = ry + Math.cos(sw) * 34;
        drawRot('tr_water', tx + 2, ty + 2, -sw, '1'); drawRot('tr_water', tx, ty, -sw);
        drawRot('rig', rx + 2, ry + 2, 0, '1'); drawRot('rig', rx, ry, 0);
        C_.alpha(C_.clamp((Math.abs(Math.cos(q / 14)) - 0.7) / 0.2, 0, 1), () => D.text('SWING!', 120, 40, 'm', { a: 'c', s: 2, sh: '0' }));
      }
    }
  },

  /* ---------------- the stage card: a green guide sign on its gantry ---------------- */
  // the gantry swings down from the top with a bounce; the sign carries a route shield with the stage number, the leg's
  // name, the miles left to Hope Springs, and the driver's orders on a CB strip under it. Then it rises out of the way
  drawIntro() {
    const S = this.S, t = S.t, C_ = C(), def = this.def();
    if (S.tut) return;
    const inK = C_.bounce(C_.k(t, 0, 26)), outK = C_.inn(C_.k(t, 126, 150));
    const y0 = Math.round(-110 + 150 * inK - 170 * outK), x0 = 22, w = 196, h = 92;
    if (y0 + h < OY) return;
    // the gantry: two steel posts down past the screen edges and a truss across the top
    D.rect(0, y0 - 14, SW, 8, '9'); for (let x = 0; x < SW; x += 12) { D.rect(x, y0 - 14, 1, 8, '8'); D.rect(x + 6, y0 - 12, 1, 4, '2'); } D.rect(0, y0 - 14, SW, 1, '8');
    D.rect(x0 + 30, y0 - 7, 3, 8, '8'); D.rect(x0 + w - 33, y0 - 7, 3, 8, '8');
    // the sign: dark green, a white rounded border, the reflective sheen
    D.rect(x0 + 3, y0 + 3, w, h, '0');
    D.rect(x0, y0, w, h, 'j'); D.frame(x0 + 3, y0 + 3, w - 6, h - 6, 'D'); D.frame(x0 + 4, y0 + 4, w - 8, h - 8, 'D');
    for (const [cx, cy] of [[x0 + 3, y0 + 3], [x0 + w - 4, y0 + 3], [x0 + 3, y0 + h - 4], [x0 + w - 4, y0 + h - 4]]) D.px(cx, cy, 'j');
    // the route shield (a badge with the stage number)
    const sx = x0 + 32, sy = y0 + 32;
    D.rect(sx - 24, sy - 19, 48, 32, '0'); D.rect(sx - 23, sy - 18, 46, 28, 'D'); D.rect(sx - 21, sy - 8, 42, 18, '1'); D.rect(sx - 21, sy - 16, 42, 8, 'q'); D.text('STAGE', sx, sy - 15, '7', { a: 'c', sh: false });
    for (let i = 0; i < 12; i++) D.rect(sx - 23 + i * 2, sy + 10 + i, 46 - i * 4, 1, 'D'); for (let i = 0; i < 10; i++) D.rect(sx - 21 + i * 2, sy + 10 + i, 42 - i * 4, 1, '1');
    C_.big(C_.num(S), sx, sy - 5, { s: 2, fill: ['7'], ol: null, a: 'c', fx: i => t < 30 ? { hide: 1 } : null });
    // the leg's name in sign letters, typed in; the miles to go
    const nm = def.name, ny = y0 + 18;
    if (t > 22) C_.big(nm.length > 10 ? nm : nm, x0 + 64 + (w - 70) / 2, ny, { s: nm.length > 9 ? 1 : 2, fill: ['7'], sh: '0', sd: 1, a: 'c', fx: i => t < 26 + i * 3 ? { hide: 1 } : null });
    if (t > 50) { D.text('HOPE SPRINGS', x0 + 62, y0 + 48, 'D', { sh: false }); D.text('↑', x0 + 62 + 104, y0 + 48, 'D', { sh: false }); D.text(MILES[S.stage % 5] + ' MI', x0 + w - 10, y0 + 62, 'D', { a: 'r', sh: false }); }
    if (S.round > 1 && t > 40) D.text('ROUND ' + S.round, x0 + 62, y0 + 62, 'm', { sh: false });
    // the CB strip: the orders, typed out
    if (t > 60 && t < 140) {
      const q = 'CB: ' + (ORDERS[S.stage] || ''), tw = D.tw(q) + 14, by = y0 + h + 8;
      D.rect(120 - tw / 2, by, tw, 13, '1'); D.frame(120 - tw / 2, by, tw, 13, 'n');
      const s = C_.type(q, t - 60, 0.9); D.text(s, 120 - tw / 2 + 7, by + 3, 'l', { sh: false });
      if (s.length < q.length || (t >> 3) & 1) D.rect(120 - tw / 2 + 7 + s.length * 8, by + 3, 6, 7, 'n');
    }
  },

  /* ---------------- STAGE CLEAR: the bill of lading ---------------- */
  // the paper slides up from the bottom; the bonuses are typed line by line, a red DELIVERED stamp slams on
  drawClear() {
    const S = this.S, t = S.t, C_ = C();
    if (t < 20) return;
    const k = C_.out(C_.k(t, 20, 60)), y = Math.round(330 - 260 * k), x = 30, w = 180, h = 214;
    D.rect(x + 4, y + 4, w, h, '0'); D.rect(x, y, w, h, 'D'); D.rect(x, y, w, 2, '7'); D.rect(x, y + h - 2, w, 2, 'E');
    for (let i = 0; i < 9; i++) D.px(x + 10 + i * 20, y + h - 4, 'E');
    D.text('BILL OF LADING', x + w / 2, y + 8, 'r', { a: 'c', sh: false }); D.rect(x + 8, y + 18, w - 16, 1, 'F');
    D.text('STAGE ' + C_.num(S), x + 10, y + 26, '1', { sh: false }); D.text(this.def().name, x + w - 10, y + 26, '1', { a: 'r', sh: false });
    D.text('CLEAR!', x + w / 2, y + 40, 'q', { a: 'c', s: 2, sh: false });
    const rows = [];
    if (t > 170) rows.push(['TRAILERS', S.tr.length + ' x', S.tb]);
    if (t > 196) rows.push(['FUEL', Math.round(S.fuel) + ' GAL', S.fb]);
    if (t > 222) rows.push(['WATER', Math.round(S.water || 0) + ' %', S.wb]);
    if (t > 248) rows.push(['NO MISS', S.nb ? 'YES' : '-', S.nb]);
    rows.forEach((r, i) => { const yy = y + 66 + i * 18; D.text(r[0], x + 10, yy, '1', { sh: false }); D.text(r[1], x + 122, yy, '9', { a: 'r', sh: false }); D.text(String(r[2] || 0), x + w - 10, yy, 'r', { a: 'r', sh: false }); D.rect(x + 8, yy + 11, w - 16, 1, 'E'); });
    // the trailers that made it, drawn small on the slip
    S.tr.forEach((tr, i) => { D.g.save(); D.g.translate(x + 24 + i * 26, y + 140); D.g.scale(0.5, 0.5); D.spr('tr_' + tr.k, 0, 0); D.g.restore(); for (let h2 = 0; h2 < 3; h2++) D.rect(x + 24 + i * 26 + h2 * 3, y + 162, 2, 3, h2 < tr.hp ? 'h' : 'E'); });
    D.text('SCORE ' + D.num(S.score), x + w / 2, y + 172, '1', { a: 'c', sh: false });
    D.text('SIGNED', x + 10, y + 192, '9', { sh: false }); D.rect(x + 60, y + 200, 70, 1, '9');
    for (let i = 0; i < 12; i++) D.px(x + 64 + i * 5, y + 197 - Math.abs(Math.sin(i)) * 4, '1');   // Buck's scrawl
    // DELIVERED: the rubber stamp slams down at an angle
    if (t > 276) {
      const sk = C_.out(C_.k(t, 276, 288)), sc = 1 + (1 - sk) * 0.8, g = D.g;
      g.save(); g.translate(x + w - 56, y + 130); g.rotate(-0.25); g.scale(sc, sc);
      D.frame(-46, -12, 92, 24, 'q'); D.frame(-44, -10, 88, 20, 'q'); D.text('DELIVERED', 0, -4, 'q', { a: 'c', sh: false });
      g.restore();
      if (t === 277) { S.shake = 6; Chip.sfx('stamp'); }
    }
    if (t > 300 && (t >> 4) & 1) D.text('A NEXT', 120, 300, '7', { a: 'c' });
  },

  /* ---------------- CONTINUE: the CB radio ---------------- */
  // a CB rig under the dash: the channel display counts down 9..0, the handset swings, YES / NO on two toggle switches
  drawContinue() {
    const S = this.S, t = S.t, C_ = C(), n = clamp(9 - Math.floor(t / 60), 0, 9), f = this.S.frame;
    C_.dim(SW, SH, '0', 12, OY, PB);
    const x = 20, y = 70, w = 200, h = 120;
    D.rect(x + 3, y + 3, w, h, '0'); D.rect(x, y, w, h, '9'); D.rect(x, y, w, 2, '8'); D.rect(x + 2, y + h - 3, w - 4, 2, '2');
    D.text('BREAKER 1-9!', x + w / 2, y + 8, 'l', { a: 'c' });
    D.text('CONTINUE?', x + w / 2, y + 22, '7', { a: 'c', s: 2 });
    // the channel display (red seven-segment look)
    D.rect(x + 14, y + 44, 56, 46, '0'); D.frame(x + 13, y + 43, 58, 48, '2'); D.text('CH', x + 18, y + 48, 'r', { sh: false });
    C_.big(String(n), x + 42, y + 54, { s: 4, fill: ['p', 'p', 'q'], a: 'c', fx: () => (t % 60) < 4 ? { c: { s: 4, fill: ['7'], a: 'c' } } : null });
    // the dials and the swinging handset on its coiled cord
    for (const [dx, lab] of [[90, 'VOL'], [124, 'SQL']]) { C_.disc(x + dx + 10, y + 56, 9, '1'); C_.disc(x + dx + 10, y + 56, 7, '8'); const a = -2 + (t / 40 + dx) % 3; D.rect(x + dx + 10 + Math.cos(a) * 5, y + 56 + Math.sin(a) * 5, 2, 2, '0'); D.text(lab, x + dx + 10, y + 70, '6', { a: 'c', sh: false }); }
    const sw = Math.sin(t / 18) * 0.3, hx = x + 176 + Math.sin(sw) * 14, hy = y + 74 + Math.cos(sw) * 10;
    for (let i = 0; i < 10; i++) D.px(x + 176 + (hx - x - 176) * i / 10 + Math.sin(i * 1.7) * 2, y + 44 + (hy - y - 44) * i / 10, '1');
    D.rect(hx - 6, hy - 10, 12, 22, '1'); D.rect(hx - 5, hy - 9, 10, 20, '2'); D.rect(hx - 3, hy - 7, 6, 4, '9');
    // YES / NO toggles
    for (let i = 0; i < 2; i++) { const bx = x + 30 + i * 90, on = S.cs === i; D.rect(bx, y + 96, 60, 18, on ? (i ? 'q' : 'h') : '2'); D.frame(bx, y + 96, 60, 18, on ? '7' : '9'); D.text(i ? 'NO' : 'YES', bx + 30, y + 101, on ? '7' : '8', { a: 'c' }); }
    D.text('CREDIT ' + S.cont, x + w / 2, y + h + 10, '8', { a: 'c' });
    // the story, under the radio: the THUNDER MULE stalled on the road, a Hyena bike pulling up around it every second,
    // the gang's van blocking the road in front from three seconds left; their chatter crackles over the CB on top
    this.roadStrip(212, PB, f);
    this.stalled(120, 262, f);
    this.gang(t, Math.min(9, Math.floor(t / 60) + 1), (t % 60) / 60, n <= 3 ? C_.out(C_.k(t, 360, 400)) : 0, f);
    const said = n >= 7 ? "HYENA: KING'S STALLED!" : n >= 4 ? 'HYENA: BOX HIM IN, BOYS!' : n >= 1 ? "BOSS: THAT WATER'S MINE!" : 'BOSS: HEH HEH HEH...';
    D.rect(8, 30, SW - 16, 22, '0'); D.frame(8, 30, SW - 16, 22, '2'); D.text('CB', 14, 37, 'r', { sh: false });
    D.text(C_.type(said, t % 180, 0.8), 34, 37, n <= 3 ? 'p' : 'n', { sh: false });
  },
  /* ---- the story of CONTINUE? / GAME OVER (こあ 2026-12-12「幕間は物語に沿った動きのある演出に」) ---- */
  // a stretch of desert two-lane between y0 and y1, the centre line rolling slowly when moving
  roadStrip(y0, y1, f, roll) {
    D.rect(0, y0, SW, y1 - y0, 'f'); for (let y = y0; y < y1; y += 3) if ((y * 7) % 11 < 2) D.rect((y * 37) % SW, y, 2, 1, 'e');
    D.rect(40, y0, 160, y1 - y0, '2'); D.rect(40, y0, 2, y1 - y0, 'D'); D.rect(198, y0, 2, y1 - y0, 'D');
    for (let y = y0 - 20 + ((roll || 0) % 20); y < y1; y += 20) D.rect(119, Math.max(y0, y), 2, Math.min(10, y1 - Math.max(y0, y)), 'm');
  },
  // the rig with the water tanker behind it, stopped, steam out of the radiator
  stalled(x, y, f, noTrailer) {
    if (!noTrailer) { drawRot('tr_water', x + 2, y + 34, 0, '1'); drawRot('tr_water', x, y + 32, 0); }
    drawRot('rig', x + 2, y + 2, 0, '1'); drawRot('rig', x, y, 0);
    for (let i = 0; i < 4; i++) { const q = (f * 0.7 + i * 9) % 36; C().disc(x - 4 + i * 3 + Math.sin((f + i * 20) / 9) * 3, y - 14 - q, 1 + q / 10, q < 20 ? '8' : '9'); }
  },
  // the Hyenas: n bikes in a ring round the rig (the newest riding in, k 0..1 of its second), the van rolling in to block
  gang(t, n, k, van, f) {
    const P = [[70, 230], [170, 230], [64, 264], [176, 264], [74, 296], [166, 296], [92, 222], [150, 222], [146, 300]];
    for (let i = 0; i < n; i++) {
      let [bx, by] = P[i]; const nm = i % 3 === 2 ? 'buggy' : 'sidecar';
      if (i === n - 1 && k < 0.6) { const q = 1 - C().out(k / 0.6); by += 120 * q; bx += (bx < 120 ? -1 : 1) * 30 * q; }
      const wob = Math.sin((t + i * 13) / 4) * 0.08, a = Math.atan2(120 - bx, by - 250) * 0.3 + wob;
      drawRot(nm, bx + 1, by + 1, a, '1'); drawRot(nm, bx, by + ((t >> 2) + i & 1), a);
      if ((t + i * 11) % 90 < 20) D.text(i & 1 ? 'VROOM' : 'HEH', bx, by - 18, 'n', { a: 'c', sh: '0' });
    }
    if (van > 0) { const vy = Math.round(232 - 50 * (1 - van)), g = D.g; g.save(); g.beginPath(); g.rect(0, 212, SW, PB - 212); g.clip(); drawRot('van', 122, vy + 2, Math.PI, '1'); drawRot('van', 120, vy, Math.PI); g.restore(); if (van >= 1 && (t >> 4) & 1) D.text('SCREECH!', 120, 214, 'p', { a: 'c', sh: '0' }); }
  },

  /* ---------------- GAME OVER: the punch line. The Hyenas chain up the water tanker, unhook it and tow it off up the road,
     YEE-HAW!, water spilling behind; Buck's cab is left alone on the asphalt, steaming, a tumbleweed rolls past; then night
     falls and the ROAD CLOSED barricade slides in ---------------- */
  drawOver() {
    const S = this.S, t = S.t, C_ = C(), f = S.frame || t;
    C_.dim(SW, SH, '0', 13, OY, PB);
    const HOOK = 18, PULL = 40;
    this.roadStrip(OY, PB, f);
    const rx = 120, ry = 252;
    // the trailer: hooked by the buggy's chain, swung out to the left lane, then towed away up the road
    const sw = C_.out(C_.k(t, HOOK, PULL)), go = Math.max(0, t - PULL), up = go * go * 0.06 + go * 0.4;
    const tx = rx - sw * 40, ty = ry + 32 - sw * 10 - up, ta = sw * 0.35 * Math.max(0, 1 - go / 20);
    const bx = tx - 4, by = ty - 46 - (t < HOOK ? (HOOK - t) * 4 : 0);
    // water spilling out of the tanker as it goes
    for (let i = 0; i < 30; i++) { const q = go - i * 2; if (q <= 0) break; const qy = ry + 32 - sw * 10 - (q * q * 0.06 + q * 0.4) + 22; if (qy > OY && qy < PB) D.rect(tx - 1 + ((i * 5) % 3), qy, 2, 2, i % 3 ? 'x' : 'y'); }
    this.stalled(rx, ry, f, true);
    if (ty > OY - 40) { drawRot('tr_water', tx + 2, ty + 2, ta, '1'); drawRot('tr_water', tx, ty, ta); }
    if (t < PULL + 4) for (let i = 0; i < 4; i++) D.rect(rx - 1 + (tx - rx) * i / 4, ry + 12 + (ty - 18 - ry - 12) * i / 4, 2, 2, '8');   // the coupling, pulled apart
    // the chain from the buggy to the tanker
    if (by > OY - 30) { for (let i = 0; i <= 8; i++) { const cx = bx + (tx - bx) * i / 8, cy = by + 10 + (ty - 18 - by - 10) * i / 8 + Math.sin(i / 8 * Math.PI) * (go ? 0 : 3); D.rect(cx - 1, cy, 3, 2, i & 1 ? '9' : '8'); } drawRot('buggy', bx + 1, by + 1, ta * 0.5, '1'); drawRot('buggy', bx, by, ta * 0.5); }
    // the bikes riding escort, then off ahead of it
    for (let i = 0; i < 6; i++) { const ex = [70, 170, 60, 180, 90, 150][i], ey = [210, 214, 250, 254, 290, 292][i] - Math.max(0, go - i * 3) ** 2 * 0.07 - Math.max(0, go - i * 3) * 0.5; if (ey > OY - 20) { drawRot(i % 3 === 2 ? 'buggy' : 'sidecar', ex + 1, ey + 1, 0, '1'); drawRot(i % 3 === 2 ? 'buggy' : 'sidecar', ex, ey + ((t >> 2) + i & 1), 0); } }
    if (t >= HOOK && t < HOOK + 18) D.text('CLANK!', tx - 30, ty - 4, '7', { a: 'c', sh: '0' });
    if (go > 4 && go < 70) D.text('YEE-HAW!', 120, 70 + ((t >> 2) & 1), 'n', { a: 'c', s: go < 10 ? 2 : 1, sh: '0' });
    // the tumbleweed bounces across in front of the abandoned cab
    if (t > 96 && t < 220) { const q = t - 96, x = -10 + q * 1.4, y = ry - 36 - Math.abs(Math.sin(q / 9)) * 10; drawRot('tumble', x, y, q * 0.2); }
    if (t > 120 && t < 170) D.text('...', rx + 18, ry - 30, '7', { sh: '0' });
    // night: the barricade slides in, ROAD CLOSED, GAME OVER
    if (t > 140) {
      const k = C_.out(C_.k(t, 140, 170)), y = 110, x0 = Math.round(-200 + 220 * k);
      D.rect(x0, y, 200, 40, '0');
      for (let i = 0; i < 2; i++) { const yy = y + 4 + i * 18; D.rect(x0 + 4, yy, 192, 14, 'D'); for (let s2 = 0; s2 < 192; s2 += 16) for (let r = 0; r < 14; r++) { const xx = s2 + r; if (xx < 192) D.rect(x0 + 4 + xx, yy + r, 8, 1, 'o'); } }
      D.rect(x0 + 20, y + 40, 4, 30, '8'); D.rect(x0 + 176, y + 40, 4, 30, '8');
      for (const lx of [x0 + 22, x0 + 178]) { D.rect(lx - 4, y - 10, 8, 10, '1'); C_.disc(lx, y - 6, 3, ((f >> 4) & 1) ? 'l' : 'n'); if ((f >> 4) & 1) C_.ring(lx, y - 6, 6, 'n'); }
    }
    if (t > 170) { D.rect(40, 30, 160, 40, '0'); D.frame(40, 30, 160, 40, 'q'); D.text('ROAD CLOSED', 120, 36, 'q', { a: 'c' }); C_.big('GAME OVER', 120, 50, { s: 2, fill: ['7', '6', '8'], ol: '0', a: 'c', fx: i => t < 176 + i * 4 ? { hide: 1 } : null }); }
    if (t > 200 && S.score > 0) D.text('SCORE ' + D.num(S.score), 120, 196, '7', { a: 'c', sh: '0' });
  },

  /* ---------------- THE END: dawn at Hope Springs ---------------- */
  drawTheEnd() {
    const S = this.S, t = S.t, C_ = C(), f = S.frame;
    D.clear('0');
    for (let y = 0; y < SH; y += 4) D.rect(0, y, SW, 4, y < 80 ? 'I' : y < 130 ? 'v' : y < 160 ? 'u' : y < 180 ? 't' : 'n');
    C_.disc(120, 186, 26, 'l'); C_.disc(120, 186, 22, 'm');
    D.rect(0, 190, SW, 130, 'f'); for (let y = 190; y < 320; y += 2) { const w = 6 + (y - 190) * 0.8; D.rect(120 - w, y, w * 2, 2, '2'); if (((y + f) >> 2) & 1) D.rect(119, y, 2, 2, 'm'); }
    // the motel sign: THE END in neon, the arrow lighting bulb by bulb
    const on = t > 40 && ((t > 80) || (t >> 2) & 1);
    D.rect(30, 40, 180, 70, '1'); D.frame(30, 40, 180, 70, '9'); D.rect(116, 110, 8, 80, '9');
    C_.big('THE END', 120, 56, { s: 3, fill: on ? ['t', 'p'] : ['2'], ol: on ? 'u' : null, a: 'c' });
    for (let i = 0; i < 12; i++) { const lit = t > 60 && (i <= ((t - 60) >> 2) % 14); D.px(46 + i * 12, 96, lit ? 'l' : '2'); }
    if (t > 120) { D.text('THANK YOU FOR PLAYING', 120, 236, '7', { a: 'c' }); D.text('SCORE ' + D.num(S.score), 120, 252, 'm', { a: 'c' }); }
    drawRot('rig', 120, 300 - Math.min(80, Math.max(0, t - 30) * 0.5), 0);
  },
});
})();
