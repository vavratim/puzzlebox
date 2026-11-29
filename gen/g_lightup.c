#define thegame thegame_lightup
#include "../tatham/lightup.c"
#include "common.h"
char *pb_lightup(const char *params, const char *seed) {
    PB_SETUP
    int i, n = s->w * s->h;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"g\":[", s->w, s->h);
    /* -2 = white, -1 = black unnumbered, 0..4 = black numbered */
    for (i = 0; i < n; i++) sbf(&o, "%s%d", i ? "," : "", !(s->flags[i] & F_BLACK) ? -2 : (s->flags[i] & F_NUMBERED) ? s->lights[i] : -1);
    sbf(&o, "],\"s\":\"");
    for (i = 0; i < n; i++) sbf(&o, "%d", (sol->flags[i] & F_LIGHT) ? 1 : 0);
    sbf(&o, "\"");
    PB_END
}
