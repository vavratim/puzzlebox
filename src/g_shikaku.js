/* Shikaku (Tatham Rectangles) */
(() => {
  const CELL = 100, PAD = 10, GAP = 5;
  const PAL = [["#86b8a7", "#5f9a87"], ["#93acd8", "#6a88bd"], ["#c4b371", "#a39252"], ["#cf9fc6", "#ae7ca5"], ["#dc9d88", "#bb7b66"], ["#a2c784", "#7fa762"], ["#8fc3d0", "#68a2b1"], ["#d3c282", "#b2a061"]];

  function solRects(d) {
    const { w, h } = d, id = new Array(w * h).fill(-1), rects = [];
    const vE = (x, y) => d.v[y * w + x] === "1", hE = (x, y) => d.hz[y * w + x] === "1";
    for (let i = 0; i < w * h; i++) {
      if (id[i] >= 0) continue;
      const x0 = i % w, y0 = (i / w) | 0;
      let x1 = x0; while (x1 + 1 < w && !vE(x1 + 1, y0)) x1++;
      let y1 = y0; while (y1 + 1 < h && !hE(x0, y1 + 1)) y1++;
      const r = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) id[y * w + x] = rects.length;
      rects.push(r);
    }
    return rects;
  }
  const inR = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const same = (a, b) => a && b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
  function nums(c, r) { const out = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const v = c.p.g[y * c.p.w + x]; if (v) out.push(v); } return out; }
  const valid = (c, r) => { const n = nums(c, r); return n.length === 1 && n[0] === r.w * r.h; };
  const touch = (a, b) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
  // stable colours: each rect keeps the colour it was given; new ones avoid touching neighbours' colours
  function colourise(c) {
    for (const r of c.s.rects) if (r.c === undefined) {
      const used = new Set(c.s.rects.filter(q => q !== r && q.c !== undefined && touch(q, r)).map(q => q.c));
      const start = (r.x * 3 + r.y * 5 + r.w * 7 + r.h) % PAL.length;
      let k = 0; while (k < PAL.length && used.has((start + k) % PAL.length)) k++;
      r.c = (start + k) % PAL.length;
    }
  }
  const colourOf = (c, r) => PAL[(r.c || 0) % PAL.length];

  registerGame({
    id: "shikaku", name: "Shikaku", version: 3,
    blurb: "Split the grid into rectangles, one number each.",
    sizes: ladder(SZ([5, 6, 7, 8, 9, 10]), [["Easy", .3], ["Medium", .15], ["Hard", 0]], (n, g) => ({ p: `${n}x${n}`, giv: g })),
    help: `<p>Divide the grid into rectangles. Each rectangle holds exactly one number, and that number is its area.</p><p><b>Drag</b> across cells to draw a rectangle. <b>Tap</b> a rectangle to remove it.</p>`,
    icon: `<svg viewBox="0 0 100 100"><rect x="12" y="12" width="36" height="76" rx="9" fill="${PAL[2][0]}"/><rect x="52" y="12" width="36" height="44" rx="9" fill="${PAL[0][0]}"/><rect x="52" y="60" width="36" height="28" rx="9" fill="${PAL[1][0]}"/><g font-size="20" font-weight="800" fill="${C.bg}" text-anchor="middle" font-family="ui-rounded,system-ui"><text x="30" y="57">6</text><text x="70" y="41">4</text><text x="70" y="81">2</text></g></svg>`,
    async generate(sz, seed) { const d = await tatham("rect", sz.p, seed), sol = solRects(d); return { w: d.w, h: d.h, g: d.g, sol, giv: pickGivens(sol.length, sz.giv, seed) }; },
    init(p) { return { rects: (p.giv || []).map(k => ({ x: p.sol[k].x, y: p.sol[k].y, w: p.sol[k].w, h: p.sol[k].h, fixed: 1 })) }; },
    viewBox(c) { return [c.p.w * CELL + PAD * 2, c.p.h * CELL + PAD * 2]; },
    draw(c) {
      const { w, h, g } = c.p;
      let s = `<g transform="translate(${PAD} ${PAD})">`;
      colourise(c);
      const covered = new Uint8Array(w * h);
      for (const r of c.s.rects) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) covered[y * w + x] = 1;
      for (let i = 0; i < w * h; i++) if (!covered[i]) s += S.rect((i % w) * CELL + GAP, ((i / w) | 0) * CELL + GAP, CELL - 2 * GAP, CELL - 2 * GAP, 16, C.tile);
      for (const r of c.s.rects) {
        const ok = valid(c, r), [f, rim] = colourOf(c, r);
        const x = r.x * CELL + GAP, y = r.y * CELL + GAP, W = r.w * CELL - 2 * GAP, H = r.h * CELL - 2 * GAP;
        if (ok) s += S.rect(x, y, W, H, 18, rim) + S.rect(x, y, W, H - 7, 18, f) + (r.fixed ? S.circ(x + 16, y + 16, 5, "rgba(20,23,29,.35)") : "");
        else s += S.rect(x, y, W, H, 18, f, 'opacity=".5"');
      }
      for (let i = 0; i < w * h; i++) if (g[i]) {
        const x = i % w, y = (i / w) | 0, r = c.s.rects.find(r => inR(r, x, y));
        const fill = r && valid(c, r) ? "#14171d" : C.ink;
        s += S.text(x * CELL + 50, y * CELL + 50, g[i], 48, fill, 'font-weight="800" class="num"');
      }
      const d = c.tmp.drag;
      if (d && d.moved) {
        const r = d.rect, n = nums(c, r), ok = n.length === 1 && n[0] === r.w * r.h;
        s += S.rect(r.x * CELL + 3, r.y * CELL + 3, r.w * CELL - 6, r.h * CELL - 6, 18, "rgba(238,242,249,.10)", `stroke="${ok ? C.acc : C.ink}" stroke-width="5"`);
        s += S.text(r.x * CELL + r.w * CELL / 2, r.y * CELL - 2 < 30 ? (r.y + r.h) * CELL + 20 : r.y * CELL - 20, `${r.w}×${r.h}`, 26, ok ? C.acc : C.ink, 'font-weight="700" opacity=".9"');
      }
      return s + "</g>";
    },
    status(c) { const left = c.p.w * c.p.h - c.s.rects.reduce((a, r) => a + r.w * r.h, 0); return left ? `${left} cells left` : ""; },
    cell(c, x, y) { return [Math.max(0, Math.min(c.p.w - 1, Math.floor((x - PAD) / CELL))), Math.max(0, Math.min(c.p.h - 1, Math.floor((y - PAD) / CELL)))]; },
    down(c, x, y) { const [cx, cy] = this.cell(c, x, y); c.tmp.drag = { x0: cx, y0: cy, rect: { x: cx, y: cy, w: 1, h: 1 }, moved: false }; },
    move(c, x, y) {
      const d = c.tmp.drag; if (!d) return;
      const [cx, cy] = this.cell(c, x, y);
      const r = { x: Math.min(d.x0, cx), y: Math.min(d.y0, cy), w: Math.abs(cx - d.x0) + 1, h: Math.abs(cy - d.y0) + 1 };
      if (!same(r, d.rect) || (!d.moved && (cx !== d.x0 || cy !== d.y0))) { d.rect = r; d.moved = d.moved || cx !== d.x0 || cy !== d.y0; c.render(); }
    },
    up(c) {
      const d = c.tmp.drag; c.tmp.drag = null; if (!d) return;
      const r = d.rect;
      if (!d.moved) {
        const hit = c.s.rects.findIndex(q => inR(q, r.x, r.y));
        if (hit >= 0 && c.s.rects[hit].fixed) { c.render(); return; }
        if (hit >= 0) { c.snap(); c.s.rects.splice(hit, 1); c.changed(); return; }
        if (c.p.g[r.y * c.p.w + r.x] === 1) { c.snap(); c.s.rects.push(r); c.changed(); return; }
        c.render(); return;
      }
      if (c.s.rects.some(q => q.fixed && overlap(q, r))) { c.render(); return; }
      c.snap();
      c.s.rects = c.s.rects.filter(q => !overlap(q, r));
      c.s.rects.push(r);
      c.changed();
    },
    solved(c) {
      const area = c.s.rects.reduce((a, r) => a + r.w * r.h, 0);
      return area === c.p.w * c.p.h && c.s.rects.every(r => valid(c, r));
    },
    hint(c) {
      const bad = c.s.rects.find(r => !c.p.sol.some(q => same(q, r)));
      const miss = c.p.sol.find(q => !c.s.rects.some(r => same(q, r)));
      if (!miss && !bad) return false;
      c.snap();
      const r = miss || bad;
      if (miss) { c.s.rects = c.s.rects.filter(q => !overlap(q, miss)); c.s.rects.push({ x: miss.x, y: miss.y, w: miss.w, h: miss.h }); }
      else c.s.rects = c.s.rects.filter(q => q !== bad);
      return true;
    },
  });
})();
