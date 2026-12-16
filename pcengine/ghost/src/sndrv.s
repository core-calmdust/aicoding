; GHOST TRAIN (PC Engine): the sound driver. It plays the register streams tools/music.js makes from the browser
; version's music (build/music.bin, from ROM bank snd_mb on; its tables build/sndtab.s), from the timer interrupt:
; the timer runs at 120.5 Hz (58 × 1024 cycles), every second interrupt is a 60 Hz tick (the browser's), the one
; between plays the second half of a 120 Hz arpeggio. The interrupt maps this code's bank (10) at 0x8000 and the data
; at 0x4000-0x7FFF, and lets the VDC interrupt in while it works (the raster splits must not wait).
;   streams 0-7: the song's voices (P1 P2 T N D V1 V2 S), 8: which voice each channel plays, 9-11: the effect's A, B, N
;   (on channels 5, 4, 6: 4, 3, 5 counted from 0). A voice: wave (80+f: noise at f), period, volume (bit 7: silent),
;   vibrato depth, speed and phase. The music dips a step while an effect sounds (the browser's 0.82).
; Back-references nest up to 5 deep: each music stream keeps its return points at $2100 + 15 × stream (the CPU stack's
; page: the stack itself stays above $21C0).
.section .zp.bss,"aw",@nobits
sp_lo: .zero 12
sp_hi: .zero 12                  ; $FF: the stream is not playing
s_hold: .zero 12
s_sp: .zero 12
v_w: .zero 12
v_lo: .zero 12
v_hi: .zero 12
v_vol: .zero 12
v_dt: .zero 12                   ; the voice changed this tick (its channel is written)
d_ptr: .zero 2
d_hdr: .zero 2
d_wp: .zero 2
d_bank: .zero 1
d_t0: .zero 1
d_t1: .zero 1
d_t2: .zero 1
d_t3: .zero 1
d_m1: .zero 1
d_m2: .zero 1
d_p0: .zero 1
d_p1: .zero 1
d_p2: .zero 1
d_mus: .zero 1
d_duck: .zero 1
d_odd: .zero 1
d_pd: .zero 1                    ; the last tick's duck and pause (a change rewrites every channel)
h_v: .zero 1
h_lo: .zero 1
h_hi: .zero 1
.global snd_tk
snd_tk: .zero 1                  ; +1 every timer interrupt (main.c spent())
.section .bss,"aw",@nobits
v_vd: .zero 12
v_vs: .zero 12
v_ph: .zero 12
own: .zero 6
c_w: .zero 6                     ; what each channel's registers hold now
c_lo: .zero 6
c_hi: .zero 6
c_ctl: .zero 6
c_dt: .zero 6                    ; the channel's source changed
sfx_pri: .zero 3
.global snd_q, snd_qn, snd_req, snd_pause, snd_mb
snd_q: .zero 4                   ; effects asked for since the last tick (snd.c sfx())
snd_qn: .zero 1
snd_req: .zero 1                 ; a song asked for: its number + 1; $FF: stop
snd_pause: .zero 1
snd_mb: .zero 1

STK = $2100

; ---------------------------------------------------------------- the interrupt (fixed bank)
.section .text.irq_timer,"ax",@progbits
.global irq_timer
irq_timer:
  pha
  phx
  phy
  sta $1403                      ; (acknowledge)
  inc snd_tk
  tma #4
  pha
  tma #8
  pha
  tma #16
  pha
  cli
  lda #10
  tam #16
  jsr snd_irq
  pla
  tam #16
  pla
  tam #8
  pla
  tam #4
  ply
  plx
  pla
  rti

; ---------------------------------------------------------------- the main loop's clock (fixed bank; hw.h)
; spent(): timer counts (1024 cycles) since tmr_start(), from this interrupt's count and the counter (57 down to 0),
; at most 127, never less than the last answer (the counter can go round while its interrupt waits)
.section .zp.bss,"aw",@nobits
tm_k: .zero 1
tm_c: .zero 1
tm_t: .zero 1
.global vb_k
.global vb_c
vb_k: .zero 1                    ; (the count and the counter at the last vertical blank: irq.s)
vb_c: .zero 1
.section .text.spent,"ax",@progbits
; tmr_vbl(): as tmr_start() at the last vertical blank (the scenes: scene.c)
.global tmr_vbl
tmr_vbl:
  sei
  lda vb_k
  sta tm_k
  lda vb_c
  sta tm_c
  stz tmr_last
  cli
  rts
.global tmr_start
tmr_start:
1: lda snd_tk
  ldx $0C00
  cmp snd_tk
  bne 1b
  sta tm_k
  txa
  and #$7F
  sta tm_c
  stz tmr_last
  rts
.global spent
spent:
1: lda snd_tk
  ldx $0C00
  cmp snd_tk
  bne 1b
  sec
  sbc tm_k
  cmp #3
  bcs 8f
  tay
  txa
  and #$7F
  sta tm_t
  lda N58,y
  clc
  adc tm_c
  sec
  sbc tm_t
  bcc 7f                         ; (below 0: the counter went round first)
  bmi 8f
  cmp tmr_last
  bcc 7f
  sta tmr_last
  rts
7: lda tmr_last
  rts
8: lda #127
  sta tmr_last
  rts
N58: .byte 0, 58, 116

.section .rom_bank10,"ax",@progbits
BASE15: .byte 0, 15, 30, 45, 60, 75, 90, 105, 120, 0, 0, 0
CHSFX: .byte 10, 9, 11           ; channels 3, 4, 5: the effect streams that take them
SFXCH: .byte 4, 3, 5             ; and the other way round

; ---------------------------------------------------------------- set up (far(10, snd_reset), interrupts off)
.global snd_reset
snd_reset:
  ldx #11
1: lda #$FF
  sta sp_hi,x
  lda #$80
  sta v_vol,x
  stz s_hold,x
  stz v_vd,x
  stz v_ph,x
  lda BASE15,x
  sta s_sp,x
  dex
  bpl 1b
  ldx #5
2: lda #$0F
  sta own,x
  lda #$FE
  sta c_w,x
  stz c_ctl,x
  lda #1
  sta c_dt,x
  stx $0800
  stz $0804
  lda #$FF
  sta $0805
  stz $0807
  dex
  bpl 2b
  lda #$FF
  sta $0801
  sta h_v
  sta d_pd
  stz $0808
  stz $0809
  stz d_odd
  stz snd_req
  stz snd_qn
  stz snd_pause
  rts

; ---------------------------------------------------------------- every interrupt
snd_irq:
  lda #$FF
  sta d_bank
  lda d_odd
  eor #1
  sta d_odd
  beq 1f
  jmp half
1: lda #$FF
  sta h_v
  jsr requests
  lda snd_pause
  bne 3f
  ldx #0
2: lda s_hold,x                  ; (a hold costs no call)
  beq 4f
  dec s_hold,x
  bra 5f
4: phx
  cpx #8
  bne 7f
  jsr astream
  bra 8f
7: jsr vstream
8: plx
5: inx
  cpx #9
  bne 2b
3: ldx #9
6: lda s_hold,x
  beq 4f
  dec s_hold,x
  bra 5f
4: phx
  jsr vstream
  plx
5: inx
  cpx #12
  bne 6b
  jsr phase
  jmp output

; ---------------------------------------------------------------- the stream's window: d_ptr, Y = 0
smap:
  lda sp_hi,x
  lsr a
  lsr a
  lsr a
  lsr a
  lsr a
  cmp d_bank
  beq 1f
  sta d_bank
  clc
  adc snd_mb
  tam #4
  inc a
  tam #8
1: lda sp_lo,x
  sta d_ptr
  lda sp_hi,x
  and #$1F
  ora #$40
  sta d_ptr+1
  ldy #0
  rts

; past the Y bytes read
adv:
  tya
  clc
  adc sp_lo,x
  sta sp_lo,x
  bcc 1f
  inc sp_hi,x
1: rts

; an item is done: the references it ends return
popchk:
  ldy s_sp,x
  tya
  cmp BASE15,x
  beq 9f
  lda STK-1,y
  dec a
  sta STK-1,y
  bne 9f
  lda STK-3,y
  sta sp_lo,x
  lda STK-2,y
  sta sp_hi,x
  tya
  sec
  sbc #3
  sta s_sp,x
  bra popchk
9: rts

; a back-reference (d_t0/d_t1 where, d_t2 how many items; Y bytes read): go there
push:
  jsr adv
  ldy s_sp,x
  lda sp_lo,x
  sta STK,y
  lda sp_hi,x
  sta STK+1,y
  lda d_t2
  sta STK+2,y
  tya
  clc
  adc #3
  sta s_sp,x
  lda d_t0
  sta sp_lo,x
  lda d_t1
  sta sp_hi,x
  jmp smap

; a reference's operands after its first byte (C5: lo hi n; D1-FF: lo hi)
lref:
  lda (d_ptr),y
  sta d_t0
  iny
  lda (d_ptr),y
  sta d_t1
  iny
  lda (d_ptr),y
  sta d_t2
  iny
  rts
sref:
  sec
  sbc #$D0
  sta d_t2
  lda (d_ptr),y
  sta d_t0
  iny
  lda (d_ptr),y
  sta d_t1
  iny
  rts

; the end of a stream: music streams go round to their loop (the song's header), or stop; an effect's ends
; (C = 1: it went round, read on)
send:
  cpx #9
  bcs 1f
  txa
  asl a
  asl a
  ora #3
  tay
  lda (d_hdr),y
  cmp #$FF
  beq 1f
  sta sp_hi,x
  dey
  lda (d_hdr),y
  sta sp_lo,x
  jsr smap
  sec
  rts
1: lda #$FF
  sta sp_hi,x
  lda v_vol,x
  ora #$80
  sta v_vol,x
  lda #1
  sta v_dt,x
  cpx #9
  bcc 2f
  phx
  lda SFXCH-9,x
  tax
  lda #1
  sta c_dt,x
  plx
2: clc
  rts

; ---------------------------------------------------------------- a voice's stream (X = stream = voice)
vstream:
  lda sp_hi,x
  cmp #$FF
  bne 1f
  dec a                          ; (not playing: look again in 254 ticks)
  sta s_hold,x
  rts
1: lda #1
  sta v_dt,x
  jsr smap
vtok:
  lda (d_ptr),y
  iny
  cmp #$80
  bcs 2f
  sta d_t0                       ; 00-7F: volume, and (20) a period step, (40) a period, (60) a wave and a period
  and #$1F
  sta v_vol,x
  lda d_t0
  and #$60
  beq done
  cmp #$20
  bne 3f
  jsr delta
  bra done
3: cmp #$40
  beq 4f
  lda (d_ptr),y
  iny
  sta v_w,x
4: jsr period
  bra done
2: cmp #$C0
  bcs 5f
  and #$3F                       ; 80-BF: hold
  sta s_hold,x
done:
  jsr adv
  jmp popchk
5: cmp #$D0
  bcc 6f
  jsr sref
  jsr push
  bra vtok
6: cmp #$C0
  bne 7f
  lda v_vol,x                    ; C0 silent
  ora #$80
  sta v_vol,x
  bra done
7: cmp #$C1
  bne 8f
  jsr delta
on: lda v_vol,x
  and #$7F
  sta v_vol,x
  bra done
8: cmp #$C2
  bne 1f
  jsr period
  bra on
1: cmp #$C3
  bne 2f
  lda (d_ptr),y                  ; C3 wave, volume
  iny
  sta v_w,x
  lda (d_ptr),y
  iny
  sta v_vol,x
  bra done
2: cmp #$C4
  bne 3f
  lda (d_ptr),y                  ; C4 the second half's period
  iny
  sta h_lo
  lda (d_ptr),y
  iny
  sta h_hi
  stx h_v
  jmp vtok
3: cmp #$C5
  bne 4f
  jsr lref
  jsr push
  jmp vtok
4: cmp #$C6
  bne 5f
  jsr send
  bcc 9f
  jmp vtok
9: rts
5: cmp #$C7
  bne 6f
  lda (d_ptr),y                  ; C7 vibrato depth, speed (depth 0: phase 0)
  iny
  sta v_vd,x
  cmp #0
  bne 7f
  stz v_ph,x
7: lda (d_ptr),y
  iny
  sta v_vs,x
  jmp vtok
6: lda (d_ptr),y                 ; C8 vibrato phase
  iny
  sta v_ph,x
  jmp vtok

delta:
  lda (d_ptr),y
  iny
  sta d_t0
  clc
  adc v_lo,x
  sta v_lo,x
  lda d_t0
  bmi 1f
  lda v_hi,x
  adc #0
  sta v_hi,x
  rts
1: lda v_hi,x
  adc #$FF
  sta v_hi,x
  rts
period:
  lda (d_ptr),y
  iny
  sta v_lo,x
  lda (d_ptr),y
  iny
  sta v_hi,x
  rts

; ---------------------------------------------------------------- the channels' owners (stream 8)
astream:
  ldx #8
  lda sp_hi+8
  cmp #$FF
  bne 1f
  dec a
  sta s_hold,x
  rts
1: jsr smap
atok:
  lda (d_ptr),y
  iny
  cmp #$80
  bcs 2f
  pha                            ; 00-7F: channel (n >> 4) plays voice (n & 15)
  and #$0F
  sta d_t0
  pla
  lsr a
  lsr a
  lsr a
  lsr a
  tax
  lda d_t0
  sta own,x
  lda #1
  sta c_dt,x
  ldx #8
  bra atok
2: cmp #$C0
  bcs 3f
  and #$3F
  sta s_hold,x
  jsr adv
  jmp popchk
3: cmp #$D0
  bcc 4f
  jsr sref
  jsr push
  bra atok
4: cmp #$C5
  bne 5f
  jsr lref
  jsr push
  bra atok
5: jsr send                      ; (C6)
  bcs atok
  rts

; ---------------------------------------------------------------- requests from the game
requests:
  lda snd_req
  beq 5f
  stz snd_req
  cmp #$FF
  beq 3f
  dec a                          ; a song: every music stream from its start
  asl a
  tay
  lda mus_tab,y
  sta d_hdr
  lda mus_tab+1,y
  sta d_hdr+1
  ldx #0
1: txa
  asl a
  asl a
  tay
  lda (d_hdr),y
  sta sp_lo,x
  iny
  lda (d_hdr),y
  sta sp_hi,x
  stz s_hold,x
  lda BASE15,x
  sta s_sp,x
  lda #$80
  sta v_vol,x
  stz v_vd,x
  stz v_ph,x
  inx
  cpx #9
  bne 1b
  bra 4f
3: ldx #8                        ; stop
2: lda #$FF
  sta sp_hi,x
  lda #$80
  sta v_vol,x
  dex
  bpl 2b
4: ldx #5
6: lda #$0F
  sta own,x
  lda #1
  sta c_dt,x
  dex
  bpl 6b
5: ldx #0
7: cpx snd_qn
  beq 8f
  phx
  lda snd_q,x
  jsr start_sfx
  plx
  inx
  bra 7b
8: stz snd_qn
  rts

; an effect (A): each of its lines takes its stream unless an effect of a higher priority still sounds there
start_sfx:
  asl a
  tay
  lda sfx_tab,y
  sta d_ptr
  lda sfx_tab+1,y
  sta d_ptr+1
  ldy #6
  lda (d_ptr),y
  sta d_t3
  ldx #0
1: phx
  txa
  asl a
  tay
  iny
  lda (d_ptr),y
  cmp #$FF
  beq 4f
  sta d_t1
  dey
  lda (d_ptr),y
  sta d_t0
  lda sp_hi+9,x
  cmp #$FF
  beq 2f
  lda d_t3
  cmp sfx_pri,x
  bcc 4f
2: lda d_t3
  sta sfx_pri,x
  lda SFXCH,x
  tay
  lda #1
  sta c_dt,y
  txa
  clc
  adc #9
  tax
  lda d_t0
  sta sp_lo,x
  lda d_t1
  sta sp_hi,x
  stz s_hold,x
  lda #$80
  sta v_vol,x
  stz v_vd,x
  stz v_ph,x
4: plx
  inx
  cpx #3
  bne 1b
  rts

; ---------------------------------------------------------------- the vibratos move on (voices that sound)
phase:
  ldx #11
1: lda v_vd,x                    ; (voice 8 is none: its depth stays 0)
  beq 2f
  lda v_vol,x
  bmi 2f
  lda v_vs,x
  asl a
  asl a
  clc
  adc v_ph,x
  sta v_ph,x
  lda #1
  sta v_dt,x
2: dex
  bpl 1b
  rts

; ---------------------------------------------------------------- the channels' registers, where they change
output:
  lda sp_hi+9
  and sp_hi+10
  and sp_hi+11
  eor #$FF                        ; (not 0: an effect sounds: the music dips a step)
  beq 1f
  lda #1
1: sta d_duck
  asl a
  ora snd_pause
  cmp d_pd
  beq 2f
  sta d_pd
  ldx #5
3: lda #1
  sta c_dt,x
  dex
  bpl 3b
2: ldx #5
och:
  lda #1
  sta d_mus
  cpx #3
  bcc 2f
  lda CHSFX-3,x
  tay
  lda sp_hi,y
  cmp #$FF
  beq 2f
  stz d_mus
  bra 3f
2: lda snd_pause
  bne 0f
  lda own,x
  cmp #$0F
  bne 9f
0: jmp off
9: tay
3: lda c_dt,x                    ; (nothing new for this channel: skip it)
  ora v_dt,y
  bne 1f
  jmp next
1: stz c_dt,x
  stx $0800
  lda v_vol,y
  bmi off2
  lda v_w,y
  cmp c_w,x
  beq 4f
  jsr setwave
4: lda v_w,y
  bmi 5f
  lda v_lo,y
  sta d_t0
  lda v_hi,y
  sta d_t1
  lda v_vd,y
  beq 6f
  jsr vib
6: lda d_t0
  cmp c_lo,x
  beq 7f
  sta c_lo,x
  sta $0802
7: lda d_t1
  cmp c_hi,x
  beq 5f
  sta c_hi,x
  sta $0803
5: lda v_vol,y
  ldy d_mus
  beq 8f
  ldy d_duck
  beq 8f
  dec a
  bne 8f
  lda #1
8: ora #$80
  cmp c_ctl,x
  beq next
  sta c_ctl,x
  sta $0804
next:
  dex
  bmi 9f
  jmp och
9: ldx #11                       ; (every voice told)
1: stz v_dt,x
  dex
  bpl 1b
  rts
off:
  lda c_dt,x
  beq next
  stz c_dt,x
  stx $0800
off2:
  lda c_ctl,x
  beq next
  stz c_ctl,x
  stz $0804
  bra next

; channel X (selected) to wave A: a noise frequency (80+f), or 32 samples (the channel stops while they load)
setwave:
  sta c_w,x
  cmp #$80
  bcs 1f
  stz $0807
  lda #$40
  sta $0804
  stz $0804
  stz c_ctl,x
  phx
  lda c_w,x
  asl a
  tax
  jsr 2f
  plx
  rts
2: jmp (wave_ld,x)               ; (sndtab.s: two block transfers of 16 to the wave port)
1: sta $0807
  rts

; voice Y's vibrato on the period d_t1:d_t0: m = sint[phase / 4] × depth,
; period += sign(m) × ((period >> 4) × |m|) >> 8   (tools/music.js vibPer)
vib:
  phx
  lda v_ph,y
  lsr a
  lsr a
  tax
  lda sint,x
  stz d_t2
  cmp #0
  bpl 1f
  inc d_t2
  eor #$FF
  inc a
1: sta d_m1
  beq 9f
  lda v_vd,y
  sta d_m2
  lda #0
2: clc
  adc d_m1
  dec d_m2
  bne 2b
  sta d_m1                       ; |m|
  lda d_t1                       ; period >> 4 (a 12-bit period: 8 bits)
  asl a
  asl a
  asl a
  asl a
  sta d_m2
  lda d_t0
  lsr a
  lsr a
  lsr a
  lsr a
  ora d_m2
  sta d_m2
  clc                            ; (period >> 4) × |m| = qs(a + b) - qs(|a - b|), qs(x) = x² / 4 (sndtab.s)
  adc d_m1
  tax
  bcs 1f
  lda qsl,x
  sta d_p0
  lda qsh,x
  bra 2f
1: lda qsl+256,x
  sta d_p0
  lda qsh+256,x
2: sta d_p1
  lda d_m2
  sec
  sbc d_m1
  bcs 3f
  eor #$FF
  inc a
3: tax
  lda d_p0
  sec
  sbc qsl,x
  lda d_p1
  sbc qsh,x                      ; A = the product's high byte
  ldx d_t2
  beq 5f
  sta d_m2
  sec
  lda d_t0
  sbc d_m2
  sta d_t0
  lda d_t1
  sbc #0
  sta d_t1
  bra 9f
5: clc
  adc d_t0
  sta d_t0
  lda d_t1
  adc #0
  sta d_t1
9: plx
  rts

; ---------------------------------------------------------------- the interrupt between ticks: a 120 Hz arpeggio's second half
half:
  lda h_v
  cmp #$FF
  beq 9f
  ldx #5
1: lda own,x
  cmp h_v
  beq 2f
  dex
  bpl 1b
  rts
2: cpx #3
  bcc 3f
  lda CHSFX-3,x
  tay
  lda sp_hi,y
  cmp #$FF
  bne 9f
3: stx $0800
  lda h_lo
  sta $0802
  sta c_lo,x
  lda h_hi
  sta $0803
  sta c_hi,x
9: rts
