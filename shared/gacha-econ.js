/* The shared gacha economy (2026-12-01) — まいにち数独（すぴーど数独も同じセーブ）・さんすうクロス・ひとふでライン.
   The three games share one coin wallet (まいにち数独's save + the ledger 'atlas-sudoku-ledger'), so every price, refund
   and coin reward lives here, in one place. Each game reads window.AtlasGachaEcon; nothing here touches storage except
   through the helpers the caller hands a save object to. Spec: claude/everyday-sudoku-economy.md.

   Usage (each game):
     const GE = window.AtlasGachaEcon;
     GE.COST / GE.COST10                     price of one pull / ten pulls (ten = SR or better guaranteed)
     GE.DUP_REFUND[rarity]                   coins back for a duplicate
     GE.ACH_REW[tier]                        achievement reward (tier 1 bronze … 4 purple)
     GE.rankRew(rank)                        (no longer an achievement since 2026-12-02 — kept to pay out the ones reached before)
     GE.COMPLETE_REW[rarity]                 catalogue reward for owning every character of a rarity
     GE.STAMP[k]                             daily stamp card, day k+1 of the 7-day round
     GE.streakBonus(days)                    % added to today's daily-puzzle coins (5% a day from day 2, max 50%)
     GE.free10.available(save)               true if this game's save has not used its free ten-pull yet
     GE.free10.use(save)                     marks it used (call BEFORE rolling, then persist the save)
     GE.free10.merge(a, b)                   for cloud sync: the merged value (used on either side = used)
   The free ten-pull is recorded in the caller's own save as save.f10 = { id: FREE10_ID, at: time }. A new FREE10_ID would
   hand everyone another one (a campaign); don't change it casually. */
(function () {
'use strict';
const FREE10_ID = '2026-12';
const used = s => !!(s && s.f10 && s.f10.id === FREE10_ID);
const E = {
  COST: 1000, COST10: 9000, STARTER: 2500,
  RATES: [['UR', .005], ['SSR', .025], ['SR', .09], ['R', .28], ['N', .6]],
  DUP_REFUND: { N: 80, R: 140, SR: 280, SSR: 480, UR: 1000 },
  ACH_REW: { 1: 400, 2: 1000, 3: 3000, 4: 9000 },
  // many small per-collection achievements (まいにち数独's 40 collections × 4): a lighter scale so they don't flood the wallet
  ACH_REW_SMALL: { 1: 150, 2: 400, 3: 1000, 4: 2500 },
  COMPLETE_REW: { N: 3000, R: 5000, SR: 9000, SSR: 15000, UR: 30000 },
  STAMP: [100, 100, 150, 100, 150, 200, 1000],
  STREAK_STEP: 5, STREAK_MAX: 50,
  LEDGER: 'atlas-sudoku-ledger',
  FREE10_ID,
  rankRew: r => !r ? 0 : r === 1 ? 15000 : r <= 3 ? 9000 : r <= 10 ? 4000 : r <= 50 ? 1500 : 0,
  streakBonus: days => Math.min(E.STREAK_MAX, Math.max(0, (days | 0) - 1) * E.STREAK_STEP),
  free10: {
    available: s => !used(s),
    use: s => { if (!s || used(s)) return false; s.f10 = { id: FREE10_ID, at: Date.now() }; return true; },
    merge: (a, b) => (used(a) ? a.f10 : used(b) ? b.f10 : (a && a.f10) || (b && b.f10) || undefined),
  },
};
window.AtlasGachaEcon = Object.freeze(E);
})();
