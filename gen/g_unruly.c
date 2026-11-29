#define thegame thegame_unruly
#include "../tatham/unruly.c"
#include "common.h"
char *pb_unruly(const char *params, const char *seed) {
    PB_SETUP
    int i, n = s->w2 * s->h2;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"g\":\"", s->w2, s->h2);
    for (i = 0; i < n; i++) sbf(&o, "%c", s->grid[i] == N_ONE ? '1' : s->grid[i] == N_ZERO ? '0' : '.');
    sbf(&o, "\",\"s\":\"");
    for (i = 0; i < n; i++) sbf(&o, "%c", sol->grid[i] == N_ONE ? '1' : '0');
    sbf(&o, "\"");
    PB_END
}
