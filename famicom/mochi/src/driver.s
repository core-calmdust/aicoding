; PETTANTAN! (Famicom) — the sound driver. Assembled into every music bank (each with its own share of the songs, at
; the same addresses for everything else), entered from the NMI through the jump at $8000.
; It follows bitbox/js/chip-worklet.js step by step: trigger(), release(), seq(), frame() and the effect voices.

drv_tick:
  lda snd_new
  beq @q
  lda #0
  sta snd_new
  jsr start_song
@q:
  ldx snd_qt              ; effects asked for since the last frame
  cpx snd_qh
  beq @mus
  lda snd_qu,x
  jsr start_sfx
  lda snd_qt
  clc
  adc #1
  and #3
  sta snd_qt
  jmp @q
@mus:
  lda snd_pause
  beq :+
  lda #0
  sta snd_mm
  jmp @fx
: lda #$FF
  sta snd_mm
  lda snd_mon
  beq @fx
  jsr mus_tick
  lda snd_mon
  beq @fx
  lda snd_acc             ; HURRY!: an extra tick now and then
  clc
  adc snd_tf
  sta snd_acc
  bcc @fx
  jsr mus_tick
@fx:
  jsr sfx_tick
  jmp output

; ---------------- songs ----------------
start_song:
  ldx #7
@v:
  jsr voice_reset
  lda #0
  sta s_act,x
  dex
  bpl @v
  lda #0
  sta snd_mon
  sta snd_acc
  sta snd_dmc
  lda #$0F
  sta APUSTATUS           ; the DMC stops
  ldx snd_song
  beq @r
  lda mus_local,x
  tay
  lda song_dt_lo,y
  sta snd_dt
  lda song_dt_hi,y
  sta snd_dt+1
  tya
  asl
  asl
  asl
  tay
  ldx #0
@c:
  lda song_ch_lo,y
  sta s_pl,x
  lda song_ch_hi,y
  sta s_ph,x
  jsr stream_reset
  iny
  inx
  cpx #8
  bne @c
  lda #1
  sta snd_mon
@r:
  rts

stream_reset:             ; X = stream
  lda #1
  sta s_act,x
  lda #0
  sta s_cl,x
  sta s_ch,x
  sta s_dl,x
  sta s_dh,x
  sta s_g,x
  sta s_fol,x
  sta s_inst,x
  sta s_vd,x
  sta s_vs,x
  lda #15
  sta s_vol,x
  rts

voice_reset:              ; X = voice: as Voice.reset()
  lda #0
  sta v_st,x
  sta v_on,x
  sta v_rel,x
  sta v_inst,x
  sta v_gate,x
  sta v_vibd,x
  sta v_vibs,x
  sta v_vibp,x
  sta v_iv,x
  sta v_ia,x
  sta v_ip,x
  sta v_id,x
  sta v_pal,x
  sta v_pah,x
  sta v_out,x
  sta v_mode,x
  lda #15
  sta v_vol,x
  lda #60
  sta v_note,x
  lda #2
  sta v_duty,x
  rts

mus_tick:                 ; one tick of the song: the streams, then the voices' envelopes
  ldx #0
@st:
  lda s_act,x             ; (stream_step's commonest case here: a stream still counting down its low byte)
  beq @sn
  lda s_cl,x
  beq @sf
  dec s_cl,x
  jmp @sn
@sf:
  jsr stream_step
@sn:
  inx
  cpx #8
  bne @st
  ldx #7                  ; all streams at their end: a jingle that has finished goes quiet
: lda s_act,x
  bne @run
  dex
  bpl :-
  ldx #7
: jsr voice_reset
  dex
  bpl :-
  lda #0
  sta snd_mon
  lda #$0F
  sta APUSTATUS
  rts
@run:
  ldx #0
: jsr vframe
  inx
  cpx #8
  bne :-
  rts

; ---------------- effects ----------------
start_sfx:                ; A = SFX_*
  sta snd_a
  ldy #0
@c:
  sty snd_b
  ldx snd_a
  lda sfx_s0_hi,x
  cpy #1
  bne :+
  lda sfx_s1_hi,x
: cpy #2
  bne :+
  lda sfx_s2_hi,x
: cmp #0
  beq @next               ; no stream on this voice
  lda sx_busy,y           ; a lower priority does not cut a higher one still sounding
  beq @go
  lda sfx_pri,x
  cmp sx_pri,y
  bcc @next
@go:
  lda sfx_pri,x
  sta sx_pri,y
  lda #1
  sta sx_busy,y
  tya
  clc
  adc #8
  tax                     ; X = the effect voice
  ldy snd_a
  lda snd_b
  bne :+
  lda sfx_s0_lo,y
  sta s_pl,x
  lda sfx_s0_hi,y
  sta s_ph,x
: lda snd_b
  cmp #1
  bne :+
  lda sfx_s1_lo,y
  sta s_pl,x
  lda sfx_s1_hi,y
  sta s_ph,x
: lda snd_b
  cmp #2
  bne :+
  lda sfx_s2_lo,y
  sta s_pl,x
  lda sfx_s2_hi,y
  sta s_ph,x
: jsr stream_reset
  jsr voice_reset
@next:
  ldy snd_b
  iny
  cpy #3
  bne @c
  rts

sfx_tick:
  ldy #0
@c:
  sty snd_i
  lda sx_busy,y
  beq @fr
  tya
  clc
  adc #8
  tax
  jsr stream_step
  lda s_act,x
  ora v_on,x
  bne @fr
  ldy snd_i
  lda #0
  sta sx_busy,y
  sta sx_pri,y
@fr:
  lda snd_i
  clc
  adc #8
  tax
  jsr vframe
  ldy snd_i
  lda sx_busy,y
  beq @n
  lda s_act,x
  ora v_on,x
  ora v_out,x
  bne @n
  lda #0
  sta sx_busy,y
  sta sx_pri,y
@n:
  iny
  cpy #3
  bne @c
  rts

; ---------------- streams ----------------
.if .not .definedmacro(RDB)  ; (this file is assembled into every music bank)
.macro RDB                ; a stream's next byte → A (inline: the streams read a few bytes on every beat, all voices at once)
  ldy #0
  lda (snd_p),y
  inc snd_p
  bne :+
  inc snd_p+1
:
.endmacro
.endif

stream_step:              ; X = stream
  lda s_act,x
  bne :+
  rts
: lda s_cl,x
  ora s_ch,x
  beq :+
  jmp @dec
: lda s_pl,x
  sta snd_p
  lda s_ph,x
  sta snd_p+1
@rd:
  RDB
  cmp #$80
  bcs @cmd
  jsr trigger             ; a note
  lda s_dl,x
  sta s_cl,x
  lda s_dh,x
  sta s_ch,x
  ora s_cl,x
  beq @rd                 ; another event on the same tick
  jmp @save
@cmd:
  cmp #$90
  bcs :+
  and #$0F                ; $80+v volume
  sta s_vol,x
  jmp @rd
: cmp #$A0
  bcs :+
  and #$0F                ; $90+i delay from the table
  tay
  lda (snd_dt),y
  sta s_dl,x
  lda #0
  sta s_dh,x
  jmp @rd
: cmp #$B0
  bcs :+
  and #$0F                ; $A0+i gate from the table
  tay
  lda (snd_dt),y
  sta s_g,x
  lda #0
  sta s_fol,x
  jmp @rd
: and #$0F
  tay
  lda @jl,y
  sta snd_q
  lda @jh,y
  sta snd_q+1
  jmp (snd_q)
@jl: .lobytes @inst, @vib, @d8, @d16, @g8, @fol, @wait, @jump, @end
@jh: .hibytes @inst, @vib, @d8, @d16, @g8, @fol, @wait, @jump, @end
@inst:
  RDB
  sta s_inst,x
  jmp @rd
@vib:
  RDB
  sta s_vd,x
  RDB
  sta s_vs,x
  jmp @rd
@d8:
  RDB
  sta s_dl,x
  lda #0
  sta s_dh,x
  jmp @rd
@d16:
  RDB
  sta s_dl,x
  RDB
  sta s_dh,x
  jmp @rd
@g8:
  RDB
  sta s_g,x
  lda #0
  sta s_fol,x
  jmp @rd
@fol:
  lda #1
  sta s_fol,x
  jmp @rd
@wait:
  RDB
  sta s_cl,x
  RDB
  sta s_ch,x
  jmp @save
@jump:
  RDB
  pha
  RDB
  sta snd_p+1
  pla
  sta snd_p
  jmp @rd
@end:
  lda #0
  sta s_act,x
  rts
@save:
  lda snd_p
  sta s_pl,x
  lda snd_p+1
  sta s_ph,x
@dec:
  lda s_cl,x
  bne :+
  dec s_ch,x
: dec s_cl,x
  rts

; ---------------- voices ----------------
trigger:                  ; X = voice, A = note
  sta snd_a
  ldy #0                  ; was it sounding?
  lda v_on,x
  beq :+
  lda v_out,x
  beq :+
  iny
: sty snd_r
  lda s_inst,x
  sta v_inst,x
  lda s_fol,x
  beq :+
  lda s_dl,x
  jmp :++
: lda s_g,x
: sta v_gate,x
  lda s_vol,x
  sta v_vol,x
  lda s_vd,x
  sta v_vibd,x
  lda s_vs,x
  sta v_vibs,x
  lda #0
  sta v_st,x
  sta v_rel,x
  sta v_iv,x
  sta v_ia,x
  sta v_ip,x
  sta v_id,x
  sta v_pal,x
  sta v_pah,x
  lda #1
  sta v_on,x
  cpx #4
  bne :+
  ldy snd_a               ; DPCM: the sample starts at the output
  iny
  sty snd_dmc
  rts
: lda snd_a
  sta v_note,x
  ldy v_inst,x
  lda inst_mode,y
  sta v_mode,x
  lda snd_r
  bne :+
  lda #1
  sta v_new,x
: rts

release:                  ; X = voice
  ldy v_inst,x
  lda inst_rel,y
  cmp #$FF
  beq @off
  sta v_iv,x
  lda #1
  sta v_rel,x
  lda v_st,x
  and #$FE
  sta v_st,x
  rts
@off:
  lda #0
  sta v_on,x
  sta v_out,x
  rts

; seq: (snd_q) = [n, values × n, next before key-off × n, next after × n], snd_c = index, snd_r = released
;      → A = value, snd_d = next index (tools/build-music.js works the next indexes out with the worklet's rule)
seq:
  ldy #0
  lda (snd_q),y
  sta snd_ol
  ldy snd_c
  iny
  lda (snd_q),y
  pha
  tya
  clc
  adc snd_ol
  ldy snd_r
  beq :+
  clc
  adc snd_ol
: tay
  lda (snd_q),y
  sta snd_d
  pla
  rts

; vframe: one 60 Hz step of a voice's envelopes → v_out, v_duty, v_perl/h (noise: v_perl = mode/period)
vframe:
  cpx #4
  bne :+
  rts
: lda v_on,x
  bne :+
  sta v_out,x
  rts
: lda v_gate,x
  beq @g
  dec v_gate,x
  bne @g
  jsr release
  lda v_on,x
  bne @g
  rts
@g:
  ; a sequence that has come to rest (its next index is itself, before key-off) is not stepped again: v_st marks
  ; volume 1 · arpeggio 2 · duty 4 as settled until the next note or key-off
  lda v_st,x
  and #1
  beq @vs
  jmp @arp
@vs:
  ldy v_inst,x
  lda inst_vol_hi,y
  bne :+
  lda #15
  jmp @vfix
: sta snd_q+1
  lda inst_vol_lo,y
  sta snd_q
  lda v_iv,x
  sta snd_c
  lda v_rel,x
  sta snd_r
  jsr seq
  sta snd_a
  lda v_rel,x
  beq @k
  lda snd_d
  cmp snd_c
  bne @k
  lda snd_a
  bne @k
  lda #0                  ; released and at rest at 0: the voice is done
  sta v_on,x
  sta v_out,x
  rts
@k:
  lda snd_d
  sta v_iv,x
  lda v_rel,x
  bne @vv0
  lda snd_d
  cmp snd_c
  bne @vv0
  lda snd_a
@vfix:
  tay
  lda v_st,x
  ora #1
  sta v_st,x
  tya
  jmp @vv
@vv0:
  lda snd_a
@vv:
  asl
  asl
  asl
  asl
  ora v_vol,x
  tay
  lda voltab,y
  sta v_out,x
@arp:
  ; arpeggio, duty and period all at rest (v_st 2 · 4 · 8): the pitch registers' inputs are what they were last frame
  lda v_st,x
  and #$0E
  cmp #$0E
  bne :+
  rts
: lda #0
  sta snd_r
  lda v_st,x
  and #2
  beq @as
  lda v_av,x
  sta snd_b
  jmp @na
@as:
  ldy v_inst,x
  lda inst_arp_hi,y
  bne :+
  lda #0
  jmp @afix
: sta snd_q+1
  lda inst_arp_lo,y
  sta snd_q
  lda v_ia,x
  sta snd_c
  jsr seq
  sta snd_b
  lda snd_d
  sta v_ia,x
  cmp snd_c
  bne @na
  lda snd_b
@afix:
  sta v_av,x
  sta snd_b
  lda v_st,x
  ora #2
  sta v_st,x
@na:
  ; pitch envelope: pacc += step[ip] until it runs out (ip = n), or loops
  ldy v_inst,x
  lda inst_pit_hi,y
  beq @npi
  sta snd_q+1
  lda inst_pit_lo,y
  sta snd_q
  ldy #0
  lda v_ip,x
  cmp (snd_q),y
  bcs @npi
  sta snd_c
  tay
  iny
  lda (snd_q),y
  bpl :+
  clc
  adc v_pal,x
  sta v_pal,x
  lda v_pah,x
  adc #$FF
  sta v_pah,x
  jmp :++
: clc
  adc v_pal,x
  sta v_pal,x
  lda v_pah,x
  adc #0
  sta v_pah,x
: ldy #0
  lda (snd_q),y
  sec                     ; next = [1 + n + ip]
  adc snd_c
  tay
  lda (snd_q),y
  sta v_ip,x
  jmp @np
@npi:                     ; no pitch envelope running (none, or run out: it stays so until the next note) and no
  lda v_vibd,x            ; vibrato: the period is the same every frame from here on (v_st 8; cleared by trigger)
  bne @np
  lda v_st,x
  ora #8
  sta v_st,x
@np:
  ; duty
  lda v_st,x
  and #4
  bne @vb
  ldy v_inst,x
  lda inst_duty_hi,y
  beq @nd
  sta snd_q+1
  lda inst_duty_lo,y
  sta snd_q
  lda v_id,x
  sta snd_c
  jsr seq
  sta v_duty,x
  lda snd_d
  sta v_id,x
  cmp snd_c
  bne @vb
  beq @dfix
@nd:
  lda inst_d,y
  sta v_duty,x
@dfix:
  lda v_st,x
  ora #4
  sta v_st,x
@vb:
  ; noise: the period index (no pitch envelope or vibrato on it)
  cpx #3
  beq @noise
  cpx #10
  bne @tone
@noise:
  lda v_note,x
  clc
  adc snd_b
  bpl :+
  lda #0
: cmp #16
  bcc :+
  lda #15
: ldy v_mode,x
  beq :+
  ora #$80
: sta v_perl,x
  rts
@tone:
  ; vibrato: phase += speed/64 of a cycle; offset = sin × depth/16 semitone, in 1/64 semitones = s64 × depth / 16
  lda v_vibd,x
  bne @vib
  lda v_pal,x             ; no vibrato and no pitch offset: straight from the table
  ora v_pah,x
  bne @fine0
  lda v_note,x
  clc
  adc snd_b
  bvs @top0
  bpl @y0
  lda #0
  beq @y0
@top0:
  lda #127
@y0:
  tay
  jmp @look
@fine0:
  lda #0
  sta snd_vib
  jmp @nv
@vib:
  lda v_vibs,x
  asl
  asl
  clc
  adc v_vibp,x
  sta v_vibp,x
  lsr
  lsr
  tay
  lda sintab,y
  php
  bpl :+
  eor #$FF
  clc
  adc #1
: sta snd_c               ; |s| (0-64)
  lda #0
  sta snd_oh
  ldy v_vibd,x
: clc
  adc snd_c
  bcc :+
  inc snd_oh
: dey
  bne :--
  clc                     ; rounded / 16
  adc #8
  bcc :+
  inc snd_oh
: lsr snd_oh
  ror a
  lsr snd_oh
  ror a
  lsr snd_oh
  ror a
  lsr snd_oh
  ror a
  plp
  bpl :+
  eor #$FF
  clc
  adc #1
: sta snd_vib
@nv:
  ; fine pitch in 1/64 semitones: (note + arp) × 64 + pacc × 4 + vibrato
  lda v_pal,x
  sta snd_ol
  lda v_pah,x
  asl snd_ol
  rol a
  asl snd_ol
  rol a
  sta snd_oh
  lda snd_vib
  bpl :+
  clc
  adc snd_ol
  sta snd_ol
  lda snd_oh
  adc #$FF
  sta snd_oh
  jmp :++
: clc
  adc snd_ol
  sta snd_ol
  lda snd_oh
  adc #0
  sta snd_oh
: lda snd_ol
  and #63
  sta snd_fr
  lda snd_ol              ; whole semitones of the offset: (oh:ol) >> 6
  asl a
  rol snd_oh
  asl a
  rol snd_oh
  lda v_note,x            ; note + arpeggio + the offset's semitones, kept in 0-127
  clc
  adc snd_b
  bvs @top
  bmi @bot
  clc
  adc snd_oh
  bvs @top
  bpl @in
@bot:
  lda #0
  sta snd_fr
  beq @in
@top:
  lda #127
  ldy #0
  sty snd_fr
@in:
  ldy snd_fr
  bne @fine
  tay
@look:                    ; a whole semitone: the period straight from the table
  cpx #2
  beq @tri0
  cpx #7
  beq @saw0
  lda per_p_lo,y
  sta v_perl,x
  lda per_p_hi,y
  sta v_perh,x
  rts
@tri0:
  lda per_t_lo,y
  sta v_perl,x
  lda per_t_hi,y
  sta v_perh,x
  rts
@saw0:
  lda per_s_lo,y
  sta v_perl,x
  lda per_s_hi,y
  sta v_perh,x
  rts
@fine:
  tay
  ; the period table of this voice's kind: T[n] and the step to T[n+1]
  cpx #2
  beq @tri
  cpx #7
  beq @saw
  lda per_p_lo,y
  sta snd_ol
  sec
  sbc per_p_lo+1,y
  sta snd_c
  lda per_p_hi,y
  sta snd_oh
  sbc per_p_hi+1,y
  jmp @interp
@tri:
  lda per_t_lo,y
  sta snd_ol
  sec
  sbc per_t_lo+1,y
  sta snd_c
  lda per_t_hi,y
  sta snd_oh
  sbc per_t_hi+1,y
  jmp @interp
@saw:
  lda per_s_lo,y
  sta snd_ol
  sec
  sbc per_s_lo+1,y
  sta snd_c
  lda per_s_hi,y
  sta snd_oh
  sbc per_s_hi+1,y
@interp:
  ; period = T[n] - (step × frac) / 64: a shift-and-add multiply over frac's six bits, the product's top 16 bits
  sta snd_d               ; step: snd_d (hi) snd_c (lo)
  bne @m16
                          ; a step under 256 (all but the lowest notes): 8 bits (unrolled)
.repeat 6
  lsr snd_fr
  bcc :+
  clc
  adc snd_c
: ror a
  ror snd_a
.endrepeat
  ldy #0
  asl snd_a               ; rounded: (step × frac + 32) >> 6
  adc #0
  sta snd_r
  sec
  lda snd_ol
  sbc snd_r
  sta v_perl,x
  lda snd_oh
  sbc #0
  sta v_perh,x
  rts
@m16:
  lda #0
  sta snd_a
  sta snd_b               ; product: snd_b (hi) A (mid) snd_a (lo)
  ldy #6
@m:
  lsr snd_fr
  bcc :+
  clc
  adc snd_c
  pha
  lda snd_b
  adc snd_d
  sta snd_b
  pla
: ror snd_b
  ror a
  ror snd_a
  dey
  bne @m
  ; (step × frac) << 2 is in b:A:a — the result is b:A, rounded
  asl snd_a
  adc #0
  sta snd_r
  bcc :+
  inc snd_b
: 
  sec
  lda snd_ol
  sbc snd_r
  sta v_perl,x
  lda snd_oh
  sbc snd_b
  sta v_perh,x
  rts

; ---------------- the registers ----------------
duty2a03: .byte $00, $40, $80, $C0
; an effect voice on a VRC6 pulse: its 2A03 duty, and the 2A03 pulse's range (periods above $7FF stay at $7FF, as the
; browser's effect voices do)
fx_pulse:
  lda v_duty,x
  and #3
  tay
  lda dutyvx,y
  sta snd_b
  lda v_perh,x
  cmp #8
  bcc :+
  lda #7
  sta v_perh,x
  lda #$FF
  sta v_perl,x
: lda v_out,x
  rts
dutyvx:   .byte $10, $30, $70, $30     ; an effect's 2A03 duty on a VRC6 pulse: 12.5 % 25 % 50 % 75 %(= 25 %)
output:
  ; pause: the DMC stops once
  lda snd_pause
  beq :+
  lda snd_pz
  bne @p1
  inc snd_pz
  lda #$0F
  sta APUSTATUS
  jmp @p1
: sta snd_pz
  ; a DPCM hit
  lda snd_dmc
  beq @p1
  ldy snd_dmc
  dey
  lda #0
  sta snd_dmc
  lda #$0F
  sta APUSTATUS
  sta $4010               ; rate 15 (33.1 kHz), no loop, no IRQ (the DAC level is left where it is: a jump pops)
  lda dpcm_addr,y
  sta $4012
  lda dpcm_len,y
  sta $4013
  lda #$1F
  sta APUSTATUS
@p1:
  ; 2A03 pulse 1
  lda v_out+0
  and snd_mm
  sta snd_a
  lda v_duty+0
  and #3
  tay
  lda duty2a03,y
  ora #$30
  ora snd_a
  sta $4000
  lda snd_a
  beq @p2
  ldy v_perl+0
  lda v_perh+0
  cmp #8
  bcc :+
  ldy #$FF
  lda #7
: sty $4002
  cmp sh_4003
  bne :+
  ldy v_new+0
  beq @p2
: sta $4003
  sta sh_4003
  lda #0
  sta v_new+0
@p2:
  lda v_out+1
  and snd_mm
  sta snd_a
  lda v_duty+1
  and #3
  tay
  lda duty2a03,y
  ora #$30
  ora snd_a
  sta $4004
  lda snd_a
  beq @tr
  ldy v_perl+1
  lda v_perh+1
  cmp #8
  bcc :+
  ldy #$FF
  lda #7
: sty $4006
  cmp sh_4007
  bne :+
  ldy v_new+1
  beq @tr
: sta $4007
  sta sh_4007
  lda #0
  sta v_new+1
@tr:
  ; triangle: on or off (no volume)
  lda v_out+2
  and snd_mm
  bne :+
  lda #$80
  sta $4008
  jmp @no
: lda #$FF
  sta $4008
  lda v_perl+2
  sta $400A
  lda v_perh+2
  cmp sh_400b
  beq @no
  sta $400B
  sta sh_400b
@no:
  ; noise: an effect's, or the drums'
  ldx #10
  lda sx_busy+2
  bne :+
  ldx #3
: lda v_out,x
  cpx #3
  bne :+
  and snd_mm
: ora #$30
  sta $400C
  lda v_perl,x
  sta $400E
  lda #$08
  sta $400F
  ; VRC6 pulse 1: effect pulse A, or the music's V1
  ldx #8
  lda sx_busy+0
  bne @fx1
  ldx #5
  lda v_duty,x
  and #7
  asl
  asl
  asl
  asl
  sta snd_b
  lda v_out,x
  and snd_mm
  jmp @v1
@fx1:
  jsr fx_pulse
@v1:
  ora snd_b
  sta VRC_P1
  lda v_perl,x
  sta VRC_P1+VRC_LO
  lda v_perh,x
  ora #$80
  sta VRC_P1+VRC_HI
  ; VRC6 pulse 2: effect pulse B, or the music's V2
  ldx #9
  lda sx_busy+1
  bne @fx2
  ldx #6
  lda v_duty,x
  and #7
  asl
  asl
  asl
  asl
  sta snd_b
  lda v_out,x
  and snd_mm
  jmp @v2
@fx2:
  jsr fx_pulse
@v2:
  ora snd_b
  sta VRC_P2
  lda v_perl,x
  sta VRC_P2+VRC_LO
  lda v_perh,x
  ora #$80
  sta VRC_P2+VRC_HI
  ; VRC6 saw
  lda v_out+7
  and snd_mm
  tay
  lda sawtab,y
  sta VRC_SAW
  lda v_perl+7
  sta VRC_SAW+VRC_LO
  lda v_perh+7
  ora #$80
  sta VRC_SAW+VRC_HI
  rts
