#define thegame thegame_flood
#include "../tatham/flood.c"
#include "common.h"
char *pb_flood(const char *params, const char *seed) {
    PB_SETUP
    int i, w = s->w, h = s->h;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"k\":%d,\"limit\":%d,\"g\":\"", w, h, s->colours, s->movelimit);
    for (i = 0; i < w*h; i++) sbf(&o, "%d", s->grid[i]);
    sbf(&o, "\",\"s\":\"");
    if (sol && sol->soln) for (i = 0; i < sol->soln->nmoves; i++) sbf(&o, "%d", sol->soln->moves[i]);
    sbf(&o, "\"");
    PB_END
}
