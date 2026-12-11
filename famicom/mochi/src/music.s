; PETTANTAN! (Famicom) — the music banks: each carries the driver, the instruments and effects (at the same addresses
; in every bank) and its share of the songs (tools/build-music.js packs them). The NMI enters through the jump at $8000.
.segment "MUS0"
.scope m0
  jmp drv_tick
  MUS_SHARED
  .include "driver.s"
  MUS_SONGS0
.endscope
.if NMUSBANK > 1
.segment "MUS1"
.scope m1
  jmp drv_tick
  MUS_SHARED
  .include "driver.s"
  MUS_SONGS1
.endscope
.endif
.if NMUSBANK > 2
.segment "MUS2"
.scope m2
  jmp drv_tick
  MUS_SHARED
  .include "driver.s"
  MUS_SONGS2
.endscope
.endif
.if NMUSBANK > 3
.segment "MUS3"
.scope m3
  jmp drv_tick
  MUS_SHARED
  .include "driver.s"
  MUS_SONGS3
.endscope
.endif
