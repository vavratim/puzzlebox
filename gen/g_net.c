#define thegame thegame_net
#include "../tatham/net.c"
#include "common.h"
char *pb_net(const char *params, const char *seed) {
    PB_SETUP
    int i, n = s->width * s->height;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"wrap\":%d,\"t\":\"", s->width, s->height, s->wrapping);
    for (i = 0; i < n; i++) sbf(&o, "%x", s->tiles[i] & 0xF);
    sbf(&o, "\",\"s\":\"");
    for (i = 0; i < n; i++) sbf(&o, "%x", sol->tiles[i] & 0xF);
    sbf(&o, "\",\"b\":\"");
    for (i = 0; i < n; i++) sbf(&o, "%x", s->imm->barriers[i] & 0xF);
    sbf(&o, "\"");
    PB_END
}
