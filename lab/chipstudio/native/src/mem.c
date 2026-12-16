/* BIT8YTE — memory: in WebAssembly a small first-fit allocator over the module's linear memory (blocks kept in an
   address-ordered free list, neighbours merged on free); natively the C library's. Plus the few libc routines the
   compiler may call. */
#include "b8.h"

#if defined(__wasm__)
void *memset(void *d, int c, size_t n) { unsigned char *p = (unsigned char *)d; while (n--) *p++ = (unsigned char)c; return d; }
void *memcpy(void *d, const void *s, size_t n) { unsigned char *p = (unsigned char *)d; const unsigned char *q = (const unsigned char *)s; while (n--) *p++ = *q++; return d; }
void *memmove(void *d, const void *s, size_t n) {
  unsigned char *p = (unsigned char *)d; const unsigned char *q = (const unsigned char *)s;
  if (p < q) { while (n--) *p++ = *q++; } else if (p > q) { p += n; q += n; while (n--) *--p = *--q; }
  return d;
}
extern unsigned char __heap_base;
typedef struct Blk { size_t size; struct Blk *next; } Blk;   /* size: the whole block, header included */
static Blk *freeL = 0; static size_t top = 0, end = 0;
#define HDR 16
static void *grow(size_t n) {
  if (!top) { top = ((size_t)&__heap_base + 15) & ~(size_t)15; end = __builtin_wasm_memory_size(0) * 65536; }
  if (top + n > end) {
    size_t pages = (top + n - end + 65535) / 65536;
    if (__builtin_wasm_memory_grow(0, pages) == (size_t)-1) return 0;
    end += pages * 65536;
  }
  void *p = (void *)top; top += n; return p;
}
void *b8_alloc(size_t n) {
  size_t need = (n + HDR + 15) & ~(size_t)15;
  Blk **pp = &freeL;
  for (Blk *b = freeL; b; pp = &b->next, b = b->next) {
    if (b->size >= need) {
      if (b->size - need >= 64) { Blk *r = (Blk *)((unsigned char *)b + need); r->size = b->size - need; r->next = b->next; *pp = r; b->size = need; }
      else *pp = b->next;
      unsigned char *u = (unsigned char *)b + HDR; memset(u, 0, b->size - HDR); return u;
    }
  }
  Blk *b = (Blk *)grow(need); if (!b) return 0; b->size = need;
  unsigned char *u = (unsigned char *)b + HDR; memset(u, 0, need - HDR); return u;
}
void b8_free(void *p) {
  if (!p) return;
  Blk *b = (Blk *)((unsigned char *)p - HDR), *prev = 0, *cur = freeL;
  while (cur && cur < b) { prev = cur; cur = cur->next; }
  b->next = cur; if (prev) prev->next = b; else freeL = b;
  if (cur && (unsigned char *)b + b->size == (unsigned char *)cur) { b->size += cur->size; b->next = cur->next; }
  if (prev && (unsigned char *)prev + prev->size == (unsigned char *)b) { prev->size += b->size; prev->next = b->next; }
}
#else
void *b8_alloc(size_t n) { return calloc(1, n ? n : 1); }
void b8_free(void *p) { free(p); }
#endif

/* scratch memory the page fills and reads (writes, PCM data, output) */
B8_EXPORT(b8_malloc) void *b8_malloc(int n) { return b8_alloc((size_t)n); }
B8_EXPORT(b8_mfree) void b8_mfree(void *p) { b8_free(p); }
