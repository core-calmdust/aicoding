#!/usr/bin/env node
/* ページで描く絵（Table3D.canvasTex のキー）の GPU圧縮版（KTX2、ミップマップ込み・上下反転で保存）を作る（2026-12-11）。
   出力: atlas/img/tex/x/<key>.ktx2 と、スマホ用に 1024 に収めた <key>-h.ktx2（品質128。「スマホは全部1024」）。table3d.js の KTX_TEX に「キー → 版(:h)」を書く。
   そのキーの絵はページで描かずにこれを読む（読めなければ今までどおり焼いた WebP か、その場で描く）。
   形式は ETC1S（品質255、スマホ用は128。部屋の木目・ラグは 128）。元の絵と比べて差が大きいもの（PSNR が下限未満：細かい金粉・文字など）は UASTC。
   一覧は atlas/img/tex/ktxtex.json（キー → { g: 描かれるゲーム, l: 盤, w, h, k: 版, h: スマホ用あり, mode, psnr, sha: 絵の画素の sha1 }）。
   使い方（Playwright の Chromium、npm で ktx2-encoder を一時フォルダに、Python の Pillow）:
     NODE_PATH=$(npm root -g) node atlas/tools/tex-ktx2.js scan <game>[:<look>] …   盤を開いて、材質に貼られた 512² 以上のキーの絵を一覧に足して焼く
       （他の絵の材料に描き込まれる絵・後から描き足される絵・画素を読まれる絵は KTX2 にできないので足さない）。@room:<卓> で部屋
     NODE_PATH=$(npm root -g) node atlas/tools/tex-ktx2.js all      一覧の絵を描き直して、変わったもの・ないものを焼き直す（FORCE=1 で全部、KEYS=a,b… でそのキーだけ）
     node atlas/tools/tex-ktx2.js drop <key> …   一覧から外す（KTX2 も消す）
     node atlas/tools/tex-ktx2.js write          一覧から table3d.js の KTX_TEX を書き直す
     並列: LIST=/tmp/a.json … scan … を並べて回し、node atlas/tools/tex-ktx2.js merge /tmp/a.json …
   描き方を変えたら（キーの絵が変わる）all を回して版を上げる。キーを変えたら scan し直す。Q=128 で品質（既定 255）。 */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), LIST = process.env.LIST || path.join(ROOT, 'atlas/img/tex/ktxtex.json'), T3 = path.join(ROOT, 'atlas/table3d.js'), XD = path.join(ROOT, 'atlas/img/tex/x');
// keys whose low PSNR is fine grain only — no lines to break up (checked side by side in the room, 2026-12-11): ETC1S (a fifth of the bytes)
const ETC1S_OK = new Set(['tbl6-karesansui', 'chessSide2lux', 'chessSide2wood']);
// grain that ETC1S 128 spoils on the phones (→ 255): their phone copy at 512, the size the phones drew them at before (bytes as the WebP's)
const PH_HALF = new Set(['chessSide2lux', 'chessSide2wood']);
const tmp = path.join(os.tmpdir(), 'ktx2-encoder-0.6'), MIN_PSNR = +(process.env.MIN_PSNR || 33), MINPX = +(process.env.MINPX || 512 * 512);
// the room's own keys (kept as they were made: 2026-12-11 試験導入、品質128)
const KEEP = { 'tbl2-oak': 2, 'tbl2-floor': 2, 'tbl2-rug': 2, 'tbl2-leg': 2, 'tbl2-chair': 2 };
const readList = () => fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {};
const saveList = L => fs.writeFileSync(LIST, '{\n' + Object.keys(L).sort().map(k => JSON.stringify(k) + ': ' + JSON.stringify(L[k])).join(',\n') + '\n}\n');
const ktxFile = key => key.replace(/[^A-Za-z0-9_.-]/g, ch => '_' + ch.charCodeAt(0).toString(16));
const CT = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// in the page: which canvases of canvasTex keys are drawn into other pictures, drawn on later or read back (those stay canvases)
const HOOK = `(() => { window.TEX_DRAW = true; window.__dbg = ${!!process.env.DBG}; Error.stackTraceLimit = 60;
  const ce = Document.prototype.createElement;   // (where each canvas was made: the room's are made by buildRoom / decorate / the table styles)
  Document.prototype.createElement = function (t, ...a) { const e = ce.call(this, t, ...a); if (String(t).toLowerCase() === 'canvas') e.__room = /buildRoom|decorate|TABLES\\.|icons3d|floorImage/.test(new Error().stack); return e; };
  const reg = () => { const T = window.Table3D; if (!T) return; const C = T._texCache, K = T._ktxKeys || {}, n = Object.keys(C).length + Object.keys(K).length; if (n === reg.n) return; reg.n = n;
    for (const k in C) { const im = C[k] && C[k].image; if (im && im.tagName === 'CANVAS' && !im.__ck) im.__ck = k; }
    for (const k in K) { const im = K[k] && K[k].image; if (im && im.tagName === 'CANVAS' && !im.__ck) { im.__ck = k; im.__ko = 1; } } };
  // (the games' own are composed together — a normal or metal map made from the colour one in the same drawing — and baked together, so
  //  nothing counts for them; any of a set not baked → the set is composed on the page as before)
  const mark = (c, f) => { reg(); if (c && c.__ck && !c.__ko) c[f] = 1; };
  const P = CanvasRenderingContext2D.prototype, di = P.drawImage, cp = P.createPattern, gd = P.getImageData, gc = HTMLCanvasElement.prototype.getContext;
  P.drawImage = function (s, ...a) { mark(s, '__used'); return di.call(this, s, ...a); };
  P.createPattern = function (s, ...a) { mark(s, '__used'); return cp.call(this, s, ...a); };
  P.getImageData = function (...a) { mark(this.canvas, '__read'); return gd.apply(this, a); };
  HTMLCanvasElement.prototype.getContext = function (...a) { mark(this, '__mut'); return gc.apply(this, a); };
})();`;
async function page(phone) {
  const { chromium, devices } = require('playwright');
  const px = process.env.HTTPS_PROXY || process.env.https_proxy;   // (the web fonts: the pictures with letters are drawn in them)
  const b = await chromium.launch(Object.assign({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }, px ? { proxy: { server: px } } : {}));
  const ctx = await b.newContext(Object.assign(phone ? Object.assign({}, devices['Pixel 7']) : { viewport: { width: 1400, height: 900 } }, { locale: 'ja-JP', ignoreHTTPSErrors: true }));
  let nf = 0;
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return r.continue(); if (u.hostname !== 't.local') return r.abort();
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); nf++;
    r.fulfill({ body: fs.readFileSync(f), headers: { 'content-type': CT[path.extname(f)] || 'application/octet-stream' } }); });
  await ctx.addInitScript(HOOK);
  const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('pageerror: ' + e.message));
  const settle = async (min) => { let last = -1; for (let i = 0; i < 60; i++) { await pg.waitForTimeout(700); if (nf === last && i >= min) break; last = nf; } };
  return { b, pg, settle };
}
// open a board (or a room: '@room:<table style>') and hand back its keyed canvases: { key: { w, h, png (data URL) | bad: why } }
async function grab(P, g, l, keys) {
  // (a board the model makes with other arguments — go's 9 / 13 lines, ludo's pachisi: <game>:<look>![json array after live], e.g. go:kaya![{"n":9}])
  let margs = null; if (l.includes('!')) { margs = JSON.parse(l.slice(l.indexOf('!') + 1)); l = l.slice(0, l.indexOf('!')); }
  const { pg, settle } = P, room = g.startsWith('@room:'), opt = {};   // (a rule / size: <game>:<look>+size=9+rule=… — the portal's own settings, localStorage 'atlas-play')
  [l, ...l.split('+').slice(1)].forEach((kv, i) => { if (!i) return; const [k, v] = kv.split('='); opt[g + ':' + k] = isNaN(+v) ? v : +v; }); l = l.split('+')[0];
  await pg.goto('https://t.local/atlas/index.html?noprefetch&nodof&nobo&notexgen#games/' + (room ? 'reversi' : g));
  const was = await pg.evaluate(o => { const w = localStorage.getItem('atlas-play') || '{}'; localStorage.setItem('atlas-play', JSON.stringify(o)); return w; }, opt);
  await pg.reload();   // (always from a fresh page: after another game's board, a board was missed — its pictures taken for the room's, or its MODELS entry not there)
  await pg.waitForFunction(() => window.Table3D && Table3D._scene && Table3D._scene() && Table3D.BOARDS, null, { timeout: 120000, polling: 500 }); await settle(4);
  if (margs) await pg.waitForFunction(g => typeof Table3D.MODELS[g] === 'function', g, { timeout: 60000, polling: 500 }).catch(e => console.log('no model: ' + g + ' ' + e.message.split('\n')[0]));
  await pg.evaluate(([g, l, room, margs]) => { if (room) { Table3D.setTable(isNaN(+g.slice(6)) ? g.slice(6) : +g.slice(6)); return; } const B = Table3D.BOARDS[g]; if (l && B) B.set(l); Table3D.show(g, margs && typeof Table3D.MODELS[g] === 'function' ? Table3D.MODELS[g](false, ...margs) : undefined); Table3D.play(false); }, [g, l, room, margs]);
  await settle(3); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(2500);
  // (a busy machine: the board's files may still be running — wait till the keyed pictures on the scene stop changing, 3 looks in a row)
  let last = '', same = 0;
  for (let n = 0; n < 40 && same < 3; n++) {
    const sig = await pg.evaluate(() => { const C = Object.assign({}, Table3D._texCache, Table3D._ktxKeys || {}), u = {}, got = [];
      for (const k in C) if (C[k]) u[C[k].uuid] = k;
      Table3D._scene().traverse(o => { for (const m of [].concat(o.material || [])) for (const p in m) { const t = m[p]; if (t && t.isTexture && u[t.uuid]) got.push(u[t.uuid] + (t.image && t.image.width)); } });
      return got.sort().join(','); });
    same = sig === last && sig ? same + 1 : 0; last = sig; await pg.waitForTimeout(1500);
  }
  return pg.evaluate(([keys, MINPX, room]) => {
    const C = Object.assign({}, Table3D._texCache, Table3D._ktxKeys || {}), out = {}, byUuid = {};   // (canvasTex keys and the games' own, Table3D.ktxOr)
    for (const k in C) byUuid[C[k].uuid] = k;
    const want = keys ? new Set(keys) : null, S = Table3D._scene(), rm = new Set();   // rm: read as a roughness / metal map (→ UASTC on PC)
    S.traverse(o => { for (const m of [].concat(o.material || [])) for (const p of ['roughnessMap', 'metalnessMap']) if (m[p] && byUuid[m[p].uuid]) rm.add(byUuid[m[p].uuid]); });
    const take = k => { const t = C[k], c = t && t.image; if (!c || c.tagName !== 'CANVAS') return; if (!want && c.width * c.height < MINPX) return;
      const bad = c.__used ? 'drawn into another picture' : c.__mut ? 'drawn on later' : c.__read ? 'read back' : '';
      const lin = !(t.encoding === 3001 || t.colorSpace === 'srgb');   // (normal / roughness / bump pictures: not colours)
      out[k] = bad ? { bad, w: c.width, h: c.height } : { w: c.width, h: c.height, lin, rm: rm.has(k), png: c.toDataURL('image/png') }; };
    if (want) { for (const k of want) take(k); return out; }
    S.traverse(o => { for (const m of [].concat(o.material || [])) for (const p in m) { const t = m[p]; if (t && t.isTexture && byUuid[t.uuid] && !out[byUuid[t.uuid]]) {
      if (room === !!t.image.__room) take(byUuid[t.uuid]); else if (window.__dbg) out["#" + byUuid[t.uuid]] = { bad: "room " + t.image.__room }; } } });
    return out; }, [keys, MINPX, room]);
}
function pngRGBA(dataUrl, half) {
  // (sides rounded to a multiple of 4: WebGL refuses a compressed level 0 that is not — WEBGL_compressed_texture_s3tc)
  const f = path.join(os.tmpdir(), 'tk-' + process.pid + '.png'), raw = f + '.raw'; fs.writeFileSync(f, Buffer.from(dataUrl.split(',')[1], 'base64'));
  const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGBA')
if sys.argv[3]!='0':
  k=min(1,int(sys.argv[3])/max(im.size)); im=im.resize((max(4,round(im.width*k)),max(4,round(im.height*k))),Image.LANCZOS)
w,h=(max(4,round(im.width/4)*4),max(4,round(im.height/4)*4))
if (w,h)!=im.size: im=im.resize((w,h),Image.LANCZOS)
open(sys.argv[2],'wb').write(im.tobytes());print(json.dumps(im.size))`, f, raw, String(half ? (half === true ? 1024 : half) : 0)]).toString());
  return { data: new Uint8Array(fs.readFileSync(raw)), width: r[0], height: r[1] };
}
let decMod, enc;
async function decode(buf) {
  if (!decMod) { const vm = require('vm'), D = path.join(ROOT, 'atlas/vendor/basis/'), sb = { console, WebAssembly, performance, TextDecoder, setTimeout, clearTimeout };
    sb.self = sb.globalThis = sb; vm.createContext(sb); vm.runInContext(fs.readFileSync(D + 'basis_transcoder.js', 'utf8') + ';this.BASIS=BASIS;', sb);
    decMod = sb.BASIS({ wasmBinary: fs.readFileSync(D + 'basis_transcoder.wasm') }).then(M => { M.initializeBasis(); return M; }); }
  const M = await decMod, f = new M.KTX2File(new Uint8Array(buf)); f.startTranscoding();
  const out = new Uint8Array(f.getImageTranscodedSizeInBytes(0, 0, 0, 13)); f.transcodeImage(out, 0, 0, 0, 13, 0, -1, -1); f.close(); f.delete(); return out;
}
function psnr(src, dec, w, h) {
  let se = 0, n = 0, alpha = false; for (let i = 3; i < src.length; i += 4) if (src[i] < 250) { alpha = true; break; }
  for (let y = 0; y < h; y++) { const a = y * w * 4, b = (h - 1 - y) * w * 4; for (let x = 0; x < w * 4; x++) { if ((x & 3) === 3 && !alpha) continue; const d = src[a + x] - dec[b + x]; se += d * d; n++; } }
  return se ? 10 * Math.log10(65025 / (se / n)) : 99;
}
async function encode(im, mode, lin, q) {
  if (!enc) { if (!fs.existsSync(path.join(tmp, 'node_modules/ktx2-encoder/package.json'))) { fs.mkdirSync(tmp, { recursive: true }); execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', 'ktx2-encoder@0.6.0'], { stdio: 'inherit' }); }
    enc = (await import(path.join(tmp, 'node_modules/ktx2-encoder/dist/node/index.js'))).encodeToKTX2; }
  const o = { imageDecoder: async () => im, generateMipmap: true, isYFlip: true, isKTX2File: true, isPerceptual: !lin, isSetKTX2SRGBTransferFunc: !lin };
  Object.assign(o, mode === 'uastc' ? { isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: 1, uastcLDRQualityLevel: 2 } : { isUASTC: false, qualityLevel: q || +(process.env.Q || 255), compressionLevel: 2 });
  const out = await enc(new Uint8Array(4), o); return { out, q: psnr(im.data, await decode(out), im.width, im.height) };
}
const baked = new Set(process.env.LIST && fs.existsSync(process.env.LIST) ? Object.keys(JSON.parse(fs.readFileSync(process.env.LIST, 'utf8'))) : []);   // (FORCE=1: each key once a run — a parallel list carries on where it stopped)
async function bakeOne(L, key, png) {
  const e = L[key], im = pngRGBA(png), s = crypto.createHash('sha1').update(im.data).digest('hex').slice(0, 12);
  if (e.sha === s && fs.existsSync(path.join(XD, ktxFile(key) + '.ktx2')) && !(e.rm && e.mode !== 'uastc') && (process.env.FORCE !== '1' || baked.has(key))) return false;
  baked.add(key);
  // (a roughness / metal map: UASTC on PC — ETC1S's 4 × 4 blocks step the reflections along fine lines, アルケルケ PR 5806)
  let r = e.rm ? await encode(im, 'uastc', e.lin) : await encode(im, 'etc1s', e.lin); e.mode = e.rm ? 'uastc' : 'etc1s';
  if (!e.rm && !ETC1S_OK.has(key) && r.q < (e.lin ? 30 : MIN_PSNR)) { const u = await encode(im, 'uastc', e.lin); if (u.q > r.q + 2) { r = u; e.mode = 'uastc'; } }
  fs.writeFileSync(path.join(XD, ktxFile(key) + '.ktx2'), r.out);
  e.h = Math.max(im.width, im.height) >= 512;   // (phones: their own copy, fit in 1024 at ETC1S 128 — 2026-12-11「スマホは全部1024」「通信量は増やさない」)
  let hs = 0; if (e.h) {   // (phones: UASTC only below 28 / 26 dB, as atlas/tools/img-ktx2.js)
    // (ETC1S at quality 128 — the phones' download about that of the WebP pictures —, 255 where that loses too much, as atlas/tools/img-ktx2.js)
    const ih = pngRGBA(png, PH_HALF.has(key) ? 512 : true), lim = e.lin ? 26 : 28; let rh = await encode(ih, 'etc1s', e.lin, 128);
    if (rh.q < lim + 1) { const r2 = await encode(ih, 'etc1s', e.lin, 255); if (r2.q > rh.q) rh = r2; }
    if (!e.lin && rh.q < lim) { const u = await encode(ih, 'uastc', e.lin); if (u.q > rh.q + 2) rh = u; }
    fs.writeFileSync(path.join(XD, ktxFile(key) + '-h.ktx2'), rh.out); hs = rh.out.length; }
  e.psnr = +r.q.toFixed(1); e.sha = s; e.k = (e.k || 0) + 1; e.w = im.width; e.hgt = im.height;
  console.log(`${key} ${im.width}x${im.height} ${e.mode} → ${r.out.length}${e.h ? ' (+h ' + hs + ')' : ''} psnr ${e.psnr}`);
  return true;
}
function write(L) {
  saveList(L);
  const M = Object.assign({}, KEEP);
  for (const k of Object.keys(L).sort()) if (L[k].k && fs.existsSync(path.join(XD, ktxFile(k) + '.ktx2'))) {
    M[k] = L[k].h || L[k].d ? L[k].k + (L[k].h ? ':h' : '') + (L[k].d ? ':d' : '') : L[k].k;   // (:d — atlas/tools/ktx-d1.js)
    const hf = path.join(XD, ktxFile(k) + '-h.ktx2'); if (!L[k].h && fs.existsSync(hf)) fs.unlinkSync(hf);   // (a phone copy no longer used)
  }
  const s = fs.readFileSync(T3, 'utf8'), A = '/*KTXTEX*/', i = s.indexOf(A), j = s.indexOf(A, i + 1);
  fs.writeFileSync(T3, s.slice(0, i + A.length) + JSON.stringify(M) + s.slice(j));
  console.log(`KTX_TEX: ${Object.keys(M).length} keys`);
}
(async () => {
  const [cmd, ...args] = process.argv.slice(2), L = readList();
  if (cmd === 'scan') {
    let P = await page(!!process.env.PHONE);
    const DONE = process.env.DONE, done = new Set(DONE && fs.existsSync(DONE) ? fs.readFileSync(DONE, 'utf8').split('\n') : []);   // (DONE=file: boards scanned already — a stopped run carries on)
    for (const a of args) {
      if (done.has(a)) continue;
      const ci = a.indexOf(':'), [g, l] = a.startsWith('@room:') ? [a, ''] : ci < 0 ? [a, ''] : [a.slice(0, ci), a.slice(ci + 1)];
      let got = null;
      for (let n = 0; n < 2 && !got; n++) try { got = await grab(P, g, l || '', null); } catch (e) {   // (a page that hangs: a new browser, once more)
        console.log(`failed ${a}: ${e.message.split('\n')[0]}`); try { await P.b.close(); } catch (e2) {} P = await page(!!process.env.PHONE); }
      if (!got) continue;
      for (const [k, v] of Object.entries(got)) {
        if (KEEP[k] || k.startsWith('#')) { if (process.env.DBG) console.log('dbg ' + k + ' ' + (v.bad || '')); continue; }
        if (v.bad) { if (L[k]) { console.log(`drop ${k}: ${v.bad}`); delete L[k]; } else console.log(`skip ${k} (${v.w}x${v.h}): ${v.bad}`); continue; }
        if (!L[k]) L[k] = { g, l: l || '' };
        L[k].lin = !!v.lin; L[k].rm = !!v.rm; await bakeOne(L, k, v.png);
      }
      saveList(L); if (DONE) fs.appendFileSync(DONE, a + '\n');
    }
    await P.b.close(); if (process.env.LIST) saveList(L); else write(L);
  } else if (cmd === 'all') {
    const P = await page(false), G = {};
    const only = process.env.KEYS ? new Set(process.env.KEYS.split(',')) : null;   // (KEYS=a,b,…: only these)
    for (const k of Object.keys(L)) if (!only || only.has(k)) (G[L[k].g + '|' + L[k].l] = G[L[k].g + '|' + L[k].l] || []).push(k);
    for (const [gl, keys] of Object.entries(G)) {
      const [g, l] = gl.split('|'), got = await grab(P, g, l, keys);
      for (const k of keys) { const v = got[k]; if (!v) { console.log(`not drawn: ${k} (${gl})`); continue; } if (v.bad) { console.log(`drop ${k}: ${v.bad}`); delete L[k]; continue; } L[k].lin = !!v.lin; L[k].rm = !!v.rm; await bakeOne(L, k, v.png); }
      saveList(L);
    }
    await P.b.close(); write(L);
  } else if (cmd === 'drop') { for (const k of args) { delete L[k]; for (const h of ['', '-h']) { const f = path.join(XD, ktxFile(k) + h + '.ktx2'); if (fs.existsSync(f)) fs.unlinkSync(f); } } write(L); }
  else if (cmd === 'write') write(L);
  else if (cmd === 'merge') { for (const f of args) Object.assign(L, JSON.parse(fs.readFileSync(f, 'utf8'))); write(L); }   // (lists of parallel scans: LIST=… scan …)
  else console.log('usage: scan <game>[:<look>]… | all | drop <key>… | write');
})();
