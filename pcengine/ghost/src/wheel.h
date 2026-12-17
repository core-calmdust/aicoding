/* GHOST TRAIN (PC Engine): the ferris wheel the ROM draws (wheel.c, page code bank 64: WH_BANK): its state, in o1 + 220 .. 255 (the
   screens that show it leave those alone). */
#pragma once
extern u8 o1[];
typedef struct {
  u16 b0, b1;        /* the two sets' first cells (multiples of 4) */
  u16 mask;          /* the sprites kept (bit 4 j + i) */
  s16 hx, hy;        /* the hub on the screen */
  u8 pal;            /* the sprite palette */
  u8 want;           /* the step to show (wh_pick) */
  u8 n;              /* the sprites kept */
  u8 shown, step[2]; /* the set shown; each set's step (255: none) */
  u8 job, phase;     /* the step being made (255: none), its phase */
  u8 slot[16];       /* each sprite's place in a set (255: not kept) */
  u8 lim;            /* wh_sat's most entries (wh_setup: all) */
  u8 until;          /* wh_work: phases while spent() + the phase's time < until (wh_setup: 100) */
} Wheel;
#define WH (*(Wheel *)(o1 + 220))
#define WH_FLIP (o1[219])   /* wh_pick turned to the other set this frame: until the blank it is still on the screen (wh_work waits) */
#define WH_SATN (o1[203])   /* the sprite tables yet to have the shown set's entries (wh_pick: 2 when it changes; front.c) */
#define WH_BANK 64   /* (page code: page 0 (SEL_PAGE, OP_PAGE) set while it runs; front.c wfar) */
void wh_setup(void), wh_pick(void), wh_work(void), wh_sat(void);   /* far(WH_BANK, …) */
