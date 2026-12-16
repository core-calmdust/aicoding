/* BIT8YTE — sample data the page prepares (pcm.js and the machines' own: the DAC's bytes, ADPCM ROMs, BRR, Paula's
   bytes), counted by reference so a channel goes on with the sample it started when the library changes under it. */
#include "chips.h"
Pcm *pcm_new(const void *data, int bytes, int len, double a, double b, double c) {
  Pcm *p = (Pcm *)b8_alloc(sizeof(Pcm)); p->rc = 1; p->len = len; p->a = a; p->b = b; p->c = c;
  p->d.p = b8_alloc(bytes > 0 ? (size_t)bytes : 1); if (bytes > 0 && data) memcpy(p->d.p, data, (size_t)bytes);
  return p;
}
void pcm_unref(Pcm *p) { if (!p) return; if (--p->rc <= 0) { b8_free(p->d.p); b8_free(p); } }
void plist_push(PcmList *L, Pcm *p) {
  if (L->n >= L->cap) { int cap = L->cap ? L->cap * 2 : 16; Pcm **e = (Pcm **)b8_alloc(sizeof(Pcm *) * cap); if (L->e) { memcpy(e, L->e, sizeof(Pcm *) * L->n); b8_free(L->e); } L->e = e; L->cap = cap; }
  L->e[L->n++] = p;
}
void plist_clear(PcmList *L) { for (int i = 0; i < L->n; i++) pcm_unref(L->e[i]); L->n = 0; }
