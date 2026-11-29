#define thegame thegame_pattern
#include "../tatham/pattern.c"
#include "common.h"
char *pb_pattern(const char *params, const char *seed) {
    PB_SETUP
    game_state_common *cm = s->common; int i, j, w = cm->w, h = cm->h;
    sbf(&o, ",\"w\":%d,\"h\":%d,\"clues\":[", w, h);
    for (i = 0; i < w + h; i++) { sbf(&o, "%s[", i ? "," : ""); for (j = 0; j < cm->rowlen[i]; j++) sbf(&o, "%s%d", j ? "," : "", cm->rowdata[i*cm->rowsize + j]); sbf(&o, "]"); }
    sbf(&o, "],\"s\":\"");
    for (i = 0; i < w*h; i++) sbf(&o, "%d", sol->grid[i] == GRID_FULL ? 1 : 0);
    sbf(&o, "\"");
    PB_END
}
