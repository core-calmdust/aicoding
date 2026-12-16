// The CX4 coprocessor is left out of the site build (no game here uses it; its code needs libm).
#include <stdint.h>
#include "statehandler.h"
void cx4_init(void* mem) {} uint8_t cx4_read(uint32_t a) { return 0xff; } void cx4_write(uint32_t a, uint8_t v) {}
void cx4_run(void) {} void cx4_reset(void) {} void cx4_handleState(StateHandler* sh) {}
