/* BITBOX — the games in the hall, and the loader. claude/bitbox-spec.md §1.
   The page plays one game at a time: ?g=<id> picks it (else the last one played, else the first in the list); only that
   game's scripts are loaded, then app.js starts. To add a game: make games/<id>/ (BB.add(game) at the end of its game
   script) and add one line here. When a game's files change, bump their ?v= here.
   ori: 'yoko' (320×240, 4:3) or 'tate' (240×320, 3:4). title: as printed on the marquee (arcade English).
   dev: true — still being made: not in the hall's list (open it with ?g=<id>), never picked as the last game played. */
window.BB_LIST = [
  { id: 'mochi', ori: 'yoko', title: 'PETTANTAN!', files: ['games/mochi/sprites.js?v=17', 'games/mochi/physics.js?v=12', 'games/mochi/stages.js?v=9', 'games/mochi/music.js?v=16', 'games/mochi/jpfont.js?v=7', 'games/mochi/game.js?v=41', 'games/mochi/cab/art.js?v=2', 'games/mochi/cab/cabinet.js?v=7'] },
  { id: 'roller', dev: true, ori: 'yoko', title: 'ROLLER BLAZE', files: ['games/roller/i18n.js?v=1', 'games/roller/sprites.js?v=2', 'games/roller/physics.js?v=2', 'games/roller/stages.js?v=3', 'games/roller/music.js?v=2', 'games/roller/game.js?v=4', 'games/roller/cab/art.js?v=1', 'games/roller/cab/cabinet.js?v=1'] },
  { id: 'sonar', dev: true, ori: 'yoko', title: 'DEEP SONAR', files: ['games/sonar/sprites.js?v=2', 'games/sonar/stages.js?v=2', 'games/sonar/music.js?v=2', 'games/sonar/scenery.js?v=1', 'games/sonar/game.js?v=3', 'games/sonar/i18n.js?v=2'] },
  { id: 'fizz', dev: true, ori: 'yoko', title: 'FIZZ FORCE', files: ['games/fizz/sprites.js?v=1', 'games/fizz/physics.js?v=1', 'games/fizz/stages.js?v=1', 'games/fizz/music.js?v=1', 'games/fizz/i18n.js?v=1', 'games/fizz/game.js?v=2', 'games/fizz/cab/art.js?v=1', 'games/fizz/cab/cabinet.js?v=1'] },
  { id: 'ghost', dev: true, ori: 'yoko', title: 'GHOST TRAIN', files: ['games/ghost/sprites.js?v=1', 'games/ghost/physics.js?v=1', 'games/ghost/stages.js?v=2', 'games/ghost/music.js?v=1', 'games/ghost/jpfont.js?v=1', 'games/ghost/game.js?v=2', 'games/ghost/cab/art.js?v=1', 'games/ghost/cab/cabinet.js?v=1'] },
];
window.BB_APP = 'js/app.js?v=22';
(function () {
  'use strict';
  const ids = BB_LIST.map(g => g.id);
  let id = null;
  try { id = new URLSearchParams(location.search).get('g'); } catch (e) {}
  if (!ids.includes(id)) { try { id = localStorage.getItem('bitbox-last'); } catch (e) {} if (BB_LIST.some(g => g.id === id && g.dev)) id = null; }
  if (!ids.includes(id)) id = ids[0];
  try { localStorage.setItem('bitbox-last', id); } catch (e) {}
  window.BB_GAME = id;
  const files = BB_LIST.find(g => g.id === id).files.concat([BB_APP]);
  // one after another (each game script expects the ones before it), from this page's folder
  (function next(i) {
    if (i >= files.length) return;
    const s = document.createElement('script'); s.src = files[i]; s.async = false;
    s.onload = () => next(i + 1);
    s.onerror = () => { console.error('BITBOX: could not load ' + files[i]); next(i + 1); };
    document.body.appendChild(s);
  })(0);
})();
