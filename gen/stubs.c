#include <stdio.h>
#include <stdlib.h>
#include <stdarg.h>
#include "../tatham/puzzles.h"
void fatal(const char *fmt, ...) { va_list ap; va_start(ap, fmt); vfprintf(stderr, fmt, ap); va_end(ap); abort(); }
void frontend_default_colour(frontend *fe, float *out) { out[0]=out[1]=out[2]=0.8F; }
void get_random_seed(void **r, int *n) { static char s[8]="pbseed"; *r = dupstr(s); *n = 6; }
void activate_timer(frontend *fe) {}
void deactivate_timer(frontend *fe) {}
#ifdef DEBUGGING
void debug_printf(const char *fmt, ...) {}
#endif
