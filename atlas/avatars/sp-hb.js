/* Avatar species — ヒット＆ブローのステージの仲間（2026-11-16, user: ステージ制にしてクリアしたらアトラモがもらえる）.
   Built with the bosses' builder (AtlasBoss3D.build → the body of atlas/avatars/boss/hitblow.js); each rank dresses up a little more.
   Earned on the stage map (atlas/games/hitblow.js GIFTS), not in the gacha or the shop.
   Rendered by atlas/tools/icons.html?kind=av&id=<sp>-<0..3> → images/atlas/av/<sp>-<0..3>.webp (256 px). */
(function () {
  'use strict';
  if (!window.Avatars3D || !window.AtlasBoss3D) return;
  const D = Avatars3D.define;
  // 2026-12-05 (ゴルフ水準への作り直し): the bodies ARE things of the game — ジェムニャン a cut jewel, ピンペン an answer pin, ナゾヌキ a magnifying
  // glass, キンコパン a safe's combination dial. The bodies live in atlas/avatars/boss/hitblow.js (loaded by sp-boss.js; tiers: R hat, SR outfit, SSR gold).
  const L = [['hbgem', 'cut', [0x3a4a9a, 0xf4f0ff, 0x7df3d2]], ['hbpin', 'pin', [0x22284a, 0xfbfaf4, 0xa6e81f]], ['hbsleuth', 'lens', [0x8a6a4a, 0xf4e6d0, 0x2b3683]], ['hbvault', 'safe', [0xf4f2ee, 0xffffff, 0xc38bff]]];
  L.forEach(([id, body, c]) => D(id, { name: { ja: id, en: id }, build: (o, t) => AtlasBoss3D.build({ m: { body, c, hc: [c[2]] }, rank: t / 3, game: 'hitblow' }, t), v: [{ acc: [] }, { acc: [] }, { acc: [] }, { acc: [], finish: 'none' }] }));
})();
