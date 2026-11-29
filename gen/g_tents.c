#define thegame thegame_tents
#include "../tatham/tents.c"
#include "common.h"
char *pb_tents(const char *params, const char *seed) {
    PB_SETUP
    int i, w = s->p.w, h = s->p.h;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"g\":\"", w, h);
    for (i = 0; i < w*h; i++) sbf(&o, "%d", s->grid[i] == TREE ? 1 : 0);
    sbf(&o, "\",\"n\":[");
    for (i = 0; i < w+h; i++) sbf(&o, "%s%d", i ? "," : "", s->numbers->numbers[i]);
    sbf(&o, "],\"s\":\"");
    for (i = 0; i < w*h; i++) sbf(&o, "%d", sol->grid[i] == TENT ? 1 : 0);
    sbf(&o, "\"");
    PB_END
}
