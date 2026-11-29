/* Flood (Tatham Flood) */
(() => {
  const CELL = 64, PAL = ["#56ae57", "#de5856", "#6a98e6", "#e4bf50", "#9b80d9", "#4fb5ab"];
  const TOP = 120, SW = 112;

  function region(g, w, h) {
    const c0 = g[0], seen = new Uint8Array(w * h), st = [0]; seen[0] = 1;
    while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (!seen[j] && g[j] === c0) { seen[j] = 1; st.push(j); } } }
    return seen;
  }
  function flood(g, w, h, col) { const r = region(g, w, h); const out = g.slice(); for (let i = 0; i < out.length; i++) if (r[i]) out[i] = col; return out; }
  const regionSize = (g, w, h) => region(g, w, h).reduce((a, b) => a + b, 0);

  registerGame({
    id: "flood", name: "Flood", version: 2,
    blurb: "Flood the board with one colour, within the move limit.",
    sizes: [{ label: "Small · 3 colours", p: "8x11c3m1" }, { label: "Medium · 4 colours", p: "10x14c4m2" }, { label: "Large · 5 colours", p: "12x16c5m2" }, { label: "Huge · 6 colours", p: "14x18c6m3" }],
    defaultSize: 1,
    tools: ["restart", "hint"],
    help: `<p>The flood starts in the top-left corner. Pick a colour to grow it into every touching cell of that colour.</p><p>Turn the whole board one colour before you run out of moves. <b>Tap</b> a swatch, or tap any cell to use its colour.</p>`,
    icon: `<svg viewBox="0 0 100 100"><defs><clipPath id="fc"><rect x="12" y="12" width="76" height="76" rx="12"/></clipPath></defs><g clip-path="url(#fc)"><rect x="12" y="12" width="76" height="76" fill="${PAL[0]}"/><path d="M50 12h38v34H70v20H50z" fill="${PAL[1]}"/><path d="M30 46h40v26H48v16H30z" fill="${PAL[2]}"/></g></svg>`,
    async generate(sz, seed) { const d = await tatham("flood", sz.p, seed); return { w: d.w, h: d.h, k: d.k, limit: d.limit, g: [...d.g].map(Number), sol: [...d.s].map(Number) }; },
    init(p) { return { g: p.g.slice(), moves: [] }; },
    viewBox(c) { return [c.p.w * CELL + 20, c.p.h * CELL + TOP + SW + 20]; },
    draw(c) {
      const { w, h, k, limit } = c.p, g = c.s.g, W = w * CELL, H = h * CELL;
      const left = limit - c.s.moves.length;
      const vw = W + 20;
      let s = "";
      // moves pill
      const txt = left === 1 ? "1 move" : `${Math.max(0, left)} moves`;
      s += S.rect(vw / 2 - 130, 22, 260, 76, 38, "none", `stroke="${left < 0 ? C.red : C.ink}" stroke-width="5"`);
      s += S.text(vw / 2, 61, txt, 40, left < 0 ? C.red : C.ink, 'font-weight="600" font-family="ui-monospace,SFMono-Regular,Menlo,monospace"');
      s += `<g transform="translate(10 ${TOP})"><defs><clipPath id="bc"><rect width="${W}" height="${H}" rx="20"/></clipPath></defs><g clip-path="url(#bc)">`;
      for (let i = 0; i < w * h; i++) s += `<rect x="${(i % w) * CELL}" y="${((i / w) | 0) * CELL}" width="${CELL + .5}" height="${CELL + .5}" fill="${PAL[g[i]]}"/>`;
      let thin = "", thick = "";
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (x < w - 1) { const d = `M${(x + 1) * CELL} ${y * CELL}v${CELL}`; if (g[i] !== g[i + 1]) thick += d; else thin += d; }
        if (y < h - 1) { const d = `M${x * CELL} ${(y + 1) * CELL}h${CELL}`; if (g[i] !== g[i + w]) thick += d; else thin += d; }
      }
      s += `<path d="${thin}" stroke="rgba(0,0,0,.22)" stroke-width="2"/><path d="${thick}" stroke="#10131a" stroke-width="5" stroke-linecap="square"/>`;
      s += `</g><rect width="${W}" height="${H}" rx="20" fill="none" stroke="#10131a" stroke-width="7"/></g>`;
      // swatches
      const sz = 96, gap = 22, tot = k * sz + (k - 1) * gap, x0 = (vw - tot) / 2, y0 = TOP + H + 30;
      for (let i = 0; i < k; i++) {
        const x = x0 + i * (sz + gap), cur = g[0] === i;
        s += S.rect(x, y0, sz, sz, 22, PAL[i], cur ? `stroke="${C.ink}" stroke-width="7"` : "");
      }
      c.tmp.sw = { x0, y0, sz, gap, k };
      return s;
    },
    status(c) { return ""; },
    down(c, x, y) { c.tmp.down = [x, y]; },
    up(c, x, y) {
      const { w, h } = c.p, sw = c.tmp.sw; let col = -1;
      if (sw && y >= sw.y0 - 10 && y <= sw.y0 + sw.sz + 10) {
        for (let i = 0; i < sw.k; i++) { const sx = sw.x0 + i * (sw.sz + sw.gap); if (x >= sx - 8 && x <= sx + sw.sz + 8) col = i; }
      } else {
        const cx = Math.floor((x - 10) / CELL), cy = Math.floor((y - TOP) / CELL);
        if (cx >= 0 && cy >= 0 && cx < w && cy < h) col = c.s.g[cy * w + cx];
      }
      if (col < 0 || col === c.s.g[0]) return;
      c.snap(); c.s.g = flood(c.s.g, w, h, col); c.s.moves.push(col); c.changed();
    },
    solved(c) { return c.s.g.every(v => v === c.s.g[0]) && c.s.moves.length <= c.p.limit; },
    lost(c) { return c.s.moves.length >= c.p.limit && !c.s.g.every(v => v === c.s.g[0]); },
    loseText(c) { return `The board needs more than ${c.p.limit} moves from here.`; },
    hint(c) {
      const { w, h, k, sol } = c.p, m = c.s.moves;
      if (c.s.g.every(v => v === c.s.g[0])) return false;
      let col;
      const onPath = m.every((v, i) => v === sol[i]);
      if (onPath && m.length < sol.length) col = sol[m.length];
      else { // greedy two-ply
        let best = -1;
        for (let a = 0; a < k; a++) { if (a === c.s.g[0]) continue; const g1 = flood(c.s.g, w, h, a); let sc = regionSize(g1, w, h) * 1.0; for (let b = 0; b < k; b++) if (b !== a) sc = Math.max(sc, regionSize(flood(g1, w, h, b), w, h) * .999); if (sc > best) { best = sc; col = a; } }
      }
      c.snap(); c.s.g = flood(c.s.g, w, h, col); c.s.moves.push(col); return true;
    },
  });
})();
