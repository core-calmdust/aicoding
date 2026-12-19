# GHOST TRAIN — Super Famicom version (superfamicom/ghost/)

A Super Famicom / SNES ROM of BITBOX's GHOST TRAIN (`bitbox/games/ghost`, spec `bitbox-ghost-spec.md`). The ROM is built
from the browser game itself: tools run the game's own code in headless Chromium and convert what it draws (backgrounds,
sprites, the stage cards) and its numbers (courses, waves, items). When the browser game changes, re-running the tools
brings the ROM along. Status: in progress (see §12). Playable on the site's player at `arcade/retro/?g=ghost-sfc` (off the shelves: `dev`,
§13).

## 1. Build and test

- Assembler: ca65 / ld65 (apt `cc65`), 65816. No GPL code or libraries anywhere in the ROM or the tools.
- `NODE_PATH=$(npm root -g) node tools/extract.js` → `build/art/` (layers, worlds, courses from the browser game).
- `NODE_PATH=$(npm root -g) node tools/extract-cards.js` → `build/cards/` (the stage cards, §9).
- `node tools/pack.js [stage]` → `build/data.bin` + `build/data.inc` (data banks from $84). One stage only is quick for
  testing; all 16 take ~30 s and fill the 4 MB LoROM almost to the end (121 of 124 data banks).
- `sh build.sh` → `ghosttrain.sfc` (LoROM, FastROM, 4 MB). `DEFS="-D STAGE_TEST=n" sh build.sh` starts at stage n.
- Test runner: `tools/lakerun.c` = LakeSnes (MIT) with no window. `LAKE=<LakeSnes checkout> sh tools/run.sh plan.txt`.
  Plan lines: `frames buttons [png]` (buttons `BYESUDLRAXlr`, `-` none), `M <24-bit hex> <len> <file>` memory dump,
  `P <7Exxxx> <byte>` poke, `V <file>` VRAM+CGRAM+OAM dump (`tools/vview.js` draws a BG map from it). Labels for dumps are
  in `build/labels.txt`. `tools/dview.js` draws a packed layer straight from data.bin (checks the packing apart from the ROM).
- Timing check: write the V counter (`$2137` then `$213D` twice) to RAM at points of the main loop or the NMI and dump it.
  The CPU has only ~200 cycles a line; budget every per-frame loop.

## 2. Video memory

Screen 256×224: top HUD lines 0-15, world lines 16-214, separator 215, bottom HUD 216-223. Mode 1.

| VRAM (words) | Use |
|---|---|
| $0000-$0FFF | BG1-only tile slots 0-255 (slot 0 blank) |
| $1000-$1FFF | shared BG1/BG2 slots 256-511 (256 = BG2's blank tile 0) |
| $2000-$27FF | BG2 map 64×32 (rows 30-31 hold a stage card's caption) |
| $2800-$2FFF | shared slots 640-767 |
| $3000-$3FFF | shared slots 768-1023 |
| $4000-$4FFF | BG3 2bpp tiles: far + sky 1-415, HUD 416-511 |
| $5000-$57FF | BG1 map 64×32 |
| $5800-$5FFF | BG3 map 64×32 (rows 0-11 sky, 12-31 far; HUD in the right half's rows 0-2) |
| $6000-$7FFF | OBJ tiles 0-511 (8×8 / 16×16) |

OBJ tiles: 0-31 Stella, 32-63 cart, 64-95 arm, 96-127 ring slots, 128-287 ghost pool, 288-319 checkpoint, 320-377 small
tiles (pop font first), 384/386/388 the items' frames, 390-511 free.

CGRAM: 0-23 BG3 (6 palettes of 3), 24-31 HUD, 32-47 world (BG1), 48-127 BG2 (up to 5 palettes; 112-127 free unless
used), OBJ palettes 0-1 Stella, 2 cart, 3 arm, 4-5 ghosts (192-223, borrowed by a stage card), 6-7 items/effects/HUD.

## 3. Background layers (src/layer.s, tools/layers.js)

- A layer is cut into 8×8 tiles (deduped with flips) and stored per column: the rows that hold a tile. Only the columns
  on screen have their tiles in VRAM: a tile gets a slot from a free-slot stack when a column comes in (a count per slot,
  shared by every cell using it) and the slot is freed when the count drops to 0.
- World (BG1, one palette) scrolls with the camera; mid (BG2) at 0.35; far (BG3) at 0.15; sky (BG3 rows 0-11) fixed.
  The backdrop colour per line (the sky's bands) comes from HDMA (§5).
- The colour pass ① (こあ 2026-12-16): where the browser's skyBands lays flat bands with a 3-row dither between them, the
  backdrop goes through the bands' colours smoothly line by line (layers.js smoothSky: straight between the bands'
  middles, each line rounded to 5 bits; lines a theme painted over, and the indoor themes, keep theirs). What lies on
  the sky (layers.js reblendSky) is fitted to it: the faint pixels of a moon's halo are un-screened from the old band and
  screened onto the new line, drawn with the colours their 8×8 cell already has or left clear, ordered-dithered; the
  bands' dither leftovers and sky pixels of the old band's own colour are cleared. The scenery's mist uses the same
  gradient.
- The moon's halo (こあ 2026-12-17「月の周囲がモザイク状なのは治せますか？」; layers.js moonHalo, the moons of game.js):
  BG3 has 3 colours a tile, and the palettizer's nearest-of-its-own-colours made the halo blocks and stripes. Now three
  of BG3's six palettes are fixed for it: [h0 h1 h2] the outer halo, [h2 h3 D] the inner halo and the disc's edge cells,
  [h3 D E] the cells the disc fills (h0-h3: k-means of the halo; D, E: the disc's two colours). Each 8×8 cell takes the
  palette that suits it best, each pixel ordered-dithered (Bayer 4×4) between its two nearest (the clear backdrop is a
  shade too). The moon is moved by up to 4 px so the disc sits on whole cells (the grave's 16 px higher with the thin
  clouds right of x 140, so its disc stays above line 66 where the far strip, with its own parallax, takes the sky's
  rows over; the far strip gets the halo cut again on its own grid, 2 lines down). Pixels that are not the halo (per
  distance from the moon, far from the ring's median: bunting, clouds) are drawn on their nearest shade when it is
  close, else the cell is left to the palettizer. The palettizer keeps a block on a fixed palette there, and the tile
  merge (reduceTiles) weighs 2×2 means more than single pixels, so dithers of one shade merge first. OBJ VRAM is full,
  so no sprites for it.
  The halo fades out over the 16 lines above sky line 66 (ordered dither into the gradient) and has nothing below: below,
  the far strip's own parallax broke it off as the screen scrolled (こあ 2026-12-17「ズレ」; full-far stages need no cut).
  The grave's thin clouds across the moon (MOONS heal) came out as hard dark bars over a still disc: their pixels are
  taken back to the ring's light and the moon's face. The belfry's moon (stage 8) is raised 16 px the same way: its disc
  crossed line 66 and its lower slice slid against the upper as the screen scrolled (こあ 2026-12-18「月がスクロールでズレる」).
- The big top's canvas (tools/tent.js, こあ 2026-12-17「移植元と全く同じ背景じゃなくて良い…絵的に綺麗に」): the
  browser's fan of rays, fixed to the screen, did not fit BG3 (a seam where the scrolling far rows met the fixed sky, and
  the merge's red blocks). It is drawn again for the machine: upright stripes every 32 px (red with a lit and a shadowed
  fold, three tones by height; the dark ones clear for the backdrop's gradient), a valance of scallops with a gold rope,
  a few lamp dots, as one full far strip (stage flag 128, no fixed sky).
- The carousel of stage 2 (tools/carousel.js, こあ 2026-12-17「ボロく見えすぎる…SFCの絵として美しく」): baked from the
  browser into the full far strip it lost its colours to the merge (BG3: 3 of its 6 palettes are the moon's halo) and
  its haze became noise. It is drawn again in one fixed palette of its own (night, ivory, red — ivory, not gold, since
  こあ 2026-12-17「黄色ベースでレールとかぶって見づらい」: the rails are gold; pack.js gives it to the
  palettizer with the halo's): a red and gold cone of 12 wedges with dark seams, a scalloped valance, a row of lights,
  five golden horses with red manes on gold poles, the mirrored centre column, a skirt of bulbs; no haze. It stands at
  strip x 220, between the moon's two halos (a cell with both took one palette: a dark block), in front of the strip's
  trees. The helter-skelter is put on the same colours.
- A theme with no mid strip (mirror, circus) puts its far strip on BG2 at 4bpp with the far parallax (stage flag 4).
- The set pieces a ride passes (browser scenery.js, bitbox-ghost-spec §14.1; tools/extract-scenery.js takes each out as
  the browser draws it, mist and alpha included, into build/art): on those stages BG2 is one long strip (stage flag 8,
  ll_cyc 0), the 640-px mid picture repeated with the pieces baked in where the camera meets them. 'far' pieces go under
  the mid's picture, 'mid' (indoor) pieces over it; the mist's alpha is blended with the line's sky colour (or the mid's
  pixel) and dithered out where thin. A piece goes in only if BG1 + BG2 leave CONTINUE? / GAME OVER their 184 slots of
  stack 1 (575) at every camera place, merging alike tiles (reduceTiles, up to SCN_MAXE) where needed; the long mid uses
  BG palettes 3-6 (7 is the stage card's and the tally's). Today stages 7, 9-15 have all three, 16 (manor) none: its
  mid strip alone leaves no room. `SCN_DUMP=1 node tools/pack.js` writes build/art/<theme>-long.rgba to look at.
- `-D START_X=x -D START_RAIL=r` (test build) starts the cart at x on rail r.
- A column ahead (LayerAhead, every stage): a world column can take ~70 lines to bring in (a tile ~2.5: its slot, its
  upload queued), and two layers' in one frame dropped it. At the frame's end, with the time left (to line AH_END =
  206), the column after each layer's right edge comes in a few cells a frame (ah_c / ah_k, its map entries in ah_buf,
  queued whole when done); scrolling on then finds it in. At most 34 columns in (pack.js sizes the slots for 34). A
  column ahead that is no longer the next is taken out again (AhDrop: its first ah_k cells); the world's row window
  stepping updates its cells too, a jump drops it; the boss loop's shift needs nothing (its laps are copies).
- Worlds taller than the 32-row map (7 stages, up to 43 rows) keep a 32-row window around the camera: only rows
  `w_wt .. w_wt+31` are in the map; as the camera moves one row leaves and one comes in, across the resident columns
  (`RowWin`). A jump of 3+ rows drops and reloads the columns. Per map column RowWin keeps (bank $7F, $7FE100-$7FE4FF)
  the column's record (cp, its length) and the offsets of its first cell at or below the window's top and below its
  bottom, as of a window top: a step looks at one cell at each end instead of walking every cell (a tall column has
  40+; walking them took ~70% of a frame, こあ 2026-12-17「4連の敵などは遅延」). A column new to its map column, or
  numbers for another top, is counted once; RwInval forgets them all (a new world, the boss loop's shift). A step of one
  row waits for the frame's end when it has time (RowWinLate); two rows go at once.
- BG3's far and sky share one tile set, one lut and one pool (slots 1-415). Where the sky plus any 34-column far window
  would need more than 415 tiles, `reduceTiles` merges the most alike tiles (lossy; today clockwork, stars, storm and
  manor need it).
- An empty layer (no tiles) must not clear its lut (a loop of 0 would wipe bank $7F).
- Full far (stage flag 128, `<theme>-farfull` from extract.js): where the far picture reaches above the fixed sky's
  band and the sky is a wall, sky and far are one 640-px strip shown from the screen's top (map rows 4-31 = strip rows
  0-27; rows 0-3 are the HUD's; the sky layer keeps to rows 0-3; the sky band's HDMA entry gets the far's scroll,
  VOFS + 16). The wall is repeated by its own period (tunnel 32, halls 80, attic 320). The clockwork hall (browser PR
  6672/6682) lays in its great window (twice per 640), its gears (at parallax 0.08 / 0.12 in the browser: here placed
  at 640/600 and 640/760 of their spacing, still, the far ones at their 55 %), the well's pendulums and lanterns
  (`drawPit` at frame 0) and its dusty air. Before, these stages lost every far pixel above strip y 80 (the halls'
  windows, the tunnel's ribs, the attic's round window, the clock's window cut in two).
- The rides behind the far strip (browser drawWorld: drawFerris on the midway at parallax 0.08, the carousel's rides at
  0.13, the great wheel at 0.2, the cemetery gate at 0.25 in front of the far): extract.js bakes them still (frame 0)
  into the far strip at the far's 0.15, placed where the SFC's camera shows them mid-screen at the browser's camera
  (midway's wheel x 43, the carousel 180 and the helter-skelter 572 (the chair swing left out: the slots), the great
  wheel 141, the gate 187). The three that reach into the sky's band use a full far strip (stage flag 128) with the
  sky laid in by pack.js twice across the 640 (its moon's halo on the fixed shades, cut on the strip's grid): the sky
  and its moon drift at 0.15 there. Not in a lesson (stages 17-26 keep the fixed sky: the caption sits on it).
- The lake (browser PR 6670): the moon's road is drawn live in the browser (a soft column and glints, 'screen');
  extract.js bakes it into the sky at frame 150 (game.js's streak / softBlit / glow reached through page.js's source
  hook).
- The extract tools switch the text's canvas with `D.use` (BB.D.g is a getter: assigning it did nothing, and the
  fork signs' arrows were missing from the worlds).

## 4. Stage data (tools/pack.js)

Stage header, 64 bytes: 11 × 24-bit pointers (world, mid, far, sky, palettes, backdrop colours, rails, spawns,
checkpoints, items, waves), then words: 33 X0, 35 H, 37 goal, 39 x1, 41/43/45 cruise/fast/slow (8.8), 47 total ghosts,
49 flags (1 dark, 2 boss, 4 far strip on BG2, 8 long mid, bits 4-6 the boss, 128 full far), 51 bossX, 53 lap, 55 ghost kinds mask, 57 name (24-bit), 60 par.
Backdrop data: per entry CGADD, CGADD, colour (HDMA mode 3 indirect): black, the separator, 240 sky lines, then the
card caption band's colour '1' (offset 968).
The checkpoint list (a count, then x and rail y of each) is followed by the warning lamps by the broken rails (a count,
then x, y of each lamp's centre); `LampDraw` covers a lamp's head with the dark disc for the second half of each 32
frames (the world's picture is the lit lamp). Then the gaps (a count, x and x + w) and the BIG JUMP signs (a count,
x and y of the sign's foot: browser `L.dashes`, PR 6679).

BIG JUMP (browser PR 6679, stages 9-11): the wide gaps (80-88 px, `Track.big`) need → (full speed) and B held; the
course comes from the browser as it is, so nothing in the physics changed (checked on stage 9: holding → and taking
off from x 1107-1149 lands, as the browser's 1101-1146). The sign 200 px before the gap is in the world picture with
all its lights dark (extract.js copies a dark bulb / chevron over the ones frame 0 lights); `DashDraw` puts the lit
ones on as sprites: the marquee bulbs ((frame >> 2) + i) % 5 = 0 top and bottom (misc 'bulb', 2 × 1 '7') and the
chevron (frame >> 3) % 3 ('chev', 'l'). The sign's soft glow is baked at its mean (no pulse).

Wheel sparks (browser PR 6634): `WheelSparks` (play.s) when racing (vx > FAST − 0.15) or braking hard (←, vx > SLOW +
0.3) on the rail: 5 dots a wheel, born every 10 frames, the browser's paths; hsh from a 256-byte table. Colours '7',
'l', then 'm' (the browser's last 'n' is in no sprite palette); the wheels' glow is left out.

## 5. HDMA

Two table sets, built in the one not shown (`hd_set`) and handed over at NMI.

| Ch | Use |
|---|---|
| 1 | BG3 scroll per band (HUD, sky, far, HUD) |
| 2 | CGRAM writes: the bottom HUD's colours on lines 200-204; during a card palette 4 line by line |
| 3 | TM per band (HUD lines, world; a card's caption band) |
| 4 | backdrop colour per line (indirect into the stage's backdrop data) |
| 5 | window 1: the flashlight's cone |
| 6 | COLDATA (the flashlight's light); during a card BG2's scroll instead (the caption) |
| 7 | window 2: lets the HUD's sprites through on the HUD lines |

The flashlight (src/beam.s): the game's shapes (tools/beam.js encodeGame, 27 aims × 26 battery steps) hold per line a
window word (lo + 32, hi + 32) and the COLDATA pair already scaled for the browser's mean flicker (× 0.96). When the
whole cone is on screen across, a line is one 16-bit add of (lamp x − 32) × 257 plus a word copy (BeamBuild ~27 lines
for the longest beams, was ~115: the flashlight used to halve the frame rate); else each line is clamped. A dip of the
flicker (~3 % of frames) dims the copied colours through BEAM_DIP (m 31 → 27); the browser's slow ±3 % wobble (≤ 1
level) is left out.

NMI order matters: HUD colours (CGRAM 24-31), HDMA hand-over, CGRAM queue, OAM, VRAM queue. A CGRAM DMA still running
at line 0 is broken by channel 2/4's CGADD writes, so all CGRAM goes first. The VRAM budget per frame is 3000 bytes for
the layers less what a stage card queued.

NMI time (LakeSnes, `-D VPROF`): NMI starts at line 225, OAM is done by 230, and the VRAM queue costs about
0.42 line per entry (the CPU setting up each DMA) plus 1 line per 194 bytes; it must end by line ~259 or the top lines
of the next frame go black. So many small entries cost more than their bytes: the scenes (§9c, §9d) budget lines, not
bytes (cont.js NMI_LIM 27 lines). The queue loop runs with the direct page on $4300 (nmi_vqe = the end × 2, read
absolute). VMARK 20/21/23 mark the NMI's start, OAM's end and the queue's end; marks 16-19 are ScApply's.

## 6. Sprites

`SprPut` (t0 x, t1 y, t2 tile|attr, t3 size) for single sprites; `DrawFrame` for metasprites made by tools/sprpack.js
(16×16 pieces, a double row of 32 tiles per actor). 128 sprites, 32 per line, 34 8-pixel slivers per line: a card plus
the game's sprites stays within that on all stages (worst ~17 card sprites on a line).

CPU time (the main loop has ~254 lines, from ~232 after the NMI to 225): `DrawFrame` takes a fast way (no clipping,
no x bit 8, the size bits set a group of 4 at a time) when the actor is well inside the screen; `spr_m` says how far
its pieces reach (default 64: sprpack.js refuses pieces beyond −64 … +47; SPRM_16 the ghosts, SPRM_32 the cart; one
call). The HUD's sprites are copied from last frame's OAM entries while what they show is unchanged (hk_*). The ghosts'
bob uses the PPU's signed multiply (M7A/M7B, as the beam's Cross). Div16 uses the hardware divider for divisors < 256.
HUD (BG3) redraws only what changed: the battery bar is mixed from an empty and a full picture drawn at the stage's
start, numbers redraw only the changed characters (HudDiff, a neighbour each side for the dots that cross cells), and
the centre's HI-SCORE face is drawn and kept at the stage's start. Before these, holding the light lost ~3 % of frames
on a quiet stretch and 40 % with 12 ghosts, a checkpoint and sparks on screen; now 0 % and ~12 %.

## 7. Game rules

Follow the browser game (bitbox-ghost-spec.md). Extra lives at 50000, 250000, 500000, 750000 and 1000000, then no more (BCD in `LifeCheck`).

THUNDERHEAD's heart is bare only for STORM_OPEN = 48 frames (EASY 64) after each bolt it calls (storm.s th_op = ck_tt, as game.js B.open; こあ 2026-12-19「攻撃できる時間が長すぎる」). The pointer shows while th_op > 6; the heart blinks over its last 8 frames.

## 8. Flow

`StageBegin` (forced blank): load the stage, sprites, ghosts, items, HUD, the camera, then `ObjBackup` and
`CardStart(stage×2)`. A miss: forced blank, back to the checkpoint, `CardStart(stage×2+1)` (TRY AGAIN!). The intro lasts
the card's length + 19 frames (+60 after a miss), as the browser's 130 + E.

## 9. Stage cards (src/card.s, tools/cardcap.js, tools/cards.js)

- Capture: the browser's `drawIntro` is run frame by frame with a Proxy context that routes each drawing call to a group
  canvas by its line number in game.js: chain, board, peek, ticket, cond (the conductor), caption, plate. The groups'
  motions (drop, slide, out) are taken out and replayed by the ROM as offsets (`mot`).
- Conversion: each group is cut into 16×16 cells (sprites, palette 4 = board/ticket, 5 = chain/peek/conductor). Pieces
  that change are uploaded ahead of need into the borrowed sprite slots (`CARD_SLOTS`: ring slots, ghost pool, free
  rows, font row, spare pieces; the checkpoint's only for a stage's first card) with Belady eviction, ≤18 a frame.
- The marquee's bulbs are palette entries animated per frame (classes); palette 4 changes down the screen between the
  marquee's colours and the ticket's (channel 2, one colour a line).
- Caption: the browser's text in the G7 font as BG2 tiles on map rows 30-31 (two lines if wider than 240 px), shown in
  a band of colour '1' where TM shows only BG2's text lines (channel 6 sets BG2's scroll per line).
- Movie format: see the comment at `encode` in tools/cards.js (header 82 bytes).
- Drawing: only the shown cells (a list per group, kept by `CellSet`), with the data bank at $7E; ~100 sprites in ~40
  lines.
- The card is drawn first in OAM, so past 34 sprite tiles on a line the PPU drops ITS tiles (こあ 2026-12-18「カードの
  下側が崩れる」). CardFit (card.s, CODE1, after each frame's sprites) hides every later sprite on the rows of the wide
  groups shown (board, ticket, plate: their row counts in the group record's gd bits 2-4, tools/cards.js; card_b0/b1 the
  bands, merged where they meet so most cards test one run a sprite: ~9 lines with 20 sprites, no lag added).
- After a card: the ghost palettes, the pool and the font are put back (a copy taken at the stage's start, $7FC000).
- The conductor's CLICK! (browser x 255-301, past the ROM's x 32-287) is moved left to end at 255 and down 10, under
  the conductor and over the ticket's corner (tools/cards.js clickIn).
- The NEW ghost plate (stages 5, 7, 10, 11, 13, 14, 15; tools/cards.js prepPlate, plateBox, plateRecord; src/plate.s).
  All as sprites beside the marquee and the ticket it would take ~165 of the 128 (until 12-19 the marquee, its chains,
  the peeking ghost and the conductor rolled up 40 frames before it rose: こあ「上のゲームカードが消える」), so its box is
  BG2: map rows 0 … nr−1 (≤ 7; the mid's rows 0-11 are empty on every plate stage, its sky; pack.js checks the mid uses
  ≤ 4 BG palettes), palette 7 (its 15 colours: the words' and the box's keys in one order on every plate, PL_FIX, the
  portrait median-cut into the rest), priority. HDMA channel 6 shows them in a band of lines (BG2's scroll there:
  V = −band top − 1), and TM turns BG2 off on the lines where its own scroll would show those rows (PlHdma). The rows
  go into the map the frame before the plate shows (the movie's swap) and are cleared at the card's end (PlBgEnd);
  CardFit keeps the game's sprites off the band. Only the NEW! tag is sprites: the card's last group (its rows above
  the box and the pixels that blink), its motion card_pdy (the rise, the board's swing and exit, its own exit), OBJ
  palette 5 from its frame (P5b: the conductor's places). The peeking ghost goes in the chains' group (5 groups).
  ROM: the box's tiles (8×8, deduplicated with flips) in one pool shared by the 7 plates (208 tiles), each plate a
  record of its tiles' numbers, its map and its words' lines; the words are drawn by the ROM at the card's start
  (forced blank, ~4 frames): PlText lays the language's lines as dots (English in the arcade font, Japanese 16 high),
  PlShadow their shadow (+1, +1), and PlComp draws them into a copy of each cell's tile that has some (a slot of its
  own: ≤ 108). The plates (11.6 KB) are in CODE3's free room (build/plate.bin, PL_DATA), not the data banks (124 of
  124: ~4 KB free). The portrait in its window is a still (its frame furthest from the window's usual look).
  The ghosts' palettes come back the frame after the card ends.
- A lesson: its goal (tut.js TUT_TAB, game.js tutCheck: 0 reach the station, 1 catch n (of a kind or any), 2 a chain,
  3 the battery picked up, 4 the up rail), the ghosts it brings, no dying (Die returns once the lesson is OK), no tally, no jingles;
  OK! → the next lesson's card. State in $7FE7A0 (TUTB).
- The caption: the browser's English text ({J} = B, {F} = Y), wrapped at 29, drawn into BG3 tiles 288-447 (the
  lessons' sky and far stack is held to 1-287, pack.js checks; the Japanese box: §23) on the sky map's top rows with the priority bit,
  palette 7; it goes gold once OK. LESSON n: sprites from OBJ 448 (palettes 6 / 7 flashing); OK! / TRY AGAIN! pop
  from OBJ 480 (things.s PK_OK / PK_TRY).
- The HUD: TUTORIAL, the ten pips and n / 10 (TUT_HUD's top rows per lesson, OK or not), the battery as in play.
- The clear: TUTORIAL CLEAR! on BG3's right screen (rows 3-6, shown on lines 88-113 by an HDMA split), NOW PICK A MODE
  AND RIDE! as sprites, the sky put back, then the select.
- Bonus-stage checks are stage = 16 (not ≥ 16); GK_ORDER rows 33-42 are the lessons'; STAGE_MUS 17-26 MUS_ST1.
- Test: `DEFS="-D TUT_TEST=n" sh build.sh` (lesson n from 0); `node tools/pack.js 0,17,18` packs a list.

## 22. Motion and light by palette (src/lamps.s, src/beam.s StormSky / TopRun)

こあ 2026-12-17: rather than the split palettes, the stages' live effects done by palette writes and the colour window.

- **The storm's lightning (stage 12, index 11)**: browser drawAmbient flashes the top 120 lines with '4' at 35% when f % 211 < 10
  and (f % 211) % 4 < 2 (three short flashes). Here BeamBuild's tables (window 1 + COLDATA, the flashlight's) get, above
  the beam's first line, an entry lighting lines 16 to min(135, beam top) with COLDATA '4' × 0.35 (additive, CGWSEL's
  math inside window 1): the beam stays whole below. Not during THUNDERHEAD's own flash (th_fla).
- **The set pieces' bulbs**: tools/extract-scenery.js draws each piece's frames 1-255 and keeps the pixels with two
  looks (build/art/scenery-anim.json: x, y, the two colours, a 256-bit schedule). pack.js lampsOf picks the bulbs'
  cores (both opaque, the on look ≥ 140 luminance and ≥ 60 over the off, 2-9 pixels in a 2-3 px box, on 16-240 of 256
  frames), groups them by colour pair (1-2 schedules a pair, at most 6 entries a stage), and gives each class a colour of
  its own in the long mid's palettes (conv.js: entries 0x8000+ never merge with others; layers.js reduceTiles never
  merges tiles holding them). The halo pixels around a core are put to their dim look (a halo cannot blink). LAMPS: per
  stage a pointer to n, then per class on, off, the schedule (32 bytes), the CGRAM entries.
  lamps.s LampsStep (each game frame, not under the tally's palettes or CONTINUE?) writes a class's entries again
  (CgPush) when its bit for frame & 255 changes, only if the CGRAM queue (8) has room for them all, else next frame.
  The midway's string lights (browser drawAmbient 'midway', parallax 0.5): pack.js draws 7 strings across the mid's 640
  (at 0.35, strip y 42-55, empty there), their 3×3 bulbs on four pseudo colours by (i + k) % 4; the classes' pattern is
  the browser's chase ('l' when (i + k + (f >> 4)) % 4 = 0, else 'pmxC'), on stage 1, the bonus and the lessons.
  Stages with bulbs: 9 (ferris: the gate's flickering bulb and the lamp eyes, 2 classes) and 11 (pier: the strings of
  coloured lights, 6 classes, 8 entries). The others' live parts are swings, smooth glows or moving parts, not bulbs.


## 23. Japanese (src/jp.s, tools/jp.js, tools/ja.js; こあ 2026-12-17「はい。書き直しても良いです」)

- The language: SRAM byte 12 (SR_LANG: 0 not chosen, 1 English, 2 Japanese) → `jp_lang` ($7FE900) at the reset. While
  none is chosen the ROM's byte after the marker `GTLANG` (menu.s LangDef) decides; the site's player sets it from the
  site's language before the ROM starts (arcade/retro/app.js siteLang). The title's foot shows © on the left and
  SELECT: 日本語 / SELECT: ENGLISH on the right (tools/story.js langPics, ST_LANGR: rows 26-27 per language); SELECT
  swaps it and keeps it (story.s StLangSw, menu.s SrLang). Test: `DEFS="-D JA_TEST"` (Japanese whatever the SRAM).
- The glyphs: the browser's 16 × 16 font (bitbox/games/ghost/jpfont.js) plus the few the SFC's lines add
  (tools/jpextra.json, made by tools/jpfont.py from DotGothic16, OFL), only those the lines use: JP_FONT (32 bytes a
  code, 16 rows × 2 bytes; codes below JP_FULL0 are 8 wide). A full glyph is made 14 dots wide in its 16 (jp.js
  narrow: the two columns whose loss shows least, as the Famicom's jnarrow), so that on the 4:3 picture (dots 8:7
  wide) it looks square (こあ 2026-12-17). The lines are tools/ja.js: the browser's JA rewritten
  where the SFC's width needs it (story 15 wide letters a line, NEW plate 11, lessons 15, the cast's foot 11).
- Drawn by the ROM where the English would be (jp.s; buffers in the CONTINUE? scene's 4 KB, JPW):
  - story panels: JpLine into the English letters' BG3 tiles (from header +40, the lines' pointer +53), typed a letter
    a step as the English (StJa);
  - the stage card's caption: its own line on BG2 rows 30-31 (CapJa, CARD_JA);
  - the NEW plate: its words drawn into the box's BG2 tiles at the card's start (plate.s PlText, PlShadow, PlComp;
    §9), so one box serves both languages;
  - a lesson's caption: the box without words (TUT_CAPJ: its tiles, its map with the lines' cells), the lines drawn by
    JpLine (2bpp, 3 on 1) into the slots after the box's (TutJa);
  - the cast: the names drawn as their rows show (CastName: English with CvText, Japanese 16 high with CvJa, at the
    browser's y − 6), and the foot's まだ見ぬおばけが…！？ (CastMore).
- Not in Japanese (as on the SFC's screen the browser's are English, or too wide): the HUD, the tally, CONTINUE? /
  GAME OVER, the mode select, BEST 10, the name entry, the cast's descriptions.

## 24. Pause, debug mode, the miss's close-up, the boss after a miss (こあ 2026-12-17)

- Pause (src/pause.s): START in play puts PAUSE up in the screen's middle (five 16×16 sprites, tools/pause.js: the
  browser's G7 letters doubled, white over gold, a dark rim) over the held frame dimmed (こあ 2026-12-18「画面は暗くても
  文字だけは明るくてOK」): the colour math halves everything (add the fixed colour 0, half; the flashlight's channels 5/6
  off meanwhile) except OBJ palettes 0-3, which take no colour math: those are halved in CGRAM. The word is on one of
  them that no sprite on its lines uses (else 3), its four colours (palette 7's 'm' 'l' '7' '1') put in bright by HDMA
  channel 0 on lines 97-100 and halved again on 117-120 (set at the NMI's end, as the tally's). Lent and given back:
  OAM 0-4 and five 16×16 tile blocks that no sprite of the held frame shows (fixed tiles had shown as letters in the
  ghosts that used them), read back from VRAM in the vblank after a quiet NMI into $7FDA00. The held frame's uploads
  are not sent again (the NMI must end before the frame for channel 0).
- Debug mode (src/debug.s): SELECT + R on the title (not START: the site's player answers START itself; a SELECT pressed
  first had switched the language: back), and from any other screen too (こあ 2026-12-18「いつでも行けるように」:
  WaitFrame's DbgHook drops the stack, stops the sound and turns the screen off; EXIT goes to the title). A
  page on the menus' canvas: STAGE 1-16 / BONUS, MODE, ROUND, LIVES, NO MISS (ghosts and hazards do nothing, the cart
  jumps the gaps by itself), MUSIC / SOUND (B plays, A on MUSIC stops), START GAME, EXIT. Up / down, left / right,
  B, A back. State at $7FDE00 (kept until the power goes; GameStart takes the choices once, dbg_go).
- The miss's close-up (src/ouch.s, tools/ouch.js; こあ「正面の方に拡大しながら飛んでくる」「トロッコごと」): from 8
  frames into a miss that is not a fall, the cart with Stella's ouch pose on it (one 32 × 28 picture) turns and grows
  (16 frames, 1× → 2.4×, upright at the last; at most 24 pieces in tiles 0-95, so the cart, Stella and the arm are not
  drawn meanwhile; palettes 0-1 hers and 2 the cart's, a piece mixing them drawn once per palette, sprpack) as it
  flies to the screen's middle over 48 frames, hangs 24, then drops away. The size is the ROM's: about 28KB. DrawFrame's piece tiles go on by double rows past 16 pieces.
- With a boss up, the close-up takes back the spare boss slots in tiles 0-95 (boss.s BossOuchL: free slots there
  dropped, small pieces and body cells there evicted and queued again) — MR. MIDNIGHT's pieces and the close-up had
  drawn over each other (こあ 2026-12-18). Since the close-up's pieces start at tile 0 and a body cell there would only
  be moved once evicted, the boss's cells in tiles 0-95 move out at the miss's first frame instead (BossOuchP: each takes
  a new slot and is queued, the old tile showing until the copy lands). For room, the boss is lent, for the miss only,
  the ghost-pool slots of kinds with no live ghost (hazards kept) and the ring row (tiles 96-127): MR. MIDNIGHT had
  lost his face column for a few frames (こあ 2026-12-18「ミッドナイトは欠けてしまいます」).
- KING CUCKOO's cogs (4 sprites each) blinked when the line's sprites ran out and ShPose drew only part of one: the cog
  then keeps its last whole pose (ck_lp) and the partial sprites are hidden (こあ 2026-12-18「羽車が点滅」).
- THE MANOR's furniture wrecks the cart on the box x − 14 … x + 14 against the piece's x ± W/2, y − H + 2 … y (the
  browser's front x + 16 and top y − H, 2 dots in: the cart's picture ends at x + 14 and the pad is read a frame late
  here; こあ 2026-12-18「家具の当たり判定が大きいような」).
- A boss's lap shift (WorldShift) first takes out the columns coming in ahead (layer.s AhDropAll): one left part in
  came back over a column of other cells after the fall's skip ahead, and AhCells ran on through 64K cells (THE MANOR
  falling stopped the game ~7 s, at some places only; こあ 2026-12-18). AhCells never counts below none.
- The boss after a miss or a continue (every machine alike, claude/bitbox-ghost-spec.md): EASY and NORMAL keep what
  was taken and get a tenth of the most back (THE MANOR: a broken window stays broken, a whole one's light 75 → − 8,
  at bay the eye a tenth); ARCADE starts full (THE MANOR three windows, no light, the eye whole). A continue keeps the
  boss as it was (BossSnapL / BossKeepL; a fallen boss stays fallen). boss.s BossHeal.
- A miss (or a continue) after the boss fell starts again on the straight just before the station (goal − 90, the
  browser's spawnAt): pack.js gives a boss stage one more spawn (tools/course.js, the last one), flow.s SpawnAfterBossL
  picks it when bo_on = B_DEAD; the waves start from its x. Before, the cart went back to the checkpoint before the boss
  and rode every boss lap again with nobody there (~80 s; こあ 2026-12-18「ステージ8：ボス戦後に落ちてミスしたら永久ループ
  突入」, all four bosses). Check: `DEFS="-D STAGE_TEST=n -D BOSS_KILL=60"` (the boss falls 60 frames into the fight)
  and tools/bossmiss.c (STAGE CLEAR ~310 frames after the miss on stages 4, 8, 12, 16).
- GameStart clears what a screen left over when the debug mode starts a game from wherever it was (flow.s GameClearL:
  tut_on, tut_ban, tl_on, card_on, card_rst): from a lesson the game had gone on as TUTORIAL with no stage card.
- Stage 2's bandstand: its dome one green, its inside one dark (the dome's bulbs and the lattice's dither made a
  mosaic of BG3's palettes; こあ「モザイクになるようであれば一色の方がまだいい」); the helter-skelter's glow dots off.

## 25. Frames running late (こあ 2026-12-17「連続お化けで主に遅延する」)

- The SNES's CPU runs at 3.58 MHz at most (the ROM is FastROM from the start), and RAM at 2.68 MHz, so the busiest
  scenes (stage 11's popcorn with the firework shells, ghosts caught one after another) overran the frame.
- Sparks (things.s, the burst when a ghost is caught or a shell bursts): speed × 1.3 from a table (pack.js TAB_S13,
  as MulS16 by 333 gave), the angle by a running sum (one divide a burst), the life by a counter, the free slots
  searched on from the last: about a quarter of the time.
- The hazards' 8×8 pieces (enemy.s GxGo): tools/gx.js writes dx, dy + 128 and a set's tile already as its place in the
  set's VRAM (no SETT table), the OAM offset stays in X, oam_n once at the end.
- Shedding (flow.s): when an NMI went by while the frame ran (it is late), ld_shed ($7FDE82) is set for 90 frames;
  meanwhile the wheels' sparks rest, the burst sparks (things.s FxDraw) and a shell's burst dots (1 in 4) show by
  turns, and a shell's warning dashes half a frame each by turns (gx_half, $7FDE84, read by GxGo).
- Measured (NODIE, light by turns, 2400 frames): all stages 258 → 194 late frames; stage 11 66 → 42, stage 8 48 → 25
  (the rest of it the boss's load). The runs of late frames in stages 8 and 17 are loads, not play.
- The world's row window (layer.s RowWin): a row step looks at one cell each end of each column, by numbers kept per
  map column (RW_*). Those numbers are now made when a column comes in (RwNote from ColIn and AhCells, by halving:
  the cells stand by row), not all at once at the first row step after a long level stretch (that one step took a
  third of a frame). All stages 194 → 137 late frames (stage 5 12 → 2, stage 10 13 → 4, stage 13 10 → 1; the rest
  of stage 17's are a load behind a blank screen).
- Sparks' free-slot search checks the bound first (fx_hi follows fx_t: reading past it once let a burst run over
  the slots and stall the frame for ~17 frames at KING CUCKOO).
- When late: the sparks also step half the slots a frame each by turns at twice the step (FxStep), and the embers'
  tails rest (DrEmber). The pops' words go straight to the OAM when all of them is on screen (PopDraw), BCD digits by
  bytes (BcdToPd). A boss's pieces read the flip bits only for THE MANOR, and a missing piece is marked once a frame
  by its pc_used (no search of the list). All stages 137 → 111 late frames (stage 11 30 → 20, stage 8 33 → 19; of
  stage 17's 32, 27 are its load behind a blank screen, and each stage's first one or three are its own load).
- Fewer pictures where the SFC runs short (こあ 2026-12-17「絵は減らす方向で最適化して良い」): the embers have no tail,
  a hazard's sparks (HzSpk) are half the browser's, and while frames run late no new sparks start and the set pieces'
  bulbs (LampsStep) change every other frame. Faster, the same pictures: a pop's glyphs are made once when it comes
  (PopBuild → PC_G $7FDE88, 36 bytes a pop; PopDraw only places them), a column going out (ColOut) goes only through
  the world's cells in the row window (by halving) and no longer asks InWin of each, a burst's dots are placed only
  when drawn, SmallFree frees only as many slots as the missing pieces want, CacheInit clears pc_slot / pc_attr 16
  words a turn. All stages 111 → 91 late frames (stage 11 20 → 10, stage 8 19 → 13; still left: KING CUCKOO's cog
  aim making the cart's path at once after the loop's rewind, and the boss's first frames).

## 26. The BITBOX boot logo (src/boot.s, tools/boot.js; こあ 2026-12-18「bitboxロゴが入ってないのでなんとか入らないか」)

- The maker's logo and sound logo as the ROM starts (claude/bitbox-spec.md §1 起動ロゴ, bitbox/js/bootlogo.js): the
  same 166 frames, after the reset's loads (sys.s `jml BootLogo`, then StoryTitle). Any of A B X Y START skips it after
  its first 6 frames. Only at power-on / reset (GAME OVER goes back to the title). STORY_TEST / STAGE_TEST builds skip it.
- The dots: bootart.js size L (194×57) at the browser's place for 256×224 (X0 31, Y0 84). tools/boot.js (from pack.js)
  makes the tiles, palettes and every move's numbers (the fall, the pill's width, the dot's bounce, the dust, the warm-up
  box, the band's slant, the stars), so boot.s only looks them up.
- The pill: BG1 holds it whole, BG2 its right cap (the last 31 dots). While it grows, window 1 keeps BG1's left part and
  window 2 the cap after it; the landing's squash (t 44-47) is BG1/BG2's VOFS a line (HDMA channels 1 and 3, pointed at
  BG1VOFS / BG2VOFS for the logo only). A BG's line L shows its row L + 1 + VOFS (one line above a sprite's y).
- The cube (7 squashes), the letters, the i's dot, the dust and the stars are sprites (8×8 / 32×32, OBSEL $23); the
  trail is the cube in two darkened palettes (the browser's '3' at 45% / 22%). The letters flash white in OBJ palette 5.
- Light: the tube warming up adds the fixed colour to the backdrop inside a box (window 1 a line, HDMA channel 5); the
  band of light adds (4, 5, 10) to BG1 / BG2 / OBJ palettes 4-7 inside a slanted window (the browser's lit '1' exactly;
  white stays white). The flash (t 96-98) loads the lit palette into BG 0 and OBJ 4. The fade is INIDISP 15/11/8/4/0.
- The restart's jingle (after a miss, a continue) is song MUS_AGAIN, the browser's 'again' (bitbox-ghost-spec §10: the start jingle's ending alone, which ends inside the READY; こあ2 2026-12-18). With the boss gone StepIntro starts no stage song: the jingle rings on into the clear's.
- The ending's two panels (StoryEnding) and EASY's THE END (StoryTheEnd) play MUS_FIN, the browser's 'fin' (bitbox-ghost-spec §10: the ending tune once, its last chord dying away as the scene closes; こあ2 2026-12-19). THE END lasts END_T = 800 frames (tools/story.js; was 900). The parade keeps MUS_ENDING on its loop.
- The jingle is song MUS_BBLOGO, the arcade's bootsnd.js through the same converter (tools/sound.js; its instruments
  join the bank). Change bootsnd.js → pack again.
- On leaving, every register it used is set back to 0 and VRAM / CGRAM / OAM cleared (the reset's state), so the title
  loads as before. Checked against the browser's canvas frame by frame (/tmp: Playwright + the wasm core): identical but
  for a few dots of the cube's squash sampling and the band's soft edge.

## 27. The dark stages (src/beam.s DkSwap / DarkFix / DkGrey / MathRegs; こあ 2026-12-18「ステージ6などの暗いステージを暗くすることはできませんか？」, then「もう少しアーケードの感じに寄せられませんか」「敵やオブジェクトがはっきり見えて暗くなってる意味があまりない」)

- Stages 6 (the tunnel) and 15 (the attic), st_flags 1: the browser's drawDark (black at 0.86 with soft holes) as the
  colour math. Outside the holes the fixed colour DK_G (12 of 31; 4 before こあ 2026-12-19「もっと暗くできないか」) is subtracted and the result halved (CGADSUB DK_AD
  $F7: BG1-3, the backdrop and OBJ palettes 4-7). Halving stands in for the browser's multiply: the walls stay faintly
  there (subtracting 16 unhalved made them flat black), and ghosts, tickets, batteries and sparks (OBJ palettes 4-7)
  sink into the dark with the rest, about half bright as in the browser, where each ghost only has a faint glow hole.
  Stella, the cart and her arm are OBJ palettes 0-3, which the colour math never touches (always lit, as the browser's
  headlamp hole round her). Measured with DK_G 4: the world's mean luminance on stage 6 / 15 was ~4 / ~6-9 in the
  browser, ~2-4 / ~6 here; with 12 the tunnel's walls go to black, the attic's beams and furniture stay as faint
  silhouettes, the rails and the ghosts dim but readable.
- Channel 6 writes the math per line on a dark stage's play (hd6_want / hd6_show 3: mode 3, CGADSUB ×2 and COLDATA ×2,
  hdma.s; DarkFix builds the 4 entries: the HUD's lines 0-15 and 215-223 no math, so the halving leaves them alone;
  CardHdma keeps hd6_want 3 while dk_sw is on). MathRegs leaves CGADSUB $A7 for the frames channel 6 does not write it
  (a stage card: COLDATA 0, nothing taken off).
- CGWSEL $20: no math inside window 1, which holds the holes, one span a line: the flashlight's cone as BeamBuild makes
  it and the light round the cart (a disc r 22 round the cart's middle, 14 up). No wedge ahead of the cart (こあ
  2026-12-19「前方ライトは無しにして自機周辺だけ明るくしてください」; it was the browser's nearest, 70 long). On a line
  where they meet, the span takes both in. The hard edges are the SFC's (no soft rim).
- How: DkSwap has BeamBuild write its window table in the colour table's place, then DarkFix copies its entries back
  into the window table's place with the headlamp's band (45 lines) as one repeat block. The cone's repeat block moves
  by MVN; the band is widened in bytes when it is all on screen across. Not during a stage card (channel 6 is the
  caption's scroll then) nor the CONTINUE? / GAME OVER scenes (SceneStart sets $10 / $37 back).
- The ghosts on a dark stage are loaded from SPR_GHOSTS_PAL_DK (pack.js: their palettes at 0.8; play.s SprLoad,
  card.s CardPal0 pick it by st_flags 1), so they sink further into the dark than the walls and rails (こあ 2026-12-19
  「暗い面：敵はもう少し暗くて良いです」). In the light they are 0.8 of their colours.
- The balloon over a balloon ghost is mostly 'u' / 'w', which only OBJ palette 3 (the arm's, with the extras' colours)
  holds, and palettes 0-3 never take colour math: it glowed at full colour in the dark (こあ 2026-12-19「ピンクの風船だけ
  暗さが弱い」). On a dark stage an unlit balloon is drawn from gx.js 'bal|dk0-7' (palettes 4-7 only; enemy.s EnBack),
  and SPR_GHOSTS_PAL_DK has 'u' in palette 4's 'E' slot (only the sitter uses 'E'; pack.js throws if a ghost kind of a
  dark stage ever does). Lit, it is in palette 5 as before. The browser needs nothing: its dark covers the balloon too.
- The warning lamps by the broken rails (the browser opens a glow hole round a lamp in its lit half): LampDraw (things.s,
  CODE1) puts the lit head over the dimmed world's lamp as a sprite in the cart's palette 2: the checkpoint's knob tile
  (a disc r 2 of index 3, a glint of 6) is 'p' / '7' there; pack.js throws if the cart's palette stops matching.
- The attic's lightning (game.js atticFlash, frame % 420) thins the dark per frame (DK_FLASH, words of CGADSUB | COLDATA):
  atticFlash 3 (black at 0.1) no math, 2 (0.35) DK_G taken off unhalved ($B7), 1 (0.6) halved only.
- The far ghosts sink into the dark (こあ 2026-12-19「暗いステージ：遠くの敵は見えないくらい暗く、そこそこ近くなるにつれて
  今くらい見えるようにしたい」; the browser's DARK.far fades each ghost's glow hole from 88 to 144 px). Here window 2
  hides sprites: on a dark stage's play WOBJSEL is $2B (hdma.s HdmaSwap), the OBJ window = window 2 and not window 1,
  so the holes (the cone, the disc round the cart, on the HUD's lines the lives and the ticket) always show. Channel 7
  points at the dark's own window 2 table (hd_win2 + DK_W2 in each set). GhostDraw: DkBegin; DkFar per ghost (not drawn
  at all when unlit, not caught, not the peeker and its middle 168 px or more from the light's middle, 14 px up from the
  cart's; from 72 px it asks for a box); DkNote takes the box of its OAM entries (the dangler's thread left out,
  dk_ob from EnBack; boxes 8 px / 4 lines apart on the same side of the cart merged); DkWin (BossDraw's start) writes
  the table: a box 137 px or more away hidden whole, nearer by its nearest point's distance on the lines dy & 3 of the
  light (radii 88, 120, 104, 136: from 88 px 3 lines in 4 shown, 104 2, 120 1, 136 none) as a repeat block. The
  attic's lightning (DkGrey not DK_N: dk_fl) hides none. Lamps, items, pops, sparks, Stella are never in a box.
  Cost: DkWin's rim used to be each line's own distance (DKW), too slow on stage 15's busiest stretch; the box at
  one distance and DarkFix's band merge (absolute,Y in bank $7E, the empty cone lines first) cut it back: the stage 15
  run (NODIE, 2400 frames, tools: LakeSnes per-PC profile) 37 → 44 lost frames, stage 6 39 → 40.
- The pause keeps it darker than the rest: (colour − DK_PS 18) / 2 over the whole screen (CGADSUB $FF).
- Cost (#6950): the stage 15 run (NODIE, 2400 frames) 2 → 6 late frames, stage 6 1 → 2. The per-line math changed
  only what the colour table holds (4 entries for 3) and LampDraw a few cycles a lamp.
