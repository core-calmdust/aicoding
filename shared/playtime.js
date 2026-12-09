/* プレイ時間の記録（2026-12-10、大百科の戦績「あそびの記録」のカレンダー・時間帯グラフ・プレイ時間用）。
   ゲームのページ（とポータル）で読み込むと、画面が見えていて、最後の操作から2分以内の間だけ、15秒ごとにそのゲームの時間を足す。
   localStorage 'atlas-time' = { <game id>: { d: { 'YYYY-MM-DD': 秒 }, h: { 0〜23: 秒 } } }（日はその端末の日付、h は時刻ごとの合計）。
   アカウントの同期では数の大きいほうを残す（shared/atlas-account.js の MERGE）。
   ゲーム id は <script src="../shared/playtime.js?v=N" data-g="<id>"> の data-g。ポータル（atlas/）は data-g なしで読み、
   遊んでいるゲームを AtlasPlaytime.who(() => id) で教える（3D卓・パズル・レッスンを開いている間だけ）。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.AtlasPlaytime) return;
  const KEY = 'atlas-time', TICK = 15, IDLE = 120e3;
  const sc = document.currentScript, gid = (sc && sc.dataset && sc.dataset.g) || '';
  let who = () => gid, last = Date.now();
  const poke = () => { last = Date.now(); };
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, poke, { passive: true, capture: true }));
  const ymd = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  function add(id, s) {
    try {
      const o = load(), g = o[id] && typeof o[id] === 'object' ? o[id] : (o[id] = {}), n = new Date(), k = ymd(n), h = n.getHours();
      g.d = g.d || {}; g.h = g.h || {};
      g.d[k] = (g.d[k] || 0) + s; g.h[h] = (g.h[h] || 0) + s;
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) {}
  }
  setInterval(() => {
    if (document.hidden || Date.now() - last > IDLE) return;
    let id = ''; try { id = who() || ''; } catch (e) {}
    if (id) add(id, TICK);
  }, TICK * 1000);
  window.AtlasPlaytime = {
    who: f => { if (typeof f === 'function') who = f; },
    read: id => { const g = load()[id]; return { d: (g && g.d) || {}, h: (g && g.h) || {} }; },
    total: id => { const g = load()[id]; return g && g.d ? Object.values(g.d).reduce((a, v) => a + (+v || 0), 0) : 0; },
  };
})();
