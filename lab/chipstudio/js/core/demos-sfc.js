/* BIT8YTE — the demo of the SFC / SNES (CS.DEMOS.sfc): electronica in the line of Saitone and toriena (こあ 2026-12-16),
   on the S-DSP's eight sample voices and its echo.
     SFC  GLASS ATRIUM  chiptronica, F minor, ≈ 129 BPM: glass pings that stutter, an octave-jumping synth bass, chopped
                        electric piano and choir, pumped strings, an octave grain, a sampled kit and the echo. The song
                        is the project as こあ tuned it (js/core/demo-atrium.js, CS.DEMO_ATRIUM); this file opens a copy. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.sfc = [{ id: 'atrium', title: 'Glass Atrium', genre: 'chiptronica', key: 'Fm', chip: 'S-DSP', make: () => JSON.parse(JSON.stringify(CS.DEMO_ATRIUM)) }];
})(typeof globalThis !== 'undefined' ? globalThis : this);
