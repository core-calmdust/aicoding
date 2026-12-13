/* BITBOX — the games in the hall, and the loader. claude/bitbox-spec.md §1.
   The page plays one game at a time: ?g=<id> picks it (else the last one played, else the first in the list); only that
   game's scripts are loaded, then app.js starts. To add a game: make games/<id>/ (BB.add(game) at the end of its game
   script) and add one line here. When a game's files change, bump their ?v= here.
   ori: 'yoko' (320×240, 4:3) or 'tate' (240×320, 3:4). title: as printed on the marquee (arcade English).
   dev: true — still being made: not in the hall's list (open it with ?g=<id>), never picked as the last game played.
   pics: the painted pictures (webp) its cab/cabinet.js loads, fetched early with its scripts (keep the ?v= in step). */
window.BB_LIST = [
<<<<<<< HEAD
  { id: 'mochi', ori: 'yoko', title: 'PETTANTAN!', files: ['games/mochi/sprites.js?v=17', 'games/mochi/physics.js?v=12', 'games/mochi/stages.js?v=9', 'games/mochi/music.js?v=16', 'games/mochi/jpfont.js?v=7', 'games/mochi/scenery.js?v=5', 'games/mochi/screens.js?v=2', 'games/mochi/game.js?v=52', 'games/mochi/select.js?v=1', 'games/mochi/cab/art.js?v=2', 'games/mochi/cab/cabinet.js?v=10', 'games/mochi/demo.js?v=1'] },
  { id: 'ghost', ori: 'yoko', title: 'GHOST TRAIN', files: ['games/ghost/sprites.js?v=9', 'games/ghost/physics.js?v=1', 'games/ghost/stages.js?v=5', 'games/ghost/music.js?v=2', 'games/ghost/jpfont.js?v=2', 'games/ghost/game.js?v=18', 'games/ghost/select.js?v=1', 'games/ghost/cab/art.js?v=7', 'games/ghost/cab/cabinet.js?v=9', 'games/ghost/demo.js?v=1'], pics: ['stella.webp?v=1'] },
  { id: 'sonar', ori: 'yoko', title: 'DEEP SONAR', files: ['games/sonar/sprites.js?v=2', 'games/sonar/stages.js?v=2', 'games/sonar/music.js?v=2', 'games/sonar/scenery.js?v=1', 'games/sonar/game.js?v=8', 'games/sonar/select.js?v=1', 'games/sonar/i18n.js?v=2', 'games/sonar/cab/cabinet.js?v=4', 'games/sonar/demo.js?v=1'] },
  { id: 'roller', dev: true, ori: 'yoko', title: 'ROLLER BLAZE', files: ['games/roller/i18n.js?v=1', 'games/roller/sprites.js?v=2', 'games/roller/physics.js?v=2', 'games/roller/stages.js?v=3', 'games/roller/music.js?v=2', 'games/roller/game.js?v=8', 'games/roller/select.js?v=1', 'games/roller/cab/art.js?v=1', 'games/roller/cab/cabinet.js?v=3', 'games/roller/demo.js?v=2'] },
  { id: 'shadow', dev: true, ori: 'yoko', title: 'SHADOWPLAY', files: ['games/shadow/sprites.js?v=1', 'games/shadow/physics.js?v=2', 'games/shadow/stages.js?v=2', 'games/shadow/music.js?v=2', 'games/shadow/game.js?v=6', 'games/shadow/select.js?v=1'] },
  { id: 'fizz', dev: true, ori: 'yoko', title: 'FIZZ FORCE', files: ['games/fizz/sprites.js?v=1', 'games/fizz/physics.js?v=2', 'games/fizz/stages.js?v=2', 'games/fizz/music.js?v=2', 'games/fizz/i18n.js?v=3', 'games/fizz/game.js?v=9', 'games/fizz/select.js?v=1', 'games/fizz/cab/art.js?v=2', 'games/fizz/cab/cabinet.js?v=5', 'games/fizz/demo.js?v=1'] },
  { id: 'zeppelin', ori: 'yoko', title: 'IRON ZEPPELIN', files: ['games/zeppelin/sprites.js?v=2', 'games/zeppelin/stages.js?v=8', 'games/zeppelin/scenery.js?v=7', 'games/zeppelin/music.js?v=22', 'games/zeppelin/game.js?v=26', 'games/zeppelin/select.js?v=1', 'games/zeppelin/bosses.js?v=10', 'games/zeppelin/i18n.js?v=2', 'games/zeppelin/jpfont.js?v=2', 'games/zeppelin/cab/art.js?v=3', 'games/zeppelin/cab/cabinet.js?v=5', 'games/zeppelin/demo.js?v=1'], pics: ['vera.webp?v=1', 'vera-bust.webp?v=1', 'crew.webp?v=1', 'chute.webp?v=1', 'rocketeer.webp?v=1'] },
  { id: 'tatan', ori: 'yoko', title: 'PETTATATAN!', files: ['games/tatan/i18n.js?v=2', 'games/tatan/sprites.js?v=1', 'games/tatan/physics.js?v=3', 'games/tatan/stages.js?v=6', 'games/tatan/music.js?v=2', 'games/tatan/jpfont.js?v=2', 'games/tatan/game.js?v=10', 'games/tatan/select.js?v=1', 'games/tatan/bosses.js?v=2', 'games/mochi/cab/art.js?v=2', 'games/tatan/cab/art.js?v=1', 'games/tatan/cab/cabinet.js?v=2', 'games/tatan/demo.js?v=1'] },
  { id: 'hook', dev: true, ori: 'tate', title: 'HOOK & LADDER', files: ['games/hook/sprites.js?v=1', 'games/hook/stages.js?v=3', 'games/hook/scenery.js?v=1', 'games/hook/music.js?v=5', 'games/hook/game.js?v=7', 'games/hook/draw.js?v=7', 'games/hook/screens.js?v=4', 'games/hook/bosses.js?v=2', 'games/hook/gimmicks.js?v=1', 'games/hook/i18n.js?v=1', 'games/hook/jpfont.js?v=5', 'games/mochi/cab/art.js?v=2', 'games/hook/cab/art.js?v=1', 'games/hook/cab/cabinet.js?v=1', 'games/hook/select.js?v=1'] },
  { id: 'flare', dev: true, ori: 'tate', title: 'FLARE DIVE', files: ['games/flare/i18n.js?v=2', 'games/flare/sprites.js?v=2', 'games/flare/physics.js?v=2', 'games/flare/stages.js?v=3', 'games/flare/music.js?v=2', 'games/flare/game.js?v=7', 'games/flare/bosses.js?v=2', 'games/flare/gloom.js?v=1', 'games/flare/screens.js?v=5', 'games/mochi/cab/art.js?v=2', 'games/flare/cab/art.js?v=1', 'games/flare/cab/cabinet.js?v=1', 'games/flare/demo.js?v=1', 'games/flare/select.js?v=1'] },
  { id: 'wreck', dev: true, ori: 'tate', title: 'DEMOLITION DROP', files: ['games/wreck/i18n.js?v=2', 'games/wreck/sprites.js?v=4', 'games/wreck/physics.js?v=1', 'games/wreck/stages.js?v=1', 'games/wreck/music.js?v=3', 'games/wreck/scenery.js?v=3', 'games/wreck/game.js?v=7', 'games/mochi/cab/art.js?v=2', 'games/wreck/cab/art.js?v=1', 'games/wreck/cab/cabinet.js?v=1', 'games/wreck/demo.js?v=1', 'games/wreck/select.js?v=1'] },
  { id: 'rapid', dev: true, fv: 2, ori: 'tate', title: 'RAPID RAFTERS', files: ['games/rapid/i18n.js?v=2', 'games/rapid/sprites.js?v=1', 'games/rapid/river.js?v=3', 'games/rapid/stages.js?v=3', 'games/rapid/music.js?v=2', 'games/rapid/view.js?v=1', 'games/rapid/game.js?v=5', 'games/rapid/bosses.js?v=2', 'games/rapid/screens.js?v=4', 'games/mochi/cab/art.js?v=2', 'games/rapid/cab/art.js?v=1', 'games/rapid/cab/cabinet.js?v=2'] },
  { id: 'convoy', dev: true, ori: 'tate', title: 'CONVOY KING', files: ['games/convoy/sprites.js?v=1', 'games/convoy/stages.js?v=2', 'games/convoy/scenery.js?v=1', 'games/convoy/music.js?v=1', 'games/convoy/game.js?v=5', 'games/convoy/bosses.js?v=2', 'games/convoy/screens.js?v=4', 'games/convoy/i18n.js?v=3', 'games/convoy/jpfont.js?v=2', 'games/convoy/demo.js?v=2', 'games/convoy/cab/art.js?v=1', 'games/convoy/cab/cabinet.js?v=2'] },
=======
  { id: 'mochi', ori: 'yoko', title: 'PETTANTAN!', files: ['games/mochi/sprites.js?v=17', 'games/mochi/physics.js?v=12', 'games/mochi/stages.js?v=9', 'games/mochi/music.js?v=16', 'games/mochi/jpfont.js?v=7', 'games/mochi/scenery.js?v=5', 'games/mochi/screens.js?v=2', 'games/mochi/game.js?v=53', 'games/mochi/select.js?v=1', 'games/mochi/cab/art.js?v=2', 'games/mochi/cab/cabinet.js?v=10', 'games/mochi/demo.js?v=1'] },
  { id: 'ghost', ori: 'yoko', title: 'GHOST TRAIN', files: ['games/ghost/sprites.js?v=9', 'games/ghost/physics.js?v=1', 'games/ghost/stages.js?v=5', 'games/ghost/music.js?v=2', 'games/ghost/jpfont.js?v=2', 'games/ghost/game.js?v=19', 'games/ghost/select.js?v=1', 'games/ghost/cab/art.js?v=7', 'games/ghost/cab/cabinet.js?v=9', 'games/ghost/demo.js?v=1'], pics: ['stella.webp?v=1'] },
  { id: 'sonar', ori: 'yoko', title: 'DEEP SONAR', files: ['games/sonar/sprites.js?v=2', 'games/sonar/stages.js?v=2', 'games/sonar/music.js?v=2', 'games/sonar/scenery.js?v=1', 'games/sonar/game.js?v=9', 'games/sonar/select.js?v=1', 'games/sonar/i18n.js?v=2', 'games/sonar/cab/cabinet.js?v=4', 'games/sonar/demo.js?v=1'] },
  { id: 'roller', dev: true, ori: 'yoko', title: 'ROLLER BLAZE', files: ['games/roller/i18n.js?v=1', 'games/roller/sprites.js?v=2', 'games/roller/physics.js?v=2', 'games/roller/stages.js?v=3', 'games/roller/music.js?v=2', 'games/roller/game.js?v=9', 'games/roller/select.js?v=1', 'games/roller/cab/art.js?v=1', 'games/roller/cab/cabinet.js?v=3', 'games/roller/demo.js?v=2'] },
  { id: 'shadow', dev: true, ori: 'yoko', title: 'SHADOWPLAY', files: ['games/shadow/sprites.js?v=1', 'games/shadow/physics.js?v=2', 'games/shadow/stages.js?v=2', 'games/shadow/music.js?v=2', 'games/shadow/game.js?v=7', 'games/shadow/select.js?v=1'] },
  { id: 'fizz', dev: true, ori: 'yoko', title: 'FIZZ FORCE', files: ['games/fizz/sprites.js?v=1', 'games/fizz/physics.js?v=2', 'games/fizz/stages.js?v=2', 'games/fizz/music.js?v=2', 'games/fizz/i18n.js?v=3', 'games/fizz/game.js?v=10', 'games/fizz/select.js?v=1', 'games/fizz/cab/art.js?v=2', 'games/fizz/cab/cabinet.js?v=5', 'games/fizz/demo.js?v=1'] },
  { id: 'zeppelin', ori: 'yoko', title: 'IRON ZEPPELIN', files: ['games/zeppelin/sprites.js?v=2', 'games/zeppelin/stages.js?v=8', 'games/zeppelin/scenery.js?v=7', 'games/zeppelin/music.js?v=21', 'games/zeppelin/game.js?v=27', 'games/zeppelin/select.js?v=1', 'games/zeppelin/bosses.js?v=10', 'games/zeppelin/i18n.js?v=2', 'games/zeppelin/jpfont.js?v=2', 'games/zeppelin/cab/art.js?v=3', 'games/zeppelin/cab/cabinet.js?v=5', 'games/zeppelin/demo.js?v=1'], pics: ['vera.webp?v=1', 'vera-bust.webp?v=1', 'crew.webp?v=1', 'chute.webp?v=1', 'rocketeer.webp?v=1'] },
  { id: 'tatan', ori: 'yoko', title: 'PETTATATAN!', files: ['games/tatan/i18n.js?v=2', 'games/tatan/sprites.js?v=1', 'games/tatan/physics.js?v=3', 'games/tatan/stages.js?v=6', 'games/tatan/music.js?v=2', 'games/tatan/jpfont.js?v=2', 'games/tatan/game.js?v=11', 'games/tatan/select.js?v=1', 'games/tatan/bosses.js?v=2', 'games/mochi/cab/art.js?v=2', 'games/tatan/cab/art.js?v=1', 'games/tatan/cab/cabinet.js?v=2', 'games/tatan/demo.js?v=1'] },
  { id: 'hook', dev: true, ori: 'tate', title: 'HOOK & LADDER', files: ['games/hook/sprites.js?v=1', 'games/hook/stages.js?v=3', 'games/hook/scenery.js?v=1', 'games/hook/music.js?v=5', 'games/hook/game.js?v=7', 'games/hook/draw.js?v=8', 'games/hook/screens.js?v=4', 'games/hook/bosses.js?v=2', 'games/hook/gimmicks.js?v=1', 'games/hook/i18n.js?v=1', 'games/hook/jpfont.js?v=5', 'games/mochi/cab/art.js?v=2', 'games/hook/cab/art.js?v=1', 'games/hook/cab/cabinet.js?v=1', 'games/hook/select.js?v=1'] },
  { id: 'flare', dev: true, ori: 'tate', title: 'FLARE DIVE', files: ['games/flare/i18n.js?v=2', 'games/flare/sprites.js?v=2', 'games/flare/physics.js?v=2', 'games/flare/stages.js?v=3', 'games/flare/music.js?v=2', 'games/flare/game.js?v=7', 'games/flare/bosses.js?v=2', 'games/flare/gloom.js?v=1', 'games/flare/screens.js?v=6', 'games/mochi/cab/art.js?v=2', 'games/flare/cab/art.js?v=1', 'games/flare/cab/cabinet.js?v=1', 'games/flare/demo.js?v=1', 'games/flare/select.js?v=1'] },
  { id: 'wreck', dev: true, ori: 'tate', title: 'DEMOLITION DROP', files: ['games/wreck/i18n.js?v=2', 'games/wreck/sprites.js?v=4', 'games/wreck/physics.js?v=1', 'games/wreck/stages.js?v=1', 'games/wreck/music.js?v=3', 'games/wreck/scenery.js?v=3', 'games/wreck/game.js?v=8', 'games/mochi/cab/art.js?v=2', 'games/wreck/cab/art.js?v=1', 'games/wreck/cab/cabinet.js?v=1', 'games/wreck/demo.js?v=1', 'games/wreck/select.js?v=1'] },
  { id: 'rapid', dev: true, fv: 2, ori: 'tate', title: 'RAPID RAFTERS', files: ['games/rapid/i18n.js?v=2', 'games/rapid/sprites.js?v=1', 'games/rapid/river.js?v=3', 'games/rapid/stages.js?v=3', 'games/rapid/music.js?v=2', 'games/rapid/view.js?v=1', 'games/rapid/game.js?v=5', 'games/rapid/bosses.js?v=2', 'games/rapid/screens.js?v=5', 'games/mochi/cab/art.js?v=2', 'games/rapid/cab/art.js?v=1', 'games/rapid/cab/cabinet.js?v=2', 'games/rapid/select.js?v=1'] },
  { id: 'convoy', dev: true, ori: 'tate', title: 'CONVOY KING', files: ['games/convoy/sprites.js?v=1', 'games/convoy/stages.js?v=2', 'games/convoy/scenery.js?v=1', 'games/convoy/music.js?v=1', 'games/convoy/game.js?v=5', 'games/convoy/bosses.js?v=2', 'games/convoy/screens.js?v=5', 'games/convoy/i18n.js?v=3', 'games/convoy/jpfont.js?v=2', 'games/convoy/demo.js?v=2', 'games/convoy/cab/art.js?v=1', 'games/convoy/cab/cabinet.js?v=2'] },
>>>>>>> origin/main
];
// IRON ZEPPELIN's stage tunes, to compare (with ?g=zeppelin; the forms and bars are the same in all three):
// ?mus=old — as they were before 2026-12-13 (music-old.js); ?mus=new — the 12-13 rewrite of tunes and chords
// (music-new.js; こあ「元曲の良さもかなり消えてしまってる」, so it is not the default). The default music.js is the old
// tunes with the out-of-key notes of the counter-melody and the bass put right.
try { const mus = new URLSearchParams(location.search).get('mus'); if (mus === 'old' || mus === 'new') { const z = BB_LIST.find(g => g.id === 'zeppelin'); z.files = z.files.map(f => f.replace(/music\.js\?v=\d+/, 'music-' + mus + '.js?v=2')); } } catch (e) {}
window.BB_APP = 'js/app.js?v=45';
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
