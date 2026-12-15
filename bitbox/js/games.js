/* BITBOX — the games in the hall, and the loader. claude/bitbox-spec.md §1.
   The page plays one game at a time: ?g=<id> picks it (else the last one played, else the first in the list); only that
   game's scripts are loaded, then app.js starts. To add a game: make games/<id>/ (BB.add(game) at the end of its game
   script) and add one line here. When a game's files change, bump their ?v= here.
   ori: 'yoko' (320×240, 4:3) or 'tate' (240×320, 3:4). title: as printed on the marquee (arcade English).
   dev: true — still being made: not in the hall's list (open it with ?g=<id>), never picked as the last game played.
   alpha: true — open to play but still being made (こあ2 2026-12-13「他のゲームはアルファとして公開」): in the list like any other,
   its cabinet and its row in the game list carry the ALPHA mark (js/alpha.js). Take it off when the game is finished.
   pre: true — the same, one stage earlier: the PRE-ALPHA mark (こあ2 2026-12-15「既存のBitBoxでAlphaになってるタイトルは
   Preに変更」: every game that was alpha: true then is pre: true now).
   shelved: true — dropped (kept with dev: true so it stays off the hall, the shelf and NEW; the code is kept and still
   opens with ?g=<id> for reference). CONVOY KING: こあ2 2026-12-13「CONVOY KINGはボツにします」.
   res: [w, h] — a game on the 640×480 board (480×640 for TATE; こあ 2026-12-15「解像度は異例の640x480でやります」): the size
   of its screen, so its cabinet's tube and its tile are made that size before its scripts are in. Leave it out for 320×240.
   pics: the painted pictures (webp) its cab/cabinet.js loads, fetched early with its scripts (keep the ?v= in step). */
window.BB_LIST = [
  { id: 'mochi', ori: 'yoko', title: 'PETTANTAN!', files: ['games/mochi/sprites.js?v=37', 'games/mochi/physics.js?v=12', 'games/mochi/stages.js?v=10', 'games/mochi/music.js?v=18', 'games/mochi/jpfont.js?v=12', 'games/mochi/scenery.js?v=5', 'games/mochi/screens.js?v=11', 'games/mochi/game.js?v=80', 'games/mochi/select.js?v=2', 'games/mochi/cab/art.js?v=3', 'games/mochi/cab/cabinet.js?v=14', 'games/mochi/demo.js?v=1'] },
  { id: 'zeppelin', ori: 'yoko', title: 'IRON ZEPPELIN', files: ['games/zeppelin/sprites.js?v=6', 'games/zeppelin/stages.js?v=8', 'games/zeppelin/scenery.js?v=18', 'games/zeppelin/music.js?v=24', 'games/zeppelin/game.js?v=56', 'games/zeppelin/select.js?v=5', 'games/zeppelin/bosses.js?v=22', 'games/zeppelin/i18n.js?v=4', 'games/zeppelin/jpfont.js?v=5', 'games/zeppelin/cab/art.js?v=3', 'games/zeppelin/cab/cabinet.js?v=6', 'games/zeppelin/demo.js?v=1'], pics: ['vera.webp?v=1', 'vera-bust.webp?v=1', 'crew.webp?v=1', 'chute.webp?v=1', 'rocketeer.webp?v=1'] },
  { id: 'ghost', ori: 'yoko', title: 'GHOST TRAIN', files: ['games/ghost/sprites.js?v=10', 'games/ghost/physics.js?v=3', 'games/ghost/stages.js?v=20', 'games/ghost/music.js?v=4', 'games/ghost/jpfont.js?v=5', 'games/ghost/game.js?v=48', 'games/ghost/select.js?v=2', 'games/ghost/cab/art.js?v=7', 'games/ghost/cab/cabinet.js?v=11', 'games/ghost/demo.js?v=1'], pics: ['stella.webp?v=1'] },
  { id: 'sonar', pre: true, ori: 'yoko', title: 'DEEP SONAR', files: ['games/sonar/sprites.js?v=2', 'games/sonar/stages.js?v=2', 'games/sonar/music.js?v=2', 'games/sonar/scenery.js?v=1', 'games/sonar/game.js?v=13', 'games/sonar/select.js?v=2', 'games/sonar/i18n.js?v=2', 'games/sonar/cab/cabinet.js?v=4', 'games/sonar/demo.js?v=1'] },
  { id: 'roller', pre: true, ori: 'yoko', title: 'ROLLER BLAZE', files: ['games/roller/i18n.js?v=1', 'games/roller/sprites.js?v=2', 'games/roller/physics.js?v=2', 'games/roller/stages.js?v=3', 'games/roller/music.js?v=2', 'games/roller/game.js?v=12', 'games/roller/select.js?v=1', 'games/roller/cab/art.js?v=1', 'games/roller/cab/cabinet.js?v=3', 'games/roller/demo.js?v=2'] },
  { id: 'shadow', pre: true, ori: 'yoko', title: 'SHADOWPLAY', files: ['games/shadow/sprites.js?v=1', 'games/shadow/physics.js?v=2', 'games/shadow/stages.js?v=2', 'games/shadow/music.js?v=2', 'games/shadow/game.js?v=11', 'games/shadow/select.js?v=1'] },
  { id: 'fizz', pre: true, ori: 'yoko', title: 'FIZZ FORCE', files: ['games/fizz/sprites.js?v=1', 'games/fizz/physics.js?v=2', 'games/fizz/stages.js?v=2', 'games/fizz/music.js?v=2', 'games/fizz/i18n.js?v=3', 'games/fizz/game.js?v=13', 'games/fizz/select.js?v=1', 'games/fizz/cab/art.js?v=2', 'games/fizz/cab/cabinet.js?v=5', 'games/fizz/demo.js?v=1'] },
  { id: 'tatan', pre: true, ori: 'yoko', title: 'PETTATATAN!', files: ['games/tatan/i18n.js?v=2', 'games/tatan/sprites.js?v=11', 'games/tatan/physics.js?v=3', 'games/tatan/stages.js?v=6', 'games/tatan/music.js?v=2', 'games/tatan/jpfont.js?v=3', 'games/tatan/game.js?v=17', 'games/tatan/select.js?v=1', 'games/tatan/bosses.js?v=3', 'games/mochi/cab/art.js?v=3', 'games/tatan/cab/art.js?v=1', 'games/tatan/cab/cabinet.js?v=2', 'games/tatan/demo.js?v=1'] },
  { id: 'hook', pre: true, ori: 'tate', title: 'HOOK & LADDER', files: ['games/hook/sprites.js?v=1', 'games/hook/stages.js?v=3', 'games/hook/scenery.js?v=1', 'games/hook/music.js?v=5', 'games/hook/game.js?v=12', 'games/hook/draw.js?v=11', 'games/hook/screens.js?v=5', 'games/hook/bosses.js?v=2', 'games/hook/gimmicks.js?v=1', 'games/hook/i18n.js?v=1', 'games/hook/jpfont.js?v=6', 'games/mochi/cab/art.js?v=3', 'games/hook/cab/art.js?v=1', 'games/hook/cab/cabinet.js?v=1', 'games/hook/select.js?v=1'] },
  { id: 'flare', pre: true, ori: 'tate', title: 'FLARE DIVE', files: ['games/flare/i18n.js?v=3', 'games/flare/sprites.js?v=2', 'games/flare/physics.js?v=2', 'games/flare/stages.js?v=3', 'games/flare/gen.js?v=1', 'games/flare/music.js?v=2', 'games/flare/game.js?v=13', 'games/flare/bosses.js?v=3', 'games/flare/gloom.js?v=1', 'games/flare/screens.js?v=8', 'games/mochi/cab/art.js?v=3', 'games/flare/cab/art.js?v=1', 'games/flare/cab/cabinet.js?v=2', 'games/flare/demo.js?v=1', 'games/flare/select.js?v=3'] },
  { id: 'wreck', pre: true, ori: 'tate', title: 'DEMOLITION DROP', files: ['games/wreck/i18n.js?v=2', 'games/wreck/sprites.js?v=4', 'games/wreck/physics.js?v=1', 'games/wreck/stages.js?v=1', 'games/wreck/music.js?v=3', 'games/wreck/scenery.js?v=3', 'games/wreck/game.js?v=12', 'games/mochi/cab/art.js?v=3', 'games/wreck/cab/art.js?v=1', 'games/wreck/cab/cabinet.js?v=1', 'games/wreck/demo.js?v=1', 'games/wreck/select.js?v=1'] },
  { id: 'rapid', pre: true, fv: 2, ori: 'tate', title: 'RAPID RAFTERS', files: ['games/rapid/i18n.js?v=2', 'games/rapid/sprites.js?v=1', 'games/rapid/river.js?v=3', 'games/rapid/stages.js?v=4', 'games/rapid/music.js?v=2', 'games/rapid/view.js?v=2', 'games/rapid/game.js?v=10', 'games/rapid/bosses.js?v=2', 'games/rapid/screens.js?v=7', 'games/mochi/cab/art.js?v=3', 'games/rapid/cab/art.js?v=1', 'games/rapid/cab/cabinet.js?v=2', 'games/rapid/select.js?v=2'] },
  { id: 'broom', pre: true, ori: 'yoko', res: [640, 480], title: 'BROOM EXPRESS', files: ['games/broom/i18n.js?v=2', 'games/broom/jpfont.js?v=2', 'games/broom/art.js?v=1', 'games/broom/world.js?v=3', 'games/broom/props.js?v=3', 'games/broom/sky.js?v=1', 'games/broom/render.js?v=3', 'games/broom/faces.js?v=1', 'games/broom/music.js?v=4', 'games/broom/game.js?v=5', 'games/broom/screens.js?v=4', 'games/broom/tut.js?v=2', 'games/broom/select.js?v=1', 'games/broom/cab/art.js?v=2', 'games/broom/cab/cabinet.js?v=3'] },
  { id: 'snow', pre: true, gun: true, ori: 'yoko', title: 'SNOWBALL FRONT', res: [640, 480], files: ['games/snow/i18n.js?v=1', 'games/snow/pix.js?v=1', 'games/snow/sprites.js?v=1', 'games/snow/scenery.js?v=1', 'games/snow/stages.js?v=1', 'games/snow/music.js?v=1', 'games/snow/game.js?v=4', 'games/snow/draw.js?v=1', 'games/snow/bosses.js?v=1', 'games/snow/screens.js?v=2', 'games/snow/select.js?v=1', 'games/snow/cab/art.js?v=1', 'games/snow/cab/cabinet.js?v=1', 'games/snow/demo.js?v=2'] },
  { id: 'penguin', pre: true, ori: 'yoko', res: [640, 480], title: 'PENGUIN SLIDER', files: ['games/penguin/i18n.js?v=1', 'games/penguin/jpfont.js?v=1', 'games/penguin/art.js?v=1', 'games/penguin/world.js?v=1', 'games/penguin/props.js?v=1', 'games/penguin/sky.js?v=1', 'games/penguin/render.js?v=2', 'games/penguin/faces.js?v=1', 'games/penguin/music.js?v=1', 'games/penguin/game.js?v=3', 'games/penguin/screens.js?v=2', 'games/penguin/tut.js?v=1', 'games/penguin/select.js?v=1', 'games/penguin/cab/art.js?v=1', 'games/penguin/cab/cabinet.js?v=1'] },
  { id: 'sky', pre: true, ori: 'yoko', res: [640, 480], title: 'SKY PINBALL', files: ['games/sky/i18n.js?v=1', 'games/sky/jpfont.js?v=1', 'games/sky/art.js?v=1', 'games/sky/table.js?v=1', 'games/sky/render.js?v=1', 'games/sky/faces.js?v=1', 'games/sky/music.js?v=1', 'games/sky/game.js?v=3', 'games/sky/screens.js?v=2', 'games/sky/tut.js?v=1', 'games/sky/select.js?v=1', 'games/sky/cab/art.js?v=1', 'games/sky/cab/cabinet.js?v=1'] },
  { id: 'pancake', pre: true, ori: 'yoko', res: [640, 480], title: 'PANCAKE TOWER', files: ['games/pancake/i18n.js?v=1', 'games/pancake/jpfont.js?v=1', 'games/pancake/art.js?v=1', 'games/pancake/chars.js?v=1', 'games/pancake/scene.js?v=1', 'games/pancake/places.js?v=1', 'games/pancake/music.js?v=1', 'games/pancake/game.js?v=2', 'games/pancake/play.js?v=1', 'games/pancake/screens.js?v=1', 'games/pancake/tut.js?v=1', 'games/pancake/select.js?v=1', 'games/pancake/cab/art.js?v=1', 'games/pancake/cab/cabinet.js?v=1'] },
  { id: 'cart', pre: true, ori: 'yoko', res: [640, 480], title: 'CART RUSH', files: ['games/cart/i18n.js?v=1', 'games/cart/jpfont.js?v=1', 'games/cart/art.js?v=1', 'games/cart/world.js?v=1', 'games/cart/props.js?v=1', 'games/cart/sky.js?v=1', 'games/cart/render.js?v=1', 'games/cart/faces.js?v=1', 'games/cart/music.js?v=1', 'games/cart/game.js?v=3', 'games/cart/screens.js?v=2', 'games/cart/tut.js?v=1', 'games/cart/select.js?v=2', 'games/cart/cab/art.js?v=1', 'games/cart/cab/cabinet.js?v=1'] },
  { id: 'taxi', pre: true, ori: 'yoko', res: [640, 480], title: 'GHOST TAXI', files: ['games/taxi/i18n.js?v=1', 'games/taxi/jpfont.js?v=1', 'games/taxi/art.js?v=1', 'games/taxi/town.js?v=1', 'games/taxi/tex.js?v=1', 'games/taxi/sky.js?v=1', 'games/taxi/render.js?v=1', 'games/taxi/props.js?v=1', 'games/taxi/faces.js?v=1', 'games/taxi/music.js?v=1', 'games/taxi/game.js?v=2', 'games/taxi/screens.js?v=1', 'games/taxi/tut.js?v=1', 'games/taxi/select.js?v=1', 'games/taxi/cab/art.js?v=1', 'games/taxi/cab/cabinet.js?v=1'] },
  { id: 'handsup', dev: true, ori: 'yoko', title: 'HANDS UP!', files: ['games/handsup/i18n.js?v=1', 'games/handsup/art.js?v=3', 'games/handsup/stages.js?v=2', 'games/handsup/music.js?v=2', 'games/handsup/game.js?v=5', 'games/handsup/boss.js?v=1', 'games/handsup/screens.js?v=3'] },
  { id: 'zeroline', dev: true, ori: 'yoko', title: 'ZERO LINE', files: ['games/zeroline/i18n.js?v=1', 'games/zeroline/art.js?v=4', 'games/zeroline/stages.js?v=1', 'games/zeroline/music.js?v=1', 'games/zeroline/game.js?v=8', 'games/zeroline/boss.js?v=3', 'games/zeroline/screens.js?v=2'] },
  { id: 'storm', dev: true, ori: 'yoko', title: 'STORM HERDER', files: ['games/storm/i18n.js?v=1', 'games/storm/sprites.js?v=1', 'games/storm/stages.js?v=1', 'games/storm/music.js?v=1', 'games/storm/game.js?v=4', 'games/storm/select.js?v=2'] },
  { id: 'puffer', dev: true, ori: 'tate', title: 'PUFFER RISE', files: ['games/puffer/i18n.js?v=1', 'games/puffer/sprites.js?v=1', 'games/puffer/stages.js?v=1', 'games/puffer/physics.js?v=1', 'games/puffer/music.js?v=1', 'games/puffer/game.js?v=4', 'games/puffer/screens.js?v=3', 'games/puffer/select.js?v=2'] },
  { id: 'zenith', dev: true, ori: 'yoko', title: 'ZENITH GP', files: ['games/zenith/i18n.js?v=2', 'games/zenith/track.js?v=2', 'games/zenith/type.js?v=1', 'games/zenith/art.js?v=2', 'games/zenith/render.js?v=2', 'games/zenith/music.js?v=1', 'games/zenith/game.js?v=5', 'games/zenith/screens.js?v=4'] },
  { id: 'borrowed', dev: true, ori: 'yoko', title: 'BORROWED TIME', files: ['games/borrowed/i18n.js?v=1', 'games/borrowed/art.js?v=25', 'games/borrowed/stages.js?v=3', 'games/borrowed/music.js?v=2', 'games/borrowed/game.js?v=31', 'games/borrowed/boss.js?v=1', 'games/borrowed/screens.js?v=5', 'games/borrowed/tut.js?v=3', 'games/borrowed/select.js?v=3', 'games/borrowed/life.js?v=3'] },
  { id: 'closing', dev: true, ori: 'yoko', title: 'CLOSING TIME', files: ['games/closing/i18n.js?v=1', 'games/closing/art.js?v=1', 'games/closing/stages.js?v=1', 'games/closing/music.js?v=1', 'games/closing/game.js?v=4', 'games/closing/screens.js?v=2'] },
  { id: 'convoy', dev: true, shelved: true, ori: 'tate', title: 'CONVOY KING', files: ['games/convoy/sprites.js?v=1', 'games/convoy/stages.js?v=2', 'games/convoy/scenery.js?v=1', 'games/convoy/music.js?v=1', 'games/convoy/game.js?v=9', 'games/convoy/bosses.js?v=2', 'games/convoy/screens.js?v=6', 'games/convoy/i18n.js?v=3', 'games/convoy/jpfont.js?v=3', 'games/convoy/demo.js?v=2', 'games/convoy/cab/art.js?v=1', 'games/convoy/cab/cabinet.js?v=2', 'games/convoy/select.js?v=1'] },
];
// IRON ZEPPELIN's stage tunes, to compare (with ?g=zeppelin; the forms and bars are the same in all three):
// ?mus=old — as they were before 2026-12-13 (music-old.js); ?mus=new — the 12-13 rewrite of tunes and chords
// (music-new.js; こあ「元曲の良さもかなり消えてしまってる」, so it is not the default). The default music.js is the old
// tunes with a few rubs of the counter-melody and the bass put right (the chromatic leans are meant and stay).
try { const mus = new URLSearchParams(location.search).get('mus'); if (mus === 'old' || mus === 'new') { const z = BB_LIST.find(g => g.id === 'zeppelin'); z.files = z.files.map(f => f.replace(/music\.js\?v=\d+/, 'music-' + mus + '.js?v=2')); } } catch (e) {}
window.BB_APP = 'js/app.js?v=86';
(function () {
  'use strict';
  const ids = BB_LIST.map(g => g.id);
  let id = null;
  try { id = new URLSearchParams(location.search).get('g'); } catch (e) {}
  if (!ids.includes(id)) { try { id = localStorage.getItem('bitbox-last'); } catch (e) {} if (BB_LIST.some(g => g.id === id && g.dev)) id = null; }
  if (!ids.includes(id)) id = ids[0];
  try { localStorage.setItem('bitbox-last', id); } catch (e) {}
  window.BB_GAME = id;
  // BB_LOAD(id): a game's scripts, one after another (each expects the ones before it), each file once. The hall loads
  // the games beside the one played too (their cabinets stand in the row, and stepping to one switches without a reload)
  const done = new Set(), jobs = {};
  function script(src) {
    if (done.has(src)) return Promise.resolve();
    return new Promise(res => {
      const s = document.createElement('script'); s.src = src; s.async = false;
      s.onload = () => { done.add(src); res(); };
      s.onerror = () => { console.error('BITBOX: could not load ' + src); res(); };
      document.body.appendChild(s);
    });
  }
  // Opening the page with nothing cached (こあ 2026-12-12「新規にロードした際の読み込みが遅い」): the scripts run one after
  // another, but each used to be asked for only once the one before it had run — a round trip to the server per file,
  // some 40 files for the game and the four beside it. Every file of a game is now fetched at once, the moment the game
  // is asked for (<link rel=preload>); they still run in order, from the browser's cache.
  const pre = new Set();
  function preload(src) {
    if (done.has(src) || pre.has(src)) return; pre.add(src);
    const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = src; document.head.appendChild(l);
  }
  // and the printed cabinet's own files, which its cab/cabinet.js asks for only once it has run: the two print fonts
  // (cabfont-dela / cabfont-round beside it, ?v=1 or the entry's fv: keep it in step with cab/cabinet.js) and its painted pictures (pics: keep them in step with cab/cabinet.js)
  function preAsset(href, as) {
    if (pre.has(href)) return; pre.add(href);
    const l = document.createElement('link'); l.rel = 'preload'; l.as = as; l.href = href; if (as === 'font') { l.type = 'font/woff2'; l.crossOrigin = 'anonymous'; } document.head.appendChild(l);
  }
  const fetchAll = gid => {
    const e = BB_LIST.find(g => g.id === gid); if (!e) return;
    e.files.forEach(preload);
    const cab = e.files.find(f => /\/cab\/cabinet\.js/.test(f));
    if (cab) { const dir = cab.replace(/[^/]*$/, ''); for (const f of ['cabfont-dela', 'cabfont-round']) preAsset(dir + f + '.woff2?v=' + (e.fv || 1), 'font'); for (const f of e.pics || []) preAsset(dir + f, 'image'); }
  };
  let chain = Promise.resolve();   // one game at a time: BB.loading must name the game whose scripts are running
  window.BB_LOAD = gid => jobs[gid] || (jobs[gid] = chain = (fetchAll(gid), chain).then(async () => {
    const e = BB_LIST.find(g => g.id === gid); if (!e) return null;
    BB.loading = gid;
    for (const f of e.files) await script(f);
    BB.loading = null;
    return BB.GAMES.find(g => g.id === gid) || null;
  }));
  // games.js is read in the page's <head>: the game's files (and app.js) are fetched from the start, alongside three.js and
  // the rest, and run once the page's own scripts have (DOMContentLoaded; they need core.js)
  fetchAll(id); preload(BB_APP);
  const start = () => BB_LOAD(id).then(() => script(BB_APP));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
