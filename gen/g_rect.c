#define thegame thegame_rect
#include "../tatham/rect.c"
#include "common.h"
char *pb_rect(const char *params, const char *seed) {
    PB_SETUP
    int i, w = s->w, h = s->h;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"g\":[", w, h);
    for (i = 0; i < w*h; i++) sbf(&o, "%s%d", i ? "," : "", s->grid[i]);
    sbf(&o, "],\"v\":\"");
    for (i = 0; i < (w+1)*h; i++) sbf(&o, "%d", sol->vedge[i] ? 1 : 0);
    sbf(&o, "\",\"hz\":\"");
    for (i = 0; i < w*(h+1); i++) sbf(&o, "%d", sol->hedge[i] ? 1 : 0);
    sbf(&o, "\"");
    PB_END
}
