#define thegame thegame_bridges
#include "../tatham/bridges.c"
#include "common.h"
char *pb_bridges(const char *params, const char *seed) {
    PB_SETUP
    int i, x, y, w = s->w, h = s->h;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"maxb\":%d,\"is\":[", w, h, s->maxb);
    for (i = 0; i < s->n_islands; i++) sbf(&o, "%s[%d,%d,%d]", i ? "," : "", s->islands[i].x, s->islands[i].y, s->islands[i].count);
    sbf(&o, "],\"lh\":\"");
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) sbf(&o, "%d", GRIDCOUNT(sol, x, y, G_LINEH));
    sbf(&o, "\",\"lv\":\"");
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) sbf(&o, "%d", GRIDCOUNT(sol, x, y, G_LINEV));
    sbf(&o, "\"");
    PB_END
}
