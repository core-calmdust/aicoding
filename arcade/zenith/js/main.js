/* BLOOMLINE — the page: renderer, camera, the screens and the loop (claude/zenith-spec.md).
   The race runs at a fixed 60 steps a second (sim.js); the picture is drawn every display frame with the cars
   between their last two steps, so it is smooth on 120 Hz screens too. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { COURSES, K, frame, newFrame, surface } from 'zen/track';
import { Race, MACH, PLAYABLE, SCH_OF, LAPS, KMH, PILOT_NAME } from 'zen/sim';
import { buildWorld, U, FOG, PAL } from 'zen/world';
import { makeCar, placeCar, Trails, makeEnv, SCHEMES, carAcross, nozOf } from 'zen/cars';
import { IN, initInput, pollInput, rumble } from 'zen/input';
import { audioInit, sfx, engine, music, musicTempo, setSound, AU, audioPause } from 'zen/audio';
import { T, initLang, setLang, LANG } from 'zen/i18n';
import * as H from 'zen/hud';

const IS_TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
const tk = COURSES[0];
const QS = new URLSearchParams(location.search);

/* ---------------- renderer, scene, post ---------------- */
const glc = document.getElementById('glCanvas'), hud = document.getElementById('hudCanvas'), hg = hud.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, powerPreference: 'high-performance' });
let PR = IS_TOUCH ? Math.min(devicePixelRatio || 1, 1) * 0.8 : Math.min(devicePixelRatio || 1, 1.25);
if (QS.get('pr')) PR = +QS.get('pr');
const scene = new THREE.Scene();
scene.background = PAL.bg.clone();
scene.fog = new THREE.Fog(PAL.fog.clone(), FOG.near, FOG.far);
const camera = new THREE.PerspectiveCamera(66, 16 / 9, 0.3, 9000);
scene.add(new THREE.HemisphereLight(0x8a7aff, 0x2a0c40, 1.1));
const key = new THREE.DirectionalLight(0xffe8f4, 1.6); key.position.set(-300, 700, 300); scene.add(key);
const rim = new THREE.DirectionalLight(0xff3aa8, 1.4); rim.position.set(400, 120, -500); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0x8ff4d0, 0.9); rim2.position.set(-200, -300, -100); scene.add(rim2);
makeEnv(renderer);
let composer, bloom, grade, VW = 1600, VH = 900;
function setupPost() {
  const msaa = renderer.capabilities.isWebGL2 && !IS_TOUCH ? 4 : 0;
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: msaa }));
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(VW, VH), 0.55, 0.45, 0.8);
  composer.addPass(bloom);
  grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uSpeed: { value: 0 }, uBoost: { value: 0 }, uRed: { value: 0 }, uFlash: { value: 0 }, uTime: { value: 0 }, uFlashC: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uSpeed, uBoost, uRed, uFlash, uTime; uniform vec3 uFlashC; varying vec2 vUv;
      void main(){
        vec2 uv = vUv, c = uv - vec2(0.5, 0.56);
        float amt = 0.010 * uSpeed + 0.034 * uBoost;
        vec3 col = vec3(0.0);
        for (int i = 0; i < 8; i++) { float k = float(i) / 7.0; col += texture2D(tDiffuse, uv - c * amt * k * smoothstep(0.08, 0.5, length(c))).rgb; }
        col /= 8.0;
        float ca = (0.0012 + 0.005 * uBoost) * length(c) * 2.0;
        col.r = mix(col.r, texture2D(tDiffuse, uv + c * ca).r, 0.7);
        col.b = mix(col.b, texture2D(tDiffuse, uv - c * ca).b, 0.7);
        float v = smoothstep(0.95, 0.28, length(c * vec2(1.0, 0.85)));
        col *= mix(0.5, 1.0, v);
        col += vec3(0.9, 0.04, 0.12) * uRed * (1.0 - v) * (0.65 + 0.35 * sin(uTime * 9.0));
        col = mix(col, uFlashC, uFlash);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  composer.addPass(grade);
  composer.addPass(new OutputPass());
}
setupPost();

/* ---------------- layout: a 16:9 stage that fills what it can ---------------- */
const stage = document.getElementById('stage');
let fitW = 1600, fitH = 900, lastFit = '';
function fit() {
  const mob = document.body.classList.contains('mobile');
  const top = mob ? 0 : (document.getElementById('topbar').offsetHeight || 36), foot = mob ? 0 : (document.getElementById('instructions-container').offsetHeight || 40);
  const aw = innerWidth - (mob ? 0 : 24), ah = innerHeight - top - foot - (mob ? 0 : 20);
  let w = aw, h = w * 9 / 16; if (h > ah) { h = ah; w = h * 16 / 9; }
  w = Math.max(320, Math.floor(w)); h = Math.max(180, Math.floor(h));
  const key2 = w + 'x' + h + 'x' + PR;
  if (key2 === lastFit) return; lastFit = key2;
  fitW = w; fitH = h;
  document.documentElement.style.setProperty('--gw', w + 'px'); document.documentElement.style.setProperty('--gh', h + 'px');
  renderer.setPixelRatio(PR); renderer.setSize(w, h, false);
  composer.setPixelRatio(PR); composer.setSize(w, h);
  bloom.setSize(Math.round(w * PR * 0.5), Math.round(h * PR * 0.5));
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const hp = Math.min(devicePixelRatio || 1, 2);
  hud.width = Math.round(w * hp); hud.height = Math.round(h * hp);
}
addEventListener('resize', fit);
document.addEventListener('fullscreenchange', () => { lastFit = ''; fit(); });

/* ---------------- the world ---------------- */
const W = buildWorld(scene, tk);
const trails = new Trails(scene, 20);
// the showroom: a platform of light where the machine is chosen (above the start straight)
const show = new THREE.Group(); scene.add(show);
{
  const fr = newFrame(), sp = { p: [0, 0, 0], n: [0, 0, 0] };
  frame(tk, tk.startLine - 60, fr); surface(fr, -K.RW * 5, 26, sp);
  show.position.set(sp.p[0], sp.p[1], sp.p[2]);
  const hex = new THREE.CylinderGeometry(6.2, 6.6, 0.5, 6);
  show.add(new THREE.Mesh(hex, new THREE.MeshStandardMaterial({ color: 0x1a1424, metalness: 0.7, roughness: 0.25 })));
  show.add(new THREE.LineSegments(new THREE.EdgesGeometry(hex), new THREE.LineBasicMaterial({ color: 0x8ff4d0 })));
  for (let k = 0; k < 3; k++) {
    const r = new THREE.Mesh(new THREE.RingGeometry(7 + k * 1.6, 7.12 + k * 1.6, 64), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffa3b8 : 0x8ff4d0, side: THREE.DoubleSide, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.3 + k * 0.05; show.add(r);
  }
  show.userData.dir = new THREE.Vector3(...fr.t);
}
let showCar = null, showSch = null;
function setShowCar(sch) {
  if (showSch === sch) return; showSch = sch;
  if (showCar) show.remove(showCar);
  showCar = makeCar(sch); showCar.position.y = 1.6; showCar.scale.setScalar(1.25); show.add(showCar);
}

/* ---------------- particles: sparks, the siphon stream, explosions ---------------- */
const PMAX = 900;
const pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 3), pSize = new Float32Array(PMAX);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3)); pGeo.setAttribute('size', new THREE.BufferAttribute(pSize, 1));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 900 } },
  vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float uScale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * uScale / max(1.0, -mv.z); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vC * a, 1.0); }',
});
const pts = new THREE.Points(pGeo, pMat); pts.frustumCulled = false; scene.add(pts);
const parts = [];
function spawn(p, v, col, life, size, drag) { if (parts.length >= PMAX) parts.shift(); parts.push({ p: p.slice(), v: v.slice(), c: col, life, t: 0, s: size || 0.5, drag: drag == null ? 0.96 : drag }); }
// wire shells of an explosion
const booms = [];
function boom(pos, col) {
  const g = new THREE.IcosahedronGeometry(1, 1), m = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.set(...pos); scene.add(m); booms.push({ m, t: 0 });
  const c = new THREE.Color(col);
  for (let k = 0; k < 90; k++) { const a = Math.random() * Math.PI * 2, b = Math.random() * 2 - 1, s = 0.3 + Math.random() * 1.1; spawn(pos, [Math.cos(a) * Math.sqrt(1 - b * b) * s, b * s, Math.sin(a) * Math.sqrt(1 - b * b) * s], k % 3 ? c : new THREE.Color(1, 0.9, 0.7), 40 + Math.random() * 40, 0.9 + Math.random(), 0.95); }
}
// warp streaks round the camera
const WN = 180, wGeo = new THREE.BufferGeometry(), wPos = new Float32Array(WN * 6), wCol = new Float32Array(WN * 6), wSeed = [];
for (let k = 0; k < WN; k++) { const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 14; wSeed.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7 + 2, z: Math.random() * 120, c: Math.random() < 0.5 ? PAL.cyan : Math.random() < 0.5 ? PAL.magenta : new THREE.Color(1, 1, 1) }); }
wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3)); wGeo.setAttribute('color', new THREE.BufferAttribute(wCol, 3));
const warp = new THREE.LineSegments(wGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
warp.frustumCulled = false; scene.add(warp);

/* ---------------- saved things ---------------- */
const SAVE = 'zenith-3d';
function load() { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch (e) { return {}; } }
function save(d) { try { localStorage.setItem(SAVE, JSON.stringify(d)); } catch (e) {} }
function mem() { const d = load(); return { rel: Object.assign({ kai: 0, sera: 0, doc: 0, pico: 0, apex: -1, volt: 0 }, d.rel || {}), races: d.races || 0, best: d.best || {}, ghost: d.ghost || null }; }

/* ---------------- the rivals' lines ---------------- */
const LINES = {
  kai: { start: ['LET\'S BURN IT UP!', 'YOU AGAIN? GOOD.', 'TOGETHER, PARTNER!'], hit: ['HEY! THAT HURT!', 'YOU\'RE ASKING FOR IT!'], attack: ['TAKE THIS!'], tow: ['THANKS FOR THE TOW!'], give: ['GET IN MY WAKE!'], pass: ['NOT FOR LONG!'] },
  sera: { start: ['STAY OUT OF MY LINE.', 'THIS ONE IS MINE.', 'KEEP UP, IF YOU CAN.'], hit: ['CAREFUL.', 'THAT WAS A MISTAKE.'], attack: ['MOVE.'], tow: ['...THANK YOU.'], give: ['FOLLOW MY LINE.'], pass: ['HMPH.'] },
  doc: { start: ['EASY ON THE THROTTLE.', 'I REMEMBER YOU, KID.', 'RIDE WITH ME, KID.'], hit: ['WHOA THERE!', 'KIDS THESE DAYS!'], attack: ['OLD SCHOOL!'], tow: ['MUCH OBLIGED.'], give: ['TUCK IN BEHIND ME.'], pass: ['FINE DRIVING.'] },
  pico: { start: ['HI HI! GOOD LUCK!', 'YOU MEANIE!', 'BESTIES ON TRACK!'], hit: ['OWIE!', 'NOW I\'M MAD!'], attack: ['PICO PUNCH!'], tow: ['WHEE! THANKS!'], give: ['FOLLOW ME!'], pass: ['NO FAIR!'] },
  apex: { start: ['SHOW ME SOMETHING.', 'YOU WILL LEARN.', 'NOT BAD. CONTINUE.'], hit: ['...', 'YOU DARE?'], attack: ['KNOW YOUR PLACE.'], tow: ['NOTED.'], give: ['WATCH AND LEARN.'], pass: ['INTERESTING.'] },
  volt: { start: ['ZZZAP! OUTTA MY WAY!', 'YOU! I\'M COMING!', 'HEH, YOU\'RE ALRIGHT!'], hit: ['WANNA GO?!', 'THAT\'S IT! WAR!'], attack: ['VOLT CRUSH!'], tow: ['HEH, THANKS!'], give: ['RIDE THE LIGHTNING!'], pass: ['GRRRR!'] },
};
let talk = null; const talkQ = [];
function say(pilot, ev, rel) {
  const L = LINES[pilot] && LINES[pilot][ev]; if (!L) return;
  const mood = ev === 'hit' || ev === 'attack' ? 'mad' : ev === 'tow' || ev === 'give' ? 'warm' : rel <= -2 ? 'mad' : rel >= 2 ? 'warm' : '';
  const line = ev === 'start' ? L[rel <= -2 ? 1 : rel >= 2 ? 2 : 0] : ev === 'hit' ? L[rel <= -1 ? 1 : 0] : L[0];
  const it = { who: pilot, mood, line, t: 0 };
  if (talk && talk.t < 150) { if (talkQ.length < 2) talkQ.push(it); return; }
  talk = it; sfx('talk');
}

/* ---------------- the game's state ---------------- */
const G = { scr: 'title', sel: 0, t: 0, race: null, demo: null, paused: false, psel: 0, cls: 'standard', mach: 'red', ta: 0, cont: 3, boxes: [], howP: 0, flash: 0, flashC: new THREE.Color(1, 1, 1) };
{ const d = load(); if (d.gm) G.cls = d.gm; if (d.mach && PLAYABLE.includes(d.mach)) G.mach = d.mach; }
const pool = {};   // car models by scheme, reused between races
function carObj(sch, k) { const key2 = sch + ':' + k; if (!pool[key2]) { pool[key2] = makeCar(sch); scene.add(pool[key2]); } return pool[key2]; }
let raceObjs = [], ghostObj = null, ghostCar = null;
function bindCars(race) {
  for (const k in pool) pool[k].visible = false;
  const used = {};
  raceObjs = race.S.cars.map(c => { used[c.sch] = (used[c.sch] || 0) + 1; return carObj(c.sch, used[c.sch]); });
  if (race.S.ghost && !ghostObj) { ghostObj = makeCar('g4'); scene.add(ghostObj); placeCar(ghostObj, { z: 0, x: 0, th: 0, tubeT: 0, yaw: 0, steer: 0, v: 0, id: 99, sch: 'g4' }, tk, 0, true); }
  if (ghostObj) ghostObj.visible = false;
}
function newRace(o) {
  const r = new Race(tk, Object.assign({ seed: (Math.random() * 2 ** 32) >>> 0, mem: mem() }, o), o.demo ? {} : { ev: onEv, say });
  r.prev = r.S.cars.map(c => ({ z: c.z, x: c.x, th: c.th, air: c.air }));
  return r;
}
function startRace() {
  const m = mem();
  G.race = newRace({ gm: G.cls, mach: G.mach, ta: G.ta });
  G.hint = m.races < 3;
  bindCars(G.race);
  G.all = 0; W.bForce = 1;
  G.scr = 'race'; G.paused = false; talk = null; talkQ.length = 0; parts.length = 0;
  cam.mode = 'intro'; cam.t = 0;
  music('grid'); musicTempo(1);
  if (!G.ta) {
    const near = G.race.S.cars.filter(c => c.pilot && c.ai).sort((a, b) => Math.abs(G.race.S.rel[b.pilot]) - Math.abs(G.race.S.rel[a.pilot]));
    if (near[0]) setTimeout(() => G.race && say(near[0].pilot, 'start', G.race.S.rel[near[0].pilot]), 900);
  }
  const d = load(); d.gm = G.cls; d.mach = G.mach; save(d);
}
function startDemo() {
  G.demo = newRace({ gm: 'standard', mach: PLAYABLE[(Math.random() * 4) | 0], ta: 0, demo: 1 });
  const P = G.demo.P; P.ai = { lane: 0.1, skill: 1.0, cd: 999, boostAt: 300, wall: 0, auto: 2 };
  G.demo.S.mode = 'race'; G.demo.S.go = 1; G.demo.S.t = 60;
  // start the demo a little into the race, the field spread out
  for (let k = 0; k < 900; k++) stepRace(G.demo, null);
  bindCars(G.demo);
  cam.mode = 'demo'; cam.t = 0; cam.demoCar = 0;
}
function stepRace(r, inp) {
  r.prev.forEach((p, k) => { const c = r.S.cars[k]; p.z = c.z; p.x = c.x; p.th = c.th; p.air = c.air; });
  r.step(inp);
}
// the race's events: sounds, rumble, sparks
function onEv(name, a) {
  const P = G.race && G.race.P;
  switch (name) {
    case 'start': music('race'); sfx('go'); break;
    case 'final': sfx('final'); musicTempo(1.06); break;
    case 'finish': sfx(a <= 3 && !G.ta ? 'win' : 'lap'); rumble(300, 0.5); music('results'); break;
    case 'lost': sfx('lost'); music(null); break;
    case 'boost': sfx('boost'); rumble(160, 0.5); break;
    case 'wallhit': sfx('wallhit'); rumble(90, 0.6); break;
    case 'scrape': sfx('scrape'); sparks(P, a, 8, 0xffe080); break;
    case 'bump': sfx('bump'); rumble(80, 0.4); sparks(P, a.side, 6, 0xffffff); break;
    case 'smash': sfx('smash'); rumble(180, 0.9); sparks(P, a.side, 18, 0xffffff); G.flash = 0.25; G.flashC.setRGB(1, 1, 1); break;
    case 'explode': sfx('explode', a); if (a) { rumble(500, 1); G.flash = 0.6; G.flashC.setRGB(1, 0.5, 0.6); } break;
    case 'land': sfx('land', a); rumble(120, a || 0.4); break;
    default: sfx(name, a);
  }
}
function sparks(c, side, n, col) {
  if (!c) return; const obj = raceObjs[c.id]; if (!obj) return;
  const p = obj.position, q = obj.quaternion, r = new THREE.Vector3(1, 0, 0).applyQuaternion(q), f = new THREE.Vector3(0, 0, 1).applyQuaternion(q), u = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  const cc = new THREE.Color(col), sd = side || 0;
  for (let k = 0; k < n; k++) {
    const base = [p.x + r.x * sd * 1.3, p.y + r.y * sd * 1.3, p.z + r.z * sd * 1.3];
    const sp = c.v * 0.6;
    spawn(base, [f.x * sp * (0.4 + Math.random() * 0.4) + r.x * sd * Math.random() * 0.3 + u.x * Math.random() * 0.3, f.y * sp * 0.5 + u.y * Math.random() * 0.35, f.z * sp * (0.4 + Math.random() * 0.4) + r.z * sd * Math.random() * 0.3 + u.z * Math.random() * 0.3], cc, 12 + Math.random() * 14, 0.35, 0.9);
  }
}

/* ---------------- the camera ---------------- */
const cam = { mode: 'demo', t: 0, a: 0, h: 3.4, up: new THREE.Vector3(0, 1, 0), fov: 66, pos: new THREE.Vector3(), look: new THREE.Vector3(), demoCar: 0, orbit: 0 };
const _fr = newFrame(), _fr2 = newFrame(), _sp = { p: [0, 0, 0], n: [0, 0, 0] }, _sp2 = { p: [0, 0, 0], n: [0, 0, 0] };
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function lerpCar(r, c, k, al) {
  const p = r.prev[k]; const o = Object.assign({}, c);
  if (p && !c.gone) { o.z = p.z + (c.z - p.z) * al; o.x = p.x + (c.x - p.x) * al; let d = c.th - p.th; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; o.th = p.th + d * al; o.air = (p.air || 0) + ((c.air || 0) - (p.air || 0)) * al; }
  return o;
}
function chase(P, dt, sideK, hK) {
  // behind the machine along the course, lifted along the surface's up; the up of the picture follows the bank
  const v = P.v, cd = 8.4 + Math.min(2.2, v) * 0.7;
  const inT = !!P.tubeT;
  frame(tk, P.z - cd, _fr); if (inT && !_fr.tube) _fr.tb = 1;
  const aCar = carAcross(P);
  const ta = inT ? aCar : aCar * (sideK == null ? 0.82 : sideK);
  const kk = 1 - Math.exp(-dt * (inT ? 9 : 7));
  // across: the short way round the tube
  cam.a += (ta - cam.a) * kk;
  const h = (hK || 3.0) + (inT ? -0.3 : 0.3 - Math.min(2, v) * 0.15) + (P.air || 0) * 0.85;
  cam.h += (h - cam.h) * (1 - Math.exp(-dt * 5));
  surface(_fr, cam.a, cam.h, _sp);
  // looking ahead of the machine along its own frame (so it stays in the picture in a valley and over a crest)
  frame(tk, P.z, _fr2); if (inT && !_fr2.tube) _fr2.tb = 1;
  surface(_fr2, aCar * 0.75, 3.4 + (P.air || 0) * 0.9, _sp2);
  _sp2.p[0] += _fr2.t[0] * 20; _sp2.p[1] += _fr2.t[1] * 20; _sp2.p[2] += _fr2.t[2] * 20;
  const up = V(_sp.n);
  if (!inT) { up.lerp(new THREE.Vector3(0, 1, 0), 0.25); up.applyAxisAngle(V(_fr.t), -P.steer * 0.035); }
  cam.up.lerp(up, 1 - Math.exp(-dt * (inT ? 10 : 6))).normalize();
  cam.pos.set(..._sp.p); cam.look.set(..._sp2.p);
  const fov = 54 + Math.min(2.4, v) * 4.5 + (P.burn ? 8 + (1 - P.sh / 100) * 4 : 0) + (P.dashT > 0 ? 4 : 0);
  cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 4));
}
function applyCam(shake) {
  camera.position.copy(cam.pos);
  if (shake > 0.2) { camera.position.x += (Math.random() - 0.5) * shake * 0.05; camera.position.y += (Math.random() - 0.5) * shake * 0.05; }
  camera.up.copy(cam.up); camera.lookAt(cam.look);
  if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
}

/* ---------------- one step (1/60 s) ---------------- */
function tick() {
  G.t++;
  if (G.flash > 0) G.flash = Math.max(0, G.flash - 0.04);
  if (talk) { talk.t++; if (talk.t > 170) { talk = talkQ.shift() || null; if (talk) sfx('talk'); } }
  // pause
  if (G.scr === 'race' && (IN.p('st') || IN.p('esc')) && G.race.S.mode !== 'finish') { G.paused = !G.paused; G.psel = 0; audioPause(G.paused); sfx(G.paused ? 'back' : 'select'); return; }
  if (G.scr === 'race' && G.paused) return pauseMenu();
  if (G.scr === 'race') {
    stepRace(G.race, IN);
    const S = G.race.S;
    if (S.mode === 'finish' && (S.t2 || 0) > (S.lost ? 200 : 260)) toResults();
    return;
  }
  // the attract race behind the menus
  if (G.demo) { stepRace(G.demo, null); if (G.demo.S.mode === 'finish' && (G.demo.S.t2 || 0) > 200) startDemo(); }
  menus();
}
const SCREENS = {};
function go(scr, sel) { G.scr = scr; G.sel = sel || 0; G.t = 0; }
function menus() {
  const up = IN.p('u') || (G.scr === 'mach' || G.scr === 'cont') && IN.p('l'), dn = IN.p('d') || (G.scr === 'mach' || G.scr === 'cont') && IN.p('r');
  const n = { title: 4, class: 3, mach: 4, cont: 2, how: 1, rec: 1, results: 1, over: 1 }[G.scr] || 1;
  if ((up || dn) && n > 1) { G.sel = (G.sel + (dn ? 1 : n - 1)) % n; sfx('move'); }
  if (G.scr === 'how' && (IN.p('l') || IN.p('r'))) { G.howP = (G.howP + (IN.p('r') ? 1 : T().how.length - 1)) % T().how.length; sfx('move'); }
  const ok = IN.ok() || G.tap === 'ok', back = IN.back() || G.tap === 'back';
  G.tap = null;
  if (G.scr === 'title') {
    if (ok) { sfx('select'); const id = ['gp', 'ta', 'how', 'rec'][G.sel]; if (id === 'gp' || id === 'ta') { G.ta = id === 'ta' ? 1 : 0; go(G.ta ? 'mach' : 'class', G.ta ? PLAYABLE.indexOf(G.mach) : ['novice', 'standard', 'master'].indexOf(G.cls)); } else go(id); }
  } else if (G.scr === 'class') {
    setShowCar(G.mach);
    if (ok) { sfx('select'); G.cls = ['novice', 'standard', 'master'][G.sel]; go('mach', PLAYABLE.indexOf(G.mach)); }
    else if (back) { sfx('back'); go('title', 0); }
  } else if (G.scr === 'mach') {
    G.mach = PLAYABLE[G.sel]; setShowCar(G.mach);
    if (ok) { sfx('select'); G.cont = G.cls === 'master' && !G.ta ? 1 : 3; startRace(); }
    else if (back) { sfx('back'); go(G.ta ? 'title' : 'class', G.ta ? 1 : ['novice', 'standard', 'master'].indexOf(G.cls)); }
  } else if (G.scr === 'how' || G.scr === 'rec') {
    if (ok || back) { sfx('back'); go('title', G.scr === 'how' ? 2 : 3); }
  } else if (G.scr === 'results') {
    if ((ok || G.t > 900) && G.t > 50) {
      sfx('select');
      if (G.res.cleared) { go('title', 0); music('title'); }
      else if (G.cont > 0) { go('cont', 0); }
      else { go('over'); music(null); sfx('lost'); }
    }
  } else if (G.scr === 'cont') {
    if (ok) { if (G.sel === 0) { G.cont--; sfx('select'); startRace(); } else { go('over'); sfx('back'); } }
    if (G.t > 600) go('over');
  } else if (G.scr === 'over') {
    if ((ok && G.t > 40) || G.t > 360) { go('title', 0); music('title'); }
  }
}
function pauseMenu() {
  if (IN.p('u') || IN.p('d')) { G.psel = (G.psel + (IN.p('d') ? 1 : 2)) % 3; sfx('move'); }
  const ok = IN.ok() || G.tap === 'ok'; G.tap = null;
  if (ok) {
    sfx('select'); G.paused = false; audioPause(false);
    if (G.psel === 1) startRace();
    else if (G.psel === 2) { G.race = null; go('title', 0); music('title'); startDemo(); }
  }
}
function toResults() {
  const r = G.race, S = r.S, P = r.P, m = mem(), d = load();
  const res = { place: P.rank, total: P.fin || 0, lost: S.lost, why: S.why, ta: S.ta, order: S.order.slice(), cleared: !S.lost && (S.ta || P.rank <= 3) };
  d.rel = Object.assign({}, S.rel); d.races = (m.races || 0) + 1; d.best = m.best;
  if (res.cleared && res.total) {
    const k = S.ta ? 'ta' : G.cls;
    if (!d.best[k] || res.total < d.best[k]) { d.best[k] = res.total; res.newBest = 1; if (S.ta) d.ghost = S.rec; }
  }
  if (P.lapT.length) { const bl = Math.min(...P.lapT); if (!d.best.lap || bl < d.best.lap) { d.best.lap = bl; res.newLap = 1; } res.bestLap = bl; }
  save(d);
  G.res = res; go('results');
  engine(0, 0, 0, false);
}

/* ---------------- drawing ---------------- */
let tSec = 0;
function render(al, dt) {
  tSec += dt;
  const racing = G.scr === 'race' && G.race;
  const r = racing ? G.race : G.demo;
  U.uTime.value = tSec;
  let shake = 0, burn = 0, red = 0, speed = 0;
  if (r) {
    const S = r.S, cars = S.cars;
    // the machines, between their last two steps
    const lc = cars.map((c, k) => lerpCar(r, c, k, al));
    lc.forEach((c, k) => { if (raceObjs[k]) placeCar(raceObjs[k], c, tk, G.t + al); });
    // the ghost (time attack)
    let gcar = null;
    if (S.ghost && S.go && ghostObj && !r.P.fin) {
      const k = Math.min(S.ghost.length / 2 - 1, Math.floor(S.time / 4)) * 2;
      if (k >= 0) { const gz = S.ghost[k] / 10, gx = S.ghost[k + 1] / 1000, inT = !!tk.T[((Math.floor(gz) % tk.N) + tk.N) % tk.N];
        gcar = { z: gz, x: gx, th: inT ? gx * K.RW / K.TR : 0, tth: inT ? gx * K.RW / K.TR : 0, tx: gx, tubeT: inT ? 1 : 0, yaw: 0, steer: 0, v: 1.9, id: 99, sch: 'g4', ghost: 1, air: 0 };
        placeCar(ghostObj, gcar, tk, G.t, true); ghostObj.visible = true; }
    } else if (ghostObj) ghostObj.visible = false;
    trails.update(r, tk, G.t + al, gcar);
    const P = lc[S.pi];
    if (racing) {
      if (cam.mode === 'intro') {
        // the opening swoop: from high in front of the grid round behind the player's machine
        cam.t += dt;
        const k = Math.min(1, cam.t / 2.4), e = k * k * (3 - 2 * k);
        chase(P, dt);
        frame(tk, P.z + 40, _fr); surface(_fr, 18, 26, _sp);
        const from = V(_sp.p);
        cam.pos.lerp(from, 1 - e);
        cam.up.set(0, 1, 0);
        if (S.mode !== 'intro') cam.mode = 'chase';
      } else if (S.mode === 'finish') {
        // a slow turn round the machine
        cam.orbit += dt * 0.35;
        frame(tk, P.z, _fr); const across = carAcross(P);
        surface(_fr, across + Math.sin(cam.orbit) * 10, 4 + Math.sin(cam.orbit * 0.7) * 1.5, _sp);
        const back = V(_fr.t).multiplyScalar(-Math.cos(cam.orbit) * 10);
        cam.pos.set(..._sp.p).add(back);
        cam.look.copy(raceObjs[S.pi].position); cam.up.lerp(V(_fr.u), 0.1);
        if (P.gone) cam.look.copy(cam.look);
      } else chase(P, dt);
      shake = S.shake; burn = P.burn ? 1 : 0; red = P.burn && P.sh < 30 ? (30 - P.sh) / 30 : P.sh < 15 ? (15 - Math.max(0, P.sh)) / 30 : 0; speed = P.v / 2.2;
      const gnd = S.cars[S.pi].gnd;
      engine(S.mode === 'intro' ? 0.2 : P.v, burn, gnd && !burn ? Math.min(1, gnd.k * 1.4) : 0, !G.paused && !P.gone && S.mode !== 'finish' || (S.mode === 'finish' && !P.gone && !S.lost), 1 - P.sh / 100);
      // living ground under the machine: pollen and petals lifted by it (your colour on your own ground)
      if (gnd && gnd.k > 0.1 && !burn && !G.paused && Math.random() < gnd.k * 1.4) {
        const po = raceObjs[S.pi], f = new THREE.Vector3(0, 0, -1).applyQuaternion(po.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(po.quaternion);
        const p = po.position.clone().add(f.clone().multiplyScalar(1.5 + Math.random() * 2)).add(rt.multiplyScalar((Math.random() - 0.5) * 3)); p.y -= 0.4;
        const col = gnd.own > 0.3 ? new THREE.Color(SCHEMES[P.sch][4]) : new THREE.Color(Math.random() < 0.5 ? 0xfff0a0 : 0xffd0e8);
        spawn([p.x, p.y, p.z], [f.x * 0.15 + (Math.random() - 0.5) * 0.08, 0.06 + Math.random() * 0.08, f.z * 0.15 + (Math.random() - 0.5) * 0.08], col, 34, 0.22, 0.97);
      }
      // embers off the nozzles while burning
      if (P.burn && !G.paused && Math.random() < 0.8) {
        const po = raceObjs[S.pi], f = new THREE.Vector3(0, 0, -1).applyQuaternion(po.quaternion);
        const p = po.position.clone().add(f.clone().multiplyScalar(2.6));
        spawn([p.x, p.y, p.z], [f.x * 0.3 + (Math.random() - 0.5) * 0.1, (Math.random() - 0.3) * 0.1, f.z * 0.3 + (Math.random() - 0.5) * 0.1], new THREE.Color(SCHEMES[P.sch][4]), 14, 0.3, 0.92);
      }
      // a wreck: one burst
      for (const c of S.cars) if (c.gone && !c.boomed) { c.boomed = 1; const o = raceObjs[c.id]; if (o) boom([o.position.x, o.position.y, o.position.z], SCHEMES[c.sch][4]); }
      // the tube exit: a flash of the outside light
      const inT = !!tk.T[((Math.floor(P.z) % tk.N) + tk.N) % tk.N];
      if (G.wasT && !inT) { G.flash = Math.max(G.flash, 0.35); G.flashC.setRGB(1, 0.85, 0.95); }
      G.wasT = inT;
    } else {
      // attract: follow one of the leaders, now and then from a new angle
      cam.t += dt;
      if (cam.t > 7) { cam.t = 0; cam.demoCar = (cam.demoCar + 1 + ((Math.random() * 3) | 0)) % 6; }
      const order = S.order || cars, c = lc[(order[cam.demoCar] || cars[0]).id];
      const style = Math.floor(G.t / 420) % 3;
      if (G.scr === 'mach' || G.scr === 'class') {
        // the showroom
        cam.orbit += dt * 0.32;
        const d = show.userData.dir, c0 = show.position;
        const ang = cam.orbit, R = 14;
        cam.pos.set(c0.x + Math.cos(ang) * R, c0.y + 5.5, c0.z + Math.sin(ang) * R);
        cam.look.set(c0.x, c0.y + 1.6, c0.z); cam.up.set(0, 1, 0); cam.fov += (40 - cam.fov) * 0.08;
        if (showCar) showCar.rotation.y = -tSec * 0.5;
        void d;
      } else chase(c, dt, style === 1 ? 0.2 : 0.82, style === 2 ? 7 : 3.2);
      engine(0, 0, 0, false);
    }
  }
  // the bloom map to the world: the road, the fields and the trees; on the last lap the whole valley comes into flower
  if (r) {
    const S = r.S, lead = (S.order || S.cars)[0];
    let all = Math.max(0, Math.min(1, ((lead.fin ? LAPS : (lead.z - tk.startLine) / tk.N) - (LAPS - 1) * 0.94) / 0.9));
    if (S.mode === 'finish') all = Math.max(all, Math.min(1, (S.t2 || 0) / 240));
    G.all = (G.all || 0) + (all - (G.all || 0)) * 0.05;
    W.setBloom(r.B, racing ? S.pi : -9, racing ? new THREE.Color(SCHEMES[S.cars[S.pi].sch][4]) : null, G.all);
    W.treeLife(r.B, G.all);
  } else { W.setBloom(null, -9, null, 0); W.treeLife(null, 0); }
  W.update(camera, tSec);
  applyCam(shake);
  // a machine right at the lens (the pack at the start) would fill the picture: leave it out
  if (r) raceObjs.forEach((o, k) => { if (k !== r.S.pi && o.visible && o.position.distanceToSquared(camera.position) < 16) o.visible = false; });
  // particles
  let n = 0;
  for (let k = parts.length - 1; k >= 0; k--) { const p = parts[k]; p.t += dt * 60; if (p.t > p.life) { parts.splice(k, 1); continue; } }
  for (const p of parts) {
    if (!G.paused) { p.p[0] += p.v[0] * dt * 60; p.p[1] += p.v[1] * dt * 60; p.p[2] += p.v[2] * dt * 60; const dr = Math.pow(p.drag, dt * 60); p.v[0] *= dr; p.v[1] *= dr; p.v[2] *= dr; }
    const f = 1 - p.t / p.life;
    pPos[n * 3] = p.p[0]; pPos[n * 3 + 1] = p.p[1]; pPos[n * 3 + 2] = p.p[2];
    pCol[n * 3] = p.c.r * f; pCol[n * 3 + 1] = p.c.g * f; pCol[n * 3 + 2] = p.c.b * f; pSize[n] = p.s * (0.5 + f * 0.5); n++;
  }
  pGeo.setDrawRange(0, n); pGeo.attributes.position.needsUpdate = pGeo.attributes.color.needsUpdate = pGeo.attributes.size.needsUpdate = true;
  pMat.uniforms.uScale.value = fitH * PR * 0.9;
  for (let k = booms.length - 1; k >= 0; k--) { const b = booms[k]; b.t += dt; const s = 1 + b.t * 24; b.m.scale.setScalar(s); b.m.material.opacity = Math.max(0, 1 - b.t / 0.9); b.m.rotation.y += dt; if (b.t > 0.9) { scene.remove(b.m); booms.splice(k, 1); } }
  // warp streaks: stronger with speed and the boost
  const wk = racing ? Math.max(0, speed - 0.55) * 1.4 + burn * 0.8 : 0;
  warp.visible = wk > 0.02;
  if (warp.visible) {
    const f = new THREE.Vector3(), rgt = new THREE.Vector3(), u2 = new THREE.Vector3();
    camera.getWorldDirection(f); rgt.crossVectors(f, camera.up).normalize(); u2.crossVectors(rgt, f).normalize();
    const vel = (racing ? G.race.P.v : 0) * 60 * dt * 1.6;
    for (let k = 0; k < WN; k++) {
      const s = wSeed[k]; s.z -= vel; if (s.z < 0) s.z += 120;
      const len = 2 + wk * 9;
      const b = camera.position.clone().addScaledVector(rgt, s.x).addScaledVector(u2, s.y).addScaledVector(f, s.z);
      const e = b.clone().addScaledVector(f, len);
      wPos.set([b.x, b.y, b.z, e.x, e.y, e.z], k * 6);
      const a = Math.min(1, wk) * (s.z < 20 ? s.z / 20 : 1) * 0.55;
      wCol.set([s.c.r * a, s.c.g * a, s.c.b * a, 0, 0, 0], k * 6);
    }
    wGeo.attributes.position.needsUpdate = wGeo.attributes.color.needsUpdate = true;
  }
  grade.uniforms.uSpeed.value = racing ? speed : 0; grade.uniforms.uBoost.value += ((racing ? burn : 0) - grade.uniforms.uBoost.value) * 0.15;
  grade.uniforms.uRed.value = red; grade.uniforms.uTime.value = tSec; grade.uniforms.uFlash.value = G.flash; grade.uniforms.uFlashC.value.copy(G.flashC);
  bloom.strength = 0.55 + burn * 0.2;
  composer.render(dt);
  drawHud();
}
function drawHud() {
  const g = hg, sc = hud.width / 1600;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, hud.width, hud.height);
  g.setTransform(sc, 0, 0, sc, 0, 0);
  const t = G.t; G.boxes = [];
  const touchMode = IN.last === 'touch' || IS_TOUCH;
  document.body.classList.toggle('in-race', G.scr === 'race' && !G.paused);
  if (G.scr === 'race' && G.race) {
    H.drawHUD(g, G.race, tk, { t, talk, hint: G.hint, touch: touchMode });
    if (G.paused) {
      g.fillStyle = 'rgba(4,0,14,0.6)'; g.fillRect(0, 0, 1600, 900);
      H.txt(g, T().pause, 800, 300, { s: 64, w: 300, a: 'center', glow: H.CY, sp: 24 });
      G.boxes = H.menuList(g, [{ label: T().resume }, { label: T().retry }, { label: T().quit }], G.psel, 540, 360, { w: 520 }).map(b => Object.assign(b, { act: () => { G.psel = b.k; G.tap = 'ok'; } }));
    }
    return;
  }
  // under every menu: a soft veil so the words read over the attract race
  const veil = g.createLinearGradient(0, 0, 1600, 0); veil.addColorStop(0, 'rgba(6,0,20,0.72)'); veil.addColorStop(0.55, 'rgba(6,0,20,0.25)'); veil.addColorStop(1, 'rgba(6,0,20,0.05)');
  if (G.scr !== 'title') { g.fillStyle = veil; g.fillRect(0, 0, 1600, 900); }
  const L = T();
  const back = () => { G.boxes.push({ x: 40, y: 30, w: 160, h: 50, act: () => { G.tap = 'back'; } }); H.panel(g, 40, 30, 160, 50, { tc: H.MG }); H.txt(g, '◀ ' + L.back, 72, 64, { s: 20, w: 500 }); };
  if (G.scr === 'title') {
    g.fillStyle = 'rgba(6,0,20,0.35)'; g.fillRect(0, 0, 1600, 900);
    H.logo(g, 800, 250, 1, t);
    H.txt(g, L.proto, 1240, 280, { s: 16, w: 700, c: H.MG, sp: 6, a: 'right' });
    const items = ['gp', 'ta', 'how', 'rec'].map(id => ({ label: L.menu[id], desc: L.menuD[id] }));
    G.boxes = H.menuList(g, items, G.sel, 540, 420, { w: 520, h: 58, gap: 12 }).map(b => Object.assign(b, { act: () => { if (G.sel === b.k) G.tap = 'ok'; else { G.sel = b.k; sfx('move'); } } }));
    H.txt(g, '© CALMDUST · NEORETRO ARCADES', 800, 870, { s: 14, w: 500, a: 'center', c: 'rgba(234,252,255,0.45)', sp: 4 });
  } else if (G.scr === 'class') {
    back();
    H.txt(g, L.cls, 120, 190, { s: 44, w: 300, sp: 16, glow: H.CY });
    const ids = ['novice', 'standard', 'master'];
    G.boxes.push(...H.menuList(g, ids.map(id => ({ label: L.clsN[id], desc: L.clsD[id], right: bestStr(id) })), G.sel, 120, 240, { w: 560 }).map(b => Object.assign(b, { act: () => { if (G.sel === b.k) G.tap = 'ok'; else { G.sel = b.k; sfx('move'); } } })));
  } else if (G.scr === 'mach') {
    back();
    const sch = PLAYABLE[G.sel], M = MACH[sch], col = SCHEMES[sch][4];
    H.txt(g, L.mach, 120, 190, { s: 44, w: 300, sp: 16, glow: H.CY });
    H.txt(g, M.name, 120, 280, { s: 56, w: 400, c: '#ffffff', glow: col, gb: 24, sp: 6 });
    H.txt(g, L.pilot + '  ' + PILOT_NAME[M.pilot], 124, 320, { s: 18, w: 600, c: col, sp: 5 });
    H.statBars(g, M.st, 124, 390);
    H.txt(g, L.machD[sch], 124, 580, { s: 22, w: 500, c: 'rgba(234,252,255,0.85)' });
    // the four as tabs
    PLAYABLE.forEach((s2, k) => {
      const x = 120 + k * 150, y = 640, on = k === G.sel;
      H.panel(g, x, y, 136, 54, { fill: on ? 'rgba(143,244,208,0.16)' : 'rgba(8,2,26,0.5)', line: on ? SCHEMES[s2][4] : 'rgba(143,244,208,0.3)', tc: SCHEMES[s2][4] });
      H.txt(g, MACH[s2].name.split(' ')[0], x + 74, y + 35, { s: 18, w: on ? 700 : 500, a: 'center', sp: 3, c: on ? '#fff' : 'rgba(234,252,255,0.7)' });
      G.boxes.push({ x, y, w: 136, h: 54, act: () => { if (G.sel === k) G.tap = 'ok'; else { G.sel = k; sfx('move'); } } });
    });
    H.panel(g, 120, 730, 300, 60, { fill: 'rgba(255,163,184,0.18)', line: H.MG, tc: H.CY });
    H.txt(g, (G.ta ? 'TIME ATTACK' : 'START') + '  ▶', 270, 770, { s: 24, w: 600, a: 'center', sp: 6, glow: H.MG });
    G.boxes.push({ x: 120, y: 730, w: 300, h: 60, act: () => { G.tap = 'ok'; } });
  } else if (G.scr === 'how') {
    back();
    H.txt(g, L.menu.how, 120, 190, { s: 44, w: 300, sp: 12, glow: H.CY });
    let y = 250;
    L.how.forEach(([h, b], k) => {
      H.txt(g, h, 124, y, { s: 24, w: 600, c: k === 1 ? H.MG : H.CY });
      y = wrap(g, b, 124, y + 34, 1320, 22) + 50;
    });
    G.boxes.push({ x: 0, y: 100, w: 1600, h: 800, act: () => { G.tap = 'back'; } });
  } else if (G.scr === 'rec') {
    back();
    H.txt(g, L.recT, 120, 190, { s: 44, w: 300, sp: 16, glow: H.CY });
    const b = mem().best;
    H.txt(g, L.recRace, 124, 270, { s: 20, w: 600, c: H.CY });
    ['novice', 'standard', 'master'].forEach((id, k) => { H.txt(g, L.clsN[id], 160, 320 + k * 48, { s: 26, w: 400 }); H.txt(g, b[id] ? H.fmt(b[id]) : L.recNone, 700, 320 + k * 48, { s: 30, w: 400, a: 'right' }); });
    H.txt(g, L.recTA, 124, 500, { s: 20, w: 600, c: H.CY }); H.txt(g, b.ta ? H.fmt(b.ta) : L.recNone, 700, 550, { s: 30, w: 400, a: 'right' });
    H.txt(g, L.bestLap, 124, 620, { s: 20, w: 600, c: H.CY }); H.txt(g, b.lap ? H.fmt(b.lap) : L.recNone, 700, 670, { s: 30, w: 400, a: 'right' });
    G.boxes.push({ x: 0, y: 100, w: 1600, h: 800, act: () => { G.tap = 'back'; } });
  } else if (G.scr === 'results') drawResults(g, t);
  else if (G.scr === 'cont') {
    g.fillStyle = 'rgba(6,0,20,0.5)'; g.fillRect(0, 0, 1600, 900);
    const n = Math.max(0, 9 - Math.floor(G.t / 60));
    H.txt(g, L.cont, 800, 330, { s: 72, w: 300, a: 'center', glow: H.MG, sp: 18 });
    H.txt(g, String(n), 800, 470, { s: 120, w: 300, a: 'center', glow: H.CY });
    G.boxes = H.menuList(g, [{ label: L.yes, right: '× ' + G.cont }, { label: L.no }], G.sel, 560, 540, { w: 480 }).map(b => Object.assign(b, { act: () => { G.sel = b.k; G.tap = 'ok'; } }));
  } else if (G.scr === 'over') {
    g.fillStyle = 'rgba(6,0,20,0.6)'; g.fillRect(0, 0, 1600, 900);
    H.txt(g, L.over, 800, 460, { s: 96, w: 300, a: 'center', glow: H.RD, sp: 26, al: Math.min(1, G.t / 30) });
    G.boxes.push({ x: 0, y: 0, w: 1600, h: 900, act: () => { G.tap = 'ok'; } });
  }
}
function bestStr(id) { const b = mem().best[id]; return b ? H.fmt(b) : ''; }
function wrap(g, s, x, y, w, size) {
  g.font = LANG === 'ja' ? `500 ${size * 0.92}px 'M PLUS 1', Jura, sans-serif` : `500 ${size}px Jura, 'M PLUS 1', sans-serif`;
  const words = LANG === 'ja' ? [...s] : s.split(' ');
  let line = '', yy = y;
  for (const wd of words) { const tst = line + (LANG === 'ja' ? '' : line ? ' ' : '') + wd; if (g.measureText(tst).width > w && line) { H.txt(g, line, x, yy, { s: size, w: 500, c: 'rgba(234,252,255,0.85)' }); line = wd; yy += size * 1.45; } else line = tst; }
  if (line) H.txt(g, line, x, yy, { s: size, w: 500, c: 'rgba(234,252,255,0.85)' });
  return yy;
}
function drawResults(g, t) {
  const R = G.res, L = T();
  g.fillStyle = 'rgba(6,0,20,0.55)'; g.fillRect(0, 0, 1600, 900);
  H.txt(g, L.results, 120, 140, { s: 52, w: 300, sp: 18, glow: H.CY });
  H.txt(g, R.lost ? (R.why || L.lost) : R.cleared ? L.cleared : L.lost, 120, 200, { s: 30, w: 600, sp: 10, c: R.cleared ? H.GO : H.RD });
  if (!R.ta) {
    H.txt(g, H.ORD(R.place), 120, 330, { s: 120, w: 300, glow: R.place <= 3 && !R.lost ? H.GO : H.VI });
  }
  H.txt(g, L.time, 124, 420, { s: 18, w: 600, c: H.CY, sp: 4 });
  H.txt(g, R.total ? H.fmt(R.total) : '--:--.---', 124, 470, { s: 46, w: 400 });
  H.txt(g, L.bestLap, 124, 530, { s: 18, w: 600, c: H.CY, sp: 4 });
  H.txt(g, R.bestLap ? H.fmt(R.bestLap) : '--:--.---', 124, 572, { s: 32, w: 400 });
  if (R.newBest || R.newLap) H.txt(g, L.newRec, 124, 640, { s: 30, w: 600, c: H.MG, glow: H.MG, sp: 10, al: 0.6 + 0.4 * Math.sin(t * 0.15) });
  // the field
  if (!R.ta) {
    const x = 880, y0 = 110, rowH = 36;
    H.panel(g, x - 30, y0 - 40, 690, 20 * rowH + 60, { tc: H.MG });
    R.order.forEach((c, k) => {
      const y = y0 + k * rowH, me = c === G.race.P, col = SCHEMES[c.sch][4];
      const a = Math.min(1, Math.max(0, (t - k * 3) / 10));
      if (me) { g.fillStyle = 'rgba(143,244,208,0.16)'; g.fillRect(x - 10, y - 25, 650, 32); }
      H.txt(g, String(k + 1), x + 30, y, { s: 20, w: 600, a: 'right', c: k < 3 ? H.GO : 'rgba(234,252,255,0.7)', al: a });
      g.fillStyle = col; g.globalAlpha = a; g.fillRect(x + 50, y - 16, 4, 18); g.globalAlpha = 1;
      const name = me ? 'YOU · ' + MACH[c.sch].name : c.pilot ? (PILOT_NAME[c.pilot] === MACH[SCH_OF[c.pilot]].name ? PILOT_NAME[c.pilot] : PILOT_NAME[c.pilot] + ' · ' + MACH[SCH_OF[c.pilot]].name) : 'MACHINE ' + String(c.id + 1).padStart(2, '0');
      H.txt(g, name, x + 68, y, { s: 19, w: me ? 700 : 500, c: me ? '#fff' : c.pilot ? col : 'rgba(234,252,255,0.75)', al: a });
      H.txt(g, c.gone ? 'DOWN' : c.fin ? H.fmt(c.fin) : '—', x + 620, y, { s: 19, w: 500, a: 'right', c: c.gone ? H.RD : '#fff', al: a });
    });
  }
  G.boxes.push({ x: 0, y: 0, w: 1600, h: 900, act: () => { G.tap = 'ok'; } });
  if (G.t > 50) H.txt(g, '▶ ' + L.ok, 124, 820, { s: 24, w: 600, c: H.CY, sp: 6, al: 0.6 + 0.4 * Math.sin(t * 0.12) });
}

/* ---------------- page: buttons, taps, language, fullscreen ---------------- */
function tapAt(cx, cy) {
  const r = hud.getBoundingClientRect(), x = (cx - r.left) / r.width * 1600, y = (cy - r.top) / r.height * 900;
  audioInit();
  if (G.scr === 'title' && !G.started) { G.started = 1; music('title'); }
  for (let k = G.boxes.length - 1; k >= 0; k--) { const b = G.boxes[k]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { IN.last = IS_TOUCH ? 'touch' : IN.last; b.act(); return; } }
}
stage.addEventListener('click', e => { if (G.scr === 'race' && !G.paused) return; tapAt(e.clientX, e.clientY); });
addEventListener('keydown', () => { audioInit(); if (!G.started) { G.started = 1; music('title'); } }, { once: false });
addEventListener('pointerdown', () => { audioInit(); });
const sndBtn = document.getElementById('sound-toggle-button');
function sndUI() { sndBtn.classList.toggle('on', AU.on); }
sndBtn.addEventListener('click', e => { e.stopPropagation(); audioInit(); setSound(!AU.on); sndUI(); }); sndUI();
const langSel = document.getElementById('langSel');
function applyLang() {
  const L = T(); langSel.value = LANG;
  document.getElementById('main-instruction').textContent = L.controls1; document.getElementById('controls-instruction').textContent = L.controls2;
  document.getElementById('extra-instruction').textContent = L.footer; document.getElementById('rotate-msg').textContent = L.rotate;
  document.documentElement.lang = LANG;
}
langSel.addEventListener('change', () => { setLang(langSel.value); applyLang(); });
initLang(); applyLang();
function toggleFull() { const el = document.getElementById('fullscreen-root'); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
document.getElementById('fs-button').addEventListener('click', e => { e.stopPropagation(); toggleFull(); });
addEventListener('keydown', e => { if (e.code === 'KeyF') toggleFull(); });
document.getElementById('m-pause').addEventListener('click', e => { e.stopPropagation(); if (G.scr === 'race' && !G.paused) { G.paused = true; G.psel = 0; audioPause(true); } });
if (IS_TOUCH) document.body.classList.add('mobile');
function orient() { document.body.classList.toggle('portrait', IS_TOUCH && innerHeight > innerWidth); lastFit = ''; fit(); }
addEventListener('resize', orient); orient();
initInput(stage);
fit();

/* ---------------- the loop ---------------- */
let last = performance.now(), acc = 0, slow = 0, frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (window.__bootBusy) { last = now; return; }
  let dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  acc += dt; let steps = 0;
  while (acc >= 1 / 60 && steps < 5) { pollInput(); tick(); acc -= 1 / 60; steps++; }
  if (steps >= 5) acc = 0;
  render(Math.min(1, acc * 60), dt);
  // a slow machine: lower the resolution a step (not below 0.55)
  frames++; if (dt > 0.024) slow++;
  if (frames >= 180) { if (slow > 60 && PR > 0.6 && !QS.get('pr')) { PR = Math.max(0.55, PR - 0.15); lastFit = ''; fit(); } frames = 0; slow = 0; }
}
startDemo();
// the test hook (tools/zenith-check.js drives the race without the loop)
window.ZENITH = { G, tk, startRace, stepRace, tick, render, cam, mem, IN, scene, get bloom() { return bloom; }, setPR: v => { PR = v; lastFit = ''; fit(); },
  calls() { renderer.render(scene, camera); const i = renderer.info.render; return { calls: i.calls, tris: i.triangles, lines: i.lines, points: i.points, geos: renderer.info.memory.geometries }; } };
document.fonts && document.fonts.load('500 20px Jura').then(() => {});
requestAnimationFrame(loop);
