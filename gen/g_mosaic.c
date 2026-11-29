#define thegame thegame_mosaic
#include "../tatham/mosaic.c"
#include "common.h"
char *pb_mosaic(const char *params, const char *seed) {
    PB_SETUP
    int i, w = s->width, h = s->height;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"c\":[", w, h);
    for (i = 0; i < w*h; i++) sbf(&o, "%s%d", i ? "," : "", s->board->actual_board[i].shown ? s->board->actual_board[i].clue : -1);
    sbf(&o, "],\"s\":\"");
    for (i = 0; i < w*h; i++) sbf(&o, "%d", (sol->cells_contents[i] & STATE_MARKED) ? 1 : 0);
    sbf(&o, "\"");
    PB_END
}
