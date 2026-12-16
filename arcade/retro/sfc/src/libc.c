// Minimal freestanding libc for the wasm build: a size-class allocator on memory.grow, and the string functions.
#include <stddef.h>
#include <stdint.h>
extern unsigned char __heap_base;
static uintptr_t brk_ = 0, top_ = 0;
static void* morecore(size_t n) {
  if (!brk_) { brk_ = ((uintptr_t)&__heap_base + 15) & ~(uintptr_t)15; top_ = __builtin_wasm_memory_size(0) * 65536; }
  n = (n + 15) & ~(size_t)15;
  while (brk_ + n > top_) { if (__builtin_wasm_memory_grow(0, ((brk_ + n - top_) >> 16) + 1) == (size_t)-1) return 0; top_ = __builtin_wasm_memory_size(0) * 65536; }
  void* p = (void*)brk_; brk_ += n; return p;
}
// block: 16-byte header (class), classes are powers of two from 16 bytes
static void* freel[40];
static int cls(size_t n) { int c = 4; while (((size_t)1 << c) < n) c++; return c; }
void* malloc(size_t n) {
  int c = cls(n ? n : 1);
  void* p;
  if (freel[c]) { p = freel[c]; freel[c] = *(void**)p; }
  else { unsigned char* b = morecore(((size_t)1 << c) + 16); if (!b) return 0; *(int*)b = c; p = b + 16; }
  return p;
}
void free(void* p) { if (!p) return; int c = *(int*)((unsigned char*)p - 16); *(void**)p = freel[c]; freel[c] = p; }
void* memcpy(void* d, const void* s, size_t n) { return __builtin_memcpy(d, s, n); }
void* memmove(void* d, const void* s, size_t n) { return __builtin_memmove(d, s, n); }
void* memset(void* d, int c, size_t n) { return __builtin_memset(d, c, n); }
void* realloc(void* p, size_t n) {
  if (!p) return malloc(n);
  int c = *(int*)((unsigned char*)p - 16);
  if (n <= ((size_t)1 << c)) return p;
  void* q = malloc(n); if (!q) return 0; memcpy(q, p, (size_t)1 << c); free(p); return q;
}
void* calloc(size_t a, size_t b) { void* p = malloc(a * b); if (p) memset(p, 0, a * b); return p; }
int memcmp(const void* a, const void* b, size_t n) { const unsigned char *x = a, *y = b; for (; n; n--, x++, y++) if (*x != *y) return *x - *y; return 0; }
size_t strlen(const char* s) { size_t n = 0; while (s[n]) n++; return n; }
int strcmp(const char* a, const char* b) { while (*a && *a == *b) { a++; b++; } return (unsigned char)*a - (unsigned char)*b; }
