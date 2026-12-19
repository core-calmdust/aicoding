/* =====================================================================
   World Board Game Atlas — 3D tabletop (three.js r128, global THREE)
   Table3D.mount(el)          creates the scene in a container
   Table3D.show(gameId)       swaps the board on the table (slide + spin)
   Table3D.MODELS[id]()       board builders — reused later by the 3D game skins
   Everything is procedural (no model files): wood/felt textures are drawn
   on canvases, pieces are lathes / cylinders / extrusions.
   ===================================================================== */
(function () {
  'use strict';
  const T = () => window.THREE;

  /* ---------- procedural textures ---------- */
  const texCache = {};
  // ---- quality tier for older / weaker phones ----
  // 'lite': picked from the device (little memory / few cores on a touch device) or remembered from an earlier
  // visit where the frames were slow (see the adaptive check in loop()). Lite = 1× pixels, no antialias, small soft-free
  // shadows, half-size procedural textures, small parts cast no shadows (they have contact shadows).
  const COARSE = matchMedia('(pointer: coarse)').matches;
  // 'lite' remembered from a slow visit only lasts a day (it used to stick forever, and a busy first second could trip it)
  try { localStorage.removeItem('atlas-lite'); } catch (e) {}
  const LITE = (() => { try { const t = +localStorage.getItem('atlas-lite2') || 0; if (t && Date.now() - t < 864e5) return true; } catch (e) {}
    return COARSE && (navigator.deviceMemory || 8) <= 3; })();   // (core counts are unreliable on iOS: the frame-time check below decides there)
  const texScale = () => (window.TEX_SCALE || (LITE ? .5 : COARSE ? .5 : 1));   // phones never need 2048² procedural textures
  let texNest = 0;   // > 1 while one procedural canvas is drawn inside another (a composite: its sources are drawn at once)
  // (2026-11-10) baked textures: the slow procedural ones (boards drawn pixel by pixel) are shipped as images
  // (atlas/img/tex/b/<key>.webp, listed in atlas/img/tex/baked.js → window.ATLAS_TEX = { key: version }); the image is used and
  // the browser caches it. A key not listed, a composite drawing its parts (texNest), window.TEX_DRAW (the baking tool) or an
  // image that fails to load → drawn as before. Re-bake (python3 atlas/tools/texbake.py) when a listed drawing changes.
  const TEX_HERE = (document.currentScript && document.currentScript.src) || location.href;
  const texFile = (key, half) => 'img/tex/b/' + key.replace(/[^A-Za-z0-9_.-]/g, ch => '_' + ch.charCodeAt(0).toString(16)) + (half ? '-h' : '') + '.webp';
  const texT = {};   // key → { ms, w, h } (how long each drawing took: read by the baking tool)
  function drawTex(key, w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const t0 = performance.now();
    texNest++; try { draw(c.getContext('2d'), w, h); } finally { texNest--; }
    texT[key] = { ms: Math.round(performance.now() - t0), w, h };
    return c;
  }
  function canvasTex(key, w, h, draw, rep) {
    const hit = texCache[key];
    if (hit) { if (texNest && hit.__baked && (hit.__ktx || !(hit.image && hit.image.complete !== false && hit.image.width > 8))) return canvasTex('#d' + key, w, h, draw, rep); return hit; }   // (a part inside another drawing must be there at once)
    const B = window.ATLAS_TEX, v = B && !window.TEX_DRAW && !texNest && B[key], kv = !window.TEX_DRAW && !texNest && KTX_TEX[key];
    let t;
    if (v || kv) {   // (a picture: baked (WebP) and / or GPU-compressed (KTX2) — a key drawn on the page with a compressed copy, 2026-12-11)
      const c0 = document.createElement('canvas'); c0.width = c0.height = 2;
      t = new (T().Texture)(c0); t.__baked = true; t.needsUpdate = true;
      const img = new Image(); img.decoding = 'async'; texWaitN++;
      // (2026-11-12) the picture is drawn INTO the first canvas (c0): a board that took texture.image before the picture came
      // (tafl 11×11: wood('tfw').image under its grid) composited the empty 2×2 stand-in and kept it for good; c0.__bakeP lets
      // later() wait for it
      let doneP; c0.__bakeP = new Promise(r => { doneP = r; });
      const fill = src => { try { c0.width = Math.max(2, src.width > w * 1.2 && w > 8 && h > 8 ? w : src.width); c0.height = Math.max(2, src.width > w * 1.2 && w > 8 && h > 8 ? h : src.height); c0.getContext('2d').drawImage(src, 0, 0, c0.width, c0.height); return c0; } catch (e) { return src; } };
      img.onload = () => { texDone();   // (baked at full size: a phone asking for half the size gets it shrunk, as its drawing would have been)
        t.image = fill(img); t.needsUpdate = true; c0.__bakeDone = true; doneP(); kickSoon(); };
      img.onerror = () => { texDone(); t.image = fill(drawTex(key, w, h, draw)); t.__baked = false; t.needsUpdate = true; c0.__bakeDone = true; doneP(); kickSoon(); };
      // (2026-11-15) phones asking for the smaller size of a key without its size in it: the half-size copy (window.ATLAS_TEXH, atlas/tools/mobile-tex.py)
      const H = window.ATLAS_TEXH, half = texScale() < 1 && ((v && H && H[key] === v) || ktxHas(kv, 'h'));
      // (no WebP: drawn here, as before — the drawn canvas itself becomes the picture: the texgen worker fills it later and marks
      // this texture (a copy taken at once stayed blank: the rooms black with ?noktx); c0 gets a copy when the drawing is done)
      const drawn = () => { texDone(); const c = drawTex(key, w, h, draw); t.image = c; t.__baked = false; t.needsUpdate = true; kickSoon();
        const G = window.AtlasTexGen, r = G && G.ready && G.ready(c);
        Promise.resolve(r).then(() => { fill(c); c0.__bakeDone = true; doneP(); }); };
      const go = () => { if (v) img.src = new URL(texFile(key, half) + '?v=' + v, TEX_HERE).href; else drawn(); };
      // (2026-12-11) GPU-compressed copy (KTX_TEX, img/tex/x/<key>.ktx2, atlas/tools/tex-ktx2.js): its data put in this texture's place
      // (a new source: uploaded afresh); phones asking for the half size read the half copy (-h), as with the WebP
      if (kv) { t.__ktxWait = []; ktxLoad(t, new URL('img/tex/x/' + ktxFile(key) + (half ? '-h' : '') + '.ktx2?v=' + String(kv).split(':')[0], TEX_HERE).href, ktxHas(kv, 'd')).then(k => {
        if (!k) { t.__ktxWait = null; return go(); }
        t.minFilter = k.mipmaps.length > 1 ? T().LinearMipmapLinearFilter : T().LinearFilter;
        texDone(); c0.__bakeDone = true; doneP(); kickSoon();
      }); } else go();
    } else t = new (T().CanvasTexture)(drawTex(key, w, h, draw));
    t.anisotropy = 4; t.encoding = T().sRGBEncoding;
    if (rep) { t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(rep, rep); }
    return (texCache[key] = t);
  }
  // GPU-compressed pictures (KTX2 / Basis Universal, 2026-12-11 ユーザー「GPU圧縮」): ktx2(url) → Promise<CompressedTexture | null>.
  // The loader (vendor/ktx2.js, tools/ktx2-bundle.js) and its transcoder (vendor/basis/, a worker + 527 KB wasm) are read the first
  // time only. The file is decoded to the GPU's own format (ASTC / BC7 / ETC2 …), 1/4–1/8 of the memory of plain RGBA, uploaded
  // without decoding a picture on the page. Files are made with isYFlip (rows from the bottom), as an image uploaded with flipY.
  // null (no WebGL yet for 8 s, no loader, a bad file, ?noktx) → the caller falls back to its own pictures.
  // KTX_TEX: canvasTex keys with a compressed copy (atlas/tools/tex-ktx2.js) → its version (+ ':h': phones read the half copy, -h)
  const KTX_TEX = /*KTXTEX*/{"tbl2-oak":2,"tbl2-floor":2,"tbl2-rug":2,"tbl2-leg":2,"tbl2-chair":2,"agFolk1g":"1:h","agFolk1q":"1:h","agFolk2g":"1:h","agFolk2q":"1:h","aztemple":"1:h:d","bgb":"1:h","bgbutterfly12.00F":"5:h:d","bgbutterfly12.00R":"1:h","bgmarble12.00F":"1:h:d","bgmarble12.00Fm":"1:h","bgmarble12.00R":"1:h","bgmarble12.00Rm":"1:h","bgmarq12.00F":"2:h:d","bgmarq12.00R":"1:h","bgoak12.00F":"1:h:d","bgoak12.00R":"1:h","bgscarlet12.00F":"2:h:d","bgscarlet12.00R":"1:h:d","bgw":"1:h","bklacquer8":"1:h","bkleather8":"1:h:d","bkmaple8":"1:h","bkslate8":"1:h:d","bkwalnut8":"1:h:d","btImbuia":"1:h","btPine":"1:h","btTopclassic1024":"1:h","btTopmadeira1024":"1:h","btTopnight1024":"1:h","btToppraia1024":"1:h:d","btTopretro1024":"1:h","btWalnut":"1:h","c4birch2":"1:h","c4blk":"1:h","c4mbl":"1:h","c4wal2":"1:h","c4wht2":"1:h","cab":"1:h","cb":"1:h","chBump-bidri-96":"1:h","chBump-cloth-96":"1:h","chBump-plain-64":"1:h","chBump-stone-96":"1:h","chDie":"1:h","chPvchPave6B":"1:h","chPvchPave6BB":"2:h:d","chPvchPave6W":"1:h","chPvchPave6WB":"2:h:d","chSide-sadeli":"1:h","chSide-sandal":"1:h","chTop-bidri-112":"1:h","chTop-cloth-112":"1:h:d","chTop-marble-112":"1:h:d","chTop-sadeli-112":"1:h:d","chTop-sandal-112":"1:h","chTop-sandstone-112":"1:h","chabu2":"1:h","chessSide2lux":"2:h:d","chessSide2wood":"2:h:d","chessTop4":"1:h:d","chessTop4wood":"1:h:d","chest":"1:h","ck2":"1:h","ckBirchW":"1:h","ckTeakR":"1:h","ckWalnut":"1:h","ckWalnutM":"1:h","ckb":"1:h","crRose":"1:h","crSheesham":"1:h","crSurfbauhaus2048":"2:h:d","crSurfclassic2048":"1:h","crSurfmodern2048":"1:h:d","crSurfneon2048":"1:h:d","crSurfrajasthan2048":"1:h:d","crSurftycoon2048":"3:h:d","cs":"1:h","dmAhivory288":"1:h","dmAivory288":"1:h","dmBump-40":"1:h","dmEbS":"1:h","dmTop-ebony-104":"1:h","dmTop-lacquer-104":"1:h","dmTop-leather-104":"1:h","dmTop-marble-104":"1:h","dmTop-obsidian-104":"1:h","dmTop-walnut-104":"1:h","dmTopcafe120":"1:h","dmTopfelt120":"1:h:d","dmTopleather120":"1:h:d","dmTopslate120":"1:h:d","dmToptalavera120":"1:h","dmTopwalnut120":"1:h","dmWalS":"1:h","dtBirch":"1:h","dtFrame":"1:h","dtP2blueprintballpoint1":"1:h","dtP2clipboardballpoint1":"1:h","dtP2daifukuballpoint1":"1:h","dtP2slateballpoint1":"1:h","dtP2whiteboardballpoint1":"1:h","dtPage1":"1:h","dtPageG1":"1:h","fgbauhaus":"1:h","fgbauhausN":"1:h","fgdelft":"1:h","fgdelftN":"1:h","fglux":"1:h:d","fgluxM":"2:h","fgluxN":"1:h","fgmeadow":"1:h","fgmeadowN":"1:h","fgnorse":"1:h:d","fgnorseN":"1:h","fgoak":"1:h:d","fgoakN":"1:h","gbBowlT":"1:h","gbKs0":"1:h","gbKs0R":"2:h","gbKs1":"1:h","gbKs1R":"2:h","gbKs2":"1:h","gbKs2R":"2:h","gbKs3":"1:h","gbKs3R":"2:h","gbPblue13-1.25":"1:h:d","gbPblue13bump-1.25":"1:h","gbPblue19-1.25":"1:h:d","gbPblue19bump-1.25":"1:h","gbPblue9-1.25":"1:h:d","gbPblue9bump-1.25":"1:h","gbPcosmos13-1.25":"1:h:d","gbPcosmos13bump-1.25":"1:h","gbPcosmos13emis-1.25":"1:h","gbPcosmos9-1.25":"1:h:d","gbPcosmos9bump-1.25":"1:h","gbPcosmos9emis-1.25":"1:h","gbPdenim15-1.25":"1:h:d","gbPdenim15bump-1.25":"1:h","gbPgingham15-1.25":"1:h:d","gbPgingham15bump-1.25":"1:h","gbPkarakusa13-1.25":"1:h:d","gbPkarakusa13bump-1.25":"1:h","gbPkarakusa19-1.25":"1:h:d","gbPkarakusa19bump-1.25":"1:h","gbPkarakusa9-1.25":"1:h:d","gbPkarakusa9bump-1.25":"1:h","gbPslate15-1.25":"1:h","gbPslate15bump-1.25":"1:h","gbPtile15-1.25":"1:h:d","gbPtile15bump-1.25":"1:h","gbPzen13-1.25":"1:h:d","gbPzen13bump-1.25":"1:h","gbPzen19-1.25":"1:h:d","gbPzen19bump-1.25":"1:h","gbPzen9-1.25":"1:h:d","gbPzen9bump-1.25":"1:h","gbTop13-1.25":"1:h:d","gbTop15-1.25":"1:h:d","gbTop19-1.25":"1:h:d","gbTop9-1.25":"1:h:d","gbTopB13-1.25":"1:h","gbTopB15-1.25":"1:h","gbTopB19-1.25":"1:h","gbTopB9-1.25":"1:h","gf2-hills-B-512":"1:h","gf2-hills-F-512":"1:h","gf2-hills-G-512":"1:h","gf2-hills-R-512":"1:h","gf2-hills-T-512":"1:h","gf2-hills-V-512":"1:h","gf2-hills-W-512":"1:h","gf2-hills-X-512":"1:h","gm":"1:h","gms":"1:h","go":"1:h:d","gos":"1:h","gtb-F-512":"1:h","gtb-G-512":"1:h","gtb-R-512":"1:h","hbTopcasino4x10":"1:h","hbTopcipher4x10":"1:h","hbTopdoodle4x10":"1:h","hbTopfruit4x10":"1:h","hbTopmidnight4x10":"1:h","hbTopvault4x10":"1:h","hkBirch":"1:h","hkFieldair1024":"1:h","hkFieldclassic1024":"1:h","hkFieldgear1024":"1:h","hkFieldneon1024":"1:h","hkFieldpinball1024":"1:h","hkFieldspace1024":"1:h","hkWalnut":"1:h","hxTop11":"1:h:d","hxTop13":"1:h:d","hxTop7":"1:h:d","hxTop9":"1:h:d","hxhxEnB":"1:h","hxhxEnR":"1:h","hxhxLaq":"1:h","hxhxVen":"1:h","hxw":"1:h","irCliff512":"1:h","irCraterTex1024":"2:h","irFcave-3":"1:h:d","irFcavep-3":"1:h:d","irFcrater-1":"1:h:d","irFcraterp-1":"1:h:d","irFfrost-4":"1:h:d","irFfrostp-4":"1:h:d","irFglacier-6":"1:h:d","irFglacierp-6":"1:h:d","irFlake-6":"1:h:d","irFlakep-6":"1:h:d","irFrink-1":"1:h:d","irFrinkp-1":"1:h:d","irGTop1024":"1:h","irGlintcave512":"1:h","irGlintcrater512":"1:h","irGlintfrost512":"1:h","irGlintglacier512":"1:h","irGlintlake512":"1:h","irGlintrink512":"1:h","irSnow512":"5:h","irWal":"1:h","irWatercave1024":"1:h","irWatercrater1024":"1:h","irWaterfrost1024":"1:h","irWaterglacier1024":"1:h","irWaterlake1024":"1:h","irWaterrink1024":"1:h","jgTop1":"1:h:d","kayaSideF3":"1:h","kayaStand":"1:h","ld-lt-black":"1:h","ld-lt-brown":"1:h","ld-lt-oxblood":"1:h","ld-lt-tan":"1:h","ld-ludo-classic":"1:h","ld-ludo-cutout":"1:h:d","ld-ludo-marble":"1:h:d","ld-ludo-mondrian":"1:h","ld-pachisi-classic":"1:h","ld-rim":"1:h","ldPegA":"1:h","ldPegMap":"1:h:d","ldcTopbaize":"1:h","ldcTopnavy":"1:h","ldcTopoxblood":"1:h","ldcToptan":"1:h","ltabstract":"1:h","ltabstractN":"1:h","ltgiallo":"1:h","ltgialloN":"1:h","ltlux":"1:h:d","ltluxM":"2:h","ltluxN":"1:h","ltpompeii":"1:h","ltpompeiiM":"2:h","ltpompeiiN":"1:h","ltstone":"1:h:d","ltstoneN":"1:h","mcOrm1":"2:h","mcTop1":"2:h","monmFelt512":"1:h","monmMac1024":"1:h","monmMarble1024":"1:h","mrField":"2:h","mrWood":"1:h","pgMarble":"1:h","pgWalnut":"1:h","pizza2":"1:h","plaster":"1:h","ptcodex-bell":"1:h:d","ptcodex-bellN":"1:h","pthide-bell":"1:h:d","pthide-bellN":"1:h","ptpetate-bell":"1:h:d","ptpetate-bellN":"1:h:d","ptstone-bell":"1:h:d","ptstone-bellN":"1:h","rcfelt":"1:h","rcwood":"1:h","rv5":"28:h","rvf3":"1:h","sh":"1:h","shA":"1:h:d","shN":"2:h:d","shelf":"1:h","shogiTop5":"1:h","shogiTop5-grain":"1:h","shogiTop5-ink":"1:h","shogiTop5-sakura":"1:h","shogiTop5-yosegi":"1:h","shogiTopB":"1:h","shs":"1:h","snBump":"1:h","snTopfaience":"1:h","snTopnight":"1:h","snToppapyrus":"1:h","snToptut":"1:h","tatami":"1:h","tbl10-pano2-night":"1:h","tbl10-slats":"1:h","tbl11-room-night-b":"1:h","tbl11-room-night-c":"1:h","tbl11-room-night-l":"1:h","tbl11-room-night-r":"1:h","tbl11-rosewood":"1:h","tbl12-kake-kawa":"1:h","tbl12-kake-momiji":"1:h","tbl12-kake-ume":"1:h","tbl12-room2-night-b":"1:h","tbl12-room2-night-c":"1:h","tbl12-room2-night-l":"1:h","tbl12-room2-night-r":"1:h","tbl12-tatami7":"1:h","tbl12-zab-lux2":"1:h","tbl2-room-night-b":"1:h","tbl2-room-night-c":"1:h","tbl2-room-night-l":"1:h","tbl2-room-night-r":"1:h","tbl3-felt":"5:h","tbl3-room2-night-b":"1:h","tbl3-room2-night-c":"1:h","tbl3-room2-night-l":"1:h","tbl3-room2-night-r":"1:h","tbl3-walnut":"1:h","tbl4-house-night":"1:h","tbl4-marble":"1:h","tbl4-pano-night":"1:h","tbl5-black":"5:h","tbl5-leather":"1:h","tbl5-page-L":"1:h","tbl5-page-R":"1:h","tbl5-room-night-b":"1:h","tbl5-room-night-c":"1:h","tbl5-room-night-l":"1:h","tbl5-room-night-r":"1:h","tbl5-rug":"5:h:d","tbl6-karesansui":"6:h:d","tbl6-keyaki":"1:h","tbl6-pano2-night":"1:h","tbl6-shoji-night":"1:h","tbl7-plaid":"5:h","tbl7-room-night-b":"1:h","tbl7-room-night-c":"1:h","tbl7-room-night-l":"1:h","tbl7-room-night-r":"1:h","tbl7-slab":"1:h","tbl7-stones":"1:h","tbl9-lounge-night-b":"1:h","tbl9-lounge-night-c":"1:h","tbl9-lounge-night-l":"1:h","tbl9-lounge-night-r":"1:h","tbl9-nero":"1:h","ugDecal1":"1:h","ugDecal2":"1:h","ugTop":"1:h","ugTopN":"1:h","urSide":"1:h","urSideN":"1:h","urSideR":"2:h","urTop":"1:h:d","urTopN":"2:h:d","urTopR":"2:h:d","utTopmarble":"1:h","utTopparchment":"1:h","utTopslate":"1:h","utTopwashi":"1:h","vnMap":"1:h","vnOak":"1:h","vnWal":"1:h","vnbase":"1:h","vnchart":"1:h","vnfl-cafe":"1:h","vnfl-garden":"1:h","vnfl-hall":"1:h","vnfl-library":"1:h","vnfl-maps":"1:h:d","vnfl-office":"1:h","vnfl-shop":"1:h:d","vnfl-vault":"1:h","vnfl-workshop":"1:h","vnglobe":"1:h","wain":"1:h","xqLacquer2":"1:h:d","xqTop":"1:h","xql":"1:h","xqs":"1:h"}/*KTXTEX*/;
  const ktxFile = key => key.replace(/[^A-Za-z0-9_.-]/g, ch => '_' + ch.charCodeAt(0).toString(16));
  let ktxL = null;
  function ktxLoader() {
    if (ktxL) return ktxL;
    return (ktxL = new Promise(res => {
      if (/[?&]noktx\b/.test(location.search)) return res(null);
      let n = 0;
      const go = () => { try { const L = new (T().KTX2Loader)(); L.setTranscoderPath(new URL('vendor/basis/', TEX_HERE).href); L.setWorkerLimit(2); L.detectSupport(R); res(L); } catch (e) { res(null); } };
      const ready = () => { if (R) { if (T().KTX2Loader) return go(); const s = document.createElement('script'); s.src = new URL('vendor/ktx2.js?v=1', TEX_HERE).href; s.onload = go; s.onerror = () => res(null); document.head.appendChild(s); } else if (++n < 80) setTimeout(ready, 100); else res(null); };
      ready();
    }));
  }
  // (one request for a file asked twice at once — a board prepared and shown, a room built for the next view: the second asker waits for
  //  the first; the data is not kept after: a later ask reads the browser's cache)
  const ktxP = new Map();
  function ktx2(url) {
    let p = ktxP.get(url); if (p) return p;
    p = ktxLoader().then(L => L ? L.loadAsync(url).then(t => t, () => null) : null); ktxP.set(url, p); p.then(() => ktxP.delete(url));
    return p;
  }
  // a list's value ('v:k:h:d' / '1:h:d') has flag f: h — phones read the half copy (-h); d — PC reads the copy without the finest
  // level first (-d1, atlas/tools/ktx-d1.js)
  const ktxHas = (v, f) => String(v || '').split(':').slice(1).includes(f);
  // PC, steps (2026-12-11 ユーザー「PCの通信量を最適化」): a big picture's copy without its finest level (-d1: the very same pixels as
  // the levels below it, ~1/4 of the bytes) is read first; the whole picture only when the thing it is on is seen large enough to use
  // its finest level (ktxUpCheck: zoomed in, a big or high-density screen). ?nod1: the whole pictures at once, as before
  const NOD1 = /[?&]nod1\b/.test(location.search);
  function ktxLoad(t, url, d) {
    const d1 = d && !NOD1 && texScale() >= 1 ? url.replace(/\.ktx2(\?|$)/, '-d1.ktx2$1') : null;
    return ktx2(d1 || url).then(k => {
      if (!k) return d1 ? ktx2(url).then(k2 => { if (k2) ktxInto(t, k2); return k2; }) : null;
      const ts = ktxInto(t, k); if (d1) ktxUpAdd(ts, url, k);
      return k;
    });
  }
  const ktxUp = new Map(), ktxOf = new WeakMap(), WR = typeof WeakRef === 'function' ? x => new WeakRef(x) : x => ({ deref: () => x });
  let ktxUpN = 0;
  function ktxUpAdd(ts, url, k) {
    let e = ktxUp.get(url);
    if (!e) { const m0 = k.mipmaps[0]; ktxUp.set(url, e = { url, w: Math.max(m0.width, m0.height), ts: [], done: false }); }
    for (const x of ts) if (!ktxOf.has(x)) { ktxOf.set(x, e); e.ts.push(WR(x)); }
    ktxUpN++;
  }
  function ktxUpgrade(e) {
    if (e.done) return; e.done = true;
    ktx2(e.url).then(k => {
      ktxUp.delete(e.url); if (!k) return;
      for (const r of e.ts) { const x = r.deref(); if (x) { ktxOf.delete(x); ktxInto(x, k); } }
      kickSoon();
    });
  }
  // (from the drawing loop, at most every 0.3 s and only when the view or the screen changed): a thing on screen whose picture is a
  // -d1 copy and that spans more device pixels than the copy has texels (× 1.25: a slanted view samples a little finer, anisotropy)
  // → the whole one
  let upT = 0, upSig = '', upV = null;
  const UP_MAPS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap', 'bumpMap', 'clearcoatMap', 'clearcoatRoughnessMap', 'clearcoatNormalMap', 'sheenColorMap', 'specularIntensityMap', 'transmissionMap'];
  function ktxUpCheck(now, scene, cam, R) {
    if (!ktxUp.size || now - upT < 300 || !scene || !cam || !R) return; upT = now;
    const el = R.domElement, sig = cam.matrixWorld.elements.join() + '|' + cam.fov + '|' + el.width + 'x' + el.height + '|' + ktxUpN;
    if (sig === upSig) return; upSig = sig;
    const TT = T(); if (!upV) upV = { p: new TT.Vector3(), b: new TT.Box3() };
    const W = el.width, H = el.height;
    scene.traverseVisible(o => {
      if (!o.isMesh || !o.material) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material]; let hit = null;
      for (const m of ms) for (const k of UP_MAPS) { const t = m[k], e = t && ktxOf.get(t); if (e && !e.done) (hit || (hit = [])).push([e, t]); }
      if (!hit) return;
      let bx; if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); bx = o.boundingBox; }
      else { const g = o.geometry; if (!g || !g.attributes || !g.attributes.position) return; if (!g.boundingBox) g.computeBoundingBox(); bx = g.boundingBox; }
      if (!bx || bx.isEmpty()) return;
      // its box's corners on the screen (device pixels): the larger side of what they cover; a corner behind the camera → seen close
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, near = false;
      for (let c = 0; c < 8; c++) {
        const p = upV.p.set(c & 1 ? bx.max.x : bx.min.x, c & 2 ? bx.max.y : bx.min.y, c & 4 ? bx.max.z : bx.min.z).applyMatrix4(o.matrixWorld).project(cam);
        if (p.z > 1 || p.z < -1) { near = true; break; }
        x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
      }
      const px = near ? 1e9 : Math.max((x1 - x0) * W / 2, (y1 - y0) * H / 2);
      for (const [e, t] of hit) if (px * 1.25 * Math.max(1, t.repeat.x, t.repeat.y) > e.w) ktxUpgrade(e);
    });
  }

  // the compressed data put into a texture that is already in use (and into its clones taken before they came: __ktxWait)
  function ktxInto(t, k) {
    const TT = T(), mip = k.mipmaps.length > 1;
    // (PC: all the anisotropy the GPU gives, up to 16 — the boards are seen at a slant, and a compressed picture's fine lines (inlay,
    //  gilt) went jagged at 8: アルケルケ PR 5806. Phones keep the game's own)
    let an = 0; if (texScale() >= 1) try { an = Math.min(16, R.capabilities.getMaxAnisotropy()) || 0; } catch (e) {}
    const ts = [t].concat(t.__ktxWait || []);
    for (const x of ts) {
      x.source = k.source; x.mipmaps = k.mipmaps; x.format = k.format; x.type = k.type; x.isCompressedTexture = true; x.generateMipmaps = false; x.flipY = false;
      if (an > x.anisotropy) x.anisotropy = an;
      if (!mip && x.minFilter !== TT.NearestFilter) x.minFilter = TT.LinearFilter;
      x.__ktx = true; x.needsUpdate = true;
    }
    t.__ktxWait = null;
    return ts;
  }
  // (2026-12-11 ユーザー「全てのゲームで同様の対応を」) picture files read with THREE.TextureLoader — the games' own boards, sides and
  // pieces (images/atlas/<game>3d/, <game>/img/ …): the GPU-compressed copy beside the picture (<name>.ktx2, atlas/tools/img-ktx2.js)
  // is read instead when KTX_IMG lists it for the very version asked (?v=…: a picture changed and its version raised → the WebP, as
  // before, till it is compressed again). Phones (texScale < 1) read the 1024 copy (<name>-h.ktx2, ':h') of a picture over 1024 that
  // has no phone copy of its own (2026-12-11「スマホは全部1024」). load() returns the texture at once, as before; its data become the
  // compressed ones when they come (onLoad then), or the picture is read when they will not load (no WebGL, an old browser, ?noktx).
  // KTX_IMG: path from the site's root without '.webp' → 'v:k' (v: the picture's version, k: the compressed copy's) + ':h'
  const KTX_IMG = /*KTXIMG*/{"atlas/img/tex/crokinole-classic":"1:1:h:d","atlas/img/tex/crokinole-classic-1k":"1:1:h","atlas/img/tex/crokinole-marq":"1:1:h:d","atlas/img/tex/crokinole-marq-1k":"1:1:h","atlas/img/tex/crokinole-mcm":"1:1:h:d","atlas/img/tex/crokinole-mcm-1k":"1:1:h","atlas/img/tex/crokinole-modern":"1:1:h:d","atlas/img/tex/crokinole-modern-1k":"1:1:h","atlas/img/tex/crokinole-neon":"1:1:h:d","atlas/img/tex/crokinole-neon-1k":"1:1:h","atlas/img/tex/crokinole-winter":"1:1:h:d","atlas/img/tex/crokinole-winter-1k":"1:1:h","board/agon/img/3d-boulle-c":"8:3:h:d","board/agon/img/3d-boulle-n":"8:2:h","board/agon/img/3d-boulle-r":"8:4:h:d","board/agon/img/3d-folk-c":"8:3:h:d","board/agon/img/3d-folk-n":"8:2:h","board/agon/img/3d-folk-r":"8:3:h:d","board/agon/img/3d-guilloche-c":"8:3:h:d","board/agon/img/3d-guilloche-n":"8:2:h","board/agon/img/3d-guilloche-r":"8:3:h:d","board/agon/img/3d-pietra-c":"8:4:h:d","board/agon/img/3d-pietra-n":"8:2:h","board/agon/img/3d-pietra-r":"8:3:h:d","board/agon/img/3d-slate-c":"8:2:h:d","board/agon/img/3d-slate-n":"8:2:h","board/agon/img/3d-slate-r":"8:3:h:d","board/agon/img/3d-victorian-c":"8:2:h","board/agon/img/3d-victorian-n":"8:2:h","board/agon/img/3d-victorian-r":"8:3:h:d","board/agon/img/3p-boulle-1-g-c":"10:3:h","board/agon/img/3p-boulle-1-g-n":"10:3:h","board/agon/img/3p-boulle-1-g-r":"10:4:h","board/agon/img/3p-boulle-1-q-c":"10:3:h","board/agon/img/3p-boulle-1-q-n":"10:3:h","board/agon/img/3p-boulle-1-q-r":"10:4:h","board/agon/img/3p-boulle-2-g-c":"10:3:h","board/agon/img/3p-boulle-2-g-n":"10:3:h","board/agon/img/3p-boulle-2-g-r":"10:4:h","board/agon/img/3p-boulle-2-q-c":"10:3:h","board/agon/img/3p-boulle-2-q-n":"10:3:h","board/agon/img/3p-boulle-2-q-r":"10:4:h","board/agon/img/3p-enamel-1-g-c":"10:3:h","board/agon/img/3p-enamel-1-g-n":"10:3:h","board/agon/img/3p-enamel-1-g-r":"10:4:h","board/agon/img/3p-enamel-1-q-c":"10:3:h","board/agon/img/3p-enamel-1-q-n":"10:3:h","board/agon/img/3p-enamel-1-q-r":"10:4:h","board/agon/img/3p-enamel-2-g-c":"10:4:h","board/agon/img/3p-enamel-2-g-n":"10:3:h","board/agon/img/3p-enamel-2-g-r":"10:4:h","board/agon/img/3p-enamel-2-q-c":"10:4:h","board/agon/img/3p-enamel-2-q-n":"10:3:h","board/agon/img/3p-enamel-2-q-r":"10:4:h","board/agon/img/3p-onyx-1-g-c":"10:3:h","board/agon/img/3p-onyx-1-g-n":"10:3:h","board/agon/img/3p-onyx-1-g-r":"10:4:h","board/agon/img/3p-onyx-1-q-c":"10:3:h","board/agon/img/3p-onyx-1-q-n":"10:3:h","board/agon/img/3p-onyx-1-q-r":"10:4:h","board/agon/img/3p-onyx-2-g-c":"10:3:h","board/agon/img/3p-onyx-2-g-n":"10:3:h","board/agon/img/3p-onyx-2-g-r":"10:4:h","board/agon/img/3p-onyx-2-q-c":"10:3:h","board/agon/img/3p-onyx-2-q-n":"10:3:h","board/agon/img/3p-onyx-2-q-r":"10:4:h","board/agon/img/3p-steel-1-g-c":"10:3:h","board/agon/img/3p-steel-1-g-n":"10:3:h","board/agon/img/3p-steel-1-g-r":"10:4:h","board/agon/img/3p-steel-1-q-c":"10:3:h","board/agon/img/3p-steel-1-q-n":"10:3:h","board/agon/img/3p-steel-1-q-r":"10:4:h","board/agon/img/3p-steel-2-g-c":"10:3:h","board/agon/img/3p-steel-2-g-n":"10:3:h","board/agon/img/3p-steel-2-g-r":"10:4:h","board/agon/img/3p-steel-2-q-c":"10:3:h","board/agon/img/3p-steel-2-q-n":"10:3:h","board/agon/img/3p-steel-2-q-r":"10:4:h","board/amazons/img/fr-camp":":2:h","board/amazons/img/fr-minimal":":2:h","board/amazons/img/fr-navy":":2:h","board/amazons/img/fr-ruins":":2:h","board/amazons/img/fr-temple":":2:h","board/amazons/img/fr-vase":":2:h","board/breakthrough/img/fr-leather":":3:h","board/breakthrough/img/fr-marble":":3:h","board/breakthrough/img/fr-slate":":3:h","board/breakthrough/img/fr-walnut":":3:h","board/icereversi/img/ice3d-cave-deep":"3:2:h","board/icereversi/img/ice3d-cave-rb":"3:3:h:d","board/icereversi/img/ice3d-crater-deep":"1:2:h","board/icereversi/img/ice3d-crater-rb":"1:3:h:d","board/icereversi/img/ice3d-frost-rb":"4:3:h:d","board/icereversi/img/ice3d-glacier-rb":"6:3:h","board/icereversi/img/ice3d-lake-deep":"6:2:h","board/icereversi/img/ice3d-lake-rb":"6:3:h:d","board/icereversi/img/ice3d-rink-rb":"1:3:h:d","board/uttt/img/bg-brush-o-0":"1:3:h","board/uttt/img/bg-brush-o-1":"1:3:h","board/uttt/img/bg-brush-o-2":"1:3:h","board/uttt/img/bg-brush-x-0":"1:3:h","board/uttt/img/bg-brush-x-1":"1:3:h","board/uttt/img/bg-brush-x-2":"1:3:h","board/uttt/img/bg-chalk-o-0":"1:3:h","board/uttt/img/bg-chalk-o-1":"1:3:h","board/uttt/img/bg-chalk-o-2":"1:3:h","board/uttt/img/bg-chalk-x-0":"1:3:h","board/uttt/img/bg-chalk-x-1":"1:3:h","board/uttt/img/bg-chalk-x-2":"1:3:h","board/uttt/img/bg-ink-o-0":"1:3:h","board/uttt/img/bg-ink-o-1":"1:3:h","board/uttt/img/bg-ink-o-2":"1:3:h","board/uttt/img/bg-ink-x-0":"1:3:h","board/uttt/img/bg-ink-x-1":"1:3:h","board/uttt/img/bg-ink-x-2":"1:3:h","board/uttt/img/bg-token-o-0":"1:3:h","board/uttt/img/bg-token-o-1":"1:3:h","board/uttt/img/bg-token-o-2":"1:3:h","board/uttt/img/bg-token-x-0":"1:3:h","board/uttt/img/bg-token-x-1":"1:3:h","board/uttt/img/bg-token-x-2":"1:3:h","images/atlas/c43d/floor-diner":"1:1","images/atlas/c43d/floor-diner-h":"1:2","images/atlas/c43d/floor-diner-m":"1:2:d","images/atlas/c43d/floor-diner-m-h":"1:2","images/atlas/c43d/floor-ice":"1:1","images/atlas/c43d/floor-ice-h":"1:2","images/atlas/c43d/floor-ice-m":"1:2:d","images/atlas/c43d/floor-ice-m-h":"1:2","images/atlas/c43d/floor-pueblo":"1:1","images/atlas/c43d/floor-pueblo-h":"1:2","images/atlas/c43d/floor-pueblo-m":"1:2:d","images/atlas/c43d/floor-pueblo-m-h":"1:2","images/atlas/c43d/floor-steam":"1:1","images/atlas/c43d/floor-steam-h":"1:2","images/atlas/c43d/floor-steam-m":"1:2:d","images/atlas/c43d/floor-steam-m-h":"1:2","images/atlas/c43d/floor-tansu":"1:1","images/atlas/c43d/floor-tansu-h":"1:2","images/atlas/c43d/floor-tansu-m":"1:2:d","images/atlas/c43d/floor-tansu-m-h":"1:2","images/atlas/c43d/spine-diner":"1:1","images/atlas/c43d/spine-diner-h":"1:2","images/atlas/c43d/spine-diner-m":"1:2","images/atlas/c43d/spine-diner-m-h":"1:2","images/atlas/c43d/spine-ice":"1:1","images/atlas/c43d/spine-ice-h":"1:2","images/atlas/c43d/spine-ice-m":"1:2","images/atlas/c43d/spine-ice-m-h":"1:2","images/atlas/c43d/spine-pueblo":"1:1","images/atlas/c43d/spine-pueblo-h":"1:2","images/atlas/c43d/spine-pueblo-m":"1:2","images/atlas/c43d/spine-pueblo-m-h":"1:2","images/atlas/c43d/spine-steam":"1:1","images/atlas/c43d/spine-steam-h":"1:2","images/atlas/c43d/spine-steam-m":"1:2:d","images/atlas/c43d/spine-steam-m-h":"1:2","images/atlas/c43d/spine-tansu":"1:1","images/atlas/c43d/spine-tansu-h":"1:2","images/atlas/c43d/spine-tansu-m":"1:2","images/atlas/c43d/spine-tansu-m-h":"1:2","images/atlas/c43d/tray-diner":"1:1","images/atlas/c43d/tray-diner-h":"1:2","images/atlas/c43d/tray-diner-m":"1:2:d","images/atlas/c43d/tray-diner-m-h":"1:2","images/atlas/c43d/tray-ice":"1:1","images/atlas/c43d/tray-ice-h":"1:2","images/atlas/c43d/tray-ice-m":"1:2:d","images/atlas/c43d/tray-ice-m-h":"1:2","images/atlas/c43d/tray-pueblo":"1:1","images/atlas/c43d/tray-pueblo-h":"1:2","images/atlas/c43d/tray-pueblo-m":"1:2:d","images/atlas/c43d/tray-pueblo-m-h":"1:2","images/atlas/c43d/tray-steam":"1:1","images/atlas/c43d/tray-steam-h":"1:2","images/atlas/c43d/tray-steam-m":"1:2:d","images/atlas/c43d/tray-steam-m-h":"1:2","images/atlas/c43d/tray-tansu":"1:1","images/atlas/c43d/tray-tansu-h":"1:2","images/atlas/c43d/tray-tansu-m":"1:2:d","images/atlas/c43d/tray-tansu-m-h":"1:2","images/atlas/chess3d/side-brass":"6:1","images/atlas/chess3d/side-brass-h":"6:2","images/atlas/chess3d/side-brass-m":"6:2","images/atlas/chess3d/side-brass-m-h":"6:4","images/atlas/chess3d/side-ceramic":"6:1","images/atlas/chess3d/side-ceramic-e":"6:1","images/atlas/chess3d/side-ceramic-e-h":"6:2","images/atlas/chess3d/side-ceramic-h":"6:2","images/atlas/chess3d/side-ceramic-m":"6:2","images/atlas/chess3d/side-ceramic-m-h":"6:2","images/atlas/chess3d/side-jewel":"6:1","images/atlas/chess3d/side-jewel-h":"6:4","images/atlas/chess3d/side-jewel-m":"6:2","images/atlas/chess3d/side-jewel-m-h":"6:5","images/atlas/chess3d/side-neon":"6:1","images/atlas/chess3d/side-neon-h":"6:4","images/atlas/chess3d/side-neon-m":"6:2","images/atlas/chess3d/side-neon-m-h":"6:2","images/atlas/chess3d/top-brass":"6:2:d","images/atlas/chess3d/top-brass-h":"6:4","images/atlas/chess3d/top-brass-m":"6:2:d","images/atlas/chess3d/top-brass-m-h":"6:4","images/atlas/chess3d/top-ceramic":"6:1:d","images/atlas/chess3d/top-ceramic-e":"6:1","images/atlas/chess3d/top-ceramic-e-h":"6:2","images/atlas/chess3d/top-ceramic-h":"6:2","images/atlas/chess3d/top-ceramic-m":"6:2:d","images/atlas/chess3d/top-ceramic-m-h":"6:2","images/atlas/chess3d/top-jewel":"6:1:d","images/atlas/chess3d/top-jewel-h":"6:2","images/atlas/chess3d/top-jewel-m":"6:2:d","images/atlas/chess3d/top-jewel-m-h":"6:5","images/atlas/chess3d/top-neon":"6:1","images/atlas/chess3d/top-neon-h":"6:2","images/atlas/chess3d/top-neon-m":"6:2","images/atlas/chess3d/top-neon-m-h":"6:2","images/atlas/goban3d/leg-karakusa":"9:2","images/atlas/goban3d/leg-karakusa-m":"9:2","images/atlas/goban3d/side-blue-0":"9:2","images/atlas/goban3d/side-blue-0-h":"9:4","images/atlas/goban3d/side-blue-0-m":"9:2","images/atlas/goban3d/side-blue-0-m-h":"9:2","images/atlas/goban3d/side-blue-1":"9:1","images/atlas/goban3d/side-blue-1-h":"9:4","images/atlas/goban3d/side-blue-1-m":"9:2","images/atlas/goban3d/side-blue-1-m-h":"9:2","images/atlas/goban3d/side-blue-2":"9:1","images/atlas/goban3d/side-blue-2-h":"9:4","images/atlas/goban3d/side-blue-2-m":"9:2","images/atlas/goban3d/side-blue-2-m-h":"9:2","images/atlas/goban3d/side-blue-3":"9:1","images/atlas/goban3d/side-blue-3-h":"9:4","images/atlas/goban3d/side-blue-3-m":"9:2","images/atlas/goban3d/side-blue-3-m-h":"9:2","images/atlas/goban3d/side-cosmos":"9:1","images/atlas/goban3d/side-cosmos-m":"9:2","images/atlas/goban3d/side-denim":"9:1","images/atlas/goban3d/side-denim-m":"9:2","images/atlas/goban3d/side-gingham":"9:1","images/atlas/goban3d/side-gingham-m":"9:2","images/atlas/goban3d/side-karakusa-0":"9:2","images/atlas/goban3d/side-karakusa-0-h":"9:4","images/atlas/goban3d/side-karakusa-0-m":"9:2","images/atlas/goban3d/side-karakusa-0-m-h":"9:4","images/atlas/goban3d/side-karakusa-1":"9:2","images/atlas/goban3d/side-karakusa-1-h":"9:4","images/atlas/goban3d/side-karakusa-1-m":"9:2","images/atlas/goban3d/side-karakusa-1-m-h":"9:4","images/atlas/goban3d/side-karakusa-2":"9:2","images/atlas/goban3d/side-karakusa-2-h":"9:4","images/atlas/goban3d/side-karakusa-2-m":"9:2","images/atlas/goban3d/side-karakusa-2-m-h":"9:4","images/atlas/goban3d/side-karakusa-3":"9:2","images/atlas/goban3d/side-karakusa-3-h":"9:4","images/atlas/goban3d/side-karakusa-3-m":"9:2","images/atlas/goban3d/side-karakusa-3-m-h":"9:4","images/atlas/goban3d/side-slate":"9:1","images/atlas/goban3d/side-slate-m":"9:2","images/atlas/goban3d/side-tile":"9:2","images/atlas/goban3d/side-tile-m":"9:2","images/atlas/goban3d/side-zen-0":"9:1","images/atlas/goban3d/side-zen-0-h":"9:2","images/atlas/goban3d/side-zen-0-m":"9:2","images/atlas/goban3d/side-zen-0-m-h":"9:2","images/atlas/goban3d/side-zen-1":"9:1","images/atlas/goban3d/side-zen-1-h":"9:2","images/atlas/goban3d/side-zen-1-m":"9:2","images/atlas/goban3d/side-zen-1-m-h":"9:2","images/atlas/goban3d/side-zen-2":"9:1","images/atlas/goban3d/side-zen-2-h":"9:2","images/atlas/goban3d/side-zen-2-m":"9:2","images/atlas/goban3d/side-zen-2-m-h":"9:2","images/atlas/goban3d/side-zen-3":"9:1","images/atlas/goban3d/side-zen-3-h":"9:2","images/atlas/goban3d/side-zen-3-m":"9:2","images/atlas/goban3d/side-zen-3-m-h":"9:2","images/atlas/goban3d/surf-blue-m":"9:2:d","images/atlas/goban3d/surf-blue-m-h":"9:2","images/atlas/goban3d/surf-cosmos-m":"9:2","images/atlas/goban3d/surf-cosmos-m-h":"9:2","images/atlas/goban3d/surf-denim-m":"9:2:d","images/atlas/goban3d/surf-denim-m-h":"9:2","images/atlas/goban3d/surf-gingham-m":"9:2:d","images/atlas/goban3d/surf-gingham-m-h":"9:2","images/atlas/goban3d/surf-karakusa-m":"9:2:d","images/atlas/goban3d/surf-karakusa-m-h":"9:2","images/atlas/goban3d/surf-slate-m":"9:2","images/atlas/goban3d/surf-slate-m-h":"9:2","images/atlas/goban3d/surf-tile-m":"9:2:d","images/atlas/goban3d/surf-tile-m-h":"9:5","images/atlas/goban3d/surf-zen-m":"9:2:d","images/atlas/goban3d/surf-zen-m-h":"9:2","images/atlas/hex3d/frame-basalt":"1:1","images/atlas/hex3d/frame-basalt-h":"1:2","images/atlas/hex3d/frame-basalt-m":"1:2:d","images/atlas/hex3d/frame-basalt-m-h":"1:2","images/atlas/hex3d/frame-circuit":"1:1","images/atlas/hex3d/frame-circuit-h":"1:2","images/atlas/hex3d/frame-circuit-m":"1:2:d","images/atlas/hex3d/frame-circuit-m-h":"1:4","images/atlas/hex3d/frame-glass":"1:1","images/atlas/hex3d/frame-glass-h":"1:2","images/atlas/hex3d/frame-glass-m":"1:2:d","images/atlas/hex3d/frame-glass-m-h":"1:2","images/atlas/hex3d/frame-honey":"1:1","images/atlas/hex3d/frame-honey-h":"1:2","images/atlas/hex3d/frame-honey-m":"1:2:d","images/atlas/hex3d/frame-honey-m-h":"1:2","images/atlas/hex3d/frame-teak":"1:1","images/atlas/hex3d/frame-teak-h":"1:2","images/atlas/hex3d/frame-teak-m":"1:2:d","images/atlas/hex3d/frame-teak-m-h":"1:2","images/atlas/hex3d/tile-basalt":"1:1","images/atlas/hex3d/tile-basalt-h":"1:2","images/atlas/hex3d/tile-basalt-m":"1:2:d","images/atlas/hex3d/tile-basalt-m-h":"1:2","images/atlas/hex3d/tile-circuit":"1:1","images/atlas/hex3d/tile-circuit-h":"1:2","images/atlas/hex3d/tile-circuit-m":"1:2:d","images/atlas/hex3d/tile-circuit-m-h":"1:2","images/atlas/hex3d/tile-glass":"1:1","images/atlas/hex3d/tile-glass-h":"1:2","images/atlas/hex3d/tile-glass-m":"1:2","images/atlas/hex3d/tile-glass-m-h":"1:2","images/atlas/hex3d/tile-honey":"1:1","images/atlas/hex3d/tile-honey-h":"1:2","images/atlas/hex3d/tile-honey-m":"1:2:d","images/atlas/hex3d/tile-honey-m-h":"1:2","images/atlas/hex3d/tile-teak":"1:1","images/atlas/hex3d/tile-teak-h":"1:2","images/atlas/hex3d/tile-teak-m":"1:2:d","images/atlas/hex3d/tile-teak-m-h":"1:2","images/atlas/janggi3d/pc-bone":"3:3","images/atlas/janggi3d/pc-bone-h":"3:3","images/atlas/janggi3d/pc-bone-m":"3:3","images/atlas/janggi3d/pc-bone-m-h":"3:3","images/atlas/janggi3d/pc-boxwood":"3:3","images/atlas/janggi3d/pc-boxwood-h":"3:3","images/atlas/janggi3d/pc-boxwood-m":"3:3","images/atlas/janggi3d/pc-boxwood-m-h":"3:3","images/atlas/janggi3d/pc-celadon":"3:3","images/atlas/janggi3d/pc-celadon-h":"3:3","images/atlas/janggi3d/pc-celadon-m":"3:3","images/atlas/janggi3d/pc-celadon-m-h":"3:3","images/atlas/janggi3d/pc-horn":"3:3","images/atlas/janggi3d/pc-horn-h":"3:3","images/atlas/janggi3d/pc-horn-m":"3:3","images/atlas/janggi3d/pc-horn-m-h":"3:3","images/atlas/janggi3d/pc-iron":"3:3","images/atlas/janggi3d/pc-iron-h":"3:3","images/atlas/janggi3d/pc-iron-m":"3:3","images/atlas/janggi3d/pc-iron-m-h":"3:3","images/atlas/janggi3d/pc-jujube":"3:3","images/atlas/janggi3d/pc-jujube-h":"3:3","images/atlas/janggi3d/pc-jujube-m":"3:3","images/atlas/janggi3d/pc-jujube-m-h":"3:3","images/atlas/janggi3d/pcs-bone":"2:1","images/atlas/janggi3d/pcs-bone-h":"2:1","images/atlas/janggi3d/pcs-bone-m":"2:1","images/atlas/janggi3d/pcs-bone-m-h":"2:1","images/atlas/janggi3d/pcs-boxwood":"2:1","images/atlas/janggi3d/pcs-boxwood-h":"2:1","images/atlas/janggi3d/pcs-boxwood-m":"2:1","images/atlas/janggi3d/pcs-boxwood-m-h":"2:1","images/atlas/janggi3d/pcs-celadon":"2:1","images/atlas/janggi3d/pcs-celadon-h":"2:1","images/atlas/janggi3d/pcs-celadon-m":"2:1","images/atlas/janggi3d/pcs-celadon-m-h":"2:1","images/atlas/janggi3d/pcs-horn":"2:1","images/atlas/janggi3d/pcs-horn-h":"2:1","images/atlas/janggi3d/pcs-horn-m":"2:1","images/atlas/janggi3d/pcs-horn-m-h":"2:1","images/atlas/janggi3d/pcs-iron":"2:1","images/atlas/janggi3d/pcs-iron-h":"2:1","images/atlas/janggi3d/pcs-iron-m":"2:1","images/atlas/janggi3d/pcs-iron-m-h":"2:1","images/atlas/janggi3d/pcs-jujube":"2:1","images/atlas/janggi3d/pcs-jujube-h":"2:1","images/atlas/janggi3d/pcs-jujube-m":"2:1","images/atlas/janggi3d/pcs-jujube-m-h":"2:1","images/atlas/janggi3d/side-ginkgo":"2:1","images/atlas/janggi3d/side-ginkgo-h":"2:1","images/atlas/janggi3d/side-ginkgo-m":"2:1","images/atlas/janggi3d/side-ginkgo-m-h":"2:1","images/atlas/janggi3d/side-hwagak":"2:1","images/atlas/janggi3d/side-hwagak-h":"2:1","images/atlas/janggi3d/side-hwagak-m":"2:1","images/atlas/janggi3d/side-hwagak-m-h":"2:1","images/atlas/janggi3d/side-jogakbo":"2:1","images/atlas/janggi3d/side-jogakbo-h":"2:1","images/atlas/janggi3d/side-jogakbo-m":"2:1","images/atlas/janggi3d/side-jogakbo-m-h":"2:1","images/atlas/janggi3d/side-nakdong":"2:1","images/atlas/janggi3d/side-nakdong-h":"2:1","images/atlas/janggi3d/side-nakdong-m":"2:1","images/atlas/janggi3d/side-nakdong-m-h":"2:1","images/atlas/janggi3d/side-oseok":"2:1","images/atlas/janggi3d/side-oseok-h":"2:1","images/atlas/janggi3d/side-oseok-m":"2:1","images/atlas/janggi3d/side-oseok-m-h":"2:1","images/atlas/janggi3d/side-seorap":"2:1","images/atlas/janggi3d/side-seorap-h":"2:1","images/atlas/janggi3d/side-seorap-m":"2:1","images/atlas/janggi3d/side-seorap-m-h":"2:1","images/atlas/janggi3d/top-ginkgo":"2:1:d","images/atlas/janggi3d/top-ginkgo-h":"2:1","images/atlas/janggi3d/top-ginkgo-m":"2:1:d","images/atlas/janggi3d/top-ginkgo-m-h":"2:1","images/atlas/janggi3d/top-hwagak":"2:1:d","images/atlas/janggi3d/top-hwagak-h":"2:1","images/atlas/janggi3d/top-hwagak-m":"2:1:d","images/atlas/janggi3d/top-hwagak-m-h":"2:1","images/atlas/janggi3d/top-jogakbo":"2:1:d","images/atlas/janggi3d/top-jogakbo-h":"2:1","images/atlas/janggi3d/top-jogakbo-m":"2:1:d","images/atlas/janggi3d/top-jogakbo-m-h":"2:1","images/atlas/janggi3d/top-nakdong":"2:1:d","images/atlas/janggi3d/top-nakdong-h":"2:1","images/atlas/janggi3d/top-nakdong-m":"2:1:d","images/atlas/janggi3d/top-nakdong-m-h":"2:1","images/atlas/janggi3d/top-oseok":"2:1:d","images/atlas/janggi3d/top-oseok-h":"2:1","images/atlas/janggi3d/top-oseok-m":"2:1:d","images/atlas/janggi3d/top-oseok-m-h":"2:1","images/atlas/janggi3d/top-seorap":"2:1:d","images/atlas/janggi3d/top-seorap-h":"2:1","images/atlas/janggi3d/top-seorap-m":"2:1:d","images/atlas/janggi3d/top-seorap-m-h":"2:1","images/atlas/janggi3d/wood-ginkgo":"2:1","images/atlas/janggi3d/wood-ginkgo-h":"2:1","images/atlas/janggi3d/wood-ginkgo-m":"2:1","images/atlas/janggi3d/wood-ginkgo-m-h":"2:1","images/atlas/janggi3d/wood-walnut":"2:1","images/atlas/janggi3d/wood-walnut-h":"2:1","images/atlas/janggi3d/wood-walnut-m":"2:1","images/atlas/janggi3d/wood-walnut-m-h":"2:1","images/atlas/mancala3d/top-baobab":"1:1","images/atlas/mancala3d/top-baobab-h":"1:2","images/atlas/mancala3d/top-baobab-m":"1:2","images/atlas/mancala3d/top-baobab-m-h":"1:2","images/atlas/mancala3d/top-celadon":"1:1","images/atlas/mancala3d/top-celadon-h":"1:2","images/atlas/mancala3d/top-celadon-m":"1:2","images/atlas/mancala3d/top-celadon-m-h":"1:2","images/atlas/mancala3d/top-concrete":"1:1","images/atlas/mancala3d/top-concrete-h":"1:2","images/atlas/mancala3d/top-concrete-m":"1:2","images/atlas/mancala3d/top-concrete-m-h":"1:2","images/atlas/mancala3d/top-copper":"1:1","images/atlas/mancala3d/top-copper-h":"1:2","images/atlas/mancala3d/top-copper-m":"1:2","images/atlas/mancala3d/top-copper-m-h":"1:2","images/atlas/mancala3d/top-sand":"1:1","images/atlas/mancala3d/top-sand-h":"1:2","images/atlas/mancala3d/top-sand-m":"1:2","images/atlas/mancala3d/top-sand-m-h":"1:2","images/atlas/morris3d/field-bauhaus":"1:1","images/atlas/morris3d/field-bauhaus-h":"1:2","images/atlas/morris3d/field-bauhaus-m":"1:2","images/atlas/morris3d/field-bauhaus-m-h":"1:2","images/atlas/morris3d/field-cloister":"1:1","images/atlas/morris3d/field-cloister-h":"1:2","images/atlas/morris3d/field-cloister-m":"1:2","images/atlas/morris3d/field-cloister-m-h":"1:2","images/atlas/morris3d/field-garden":"1:1","images/atlas/morris3d/field-garden-h":"1:2","images/atlas/morris3d/field-garden-m":"1:2:d","images/atlas/morris3d/field-garden-m-h":"1:2","images/atlas/morris3d/field-roman":"1:1","images/atlas/morris3d/field-roman-h":"1:2","images/atlas/morris3d/field-roman-m":"1:2","images/atlas/morris3d/field-roman-m-h":"1:2","images/atlas/morris3d/field-viking":"1:1","images/atlas/morris3d/field-viking-h":"1:2","images/atlas/morris3d/field-viking-m":"1:2:d","images/atlas/morris3d/field-viking-m-h":"1:2","images/atlas/morris3d/frame-bauhaus":"1:1","images/atlas/morris3d/frame-bauhaus-h":"1:2","images/atlas/morris3d/frame-bauhaus-m":"1:2","images/atlas/morris3d/frame-bauhaus-m-h":"1:2","images/atlas/morris3d/frame-cloister":"1:1","images/atlas/morris3d/frame-cloister-h":"1:2","images/atlas/morris3d/frame-cloister-m":"1:2:d","images/atlas/morris3d/frame-cloister-m-h":"1:2","images/atlas/morris3d/frame-garden":"1:1","images/atlas/morris3d/frame-garden-h":"1:2","images/atlas/morris3d/frame-garden-m":"1:2","images/atlas/morris3d/frame-garden-m-h":"1:2","images/atlas/morris3d/frame-roman":"1:1","images/atlas/morris3d/frame-roman-h":"1:2","images/atlas/morris3d/frame-roman-m":"1:2","images/atlas/morris3d/frame-roman-m-h":"1:2","images/atlas/morris3d/frame-viking":"1:1","images/atlas/morris3d/frame-viking-h":"1:2","images/atlas/morris3d/frame-viking-m":"1:2:d","images/atlas/morris3d/frame-viking-m-h":"1:2","images/atlas/reversi3d/field-chocolate":"1:1","images/atlas/reversi3d/field-chocolate-h":"1:2","images/atlas/reversi3d/field-chocolate-m":"1:2:d","images/atlas/reversi3d/field-chocolate-m-h":"1:2","images/atlas/reversi3d/field-ink":"1:1","images/atlas/reversi3d/field-ink-h":"1:2","images/atlas/reversi3d/field-ink-m":"1:2:d","images/atlas/reversi3d/field-ink-m-h":"1:2","images/atlas/reversi3d/field-moon":"1:1","images/atlas/reversi3d/field-moon-h":"1:2","images/atlas/reversi3d/field-moon-m":"1:2","images/atlas/reversi3d/field-moon-m-h":"1:2","images/atlas/reversi3d/field-pixel":"1:1","images/atlas/reversi3d/field-pixel-h":"1:2","images/atlas/reversi3d/field-pixel-m":"1:2","images/atlas/reversi3d/field-pixel-m-h":"1:2","images/atlas/reversi3d/field-toy":"1:1","images/atlas/reversi3d/field-toy-h":"1:2","images/atlas/reversi3d/field-toy-m":"1:2","images/atlas/reversi3d/field-toy-m-h":"1:2","images/atlas/reversi3d/frame-chocolate":"1:1","images/atlas/reversi3d/frame-chocolate-h":"1:2","images/atlas/reversi3d/frame-chocolate-m":"1:2:d","images/atlas/reversi3d/frame-chocolate-m-h":"1:2","images/atlas/reversi3d/frame-ink":"1:1","images/atlas/reversi3d/frame-ink-h":"1:2","images/atlas/reversi3d/frame-ink-m":"1:2","images/atlas/reversi3d/frame-ink-m-h":"1:2","images/atlas/reversi3d/frame-moon":"1:1","images/atlas/reversi3d/frame-moon-h":"1:2","images/atlas/reversi3d/frame-moon-m":"1:2","images/atlas/reversi3d/frame-moon-m-h":"1:2","images/atlas/reversi3d/frame-pixel":"1:1","images/atlas/reversi3d/frame-pixel-h":"1:2","images/atlas/reversi3d/frame-pixel-m":"1:2","images/atlas/reversi3d/frame-pixel-m-h":"1:2","images/atlas/reversi3d/frame-toy":"1:1","images/atlas/reversi3d/frame-toy-h":"1:2","images/atlas/reversi3d/frame-toy-m":"1:2","images/atlas/reversi3d/frame-toy-m-h":"1:2","images/atlas/shogi3d/end-grain":"19:1","images/atlas/shogi3d/end-grain-h":"19:3","images/atlas/shogi3d/end-ink":"19:1","images/atlas/shogi3d/end-ink-h":"19:3","images/atlas/shogi3d/end-makie":"19:2:d","images/atlas/shogi3d/end-makie-h":"19:4","images/atlas/shogi3d/end-makie-m":"19:2:d","images/atlas/shogi3d/end-makie-m-h":"19:2","images/atlas/shogi3d/end-sakura":"19:2:d","images/atlas/shogi3d/end-sakura-h":"19:4","images/atlas/shogi3d/end-sakura-m":"19:2:d","images/atlas/shogi3d/end-sakura-m-h":"19:2","images/atlas/shogi3d/end-yosegi":"19:1","images/atlas/shogi3d/end-yosegi-h":"19:3","images/atlas/shogi3d/go-lacquer-0":"1:2","images/atlas/shogi3d/go-lacquer-0-h":"1:4","images/atlas/shogi3d/go-lacquer-0-m":"1:2","images/atlas/shogi3d/go-lacquer-0-m-h":"1:2","images/atlas/shogi3d/go-lacquer-1":"1:2","images/atlas/shogi3d/go-lacquer-1-h":"1:4","images/atlas/shogi3d/go-lacquer-1-m":"1:2","images/atlas/shogi3d/go-lacquer-1-m-h":"1:2","images/atlas/shogi3d/go-lacquer-2":"1:2","images/atlas/shogi3d/go-lacquer-2-h":"1:4","images/atlas/shogi3d/go-lacquer-2-m":"1:2","images/atlas/shogi3d/go-lacquer-2-m-h":"1:2","images/atlas/shogi3d/go-lacquer-3":"1:2","images/atlas/shogi3d/go-lacquer-3-h":"1:4","images/atlas/shogi3d/go-lacquer-3-m":"1:2","images/atlas/shogi3d/go-lacquer-3-m-h":"1:2","images/atlas/shogi3d/leg-makie":"19:1","images/atlas/shogi3d/side-grain":"19:1","images/atlas/shogi3d/side-grain-h":"19:3","images/atlas/shogi3d/side-ink":"19:1","images/atlas/shogi3d/side-ink-h":"19:3","images/atlas/shogi3d/side-makie":"19:2:d","images/atlas/shogi3d/side-makie-h":"19:4","images/atlas/shogi3d/side-makie-m":"19:2:d","images/atlas/shogi3d/side-makie-m-h":"19:2","images/atlas/shogi3d/side-sakura":"19:2:d","images/atlas/shogi3d/side-sakura-h":"19:4","images/atlas/shogi3d/side-sakura-m":"19:2:d","images/atlas/shogi3d/side-sakura-m-h":"19:2","images/atlas/shogi3d/side-yosegi":"19:1","images/atlas/shogi3d/side-yosegi-h":"19:3","images/atlas/shogi3d/stand-grain":"19:1","images/atlas/shogi3d/stand-ink":"19:1","images/atlas/shogi3d/stand-makie":"19:2:d","images/atlas/shogi3d/stand-makie-h":"19:4","images/atlas/shogi3d/stand-makie-m":"19:2:d","images/atlas/shogi3d/stand-makie-m-h":"19:2","images/atlas/shogi3d/stand-sakura":"19:2:d","images/atlas/shogi3d/stand-sakura-h":"19:2","images/atlas/shogi3d/stand-sakura-m":"19:2:d","images/atlas/shogi3d/stand-sakura-m-h":"19:2","images/atlas/shogi3d/stand-yosegi":"19:1","images/atlas/xiangqi3d/pc-boxwood":"2:1","images/atlas/xiangqi3d/pc-boxwood-h":"2:4","images/atlas/xiangqi3d/pc-boxwood-m":"2:2","images/atlas/xiangqi3d/pc-boxwood-m-h":"2:2","images/atlas/xiangqi3d/pc-brass":"2:1","images/atlas/xiangqi3d/pc-brass-h":"2:4","images/atlas/xiangqi3d/pc-brass-m":"2:2","images/atlas/xiangqi3d/pc-brass-m-h":"2:2","images/atlas/xiangqi3d/pc-ebony":"2:1","images/atlas/xiangqi3d/pc-ebony-h":"2:4","images/atlas/xiangqi3d/pc-ebony-m":"2:2","images/atlas/xiangqi3d/pc-ebony-m-h":"2:5","images/atlas/xiangqi3d/pc-jade":"2:2","images/atlas/xiangqi3d/pc-jade-h":"2:4","images/atlas/xiangqi3d/pc-jade-m":"2:2","images/atlas/xiangqi3d/pc-jade-m-h":"2:4","images/atlas/xiangqi3d/pc-porcelain":"2:1","images/atlas/xiangqi3d/pc-porcelain-h":"2:4","images/atlas/xiangqi3d/pc-porcelain-m":"2:2","images/atlas/xiangqi3d/pc-porcelain-m-h":"2:2","images/atlas/xiangqi3d/pc-urushi":"2:1","images/atlas/xiangqi3d/pc-urushi-h":"2:4","images/atlas/xiangqi3d/pc-urushi-m":"2:2","images/atlas/xiangqi3d/pc-urushi-m-h":"2:4","images/atlas/xiangqi3d/side-hongmu":"2:1","images/atlas/xiangqi3d/side-hongmu-h":"2:2","images/atlas/xiangqi3d/side-hongmu-m":"2:2","images/atlas/xiangqi3d/side-hongmu-m-h":"2:2","images/atlas/xiangqi3d/side-jade":"2:1","images/atlas/xiangqi3d/side-jade-h":"2:2","images/atlas/xiangqi3d/side-jade-m":"2:2","images/atlas/xiangqi3d/side-jade-m-h":"2:2","images/atlas/xiangqi3d/side-kaya":"2:1","images/atlas/xiangqi3d/side-kaya-h":"2:2","images/atlas/xiangqi3d/side-kaya-m":"2:2","images/atlas/xiangqi3d/side-kaya-m-h":"2:2","images/atlas/xiangqi3d/side-raden":"2:1","images/atlas/xiangqi3d/side-raden-h":"2:2","images/atlas/xiangqi3d/side-raden-m":"2:2","images/atlas/xiangqi3d/side-raden-m-h":"2:2","images/atlas/xiangqi3d/side-walnut":"2:1","images/atlas/xiangqi3d/side-walnut-h":"2:2","images/atlas/xiangqi3d/side-walnut-m":"2:2","images/atlas/xiangqi3d/side-walnut-m-h":"2:2","images/atlas/xiangqi3d/top-hongmu":"2:2:d","images/atlas/xiangqi3d/top-hongmu-h":"2:2","images/atlas/xiangqi3d/top-hongmu-m":"2:3","images/atlas/xiangqi3d/top-hongmu-m-h":"2:4","images/atlas/xiangqi3d/top-jade":"2:2:d","images/atlas/xiangqi3d/top-jade-h":"2:4","images/atlas/xiangqi3d/top-jade-m":"2:3:d","images/atlas/xiangqi3d/top-jade-m-h":"2:4","images/atlas/xiangqi3d/top-kaya":"2:2:d","images/atlas/xiangqi3d/top-kaya-h":"2:2","images/atlas/xiangqi3d/top-kaya-m":"2:3:d","images/atlas/xiangqi3d/top-kaya-m-h":"2:2","images/atlas/xiangqi3d/top-raden":"2:2:d","images/atlas/xiangqi3d/top-raden-h":"2:2","images/atlas/xiangqi3d/top-raden-m":"2:3:d","images/atlas/xiangqi3d/top-raden-m-h":"2:2","images/atlas/xiangqi3d/top-walnut":"2:2:d","images/atlas/xiangqi3d/top-walnut-h":"2:2","images/atlas/xiangqi3d/top-walnut-m":"2:3:d","images/atlas/xiangqi3d/top-walnut-m-h":"2:2","puzzle/peg/img/bd-art-diamond":"8:1","puzzle/peg/img/bd-art-diamond-h":"8:3","puzzle/peg/img/bd-art-english":"8:1","puzzle/peg/img/bd-art-english-h":"8:3","puzzle/peg/img/bd-art-french":"8:1","puzzle/peg/img/bd-art-french-h":"8:3","puzzle/peg/img/bd-art-german":"8:1","puzzle/peg/img/bd-art-german-h":"8:3","puzzle/peg/img/bd-art-triangle":"8:1","puzzle/peg/img/bd-art-triangle-h":"8:3","puzzle/peg/img/bd-maple-diamond":"8:1","puzzle/peg/img/bd-maple-diamond-h":"8:3","puzzle/peg/img/bd-maple-english":"8:1","puzzle/peg/img/bd-maple-english-h":"8:3","puzzle/peg/img/bd-maple-french":"8:1","puzzle/peg/img/bd-maple-french-h":"8:3","puzzle/peg/img/bd-maple-german":"8:1","puzzle/peg/img/bd-maple-german-h":"8:3","puzzle/peg/img/bd-maple-triangle":"8:1","puzzle/peg/img/bd-maple-triangle-h":"8:3","puzzle/peg/img/bd-night-diamond":"8:1","puzzle/peg/img/bd-night-diamond-h":"8:3","puzzle/peg/img/bd-night-english":"8:1","puzzle/peg/img/bd-night-english-h":"8:3","puzzle/peg/img/bd-night-french":"8:1","puzzle/peg/img/bd-night-french-h":"8:3","puzzle/peg/img/bd-night-german":"8:1","puzzle/peg/img/bd-night-german-h":"8:3","puzzle/peg/img/bd-night-triangle":"8:1","puzzle/peg/img/bd-night-triangle-h":"8:3","puzzle/peg/img/bd-pop-diamond":"8:1","puzzle/peg/img/bd-pop-diamond-h":"8:3","puzzle/peg/img/bd-pop-english":"8:1","puzzle/peg/img/bd-pop-english-h":"8:3","puzzle/peg/img/bd-pop-french":"8:1","puzzle/peg/img/bd-pop-french-h":"8:3","puzzle/peg/img/bd-pop-german":"8:1","puzzle/peg/img/bd-pop-german-h":"8:3","puzzle/peg/img/bd-pop-triangle":"8:1","puzzle/peg/img/bd-pop-triangle-h":"8:3","puzzle/peg/img/bd-stone-diamond":"8:1","puzzle/peg/img/bd-stone-diamond-h":"8:3","puzzle/peg/img/bd-stone-english":"8:1","puzzle/peg/img/bd-stone-english-h":"8:3","puzzle/peg/img/bd-stone-french":"8:1","puzzle/peg/img/bd-stone-french-h":"8:3","puzzle/peg/img/bd-stone-german":"8:1","puzzle/peg/img/bd-stone-german-h":"8:3","puzzle/peg/img/bd-stone-triangle":"8:1","puzzle/peg/img/bd-stone-triangle-h":"8:3","puzzle/peg/img/bd-walnut-diamond":"8:1","puzzle/peg/img/bd-walnut-diamond-h":"8:3","puzzle/peg/img/bd-walnut-english":"8:1","puzzle/peg/img/bd-walnut-english-h":"8:3","puzzle/peg/img/bd-walnut-french":"8:1","puzzle/peg/img/bd-walnut-french-h":"8:3","puzzle/peg/img/bd-walnut-german":"8:1","puzzle/peg/img/bd-walnut-german-h":"8:3","puzzle/peg/img/bd-walnut-triangle":"8:1","puzzle/peg/img/bd-walnut-triangle-h":"8:3"}/*KTXIMG*/;
  const SITE = new URL('../', TEX_HERE).href;
  // the games' own baked boards read with Table3D.ktx2 (<game>/img/k/…: タフル・コナネ・アルケルケ・ファノロナ): those with a -d1 copy
  // (atlas/tools/ktx-d1.js writes this list) are read in steps on PC too, as ktxLoad — the texture handed back is made whole in place
  const KTX_D1 = new Set(/*KTXD1*/["board/tafl/img/k/mono-11-c","board/tafl/img/k/mono-11etawlbwrdd-c","board/tafl/img/k/mono-7-c","board/tafl/img/k/mono-7ardri-c","board/tafl/img/k/mono-9e-c","board/tafl/img/k/royal-11-c","board/tafl/img/k/royal-11-n","board/tafl/img/k/royal-11etawlbwrdd-c","board/tafl/img/k/royal-11etawlbwrdd-n","board/tafl/img/k/royal-7-c","board/tafl/img/k/royal-7-n","board/tafl/img/k/royal-7ardri-c","board/tafl/img/k/royal-7ardri-n","board/tafl/img/k/royal-9e-c","board/tafl/img/k/royal-9e-n","board/tafl/img/k/sami-11-c","board/tafl/img/k/sami-11-n","board/tafl/img/k/sami-11etawlbwrdd-c","board/tafl/img/k/sami-11etawlbwrdd-n","board/tafl/img/k/sami-7-c","board/tafl/img/k/sami-7-n","board/tafl/img/k/sami-7ardri-c","board/tafl/img/k/sami-7ardri-n","board/tafl/img/k/sami-9e-c","board/tafl/img/k/sami-9e-n","board/tafl/img/k/steel-11-c","board/tafl/img/k/steel-11-n","board/tafl/img/k/steel-11-r","board/tafl/img/k/steel-11etawlbwrdd-c","board/tafl/img/k/steel-11etawlbwrdd-n","board/tafl/img/k/steel-11etawlbwrdd-r","board/tafl/img/k/steel-7-c","board/tafl/img/k/steel-7-n","board/tafl/img/k/steel-7-r","board/tafl/img/k/steel-7ardri-c","board/tafl/img/k/steel-7ardri-n","board/tafl/img/k/steel-7ardri-r","board/tafl/img/k/steel-9e-c","board/tafl/img/k/steel-9e-n","board/tafl/img/k/steel-9e-r","board/tafl/img/k/teak-11-c","board/tafl/img/k/teak-11-n","board/tafl/img/k/teak-11etawlbwrdd-c","board/tafl/img/k/teak-11etawlbwrdd-n","board/tafl/img/k/teak-7-c","board/tafl/img/k/teak-7-n","board/tafl/img/k/teak-7ardri-c","board/tafl/img/k/teak-7ardri-n","board/tafl/img/k/teak-9e-c","board/tafl/img/k/teak-9e-n","board/konane/img/k/alii-10-r","board/konane/img/k/alii-6-r","board/konane/img/k/alii-8-r","board/konane/img/k/horizon-10-r","board/konane/img/k/horizon-6-r","board/konane/img/k/horizon-8-r","board/alquerque/img/k/alhambra-c","board/alquerque/img/k/alhambra-n","board/alquerque/img/k/alhambra-r","board/alquerque/img/k/astrolabe-c","board/alquerque/img/k/astrolabe-n","board/alquerque/img/k/astrolabe-r","board/alquerque/img/k/cloister-c","board/alquerque/img/k/cloister-n","board/alquerque/img/k/cloister-r","board/alquerque/img/k/hardedge-c","board/alquerque/img/k/hardedge-n","board/alquerque/img/k/triangles-c","board/alquerque/img/k/triangles-n","board/fanorona/img/k/compo-dimy-n","board/fanorona/img/k/labra-dimy-c","board/fanorona/img/k/labra-dimy-n","board/fanorona/img/k/labra-sivy-c","board/fanorona/img/k/lambared-dimy-c","board/fanorona/img/k/lambared-dimy-n","board/fanorona/img/k/lambared-sivy-c","board/fanorona/img/k/lambared-sivy-n","board/fanorona/img/k/palis-dimy-c","board/fanorona/img/k/palis-dimy-n","board/fanorona/img/k/palis-sivy-c","board/fanorona/img/k/stone-dimy-c","board/fanorona/img/k/stone-dimy-n","board/fanorona/img/k/stone-sivy-c","board/fanorona/img/k/stone-sivy-n"]/*KTXD1*/);
  function ktx2g(url) {
    let u = null; try { u = new URL(url, location.href); } catch (e) {}
    const key = u && u.href.slice(0, SITE.length) === SITE ? decodeURIComponent(u.href.slice(SITE.length).split(/[?#]/)[0]).replace(/\.ktx2$/, '') : '';
    if (NOD1 || texScale() < 1 || !KTX_D1.has(key)) return ktx2(url);
    return ktx2(url.replace(/\.ktx2(\?|$)/, '-d1.ktx2$1')).then(k => { if (!k) return ktx2(url); k.__ktx = true; ktxUpAdd([k], url, k); return k; });
  }
  function ktxImgUrl(url) {
    let u; try { u = new URL(url, location.href); } catch (e) { return null; }
    if (u.href.slice(0, SITE.length) !== SITE || !/\.webp$/.test(u.pathname)) return null;
    const key = decodeURIComponent(u.href.slice(SITE.length).split(/[?#]/)[0]).replace(/\.webp$/, ''), e = KTX_IMG[key];
    if (!e) return null;
    const [v, k] = e.split(':'), h = ktxHas(e.slice(e.indexOf(':')), 'h');
    if (v !== (u.searchParams.get('v') || '')) return null;
    return [SITE + key + (h && texScale() < 1 ? '-h' : '') + '.ktx2?v=' + (v ? v + '-' : '') + k, ktxHas(e.slice(e.indexOf(':')), 'd')];
  }
  function ktxImgHook() {
    const TT = T();
    if (!TT || !TT.TextureLoader || TT.TextureLoader.__ktx || /[?&]noktx\b/.test(location.search)) return;
    TT.TextureLoader.__ktx = true;
    const P = TT.TextureLoader.prototype, load0 = P.load;
    P.load = function (url, onLoad, onProgress, onError) {
      const k = ktxImgUrl((this.path || '') + url);
      if (!k) return load0.call(this, url, onLoad, onProgress, onError);
      const t = new TT.Texture(); t.__ktxWait = [];
      const pic = () => { t.__ktxWait = null;   // (the WebP after all: through the loader itself — the slim three.js build has no image loader of its own)
        load0.call(this, url, w => { t.image = w.image; t.needsUpdate = true; if (onLoad) onLoad(t); }, onProgress, onError); };
      ktxLoad(t, k[0], k[1]).then(c => { if (!c) return pic(); if (onLoad) onLoad(t); });
      return t;
    };
    // Texture.copy shares the source but not the mipmaps / format: a clone of a compressed texture is one too; one taken before
    // the data came gets them with the original (ktxInto)
    const TP = TT.Texture.prototype, copy0 = TP.copy;
    TP.copy = function (s) { copy0.call(this, s);
      if (s.__ktx) { this.isCompressedTexture = true; this.__ktx = true; const e = ktxOf.get(s); if (e && !e.done) { ktxOf.set(this, e); e.ts.push(WR(this)); } }   // (a clone of a -d1 picture: made whole with it)
      else if (s.__ktxWait) s.__ktxWait.push(this); return this; };
  }
  try { ktxImgHook(); } catch (e) {}   // (three.js is read before this file; mount() tries again)
  // (2026-12-11) a game's own canvas texture (the board's top composed for its look and size …): ktxOr(key, t, draw) — t is the texture on
  // its canvas, draw() paints it as before (at once or when its pictures come, setting t.needsUpdate). When KTX_TEX lists the key
  // (atlas/tools/tex-ktx2.js scan) the compressed copy is read into t instead and draw() is never called (no drawing, no pictures to
  // fetch, no upload of the big canvas: t shows a 4×4 stand-in till then, and swap() waits for it); a copy that will not load → draw()
  // then, on t's own canvas. The key must name all that the picture depends on. ktxKeys: the keys asked (read by the scanning tool).
  const ktxKeys = {};
  function ktxOr(key, t, draw) {
    const kv = !window.TEX_DRAW && KTX_TEX[key];
    if (!kv) { draw(); ktxKeys[key] = t; return t; }
    ktxKeys[key] = t;
    const c0 = t.image, sb = document.createElement('canvas'); sb.width = sb.height = 4; t.image = sb; t.__ktxWait = []; texWaitN++;
    ktxLoad(t, new URL('img/tex/x/' + ktxFile(key) + (texScale() < 1 && ktxHas(kv, 'h') ? '-h' : '') + '.ktx2?v=' + String(kv).split(':')[0], TEX_HERE).href, ktxHas(kv, 'd')).then(k => {
      texDone();
      if (k) { kickSoon(); return; }
      t.__ktxWait = null; t.image = c0; t.needsUpdate = true; draw(); kickSoon();
    });
    return t;
  }
  // the baked pictures still on their way (swap() waits for them before it shows the new board / room)
  let texWaitN = 0, texWaiters = [];
  function texDone() { texWaitN = Math.max(0, texWaitN - 1); if (!texWaitN) { const w = texWaiters; texWaiters = []; w.forEach(f => f()); } }
  const texReady = (ms) => new Promise(res => { if (!texWaitN) return res(); texWaiters.push(res); setTimeout(res, ms); });
  const kickSoon = () => { try { if (window.Table3D && Table3D.kick) Table3D.kick(300); } catch (e) {} };
  // value noise / fbm for natural-looking textures
  // (2026-12-09 ユーザー「スマホだと盤が出るまでに時間がかかる」) twice as fast, the very same numbers bit for bit (the baked pictures
  // stay valid): the lattice values P[P[i] + j] / 255 are looked up in one flat table made once, the octaves run inline (no calls)
  // and the scale of each octave count is worked out once. Self-contained: it is also sent to the texgen workers as source.
  function makeNoise(seed) {
    const P = new Uint8Array(512); let x = seed * 9301 + 49297 | 0;
    for (let i = 0; i < 256; i++) P[i] = i;
    for (let i = 255; i > 0; i--) { x = (x * 1103515245 + 12345) & 0x7fffffff; const j = x % (i + 1); const t = P[i]; P[i] = P[j]; P[j] = t; }
    for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const H = new Float64Array(65536);
    for (let i = 0; i < 256; i++) for (let j = 0; j < 256; j++) H[i << 8 | j] = P[P[i] + j] / 255;
    const NORM = []; for (let o = 0; o <= 8; o++) NORM[o] = 1 - Math.pow(.5, o);
    return (x0, y0, oct = 4) => {
      let s = 0, a = .5, fr = 1;
      for (let o = 0; o < oct; o++) {
        const x = x0 * fr, y = y0 * fr, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
        const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), i0 = (xi & 255) << 8, i1 = ((xi + 1) & 255) << 8, j0 = yi & 255, j1 = (yi + 1) & 255;
        s += a * ((H[i0 + j0] * (1 - u) + H[i1 + j0] * u) * (1 - v) + (H[i0 + j1] * (1 - u) + H[i1 + j1] * u) * v);
        a *= .5; fr *= 2.03;
      }
      return s / (oct <= 8 && oct >= 0 && oct === (oct | 0) ? NORM[oct] : 1 - Math.pow(.5, oct));
    };
  }
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  /* the pixel loops of the room's textures, self-contained: on the portal they run in a worker (atlas/texgen.js) */
  function KL(X) {
    const makeNoise = X.makeNoise;
    return {
      // realistic wood: long fibres, growth rings, pores, gentle colour drift
      wood(d, W, H, p) {
        const N = makeNoise(p.seed), A = p.A, B = p.B, ringF = p.ringF;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const u = x / W, v = y / H;
          const warp = N(u * 2.2, v * 6, 4) * 1.6;                                   // fibres run along x
          const ring = Math.sin((v * ringF + warp * 2.4 + N(u * 1.2, v * 1.2, 2) * 2) * Math.PI * 2) * .5 + .5;
          const fibre = N(u * 40, v * 260, 2);
          let t = Math.pow(ring, 2.6) * .55 + fibre * .3 + N(u * 3, v * 3, 3) * .25;
          if (N(u * 90, v * 600, 1) > .82) t += .25;                                 // pores
          t = Math.max(0, Math.min(1, t));
          const i = (y * W + x) * 4;
          d[i] = A[0] + (B[0] - A[0]) * t; d[i + 1] = A[1] + (B[1] - A[1]) * t; d[i + 2] = A[2] + (B[2] - A[2]) * t; d[i + 3] = 255;
        }
      },
      tatami(d, W, H) {
        const N = makeNoise(9);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const weave = (y % 6 < 3 ? 8 : -6) + (N(x / 3, y / 40, 2) - .5) * 26 + (N(x / 80, y / 80, 2) - .5) * 14, i = (y * W + x) * 4;
          d[i] = 196 + weave; d[i + 1] = 190 + weave; d[i + 2] = 132 + weave * .6; d[i + 3] = 255;
        }
      },
      plaster(d, W) { const N = makeNoise(4); for (let i = 0; i < W * W; i++) { const x = i % W, y = i / W | 0, k = (N(x / 18, y / 18, 3) - .5) * 16; d[i * 4] = 246 + k; d[i * 4 + 1] = 236 + k; d[i * 4 + 2] = 214 + k; d[i * 4 + 3] = 255; } },
    };
  }
  // fill a canvas with one of the loops above (portal: in a worker, the canvas fills a moment later; else right here)
  function paintPx(c, name, p, after) {
    const TG = window.AtlasTexGen;
    if (TG && texNest <= 1) return TG.paint(c, KL, name, p, after);
    const g = c.getContext('2d'), img = g.createImageData(c.width, c.height);
    (KL.L || (KL.L = KL({ makeNoise })))[name](img.data, c.width, c.height, p); g.putImageData(img, 0, 0);
    if (after) after(g, c.width, c.height); return c;
  }
  // draw fn once the source canvases are filled (composites of the textures above)
  const later0 = (deps, c, fn) => window.AtlasTexGen ? AtlasTexGen.later(deps, c, fn) : (fn(c.getContext('2d'), c.width, c.height), c);
  // a dep that is a baked picture still on its way (canvasTex: its canvas is filled when it comes): wait for it first, then redraw
  // the composite and upload it again (2026-11-12)
  const later = (deps, c, fn) => {
    const ps = deps.filter(d => d && d.__bakeP && !d.__bakeDone).map(d => d.__bakeP);
    if (!ps.length) return later0(deps, c, fn);
    texWaitN++;
    Promise.all(ps).then(() => { later0(deps, c, fn); Object.values(texCache).forEach(t => { if (t && t.image === c) t.needsUpdate = true; }); texDone(); kickSoon(); });
    return c;
  };
  // realistic wood: long fibres, growth rings, pores, gentle colour drift
  function wood(key, base, dark, w = 512, h = 512, grain = 1) {
    return canvasTex(key, w, h, (g) => { paintPx(g.canvas, 'wood', { seed: key.length * 31 + key.charCodeAt(0), A: hex(base), B: hex(dark), ringF: 9 * grain }); });
  }
  // flat-sawn tabletop: a log cut by a plane gives cathedral arches; sharp latewood lines, fibre streaks, pores
  // (2026-12-02, memory) phones: half the size like the other procedural textures (texScale) — 2048² was 16 MB of canvas, 16 MB of
  // pixels while drawing and, as the page's floor (floorImage), 16 MB more as the decoded background; the fibres keep their look (ys)
  function woodTop(key, base, dark, W = Math.round(2048 * texScale()), H = W) {
    return canvasTex(key, W, H, (g) => {
      const N = makeNoise(77), A = hex(base), B = hex(dark), img = g.createImageData(W, H), d = img.data, ys = 2048 / H;
      const freq = 26;
      for (let y = 0; y < H; y++) {
        const v = y / H - .5;
        for (let x = 0; x < W; x++) {
          const u = x / W;
          // mostly straight grain with long gentle waves, and a soft cathedral arch through the middle
          const cath = Math.sqrt(v * v + Math.pow(.09 + (u - .55) * .12, 2)) * 1.0;
          const wob = (N(u * 1.3, v * 2.4, 3) - .5) * .09 + (N(u * 6, v * 9, 2) - .5) * .012;
          const r = Math.abs(v) * .35 + cath * .65 + wob;
          const f = (r * freq) % 1;
          const late = Math.exp(-Math.pow((f - .78) / .07, 2)) + .35 * Math.exp(-Math.pow((f - .78) / .2, 2));   // soft latewood band
          const fibre = N(u * 5, y * ys * .55, 2), fine = N(u * 40, y * ys * 2.2, 1);
          let t = .2 + late * .42 + (fibre - .5) * .32 + (fine - .5) * .12 + (N(u * 1.5, v * 1.5, 2) - .5) * .22;
          if (late > .4 && N(u * 300, y * ys * 1.4, 1) > .78) t += .14;                   // open pores in the latewood
          t = Math.max(0, Math.min(1, t));
          const i = (y * W + x) * 4;
          d[i] = A[0] + (B[0] - A[0]) * t; d[i + 1] = A[1] + (B[1] - A[1]) * t; d[i + 2] = A[2] + (B[2] - A[2]) * t; d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    });
  }
  // planked wood (table): several boards, each with its own tone, long fibres and flame figure, thin dark seams
  function planks(key, base, dark, n = 4, W = 1024) {
    return canvasTex(key, W, W, (g) => {
      const N = makeNoise(key.length * 7 + 3), A = hex(base), B = hex(dark), img = g.createImageData(W, W), d = img.data, ph = W / n;
      for (let y = 0; y < W; y++) {
        const k = Math.floor(y / ph), vy = (y % ph) / ph, tone = (N(k * 7.3, 1.7, 1) - .5) * .35, off = k * 13.1;
        // tileable in x: blend the pattern at u and u-1 so repeated tiles join without a visible line
        const val = (u) => {
          const flame = Math.sin((vy * 3.2 + N(u * 1.6 + off, vy * 2 + off, 3) * 2.2) * Math.PI * 2) * .5 + .5;
          const fibre = N(u * 6 + off, y / W * 160, 3);
          return Math.pow(flame, 3) * .32 + (fibre - .5) * .55 + (N(u * 120 + off, y / W * 900, 1) > .86 ? .18 : 0);
        };
        for (let x = 0; x < W; x++) {
          const u = x / W, b = u < .5 ? 0 : (u - .5) * 2;
          let t = .18 + tone + val(u) * (1 - b) + val(u - 1) * b;
                    t = Math.max(0, Math.min(1, t));
          const i = (y * W + x) * 4;
          d[i] = A[0] + (B[0] - A[0]) * t; d[i + 1] = A[1] + (B[1] - A[1]) * t; d[i + 2] = A[2] + (B[2] - A[2]) * t; d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    });
  }
  // felt: dense fine fibres + soft mottling
  function felt(key, base, W = 1024) {
    return canvasTex(key, W, W, (g) => {
      const N = makeNoise(key.length * 23 + 5), A = hex(base), img = g.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const k = (Math.random() - .5) * 22 + (N(x / 2.2, y / 2.2, 2) - .5) * 26 + (N(x / 40, y / 40, 3) - .5) * 18, i = (y * W + x) * 4;
        d[i] = A[0] + k * .6; d[i + 1] = A[1] + k; d[i + 2] = A[2] + k * .6; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }
  // fine cloth / paper-like noise on a flat colour
  function cloth(key, base, amt = 18, W = 512) {
    return canvasTex(key, W, W, (g) => {
      const N = makeNoise(key.length * 17), A = hex(base), img = g.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const k = (N(x / 6, y / 6, 2) - .5) * amt + (N(x / 60, y / 60, 3) - .5) * amt * .8, i = (y * W + x) * 4;
        d[i] = A[0] + k; d[i + 1] = A[1] + k; d[i + 2] = A[2] + k; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }
  function grid(key, base, line, n, m, opts = {}) {
    return canvasTex(key, 1024, 1024 * (m / n) | 0, (g, W, H) => {
      if (opts.woodBase) { g.drawImage(wood(key + 'w', base, opts.woodBase).image, 0, 0, W, H); }
      else if (opts.felt) { g.drawImage(felt(key + 'f', base).image, 0, 0, W, H); }
      else if (opts.cloth) { g.drawImage(cloth(key + 'c', base, opts.cloth).image, 0, 0, W, H); }
      else { g.fillStyle = base; g.fillRect(0, 0, W, H); }
      const pad = opts.pad ?? 0, cw = (W - 2 * pad) / (opts.points ? n - 1 : n), ch = (H - 2 * pad) / (opts.points ? m - 1 : m);
      g.strokeStyle = line; g.lineWidth = opts.lw || 4;
      const cols = opts.points ? n : n + 1, rows = opts.points ? m : m + 1;
      for (let i = 0; i < cols; i++) { g.beginPath(); g.moveTo(pad + i * cw, pad); g.lineTo(pad + i * cw, H - pad); g.stroke(); }
      for (let j = 0; j < rows; j++) { g.beginPath(); g.moveTo(pad, pad + j * ch); g.lineTo(W - pad, pad + j * ch); g.stroke(); }
      (opts.stars || []).forEach(([x, y]) => { g.fillStyle = line; g.beginPath(); g.arc(pad + x * cw, pad + y * ch, opts.lw * 2.2, 0, 7); g.fill(); });
      if (opts.after) opts.after(g, W, H);
    });
  }

  /* ---------- material helpers ---------- */
  const M = (o) => {   // colours are given as sRGB hex (as designed) → convert to linear for the sRGB output
    if (LITE && (o.clearcoat !== undefined || o.sheen !== undefined)) { o = Object.assign({}, o); delete o.clearcoat; delete o.clearcoatRoughness; delete o.sheen; o.roughness = Math.max(.18, (o.roughness ?? .55) * .9); }   // lite: the cheaper standard shader
    const phys = o.clearcoat !== undefined || o.sheen !== undefined;
    const m = new (T()[phys ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'])(Object.assign({ roughness: .55, metalness: 0 }, o));
    if (o.map && o.bump !== false && !o.bumpMap) { m.bumpMap = o.map; m.bumpScale = o.bumpScale ?? .012; }
    if (o.color !== undefined) m.color.convertSRGBToLinear();
    return m;
  };
  const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  function mesh(geo, mat, x = 0, y = 0, z = 0) {
    const m = new (T().Mesh)(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function slab(w, h, d, top, side) {   // box with a textured top face
    const s = side || M({ color: 0x9b6a3c });
    const mats = [s, s, top, s, s, s];
    return mesh(new (T().BoxGeometry)(w, h, d), mats, 0, h / 2, 0);
  }
  function disc(r, h, mat, seg = 40) { return mesh(new (T().CylinderGeometry)(r, r, h, seg), mat); }
  const discCache = {};
  function bevelDisc(r, h, mat) {   // rounded checker / stone (one shared geometry per size: a reversi game puts 128 of them on the table)
    const key = r.toFixed(4) + ',' + h.toFixed(4);
    let g = discCache[key];
    if (!g) {
      const pts = [], s = 5;   // (5 steps round the rounded edge, 20 round the disc: small pieces seen from the chabudai distance)
      for (let i = 0; i <= s; i++) { const a = -Math.PI / 2 + Math.PI * i / s; pts.push(new (T().Vector2)(Math.max(.001, r - h / 2 + Math.cos(a) * h / 2), h / 2 + Math.sin(a) * h / 2)); }
      pts.unshift(new (T().Vector2)(0, 0)); pts.push(new (T().Vector2)(0, h));
      g = discCache[key] = new (T().LatheGeometry)(pts, 20); SHARED.add(g);
    }
    return mesh(g, mat);
  }
  /* a real Othello disc: a thin flat cylinder (35 mm × ~5 mm), crisp straight side, a tiny rounded edge on each face,
     white half over black half; centred on its origin (white face up), so it flips round its diameter */
  const RV_R = .42, RV_H = .12, RV_B = .022;
  function rvHalf(up) {
    const key = 'rv' + (up ? 'u' : 'd'); let g = discCache[key];
    if (!g) {
      const TT = T(), r = RV_R, h = RV_H / 2, b = RV_B, s = 3, pts = [];   // (profile bottom → top, as the lathe wants it)
      if (up) { pts.push(new TT.Vector2(r, 0)); for (let i = 0; i <= s; i++) { const a = Math.PI / 2 * i / s; pts.push(new TT.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b)); } pts.push(new TT.Vector2(.001, h)); }
      else { pts.push(new TT.Vector2(.001, -h)); for (let i = 0; i <= s; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / s; pts.push(new TT.Vector2(r - b + Math.cos(a) * b, -h + b + Math.sin(a) * b)); } pts.push(new TT.Vector2(r, 0)); }
      g = new TT.LatheGeometry(pts, 28);
      const P = g.attributes.position, UV = g.attributes.uv;   // planar UVs from above: the matte grain lies flat on the face
      for (let i = 0; i < UV.count; i++) UV.setXY(i, P.getX(i) / (2 * r) + .5, P.getZ(i) / (2 * r) + .5);
      g.computeVertexNormals(); discCache[key] = g; SHARED.add(g);
    }
    return g;
  }
  function rvMats() {   // matte, slightly grainy (no lacquer, no clear coat): soft diffuse light with a very broad, faint sheen
    const grain = canvasTex('rvGrain', 128, 128, (c, W) => { const N = makeNoise(53), img = c.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = 128 + (Math.random() - .5) * 70 + (N(x / 9, y / 9, 2) - .5) * 40, i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      c.putImageData(img, 0, 0); });
    grain.encoding = T().LinearEncoding;
    const W = M({ color: 0xf2efe7, roughness: .78, metalness: 0, envMapIntensity: .55, bumpMap: grain, bumpScale: .0012 }),
      B = M({ color: 0x1b1c1f, roughness: .72, metalness: 0, envMapIntensity: .6, bumpMap: grain, bumpScale: .0012 });
    return { W, B };
  }
  function rvDisc(mats) {   // → Group, white face up (+y), centred; rotate .x by π for black
    const g = new (T().Group)(), w = mesh(rvHalf(true), mats.W), b = mesh(rvHalf(false), mats.B);
    g.add(w, b); return g;
  }
  rvDisc.R = RV_R; rvDisc.H = RV_H;
  function stone(r, mat) { const m = mesh(new (T().SphereGeometry)(r, 32, 16), mat); m.scale.y = .42; return m; }
  // soft contact shadow (ambient occlusion) under a piece, so it sits on the surface instead of floating
  function contact(r, k = .55) {
    const TT = T(), tex = canvasTex('aoDisc', 128, 128, (c, W) => { const g = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.75)'); g.addColorStop(.78, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, W); });
    tex.encoding = TT.LinearEncoding;
    const gk = 'ao' + r.toFixed(4); let pg = discCache[gk]; if (!pg) { pg = discCache[gk] = new TT.PlaneGeometry(r * 2.5, r * 2.5); SHARED.add(pg); }   // one plane per size (shared: many pieces)
    const m = new TT.Mesh(pg, new TT.MeshBasicMaterial({ map: tex, transparent: true, opacity: k, depthWrite: false, color: 0x000000 }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 1; m.userData.contact = true; return m;
  }
  const cellPos = (n, size, i) => -size / 2 + size / n * (i + .5);

  /* ---------- board builders ---------- */
  const MODELS = {
    reversi(live) {
      const g = new (T().Group)(), S = 8.4, TT = T();
      // bezel: a square ring with rounded, bevelled edges, a little higher than the field
      const O = S / 2 + .55, I = S / 2 + .02, rr = .42, sh = new TT.Shape();
      sh.moveTo(-O + rr, -O); sh.lineTo(O - rr, -O); sh.quadraticCurveTo(O, -O, O, -O + rr); sh.lineTo(O, O - rr); sh.quadraticCurveTo(O, O, O - rr, O); sh.lineTo(-O + rr, O); sh.quadraticCurveTo(-O, O, -O, O - rr); sh.lineTo(-O, -O + rr); sh.quadraticCurveTo(-O, -O, -O + rr, -O);
      const hole = new TT.Path(); hole.moveTo(-I, -I); hole.lineTo(-I, I); hole.lineTo(I, I); hole.lineTo(I, -I); hole.closePath(); sh.holes.push(hole);
      const bz = new TT.ExtrudeGeometry(sh, { depth: .4, bevelEnabled: true, bevelThickness: .1, bevelSize: .1, bevelSegments: 6, curveSegments: 10 });
      bz.rotateX(-Math.PI / 2); bz.translate(0, .1, 0);
      // planar UVs from the top view: the grain runs continuously round the frame (no stretched stripes)
      const P = bz.attributes.position, UV = bz.attributes.uv;
      for (let i = 0; i < UV.count; i++) UV.setXY(i, (P.getX(i) + O) / (2 * O) + P.getY(i) * .05, (P.getZ(i) + O) / (2 * O));
      const wal = wood('rvf3', '#6a3a1e', '#2a1309', 1024, 1024, 1.1);
      const frame = M({ map: wal, color: 0xffffff, roughness: .3, clearcoat: .9, clearcoatRoughness: .18, bumpScale: .004 });
      g.add(mesh(bz, frame));
      const base = M({ map: wal, roughness: .4, bumpScale: .003 });
      g.add(at3(slab(O * 2 - .1, .2, O * 2 - .1, base, base), 0, 0, 0));
      const top = M({ map: grid('rv5', '#0b7d33', '#061509', 8, 8, { lw: 6, felt: true, stars: [[2, 2], [6, 2], [2, 6], [6, 6]] }), roughness: 1, bumpScale: .006, sheen: new TT.Color(0x153a22) });
      const field = mesh(new TT.PlaneGeometry(S, S), top); field.rotation.x = -Math.PI / 2; field.position.y = .42; field.receiveShadow = true; field.castShadow = false; g.add(field);
      g.userData.S = S; g.userData.top = .43;
      if (live) return g;
      const pos = { 27: 0, 28: 1, 35: 1, 36: 0, 19: 1, 26: 1, 37: 0, 44: 1, 20: 0, 29: 1 };
      const RM = rvMats();
      for (const k in pos) {
        const i = +k, x = cellPos(8, S, i % 8), z = cellPos(8, S, i / 8 | 0);
        const d = rvDisc(RM); if (!pos[k]) d.rotation.x = Math.PI;
        d.position.set(x, .425 + RV_H / 2, z); g.add(d);   // resting on the felt
        const sh = contact(RV_R); sh.position.set(x, .424, z); g.add(sh);
      }
      return g;
    },
    shogi() {
      const g = new (T().Group)(), S = 8.6;
      const top = M({ map: grid('sh', '#e9bf73', '#3a2410', 9, 9, { woodBase: '#b8873f', lw: 3, stars: [[3, 3], [6, 3], [3, 6], [6, 6]] }), roughness: .45 });
      g.add(slab(9.6, 1.1, 9.6, top, M({ map: wood('shs', '#d8a65a', '#9a6a2a') })));
      // legs
      for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) g.add(mesh(new (T().CylinderGeometry)(.55, .45, .6, 16), M({ color: 0x8a5a2a }), x, -.3, z));
      const piece = (ch, flip) => {
        const sh = new (T().Shape)(); sh.moveTo(0, .45); sh.lineTo(.3, .3); sh.lineTo(.37, -.42); sh.lineTo(-.37, -.42); sh.lineTo(-.3, .3); sh.closePath();
        const geo = new (T().ExtrudeGeometry)(sh, { depth: .14, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 });
        const label = canvasTex('k' + ch, 128, 128, (c, W, H) => { c.fillStyle = '#f2d59a'; c.fillRect(0, 0, W, H); c.fillStyle = '#1d120a'; c.font = '900 78px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, W / 2, H / 2 + 10); });
        const m = mesh(geo, [M({ map: label, roughness: .5 }), M({ color: 0xe0b56d })]);
        // map UVs so the label covers the face
        const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + .45) / .9, (uv.getY(i) + .5) / 1);
        m.rotation.x = -Math.PI / 2; if (flip) m.rotation.z = Math.PI;
        return m;
      };
      const row = ['香', '桂', '銀', '金', '王', '金', '銀', '桂', '香'];
      row.forEach((c, i) => { const p = piece(c, true); p.position.set(cellPos(9, S, i), 1.12, cellPos(9, S, 0)); g.add(p); const q = piece(c === '王' ? '玉' : c, false); q.position.set(cellPos(9, S, i), 1.12, cellPos(9, S, 8)); g.add(q); });
      for (let i = 0; i < 9; i++) { const p = piece('歩', true); p.position.set(cellPos(9, S, i), 1.12, cellPos(9, S, 2)); g.add(p); const q = piece('歩', false); q.position.set(cellPos(9, S, i), 1.12, cellPos(9, S, 6)); g.add(q); }
      [['飛', 7, 1, false], ['角', 1, 7, false], ['飛', 1, 1, true], ['角', 7, 7, true]].forEach(([c, x, z, f]) => { const p = piece(c, f); p.position.set(cellPos(9, S, x), 1.12, cellPos(9, S, f ? 1 : 7)); g.add(p); });
      return g;
    },
    chess() {
      const g = new (T().Group)(), S = 8.4;
      const top = M({ map: canvasTex('cs', 512, 512, (c, W) => { const s = W / 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? '#7a5434' : '#f0d9b0'; c.fillRect(x * s, y * s, s, s); } }), roughness: .35 });
      g.add(slab(9.6, .5, 9.6, M({ map: wood('cb', '#6b4325', '#3f2512') }), M({ map: wood('cb', '#6b4325', '#3f2512') })));
      const inner = slab(S, .06, S, top); inner.position.y = .5; g.add(inner);
      const prof = { p: [[.32, 0], [.3, .08], [.18, .14], [.13, .45], [.2, .5], [.2, .58], [0, .78]], r: [[.36, 0], [.34, .1], [.22, .16], [.2, .7], [.3, .75], [.3, .95], [0, .95]], b: [[.36, 0], [.34, .1], [.2, .16], [.14, .7], [.24, .78], [.18, 1.05], [.06, 1.18], [0, 1.22]],
        q: [[.38, 0], [.36, .1], [.22, .18], [.14, .9], [.26, 1], [.2, 1.18], [.08, 1.3], [0, 1.36]], k: [[.38, 0], [.36, .1], [.22, .18], [.16, .95], [.28, 1.05], [.22, 1.25], [.06, 1.3], [0, 1.32]] };
      const lathe = (t, mat) => mesh(new (T().LatheGeometry)(prof[t].map(([r, y]) => new (T().Vector2)(r, y)), 32), mat);
      const knight = mat => { const gr = new (T().Group)(); gr.add(lathe('p', mat)); const sh = new (T().Shape)(); sh.moveTo(-.18, 0); sh.lineTo(.2, 0); sh.lineTo(.22, .35); sh.lineTo(.05, .62); sh.lineTo(-.28, .5); sh.lineTo(-.22, .38); sh.lineTo(-.05, .4); sh.closePath(); const h = mesh(new (T().ExtrudeGeometry)(sh, { depth: .2, bevelEnabled: true, bevelSize: .04, bevelThickness: .04 }), mat); h.position.set(0, .45, -.1); gr.add(h); return gr; };
      const W = M({ color: 0xf3ead8, roughness: .3 }), B = M({ color: 0x2b2522, roughness: .3 });
      const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
      [[0, B, 1], [7, W, 6]].forEach(([r, mat, pr]) => {
        back.forEach((t, i) => { const p = t === 'n' ? knight(mat) : lathe(t, mat); p.position.set(cellPos(8, S, i), .56, cellPos(8, S, r)); if (t === 'n') p.rotation.y = r ? -Math.PI / 2 : Math.PI / 2; g.add(p); });
        for (let i = 0; i < 8; i++) { const p = lathe('p', mat); p.position.set(cellPos(8, S, i), .56, cellPos(8, S, pr)); g.add(p); }
      });
      return g;
    },
    xiangqi(live) {   // Xiangqi: a boxwood board on low legs (lines, palaces, the river 楚河 漢界), thick discs with engraved characters
      const TT = T(), g = new TT.Group(), u = .9, W = 8 * u + 1.5, D = 9 * u + 1.5, H = .55;
      const tw = 1024, th = Math.round(1024 * D / W);
      const top = M({ map: canvasTex('xqTop', tw, th, (c, Wd, Ht) => {
        c.drawImage(wood('xqw', '#e9c27c', '#b98a45', 512, 512, .7).image, 0, 0, Wd, Ht);
        const k = Wd / W, ox = .75 * k, oy = .75 * k, s = u * k, X = i => ox + i * s, Y = j => oy + j * s;
        c.strokeStyle = '#3d220c'; c.lineCap = 'square';
        c.lineWidth = k * .06; c.strokeRect(X(0) - k * .14, Y(0) - k * .14, 8 * s + k * .28, 9 * s + k * .28);
        c.lineWidth = k * .022;
        const L = (a, b, e, f) => { c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); };
        for (let j = 0; j < 10; j++) L(X(0), Y(j), X(8), Y(j));
        for (let i = 0; i < 9; i++) { if (i === 0 || i === 8) L(X(i), Y(0), X(i), Y(9)); else { L(X(i), Y(0), X(i), Y(4)); L(X(i), Y(5), X(i), Y(9)); } }
        L(X(3), Y(0), X(5), Y(2)); L(X(5), Y(0), X(3), Y(2)); L(X(3), Y(7), X(5), Y(9)); L(X(5), Y(7), X(3), Y(9));
        const mk = (i, j) => { const a = s * .08, b = s * .22; for (const dx of [-1, 1]) { if ((dx < 0 && i === 0) || (dx > 0 && i === 8)) continue; for (const dy of [-1, 1]) { c.beginPath(); c.moveTo(X(i) + dx * a, Y(j) + dy * b); c.lineTo(X(i) + dx * a, Y(j) + dy * a); c.lineTo(X(i) + dx * b, Y(j) + dy * a); c.stroke(); } } };
        [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]].forEach(([i, j]) => mk(i, j));
        c.fillStyle = 'rgba(70,35,10,.82)'; c.font = `800 ${Math.round(s * .55)}px "Shippori Mincho B1","Noto Serif SC","Noto Serif CJK SC","Noto Serif CJK JP",serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('楚 河', X(2), Y(4.5)); c.fillText('漢 界', X(6), Y(4.5));
      }), roughness: .42, bumpScale: .004 });
      const side = M({ map: wood('xqs', '#c48f4c', '#7a4a1e'), roughness: .5 });
      g.add(slab(W, H, D, top, side));
      for (const [x, z] of [[-W / 2 + .7, -D / 2 + .7], [W / 2 - .7, -D / 2 + .7], [-W / 2 + .7, D / 2 - .7], [W / 2 - .7, D / 2 - .7]]) g.add(mesh(new TT.CylinderGeometry(.42, .34, .35, 20), M({ map: wood('xql', '#8a5626', '#4a2a10'), roughness: .5 }), x, -.17, z));
      const Y0 = H + .001;
      g.userData.top = Y0; g.userData.u = u; g.userData.W = W; g.userData.D = D;
      g.userData.pt = (i, j) => [(i - 4) * u, (j - 4.5) * u];   // i: file 0..8 left → right, j: rank 0..9 far → near
      // a piece: a thick disc (rounded edge) with the character engraved on the top face. code: 1 帥 … 7 兵 (+8 black)
      const PR = u * .44, PH = u * .22, TYPE = ' KAEHRCP';
      const GL = { r: ' 帥仕相傌俥炮兵', b: ' 將士象馬車砲卒' };
      g.userData.piece = (code, o = {}) => {
        const black = code >= 8, tp = code & 7, ch = GL[black ? 'b' : 'r'][tp];
        const face = canvasTex('xqf' + code + (o.west ? 'w' : ''), 256, 256, (c, Wd) => {
          const r = Wd / 2; c.fillStyle = '#f3d7a0'; c.fillRect(0, 0, Wd, Wd);
          const gr = c.createRadialGradient(r * .8, r * .7, r * .1, r, r, r); gr.addColorStop(0, '#fbe8c2'); gr.addColorStop(1, '#e1b878'); c.fillStyle = gr; c.beginPath(); c.arc(r, r, r, 0, 7); c.fill();
          c.strokeStyle = black ? 'rgba(30,24,20,.75)' : 'rgba(170,30,22,.8)'; c.lineWidth = Wd * .025; c.beginPath(); c.arc(r, r, r * .82, 0, 7); c.stroke();
          c.fillStyle = black ? '#1e1a17' : '#b31f18'; c.font = `900 ${Math.round(Wd * .52)}px "Shippori Mincho B1","Noto Serif SC","Noto Serif CJK SC","Noto Serif CJK JP","Songti SC",serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(ch, r, r + Wd * .02);
        });
        const pts = [], e = PH * .3, seg = 3; pts.push(new TT.Vector2(0, 0));
        for (let k = 0; k <= seg; k++) { const a = -Math.PI / 2 + Math.PI / 2 * k / seg; pts.push(new TT.Vector2(PR - e + Math.cos(a) * e, e + Math.sin(a) * e)); }
        for (let k = 0; k <= seg; k++) { const a = Math.PI / 2 * k / seg; pts.push(new TT.Vector2(PR - e + Math.cos(a) * e, PH - e + Math.sin(a) * e)); }
        pts.push(new TT.Vector2(0, PH));
        const body = mesh(new TT.LatheGeometry(pts, 18), M({ map: wood('xqp', '#e7c287', '#b8874a', 256, 256, 1.6), roughness: .45, clearcoat: .3, clearcoatRoughness: .5 }));
        const capM = M({ map: face, roughness: .5, bumpScale: .003 }); capM.polygonOffset = true; capM.polygonOffsetFactor = -2; capM.polygonOffsetUnits = -6;   // (in front of the piece's top: no flicker from afar)
        const cap = new TT.Mesh(new TT.CircleGeometry(PR * .9, 18), capM);
        cap.rotation.x = -Math.PI / 2; cap.position.y = PH + .002; cap.castShadow = false; cap.receiveShadow = true;
        const p = new TT.Group(); p.add(body, cap); p.userData = { code, type: TYPE[tp], black, h: PH, r: PR };
        return p;
      };
      if (live) return g;
      // the start position (a central cannon already played)
      const start = ['rnbakabnr', '.........', '.c.....c.', 'p.p.p.p.p', '.........', '.........', 'P.P.P.P.P', '.C..C....', '.........', 'RNBAKABNR'];
      start.forEach((row, j) => [...row].forEach((chx, i) => {
        if (chx === '.') return; const blk = chx === chx.toLowerCase(), t = ' kabnrcp'.indexOf(chx.toLowerCase());
        const p = g.userData.piece(t | (blk ? 8 : 0)), [x, z] = g.userData.pt(i, j); p.position.set(x, Y0, z); g.add(p);
        const sh = contact(PR, .45); sh.position.set(x, Y0 + .001, z); g.add(sh);
      }));
      return g;
    },
    gomoku() {
      const g = new (T().Group)(), S = 9;
      const top = M({ map: grid('gm', '#e7b768', '#2a1a0a', 15, 15, { points: true, pad: 40, lw: 2.5, woodBase: '#c8944a', stars: [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]] }) });
      g.add(slab(S, 1, S, top, M({ map: wood('gms', '#d9a35a', '#a06a2a') })));
      const W = M({ color: 0xf7f5ef, roughness: .25 }), B = M({ color: 0x1a1b20, roughness: .2 }), step = (S - 2 * S * 40 / 1024) / 14;
      [[7, 7, 1], [8, 6, 0], [8, 7, 1], [6, 8, 0], [9, 7, 1], [7, 6, 0], [6, 6, 1], [6, 7, 0], [7, 8, 1], [5, 9, 0], [9, 9, 1], [10, 7, 0], [8, 8, 1], [5, 7, 0]].forEach(([x, y, b]) => {
        const s = stone(.33, b ? B : W); s.position.set(-S / 2 + S * 40 / 1024 + x * step, 1.08, -S / 2 + S * 40 / 1024 + y * step); g.add(s);
      });
      return g;
    },
    go() {   // 19-line kaya goban (thick, like a legged board) with an opening position
      const g = new (T().Group)(), S = 9.4, P = 34;
      const top = M({ map: grid('go', '#dfaa58', '#2a1a0a', 19, 19, { points: true, pad: P, lw: 2, woodBase: '#c68c42', stars: [[3, 3], [9, 3], [15, 3], [3, 9], [9, 9], [15, 9], [3, 15], [9, 15], [15, 15]] }) });
      g.add(slab(S, 1.6, S, top, M({ map: wood('gos', '#d39c52', '#9a6426') })));
      const W = M({ color: 0xf7f5ef, roughness: .25 }), B = M({ color: 0x1a1b20, roughness: .2 }), step = (S - 2 * S * P / 1024) / 18;
      [[15, 3, 1], [3, 15, 0], [15, 16, 1], [3, 3, 0], [16, 13, 1], [2, 5, 0], [13, 2, 1], [5, 16, 0], [9, 15, 1], [16, 6, 0], [15, 7, 1], [2, 9, 0]].forEach(([x, y, b]) => {
        const s = stone(.24, b ? B : W); s.position.set(-S / 2 + S * P / 1024 + x * step, 1.7, -S / 2 + S * P / 1024 + y * step); g.add(s);
      });
      return g;
    },
    backgammon() {
      const g = new (T().Group)();
      const top = M({ map: canvasTex('bgb', 1024, 768, (c, W, H) => {
        c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, W, H); c.fillStyle = '#7a4a2a'; c.fillRect(W / 2 - 24, 0, 48, H);
        const pw = (W / 2 - 24) / 6;
        for (let half = 0; half < 2; half++) for (let i = 0; i < 6; i++) {
          const x0 = half * (W / 2 + 24) + i * pw;
          [[0, 1], [H, -1]].forEach(([y0, d], k) => { c.fillStyle = (i + k) % 2 ? '#2a8f8a' : '#d0543c'; c.beginPath(); c.moveTo(x0 + 4, y0); c.lineTo(x0 + pw - 4, y0); c.lineTo(x0 + pw / 2, y0 + d * H * .42); c.closePath(); c.fill(); });
        }
      }) });
      g.add(slab(11, .5, 8.25, M({ map: wood('bgw', '#7a4a2a', '#4a2a12') }), M({ map: wood('bgw', '#7a4a2a', '#4a2a12') })));
      const inner = slab(10.2, .05, 7.6, top); inner.position.y = .5; g.add(inner);
      const W = M({ color: 0xf4efe2, roughness: .3 }), B = M({ color: 0x3a2018, roughness: .3 });
      const px = i => { const half = i < 6 ? 0 : 1, k = i % 6; return -5.1 + half * (5.1 + .375) + (k + .5) * (5.1 - .375) / 6; };
      const stack = (i, top, n, mat) => { for (let k = 0; k < n; k++) { const d = bevelDisc(.36, .16, mat); d.position.set(px(i), .56, top ? -3.4 + k * .72 : 3.4 - k * .72); g.add(d); } };
      stack(0, true, 2, W); stack(11, true, 5, B); stack(7, true, 3, B); stack(5, true, 5, W);
      stack(0, false, 2, B); stack(11, false, 5, W); stack(7, false, 3, W); stack(5, false, 5, B);
      const die = (x, z, ry) => { const d = mesh(new (T().BoxGeometry)(.6, .6, .6), M({ color: 0xffffff, roughness: .3 })); d.position.set(x, .83, z); d.rotation.y = ry; g.add(d); };
      die(2.4, .3, .4); die(3.3, -.2, -.3);
      return g;
    },
    checkers() {   // English draughts: white / black squares, red and white men, one crowned king
      const g = new (T().Group)(), S = 8.4;
      const top = M({ map: canvasTex('ck2', 512, 512, (c, W) => { const s = W / 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? '#1d1d20' : '#f4f1ea'; c.fillRect(x * s, y * s, s, s); } }), roughness: .4 });
      g.add(slab(9.6, .5, 9.6, M({ map: wood('ckb', '#5a3a22', '#2e1d10') }), M({ map: wood('ckb', '#5a3a22', '#2e1d10') })));
      const inner = slab(S, .06, S, top); inner.position.y = .5; g.add(inner);
      const W = M({ color: 0xf6f2ea, roughness: .3, clearcoat: .4 }), B = M({ color: 0xc8202a, roughness: .3, clearcoat: .4 });
      const put = (x, y, m, king) => { for (let h = 0; h < (king ? 2 : 1); h++) { const d = bevelDisc(.36, .2, m); d.position.set(cellPos(8, S, x), .58 + h * .22, cellPos(8, S, y)); g.add(d); } };
      [[1, 0], [3, 0], [7, 0], [0, 1], [2, 1], [6, 1], [1, 2], [5, 2], [4, 3]].forEach(([x, y]) => put(x, y, B));
      [[3, 4], [0, 5], [6, 5], [1, 6], [5, 6], [7, 6], [0, 7], [2, 7], [6, 7]].forEach(([x, y]) => put(x, y, W));
      put(5, 4, W, true);
      return g;
    },
    // Hex: an n × n rhombus of hexagons inlaid in a walnut slab, red edges (top and bottom rows, far and near) and blue sides,
    // glazed red / blue stones. live: no showcase position; o.n = 3 … 13 (default 11), every size the same outer width.
    // userData: { n, cell, top, W, D, pt(i) → [x, z] (cell i = r * n + c, row 0 on the far side), stone(col) → Mesh }
    hex(live, o = {}) {
      const TT = T(), g = new TT.Group(), n = o.n || 11, S3 = Math.sqrt(3), HR = 1 / S3;
      const cell = (o.W || 10.4) / (1.5 * (n - 1) + 1 + 2.1), cx = .75 * (n - 1), cz = (n - 1) * S3 / 4;
      const P = (r, c) => [(c + r / 2 - cx) * cell, (r * S3 / 2 - cz) * cell];
      // outline: the parallelogram of the corner cells' centres pushed out by d (clockwise as seen from above)
      const outline = d => {
        const C = [P(0, 0), P(0, n - 1), P(n - 1, n - 1), P(n - 1, 0)];
        return C.map((p, k) => { const a = C[(k + 3) % 4], b = C[(k + 1) % 4], nrm = (u, v) => { const dx = v[0] - u[0], dz = v[1] - u[1], L = Math.hypot(dx, dz); return [dz / L, -dx / L]; }, n1 = nrm(a, p), n2 = nrm(p, b), q = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * q, p[1] + (n1[1] + n2[1]) * q]; });
      };
      const shapeOf = L => { const s = new TT.Shape(); L.forEach(([x, z], k) => (k ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return s; };
      const rim = outline(cell * 1.08), inner = outline(cell * .96), H = .5;
      const xs = rim.map(p => p[0]), zs = rim.map(p => p[1]), minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs), W = maxX - minX, D = maxZ - minZ;
      // walnut slab with a rounded bevel
      const slabG = new TT.ExtrudeGeometry(shapeOf(rim), { depth: H, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 5, curveSegments: 4 });
      slabG.rotateX(-Math.PI / 2); slabG.translate(0, .08, 0);
      { const Pp = slabG.attributes.position, UV = slabG.attributes.uv; for (let i = 0; i < UV.count; i++) UV.setXY(i, (Pp.getX(i) - minX) / W + Pp.getY(i) * .07, (Pp.getZ(i) - minZ) / D); }
      const wal = wood('hxw', '#6a3f22', '#2a160a', 1024, 1024, 1.2);
      g.add(mesh(slabG, M({ map: wal, color: 0xffffff, roughness: .32, clearcoat: .8, clearcoatRoughness: .2, bumpScale: .004 })));
      // the inlay: cells, coloured edges, a fine brass line round the field (drawn on one canvas, mapped by position)
      const CW = 2048, CH = Math.round(CW * D / W), px = x => (x - minX) / W * CW, pz = z => (z - minZ) / D * CH, R = cell * HR;
      const top = canvasTex('hxTop' + n, CW, CH, (c2) => {
        c2.drawImage(wood('hxw2', '#7a4a28', '#331b0c', 1024, 1024, 1.3).image, 0, 0, CW, CH);
        const poly = (L, fill, stroke, lw) => { c2.beginPath(); L.forEach(([x, z], k) => (k ? c2.lineTo(px(x), pz(z)) : c2.moveTo(px(x), pz(z)))); c2.closePath(); if (fill) { c2.fillStyle = fill; c2.fill(); } if (stroke) { c2.strokeStyle = stroke; c2.lineWidth = lw; c2.stroke(); } };
        poly(inner, null, 'rgba(226,194,117,.65)', 5);
        const hexL = (x, z, k) => { const L = []; for (let j = 0; j < 6; j++) { const a = Math.PI / 180 * (60 * j - 90); L.push([x + Math.cos(a) * R * k, z + Math.sin(a) * R * k]); } return L; };
        // coloured edges: the outer sides of the border cells, pushed out a little
        const DIRS = [[-1, 0], [-1, 1], [0, 1], [1, 0], [1, -1], [0, -1]], SIDE = [[5, 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5]];
        c2.lineCap = 'round'; c2.lineWidth = Math.max(10, R / W * CW * .42);
        for (let i = 0; i < n * n; i++) {
          const r = Math.floor(i / n), c = i % n, [x, z] = P(r, c), L = hexL(x, z, 1);
          DIRS.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < n && cc >= 0 && cc < n) return; const red = rr < 0 || rr >= n, [a, b] = SIDE[d], mx = (L[a][0] + L[b][0]) / 2 - x, mz = (L[a][1] + L[b][1]) / 2 - z, Lm = Math.hypot(mx, mz), ox = mx / Lm * R * .3, oz = mz / Lm * R * .3;
            c2.strokeStyle = red ? '#d8342a' : '#2a6fd6'; c2.beginPath(); c2.moveTo(px(L[a][0] + ox), pz(L[a][1] + oz)); c2.lineTo(px(L[b][0] + ox), pz(L[b][1] + oz)); c2.stroke(); });
        }
        for (let i = 0; i < n * n; i++) {
          const r = Math.floor(i / n), c = i % n, [x, z] = P(r, c), gr = c2.createRadialGradient(px(x - R * .3), pz(z - R * .35), 2, px(x), pz(z), R / W * CW * 1.1);
          const alt = (r + 2 * c) % 3 === 0; gr.addColorStop(0, alt ? '#f3dcae' : '#f7e6c0'); gr.addColorStop(1, alt ? '#d2b37a' : '#dcc08a');
          poly(hexL(x, z, .955), gr, 'rgba(60,34,12,.75)', 3);
        }
      });
      top.anisotropy = 8;
      const topG = new TT.ShapeGeometry(shapeOf(rim)); topG.rotateX(-Math.PI / 2);
      { const Pp = topG.attributes.position, UV = topG.attributes.uv; for (let i = 0; i < UV.count; i++) UV.setXY(i, (Pp.getX(i) - minX) / W, 1 - (Pp.getZ(i) - minZ) / D); }
      const Y = H + .161, face = mesh(topG, M({ map: top, roughness: .38, clearcoat: .5, clearcoatRoughness: .3, bumpScale: .003 }), 0, Y, 0); face.castShadow = false; g.add(face);
      const RED = M({ color: 0xd2301f, roughness: .22, clearcoat: .9, clearcoatRoughness: .12 }), BLUE = M({ color: 0x2463c9, roughness: .22, clearcoat: .9, clearcoatRoughness: .12 });
      const stoneOf = col => bevelDisc(cell * .4, cell * .26, col === 1 ? RED : BLUE);
      const pt = i => P(Math.floor(i / n), i % n);
      Object.assign(g.userData, { n, cell, top: Y + .002, W, D, pt, stone: stoneOf, S: W });
      if (live) return g;
      // a mid-game position: a red chain of bridges from the far edge, blue blocking from the sides
      const put = (r, c, col) => { const [x, z] = P(r, c), s = stoneOf(col); s.position.set(x, Y + .002, z); g.add(s); const sh = contact(cell * .42); sh.position.set(x, Y + .003, z); g.add(sh); };
      [[1, 6, 1], [3, 5, 1], [4, 4, 1], [5, 4, 1], [6, 3, 1], [8, 2, 1], [3, 6, 2], [4, 6, 2], [5, 5, 2], [6, 5, 2], [2, 8, 2], [7, 4, 2], [8, 3, 2]].forEach(([r, c, col]) => { if (r < n && c < n) put(r, c, col); });
      return g;
    },
    sudoku() {
      const g = new (T().Group)();
      const top = M({ map: grid('sd', '#fffdf6', '#2b3044', 9, 9, { lw: 3, after: (c, W) => { c.lineWidth = 9; for (let i = 0; i <= 3; i++) { c.beginPath(); c.moveTo(i * W / 3, 0); c.lineTo(i * W / 3, W); c.moveTo(0, i * W / 3); c.lineTo(W, i * W / 3); c.stroke(); } c.fillStyle = '#2b3044'; c.font = '700 70px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const d = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'; for (let i = 0; i < 81; i++) if (d[i] !== '0') c.fillText(d[i], (i % 9 + .5) * W / 9, ((i / 9 | 0) + .55) * W / 9); } }), roughness: .9 });
      const p = slab(8, .08, 8, top, M({ color: 0xf0ead8 })); p.rotation.y = .12; g.add(p);
      // a pink ballpoint pen: cap with a metal clip, barrel, white grip, tapered tip with a metal point (built along +Y, then laid down)
      const pen = new (T().Group)(), PT = T(), pk = M({ color: 0xff8fc7, roughness: .35, clearcoat: .6 }), pk2 = M({ color: 0xff5fae, roughness: .3, clearcoat: .6 }), wt = M({ color: 0xfff6fa, roughness: .5 }), mt = M({ color: 0xd9dde4, metalness: .85, roughness: .25 });
      const part = (geo, mat, y) => { const m = mesh(geo, mat); m.position.y = y; pen.add(m); return m; };
      part(new PT.CylinderGeometry(.13, .13, 2.9, 14), pk, .35);                       // barrel
      part(new PT.CylinderGeometry(.155, .155, 1.25, 14), pk2, 2.05);                  // cap
      part(new PT.SphereGeometry(.155, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), pk2, 2.675);   // rounded cap end
      part(new PT.BoxGeometry(.05, 1.0, .09), mt, 1.95).position.z = .17;              // clip
      part(new PT.CylinderGeometry(.14, .14, .7, 14), wt, -1.45);                      // grip
      part(new PT.CylinderGeometry(.14, .045, .5, 14), pk, -2.05);                      // tapered tip
      part(new PT.ConeGeometry(.045, .14, 8), mt, -2.37).rotation.x = Math.PI;          // metal point
      pen.traverse(o => { if (o.isMesh) o.castShadow = true; });
      pen.rotation.z = Math.PI / 2; pen.rotation.y = .6; pen.position.set(3.6, .25, 3.4); g.add(pen);
      return g;
    },
    mathcross() {   // さんすうクロス (2026-12-01): an open puzzle book (indigo hardcover, cream pages) — four joined rings of sums on the left page, half
      // done in blue pencil; a small 田 puzzle on the right page; a yellow pencil with a pink eraser, a white eraser block and three number tiles
      const TT = T(), g = new TT.Group();
      const A = ['8 × 6 = *48 . . . 5 × *5 = *25', '+ . . . − . . . × . . . +', '*26 . . . 27 − *22 = *5 . . . 15', '= . . . = . . . = . . . =', '*34 − *13 = *21 . . . 25 + *15 = 40', '. . − . . . . . . . − . .', '. . 10 . . . . . . . *12 . .', '. . = . . . . . . . = . .', '*9 × *3 = 27 . . . *5 − 3 = 2', '− . . . − . . . × . . . +', '7 . . . *5 + 4 = *9 . . . 21', '= . . . = . . . = . . . =', '*2 × *11 = *22 . . . 45 − *22 = *23'];
      const Bq = ['*2 + 2 = 4', '+ . + . +', '3 + *4 = 7', '= . = . =', '5 + *6 = *11'];
      const page = (key, rows, fill, title) => canvasTex(key, 768, 1024, (c, W, H) => {
        c.fillStyle = '#fbf5e4'; c.fillRect(0, 0, W, H);
        c.strokeStyle = 'rgba(91,106,191,.10)'; c.lineWidth = 1; for (let y = 24; y < H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } for (let x = 24; x < W; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
        c.fillStyle = '#5b6abf'; c.font = '700 34px "Zen Maru Gothic", Fredoka, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(title, 56, 92);
        c.fillStyle = 'rgba(91,106,191,.35)'; c.fillRect(56, 106, W - 112, 3);
        const G = rows.map(r => r.split(' ')), n = G[0].length, m = G.length, OR = .62, un = Math.min((W - 96) / ((n + 1) / 2 + OR * (n - 1) / 2), (H - 260) / ((m + 1) / 2 + OR * (m - 1) / 2)), uo = un * OR;
        const wOf = k => k % 2 ? uo : un, pos = k => { let s = 0; for (let i = 0; i < k; i++) s += wOf(i); return s; };
        const tw = pos(n), th = pos(m), ox = (W - tw) / 2, oy = 150 + (H - 190 - th) / 2;
        G.forEach((row, r) => row.forEach((tk, cc) => {
          if (tk === '.') return;
          const x = ox + pos(cc), y = oy + pos(r), w = wOf(cc), h = wOf(r), num = r % 2 === 0 && cc % 2 === 0;
          c.fillStyle = num ? '#ffffff' : '#f1e8d2'; c.fillRect(x, y, w, h);
          c.strokeStyle = num ? '#2d2a3c' : 'rgba(45,42,60,.35)'; c.lineWidth = num ? 3 : 1.5; c.strokeRect(x, y, w, h);
          const pen = tk[0] === '*', txt = pen ? tk.slice(1) : tk;
          if (pen && !fill(r)) return;
          c.fillStyle = pen ? '#2f56b8' : num ? '#2d2a3c' : '#6a6378'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = (pen ? 'italic 600 ' : '700 ') + Math.round((num ? .56 : .5) * un * (txt.length > 2 ? .8 : 1)) + 'px Fredoka, "Zen Maru Gothic", sans-serif';
          c.fillText(txt, x + w / 2, y + h / 2 + 2);
        }));
      });
      const indigo = M({ color: 0x5b6abf, roughness: .55, clearcoat: .25, clearcoatRoughness: .5 }), edge = M({ color: 0xf3ead3, roughness: .9 });
      const cover = mesh(RB(16.6, .28, 11, .14, 2), indigo, 0, .14, 0); g.add(cover);
      // two page blocks rising gently to the spine
      [[-1, page('mxpg1', A, r => r < 6, 'No.1  ★★★')], [1, page('mxpg2', Bq, () => true, 'No.2  ★')]].forEach(([sd, tex]) => {
        const pg = slab(7.9, .34, 10.4, M({ map: tex, roughness: .92, bumpScale: .002 }), edge);
        pg.position.set(sd * 4.02, .26, 0); pg.rotation.z = sd * .035; g.add(pg);
      });
      const spine = mesh(new TT.CylinderGeometry(.16, .16, 10.4, 10), edge, 0, .5, 0); spine.rotation.x = Math.PI / 2; g.add(spine);
      // ribbon bookmark
      const rib = mesh(new TT.BoxGeometry(.32, .02, 3.2), M({ color: 0xd0543d, roughness: .6 }), .5, .66, 6.3); rib.rotation.y = .12; g.add(rib);
      // pencil: yellow hexagonal body, wood cone, graphite tip, metal ferrule, pink eraser (built along +Y, laid down)
      const pen = new TT.Group(), part = (geo, mat, y) => { const o = mesh(geo, mat); o.position.y = y; pen.add(o); return o; };
      part(new TT.CylinderGeometry(.19, .19, 6.2, 6), M({ color: 0xf2b630, roughness: .45, clearcoat: .4 }), 0);
      part(new TT.CylinderGeometry(.19, .05, .72, 6), M({ color: 0xe4c08c, roughness: .8 }), -3.46);
      part(new TT.ConeGeometry(.05, .2, 8), M({ color: 0x3b3b44, roughness: .5, metalness: .3 }), -3.9).rotation.x = Math.PI;
      part(new TT.CylinderGeometry(.205, .205, .5, 16), M({ color: 0xc9ccd4, metalness: .85, roughness: .3 }), 3.35);
      part(new TT.CylinderGeometry(.19, .19, .42, 16), M({ color: 0xf08aa0, roughness: .7 }), 3.8);
      pen.rotation.z = Math.PI / 2; pen.rotation.y = -.5; pen.position.set(4.6, .9, 5.7); g.add(pen);
      // eraser block
      const er = mesh(RB(1.5, .5, .9, .1, 2), M({ color: 0xfbfbf7, roughness: .8 }), -7.2, .25, 6.4); er.rotation.y = .4; g.add(er);
      const sleeve = mesh(RB(1.0, .54, .94, .04, 1), M({ color: 0x5b6abf, roughness: .6 }), -7.05, .25, 6.47); sleeve.rotation.y = .4; g.add(sleeve);
      // three number tiles
      const face = (k, txt) => canvasTex('mxt' + k, 128, 128, (c, W) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, W); c.fillStyle = '#2d2a3c'; c.font = '600 ' + (txt.length > 1 ? 62 : 80) + 'px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, W / 2 + 5); });
      const tside = M({ color: 0xead9b2, roughness: .6 });
      [['7', 8.9, -3.2, .3], ['12', 9.3, -1.6, -.2], ['÷', 8.6, -.1, .15]].forEach(([txt, x, z, r], k) => { const tl = mesh(RB(1.25, .42, 1.25, .14, 2), [tside, tside, M({ map: face(k, txt), roughness: .55 }), tside, tside, tside], x, .21, z); tl.rotation.y = r; g.add(tl); });
      g.rotation.y = -.06;
      return g;
    },
    speedsudoku() {   // a chunky 4×4 tray of number tiles, a stopwatch and a lightning bolt
      const TT = T(), g = new TT.Group(), N = 4, cs = 1.7, S = N * cs;
      const tray = mesh(RB(S + 1, .7, S + 1, .3, 3), M({ color: 0xfffaf2, roughness: .35, clearcoat: .4 }), 0, .35, 0); g.add(tray);
      const well = mesh(RB(S + .2, .2, S + .2, .12, 2), M({ color: 0xffe2cc, roughness: .6 }), 0, .72, 0); g.add(well);
      const grid = [1, 0, 3, 0, 0, 3, 0, 2, 3, 0, 2, 0, 0, 2, 0, 3], hot = { 2: '#ff7a3d', 9: '#ffcd3c' };
      const face = (n, bg) => canvasTex('ssd' + n + bg, 128, 128, (c, W) => { c.fillStyle = bg; c.fillRect(0, 0, W, W); if (n) { c.fillStyle = bg === '#ffffff' ? '#2b3044' : '#fff'; c.font = '700 84px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, W / 2, W / 2 + 6); } });
      for (let i = 0; i < N * N; i++) {
        const x = (i % N - (N - 1) / 2) * cs, z = ((i / N | 0) - (N - 1) / 2) * cs, n = grid[i], bg = hot[i] || (n ? '#ffffff' : '#f3ead8');
        const h = n ? .55 : .3, side = M({ color: parseInt(bg.slice(1), 16), roughness: .4, clearcoat: .3 });
        const t = mesh(RB(cs - .2, h, cs - .2, .16, 1), [side, side, M({ map: face(n || '', bg), roughness: .4, clearcoat: .3 }), side, side, side], x, .82 + h / 2, z); g.add(t);
      }
      // stopwatch
      const sw = new TT.Group(); sw.position.set(S / 2 + 1.6, 0, -S / 2 + .9); g.add(sw);
      const body = mesh(new TT.CylinderGeometry(1.15, 1.15, .5, 40), M({ color: 0xff7a3d, roughness: .35, clearcoat: .5 }), 0, .25, 0); sw.add(body);
      const dial = mesh(new TT.CylinderGeometry(.95, .95, .06, 40), M({ map: canvasTex('ssdDial', 256, 256, (c, W) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2, W / 2, W / 2, 0, 7); c.fill(); c.strokeStyle = '#2b3044'; c.lineWidth = 8; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * 100, W / 2 + Math.sin(a) * 100); c.lineTo(W / 2 + Math.cos(a) * 116, W / 2 + Math.sin(a) * 116); c.stroke(); } c.strokeStyle = '#ff5d5d'; c.lineWidth = 10; c.beginPath(); c.moveTo(W / 2, W / 2); c.lineTo(W / 2 + 70, W / 2 - 60); c.stroke(); }), roughness: .4 }), 0, .53, 0); sw.add(dial);
      const knob = mesh(new TT.CylinderGeometry(.18, .18, .45, 16), M({ color: 0xc7ccd6, metalness: .6, roughness: .3 }), 0, .25, -1.3); knob.rotation.x = Math.PI / 2; sw.add(knob);
      // lightning bolt
      const sh = new TT.Shape(); [[.35, 1.25], [-.5, -.05], [-.02, -.05], [-.3, -1.25], [.55, .18], [.07, .18]].forEach(([x, y], k) => (k ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
      const bolt = mesh(new TT.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: true, bevelThickness: .08, bevelSize: .07, bevelSegments: 3 }), M({ color: 0xffcd3c, roughness: .3, clearcoat: .6 }));
      bolt.scale.setScalar(1.3); bolt.position.set(-S / 2 - 1.3, 1.6, S / 2 - .6); bolt.rotation.set(0, .5, -.15); g.add(bolt);
      return g;
    },
    samegame() {   // a cream tray of chunky mid-century blocks (each colour with its own pattern), a few popping up
      const TT = T(), g = new TT.Group(), NX = 7, NZ = 6, cs = 1.12, SX = NX * cs, SZ = NZ * cs;
      const tray = mesh(RB(SX + 1, .6, SZ + 1, .3, 3), M({ color: 0xf2eadb, roughness: .4, clearcoat: .3 }), 0, .3, 0); g.add(tray);
      const well = mesh(RB(SX + .2, .2, SZ + .2, .12, 2), M({ color: 0x5e4b6b, roughness: .7 }), 0, .62, 0); g.add(well);
      const COL = ['#e8b83a', '#2e6f8e', '#d9622b', '#7a8b3a', '#d98c7a'];
      const pat = k => canvasTex('sgp' + k, 128, 128, (c, W) => {
        c.fillStyle = COL[k]; c.fillRect(0, 0, W, W); c.fillStyle = c.strokeStyle = 'rgba(242,234,219,.85)'; c.lineWidth = 10;
        if (k === 0) { c.beginPath(); c.arc(W / 2, W / 2, 26, 0, 7); c.fill(); }                                              // mustard: dot
        else if (k === 1) { for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(24, 34 + i * 30); c.lineTo(104, 34 + i * 30); c.stroke(); } }   // teal: stripes
        else if (k === 2) { c.beginPath(); c.moveTo(W / 2, 28); c.lineTo(100, 96); c.lineTo(28, 96); c.closePath(); c.fill(); }   // orange: triangle
        else if (k === 3) { c.beginPath(); c.moveTo(W / 2, 26); c.lineTo(102, W / 2); c.lineTo(W / 2, 102); c.lineTo(26, W / 2); c.closePath(); c.fill(); }   // olive: diamond
        else { c.beginPath(); c.arc(W / 2, W / 2, 34, 0, 7); c.stroke(); c.beginPath(); c.arc(W / 2, W / 2, 12, 0, 7); c.fill(); }   // salmon: ring
      });
      const mats = COL.map((hex, k) => { const sd = M({ color: parseInt(hex.slice(1), 16), roughness: .45, clearcoat: .35 }); return [sd, sd, M({ map: pat(k), roughness: .45, clearcoat: .35 }), sd, sd, sd]; });
      const B = '1102340' + '1132344' + '0222314' + '3324011' + '4310021' + '4413002', H = .62;   // rows back → front (colour index)
      const pos = (x, z) => [(x - (NX - 1) / 2) * cs, ((z) - (NZ - 1) / 2) * cs];
      const empty = new Set([[2, 0], [3, 0], [3, 1]].map(([x, z]) => z * NX + x));
      for (let i = 0; i < NX * NZ; i++) {
        if (empty.has(i)) continue;
        const [x, z] = pos(i % NX, i / NX | 0);
        g.add(mesh(RB(cs - .14, H, cs - .14, .14, 1), mats[+B[i]], x, .72 + H / 2, z));
      }
      // the popped group flies up, tumbling
      [[2, 0, 1.9, .5], [3, 0, 2.8, -.6], [3, 1, 2.2, .9]].forEach(([cx, cz, y, r], k) => {
        const [x, z] = pos(cx, cz), b = mesh(RB(cs - .14, H, cs - .14, .14, 1), mats[2], x + (k - 1) * .35, y, z - .3);
        b.scale.setScalar(.85 - k * .08); b.rotation.set(r, r * .7, -r * .5); g.add(b);
      });
      // POP! sparkle: a few cream confetti dots around the flying blocks
      [[-.6, 3.4, -2.6], [.9, 3.6, -3.0], [1.3, 2.6, -1.6], [-.9, 2.5, -1.5]].forEach(([x, y, z]) => g.add(mesh(new TT.SphereGeometry(.13, 8, 6), M({ color: 0xe8b83a, roughness: .4 }), x, y, z)));
      return g;
    },
    // Hnefatafl: an oak board with a carved grid, knotwork corners and throne, a rune-carved frame;
    // dark walnut attackers, bone defenders, a crowned king. o.n = 11 | 9 | 7 (same outer size, larger cells).
    // o.edge: escape at any edge (Tablut, Tawlbwrdd) → no corner knots; o.home: the attackers' start squares (y·n + x) when
    // they differ from the usual ones for n (Tawlbwrdd); o.key names the rule set for the texture cache
    // live → userData { top, S, n, cs, cell(f, r) → [x, z] (f: column left→right, r: row top→bottom), piece(k: 1 att | 2 def | 3 king) → Group }
    tafl(live, o = {}) {
      const TT = T(), g = new TT.Group(), n = o.n || 11, S = 8.6, cs = S / n, mid = n >> 1;
      const knot = (c, x, y, r, col) => {   // a carved sun-cross knot
        c.strokeStyle = col; c.lineWidth = r * .16; c.lineCap = 'round';
        c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
        c.beginPath(); c.arc(x, y, r * .42, 0, 7); c.stroke();
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.moveTo(x + Math.cos(a) * r * .42, y + Math.sin(a) * r * .42); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); }
      };
      const tw = wood('tfw', '#c39762', '#7a5230', 512, 512, 1.3).image;
      const top = M({ map: canvasTex('tf' + n + (o.key ? '-' + o.key : ''), 1024, 1024, (c0) => { later([tw], c0.canvas, (c, W) => {
        c.drawImage(tw, 0, 0, W, W);
        const s = W / n, home = new Set();
        if (o.home) o.home.forEach(i => home.add(i));
        else if (n === 11) [[0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [1, 5]].forEach(([a, b]) => [[a, b], [b, a], [n - 1 - a, b], [b, n - 1 - a]].forEach(([x, y]) => home.add(y * n + x)));
        else for (let k = 0; k < n; k++) if ((k >= mid - (n === 9 ? 1 : 0) && k <= mid + (n === 9 ? 1 : 0)) || k === mid) [[k, 0], [0, k], [k, n - 1], [n - 1, k]].forEach(([x, y]) => home.add(y * n + x));
        home.forEach(i => { c.fillStyle = 'rgba(70,38,16,.16)'; c.fillRect((i % n) * s, (i / n | 0) * s, s, s); });
        (o.edge ? [[mid, mid]] : [[0, 0], [n - 1, 0], [0, n - 1], [n - 1, n - 1], [mid, mid]]).forEach(([x, y]) => {
          c.fillStyle = 'rgba(60,30,10,.5)'; c.fillRect(x * s + 4, y * s + 4, s - 8, s - 8);
          knot(c, x * s + s / 2, y * s + s / 2, s * .3, 'rgba(236,206,150,.85)');
        });
        c.strokeStyle = 'rgba(42,22,8,.9)'; c.lineWidth = n > 9 ? 4 : 5;
        for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, W); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(W, i * s); c.stroke(); }
      }); }), roughness: .52, bumpScale: .01 });
      const FW = S + 1.1, runes = 'ᚺᚾᛖᚠᛏᚨᚠᛚ ᚲᛁᚾᚷ ';
      const fw = wood('tfrw', '#5a3a22', '#2a180c', 512, 512, 1.1).image;
      const frameTop = M({ map: canvasTex('tfr', 1024, 1024, (c0) => { later([fw], c0.canvas, (c, W) => {
        c.drawImage(fw, 0, 0, W, W);
        const b = W * .55 / FW / 2, m = W * .5 / FW / 2;   // the band's half-width and centre offset from the edge
        c.fillStyle = 'rgba(232,196,128,.78)'; c.font = `700 ${Math.round(b * .95)}px serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (let side = 0; side < 4; side++) {
          c.save(); c.translate(W / 2, W / 2); c.rotate(side * Math.PI / 2); c.translate(-W / 2, -W / 2);
          const k = 22; for (let i = 0; i < k; i++) c.fillText(runes[i % runes.length], W * (i + 1.5) / (k + 2), m + 2);
          c.restore();
        }
        c.strokeStyle = 'rgba(232,196,128,.45)'; c.lineWidth = 3; c.strokeRect(4, 4, W - 8, W - 8); c.strokeRect(2 * m - 4, 2 * m - 4, W - 4 * m + 8, W - 4 * m + 8);
      }); }), roughness: .45, bumpScale: .008 });
      const frameSide = M({ map: wood('tfrs', '#5a3a22', '#2a180c'), roughness: .5 });
      g.add(slab(FW, .5, FW, frameTop, frameSide));
      const inner = slab(S, .06, S, top, frameSide); inner.position.y = .5; g.add(inner);
      const Y = .56, cell = (f, r) => [cellPos(n, S, f), cellPos(n, S, r)];
      const MAT = {
        1: M({ map: wood('tfa', '#4a2c1c', '#1c0f08', 256, 256, 1.6), roughness: .32, clearcoat: .55, clearcoatRoughness: .3 }),
        2: M({ map: wood('tfd', '#f4ead4', '#cdb689', 256, 256, 1.2), roughness: .34, clearcoat: .5, clearcoatRoughness: .3 }),
        gold: M({ color: 0xf0c050, metalness: .7, roughness: .28 }),
      };
      const r0 = Math.min(.42, cs * .4);
      const prof = (h, k) => { const pts = [[0, 0], [k, 0], [k * 1.02, h * .08], [k * .9, h * .2], [k * .62, h * .42], [k * .5, h * .62], [k * .6, h * .74], [k * .48, h * .86], [k * .26, h * .97], [0, h]];
        return new TT.LatheGeometry(pts.map(([a, b]) => new TT.Vector2(Math.max(.001, a), b)), 16); };
      const GEO = { 1: prof(r0 * 2.0, r0), 2: prof(r0 * 2.0, r0), 3: prof(r0 * 2.9, r0 * 1.1) };
      function piece(k) {
        const p = new TT.Group(); p.userData.kind = k;
        p.add(mesh(GEO[k], MAT[k === 1 ? 1 : 2]));
        if (k === 3) {
          const h = r0 * 2.9, band = mesh(new TT.CylinderGeometry(r0 * .44, r0 * .5, r0 * .3, 24, 1, true), MAT.gold); band.position.y = h * .86; band.material.side = TT.DoubleSide; p.add(band);
          for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = mesh(new TT.ConeGeometry(r0 * .1, r0 * .32, 10), MAT.gold); c.position.set(Math.cos(a) * r0 * .44, h * .86 + r0 * .26, Math.sin(a) * r0 * .44); p.add(c); }
        }
        return p;
      }
      g.userData = { top: Y, S, n, cs, cell, piece, mats: MAT };
      if (live) return g;
      const start = '...aaaaa........a................a....d....aa...ddd...aaa.ddkdd.aaa...ddd...aa....d....a................a........aaaaa...';
      const moved = { 16: 13, 40: 46 };   // a couple of opening moves for a lived-in look (cells r*11+c)
      [...start].forEach((ch, i) => {
        if (ch === '.') return; const j = moved[i] ?? i, p = piece(ch === 'a' ? 1 : ch === 'd' ? 2 : 3), [x, z] = cell(j % n, j / n | 0);
        p.position.set(x, Y, z); g.add(p); const sh = contact(r0 * .9); sh.position.set(x, Y + .002, z); g.add(sh);
      });
      return g;
    },
    // Solitaire (Klondike): a green baize mat with a deal in progress — stock, waste, four foundations, seven fanned columns
    solitaire() {
      const TT = T(), g = new TT.Group(), W = 9.4, D = 7.4, cw = 1.04, cd = 1.46, ch = .035, gx = 1.3;
      const felt = canvasTex('solFelt', 512, 512, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 40, w / 2, w / 2, w * .75); gr.addColorStop(0, '#2b7a51'); gr.addColorStop(1, '#14462d'); c.fillStyle = gr; c.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.045)`; c.fillRect(Math.random() * w, Math.random() * w, 1.5, 1.5); } });
      g.add(mesh(RB(W + .5, .5, D + .5, .25, 3), M({ map: wood('solRim', '#6a3f22', '#3a2010'), roughness: .45, clearcoat: .4 }), 0, .25, 0));
      g.add(slab(W, .08, D, M({ map: felt, roughness: .95, bump: false }), M({ color: 0x1d5a3a })).translateY(.5));
      const SUIT = ['♠', '♥', '♦', '♣'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      const face = (r, s) => canvasTex('solC' + r + s, 160, 224, (c, w, h) => {
        c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, w, h); const red = s === 1 || s === 2; c.fillStyle = red ? '#c0232e' : '#1f1f26';
        c.font = 'bold 44px Georgia, serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(RK[r - 1], 12, 10); c.font = '34px serif'; c.fillText(SUIT[s], 14, 56);
        if (r > 10) { c.strokeStyle = '#a8873f'; c.lineWidth = 4; c.strokeRect(40, 36, 80, 152); c.font = 'italic bold 70px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(RK[r - 1], 80, 112); }
        else { c.font = '96px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(SUIT[s], 84, 128); }
      });
      const back = canvasTex('solBack', 160, 224, (c, w, h) => { c.fillStyle = '#9b1c2b'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; for (let i = -h; i < w + h; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } c.strokeStyle = '#fbf3e2'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20); });
      const edge = M({ color: 0xf2ead8, roughness: .6 }), mb = M({ map: back, roughness: .5, bump: false });
      const card = (r, s, up, x, z, y) => { const top = up ? M({ map: face(r, s), roughness: .45, bump: false }) : mb; const m = mesh(RB(cw, ch, cd, .012, 1), [edge, edge, top, mb, edge, edge], x, y, z); g.add(m); return m; };
      const X0 = -3 * gx, Z0 = -D / 2 + .25 + cd / 2, Y = .56;
      for (let k = 0; k < 6; k++) card(1, 0, false, X0, Z0, Y + k * ch);                  // stock
      card(7, 1, true, X0 + gx, Z0, Y); card(4, 3, true, X0 + gx + .22, Z0, Y + ch); card(9, 2, true, X0 + gx + .44, Z0, Y + 2 * ch);   // waste (draw 3)
      [[2, 0], [1, 1], [3, 2], [0, 3]].forEach(([n, s], i) => { for (let k = 1; k <= n; k++) card(k, s, true, X0 + (3 + i) * gx, Z0, Y + k * ch); });   // foundations
      const COLS = [[[13, 3]], [[12, 1], [11, 0]], [[10, 2]], [[13, 1], [12, 3], [11, 2]], [[8, 0], [7, 1]], [[5, 3]], [[13, 0], [12, 2], [11, 3], [10, 1]]];
      COLS.forEach((up, i) => {
        let z = Z0 + cd + .35, y = Y;
        for (let k = 0; k < i; k++) { card(1, 0, false, X0 + i * gx, z, y); z += .14; y += ch; }
        up.forEach(([r, s]) => { card(r, s, true, X0 + i * gx, z, y); z += .38; y += ch; });
      });
      // one card lifted in mid-move
      const fly = card(6, 1, true, X0 + 5.5 * gx, Z0 + cd + 1.6, 1.7); fly.rotation.set(-.35, .2, .12);
      return g;
    },
    slither() {   // すうじループ (2026-12-04): a chunky night-glass tablet showing a 6×6 board — dots, numbers and the loop half drawn in
      // neon (raised glossy tubes over a painted glow), teal bars at the top and bottom like the game's screen
      const TT = T(), g = new TT.Group(), W = 7.2, D = 9.2, H = .5, N = 6;
      const face = canvasTex('slTab', 512, 656, (c, w, h) => {
        c.fillStyle = '#0b1820'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#1d3a48'; c.fillRect(0, 0, w, 96); c.fillRect(28, h - 92, w - 56, 64);
        c.fillStyle = '#7fe0d0'; c.font = '600 22px Jost, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('LEVEL', w * .38, 40); c.fillText('STAGE', w * .62, 40);
        c.fillStyle = '#eef6f8'; c.font = '600 36px Jost, Arial, sans-serif'; c.fillText('4', w * .38, 82); c.fillText('7', w * .62, 82);
        const u = 64, ox = (w - u * N) / 2, oy = 132, clue = '3.2.1..1.3.22.0..21.3.12...2.3..2.13';
        c.fillStyle = '#8fb3c4'; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { c.beginPath(); c.arc(ox + x * u, oy + y * u, 3.6, 0, 7); c.fill(); }
        c.fillStyle = '#e8eff2'; c.font = '600 38px Jost, Arial, sans-serif'; c.textBaseline = 'middle';
        for (let i = 0; i < N * N; i++) if (clue[i] !== '.') c.fillText(clue[i], ox + (i % N + .5) * u, oy + ((i / N | 0) + .55) * u);
        const path = [[0, 0], [2, 0], [2, 1], [4, 1], [4, 0], [6, 0], [6, 3], [5, 3], [5, 5]];
        c.lineCap = 'round'; c.lineJoin = 'round';
        for (const [lw, col] of [[22, 'rgba(111,180,255,.18)'], [12, 'rgba(111,180,255,.45)'], [7, '#6fb4ff'], [2.4, '#e6f4ff']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); path.forEach(([x, y], k) => (k ? c.lineTo : c.moveTo).call(c, ox + x * u, oy + y * u)); c.stroke(); }
      });
      const side = M({ color: 0x15262f, roughness: .3, clearcoat: .7 });
      g.add(mesh(RB(W, H, D, .45, 3), [side, side, M({ map: face, roughness: .25, clearcoat: .8, bump: false }), side, side, side], 0, H / 2, 0));
      return g;
    },
    mines() {   // はちみつスイーパー (2026-12-07 the simple showcase; 2026-12-09 ユーザー「他の盤と比べて小さい＆盤のディティールが弱いので
      // もっと凝ったものに。蜂のキャラはそのまま」): a beehive frame of honey wood — six mitred boards with their grain running along
      // each side, two thin honey-gold inlay lines, engraved bees and flowers at the sides' middles and little inlaid combs at the
      // corners — on a darker plinth; inside it a real comb of 61 cells (one wax lattice with rounded walls): opened cells sunk below
      // the walls on pale honey with the bee counts in the game's inks, the rest still capped with glossy domed honey (bubbles and a
      // sheen painted in), the game's blue-violet flowers on the marked caps. Honey runs over the frame's edge in a few places and
      // pools on the plinth, a grooved wooden honey dipper rests on the frame in its own little pool, two lumps of beeswax sit at
      // the back corners, and the round striped bee (the same as before) hovers over the comb with its dotted flight behind it
      const TT = T(), g = new TT.Group(), s = .66, R = 4, sq = Math.sqrt(3), D60 = Math.PI / 3;
      const at = (q, r) => [s * sq * (q + r / 2), s * 1.5 * r];
      const cells = []; for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) if (Math.abs(q + r) <= R) cells.push([q, r]);
      const key = (q, r) => q + ',' + r, NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
      const bees = new Set(['-3,0', '-2,2', '-1,-1', '0,-3', '1,1', '2,-2', '3,0', '-1,3', '2,1', '-4,4', '0,2', '-2,-1']);
      const flags = new Set(['-1,-1', '0,-3', '1,1', '2,-2', '2,1', '0,2']);
      const capped = q => (q[0] * 2 + q[1] < -2) || bees.has(key(q[0], q[1]));
      // sizes: the comb's hexagon (its apothem clears the outer cells' points), the frame round it, the plinth under both
      const RCa = 1.5 * s * R + s + .14, RC = RCa / (sq / 2), FW = .74, RF = (RCa + FW) / (sq / 2), RP = RF + .3 / (sq / 2);
      const Y_PL = .3, Y_TOP = 1.0, Y_WALL = .9, Y_FLOOR = .75;
      const hexPath = (P, rad, rot = 0, cx = 0, cy = 0) => { for (let k = 0; k <= 6; k++) { const a = rot + k * D60, x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad; k ? P.lineTo(x, y) : P.moveTo(x, y); } return P; };
      const flat = (geo, m, y) => { const me = mesh(geo, m, 0, y, 0); me.rotation.x = -Math.PI / 2; return me; };   // (shape x–y → world x, −z; the extrusion goes up)
      const ext = (sh, depth, bv, seg = 2) => new TT.ExtrudeGeometry(sh, { depth, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelSegments: seg, curveSegments: 6 });
      // ---- the frame's top: honey wood, its grain along each side, mitred at the corners, inlay and carving (planar UVs, world units)
      const frameTop = canvasTex('mnFrame', 1024, 1024, (c, w, h) => {
        const k = w / (2 * RF), P = (rad, a) => [w / 2 + Math.cos(a) * rad * k, h / 2 - Math.sin(a) * rad * k];
        let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        c.fillStyle = '#c99257'; c.fillRect(0, 0, w, h);
        for (let e = 0; e < 6; e++) {
          const a0 = e * D60, a1 = a0 + D60, o0 = P(RF + .1, a0), o1 = P(RF + .1, a1), i1 = P(RC - .1, a1), i0 = P(RC - .1, a0);
          c.save(); c.beginPath(); c.moveTo(...o0); c.lineTo(...o1); c.lineTo(...i1); c.lineTo(...i0); c.closePath(); c.clip();
          const m = P((RC + RF) / 2 * Math.cos(Math.PI / 6), a0 + Math.PI / 6), dir = Math.atan2(o1[1] - o0[1], o1[0] - o0[0]);
          c.translate(...m); c.rotate(dir); const L = RF * k * 1.1, bw = FW * k * .75;
          const sh = 205 + rnd() * 14, gr = c.createLinearGradient(0, -bw, 0, bw);   // (each board a hair different)
          gr.addColorStop(0, `rgb(${sh - 18},${sh * .7 - 18 | 0},${sh * .41 - 10 | 0})`); gr.addColorStop(.5, `rgb(${sh},${sh * .7 | 0},${sh * .41 | 0})`); gr.addColorStop(1, `rgb(${sh - 24},${sh * .7 - 24 | 0},${sh * .41 - 14 | 0})`);
          c.fillStyle = gr; c.fillRect(-L, -bw, 2 * L, 2 * bw);
          for (let i = 0; i < 110; i++) {   // the grain: long wavy fibres, a few darker latewood lines
            const y0 = (rnd() * 2 - 1) * bw, amp = 1 + rnd() * 3, f = .004 + rnd() * .01, ph = rnd() * 6, dark = rnd() < .22;
            c.strokeStyle = dark ? `rgba(107,67,32,${.25 + rnd() * .25})` : `rgba(${rnd() < .5 ? '120,74,34' : '236,190,120'},${.08 + rnd() * .14})`; c.lineWidth = dark ? 1 + rnd() * 1.4 : .6 + rnd() * 1.6;
            c.beginPath(); for (let x = -L; x <= L; x += 12) { const y = y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1 + ph * 2) * amp * .3; x === -L ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
          }
          if (e % 2) { const kx = (rnd() - .5) * L * .5, ky = (rnd() - .5) * bw * .5; for (let r = 3; r < 16; r += 3) { c.strokeStyle = `rgba(107,67,32,${.35 - r * .015})`; c.lineWidth = 1.2; c.beginPath(); c.ellipse(kx, ky, r * 2.4, r * .8, 0, 0, 7); c.stroke(); } }   // a small knot
          c.restore();
        }
        // the mitres: a dark joint and a light edge beside it
        for (let e = 0; e < 6; e++) { const a = e * D60, A = P(RC - .05, a), B = P(RF + .05, a); c.strokeStyle = 'rgba(70,38,12,.7)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); c.strokeStyle = 'rgba(255,236,196,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(A[0] + 2, A[1] + 1); c.lineTo(B[0] + 2, B[1] + 1); c.stroke(); }
        // two inlay lines of honey-gold wood, a little in from each edge
        [RC + .15 / (sq / 2), RF - .15 / (sq / 2)].forEach(rad => { c.beginPath(); for (let e = 0; e <= 6; e++) { const p = P(rad, e * D60); e ? c.lineTo(...p) : c.moveTo(...p); } c.closePath();
          c.strokeStyle = 'rgba(90,50,16,.55)'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#efbb4e'; c.lineWidth = 4; c.stroke(); c.strokeStyle = 'rgba(255,240,190,.55)'; c.lineWidth = 1.2; c.stroke(); });
        const u = FW * k * .17;
        const engrave = (draw) => { c.save(); c.translate(1.4, 1.6); c.fillStyle = 'rgba(255,232,180,.38)'; c.strokeStyle = 'rgba(255,232,180,.38)'; draw(); c.restore(); c.fillStyle = 'rgba(78,42,14,.62)'; c.strokeStyle = 'rgba(78,42,14,.62)'; draw(); };
        const beeMark = () => { c.lineWidth = .32 * u; c.beginPath(); c.ellipse(0, .25 * u, 1.05 * u, .7 * u, 0, 0, 7); c.fill();
          [-1, 1].forEach(sx => { c.beginPath(); c.ellipse(sx * .62 * u, -.78 * u, .55 * u, .36 * u, sx * -.5, 0, 7); c.stroke(); });
          c.beginPath(); c.arc(-1.45 * u, .1 * u, .42 * u, 0, 7); c.fill(); c.beginPath(); c.moveTo(1.05 * u, .25 * u); c.lineTo(1.6 * u, .25 * u); c.stroke(); };
        const beeBands = () => { c.lineWidth = .26 * u; [-.15, .4].forEach(x => { c.beginPath(); c.moveTo(x * u, -.38 * u); c.lineTo(x * u, .88 * u); c.stroke(); }); };
        const flowerMark = () => { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.arc(Math.cos(a) * .75 * u, Math.sin(a) * .75 * u, .52 * u, 0, 7); c.fill(); } };
        for (let e = 0; e < 6; e++) {   // the sides' middles: an engraved bee and flower in turn, upright to someone at that side
          const a = e * D60 + Math.PI / 6, p = P((RC + RF) / 2 * Math.cos(Math.PI / 6), a);
          c.save(); c.translate(...p); c.rotate(-a + Math.PI / 2);
          if (e % 2) { engrave(beeMark); c.strokeStyle = '#d9a95e'; beeBands(); }
          else { engrave(flowerMark); c.fillStyle = '#efbb4e'; c.beginPath(); c.arc(0, 0, .42 * u, 0, 7); c.fill(); c.strokeStyle = 'rgba(78,42,14,.7)'; c.lineWidth = 1.4; c.stroke(); }
          [-1, 1].forEach(sx => { c.save(); c.translate(sx * 3.4 * u, 0); for (let j = 0; j < 3; j++) { c.fillStyle = 'rgba(78,42,14,.5)'; c.beginPath(); c.arc(sx * j * .7 * u, 0, .14 * u, 0, 7); c.fill(); } c.restore(); });   // (a dotted flight either side)
          c.restore();
        }
        for (let e = 0; e < 6; e++) {   // the corners: a little inlaid comb of seven gold cells
          const p = P((RC + RF) / 2, e * D60), cr = .5 * u;
          c.save(); c.translate(...p); c.rotate(-e * D60);
          [[0, 0], ...[0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * D60 + Math.PI / 6) * cr * sq, Math.sin(i * D60 + Math.PI / 6) * cr * sq])].forEach(([x, y], i) => {
            c.beginPath(); hexPath(c, cr * .92, Math.PI / 6, x, y); c.fillStyle = i ? '#e7ad45' : '#f4c862'; c.fill(); c.strokeStyle = 'rgba(78,42,14,.7)'; c.lineWidth = 1.6; c.stroke(); });
          c.restore();
        }
      });
      frameTop.repeat.set(1 / (2 * RF), 1 / (2 * RF)); frameTop.offset.set(.5, .5);
      // (2026-12-09 ユーザー「部分的にぐちゃっとなってる」: the sides took ExtrudeGeometry's own UVs, the grain smeared and swirled across
      // the faces) the sides of the frame and the plinth: a straight, quiet grain (toned down as icons3d's softWood) laid along the
      // hexagon — u is the distance round its edge (continuous at the corners), v the height, both in world units
      const grain = (key, A, B, D) => canvasTex(key, 512, 128, (c, w, h) => { let sd = key.length * 7 + 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, A); gr.addColorStop(.5, B); gr.addColorStop(1, A); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) { const y0 = rnd() * h, amp = .6 + rnd() * 1.8, k = 1 + (rnd() * 3 | 0), ph = rnd() * 6, dark = rnd() < .3;   // (whole waves across the width: it tiles)
          c.strokeStyle = dark ? `rgba(${D},${.18 + rnd() * .2})` : `rgba(255,228,180,${.05 + rnd() * .08})`; c.lineWidth = dark ? .8 + rnd() : .6 + rnd() * 1.4;
          c.beginPath(); for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x / w * Math.PI * 2 * k + ph) * amp; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }, 1);
      const sideUV = (geo) => {   // the side group (1) of a hexagonal extrusion: non-indexed, its faces sorted to their side by their middle
        const P = geo.attributes.position, UV = geo.attributes.uv, gp = geo.groups.find(x => x.materialIndex === 1); if (!gp) return geo;
        for (let i = gp.start; i < gp.start + gp.count; i += 3) {
          let cx = 0, cy = 0; for (let j = 0; j < 3; j++) { cx += P.getX(i + j) / 3; cy += P.getY(i + j) / 3; }
          const k = Math.floor((((Math.atan2(cy, cx) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / D60), m = (k + .5) * D60, L = (cx * Math.cos(m) + cy * Math.sin(m)) / (sq / 2);
          for (let j = 0; j < 3; j++) UV.setXY(i + j, (k * L + L / 2 + P.getX(i + j) * -Math.sin(m) + P.getY(i + j) * Math.cos(m)) * .5, P.getZ(i + j) * .9 + .1);
        }
        UV.needsUpdate = true; return geo; };
      const frameSide = M({ map: grain('mnGrF', '#b97f44', '#c88f52', '96,56,22'), roughness: .5, clearcoat: .35, clearcoatRoughness: .4, bumpScale: .004 });
      const frameM = M({ map: frameTop, roughness: .48, clearcoat: .4, clearcoatRoughness: .35, bumpScale: .006 });
      // the plinth (darker wood) and the frame
      const plinthM = M({ map: grain('mnGrP', '#7a4a22', '#8a5629', '50,26,8'), roughness: .5, clearcoat: .3, bumpScale: .004 });
      g.add(flat(sideUV(ext(hexPath(new TT.Shape(), RP - .05), Y_PL - .1, .05)), plinthM, .05));
      { const sh = hexPath(new TT.Shape(), RF - .05); sh.holes.push(hexPath(new TT.Path(), RC + .05)); g.add(flat(sideUV(ext(sh, Y_TOP - Y_PL - .1, .05, 2)), [frameM, frameSide], Y_PL + .05)); }
      // the comb: a bed under it, then one wax lattice with a hole for each cell
      const waxT = canvasTex('mnWax', 256, 256, (c, w, h) => { c.fillStyle = '#eaae42'; c.fillRect(0, 0, w, h); let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 50, gr = c.createRadialGradient(x, y, 0, x, y, r); const l = rnd() < .55; gr.addColorStop(0, l ? 'rgba(255,214,120,.16)' : 'rgba(196,124,26,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); } }, 1);   // (soft wax: slow, faint mottling)
      waxT.repeat.set(.35, .35);
      const wallM = M({ map: waxT, roughness: .3, clearcoat: .6, clearcoatRoughness: .2, bump: false });
      g.add(flat(ext(hexPath(new TT.Shape(), RC + .02), .06, 0), M({ color: 0xa8660f, roughness: .6 }), .5));
      { const sh = hexPath(new TT.Shape(), RC + .04); cells.forEach(([q, r]) => { const [x, z] = at(q, r); sh.holes.push(hexPath(new TT.Path(), s * .86, Math.PI / 6, x, -z)); });
        g.add(flat(ext(sh, Y_WALL - .58 - .02, .02, 1), wallM, .58)); }
      // opened cells: pale honey sunk below the walls, a soft shade round the edge, the count in the game's ink (planar UVs: upright
      // from the front)
      const NUMC = ['', '#1f54a6', '#2a7530', '#b9381f', '#3a2c90', '#862a16', '#0d6f6d'], fr = s * .87;
      // (one picture holds every count, 4 × 2 tiles: the opened cells are one material, so one draw; each count its own flat hexagon —
      // only its top is ever seen — with UVs into its tile, kept a little in from the tile's edge so the mipmaps don't bleed)
      const floorT = canvasTex('mnFloors', 512, 256, (c) => { for (let n = 0; n < 7; n++) { c.save(); c.translate((n % 4) * 128 + 64, (n / 4 | 0) * 128 + 64);
        const gr = c.createRadialGradient(0, 0, 15, 0, 0, 67); gr.addColorStop(0, '#fdf0c6'); gr.addColorStop(.7, '#f8e3a8'); gr.addColorStop(1, '#e8c477'); c.fillStyle = gr; c.fillRect(-64, -64, 128, 128);
        if (n) { c.font = '800 76px Jost, Nunito, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = 'rgba(255,252,240,.9)'; c.strokeText(String(n), 0, 4); c.fillStyle = NUMC[n]; c.fillText(String(n), 0, 4); }
        c.restore(); } });
      const floorM = M({ map: floorT, roughness: .62, bump: false }), floorGeo = {};
      const floorOf = n => floorGeo[n] || (floorGeo[n] = (() => { const ge = new TT.ShapeGeometry(hexPath(new TT.Shape(), fr, Math.PI / 6)), P = ge.attributes.position, UV = ge.attributes.uv;
        for (let i = 0; i < P.count; i++) UV.setXY(i, ((n % 4) + .5 + P.getX(i) / (2 * fr) * .9) / 4, (1 - (n / 4 | 0) + .5 + P.getY(i) / (2 * fr) * .9) / 2);
        return ge; })());
      // capped cells: a domed cap of glossy honey, deeper at its edge, a few bubbles and a sheen painted in
      // (a six-sided lathe: the hexagon's points along ±z like the holes, its edge rounded over in four steps, no bottom — it sits in
      // its hole — 48 triangles; UVs planar from above, the picture's top to the far side)
      const capR = s * .86 - .01, capGeo = new TT.LatheGeometry([[1, .77], [1, .9], [.97, .945], [.88, .975], [.66, .993], [0, 1]].map(([a, b]) => new TT.Vector2(Math.max(.001, a * capR), b)), 6);
      { const P = capGeo.attributes.position, UV = capGeo.attributes.uv; for (let i = 0; i < P.count; i++) UV.setXY(i, P.getX(i) / (2 * capR) + .5, -P.getZ(i) / (2 * capR) + .5); }
      const capT = canvasTex('mnCap', 128, 128, (c, w, h) => { const gr = c.createRadialGradient(w * .42, h * .38, w * .04, w / 2, h / 2, w * .55); gr.addColorStop(0, '#ffe08a'); gr.addColorStop(.55, '#f7bc3c'); gr.addColorStop(1, '#d98d18'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        [[.62, .64, 4], [.7, .56, 2.6], [.36, .66, 3], [.58, .3, 2]].forEach(([x, y, r]) => { c.fillStyle = 'rgba(255,250,228,.75)'; c.beginPath(); c.arc(x * w, y * h, r, 0, 7); c.fill(); c.fillStyle = 'rgba(160,90,10,.35)'; c.beginPath(); c.arc(x * w + r * .4, y * h + r * .4, r * .55, 0, 7); c.fill(); });
        c.strokeStyle = 'rgba(255,248,214,.55)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, h / 2, w * .3, Math.PI * 1.05, Math.PI * 1.45); c.stroke(); });
      const capM = M({ map: capT, roughness: .16, clearcoat: 1, clearcoatRoughness: .06, bump: false });
      // the flower on a marked cap: the game's five blue-violet petals, a yellow heart, a leaf
      const petalM = M({ color: 0x8e9cf6, roughness: .45, clearcoat: .3 }), heartM = M({ color: 0xffc62a, roughness: .35 }), leafM = M({ color: 0x5f9a3e, roughness: .5 });
      const petalGeo = new TT.SphereGeometry(.15, 8, 4), heartGeo = new TT.SphereGeometry(.1, 10, 5), leafGeo = new TT.SphereGeometry(.15, 8, 4);
      cells.forEach(([q, r]) => {
        const [x, z] = at(q, r), k = key(q, r);
        if (capped([q, r])) {
          g.add(mesh(capGeo, capM, x, 0, z));
          if (flags.has(k)) {
            const fl = new TT.Group(), lf = mesh(leafGeo, leafM, .2, -.02, .16); lf.scale.set(1.1, .22, .5); lf.rotation.y = -.7; fl.add(lf);
            for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, p = mesh(petalGeo, petalM, Math.cos(a) * .17, 0, Math.sin(a) * .17); p.scale.set(1, .32, .9); p.rotation.y = -a; fl.add(p); }
            const ht = mesh(heartGeo, heartM, 0, .035, 0); ht.scale.y = .55; fl.add(ht);
            fl.position.set(x, Y_TOP + .05, z); fl.rotation.y = (q * 7 + r * 3) * .4; g.add(fl);
          }
        } else {
          const n = NB.filter(([dq, dr]) => bees.has(key(q + dq, r + dr))).length, fm = mesh(floorOf(n), floorM, x, Y_FLOOR, z); fm.rotation.x = -Math.PI / 2; g.add(fm);
        }
      });
      // honey: running over the frame's edge, pooling on the plinth
      const honey = M({ color: 0xeca41e, roughness: .1, clearcoat: 1, clearcoatRoughness: .04 });
      const sph = new TT.SphereGeometry(1, 12, 6), RFa = RF * sq / 2;
      [[1, .1, .5], [2, -.35, .3], [4, .25, .72], [5, -.15, .42]].forEach(([e, t, L]) => {
        const f = e * D60 + Math.PI / 6, nx = Math.cos(f), nz = -Math.sin(f), tx = -Math.sin(f), tz = -Math.cos(f), px = nx * RFa + tx * t * RF, pz = nz * RFa + tz * t * RF;
        // (a tongue of honey on the frame's top, curling over its edge, a run down the face — half sunk into it, so it hugs the wood —
        // and a bead at its end; the longest reaches the plinth and spreads in a small pool on its ledge)
        const top = mesh(sph, honey, px - nx * .16, Y_TOP + .005, pz - nz * .16); top.scale.set(.15, .018, .12); top.rotation.y = f; g.add(top);
        const lip = mesh(sph, honey, px - nx * .01, Y_TOP - .03, pz - nz * .01); lip.scale.set(.07, .05, .08); lip.rotation.y = f; g.add(lip);
        const run = mesh(new TT.CapsuleGeometry(.05, L, 4, 10), honey, px + nx * .005, Y_TOP - .05 - L / 2, pz + nz * .005); run.scale.z = .8; run.rotation.y = f; g.add(run);
        const bulb = mesh(sph, honey, px + nx * .02, Y_TOP - .08 - L, pz + nz * .02); bulb.scale.set(.075, .09, .075); g.add(bulb);
        if (Y_TOP - .1 - L < Y_PL + .12) [[.1, 0, .14, .1], [.16, .09, .08, .07]].forEach(([dn, dt, a, b]) => { const pool = mesh(sph, honey, px + nx * dn + tx * dt, Y_PL + .003, pz + nz * dn + tz * dt); pool.scale.set(b, .025, a); pool.rotation.y = f; g.add(pool); });
      });
      // the honey dipper, lying on the front-right side of the frame in a little pool of its own
      { const dw = M({ map: wood('mnDip', '#e2b273', '#a8743c', 256, 256, 2), roughness: .45, clearcoat: .3 }), dp = new TT.Group();
        const prof = [[0, -.26], [.06, -.26], [.12, -.23], [.14, -.18], [.1, -.15], [.15, -.11], [.15, -.06], [.1, -.03], [.15, .01], [.15, .06], [.1, .09], [.14, .13], [.14, .17], [.09, .21], [.06, .26], [.05, .3]];
        const head = mesh(new TT.LatheGeometry(prof.map(([a, b]) => new TT.Vector2(Math.max(.001, a), b)), 20), dw); head.rotation.z = -Math.PI / 2; dp.add(head);
        const hd = mesh(new TT.CylinderGeometry(.045, .05, 1.5, 12), dw, 1.05, 0, 0); hd.rotation.z = -Math.PI / 2; dp.add(hd);
        dp.add(mesh(new TT.SphereGeometry(.075, 14, 10), dw, 1.82, 0, 0));
        const glob = mesh(sph, honey, -.17, -.03, 0); glob.scale.set(.13, .15, .16); dp.add(glob);
        const f = -Math.PI / 6, dm = (RCa + RF * sq / 2) / 2, nx = Math.cos(f), nz = -Math.sin(f), tx = -Math.sin(f), tz = -Math.cos(f);
        dp.position.set(nx * dm - tx * .75, Y_TOP + .15, nz * dm - tz * .75); dp.rotation.set(0, Math.atan2(-tz, tx) + .08, -Math.asin(.075 / 1.82)); g.add(dp);
        const pool = mesh(sph, honey, nx * dm - tx * .9, Y_TOP + .005, nz * dm - tz * .9); pool.scale.set(.3, .03, .22); pool.rotation.y = Math.atan2(-tz, tx); g.add(pool);
      }
      // two lumps of beeswax at the back corners
      { const wm = M({ color: 0xf6dc8c, roughness: .55, clearcoat: .2 }), wg = new TT.IcosahedronGeometry(.24, 1);
        [[2, .9, .3], [4, 1.1, -.4]].forEach(([e, sc, ry]) => { const a = e * D60, d = (RC + RF) / 2 * .97, w = mesh(wg, wm, Math.cos(a) * d, Y_TOP + .09 * sc, -Math.sin(a) * d); w.scale.set(sc, .55 * sc, .8 * sc); w.rotation.y = ry; g.add(w);
          const w2 = mesh(wg, wm, Math.cos(a) * d + .28, Y_TOP + .05, -Math.sin(a) * d + .18); w2.scale.setScalar(.45 * sc); w2.scale.y *= .6; g.add(w2); }); }
      // the bee: a round yellow body with two black bands, bead eyes, pink cheeks, a smile, two glassy wings and feelers
      const bee = new TT.Group(), yel = M({ color: 0xffd23f, roughness: .3, clearcoat: .7 }), blk = M({ color: 0x2a2118, roughness: .4 });
      const body = mesh(new TT.SphereGeometry(.5, 24, 16), yel); body.scale.set(1.15, 1, 1); bee.add(body);
      [-.06, -.34].forEach(x => { const r = .5 * Math.sqrt(1 - (x / .575) ** 2) + .012, b = mesh(new TT.CylinderGeometry(r, r, .13, 28), blk, x, 0, 0); b.rotation.z = Math.PI / 2; bee.add(b); });
      const st = mesh(new TT.ConeGeometry(.09, .22, 12), blk, -.66, 0, 0); st.rotation.z = Math.PI / 2; bee.add(st);
      [-.17, .17].forEach(z => { const e = mesh(new TT.SphereGeometry(.065, 12, 8), blk, .5, .1, z); bee.add(e); const ck = mesh(new TT.SphereGeometry(.07, 12, 8), M({ color: 0xff9aa8, roughness: .6 }), .47, -.06, z * 1.55); ck.scale.set(.5, .6, 1); bee.add(ck); });
      const smile = mesh(new TT.TorusGeometry(.08, .016, 6, 16, Math.PI), blk, .56, -.02, 0); smile.rotation.set(0, Math.PI / 2, Math.PI); bee.add(smile);
      const wing = M({ color: 0xeaf6ff, roughness: .15, transparent: true, opacity: .72, clearcoat: 1 });
      [-1, 1].forEach(sd => { const w = mesh(new TT.SphereGeometry(.34, 16, 10), wing, -.08, .45, sd * .22); w.scale.set(1, .25, .62); w.rotation.x = sd * .45; w.castShadow = false; bee.add(w); });
      [-1, 1].forEach(sd => { const a = mesh(new TT.CylinderGeometry(.018, .018, .34, 6), blk, .36, .5, sd * .14); a.rotation.set(sd * .35, 0, -.55); bee.add(a); bee.add(mesh(new TT.SphereGeometry(.05, 10, 8), blk, .46, .65, sd * .2)); });
      const BX = 1.2, BY = 2.5, BZ = .9; bee.scale.setScalar(1.2); bee.position.set(BX, BY, BZ); bee.rotation.y = -2.3; bee.rotation.z = .12; g.add(bee);
      // its flight: a dotted loop behind it (as the game's page draws it)
      { const dm = M({ color: 0xfff1c8, roughness: .5 }), dg = new TT.IcosahedronGeometry(.045, 0);
        for (let i = 0; i < 16; i++) { const t = .1 + i * .062, a = t * Math.PI * 2.1, x = BX + .85 + t * 2.6 - Math.sin(a) * .55, z = BZ - .5 - t * 2.4 + (1 - Math.cos(a)) * .25, y = BY - .1 + Math.sin(t * Math.PI) * .45 - t * .5;
          const d = mesh(dg, dm, x, y, z); d.castShadow = false; g.add(d); } }
      g.userData.viewK = .8;   // (a hexagon: no corners swing out as it turns — framed a little closer than its box says, see boardR)
      return g;
    },
    blackhole() {   // ヴォイドスコープ (2026-12-08, the simple showcase as the other puzzles; 2026-12-08 ユーザー「もう少しゴージャスに、盤の中の
      // 宇宙みたいなイメージに」): a brass-and-enamel observatory box whose middle is a deep well of space — a nebula and a band of stars on its
      // floor (lit from within), stars floating at every depth, a glass plate over it with the 6 × 6 chart engraved — and in that space the
      // three black holes, each a black ball in a tilted disc of hot light with its ring of bent light round it, and one ray, lit, bending
      // twice. On the rim, 24 turned-brass lamps under glass domes show what each ray did (H dark ring · R the turn-back arrow · a pair of
      // coloured numbers for a ray that came out elsewhere); compass roses at the corners, a degree scale engraved in gold round the well.
      // (the outcomes are the game's own: puzzle/blackhole/engine.js on holes 12, 28 and 35 — 6 × 6, cells numbered across)
      const TT = T(), g = new TT.Group(), N = 6, u = 1.1, F = N * u, LR = F / 2 + .86, W = F + 3.1, WH = F / 2 + .12, TOP = .4, FLOOR = .05;
      let s0 = 7; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
      // value noise for the nebula (fbm, warped)
      const L = 32, lat = Array.from({ length: L * L }, rnd), lat2 = Array.from({ length: L * L }, rnd);
      const vn = (a, x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, uu = fx * fx * (3 - 2 * fx), vv = fy * fy * (3 - 2 * fy), x0 = ((xi % L) + L) % L, y0 = ((yi % L) + L) % L, x1 = (x0 + 1) % L, y1 = (y0 + 1) % L, p = a[y0 * L + x0], q = a[y0 * L + x1], r = a[y1 * L + x0], s = a[y1 * L + x1]; return p + (q - p) * uu + (r - p) * vv + (p - q - r + s) * uu * vv; };
      const fbm = (a, x, y, o) => { let s = 0, w = .5, f = 1, n = 0; for (let k = 0; k < o; k++) { s += w * vn(a, x * f + k * 17.3, y * f + k * 9.1); n += w; w *= .5; f *= 2.03; } return s / n; };
      const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      // the floor of the well: deep space
      const space = canvasTex('bhSpace2', 1024, 1024, (c, w, h) => {
        const gr = c.createRadialGradient(w * .5, h * .5, w * .05, w / 2, h / 2, w * .72); gr.addColorStop(0, '#1d1846'); gr.addColorStop(1, '#07061a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        const S = 200, nc = document.createElement('canvas'); nc.width = nc.height = S; const nx = nc.getContext('2d'), id = nx.createImageData(S, S);
        const A = [[150, 84, 232], [70, 104, 242], [52, 184, 214], [214, 72, 178]];
        for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
          const x = i / S * 3.4, y = j / S * 3.4, wx = fbm(lat2, x + 3.1, y + 1.7, 3), wy = fbm(lat2, x + 8.3, y + 2.9, 3);
          const n = fbm(lat, x + wx * 2.4, y + wy * 2.4, 5), m = fbm(lat2, x * 1.8 - wy * 1.6, y * 1.8 + wx * 1.6, 4);
          // a band of light across the box (the galaxy seen edge on), its clouds coloured by the warp
          const band = Math.exp(-Math.pow(((i - j * .62) / S - .2) / .3, 2)), cl = ss(.38, .8, n) * (.45 + .75 * band);
          const t = (wx * 2.6 + n * 1.4 + i / S * .8) % 4, k0 = Math.floor(t), f = t - k0, ca = A[k0 % 4], cb = A[(k0 + 1) % 4], col = [0, 1, 2].map(q => ca[q] + (cb[q] - ca[q]) * f);
          const dust = ss(.55, .74, m) * ss(.35, .6, n), o = (j * S + i) * 4, a = Math.min(1, cl * .85) * (1 - dust * .8);
          id.data[o] = col[0]; id.data[o + 1] = col[1]; id.data[o + 2] = col[2]; id.data[o + 3] = Math.round(255 * a);
        }
        nx.putImageData(id, 0, 0);
        c.save(); c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'screen'; c.globalAlpha = .8; c.drawImage(nc, 0, 0, w, h); c.restore();
        // the band's bright core, warm
        c.save(); c.translate(w * .55, h * .5); c.rotate(Math.atan2(1, .62)); const bg = c.createLinearGradient(0, -h * .2, 0, h * .2); bg.addColorStop(0, 'rgba(255,214,170,0)'); bg.addColorStop(.5, 'rgba(255,220,180,.16)'); bg.addColorStop(1, 'rgba(255,214,170,0)'); c.fillStyle = bg; c.globalCompositeOperation = 'screen'; c.fillRect(-w, -h * .2, w * 2, h * .4); c.restore();
        // stars: thick in the band, every warmth; the bright ones with a halo and spikes
        const star = (x, y, r, col, a) => { c.fillStyle = `rgba(${col},${a})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
        const cols = ['255,250,240', '200,216,255', '255,222,186', '236,226,255'];
        for (let i = 0; i < 2600; i++) { let x = rnd() * w, y = rnd() * h; if (rnd() < .5) { const t = rnd(), d = (rnd() + rnd() + rnd() - 1.5) * .18; x = (t + d * .85) * w; y = (t * 1.6 - .32 + d) * h * .62 + h * .19; }
          star(x, y, .5 + rnd() * 1.1, cols[i % 4], .25 + rnd() * .6); }
        for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h, r = 1.6 + rnd() * 2.2, col = cols[i % 4], hg = c.createRadialGradient(x, y, 0, x, y, r * 9);
          hg.addColorStop(0, `rgba(${col},.55)`); hg.addColorStop(.2, `rgba(${col},.14)`); hg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = hg; c.fillRect(x - r * 9, y - r * 9, r * 18, r * 18);
          c.strokeStyle = `rgba(${col},.5)`; c.lineWidth = 1.2; const sp = r * (5 + rnd() * 5); c.beginPath(); c.moveTo(x - sp, y); c.lineTo(x + sp, y); c.moveTo(x, y - sp); c.lineTo(x, y + sp); c.stroke(); star(x, y, r, '255,255,255', .95); }
        // two far galaxies: a tilted spiral of dots
        [[.18, .78, 70, .5, '236,214,255'], [.84, .2, 52, -.7, '210,236,255']].forEach(([gx, gy, R, rot, col]) => { c.save(); c.translate(gx * w, gy * h); c.rotate(rot); c.scale(1, .45);
          const cg = c.createRadialGradient(0, 0, 0, 0, 0, R * .5); cg.addColorStop(0, `rgba(${col},.8)`); cg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = cg; c.beginPath(); c.arc(0, 0, R * .5, 0, 7); c.fill();
          for (let i = 0; i < 420; i++) { const arm = i % 2, t = rnd(), a = t * 4.2 + arm * Math.PI + (rnd() - .5) * .5, rr = t * R; star(Math.cos(a) * rr, Math.sin(a) * rr, .6 + rnd(), col, .25 + (1 - t) * .5); }
          c.restore(); });
        // a soft dark edge where the well's walls meet the floor
        const vg = c.createRadialGradient(w / 2, h / 2, w * .36, w / 2, h / 2, w * .72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,8,.65)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
      });
      // the base and the rim (2026-12-09 ユーザー「枠とメモリは宇宙船とか宇宙ステーションをイメージした感じに」): a spacecraft's hull — pale
      // titanium plates with their seams, rivets and a few stencilled markings, round the well a dark instrument strip with its scale lit
      // cyan like a ship's display, a lit cyan line in the hull's edge, and at the corners sensor pods with a ring light
      const lacq = M({ color: 0xd8dbe0, roughness: .85 }), wall = M({ color: 0x0d1018, roughness: .35, metalness: .4 });
      const ti = M({ color: 0xeef0f2, roughness: .82, metalness: 0 }), tiD = M({ color: 0xa9aeb6, roughness: .78, metalness: 0 });   // (white matte paint, a grey for the trims)
      const led = M({ color: 0x3fd8ff, emissive: 0x19c8ff, emissiveIntensity: 1.25, roughness: .3, bump: false }), amb = M({ color: 0xffd08a, emissive: 0xffa53a, emissiveIntensity: 1.4, roughness: .3, bump: false });
      const brass = ti, brassD = tiD;   // (the lamps' cups and rims: the same hull metal)
      g.add(mesh(RB(W, .05, W, .02, 2), lacq, 0, .025, 0));
      const ring = (o, i, r) => { const sh = new TT.Shape(); sh.moveTo(-o + r, -o); sh.lineTo(o - r, -o); sh.quadraticCurveTo(o, -o, o, -o + r); sh.lineTo(o, o - r); sh.quadraticCurveTo(o, o, o - r, o); sh.lineTo(-o + r, o); sh.quadraticCurveTo(-o, o, -o, o - r); sh.lineTo(-o, -o + r); sh.quadraticCurveTo(-o, -o, -o + r, -o);
        const ho = new TT.Path(); ho.moveTo(-i, -i); ho.lineTo(-i, i); ho.lineTo(i, i); ho.lineTo(i, -i); ho.lineTo(-i, -i); sh.holes.push(ho); return sh; };
      // the hull's top (planar UVs in world units; the canvas's top is the far side): its plates and the instrument strip; the second
      // canvas is what glows (the scale, the indicator lights, the markings' light)
      const E0 = WH + .03, E1 = WH + .27, hull = (glow) => (c, w, h) => {
        const k = w / W, X = v => w / 2 + v * k, box = (e, f) => c.fillRect(X(-e), X(-e), 2 * e * k, 2 * e * k);
        c.fillStyle = glow ? '#000' : '#e9ebee'; c.fillRect(0, 0, w, h);
        if (!glow) {
          // (2026-12-09 ユーザー「チタンよりも白い感じ…テカテカしてなくてマット」, with a photo of a spacecraft's white thermal skin): white
          // matte plates, one per lamp along each side, each a hair different; thin grey seams, a few access panels, a fine grain of
          // the paint
          const seams = []; for (let i = 0; i <= N; i++) seams.push((i - N / 2) * u);
          let s = 3; const rr = () => (s = (s * 16807) % 2147483647) / 2147483647;
          for (let a = 0; a < seams.length - 1; a++) for (const sd of [-1, 1]) { const v0 = seams[a], v1 = seams[a + 1], sh = 228 + Math.round(rr() * 16);
            c.fillStyle = `rgb(${sh},${sh + 2},${sh + 4})`; c.fillRect(X(v0), X(sd < 0 ? -W / 2 : E1), (v1 - v0) * k, (W / 2 - E1) * k); c.fillRect(X(sd < 0 ? -W / 2 : E1), X(v0), (W / 2 - E1) * k, (v1 - v0) * k); }
          const id = c.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (rr() - .5) * 7; d[i] += n; d[i + 1] += n; d[i + 2] += n; } c.putImageData(id, 0, 0);
          const seam = (x0, y0, x1, y1) => { c.strokeStyle = 'rgba(110,116,126,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
          seams.forEach(v => { for (const sd of [-1, 1]) { const a = sd < 0 ? -W / 2 : E1, b = sd < 0 ? -E1 : W / 2; seam(X(v), X(a), X(v), X(b)); seam(X(a), X(v), X(b), X(v)); } });
          // access panels: a thin outline with rounded corners and four screws, on a few plates
          for (let i = 0; i < 6; i++) { const sd = i % 4, t = ((i * 37) % N - (N - 1) / 2) * u, dd = (E1 + W / 2) / 2 + .1, x = [t, dd, t, -dd][sd], y = [-dd, t, dd, t][sd], pw = (sd % 2 ? .32 : .62) * k, ph = (sd % 2 ? .62 : .32) * k;
            c.strokeStyle = 'rgba(120,126,136,.6)'; c.lineWidth = 1.4; c.beginPath(); c.roundRect ? c.roundRect(X(x) - pw / 2, X(y) - ph / 2, pw, ph, 6) : c.rect(X(x) - pw / 2, X(y) - ph / 2, pw, ph); c.stroke();
            c.fillStyle = 'rgba(120,126,136,.7)'; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { c.beginPath(); c.arc(X(x) + a * (pw / 2 - 6), X(y) + b * (ph / 2 - 6), 1.8, 0, 7); c.fill(); }); }
          // (2026-12-09 ユーザー「茶金のテープはなくていいかな」: no seam tapes; the outer joint a grey seam like the others)
          { const e = W / 2 - .2; c.strokeStyle = 'rgba(110,116,126,.55)'; c.lineWidth = 1.6; c.strokeRect(X(-e), X(-e), 2 * e * k, 2 * e * k); }
          // stencilled markings, dark grey
          c.fillStyle = 'rgba(70,76,88,.7)'; c.font = '700 20px Jost, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('BH-06 · DEEP FIELD ARRAY', w / 2, X(-W / 2 + .1)); c.fillText('SECTOR 12 · 28 · 35', w / 2, X(W / 2 - .1));
        }
        // the instrument strip round the well: dark glass, its scale lit cyan (every 10th long, every 5th middle), indicator lights
        if (!glow) { c.fillStyle = '#121a26'; box(E1); c.fillStyle = '#0a0f18'; box(E0 + .02); }
        else { c.fillStyle = '#000'; box(E1); }
        c.save(); c.beginPath(); c.rect(0, 0, w, h); c.rect(X(-E0), X(-E0), 2 * E0 * k, 2 * E0 * k); c.clip('evenodd');
        const cy = glow ? 'rgba(90,236,255,1)' : 'rgba(120,236,255,.95)';
        for (let sd = -1; sd <= 1; sd += 2) for (let i = 0; i <= 120; i++) { const v = -E0 + i * 2 * E0 / 120, l = i % 10 === 0 ? .18 : i % 5 === 0 ? .12 : .07, e = E0 + .02;
          c.strokeStyle = cy; c.lineWidth = i % 10 === 0 ? 2.6 : 1.6; c.beginPath(); c.moveTo(X(v), X(sd * e)); c.lineTo(X(v), X(sd * (e + l))); c.stroke(); c.beginPath(); c.moveTo(X(sd * e), X(v)); c.lineTo(X(sd * (e + l)), X(v)); c.stroke(); }
        // the cells' numbers along the scale, like a display's read-out
        c.fillStyle = cy; c.font = '600 15px Jost, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (let i = 0; i < N; i++) { const v = (i - (N - 1) / 2) * u, e = E1 - .05; c.fillText(String.fromCharCode(65 + i), X(v), X(-e)); c.fillText(String(i + 1), X(-e), X(v)); }
        c.restore();
        // small indicator lights on the strip's corners (amber) and a lit line at the hull's edge
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { c.fillStyle = glow ? '#ffb347' : '#ffcf8a'; c.beginPath(); c.arc(X(sx * (E1 - .1)), X(sy * (E1 - .1)), 6, 0, 7); c.fill(); });
        c.strokeStyle = glow ? 'rgba(70,220,255,1)' : 'rgba(150,240,255,1)'; c.lineWidth = 3; c.strokeRect(X(-E1), X(-E1), 2 * E1 * k, 2 * E1 * k);
      };
      const hullT = canvasTex('bhHull', 1024, 1024, hull(false)), hullE = canvasTex('bhHullE', 1024, 1024, hull(true));
      [hullT, hullE].forEach(t => { t.repeat.set(1 / W, 1 / W); t.offset.set(.5, .5); });
      const enM = M({ map: hullT, emissive: 0xffffff, emissiveMap: hullE, emissiveIntensity: 1, metalness: 0, roughness: .84, bump: false });
      const band = new TT.ExtrudeGeometry(ring(W / 2, WH, .35), { depth: TOP - .06, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2, curveSegments: 10 });
      const bm = mesh(band, [enM, wall], 0, .04, 0); bm.rotation.x = -Math.PI / 2; g.add(bm);
      // the hull's edge: a dark metal skirt, a lit cyan line, a titanium cap; the well's lip a thin metal frame with its own cyan glow
      const mould = (o, i, y, d, m, r = .42) => { const ge = new TT.ExtrudeGeometry(ring(o, i, r), { depth: d, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 12 }), me = mesh(ge, m, 0, y, 0); me.rotation.x = -Math.PI / 2; g.add(me); return me; };
      // the skirt wrapped in thermal blanket foil (crinkled, silver-gold), as at the foot of the craft
      const foilT = canvasTex('bhFoil', 512, 512, (c, w, h) => { c.fillStyle = '#ddd6c4'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 26, a = rnd() * 6.28, l = 190 + Math.round(rnd() * 65);
        c.fillStyle = `rgba(${l},${l - 6},${l - 24},.5)`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a + 2.2) * r * .7, y + Math.sin(a + 2.2) * r * .7); c.closePath(); c.fill(); } });
      foilT.wrapS = foilT.wrapT = TT.RepeatWrapping; foilT.repeat.set(.9, .9);
      mould(W / 2 + .3, W / 2 - .02, .02, .2, M({ color: 0xffffff, map: foilT, metalness: .3, roughness: .42, clearcoat: .3, bumpScale: .02 })); mould(W / 2 + .33, W / 2 - .02, .23, .07, led).castShadow = false; mould(W / 2 + .3, W / 2 - .02, .31, .15, ti); mould(W / 2 + .1, W / 2 - .06, .46, .05, tiD);
      { const lip = new TT.ExtrudeGeometry(ring(WH + .1, WH, .04), { depth: .05, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelSegments: 2 }), lm = mesh(lip, tiD, 0, TOP + .02, 0); lm.rotation.x = -Math.PI / 2; g.add(lm);
        const ll = new TT.ExtrudeGeometry(ring(WH + .015, WH - .005, .02), { depth: .012, bevelEnabled: false }), lt = mesh(ll, led, 0, TOP + .075, 0); lt.rotation.x = -Math.PI / 2; lt.castShadow = false; g.add(lt); }
      // the corners: sensor pods (an eight-sided housing, a lit ring, a dark lens)
      const lens = M({ color: 0x0c1420, roughness: .05, metalness: .3, clearcoat: 1 });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => { const x = sx * LR, z = sz * LR;
        const pod = mesh(new TT.CylinderGeometry(.36, .42, .2, 8), ti, x, TOP + .1, z); pod.rotation.y = Math.PI / 8; g.add(pod);
        const rl = mesh(new TT.TorusGeometry(.24, .03, 10, 40), sx * sz > 0 ? led : amb, x, TOP + .205, z); rl.rotation.x = -Math.PI / 2; rl.castShadow = false; g.add(rl);
        const ln = mesh(new TT.SphereGeometry(.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lens, x, TOP + .2, z); ln.scale.y = .55; g.add(ln); });
      // the well: its floor of space (lit from within), stars floating at every depth, the glass plate with the chart engraved
      g.add(mesh(new TT.BoxGeometry(2 * WH, .02, 2 * WH), [wall, wall, M({ map: space, emissive: 0xffffff, emissiveMap: space, emissiveIntensity: .78, roughness: .9, bump: false }), wall, wall, wall], 0, FLOOR, 0));
      const dot = canvasTex('bhDot', 64, 64, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, 'rgba(255,255,255,.7)'); gr.addColorStop(.45, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
      { const n = 260, P = new Float32Array(n * 3), Cc = new Float32Array(n * 3), pal = [[1, .97, .92], [.78, .85, 1], [1, .86, .72], [.95, .82, 1]];
        for (let i = 0; i < n; i++) { P[i * 3] = (rnd() * 2 - 1) * (WH - .1); P[i * 3 + 1] = FLOOR + .05 + rnd() * (TOP - FLOOR - .1); P[i * 3 + 2] = (rnd() * 2 - 1) * (WH - .1); const q = pal[i % 4], b = .55 + rnd() * .45; Cc.set([q[0] * b, q[1] * b, q[2] * b], i * 3); }
        const ge = new TT.BufferGeometry(); ge.setAttribute('position', new TT.BufferAttribute(P, 3)); ge.setAttribute('color', new TT.BufferAttribute(Cc, 3));
        g.add(new TT.Points(ge, new TT.PointsMaterial({ size: .11, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: TT.AdditiveBlending, sizeAttenuation: true }))); }
      const chart = canvasTex('bhChart', 1024, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); const k = w / (2 * WH), o = (WH - F / 2) * k;
        c.strokeStyle = 'rgba(206,196,255,.42)'; c.lineWidth = 2; for (let i = 0; i <= N; i++) { const p = o + i * u * k; c.beginPath(); c.moveTo(o, p); c.lineTo(o + F * k, p); c.stroke(); c.beginPath(); c.moveTo(p, o); c.lineTo(p, o + F * k); c.stroke(); }
        c.strokeStyle = 'rgba(255,226,170,.8)'; c.lineWidth = 2.6; for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) { const x = o + i * u * k, y = o + j * u * k, d = 9; c.beginPath(); c.moveTo(x - d, y); c.lineTo(x + d, y); c.moveTo(x, y - d); c.lineTo(x, y + d); c.stroke(); } });
      const glass = mesh(new TT.PlaneGeometry(2 * WH, 2 * WH), M({ map: chart, emissive: 0xffffff, emissiveMap: chart, emissiveIntensity: .5, transparent: true, opacity: .9, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false, bump: false }), 0, TOP - .01, 0);
      glass.rotation.x = -Math.PI / 2; glass.castShadow = false; glass.renderOrder = 3; g.add(glass);
      const C = (x, y) => [(x - (N - 1) / 2) * u, (y - (N - 1) / 2) * u];
      // the lamps: port p as in the game (top L→R, right T→B, bottom R→L, left B→T)
      const portXY = p => p < N ? [C(p, 0)[0], -LR] : p < 2 * N ? [LR, C(0, p - N)[1]] : p < 3 * N ? [C(N - 1 - (p - 2 * N), 0)[0], LR] : [-LR, C(0, N - 1 - (p - 3 * N))[1]];
      const RES = ['H', 7, 15, 16, 'H', 9, 23, 1, 'H', 5, 'R', 'H', 'H', 'R', 18, 2, 3, 'H', 14, 'H', 'R', 'H', 'R', 6];
      const PAIR = ['#f2b36b', '#8fc7f2', '#a8dc8f', '#f2a0b6', '#c6a8f0', '#f0d873'];
      const num = {}; let k = 0; RES.forEach((r, p) => { if (typeof r === 'number' && num[p] == null) { num[p] = num[r] = k++; } });
      const face = (key, draw) => { const t = canvasTex('bhL2' + key, 128, 128, draw); return M({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35, roughness: .3, bump: false }); };
      const glow = (c, w, col) => { const gr = c.createRadialGradient(w / 2, w * .58, w * .05, w / 2, w / 2, w * .62); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, col); gr.addColorStop(1, col); c.fillStyle = gr; c.fillRect(0, 0, w, w); };
      const fH = face('H', (c, w) => { glow(c, w, '#f6d6e6'); c.fillStyle = '#0a0814'; c.beginPath(); c.arc(w / 2, w / 2, w * .28, 0, 7); c.fill(); c.strokeStyle = '#ffb2c8'; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, w / 2, w * .33, 0, 7); c.stroke(); });
      const fR = face('R', (c, w) => { glow(c, w, '#fff0c6'); c.strokeStyle = '#3a2d10'; c.lineWidth = 11; c.lineCap = 'round';
        c.beginPath(); c.moveTo(w * .36, w * .78); c.lineTo(w * .36, w * .44); c.arc(w * .52, w * .44, w * .16, Math.PI, 0); c.lineTo(w * .68, w * .62); c.stroke();
        c.fillStyle = '#3a2d10'; c.beginPath(); c.moveTo(w * .55, w * .58); c.lineTo(w * .81, w * .58); c.lineTo(w * .68, w * .78); c.closePath(); c.fill(); });
      const fN = i => face('N' + i, (c, w) => { glow(c, w, PAIR[i]); c.fillStyle = '#1b1630'; c.font = '800 78px Jost, "Zen Maru Gothic", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), w / 2, w / 2 + 5); });
      // a docking port (a lathe profile in the hull's metal: foot, body, a lip round the face, a lit ring), a domed glass over the face
      const cupG = new TT.LatheGeometry([[.001, 0], [.47, 0], [.49, .04], [.45, .08], [.44, .18], [.47, .21], [.46, .25], [.37, .26], [.34, .2], [.001, .2]].map(([x, y]) => new TT.Vector2(x, y)), 40);
      const portRing = new TT.TorusGeometry(.405, .014, 8, 48);   // (a docking port's lit ring)
      const domeG = new TT.SphereGeometry(.345, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2);
      const domeM = M({ color: 0xffffff, roughness: .02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: .16, depthWrite: false, bump: false });
      RES.forEach((r, p) => { const [x, z] = portXY(p);
        g.add(mesh(cupG, brass, x, TOP, z));
        const f = mesh(new TT.CylinderGeometry(.34, .34, .02, 36), [brassD, r === 'H' ? fH : r === 'R' ? fR : fN(num[p]), brassD], x, TOP + .21, z); f.rotation.y = Math.PI / 2; g.add(f);   // (a cylinder's cap texture runs sideways: turned so the faces read upright from the front, as the 2D chart)
        const d = mesh(domeG, domeM, x, TOP + .215, z); d.scale.y = .42; d.castShadow = false; d.renderOrder = 4; g.add(d);
        const lr = mesh(portRing, led, x, TOP + .245, z); lr.rotation.x = -Math.PI / 2; lr.castShadow = false; g.add(lr); });
      // the black holes in the space of the well: a black ball, its tilted disc of hot light (brighter on one side), and round it, facing
      // the eye wherever it stands, the ring of light bent by the hole, in a soft violet glow
      const diskT = canvasTex('bhDisk2', 512, 512, (c, w) => { const cx = w / 2; c.clearRect(0, 0, w, w);
        for (let i = 0; i < 360; i++) { const a = i / 360 * Math.PI * 2, b = .55 + .45 * Math.cos(a - .6), gr = c.createRadialGradient(cx, cx, w * .2, cx, cx, w * .5);
          gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.04, `rgba(255,252,236,${b})`); gr.addColorStop(.3, `rgba(255,196,110,${.9 * b})`); gr.addColorStop(.62, `rgba(232,96,150,${.55 * b})`); gr.addColorStop(1, 'rgba(110,60,210,0)');
          c.fillStyle = gr; c.beginPath(); c.moveTo(cx, cx); c.arc(cx, cx, w / 2, a, a + Math.PI / 180 + .004); c.closePath(); c.fill(); }
        c.globalCompositeOperation = 'destination-out'; c.lineWidth = 1.4; for (let i = 0; i < 70; i++) { const r = w * (.21 + rnd() * .28), a = rnd() * 6.28; c.strokeStyle = `rgba(0,0,0,${.15 + rnd() * .3})`; c.beginPath(); c.arc(cx, cx, r, a, a + .6 + rnd() * 1.6); c.stroke(); } });
      const diskM = M({ map: diskT, emissive: 0xffffff, emissiveMap: diskT, emissiveIntensity: 1.6, transparent: true, side: TT.DoubleSide, depthWrite: false, blending: TT.AdditiveBlending, roughness: .6, bump: false });
      const haloT = canvasTex('bhHalo', 256, 256, (c, w) => { const cx = w / 2; c.clearRect(0, 0, w, w);
        const g1 = c.createRadialGradient(cx, cx, 0, cx, cx, cx); g1.addColorStop(0, 'rgba(0,0,0,0)'); g1.addColorStop(.36, 'rgba(0,0,0,0)'); g1.addColorStop(.4, 'rgba(255,238,210,.95)'); g1.addColorStop(.46, 'rgba(255,176,120,.5)'); g1.addColorStop(.62, 'rgba(176,110,255,.22)'); g1.addColorStop(1, 'rgba(90,60,200,0)');
        c.fillStyle = g1; c.fillRect(0, 0, w, w); });
      const haloM = new TT.SpriteMaterial({ map: haloT, transparent: true, depthWrite: false, blending: TT.AdditiveBlending });
      const core = M({ color: 0x020205, roughness: .2, metalness: .3, clearcoat: .6 });
      [12, 28, 35].forEach((cIdx, i) => { const [x, z] = C(cIdx % N, Math.floor(cIdx / N)), hg = new TT.Group(); hg.position.set(x, .23, z);
        hg.add(mesh(new TT.SphereGeometry(.24, 32, 20), core));
        const sp = new TT.Sprite(haloM); sp.scale.set(.86, .86, 1); sp.renderOrder = 2; hg.add(sp);
        const dk = mesh(new TT.PlaneGeometry(1.6, 1.6), diskM); dk.rotation.x = -Math.PI / 2 + .2;   // (tilted no more than the well's depth allows: floor .05 · glass .4)
        dk.rotation.z = i * 1.3 + .4; dk.castShadow = false; dk.receiveShadow = false; dk.renderOrder = 2; hg.add(dk); g.add(hg); });
      // the lit ray (inside the space, under the glass): from the lamp's side of the well at port 3 → down to (3, 3) → west to (1, 3) →
      // down and out at port 16
      const beamM = M({ color: 0xfff4d6, emissive: 0xffd88a, emissiveIntensity: 1.4, roughness: .3 }), beamH = M({ color: 0xffc46a, emissive: 0xffb04a, emissiveIntensity: .9, transparent: true, opacity: .28, roughness: .5, depthWrite: false, blending: TT.AdditiveBlending });
      const pts = [[portXY(3)[0], -WH], C(3, 3), C(1, 3), [portXY(16)[0], WH]], Y = .26;
      for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], Ln = Math.hypot(x1 - x0, z1 - z0), bg = new TT.Group();
        bg.position.set((x0 + x1) / 2, Y, (z0 + z1) / 2); bg.rotation.y = Math.atan2(x1 - x0, z1 - z0); g.add(bg);
        [[.05, beamM], [.15, beamH]].forEach(([rr, m]) => { const b = mesh(new TT.CylinderGeometry(rr, rr, Ln, 16), m); b.rotation.x = Math.PI / 2; b.castShadow = false; bg.add(b); }); }
      [pts[1], pts[2]].forEach(([x, z]) => { const kn = mesh(new TT.SphereGeometry(.08, 16, 12), beamM, x, Y, z); kn.castShadow = false; g.add(kn); });
      return g;
    },
    neonmirror() {   // プリズマティカ (2026-12-08, the simple showcase as the other puzzles): a 6 × 6 neon box at the end of a game —
      // dark glass tiles in a glossy frame lined with a magenta neon tube, the 24 emitters round it (a shot's number where it went
      // in and came out, the way-out ones lit in the beam's colour, the unused ones dark with an arrow), the four pieces shown
      // (a mirror ＼ and ／, a half mirror, a pink mirror) and every shot's beam lit, the one that met the pink mirror turning pink.
      // (the outcomes are the game's own: puzzle/neonmirror/engine.js on the rules course's last box, 11 ＼ · 25 half ／ · 31 ／ · 32 pink ＼,
      // shots 18 13 15 11 0 3 5; 2026-12-09 the one-way mirror joins: 17 ＼ silvered on its upper face, and shot 21 runs through its
      // clear back straight across)
      const TT = T(), g = new TT.Group(), N = 6, u = 1.1, F = N * u, LR = F / 2 + .62, W = F + 2.5;
      const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
      const top = canvasTex('nmTop', 1024, 1024, (c, w, h) => {
        const gr = c.createRadialGradient(w * .5, h * .45, w * .05, w / 2, h / 2, w * .75); gr.addColorStop(0, '#1d1233'); gr.addColorStop(1, '#0c0716'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        const k = w / W, o = w / 2 - F / 2 * k; c.fillStyle = '#150d26'; rr(c, o - .12 * k, o - .12 * k, (F + .24) * k, (F + .24) * k, .25 * k); c.fill();
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = o + (i + .08) * u * k, y = o + (j + .08) * u * k, s = .84 * u * k, t = c.createLinearGradient(x, y, x, y + s);
          t.addColorStop(0, '#33264f'); t.addColorStop(1, '#251b3d'); c.fillStyle = t; rr(c, x, y, s, s, .14 * u * k); c.fill(); }
      });
      const side = M({ color: 0x1c1230, roughness: .3, clearcoat: .5 }), frame = M({ color: 0x2a1c44, roughness: .25, clearcoat: .6 });
      g.add(mesh(RT(W, .4, W, .3, 2, 4, 1), [side, side, M({ map: top, roughness: .3, bump: false }), side, side, side], 0, .2, 0));
      [[0, -(W + .3) / 2, W + .6, .3], [0, (W + .3) / 2, W + .6, .3], [-(W + .3) / 2, 0, .3, W], [(W + .3) / 2, 0, .3, W]].forEach(([x, z, w, d]) => g.add(mesh(RT(w, .46, d, .1, 2, 3, 1), frame, x, .23, z)));
      const glowM = (col, emi, k) => M({ color: col, emissive: emi, emissiveIntensity: k, roughness: .3 });
      const tube = (x0, z0, x1, z1, y, r, m, cap) => { const L = Math.hypot(x1 - x0, z1 - z0), bg = new TT.Group(); bg.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); bg.rotation.y = Math.atan2(x1 - x0, z1 - z0);
        const b = mesh(new TT.CylinderGeometry(r, r, L, 8, 1, true), m); b.rotation.x = Math.PI / 2; b.castShadow = false; bg.add(b); g.add(bg); };
      const e = W / 2 - .08, neonF = glowM(0xff3fc8, 0xff1fb0, 1.5);
      [[-e, -e, e, -e], [e, -e, e, e], [e, e, -e, e], [-e, e, -e, -e]].forEach(([a, b, c2, d]) => tube(a, b, c2, d, .47, .035, neonF));
      const C = (x, y) => [(x - (N - 1) / 2) * u, (y - (N - 1) / 2) * u];
      const portXY = p => p < N ? [C(p, 0)[0], -LR] : p < 2 * N ? [LR, C(0, p - N)[1]] : p < 3 * N ? [C(N - 1 - (p - 2 * N), 0)[0], LR] : [-LR, C(0, N - 1 - (p - 3 * N))[1]];
      // a beam's points in cell units, the emitters just outside the grid (−1 or 6) → onto the emitters' line
      // (2026-12-09 ユーザー「数字ボタンの上にレーザーが乗っているように見えるので、ボタンからレーザーが出ているような感じに」): an end at an emitter
      // stops at the button's side that faces the box, so the beam comes out of the button (low, at the height of its lit body)
      const PE = .4, P2 = ([x, y]) => { const [a, b] = C(Math.max(0, Math.min(N - 1, x)), Math.max(0, Math.min(N - 1, y))); return [x < 0 ? -LR + PE : x >= N ? LR - PE : a, y < 0 ? -LR + PE : y >= N ? LR - PE : b]; };
      // the emitters: port → [shot number, 'in' | colour out (0 white, 1 pink)]
      const RES = { 18: [1, 'in'], 1: [1, 0], 10: [1, 0], 13: [2, 'in'], 4: [2, 0], 15: [3, 'in'], 16: [3, 1], 11: [4, 'in'], 2: [4, 1], 0: [5, 'in'], 17: [5, 0], 3: [6, 'in'], 14: [6, 0], 5: [7, 'in'], 7: [7, 0], 21: [8, 'in'], 8: [8, 0] };
      const COL = ['#f2f7ff', '#ff4fc8'];
      const face = (key, draw) => M({ map: canvasTex('nmL' + key, 128, 128, draw), roughness: .3, bump: false });
      const num = (n, out) => face((out == null ? 'i' : 'o' + out) + n, (c, w) => {
        c.fillStyle = out == null ? '#0b0d1c' : COL[out]; c.fillRect(0, 0, w, w);
        if (out == null) { c.strokeStyle = '#f2f7ff'; c.lineWidth = 9; c.beginPath(); c.arc(w / 2, w / 2, w * .4, 0, 7); c.stroke(); }
        c.fillStyle = out == null ? '#f2f7ff' : '#0b0d1c'; c.font = '700 70px Jost, "Zen Maru Gothic", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), w / 2, w / 2 + 4); });
      const idle = face('idle', (c, w) => { c.fillStyle = '#160e28'; c.fillRect(0, 0, w, w); c.strokeStyle = '#7a5aa8'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(w * .32, w * .42); c.lineTo(w * .5, w * .6); c.lineTo(w * .68, w * .42); c.stroke(); });
      const ringM = M({ color: 0x3a2a5c, roughness: .3, metalness: .3 });
      for (let p = 0; p < 4 * N; p++) { const [x, z] = portXY(p), r = RES[p], lit = r && r[1] !== 'in';
        g.add(mesh(new TT.CylinderGeometry(.42, .46, .22, 18), lit ? glowM(r[1] ? 0xff4fc8 : 0xdfe8ff, r[1] ? 0xff1fb0 : 0x9fc8ff, .9) : ringM, x, .51, z));
        const f = mesh(new TT.CylinderGeometry(.33, .33, .04, 18), [ringM, r ? num(r[0], r[1] === 'in' ? null : r[1]) : idle, ringM], x, .63, z);
        f.rotation.y = r ? Math.PI / 2 : [Math.PI / 2, 0, -Math.PI / 2, Math.PI][Math.floor(p / N)]; g.add(f); }   // (a cap's picture: its top along +x; turned so the numbers stand upright for the player and the arrows point in)
      // the pieces: glass slabs standing on the diagonal of their cells, the top edge a neon tube of the piece's colour
      const piece = (cell, code) => { const [x, z] = C(cell % N, Math.floor(cell / N)), ty = code & 7, half = ty === 4 || ty === 5, slash = ty === 1 || ty === 4 || ty === 6, pink = ty < 6 && code >> 3 === 1;
        if (ty >= 6) {   // a one-way mirror: a clear glass pane with a lavender silvered sheet on one face (the face's side: the 2D normal → the pane's z)
          const L = u * 1.02, Hm = .62, o = new TT.Group(), th = slash ? Math.PI / 4 : -Math.PI / 4, up = !(code >> 3), nm = up ? (slash ? [-1, -1] : [1, -1]) : (slash ? [1, 1] : [-1, 1]);
          const sg = Math.sign(nm[0] * Math.sin(th) + nm[1] * Math.cos(th));
          o.add(mesh(new TT.BoxGeometry(L, Hm, .07), M({ color: 0xe6dcff, emissive: 0x7a5ad0, emissiveIntensity: .18, roughness: .04, metalness: .1, transparent: true, opacity: .26 }), 0, Hm / 2, 0));
          o.add(mesh(new TT.BoxGeometry(L * .98, Hm * .96, .02), M({ color: 0x9c6cf5, emissive: 0x7440e8, emissiveIntensity: .9, roughness: .1, metalness: .45, clearcoat: .8 }), 0, Hm / 2, sg * .045));
          const ed = glowM(0xd2b8ff, 0xa77cff, 2), t = mesh(new TT.CylinderGeometry(.045, .045, L, 8), ed, 0, Hm, sg * .045); t.rotation.z = Math.PI / 2; t.castShadow = false; o.add(t);
          o.position.set(x, .42, z); o.rotation.y = th; g.add(o); return; }
        const col = pink ? 0xff4fc8 : half ? 0x9ff4ff : 0xeef2ff, emi = pink ? 0xff1fb0 : half ? 0x36d0ff : 0xb8c8ff, L = u * 1.02, Hm = .62, o = new TT.Group();
        o.add(mesh(new TT.BoxGeometry(L, Hm, half ? .05 : .08), M({ color: col, emissive: emi, emissiveIntensity: half ? .35 : .5, roughness: .06, metalness: .25, transparent: true, opacity: half ? .38 : .62 }), 0, Hm / 2, 0));
        const ed = glowM(col, emi, 1.7);
        [Hm, .03].forEach(y => { const t = mesh(new TT.CylinderGeometry(.045, .045, L, 8), ed, 0, y, 0); t.rotation.z = Math.PI / 2; t.castShadow = false; if (!half || y > .1) o.add(t); });
        o.position.set(x, .42, z); o.rotation.y = slash ? Math.PI / 4 : -Math.PI / 4; g.add(o); };
      [[11, 2], [25, 4], [31, 1], [32, 10], [17, 7]].forEach(([c, v]) => piece(c, v));
      // the beams (the game's own traces, in cell units): white, and pink after the pink mirror
      const RAYS = [[0, [[-1, 5], [1, 5], [1, -1]]], [0, [[1, 4], [6, 4]]], [0, [[4, 6], [4, -1]]], [0, [[2, 6], [2, 5]]], [1, [[2, 5], [1, 5], [1, 6]]], [0, [[6, 5], [2, 5]]], [1, [[2, 5], [2, -1]]], [0, [[0, -1], [0, 6]]], [0, [[3, -1], [3, 6]]], [0, [[5, -1], [5, 1], [6, 1]]], [0, [[-1, 2], [6, 2]]]];
      const beamM = [glowM(0xf2f7ff, 0xcfe0ff, 1.3), glowM(0xff8ad8, 0xff1fb0, 1.6)], haloM = [0x9fc8ff, 0xff1fb0].map(c => M({ color: c, emissive: c, emissiveIntensity: .9, transparent: true, opacity: .22, roughness: .5, depthWrite: false })), Y = .52;
      RAYS.forEach(([k, pts]) => { const q = pts.map(P2);
        for (let i = 0; i < q.length - 1; i++) { const [x0, z0] = q[i], [x1, z1] = q[i + 1]; tube(x0, z0, x1, z1, Y, .05, beamM[k]); tube(x0, z0, x1, z1, Y, .1, haloM[k]); }
        // where it leaves the button: a small glowing mouth on the button's side
        [q[0], q[q.length - 1]].forEach(([x, z]) => { const m = mesh(new TT.SphereGeometry(.1, 8, 6), haloM[k], x, Y, z); m.castShadow = false; g.add(m); });
        q.slice(1, -1).forEach(([x, z]) => { const kn = mesh(new TT.SphereGeometry(.08, 8, 6), beamM[k], x, Y, z); kn.castShadow = false; g.add(kn); }); });
      return g;
    },
    hashi() {   // 橋をかけろ (2026-12-07, the simple showcase): a tray of shallow teal sea with nine round islands — sand round a grass top
      // and the island's number — joined by wooden plank bridges (single and double), one link still to build
      const TT = T(), g = new TT.Group(), u = 1.05, N = 7, W = N * u + 1.2;
      const sea = canvasTex('hsSea', 512, 512, (c, w, h) => {
        const gr = c.createRadialGradient(w * .45, h * .4, w * .05, w / 2, h / 2, w * .75); gr.addColorStop(0, '#5cc4c2'); gr.addColorStop(1, '#1f8c93'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = (i * 97) % w, y = (i * 61) % h; c.beginPath(); c.arc(x, y, 14 + (i % 4) * 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      });
      const rimM = M({ color: 0xeee3c4, roughness: .7 }), side = M({ color: 0x2b8f95, roughness: .3, clearcoat: .6 });
      g.add(mesh(RB(W, .4, W, .3, 3), [side, side, M({ map: sea, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, bump: false }), side, side, side], 0, .2, 0));
      [[0, -(W + .35) / 2, W + .7, .35], [0, (W + .35) / 2, W + .7, .35], [-(W + .35) / 2, 0, .35, W], [(W + .35) / 2, 0, .35, W]].forEach(([x, z, w, d]) => g.add(mesh(RB(w, .5, d, .1), rimM, x, .25, z)));
      const P = (i, j) => [(i - (N - 1) / 2) * u, (j - (N - 1) / 2) * u];
      const IS = { A: [0, 0, 3], B: [4, 0, 3], D: [0, 3, 3], E: [4, 2, 3], F: [6, 2, 3], G: [0, 6, 3], H: [3, 6, 2], I: [3, 4, 2], J: [6, 4, 2] };
      const BR = [['A', 'B', 2], ['A', 'D', 1], ['B', 'E', 1], ['E', 'F', 2], ['D', 'G', 2], ['G', 'H', 1], ['H', 'I', 1], ['F', 'J', 1]];   // (I–J, one bridge, still to build)
      const plank = [M({ color: 0xc9924f, roughness: .7 }), M({ color: 0xb98244, roughness: .7 })], rope = M({ color: 0x8a6a45, roughness: .8 });
      const Y = .5;
      BR.forEach(([a, b, n]) => {
        const [x0, z0] = P(IS[a][0], IS[a][1]), [x1, z1] = P(IS[b][0], IS[b][1]), L = Math.hypot(x1 - x0, z1 - z0) - 1.0, ang = Math.atan2(x1 - x0, z1 - z0);
        const bg = new TT.Group(); bg.position.set((x0 + x1) / 2, Y, (z0 + z1) / 2); bg.rotation.y = ang; g.add(bg);
        const offs = n === 2 ? [-.2, .2] : [0], pw = n === 2 ? .22 : .38, k = Math.max(2, Math.round(L / .2));
        offs.forEach(o => {
          for (let i = 0; i < k; i++) bg.add(mesh(new TT.BoxGeometry(pw, .06, .15), plank[i % 2], o, 0, -L / 2 + (i + .5) * L / k));
          [-1, 1].forEach(sd => { const r = mesh(new TT.CylinderGeometry(.022, .022, L, 6), rope, o + sd * (pw / 2 - .02), .1, 0); r.rotation.x = Math.PI / 2; bg.add(r); });
        });
      });
      const sand = M({ color: 0xead9a8, roughness: .85 }), grass = M({ color: 0x5f9e6e, roughness: .6 });
      const numM = {}, num = n => numM[n] || (numM[n] = M({ map: canvasTex('hsN' + n, 128, 128, (c, w, h) => { c.fillStyle = '#5f9e6e'; c.fillRect(0, 0, w, h); c.font = '800 80px "Zen Maru Gothic", Fredoka, Jost, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = '#f5f1df'; c.lineJoin = 'round'; c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); c.strokeText(String(n), 0, 5); c.fillStyle = '#245a3a'; c.fillText(String(n), 0, 5); }), roughness: .5, bump: false }));
      Object.values(IS).forEach(([i, j, n]) => { const [x, z] = P(i, j);
        g.add(mesh(new TT.CylinderGeometry(.5, .56, .36, 28), sand, x, .5, z));
        g.add(mesh(new TT.CylinderGeometry(.4, .42, .1, 28), [grass, num(n), grass], x, .73, z)); });
      return g;
    },
    quilt() {   // ほしぞらパッチワーク (2026-12-11, the simple showcase, like its icon in icons3d.js): a 6×6 hand-sewn quilt on a striped
      // binding — puffy patches of six printed cottons (one fabric = one region), running stitches where two fabrics meet, the puzzle
      // nearly solved: five gold stars sewn on (one in each row, column and fabric, none touching), the sixth still to sew — its place
      // marked with a dashed chalk outline, the needle and its gold thread on the way there
      const TT = T(), g = new TT.Group(), N = 6, U = 1.2, half = N * U / 2;
      const REG = ['AABBBC', 'AABBCC', 'DAEECC', 'DDEEFC', 'DEEFFF', 'DDEFFF'], STARS = [[0, 1], [1, 3], [2, 5], [3, 0], [4, 2]], TODO = [5, 4];
      let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const weave = (c, W, H, a = .07) => { for (let y = 0; y < H; y += 2) { c.fillStyle = `rgba(255,255,255,${(rnd() * a).toFixed(3)})`; c.fillRect(0, y, W, 1); }
        for (let x = 0; x < W; x += 2) { c.fillStyle = `rgba(60,30,10,${(rnd() * a * .8).toFixed(3)})`; c.fillRect(x, 0, 1, H); } };
      const FAB = {
        A: ['#ec8c86', (c, W) => { for (let k = 0; k < 9; k++) { const x = (k % 3 + .5 + (Math.floor(k / 3) % 2) * .5) * W / 3, y = (Math.floor(k / 3) + .5) * W / 3;   // sakura, little flowers
          c.fillStyle = '#fff4ef'; for (let p = 0; p < 5; p++) { const a = p * Math.PI * 2 / 5; c.beginPath(); c.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 11, 0, 7); c.fill(); }
          c.fillStyle = '#e9a23b'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } }],
        B: ['#6fa6df', (c, W) => { const n = 8, u = W / n; c.fillStyle = 'rgba(255,255,255,.42)'; for (let k = 0; k < n; k += 2) { c.fillRect(k * u, 0, u, W); c.fillRect(0, k * u, W, u); }   // gingham
          c.fillStyle = 'rgba(70,110,160,.16)'; for (let a = 1; a < n; a += 2) for (let b = 1; b < n; b += 2) c.fillRect(a * u, b * u, u, u); }],
        C: ['#f0bb3e', (c, W) => { c.fillStyle = '#fffaf0'; const n = 5, u = W / n; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { c.beginPath(); c.arc((a + .5 + (b % 2) * .5) * u, (b + .5) * u, 8, 0, 7); c.fill(); } }],   // butter, dots
        D: ['#86bd6f', (c, W) => { const n = 6, u = W / n; for (let k = 0; k < n; k++) { c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(k * u, 0, u * .32, W); c.fillStyle = 'rgba(60,110,40,.22)'; c.fillRect(k * u + u * .55, 0, 4, W); } }],   // sage stripe
        E: ['#a58bd9', (c, W) => { c.fillStyle = '#fbf6ff'; for (let k = 0; k < 7; k++) { const x = ((k * 73) % 220) + 18, y = ((k * 131) % 220) + 18, r = 10 + (k % 3) * 3;   // lavender, little stars
          c.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, rr = q % 2 ? r * .35 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); } }],
        F: ['#6fc8ad', (c, W) => { const n = 8, u = W / n; c.fillStyle = 'rgba(255,255,255,.3)'; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if ((a + b) % 2) c.fillRect(a * u, b * u, u, u); }],   // mint check
      };
      const fabM = {}; Object.keys(FAB).forEach(k => { const [base, draw] = FAB[k];
        fabM[k] = M({ map: canvasTex('qtFab' + k, 256, 256, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H);
          const gr = c.createRadialGradient(W * .4, H * .35, 10, W / 2, H / 2, W * .75); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(120,70,40,.16)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
          draw(c, W, H); weave(c, W, H); }), roughness: .92, bump: false }); });
      // the binding and backing: rose-and-cream stripe on a soft pad
      const bind = M({ map: canvasTex('qtBind', 256, 256, (c, W) => { c.fillStyle = '#c96f63'; c.fillRect(0, 0, W, W);
        c.fillStyle = 'rgba(255,240,226,.55)'; for (let k = -W; k < W * 2; k += 32) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 14, 0); c.lineTo(k + 14 - W, W); c.lineTo(k - W, W); c.fill(); } weave(c, W, W, .1); }), roughness: .9, bump: false });
      const B = N * U + .7; g.add(mesh(RT(B, .3, B, .14, 2, 4, 1), bind, 0, .15, 0));   // (RT: the light rounded block, open underneath)
      const H0 = .3, PH = .3, top = H0 + PH;
      const cx = j => -half + (j + .5) * U, cz = i => -half + (i + .5) * U;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const p = mesh(RT(U - .04, PH, U - .04, .15, 2, 3, 1), fabM[REG[i][j]], cx(j), H0 + PH / 2, cz(i)); p.rotation.y = (rnd() - .5) * .03; g.add(p); }
      // running stitches along the seams between two fabrics, on both sides, a little uneven like hand sewing
      const thread = M({ color: 0xfff4e0, roughness: .7 }), stGeo = share(new TT.CylinderGeometry(.026, .026, 1, 4, 1, true, 0, Math.PI));   // (the half that shows above the cloth: one shared geometry, stretched to each stitch)
      const stitchRow = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(3, Math.round(L / .14)), ang = Math.atan2(z1 - z0, x1 - x0);
        for (let k = 0; k < n; k += 2) { const t = (k + .5 + (rnd() - .5) * .25) / n, l = .09 + rnd() * .03;
          const st = mesh(stGeo, thread, x0 + (x1 - x0) * t, top + .004 + (rnd() - .5) * .008, z0 + (z1 - z0) * t);
          st.scale.y = l; st.rotation.set(0, -ang, Math.PI / 2); st.castShadow = false; g.add(st); } };
      const IN = .22;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        if (j < N - 1 && REG[i][j] !== REG[i][j + 1]) { const x = -half + (j + 1) * U, z0 = cz(i) - U / 2 + .24, z1 = cz(i) + U / 2 - .24; stitchRow(x - IN, z0, x - IN, z1); stitchRow(x + IN, z0, x + IN, z1); }
        if (i < N - 1 && REG[i][j] !== REG[i + 1][j]) { const z = -half + (i + 1) * U, x0 = cx(j) - U / 2 + .24, x1 = cx(j) + U / 2 - .24; stitchRow(x0, z - IN, x1, z - IN); stitchRow(x0, z + IN, x1, z + IN); }
      }
      // the gold stars: puffy (bevelled) five-point stars, laid flat on their patches
      const gold = M({ color: 0xf2bd3f, roughness: .3, metalness: .35, clearcoat: .8 });
      const starShape = (R, k0 = .48) => { const sh = new TT.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * k0 : R; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath(); return sh; };
      const starGeo = new TT.ExtrudeGeometry(starShape(.4), { depth: .08, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 2, curveSegments: 1 }); starGeo.center();
      STARS.forEach(([i, j]) => { const st = mesh(starGeo, gold, cx(j), top + .09, cz(i)); st.rotation.set(-Math.PI / 2, 0, (rnd() - .5) * .4); g.add(st); });
      // the sixth star still to sew: a dashed chalk outline on its patch
      const chalk = M({ color: 0xfffaf0, roughness: .9 }), o = starShape(.4).getPoints();
      for (let k = 0; k < o.length; k++) { const a = o[k], b = o[(k + 1) % o.length], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.round(L / .09));
        for (let q = 0; q < n; q += 2) { const t = (q + .5) / n, d = mesh(new TT.BoxGeometry(L / n * .9, .03, .05), chalk, cx(TODO[1]) + a.x + (b.x - a.x) * t, top + .012, cz(TODO[0]) - (a.y + (b.y - a.y) * t));
          d.rotation.y = Math.atan2(b.y - a.y, b.x - a.x); d.castShadow = false; g.add(d); } }
      // the needle with its gold thread, on its way to the last star
      const steel = M({ color: 0xd7dde4, roughness: .18, metalness: .9 }), nd = new TT.Group();
      const shaft = mesh(new TT.CylinderGeometry(.03, .03, 1.3, 8), steel); shaft.rotation.z = Math.PI / 2; nd.add(shaft);
      const tip = mesh(new TT.ConeGeometry(.03, .18, 8, 1, true), steel, .74, 0, 0); tip.rotation.z = -Math.PI / 2; nd.add(tip);
      const eye = mesh(new TT.TorusGeometry(.055, .018, 6, 12), steel, -.7, 0, 0); eye.rotation.x = Math.PI / 2; nd.add(eye);
      const ex = cx(TODO[1]) + .95, ez = cz(TODO[0]) - .9; nd.position.set(ex + .25, top + .1, ez - .02); nd.rotation.y = 2.4; g.add(nd);
      const eyeW = new TT.Vector3(-.7, 0, 0).applyAxisAngle(new TT.Vector3(0, 1, 0), 2.4).add(nd.position);
      const curve = new TT.CatmullRomCurve3([eyeW, new TT.Vector3(eyeW.x + .3, top + .45, eyeW.z + .4), new TT.Vector3(cx(TODO[1]) + .55, top + .25, cz(TODO[0]) - .2), new TT.Vector3(cx(TODO[1]) + .2, top + .03, cz(TODO[0]) + .05)]);
      const th = mesh(new TT.TubeGeometry(curve, 24, .018, 5, false), M({ color: 0xe8b13a, roughness: .5 })); th.castShadow = false; g.add(th);
      return g;
    },
    zeroone() {   // ゼロイチならべ (2026-12-11, the simple showcase, like its icon in icons3d.js; 2026-12-11 remade as the game's digital
      // panel — ユーザー「もっとデジタルっぽい方がいい」「盤だけじゃなくてカラーテーマとかも」, then 「合わせる」): the game's board as a
      // device — a dark brushed bezel round a recessed glass screen with its 6×6 dark cells, the givens solid lit tiles (teal 0, coral
      // 1, dark digits), the placed digits dark tiles outlined in their colour with a glowing digit, the lines' LEDs in the bezel's rails
      // (right: the rows, front: the columns; green where a line is done). The grid nearly solved (atlas/historia/s/zeroone.json's
      // board): the last row's three cells still open (their row's and columns' LEDs dark), the marks between them (× different,
      // = the same) as small badges, and the 1 that belongs in the first of them lifting off over its place, glowing.
      const TT = T(), g = new TT.Group(), N = 6, U = 1.2, half = N * U / 2;
      const SOL = ['001011', '010101', '101100', '010011', '101010', '110100'], GIV = ['00.0..', '.1..0.', '1..1.0', '..0..1', '1.1...', '11....'];
      const OPEN = [[5, 3], [5, 4], [5, 5]], HERO = [5, 3], open = (i, j) => OPEN.some(([a, b]) => a === i && b === j);
      let sd = 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      // the colours of puzzle/zeroone/board.js's mint scene: SCR the screen, FR the bezel, CEL a cell, NEON the lit 0 / 1, LED green
      const SCR = '#112528', FR = '#283b3e', CEL = '#1f3235', CELL = '#344649', NEON = ['#3fd9b8', '#ff8a5e'], DIG = ['#123b35', '#4a2318'];
      const RIM = .5, RAIL = 1.05, IN = half + .12;   // the bezel: RIM left / back, RAIL (with the LEDs) right / front
      const X0 = -IN - RIM, X1 = IN + RAIL, BW = X1 - X0, BC = (X0 + X1) / 2;
      // the bezel: dark brushed metal, a faint bright line along its top edge
      const bez = M({ map: canvasTex('zoBezel', 256, 256, (c, W) => { c.fillStyle = FR; c.fillRect(0, 0, W, W);
        for (let y = 0; y < W; y += 2) { c.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${(rnd() * .05).toFixed(3)})`; c.fillRect(0, y, W, 1); } }), roughness: .42, metalness: .35, bump: false });
      g.add(mesh(RT(BW, .5, BW, .2, 2, 4), bez, BC, .25, BC));   // (RT: the light rounded block, open underneath)
      // the screen, set in: the dark glass with its cells drawn on (crisp dark squares, a faint lighter edge), a fine raster and a sheen
      const SW = 2 * IN, scr = canvasTex('zoScreen', 512, 512, (c, W) => { const k = W / SW, px = v => (v + IN) * k;
        c.fillStyle = SCR; c.fillRect(0, 0, W, W);
        const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = px(-half + j * U) + .07 * U * k, y = px(-half + i * U) + .07 * U * k, w = .86 * U * k;
          c.fillStyle = CEL; rr(x, y, w, w, .14 * U * k); c.fill(); c.strokeStyle = CELL; c.lineWidth = 2; rr(x + 1, y + 1, w - 2, w - 2, .14 * U * k); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,.035)'; for (let y = 2; y < W; y += 6) c.fillRect(0, y, W, 1);
        const gl = c.createLinearGradient(0, 0, W * .6, W * .6); gl.addColorStop(0, 'rgba(255,255,255,.08)'); gl.addColorStop(.5, 'rgba(255,255,255,.015)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, W); });
      g.add(mesh(new TT.BoxGeometry(SW, .04, SW), [M({ color: 0x0a1416 }), M({ color: 0x0a1416 }), M({ map: scr, roughness: .2, clearcoat: .8, clearcoatRoughness: .1, bump: false }), M({ color: 0x0a1416 }), M({ color: 0x0a1416 }), M({ color: 0x0a1416 })], 0, .52, 0));
      const H0 = .54, cx = j => -half + (j + .5) * U, cz = i => -half + (i + .5) * U;
      // the tiles: a given lit solid (its colour glowing, the digit dark); a placed one dark, outlined in its colour, its digit glowing
      const face = (d, given) => canvasTex('zoFace' + d + (given ? 'g' : 'p'), 256, 256, (c, W) => { const col = NEON[d];
        c.font = `${given ? 700 : 600} 168px Fredoka, "Arial Rounded MT Bold", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        if (given) { const gr = c.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, d ? '#ff8458' : '#2cc8a6'); gr.addColorStop(1, d ? '#d4542a' : '#12927a'); c.fillStyle = gr; c.fillRect(0, 0, W, W); c.fillStyle = DIG[d]; c.fillText(String(d), W / 2, W / 2 + 10); return; }
        c.fillStyle = d ? '#3a2e2c' : '#1f3e3b'; c.fillRect(0, 0, W, W); c.strokeStyle = col; c.lineWidth = 22; c.strokeRect(11, 11, W - 22, W - 22);
        c.shadowColor = col; c.shadowBlur = 26; c.fillStyle = d ? '#ffc0a8' : '#a6f2e0'; c.fillText(String(d), W / 2, W / 2 + 10); });
      const tm = {};
      const tileM = (d, given) => tm[d + '' + given] || (tm[d + '' + given] = (() => { const t = face(d, given), top = M({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: given ? .22 : .9, roughness: given ? .55 : .3, bump: false });
        const side = given ? M({ color: d ? 0xcf552c : 0x14a185, emissive: parseInt(NEON[d].slice(1), 16), emissiveIntensity: .2, roughness: .35 }) : M({ color: d ? 0x2e2524 : 0x18302e, roughness: .4 });
        return [side, side, top, side, side, side]; })());
      const tile = (d, given) => mesh(RT(U - .2, .26, U - .2, .1, 2, 3), tileM(d, given));
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { if (open(i, j)) continue;
        const t = tile(+SOL[i][j], GIV[i][j] !== '.'); t.position.set(cx(j), H0 + .13, cz(i)); g.add(t); }
      // the LEDs in the rails: one per row (right), one per column (front); lit green where the line is done, a dark lens where not
      const ledOn = M({ color: 0x1f9a52, emissive: 0x2fd870, emissiveIntensity: .75, roughness: .3, bump: false }), ledOff = M({ color: 0x24393c, roughness: .15, bump: false });
      const halo = M({ map: canvasTex('zoHalo', 64, 64, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 2, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(80,230,140,.45)'); gr.addColorStop(1, 'rgba(80,230,140,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, W); }),
        transparent: true, depthWrite: false, blending: TT.AdditiveBlending, emissive: 0x50e68c, emissiveIntensity: .15, bump: false });
      const lensG = new TT.CylinderGeometry(.13, .15, .08, 16), ringG = new TT.CylinderGeometry(.2, .2, .03, 16), haloG = new TT.PlaneGeometry(.9, .9), ringM = M({ color: 0x0b1517, roughness: .3 });
      const RX = IN + RAIL / 2 - .05;
      const led = (x, z, on) => { g.add(mesh(ringG, ringM, x, .515, z)); const l = mesh(lensG, on ? ledOn : ledOff, x, .55, z); l.castShadow = false; g.add(l);
        if (on) { const h = mesh(haloG, halo, x, .6, z); h.rotation.x = -Math.PI / 2; h.castShadow = h.receiveShadow = false; g.add(h); } };
      for (let i = 0; i < N; i++) led(RX, cz(i), i < 5);
      for (let j = 0; j < N; j++) led(cx(j), RX, j < 3);
      // the marks between the open cells: × (different) between the first two, = (the same) between the last two — small dark badges
      const markM = k => M({ map: canvasTex('zoMk2' + k, 128, 128, (c, W) => { c.fillStyle = FR; c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 2, 0, 7); c.fill();
        c.strokeStyle = '#9fb2b4'; c.lineWidth = 7; c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 6, 0, 7); c.stroke();
        c.strokeStyle = '#ffffff'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath();
        if (k === 'x') { c.moveTo(42, 42); c.lineTo(86, 86); c.moveTo(86, 42); c.lineTo(42, 86); } else { c.moveTo(38, 50); c.lineTo(90, 50); c.moveTo(38, 78); c.lineTo(90, 78); } c.stroke(); }), roughness: .5, bump: false });
      [['x', 3], ['=', 4]].forEach(([k, j]) => { const mk = mesh(new TT.CylinderGeometry(.24, .24, .06, 20), [M({ color: 0x1d2c2e, roughness: .5 }), markM(k), M({ color: 0x1d2c2e })], cx(j) + U / 2, H0 + .04, cz(5)); mk.rotation.y = Math.PI / 2; g.add(mk); });
      // the 1 that goes in the first open cell, lifting off over it, a little turned, its glow on the screen below
      const hero = mesh(RT(U - .2, .26, U - .2, .1, 2, 3), tileM(+SOL[HERO[0]][HERO[1]], true)); hero.position.set(cx(HERO[1]) + .12, H0 + 1.7, cz(HERO[0]) + .08); hero.rotation.set(.26, -.3, -.14); g.add(hero);
      const spot = M({ map: canvasTex('zoSpot', 64, 64, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 2, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,138,94,.55)'); gr.addColorStop(1, 'rgba(255,138,94,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, W); }),
        transparent: true, depthWrite: false, blending: TT.AdditiveBlending, bump: false });
      const sp = mesh(new TT.PlaneGeometry(1.5, 1.5), spot, cx(HERO[1]), H0 + .005, cz(HERO[0])); sp.rotation.x = -Math.PI / 2; sp.castShadow = sp.receiveShadow = false; g.add(sp);
      return g;
    },
    pearl() {   // パールめぐり (2026-12-11, the simple showcase, like its icon in icons3d.js): a 6×6 velvet jewellery tray — dusty-rose velvet
      // quilted into cells by faint dashed stitches, in a mitred wooden frame — with the puzzle solved: the twisted gold silk cord laid round
      // the one loop through the cell centres (corners rounded), straight through every white pearl, turning at every black one; a white and
      // a black pearl left loose on the table beside it. (~3.9k triangles: low spheres, the cord one swept tube with segments only at its turns)
      const TT = T(), g = new TT.Group(), N = 6, U = 1.2, half = N * U / 2;
      // the puzzle {n:6, p:PZ} and its loop, cell by cell (puzzle/pearl/engine.js: E.solve(E.parse(…)), the edges on the loop walked in order)
      const PZ = '.w.b...w..w..w..w..............b...b', LOOP = [0, 1, 2, 3, 9, 15, 21, 22, 16, 10, 4, 5, 11, 17, 23, 29, 35, 34, 33, 32, 31, 25, 19, 18, 12, 13, 14, 8, 7, 6];
      let sd = 19; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const cx = j => -half + (j + .5) * U, cz = i => -half + (i + .5) * U;
      const IN = half + .12, FW = .62, O = IN + FW;
      // the wood (grain along u): the tray's bottom board and the four mitred bars of its frame
      const woodM = M({ map: canvasTex('prlWood', 512, 512, (c, W, H) => { c.fillStyle = '#b07a48'; c.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += 3) { c.fillStyle = `rgba(${rnd() < .5 ? '105,58,26' : '255,228,186'},${(.05 + rnd() * .1).toFixed(3)})`; c.fillRect(0, y + Math.sin(y * .035) * 4, W, 1 + rnd() * 2); }
        for (let k = 0; k < 5; k++) { const x = rnd() * W, y = rnd() * H; c.strokeStyle = 'rgba(100,55,24,.18)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 36, 8, 0, 0, 7); c.stroke(); } }), roughness: .42, clearcoat: .35, clearcoatRoughness: .45, bump: false });
      g.add(mesh(RT(2 * O, .3, 2 * O, .12, 2, 3), woodM, 0, .15, 0));   // (RT: the light rounded block, open underneath)
      const FH = .32, bt = .05, sh = new TT.Shape();   // one bar (along x, at the back), turned four times: each end cut at 45°
      [[-O, -O], [O, -O], [IN, -IN], [-IN, -IN]].forEach(([x, z], k) => k ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); sh.closePath();
      const barG = new TT.ExtrudeGeometry(sh, { depth: FH - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: bt, bevelOffset: -bt, bevelSegments: 2, curveSegments: 1 });
      barG.rotateX(-Math.PI / 2); barG.translate(0, bt, 0);
      { const P = barG.attributes.position, UV = barG.attributes.uv;   // (UVs inside 0…1, along the bar: the canvas map clamps at its edges)
        for (let k = 0; k < P.count; k++) UV.setXY(k, (P.getX(k) + O) / (2 * O), .5 + (P.getZ(k) + P.getY(k)) / (2 * O) * .5); }
      for (let q = 0; q < 4; q++) { const b = mesh(barG, woodM, 0, .3, 0); b.rotation.y = q * Math.PI / 2; g.add(b); }   // (the joints: a fine V where the bevels meet)
      // the velvet: cells puffed a little, their seams sunk and sewn with dashed rose-cream thread, the margin under the frame a deeper wine
      const velvet = M({ map: canvasTex('prlVelvet', 512, 512, (c, W) => {
        const px = x => (x + IN) / (2 * IN) * W, cs = U / (2 * IN) * W;
        c.fillStyle = '#7a2f3a'; c.fillRect(0, 0, W, W);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x0 = px(-half + j * U), y0 = px(-half + i * U), gr = c.createRadialGradient(x0 + cs * .45, y0 + cs * .42, 2, x0 + cs / 2, y0 + cs / 2, cs * .75);
          gr.addColorStop(0, '#b9646f'); gr.addColorStop(.55, '#a8545f'); gr.addColorStop(1, '#8f4450'); c.fillStyle = gr; c.fillRect(x0, y0, cs, cs); }
        for (let k = 0; k < 16000; k++) { c.fillStyle = rnd() < .5 ? `rgba(255,214,220,${(rnd() * .09).toFixed(3)})` : `rgba(70,16,28,${(rnd() * .11).toFixed(3)})`; c.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2, 1 + rnd() * 2); }   // the pile
        const a = px(-half), z = px(half);
        for (let k = 1; k < N; k++) { const p = px(-half + k * U);
          c.setLineDash([]); c.lineWidth = 6; c.strokeStyle = 'rgba(70,16,28,.35)'; c.beginPath(); c.moveTo(p, a); c.lineTo(p, z); c.moveTo(a, p); c.lineTo(z, p); c.stroke();
          c.setLineDash([9, 7]); c.lineWidth = 2.5; c.strokeStyle = 'rgba(246,206,202,.75)'; c.beginPath(); c.moveTo(p, a); c.lineTo(p, z); c.moveTo(a, p); c.lineTo(z, p); c.stroke(); } }), roughness: .96, bumpScale: .018 });
      g.add(mesh(RT(2 * IN, .1, 2 * IN, .03, 1, 2), velvet, 0, .35, 0));
      const top = .4;
      // the cord: one tube swept along the loop — a straight run from turn to turn, each turn a 4-step arc — round, twisted, its ends met
      const cell = k => [cx(k % N), cz(k / N | 0)], L = LOOP.length, rc = .32, path = [];
      for (let k = 0; k < L; k++) { const a = cell(LOOP[(k + L - 1) % L]), b = cell(LOOP[k]), c = cell(LOOP[(k + 1) % L]);
        const d1 = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], d2 = [Math.sign(c[0] - b[0]), Math.sign(c[1] - b[1])];
        if (d1[0] === d2[0] && d1[1] === d2[1]) continue;   // straight through (a white pearl, or an empty cell): the run goes on
        const s = [b[0] - d1[0] * rc, b[1] - d1[1] * rc], e = [b[0] + d2[0] * rc, b[1] + d2[1] * rc];
        for (let q = 0; q <= 4; q++) { const t = q / 4, u = 1 - t; path.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); } }
      const n = path.length, R = 6, cr = .075, cy = top + .055, pos = [], nor = [], uv = [], idx = [];
      let total = 0; for (let k = 0; k < n; k++) { const p = path[k], q = path[(k + 1) % n]; total += Math.hypot(q[0] - p[0], q[1] - p[1]); }
      const per = total / Math.round(total / .5);   // (the twist's period: a whole number of them round the loop, so the join doesn't show)
      for (let k = 0, len = 0; k <= n; k++) { const p = path[k % n], pp = path[(k + n - 1) % n], pn = path[(k + 1) % n];
        if (k) { const q = path[k - 1]; len += Math.hypot(p[0] - q[0], p[1] - q[1]); }
        let tx = pn[0] - pp[0], tz = pn[1] - pp[1]; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
        for (let a = 0; a <= R; a++) { const th = a / R * Math.PI * 2, co = Math.cos(th), si = Math.sin(th), nx = -tz * co, nz = tx * co;
          pos.push(p[0] + nx * cr, cy + si * cr, p[1] + nz * cr); nor.push(nx, si, nz); uv.push(a / R, len / per); } }
      for (let k = 0; k < n; k++) for (let a = 0; a < R; a++) { const i0 = k * (R + 1) + a, j0 = i0 + R + 1; idx.push(i0, j0, i0 + 1, i0 + 1, j0, j0 + 1); }
      const cordG = new TT.BufferGeometry();
      cordG.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); cordG.setAttribute('normal', new TT.Float32BufferAttribute(nor, 3)); cordG.setAttribute('uv', new TT.Float32BufferAttribute(uv, 2)); cordG.setIndex(idx);
      const cordT = canvasTex('prlCord', 64, 64, (c, W, H) => { c.fillStyle = '#c9a25a'; c.fillRect(0, 0, W, H);   // the plies: diagonal bands that wrap both ways
        for (let k = -3; k <= 3; k++) { const x = k * W / 3;
          c.strokeStyle = '#f2cf7a'; c.lineWidth = W / 3 * .66; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + W, H); c.stroke();
          c.strokeStyle = 'rgba(255,244,206,.85)'; c.lineWidth = W / 3 * .16; c.beginPath(); c.moveTo(x - W * .05, 0); c.lineTo(x + W * .95, H); c.stroke(); } }, 1);
      const cord = mesh(cordG, M({ map: cordT, roughness: .42, metalness: .35, bumpScale: .02 })); cord.castShadow = false; g.add(cord);
      // the pearls: creamy white with a faint orient, and dark blue-grey ones with a bright gloss; a little squashed, sunk in the pile
      const orient = canvasTex('prlOrient', 64, 64, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, '#fffdf8'); gr.addColorStop(.42, '#fff6ee'); gr.addColorStop(.62, '#fbe6e4'); gr.addColorStop(.82, '#eef3ef'); gr.addColorStop(1, '#fbf6ee'); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
      const pm = { w: M({ color: 0xfffaf2, map: orient, roughness: .18, clearcoat: 1, clearcoatRoughness: .08, bump: false }), b: M({ color: 0x262a33, roughness: .12, metalness: .25, clearcoat: 1, clearcoatRoughness: .04 }) };
      const PR = .36, pg = share(new TT.SphereGeometry(PR, 16, 10));
      const pearl = (k, x, y, z) => { const s = k === 'b' ? 1.06 : 1, p = mesh(pg, pm[k], x, y, z); p.scale.set(s, s * .94, s); p.rotation.y = rnd() * 6.28; return p; };
      for (let k = 0; k < N * N; k++) if (pm[PZ[k]]) g.add(pearl(PZ[k], cx(k % N), top + PR * .66, cz(k / N | 0)));
      g.add(pearl('w', O + .75, PR * .94, 1.5), pearl('b', O + 1.05, PR * .99, 2.25));   // the loose two, on the table
      return g;
    },
    camp() {   // もりのキャンプ場 (2026-12-20, the simple showcase, like its icon in icons3d.js): a 6×6 meadow in a log fence — mown grass
      // in two tones, round trees, and the puzzle solved: a canvas tent beside every tree (orange, blue, yellow, red), none touching;
      // a spare tent and a coil of guy rope on the table. (~4k triangles: low spheres, the tents extruded triangles)
      const TT = T(), g = new TT.Group();
      let sd = 31; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const N = 6, U = 1.05, half = N * U / 2, B = ['..ATTA', 'A.....', 'T...A.', '.AT.TT', 'T....A', 'A..AT.'];
      const grass = k => M({ map: canvasTex('cmpG' + k, 128, 128, (c, W, H) => { c.fillStyle = k ? '#9fcb6a' : '#8cbd5a'; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 46; i++) { c.strokeStyle = rnd() < .5 ? 'rgba(60,110,30,.32)' : 'rgba(225,248,175,.32)'; c.lineWidth = 2; const x = rnd() * W, y = rnd() * H; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3 + rnd() * 4, y - 6 - rnd() * 5); c.stroke(); } }), roughness: .9, bump: false });
      const GM = [grass(0), grass(1)], logM = M({ color: 0x8a5a32, roughness: .75, bump: false }), endM = M({ color: 0xc89a6a, roughness: .8, bump: false });
      g.add(mesh(RT(N * U + .7, .3, N * U + .7, .16, 2, 3), logM, 0, .15, 0));
      const tileG = share(RT(U - .05, .14, U - .05, .06, 2, 2));
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) g.add(mesh(tileG, GM[(i + j) % 2], -half + (j + .5) * U, .3 + .07, -half + (i + .5) * U));
      // the log fence: four rails and a post at each corner and halfway
      [-1, 1].forEach(s => { const r1 = mesh(share(new TT.CylinderGeometry(.11, .11, N * U + .5, 10)), logM, 0, .5, s * (half + .2)); r1.rotation.z = Math.PI / 2; g.add(r1);
        const r2 = mesh(share(new TT.CylinderGeometry(.11, .11, N * U + .5, 10)), logM, s * (half + .2), .5, 0); r2.rotation.x = Math.PI / 2; g.add(r2); });
      const postG = share(new TT.CylinderGeometry(.16, .16, .5, 12)), capG = share(new TT.CircleGeometry(.16, 12));
      [-1, 0, 1].forEach(a => [-1, 0, 1].forEach(b => { if (!a && !b) return; const x = a * (half + .2), z = b * (half + .2);
        g.add(mesh(postG, logM, x, .55, z)); const cp = mesh(capG, endM, x, .801, z); cp.rotation.x = -Math.PI / 2; g.add(cp); }));
      const top = .44, leafD = M({ color: 0x2f7a30, roughness: .65, bump: false }), leafL = M({ color: 0x4e9e3c, roughness: .6, bump: false }), trunkM = M({ color: 0x7a4c28, roughness: .85, bump: false });
      const sph = share(new TT.SphereGeometry(1, 12, 9)), trG = share(new TT.CylinderGeometry(.07, .09, .3, 8));
      const tree = (x, z) => { const t = new TT.Group(); t.add(mesh(trG, trunkM, 0, .15, 0));
        [[-.17, .36, .05, .2, leafD], [.17, .36, -.04, .2, leafD], [0, .4, .16, .19, leafD], [0, .55, -.02, .25, leafL]].forEach(([a, y, b, r, m]) => { const s2 = mesh(sph, m, a, y, b); s2.scale.setScalar(r); t.add(s2); });
        t.position.set(x, top, z); t.rotation.y = rnd() * 6.28; t.scale.setScalar(1.3); return t; };
      const tentSh = new TT.Shape(); tentSh.moveTo(-.33, 0); tentSh.lineTo(.33, 0); tentSh.lineTo(0, .5); tentSh.closePath();
      const tentG = share(new TT.ExtrudeGeometry(tentSh, { depth: .56, bevelEnabled: false })); tentG.translate(0, 0, -.28);
      const doorSh = new TT.Shape(); doorSh.moveTo(-.12, 0); doorSh.lineTo(.12, 0); doorSh.lineTo(0, .32); doorSh.closePath(); const doorG = share(new TT.ShapeGeometry(doorSh));
      const COL = [[0xf39a48, 0x7a3a18], [0x4fa3c8, 0x1f4b62], [0xf2c14a, 0x7a5a12], [0xe5654e, 0x6a2418]], TM = COL.map(([a, b]) => [M({ color: a, roughness: .65, bump: false }), M({ color: b, roughness: .75, bump: false })]);
      const tent = (x, y, z, k, ry) => { const t = new TT.Group(); t.add(mesh(tentG, TM[k][0])); const d = mesh(doorG, TM[k][1], 0, .005, .285); d.castShadow = false; t.add(d);
        t.position.set(x, y, z); t.rotation.y = ry; t.scale.setScalar(1.25); return t; };
      let nt = 0;
      B.forEach((row, i) => [...row].forEach((ch, j) => { const x = -half + (j + .5) * U, z = -half + (i + .5) * U;
        if (ch === 'T') g.add(tree(x, z)); else if (ch === 'A') g.add(tent(x, top, z, nt++ % 4, (rnd() - .5) * .5)); }));
      // the spare tent and a coil of rope on the table, in front
      g.add(tent(half + 1.1, 0, .9, 1, .7));
      const rope = mesh(share(new TT.TorusGeometry(.32, .05, 6, 20)), M({ color: 0xd9c39a, roughness: .9, bump: false }), half + 1.05, .05, -.5); rope.rotation.x = Math.PI / 2; g.add(rope);
      return g;
    },
    floe() {   // ペンギンすべり (2026-12-20, the simple showcase, like its icon in icons3d.js): a 6×6 frozen pond in a snowbank on a wooden
      // tray — glossy ice cells in two blues, grey rocks, holes of dark water (two already plugged by a sunk crate's planks), fish crates
      // on the ice, and the penguin in its red scarf beside the next one to shove; a spare crate and a fish on the table. (~5k triangles:
      // the cells one shared rounded block, the penguin low spheres)
      const TT = T(), g = new TT.Group();
      let sd = 41; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const N = 6, U = 1.05, half = N * U / 2, B = ['#..B.o', '..#...', 'o.B..H', '...#..', '.H..B.', 'P...#o'];
      const trayM = M({ color: 0x7a4a28, roughness: .6, bump: false }), snowM = M({ color: 0xeef5fa, roughness: .8, bump: false });
      const iceM = [M({ color: 0x8ccbe8, roughness: .12, clearcoat: .6, clearcoatRoughness: .1, bump: false }), M({ color: 0x9fd6ee, roughness: .12, clearcoat: .6, clearcoatRoughness: .1, bump: false })];
      const waterM = M({ color: 0x174d6e, roughness: .06, clearcoat: 1, bump: false }), rimM = M({ color: 0xd6e8f2, roughness: .5, bump: false });
      const rockM = M({ color: 0x8d97a0, roughness: .8, bump: false }), woodM = M({ color: 0xc98a4e, roughness: .6, bump: false }), woodD = M({ color: 0x8e5a2b, roughness: .7, bump: false });
      g.add(mesh(RT(N * U + 1, .3, N * U + 1, .2, 2, 3), trayM, 0, .15, 0));
      g.add(mesh(RT(N * U + .6, .16, N * U + .6, .18, 2, 2), snowM, 0, .38, 0));
      const tileG = share(RT(U - .05, .1, U - .05, .06, 2, 2)), rimG = share(RT(U - .04, .05, U - .04, .1, 2, 2)), waterG = share(RT(U - .26, .055, U - .26, .08, 2, 2));
      const rockG = share(new TT.DodecahedronGeometry(.36, 0)), plankG = share(RT(.66, .05, .2, .03, 1, 1));
      const crateG = share(RT(.72, .56, .72, .06, 2, 2)), bandG = share(new TT.BoxGeometry(.74, .07, .07)), bandG2 = share(new TT.BoxGeometry(.07, .07, .74));
      const top = .46 + .1;
      const crate = (x, y, z, ry) => { const c = new TT.Group(); c.add(mesh(crateG, woodM, 0, .28, 0));
        [-1, 1].forEach(k => { c.add(mesh(bandG, woodD, 0, .28 + k * .15, .36)); c.add(mesh(bandG2, woodD, .36, .28 + k * .15, 0)); });
        c.position.set(x, y, z); c.rotation.y = ry; return c; };
      B.forEach((row, i) => [...row].forEach((ch, j) => { const x = -half + (j + .5) * U, z = -half + (i + .5) * U;
        if (ch === 'o' || ch === 'H') { g.add(mesh(rimG, rimM, x, .46 + .025, z)); g.add(mesh(waterG, waterM, x, .46 + .03, z));
          if (ch === 'H') [-1, 0, 1].forEach(k => g.add(mesh(plankG, k ? woodM : woodD, x, .46 + .075, z + k * .22)));
          return; }
        g.add(mesh(tileG, iceM[(i + j) % 2], x, .46 + .05, z));
        if (ch === '#') { const r = mesh(rockG, rockM, x, top + .2, z); r.scale.set(1.05, .7, .95); r.rotation.set(rnd(), rnd() * 6, 0); g.add(r); }
        else if (ch === 'B') g.add(crate(x, top, z, (rnd() - .5) * .2));
        else if (ch === 'P') { const pg = new TT.Group(), S = share(new TT.SphereGeometry(1, 14, 10));
          const blk = M({ color: 0x22262e, roughness: .35, bump: false }), wht = M({ color: 0xfbfbf8, roughness: .45, bump: false }), org = M({ color: 0xf0a030, roughness: .45, bump: false }), red = M({ color: 0xe0533d, roughness: .55, bump: false });
          const sp = (m, px, py, pz, sx, sy, sz) => { const o = mesh(S, m, px, py, pz); o.scale.set(sx, sy, sz); pg.add(o); return o; };
          sp(blk, 0, .42, 0, .34, .42, .32); sp(wht, 0, .38, .16, .26, .31, .17); sp(blk, 0, .86, .02, .25, .25, .25); sp(wht, 0, .84, .14, .22, .17, .12);
          [-1, 1].forEach(k => { sp(blk, k * .08, .9, .245, .042, .042, .042); sp(org, k * .13, .03, .12, .12, .04, .15); const w = sp(blk, k * .34, .5, .06, .05, .16, .1); w.rotation.z = k * -.7; });
          const bk = mesh(share(new TT.ConeGeometry(.06, .15, 10)), org, 0, .82, .3); bk.rotation.x = Math.PI / 2; pg.add(bk);
          const sc = mesh(share(new TT.TorusGeometry(.21, .06, 8, 20)), red, 0, .68, .03); sc.rotation.x = Math.PI / 2 + .1; pg.add(sc);
          pg.position.set(x, top, z); pg.rotation.y = -.9; pg.scale.setScalar(1.5); g.add(pg); } }));
      // the spare crate and a little fish on the table, in front
      g.add(crate(half + 1.15, 0, 1.1, .6));
      const fish = new TT.Group(), fM = M({ color: 0x9fb4c4, roughness: .3, bump: false }), bodyF = mesh(share(new TT.SphereGeometry(.22, 12, 8)), fM); bodyF.scale.set(1.5, .5, .6); fish.add(bodyF);
      const tail = mesh(share(new TT.ConeGeometry(.14, .2, 3)), fM, -.38, 0, 0); tail.rotation.z = Math.PI / 2; fish.add(tail); fish.position.set(half + 1.05, .1, -.4); fish.rotation.y = .5; g.add(fish);
      return g;
    },
    potion() {   // まぜまぜポーション (2026-12-20, the simple showcase, like its icon in icons3d.js): an oak apothecary tray holding five glass
      // bottles in a row — three already sorted and corked (ruby, honey gold, sky blue: four layers of one colour), one still mixed
      // (sage, violet, sage) and one empty — with a spare cork and two spilt drops on the table beside it. (~4k triangles: lathed
      // glass, the layers short cylinders, the tray one rounded block with a low rail)
      const TT = T(), g = new TT.Group();
      let sd = 23; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const oak = M({ map: canvasTex('ptnOak', 512, 256, (c, W, H) => { c.fillStyle = '#b5814c'; c.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += 3) { c.fillStyle = `rgba(${rnd() < .5 ? '108,62,28' : '255,226,180'},${(.05 + rnd() * .1).toFixed(3)})`; c.fillRect(0, y + Math.sin(y * .05) * 3, W, 1 + rnd() * 2); }
        for (let k = 0; k < 4; k++) { c.strokeStyle = 'rgba(100,55,24,.2)'; c.lineWidth = 2; c.beginPath(); c.ellipse(rnd() * W, rnd() * H, 30, 6, 0, 0, 7); c.stroke(); } }), roughness: .5, clearcoat: .3, clearcoatRoughness: .5, bump: false });
      const TW = 7.4, TD = 2.6;
      g.add(mesh(RT(TW, .34, TD, .14, 2, 3), oak, 0, .17, 0));
      [-1, 1].forEach(s => g.add(mesh(RT(TW - .1, .28, .16, .07, 2, 2), oak, 0, .34 + .14, s * (TD / 2 - .14))));   // the low rails, front and back
      const glass = M({ color: 0xf2f7ff, roughness: .05, transparent: true, opacity: .3, depthWrite: false, clearcoat: 1, clearcoatRoughness: .05, bump: false });
      const rimM = M({ color: 0xffffff, roughness: .1, transparent: true, opacity: .6, bump: false });
      const corkM = M({ map: canvasTex('ptnCork', 64, 64, (c, W) => { c.fillStyle = '#c68b4c'; c.fillRect(0, 0, W, W);
        for (let k = 0; k < 260; k++) { c.fillStyle = rnd() < .5 ? 'rgba(90,50,20,.35)' : 'rgba(255,220,170,.3)'; c.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2, 1 + rnd() * 2); } }), roughness: .85, bumpScale: .01 });
      const POT = [0xd8413a, 0xf0c03a, 0x4aa2e6, 0x5fae6a, 0x8b4fd2], LM = {};
      const liq = k => LM[k] || (LM[k] = M({ color: POT[k], roughness: .2, emissive: POT[k], emissiveIntensity: .1, bump: false }));
      const R = .42, LH = .4, CAP = 4, BH = CAP * LH + .16;
      const glassG = share(new TT.LatheGeometry([[0, 0], [R * .9, 0], [R, .06], [R, BH], [R * .9, BH + .14], [R * .5, BH + .3], [R * .46, BH + .52], [R * .54, BH + .56], [R * .5, BH + .62]].map(([r, y]) => new TT.Vector2(r, y)), 18));
      const layerG = share(new TT.CylinderGeometry(R * .88, R * .88, LH, 16)), corkG = share(new TT.CylinderGeometry(R * .44, R * .38, .36, 14)), rimG = share(new TT.TorusGeometry(R * .52, .035, 6, 20));
      const bottle = (layers, corked, x, z) => { const b = new TT.Group();
        layers.forEach((k, i) => b.add(mesh(layerG, liq(k), 0, .08 + i * LH + LH / 2, 0)));
        const gl = mesh(glassG, glass); gl.castShadow = false; b.add(gl);
        const rm = mesh(rimG, rimM, 0, BH + .58, 0); rm.rotation.x = Math.PI / 2; rm.castShadow = false; b.add(rm);
        if (corked) b.add(mesh(corkG, corkM, 0, BH + .7, 0));
        b.position.set(x, .34, z); b.rotation.y = rnd() * 6.28; return b; };
      const SET = [[[0, 0, 0, 0], 1], [[1, 1, 1, 1], 1], [[3, 4, 3], 0], [[2, 2, 2, 2], 1], [[], 0]];
      SET.forEach(([L, c], i) => g.add(bottle(L, c, (i - 2) * 1.34, (i % 2 ? .12 : -.1))));
      // the spare cork lying on its side, and two drops spilt on the table (violet and sage)
      const sc = mesh(corkG, corkM, TW / 2 + .5, R * .4, .7); sc.rotation.set(0, .6, Math.PI / 2); g.add(sc);
      const dropG = share(new TT.SphereGeometry(.16, 12, 8));
      [[4, TW / 2 + .9, -.5, 1], [3, TW / 2 + .45, -.95, .7]].forEach(([k, x, z, s]) => { const d = mesh(dropG, liq(k), x, .03, z); d.scale.set(s * 1.3, .28, s); g.add(d); });
      return g;
    },
    gallery() {   // ともしびギャラリー (2026-12-11, the simple showcase, like its icon in icons3d.js): a 6×6 gallery floor on a walnut tray —
      // honey parquet cells, plaster wall blocks with cream tops (the numbered ones carry a brass plate with the count), the puzzle nearly
      // solved: seven brass oil lamps lit, their floor glowing warm along the rows and columns they light, the last lamp lifting off over
      // its cell in the bottom-left corner, whose row and column are still in shadow
      const TT = T(), g = new TT.Group(), N = 6, U = 1.2, half = N * U / 2;
      const B0 = ['x.....', '....2x', '..3...', '...2..', '1x....', '.....x'];   // (solved with puzzle/gallery/engine.js: one answer)
      const LAMPS = [[0, 4], [1, 2], [2, 1], [2, 4], [3, 2], [3, 5], [4, 3]], HERO = [5, 0];
      const wall = (i, j) => i < 0 || j < 0 || i >= N || j >= N || B0[i][j] !== '.';
      const lit = Array.from({ length: N }, () => Array(N).fill(0));
      LAMPS.forEach(([i, j]) => { lit[i][j] = 1; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([di, dj]) => { for (let a = i + di, b = j + dj; !wall(a, b); a += di, b += dj) lit[a][b] = 1; }); });
      let sd = 29; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const cx = j => -half + (j + .5) * U, cz = i => -half + (i + .5) * U;
      // the walnut tray
      const walnut = M({ map: canvasTex('glWalnut', 512, 512, (c, W, H) => { c.fillStyle = '#6b4428'; c.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += 3) { c.fillStyle = `rgba(${rnd() < .5 ? '40,22,10' : '190,140,90'},${(.05 + rnd() * .1).toFixed(3)})`; c.fillRect(0, y + Math.sin(y * .05) * 4, W, 1 + rnd() * 2); } }), roughness: .45, clearcoat: .4, clearcoatRoughness: .4, bump: false });
      const BW = N * U + 1.0; g.add(mesh(RT(BW, .5, BW, .24, 2, 4, 1), walnut, 0, .25, 0));
      const H0 = .5;
      // the parquet cells: herringbone-ish oak strips, warm where a lamp reaches, dusky where none does yet
      const floorM = k => M({ map: canvasTex('glFloor' + k, 256, 256, (c, W) => { c.fillStyle = k ? '#e9bf7c' : '#a88560'; c.fillRect(0, 0, W, W);
        for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) { const x = q * W / 2, y = r * W / 4; c.fillStyle = `rgba(${k ? '255,230,170' : '80,55,35'},${(.08 + rnd() * .12).toFixed(3)})`; c.fillRect(x + 2, y + 2, W / 2 - 4, W / 4 - 4);
          c.strokeStyle = k ? 'rgba(150,95,40,.35)' : 'rgba(50,32,18,.4)'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, W / 2 - 3, W / 4 - 3); }
        if (k) { const gr = c.createRadialGradient(W / 2, W / 2, 10, W / 2, W / 2, W * .7); gr.addColorStop(0, 'rgba(255,236,170,.45)'); gr.addColorStop(1, 'rgba(255,200,110,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, W); } }),
        roughness: .55, emissive: k ? 0x5a3608 : 0x000000, emissiveIntensity: k ? .5 : 0, bump: false });
      const FL = [floorM(0), floorM(1)], floorGeo = RT(U - .06, .08, U - .06, .03, 1, 2);
      // plaster wall blocks, a brass plate with its count on the numbered ones
      const plaster = M({ color: 0xe9dfcf, roughness: .85 }), wallTop = M({ color: 0xf6efe2, roughness: .8 });
      const plateM = d => M({ map: canvasTex('glPlate' + d, 128, 128, (c, W) => { const gr = c.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#f2cf7a'); gr.addColorStop(1, '#b8862f'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
        c.strokeStyle = 'rgba(90,55,10,.55)'; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, W - 16);
        c.font = '700 84px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4a2c0c'; c.fillText(d, W / 2, W / 2 + 6); }), roughness: .3, metalness: .6, bump: false });
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = cx(j), z = cz(i), ch = B0[i][j];
        if (ch === '.') { g.add(mesh(floorGeo, FL[lit[i][j]], x, H0 + .04, z)); continue; }
        const blk = mesh(RT(U - .04, .62, U - .04, .06, 1, 2), [plaster, plaster, wallTop, plaster, plaster, plaster], x, H0 + .31, z); g.add(blk);
        if (ch !== 'x') { const pl = mesh(new TT.BoxGeometry(U * .62, .05, U * .62), [plateM(ch), plateM(ch), plateM(ch), plateM(ch), plateM(ch), plateM(ch)], x, H0 + .645, z); pl.rotation.y = (rnd() - .5) * .06; g.add(pl); } }
      // the lamps: a brass foot and font, a frosted glass chimney glowing, a small flame inside
      const brass = M({ color: 0xc89a44, roughness: .28, metalness: .75, clearcoat: .5 });
      const glass = M({ color: 0xfff1cf, emissive: 0xffb84a, emissiveIntensity: 1.1, roughness: .2, transparent: true, opacity: .82 });
      const flame = M({ color: 0xffe08a, emissive: 0xffa22a, emissiveIntensity: 2.2, roughness: .4, bump: false });
      const footG = new TT.CylinderGeometry(.26, .32, .12, 14), fontG = new TT.SphereGeometry(.22, 12, 7), neckG = new TT.CylinderGeometry(.08, .1, .1, 12),
        chimG = new TT.LatheGeometry([[.13, 0], [.19, .08], [.2, .2], [.15, .34], [.11, .46], [.115, .5]].map(([r, y]) => new TT.Vector2(r, y)), 12), flameG = new TT.SphereGeometry(.06, 8, 5);
      const lamp = () => { const l = new TT.Group();
        l.add(mesh(footG, brass, 0, .06, 0)); const f = mesh(fontG, brass, 0, .24, 0); f.scale.y = .7; l.add(f); l.add(mesh(neckG, brass, 0, .42, 0));
        const ch = mesh(chimG, glass, 0, .46, 0); ch.castShadow = false; l.add(ch); const fl = mesh(flameG, flame, 0, .6, 0); fl.scale.set(.8, 1.6, .8); fl.castShadow = false; l.add(fl); return l; };
      LAMPS.forEach(([i, j]) => { const l = lamp(); l.position.set(cx(j) + (rnd() - .5) * .06, H0 + .08, cz(i) + (rnd() - .5) * .06); l.rotation.y = rnd() * 6; g.add(l); });
      // the last lamp, lifting off over its corner cell, a little tilted
      const hero = lamp(); hero.position.set(cx(HERO[1]) + .1, H0 + 1.7, cz(HERO[0]) - .05); hero.rotation.set(.18, .4, -.12); g.add(hero);
      // a small framed painting leaning on the tray's side (the gallery's own touch)
      const frameM = M({ color: 0xb98a3c, roughness: .35, metalness: .55 });
      const art = M({ map: canvasTex('glArt', 256, 192, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8fb6d8'); gr.addColorStop(.6, '#f2d9a0'); gr.addColorStop(1, '#6f9a5a'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        c.fillStyle = '#4e7a42'; c.beginPath(); c.moveTo(0, H * .78); c.quadraticCurveTo(W * .35, H * .55, W * .6, H * .72); c.quadraticCurveTo(W * .8, H * .62, W, H * .7); c.lineTo(W, H); c.lineTo(0, H); c.fill();
        c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(W * .72, H * .3, 18, 0, 7); c.fill(); }), roughness: .7, bump: false });
      const pic = new TT.Group(); pic.add(mesh(new TT.BoxGeometry(1.5, 1.15, .1), frameM)); const cv = mesh(new TT.PlaneGeometry(1.24, .9), art, 0, 0, .056); cv.castShadow = false; pic.add(cv);
      pic.position.set(BW / 2 + .5, .8, -1.1); pic.rotation.set(-.32, -Math.PI / 2 + .25, 0); g.add(pic);
      return g;
    },
    hotaru() {   // ほたるのよる (2026-12-20, the simple showcase, like its icon in icons3d.js): a 5×5 night meadow in a cedar tray — mossy
      // turf cells with a paper-cut leaf on each, the puzzle nearly done: three fireflies still glowing on their leaves (one more tap on the
      // centre-right leaf puts out the last cross), the others asleep, and one firefly lifting off over the corner with its lantern lit
      const TT = T(), g = new TT.Group(), N = 5, U = 1.2, half = N * U / 2;
      const LIT = ['00000', '00010', '00111', '00010', '00000'];
      let sd = 17; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const cx = j => -half + (j + .5) * U, cz = i => -half + (i + .5) * U;
      const cedar = M({ map: canvasTex('htCedar', 512, 512, (c, W, H) => { c.fillStyle = '#7a4e2e'; c.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += 3) { c.fillStyle = `rgba(${rnd() < .5 ? '45,25,12' : '200,150,100'},${(.05 + rnd() * .1).toFixed(3)})`; c.fillRect(0, y + Math.sin(y * .04) * 5, W, 1 + rnd() * 2); } }), roughness: .5, bump: false });
      const BW = N * U + .9; g.add(mesh(RT(BW, .5, BW, .24, 2, 4, 1), cedar, 0, .25, 0));
      g.add(mesh(new TT.BoxGeometry(N * U + .1, .06, N * U + .1), M({ color: 0x1a2a1e, roughness: .95 }), 0, .53, 0));
      const H0 = .56;
      const turfM = k => M({ map: canvasTex('htTurf' + k, 128, 128, (c, W) => { c.fillStyle = k ? '#3f6136' : '#2b4530'; c.fillRect(0, 0, W, W);
        for (let q = 0; q < 160; q++) { c.fillStyle = `rgba(${rnd() < .5 ? '20,40,20' : k ? '150,190,90' : '90,130,80'},${(.1 + rnd() * .2).toFixed(3)})`; c.fillRect(rnd() * W, rnd() * W, 2 + rnd() * 3, 2 + rnd() * 3); } }),
        roughness: .92, emissive: k ? 0x2a3e0e : 0x000000, emissiveIntensity: k ? .45 : 0, bump: false });
      const TF = [turfM(0), turfM(1)], turfGeo = RT(U - .08, .12, U - .08, .05, 1, 2);
      const leafS = new TT.Shape(); leafS.moveTo(-.44, 0); leafS.bezierCurveTo(-.24, -.3, .24, -.3, .44, 0); leafS.bezierCurveTo(.24, .3, -.24, .3, -.44, 0);
      const leafG = new TT.ExtrudeGeometry(leafS, { depth: .03, bevelEnabled: false, curveSegments: 5 }); leafG.rotateX(-Math.PI / 2);
      const LF = [M({ color: 0x4a6c3c, roughness: .7, bump: false }), M({ color: 0x86b24e, roughness: .65, emissive: 0x3e5e12, emissiveIntensity: .6, bump: false })];
      const veinG = new TT.BoxGeometry(.7, .012, .022), veinM = M({ color: 0x2c4a22, roughness: .8, bump: false });
      const glowM = M({ color: 0xd6ec3a, emissive: 0xb0d010, emissiveIntensity: .75, roughness: .35, bump: false }), dimM = M({ color: 0x8a8456, roughness: .6, bump: false });
      const haloM = M({ color: 0xc8e040, emissive: 0xa8c818, emissiveIntensity: .6, transparent: true, opacity: .3, roughness: 1, depthWrite: false, bump: false });
      const bodyM = M({ color: 0x2a2622, roughness: .45, bump: false }), headM = M({ color: 0xd8604a, roughness: .45, bump: false }), wingM = M({ color: 0x3a332c, roughness: .35, transparent: true, opacity: .8, bump: false });
      const bodyG = new TT.SphereGeometry(.1, 8, 6), headG = new TT.SphereGeometry(.065, 6, 5), lanG = new TT.SphereGeometry(.15, 10, 7), haloG = new TT.SphereGeometry(.22, 10, 6), wingG = new TT.SphereGeometry(.12, 8, 5);
      const fly = (s, lit) => { const f = new TT.Group();
        const b = mesh(bodyG, bodyM, 0, .02, -.08); b.scale.set(.8, .7, 1.2); f.add(b); f.add(mesh(headG, headM, 0, .03, -.22));
        const l = mesh(lanG, lit ? glowM : dimM, 0, 0, .13); l.scale.set(.9, .85, 1.15); f.add(l);
        if (lit) { const h = mesh(haloG, haloM, 0, 0, .13); h.castShadow = false; f.add(h); }
        [-1, 1].forEach(k => { const w = mesh(wingG, wingM, k * .085, .1, -.05); w.scale.set(.55, .1, 1.4); w.rotation.set(0, k * .3, k * .28); f.add(w); });
        f.scale.setScalar(s); return f; };
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = cx(j), z = cz(i), on = +LIT[i][j], a = ((i * 5 + j) * 37 % 60 - 30) * Math.PI / 180;
        g.add(mesh(turfGeo, TF[on], x, H0 + .06, z));
        const lf = mesh(leafG, LF[on], x, H0 + .13, z); lf.rotation.y = a; g.add(lf);
        const v = mesh(veinG, veinM, x, H0 + .165, z); v.rotation.y = a; v.castShadow = false; g.add(v);
        if (on) { const f = fly(1.1, true); f.position.set(x, H0 + .26, z); f.rotation.y = rnd() * 6; g.add(f); }
      }
      const hero = fly(2.4, true); hero.position.set(cx(0) - .2, H0 + 2.2, cz(N - 1) + .2); hero.rotation.set(.22, .7, -.12); g.add(hero);
      return g;
    },
    sumcross() {   // サムクロス (2026-12-11, the simple showcase, like its icon in icons3d.js): a 6×6 sum-cross board on an oak tray — slate clue
      // blocks cut by a cream diagonal (across sums upper right, down sums lower left), cream cells with the digits written in red pencil, the
      // grid nearly solved: one cell still empty with its 5 lifting off the board, the red pencil and a white eraser laid beside it
      const TT = T(), g = new TT.Group(), N = 6, U = 1.2, half = N * U / 2;
      const SOL = ['######', '###938', '##9612', '#31#59', '#9812#', '#762##'], HOLE = [3, 4];   // (atlas/historia/s/sumcross.json's board)
      const at = (y, x) => (SOL[y] || '')[x] || '#';
      const run = (y, x, dy, dx) => { let s = 0, n = 0; for (let i = y + dy, j = x + dx; at(i, j) !== '#'; i += dy, j += dx) { s += +at(i, j); n++; } return n > 1 ? s : 0; };
      let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const SL = '#34405a', CR = '#fbf3df', RED = '#c8462f';
      const paper = (c, W, H) => { for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${rnd() < .5 ? '120,90,50' : '255,255,255'},${(rnd() * .06).toFixed(3)})`; c.fillRect(rnd() * W, rnd() * H, 2, 2); } };
      // the oak tray: a warm grain on a deep rim, the board sunk a little into it
      const oak = M({ map: canvasTex('smxOak', 512, 512, (c, W, H) => { c.fillStyle = '#c08a52'; c.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += 3) { c.fillStyle = `rgba(${rnd() < .5 ? '110,66,30' : '236,196,140'},${(.05 + rnd() * .1).toFixed(3)})`; c.fillRect(0, y + Math.sin(y * .05) * 2, W, 1 + rnd() * 2); }
        for (let k = 0; k < 5; k++) { const x = rnd() * W, y = rnd() * H; c.strokeStyle = 'rgba(110,66,30,.18)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 26, 8, 0, 0, 7); c.stroke(); } }), roughness: .55, clearcoat: .3, clearcoatRoughness: .5, bump: false });
      const B = N * U + 1.0; g.add(mesh(RT(B, .5, B, .22, 2, 4, 1), oak, 0, .25, 0));   // (RT: the light rounded block, open underneath)
      const well = mesh(RT(N * U + .16, .06, N * U + .16, .03, 1, 2), M({ color: 0x6e4a2a, roughness: .8 }), 0, .5, 0); g.add(well);
      const H0 = .52, cx = j => -half + (j + .5) * U, cz = i => -half + (i + .5) * U;
      const slateSide = M({ color: 0x2b3650, roughness: .5, clearcoat: .25 }), creamSide = M({ color: 0xeadcbc, roughness: .75 });
      const clueTop = (a, d) => M({ map: canvasTex('smxC' + a + '-' + d, 256, 256, (c, W) => {
        const gr = c.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#3d4a66'); gr.addColorStop(1, SL); c.fillStyle = gr; c.fillRect(0, 0, W, W);
        for (let k = 0; k < 400; k++) { c.fillStyle = `rgba(255,255,255,${(rnd() * .05).toFixed(3)})`; c.fillRect(rnd() * W, rnd() * W, 2, 2); }   // (slate grain)
        c.strokeStyle = 'rgba(251,243,223,.8)'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(20, 20); c.lineTo(W - 20, W - 20); c.stroke();
        c.fillStyle = CR; c.textAlign = 'center'; c.textBaseline = 'middle';
        const f = n => '700 ' + (n > 9 ? 92 : 112) + 'px Fredoka, "Arial Rounded MT Bold", sans-serif';
        if (a) { c.font = f(a); c.fillText(String(a), W * .7, W * .3 + 6); } if (d) { c.font = f(d); c.fillText(String(d), W * .3, W * .7 + 6); } }), roughness: .45, bump: false });
      const cellTop = v => M({ map: canvasTex('smxD' + v, 256, 256, (c, W) => { c.fillStyle = CR; c.fillRect(0, 0, W, W); paper(c, W, W);
        if (!v) return; c.save(); c.translate(W / 2, W / 2 + 6); c.rotate((rnd() - .5) * .12);
        c.font = 'italic 600 150px Fredoka, "Zen Maru Gothic", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = 'rgba(200,70,47,.25)'; c.fillText(String(v), 3, 3); c.fillStyle = RED; c.fillText(String(v), 0, 0); c.restore(); }), roughness: .8, bump: false });
      const blank = M({ color: 0x2b3650, roughness: .55 });
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const v = at(i, j), x = cx(j), z = cz(i);
        if (v === '#') { const a = run(i, j, 0, 1), d = run(i, j, 1, 0), h = .52;
          g.add(mesh(RT(U - .08, h, U - .08, .16, 2, 3, 2), [slateSide, slateSide, a || d ? clueTop(a, d) : blank, slateSide, slateSide, slateSide], x, H0 + h / 2, z)); continue; }
        const hole = i === HOLE[0] && j === HOLE[1], h = hole ? .26 : .4, t = mesh(RT(U - .1, h, U - .1, Math.min(.16, h / 2), 2, 3, 2), [creamSide, creamSide, cellTop(hole ? 0 : +v), creamSide, creamSide, creamSide], x, H0 + h / 2, z);
        t.rotation.y = (rnd() - .5) * .03; g.add(t); }
      // the missing digit: its tile lifting off, a little turned, over its empty cell
      const hv = +at(HOLE[0], HOLE[1]), heroTop = M({ map: canvasTex('smxH' + hv, 256, 256, (c, W) => { c.fillStyle = '#d0543d'; c.fillRect(0, 0, W, W);
        c.fillStyle = '#fff'; c.font = '700 150px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(hv), W / 2, W / 2 + 8); }), roughness: .35, clearcoat: .5, bump: false });
      const heroSide = M({ color: 0xc8462f, roughness: .35, clearcoat: .5 });
      const hero = mesh(RB(U - .02, .42, U - .02, .18, 2), [heroSide, heroSide, heroTop, heroSide, heroSide, heroSide], cx(HOLE[1]) + .3, H0 + 1.6, cz(HOLE[0]) + .15);
      hero.rotation.set(.28, -.35, -.16); g.add(hero);
      // the red pencil (hexagonal, cedar cone, red lead, gold ferrule, pink eraser), laid along the tray's front
      const pen = new TT.Group(), part = (geo, mat, y) => { const o = mesh(geo, mat); o.position.y = y; pen.add(o); return o; };
      part(new TT.CylinderGeometry(.17, .17, 5.2, 6), M({ color: 0xc8462f, roughness: .4, clearcoat: .45 }), 0);
      part(new TT.CylinderGeometry(.17, .045, .66, 6), M({ color: 0xe4c08c, roughness: .8 }), -2.93);
      part(new TT.ConeGeometry(.045, .18, 8), M({ color: 0xb8321f, roughness: .5 }), -3.35).rotation.x = Math.PI;
      part(new TT.CylinderGeometry(.185, .185, .44, 16), M({ color: 0xd8b25a, metalness: .8, roughness: .3 }), 2.82);
      part(new TT.CylinderGeometry(.17, .17, .38, 16), M({ color: 0xf08aa0, roughness: .7 }), 3.22);
      pen.rotation.z = Math.PI / 2; pen.rotation.y = -.18; pen.position.set(.4, .17, B / 2 + .65); g.add(pen);
      // a white eraser with a slate sleeve, and a few rubbings
      const er = new TT.Group(); er.add(mesh(RT(1.3, .44, .78, .1, 2, 3, 1), M({ color: 0xfbfbf7, roughness: .8 }), 0, .22, 0)); er.add(mesh(RT(.82, .48, .82, .04, 1, 1), M({ color: 0x34405a, roughness: .6 }), .16, .22, 0));
      er.position.set(B / 2 + 1.1, 0, -1.6); er.rotation.y = .55; g.add(er);
      const crumb = M({ color: 0xf1ece0, roughness: .9 });
      for (let k = 0; k < 6; k++) { const c = mesh(new TT.CylinderGeometry(.05, .05, .22 + rnd() * .12, 6), crumb, B / 2 + .6 + rnd() * .9, .05, -.6 + rnd() * .8); c.rotation.set(Math.PI / 2, rnd() * 3, 0); c.castShadow = false; g.add(c); }
      return g;
    },
    hitofude() {   // ひとふでライン (2026-12-10, the game's neon look, as its icon in icons3d.js): the night board of a stage being played —
      // a dark glass panel with a faint dot grid in a dark glossy frame lined with a thin cyan tube, the theme's colour chip in its corner,
      // and the cat figure (puzzle/hitofude/tools/shapes.js 'cat', the home screen's sample) traced in one stroke: the lines drawn so far one lit
      // neon tube in the line's colour (pink: the ミント theme near the end), the rest dim glass tubes, the points rings on little glass
      // posts (lit where the line has passed), the pen's glowing bead and ring on the curve it is drawing
      const TT = T(), g = new TT.Group(), W = 8.4, F = W + .5, Y = .78, k = 7.2 / 100, LC = 0xff4aa6;
      const N = (col, o) => new TT.MeshBasicMaterial(Object.assign({ color: col, toneMapped: false }, o || {}));   // neon: unlit, outside the tone mapping
      const hot = new TT.Color(LC).lerp(new TT.Color(0xffffff), .5).getHex(), css = h => '#' + h.toString(16).padStart(6, '0');
      const PT = { E1: [12, 6], E2: [88, 6], H1: [32, 30], H2: [68, 30], C1: [8, 62], C2: [92, 62], B: [50, 94] };
      const xz = ([u, v]) => [(u - 50) * k, (v - 50) * k + .2];
      // the stroke C1 → E1 → H1 → H2 → E2 → C2, then on round the chin toward B (the pen at t = .55); B → C1 still to go
      const qb = (A, Q, B, t) => [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * Q[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * Q[1] + t * t * B[1]];
      const curve = (A, Q, B, t0, t1, n = 16) => { const o = []; for (let i = 0; i <= n; i++) o.push(qb(A, Q, B, t0 + (t1 - t0) * i / n)); return o; };
      const TP = .55, LIT = [['C1', 'E1'], ['E1', 'H1'], ['H1', 'H2'], ['H2', 'E2'], ['E2', 'C2']].map(([a, b]) => [PT[a], PT[b]]);
      LIT.push(curve(PT.C2, [84, 94], PT.B, 0, TP));
      const DIM = [curve(PT.C2, [84, 94], PT.B, TP, 1), curve(PT.B, [16, 94], PT.C1, 0, 1)], pen = qb(PT.C2, [84, 94], PT.B, TP);
      const top = canvasTex('hfNeonTop', 1024, 1024, (c, w) => {
        const K = w / W, cx = v => w / 2 + v * K, gr = c.createRadialGradient(w * .5, w * .45, w * .05, w / 2, w / 2, w * .75);
        gr.addColorStop(0, '#174837'); gr.addColorStop(1, '#0a2119'); c.fillStyle = gr; c.fillRect(0, 0, w, w);
        c.fillStyle = 'rgba(150,255,225,.12)'; const st = .42 * K; for (let x = st / 2; x < w; x += st) for (let y = st / 2; y < w; y += st) { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
        // the light the tubes throw on the glass
        c.lineCap = c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
        const glow = (lines, col, a, lw, blur) => { c.save(); c.filter = `blur(${blur}px)`; c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = lw;
          lines.forEach(L => { c.beginPath(); L.forEach((p, i) => { const [x, z] = xz(p); i ? c.lineTo(cx(x), cx(z)) : c.moveTo(cx(x), cx(z)); }); c.stroke(); }); c.restore(); };
        glow(DIM, '#5fd6b4', .14, 16, 9); glow(LIT, css(LC), .5, 48, 22); glow(LIT, css(LC), .4, 16, 6);
        const [px, pz] = xz(pen); c.save(); c.filter = 'blur(18px)'; c.fillStyle = css(LC); c.globalAlpha = .7; c.beginPath(); c.arc(cx(px), cx(pz), 46, 0, 7); c.fill(); c.restore();
        // the theme chip in the top-left corner: the four colours of the ミント theme in a little pill (no name: the board is shown in every language)
        c.globalCompositeOperation = 'source-over'; const x0 = w * .05, y0 = w * .045, rr = (x, y, ww, hh, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, ww, hh, r); else c.rect(x, y, ww, hh); };
        c.fillStyle = 'rgba(8,20,18,.85)'; c.strokeStyle = 'rgba(120,230,210,.35)'; c.lineWidth = 2; rr(x0, y0, 96, 44, 22); c.fill(); c.stroke();
        c.save(); rr(x0 + 18, y0 + 14, 60, 16, 8); c.clip(); ['#5ff0c0', '#5cc8ff', '#ff6ab8', '#ffe066'].forEach((col, i) => { c.fillStyle = col; c.fillRect(x0 + 18 + i * 15, y0 + 14, 15, 16); }); c.restore();
      });
      const side = M({ color: 0x0d1f1c, roughness: .3, clearcoat: .5 }), frame = M({ color: 0x16302c, roughness: .2, clearcoat: .8 });
      g.add(mesh(RT(W, .4, W, .3, 2, 4, 1), [side, side, M({ map: top, roughness: .2, metalness: .1, clearcoat: .6, bump: false }), side, side, side], 0, .2, 0));
      [[0, -(F - .25) / 2, F, .5], [0, (F - .25) / 2, F, .5], [-(F - .25) / 2, 0, .5, F], [(F - .25) / 2, 0, .5, F]].forEach(([x, z, w, d]) => g.add(mesh(RT(w, .52, d, .12, 2, 3, 1), frame, x, .26, z)));
      const tube = (A, B, r, m, y) => { const a = new TT.Vector3(A[0], y, A[1]), b = new TT.Vector3(B[0], y, B[1]), t = mesh(new TT.CylinderGeometry(r, r, a.distanceTo(b), 8, 1, true), m);
        t.position.copy(a).add(b).multiplyScalar(.5); t.quaternion.setFromUnitVectors(new TT.Vector3(0, 1, 0), b.clone().sub(a).normalize()); t.castShadow = false; return t; };
      const path = (pts, r, m) => { const v = pts.map(p => { const [x, z] = xz(p); return new TT.Vector3(x, Y, z); });
        const t = mesh(v.length === 2 ? new TT.TubeGeometry(new TT.LineCurve3(v[0], v[1]), 1, r, 10, false) : new TT.TubeGeometry(new TT.CatmullRomCurve3(v), v.length, r, 10, false), m); t.castShadow = false; return t; };
      const e = W / 2 - .12, cyan = N(0x2ad2cc);
      [[[-e, -e], [e, -e]], [[e, -e], [e, e]], [[e, e], [-e, e]], [[-e, e], [-e, -e]]].forEach(([A, B]) => g.add(tube(A, B, .035, cyan, .42)));
      // the dim tubes: a pale glass sleeve round a dark core
      const glassM = M({ color: 0x8fdcc4, emissive: 0x2a9c80, emissiveIntensity: .3, roughness: .08, transparent: true, opacity: .4, depthWrite: false }), coreM = M({ color: 0x1a4a40, roughness: .3 });
      DIM.forEach(L => { g.add(path(L, .14, glassM)); g.add(path(L, .065, coreM)); });
      // the lit line: a hot core, the tube in the line's colour, a soft halo
      const coreL = N(hot), tubeL = N(LC), haloL = N(LC, { transparent: true, opacity: .17, depthWrite: false, blending: TT.AdditiveBlending });
      LIT.forEach(L => { g.add(path(L, .16, tubeL)); g.add(path(L, .32, haloL)); });   // (2026-12-11: no hot core inside: the opaque tube hid it)
      LIT.slice(0, 5).forEach(([, B]) => { const [x, z] = xz(B), j = mesh(new TT.SphereGeometry(.16, 10, 8), tubeL, x, Y, z); j.castShadow = false; g.add(j); });
      // the points: rings on glass posts — lit in the line's colour where it has passed, dim mint where it has not (B)
      const ringOff = M({ color: 0x7fd8bc, emissive: 0x2a9c80, emissiveIntensity: .45, roughness: .25 }), hole = M({ color: 0x0c1d1a, roughness: .3 });
      Object.keys(PT).forEach(id => { const on = id !== 'B', [x, z] = xz(PT[id]), o = new TT.Group(); o.position.set(x, Y, z);
        const r = mesh(new TT.TorusGeometry(.34, .09, 7, 24), on ? tubeL : ringOff); r.rotation.x = -Math.PI / 2; r.castShadow = false; o.add(r);
        const d = mesh(new TT.CircleGeometry(.27, 24), on ? coreL : hole); d.rotation.x = -Math.PI / 2; d.position.y = .01; o.add(d);
        const post = mesh(new TT.CylinderGeometry(.06, .09, Y - .4, 8, 1, true), glassM, 0, -(Y - .4) / 2, 0); post.castShadow = false; o.add(post);
        if (on) { const h = mesh(new TT.CircleGeometry(.62, 24), haloL); h.rotation.x = -Math.PI / 2; h.position.y = -.03; o.add(h); }
        g.add(o); });
      // the pen: a glowing bead in a ring of light at the line's end
      const [px, pz] = xz(pen);
      const bead = mesh(new TT.SphereGeometry(.26, 14, 10), N(0xfff0f8), px, Y + .06, pz); bead.castShadow = false; g.add(bead);
      const aura = mesh(new TT.SphereGeometry(.5, 14, 10), haloL, px, Y + .06, pz); aura.castShadow = false; g.add(aura);
      const pr = mesh(new TT.TorusGeometry(.62, .06, 6, 32), N(LC, { transparent: true, opacity: .85 }), px, Y, pz); pr.rotation.x = -Math.PI / 2; pr.castShadow = false; g.add(pr);
      return g;
    },
    nobiru() {   // にょろろんアナゴン (2026-12-08: voxels, like its icon in icons3d.js): a night-aquarium tank built of little cubes, 8 to a cell —
      // a frame of blue rock (an uneven top, a few corals and sea grass at the back), a floor of sand in two tones with grains, two
      // boulders — and Anagon the garden eel lying through it out of its burrow: a voxel tube in orange and white bands, round at the
      // turns, its head raised at the end (bead eyes, pink cheeks, a small mouth, white pectoral fins), the sand it has passed glowing
      // pale teal, the rest still to fill. One mesh per material, only the visible faces, a soft corner shade (AO) and a little
      // per-cube variation baked into the vertex colours; ~9k triangles (2026-12-11, was ~18k).
      const TT = T(), g = new TT.Group(), C = 1.25, n = 5, V = C / 8, FR = 5, NX = n * 8 + FR * 2, NY = 24, NZ = NX;
      const grid = new Uint8Array(NX * NY * NZ), at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ ? 0 : grid[(y * NZ + z) * NX + x];
      const pal = [null], palIx = {}, col = (hex, grp = 0) => { const k = hex + ':' + grp; if (!palIx[k]) { palIx[k] = pal.length; pal.push({ c: new TT.Color(hex).convertSRGBToLinear(), grp }); } return palIx[k]; };
      const set = (x, y, z, c) => { if (x >= 0 && y >= 0 && z >= 0 && x < NX && y < NY && z < NZ) grid[(y * NZ + z) * NX + x] = c; };
      const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      const SOLID = 0, BODY = 1, GLOW = 2;
      // --- the floor: a base of dark rock under one layer of sand (two tones by cell, a few grains), the passed cells glowing
      const DXY = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0] }; let c = 20; const cells = [c];
      for (const ch of 'UUUURRRRDDDD') { const d = DXY[ch]; c += d[0] + d[1] * n; cells.push(c); }
      const lit = new Set(cells.slice(1)), ROCKS = [6, 17];
      const sandA = [0xdcc08e, 0xd3b582, 0xe4cb9c], sandB = [0xd0b07a, 0xc6a56f, 0xdabd8a], glowC = [0xbfe9df, 0xb0e0d4, 0xd2f2ea], base = col(0x40597d);
      for (let x = FR; x < NX - FR; x++) for (let z = FR; z < NZ - FR; z++) {
        const ci = ((z - FR) >> 3) * n + ((x - FR) >> 3), r = hash(x, 1, z), k = r < .12 ? 1 : r > .9 ? 2 : 0;
        set(x, 0, z, base);
        set(x, 1, z, lit.has(ci) ? col(glowC[k], GLOW) : col((((x - FR) >> 3) + ((z - FR) >> 3)) & 1 ? sandB[k] : sandA[k]));
      }
      // --- the frame: blue rock, 5 cubes wide, its top uneven (4–6 high), the top layer lighter; coral and sea grass at the back
      const rockC = [0x6383ab, 0x6c8cb5, 0x6787b0, 0x7391b9], rockTop = [0x8ba7c9, 0x93aecf, 0x86a3c5];
      const fh = (x, z) => 4 + Math.round(Math.sin(x * .29 + z * .23) * .55 + Math.sin(x * .13 - z * .19 + 1.3) * .6 + (hash(x >> 2, 7, z >> 2) - .5) * .5);   // gentle swells, no single-cube spikes
      for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) {
        if (x >= FR && x < NX - FR && z >= FR && z < NZ - FR) continue;
        const cx = Math.min(x, NX - 1 - x), cz = Math.min(z, NZ - 1 - z), corner = cx + cz < 2;   // round off the outer corners
        if (corner) continue;
        let h = fh(x, z); if (cx === 0 || cz === 0) h -= 1;   // the outer edge a step lower: the frame reads as a rounded rim
        for (let y = 0; y <= h; y++) set(x, y, z, y === h ? col(rockTop[(hash(x >> 1, y, z >> 1) * 3) | 0]) : col(rockC[(hash(x >> 1, y >> 1, z >> 1) * 4) | 0]));   // (colour in 2-cube patches: stone, not static)
      }
      const top = (x, z) => { for (let y = NY - 1; y >= 0; y--) if (at(x, y, z)) return y; return -1; };
      // coral: a little branching pink fan, an orange tube clump; sea grass: green strands that lean (only on the back and side walls, so the floor stays in view)
      const coral = (x0, z0, hex, tips) => { const y0 = top(x0, z0) + 1, m = col(hex), m2 = col(tips);
        [[0, 0, 0], [0, 1, 0], [0, 2, 0], [-1, 2, 0], [-1, 3, 0], [1, 1, 0], [1, 2, 0], [2, 2, 0], [2, 3, 0], [0, 3, 1], [0, 4, 1]].forEach(([dx, dy, dz], i) => set(x0 + dx, y0 + dy, z0 + dz, i > 7 || dy === 3 && dx === -1 ? m2 : m)); };
      const tubes = (x0, z0) => { [[0, 0, 4], [1, 1, 3], [-1, 1, 2], [1, -1, 2]].forEach(([dx, dz, hh]) => { const y0 = top(x0 + dx, z0 + dz) + 1; for (let y = 0; y < hh; y++) set(x0 + dx, y0 + y, z0 + dz, col(y === hh - 1 ? 0xffd08a : 0xf08a4b)); }); };
      const grass = (x0, z0, hh, lean) => { const y0 = top(x0, z0) + 1; for (let y = 0; y < hh; y++) { const dx = Math.round(Math.sin(y * .5 + lean) * 1.1); set(x0 + dx, y0 + y, z0, col(y > hh - 3 ? 0x8fd17a : (y & 1) ? 0x4fa866 : 0x5cb470)); } };
      coral(8, 2, 0xf3a3be, 0xffd2e0); coral(NX - 12, 1, 0xf3a3be, 0xffd2e0); tubes(NX - 3, 12); tubes(2, NZ - 20);
      grass(3, 3, 9, 0); grass(5, 2, 7, 2); grass(NX - 4, 3, 10, 1); grass(NX - 3, 6, 6, 3); grass(22, 1, 6, 1.5); grass(2, 22, 7, 2.4);
      // --- two boulders: rounded lumps of blue-grey rock that fill their cells
      ROCKS.forEach((i, k) => { const x0 = FR + (i % n) * 8, z0 = FR + ((i / n) | 0) * 8;
        for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) { const dx = (x - 3.5) / 4.1, dz = (z - 3.5) / 4.1, rr = dx * dx + dz * dz; if (rr > 1.02) continue;
          const h = Math.round(.4 + 5.2 * Math.sqrt(Math.max(0, 1 - rr * (k ? .95 : 1.05))));   // a smooth dome (no stray cubes on top)
          for (let y = 2; y <= h + 1; y++) set(x0 + x, y, z0 + z, y === h + 1 ? col(rockTop[(hash(x >> 1, y, (z >> 1) + k) * 3) | 0]) : col(rockC[(hash((x >> 1) + k, y >> 1, z >> 1) * 4) | 0])); } });
      // --- the burrow at the start: a raised ring of pale sand round a dark hole
      { const x0 = FR + (cells[0] % n) * 8, z0 = FR + ((cells[0] / n) | 0) * 8, pale = col(0xefdcb2), pale2 = col(0xe6d0a2), hole = col(0x2a2026);
        for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) { const d = Math.hypot(x - 3.5, z - 3.5);
          if (d < 2.4) set(x0 + x, 1, z0 + z, hole); else if (d < 3.9) set(x0 + x, 2, z0 + z, hash(x, 2, z) < .3 ? pale2 : pale); } }
      // --- Anagon: a tube (radius 2.7 cubes) along the path through the cell centres, banded by the length along it; out of the burrow at
      // the start, its neck rising at the end to a round head facing the viewer (+z)
      const cc = i => [FR + (i % n) * 8 + 4, FR + ((i / n) | 0) * 8 + 4], R = 2.7, cy = 2 + R;
      const P = []; { const [x, z] = cc(cells[0]); P.push([x, -1, z]); }
      cells.forEach(i => { const [x, z] = cc(i); P.push([x, cy, z]); });
      const [hx, hz] = cc(cells[cells.length - 1]); P.pop(); P.push([hx, cy, hz - 1.5]); P.push([hx, cy + 3.5, hz + .2]);
      const segs = []; let L0 = 0; for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); segs.push({ a, d, l, s: L0 }); L0 += l; }
      const orange = col(0xf39a5a, BODY), orange2 = col(0xec8c4c, BODY), white = col(0xfff4ea, BODY), white2 = col(0xf6e9dc, BODY);
      const H = [hx, cy + 7.2, hz + 1], HR = 4.3;
      for (let x = FR; x < NX - FR; x++) for (let y = 0; y < NY; y++) for (let z = FR; z < NZ - FR; z++) {
        const p = [x + .5, y + .5, z + .5]; let best = 1e9, u = 0;
        for (const s of segs) { const w = [p[0] - s.a[0], p[1] - s.a[1], p[2] - s.a[2]]; let t = (w[0] * s.d[0] + w[1] * s.d[1] + w[2] * s.d[2]) / (s.l * s.l); t = Math.max(0, Math.min(1, t));
          const q = [s.a[0] + s.d[0] * t - p[0], s.a[1] + s.d[1] * t - p[1], s.a[2] + s.d[2] * t - p[2]], dd = q[0] * q[0] + q[1] * q[1] + q[2] * q[2]; if (dd < best) { best = dd; u = s.s + s.l * t; } }
        if (best <= R * R && y >= 1) { const band = (u + 1) % 9 >= 6, sh = hash(x, y, z) < .25; set(x, y, z, band ? (sh ? white2 : white) : (sh ? orange2 : orange)); }
      }
      // the head: a soft rounded block (a superellipsoid, 9 cubes across) with a flat front, so the face reads as pixel art — wide-set
      // 2×2 eyes low on the face, each with a white catch-light, rosy 2-cube cheeks under them, a one-cube dot of a mouth between (ユーザー 2026-12-08「口は点か直線」: the v read odd; the dot looked best) (2026-12-08
      // ユーザー「顔をもう少し可愛く」: the round front had made a snout of the middle column)
      const eye = col(0x241a2e, BODY), shine = col(0xffffff, BODY), cheek = col(0xf7a6b8, BODY), mouth = col(0x8c3b2c, BODY), fin = col(0xfff4ea, BODY), headC = col(0xf5a066, BODY), headT = col(0xf7a86f, BODY);
      const hc = H.map(Math.floor), KF = 3, front = {};
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) for (let k = -5; k <= KF; k++) {
        if (Math.abs(i / 4.6) ** 2.6 + Math.abs(j / 4.4) ** 2.6 + Math.abs(k / 4.2) ** 2.6 > 1) continue;
        set(hc[0] + i, hc[1] + j, hc[2] + k, j >= 3 ? headT : headC); const f = i + ',' + j; if (!(front[f] >= k)) front[f] = k; }
      const face = (i, j, m) => { const k = front[i + ',' + j]; if (k != null) set(hc[0] + i, hc[1] + j, hc[2] + k, m); };
      [-1, 1].forEach(s => { const a = s * 2, b = s * 3;   // eyes at columns ±2..±3, rows -1..0; the catch-light in the upper outer cube
        face(a, 0, eye); face(b, 0, s < 0 ? shine : eye); face(a, -1, eye); face(b, -1, eye); if (s > 0) face(a, 0, shine), face(b, 0, eye);
        face(b, -2, cheek); face(s * 4, -2, cheek); });
      face(0, -2, mouth);   // the mouth: one small dot between the cheeks
      [-1, 1].forEach(s => { for (let y = 0; y < 3; y++) for (let d = 0; d < 2; d++) set(hc[0] + s * (5 + d), hc[1] - 5 + y - d, hc[2] - 2, fin); });
      // --- mesh it: one geometry per material group, only the faces open to the air, AO from the three cubes round each corner
      const FACES = [[[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]], [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
        [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]];
      const AO = [.52, .68, .84, 1], out = [0, 1, 2].map(() => ({ p: [], n: [], c: [], i: [] }));
      // (2026-12-11, fewer triangles: the floor's underside is left out, and faces of one colour whose shade runs the
      // same way are joined into longer strips or larger quads per plane; the per-cube tint is by 2-cube patch, so the joins can happen)
      const ox = -NX / 2, oz = -NZ / 2, flat = new Map();
      const quad = (o, pe, nv, corners, j, ao, x, y, z, su, sv, A, U) => { const b = o.p.length / 3;
        corners.forEach((cn, ci) => { const sz = [0, 1, 2].map(e => e === A ? 1 : e === U ? su : sv);
          o.p.push((x + cn[0] * sz[0] + ox) * V, (y + cn[1] * sz[1]) * V, (z + cn[2] * sz[2] + oz) * V); o.n.push(...nv);
          const k = AO[ao[ci]] * (1 + j) * (nv[1] < 0 ? .8 : 1); o.c.push(pe.c.r * k, pe.c.g * k, pe.c.b * k); });
        if (ao[0] + ao[2] > ao[1] + ao[3]) o.i.push(b, b + 1, b + 2, b, b + 2, b + 3); else o.i.push(b + 1, b + 2, b + 3, b + 1, b + 3, b); };   // flip the quad where the shade runs the other way
      for (let y = 0; y < NY; y++) for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
        const v = at(x, y, z); if (!v) continue; const pe = pal[v], j = Math.round((hash(x >> 1, y >> 1, z >> 1) - .5) * 14) * .005;
        FACES.forEach(([nv, corners], fi) => {
          if (at(x + nv[0], y + nv[1], z + nv[2]) || y === 0 && nv[1] < 0) return;   // (and not the floor's underside: it lies on the table)
          const ax = [0, 1, 2].filter(a => !nv[a]), q = [x + nv[0], y + nv[1], z + nv[2]], A = nv[0] ? 0 : nv[1] ? 1 : 2;
          const ao = corners.map(cn => {
            // the two side cubes and the corner cube in the layer the face looks into
            const d = cn.map((e, a) => nv[a] ? 0 : e * 2 - 1);
            const s1 = !!at(q[0] + (ax[0] === 0 ? d[0] : 0), q[1] + (ax[0] === 1 ? d[1] : 0), q[2] + (ax[0] === 2 ? d[2] : 0)), s2 = !!at(q[0] + (ax[1] === 0 ? d[0] : 0), q[1] + (ax[1] === 1 ? d[1] : 0), q[2] + (ax[1] === 2 ? d[2] : 0)), cr = !!at(q[0] + d[0], q[1] + d[1], q[2] + d[2]);
            return s1 && s2 ? 0 : 3 - s1 - s2 - cr; });
          // a face whose shade does not change along one of its axes can be joined along that axis (both: in a rectangle)
          const at2 = (cu, cw) => ao[corners.findIndex(cn => cn[ax[0]] === cu && cn[ax[1]] === cw)];
          const gu = at2(0, 0) === at2(1, 0) && at2(0, 1) === at2(1, 1), gw = at2(0, 0) === at2(0, 1) && at2(1, 0) === at2(1, 1);
          if (gu || gw) { const c3 = [x, y, z], mode = gu && gw ? 2 : gu ? 0 : 1, key = fi + '|' + c3[A] + '|' + v + '|' + ao.join('') + '|' + j + '|' + mode;
            let b = flat.get(key); if (!b) flat.set(key, b = { fi, pe, j, ao, mode, A, U: ax[0], W: ax[1], base: c3, cells: new Set() }); b.cells.add(c3[ax[0]] + ',' + c3[ax[1]]); }
          else quad(out[pe.grp], pe, nv, corners, j, ao, x, y, z, 1, 1, A, ax[0]);
        });
      }
      flat.forEach(b => { const [nv, corners] = FACES[b.fi], has = (u, w) => b.cells.has(u + ',' + w);
        const list = [...b.cells].map(k => k.split(',').map(Number)).sort((p, q) => p[1] - q[1] || p[0] - q[0]);
        for (const [u0, w0] of list) { if (!has(u0, w0)) continue;
          let su = 1; if (b.mode !== 1) while (has(u0 + su, w0)) su++;
          let sv = 1; if (b.mode !== 0) for (;;) { let ok = true; for (let i = 0; i < su; i++) if (!has(u0 + i, w0 + sv)) { ok = false; break; } if (!ok) break; sv++; }
          for (let i = 0; i < su; i++) for (let k = 0; k < sv; k++) b.cells.delete((u0 + i) + ',' + (w0 + k));
          const c = b.base.slice(); c[b.U] = u0; c[b.W] = w0;
          quad(out[b.pe.grp], b.pe, nv, corners, b.j, b.ao, c[0], c[1], c[2], su, sv, b.A, b.U); } });
      const mats = [M({ vertexColors: true, roughness: .82 }), M({ vertexColors: true, roughness: .42, clearcoat: .35, clearcoatRoughness: .4 }), M({ vertexColors: true, roughness: .78, emissive: 0x2f6f66, emissiveIntensity: .38 })];
      out.forEach((o, k) => { if (!o.i.length) return; const gm = new TT.BufferGeometry(); gm.setAttribute('position', new TT.Float32BufferAttribute(o.p, 3)); gm.setAttribute('normal', new TT.Float32BufferAttribute(o.n, 3)); gm.setAttribute('color', new TT.Float32BufferAttribute(o.c, 3)); gm.setIndex(o.i); gm.computeBoundingSphere();
        mats[k].userData.noMerge = true; g.add(mesh(gm, mats[k])); });   // (vertex colours: kept out of mergeStatic, which keeps only position / normal / uv)
      // a few glass bubbles over the head
      const bub = M({ color: 0xeaf9ff, emissive: 0x8fd3ee, emissiveIntensity: .55, roughness: .08, clearcoat: 1, transparent: true, opacity: .82 });
      [[.25, 3.0, .15, .17], [-.05, 3.45, -.1, .12], [.2, 3.8, -.25, .09]].forEach(([x, y, z, s]) => { const b = mesh(new TT.BoxGeometry(s, s, s), bub, (hx + ox) * V + x, y, (hz + oz) * V + z); b.castShadow = false; b.rotation.set(.3, .6, .2); g.add(b); });
      return g;
    },
    jailbreak() {   // a steel-framed 6×6 cell: concrete floor, crates and lockers, the orange inmate sliding out through the gap, a gold key
      const TT = T(), g = new TT.Group(), N = 6, cs = 1.15, S = N * cs;
      const steel = M({ color: 0x3a3f4a, roughness: .35, metalness: .5 }), steel2 = M({ color: 0x5d6575, roughness: .3, metalness: .6 });
      g.add(mesh(RB(S + 1.2, .55, S + 1.2, .25, 3), steel, 0, .275, 0));
      const floor = M({ map: canvasTex('jbFloor', 256, 256, (c, W) => { c.fillStyle = '#d8d2c4'; c.fillRect(0, 0, W, W); c.strokeStyle = '#bfb7a6'; c.lineWidth = 6; for (let i = 0; i <= N; i++) { const k = i * W / N; c.beginPath(); c.moveTo(k, 0); c.lineTo(k, W); c.stroke(); c.beginPath(); c.moveTo(0, k); c.lineTo(W, k); c.stroke(); } }), roughness: .8 });
      g.add(mesh(new TT.BoxGeometry(S, .06, S), floor, 0, .58, 0));
      const pos = (x, z) => [(x - (N - 1) / 2) * cs, (z - (N - 1) / 2) * cs];
      // walls on 3 sides + the right side with an exit gap in row 2
      const wallM = M({ color: 0x555c6a, roughness: .4, metalness: .4 });
      g.add(mesh(RB(S + 1.2, .9, .5, .12, 2), wallM, 0, 1.0, -S / 2 - .35));
      g.add(mesh(RB(S + 1.2, .9, .5, .12, 2), wallM, 0, 1.0, S / 2 + .35));
      g.add(mesh(RB(.5, .9, S + .2, .12, 2), wallM, -S / 2 - .35, 1.0, 0));
      const [, gz] = pos(0, 2);
      g.add(mesh(RB(.5, .9, (gz + S / 2) - cs / 2 + .1, .12, 2), wallM, S / 2 + .35, 1.0, (-S / 2 + gz - cs / 2) / 2));
      g.add(mesh(RB(.5, .9, S / 2 - gz - cs / 2 + .1, .12, 2), wallM, S / 2 + .35, 1.0, (S / 2 + gz + cs / 2) / 2));
      // EXIT sign
      const sign = M({ map: canvasTex('jbExit', 256, 128, (c, W, H) => { c.fillStyle = '#1fa463'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '900 72px Jost, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EXIT', W / 2, H / 2 + 4); }), roughness: .4, emissive: 0x0c5a32 });
      const sg = mesh(new TT.BoxGeometry(1.5, .7, .12), [steel, steel, steel, steel, sign, steel], S / 2 + .5, 2.15, gz); sg.rotation.y = -Math.PI / 2; g.add(sg);
      g.add(mesh(new TT.CylinderGeometry(.06, .06, .9, 10), steel2, S / 2 + .5, 1.55, gz));
      // blocks: [x, z, len, vertical, colour]
      const COL = [0x7a8fa6, 0xa0784f, 0x6f8b5e, 0x8c7aa0, 0x5f8e94, 0xa86a5a];
      [[2, 0, 2, 1, 0], [3, 1, 3, 1, 1], [0, 3, 2, 0, 2], [4, 3, 2, 1, 3], [1, 4, 3, 0, 4], [5, 0, 2, 1, 5], [0, 0, 2, 0, 1]].forEach(([x, z, l, v, k]) => {
        const [px, pz] = pos(x + (v ? 0 : (l - 1) / 2), z + (v ? (l - 1) / 2 : 0));
        g.add(mesh(RB((v ? 1 : l) * cs - .14, .7, (v ? l : 1) * cs - .14, .14, 2), M({ color: COL[k], roughness: .45, clearcoat: .3 }), px, .96, pz));
      });
      // the inmate: an orange two-cell block with a round face, half out of the gap
      const inm = new TT.Group(), orange = M({ color: 0xf26b1d, roughness: .4, clearcoat: .4 });
      inm.add(mesh(RB(2 * cs - .14, .78, cs - .14, .24, 3), orange, 0, 0, 0));
      [-.55, -.15, .25].forEach(dx => inm.add(mesh(new TT.BoxGeometry(.12, .8, cs - .1), M({ color: 0xffb27a, roughness: .5 }), dx, .01, 0)));
      const face = mesh(new TT.SphereGeometry(.42, 24, 16), M({ color: 0xfbe6cf, roughness: .5 }), .62, .55, 0); face.scale.y = .9; inm.add(face);
      [-.15, .15].forEach(dz => inm.add(mesh(new TT.SphereGeometry(.06, 10, 8), M({ color: 0x2a2622 }), .98, .62, dz)));
      const [ix] = pos(4.5, 2); inm.position.set(ix + .6, 1.0, gz); g.add(inm);
      // gold key + keyhole
      const gold = M({ color: 0xffcd3c, roughness: .25, metalness: .7 });
      const key = new TT.Group(); key.add(mesh(new TT.TorusGeometry(.26, .09, 10, 24), gold)); const sh = mesh(new TT.BoxGeometry(.62, .12, .12), gold, .5, 0, 0); key.add(sh); key.add(mesh(new TT.BoxGeometry(.1, .22, .12), gold, .72, -.12, 0));
      const [kx, kz] = pos(1, 1); key.position.set(kx, 1.05, kz); key.rotation.set(-Math.PI / 2, 0, .5); g.add(key);
      // bars on the back wall
      for (let i = 0; i < 7; i++) g.add(mesh(new TT.CylinderGeometry(.07, .07, 1.5, 10), steel2, -S / 2 + .6 + i * .5, 1.9, -S / 2 - .35));
      g.add(mesh(new TT.BoxGeometry(3.6, .12, .16), steel2, -S / 2 + 2.1, 2.62, -S / 2 - .35));
      return g;
    },
  };


  /* ---------- museum gallery (ヒストリア): a second room the scene swaps to while Historia is open ----------
     built lazily on the first call and cached; the board on the table becomes the exhibit on a plinth.
     museum(on, {title, sub}) swaps at once (Historia fades the canvas through dark around it). */
  const PAINT_GLOW = .1;
  let museumObjs = null, museumOn = false, roomExp = 0, placard = null, museumSpot = null, glareW = -1;
  function buildMuseum() {
    const TT = T(), g = new TT.Group(), FLOOR = -3.4, before = new Set(scene.children); rbCap = 1;
    const SZm = v => Math.round(v * texScale());
    // herringbone parquet: oak blocks (each with its own tone and a run of grain), a dark joint between them
    const floorT = canvasTex('musParq', SZm(1024), SZm(1024), (c, W, H) => {
      const N = makeNoise(31), bw = W / 8, bl = bw * 4;
      c.fillStyle = '#2a170b'; c.fillRect(0, 0, W, H);
      for (let row = -2; row < 12; row++) for (let k = -2; k < 10; k++) for (let side = 0; side < 2; side++) {
        const x0 = k * bw * 2 + (side ? bw : 0), y0 = row * bw * 2 + k * bw * 0 + (side ? 0 : bw);
        c.save(); c.translate(x0 + (row % 2) * 0, y0); c.rotate(side ? Math.PI / 4 : -Math.PI / 4);
        const t = N(k * 3.1 + side * 7, row * 2.3, 1), r = 122 + t * 46 | 0, gg = 78 + t * 30 | 0, b = 42 + t * 16 | 0;
        const gr = c.createLinearGradient(0, 0, bl, 0); gr.addColorStop(0, `rgb(${r},${gg},${b})`); gr.addColorStop(.5, `rgb(${r - 14},${gg - 10},${b - 6})`); gr.addColorStop(1, `rgb(${r + 6},${gg + 4},${b + 2})`);
        c.fillStyle = gr; c.fillRect(1.5, 1.5, bl / 1.42 - 3, bw / 1.42 - 3);
        c.globalAlpha = .18; c.strokeStyle = '#3a200e'; c.lineWidth = 1;
        for (let i = 0; i < 7; i++) { const yy = 3 + i * (bw / 1.42 - 6) / 6; c.beginPath(); c.moveTo(2, yy); c.bezierCurveTo(bl * .25, yy + (N(i, k, 1) - .5) * 6, bl * .45, yy - 3, bl / 1.42 - 2, yy + (N(k, i, 1) - .5) * 5); c.stroke(); }
        c.globalAlpha = 1; c.restore();
      }
    });
    floorT.wrapS = floorT.wrapT = TT.RepeatWrapping; floorT.repeat.set(6, 6); floorT.anisotropy = 8;
    const floor = new TT.Mesh(new TT.PlaneGeometry(60, 60), M({ map: floorT, roughness: .32, clearcoat: .5, clearcoatRoughness: .3 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; g.add(floor);
    const plaster = canvasTex('plaster', 512, 512, (c) => paintPx(c.canvas, 'plaster'));
    // silk damask above the wainscot: deep claret with a tone-on-tone medallion repeat
    const damask = canvasTex('musDamask', SZm(512), SZm(512), (c, W, H) => {
      c.fillStyle = '#7a2f2a'; c.fillRect(0, 0, W, H);
      { const N = makeNoise(4), img = c.getImageData(0, 0, W, H), d = img.data; for (let i = 0; i < W * H; i++) { const k = (N((i % W) / 14, (i / W | 0) / 14, 3) - .5) * 18 + (N((i % W) / 1.2, (i / W | 0) / 40, 1) - .5) * 8; d[i * 4] += k; d[i * 4 + 1] += k * .6; d[i * 4 + 2] += k * .6; } c.putImageData(img, 0, 0); }
      const motif = (cx, cy, s) => { c.save(); c.translate(cx, cy); c.scale(s, s);
        c.beginPath(); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.moveTo(0, 0); c.bezierCurveTo(30, -18, 46, -60, 0, -92); c.bezierCurveTo(-46, -60, -30, -18, 0, 0); }
        c.moveTo(0, -120); c.bezierCurveTo(18, -104, 18, -96, 0, -84); c.bezierCurveTo(-18, -96, -18, -104, 0, -120);
        c.moveTo(0, 120); c.bezierCurveTo(18, 104, 18, 96, 0, 84); c.bezierCurveTo(-18, 96, -18, 104, 0, 120); c.fill(); c.restore(); };
      c.fillStyle = 'rgba(40,8,8,.28)'; motif(W / 2, H / 2, W / 512); [[0, 0], [W, 0], [0, H], [W, H]].forEach(([x, y]) => motif(x, y, W / 512));
      c.fillStyle = 'rgba(232,180,120,.07)'; motif(W / 2 + 2, H / 2 - 2, W / 512 * .96);
    });
    damask.wrapS = damask.wrapT = TT.RepeatWrapping; damask.repeat.set(6, 3);
    const wallM = M({ map: damask, roughness: .82, sheen: new TT.Color(0x5a1c18) }), dark = M({ map: wood('musWain', '#5a3418', '#2e1808', 512, 512, 1.4), roughness: .45 });
    const gold = M({ color: 0xd9ad5b, roughness: .32, metalness: .85 }), marble = M({ color: 0xefe8db, roughness: .22, clearcoat: .6, clearcoatRoughness: .2 });
    const wall = (w, x, z, ry) => {
      const wg = new TT.Group(); wg.position.set(x, FLOOR, z); wg.rotation.y = ry; g.add(wg);
      const p = new TT.Mesh(new TT.PlaneGeometry(w, 22), wallM); p.position.y = 11; p.receiveShadow = true; wg.add(p);
      wg.add(mesh(RB(w, 3.6, .35), dark, 0, 1.8, .17)); wg.add(mesh(RB(w, .22, .5), gold, 0, 3.7, .22)); wg.add(mesh(RB(w, .6, .6), dark, 0, 14.6, .25));
      return wg;
    };
    const back = wall(44, 0, -17, 0), left = wall(44, -20, 0, Math.PI / 2), right = wall(44, 20, 0, -Math.PI / 2);
    // an arched doorway on the back wall, flanked by two columns
    const arch = new TT.Mesh(new TT.TorusGeometry(3.7, .35, 8, 28, Math.PI), marble); arch.position.set(0, 9.5, .3); back.add(arch);
    [-3.7, 3.7].forEach(x => back.add(mesh(RB(.7, 9.5, .7), marble, x, 4.75, .3)));
    const col = (x, z) => { const c = new TT.Group(); c.position.set(x, FLOOR, z); g.add(c);
      c.add(mesh(new TT.CylinderGeometry(.85, .85, 12.4, 18), marble, 0, 6.6, 0)); c.add(mesh(RB(2.2, .5, 2.2), marble, 0, .25, 0)); c.add(mesh(RB(2.2, .55, 2.2), marble, 0, 13.1, 0)); };
    col(-7.5, -15.6); col(7.5, -15.6);
    // framed paintings: the series' own game illustrations
    const loader = new TT.TextureLoader(), pic = (wg, id, x, y, w, h) => {
      wg.add(mesh(RB(w + .9, h + .9, .3), gold, x, y, .2));
      wg.add(mesh(new TT.PlaneGeometry(w, h), M({ color: 0xf3e9d2, roughness: .9, emissive: 0x7a6040 }), x, y, .37));
      const t = loader.load('../images/atlas/' + id + '.webp?v=32'); t.encoding = TT.sRGBEncoding;   // (?v: as app.js artSrc)
      wg.add(mesh(new TT.PlaneGeometry(w * .86, h * .86), new TT.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, emissive: 0xffe2b8, emissiveMap: t, emissiveIntensity: PAINT_GLOW }), x, y, .39));   // (the glow stands in for the picture lamps)
    };
    pic(back, 'chess', -13, 8.6, 5.5, 5.5); pic(back, 'go', 13, 8.6, 5.5, 5.5);
    pic(left, 'backgammon', 6, 8.6, 5, 5); pic(left, 'mancala', -6, 8.6, 5, 5); pic(right, 'xiangqi', -6, 8.6, 5, 5); pic(right, 'morris', 6, 8.6, 5, 5);
    // the plinth (its top is y = 0, where the board stands) with a placard on its front
    g.add(mesh(RB(16.4, .5, 16.4), dark, 0, FLOOR + .25, 0));
    const body = mesh(RB(15.4, -FLOOR - .9, 15.4), marble, 0, (FLOOR + .5 - .4) / 2, 0); body.castShadow = body.receiveShadow = true; g.add(body);
    const topS = mesh(RB(16.2, .4, 16.2), marble, 0, -.2, 0); topS.receiveShadow = true; g.add(topS);
    const pc = document.createElement('canvas'); pc.width = 640; pc.height = 200; placard = new TT.CanvasTexture(pc); placard.encoding = TT.sRGBEncoding; placard.anisotropy = 4;
    g.add(mesh(new TT.PlaneGeometry(6.4, 2), M({ map: placard, roughness: .5, metalness: .2 }), 0, -1.7, 7.72));
    // brass stanchions with velvet ropes (front and sides)
    const brass = M({ color: 0xc9a25a, roughness: .3, metalness: .9 }), velvet = M({ color: 0x8e1b2a, roughness: .7, sheen: new TT.Color(0x551018) });
    const posts = [[-11, 11], [11, 11], [11, -9], [-11, -9]];
    posts.forEach(([x, z]) => { g.add(mesh(new TT.CylinderGeometry(.16, .16, 3.4, 10), brass, x, FLOOR + 1.7, z)); g.add(mesh(new TT.SphereGeometry(.3, 12, 8), brass, x, FLOOR + 3.5, z)); g.add(mesh(new TT.CylinderGeometry(.7, .8, .2, 16), brass, x, FLOOR + .1, z)); });
    [[0, 1], [1, 2], [3, 0]].forEach(([a, b]) => { const A = posts[a], B = posts[b], y = FLOOR + 3.2;
      const cv = new TT.QuadraticBezierCurve3(new TT.Vector3(A[0], y, A[1]), new TT.Vector3((A[0] + B[0]) / 2, y - 1.1, (A[1] + B[1]) / 2), new TT.Vector3(B[0], y, B[1]));
      g.add(new TT.Mesh(new TT.TubeGeometry(cv, 20, .1, 6), velvet)); });
    // two display cases in the back corners
    const glass = new TT.MeshStandardMaterial({ color: 0xdfeef0, roughness: .08, metalness: 0, transparent: true, opacity: .16, depthWrite: false });
    [[-15, -11], [15, -11]].forEach(([x, z], i) => { g.add(mesh(RB(3.4, 4.2, 3.4), dark, x, FLOOR + 2.1, z)); g.add(mesh(RB(3.2, 2.8, 3.2), glass, x, FLOOR + 5.6, z));
      g.add(mesh(i ? new TT.IcosahedronGeometry(.7, 0) : new TT.TorusKnotGeometry(.45, .15, 48, 8), gold, x, FLOOR + 5.2, z)); });
    const preDeco = new Set(); g.traverse(o => { if (o.isMesh) preDeco.add(o); });
    /* ---------- the hall's finer dressing (2026-11: a grander gallery, ~the toy room's polygon budget) ---------- */
    const lamp = M({ color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 1.6, roughness: .4 });
    const velvetSeat = M({ color: 0x5c1420, roughness: .75, sheen: new TT.Color(0x7a2230) });
    // a carpet under the exhibit: claret field, gold and indigo border bands
    const rugT = canvasTex('musRug', SZm(1024), SZm(1024), (c, W) => {
      c.fillStyle = '#5e1219'; c.fillRect(0, 0, W, W);
      const band = (o, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.strokeRect(o, o, W - 2 * o, W - 2 * o); };
      band(W * .03, W * .03, '#b4893e'); band(W * .075, W * .045, '#1f2a4e'); band(W * .11, W * .01, '#c99a4a'); band(W * .135, W * .006, '#c99a4a');
      c.fillStyle = 'rgba(201,154,74,.9)'; for (let i = 0; i < 40; i++) { const t = (i + .5) / 40 * (W - W * .2) + W * .1; [[t, W * .075], [t, W - W * .075], [W * .075, t], [W - W * .075, t]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y - W * .012); c.lineTo(x + W * .012, y); c.lineTo(x, y + W * .012); c.lineTo(x - W * .012, y); c.fill(); }); }
      c.strokeStyle = 'rgba(201,154,74,.35)'; c.lineWidth = W * .004; for (let r = 1; r <= 4; r++) { c.beginPath(); c.arc(W / 2, W / 2, W * .09 * r, 0, Math.PI * 2); c.stroke(); }
      const N = makeNoise(12), img = c.getImageData(0, 0, W, W), d = img.data;
      for (let i = 0; i < W * W; i++) { const k = (N((i % W) / 1.5, (i / W | 0) / 1.5, 1) - .5) * 26; d[i * 4] += k; d[i * 4 + 1] += k * .7; d[i * 4 + 2] += k * .7; }
      c.putImageData(img, 0, 0);
    });
    const rug = new TT.Mesh(new TT.PlaneGeometry(27, 30), M({ map: rugT, roughness: 1, sheen: new TT.Color(0x3a0a10) })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, FLOOR + .02, 1.5); rug.receiveShadow = true; g.add(rug);
    // walls: boiserie panels (gilt mouldings) and fluted pilasters between the paintings, a stepped cornice with dentils
    const moulding = (wg, x, y, w, h) => { const t = .12; [[x, y + h / 2, w, t], [x, y - h / 2, w, t], [x - w / 2, y, t, h], [x + w / 2, y, t, h]].forEach(([px, py, pw, ph]) => wg.add(mesh(RB(pw, ph, .1, .04, 1), gold, px, py, .06))); };
    const pilaster = (wg, x) => {
      const f = new TT.CylinderGeometry(.55, .55, 9.6, 20, 1, true, -Math.PI / 2, Math.PI);
      const P = f.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), k = 1 - .09 * Math.pow(Math.abs(Math.sin(a * 5)), .6); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } f.computeVertexNormals();
      wg.add(mesh(f, marble, x, 8.6, 0));
      wg.add(mesh(RB(1.5, .5, .9, .08, 1), marble, x, 3.95, .3)); wg.add(mesh(new TT.TorusGeometry(.56, .1, 6, 20, Math.PI), gold, x, 4.3, 0));
      wg.add(mesh(RB(1.6, .35, .95, .06, 1), marble, x, 13.55, .3)); wg.add(mesh(new TT.TorusGeometry(.58, .12, 6, 20, Math.PI), gold, x, 13.25, 0));
      [-1, 1].forEach(sx => { const v = new TT.Mesh(new TT.TorusGeometry(.2, .07, 6, 14), gold); v.position.set(x + sx * .55, 13.55, .55); wg.add(v); });
    };
    const dentils = (wg, w) => { for (let x = -w / 2 + .3; x < w / 2; x += .6) wg.add(mesh(new TT.BoxGeometry(.3, .32, .3), marble, x, 13.95, .46)); };
    const dress = (wg, w, pics) => {
      wg.add(mesh(RB(w, .3, .7, .1, 1), marble, 0, 14.2, .34)); wg.add(mesh(RB(w, .18, .9, .06, 1), gold, 0, 14.42, .44)); wg.add(mesh(RB(w, .45, 1.1, .12, 1), dark, 0, 15.1, .55));
      dentils(wg, w);
      wg.add(mesh(RB(w, .14, .44, .05, 1), gold, 0, 3.15, .36));   // the wainscot's gilt cap
      for (let x = -w / 2 + 2.2; x < w / 2 - 1; x += 4.4) moulding(wg, x, 1.8, 3.4, 2.4);   // panels in the wainscot
      pics.forEach(px => moulding(wg, px, 8.6, 7.6, 8.4));
    };
    dress(back, 44, [-13, 13]); dress(left, 44, [6, -6]); dress(right, 44, [-6, 6]);
    [-17.5, -9.5, 9.5, 17.5].forEach(x => pilaster(back, x)); [-17, 0, 17].forEach(x => { pilaster(left, x); pilaster(right, x); });
    // picture lights: a brass bar over each painting, its glass glowing
    const picLight = (wg, x, w) => { wg.add(mesh(new TT.CylinderGeometry(.13, .13, w * .55, 12), brass, x, 12.1, .9).rotateZ(Math.PI / 2)); wg.add(mesh(new TT.BoxGeometry(w * .5, .05, .12), lamp, x, 12.0, .95)); wg.add(mesh(new TT.CylinderGeometry(.05, .05, .9, 6), brass, x, 12.35, .5).rotateX(Math.PI / 2)); };
    picLight(back, -13, 5.5); picLight(back, 13, 5.5); [-6, 6].forEach(x => { picLight(left, x, 5); picLight(right, x, 5); });
    // inside the arch: a lit niche with a cobalt vase (a shallow alcove in front of the wall's dark opening)
    const corr = new TT.Group(); corr.position.set(0, FLOOR, -17 + .06); g.add(corr);
    const glowT = canvasTex('musNiche', 64, 256, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a120e'); gr.addColorStop(.55, '#6a3524'); gr.addColorStop(1, '#3a1c12'); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
    corr.add(mesh(new TT.PlaneGeometry(6.9, 9.4), M({ map: glowT, roughness: 1, emissive: 0x2a1208 }), 0, 4.75, 0));
    corr.add(mesh(RB(2.6, 4, .5, .1, 1), marble, 0, 4.6, .3)); corr.add(mesh(new TT.PlaneGeometry(2, 3.4), lamp, 0, 4.7, .56));
    const vase = new TT.LatheGeometry([[0, 0], [.4, 0], [.5, .2], [.42, .5], [.7, 1.1], [.78, 1.5], [.5, 2], [.32, 2.3], [.42, 2.5], [0, 2.5]].map(([x, y]) => new TT.Vector2(x, y)), 18);
    corr.add(mesh(RB(1.8, 1.9, 1.6, .08, 1), marble, 0, .95, 1.1)); corr.add(mesh(vase, M({ color: 0x1d3a72, roughness: .2, clearcoat: 1 }), 0, 1.9, 1.1));
    // the arch made grander: a keystone, a gilt archivolt
    back.add(mesh(RB(1, 1.4, .7, .1, 1), marble, 0, 13.4, .45)); { const av = new TT.Mesh(new TT.TorusGeometry(4.15, .12, 6, 28, Math.PI), gold); av.position.set(0, 9.5, .45); back.add(av); }
    // museum benches: buttoned velvet tops on turned walnut legs, facing the exhibit
    const bench = (x, z, ry) => {
      const b = new TT.Group(); b.position.set(x, FLOOR, z); b.rotation.y = ry; g.add(b);
      b.add(mesh(RB(5, .5, 1.7, .22, 2), velvetSeat, 0, 1.55, 0)); b.add(mesh(RB(5.1, .22, 1.8, .06, 1), dark, 0, 1.22, 0));
      for (let i = -2; i <= 2; i++) b.add(mesh(new TT.SphereGeometry(.05, 6, 4), gold, i * .9, 1.81, 0));
      const leg = new TT.LatheGeometry([[0, 0], [.12, 0], [.14, .2], [.08, .45], [.13, .7], [.1, 1.05], [.15, 1.12], [0, 1.12]].map(([a, y]) => new TT.Vector2(a, y)), 10);
      [[-2.2, -.6], [2.2, -.6], [-2.2, .6], [2.2, .6]].forEach(([lx, lz]) => b.add(mesh(leg, dark, lx, 0, lz)));
    };
    bench(-15.5, 4, Math.PI / 2); bench(15.5, 4, -Math.PI / 2);
    // potted palms at the front corners of the hall
    const leafM = M({ color: 0x2f5a2c, roughness: .7, side: TT.DoubleSide }), potM = M({ color: 0xc8b48e, roughness: .4, clearcoat: .6 });
    const palm = (x, z) => {
      const p = new TT.Group(); p.position.set(x, FLOOR, z); g.add(p);
      p.add(mesh(new TT.LatheGeometry([[0, 0], [.7, 0], [.9, .3], [1.05, 1.6], [1.2, 1.8], [0, 1.8]].map(([a, y]) => new TT.Vector2(a, y)), 18), potM));
      p.add(mesh(new TT.CylinderGeometry(.12, .16, 3, 6), M({ color: 0x5a4126, roughness: .9 }), 0, 3.2, 0));
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2, lf = new TT.PlaneGeometry(.7, 3, 1, 6), P = lf.attributes.position;
        for (let k = 0; k < P.count; k++) { const t = (P.getY(k) + 1.5) / 3; P.setX(k, P.getX(k) * Math.sin(Math.PI * Math.min(1, t * 1.1)) ); P.setZ(k, -t * t * 1.4); } lf.computeVertexNormals();
        const m = new TT.Mesh(lf, leafM); m.position.set(0, 4.6, 0); m.rotation.set(-.9 - (i % 2) * .25, a, 0, 'YXZ'); m.translateY(1.4); p.add(m);
      }
    };
    palm(-17.5, 13); palm(17.5, 13);
    // the plinth made grander: a gilt band and a stepped marble base
    g.add(mesh(RB(17.2, .3, 17.2, .08, 1), marble, 0, FLOOR + .15, 0)); g.add(mesh(RB(15.6, .14, 15.6, .04, 1), gold, 0, -.47, 0));
    g.traverse(o => { if (o.isMesh && !preDeco.has(o)) o.castShadow = false; });   // the dressing only receives: the exhibit's spotlight keeps its one shadow pass small
    g.traverse(o => { if (o.isMesh && o !== floor) o.castShadow = o.castShadow || false; });
    try { mergeStatic(g); } catch (e) {}
    rbCap = 9;
    // lights: dim warm ambient, a spotlight on the exhibit (the only shadow), soft wash on the paintings
    scene.add(g);
    scene.add(new TT.HemisphereLight(0xffeedd, 0x2a1810, .42));
    const spot = new TT.SpotLight(0xffe0b0, 2.1, 70, .42, .55, 1); spot.position.set(0, 24, 9); spot.target.position.set(0, 0, 0); museumSpot = spot;
    spot.castShadow = true; spot.shadow.mapSize.setScalar(LITE ? 512 : COARSE ? 1024 : 2048); spot.shadow.camera.near = 8; spot.shadow.camera.far = 50; spot.shadow.bias = -.0004; spot.shadow.normalBias = .02;
    scene.add(spot); scene.add(spot.target);
    const wash = new TT.DirectionalLight(0xffd9a8, .38); wash.position.set(0, 12, 14); scene.add(wash);
    // (two more spotlights used to aim at the back-wall paintings: they changed the picture by ~1% of pixels but every pixel of the
    // whole scene paid for them in its lighting loop — ~20% of a frame — so they are gone)
    const objs = scene.children.filter(o => !before.has(o));
    objs.forEach(o => { o.visible = false; });
    return objs;
  }
  function drawPlacard(o) {
    if (!placard) return; const c = placard.image, x = c.getContext('2d'), W = c.width, H = c.height;
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#d9b46a'); gr.addColorStop(1, '#a9803e'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.fillStyle = '#2a1a0c'; x.fillRect(10, 10, W - 20, H - 20); x.strokeStyle = '#d9b46a'; x.lineWidth = 3; x.strokeRect(22, 22, W - 44, H - 44);
    x.textAlign = 'center'; x.fillStyle = '#f3dfae'; x.font = "900 60px " + ({ zh: "'Noto Sans SC',", 'zh-TW': "'Noto Sans TC'," }[document.documentElement.lang] || '') + "'Zen Maru Gothic','Noto Sans Devanagari','Noto Sans Arabic',serif"; x.fillText(o.title || '', W / 2, 104, W - 80);
    x.font = "700 24px Fredoka,'Zen Maru Gothic',sans-serif"; x.fillStyle = '#d9b46a'; x.fillText(o.sub || 'WORLD BOARD GAME ATLAS', W / 2, 152, W - 80);
    placard.needsUpdate = true;
  }
  const MUSEUM_EXP = .92;
  let roomEnv = null, musEnv = null;
  function museumEnv() {   // warm gallery reflections: a dark room, a bright spot from above, soft wall washes (built once)
    if (musEnv) return musEnv;
    try {
      const TT = T(), env = new TT.Scene();
      env.add(new TT.Mesh(new TT.SphereGeometry(30, 24, 12), new TT.MeshBasicMaterial({ color: new TT.Color('#2a1c12').convertSRGBToLinear().multiplyScalar(.6), side: TT.BackSide })));
      [[0, 22, 6, 10, 10, 2.2, '#ffe2b8'], [-16, 9, 0, 8, 10, .45, '#ffd6a0'], [16, 9, 0, 8, 10, .45, '#ffd6a0'], [0, 8, -18, 18, 8, .35, '#ffe6c4'], [0, -6, 14, 22, 5, .12, '#8a6a48']].forEach(([x, y, z, w, h, k, hx]) => {
        const c = new TT.Color(hx).convertSRGBToLinear().multiplyScalar(k), p = new TT.Mesh(new TT.PlaneGeometry(w, h), new TT.MeshBasicMaterial({ color: c, side: TT.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); env.add(p); });
      const pm = new TT.PMREMGenerator(R); musEnv = pm.fromScene(env, .03).texture; pm.dispose();
    } catch (e) { musEnv = null; }
    return musEnv;
  }
  function museum(on, o = {}) {
    if (!R || !scene || mountOpts.plain) return false;
    on = !!on; if (on === museumOn) { if (on) drawPlacard(o); return true; }
    if (on && !museumObjs) museumObjs = buildMuseum();
    museumOn = on; glareW = -1;
    roomObjs.forEach(x => { x.visible = !on; });
    (museumObjs || []).forEach(x => { x.visible = on; });
    if (on) setTimeout(() => { if (museumOn) warmMuseum(); }, 1200);
    // the gallery has its own fixed light: its exposure (not the brightness option) and its own reflections — not the chosen
    // place's (a chabudai, a terrace…), which stayed in scene.environment and tinted the plinth and the board
    if (on) { drawPlacard(o); R.toneMappingExposure = MUSEUM_EXP; scene.background = new (T().Color)('#1d130d').convertSRGBToLinear(); roomEnv = scene.environment; scene.environment = museumEnv() || roomEnv; }
    else { R.toneMappingExposure = expo(baseExp); scene.background = roomBg; if (roomEnv) scene.environment = roomEnv; roomEnv = null; }
    paintCss(on ? '' : roomCss);
    if (lampShade && on) lampShade.visible = false;
    zoomTo = on ? 1.32 : 1;   // the gallery: step back a little so the plinth and the room show
    dirty = shadowDirty = true; kick(400);
    return true;
  }
  // (2026-11-27, 麻雀 riichi: ユーザー「ロケーションはちゃぶ台などを使う必要はなく雀卓にしてOK」) a model marked .solo is its own place:
  // the room (table, walls, decor) is hidden while it is on show and the background is the model's own dark colour
  let soloOn = false;
  function solo(on, bg) {
    if (!R || !scene || mountOpts.plain || museumOn) return;
    on = !!on; if (on === soloOn) return; soloOn = on;
    // (only what is drawn: the room's lights stay, so the table is lit as on any place)
    roomObjs.forEach(x => x.traverse(o => { if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return; if (on) { o.userData.soloV = o.visible; o.visible = false; } else if (o.userData.soloV !== undefined) { o.visible = o.userData.soloV; delete o.userData.soloV; } }));
    scene.background = on ? new (T().Color)(bg || '#0b1410').convertSRGBToLinear() : roomBg;
    try { document.body.classList.toggle('solo3d', on); } catch (e) {}
    paintCss(on ? '' : roomCss); if (lampShade && on) lampShade.visible = false;
    if (!on) placesIn();   // (back from a game's own place: the room must be the chosen one)
    dirty = shadowDirty = true; kick(400);
  }
  /* ---------- scene ---------- */
  let mountOpts = {}, envBuild = null, roomObjs = [];
  function setTimeOfDay(v) {   // rebuild the room's lights, sky and decor for another time of day
    try { localStorage.setItem('atlas-tod', v); } catch (e) {}
    if (!R || !scene || mountOpts.plain) return;
    roomGen++; roomObjs.forEach(o => { scene.remove(o); o.traverse && o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); });
    const before = new Set(scene.children); buildRoom(scene, false); roomObjs = scene.children.filter(o => !before.has(o));
    try { envBuild && envBuild(); } catch (e) {}
    if (museumOn) { roomObjs.forEach(x => { x.visible = false; }); museumOn = false; museum(true); }
    kick(600);
  }
  // the place (table design, 0..5) and the brightness (0..2) are shared by the portal and every ?skin=atlas page:
  // localStorage 'atlas-table' / 'atlas-bright2'; a change fires window 'atlas-table' (detail { table, bright }) for the labels / floors
  const say = () => { try { dispatchEvent(new CustomEvent('atlas-table', { detail: { table: tableStyle, bright } })); } catch (e) {} };
  function setTable(k) {   // switch the table design (0..5) and rebuild the room (no reload)
    k = Math.max(0, Math.min(12, k | 0)); if ((!TABLES[k] && k) || PLACE_OFF.includes(k)) k = 0;
    const same = k === tableStyle; tableStyle = k;
    try { localStorage.setItem('atlas-table', String(k)); } catch (e) {}
    if (R && scene && !same) reroom();
    say();
  }
  // (2026-12-05 ユーザー：書斎を選んでいるのにちゃぶ台になっている) the places (tables3d.js) come after the core: a room mounted before they
  // arrived was built as the chabudai though another place is chosen, and nothing built it again. tables3d.js calls this when it has run.
  let roomK = 0;
  function placesIn() { if (R && scene && !museumOn && (tableStyle && TABLES[tableStyle] ? tableStyle : 0) !== roomK) { console.warn('[table3d] the room is not the chosen place: built again', roomK, tableStyle); reroom(); say(); } }
  function reroom() {
    {
      roomGen++; roomObjs.forEach(o => { scene.remove(o); o.traverse && o.traverse(x => { if (x.geometry && !SHARED.has(x.geometry)) x.geometry.dispose(); }); });
      const before = new Set(scene.children); buildRoom(scene, mountOpts.plain || false); roomObjs = scene.children.filter(o => !before.has(o) && o !== root);
      try { envBuild && envBuild(); } catch (e) {}
      if (museumOn) { roomObjs.forEach(x => { x.visible = false; }); museumOn = false; museum(true); }
      if (soloOn) { roomObjs.forEach(x => x.traverse(o => { if (o.isMesh || o.isSprite || o.isPoints || o.isLine) { o.userData.soloV = o.visible; o.visible = false; } })); scene.background = new (T().Color)('#0b1410').convertSRGBToLinear(); }
      if (alignFn) { const c = keyLight && keyLight.shadow.camera; if (c) c.right = -1; fitShadow(); }
      dirty = shadowDirty = true; kick(600);
    }
  }
  // 明るさ: 0 暗い（やや抑えた明かり） · 1 標準 · 2 明るい — exposure × BRIGHT[b], the soft light on the board × BOARD_K + BOARD_ADD, a lift of the ambient.
  // Kept in 'atlas-bright2' (the earlier 'atlas-bright' 0 標準 · 1 明るい · 2 とても明るい is read once: 0 → 1, 1 / 2 → 2) (2026-11-07)
  // the places (2..9) a little dimmer than they were built, to sit with the chabudai's balance; reflections' soft boxes capped (2026-11-09)
  const OLD_DIM = { exp: .78, board: .5, key: .74 };   // ちゃぶ台〜書斎 (places 0..5) in the portal: × exposure, the soft board light, the key light
  const ROOM_DIM = [1, .9, .76, .92, .76, 1, .86, 1, .76, 1], ENV_MAX = 1.6;   // (by place; the study and the lodge are already dim)
  const BRIGHT = [.8, 1, 1.2], BOARD_K = [.7, 1, 1], BOARD_ADD = [0, 0, .32], AMB_ADD = [0, 0, .14];
  let bright = (() => { try { const v = localStorage.getItem('atlas-bright2'); if (v !== null && +v >= 0 && +v <= 2) return +v | 0; const o = localStorage.getItem('atlas-bright'); return o === '1' || o === '2' ? 2 : 1; } catch (e) { return 1; } })();
  let baseExp = .78, boardLamp = null, boardLampI = 0, ambLift = null;
  const expo = v => v * BRIGHT[bright];
  function setBright(b) {
    bright = Math.max(0, Math.min(2, b | 0)); roomGen++;
    try { localStorage.setItem('atlas-bright2', String(bright)); } catch (e) {}
    if (R) { if (!museumOn) R.toneMappingExposure = expo(baseExp); else { glareW = -1; R.toneMappingExposure = MUSEUM_EXP; }
      if (boardLamp) boardLamp.intensity = boardLampI * BOARD_K[bright] + BOARD_ADD[bright]; if (ambLift) ambLift.intensity = AMB_ADD[bright]; dirty = true; kick(300); }
    say();
  }
  // the board is never left in the dark: every place gets a soft light straight onto the board (no shadow: free of shadow passes)
  // and the brightness option adds to it; `I` is the place's own guaranteed amount
  function boardLight(TT, scene, I, col = 0xfff4e6) {
    boardLampI = I;
    const L = new TT.DirectionalLight(col, I * BOARD_K[bright] + BOARD_ADD[bright]); L.position.set(2, 30, 18); scene.add(L); boardLamp = L;
    const h = new TT.HemisphereLight(0xffffff, 0xd8c8b0, AMB_ADD[bright]); scene.add(h); ambLift = h;
  }
  // a place may show the page's own CSS behind a transparent canvas (2D準拠): the canvas container carries it
  let roomCss = '';
  function paintCss(css) { if (!el || mountOpts.local) return; el.style.background = css || ''; }
  let panX = 0, panZ = 0;   // the play view's pan (world units; a slide off the board)
  let roomMode = '', alignFn = null, alignSize = 0, alignTop = 0, zoom = 1, zoomTo = 1, pzoom = 1, pzoomTo = 1, envOK = false, vel = 0, tilt = 0, dragEnd = 0, idleT = 0;
  let R, scene, cam, root, cur = null, el = null, drag = null, yaw = 0, spin = true, mode = 'view', camK = 0, camTo = 0;
  // 盤面反転 on the skin pages (AtlasSkin): the table turned round its own centre — tYaw / tS set from outside each frame (turn())
  let tYaw = null, tS = 1, rootDirty = false;

  /* ---------- the toy room: a chabudai (low round table) on tatami, walls, a window, toy shelves ----------
     Lighting follows the local time like the Sudoku backgrounds: morning / day / evening / night. */
  // the room's time of day: 'auto' follows the clock, or morning / day / evening / night chosen on the board view (remembered)
  const todPick = () => { try { const v = localStorage.getItem('atlas-tod'); return ['morning', 'day', 'evening', 'night'].includes(v) ? v : 'auto'; } catch (e) { return 'auto'; } };
  const curTod = () => { const v = todPick(); return v === 'auto' ? timeOfDay(new Date().getHours()) : v; };
  function timeOfDay(h) { return h >= 5 && h < 10 ? 'morning' : h >= 10 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'evening' : 'night'; }
  /* ---------- table designs (prototype): 0 = the toy room's chabudai, 1..5 = the environments in tables3d.js (Table3D.TABLES[k]) ----------
     picked by ?tbl=k (temporary) or localStorage 'atlas-table'; Table3D.setTable(k) rebuilds the room */
  const TABLES = {};
  // retired places (2026-11-12: ゲーセン 8): no longer offered; a saved one falls back to the chabudai (their builders stay, so the numbers keep)
  const PLACE_OFF = [8];
  let tableStyle = (() => { try { const m = /[?&]tbl=(\d+)/.exec(location.search); if (m) return +m[1]; const k = +(localStorage.getItem('atlas-table') || 0) || 0; return PLACE_OFF.includes(k) ? 0 : k; } catch (e) { return 0; } })();
  let tblInfo = null, roomBg = null, viewOnly = [];
  try { const m = /[?&]bright=(\d)/.exec(location.search); if (m) localStorage.setItem('atlas-bright2', m[1]); } catch (e) {}
  const LOOK = {
    morning: { sky: ['#cfe9ff', '#fff2d6'], sun: 0xfff4e2, sunI: 1.05, sunPos: [-14, 12, -10], hemi: [0xe8f2ff, 0x6a5038, .45], lamp: 0, exp: .84 },
    day:     { sky: ['#8fd0ff', '#e6f6ff'], sun: 0xffffff, sunI: 1.02, sunPos: [-8, 18, -6], hemi: [0xf4f8ff, 0x6a5038, .46], lamp: 0, exp: .78 },
    evening: { sky: ['#ff7a3c', '#ffc27a'], sun: 0xff8a3c, sunI: 1.35, sunPos: [-18, 5, -10], hemi: [0xffb070, 0x4a2010, .42], lamp: .6, exp: .82 },
    night:   { sky: ['#0b1230', '#24335e'], sun: 0xffe2b8, sunI: .55, sunPos: [-6, 18, 4], hemi: [0xffe6c8, 0x3a2614, .42], lamp: 2.4, exp: .9 },   // ceiling light on
  };

  // rounded box: a subdivided box whose edges are bent onto quarter-circles (exact normals, box UVs kept, so wood maps stay straight)
  const rbCache = {};
  // cached geometries shared by many boards (rounded boxes, goban legs / stones / bowls): dispose() leaves them on the GPU
  const SHARED = new WeakSet(), share = g => { SHARED.add(g); return g; };
  // a lathe profile without the points that sit on the line of their neighbours (Douglas–Peucker; [r, y] pairs or Vector2s,
  // tol in board units) — the turned outline stays, at far fewer rings (2026-11-09: the full games' pieces)
  function lp(pts, tol = .003) {
    const P = pts.map(p => Array.isArray(p) ? p : [p.x, p.y]); if (P.length < 4) return pts;
    const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1;
    const rec = (a, b) => { const [x1, y1] = P[a], [x2, y2] = P[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1e-9; let m = -1, mi = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - x1) * dy - (P[i][1] - y1) * dx) / L; if (d > m) { m = d; mi = i; } }
      if (m > tol) { keep[mi] = 1; rec(a, mi); rec(mi, b); } };
    rec(0, P.length - 1); return pts.filter((p, i) => keep[i]);
  }
  let rbCap = 9;   // the room is built with rbCap = 1: its rounded boxes get a single chamfer step (smooth normals keep them looking round)
  function RB(w, h, d, r, m = 3) {
    if (r == null) r = Math.min(.25, Math.min(w, h, d) * .2);
    r = Math.max(.001, Math.min(r, Math.min(w, h, d) / 2 - .0005));
    m = Math.max(1, Math.min(m, rbCap));
    const key = [w, h, d, r, m].map(v => +(+v).toFixed(3)).join(',');
    if (rbCache[key]) return rbCache[key];
    const TT = T(), n = 2 * m + 1, g = new TT.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
    const H = [w / 2, h / 2, d / 2], I = H.map(x => x - r);
    const remap = (u, k) => {   // u in [-.5,.5] on the unit grid → corner bands get m steps each, the middle one step
      const i = Math.round((u + .5) * n);
      if (i <= m) return -H[k] + r * (i / m);
      if (i >= n - m) return I[k] + r * ((i - (n - m)) / m);
      return -I[k] + (2 * I[k]) * ((i - m) / (n - 2 * m));
    };
    const v = [0, 0, 0], q = [0, 0, 0];
    for (let i = 0; i < P.count; i++) {
      v[0] = remap(P.getX(i), 0); v[1] = remap(P.getY(i), 1); v[2] = remap(P.getZ(i), 2);
      for (let k = 0; k < 3; k++) q[k] = Math.max(-I[k], Math.min(I[k], v[k]));
      let dx = v[0] - q[0], dy = v[1] - q[1], dz = v[2] - q[2], L = Math.hypot(dx, dy, dz);
      if (L < 1e-6) { dx = N.getX(i); dy = N.getY(i); dz = N.getZ(i); L = 1; }
      dx /= L; dy /= L; dz /= L;
      // UVs follow the real position on the face (so a wood map isn't squeezed into the rounded edges)
      const fx = N.getX(i), fy = N.getY(i), fz = N.getZ(i), px = q[0] + dx * r, py = q[1] + dy * r, pz = q[2] + dz * r;
      const pl = Math.abs(fx) > .5 ? (fx > 0 ? ['z', 'y', -1, -1] : ['z', 'y', 1, -1]) : Math.abs(fy) > .5 ? (fy > 0 ? ['x', 'z', 1, 1] : ['x', 'z', 1, -1]) : (fz > 0 ? ['x', 'y', 1, -1] : ['x', 'y', -1, -1]);
      const C = { x: px / w, y: py / h, z: pz / d };
      UV.setXY(i, .5 + pl[2] * C[pl[0]], .5 - pl[3] * C[pl[1]]);
      P.setXYZ(i, px, py, pz); N.setXYZ(i, dx, dy, dz);
    }
    UV.needsUpdate = true;
    P.needsUpdate = N.needsUpdate = true; g.computeBoundingSphere();
    SHARED.add(g); return (rbCache[key] = g);
  }
  /* RT(w, h, d, r, m = 2, c = 3): a light rounded block for things that sit on a surface (2026-12-11 ユーザー「簡易3D盤のポリゴン数が
     多め」): only the top edges are rounded (m steps; c steps round each corner seen from above), straight sides, no bottom. Seen from
     the table it is RB's look, at ~1/6 of its triangles (RB(…, 3) = 588: its rounded bottom and the grid it lays over every face; RT(…, 2, 3)
     = 86). Material slots as RB's ([side, side, top, side, side, side]: the top face and the upper half of the rounded edge take slot 2),
     UVs as RB's planar ones. (Its shadow: show() casts board shadows from both faces, so the open bottom still throws a whole one.)
     mb > 0: the foot is rounded inwards too, in mb steps (a puffy pillow, as RB's, whose tucked-in foot leaves a shadow between neighbours;
     r is then at most h / 2). */
  function RT(w, h, d, r, m = 2, c = 3, mb = 0) {
    m = Math.max(1, m | 0); c = Math.max(1, c | 0); mb = Math.max(0, mb | 0);
    r = Math.max(.001, Math.min(r, w / 2 - .0005, d / 2 - .0005, (mb ? h / 2 : h) - .0005));
    const key = 'rt' + [w, h, d, r, m, c, mb].map(v => +(+v).toFixed(3)).join(',');
    if (rbCache[key]) return rbCache[key];
    const TT = T(), hw = w / 2, hh = h / 2, hd = d / 2, ix = hw - r, iz = hd - r, y0 = hh - r;
    const pos = [], nor = [], uv = [], side = [], top = [];
    const corner = [[ix, iz, 0], [-ix, iz, 1], [-ix, -iz, 2], [ix, -iz, 3]];   // centres of the four corners (x, z, quarter)
    const ring = (th, isTop) => {   // one ring of the outline at profile angle th (0 = straight side, 90° = the flat top, below 0: the tucked foot); its vertex indices
      const ct = Math.cos(th), st = Math.sin(th), rho = r * ct, y = (th < 0 ? -hh + r : y0) + r * st, out = [];
      corner.forEach(([cx, cz, q]) => { for (let t = 0; t <= c; t++) { const a = (q + t / c) * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
        const x = cx + rho * ca, z = cz + rho * sa; out.push(pos.length / 3); pos.push(x, y, z); nor.push(ct * ca, st, ct * sa);
        if (isTop) uv.push(.5 + x / w, .5 - z / d);   // (RB's top face)
        else uv.push(Math.abs(ca) >= Math.abs(sa) ? .5 + Math.sign(ca) * cz / d : .5 + Math.sign(sa) * cx / w, .5 + y / h); } });   // (sides: u runs on round the block, held still across each corner, so a printed side is not squeezed into it)
      return out;
    };
    const tri = (list, a, b, cc) => {   // wound to face out (along the vertex normals); slivers of nothing are dropped
      const P = k => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], A = P(a), B = P(b), C = P(cc);
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.hypot(n[0], n[1], n[2]) < 1e-9) return;
      const s = n[0] * (nor[a * 3] + nor[b * 3] + nor[cc * 3]) + n[1] * (nor[a * 3 + 1] + nor[b * 3 + 1] + nor[cc * 3 + 1]) + n[2] * (nor[a * 3 + 2] + nor[b * 3 + 2] + nor[cc * 3 + 2]);
      if (s >= 0) list.push(a, b, cc); else list.push(a, cc, b);
    };
    const band = (list, A, B) => { const n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(list, A[i], A[j], B[j]); tri(list, A[i], B[j], B[i]); } };
    const steps = []; for (let j = 0; j < m; j++) steps.push(j * Math.PI / 2 / m);   // the rounded edge's rings, below the flat top
    const isTopAt = th => th >= Math.PI / 4 - 1e-6;
    // the straight side (bottom ring → first ring of the rounding)
    if (mb) {   // the tucked foot: from the bottom's edge (th = -90°, nothing but its four corners) up to the side
      let prev = ring(-Math.PI / 2, false);
      for (let j = 1; j <= mb; j++) { const cur = ring(-Math.PI / 2 + j * Math.PI / 2 / mb, false); band(side, prev, cur); prev = cur; }
      if (y0 > -hh + r + 1e-4) band(side, prev, ring(0, false));
    } else if (y0 > -hh + 1e-4) { const bot = ring(0, false); for (let k = 0; k < bot.length; k++) pos[bot[k] * 3 + 1] = -hh; for (let k = 0; k < bot.length; k++) uv[bot[k] * 2 + 1] = 0; band(side, bot, ring(0, false)); }
    // the rounded edge, band by band (a band takes the top's slot from 45° up, as RB's faces split the octant)
    for (let j = 0; j + 1 < m; j++) { const t = isTopAt((steps[j] + steps[j + 1]) / 2); band(t ? top : side, ring(steps[j], t), ring(steps[j + 1], t)); }
    // the last band up to the flat top, and the top itself (its four corners)
    const lastT = isTopAt((steps[m - 1] + Math.PI / 2) / 2), L = ring(steps[m - 1], lastT), list = lastT ? top : side;
    const tc = corner.map(([cx, cz]) => { const k = pos.length / 3; pos.push(cx, hh, cz); nor.push(0, 1, 0); uv.push(.5 + cx / w, .5 - cz / d); return k; });
    const tcS = lastT ? tc : corner.map(([cx, cz]) => { const k = pos.length / 3; pos.push(cx, hh, cz); nor.push(0, 1, 0); uv.push(.5 + cx / w, .5 - cz / d); return k; });   // (the band in the side's slot has its own copy)
    for (let q = 0; q < 4; q++) { const b0 = q * (c + 1), nq = (q + 1) % 4;
      for (let t = 0; t < c; t++) tri(list, L[b0 + t], L[b0 + t + 1], tcS[q]);
      tri(list, L[b0 + c], L[nq * (c + 1)], tcS[nq]); tri(list, L[b0 + c], tcS[nq], tcS[q]); }
    tri(top, tc[0], tc[1], tc[2]); tri(top, tc[0], tc[2], tc[3]);
    const g = new TT.BufferGeometry();
    g.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new TT.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new TT.Float32BufferAttribute(uv, 2));
    g.setIndex(side.concat(top)); g.addGroup(0, side.length, 0); g.addGroup(side.length, top.length, 2);
    g.computeBoundingSphere(); SHARED.add(g); return (rbCache[key] = g);
  }
  /* ---------- toy-room props: toy chest, brick castle, retro TV game, and the Atlas Mon living in the room ---------- */
  const roomTicks = [];
  // merge the static room meshes that share a material into one mesh each: the toy room has ~350 small meshes
  // (bricks, toys, characters…) → a few dozen draw calls (and as many shadow draws). Animated parts are kept as they are.
  const SIGX = mt => mt.type + (mt.color ? mt.color.getHexString() : '') + '|' + (mt.map ? mt.map.uuid : '') + (mt.bumpMap ? mt.bumpMap.uuid + mt.bumpScale : '') + '|' + [mt.roughness, mt.metalness, mt.clearcoat, mt.clearcoatRoughness, mt.opacity, mt.transparent, mt.side, mt.toneMapped, mt.depthWrite, mt.emissive && mt.emissive.getHexString(), mt.roughnessMap && mt.roughnessMap.uuid, mt.normalMap && mt.normalMap.uuid, mt.alphaMap && mt.alphaMap.uuid, mt.polygonOffset ? 'po' + mt.polygonOffsetFactor + ':' + mt.polygonOffsetUnits : ''].join(',');
  // weld the merged (de-indexed) copy back into an indexed mesh: vertices whose position, normal and uv are the same (to 1e-5)
  // are shared, so ~3 vertices per triangle become ~1 (the picture is identical; only memory and vertex work go down)
  function weld(mg) {
    const P = mg.attributes.position.array, N = mg.attributes.normal.array, U = mg.attributes.uv.array, n = P.length / 3;
    if (n < 6) return;
    let cap = 1; while (cap < n * 2) cap <<= 1;
    const tab = new Int32Array(cap).fill(-1), q = v => Math.round(v * 1e5);
    const nP = new Float32Array(n * 3), nN = new Float32Array(n * 3), nU = new Float32Array(n * 2), idx = n > 65535 ? new Uint32Array(n) : new Uint16Array(n);
    let m = 0;
    for (let i = 0; i < n; i++) {
      const a = i * 3, b = i * 2;
      const k0 = q(P[a]), k1 = q(P[a + 1]), k2 = q(P[a + 2]), k3 = q(N[a] * .1), k4 = q(N[a + 1] * .1), k5 = q(N[a + 2] * .1), k6 = q(U[b]), k7 = q(U[b + 1]);
      let h = (k0 * 73856093) ^ (k1 * 19349663) ^ (k2 * 83492791) ^ (k3 * 2654435761) ^ (k4 * 40503) ^ (k5 * 97) ^ (k6 * 31337) ^ (k7 * 7919);
      h &= cap - 1;
      for (;;) {
        const j = tab[h];
        if (j < 0) {
          tab[h] = m; nP[m * 3] = P[a]; nP[m * 3 + 1] = P[a + 1]; nP[m * 3 + 2] = P[a + 2]; nN[m * 3] = N[a]; nN[m * 3 + 1] = N[a + 1]; nN[m * 3 + 2] = N[a + 2];
          nU[m * 2] = U[b]; nU[m * 2 + 1] = U[b + 1]; idx[i] = m++; break;
        }
        const c = j * 3, d = j * 2;
        if (q(nP[c]) === k0 && q(nP[c + 1]) === k1 && q(nP[c + 2]) === k2 && q(nN[c] * .1) === k3 && q(nN[c + 1] * .1) === k4 && q(nN[c + 2] * .1) === k5 && q(nU[d]) === k6 && q(nU[d + 1]) === k7) { idx[i] = j; break; }
        h = (h + 1) & (cap - 1);
      }
    }
    if (m > n * .9) return;   // hardly anything shared: keep it as it is
    const TT = T();
    mg.setAttribute('position', new TT.BufferAttribute(nP.slice(0, m * 3), 3)); mg.setAttribute('normal', new TT.BufferAttribute(nN.slice(0, m * 3), 3)); mg.setAttribute('uv', new TT.BufferAttribute(nU.slice(0, m * 2), 2));
    mg.setIndex(new TT.BufferAttribute(m > 65535 ? idx : (idx instanceof Uint16Array ? idx : Uint16Array.from(idx)), 1));
  }
  function mergeStatic(g) {
    if (window.__t3NoMerge) return;   // a debug switch: keep the meshes apart (to check what sits where)
    const TT = T(); g.updateMatrixWorld(true);
    const inv = new TT.Matrix4().copy(g.matrixWorld).invert(), buckets = new Map(), drop = [];
    const animated = o => { for (let x = o; x && x !== g; x = x.parent) if (x.userData.keep) return true; return false; };
    const sigOf = mt => { const u = mt.userData.u; return SIGX(mt) + (u ? '|u' + Object.values(u).map(v => v.value && v.value.isColor ? v.value.getHexString() : v.value).join(',') : '') + (mt.sheen && mt.sheen.isColor ? '|sh' + mt.sheen.getHexString() : ''); };
    const add = (o, mt, grp, multi) => {
      const k = (mt.userData.noMerge ? mt.uuid : sigOf(mt)) + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + o.renderOrder + (mt.stencilWrite ? '|s' + mt.stencilRef + mt.stencilFunc : '');
      if (!buckets.has(k)) buckets.set(k, { mat: mt, cast: o.castShadow, recv: o.receiveShadow, ro: o.renderOrder, list: [], multi: false });
      const b = buckets.get(k); b.list.push({ o, grp }); if (multi) b.multi = true;
    };
    const multis = [];
    g.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || animated(o)) return;
      const gm = o.geometry; if (!gm || !gm.attributes.position || gm.morphAttributes && Object.keys(gm.morphAttributes).length) return;
      if (Array.isArray(o.material)) {   // a box with a different face material: each face group joins its material's bucket
        if (!gm.groups.length || o.material.some(m => !m)) return;
        gm.groups.forEach(gr => add(o, o.material[gr.materialIndex], gr, true)); multis.push(o); return;
      }
      add(o, o.material, null, false);
    });
    const nonIdx = new Map();   // one de-indexed, transformed copy per multi-material mesh (its groups are sliced from it)
    const geoFor = it => {
      const o = it.o;
      if (!it.grp) { const gm = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); gm.applyMatrix4(new TT.Matrix4().multiplyMatrices(inv, o.matrixWorld)); return { gm, start: 0, count: gm.attributes.position.count, own: true }; }
      let gm = nonIdx.get(o); if (!gm) { gm = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); gm.applyMatrix4(new TT.Matrix4().multiplyMatrices(inv, o.matrixWorld)); nonIdx.set(o, gm); }
      return { gm, start: it.grp.start, count: Math.min(it.grp.count, gm.attributes.position.count - it.grp.start), own: false };
    };
    buckets.forEach(b => {
      if (b.list.length < 2 && !b.multi) return;
      const parts = b.list.map(geoFor);
      const n = parts.reduce((a, p) => a + p.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
      let off = 0;
      parts.forEach(({ gm, start, count, own }) => {
        const A = gm.attributes; P.set(A.position.array.subarray(start * 3, (start + count) * 3), off * 3);
        if (A.normal) N.set(A.normal.array.subarray(start * 3, (start + count) * 3), off * 3);
        if (A.uv) U.set(A.uv.array.subarray(start * 2, (start + count) * 2), off * 2);
        off += count; if (own) gm.dispose();
      });
      const mg = new TT.BufferGeometry(); mg.setAttribute('position', new TT.BufferAttribute(P, 3)); mg.setAttribute('normal', new TT.BufferAttribute(N, 3)); mg.setAttribute('uv', new TT.BufferAttribute(U, 2));
      weld(mg);
      mg.computeBoundingSphere();
      const m = new TT.Mesh(mg, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; m.renderOrder = b.ro; m.matrixAutoUpdate = false; g.add(m);
      b.list.forEach(it => { if (!it.grp) drop.push(it.o); });
    });
    nonIdx.forEach(gm => gm.dispose()); multis.forEach(o => drop.push(o));
    drop.forEach(o => { o.visible = false; o.userData.merged = true; });   // hidden, not removed: groups and their children stay intact
  }
  // the Atlas Mon (the portal's creatures) as small figures in a room: low-poly, breathing and blinking on PC (2026-11-09: every place has some)
    // phones: build the room's figures with far fewer segments (they are small in the background; ~370k → ~60k triangles)
  function lowPoly(make, f = .38) {
      const TT = T();
      const sg = (n, d, lo) => Math.max(lo, Math.round((n || d) * f)), keep = {};
      const patch = (name, fn) => { const B = TT[name]; keep[name] = B; TT[name] = class extends B { constructor(...a) { super(...fn(a)); } }; };
      patch('SphereGeometry', a => { a[1] = sg(a[1], 32, 8); a[2] = sg(a[2], 16, 6); return a; });
      patch('TorusGeometry', a => { a[2] = sg(a[2], 16, 4); a[3] = sg(a[3], 48, 8); return a; });
      patch('LatheGeometry', a => { a[1] = sg(a[1], 12, 8); return a; });
      patch('CylinderGeometry', a => { a[3] = sg(a[3], 8, 6); return a; });
      try { return make(); } finally { Object.assign(TT, keep); }
  }
  function placeMon(par, id, h, x, y, z, ry = 0) {
        const TT = T(), MON = window.Icons3D && Icons3D.MONS; if (!MON) return null;
        if (!MON[id]) return null; let m; try { m = lowPoly(MON[id], COARSE ? .2 : .26); } catch (e) { return null; }   // small figures in the background: ~12×8 spheres (they were ~100k of the room's ~200k triangles)
        const bb = new TT.Box3().setFromObject(m), s = h / Math.max(.01, bb.max.y - bb.min.y);
        const w = new TT.Group(); w.add(m); m.position.y = -bb.min.y; w.scale.setScalar(s); w.position.set(x, y, z); w.rotation.y = ry; par.add(w);
        m.traverse(o => { if (o.isMesh) o.castShadow = !COARSE; });   // phones: tiny far-away figures, no shadow pass
        if (m.userData.tick && !COARSE) { w.userData.keep = true; try { mergeStatic(m); } catch (e) {} roomTicks.push(Object.assign(t => m.userData.tick(t), { obj: w })); }   // PC: it breathes and blinks, but as a few meshes (the eyes stay separate)   // phones: the room's characters stand still and get merged (far fewer draw calls)
        return w;
  }
  function decorate(g, FLOOR, mode) {
    const TT = T(), F = FLOOR;
    roomTicks.length = 0;
    const box = (w, h, d, mat, x, y, z, ry = 0, par = g) => { const m = new TT.Mesh(RB(w, h, d, null, 2), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; par.add(m); return m; };
    const rbox = (w, h, d, r, mat) => { const m = new TT.Mesh(RB(w, h, d, r, 4), mat); m.castShadow = m.receiveShadow = true; return m; };
    const plastic = c => M({ color: c, roughness: .32, clearcoat: .5, clearcoatRoughness: .25 });

    // --- brick castle (toy building bricks): bricks with studs, built layer by layer ---
    const U = .8, BH = .96 * U * 1.2;
    const castle = new TT.Group(); castle.position.set(13.2, F, -13.6); castle.rotation.y = -.55; castle.scale.setScalar(.72); g.add(castle);
    const studG = new TT.CylinderGeometry(.24, .245, .2, 7, 1, true), studs = {};   // (tiny studs far back: 7 open sides — the brick top caps them)
    const brick = (cx, cz, layer, w, d, col, h = 1) => {   // cx,cz in studs; w,d in studs
      const mat = studs[col] || (studs[col] = { mat: plastic(col), pos: [] });
      const m = new TT.Mesh(RB(w * U - .03, BH * h - .02, d * U - .03, .06, 2), mat.mat);
      m.position.set((cx + w / 2) * U, (layer + h / 2) * BH, (cz + d / 2) * U); m.castShadow = m.receiveShadow = true; castle.add(m);
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) mat.pos.push([(cx + i + .5) * U, (layer + h) * BH + .1, (cz + j + .5) * U]);
    };
    const plate = new TT.Mesh(RB(10 * U, .3, 8 * U), plastic(0x3fae5a)); plate.position.set(4 * U, .15, 3 * U); plate.receiveShadow = true; castle.add(plate);
    const C = [0xe8463c, 0xffd23f, 0x2f7fe0, 0xf6f2e8];
    // walls: a little gatehouse with two towers
    for (let L = 0; L < 4; L++) {
      const c1 = C[L % 2 ? 3 : 0], c2 = C[L % 2 ? 0 : 3], y = L + .3 / BH;
      brick(1, 1, y, 2, 2, c1); brick(7, 1, y, 2, 2, c1);                 // towers
      if (L < 3) { brick(3, 1, y, L === 0 || L === 1 ? 1 : 4, 1, c2); if (L < 2) brick(6, 1, y, 1, 1, c2); }   // front wall with a door gap
      brick(3, 2, y, 4, 1, C[1]);                                       // back wall
    }
    brick(1, 1, 4 + .3 / BH, 2, 2, C[2]); brick(7, 1, 4 + .3 / BH, 2, 2, C[2]);
    [[1.5, 1.5], [7.5, 1.5]].forEach(([x, z]) => { const roof = new TT.Mesh(new TT.ConeGeometry(1.25, 1.6, 4), plastic(0x2f7fe0)); roof.rotation.y = Math.PI / 4; roof.position.set((x + .5) * U, (5 + .3 / BH) * BH + .8, (z + .5) * U); roof.castShadow = true; castle.add(roof); });
    const pole = new TT.Mesh(new TT.CylinderGeometry(.05, .05, 1.6, 8), plastic(0x555555)); pole.position.set(2 * U, 6.6 * BH, 2 * U); castle.add(pole);
    const flag = new TT.Mesh(new TT.PlaneGeometry(.9, .55), M({ color: 0xff5d5d, roughness: .7, side: TT.DoubleSide })); flag.position.set(2 * U + .46, 6.6 * BH + .5, 2 * U); castle.add(flag);
    flag.userData.keep = true; roomTicks.push(Object.assign(t => { flag.rotation.y = Math.sin(t * 3) * .25; }, { obj: flag }));
    // a brick tree beside the gate
    brick(0, 5, .3 / BH, 1, 1, 0x8a5a2b); brick(0, 5, 1 + .3 / BH, 1, 1, 0x8a5a2b);
    const leaves = new TT.Mesh(new TT.SphereGeometry(.85, 10, 7), plastic(0x2fbf62)); leaves.position.set(.5 * U, 2 * BH + .9, 5.5 * U); leaves.castShadow = true; castle.add(leaves);
    Object.values(studs).forEach(({ mat, pos }) => { const im = new TT.InstancedMesh(studG, mat, pos.length), o = new TT.Object3D(); pos.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; castle.add(im); });

    // --- toy chest with the lid open, toys spilling out ---
    const chest = new TT.Group(); chest.position.set(-12.6, F, -11.6); chest.rotation.y = .45; g.add(chest);
    const cw = wood('chest', '#c98a4b', '#8c5426', 512, 512, 1.1), chestM = M({ map: cw, roughness: .55, bumpScale: .004 });
    const paint = M({ color: 0x3fa0ff, roughness: .45 }), paint2 = M({ color: 0xff6b6b, roughness: .45 });
    const CW = 6.2, CH = 3.4, CD = 3.8, th = .3;
    box(CW, th, CD, chestM, 0, th / 2, 0, 0, chest);
    box(CW, CH, th, chestM, 0, CH / 2, CD / 2 - th / 2, 0, chest); box(CW, CH, th, chestM, 0, CH / 2, -CD / 2 + th / 2, 0, chest);
    box(th, CH, CD, chestM, -CW / 2 + th / 2, CH / 2, 0, 0, chest); box(th, CH, CD, chestM, CW / 2 - th / 2, CH / 2, 0, 0, chest);
    box(CW + .06, .5, CD + .06, paint, 0, CH - .55, 0, 0, chest).castShadow = false;                  // painted band
    [[-CW / 2, CD / 2], [CW / 2, CD / 2]].forEach(([x, z]) => box(.5, CH + .1, .5, paint2, x, CH / 2, z, 0, chest));   // corner posts
    const star = canvasTex('chestStar', 128, 128, (c, W) => { c.fillStyle = '#ffd23f'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 24 : 54, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } c.fill(); });
    const st = new TT.Mesh(new TT.PlaneGeometry(1.5, 1.5), new TT.MeshStandardMaterial({ map: star, transparent: true, roughness: .5 })); st.position.set(0, CH * .42, CD / 2 + .01); chest.add(st);
    // brass corner caps, hinges and a rope handle
    const brass = M({ color: 0xd9a441, roughness: .35, metalness: .85, clearcoat: .3 });
    [[-1, 1], [1, 1]].forEach(([sx, sz]) => [.18, CH - .18].forEach(y => { const c = new TT.Mesh(RB(.62, .36, .62, .1, 2), brass); c.position.set(sx * (CW / 2 - .02), y, sz * (CD / 2 - .02)); c.castShadow = true; chest.add(c); }));
    [-1.8, 1.8].forEach(x => { const h = new TT.Mesh(new TT.CylinderGeometry(.09, .09, .7, 6), brass); h.rotation.z = Math.PI / 2; h.position.set(x, CH, -CD / 2 - .02); chest.add(h); });
    [-1, 1].forEach(sx => { const rope = new TT.Mesh(new TT.TorusGeometry(.42, .07, 4, 10, Math.PI), M({ color: 0xc9a46a, roughness: .9 })); rope.position.set(sx * (CW / 2 + .05), CH * .62, 0); rope.rotation.set(0, Math.PI / 2, Math.PI); chest.add(rope); });
    const lid = new TT.Group(); lid.position.set(0, CH, -CD / 2); lid.rotation.x = -1.95; chest.add(lid);
    box(CW + .1, th, CD + .1, chestM, 0, 0, CD / 2, 0, lid); box(CW + .12, .32, .4, paint, 0, .05, CD, 0, lid);
    // stuff inside (peeking over the rim)
    const ballS = (r, c, x, y, z, par = chest) => { const m = new TT.Mesh(new TT.SphereGeometry(r, 12, 8), plastic(c)); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
    ballS(.9, 0xff8fc7, -1.6, CH - .3, -.3); ballS(.7, 0x3ccf91, 1.9, CH - .4, .6);
    const blk = (c, x, y, z, r) => { const b = rbox(1, 1, 1, .12, plastic(c)); b.position.set(x, y, z); b.rotation.set(r, r * 1.7, r * .5); chest.add(b); return b; };
    blk(0xffd23f, .2, CH - .1, -.9, .3); blk(0x36b4ff, 1, CH + .1, -.6, .8);
    // spilled toys on the floor
    blk(0xe8463c, -.6, .5, CD / 2 + 1.4, .2).position.y = .5; blk(0xffd23f, 1.2, .5, CD / 2 + 1, 1.1).position.y = .5;
    ballS(.55, 0x8d6bff, 2.6, .55, CD / 2 + 1.8);

    // --- retro TV game: a CRT on a low cabinet, a console and a corded pad on the floor ---
    const tv = new TT.Group(); tv.position.set(-1.5, F, -15.2); tv.scale.setScalar(.78); g.add(tv);
    const cab = M({ map: wood('cab', '#a86c3a', '#6e4220', 512, 512, 1.2), roughness: .5, bumpScale: .004 });
    box(9, 1.8, 3.2, cab, 0, .9, 0, 0, tv);
    [-2.2, 2.2].forEach(x => { const d = box(4.1, 1.2, .08, M({ color: 0x7a4a24, roughness: .5 }), x, .9, 1.62, 0, tv); d.castShadow = false; });
    [-2.2, 2.2].forEach(x => { const k = new TT.Mesh(new TT.SphereGeometry(.16, 6, 4), M({ color: 0xd9a441, roughness: .35, metalness: .8 })); k.position.set(x + (x < 0 ? 1.6 : -1.6), .9, 1.7); tv.add(k); });
    [-4.1, 4.1].forEach(x => [-1.2, 1.2].forEach(z => { const f = new TT.Mesh(new TT.CylinderGeometry(.22, .16, .25, 6, 1, true), M({ color: 0x5a3418, roughness: .5 })); f.position.set(x, -.0, z); tv.add(f); }));
    const tvBody = rbox(5.2, 4.2, 3.6, .55, plastic(0xece6d8)); tvBody.position.set(-.8, 1.8 + 2.1, 0); tv.add(tvBody);
    const scr = canvasTex('tvscreen', 320, 240, (c, W, H) => {
      c.fillStyle = '#16204a'; c.fillRect(0, 0, W, H);
      const px = 10; c.fillStyle = '#1b8a43'; c.fillRect(80, 40, 160, 160);
      c.fillStyle = '#0d4f25'; for (let i = 0; i <= 8; i++) { c.fillRect(80 + i * 20 - 1, 40, 2, 160); c.fillRect(80, 40 + i * 20 - 1, 160, 2); }
      [[3, 3, 1], [4, 4, 1], [3, 4, 0], [4, 3, 0], [2, 3, 0], [5, 4, 1]].forEach(([x, y, b]) => { c.fillStyle = b ? '#fff' : '#111'; c.fillRect(84 + x * 20, 44 + y * 20, 12, 12); });
      c.fillStyle = '#ffd23f'; c.font = 'bold 20px monospace'; c.textAlign = 'center'; c.fillText('PRESS START', W / 2, 228); c.fillStyle = '#ff7fbe'; c.fillText('ATLAS', W / 2, 26);
      c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1);
    });
    const screen = new TT.Mesh(new TT.PlaneGeometry(3.7, 2.8), new TT.MeshBasicMaterial({ map: scr, toneMapped: false }));
    screen.position.set(-1.25, 1.8 + 2.15, 1.82); tv.add(screen);
    const bezel = new TT.Mesh(new TT.PlaneGeometry(4.1, 3.2), M({ color: 0x2b3044, roughness: .4 })); bezel.position.set(-1.25, 1.8 + 2.15, 1.81); tv.add(bezel);
    [0, 1].forEach(i => { const k = new TT.Mesh(new TT.CylinderGeometry(.2, .2, .2, 8), plastic(i ? 0xff5d5d : 0x6a7088)); k.rotation.x = Math.PI / 2; k.position.set(1.15, 1.8 + 2.8 - i * .7, 1.82); tv.add(k); });
    const ant = new TT.Mesh(new TT.CylinderGeometry(.04, .04, 2.4, 4, 1, true), plastic(0x9aa0b2)); ant.position.set(-.3, 1.8 + 4.2 + 1, -.3); ant.rotation.z = .5; tv.add(ant);
    const ant2 = ant.clone(); ant2.rotation.z = -.4; ant2.position.x = -1.4; tv.add(ant2);
    roomTicks.push(Object.assign(t => { scr.offset.y = (Math.floor(t * 8) % 2) * .002; }, { obj: screen }));
    const con = rbox(2.4, .6, 1.8, .2, plastic(0x9aa0b2)); con.position.set(2.4, 1.8 + .3, .4); tv.add(con);
    const slot = box(1.4, .08, .5, M({ color: 0x2b3044, roughness: .6 }), 2.4, 1.8 + .62, .3, 0, tv); slot.castShadow = false;
    const cart = rbox(1.2, .9, .3, .08, plastic(0xff5d5d)); cart.position.set(2.4, 1.8 + 1, .3); tv.add(cart);
    // gamepad on the floor, cable running to the console
    const pad = new TT.Group(); pad.position.set(4.8, F + .18, -10.8); pad.rotation.y = -.35; g.add(pad);
    const pb = rbox(2, .35, 1, .16, plastic(0xece6d8)); pad.add(pb);
    const dp = box(.5, .12, .16, plastic(0x2b3044), -.55, .2, 0, 0, pad); box(.16, .12, .5, plastic(0x2b3044), -.55, .2, 0, 0, pad); dp.castShadow = false;
    [[.45, .1, 0xff5d5d], [.75, -.12, 0x36b4ff]].forEach(([x, z, c]) => { const b = new TT.Mesh(new TT.CylinderGeometry(.14, .14, .14, 8), plastic(c)); b.position.set(x, .2, z); pad.add(b); });
    const curve = new TT.CatmullRomCurve3([new TT.Vector3(4.2, F + .2, -11.2), new TT.Vector3(3.2, F + .05, -12.6), new TT.Vector3(1.6, F + .05, -13.2), new TT.Vector3(1.2, F + 1.6, -13.9), new TT.Vector3(.9, F + 1.9, -14.4)]);
    const cable = new TT.Mesh(new TT.TubeGeometry(curve, 20, .05, 4), M({ color: 0x2b3044, roughness: .6 })); g.add(cable);

    // --- the Atlas Mon live here ---
    const MON = window.Icons3D && Icons3D.MONS;
    if (MON) {
      const place = (id, h, x, y, z, ry, par = g) => placeMon(par, id, h, x, y, z, ry);
      place('plop', 2.2, -.4, CH - .9, .2, .1, chest);                 // peeking out of the toy chest
      place('tile', 2.6, -16.2, F, -6.5, .9);                         // robot by the chest
      place('knight', 2.6, 10.6, F, -9.4, -.6);                        // guarding the castle gate
      place('dot', 1.0, 2.4, 4 * BH + .3 + .02, 1.2, 0, castle);  // up on the castle wall
      place('disc', 2.0, 3.4, F, -11.4, -.3);                         // playing the TV game
      place('owl', 1.9, -.8, 1.8 + 4.2 + .05, 0, .2, tv);              // dozing on the TV
      place('stone', 2.3, -15.2, F, 4.5, 1.1);                        // on the left of the table
      place('crab', 1.6, 15.4, F, 3.6, -1.2);                         // on the right
      if (mode === 'night') place('gold', 1.3, 7.2, 9.4 + .2, -15.9 + 1.2, 0, g);
    }
  }
  /* ---------- realistic tatami: woven igusa rush (fine strands along the long side, crossed by the warp every few mm),
     slight colour drift between strands, sun-faded yellow-green, and a dark green cloth border (heri) on the long sides ---------- */
  const TAT_W = 27, TAT_L = 54;
  let tatamiCache = null;
  function tatamiTex() {
    if (tatamiCache) return tatamiCache;
    const W = 1024, H = 2048, N = makeNoise(21), HERI = 54;
    const draw = (bump) => canvasTex('tatami3' + (bump ? 'b' : ''), W, H, (c) => {
      const img = c.createImageData(W, H), d = img.data;
      const strandW = 4.2, warp = 19;   // px: one rush strand, warp spacing
      for (let x = 0; x < W; x++) {
        const sid = Math.floor(x / strandW), sh = (N(sid * .37, 3.1, 1) - .5), cx = (x % strandW) / strandW;
        const round = Math.sin(cx * Math.PI);                    // each strand is a little cylinder
        for (let y = 0; y < H; y++) {
          const i = (y * W + x) * 4;
          if (x < HERI || x >= W - HERI) {   // heri: woven cotton, dark green with a faint twill
            const tw = ((x + y) % 6 < 3 ? 1 : 0) * 6 + N(x / 6, y / 6, 1) * 8, edge = Math.min(Math.abs(x - HERI), Math.abs(x - (W - HERI))) < 3 ? -18 : 0;
            if (bump) { d[i] = d[i + 1] = d[i + 2] = 150 + tw * 3; } else { d[i] = 38 + tw + edge; d[i + 1] = 56 + tw + edge; d[i + 2] = 36 + tw * .6 + edge; }
            d[i + 3] = 255; continue;
          }
          const wy = (y % warp) / warp, under = Math.exp(-Math.pow((wy - .5) / .06, 2));   // where the warp thread presses the strand down
          const fib = N(x * .9, y * .012, 2), len = N(sid * .5, y / 180, 2);
          let t = .5 + sh * .5 + (len - .5) * .5 + (fib - .5) * .25;
          if (bump) { const v = 70 + round * 150 - under * 90 + (fib - .5) * 30; d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v)); }
          else {
            const shade = .86 + round * .16 - under * .1;
            const r = (196 + t * 30) * shade, g2 = (186 + t * 26) * shade, b = (118 + t * 18) * shade;   // faded straw-green
            d[i] = r; d[i + 1] = g2; d[i + 2] = b;
            if (under > .6) { d[i] *= .93; d[i + 1] *= .93; d[i + 2] *= .9; }   // the warp thread itself (darker cotton)
          }
          d[i + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
      if (!bump) { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(.08, 'rgba(0,0,0,0)'); g.addColorStop(.92, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = g; c.fillRect(HERI, 0, W - 2 * HERI, H); }
    });
    const map = draw(false), bump = draw(true); bump.encoding = T().LinearEncoding;
    // the full games' tatami (the shogi page floor): the rush from a photo of real tatami (images/atlas/tatami.webp, 2026-11-10),
    // drawn between the heri once it has loaded; the page background follows (atlas-floor event)
    { const im = new Image(); im.onload = () => { try {
        const c = map.image.getContext('2d'), k = (W - HERI * 2) / im.width * 1.6;
        c.save(); c.beginPath(); c.rect(HERI, 0, W - HERI * 2, H); c.clip();
        for (let y = 0; y < H; y += im.height * k) for (let x = HERI; x < W - HERI; x += im.width * k) c.drawImage(im, x, y, im.width * k, im.height * k);
        // the photo's blue-grey green → the warm straw-green of the earlier tatami (hue / saturation only, then a little lighter)
        c.globalCompositeOperation = 'color'; c.fillStyle = 'rgba(200,198,150,.9)'; c.fillRect(HERI, 0, W - HERI * 2, H);   // (pale, greyish straw-green like the 3D room's tatami)
        c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(214,212,176,.62)'; c.fillRect(HERI, 0, W - HERI * 2, H);
        c.globalCompositeOperation = 'source-over';
        c.restore();
        const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(.08, 'rgba(0,0,0,0)'); g.addColorStop(.92, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        map.image.__v = 4; map.needsUpdate = true; kick(300); dispatchEvent(new Event('atlas-floor'));
      } catch (e) {} }; im.src = '../images/atlas/tatami.webp?v=1'; }
    map.anisotropy = bump.anisotropy = 8;
    return (tatamiCache = { map, bump });
  }
  let localFloor = false, keyLight = null, shadowDirty = true;
  // (2026-12-07 フリックリンクス: the frame rate) a game that draws every frame whole (boSet(false): a land round the course, moving) may ask for the
  // shadow map — every caster drawn a second time — only every n-th frame; what moves slowly loses nothing, the frame costs nearly half
  let shEvery = 0, shN = 0;
  // the floor texture as an image + its size in world units, for a page background that matches the 3D floor
  // (the chosen place's own floor first: TABLES[k].floor in tables3d.js → { img, w, h, over } or { css })
  function floorImage(kind, game) {
    const F = tableStyle && TABLES[tableStyle] && TABLES[tableStyle].floor;
    if (F) { try { const r = F({ TT: T(), texScale: texScale(), game: game || 'chess', kind }); if (r) return r; } catch (e) { console.warn('[table3d] floor', e); } }
    return kind === 'tatami' ? { img: tatamiTex().map.image, w: TAT_W, h: TAT_L } : { img: woodTop('tblR5', '#c08446', '#6a3e1c').image, w: 40, h: 40 }; }
  function buildRoom(scene, plain) {
    const TT = T(), mode = plain ? 'day' : curTod(), L = LOOK[mode];   // the games themselves are always lit like daytime
    const g = new TT.Group(); scene.add(g); rbCap = 1;
    const FLOOR = -3.4;
    tblInfo = null; lampShade = null; boardLamp = ambLift = null; roomCss = ''; viewOnly = []; roomK = tableStyle && TABLES[tableStyle] ? tableStyle : 0;
    const ST = !plain && tableStyle && TABLES[tableStyle];
    if (ST) {   // one of the other table designs: it builds its own table, surroundings and lights
      rbCap = 4;
      const gid = () => (cur && cur.userData.gameId) || 'chess';
      // (tod: the time of day for the places that follow it — ダイニング, テラス; viewOnly objects such as a pendant over the table hide in play view)
      roomTicks.length = 0;   // (tick: a place's per-frame motion — the riad's fountain, the camp's fire; obj is what must be in view for it to run)
      try { tblInfo = ST({ TT, g, scene, LITE, COARSE, tod: mode, texScale: texScale(), game: gid(), tick: (fn, obj) => { if (obj) obj.userData.keep = true; roomTicks.push(Object.assign(fn, { obj })); }, css: v => { roomCss = v || ''; if (!museumOn) paintCss(roomCss); } }) || {}; } finally { rbCap = 9; }
      viewOnly = []; g.traverse(x => { if (x.userData.viewOnly) viewOnly.push(x); });
      keyLight = tblInfo.key || null;
      if (keyLight) { keyLight.castShadow = true; keyLight.shadow.mapSize.setScalar(LITE ? 512 : COARSE ? 1024 : 2048); keyLight.shadow.bias = keyLight.shadow.bias || -.0004; keyLight.shadow.normalBias = .02; }
      // the first places (2D準拠〜書斎, made before 2026-11-07) lit the board harder than the later ones: toned down to sit with them (2026-11-09)
      const OD = tableStyle <= 5 ? OLD_DIM : null;
      boardLight(TT, scene, (tblInfo.board ?? .3) * (OD ? OD.board : 1), tblInfo.boardCol);
      if (OD && keyLight) keyLight.intensity *= OD.key;
      baseExp = Math.max(tblInfo.minExp || .72, tblInfo.exp || .8) * (ROOM_DIM[tableStyle] || 1) * (OD ? OD.exp : 1); if (R) R.toneMappingExposure = expo(baseExp);
      roomBg = tblInfo.bg === null ? null : new TT.Color(tblInfo.bg || '#000').convertSRGBToLinear(); scene.background = roomBg;
      if (!museumOn) paintCss(roomCss);
      roomMode = mode; return;
    }
    paintCss('');
    // skin pages: a place's own light on the board (colour / strength / exposure), see tables3d.js (TABLES[k].plain)
    const PL = plain && tableStyle && TABLES[tableStyle] && TABLES[tableStyle].plain;
    if (plain && localFloor) {   // skin pages: the floor is the page's own CSS background; the canvas only carries the board and its shadow
      const sc = new TT.Mesh(new TT.PlaneGeometry(200, 200), new TT.ShadowMaterial({ opacity: .32 })); sc.rotation.x = -Math.PI / 2; sc.receiveShadow = true; g.add(sc);
    } else if (plain === 'tatami') {   // shogi: the board stands on tatami
      const TA = tatamiTex(), mat = M({ map: TA.map, roughness: .78, sheen: new TT.Color(0x3a3a24), bumpScale: .006 });
      mat.bumpMap = TA.bump;
      // mats laid long side vertical; the board stands across the joint of two of them
      for (const sx of [-4, -2, 0, 2, 4]) for (const sz of [-1, 0, 1]) { const m = new TT.Mesh(new TT.PlaneGeometry(TAT_W, TAT_L), mat); m.rotation.x = -Math.PI / 2; m.position.set(sx * TAT_W / 2 + 10, 0, sz * TAT_L + (Math.abs(sx) % 4 === 2 ? 14 : -6)); m.receiveShadow = true; g.add(m); }
    } else if (plain) {   // play screen of the full games: just a wide wooden tabletop, no room edges
      const tm = M({ map: woodTop('tblR5', '#c08446', '#6a3e1c'), roughness: .62, clearcoat: .12, clearcoatRoughness: .55, bumpScale: .003 });
      const t = new TT.Mesh(new TT.PlaneGeometry(40, 40), tm); t.rotation.x = -Math.PI / 2; t.receiveShadow = true; g.add(t);
    } else {
    // tatami
    const tatami = canvasTex('tatami', 512, 1024, (c0) => paintPx(c0.canvas, 'tatami', {}, (c, W, H) => {
      c.fillStyle = '#5a6a44'; c.fillRect(0, 0, 14, H); c.fillRect(W - 14, 0, 14, H);              // heri (cloth borders)
      c.fillStyle = 'rgba(255,255,255,.12)'; for (let y = 0; y < H; y += 14) c.fillRect(0, y, 14, 2), c.fillRect(W - 14, y, 14, 2);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, W, 3); c.fillRect(0, H - 3, W, 3);
    }));
    tatami.wrapS = tatami.wrapT = TT.RepeatWrapping; tatami.repeat.set(6, 3);
    const floor = new TT.Mesh(new TT.PlaneGeometry(60, 60), M({ map: tatami, roughness: .85, bumpScale: .01 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; g.add(floor);
    // walls: warm plaster above a wooden wainscot
    const plaster = canvasTex('plaster', 512, 512, (c) => paintPx(c.canvas, 'plaster'));
    plaster.wrapS = plaster.wrapT = TT.RepeatWrapping; plaster.repeat.set(3, 2);
    const wallM = M({ map: plaster, roughness: .95, bumpScale: .004 }), wain = M({ map: wood('wain', '#b9814a', '#7a4a22', 512, 512, 1.4), roughness: .6, bumpScale: .004 });
    const wall = (w, x, z, ry) => {
      const wg = new TT.Group(); wg.position.set(x, FLOOR, z); wg.rotation.y = ry; g.add(wg);
      const p = new TT.Mesh(new TT.PlaneGeometry(w, 22), wallM); p.position.y = 11; p.receiveShadow = true; wg.add(p);
      const wb = new TT.Mesh(RB(w, 3.2, .3), wain); wb.position.set(0, 1.6, .15); wb.receiveShadow = true; wg.add(wb);
      const rail = new TT.Mesh(RB(w, .25, .45), wain); rail.position.set(0, 3.3, .2); wg.add(rail);
      return wg;
    };
    const back = wall(44, 0, -17, 0); wall(44, -20, 0, Math.PI / 2); wall(44, 20, 0, -Math.PI / 2);
    // window with the sky of the hour
    const sky = canvasTex('sky-' + mode, 256, 256, (c, W) => {
      const gr = c.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, L.sky[0]); gr.addColorStop(1, L.sky[1]); c.fillStyle = gr; c.fillRect(0, 0, W, W);
      if (mode === 'night') { c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { c.globalAlpha = Math.random() * .8 + .2; c.fillRect(Math.random() * W, Math.random() * W * .8, 1.6, 1.6); } c.globalAlpha = 1; c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(W * .72, W * .26, 16, 0, 7); c.fill(); }
      if (mode === 'evening') { c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); c.arc(W * .3, W * .78, 30, 0, 7); c.fill(); }
      if (mode === 'day' || mode === 'morning') { c.fillStyle = 'rgba(255,255,255,.9)'; [[.25, .3, 40], [.62, .45, 30], [.8, .22, 24]].forEach(([x, y, r]) => { c.beginPath(); c.arc(W * x, W * y, r, 0, 7); c.arc(W * x + r, W * y + 6, r * .8, 0, 7); c.arc(W * x - r, W * y + 8, r * .7, 0, 7); c.fill(); }); }
    });
    const win = new TT.Mesh(new TT.PlaneGeometry(12, 8), new TT.MeshBasicMaterial({ map: sky, toneMapped: false }));
    win.position.set(-7, 10.5, .02); back.add(win);
    const frameM = M({ color: 0xf6efe0, roughness: .5 });
    [[0, 4.1, 12.8, .5], [0, -4.1, 12.8, .5], [-6.2, 0, .5, 8.6], [6.2, 0, .5, 8.6], [0, 0, .25, 8], [0, 0, 12, .25]].forEach(([x, y, w, h]) => { const m = new TT.Mesh(RB(w, h, .4), frameM); m.position.set(-7 + x, 10.5 + y, .2); back.add(m); });
    const sill = new TT.Mesh(RB(13.6, .35, 1.2), frameM); sill.position.set(-7, 6.25, .5); back.add(sill);
    // toy shelf on the back wall, with blocks, balls and board-game boxes
    const shelfM = M({ map: wood('shelf', '#d8a46a', '#a06a3a', 512, 512, 1.2), roughness: .55 });
    [5.4, 9.4].forEach(y => { const s = new TT.Mesh(RB(14, .4, 2.4), shelfM); s.position.set(10, y, 1.2); s.castShadow = s.receiveShadow = true; back.add(s); });
    // the side boards stand on the floor (not on the wainscot rail), with a bottom board and a kick plate
    [[3.2], [16.8]].forEach(([x]) => { const s = new TT.Mesh(RB(.4, 11.9, 2.4), shelfM); s.position.set(x, 5.95, 1.2); s.castShadow = s.receiveShadow = true; back.add(s); });
    { const b = new TT.Mesh(RB(13.2, .4, 2.4), shelfM); b.position.set(10, 1.3, 1.2); b.castShadow = b.receiveShadow = true; back.add(b);
      const k = new TT.Mesh(RB(13.2, 1.1, .3), shelfM); k.position.set(10, .55, 2.25); k.receiveShadow = true; back.add(k); }
    const toy = (geo, col, x, y, z, ry = 0) => { const m = new TT.Mesh(geo, M({ color: col, roughness: .35 })); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; back.add(m); };
    const blk = RB(1, 1, 1);
    toy(blk, 0xff5d5d, 5, 6.1, 1.4, .3); toy(blk, 0x36b4ff, 6.2, 6.1, 1.2, -.2); toy(blk, 0xffc928, 5.6, 7.1, 1.3, .6);
    toy(new TT.SphereGeometry(.7, 12, 8), 0x3ccf91, 8.2, 6.3, 1.4); toy(new TT.SphereGeometry(.5, 10, 7), 0x8d6bff, 9.4, 6.1, 1.0);
    [[11.5, 0xe8a33d], [12.9, 0x5a6b8c], [14.3, 0x22aa74], [15.6, 0xff6b6b]].forEach(([x, c], i) => toy(RB(1.1, 3, 2), c, x, 7.1, 1.2, i % 2 ? .05 : -.04));   // game boxes
    toy(RB(5, .7, 2.2), 0xc48a4a, 7.5, 9.95, 1.2); toy(RB(4.4, .7, 2), 0x2a6fe8, 7.6, 10.65, 1.2, .08);
    toy(new TT.ConeGeometry(.6, 1.4, 10), 0xff8fc7, 12.5, 10.3, 1.3); toy(new TT.CylinderGeometry(.8, .8, .5, 12), 0xffd23f, 14.5, 9.85, 1.3);
    // chabudai: a low round table, the game board sits on it (its top is y = 0)
    const top = M({ map: wood('chabu2', '#b8763e', '#8a5226', 1024, 1024, .8), roughness: .5, clearcoat: .25, clearcoatRoughness: .45, bumpScale: .004 });
    const disk = new TT.Mesh(new TT.CylinderGeometry(9.2, 9.2, .55, 72), top); disk.position.y = -.275; disk.castShadow = disk.receiveShadow = true; g.add(disk);
    const lip = new TT.Mesh(new TT.TorusGeometry(9.2, .14, 5, 72), top); lip.rotation.x = Math.PI / 2; lip.position.y = -.02; g.add(lip);
    const apron = new TT.Mesh(new TT.CylinderGeometry(8.4, 8.4, .5, 40, 1, true), M({ color: 0x5a3018, roughness: .6 })); apron.position.y = -.8; g.add(apron);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { const l = new TT.Mesh(RB(.8, -FLOOR - .5, .8), M({ color: 0x5a3018, roughness: .6 })); l.position.set(sx * 5.6, (FLOOR - .5) / 2, sz * 5.6); l.castShadow = true; g.add(l); });
    // zabuton (floor cushions) and a few toys on the tatami
    const cush = (x, z, r, c) => { const m = new TT.Mesh(new TT.BoxGeometry(6, .9, 6, 6, 1, 6), M({ color: c, roughness: .8 })); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) p.setY(i, y * (1.2 - .5 * (Math.abs(p.getX(i)) + Math.abs(p.getZ(i))) / 6)); } m.geometry.computeVertexNormals(); m.position.set(x, FLOOR + .45, z); m.rotation.y = r; m.receiveShadow = true; m.castShadow = true; g.add(m); };
    cush(0, 13, .1, 0xd94a4a); cush(-13, 2, -.4, 0x3b6fd1);
    const ball = new TT.Mesh(new TT.SphereGeometry(1.1, 16, 10), M({ color: 0xffc928, roughness: .3 })); ball.position.set(14, FLOOR + 1.1, 9); ball.castShadow = true; g.add(ball);
      decorate(g, FLOOR, mode);
      try { mergeStatic(g); } catch (e) { console.warn('[table3d] merge', e); }
    }
    rbCap = 9;
    // lights of the hour
    scene.add(PL && PL.hemi ? new TT.HemisphereLight(...PL.hemi) : new TT.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]));
    const key = new TT.DirectionalLight(PL ? PL.sun : L.sun, PL ? PL.sunI : L.sunI * (plain ? .7 : 1)); key.position.set(...L.sunPos); key.castShadow = true; keyLight = key;
    // skin pages (plain + local floor): the shadow camera is fitted to the board (fitShadow), so 1024² keeps the room's texel density at a quarter of the fill
    key.shadow.mapSize.setScalar(LITE ? 512 : COARSE || (plain && localFloor) ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
    scene.add(key);
    const fill = new TT.DirectionalLight(0xfff0d8, { morning: .3, day: .35, evening: .18, night: .06 }[mode]); fill.position.set(6, 14, 10); scene.add(fill);
    if (L.lamp) { const lamp = new TT.PointLight(0xffc98a, L.lamp, 40, 1.6); lamp.position.set(0, 13, 2); lamp.castShadow = false;   // a point-light shadow is 6 extra shadow passes per frame scene.add(lamp);
      const shade = new TT.Mesh(new TT.ConeGeometry(2.2, 1.6, 20, 1, true), new TT.MeshBasicMaterial({ color: 0xffe2b0, side: TT.DoubleSide })); shade.position.set(0, 14, 2); shade.visible = camTo < .5; lampShade = shade; scene.add(shade); }
    boardLight(TT, scene, (plain ? .12 : mode === 'night' ? .38 : mode === 'evening' ? .3 : .2) * (plain ? 1 : OLD_DIM.board));   // (the chabudai: toned down like the other first places)
    if (!plain) key.intensity *= OLD_DIM.key;
    baseExp = PL && PL.exp ? PL.exp : L.exp * (plain ? .8 : OLD_DIM.exp); if (R) R.toneMappingExposure = expo(baseExp);
    scene.background = plain && localFloor ? null : new TT.Color(plain === 'tatami' ? '#6f6a40' : plain ? '#8a5226' : L.sky[1]).convertSRGBToLinear();
    roomBg = scene.background; roomMode = mode;
  }
  const plainMat = m => m.depthWrite && m.depthTest && !m.stencilWrite && m.blending === 1 && m.depthFunc === 3;   // (1: the normal blending, 3: the "less or equal" depth test)
  // the order key: how far the thing reaches away from the eye (its bounding sphere's far side), not its middle — a wide floor or wall
  // has its middle near the board and was drawn first, filling the whole screen only to be covered (2026-12-09: up to +30% a frame)
  const _sf = new WeakMap(), _sv = [];
  function sortFar(o) {
    const f = R.info.render.frame, e = _sf.get(o); if (e && e[0] === f) return e[1];
    if (!_sv.length) { const TT = T(); _sv.push(new TT.Vector3(), new TT.Vector3()); }
    const bs = o.boundingSphere || (o.geometry && (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)));
    let z = 0;
    if (bs && cam) { const c = _sv[0].copy(bs.center).applyMatrix4(o.matrixWorld), d = cam.getWorldDirection(_sv[1]);
      z = c.sub(cam.position).dot(d) + bs.radius * o.matrixWorld.getMaxScaleOnAxis(); }
    if (e) { e[0] = f; e[1] = z; } else _sf.set(o, [f, z]);
    return z;
  }
  function opaqueSort(a, b) {
    if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
    if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
    const pa = plainMat(a.material), pb = plainMat(b.material);
    if (pa !== pb) return pa ? -1 : 1;
    if (pa) { const za = sortFar(a.object), zb = sortFar(b.object); return za !== zb ? za - zb : a.id - b.id; }
    return a.material.id !== b.material.id ? a.material.id - b.material.id : a.z !== b.z ? a.z - b.z : a.id - b.id;   // (three.js's own order)
  }
  // the WebGL context (2026-12-10 ユーザー「ホームでも作って良い（ガタつかない限り）」): its creation is the largest single piece of
  // mount (≈⅓). The portal can make it ahead in a quiet moment of its own (Table3D.preContext → app.js preRoom), so that the room's
  // building later holds the page for a shorter time; mount then takes it (made again if the settings it was made for changed)
  let preR = null;
  const aaWant = p => { let aaPref = null; try { aaPref = localStorage.getItem('atlas-aa'); } catch (e) {} return aaPref === '1' ? true : aaPref === '0' ? false : !LITE && p < 1.5; };
  const newR = p => new (T().WebGLRenderer)({ antialias: aaWant(p), alpha: true, powerPreference: 'high-performance' });
  const prOf = () => Math.min(LITE ? 1.25 : COARSE ? 1.5 : 2, window.devicePixelRatio || 1);
  function preContext() { if (R || preR || !T()) return; try { const p = prOf(); preR = { R: newR(p), pr: p, aa: aaWant(p) }; } catch (e) { preR = null; } }
  function mount(container, opts = {}) {
    el = container; ktxImgHook();
    const coarse = COARSE, skinPage = !!opts.local;
    pr = prMax = prOf();   // (lite: 1.25×, not 1× — 1× looked blurry on phones)   // phones: 1.5x is sharp enough and ~45% fewer pixels than 2x; lite: 1x
    // skin pages drawn at 2x: no MSAA on top (the 2x pixels already smooth the edges; MSAA would multiply the fill and memory again)
    // (no MSAA from 1.5× up: the extra pixels already smooth the edges — 4 samples on a 2× full-window canvas cost the GPU a lot, 2026-11-10)
    // アンチエイリアス (2026-11-13): the options' switch (localStorage atlas-aa: '1' on / '0' off); unset = auto (on below 1.5×, off on
    // sharp screens and in the lite mode — the extra pixels already smooth the edges there). Read when the table is made.
    R = (preR && preR.pr === pr && preR.aa === aaWant(pr)) ? preR.R : newR(pr); if (preR && preR.R !== R) try { preR.R.dispose(); preR.R.forceContextLoss(); } catch (e) {} preR = null;
    R.setPixelRatio(pr);
    // (2026-12-09 ユーザー：見えない所まで描いている) opaque things nearest first: three.js sorts them by material before depth, so
    // the floor / the table / the room were shaded in full and then covered by what stands in front (the board, the pieces) — the
    // GPU's early depth test now skips those hidden pixels (measured: the main pass −25 %). Materials that do not simply write depth
    // (the lacquer's reflections: no depth write, stencil, custom blending) keep their old order, after the plain ones of their
    // renderOrder; the renderOrder groups themselves (the mirrors' -2 / -1) are untouched. The picture is the same.
    if (!/[?&]nof2b\b/.test(location.search)) R.setOpaqueSort(opaqueSort);   // (?nof2b: three.js's own order, for comparing)
    R.shadowMap.enabled = true; R.shadowMap.type = LITE ? T().PCFShadowMap : T().PCFSoftShadowMap;
    // skin pages: a static shadow map, redrawn only while something moves (kick) or the board changes — not for a scroll / re-alignment
    R.__skinPage = skinPage; if (skinPage) R.shadowMap.autoUpdate = false;
    R.outputEncoding = T().sRGBEncoding; R.toneMapping = T().ACESFilmicToneMapping; R.toneMappingExposure = expo(baseExp);
    container.appendChild(R.domElement);
    scene = new (T().Scene)();
    cam = new (T().PerspectiveCamera)(32, 1, .1, 900);   // (far: the places' rooms and the terrace's sea and sky lie up to ~500 away)
    const envMake = () => {
    // studio-like image-based lighting (soft boxes) for believable reflections on lacquer, stones and discs
    try {
      const env = new (T().Scene)(), TT = T();
      const sky = new TT.Mesh(new TT.SphereGeometry(30, 32, 16), new TT.MeshBasicMaterial({ side: TT.BackSide, vertexColors: true }));
      const col = [], pos = sky.geometry.attributes.position, c = new TT.Color();
      // tinted by the hour (see LOOK): reflections and ambient follow morning / day / evening / night
      const EV = !opts.plain && tblInfo && tblInfo.env;
      if (EV) {   // a table design's own reflections: a graded sky + its soft boxes (each capped at ENV_MAX: no white glare on glossy boards)
        const a = new TT.Color(EV.top).convertSRGBToLinear(), b = new TT.Color(EV.bottom).convertSRGBToLinear();
        for (let i = 0; i < pos.count; i++) { const y = (pos.getY(i) / 30 + 1) / 2; c.copy(b).lerp(a, y); col.push(c.r, c.g, c.b); }
        sky.geometry.setAttribute('color', new TT.Float32BufferAttribute(col, 3)); env.add(sky);
        EV.panels.forEach(([x, y, z, w, h, hx, k]) => { const lc = new TT.Color(hx).convertSRGBToLinear().multiplyScalar(Math.min(k, ENV_MAX)); const p = new TT.Mesh(new TT.PlaneGeometry(w, h), new TT.MeshBasicMaterial({ color: lc, side: TT.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); env.add(p); });
        const pm = new TT.PMREMGenerator(R); scene.environment = pm.fromScene(env, .03).texture; pm.dispose(); envOK = true; return;
      }
      const Lk = LOOK[opts.plain ? 'day' : curTod()], tint = new TT.Color(Lk.hemi[0]).convertSRGBToLinear(), sunC = new TT.Color(Lk.sun).convertSRGBToLinear(), amt = Lk.hemi[2] / .5;
      // (r186, 2026-11-13: its reflections at a glossy ball's edge look at the env's dark underside — a black ring round the
      //  marbles / stones that r128 did not draw; a soft ground bounce below the horizon gives the old look back)
      const G = window.__three186R ? .15 : 0;
      for (let i = 0; i < pos.count; i++) { const yy = pos.getY(i) / 30, y = Math.max(0, yy), k = (.06 + .3 * y + (yy < .15 ? G * Math.min(1, (.15 - yy) / .4) : 0)) * amt; c.setRGB(tint.r * k, tint.g * k, tint.b * k); col.push(c.r, c.g, c.b); }
      sky.geometry.setAttribute('color', new TT.Float32BufferAttribute(col, 3)); env.add(sky);
      [[-8, 16, 6, 12, 7, 1.6], [10, 10, -6, 8, 6, .8], [0, 6, 18, 18, 4, .4]].forEach(([x, y, z, w, h, k]) => {
        const kk = k * Math.min(1.2, Lk.sunI + (Lk.lamp ? .25 : 0)), lc = Lk.lamp > 1 ? new TT.Color(0xffc98a).convertSRGBToLinear() : sunC;
        const p = new TT.Mesh(new TT.PlaneGeometry(w, h), new TT.MeshBasicMaterial({ color: new TT.Color(lc.r * kk, lc.g * kk, lc.b * kk), side: TT.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); env.add(p);
      });
      const pm = new TT.PMREMGenerator(R); scene.environment = pm.fromScene(env, .03).texture; pm.dispose();
      envOK = true;
    } catch (e) {}
    };
    localFloor = !!opts.local; mountOpts = opts; envBuild = envMake;
    { const before = new Set(scene.children); buildRoom(scene, opts.plain || false); roomObjs = scene.children.filter(o => !before.has(o)); }
    // (opts.lateEnv: made ahead in a quiet moment, app.js preRoom — the reflections a task later, so the page is held for less at once;
    // nothing is drawn meanwhile: the view is not on screen)
    if (opts.lateEnv) setTimeout(() => { if (!envOK) { envMake(); kick(300); } }, 0); else envMake();
    root = new (T().Group)(); scene.add(root);
    // touch / mouse: drag to spin the board (any mode). A drag longer than a few px is not a click.
    // zoom (view mode): mouse wheel, or pinch with two fingers
    // … and while playing (2026-11-09): the wheel moves the camera in / out along its own line (pzoom, kept for the game)
    container.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault();
      if (mode === 'play') { pzoomTo = Math.max(.6, Math.min(1.5, pzoomTo * Math.exp(e.deltaY * .0012))); kick(400); return; }
      zoomTo = Math.max(.55, Math.min(1.7, zoomTo * Math.exp(e.deltaY * .0012))); }, { passive: false });
    // … and while playing on a phone (2026-11-09): pinch moves the camera in / out (pzoom, as the wheel); the tap a finger of the
    // pinch would make is swallowed, so pinching never moves a piece
    const pts = new Map(); let pinch0 = 0, zoom0 = 1, pinchEnd = 0;
    const pdist = () => { const a = [...pts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
    container.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { pinch0 = pdist(); zoom0 = mode === 'play' ? pzoomTo : zoomTo; drag = null; } }, true);
    container.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch0) { const z = zoom0 * pinch0 / Math.max(10, pdist());
        if (mode === 'play') { pzoomTo = Math.max(.6, Math.min(1.5, z)); kick(400); } else zoomTo = Math.max(.55, Math.min(1.7, z));
        dragEnd = performance.now(); } }, true);
    const pup = e => { if (pinch0 || pts.size > 1) pinchEnd = performance.now(); pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0; };
    addEventListener('click', e => { if (performance.now() - pinchEnd < 450 && container.parentNode && container.parentNode.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } }, true);
    container.addEventListener('pointerup', pup, true); container.addEventListener('pointercancel', pup, true);
    // play view (2026-11-16): a slide that starts off the board and its pieces moves the view (pan, within the board's own size);
    // not for the games played by flicking / dragging on the table (NO_PAN). Pinch zoom as before.
    const NO_PAN = { carrom: 1, crokinole: 1, icereversi: 1, hockey: 1, botao: 1, cube4: 1, golf: 1 };   // (golf: a pull anywhere is the flick — atlas/games/golf.js)   // (cube4: a drag turns the cube itself — atlas/games/cube4.js)
    let pan = null; const ray = new (T().Raycaster)(), ndc = new (T().Vector2)();
    const onBoard = e => { if (!cur) return false; const r = container.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObject(root, true).some(h => h.object.visible !== false); };
    container.addEventListener('pointerdown', e => {
      if (mode !== 'play' || pts.size > 1 || camK < .9 || !cur || fitTo && fitTo.roll || orthoWant) return;
      // (a game that shares the board with its own drags can say where a slide is the view's: Table3D.panGate(e) → true. カーリング
      //  リバーシ, 2026-12-09 ユーザー「スマホ：引っ張らない部分をスライドで上下左右にも移動できるように」: a finger away from the rim)
      const gate = window.Table3D && window.Table3D.panGate;
      if (gate) { if (!gate(e)) return; } else if (NO_PAN[cur.userData.gameId] || onBoard(e)) return;
      pan = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, id: e.pointerId };
    }, true);
    container.addEventListener('pointermove', e => {
      if (!pan || e.pointerId !== pan.id) return;
      if (pts.size > 1) { pan = null; return; }
      if (!pan.moved && Math.hypot(e.clientX - pan.x, e.clientY - pan.y) > 8) { pan.moved = true; try { container.setPointerCapture(e.pointerId); } catch (x) {} }
      if (!pan.moved) return;
      const F = fitCur || fitTo, q = camPose(1), wpp = 2 * Math.tan(cam.fov * Math.PI / 360) * Math.hypot(q[1], q[2]) / Math.max(1, container.clientHeight);
      const lim = F ? Math.max(F.w || 6, F.d || 6) * .45 : 4;
      panX = Math.max(-lim, Math.min(lim, panX - (e.clientX - pan.lx) * wpp)); panZ = Math.max(-lim, Math.min(lim, panZ - (e.clientY - pan.ly) * wpp));
      pan.lx = e.clientX; pan.ly = e.clientY; dragEnd = performance.now(); kick(200);
    }, true);
    const panUp = e => { if (pan && pan.moved) dragEnd = performance.now(); if (pan && e.pointerId === pan.id) pan = null; };
    container.addEventListener('pointerup', panUp, true); container.addEventListener('pointercancel', panUp, true);
    container.addEventListener('pointerdown', e => { if (mode === 'play' || pts.size > 1) return; drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false }; vel = 0; });
    container.addEventListener('pointermove', e => {
      if (!drag || pts.size > 1) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) { drag.moved = true; spin = false; try { container.setPointerCapture(e.pointerId); } catch (x) {} }
      if (!drag.moved) return;
      const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly, now = performance.now(), dt = Math.max(8, now - drag.t);
      yaw += dx * .011; vel = dx * .011 / dt * 16; tilt = Math.max(-.35, Math.min(.35, tilt + dy * .004));
      drag.lx = e.clientX; drag.ly = e.clientY; drag.t = now;
    });
    const up = () => { if (drag && drag.moved) { dragEnd = performance.now(); idleT = performance.now(); } drag = null; };
    container.addEventListener('pointerup', up); container.addEventListener('pointercancel', up);
    new ResizeObserver(resize).observe(container); resize();
    wakeHooks();
    loop();
  }
  // the canvas always fills the screen (no seams); `inset` px at the bottom are covered by the info card,
  // so the camera frames the board inside the free area above it (view offset), easing when it changes
  let inset = 0, insetTo = 0, cw = 1, ch = 1;
  // hshift px: the picture is moved sideways inside the canvas (a shift lens) — Historia keeps its board beside the page this way,
  // so the canvas itself never moves and the room fills the whole screen
  let hshift = 0, hshiftTo = 0;
  // insetT px at the top: a band kept free above the board (the portal's phone-landscape game bar, app.js landSync)
  let insetT = 0, insetTTo = 0;
  let vsh = 0;   // px: the play view's vertical lens shift (centreBoard)
  function frame() {
    const free = Math.max(120, ch - inset - insetT);
    cam.aspect = cw / free;
    if (inset > .5 || insetT > .5 || Math.abs(hshift) > .5 || Math.abs(vsh) > .5) cam.setViewOffset(cw, free, -hshift, -insetT + vsh, cw, ch); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  function setShift(px) { const v = px || 0; if (v === hshiftTo) return; hshiftTo = v; kick(900); }
  // glide: a timed ease-in-out of the camera (and the framing above the info card) instead of the soft exponential follow
  let glide = null;
  const ioC = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function setInset(px, top) { const v = Math.max(0, px || 0), vt = Math.max(0, top || 0); if (v === insetTo && vt === insetTTo) return; insetTo = v; insetTTo = vt; if (glide) glide.i1 = insetTo; kick(300); }   // (the same value again: nothing to draw)
  let sizeLate = false;
  function resize() {
    if (!R) return;
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    // the online dock's FLIP (shared/headerbar.js, html.dock-anim): the canvas is stretched with its box meanwhile (the board in it
    // scales uniformly, so the old picture still fits) — the new drawing buffer is made once, at its end (see loop)
    if (alignFn && dockAnim() && R.domElement.width) { sizeLate = w !== cw || h !== ch; return; }
    sizeLate = false;
    if (w === cw && h === ch && R.domElement.width) { kick(300); return; }   // (the same size again: no new buffer)
    // a pixel budget (2026-11-10, GPU): a large window at 2× is ~8 M pixels a frame — the ratio steps down so the canvas stays near 4.2 M
    { const want = Math.max(1, Math.min(prMax, Math.sqrt(4.2e6 / (w * h)))); if (Math.abs(want - pr) > .04) { pr = want; R.setPixelRatio(pr); } }
    cw = w; ch = h; R.setSize(w, h, false); frame(); kick(300);
    // setSize clears the canvas: draw the new size right away, in this frame (a resize observer runs after the animation frame callbacks)
    if (alignFn && !document.hidden) { cancelAnimationFrame(rafId); rafId = 0; lastT = 0; loop(performance.now()); }
  }
  // camera distance keeps a ~11-unit board in frame for any aspect ratio
  // the board's own size (half of its larger footprint side, world units), measured once per board — the gallery frames it by it
  function boardR() {
    if (!cur) return 6.5; if (cur.userData._r) return cur.userData._r;
    // measured in the board's own frame: the turntable's yaw and the pop-in's scale/turn made a turned board's box wider (2026-11-09:
    // the phone framing came back small after stepping between games)
    const ry = root.rotation.y, cs = cur.scale.clone(), cr = cur.rotation.y, cp = cur.position.y;
    root.rotation.y = 0; cur.scale.setScalar(1); cur.rotation.y = 0; cur.position.y = 0; root.updateMatrixWorld(true);
    // (userData.noFrame: a part that is not the board — the crater's aurora high in the sky — is taken off while the board is
    // measured, so the view does not pull back to fit it in. Its geometry keeps its true box: the 3D view's redraw rectangles
    // (viewPass) need it, or the moving curtains stop where they fall outside the board's rectangle)
    const nf = []; cur.traverse(o => { if (o.userData.noFrame && o.parent) nf.push([o, o.parent]); }); nf.forEach(([o, p]) => p.remove(o));
    let bx, bb; try { bx = new (T().Box3)().setFromObject(cur); bb = boardBox(); } finally { nf.forEach(([o, p]) => p.add(o)); root.rotation.y = ry; cur.scale.copy(cs); cur.rotation.y = cr; cur.position.y = cp; root.updateMatrixWorld(true); }
    try { const sz = bx.getSize(new (T().Vector3)()); if (!isFinite(sz.x) || sz.x <= 0) return 6.5;
      cur.userData._h = Math.max(.3, Math.min(6, sz.y));
      { const z2 = bx.getSize(new (T().Vector3)()); cur.userData._s = Math.max(z2.x, z2.z) / 2; cur.userData._rb = Math.max(2.5, Math.min(9, cur.userData._s * .7 + Math.hypot(z2.x, z2.z) / 2 * .3));
        // (2026-12-09) a round-ish board (はちみつスイーパー's hexagon) sweeps no corners as it turns: its model asks to be framed closer (userData.viewK)
        // (2026-12-09: also フリックリンクス' loose course and ヒット&ブロー's long tray) — phones (no wide margin: wk is 1 there) take half the step, so a turned board stays clear of the edges
        { let vk = (cur.children[0] && cur.children[0].userData.viewK) || 1; if (COARSE) vk = 1 - (1 - vk) / 2; cur.userData._s *= vk; cur.userData._rb *= vk; } }
      return cur.userData._r = Math.max(2.5, Math.min(9, Math.max(sz.x, sz.z) / 2 * .7 + Math.hypot(sz.x, sz.z) / 2 * .3)); } catch (e) { return 6.5; }   // (between half its side and half its diagonal: the slow turntable only swings it a little)
  }
  // the board alone (no komadai, go bowls or pieces set aside) — the phone framing sized by this (2026-11-09); since 2026-11-17 it
  // uses the whole set (board + komadai / bowls) instead, capped at 8.5 (user: the shogi stands were cut off). Meshes are merged
  // (one mesh may hold a board and its bowls), so it works on the drawn footprint: every visible triangle's x–z box is filled into a
  // fine grid (3 cm cells: the komadai stand ~10 cm off the shogi board), and the largest connected patch is the board
  function boardBox() {
    const V = T().Vector3, tris = [], p = [new V(), new V(), new V()];
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    cur.traverse(o => {
      if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position || o.isInstancedMesh) return;
      if (o.material && (o.material.visible === false || o.material.colorWrite === false)) return;
      const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, M = o.matrixWorld;
      for (let i = 0; i + 2 < n; i += 3) {
        let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
        for (let j = 0; j < 3; j++) { const k = I ? I.getX(i + j) : i + j; p[j].fromBufferAttribute(P, k).applyMatrix4(M); a = Math.min(a, p[j].x); b = Math.max(b, p[j].x); c = Math.min(c, p[j].z); d = Math.max(d, p[j].z); }
        tris.push(a, b, c, d); x0 = Math.min(x0, a); x1 = Math.max(x1, b); z0 = Math.min(z0, c); z1 = Math.max(z1, d);
      }
    });
    if (!tris.length) return null;
    const cs = .03, W = Math.ceil((x1 - x0) / cs) + 1, H = Math.ceil((z1 - z0) / cs) + 1; if (W * H > 4e6) return null;
    const G = new Uint8Array(W * H);
    for (let i = 0; i < tris.length; i += 4) {
      const ia = Math.floor((tris[i] - x0) / cs), ib = Math.floor((tris[i + 1] - x0) / cs), ja = Math.floor((tris[i + 2] - z0) / cs), jb = Math.floor((tris[i + 3] - z0) / cs);
      for (let j = ja; j <= jb; j++) G.fill(1, j * W + ia, j * W + ib + 1);
    }
    // the largest 4-connected patch
    const lab = new Int32Array(W * H), st = new Int32Array(W * H); let best = 0, bb = null, id = 0;
    for (let s0 = 0; s0 < W * H; s0++) {
      if (!G[s0] || lab[s0]) continue; id++; let top = 0, cnt = 0, ia = W, ib = 0, ja = H, jb = 0; st[top++] = s0; lab[s0] = id;
      while (top) { const c = st[--top], i = c % W, j = (c - i) / W; cnt++; if (i < ia) ia = i; if (i > ib) ib = i; if (j < ja) ja = j; if (j > jb) jb = j;
        if (i > 0 && G[c - 1] && !lab[c - 1]) { lab[c - 1] = id; st[top++] = c - 1; } if (i < W - 1 && G[c + 1] && !lab[c + 1]) { lab[c + 1] = id; st[top++] = c + 1; }
        if (j > 0 && G[c - W] && !lab[c - W]) { lab[c - W] = id; st[top++] = c - W; } if (j < H - 1 && G[c + W] && !lab[c + W]) { lab[c + W] = id; st[top++] = c + W; } }
      if (cnt > best) { best = cnt; bb = [ia, ib, ja, jb]; }
    }
    const B = new (T().Box3)(); B.min.set(x0 + bb[0] * cs, 0, z0 + bb[2] * cs); B.max.set(x0 + (bb[1] + 1) * cs, 1, z0 + (bb[3] + 1) * cs); return B;
  }
  // play view: the framed rectangle (fit's w × d at its height y), as the tilted camera draws it, is centred between the top and the
  // bottom of the free view with a vertical lens shift (vsh px) — framing the look point alone left boards sitting low (2026-11-09)
  // fit.cy: the height of that rectangle when it is not y (a board framed round a point below its top: the legged goban)
  const ctrV = [];
  function centreBoard(F, k) {
    if (!ctrV.length) for (let i = 0; i < 4; i++) ctrV.push(new (T().Vector3)());
    cam.updateMatrixWorld();
    const yy = fitTo && fitTo.cy != null ? fitTo.cy : F.y;
    let lo = 9, hi = -9; const ox = fitTo && fitTo.ctr ? F.cx || 0 : 0, oz = fitTo && fitTo.ctr ? F.cz || 0 : 0;   // (fit.ctr: a focus point framed like a board — the rules courses' zoom on phones)
    for (let i = 0; i < 4; i++) { const v = ctrV[i].set(ox + (i & 1 ? F.w / 2 : -F.w / 2), yy, oz + (i & 2 ? F.d / 2 : -F.d / 2)).project(cam); if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; }
    const free = Math.max(120, ch - inset - insetT), m = (lo + hi) / 2, band = insetT + free / 2;   // (NDC spans the canvas, ch)
    if (!(hi - lo > .05)) return;
    const want = Math.max(-.3 * free, Math.min(.3 * free, vsh + ch / 2 * (1 - m) - band)) * Math.min(1, k * 1.2);
    if (Math.abs(want - vsh) > .5) { vsh = want; frame(); }
  }
  // the play view's framed board on screen (client px: { left, right, top, bottom }), or null — the AI's bubble keeps clear of it (npc.js)
  function fitRect() {
    try { const F = fitCur || fitTo; if (!F || !cam || !R) return null; if (!ctrV.length) for (let i = 0; i < 4; i++) ctrV.push(new (T().Vector3)()); cam.updateMatrixWorld();
      const r = R.domElement.getBoundingClientRect(), yy = F.cy != null ? F.cy : F.y; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < 4; i++) { const v = ctrV[i].set(i & 1 ? F.w / 2 : -F.w / 2, yy, i & 2 ? F.d / 2 : -F.d / 2).project(cam); const X = r.left + (v.x + 1) / 2 * r.width, Y = r.top + (1 - v.y) / 2 * r.height; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      return { left: x0, right: x1, top: y0, bottom: y1 }; } catch (e) { return null; }
  }
  // the game's model as drawn (board, pieces, stands — its world bounding box projected): the screen rect it really covers,
  // tighter than fitRect's frame (which carries the fit's margin) — the bubble asks whether it fits below it (2026-11-12)
  function modelRect() {
    try { if (!cur || !cam || !R) return null; const TT = T(); cam.updateMatrixWorld(); cur.updateMatrixWorld(true);
      const B = new TT.Box3().setFromObject(cur); if (B.isEmpty()) return null; const r = R.domElement.getBoundingClientRect(), v = new TT.Vector3();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z).project(cam);
        const X = r.left + (v.x + 1) / 2 * r.width, Y = r.top + (1 - v.y) / 2 * r.height; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      return { left: x0, right: x1, top: y0, bottom: y1 }; } catch (e) { return null; }
  }
  function camPose(k) {
    // the free part of the view: the shift lens (Historia's page beside the board) leaves (width − 2·shift) for the board
    const a = (cam.aspect || 1) * (hshift ? Math.max(.3, (cw - 2 * Math.abs(hshift)) / cw) : 1), th = Math.tan(cam.fov * Math.PI / 360);
    // keep the board (~10.5 wide incl. margin, ~9 deep) inside both the width and the height of the view
    const F = fitCur || fitTo, fw = F ? F.w / 2 : 6.0, fd = F ? F.d / 2 : 7.0;   // play view: frame the given board size (half extents + a small margin)
    // the gallery's showcase: the board itself (its turning footprint) takes ~65% of the free area's shorter side
    // the gallery's showcase: the board is the exhibit — its turning footprint fills ~88% of the free area's limiting side
    // (width: the half-diagonal; height: the footprint seen from the camera's low angle plus the pieces' height)
    const mr = museumOn && !k ? boardR() / .9 : 0, mh = mr ? (boardR() * .5 + ((cur && cur.userData._h) || 1) * .7) / .9 : 0;
    // (2026-11-12: every screen, not just phones — a wide, short laptop showed the board small above the info card)
    // phones (a narrow view): the showcase frames the board by its own size, so it reads ~1.45× larger than the fixed ~11-unit frame
    // (a chess board fills ~60% of the width); never further than that frame (big boards such as the legged goban stay as they were)
    const pr = !k && !mr && cw ? Math.min(8.5, Math.max((boardR(), (cur && cur.userData._rb) || 6.5) * .92, ((cur && cur.userData._s) || 0) * 1.06)) : 0;   // (a long board such as Ur's: its long side kept clear of the edges)
    // (2026-11-13) a mouse screen whose free area is tall for its width (a squarish or portrait window: the view above the card is
    // nearly as tall as wide): the board, framed by the height alone, filled the width edge to edge — there it keeps to ~60% of the
    // width (×1.67). A wide window (the height is the limit, ~45% of the width) and phones / tablets are as they were.
    const wk = pr && !COARSE ? 1.67 : 1;
    const needW = (k ? fw : mr || pr * wk || 6.5) / (th * a), needH = (k ? fd : mh || (pr ? 6.8 * pr / 6.5 : 6.8)) / th;
    const dist = Math.max(needW, needH) * (k ? 1 : mr ? 1 : 1.08) * (1 + ((mr ? 1 : zoom) - 1) * (1 - k)) * (1 + (pzoom - 1) * k) * (orthoWant ? 1 + .14 * k : 1);   // ortho plan: the whole depth shows unforeshortened, so a little more room   // zoom applies to the showcase view only
    const pitch = .52 + k * ((orthoWant ? 1.5703 : F && F.pitch ? F.pitch : 1.34) - .52);   // ortho (Historia's diagram view): straight down   // play: nearly top-down (fit can ask for straight down)                       // view: low 3/4 so the room shows · play: nearly top-down
    return [0, dist * Math.sin(pitch), dist * Math.cos(pitch)];
  }
  // fit(o): play view frames a board of o.w × o.d world units whose top is at o.y (null = default); cleared by show()
  //   o.up: shift the board up the screen by that many world units (a bottom HUD); o.roll: the camera is rolled 90° (screen up = world −x; roll: -1 the other way, screen up = world +x): o.w then runs along the screen height, o.d along its width
  //   o.cx, o.cz: the point of the board (world units, board space) to frame instead of its middle (a game's focus on the player to move);
  //   o.ek: the easing rate (default .06; a quick move in on a chosen piece ~.2)
  //   o.ease: move there smoothly (pan and zoom on the camera's own pace) instead of a cut — Ludo's focus on the seat to move (phones)
  let fitTo = null, fitCur = null, fitRelease = false;
  const FIT_K = ['w', 'd', 'y', 'cx', 'cz', 'pitch', 'fov'];   // (fov: a game's own lens in the play view — golf's stronger perspective, 2026-12-04; default 32)
  function fitStep(ez) {   // fitCur: the framing as drawn; it eases toward fitTo when fitTo.ease, else it is fitTo
    if (!fitTo) { fitCur = null; return false; }
    const tv = k => k === 'pitch' ? (fitTo.pitch || 1.34) : k === 'fov' ? (fitTo.fov || 32) : (fitTo[k] || 0);
    if (!fitCur || !fitTo.ease) { fitCur = {}; FIT_K.forEach(k => { fitCur[k] = tv(k); }); return false; }
    let mv = false;
    FIT_K.forEach(k => { const t = tv(k), d = t - fitCur[k]; if (Math.abs(d) > 1e-4) { fitCur[k] += d * ez(fitTo.ek || .06); mv = true; } else fitCur[k] = t; });
    return mv;
  }
  // focus(base, box, o): the rules courses on a portrait phone (2026-12-10) — a step about one part of the board frames that part
  //   (box: { x0, x1, z0, z1 } or a list of points [x, z], world units on the board's top), easing there; a wide screen, or no box: the course's own framing (base).
  //   o.pad: the room round each point; o.margin: round the box; o.y: the height of the box when it is not base.y
  //   The frame never goes past base (no empty table round the board) and never closer than o.min (default .5) of base's width.
  const focusPort = () => innerHeight > innerWidth * 1.1 && innerWidth < 760;
  let focusArgs = null, focusSet = null;
  addEventListener('resize', () => { if (focusArgs && fitTo === focusSet) setTimeout(() => { if (focusArgs && fitTo === focusSet) focus(...focusArgs); }, 120); });   // turned sideways (or back): framed again
  function focus(base, box, o) {
    focusArgs = [base, box, o];
    const r = focus0(base, box, o); focusSet = fitTo; return r;
  }
  function focus0(base, box, o) {
    o = o || {}; if (!base) return fit(null);
    if (Array.isArray(box)) box = box.length ? box.reduce((b, p) => { const r = o.pad || 0; b.x0 = Math.min(b.x0, p[0] - r); b.x1 = Math.max(b.x1, p[0] + r); b.z0 = Math.min(b.z0, p[1] - r); b.z1 = Math.max(b.z1, p[1] + r); return b; }, { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }) : null;   // points [x, z] (each with o.pad round it)
    if (!box || !focusPort()) return fit(Object.assign({}, base, { ease: true }));
    const bx = base.cx || 0, bz = base.cz || 0, mg = o.margin == null ? .35 : o.margin, mn = o.min || .5, pitch = base.pitch || 1.34;
    let w = Math.max(base.w * mn, box.x1 - box.x0 + mg * 2), d = Math.max(base.d * mn, box.z1 - box.z0 + mg * 2);
    // the free view's shape: a frame held by the width shows more depth than d (and the other way): the part shown must stay on the board
    const fw = Math.max(1, cw), fh = Math.max(120, ch - insetTo - insetTTo), sp = Math.max(.3, Math.sin(pitch));
    w = Math.max(w, d * sp * fw / fh); d = Math.max(d, w * fh / fw / sp);
    if (w >= base.w * .94 || d >= base.d * .97 && w >= base.w * .8) return fit(Object.assign({}, base, { ease: true }));   // nearly all of it anyway
    w = Math.min(w, base.w); d = Math.min(d, base.d);
    const cl = (v, c, r) => Math.max(c - r, Math.min(c + r, v));
    const cx = cl((box.x0 + box.x1) / 2, bx, (base.w - w) / 2), cz = cl((box.z0 + box.z1) / 2, bz, (base.d - d) / 2);
    fit(Object.assign({}, base, { w, d, cx, cz, ease: true, ek: o.ek || .08, ctr: true }, o.y != null ? { y: o.y, cy: null } : {}));   // o.y: the surface's own height (a board framed round a point below its top: up close, frame its top)
  }
  function fit(o) { fitRelease = false; const v = o || null; if (v === fitTo || (v && fitTo && JSON.stringify(v) === JSON.stringify(fitTo))) return; fitTo = v; kick(300); }
  // show a board. opts.intro = a small "icon" model: it spins up first, then bursts into the board,
  // which lands with squash & stretch. opts.onSwap fires at the burst (for 2D effects).
  const ease = { outBack: k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2), out3: k => 1 - Math.pow(1 - k, 3), in2: k => k * k };
  function dispose(o) { o.traverse(x => { if (x.geometry && !SHARED.has(x.geometry)) x.geometry.dispose(); }); }
  // free the GPU copies of the textures and the materials only the outgoing board used (every device: flicking through
  // every game otherwise piles up 150 MB+ of board textures; the canvases stay cached, so a revisit simply re-uploads them).
  // Shader programs are pinned first (see pinPrograms), so disposing a material never throws a program away → no recompiles.
  const TEXK = ['map', 'bumpMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'alphaMap', 'emissiveMap', 'aoMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'sheenColorMap'];
  const matsOf = (o, set) => { o.traverse(x => { if (!x.material) return; if (Array.isArray(x.material)) x.material.forEach(m => m && set.add(m)); else set.add(x.material); }); return set; };
  function pinPrograms() {   // keep every compiled program alive for the session (a few dozen variants at most)
    const L = R && R.info.programs; if (L) for (const p of L) if (!p.__pin) { p.__pin = true; p.usedTimes++; }
  }
  function freeBoard(old, keep) {
    if (!old) return;
    const gm = matsOf(old, new Set()); if (!gm.size) return;
    const lm = new Set(); keep.forEach(o => o && matsOf(o, lm));
    const gt = new Set(), lt = new Set();
    const tx = (ms, set) => ms.forEach(m => TEXK.forEach(k => { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture) set.add(t); }));
    tx(gm, gt); tx(lm, lt);
    pinPrograms();
    gm.forEach(m => { if (!lm.has(m)) m.dispose(); });
    const gone = new Set();
    gt.forEach(t => { if (!lt.has(t) && t !== (scene && scene.environment)) { t.dispose(); gone.add(t); } });
    // (2026-12-02, memory) phones: the board's pictures leave the texture cache too, so their canvases can be let go — the GPU copy
    // was all that the cache kept them for once the board is gone. Built again later, they come from the baked images (the browser's
    // cache) or are drawn again in the workers. A texture another live board still uses (lt) stays.
    if (COARSE && gone.size) for (const k in texCache) if (gone.has(texCache[k])) delete texCache[k];
  }
  // the last few showcase boards stay built (merged, uploaded): ‹ › back to one, or coming back from a table game, is instant
  const KEEP_N = COARSE ? 1 : 3, kept = [];   // [{ id, c, st }]   (phones: one, 2026-12-02 — each kept board holds its meshes and GPU pictures; a board left further back is built again, its pictures still drawn)
  // the settings a showcase board is built from (the goban look, the backgammon checker colours): a kept / prepared board is
  // only reused while they are unchanged (a table game can change them)
  const stamp = () => { try { const ls = localStorage; let ck = ''; try { ck = JSON.stringify(JSON.parse(ls.getItem('aicoding-backgammon-v2') || '{}').settings.ck || ''); } catch (e) {} return (ls.getItem('atlas-go-look') || '') + '|' + (ls.getItem('atlas-gomoku-look') || '') + '|' + ck + '|' + ['atlas-chess-pc', 'atlas-chess-pc-bd', 'atlas-chess-look', 'atlas-chess-pc3', 'atlas-reversi-look', 'atlas-reversi-pc3', 'atlas-go-pc3', 'atlas-hex-board', 'atlas-hex-pc3', 'atlas-connect4-look', 'atlas-connect4-pc3', 'atlas-mancala-look', 'atlas-mancala-pc3', 'atlas-morris-look', 'atlas-morris-pc3', 'atlas-dots-look', 'atlas-dots-pc3', 'atlas-gomoku-pc3', 'atlas-bg-look', 'atlas-agon-look', 'atlas-agon-look3', 'atlas-agon-pc3', 'atlas-konane-look', 'atlas-amazons-look', 'atlas-amazons-pc3', 'atlas-carrom-look', 'atlas-crokinole-look', 'atlas-botao-look', 'atlas-ludo-look', 'atlas-hockey-look', 'atlas-shogi-look', 'atlas-shogi-pc3', 'atlas-checkers-look', 'atlas-checkers-pc3', 'atlas-xiangqi-board3', 'atlas-xiangqi-pc3', 'atlas-latrunculi-look', 'atlas-latrunculi-pc3', 'atlas-foxgeese-look', 'atlas-foxgeese-pc3'].map(k => ls.getItem(k) || '').join(',') + '|' + (() => { try { return (JSON.parse(ls.getItem('aicoding-senet') || '{}').settings || {}).design || ''; } catch (e) { return ''; } })() + '|' + (() => { try { const o = JSON.parse(ls.getItem('aicoding-peg') || '{}').settings || {}; return (o.bd || '') + ',' + (o.pg || ''); } catch (e) { return ''; } })() + '|' + (() => { try { const o = JSON.parse(ls.getItem('aicoding-patolli') || '{}').settings || {}; return (o.design || '') + ',' + (o.pieces || ''); } catch (e) { return ''; } })() + '|' + lookStamp(); } catch (e) { return ''; } };
  // every game's chosen 3D board and piece set (Table3D.BOARDS / PIECES): a game added later is covered without listing its key above
  // (2026-11-17: ヒット＆ブロー's new boards could not be chosen — the showcase kept coming back in the look it was built with)
  const lookStamp = () => { const X = window.Table3D || {}, o = []; [X.BOARDS, X.PIECES].forEach(M => M && Object.keys(M).sort().forEach(id => { try { o.push(id + '=' + M[id].get()); } catch (e) {} })); return o.join(','); };   // (latrunculi / foxgeese / patolli, 2026-11-16: their 盤・駒 too — without them a board kept from before came back in its old look)   // (peg: the 2D page's board / marble designs, 2026-11-11)
  function keepBoard(id, c, next) {
    kept.push({ id, c, st: c.userData.st ?? stamp() });   // (the settings it was built with: a board changed just now is not kept as the new look)
    while (kept.length > KEEP_N) { const k = kept.shift(); dispose(k.c); freeBoard(k.c, [scene, next, ...kept.map(e => e.c)]); }
  }
  function takeKept(id) {
    const i = kept.findIndex(e => e.id === id); if (i < 0) return null;
    const k = kept.splice(i, 1)[0];
    if (k.st !== stamp()) { dispose(k.c); freeBoard(k.c, [scene, cur, ...kept.map(e => e.c)]); return null; }   // its look changed meanwhile: build afresh
    return k.c.children[0] || null;
  }
  // build (and compile shaders for) a board ahead of time, e.g. on pointerdown, so the transition doesn't hitch
  const prepared = {};
  let roomWarm = false;
  function prepare(id, extra) {
    if (!R || prepared[id] || !MODELS[id]) return;
    if (kept.some(e => e.id === id)) return;
    const g = MODELS[id](), tmp = new (T().Scene)(); tmp.add(g); if (extra) tmp.add(extra);
    g.userData.merged = true; try { mergeStatic(g); } catch (e) {}   // merged here (idle time), not at the swap
    // (2026-12-09 ユーザー「スマホだと盤が出るまでに時間がかかる」) compiled for the room's own lights (targetScene): with the bare
    // scene's (none) these were other programs — never used, and the board's real ones were compiled again at its first frame.
    // The room's own programs are asked for here too, the first time: the GPU process compiles them while the pictures are still
    // being drawn (the first frame then only waits for what is left)
    if (!roomWarm) { roomWarm = true; try { R.compile(scene, cam); } catch (e) {} }
    try { R.compile(tmp, cam, scene); } catch (e) {}
    tmp.remove(g); if (extra) tmp.remove(extra);
    prepared[id] = { g, extra, st: stamp(), fn: MODELS[id] };
  }
  // (fn: a board built by the builder of the time — atlas/lazy.js replaces a game's builder with its full model when the game is opened)
  // the neighbours ‹ › built ahead in idle time (app.js prefetch, 2026-11-13): in stages so no frame of the turntable is held long —
  // the model, then its merge, then its shaders (compileAsync where the browser compiles in parallel), then its pictures uploaded one per idle slot
  let pfQuiet = 0;   // (its textures being made: no frame is asked for — nothing on screen changes)
  const idleRun = fn => { pfQuiet++; try { fn(); } catch (e) {} pfQuiet--; };
  const idleDo = fn => new Promise(res => (window.requestIdleCallback ? requestIdleCallback(() => { idleRun(fn); res(); }, { timeout: 1500 }) : setTimeout(() => { idleRun(fn); res(); }, 60)));
  async function prefetch(id, still, wrap) {
    if (!R || prepared[id] || !MODELS[id] || kept.some(e => e.id === id) || (cur && cur.userData.showId === id)) return;
    let g = null; const fn = MODELS[id];
    await idleDo(() => { if (still()) g = wrap ? wrap(fn) : fn(); }); if (!g) return;
    await idleDo(() => { if (still()) { g.userData.merged = true; mergeStatic(g); } });
    if (!still() || prepared[id] || MODELS[id] !== fn) return;
    const tmp = new (T().Scene)(); tmp.add(g);
    try { if (R.compileAsync) await R.compileAsync(tmp, cam, scene); else await idleDo(() => R.compile(tmp, cam, scene)); } catch (e) {}   // (for the room's lights: see prepare)
    tmp.remove(g);
    if (prepared[id] || MODELS[id] !== fn) return;
    prepared[id] = { g, st: stamp(), fn };
  }
  async function preUpload(id, still) {   // (after its textures are drawn: the first frame of the board has no big uploads left)
    const p = prepared[id]; if (!p || !R.initTexture) return;
    const ts = new Set(); p.g.traverse(o => { const ms = o.material ? [].concat(o.material) : []; ms.forEach(m => TEXK.forEach(k => { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture && t.image) ts.add(t); })); });
    for (const t of ts) { if (!still() || prepared[id] !== p) return; await idleDo(() => R.initTexture(t)); }
  }
  // prepared boards that are no longer neighbours are freed (only the two around the board on show stay built)
  function unprepare(keepIds) {
    Object.keys(prepared).forEach(id => { if (keepIds.includes(id)) return; const p = prepared[id]; delete prepared[id]; const c = p.g; dispose(c); freeBoard(c, [scene, cur, ...kept.map(e => e.c), ...Object.values(prepared).map(q => q.g)]); });
  }
  function take(id) { const p = prepared[id]; delete prepared[id]; return p && p.st === stamp() && p.fn === MODELS[id] ? p : null; }
  /* a board's surfaces cast their shadow from both faces (2026-12-09 ユーザー：影がちゃんと落ちてない). three.js draws a one-sided
     material's back faces into the shadow map, so a board made of top faces only (a printed cloth, hex tiles open underneath, a
     plane of ice) let the sunlight straight through: under 2D準拠's floating board only the pieces' and trees' shadows reached the
     floor, apart from the board and its outline. Both faces → the board throws its whole shadow and the pieces shade the board.
     (A material that chose its own shadowSide keeps it.) */
  function solidShadow(g) {
    if (!g || g.userData.solidShadow) return; g.userData.solidShadow = true;
    const DS = T().DoubleSide;
    g.traverse(o => { if (!o.isMesh || !o.castShadow) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && (m.shadowSide === null || m.shadowSide === undefined)) m.shadowSide = DS; });
  }
  function show(id, model, opts = {}) {
    if (!R) return null;
    // (soft = back from a game: the play framing stays until the camera's glide has left it — clearing it here made the camera
    // jump to an un-framed play pose first and then glide down: the 'bounce', 2026-11-09)
    mode = 'view'; camTo = 0; spin = true; yaw = 0; vel = 0; tilt = 0; idleT = performance.now(); zoomTo = 1; pzoomTo = 1;
    if (opts.soft && fitTo) fitRelease = true; else fitTo = null; kick(400);
    const old = cur;
    const back = !model && takeKept(id);
    if (old) root.remove(old);
    const pre = !model && !back && take(id);
    const g = model || back || (pre && pre.g) || (MODELS[id] ? MODELS[id]() : null);
    // a board taken back from the cache wears the look chosen now (chess: the lacquer's top is one material shared by every board, so the
    // board built for another look had left its own top on it — 赤い盤 → もう片方 kept showing the red top)
    { const BD = window.Table3D && Table3D.BOARDS, gg = back || (pre && pre.g); if (gg && gg.userData && gg.userData.setSet && BD && BD[id]) { try { gg.userData.setSet(BD[id].get()); } catch (e) {} } }   // (a board built ahead of time — warm() — wears the chosen look too: peg 2026-11-11)
    if (old) {
      if (old.userData.showId && old.children[0] !== g) keepBoard(old.userData.showId, old, g);   // a showcase board: kept for a while
      else if (old.children[0] !== g) { dispose(old); freeBoard(old, [scene, g, ...kept.map(e => e.c)]); }   // a game's live board: freed at once (the room, the incoming board and the kept ones keep theirs)
    }
    if (opts.introFromCache) opts.intro = (pre && pre.extra) || (window.Icons3D && Icons3D.ICONS[id] ? Icons3D.ICONS[id]() : null);
    cur = null; if (!g) return null;
    try { solo(!!(MODELS[id] && MODELS[id].solo), MODELS[id] && MODELS[id].soloBg); } catch (e) {}
    solidShadow(g);
    if (!model && !g.userData.merged) { g.userData.merged = true; try { mergeStatic(g); } catch (e) {} }   // the showcase boards are static: fewer draw calls (stones, pieces, bowls…)
    const c = new (T().Group)(); c.add(g); cur = c; if (!model) c.userData.showId = id; c.userData.st = stamp(); c.userData.gameId = id;
    if (tblInfo && tblInfo.onShow) try { tblInfo.onShow(id); } catch (e) {}
    const land = () => {        // board drops in and lands with squash & stretch
      root.add(c);
      const t0 = performance.now();
      (function anim(now) {
        const t = now - t0; let y = 0, sy = 1, sxz = 1;
        if (t < 150) { const k = ease.in2(t / 150); y = 3.2 * (1 - k); sy = 1.12; sxz = .9; }
        else if (t < 250) { const k = (t - 150) / 100; sy = 1.12 - .44 * Math.sin(k * Math.PI / 2); sxz = .9 + .26 * Math.sin(k * Math.PI / 2); }
        else if (t < 430) { const k = ease.out3((t - 250) / 180); sy = .68 + .4 * k; sxz = 1.16 - .2 * k; }
        else if (t < 560) { const k = ease.out3((t - 430) / 130); sy = 1.08 - .08 * k; sxz = .96 + .04 * k; }
        c.position.y = y; c.scale.set(sxz, sy, sxz); kick(120);
        if (t < 560 && cur === c) requestAnimationFrame(anim); else c.scale.set(1, 1, 1);
      })(t0);
    };
    if (opts.soft) {            // back from a game on the table: the showcase board settles in without a bounce — a short ease-out
      root.add(c); const t0 = performance.now();   // (from a hair above, with the camera's glide) (2026-11-09: the drop's squash read as a bounce)
      (function anim(now) { const k = Math.min(1, (now - t0) / 340), e = ease.out3(k); c.position.y = (1 - e) * .35; kick(120);
        if (k < 1 && cur === c) requestAnimationFrame(anim); else c.position.y = 0; })(t0);
      dirty = shadowDirty = true; return g;
    }
    if (opts.magic) {           // materialise: grows out of the smoke with a little twist and overshoot
      root.add(c); c.visible = false; c.scale.setScalar(.02);
      const go = () => { if (cur !== c || c.visible) return; c.visible = true; const t0 = performance.now();
      (function anim(now) {
        const k = Math.min(1, (now - t0) / 480), e = k === 1 ? 1 : 1 - Math.pow(2, -8 * k) * Math.cos(k * 9.5);
        c.scale.setScalar(Math.max(.02, e)); c.rotation.y = (1 - ease.out3(k)) * -.9; c.position.y = (1 - ease.out3(k)) * 1.2; kick(120);
        if (k < 1 && cur === c) requestAnimationFrame(anim); else { c.scale.set(1, 1, 1); c.rotation.y = 0; c.position.y = 0; }
      })(t0); };
      if (opts.hold) { revealFn = go; setTimeout(go, 1500); } else go();   // hold: wait for reveal() (the moment the icon vanishes)
      return g;
    }
    if (opts.still) { root.add(c); dirty = shadowDirty = true; fitShadow(); return g; }   // no entrance animation (skin pages: the board is simply there)
    if (!opts.intro) { land(); return g; }
    // intro: the icon spins one turn while it grows and rises, then pops
    const ic = new (T().Group)(); ic.add(opts.intro); root.add(ic); spin = false; yaw = 0;
    const t0 = performance.now(), S0 = opts.introScale || 1.7, D = 380;
    (function anim(now) {
      const k = Math.min(1, (now - t0) / D);
      const s = S0 * (.55 + .45 * ease.outBack(k));
      ic.scale.setScalar(s); ic.position.y = Math.sin(k * Math.PI) * 1.4;
      ic.rotation.y = Math.PI / 4 - (1 - ease.out3(k)) * Math.PI * 2; kick(120);
      if (k < 1 && cur === c) return requestAnimationFrame(anim);
      root.remove(ic); dispose(ic);
      if (cur !== c) return;
      if (opts.onSwap) opts.onSwap();
      land(); spin = true;
    })(t0);
    return g;
  }
  let revealFn = null;
  function reveal() { const f = revealFn; revealFn = null; if (f) f(); kick(300); }
  let lampShade = null;
  // play(on, {ortho:true}) (Historia's 「盤」 chapter): the top view becomes a true orthographic plan — no perspective, nothing leans.
  // The projection blends from perspective to ortho with the camera move (and back on the way down), see orthoBlend
  let orthoWant = false, orthoW = 0, camLook = 0;
  function play(on, o) {   // (the ceiling lamp's shade hides while the camera looks down at a game: see loop)
    if (on) orthoWant = !!(o && o.ortho);
    if (o && o.glide) glide = { t: 0, dur: o.glide, k0: camK, i0: inset, i1: insetTo, v0: vsh, t0: insetT };   // (t0: the top band glides on the same curve — it used to snap away first)
    mode = on ? 'play' : 'view'; camTo = on ? 1 : 0; spin = !on; idleT = 0; drag = null; vel = 0; tilt = 0; panX = panZ = 0; kick(400); }
  const wasDrag = () => performance.now() - dragEnd < 250;
  // pointer → point on the horizontal plane at height y, in the current model's local space
  function pick(ev, y) {
    if (!cur) return null;
    const r = el.getBoundingClientRect();
    const v = new (T().Vector2)(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    const rc = new (T().Raycaster)(); rc.setFromCamera(v, cam);
    const p = new (T().Vector3)();
    if (!rc.ray.intersectPlane(new (T().Plane)(new (T().Vector3)(0, 1, 0), -(y || 0)), p)) return null;
    cur.worldToLocal(p); return { x: p.x, z: p.z };
  }
  // frame cap: at most 60 fps (120 Hz phones/monitors would otherwise render twice as often for nothing)
  const FRAME_MS = 1000 / 60; let lastT = 0;
  // pause completely while the tab is hidden or the window isn't focused
  let rafId = 0, blurred = false;
  // the gallery's shaders are compiled ahead, off screen, once it is up — the first camera move then never stalls on compiles
  let museumWarm = false;
  function warmMuseum() { if (museumWarm || !R || !scene || !cam) return; museumWarm = true; try { R.compile(scene, cam); } catch (e) {} }
  // quiet(true) (Historia on phones while a page is read): the turntable holds still and a frame is drawn only when something
  // actually moved (the camera, the framing, a kick) — the showcase otherwise redraws the whole gallery every frame
  let quietOn = false, quietKey = '';
  function quiet(on) { quietOn = !!on; quietKey = ''; kick(300); }
  /* (2026-12-08, the loading bar — atlas/progress.js) a game that builds its next scene in steps (フリックリンクス' courses: the hole, its
     land, then this): hold(true) keeps the picture on screen as it is — no frame drawn, so no half-built scene shows and no shader is
     compiled in the middle — and warm(cb) → Promise compiles the scene's shaders (in parallel where the browser can) and uploads its
     pictures a few at a time, cb(f) telling how far it has got (0…1); hold(false) then draws the finished scene at once. */
  let holdOn = false;
  function hold(on) { holdOn = !!on; if (!holdOn) kick(400); }
  async function warm(cb) {
    const say = f => { try { if (cb) cb(f); } catch (e) {} };
    if (!R || !scene || !cam) return say(1);
    try { if (R.compileAsync) await R.compileAsync(scene, cam); else R.compile(scene, cam); } catch (e) {}
    say(.55);
    if (!R.initTexture) return say(1);
    const ts = new Set(); scene.traverse(o => { const ms = o.material ? [].concat(o.material) : []; ms.forEach(m => TEXK.forEach(k => { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture && t.image) ts.add(t); })); });
    const P = R.properties, todo = [...ts].filter(t => { try { const q = P && P.get(t); return !q || !q.__webglInit || q.__version !== t.version; } catch (e) { return true; } });
    let i = 0, t0 = performance.now();
    for (const t of todo) {
      try { R.initTexture(t); } catch (e) {}
      i++; if (performance.now() - t0 > 24) { say(.55 + .45 * i / todo.length); await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); }
    }
    say(1);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(rafId); rafId = 0; } else kick(300); });
  // window not focused (another window or the browser's side panel in front): no continuous rendering, but the picture stays —
  // anything that would change it (a resize: the side panel narrows the window, a move, the camera following the board) still
  // draws, in a short burst of frames that then stops again (the canvas is cleared by a resize, so it must be drawn once more)
  let blurBurst = 0;
  // live (2026-11-17 ユーザー：マルチプレイの時はフォーカスを外していてもプレイが続くように、終了したら元に戻す): an online game in progress
  // keeps drawing every frame while the window is behind another one — the opponent's shots, the clocks. Off again when it ends.
  let live = false;
  addEventListener('blur', () => { if (live) return; blurred = true; blurBurst = performance.now() + 400; wake(); }); addEventListener('focus', () => { blurred = false; kick(300); });
  function setLive(on) { live = !!on; document.documentElement.classList.toggle('t3-live', live); if (document.body) document.body.classList.toggle('in-online', live);   // (body.in-online: the shared focus gate (shared/focusgate.js) never freezes time / frames while it is on — the same rule as the full games' online play)
    if (live) { blurred = false; kick(300); } else if (!document.hasFocus()) { blurred = true; blurBurst = performance.now() + 400; wake(); }
    try { dispatchEvent(new Event('t3live')); } catch (e) {} }
  // on-demand rendering (shared rule for every 3D skin): a frame is drawn only while something moves —
  // a kick(ms) from an animation, a changed board rect / canvas size, or dirty; otherwise the GPU stays idle
  let lastKey = null, kickUntil = 0, dirty = true, lastDraw = 0;
  // decorations (a place's living things, a game's neon flow / aim pulse) rest a while after the last input: nothing moves on the
  // table then and no frame is drawn (battery / GPU, 2026-11-10). Any pointer / key / wheel input brings them back.
  const DECO_MS = 5000; let lastInput = performance.now();
  const decoOn = () => performance.now() - lastInput < DECO_MS;
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { const was = decoOn(); lastInput = performance.now(); if (!was) { try { kick(200); } catch (e) {} } }, { passive: true, capture: true }));
  addEventListener('resize', () => kick(300));
  const ALIGN_FOV = 40, ALIGN_SHIFT = .9;
  const dockAnim = () => document.documentElement.classList.contains('dock-anim');
  // the FLIP's end (shared/headerbar.js 'dockrelayout' with detail.final, in the task that takes the transform off): the new buffer
  // and the new picture right away, so the same frame shows the board crisp at its place — no snap afterwards
  addEventListener('dockrelayout', e => {
    if (!e.detail || !e.detail.final) return;
    queueMicrotask(() => {   // (after the skins' own listeners have placed the canvas box for the final layout; still before the paint)
      if (!R || !alignFn || dockAnim() || document.hidden) return;
      if (el.clientWidth !== cw || el.clientHeight !== ch || sizeLate) { sizeLate = false; resize(); return; }
      kick(300); cancelAnimationFrame(rafId); rafId = 0; lastT = 0; loop(performance.now());
    });
  });
  function kick(ms = 700) { kickUntil = Math.max(kickUntil, performance.now() + ms); dirty = true; shadowDirty = true; if (blurred) blurBurst = Math.max(blurBurst, performance.now() + Math.min(ms, 700) + 150); wake(); }
  // the loop runs only while something needs frames and stops by itself afterwards (0 callbacks while idle — battery):
  // wake() restarts it at once; poke(ms) asks it only to look whether the DOM board / the canvas moved or appeared
  // (a frame is drawn only if it did) — for layout changes nobody announces (a class, a transition, a scroll, a late font)
  let checkUntil = 0, wasHidden = false;
  let parked = true;   // the loop has stopped: its first frame again starts the clock afresh (no jump for the time it slept)
  // draw now, in the caller's own frame (an action game: its state has just been stepped — the loop's own callback of this frame may
  // have drawn the state before it, a frame late; and not held to the 60 fps cap: a 120 Hz screen gets 120) (2026-11-12, table hockey)
  // one more frame without re-rendering the shadows (a board's own little motion — icereversi's flowing water — kicks this ~30 times a second)
  function redraw() { dirty = true; wake(); }
  function drawNow() { if (!R || document.hidden) return; cancelAnimationFrame(rafId); rafId = 0; lastT = 0; dirty = true; loop(performance.now()); }
  function wake() { if (!rafId && R && !document.hidden && (!blurred || performance.now() < blurBurst)) rafId = requestAnimationFrame(loop); }
  // (quiet — Historia's page over the room on phones — : the page's own class changes, animations and scrolling are not looked at;
  // Historia announces every change of the stage itself — setInset / play / museum kick)
  function poke(ms = 250) { if (quietOn) return; checkUntil = Math.max(checkUntil, performance.now() + ms); if (blurred) blurBurst = Math.max(blurBurst, performance.now() + Math.min(ms, 700) + 150); wake(); }
  let hooked = false;
  function wakeHooks() {
    if (hooked) return; hooked = true;
    try {   // a texture uploaded again (a texgen picture done, a loaded image, a redrawn canvas): a frame for it
      const TP = T().Texture.prototype, d = Object.getOwnPropertyDescriptor(TP, 'needsUpdate');
      if (d && d.set) Object.defineProperty(TP, 'needsUpdate', { configurable: true, get: d.get, set(v) { d.set.call(this, v); if (v === true && R && !pfQuiet) kick(150); } });   // (not for a board being built ahead off screen: prefetch)
    } catch (e) {}
    // (#skfx — a portal skin's moving scene behind the page — never moves anything the canvas covers: its animations starting (a shooting
    // star after its delay) or its pieces being built no longer wake the loop for 0.6 s of frames each (2026-11-24, measured))
    const fxIn = n => { for (; n && n.nodeType === 1; n = n.parentNode) if (n.id === 'skfx') return true; return false; };
    const de = document.documentElement, pk = () => poke(), pkLong = e => { if (!(e && fxIn(e.target))) poke(600); };
    // (an attribute written with its old value — a clock re-setting its class — or a text change is no layout change: ignored)
    // (the 3D room — portal, Historia — only needs to see its canvas appear: a style written by a page's own JS animation, e.g. the
    // portal's floating pieces 30×/s, is not looked at there)
    const real = m => fxIn(m.target) ? false : m.type === 'attributes' ? m.oldValue !== m.target.getAttribute(m.attributeName) && (alignFn || m.attributeName !== 'style') : [...m.addedNodes, ...m.removedNodes].some(n => n.nodeType === 1);
    try { new MutationObserver(ms => { if (ms.some(real)) pk(); })
      .observe(de, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'style', 'hidden', 'open'] }); } catch (e) {}
    ['transitionrun', 'transitionend', 'transitioncancel', 'animationstart', 'animationend'].forEach(t => document.addEventListener(t, pkLong, true));
    ['scroll', 'load'].forEach(t => document.addEventListener(t, pk, { capture: true, passive: true }));
    // input: the skin pages kick for what they change themselves (a look is enough); the 3D room (portal, Historia, a game or the rules
    // on the table) draws a moment after it too — a safety net for a handler that changes the scene without a kick
    const inp = e => { if (quietOn && !(el && el.parentNode && e && el.parentNode.contains(e.target))) return;   // (quiet: a tap or a scroll on Historia's page is no reason to redraw the room)
      if (alignFn) poke(); else if (R && el && el.offsetParent) kick(400); else poke(); };
    ['pointerdown', 'pointerup', 'keydown', 'wheel'].forEach(t => addEventListener(t, inp, { capture: true, passive: true }));
    if (window.visualViewport) visualViewport.addEventListener('resize', () => kick(300));
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', pk);
  }
  /* ---------- auto-instancing (skin pages) ----------
     The skins keep one Group per piece (they move, lift, flip and fade them one by one). Right before each frame, every visible
     mesh that shares its geometry and material with others is drawn through one InstancedMesh per (geometry, material, mirrored)
     instead: the originals are moved to layer 1 (not seen by the camera nor the shadow pass) and their world matrices copied in.
     A board of 24 checkers + mirror images + contact shadows: ~80 draw calls → ~10. Nothing changes for the skins. */
  let instSig = 0;
  const INST = new Map(), instHidden = [], contactMats = new Map(), _m4 = { a: null, flip: null };
  function contactMatFor(src) {   // contact shadows each own a material (their opacity is animated): those at the same opacity share one
    const k = Math.round(src.opacity * 100); let m = contactMats.get(k);
    if (!m) { m = src.clone(); m.opacity = k / 100; contactMats.set(k, m); }
    return m;
  }
  function instBucket(geo, mat, neg) {
    let byM = INST.get(geo); if (!byM) INST.set(geo, byM = new Map());
    let pair = byM.get(mat); if (!pair) byM.set(mat, pair = [null, null]);
    const i = neg ? 1 : 0; return pair[i] || (pair[i] = { geo, mat, neg, list: [], im: null, cast: false, recv: false, ro: 0 });
  }
  function instCollect(o, ctr) {
    if (!o.visible) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.material && !Array.isArray(o.material) && !o.userData.noInst && !o.userData.merged) {
      const ct = o.userData.contact && o.material.isMeshBasicMaterial;
      const mat = ct ? contactMatFor(o.material) : o.material;
      const b = instBucket(o.geometry, mat, o.matrixWorld.determinant() < 0);
      if (!b.list.length) { b.cast = o.castShadow; b.recv = o.receiveShadow; b.ro = o.renderOrder; }
      if (b.cast === o.castShadow && b.recv === o.receiveShadow && b.ro === o.renderOrder) b.list.push(o);
    }
    const ch = o.children; for (let i = 0; i < ch.length; i++) instCollect(ch[i], ctr);
  }
  function autoInstance(top) {
    for (let i = 0; i < instHidden.length; i++) instHidden[i].layers.set(0);
    instHidden.length = 0;
    if (!top || !top.parent) return;
    const TT = T(); if (rootDirty) { root.updateMatrixWorld(true); rootDirty = false; } else top.updateMatrixWorld(true);   // (the 盤面反転 turn moves root: the copies follow in the same frame)
    if (!_m4.a) { _m4.a = new TT.Matrix4(); _m4.flip = new TT.Matrix4().makeScale(1, -1, 1); }
    instCollect(top); let sig = 0;
    INST.forEach((byM, geo) => byM.forEach((pair, mat) => { for (let j = 0; j < 2; j++) {
      const b = pair[j]; if (!b) continue;
      const n = b.list.length;
      if (n < 2) {   // a single one draws itself; an unused InstancedMesh is dropped
        if (b.im && !n) { scene.remove(b.im); b.im.dispose(); b.im = null; }
        if (b.im) b.im.visible = false;
        if (!n && !b.im) { pair[j] = null; if (!pair[0] && !pair[1]) { byM.delete(mat); if (!byM.size) INST.delete(geo); } }
        b.list.length = 0; continue;
      }
      if (!b.im || b.im.instanceMatrix.count < n) {
        if (b.im) { scene.remove(b.im); b.im.dispose(); }
        let cap = 8; while (cap < n) cap *= 2;
        b.im = new TT.InstancedMesh(geo, mat, cap); b.im.frustumCulled = false; b.im.instanceMatrix.setUsage(TT.DynamicDrawUsage);
        b.im.matrixAutoUpdate = false; if (b.neg) { b.im.matrix.copy(_m4.flip); } b.im.matrixWorld.copy(b.im.matrix); b.im.userData.noInst = true;
        scene.add(b.im);
      }
      const im = b.im; im.visible = true; im.count = n; im.castShadow = b.cast; im.receiveShadow = b.recv; im.renderOrder = b.ro;
      for (let i = 0; i < n; i++) {
        const o = b.list[i];
        if (b.neg) { _m4.a.multiplyMatrices(_m4.flip, o.matrixWorld); im.setMatrixAt(i, _m4.a); } else im.setMatrixAt(i, o.matrixWorld);   // a mirrored one: the InstancedMesh itself is flipped (so the renderer turns the winding), the flip undone per instance
        o.layers.set(1); instHidden.push(o);
      }
      im.instanceMatrix.needsUpdate = true; b.list.length = 0; sig += n * 31 + im.id;
    } }));
    if (sig !== instSig) { instSig = sig; shadowDirty = true; }   // pieces added / removed without a kick: the static shadow map still follows
    if (!INST.size) contactMats.forEach(m => m.dispose()), contactMats.clear();
  }
  // skin pages: fit the key light's shadow camera round the board (the room's ±12 box wasted 3/4 of the map on the empty floor)
  const _box = { b: null, v: null };
  function fitShadow() {
    if (!keyLight || !alignFn || !cur) return;
    const TT = T(); _box.b = _box.b || new TT.Box3(); _box.v = _box.v || new TT.Vector3();
    cur.updateMatrixWorld(true); _box.b.setFromObject(cur); if (_box.b.isEmpty()) return;
    const r = _box.b.getBoundingSphere(new TT.Sphere()), e = r.radius + r.center.length() + .6;   // light looks at the origin: centre offset + a little slack for lifted pieces
    const c = keyLight.shadow.camera; if (Math.abs(c.right - e) < .05) return;
    Object.assign(c, { left: -e, right: e, top: e, bottom: -e }); c.updateProjectionMatrix(); shadowDirty = true;
  }
  // adaptive resolution: while something animates, watch the frame interval; if a phone can't keep up (median > 34 ms),
  // drop to 1× pixels at once and remember 'lite' for the next visit (half-size textures, small shadows)
  // (only after the first 4 s — textures and shaders are still being built then — and only when two windows in a row are slow;
  //  the step down is to 1.25×, never below)
  let pr = 1, prMax = 2, slow = [], slowDone = false, slowHits = 0; const t0Speed = performance.now();
  function watchSpeed(dt) {
    if (slowDone || !COARSE || !R || performance.now() - t0Speed < 4000) return;
    slow.push(dt); if (slow.length < 40) return;
    const med = slow.slice().sort((a, b) => a - b)[20]; slow = [];
    if (med > 40) {
      if (++slowHits < 2) return;
      const lo = Math.min(1.25, window.devicePixelRatio || 1);
      if (pr > lo) { pr = prMax = lo; R.setPixelRatio(lo); frame(); kick(300); }
      try { localStorage.setItem('atlas-lite2', String(Date.now())); } catch (e) {}
      slowDone = true;
    } else { slowHits = 0; if (med < 22) slowDone = true; }   // fast enough: stop measuring
  }
  // one frame; the next one is asked for only while step() says something still needs frames
  function loop(now = performance.now()) {
    rafId = 0;
    if (document.hidden || !R || holdOn) { parked = true; return; }   // (held: the picture of the moment stays while a game builds its next scene in steps)
    if (parked) { parked = false; lastT = 0; }
    const more = step(now);
    try { ktxUpCheck(now, scene, cam, R); } catch (e) {}   // (PC: a -d1 picture seen large → the whole one)
    if (rafId) return;   // (a kick inside the frame — or a resize() drawing at once — has asked for the next one already)
    if (more && !document.hidden) rafId = requestAnimationFrame(loop); else parked = true;
  }
  function step(now) {
    if (!el.offsetParent && !alignFn) { wasHidden = true; return now <= checkUntil; }   // the canvas is hidden: a poke (its class / style changed) looks again
    if (wasHidden) { wasHidden = false; kick(300); }
    if (blurred && now > blurBurst) return false;   // window not focused: only the short bursts above (resumes fully on focus)
    if (now - lastT < FRAME_MS - 2) return true;
    const dt = Math.min(250, now - (lastT || now)); lastT = now;
    let moving = false;   // anything below still easing / turning: more frames
    const ez = r => 1 - Math.pow(1 - r, dt / 16.7);   // per-60fps-frame easing → same speed on slow devices
    if (glide) {
      glide.t += Math.min(dt, 50); const k = Math.min(1, glide.t / glide.dur), e = ioC(k);   // one ease-in-out for everything that moves   // (a frame advances at most 50 ms: smooth steps, and a stall never makes it jump)   // quick out, soft landing; time advances at most 2 frames per frame, so a stall (building the board) never makes it jump
      camK = glide.k0 + (camTo - glide.k0) * e; inset = glide.i0 + (glide.i1 - glide.i0) * e; if (fitRelease && glide.v0 != null) vsh = glide.v0 * (1 - e); if (glide.t0 != null) insetT = glide.t0 + (insetTTo - glide.t0) * e; frame();   // the framing reaches its end on the same curve   // the framing follows smoothly even if the card changes size meanwhile
      if (k >= 1) { camK = camTo; inset = glide.i1; insetT = insetTTo; glide = null; if (fitRelease) { fitRelease = false; vsh = 0; if (camTo === 0) fitTo = null; } frame(); }
      moving = true;
    } else if (Math.abs(camTo - camK) > 5e-4) { camK += (camTo - camK) * ez(.07); moving = true; } else if (camK !== camTo) { camK = camTo; moving = true; }   // (the last 0.05 % is snapped: a second of invisible creeping cost full frames)
    if (Math.abs(zoomTo - zoom) > 1e-5) { zoom += (zoomTo - zoom) * ez(.18); moving = true; } else zoom = zoomTo;
    if (Math.abs(pzoomTo - pzoom) > 1e-5) { pzoom += (pzoomTo - pzoom) * ez(.18); moving = true; } else pzoom = pzoomTo;
    if (fitStep(ez)) moving = true;
    if (glide) {} else if (Math.abs(insetTo - inset) > .5) { inset += (insetTo - inset) * ez(.07); frame(); moving = true; }   // same pace as the camera, frame-rate independent
    else if (inset !== insetTo) { inset = insetTo; frame(); moving = true; }
    if (glide) {} else if (Math.abs(insetTTo - insetT) > .5) { insetT += (insetTTo - insetT) * ez(.12); frame(); moving = true; } else if (insetT !== insetTTo) { insetT = insetTTo; frame(); moving = true; }
    if (Math.abs(hshiftTo - hshift) > .5) { hshift += (hshiftTo - hshift) * ez(.09); frame(); moving = true; } else if (hshift !== hshiftTo) { hshift = hshiftTo; frame(); moving = true; }
    if (lampShade) lampShade.visible = !museumOn && mode !== 'play' && camK < .5;   // the ceiling lamp only shows once the camera is back down in the room
    if (viewOnly.length) { const on = !museumOn && mode !== 'play' && camK < .5; if (viewOnly[0].visible !== on) { viewOnly.forEach(x => { x.visible = on; }); dirty = true; } }   // (a place's lamp over the table: never between the play camera and the board)
    if (!drag) { yaw += vel; vel *= .94; if (Math.abs(vel) < .0004) vel = 0; tilt *= .96; if (Math.abs(tilt) < 1e-5) tilt = 0; } else moving = true;
    if (vel || tilt) moving = true;
    const show = performance.now() - lastInput < 30000;   // (the showcase turns for 30 s after the last input, then rests: no frames — 2026-11-10)
    if (!drag && !vel && mode === 'view' && !quietOn && show && performance.now() - idleT > 2500) yaw += .004;   // gentle turntable when untouched
    if (mode === 'view' && !quietOn && !alignFn && show) moving = true;   // (the showcase turns — or is about to — : it keeps the frames coming, as designed)
    if (mode === 'play' && tYaw !== null) { yaw = tYaw; vel = 0; }   // the 盤面反転 turn (turn()): the angle is given
    else if (mode === 'play') {   // in a game the board stays still, squared to the player
      const home = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2; if (Math.abs(home - yaw) > 1e-5) { yaw += (home - yaw) * .15; moving = true; } else yaw = home; vel = 0;
    }
    root.rotation.y = yaw;
    { // the turn's scale: about the floor (the board and its legs stay standing on the table — its shadow stays put under it),
      // enlarged a hair so the field (lower now, further from the camera) still looks exactly s × its size, like the DOM board on top
      const s = tYaw !== null ? tS : 1, H0 = Math.max(1, cam.position.y - (alignTop || 0)), t = alignTop || 0, k = s === 1 ? 1 : s * (H0 + t) / (H0 + s * t);
      if (root.scale.x !== k) { root.scale.setScalar(k); root.position.y = 0; rootDirty = true; } }
      const ticking = roomTicks.length && !alignFn && !(quietOn && now > kickUntil) && ((mode !== 'play' ? performance.now() - lastInput < 30000 : !BO_OK && decoOn()) || (mode !== 'play' || !BO_OK) && now <= kickUntil);   // (in a game the room holds still: only the board is redrawn — boardPass)
    if (ticking) { const ts = now / 1000; for (const f of roomTicks) f(ts); }
    // the online dock's move / resize (shared/headerbar.js, html.dock-anim): the canvas is scaled and moved with the board by the
    // page's FLIP transform, so the last picture is held as it is — a new drawing at the new size inside the old buffer showed
    // the board at a wrong size until the end; the crisp one is drawn at once when the transform is taken off (dockFinal)
    if (alignFn && dockAnim()) return true;
    if (alignFn && sizeLate) { resize(); return true; }   // (resize() draws the new size itself)
    const more = () => moving || dirty || now <= kickUntil || now <= checkUntil;
    if (alignFn) {   // skin mode: a straight top-down camera so the 3D field lands exactly on a DOM rectangle
      // idle: the loop has stopped; a kick(), a resize or a poke() (the page's layout may have moved the DOM board) runs it again,
      // and while the board's rect keeps changing it is followed for another second
      const r = alignFn(); if (r && r.w > 10) {
        const W = cw, H = ch, half = (alignSize || 8.4) / 2, top = alignTop || .43;
        // match the DOM board's CSS transform: perspective(P px) rotateX(tilt) about its centre = a pinhole camera P px in front
        // of the board centre, the field leaning back by `tilt`; the principal point is moved onto the board centre
        // r.shift (world units, optional): a shift lens — the camera stands that far towards the player but still looks straight down,
        // so the field keeps its exact square on the DOM board while the near side of a thick board (and its legs) comes into view
        const unit = r.h / ((alignSize || 8.4)), P = r.persp || r.h * 3, tl = (r.tilt || 0) * Math.PI / 180, D = P / unit, sh = r.shift || 0;
        cam.fov = 2 * Math.atan(H / 2 / P) * 180 / Math.PI; cam.aspect = W / H; cam.near = .1;
        cam.position.set(0, top + D * Math.cos(tl), D * Math.sin(tl) + sh); cam.up.set(0, Math.sin(tl), -Math.cos(tl)); cam.lookAt(0, top, sh);
        const LK = lastKey || (lastKey = [NaN, 0, 0, 0, 0, 0]), same = Math.abs(LK[0] - r.x) < .05 && Math.abs(LK[1] - r.y) < .05 && Math.abs(LK[2] - r.w) < .05 && Math.abs(LK[3] - r.h) < .05 && LK[4] === W && LK[5] === H;
        // (the online dock's move / resize, shared/headerbar.js html.dock-anim: the page slides the board with a CSS transform —
        // the picture is right as long as the board's place in the canvas is the same: the kicks of the resize are not redrawn)
        if (same && now > kickUntil && !dirty) return more();
        if (!same) checkUntil = Math.max(checkUntil, now + 1000);
        LK[0] = r.x; LK[1] = r.y; LK[2] = r.w; LK[3] = r.h; LK[4] = W; LK[5] = H; if (now > kickUntil) dirty = false;

        cam.setViewOffset(W, H, W / 2 - (r.x + r.w / 2), H / 2 - (r.y + r.h / 2) - sh * unit, W, H); cam.updateProjectionMatrix();
        autoInstance(cur);
        if (!R.shadowMap.autoUpdate) { R.shadowMap.needsUpdate = shadowDirty || now <= kickUntil; shadowDirty = false; }
        R.render(scene, cam); lastDraw = now; dbgTick(now); return more();
      }
    }
    { const F = fitCur || fitTo, fv = 32 + ((F && F.fov ? F.fov : 32) - 32) * camK; if (!orthoWant && Math.abs(cam.fov - fv) > .01) { cam.fov = fv; cam.updateProjectionMatrix(); } }
    const q = camPose(0), r2 = camPose(1), k = camK;
    const py = q[1] + (r2[1] - q[1]) * k, pz = q[2] + (r2[2] - q[2]) * k, d = Math.hypot(py, pz), a = Math.atan2(py, pz) + tilt;
    cam.position.set(0, d * Math.sin(a), d * Math.cos(a));
    // view mode: on phones the board sits above the info card, on wide screens to the right of it
    if (mode === 'view' && !blurred && dt > 0 && dt < 250) watchSpeed(dt);   // the showcase renders every frame: a good place to measure
    { const m0 = cur && cur.children[0], vy = (m0 && m0.userData.viewY) || .4;   // a tall board (legged goban) asks to be framed around its own middle
      const F = fitCur || fitTo, ly = F ? vy + (F.y - vy) * camK : vy, fcx = F && F.cx ? F.cx * camK : 0, fcz = F && F.cz ? F.cz * camK : 0; cam.position.y += ly - .4; const rl = fitTo && fitTo.roll ? camK : 0, rs = fitTo && fitTo.roll === -1 ? -1 : 1; cam.up.set(-rl * rs, 1 - rl, 0);
      const sh = fitTo && fitTo.up ? fitTo.up * camK : 0, ux = rl ? -rs : 0, uz = rl ? 0 : -1;   // fit.up: the board sits this far (world units) above the middle of the view (clear of a HUD at the bottom)
      const pxk = panX * camK, pzk = panZ * camK;
      cam.position.x += fcx - ux * sh + pxk; cam.position.z += fcz - uz * sh + pzk; cam.lookAt(fcx - ux * sh + pxk, ly, fcz - uz * sh + pzk); camLook = ly;
      // play view: centre the board itself (its bounding box as drawn) between the top and the bottom of the free view — with the
      // camera tilted, framing the look point left boards sitting low (2026-11-09). Not with a focus point (cx/cz), fit.up or a roll.
      if (fitRelease || panX || panZ) {} else if (F && k > .01 && !rl && !sh && (!fcx && !fcz || fitTo && fitTo.ctr) && !orthoWant) centreBoard(F, k); else if (vsh) { vsh = 0; frame(); } }   // (fitRelease: the glide back eases vsh to 0 itself)   // fit.roll: the view is turned 90° (a landscape view on a portrait screen held sideways)   // the canvas itself is kept clear of the info card (app.js fitStage)
    // the near plane follows the camera's distance (a far camera — the gallery's showcase — with near .1 had too little depth
    // precision left at the board: inlays and piece faces a few thousandths above a surface flickered as it turned)
    { const nn = Math.min(2, Math.max(.1, d * .05)); if (Math.abs(cam.near - nn) > .01) { cam.near = nn; cam.updateProjectionMatrix(); dirty = true; } }
    orthoBlend(orthoWant ? camK : 0);   // (the projection flattens on the camera's own curve: it lands with it, no late zoom)
    if (museumOn) glare(camK);
    // the room's own life (PC: the characters breathe and blink, the castle flag waves, the TV flickers) keeps the frames coming
    // while one of them is in the picture — e.g. a character at the edge of a game on the table; out of the picture it waits
    if (ticking && !moving && !museumOn && tickSeen() && (mode !== 'play' ? show : decoOn())) moving = true;   // (in a game: only for a while after an input)
    if (quietOn) {
      const e = cam.projectionMatrix.elements, kq = [cam.position.x, cam.position.y, cam.position.z, yaw, e[0], e[5], e[8], e[9], e[11], cw, ch].map(v => v.toFixed(4)).join();
      if (kq === quietKey && now > kickUntil && !dirty) return more();
      quietKey = kq; dirty = false;
    } else if (!moving && !dirty && now > kickUntil) return more();   // nothing changed: no frame (the showcase's turntable counts as moving)
    if (BO_OK && mode === 'play' && !museumOn && !quietOn && cur && !glide && camTo > .999 && !ticking) boardPass(now);
    else if (VP_OK && mode === 'view' && !museumOn && !quietOn && !alignFn && cur && !glide && camTo === 0 && camK < 1e-4 && viewPass(now, ticking)) bo.key = '';
    else { bo.key = ''; vp.key = ''; if (shEvery > 1) { R.shadowMap.autoUpdate = false; shN = (shN + 1) % shEvery; R.shadowMap.needsUpdate = shN === 0; } if (!(fxOn && mode === 'play' && !museumOn && fxPass(now))) R.render(scene, cam); }
    lastDraw = now; dbgTick(now); if (now > kickUntil) dirty = false;
    if (DOF_OK && mode === 'view' && !museumOn && !quietOn) dof();
    return more();
  }
  /* ---------- a light depth of field (PC, the portal's room): what lies beyond the board goes softly out of focus ----------
     No second scene render: the finished frame is copied (copyFramebufferToTexture), blurred at half size in two passes
     (9 taps each) and laid back over the frame with a mask — clear on the board and in front of it, blurring in above the
     board's far edge (farther away in this slanted view) and a little toward the sides. Costs a copy and three cheap
     full-screen passes on the frames that are drawn anyway (the renderer stays on demand). Off on touch / lite devices. */
  /* ---------- board-only frames (in a game on the table, 2026-11-10) ----------
     While the camera and the room stand still, the room is drawn once without the board and kept as a picture (a copy of the
     frame, like dof()); every later frame lays that picture back with one full-screen quad and draws only the board over it
     (camera layer BL: the board's objects and the lights). The shadow map keeps the board's shadow on the table (the room's
     picture is drawn with the last map, which still holds the board) and is updated only while something on the board moves.
     The room's own ticks are off in a game (the room holds still), so the room costs nothing after its one drawing.
     Any change of the view, the room, the light or the size draws everything again and takes a new picture.
     Off with ?nobo (for comparing). */
  let BO_OK = !/[?&]nobo\b/.test(location.search); const BL = 2;
  const bo = { key: '', tex: null, w: 0, h: 0, qs: null, qc: null, lights: [], texs: [], tv: -1 };
  // the room's textures (a picture arriving later — a place's photo, the floor — bumps its version): a change takes the picture again
  const BO_TK = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'aoMap', 'alphaMap', 'bumpMap', 'lightMap', 'envMap'];
  function boTexs() {
    const out = new Set(), walk = o => { if (o === root) return; const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) for (const k of BO_TK) if (m[k]) out.add(m[k]); for (const c of o.children) walk(c); };
    walk(scene); if (scene.background && scene.background.isTexture) out.add(scene.background); if (scene.environment) out.add(scene.environment);
    return [...out];
  }
  const boTv = () => { let v = 0; for (const t of bo.texs) v += t.version; return v; };
  let roomGen = 0;   // bumped wherever the room / its light is rebuilt (the picture is taken again)
  // a board that turns on the table (立体四目並べ: a drag turns the whole cube; its 立体 / 段ごと views move the levels — 2026-12-02 user:
  // 盤を回したあとガクガクして見える): its shadow on the table is in the room's picture, which kept the shadow of the old angle under
  // the turned cube until the picture was taken again — a jump after every turn. Its pose is part of the picture's key: while it
  // turns, every frame is drawn whole (the shadow follows), and the picture is taken again once it holds still.
  const BO_MOVES = { cube4: 1 };
  function boMoveSig() {
    const g = cur && BO_MOVES[cur.userData.gameId] && cur.children[0]; if (!g) return '';
    let s = g.rotation.y * 7.3 + g.position.x + g.position.y * 2.3 + g.position.z * 3.7;
    for (const c of g.children) { s += c.position.x * 1.7 + c.position.y * 2.9 + c.position.z * 4.1 + c.rotation.y * 6.1 + (c.visible ? 0 : 13);
      for (const d of c.children) s += d.position.x * 1.3 + d.position.y * 3.1 + d.position.z * 5.3 + (d.visible ? 0 : 17); }
    return s.toFixed(4);
  }
  /* ---------- the showcase's frames (3D view, 2026-12-09 ユーザー：さらに軽く) ----------
     In the 3D view the board turns slowly on the table while the room stands still, yet every frame drew the whole room again (~90 %
     of a frame). Now the finished frame is kept as a picture once the view holds still, and the next frames lay that picture back
     and draw the scene again only inside a few screen rectangles (scissor): one for the board and one for each of the room's moving
     things (a character breathing, a flag, a TV: the tick objects), each covering the thing itself (its box as it is now, and as it
     was when the picture was taken) and every pixel where its shadow can fall. That shadow area is measured when the picture is
     taken (vpMask): the scene is drawn once more at half size with one plain shader that marks each visible surface lying in a
     thing's shadow column — the thing's box seen along the sunlight (the board's: the circle it sweeps as it turns), from the thing
     down to the shadow camera's far end (past it three.js draws no shadow) — one bit per thing. Surfaces under the table top, a
     deck or a floor are hidden there as in the picture, so a shadow column that runs on below them costs nothing. The board, the
     moving things and anything see-through are left out of that drawing (what lies behind them counts as seen). So outside the
     rectangles the pixels are exactly the ones a full drawing gives (checked by comparing whole frames). Everything else falls
     back to the full drawing (and a new picture): a moved camera or framing, a changed light (a camp fire's flicker), a new texture,
     a moving thing outgrowing the box it had when measured, a thing with no object to bound it, the rectangles covering most of
     the screen. Off with ?novp (for comparing). */
  let VP_OK = !/[?&]novp\b/.test(location.search);
  const vp = { key: '', pend: '', tex: null, w: 0, h: 0, cap: null, texs: [], tv: -1, ls: '', sh: new Map(), box: new Map(), mrt: null, mmat: null, why: '', area: 0 };
  const _vb = { b: null, c: null, v: null, w: null };
  function vpKey() {
    const e = cam.projectionMatrix.elements, b = scene.background;
    return [cam.position.x, cam.position.y, cam.position.z, cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, cam.quaternion.w, e[0], e[5], e[8], e[9], e[10], e[14]].map(v => v.toFixed(5)).join()
      + '|' + cw + 'x' + ch + '|' + pr + '|' + scene.children.length + '|' + R.toneMappingExposure.toFixed(4) + '|' + (b && b.isColor ? b.getHexString() : b ? 'o' : '') + '|' + roomGen + '|' + bright + '|' + (cur ? cur.id : 0);
  }
  function vpLights() { let s = ''; scene.traverse(o => { if (o.isLight) s += o.intensity.toFixed(4) + o.color.getHexString() + (o.visible ? 1 : 0) + o.position.x.toFixed(2) + o.position.y.toFixed(2) + o.position.z.toFixed(2) + ','; }); return s; }
  // a thing's box from its meshes' own boxes (an instanced mesh measured anew: its pieces move); cast: only what casts a shadow
  // (a board's mirror images below its top cast none)
  const _cb = { t: null };
  function vpBox(o, b, cast) {
    const TT = T(), t = _cb.t || (_cb.t = new TT.Box3()); b.makeEmpty();
    o.traverseVisible(m => { if (!(m.isMesh || m.isPoints || m.isLine || m.isSprite) || cast && !m.castShadow) return;
      if (m.isSprite) { t.makeEmpty().expandByPoint(m.getWorldPosition(_vb.w || (_vb.w = new TT.Vector3()))).expandByScalar(Math.max(m.scale.x, m.scale.y) * .75); b.union(t); return; }
      if (m.isInstancedMesh && m.computeBoundingBox) { m.computeBoundingBox(); t.copy(m.boundingBox); }
      else { const g = m.geometry; if (!g || !g.attributes || !g.attributes.position) return; if (!g.boundingBox) g.computeBoundingBox(); t.copy(g.boundingBox); }
      if (m.isPoints && m.material && m.material.size && m.material.sizeAttenuation !== false) t.expandByScalar(m.material.size);   // (a point's square reaches past its centre)
      if (!t.isEmpty()) b.union(t.applyMatrix4(m.matrixWorld)); });
    return b;
  }
  // a world box → a screen rectangle [x0, y0, x1, y1] in CSS px from the top left ([] when it is not in view); a box reaching
  // behind the camera is cut at the near plane (every edge that crosses it)
  const _fr2 = { f: null, m: null, p: null };
  function vpRect(bx) {
    const TT = T(), v = _vb.v || (_vb.v = new TT.Vector3());
    if (!_fr2.f) { _fr2.f = new TT.Frustum(); _fr2.m = new TT.Matrix4(); _fr2.p = Array.from({ length: 8 }, () => new TT.Vector3()); }
    _fr2.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr2.f.setFromProjectionMatrix(_fr2.m); if (!_fr2.f.intersectsBox(bx)) return [];
    const P = _fr2.p, n = cam.near * 1.01;
    for (let i = 0; i < 8; i++) P[i].set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).applyMatrix4(cam.matrixWorldInverse);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const put = q => { v.copy(q).applyMatrix4(cam.projectionMatrix); const sx = (v.x + 1) / 2 * cw, sy = (1 - v.y) / 2 * ch; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); };
    for (let i = 0; i < 8; i++) {
      if (P[i].z <= -n) { put(P[i]); continue; }
      for (let j = 0; j < 8; j++) if (P[j].z < -n) put(v.copy(P[i]).lerp(P[j], (-n - P[i].z) / (P[j].z - P[i].z)));
    }
    if (x0 > x1) return [];
    x0 = Math.max(0, Math.floor(x0) - 6); y0 = Math.max(0, Math.floor(y0) - 6); x1 = Math.min(cw, Math.ceil(x1) + 6); y1 = Math.min(ch, Math.ceil(y1) + 6);
    return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : [];
  }
  const vpUnion = (a, b) => !a.length ? b : !b.length ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  const vpThings = ticking => { const l = [root]; if (ticking) for (const f of roomTicks) { if (!f.obj) return null; l.push(f.obj); } return l; };
  // the shadow areas, once per picture: → Map thing → rectangle ([]: no shadow in view), or null when it cannot be measured
  const VP_MAX = 24;
  function vpMask(things) {
    const TT = T(), out = new Map();
    const sh = keyLight && keyLight.castShadow && keyLight.visible && keyLight.intensity > 0;
    if (!sh) { things.forEach(o => out.set(o, [])); return out; }
    if (things.length > VP_MAX) return null;
    const sc = keyLight.shadow.camera; keyLight.updateMatrixWorld(); keyLight.target.updateMatrixWorld();
    // the shadow camera as the next shadow pass will place it (light → target)
    const lc = new TT.Matrix4().lookAt(keyLight.getWorldPosition(new TT.Vector3()), keyLight.target.getWorldPosition(new TT.Vector3()), new TT.Vector3(0, 1, 0));
    lc.setPosition(keyLight.getWorldPosition(new TT.Vector3())); const lv = lc.clone().invert();
    const boxes = [], cb = new TT.Box3(), v = new TT.Vector3(), cx = new TT.Vector3(); let hullL = [];
    things.forEach((o, i) => {
      o.updateMatrixWorld(); vpBox(o, cb, true); if (cb.isEmpty()) { boxes.push(null); return; }
      // the board turns about its own axis: the circle it sweeps; another thing: its box with room to move
      let pts = [];
      if (o === root) { root.getWorldPosition(cx); const r = vp.sw ? vp.sw[0] : 0;
        const rc = r / Math.cos(Math.PI / 16);   // (a 16-gon round the circle: the circle is inside it)
        for (const yy of vp.sw ? [vp.sw[1], vp.sw[2]] : []) for (let k = 0; k < 16; k++) pts.push(new TT.Vector3(cx.x + rc * Math.cos(k * Math.PI / 8), yy, cx.z + rc * Math.sin(k * Math.PI / 8))); }
      else { const pb = cb.clone().expandByVector(cb.getSize(v).multiplyScalar(.15)).expandByScalar(.05); for (let k = 0; k < 8; k++) pts.push(new TT.Vector3(k & 1 ? pb.max.x : pb.min.x, k & 2 ? pb.max.y : pb.min.y, k & 4 ? pb.max.z : pb.min.z)); }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9;
      pts.forEach(p => { p.applyMatrix4(lv); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z0 = Math.min(z0, -p.z); });
      const m = .25;   // (world units round the column: the soft shadow's blur, the normal bias)
      if (x1 + m < sc.left || x0 - m > sc.right || y1 + m < sc.bottom || y0 - m > sc.top || z0 > sc.far) { boxes.push(null); return; }
      boxes.push([x0 - m, x1 + m, y0 - m, y1 + m, z0 - m]);
      if (o === root) {   // the board's column across the light: the convex hull of its sweep (not its box: a box turned across a slanting light
        // reaches much further on the table), each edge pushed out by m — as lines a·x + b·y + c ≥ 0 inside
        const q = pts.map(p => [p.x, p.y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o2, a, b) => (a[0] - o2[0]) * (b[1] - o2[1]) - (a[1] - o2[1]) * (b[0] - o2[0]);
        const lo = [], hi = []; for (const p of q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (let k = q.length - 1; k >= 0; k--) { const p = q[k]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
        const hull = lo.slice(0, -1).concat(hi.slice(0, -1)); hullL = [];
        for (let k = 0; k < hull.length && k < 32; k++) { const a = hull[k], b = hull[(k + 1) % hull.length], nx = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1;   // (counter-clockwise: the inside is on the left)
          hullL.push([nx / l, ny / l, -(nx * a[0] + ny * a[1]) / l + m]); }
        if (hull.length > 32) hullL = [];
      }
    });
    const n = boxes.length;
    // what already lies in another, still thing's shadow cannot change when the board turns: the depth the shadow pass sees from
    // everything that stands still (the board and the moving things left out), drawn from the light as three.js draws its shadow
    // map — each thing from the side it casts with (a one-sided plane casts nothing there) — and anything not sure to cast as drawn
    // (see-through, cut out, bent by its own shader) left out, so a surface counts as already shaded only when it surely is
    const SZ = 1024;
    if (!vp.srt) { vp.srt = new TT.WebGLRenderTarget(SZ, SZ, { depthBuffer: true, stencilBuffer: false }); vp.srt.texture.generateMipmaps = false; vp.srt.texture.minFilter = vp.srt.texture.magFilter = TT.NearestFilter;
      vp.scam = new TT.OrthographicCamera(-1, 1, 1, -1, .1, 10);
      vp.smat = [0, 1, 2].map(side => new TT.ShaderMaterial({ side,
        vertexShader: 'void main(){ vec4 w = vec4(position, 1.);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n gl_Position = projectionMatrix * viewMatrix * modelMatrix * w; }',
        fragmentShader: '#include <packing>\nvoid main(){ gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }' })); }
    { const C = vp.scam; Object.assign(C, { left: sc.left, right: sc.right, top: sc.top, bottom: sc.bottom, near: sc.near, far: sc.far }); C.updateProjectionMatrix(); lc.decompose(C.position, C.quaternion, C.scale); C.updateMatrixWorld(true); }
    // drawn at half size; every hidden thing (the board, the moving things, see-through or cut-out surfaces) counts as not there
    const w = Math.max(1, Math.ceil(cw / 2)), h = Math.max(1, Math.ceil(ch / 2));
    if (!vp.mrt || vp.mrt.width !== w || vp.mrt.height !== h) { if (vp.mrt) vp.mrt.dispose(); vp.mrt = new TT.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: false }); vp.mrt.texture.generateMipmaps = false; vp.mrt.texture.minFilter = vp.mrt.texture.magFilter = TT.NearestFilter; }
    if (!vp.mmat) vp.mmat = new TT.ShaderMaterial({ uniforms: { sr: { value: new TT.Vector4() }, st: { value: null }, eps: { value: 0 }, srad: { value: 0 }, sb: { value: new TT.Vector4() }, hl: { value: Array.from({ length: 32 }, () => new TT.Vector3()) }, hn: { value: 0 }, lv: { value: new TT.Matrix4() }, bx: { value: Array.from({ length: VP_MAX }, () => new TT.Vector4()) }, bz: { value: new Float32Array(VP_MAX) }, n: { value: 0 }, far: { value: 0 }, lvn: { value: 0 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = vec4(position, 1.);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n w = modelMatrix * w; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: '#include <packing>\nuniform sampler2D st; uniform float eps; uniform float srad; uniform vec4 sr; uniform vec4 sb; uniform vec3 hl[32]; uniform int hn; uniform mat4 lv; uniform vec4 bx[' + VP_MAX + ']; uniform float bz[' + VP_MAX + ']; uniform int n; uniform float far; uniform float lvn; varying vec3 vW;\n' +
        'void main(){ vec4 p = lv * vec4(vW, 1.); float d = -p.z; vec4 c = vec4(0.);\n' +
        ' if (p.x < sb.x || p.x > sb.y || p.y < sb.z || p.y > sb.w) { gl_FragColor = c; return; }\n' +   // (outside the shadow camera: no shadow is drawn there)
        ' vec2 uv = (p.xy - sr.xz) / (sr.yw - sr.xz);\n' +
        ' float dz = (d - lvn) / (far - lvn); bool lit = false; for (int k = 0; k < 9; k++) { vec2 o = vec2(float(k % 3 - 1), float(k / 3 - 1)) * srad; if (unpackRGBAToDepth(texture2D(st, uv + o)) >= dz - eps) { lit = true; break; } }\n' +
        ' if (!lit) { gl_FragColor = c; return; }\n' +   // (every sample round it is behind a still caster: already shaded)
        ' for (int i = 0; i < ' + VP_MAX + '; i++) { if (i >= n) break; vec4 b = bx[i]; if (b.x < b.y && p.x >= b.x && p.x <= b.y && p.y >= b.z && p.y <= b.w && d >= bz[i] && d <= far) {\n' +
        '  if (i == 0) { bool away = false; for (int k = 0; k < 32; k++) { if (k >= hn) break; if (dot(hl[k].xy, p.xy) + hl[k].z < 0.) { away = true; break; } } if (away) continue; }\n' +
        '  int ch = i / 6; float bit = exp2(float(i - ch * 6)) / 255.; if (ch == 0) c.r += bit; else if (ch == 1) c.g += bit; else if (ch == 2) c.b += bit; else c.a += bit; } }\n' +
        ' gl_FragColor = c; }' });   // (front faces only: a surface drawn from both sides there would hide more than the picture does)
    const U = vp.mmat.uniforms; U.hn.value = things[0] === root ? hullL.length : 0; hullL.forEach((l, k) => U.hl.value[k].set(l[0], l[1], l[2])); U.lv.value.copy(lv); U.sb.value.set(sc.left - .3, sc.right + .3, sc.bottom - .3, sc.top + .3); U.sr.value.set(sc.left, sc.right, sc.bottom, sc.top);
    U.st.value = vp.srt.texture; U.lvn.value = sc.near; U.eps.value = .08 / (sc.far - sc.near); U.srad.value = .35 / (sc.right - sc.left);
    U.n.value = n; U.far.value = sc.far;   // (srad: .35 world units round, the soft shadow's blur)
    boxes.forEach((b, i) => { if (b) { U.bx.value[i].set(b[0], b[1], b[2], b[3]); U.bz.value[i] = b[4]; } else U.bx.value[i].set(1, 0, 0, 0); });
    const hid = [], hide = o => { hid.push([o, o.visible]); o.visible = false; };
    things.forEach(hide);
    // (only what is surely drawn as it is in the picture may hide a surface: not what is see-through, cut out, drawn from its back,
    // bent by its own shader or bones — those are left out, so what lies behind them counts as seen)
    const ownCompile = TT.Material.prototype.onBeforeCompile;
    scene.traverseVisible(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; if (!o.isMesh || o.isSkinnedMesh || o.morphTargetInfluences) { hide(o); return; }
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      if (ms.some(m => !m || m.transparent || m.alphaTest > 0 || !m.depthWrite || !m.depthTest || !m.colorWrite || m.visible === false || m.alphaMap || m.opacity < 1 || m.side === TT.BackSide || m.isShaderMaterial || m.onBeforeCompile !== ownCompile || m.displacementMap)) hide(o); });
    const bg = scene.background, ov = scene.overrideMaterial, rt = R.getRenderTarget(), au = R.shadowMap.autoUpdate, nu = R.shadowMap.needsUpdate, cc = R.getClearColor(new TT.Color()), ca = R.getClearAlpha(), tm = R.toneMapping;
    let px = null;
    try {
      scene.background = null; scene.overrideMaterial = vp.mmat; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; R.setClearColor(0x000000, 0); R.toneMapping = TT.NoToneMapping;
      // two passes: every surface that hides lays its depth; then only the surfaces that take shadows are marked where they are seen
      // (a floor that takes none shows no shadow, though it lies in the column)
      { const sides = new Map(); scene.traverseVisible(o2 => { if (!o2.isMesh || !o2.castShadow) return; const m = o2.material; sides.set(o2, m.shadowSide !== null && m.shadowSide !== undefined ? m.shadowSide : m.side === 0 ? 1 : m.side === 1 ? 0 : 2); });
        const all = []; scene.traverseVisible(o2 => { if (o2.isMesh) all.push(o2); });
        R.setRenderTarget(vp.srt); R.setClearColor(0xffffff, 1); R.clear(true, true, true); R.setClearColor(0x000000, 0); const ac0 = R.autoClear; R.autoClear = false;
        for (const side of [0, 1, 2]) { all.forEach(o2 => { o2.visible = sides.get(o2) === side; }); scene.overrideMaterial = vp.smat[side]; R.render(scene, vp.scam); }
        all.forEach(o2 => { o2.visible = true; }); R.autoClear = ac0; scene.overrideMaterial = vp.mmat; }
      R.setRenderTarget(vp.mrt); R.clear(true, true, true);
      vp.mmat.colorWrite = false; vp.mmat.depthWrite = true; R.render(scene, cam);
      const nr = []; scene.traverseVisible(o2 => { if (o2.isMesh && !o2.receiveShadow) nr.push(o2); }); nr.forEach(o2 => { o2.visible = false; });
      vp.mmat.colorWrite = true; vp.mmat.depthWrite = false; const ac = R.autoClear; R.autoClear = false; R.render(scene, cam); R.autoClear = ac;
      nr.forEach(o2 => { o2.visible = true; });
      px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(vp.mrt, 0, 0, w, h, px);
    } finally {
      R.setRenderTarget(rt); scene.background = bg; scene.overrideMaterial = ov; R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = nu; R.setClearColor(cc, ca); R.toneMapping = tm;
      for (let k = hid.length - 1; k >= 0; k--) hid[k][0].visible = hid[k][1];
    }
    const rr = boxes.map(() => [1e9, 1e9, -1, -1]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y * w + x) * 4; if (!(px[q] | px[q + 1] | px[q + 2] | px[q + 3])) continue;
      for (let c = 0; c < 4; c++) { const bits = px[q + c]; if (!bits) continue; for (let b = 0; b < 6; b++) if (bits & (1 << b)) { const r = rr[c * 6 + b]; if (!r) continue; if (x < r[0]) r[0] = x; if (y < r[1]) r[1] = y; if (x > r[2]) r[2] = x; if (y > r[3]) r[3] = y; } } }
    const sx = cw / w, sy = ch / h;
    things.forEach((o, i) => { const r = rr[i]; out.set(o, r[2] < 0 ? [] : [Math.max(0, Math.floor(r[0] * sx) - 8), Math.max(0, Math.floor((h - 1 - r[3]) * sy) - 8), Math.min(cw, Math.ceil((r[2] + 1) * sx) + 8), Math.min(ch, Math.ceil((h - r[1]) * sy) + 8)]); });
    // the marked pixels themselves (vpPix): the board's own and everyone's, widened by the same 8 px as the rectangles above
    const root0 = things[0] === root, mr = new Uint8Array(w * h), ma = new Uint8Array(w * h);
    for (let k = 0, q = 0; k < w * h; k++, q += 4) { if (px[q] | px[q + 1] | px[q + 2] | px[q + 3]) { ma[k] = 255; if (root0 && px[q] & 1) mr[k] = 255; } }
    const dx = Math.ceil(9 / sx), dy = Math.ceil(9 / sy);
    vp.mkNew = { w, h, root: vpGrow(mr, w, h, dx, dy), all: vpGrow(ma, w, h, dx, dy) };
    return out;
  }
  function vpGrow(m, w, h, dx, dy) {   // → [the mask widened by dx × dy texels, the share of it that is set]
    const t = new Uint8Array(w * h), o = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) { const r = y * w; let last = -1e9;   // (rows: the nearest set texel on the left, then on the right)
      for (let x = 0; x < w; x++) { if (m[r + x]) last = x; if (x - last <= dx) t[r + x] = 255; }
      last = 1e9; for (let x = w - 1; x >= 0; x--) { if (m[r + x]) last = x; if (last - x <= dx) t[r + x] = 255; } }
    let n = 0;
    for (let x = 0; x < w; x++) { let last = -1e9;
      for (let y = 0; y < h; y++) { if (t[y * w + x]) last = y; if (y - last <= dy) o[y * w + x] = 255; }
      last = 1e9; for (let y = h - 1; y >= 0; y--) { if (t[y * w + x]) last = y; if (last - y <= dy) o[y * w + x] = 255; } }
    for (let k = 0; k < w * h; k++) if (o[k]) n++;
    return [o, n / (w * h)];
  }
  // what moves now, as rectangles; null: something cannot be bounded (draw everything)
  function vpNow(things, tk, fp) {   // fp: an array that gets the things' own rectangles (their shadows left out)   // tk: the moving things too (they ran since the picture was taken)
    const TT = T(), bx = _vb.b || (_vb.b = new TT.Box3()), out = [];
    cam.updateMatrixWorld();
    for (const o of things) {
      if (o !== root && !tk) continue;
      if (!o.visible) continue;
      o.updateMatrixWorld(); vpBox(o, bx); if (bx.isEmpty()) continue;
      const c = vp.box.get(o); if (o !== root && c && !c.containsBox(bx)) return null;   // (a moving thing outgrew the box its shadow was measured for)
      const s = vp.sh.get(o); if (!s) return null;
      const rb = vpRect(bx), r = vpUnion(rb, s); if (r.length) out.push(r); if (fp && rb.length) fp.push(rb);
    }
    return out;
  }
  /* ---------- only the pixels that can change (vpPix, 2026-12-09 ユーザー：影が画面の大半に落ちる場所も軽く) ----------
     In a place with a low sun (書斎・縁側・スカイラウンジ・茶館…) the board's shadow column runs far across the table and the floor:
     its rectangle — and so the board's — covered 60–80 % of the screen and every frame was drawn whole, though the pixels that can
     really change (the marked ones of vpMask) were only 20–30 %. Now the frame is still drawn inside the rectangles, but first a
     blocker (a full-screen quad drawn before everything else, at the nearest depth) covers every pixel that is neither marked
     (widened by the same 8 px) nor inside a thing's own rectangle: the scene's surfaces fail the depth test there before they are
     shaded. What still reaches those pixels (a surface that ignores the depth test, a reflection drawn only where something is in
     front) is wiped at the end by laying the kept picture back on exactly those pixels. So every pixel is either the full drawing's
     or the picture's, as before (checked by comparing whole frames). The 3D view has no stencil buffer (the board's reflections
     rely on it being off), hence the depth. Off with ?nopix (for comparing). */
  let PIX_OK = !/[?&]nopix\b/.test(location.search); const VP_FP = 8;
  const PIX_GLSL = 'uniform sampler2D mk; uniform vec2 bs; uniform vec4 fp[' + VP_FP + ']; uniform int nf;\n' +
    'bool keep(){ vec2 p = gl_FragCoord.xy; if (texture2D(mk, p / bs).r > .5) return true;\n' +
    ' for (int i = 0; i < ' + VP_FP + '; i++) { if (i >= nf) break; vec4 r = fp[i]; if (p.x >= r.x && p.x < r.z && p.y >= r.y && p.y < r.w) return true; } return false; }\n';
  function vpMaskTex(TT) {   // the masks of the picture just taken → textures (one texel = one texel of vpMask's half-size drawing)
    const m = vp.mkNew; vp.mkNew = null; if (!m) { vp.mk = null; return; }
    // (glass that refracts — transmission — reads a drawing of the whole scene made inside the same render, where the blocker would
    // hide what it sees through: not with such a thing in the scene)
    let tr = false; scene.traverseVisible(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; if (ms.some(mt => mt && mt.transmission > 0)) tr = true; });
    if (tr) { vp.mk = null; return; }
    // (uploaded by bumping the versions itself: needsUpdate is watched (wakeHooks) and would ask for frames that nothing needs)
    const up = t => { t.version++; t.source.needsUpdate = true; };
    const tex = (a, old) => { if (old && old.image.width === m.w && old.image.height === m.h) { old.image.data.set(a); up(old); return old; }
      if (old) old.dispose(); const t = new TT.DataTexture(a, m.w, m.h, TT.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = TT.NearestFilter; t.generateMipmaps = false; up(t); return t; };
    const o = vp.mk || {};
    vp.mk = { r: tex(m.root[0], o.r), a: tex(m.all[0], o.a), sr: vpSat(m.root[0], m.w, m.h, o.sr), sa: vpSat(m.all[0], m.w, m.h, o.sa), w: m.w, h: m.h };
  }
  function vpSat(a, w, h, old) {   // summed-area table of a mask: its set texels in any rectangle at once
    const W = w + 1, S = old && old.length === W * (h + 1) ? old : new Int32Array(W * (h + 1));
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { if (a[y * w + x]) row++; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + row; } }
    return S;
  }
  function vpIn(S, r) {   // → the mask's set pixels (CSS px²) inside the rectangle r (CSS px from the top left)
    const w = vp.mk.w, h = vp.mk.h, sx = cw / w, sy = ch / h, W = w + 1, cl = (v, n) => Math.max(0, Math.min(n, v));
    const x0 = cl(Math.floor(r[0] / sx), w), x1 = cl(Math.ceil(r[2] / sx), w), y0 = cl(Math.floor((ch - r[3]) / sy), h), y1 = cl(Math.ceil((ch - r[1]) / sy), h);
    return (S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0]) * sx * sy;
  }
  function vpPixSet(fps) {
    const TT = T(), sz = R.getDrawingBufferSize(new TT.Vector2()), k = sz.x / cw;
    if (!vp.blk) {
      const U = { mk: { value: null }, bs: { value: new TT.Vector2() }, fp: { value: Array.from({ length: VP_FP }, () => new TT.Vector4()) }, nf: { value: 0 }, t: { value: null } };
      // (depthFunc 1: always — it lays its depth whatever is there; the quad sits at the near plane: depth 0)
      const bm = new TT.ShaderMaterial({ uniforms: U, depthFunc: 1, depthWrite: true, colorWrite: false, side: 2,
        vertexShader: 'void main(){ gl_Position = vec4(position.xy, -1., 1.); }',
        fragmentShader: PIX_GLSL + 'void main(){ if (keep()) discard; gl_FragColor = vec4(0.); }' });
      vp.blk = new TT.Mesh(new TT.PlaneGeometry(2, 2), bm); Object.assign(vp.blk, { frustumCulled: false, renderOrder: -1e9, castShadow: false, receiveShadow: false }); vp.blk.userData.noInst = true;
      const rm = new TT.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
        vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: PIX_GLSL + 'uniform sampler2D t; void main(){ if (keep()) discard; gl_FragColor = texture2D(t, gl_FragCoord.xy / bs); }' });
      rm.toneMapped = false; const q = new TT.Mesh(new TT.PlaneGeometry(2, 2), rm); q.frustumCulled = false;
      vp.rqs = new TT.Scene(); vp.rqs.add(q); vp.pu = U;
    }
    const U = vp.pu; U.mk.value = vp.tk ? vp.mk.a : vp.mk.r; U.t.value = vp.tex; U.bs.value.set(sz.x, sz.y); U.nf.value = fps.length;
    fps.forEach((r, i) => U.fp.value[i].set(r[0] * k, (ch - r[3]) * k, r[2] * k, (ch - r[1]) * k));
  }
  const vpArea = rs => rs.reduce((a, r) => a + (r[2] - r[0]) * (r[3] - r[1]), 0);
  function vpMerge(rs) {   // overlapping / touching rectangles become one; more than 4 become their union
    rs = rs.map(r => r.slice());
    for (let again = true; again;) { again = false;
      for (let i = 0; i < rs.length && !again; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], b = rs[j];
        if (a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]) { rs[i] = vpUnion(a, b); rs.splice(j, 1); again = true; break; } } }
    if (rs.length > 4) rs = [rs.reduce(vpUnion)];
    return rs;
  }
  function vpShadow() { if (shEvery > 1) { R.shadowMap.autoUpdate = false; shN = (shN + 1) % shEvery; R.shadowMap.needsUpdate = shN === 0; } }
  // the board's sweep (its radius about its axis and its height): part of the picture's key, so a board that grows (its pop-in) is
  // measured again once it holds still
  function vpSweep() {   // → [radius about the board's axis, lowest, highest] of what casts a shadow, measured in the board's own frame (the turn left out)
    const TT = T(), inv = new TT.Matrix4().copy(root.matrixWorld).invert(), m4 = new TT.Matrix4(), t = new TT.Box3(), b = new TT.Box3();
    root.traverseVisible(m => { if (!m.isMesh || !m.castShadow || m === root) return; if (m.isInstancedMesh && m.computeBoundingBox) { m.computeBoundingBox(); t.copy(m.boundingBox); }
      else { const g = m.geometry; if (!g || !g.attributes || !g.attributes.position) return; if (!g.boundingBox) g.computeBoundingBox(); t.copy(g.boundingBox); }
      if (!t.isEmpty()) b.union(t.applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld))); });
    if (b.isEmpty()) return null;
    let r = 0; for (let k = 0; k < 8; k++) r = Math.max(r, Math.hypot(k & 1 ? b.max.x : b.min.x, k & 4 ? b.max.z : b.min.z));
    const s = root.matrixWorld.getMaxScaleOnAxis(), y = root.getWorldPosition(new TT.Vector3()).y;
    return [r * s, y + b.min.y * s, y + b.max.y * s];
  }
  // → true when the frame was drawn here (else the caller draws it in full)
  function viewPass(now, ticking) {   // (ticking: the room's ticks ran this frame — their things may have moved)
    root.updateMatrixWorld(true);
    const TT = T(), things = vpThings(true), sw = vpSweep(), key = vpKey() + '|' + (sw ? sw.map(v => v.toFixed(2)).join() : '-'), ls = vpLights(); vp.sw = sw;
    const full = why => {   // the whole scene, and the picture taken from it when the view has held still for a frame
      vp.why = why; vpShadow(); R.render(scene, cam);
      // (a picture only once the view and the light have held still for a frame: a flickering light — the camp fire — changes every
      // frame, and taking a picture every frame (vpMask and a copy) made each frame heavier than with no kept picture at all)
      if (!things || key + '#' + ls !== vp.pend) { vp.pend = key + '#' + ls; vp.key = ''; return true; }
      const sh = vpMask(things); if (!sh) { vp.key = ''; return true; }
      const sz = R.getDrawingBufferSize(new TT.Vector2()), w = sz.x, h = sz.y;
      if (!vp.tex || vp.w !== w || vp.h !== h) { if (vp.tex) vp.tex.dispose(); vp.tex = new TT.DataTexture(null, w, h, TT.RGBAFormat); vp.tex.minFilter = vp.tex.magFilter = TT.NearestFilter; vp.tex.generateMipmaps = false; vp.w = w; vp.h = h; }
      R.copyFramebufferToTexture(new TT.Vector2(0, 0), vp.tex);
      vp.sh = sh; vp.box = new Map(); const b = new TT.Box3();
      things.forEach(o => { vpBox(o, b); if (o !== root && !b.isEmpty()) { const pb = b.clone(); vp.box.set(o, pb.expandByVector(pb.getSize(new TT.Vector3()).multiplyScalar(.15)).expandByScalar(.05)); } });
      vp.fp = []; vp.fpB = []; vp.cap = vpNow(things, true, vp.fp) || []; vp.capB = vpNow(things, false, vp.fpB) || []; vp.tk = false;
      vpMaskTex(TT); vp.key = key; vp.ls = ls; vp.texs = boTexs(); vp.tv = vp.texs.reduce((a, t) => a + t.version, 0);
      return true;
    };
    if (!things) return full('unbounded');
    if (key !== vp.key) return full('view');
    if (ls !== vp.ls) return full('light');
    if (vp.texs.reduce((a, t) => a + t.version, 0) !== vp.tv) return full('texture');
    if (ticking) vp.tk = true;
    const rs = vpNow(things, vp.tk); if (!rs) return full('moved');
    const draw = vpMerge((vp.tk ? vp.cap : vp.capB).concat(rs)); vp.area = vpArea(draw) / (cw * ch);
    // the pixels (vpPix): inside the rectangles only the marked pixels and the things' own rectangles are drawn again
    let fps = null, pix = false;
    if (PIX_OK && vp.mk) { const fp = []; vpNow(things, vp.tk, fp); fps = vpMerge((vp.tk ? vp.fp : vp.fpB).concat(fp));
      // (worth it only when the pixels drawn again are clearly fewer than the rectangles: the blocker and the picture laid back cost
      // two light passes over them — measured: under rectangles that are drawn as they are, a share of .8 made the frame no faster;
      // where the rectangles are too large and the whole frame would be drawn, a share of .5–.7 saved 25–45 %)
      const S = vp.tk ? vp.mk.sa : vp.mk.sr; let n = 0; for (const r of draw) n += vpIn(S, r); for (const r of fps) n += vpArea([r]) - vpIn(S, r);
      vp.pix = n / Math.max(1, vpArea(draw)); pix = vp.pix < (vp.area > .6 ? .9 : .7) && fps.length <= VP_FP; }
    if (pix ? false : vp.area > .6) { vp.why = 'area'; vpShadow(); R.render(scene, cam); return true; }   // (most of the screen moves: the picture saves little — and stays good, so it is not taken again)
    vp.why = pix ? 'pix' : '';
    if (!bo.qs) boQuad();
    bo.mat.uniforms.t.value = vp.tex;
    const at = R.autoClear; R.setRenderTarget(null); R.autoClear = false; R.render(bo.qs, bo.qc); R.autoClear = at;
    const au = R.shadowMap.autoUpdate; vpShadow(); const nu = R.shadowMap.autoUpdate || R.shadowMap.needsUpdate;
    if (pix) vpPixSet(fps);
    R.setScissorTest(true);
    draw.forEach((r, i) => {
      R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = i === 0 && nu;   // (the shadow map once a frame)
      R.setScissor(r[0], ch - r[3], r[2] - r[0], r[3] - r[1]);
      if (pix) scene.add(vp.blk);
      try { R.render(scene, cam); } finally { if (pix) scene.remove(vp.blk); }
      if (pix) { R.autoClear = false; R.render(vp.rqs, bo.qc); R.autoClear = at; }
    });
    R.setScissorTest(false); R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = false;
    return true;
  }
  function boKey() {
    const e = cam.projectionMatrix.elements, b = scene.background;
    return [cam.position.x, cam.position.y, cam.position.z, cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, cam.quaternion.w, yaw, e[0], e[5], e[8], e[9], e[10], e[14]].map(v => v.toFixed(5)).join()
      + '|' + cw + 'x' + ch + '|' + pr + '|' + scene.children.length + '|' + R.toneMappingExposure.toFixed(4) + '|' + (b && b.isColor ? b.getHexString() : b ? 'o' : '') + '|' + roomGen + '|' + bright + '|' + boMoveSig();
  }
  function boQuad() {   // the full-screen quad that lays a kept picture back (boardPass, viewPass)
    const TT = T();
    const m = new TT.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }' });
    m.toneMapped = false;
    const q = new TT.Mesh(new TT.PlaneGeometry(2, 2), m); q.frustumCulled = false;
    bo.qs = new TT.Scene(); bo.qs.add(q); bo.qc = new TT.OrthographicCamera(-1, 1, 1, -1, 0, 1); bo.mat = m;
  }
  function boardPass(now) {
    const TT = T(), key = boKey(), sz = R.getDrawingBufferSize(new TT.Vector2()), w = sz.x, h = sz.y;
    if (key === bo.key && boTv() !== bo.tv) bo.key = '';
    if (key !== bo.key) {   // new view / room: everything as usual this frame, the picture is taken on the next still one
      if (bo.key !== 'pending:' + key) { bo.key = 'pending:' + key; R.render(scene, cam); return; }
      // the room alone: the board hidden, the shadow map as it is (it still holds the board's shadow on the table)
      const au = R.shadowMap.autoUpdate, nu = R.shadowMap.needsUpdate; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
      const vis = root.visible; root.visible = false; R.render(scene, cam); root.visible = vis;
      R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = nu;
      if (!bo.tex || bo.w !== w || bo.h !== h) {
        if (bo.tex) bo.tex.dispose();
        bo.tex = new TT.DataTexture(null, w, h, TT.RGBAFormat); bo.tex.minFilter = bo.tex.magFilter = TT.NearestFilter; bo.tex.generateMipmaps = false; bo.w = w; bo.h = h;
      }
      R.copyFramebufferToTexture(new TT.Vector2(0, 0), bo.tex);
      if (!bo.qs) boQuad();
      bo.lights.length = 0; scene.traverse(o => { if (o.isLight) { o.layers.enable(BL); bo.lights.push(o); } });
      bo.texs = boTexs(); bo.tv = boTv(); bo.key = key;
    }
    bo.mat.uniforms.t.value = bo.tex;
    root.traverse(o => o.layers.enable(BL));   // (pieces added since: on the board's layer too)
    const at = R.autoClear, bg = scene.background, au = R.shadowMap.autoUpdate;
    R.autoClear = false; R.setRenderTarget(null);
    R.render(bo.qs, bo.qc); R.clearDepth();
    scene.background = null; cam.layers.set(BL);
    R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = (shadowDirty || now <= kickUntil) && (!(shEvery > 1) || (shN = (shN + 1) % shEvery) === 0); shadowDirty = false;   // (shadowEvery(n): every n-th frame — モグラたたきリバーシ on phones, 2026-12-10)   // (the shadow map: all casters, as the shadow cameras see every layer 0 object)
    R.render(scene, cam);
    cam.layers.set(0); scene.background = bg; R.autoClear = at; R.shadowMap.autoUpdate = au;
  }
  const DOF_OK = !COARSE && !LITE && !/[?&]nodof\b/.test(location.search);
  // (2026-12-07 ユーザー：シェーダーで画面効果を入れてよりリッチに・オプションでON/OFF) Table3D.fx(on): the frame is drawn into a float
  // target and finished by one shader — a soft glow off what is bright (bloom), the far top and the near bottom of the picture a
  // little out of focus … (first version). (同日 ユーザー：劇的に綺麗になった感がない → AAAっぽく、重くせずに) now: real depth of field from the depth
  // buffer (the course in focus and crisper, the land far beyond it and what is right under the lens soft), a wide glow off what is brighter
  // than the tone curve can show, shafts of that light toward the sun, a film grade after the tone curve (firmer contrast, fuller colour,
  // cool shadows and warm lights), a hair of lens colour and darker corners, a fine grain. Only on the path without the board pass (a game that fills the screen with its own scenery: フリックリンクス).
  // Cost: the scene once (4× MSAA), eight small blurs at half / quarter / eighth size, the shafts at an eighth, one full-screen pass. Any failure turns it off.
  let fxOn = false, fxS = null, fxM = null, fxBad = false, fxErr = '';
  // (2026-12-10 カーリングリバーシ: the same finish indoors, in a hall of white ice) a game's own measure of each part — Table3D.fx(on, P):
  // bl the glow, th where the glow starts (the light the tone curve can show ×), ao the corners' shade, dof the far land's softness,
  // sh the crisping (with raw: on the brightness alone — per channel it rang green round the bright blue glass), gr the grade (curve, colour, warmth), vg the corners' darkening; all 1 = フリックリンクス's
  const FXP0 = { bl: 1, th: 1, ao: 1, dof: 1, sh: 1, gr: 1, vg: 1 }; let fxP = FXP0;
  function fxInit(w, h) {
    const TT = T();
    if (fxS && fxS.w === w && fxS.h === h) return fxS;
    if (fxS) fxS.all.forEach(x => x.dispose());
    const o = { minFilter: TT.LinearFilter, magFilter: TT.LinearFilter, type: TT.HalfFloatType, depthBuffer: false, stencilBuffer: false };
    const rt = new TT.WebGLRenderTarget(w, h, Object.assign({}, o, { depthBuffer: true, samples: 4 }));
    rt.depthTexture = new TT.DepthTexture(w, h); rt.depthTexture.minFilter = rt.depthTexture.magFilter = TT.NearestFilter;
    const sz = k => [Math.max(1, w >> k), Math.max(1, h >> k)], mkT = k => new TT.WebGLRenderTarget(sz(k)[0], sz(k)[1], o);
    const a = mkT(1), b = mkT(1), c = mkT(2), d = mkT(2), e = mkT(3), f = mkT(3), g = mkT(1), g2 = mkT(1);
    if (!fxM) {
      const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', mk = (u, fs) => new TT.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false });
      const blur = mk({ t: { value: null }, d: { value: new TT.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv) * .2270; '
        + 'c += (texture2D(t, vUv + d * 1.3846) + texture2D(t, vUv - d * 1.3846)) * .3162; c += (texture2D(t, vUv + d * 3.2308) + texture2D(t, vUv - d * 3.2308)) * .0703; gl_FragColor = c; }');
      // what glows: the light above what the tone curve can show (× the exposure — a snowfield in daylight is not a lamp)
      const bright = mk({ t: { value: null }, ex: { value: 1 }, th: { value: 1 } }, 'uniform sampler2D t; uniform float ex, th; varying vec2 vUv; void main(){ vec3 c = min(texture2D(t, vUv).rgb, vec3(12.)) * ex; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.8 * th, 2. * th, l) / ex, 1.); }');
      // shafts of light: what glows, smeared toward the sun
      const rays = mk({ t: { value: null }, s2: { value: null }, dep: { value: null }, sun: { value: new TT.Vector2() } }, 'uniform sampler2D t, s2, dep; uniform vec2 sun; varying vec2 vUv; void main(){ vec2 v = sun - vUv; float n = length(v); vec2 d = v / max(n, 1e-4) * min(n, .55) / 16.; '
        + 'vec2 u = vUv; vec3 acc = vec3(0.); float w = 1., ws = 0.; for (int i = 0; i < 16; i++) { u += d; vec2 q = clamp(u, 0., 1.); acc += (texture2D(t, q).rgb + texture2D(s2, q).rgb * step(.99999, texture2D(dep, q).x) * .22) * w; ws += w; w *= .93; } gl_FragColor = vec4(acc / ws, 1.); }');
      // (同日 ユーザー：ライティングのリッチさがあると分かりやすい) the light that does not reach into corners: ambient occlusion from the depth
      // buffer alone (the surface's facing from the depth's slope, ten taps round each pixel) — trees, steps and props sit on the ground
      const ao = mk({ dep: { value: null }, nf: { value: new TT.Vector2(1, 100) }, pr: { value: new TT.Vector2(1, 1) }, wr: { value: 1 } },
        'uniform sampler2D dep; uniform vec2 nf, pr; uniform float wr; varying vec2 vUv;\n'
        + 'vec3 pAt(vec2 uv){ float zn = texture2D(dep, uv).x * 2. - 1., z = 2. * nf.x * nf.y / (nf.y + nf.x - zn * (nf.y - nf.x)); return vec3((uv * 2. - 1.) * pr * z, -z); }\n'
        + 'void main(){ vec3 P = pAt(vUv); if (-P.z > nf.y * .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(cross(dFdx(P), dFdy(P)));\n'
        + 'vec2 r = wr / (-P.z * pr * 2.); float a0 = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832, occ = 0.;\n'
        + 'for (int i = 0; i < 10; i++) { float fi = (float(i) + .5) / 10., an = a0 + float(i) * 2.4; vec3 Q = pAt(vUv + vec2(cos(an), sin(an)) * r * sqrt(fi)) - P; float d = length(Q);\n'
        + 'occ += max(0., dot(N, Q) / max(d, 1e-4) - .15) * smoothstep(wr * 2.2, wr * .4, d); }\n'
        + 'gl_FragColor = vec4(vec3(clamp(1. - occ / 10. * 2.4, 0., 1.)), 1.); }');
      ao.extensions = { derivatives: true };
      const comp = mk({ ao: { value: null }, sun: { value: new TT.Vector2() }, sc: { value: new TT.Vector3() }, asp: { value: 1 }, t: { value: null }, dep: { value: null }, s1: { value: null }, s2: { value: null }, bl: { value: null }, ry: { value: null }, nf: { value: new TT.Vector2(1, 100) }, zf: { value: 10 }, rk: { value: 0 }, tm: { value: 0 }, kb: { value: 1 }, ka: { value: 1 }, kd: { value: 1 }, ks: { value: 1 }, kg: { value: 1 }, kv: { value: 1 }, kl: { value: 0 } },
        'uniform sampler2D t, dep, s1, s2, bl, ry, ao; uniform vec2 nf, sun; uniform vec3 sc; uniform float zf, rk, tm, asp, kb, ka, kd, ks, kg, kv, kl; varying vec2 vUv;\n'
        + 'void main(){ vec2 p = vUv * 2. - 1.;\n'
        + 'vec3 c = texture2D(t, vUv).rgb;\n'       // a lens: colours part a hair at the edges
        + 'vec3 a1 = texture2D(s1, vUv).rgb, a2 = texture2D(s2, vUv).rgb;\n'
        + 'float zn = texture2D(dep, vUv).x * 2. - 1., z = 2. * nf.x * nf.y / (nf.y + nf.x - zn * (nf.y - nf.x));\n'                          // how far this pixel is
        + 'float coc = smoothstep(zf * 2.4, zf * 8., z) * .6 * kd;\n'   // (第4版 ユーザー：ボカシすぎ) only the land far beyond the course, and only a little                                     // out of focus: far beyond the course, right under the lens
        + 'float shk = .22 * ks * (1. - smoothstep(0., .3, coc)); if (kl > .5) { float lc = dot(c, vec3(.2126, .7152, .0722)), la = dot(a1, vec3(.2126, .7152, .0722)); c *= 1. + clamp(shk * (lc - la) / max(lc, 1e-3), -.4, .4); } else c = max(c + (c - a1) * shk, 0.);\n'
        + 'float o = mix(1., texture2D(ao, vUv).r, ka); c *= mix(vec3(.62, .66, .78), vec3(1.), o);\n'                                                     // corners the sky does not light: darker, a little blue                                                                // in focus: crisper
        + 'c = mix(c, a1, coc);\n'
        + 'c += texture2D(bl, vUv).rgb * .7 * kb + texture2D(ry, vUv).rgb * rk;\n'
        + 'c += sc * pow(clamp(1. - length((vUv - sun) * vec2(asp, 1.)) / 1.7, 0., 1.), 3.);\n'                                             // the sun's side of the picture: flooded with its light                                                               // the glow, the shafts
        + 'gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n'
        + 'c = clamp(gl_FragColor.rgb, 0., 1.); c = mix(c, c * c * (3. - 2. * c), .16 * kg);\n'                                                    // the grade: a firmer curve,
        + 'float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1. + .1 * kg);\n'                                                         // fuller colour,
        + 'c *= mix(vec3(1.), mix(vec3(.96, 1., 1.06), vec3(1.05, 1.01, .95), smoothstep(.08, .75, l)), kg);\n'                                                    // cool shadows, warm lights
        + 'c *= 1. - .14 * kv * smoothstep(.75, 1.5, length(p));\n'                                                                                // darker corners
        + 'gl_FragColor.rgb = max(c, 0.);\n#include <colorspace_fragment>\n'
        + 'gl_FragColor.rgb += (fract(sin(dot(vUv + fract(tm), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014; }');                       // a grain so fine it only kills the banding
      const qs = new TT.Scene(), qm = new TT.Mesh(new TT.PlaneGeometry(2, 2), blur); qm.frustumCulled = false; qs.add(qm);
      fxM = { ao, blur, bright, rays, comp, qs, qm, qc: new TT.OrthographicCamera(-1, 1, 1, -1, 0, 1), v: new TT.Vector2(), v3: new TT.Vector3(), v4: new TT.Vector3() };
    }
    return fxS = { w, h, rt, a, b, c, d, e, f, g, g2, all: [rt, rt.depthTexture, a, b, c, d, e, f, g, g2] };
  }
  // P.raw (カーリングリバーシ): what is drawn with no tone curve — shaders that write their colour straight to the screen (the ice
  // hall's walls, dome and floor, the gems) and materials with toneMapped: false (the rime, the decals, the aim's ribbon) — would come
  // out of the float target paler and washed (the finish tone-maps and encodes them a second time). Each such material is given, once,
  // the curve's inverse at its end, on only while the frame is drawn for the finish (fxL = the exposure; 0 = as before, untouched):
  // its colour lands on the screen as it does without the effects
  const FXU = { value: 0 }, FXRAW = new WeakSet(), FXG = '\nuniform float fxL;\n'
    + 'vec3 fxInvA(vec3 y){ y = clamp(mat3(vec3(0.643038, 0.059269, 0.005962), vec3(0.311187, 0.931436, 0.063929), vec3(0.045775, 0.009295, 0.930118)) * clamp(y, 0., 1.), 0., .985);\n'
    + ' vec3 A = .983729 * y - 1., B = .432951 * y - .0245786, C = .238081 * y + .000090537; vec3 x = (-B - sqrt(max(B * B - 4. * A * C, 0.))) / (2. * A);\n'
    + ' return max(mat3(vec3(1.764741, -0.147028, -0.036337), vec3(-0.675778, 1.160252, -0.162436), vec3(-0.088963, -0.013224, 1.198773)) * x, 0.) * .6 / fxL; }\n'
    + 'vec3 fxLin(vec3 d){ d = clamp(d, 0., 1.); return mix(d / 12.92, pow((d + .055) / 1.055, vec3(2.4)), step(.04045, d)); }\n';
  const fxMain = (src, lin) => { const m = /void\s+main\s*\(\s*\)/; if (!m.test(src)) return null;
    return src.replace(m, 'void fxMain0()') + '\nvoid main(){ fxMain0(); if (fxL > 0.) gl_FragColor.rgb = fxInvA(' + (lin ? 'gl_FragColor.rgb' : 'fxLin(gl_FragColor.rgb)') + '); }\n'; };
  function fxRawMat(m) {
    if (!m || FXRAW.has(m)) return; FXRAW.add(m);
    if (m.isShaderMaterial && !m.isRawShaderMaterial) {
      if (/colorspace_fragment|tonemapping_fragment|linearToOutputTexel/.test(m.fragmentShader)) return;
      const f = fxMain(m.fragmentShader, false); if (!f) return;
      m.fragmentShader = FXG + f; m.uniforms.fxL = FXU; m.needsUpdate = true; return;
    }
    if (m.toneMapped !== false || m.isShaderMaterial) return;
    const ob = m.onBeforeCompile, ck = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) { if (ob) ob.call(this, sh, r); const f = fxMain(sh.fragmentShader, true); if (!f) return; sh.uniforms.fxL = FXU; sh.fragmentShader = FXG + f; };
    m.customProgramCacheKey = function () { return (ck ? ck.call(this) : '') + '|fxraw'; }; m.needsUpdate = true;
  }
  function fxRawAll() { scene.traverse(o => { if (!o.visible || !o.material) return; if (Array.isArray(o.material)) o.material.forEach(fxRawMat); else fxRawMat(o.material); }); }
  function fxOff() { if (fxS) { fxS.all.forEach(x => x.dispose()); fxS = null; } }
  function fxPass(now) {   // → true when the frame was drawn
    if (fxBad || !R || !R.capabilities || R.capabilities.isWebGL2 === false) return false;
    try {
      const TT = T(), sz = R.getDrawingBufferSize(fxM ? fxM.v : new TT.Vector2()), S = fxInit(sz.x, sz.y), M = fxM;
      const draw = (mat, to) => { M.qm.material = mat; R.setRenderTarget(to); R.render(M.qs, M.qc); };
      const bl = (from, to, dx, dy) => { M.blur.uniforms.t.value = from.texture; M.blur.uniforms.d.value.set(dx, dy); draw(M.blur, to); };
      if (fxP.raw) { fxRawAll(); FXU.value = R.toneMappingExposure || 1; }
      try { R.setRenderTarget(S.rt); R.render(scene, cam); } finally { FXU.value = 0; }
      const sm = R.shadowMap.autoUpdate, sn = R.shadowMap.needsUpdate; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
      bl(S.rt, S.a, 1.4 / S.a.width, 0); bl(S.a, S.b, 0, 1.4 / S.a.height);          // half: soft
      bl(S.b, S.d, 1.8 / S.c.width, 0); bl(S.d, S.c, 0, 1.8 / S.c.height);           // quarter: softer
      M.bright.uniforms.t.value = S.c.texture; M.bright.uniforms.ex.value = R.toneMappingExposure || 1; M.bright.uniforms.th.value = fxP.th; draw(M.bright, S.f);
      bl(S.f, S.e, 2 / S.e.width, 0); bl(S.e, S.f, 0, 2 / S.e.height); bl(S.f, S.e, 2.6 / S.e.width, 0); bl(S.e, S.f, 0, 2.6 / S.e.height);   // an eighth: the glow, wide
      // the sun on the screen (the light that casts the shadows); behind the lens: no shafts
      let rk = 0; scene.traverse(o => { if (rk || !o.isDirectionalLight || !o.castShadow || !o.visible || !(o.intensity > 0)) return;
        const dir = M.v3.copy(o.position).sub(o.target.position).normalize(), fw = cam.getWorldDirection(M.v4), dt = dir.dot(fw); if (dt < .12) return;
        const q = M.v3.multiplyScalar(1000).add(cam.position).project(cam); M.rays.uniforms.sun.value.set(q.x * .5 + .5, q.y * .5 + .5); rk = .4 * Math.min(1, (dt - .12) / .3); M.comp.uniforms.sc.value.set(o.color.r, o.color.g, o.color.b).multiplyScalar(.1 * Math.min(2, o.intensity) * rk); });
      if (rk) { M.rays.uniforms.t.value = S.f.texture; M.rays.uniforms.s2.value = S.c.texture; M.rays.uniforms.dep.value = S.rt.depthTexture; draw(M.rays, S.e); }
      const U = M.comp.uniforms, fw = cam.getWorldDirection(M.v4), pe = cam.projectionMatrix.elements, zfo = fw.y < -.05 ? Math.max(cam.near * 2, (cam.position.y - camLook) / -fw.y) : 1e4;
      { const A = M.ao.uniforms; A.dep.value = S.rt.depthTexture; A.nf.value.set(cam.near, cam.far); A.pr.value.set(1 / pe[0], 1 / pe[5]); A.wr.value = Math.min(zfo, 200) * .03; draw(M.ao, S.g); bl(S.g, S.g2, 1.2 / S.g.width, 0); bl(S.g2, S.g, 0, 1.2 / S.g.height); }
      U.ao.value = S.g.texture; U.asp.value = S.w / S.h; U.sun.value.copy(M.rays.uniforms.sun.value); if (!rk) U.sc.value.set(0, 0, 0);
      U.t.value = S.rt.texture; U.dep.value = S.rt.depthTexture; U.s1.value = S.b.texture; U.s2.value = S.c.texture; U.bl.value = S.f.texture; U.ry.value = S.e.texture; U.rk.value = rk;
      U.nf.value.set(cam.near, cam.far); U.zf.value = zfo; U.kb.value = fxP.bl; U.ka.value = fxP.ao; U.kd.value = fxP.dof; U.ks.value = fxP.sh; U.kg.value = fxP.gr; U.kv.value = fxP.vg; U.kl.value = fxP.raw ? 1 : 0; U.tm.value = (now || 0) * .001 % 7;
      draw(M.comp, null);
      R.shadowMap.autoUpdate = sm; R.shadowMap.needsUpdate = sn;
      return true;
    } catch (e) { fxBad = true; fxErr = String((e && (e.message || e)) || '?') + ' @ ' + String((e && e.stack) || '').split('\n').slice(1, 3).map(x => x.trim().replace(/https?:\/\/[^ )]*\//g, '')).join(' < '); try { R.setRenderTarget(null); } catch (e2) {} fxOff(); console.error('Table3D.fx', e); return false; }
  }
  let dofS = null;
  function dofInit(w, h) {
    const TT = T();
    if (dofS && dofS.w === w && dofS.h === h) return dofS;
    if (dofS) { dofS.tex.dispose(); dofS.a.dispose(); dofS.b.dispose(); }
    const tex = new TT.DataTexture(null, w, h, TT.RGBAFormat); tex.minFilter = tex.magFilter = TT.LinearFilter; tex.generateMipmaps = false;
    const o = { minFilter: TT.LinearFilter, magFilter: TT.LinearFilter, depthBuffer: false, stencilBuffer: false };
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), a = new TT.WebGLRenderTarget(hw, hh, o), b = new TT.WebGLRenderTarget(hw, hh, o);
    if (!dofS) {
      const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
      const blur = new TT.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new TT.Vector2() } }, vertexShader: vs, depthTest: false, depthWrite: false,
        fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv) * .2270; '
          + 'c += (texture2D(t, vUv + d * 1.3846) + texture2D(t, vUv - d * 1.3846)) * .3162; c += (texture2D(t, vUv + d * 3.2308) + texture2D(t, vUv - d * 3.2308)) * .0703; gl_FragColor = c; }' });
      const mix = new TT.ShaderMaterial({ uniforms: { t: { value: null }, top: { value: .6 }, cx: { value: 0 }, amt: { value: .85 } }, vertexShader: vs, depthTest: false, depthWrite: false, transparent: true,
        fragmentShader: 'uniform sampler2D t; uniform float top, cx, amt; varying vec2 vUv; void main(){ vec2 p = vUv * 2. - 1.; '
          + 'float m = smoothstep(top - .06, top + .34, p.y);'                       // above the board's far edge
          + 'm = max(m, smoothstep(.62, 1.05, abs(p.x - cx)) * .55 * smoothstep(top - .9, top, p.y));'   // a little toward the far sides
          + 'gl_FragColor = vec4(texture2D(t, vUv).rgb, m * amt); }' });
      blur.toneMapped = mix.toneMapped = false;
      const quad = new TT.Mesh(new TT.PlaneGeometry(2, 2), blur); quad.frustumCulled = false;
      const qs = new TT.Scene(); qs.add(quad);
      dofS = { blur, mix, quad, qs, qc: new TT.OrthographicCamera(-1, 1, 1, -1, 0, 1), box: new TT.Box3(), v: new TT.Vector3() };
    }
    Object.assign(dofS, { w, h, tex, a, b });
    return dofS;
  }
  const _dsz = { x: 0, y: 0 };
  function dof() {
    try {
      const TT = T(), sz = R.getDrawingBufferSize(new TT.Vector2()), w = sz.x, h = sz.y; if (w < 8 || h < 8) return;
      const D = dofInit(w, h);
      // the board's far edge on screen (NDC y): the focus ends there
      let top = .55, cx = 0;
      if (cur) {
        D.box.setFromObject(cur); if (!D.box.isEmpty()) {
          let y1 = -2, x0 = 2, x1 = -2;
          for (let i = 0; i < 8; i++) { D.v.set(i & 1 ? D.box.max.x : D.box.min.x, i & 2 ? D.box.max.y : D.box.min.y, i & 4 ? D.box.max.z : D.box.min.z).project(cam); y1 = Math.max(y1, D.v.y); x0 = Math.min(x0, D.v.x); x1 = Math.max(x1, D.v.x); }
          top = Math.min(.95, Math.max(-.6, y1)); cx = (x0 + x1) / 2;
        }
      }
      R.copyFramebufferToTexture(new TT.Vector2(0, 0), D.tex);
      const at = R.autoClear, rt = R.getRenderTarget(); R.autoClear = false;
      D.quad.material = D.blur;
      D.blur.uniforms.t.value = D.tex; D.blur.uniforms.d.value.set(1.6 / w, 0); R.setRenderTarget(D.a); R.render(D.qs, D.qc);
      D.blur.uniforms.t.value = D.a.texture; D.blur.uniforms.d.value.set(0, 1.6 / D.a.height); R.setRenderTarget(D.b); R.render(D.qs, D.qc);
      D.blur.uniforms.t.value = D.b.texture; D.blur.uniforms.d.value.set(1.6 / D.a.width, 0); R.setRenderTarget(D.a); R.render(D.qs, D.qc);   // (a second round: softer, still light)
      D.blur.uniforms.t.value = D.a.texture; D.blur.uniforms.d.value.set(0, 1.6 / D.a.height); R.setRenderTarget(D.b); R.render(D.qs, D.qc);
      D.quad.material = D.mix; D.mix.uniforms.t.value = D.b.texture; D.mix.uniforms.top.value = top; D.mix.uniforms.cx.value = cx;
      R.setRenderTarget(rt); R.render(D.qs, D.qc); R.autoClear = at;
    } catch (e) { console.warn('[table3d] dof', e); }
  }
  const _fr = { f: null, m: null };
  function tickSeen() {
    const TT = T(); if (!_fr.f) { _fr.f = new TT.Frustum(); _fr.m = new TT.Matrix4(); }
    cam.updateMatrixWorld(); _fr.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.f.setFromProjectionMatrix(_fr.m);
    return roomTicks.some(f => {
      const o = f.obj; if (!o) return true; if (!o.visible) return false;
      if (!o.userData._bs) { const b = new TT.Box3().setFromObject(o); if (b.isEmpty()) return true; o.userData._bs = b.getBoundingSphere(new TT.Sphere()); }   // (the room stands still: measured once)
      return _fr.f.intersectsSphere(o.userData._bs);
    });
  }
  // perspective → orthographic: the ortho frustum is matched to the perspective one on the plane the camera looks at
  // (same size and the same view offset there), so blending the two matrices element by element is seamless
  function orthoBlend(w) {
    if (w < .001 && orthoW < .001) return;
    cam.updateProjectionMatrix(); orthoW = w; if (w < .001) return;
    const P = cam.projectionMatrix.elements, dd = Math.max(.5, Math.hypot(cam.position.x, cam.position.y - camLook, cam.position.z));   // distance to the look-at point (the board top)
    const n = cam.near, f = cam.far, O = [P[0] / dd, 0, 0, 0, 0, P[5] / dd, 0, 0, 0, 0, -2 / (f - n), 0, -P[8], -P[9], -(f + n) / (f - n), 1];
    for (let i = 0; i < 16; i++) P[i] += (O[i] - P[i]) * w;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  // the gallery seen straight from above: the spotlight would bounce off lacquer / marble / glossy boards right into the camera
  // (a blown-out hotspot), so while the camera rises it swings off-axis towards the viewer's lower left, dims a little, and the
  // exposure comes down a touch
  function glare(w) {
    if (!museumSpot || Math.abs(w - glareW) < .002) return; glareW = w;
    museumSpot.position.set(-9 * w, 24 - 5 * w, 9 + 8 * w); museumSpot.intensity = 2.1 * (1 - .3 * w);
    R.toneMappingExposure = MUSEUM_EXP * (1 - .14 * w); shadowDirty = true;
  }
  // skin mode: fn() → {x,y,w,h} screen rect of the playing field; size/top = field width and height in world units
  function align(fn, size, top) { alignFn = fn; alignSize = size; alignTop = top; mode = 'play'; spin = false; yaw = 0; root.rotation.y = 0; fitShadow(); dirty = shadowDirty = true; kick(300); }
  // skin pages, 盤面反転: the whole board (root) turned by `a` radians round the vertical axis through the field's centre and
  // scaled by s (so its corners stay inside the canvas while it turns); turn(null) ends it (squared to the player again)
  function turn(a, s) { if (a == null) { tYaw = null; tS = 1; yaw = 0; } else { tYaw = a; tS = s || 1; } rootDirty = true; kick(250); }
  function project(x, z, y) { const v = new (T().Vector3)(x, y || 0, z); cur.localToWorld(v); v.project(cam); const r = el.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }
  // snap the camera to where it is heading (after a game: the showcase view at once, framed above the info card)
  /* ---------- swap (2026-11-12): a board or a room is rebuilt behind the picture of the moment ----------
     The build (models, textures, merging) and the first frame's shaders block the page for a moment, and the baked pictures arrive
     after it. The canvas used to be faded out meanwhile, so the page's one colour filled the screen. Now the last frame is copied onto
     a canvas laid over the 3D view, the work runs under it, and once the new frame is drawn and its pictures are in (≤ 2.5 s) the copy
     fades out. */
  let swapCv = null, swapN = 0;
  // pre (optional): a promise to wait for under the picture before the work (a board whose textures are still being drawn, 2026-11-12).
  // The work always runs (the caller checks whether it is still wanted); only the newest swap's picture is kept and faded.
  function swap(work, pre, cut) {   // cut: the held picture simply goes when the new one is drawn (no fade)
    const run = () => { try { work(); } catch (e) { console.warn(e); } };
    if (!R || !el || !R.domElement.width) { if (pre) Promise.resolve(pre).catch(() => {}).then(run); else run(); return; }
    const n = ++swapN; kick(200);
    requestAnimationFrame(() => {   // (after the loop's own callback of this frame: its picture is still in the drawing buffer)
      if (n === swapN) {
        const src = R.domElement;
        if (!swapCv) { swapCv = document.createElement('canvas'); swapCv.className = 't3-swap'; swapCv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:2;'; }
        try {
          if (!swapCv.parentNode) { swapCv.width = src.width; swapCv.height = src.height; swapCv.getContext('2d').drawImage(src, 0, 0); }   // (a swap over a swap: the picture already held stays)
          Object.assign(swapCv.style, { width: src.clientWidth + 'px', height: src.clientHeight + 'px', left: src.offsetLeft + 'px', top: src.offsetTop + 'px', transition: 'none', opacity: '1' });
          if (swapCv.parentNode !== el) el.appendChild(swapCv);
        } catch (e) { if (swapCv.parentNode) swapCv.remove(); }
      }
      Promise.resolve(pre).catch(() => {}).then(() => {
        run(); kick(600);
        if (n !== swapN) return;
        texReady(2500).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {   // (two frames: the new picture is on screen)
          if (n !== swapN || !swapCv || !swapCv.parentNode) return;
          kick(600); if (cut) { swapCv.remove(); return; }
          swapCv.style.transition = 'opacity .3s ease-in'; swapCv.style.opacity = '0';
          setTimeout(() => { if (n === swapN && swapCv.parentNode) swapCv.remove(); }, 340);
        })));
      });
    });
  }
  // a board shown at once (no swap): a picture still held from an earlier swap goes now
  function swapCancel() { swapN++; if (swapCv && swapCv.parentNode) swapCv.remove(); }
  function snap() { camK = camTo; zoom = zoomTo = 1; pzoom = pzoomTo; tilt = 0; vel = 0; inset = insetTo; insetT = insetTTo; frame(); kick(300); }
  const _dbg = () => ({ camK, camTo, inset, insetTo, insetT, vsh, zoom, zoomTo, yaw, tilt, mode, fitTo, orthoW, museum: museumOn, aspect: cam && cam.aspect });
  const _scene = () => scene;
  /* ---------- I key: the debug overlay (2026-11-09) ----------
     Scene / board / room triangles, meshes, draw calls, lights, textures, the place / time / brightness, camera and renderer.
     Toggled by I (not while typing); remembered for the tab (sessionStorage). Updated twice a second from the last frame drawn. */
  let dbgEl = null, dbgOn = false, dbgT = 0, dbgFrames = 0, dbgFps = 0, dbgLast = 0, dbgIdle = false, dbgIv = 0;
  const PLACE_N = () => { try { const X = window.Table3D, l = (document.documentElement.lang || 'ja').slice(0, 2); return X.PLACES ? (X.PLACES.name[l] || X.PLACES.name.en)[tableStyle] : String(tableStyle); } catch (e) { return String(tableStyle); } };
  function dbgCount(obj) {   // visible triangles / meshes under obj (instances counted; hidden and merged-away meshes skipped)
    let tri = 0, mesh = 0, inst = 0, pts = 0;
    obj && obj.traverse(o => { let v = true; for (let p = o; p; p = p.parent) if (!p.visible) { v = false; break; } if (!v) return;
      if ((o.isMesh || o.isPoints || o.isLine) && o.geometry) { const g = o.geometry, n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0, k = o.isInstancedMesh ? o.count : 1;
        if (o.isMesh) { tri += n / 3 * k; mesh++; if (o.isInstancedMesh) inst += k; } else pts += n * k; } });
    return { tri: Math.round(tri), mesh, inst, pts };
  }
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(n);
  function dbgPaint() {
    if (!dbgOn || !dbgEl || !R || !scene) return;
    const info = R.info, room = { tri: 0, mesh: 0, inst: 0, pts: 0 }, board = cur ? dbgCount(cur) : { tri: 0, mesh: 0, inst: 0, pts: 0 }, all = dbgCount(scene);
    roomObjs.forEach(o => { const c = dbgCount(o); room.tri += c.tri; room.mesh += c.mesh; room.inst += c.inst; room.pts += c.pts; });
    let lights = 0, shadows = 0; scene.traverse(o => { if (o.isLight && o.visible) { lights++; if (o.castShadow) shadows++; } });
    const BUD = { room: 60000, board: cur && cur.userData.gameId === 'chess' ? 120000 : 80000 }, warn = (v, b) => v > b ? ' style="color:#ff8a7a"' : '';
    const gl = R.getContext(), dpr = R.getPixelRatio(), sz = R.getSize(new (T().Vector2)());
    // (2026-11-14) nothing drawn lately (on-demand rendering parked, Table3D.quiet, a page over the room): the per-frame numbers
    // are 0 — not the last frame's — so the panel shows what is being drawn now
    const idle = dbgIdle, z0 = v => idle ? 0 : v;
    if (idle) { room.tri = 0; board.tri = 0; }
    const rows = [
      ['place', mountOpts.plain ? `${tableStyle} · ${PLACE_N()} (page floor)` : `${tableStyle} · ${PLACE_N()}`],
      ['time / bright', `${roomMode || '-'} (${todPick()}) · ${['暗い', '標準', '明るい'][bright] || bright}`],
      ['board', (cur && cur.userData.gameId) || '-'],
      ['mode', `${mode}${museumOn ? ' · museum' : ''}${alignFn ? ' · skin' : ''}${LITE ? ' · lite' : ''}${COARSE ? ' · coarse' : ''}`],
      ['', ''],
      ['tris · scene', idle ? '<b>0</b>  (停止中 · 描画なし)' : `<b>${fmt(all.tri)}</b>  (drawn ${fmt(info.render.triangles)})`],
      ['tris · room', `<b${warn(room.tri, BUD.room)}>${fmt(room.tri)}</b> / ${fmt(BUD.room)}`],
      ['tris · board', `<b${warn(board.tri, BUD.board)}>${fmt(board.tri)}</b> / ${fmt(BUD.board)}`],
      ['fx', fxOn ? (fxBad ? '<b style="color:#ff8a7a">failed → off</b><br><span style="font-size:10px;white-space:normal;word-break:break-all">' + fxErr.replace(/[<>&]/g, ' ').slice(0, 260) + '</span>' : fxS ? '<b>on</b>' : 'on (not this view)') : 'off'],
      ['tris · other', `<b>${fmt(idle ? 0 : Math.max(0, all.tri - room.tri - board.tri))}</b>  (景色・駒台など)`],   // (2026-12-07 ユーザー：盤の数に対してシーンが多い → what is neither the room nor the board: a game's own scenery (フリックリンクスの景色) and the like)
      ['meshes', `scene ${all.mesh} · room ${room.mesh} · board ${board.mesh}` + (all.inst ? ` · inst ${all.inst}` : '')],
      ['points / lines', fmt(all.pts)],
      ['draw calls', String(z0(info.render.calls))],
      ['lights', `${lights} (${shadows} with shadow)`],
      ['geom / tex', `${info.memory.geometries} / ${info.memory.textures}`],
      ['programs', String((info.programs || []).length)],
      ['', ''],
      ['fps', idle ? '0 (停止中)' : dbgFps ? dbgFps.toFixed(0) : '-'],
      ['canvas', `${Math.round(sz.x)}×${Math.round(sz.y)} @${dpr.toFixed(2)}x · exp ${R.toneMappingExposure.toFixed(2)}`],
      ['camera', cam ? `fov ${cam.fov.toFixed(1)} · zoom ${zoom.toFixed(2)} · tilt ${tilt.toFixed(2)} · yaw ${(yaw % 6.283).toFixed(2)}` : '-'],
      ['gpu', (() => { try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)).slice(0, 48) : 'webgl' + (R.capabilities.isWebGL2 ? '2' : '1'); } catch (e) { return '-'; } })()],
    ];
    dbgEl.innerHTML = '<div class="t3dbg-h">3D DEBUG <span>I で閉じる</span></div>' + rows.map(([k, v]) => k ? `<div><i>${k}</i><span>${v}</span></div>` : '<hr>').join('');
  }
  function dbgTick(now) {   // called from the loop after each drawn frame
    if (!dbgOn) return; dbgFrames++; dbgLast = now; if (dbgIdle) { dbgIdle = false; dbgPaint(); }
    if (now - dbgT > 500) { dbgFps = dbgFrames * 1000 / (now - dbgT); dbgFrames = 0; dbgT = now; dbgPaint(); }
  }
  function dbgToggle(on) {
    dbgOn = on === undefined ? !dbgOn : !!on; try { sessionStorage.setItem('t3d-debug', dbgOn ? '1' : ''); } catch (e) {}
    if (dbgOn && !dbgEl) {
      const st = document.createElement('style'); st.textContent = '.t3dbg{position:fixed;left:10px;bottom:10px;z-index:2147483000;min-width:300px;max-width:min(440px,calc(100vw - 20px));padding:10px 12px;border-radius:10px;background:rgba(14,16,22,.82);color:#e8ecf4;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;pointer-events:none;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);box-shadow:0 4px 18px rgba(0,0,0,.3)}.t3dbg div{display:flex;gap:10px;justify-content:space-between}.t3dbg i{font-style:normal;color:#9aa6bc;white-space:nowrap}.t3dbg span{text-align:right}.t3dbg b{color:#fff}.t3dbg hr{border:0;border-top:1px solid rgba(255,255,255,.14);margin:5px 0}.t3dbg .t3dbg-h{font-weight:700;letter-spacing:.08em;color:#ffd27a;margin-bottom:4px}.t3dbg .t3dbg-h span{font-weight:400;color:#8a94a8;letter-spacing:0}';
      document.head.appendChild(st); dbgEl = document.createElement('div'); dbgEl.className = 't3dbg'; document.body.appendChild(dbgEl);
    }
    if (dbgEl) dbgEl.hidden = !dbgOn;
    clearInterval(dbgIv); dbgIv = 0;
    if (dbgOn) { dbgT = performance.now(); dbgFrames = 0; dbgIdle = false; dbgPaint(); kick(1200);
      dbgIv = setInterval(() => { const id = performance.now() - dbgLast > 700; if (id !== dbgIdle) { dbgIdle = id; if (id) dbgFps = 0; dbgPaint(); } }, 500); }   // (the loop sleeps when nothing changes: watch from outside it)
  }
  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.key !== 'i' && e.key !== 'I')) return;
    const t = e.target; if (t && t.closest && t.closest('input,textarea,select,[contenteditable],[contenteditable=""]')) return;
    if (!R) return; dbgToggle();
  });
  try { if (sessionStorage.getItem('t3d-debug')) setTimeout(() => R && dbgToggle(true), 500); } catch (e) {}
  setInterval(() => { if (dbgOn && performance.now() - dbgT > 1000) { dbgFps = 0; dbgT = performance.now(); dbgPaint(); } }, 1000);   // (the loop sleeps when nothing moves: keep the numbers fresh)

  // (2026-12-03) release(): everything the 3D holds is given back at once — the pictures' own canvases and bitmaps (emptied),
  // the textures and shapes (disposed), the WebGL context (lost), every canvas of the page (emptied). For a page that is being
  // left for good or put away on a phone (atlas/app.js goFull, atlas/skin/common.js): going to and fro between the portal and a
  // game within seconds, what the pages left behind added up and an iPhone 13 mini closed the third page for memory. The page
  // cannot draw after this; it is loaded anew if it is shown again.
  function release() {
    const seen = new Set();
    const zero = im => { if (!im || seen.has(im)) return; seen.add(im); try { if (typeof im.close === 'function') im.close(); else if (im.getContext) { im.width = im.height = 0; } } catch (e) {} };
    const tex = t => { if (t && t.isTexture) { zero(t.image); try { t.dispose(); } catch (e) {} } };
    try { if (scene) { scene.traverse(o => { try { if (o.geometry) o.geometry.dispose(); } catch (e) {} const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach(m => { try { for (const k in m) tex(m[k]); m.dispose(); } catch (e) {} }); }); tex(scene.environment); tex(scene.background); } } catch (e) {}
    try { for (const k in texCache) { const v = texCache[k]; tex(v && v.isTexture ? v : v && v.tex); } } catch (e) {}
    try { if (R) { R.renderLists && R.renderLists.dispose(); R.dispose(); R.forceContextLoss(); } } catch (e) {}
    try { document.querySelectorAll('canvas').forEach(c => { try { c.width = c.height = 0; } catch (e) {} }); } catch (e) {}
  }

  window.Table3D = { preContext, opaqueSort, hold, warm, fx: (on, P) => { fxOn = !!on; fxP = Object.assign({}, FXP0, P || {}); if (!fxOn) { fxOff(); fxBad = false; } kick(200); }, placesIn, solo, release, live: setLive, isLive: () => live, refit: () => { cw = ch = 0; resize(); }, prefetch, preUpload, unprepare, swap, swapCancel, drawNow, redraw, placeOff: PLACE_OFF, fitRect, modelRect, _texT: texT, _texCache: texCache, _texFile: texFile, decoOn, boSet: on => { BO_OK = !!on; bo.key = ''; kick(400); }, vpSet: on => { VP_OK = !!on; vp.key = vp.pend = ''; kick(400); }, shadowEvery: n => { n = n | 0; if (n === shEvery) return; shEvery = n; shN = 0; if (!(n > 1) && R) { R.shadowMap.autoUpdate = !R.__skinPage; R.shadowMap.needsUpdate = true; } }, debug: dbgToggle, TABLES, placeMon, setTable, table: () => tableStyle, setBright, bright: () => bright, turn, museum, setShift, quiet, setTimeOfDay, timeOfDayPick: todPick, share, lp, ktx2: ktx2g, ktxOr, _ktxKeys: ktxKeys, mergeStatic, _scene, lite: LITE, coarse: COARSE, texScale, _dbg, snap, fit, focus, kick, align, reveal, planks, felt, setInset, cloth, wasDrag, prepare, canvasTex, wood, woodTop, makeNoise, RB, RT, grid, tatami: () => tatamiTex(), stone, project, mount, show, play, pick, MODELS, M, mesh, bevelDisc, rvDisc, rvMats, disc, cellPos, contact, ok: () => !!R, renderer: () => R, floorImage };
})();
