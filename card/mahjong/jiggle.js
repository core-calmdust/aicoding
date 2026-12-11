// 雀華：ホームのキャラの絵を触ると、触った所が「ぷるん」と震える（ユーザー 2026-11-16）。揺れの強さは触った所で変わる（app.js：胸・腰 100%、顔・髪 10%、ほか 50%）。
// 触っている間だけ、絵を WebGL のキャンバスに描き替え、触った点のまわりを局所的にゆがめる：まず軽く押し込まれ（縮む）、
// はね返って膨らみ、減衰しながら数回揺れて止まる（約0.9秒）。同時に最大4か所。揺れ終わると元の <img> に戻す。
// キャンバスは <img> と同じマスク・影・呼吸のアニメ（位相も合わせる）を持つので、入れ替わりは目に見えない。
(function () {
'use strict';
const VS = 'attribute vec2 p;varying vec2 q;void main(){q=p*.5+.5;q.y=1.-q.y;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 q;uniform sampler2D T;uniform vec2 S;uniform vec2 I;uniform vec4 J[4];uniform vec4 K[4];uniform vec4 M[4];uniform vec4 D[4];
void main(){
  float k=max(S.x/I.x,S.y/I.y);vec2 iw=I*k;vec2 px=q*S;
  vec2 uv=vec2((px.x-(S.x-iw.x)*.5)/iw.x,px.y/iw.y);
  vec2 asp=vec2(1.,I.y/I.x);vec2 o=vec2(0.);
  for(int i=0;i<4;i++){ vec4 j=J[i]; if(j.w<=0.)continue;
    vec2 d=(uv-j.xy)*asp; float r=j.z; float f=exp(-dot(d,d)/(r*r));
    // (2026-11-16, ユーザー「該当するエリア以外はぷるんしないように」) only inside the touched place: its ellipse, soft at the edge
    vec4 m=M[i]; vec2 e=(uv-m.xy)/m.zw; vec2 mk=D[i].z>0.?D[i].zw:vec2(.8,1.3); f*=1.-smoothstep(mk.x,mk.y,length(e));   // (同日、ユーザー「エリアが狭い、広めに」: full to 80% of the ellipse, fading out to 130% — a little past its edge)
    // K: x = radial (− pinch / + bulge), y = vertical bounce, z = sideways sway
    o+= -d/asp*f*K[i].x + vec2(K[i].z, K[i].y)*f*r;
    // (2026-12-04, ユーザー「ドラッグでウニウニ」) D: a grab — the flesh round the grabbed point follows the finger (xy, in picture units)
    o-= D[i].xy*f; }
  uv+=o;
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){gl_FragColor=vec4(0.);return;}
  gl_FragColor=texture2D(T,uv);
}`;
let cv = null, gl = null, prog = null, tex = null, texSrc = '', loc = {}, raf = 0, hits = [], hostImg = null;
function setup() {
  cv = document.createElement('canvas'); cv.className = 'jig';
  gl = cv.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false }) || cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); if (!gl) return false;
  const GL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
  gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pl = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['T', 'S', 'I', 'J', 'K', 'M', 'D']) loc[n] = gl.getUniformLocation(prog, n);
  tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.mip = GL2;   // (WebGL 2: mipmaps for a picture drawn much smaller than its file — as sharp as the <img>)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, GL2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return true;
}
// the movement of one touch, t seconds after it: a press (pinch), the rebound (bulge) and a few dying wobbles
// (ユーザー 2026-11-18「ぷるんの速度を0.8に」) the whole motion plays at 0.8× speed: the same shape, 1.25 s instead of 1 s
const SPD = .8;
// (ユーザー 2026-11-18「ぷるんの大きさを0.9に」) every movement 0.9× as large (on top of the per-place strength from app.js)
const AMP = .9;
function shape(t) {
  const e = Math.exp(-t * 4.6), w = 2 * Math.PI * 5.2 * t;
  return [-.30 * Math.cos(w) * e, .045 * Math.sin(w + .6) * e, .02 * Math.sin(w * .5 + 1.1) * e];
}
function draw(now) {
  const img = hostImg; if (!img || !img.isConnected) return stop();
  const W = cv.width, H = cv.height;
  hits = hits.filter(h => h.held || (now - (h.rel || h.t0)) * SPD < (h.rel ? 1400 : 1000));
  if (!hits.length) return stop();
  const J = new Float32Array(16), K = new Float32Array(16), M = new Float32Array(16), Dg = new Float32Array(16);
  hits.slice(-4).forEach((h, i) => {
    let s = [0, 0, 0], dx = 0, dy = 0;
    if (h.grab) {   // held: follows the finger; let go: springs back past the rest point and wobbles still
      if (h.held) { dx = h.dx; dy = h.dy; }
      else { const t = (now - h.rel) * SPD / 1000, e = Math.exp(-t * 4.2), c = Math.cos(2 * Math.PI * 4.4 * t); dx = h.dx * c * e; dy = h.dy * c * e; s = shape(t).map(v => v * .5); }
    } else s = shape((now - h.t0) * SPD / 1000);
    const a = h.a * AMP; J.set([h.u, h.v, h.r, 1], i * 4); K.set([s[0] * a, s[1] * a, s[2] * a, 0], i * 4); M.set(h.m, i * 4); Dg.set([dx, dy, h.grab ? .55 : 0, h.grab ? .97 : 0], i * 4); });   // (2026-12-04, ユーザー「範囲の少し内側を対象に」: a grab moves fully only within 35% of the place, fading out by 85%; 同日「もう少し広げる（はみ出ない程度）」: 55% → 97%)
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1i(loc.T, 0); gl.uniform2f(loc.S, W, H); gl.uniform2f(loc.I, img.naturalWidth || 1080, img.naturalHeight || 1920);
  gl.uniform4fv(loc.J, J); gl.uniform4fv(loc.K, K); gl.uniform4fv(loc.M, M); gl.uniform4fv(loc.D, Dg); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  raf = requestAnimationFrame(draw);
}
function stop() { cancelAnimationFrame(raf); raf = 0; hits = []; if (hostImg) hostImg.style.visibility = ''; if (cv) cv.style.display = 'none'; }
// u, v: the touched point on the picture (0–1 of its own width and height); img: the <img> of the picture
// z: the touched place's ellipse [kind, cx, cy, rx, ry] (touch.js) — the wobble stays inside it; none: a small spot round the point
function poke(img, u, v, amp = 1, z, grab) {
  if (!img || !img.complete || img.naturalWidth < 8 || u < 0 || u > 1 || v < 0 || v > 1) return null;
  if (!cv && !setup()) return null;
  const host = img.parentNode; if (cv.parentNode !== host) host.appendChild(cv);
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(img.offsetWidth * dpr), H = Math.round(img.offsetHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  if (texSrc !== img.currentSrc) { try { gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); if (gl.mip) gl.generateMipmap(gl.TEXTURE_2D); texSrc = img.currentSrc; } catch (e) { return null; } }
  hostImg = img;
  const m = z ? [z[1], z[2], z[3], z[4]] : [u, v, .045, .045 * 1080 / 1920];
  const h = { u, v, r: Math.min(.17, Math.max(.03, Math.min(m[2], m[3] * 1920 / 1080) * 1.15)), a: amp, m, t0: performance.now() };   // (the swell as wide as the place itself)
  if (grab) Object.assign(h, { grab: true, held: true, dx: 0, dy: 0 });
  hits.push(h);
  if (!raf) {
    // the canvas takes the picture's place: the same breathing, at the same moment of it
    cv.style.display = 'block';
    try { const a = img.getAnimations()[0], b = cv.getAnimations()[0]; if (a && b) b.currentTime = a.currentTime; } catch (e) {}
    draw(performance.now()); img.style.visibility = 'hidden';
  }
  return h;
}
// (2026-12-04, ユーザー「ドラッグでウニウニできるように」) grab(img, u, v, amp, z) → { move(u2, v2), release() }: while the finger is down the
// flesh under it is pulled along (softly limited, so a long drag stretches it only so far — less for a weaker place); let go and it
// springs back, overshoots and wobbles to rest (about 1.1 s)
function grab(img, u, v, amp = 1, z) {
  const h = poke(img, u, v, amp, z, true); if (!h) return null;
  const k = Math.max(.12, Math.min(1, amp / .92)) * .6, lim = h.r * .26 * k / .6;   // (同日「もう少し動きある方がいい」: 45% → 60%, .18 → .26)   // (同日「もう少し控えめ」: .28 → .18, 60% → 45%)   // (同日、ユーザー「流石に伸びすぎ」: .75 → .28 of the place, following the finger at 60%)
  return {
    move(u2, v2) { if (!h.held) return; let dx = (u2 - u) * k, dy = (v2 - v) * k * 1920 / 1080; const d = Math.hypot(dx, dy);
      if (d > 1e-6) { const s = lim * Math.tanh(d / lim) / d; dx *= s; dy *= s; } h.dx = dx; h.dy = dy * 1080 / 1920; },
    release() { if (!h.held) return; h.held = false; h.rel = performance.now(); },
  };
}
window.MJJiggle = { poke, grab };
})();
