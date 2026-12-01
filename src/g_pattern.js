/* Pattern (nonogram). v: 0 empty, 1 filled, 2 crossed */
(() => {
  const CELL = 100, G = 4, FILL = "#e3e8f1", RIM = "#b9c1cf", CLUE = 46;
  const runs = cells => { const out = []; let k = 0; for (const v of cells) { if (v === 1) k++; else if (k) { out.push(k); k = 0; } } if (k) out.push(k); return out; };
  const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  function geo(p) {
    const colMax = Math.max(1, ...p.clues.slice(0, p.w).map(c => c.length)), rowMax = Math.max(1, ...p.clues.slice(p.w).map(c => c.length));
    return { top: colMax * CLUE + 24, left: rowMax * 48 + 36 };
  }
  function lineDone(c, k) {
    const { w, h } = c.p, v = c.s.v;
    const cells = k < w ? [...Array(h)].map((_, y) => v[y * w + k]) : [...Array(w)].map((_, x) => v[(k - w) * w + x]);
    const want = c.p.clues[k], got = runs(cells);
    return eq(want.length ? want : [], got.length ? got : (want.length === 1 && want[0] === 0 ? [0] : []));
  }
  registerGame({
    id: "pattern", name: "Pattern", version: 2,
    blurb: "Paint the hidden picture from the number clues.",
    sizes: ladder(SZ([5, 6, 7, 8, 10, 12]), [["Easy", .2], ["Medium", .08], ["Hard", 0]], (n, g) => ({ p: `${n}x${n}`, giv: g })),
    help: `<p>The numbers beside each row and above each column give the lengths of its filled runs, in order, with at least one gap between them.</p><p><b>Tap</b> to fill, tap again to cross out, again to clear. <b>Drag</b> to paint a line of cells. Clues dim when their line is right.</p>`,
    icon: `<svg viewBox="0 0 100 100">${[[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]].map(([x, y]) => `<rect x="${34 + x * 18}" y="${34 + y * 18}" width="16" height="16" rx="4" fill="${FILL}"/>`).join("")}<g font-size="12" font-weight="800" fill="${C.mut}" text-anchor="middle" font-family="ui-rounded,system-ui"><text x="43" y="27">1</text><text x="61" y="27">3</text><text x="79" y="27">1</text><text x="22" y="46">2</text><text x="22" y="64">3</text><text x="22" y="82">1</text></g></svg>`,
    async generate(sz, seed) { const d = await tatham("pattern", sz.p, seed); return { w: d.w, h: d.h, clues: d.clues, s: [...d.s].map(Number), giv: pickGivens(d.w * d.h, sz.giv, seed) }; },
    init(p) { const v = new Array(p.w * p.h).fill(0); for (const i of p.giv || []) v[i] = p.s[i] ? 1 : 2; return { v }; },
    viewBox(c) { const g = geo(c.p); return [g.left + c.p.w * CELL + 10, g.top + c.p.h * CELL + 10]; },
    draw(c) {
      const { w, h, clues } = c.p, g = geo(c.p), S2 = CELL - 2 * G, sel = c.tmp.paint;
      let s = "";
      // guide bands for the active line
      for (let x = 0; x < w; x++) { const done = lineDone(c, x); clues[x].slice().reverse().forEach((n, k) => { s += S.text(g.left + x * CELL + 50, g.top - 30 - k * CLUE, n, 38, done ? "#4f5561" : C.ink, 'font-weight="700"'); }); }
      for (let y = 0; y < h; y++) { const done = lineDone(c, w + y), cl = clues[w + y]; cl.slice().reverse().forEach((n, k) => { s += S.text(g.left - 38 - k * 48, g.top + y * CELL + 50, n, 38, done ? "#4f5561" : C.ink, 'font-weight="700"'); }); }
      s += `<g transform="translate(${g.left} ${g.top})">`;
      // 5-cell guides
      for (let x = 5; x < w; x += 5) s += S.line(x * CELL, -6, x * CELL, h * CELL + 6, "#3d434e", 3);
      for (let y = 5; y < h; y += 5) s += S.line(-6, y * CELL, w * CELL + 6, y * CELL, "#3d434e", 3);
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) * CELL + G, y = ((i / w) | 0) * CELL + G, v = c.s.v[i];
        if (v === 1) s += S.rect(x, y, S2, S2, 14, RIM) + S.rect(x, y, S2, S2 - 6, 14, FILL);
        else { s += S.rect(x, y, S2, S2, 14, C.tile); if (v === 2) s += `<path d="M${x + 34} ${y + 34}l${S2 - 68} ${S2 - 68}M${x + S2 - 34} ${y + 34}l${-(S2 - 68)} ${S2 - 68}" stroke="#646b77" stroke-width="6" stroke-linecap="round"/>`; }
      }
      return s + "</g>";
    },
    status(c) { let k = 0; for (let i = 0; i < c.p.w + c.p.h; i++) if (!lineDone(c, i)) k++; return k ? `${k} lines to go` : ""; },
    cell(c, x, y) { const g = geo(c.p), cx = Math.floor((x - g.left) / CELL), cy = Math.floor((y - g.top) / CELL); return cx < 0 || cy < 0 || cx >= c.p.w || cy >= c.p.h ? -1 : cy * c.p.w + cx; },
    down(c, x, y) { const i = this.cell(c, x, y); if (i < 0 || (c.p.giv || []).includes(i)) return; c.snap(); const val = (c.s.v[i] + 1) % 3; c.tmp.paint = { val, from: c.s.v[i], i0: i, axis: null, seen: new Set([i]) }; c.s.v[i] = val; c.render(); },
    move(c, x, y) {
      const p = c.tmp.paint; if (!p) return; const i = this.cell(c, x, y); if (i < 0 || p.seen.has(i)) return;
      const w = c.p.w, x0 = p.i0 % w, y0 = (p.i0 / w) | 0, xi = i % w, yi = (i / w) | 0;
      if (!p.axis) p.axis = Math.abs(xi - x0) >= Math.abs(yi - y0) ? "x" : "y";
      const tx = p.axis === "x" ? xi : x0, ty = p.axis === "x" ? y0 : yi;
      // fill straight line from start to current
      const sx = Math.sign(tx - x0), sy = Math.sign(ty - y0); let cx = x0, cy = y0;
      while (cx !== tx || cy !== ty) { cx += sx; cy += sy; const j = cy * w + cx; if (!p.seen.has(j) && c.s.v[j] === p.from && !(c.p.giv || []).includes(j)) { c.s.v[j] = p.val; } p.seen.add(j); }
      c.render();
    },
    up(c) { if (c.tmp.paint) { c.tmp.paint = null; c.changed(); } },
    solved(c) { for (let k = 0; k < c.p.w + c.p.h; k++) if (!lineDone(c, k)) return false; return true; },
    hint(c) {
      const { s } = c.p, v = c.s.v;
      let i = v.findIndex((x, k) => (s[k] && x !== 1) || (!s[k] && x === 1));
      if (i < 0) return false;
      c.snap(); v[i] = s[i] ? 1 : 2; return true;
    },
  });
})();
