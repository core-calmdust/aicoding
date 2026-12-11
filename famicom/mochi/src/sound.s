; PETTANTAN! (Famicom) — sound: music and effects (2A03 + VRC6). Stubs until the driver is in.
SFX_JUMP   = 1
SFX_LAND   = 2
SFX_SPRING = 3
SFX_CLIMB  = 4
SFX_ONEUP  = 5
SFX_TICK   = 6
SFX_BONK   = 7
SFX_FAN    = 8
SFX_ITEM   = 9
SFX_DOOR   = 10
SFX_WARN   = 11
SFX_MOON   = 12
SFX_KICK   = 13
SFX_STUN   = 14
SFX_THROW  = 15
SFX_DIE    = 16
SFX_MOVE   = 17
SFX_SELECT = 18
SFX_COIN   = 19
SFX_DANGO0 = 20         ; .. 31
MUS_TITLE  = 1
MUS_START  = 2
MUS_ST1    = 3
MUS_SHRINE = 4
MUS_ST2    = 5
MUS_ST3    = 6
MUS_PALACE = 7
MUS_MISS   = 8
MUS_CLEAR  = 9
MUS_OVER   = 10
MUS_BONUS  = 11
MUS_ENTRY  = 12
MUS_ALLCLEAR = 13
MUS_TEMPO_UP = 1

.segment "FIXED"
snd_init:
snd_tick:
sfx:
mus_play:
mus_stop:
mus_pause:
mus_resume:
mus_tempo:
  rts
