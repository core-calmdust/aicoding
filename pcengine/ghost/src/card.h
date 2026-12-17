/* GHOST TRAIN (PC Engine): what the stage card's two banks share (card.c, card2.c; included after their section
   pragmas). */
#pragma once
extern u8 o1[];
extern u16 slot_key[]; extern u8 slot_age[], hslot[], nslot, sc_nt; extern u16 sc_c0;
u16 spr_reserve(u8 n);
extern s16 colL, colR, col_top; extern u8 slL, job_step; void bg_redo(s16 c), bg_redo_rows(s16 c, u8 r0, u8 r1);

/* the card's state, in STAGE CLEAR's RAM (the two never run at once; the RAM is full): its numbers over the tally's
   values, its words over the tally's counts, its cell groups and a row's entries over the sign's cell lists */
typedef struct {
  u8 on;          /* 1 up, 2 gone (its columns being made again), 0 done */
  u8 n;           /* strips (letters + 2) */
  u8 ng, res;     /* cell groups (4 cells from a multiple of 4), cells reserved from the sprite cache */
  u8 again;       /* after a miss: lit at once */
  u8 redo;        /* the columns to make again (bit 0 colL, bit 1 colR) */
  u8 len, pw, ph; /* the words' letters; the board's size */
  u8 x0, nb;      /* (the strip being built: its first board x; the bulbs listed) */
  u8 *bp;         /* (the shapes being listed) */
  s8 sy;          /* (the sign's top on the screen this frame, -128 none: card3.c for card4.c) */
  u8 tw;          /* the ticket's width (card8.c) */
} Card;
_Static_assert(sizeof(Card) <= 16, "Card over the tally's values");
extern u16 sg_pair[], sg_one[];          /* (signvram.c: 13 each) */
#define CD (*(Card *)tally_v)
#define TXT ((char *)tally_c)            /* (16 bytes: STAGE r-ss, BONUS STAGE) */
#define GRP sg_pair                      /* (up to 11) */
#define P sg_one                          /* (a row's four planes) */
#define tk_tw CD.tw
#define X0 CD.x0                         /* (the strip's first board x) */
#define pw CD.pw
#define ph CD.ph
extern volatile u16 camx;

