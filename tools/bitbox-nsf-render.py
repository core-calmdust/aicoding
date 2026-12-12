#!/usr/bin/env python3
# Render one track of an NSF to a WAV through Game_Music_Emu (libgme.so.0, e.g. apt install libgme0).
#   python3 tools/bitbox-nsf-render.py in.nsf track(1-) out.wav seconds
import ctypes, sys, wave, array
g = ctypes.CDLL('libgme.so.0')
for f in ('gme_open_file', 'gme_start_track', 'gme_play'): getattr(g, f).restype = ctypes.c_char_p
emu = ctypes.c_void_p(); SR = 44100
e = g.gme_open_file(sys.argv[1].encode(), ctypes.byref(emu), SR); assert not e, e
g.gme_ignore_silence(emu, 1)
e = g.gme_start_track(emu, int(sys.argv[2]) - 1); assert not e, e
N = int(SR * float(sys.argv[4])) * 2; buf = (ctypes.c_short * 4096)(); out = array.array('h')
while len(out) < N:
    e = g.gme_play(emu, 4096, buf); assert not e, e; out.extend(buf)
w = wave.open(sys.argv[3], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out[:N].tobytes()); w.close()
g.gme_delete(emu)
