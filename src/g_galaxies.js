/* Galaxies: split the grid into regions, each 180°-symmetric around its dot. a[i] = dot index or -1 */
(() => {
  const CELL = 100, PAD = 12, G = 3;
  const PAL = ["#8fb1e3", "#e4b58f", "#9fd0a4", "#d3a6d9", "#e6d38d", "#93cfd1", "#e49d9b", "#b6c48a", "#b9b1e6", "#d9b8a0", "#8fc3b5", "#e7a9c4"];
  function solRegions(d) {
    const { w, h, sx, e, dots } = d, a = new Array(w * h).fill(-1);
    const edge = (x, y) => e[y * sx + x] === "1";
    dots.forEach(([dx, dy], k) => {
      // tile containing (or touching) the dot
      const tx = Math.min(w - 1, Math.max(0, Math.floor((dx - 1) / 2 + .01))), ty = Math.min(h - 1, Math.max(0, Math.floor((dy - 1) / 2 + .01)));
      if (a[ty * w + tx] >= 0) return;
      const st = [ty * w + tx]; a[st[0]] = k;
      while (st.length) {
        const i = st.pop(), x = i % w, y = (i / w) | 0;
        const go = (nx, ny, ex, ey) => { if (nx < 0 || ny < 0 || nx >= w || ny >= h || edge(ex, ey)) return; const j = ny * w + nx; if (a[j] < 0) { a[j] = k; st.push(j); } };
        go(x + 1, y, 2 * x + 2, 2 * y + 1); go(x - 1, y, 2 * x, 2 * y + 1); go(x, y + 1, 2 * x + 1, 2 * y + 2); go(x, y - 1, 2 * x + 1, 2 * y);
      }
    });
    return a;
  }
  const mirror = (p, k, i) => { const [dx, dy] = p.dots[k], x = i % p.w, y = (i / p.w) | 0, mx = dx - 1 - x, my = dy - 1 - y; return mx >= 0 && my >= 0 && mx < p.w && my < p.h ? my * p.w + mx : -1; };
  // tiles touched by a dot (dot on centre/edge/corner)
  const core = (p, k) => { const [dx, dy] = p.dots[k], xs = dx % 2 ? [(dx - 1) / 2] : [dx / 2 - 1, dx / 2], ys = dy % 2 ? [(dy - 1) / 2] : [dy / 2 - 1, dy / 2], out = []; for (const x of xs) for (const y of ys) if (x >= 0 && y >= 0 && x < p.w && y < p.h) out.push(y * p.w + x); return out; };

  registerGame({
    id: "galaxies", name: "Galaxies", version: 3,
    blurb: "Carve symmetric galaxies around every star.",
    sizes: ladder(SZ([5, 6, 7, 8, 9]), [["Easy", "n"], ["Hard", "u"]], (n, d) => ({ p: `${n}x${n}d${d}` })),
    help: `<p>Divide the grid into galaxies. Each galaxy has exactly one star, and it looks the same when spun 180° around that star.</p><p><b>Drag</b> out from a star to paint its galaxy. The mirror cell fills in for you. <b>Tap</b> a painted cell to clear it.</p>`,
    icon: `<svg viewBox="0 0 100 100"><defs><clipPath id="gc"><rect x="12" y="12" width="76" height="76" rx="12"/></clipPath></defs><g clip-path="url(#gc)"><rect x="12" y="12" width="76" height="76" fill="${PAL[0]}"/><path d="M50 12h38v50H50z" fill="${PAL[1]}"/><path d="M12 62h76v26H12z" fill="${PAL[2]}"/></g><path d="M50 12v50M12 62h76" stroke="#161a21" stroke-width="4"/><g fill="${C.ink}" stroke="#161a21" stroke-width="3"><circle cx="31" cy="37" r="6"/><circle cx="69" cy="37" r="6"/><circle cx="50" cy="75" r="6"/></g></svg>`,
    async generate(sz, seed) { const d = await tatham("galaxies", sz.p, seed); return { w: d.w, h: d.h, dots: d.dots, s: solRegions(d) }; },
    init(p) { const a = new Array(p.w * p.h).fill(-1); p.dots.forEach((_, k) => core(p, k).forEach(i => a[i] = k)); return { a }; },
    viewBox(c) { return [c.p.w * CELL + PAD * 2, c.p.h * CELL + PAD * 2]; },
    draw(c) {
      const { w, h, dots } = c.p, a = c.s.a, W = w * CELL, H = h * CELL;
      let s = `<defs><clipPath id="gb"><rect width="${W}" height="${H}" rx="22"/></clipPath></defs><g transform="translate(${PAD} ${PAD})"><g clip-path="url(#gb)">`;
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) * CELL, y = ((i / w) | 0) * CELL;
        s += a[i] >= 0 ? `<rect x="${x}" y="${y}" width="${CELL + .5}" height="${CELL + .5}" fill="${PAL[a[i] % PAL.length]}"/>` : `<rect x="${x}" y="${y}" width="${CELL + .5}" height="${CELL + .5}" fill="#1f242c"/>` + S.rect(x + G, y + G, CELL - 2 * G, CELL - 2 * G, 12, C.tile);
      }
      let thin = "", thick = "";
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (x < w - 1 && (a[i] >= 0 || a[i + 1] >= 0)) { const d = `M${(x + 1) * CELL} ${y * CELL}v${CELL}`; a[i] !== a[i + 1] ? thick += d : thin += d; }
        if (y < h - 1 && (a[i] >= 0 || a[i + w] >= 0)) { const d = `M${x * CELL} ${(y + 1) * CELL}h${CELL}`; a[i] !== a[i + w] ? thick += d : thin += d; }
      }
      s += `<path d="${thin}" stroke="rgba(20,24,30,.14)" stroke-width="2"/><path d="${thick}" stroke="#12151b" stroke-width="7" stroke-linecap="round"/>`;
      s += `</g><rect width="${W}" height="${H}" rx="22" fill="none" stroke="#12151b" stroke-width="8"/>`;
      dots.forEach(([dx, dy], k) => {
        const x = dx / 2 * CELL, y = dy / 2 * CELL, sel = c.tmp.paint && c.tmp.paint.k === k;
        s += S.circ(x, y, 17, sel ? C.acc : C.ink, 'stroke="#12151b" stroke-width="6"');
      });
      return s + "</g>";
    },
    status(c) { const e = c.s.a.filter(v => v < 0).length; return e ? `${e} cells unclaimed` : ""; },
    cell(c, x, y) { const cx = Math.floor((x - PAD) / CELL), cy = Math.floor((y - PAD) / CELL); return cx < 0 || cy < 0 || cx >= c.p.w || cy >= c.p.h ? -1 : cy * c.p.w + cx; },
    dot(c, x, y) { let best = -1, bd = 34; c.p.dots.forEach(([dx, dy], k) => { const d = Math.hypot(PAD + dx / 2 * CELL - x, PAD + dy / 2 * CELL - y); if (d < bd) { bd = d; best = k; } }); return best; },
    // Cells always change in mirror pairs, so every galaxy stays symmetric around its star.
    clearPair(c, j) {
      const p = c.p, a = c.s.a, old = a[j];
      if (old < 0 || core(p, old).includes(j)) return;
      const m = mirror(p, old, j);
      a[j] = -1;
      if (m >= 0 && a[m] === old && !core(p, old).includes(m)) a[m] = -1;
    },
    assign(c, i, k) {
      const p = c.p, a = c.s.a;
      if (k < 0) { if (a[i] < 0 || core(p, a[i]).includes(i)) return false; this.clearPair(c, i); return true; }
      const m = mirror(p, k, i);
      if (m < 0) return false;
      for (const j of [i, m]) if (a[j] >= 0 && a[j] !== k && core(p, a[j]).includes(j)) return false; // can't take another star's own cells
      for (const j of [i, m]) if (a[j] >= 0 && a[j] !== k) this.clearPair(c, j);
      a[i] = k; a[m] = k;
      return true;
    },
    down(c, x, y) {
      const k = this.dot(c, x, y), i = this.cell(c, x, y);
      c.snap();
      if (k >= 0) { c.tmp.paint = { k, moved: false }; c.render(); return; }
      if (i < 0) { c.hist.pop(); return; }
      c.tmp.paint = { k: c.s.a[i], moved: false, start: i };
    },
    move(c, x, y) {
      const p = c.tmp.paint; if (!p || p.k < 0) return;
      const i = this.cell(c, x, y); if (i < 0 || c.s.a[i] === p.k) return;
      p.moved = true; this.assign(c, i, p.k); c.render();
    },
    up(c) {
      const p = c.tmp.paint; c.tmp.paint = null; if (!p) return;
      if (!p.moved && p.start !== undefined) { if (!this.assign(c, p.start, -1)) { c.hist.pop(); c.render(); return; } }
      else if (!p.moved) { c.hist.pop(); c.render(); return; }
      c.changed();
    },
    solved(c) {
      const p = c.p, a = c.s.a;
      if (a.some(v => v < 0)) return false;
      for (let k = 0; k < p.dots.length; k++) {
        const cells = a.map((v, i) => v === k ? i : -1).filter(i => i >= 0);
        if (!cells.length || !core(p, k).every(i => a[i] === k)) return false;
        if (!cells.every(i => a[mirror(p, k, i)] === k)) return false;
        const seen = new Set([cells[0]]), st = [cells[0]];
        while (st.length) { const i = st.pop(), x = i % p.w, y = (i / p.w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= p.w || ny >= p.h) continue; const j = ny * p.w + nx; if (a[j] === k && !seen.has(j)) { seen.add(j); st.push(j); } } }
        if (seen.size !== cells.length) return false;
      }
      return true;
    },
    hint(c) {
      const { s } = c.p, a = c.s.a;
      let i = a.findIndex((k, j) => k >= 0 && k !== s[j]);
      if (i < 0) i = a.findIndex(k => k < 0);
      if (i < 0) return false;
      c.snap();
      if (s[i] >= 0) this.assign(c, i, s[i]); else this.assign(c, i, -1);
      return true;
    },
  });
})();
