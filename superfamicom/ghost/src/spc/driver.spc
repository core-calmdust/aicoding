; GHOST TRAIN (SFC): the sound driver, SPC700 (our own; assembled by tools/spcasm.js from tools/sound.js, which also
; writes the tables it names: SONGTAB, SFXTAB, VOLTAB, DRPL/DRPH, the directory page DIRPG, NW, NSONG, NSFX).
; Channels 0-7 are the song's voices (P1 P2 T N D V1 V2 S = DSP voices 0-7), 8-10 an effect's lines A, B, N, which
; borrow voices 6, 7, 3 while they sound (not while a line is silent between its notes). The streams' tokens are
; tools/sound.js's. Timer 0 runs at 120 Hz (8 kHz / 67, 67, 66): the music and the effects each step every second
; half-tick (the browser's 60 Hz) and play a 120 Hz arpeggio's second half in between. The effects keep their own
; phase: one asked for starts at the next half-tick (the browser re-phases its effect clock the same way).
; Commands (main CPU): $2141 type, $2142 argument, then $2140 a new sequence number; the driver echoes it on $2140.
;   1 play song   2 stop the song   3 effect   4 pause (argument 1) / go on (0)   5 stop the effects
; The music dips to 210/256 while an effect sounds (the browser's 0.82).

NCH = 11
ptl = $00            ; the stream pointer (pth 0: not playing)
pth = $0B
hold = $16           ; ticks still held
ssp = $21            ; the back-reference stack's top (stk + 16 × channel)
gain = $2C           ; level (GAIN)
wav = $37            ; wave (SRCN; NW: the DSP's noise)
pil = $42            ; pitch
pih = $4D
hfl = $58            ; the second half's pitch
hfh = $63
flg = $6E            ; 1 off, 2 the second half's pitch is set, 4 key on
vd = $79             ; vibrato depth, speed, phase
vs = $84
vp = $8F
lpl = $9A            ; the loop (lph $FF: none)
lph = $A5
spri = $B0           ; an effect line's priority
rp = $C0             ; the reading pointer
ch = $C2
vv = $C3             ; the DSP voice being written
vb = $C4             ; its registers' base
t0 = $C5
t1 = $C6
t2 = $C7
mm = $C8
sgn = $C9
pp = $CA             ; a pitch (2)
dd = $CC             ; (2)
konm = $CE
nonm = $CF
nclk = $D0
gm = $D1             ; the music's volume (0: full)
mpar = $D2           ; 1: the music's second half-tick
spar = $D3
paused = $D4
lseq = $D5
tcyc = $D6
hp = $D7             ; a header pointer (2)

start:
  mov x,#$EF
  mov sp,x
  mov a,#0
  mov x,#0
@clr:
  mov (x)+,a
  cmp x,#$F0
  bne @clr
  mov x,#0
@dsp:
  mov a,!itab+x
  mov $F2,a
  inc x
  mov a,!itab+x
  mov $F3,a
  inc x
  cmp x,#ITN
  bne @dsp
  mov a,#$FF
  mov x,#NCH-1
@off:
  mov a,#1
  mov flg+x,a
  mov a,#$FF
  mov lph+x,a
  dec x
  bpl @off
  mov $F2,#$4C           ; every voice runs (wave 0, silent): a new wave then starts at its loop
  mov $F3,#$FF
  mov $FA,#67
  mov $F1,#$01           ; timer 0 on (the IPL ROM off)
  mov a,$F4
  mov lseq,a
  mov $F4,a
  mov $F5,#$5A           ; ready

main:
  mov a,$F4
  cmp a,lseq
  beq @tm
  cmp a,$F4              ; (read twice: a port read while the CPU writes it can be wrong)
  bne @tm
  call cmd
@tm:
  mov a,$FD
  beq main
  call half
  bra main

; a command (a: its sequence number)
cmd:
  mov lseq,a
  mov a,$F5
  mov y,$F6
  cmp a,#1
  bne @c2
  call play
  bra @e
@c2:
  cmp a,#2
  bne @c3
  call stopm
  bra @e
@c3:
  cmp a,#3
  bne @c4
  call sfx
  bra @e
@c4:
  cmp a,#4
  bne @c5
  mov paused,y
  bra @e
@c5:
  cmp a,#5
  bne @e
  call stops
@e:
  mov a,lseq
  mov $F4,a
  ret

; a channel afresh (x)
chinit:
  mov a,#0
  mov hold+x,a
  mov vd+x,a
  mov vp+x,a
  mov gain+x,a
  mov a,#1
  mov flg+x,a
  mov a,x
  xcn a
  mov ssp+x,a
  ret

; play song y
play:
  cmp y,#NSONG
  bcs stopm
  mov a,y
  asl a
  mov y,a
  mov a,!SONGTAB+y
  mov hp,a
  mov a,!SONGTAB+1+y
  mov hp+1,a
  mov x,#0
  mov y,#0
@l:
  mov a,[hp]+y
  mov ptl+x,a
  inc y
  mov a,[hp]+y
  mov pth+x,a
  inc y
  mov a,[hp]+y
  mov lpl+x,a
  inc y
  mov a,[hp]+y
  mov lph+x,a
  inc y
  call chinit
  inc x
  cmp x,#8
  bne @l
  mov mpar,#0
  mov paused,#0
  ret
stopm:
  mov x,#7
@l:
  mov a,#0
  mov pth+x,a
  mov a,#1
  mov flg+x,a
  dec x
  bpl @l
  ret
stops:
  mov x,#8
@l:
  mov a,#0
  mov pth+x,a
  mov spri+x,a
  mov a,#1
  mov flg+x,a
  inc x
  cmp x,#NCH
  bne @l
  ret

; effect y: each of its lines takes its channel unless a louder (higher priority) effect is still sounding there
sfx:
  cmp y,#NSFX
  bcs @r
  mov a,y
  asl a
  mov y,a
  mov a,!SFXTAB+y
  mov hp,a
  mov a,!SFXTAB+1+y
  mov hp+1,a
  mov y,#6
  mov a,[hp]+y
  mov t2,a
  mov x,#8
  mov y,#0
@l:
  mov a,[hp]+y
  mov t0,a
  inc y
  mov a,[hp]+y
  inc y
  cmp a,#$FF
  beq @n
  mov t1,a
  mov a,pth+x
  beq @go
  mov a,t2
  cmp a,spri+x
  bcc @n
@go:
  mov a,t0
  mov ptl+x,a
  mov a,t1
  mov pth+x,a
  mov a,t2
  mov spri+x,a
  call chinit
  mov spar,#0
@n:
  inc x
  cmp x,#NCH
  bne @l
@r:
  ret

; one half-tick (120 Hz)
half:
  inc tcyc
  mov a,tcyc
  cmp a,#3
  bcc @t
  mov a,#0
  mov tcyc,a
@t:
  mov y,a
  mov a,!ttab+y
  mov $FA,a
  mov a,paused
  bne @nm
  mov a,mpar
  bne @nm
  mov x,#0
@m:
  mov a,pth+x
  beq @mn
  mov ch,x
  call step
  mov x,ch
@mn:
  inc x
  cmp x,#8
  bne @m
@nm:
  mov a,spar
  bne @ns
  mov x,#8
@s:
  mov a,pth+x
  beq @sn
  mov ch,x
  call step
  mov x,ch
@sn:
  inc x
  cmp x,#NCH
  bne @s
@ns:
  mov gm,#0
  mov a,pth+8
  or a,pth+9
  or a,pth+10
  beq @nd
  mov gm,#210
@nd:
  mov konm,#0
  mov nonm,#0
  mov vv,#0
@v:
  call voice
  inc vv
  cmp vv,#8
  bne @v
  mov $F2,#$3D
  mov $F3,nonm
  mov $F2,#$6C
  mov a,nclk
  or a,#$20
  mov $F3,a
  mov a,konm
  beq @nk
  mov $F2,#$4C
  mov $F3,a
@nk:
  mov a,mpar
  eor a,#1
  mov mpar,a
  mov a,spar
  eor a,#1
  mov spar,a
  ret

; a channel's tick (x = ch)
step:
  mov a,flg+x
  and a,#$FD
  mov flg+x,a
  mov a,hold+x
  beq @rd
  dec hold+x
  jmp svib
@rd:
  mov a,ptl+x
  mov rp,a
  mov a,pth+x
  mov rp+1,a
snx:
  call rdb
  cmp a,#$80
  bcs shold
  mov gain+x,a
son:
  mov a,flg+x
  and a,#$FE
  mov flg+x,a
sdone:
  mov a,rp
  mov ptl+x,a
  mov a,rp+1
  mov pth+x,a
  call pop
svib:
  mov a,flg+x
  and a,#1
  bne @r
  mov a,vd+x
  beq @r
  mov a,vs+x
  asl a
  asl a
  clrc
  adc a,vp+x
  mov vp+x,a
@r:
  ret
shold:
  cmp a,#$C0
  bcs sop
  and a,#$3F
  mov hold+x,a
  bra sdone
sop:
  cmp a,#$D1
  bcs sref
  and a,#$0F
  asl a
  mov x,a
  jmp [!optab+x]
sref:
  setc
  sbc a,#$D0
  mov t2,a
  call rdb
  mov t0,a
  call rdb
  mov t1,a
  mov a,t2
  jmp push

rdb:
  mov y,#0
  mov a,[rp]+y
  incw rp
  ret

op_c0:
  mov x,ch
  mov a,flg+x
  or a,#1
  mov flg+x,a
  jmp sdone
op_c1:
  mov x,ch
  call pdelta
  jmp son
op_c2:
  mov x,ch
  call rdb
  mov pil+x,a
  call rdb
  mov pih+x,a
  jmp son
op_c3:
  mov x,ch
  call rdb
  call setw
  call rdb
  mov gain+x,a
  jmp son
op_c4:
  mov x,ch
  call rdb
  mov hfl+x,a
  call rdb
  mov hfh+x,a
  mov a,flg+x
  or a,#2
  mov flg+x,a
  jmp snx
op_c5:
  mov x,ch
  call rdb
  mov t0,a
  call rdb
  mov t1,a
  call rdb
  jmp push
op_c6:
  mov x,ch
  cmp x,#8
  bcs @end
  mov a,lph+x
  cmp a,#$FF
  beq @end
  mov rp+1,a
  mov a,lpl+x
  mov rp,a
  mov a,x
  xcn a
  mov ssp+x,a
  jmp snx
@end:
  mov a,#0
  mov pth+x,a
  mov spri+x,a
  mov a,flg+x
  or a,#1
  mov flg+x,a
  ret
op_c7:
  mov x,ch
  call rdb
  mov vd+x,a
  bne @v
  mov vp+x,a
@v:
  call rdb
  mov vs+x,a
  jmp snx
op_c8:
  mov x,ch
  call rdb
  mov vp+x,a
  jmp snx
op_c9:
  mov x,ch
  call rdb
  mov gain+x,a
  call pdelta
  jmp son
op_ca:
  mov x,ch
  call rdb
  mov gain+x,a
  call rdb
  mov pil+x,a
  call rdb
  mov pih+x,a
  jmp son
op_cb:
  mov x,ch
  call rdb
  call setw
  call rdb
  mov gain+x,a
  call rdb
  mov pil+x,a
  call rdb
  mov pih+x,a
  jmp son
op_cc:
  mov x,ch
  call rdb
  mov wav+x,a
  mov y,a
  mov a,!DRPL+y
  mov pil+x,a
  mov a,!DRPH+y
  mov pih+x,a
  mov a,#127
  mov gain+x,a
  mov a,flg+x
  or a,#4
  mov flg+x,a
  jmp son
op_bad:
  mov x,ch
  jmp sdone

; pitch + the next byte (s8)
pdelta:
  call rdb
  mov t0,a
  clrc
  adc a,pil+x
  mov pil+x,a
  mov a,#0
  bbc t0.7,@p
  mov a,#$FF
@p:
  adc a,pih+x
  mov pih+x,a
  ret
; wave a (a key-on if the channel was off)
setw:
  mov wav+x,a
  mov a,flg+x
  and a,#1
  beq @r
  mov a,flg+x
  or a,#4
  mov flg+x,a
@r:
  ret
; a back-reference: play the a items at t0 t1, then come back here
push:
  mov t2,a
  mov a,ssp+x
  mov y,a
  mov a,rp
  mov !stk+y,a
  mov a,rp+1
  mov !stk+1+y,a
  mov a,t2
  mov !stk+2+y,a
  mov a,y
  clrc
  adc a,#3
  mov ssp+x,a
  mov a,t0
  mov rp,a
  mov a,t1
  mov rp+1,a
  jmp snx
; an item is done: the references it ends come back
pop:
  mov a,x
  xcn a
  mov t2,a
@l:
  mov a,ssp+x
  cmp a,t2
  beq @r
  mov y,a
  mov a,!stk-1+y
  dec a
  mov !stk-1+y,a
  bne @r
  mov a,!stk-3+y
  mov ptl+x,a
  mov a,!stk-2+y
  mov pth+x,a
  mov a,y
  setc
  sbc a,#3
  mov ssp+x,a
  bra @l
@r:
  ret

; write DSP voice vv from its owner
voice:
  mov a,vv
  xcn a
  mov vb,a
  mov x,vv
  mov a,!borrow+x
  cmp a,#$FF
  beq @own
  mov x,a
  mov a,pth+x
  beq @mus
  mov a,flg+x
  and a,#1
  bne @mus
  mov ch,x
  mov x,vv
  mov a,flg+x
  and a,#$FB
  mov flg+x,a
  mov x,ch
  bra @go
@mus:
  mov x,vv
@own:
  mov ch,x
@go:
  mov a,flg+x
  and a,#1
  bne @mute
  cmp x,#8
  bcs @act
  mov a,paused
  beq @act
@mute:
  mov a,vb
  or a,#7
  mov $F2,a
  mov $F3,#0
  mov a,flg+x
  and a,#$FB
  mov flg+x,a
  ret
@act:
  mov a,vb
  or a,#7
  mov $F2,a
  mov a,gain+x
  mov $F3,a
  mov a,wav+x
  mov y,a
  mov a,!VOLTAB+y
  cmp x,#8
  bcs @vol
  mov y,gm
  beq @vol
  mul ya
  mov a,y
@vol:
  mov t0,a
  mov $F2,vb
  mov $F3,t0
  mov a,vb
  or a,#1
  mov $F2,a
  mov $F3,t0
  mov a,vb
  or a,#4
  mov $F2,a
  mov a,wav+x
  cmp a,#NW
  bne @w
  mov $F3,#0
  mov a,pil+x
  and a,#31
  mov nclk,a
  mov y,vv
  mov a,!bits+y
  or a,nonm
  mov nonm,a
  bra @kon
@w:
  mov $F3,a
  mov a,pil+x
  mov pp,a
  mov a,pih+x
  mov pp+1,a
  mov a,flg+x
  and a,#2
  beq @np
  cmp x,#8
  bcs @so
  mov a,mpar
  bra @o
@so:
  mov a,spar
@o:
  beq @np
  mov a,hfl+x
  mov pp,a
  mov a,hfh+x
  mov pp+1,a
@np:
  mov a,vd+x
  beq @nv
  call vib
@nv:
  mov a,pp+1
  bpl @c1
  mov pp,#0
  mov pp+1,#0
  bra @c2
@c1:
  cmp a,#$40
  bcc @c2
  mov pp,#$FF
  mov pp+1,#$3F
@c2:
  mov a,vb
  or a,#2
  mov $F2,a
  mov $F3,pp
  mov a,vb
  or a,#3
  mov $F2,a
  mov $F3,pp+1
@kon:
  mov a,flg+x
  and a,#4
  beq @r
  mov a,flg+x
  and a,#$FB
  mov flg+x,a
  mov y,vv
  mov a,!bits+y
  or a,konm
  mov konm,a
@r:
  ret

; pp += pp × sin(phase) × depth × ln 2 / 192 (the browser's vibrato: depth/16 semitones)
vib:
  mov a,vp+x
  lsr a
  lsr a
  mov y,a
  mov a,!sint+y
  mov sgn,a
  bpl @p
  eor a,#$FF
  inc a
@p:
  mov y,a
  mov a,vd+x
  mul ya
  mov mm,a
  mov a,pp
  mov y,mm
  mul ya
  mov t0,y
  mov t1,#0
  mov a,pp+1
  mov y,mm
  mul ya
  addw ya,t0
  movw dd,ya
  lsr dd+1
  ror dd
  lsr dd+1
  ror dd
  lsr dd+1
  ror dd
  lsr dd+1
  ror dd
  movw ya,pp
  mov t2,sgn
  bbs t2.7,@n
  addw ya,dd
  movw pp,ya
  ret
@n:
  subw ya,dd
  movw pp,ya
  ret

optab:
  .dw op_c0, op_c1, op_c2, op_c3, op_c4, op_c5, op_c6, op_c7, op_c8, op_c9, op_ca, op_cb, op_cc, op_bad, op_bad, op_bad
ttab:
  .db 67, 67, 66
borrow:
  .db $FF, $FF, $FF, 10, $FF, $FF, 8, 9
bits:
  .db 1, 2, 4, 8, 16, 32, 64, 128
sint:
  .db $00,$01,$03,$04,$06,$07,$08,$09,$0a,$0b,$0c,$0d,$0e,$0e,$0f,$0f,$0f,$0f,$0f,$0e,$0e,$0d,$0c,$0b,$0a,$09,$08,$07,$06,$04,$03,$01
  .db $00,$ff,$fd,$fc,$fa,$f9,$f8,$f7,$f6,$f5,$f4,$f3,$f2,$f2,$f1,$f1,$f1,$f1,$f1,$f2,$f2,$f3,$f4,$f5,$f6,$f7,$f8,$f9,$fa,$fc,$fd,$ff
itab:
  .db $6C,$20, $5C,$00, $0C,$7F, $1C,$7F, $2C,$00, $3C,$00, $0D,$00, $2D,$00, $3D,$00, $4D,$00, $5D,DIRPG, $6D,$FF, $7D,$00
  .db $00,0, $01,0, $05,0, $07,0, $04,0, $03,$10
  .db $10,0, $11,0, $15,0, $17,0, $14,0, $13,$10
  .db $20,0, $21,0, $25,0, $27,0, $24,0, $23,$10
  .db $30,0, $31,0, $35,0, $37,0, $34,0, $33,$10
  .db $40,0, $41,0, $45,0, $47,0, $44,0, $43,$10
  .db $50,0, $51,0, $55,0, $57,0, $54,0, $53,$10
  .db $60,0, $61,0, $65,0, $67,0, $64,0, $63,$10
  .db $70,0, $71,0, $75,0, $77,0, $74,0, $73,$10
itab_end:
ITN = itab_end - itab
stk:
  .ds NCH * 16
