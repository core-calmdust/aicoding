; GHOST TRAIN (Super Famicom) — claude/sfc-ghost-spec.md
; One assembly unit: this file includes the others. Code runs in the FastROM banks $80-$83 with the data bank at $80
; (low RAM, the I/O registers and bank $80's ROM by absolute addresses; other ROM banks through long addresses).
; Every routine is called with JSL and returns with RTL, in 16-bit A and X unless it says otherwise.
.include "macros.inc"
.include "vars.inc"
.include "snd.inc"
.export Reset, NmiVec, IrqVec, EmptyVec

.segment "CODE"
.include "sys.s"
.include "layer.s"
.include "hdma.s"
.include "game.s"
.include "math.s"
.include "stage.s"
.include "spr.s"
.include "cart.s"
.include "play.s"
.include "beam.s"
.include "ghost.s"
.include "flow.s"
.include "hud.s"
.include "things.s"
.include "card.s"
.include "tally.s"
.include "scene.s"
.include "boss.s"
.include "storm.s"
.include "manor.s"
.include "enemy.s"
.include "story.s"
.include "snd.s"
