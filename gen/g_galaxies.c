#define thegame thegame_galaxies
#include "../tatham/galaxies.c"
#include "common.h"
char *pb_galaxies(const char *params, const char *seed) {
    PB_SETUP
    int i, x, y;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"dots\":[", s->w, s->h);
    for (i = 0; i < s->ndots; i++) sbf(&o, "%s[%d,%d]", i ? "," : "", s->dots[i]->x, s->dots[i]->y);
    sbf(&o, "],\"sx\":%d,\"sy\":%d,\"e\":\"", sol->sx, sol->sy);
    for (y = 0; y < sol->sy; y++) for (x = 0; x < sol->sx; x++) sbf(&o, "%d", (SPACE(sol, x, y).flags & F_EDGE_SET) ? 1 : 0);
    sbf(&o, "\"");
    PB_END
}
