; PETTANTAN! — Dango Collector (Famicom / NES, VRC6b, mapper 26). The arcade original is bitbox/games/mochi (MOCHI MOON).
.include "nes.inc"
.segment "HEADER"
  .byte "NES", $1A
  .byte 16              ; 16 x 16 KB PRG
  .byte 32              ; 32 x 8 KB CHR
  .byte $A2             ; mapper 26 = VRC6b (low nibble A), battery-backed PRG RAM
  .byte $10             ; mapper high nibble 1
  .byte 0, 0, 0, 0, 0, 0, 0, 0
.include "vars.s"
.include "core.s"
.include "sprite.s"
.include "level.s"
.include "stageload.s"
.include "player.s"
.include "sound.s"
.include "math.s"
.include "actors.s"
.include "game.s"
.include "draw.s"
.include "hud.s"
.include "bands.s"
.include "flow.s"
.include "bonus.s"
.include "save.s"
.include "pics.s"
.include "screens.s"
.include "boot.s"
.include "select.s"
.include "tut.s"
.include "main.s"
.include "music.s"
.include "gen/chr.inc"
.include "gen/stages.inc"
.include "gen/bg.inc"
.include "gen/tut.inc"
.segment "CHARS"
  .incbin "../build/chr.bin"
