#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdarg.h>
typedef struct { char *b; size_t n, cap; } sb;
static void sbf(sb *s, const char *fmt, ...) {
    va_list ap; char tmp[4096]; int k;
    va_start(ap, fmt); k = vsnprintf(tmp, sizeof tmp, fmt, ap); va_end(ap);
    if (s->n + k + 1 > s->cap) { s->cap = (s->n + k + 1) * 2; s->b = realloc(s->b, s->cap); }
    memcpy(s->b + s->n, tmp, k + 1); s->n += k;
}
#define PB_SETUP \
    game_params *p = default_params(); decode_params(p, params); \
    random_state *rs = random_new(seed, strlen(seed)); \
    char *aux = NULL; char *desc = new_game_desc(p, rs, &aux, false); \
    game_state *s = new_game(NULL, p, desc); \
    const char *err = NULL; char *mv = solve_game(s, s, aux, &err); \
    game_state *sol = mv ? execute_move(s, mv) : NULL; \
    sb o = {0}; sbf(&o, "{\"desc\":\"%s\"", desc);
#define PB_END sbf(&o, "}"); return o.b;
