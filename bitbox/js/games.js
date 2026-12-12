/* BITBOX — the games in the hall, and the loader. claude/bitbox-spec.md §1.
   The page plays one game at a time: ?g=<id> picks it (else the last one played, else the first in the list); only that
   game's scripts are loaded, then app.js starts. To add a game: make games/<id>/ (BB.add(game) at the end of its game
   script) and add one line here. When a game's files change, bump their ?v= here.
   ori: 'yoko' (320×240, 4:3) or 'tate' (240×320, 3:4). title: as printed on the marquee (arcade English).
   dev: true — still being made: not in the hall's list (open it with ?g=<id>), never picked as the last game played. */
window.BB_LIST = [
  { id: 'mochi', ori: 'yoko', title: 'PETTANTAN!', files: ['games/mochi/sprites.js?v=17', 'games/mochi/physics.js?v=12', 'games/mochi/stages.js?v=9', 'games/mochi/music.js?v=16', 'games/mochi/jpfont.js?v=7', 'games/mochi/game.js?v=43', 'games/mochi/cab/art.js?v=2', 'games/mochi/cab/cabinet.js?v=8'] },
  { id: 'ghost', ori: 'yoko', title: 'GHOST TRAIN', files: ['games/ghost/sprites.js?v=7', 'games/ghost/physics.js?v=1', 'games/ghost/stages.js?v=5', 'games/ghost/music.js?v=2', 'games/ghost/jpfont.js?v=2', 'games/ghost/game.js?v=14', 'games/ghost/cab/art.js?v=7', 'games/ghost/cab/cabinet.js?v=8'] },
  { id: 'sonar', ori: 'yoko', title: 'DEEP SONAR', files: ['games/sonar/sprites.js?v=2', 'games/sonar/stages.js?v=2', 'games/sonar/music.js?v=2', 'games/sonar/scenery.js?v=1', 'games/sonar/game.js?v=4', 'games/sonar/i18n.js?v=2', 'games/sonar/cab/cabinet.js?v=2'] },
  { id: 'roller', dev: true, ori: 'yoko', title: 'ROLLER BLAZE', files: ['games/roller/i18n.js?v=1', 'games/roller/sprites.js?v=2', 'games/roller/physics.js?v=2', 'games/roller/stages.js?v=3', 'games/roller/music.js?v=2', 'games/roller/game.js?v=5', 'games/roller/cab/art.js?v=1', 'games/roller/cab/cabinet.js?v=2'] },
  { id: 'shadow', dev: true, ori: 'yoko', title: 'SHADOWPLAY', files: ['games/shadow/sprites.js?v=1', 'games/shadow/physics.js?v=2', 'games/shadow/stages.js?v=2', 'games/shadow/music.js?v=2', 'games/shadow/game.js?v=3'] },
  { id: 'fizz', dev: true, ori: 'yoko', title: 'FIZZ FORCE', files: ['games/fizz/sprites.js?v=1', 'games/fizz/physics.js?v=2', 'games/fizz/stages.js?v=2', 'games/fizz/music.js?v=2', 'games/fizz/i18n.js?v=3', 'games/fizz/game.js?v=5', 'games/fizz/cab/art.js?v=2', 'games/fizz/cab/cabinet.js?v=4'] },
  { id: 'zeppelin', ori: 'yoko', title: 'IRON ZEPPELIN', files: ['games/zeppelin/sprites.js?v=1', 'games/zeppelin/stages.js?v=6', 'games/zeppelin/scenery.js?v=4', 'games/zeppelin/music.js?v=10', 'games/zeppelin/game.js?v=12', 'games/zeppelin/bosses.js?v=6', 'games/zeppelin/i18n.js?v=2', 'games/zeppelin/jpfont.js?v=1', 'games/zeppelin/cab/art.js?v=2', 'games/zeppelin/cab/cabinet.js?v=2'] },
  { id: 'tatan', ori: 'yoko', title: 'PETTATATAN!', files: ['games/tatan/i18n.js?v=2', 'games/tatan/sprites.js?v=1', 'games/tatan/physics.js?v=3', 'games/tatan/stages.js?v=4', 'games/tatan/music.js?v=2', 'games/tatan/jpfont.js?v=2', 'games/tatan/game.js?v=4', 'games/tatan/bosses.js?v=1', 'games/mochi/cab/art.js?v=2', 'games/tatan/cab/art.js?v=1', 'games/tatan/cab/cabinet.js?v=1'] },
];
window.BB_APP = 'js/app.js?v=36';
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
  let chain = Promise.resolve();   // one game at a time: BB.loading must name the game whose scripts are running
  window.BB_LOAD = gid => jobs[gid] || (jobs[gid] = chain = chain.then(async () => {
    const e = BB_LIST.find(g => g.id === gid); if (!e) return null;
    BB.loading = gid;
    for (const f of e.files) await script(f);
    BB.loading = null;
    return BB.GAMES.find(g => g.id === gid) || null;
  }));
  BB_LOAD(id).then(() => script(BB_APP));
})();
