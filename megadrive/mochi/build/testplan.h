static const unsigned short PLAN[][2] = {{700,0},{2,16},{20,0},{2,16},{3000,0},{0,0}};
static unsigned short plan_i, plan_n, plan_prev;
void test_input(void) {
  unsigned short m;
  while (PLAN[plan_i][0] && plan_n >= PLAN[plan_i][0]) { plan_i++; plan_n = 0; }
  m = PLAN[plan_i][0] ? PLAN[plan_i][1] : 0; plan_n++;
  pad_p = m & ~plan_prev; pad_r = plan_prev & ~m; pad_h = m; plan_prev = m;
}
