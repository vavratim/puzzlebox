/* Kings: one king per row, column and region; kings never touch. v: 0 empty, 1 dot, 2 king, 3 auto-dot */
(() => {
  const CELL = 100, PAD = 12;
  const REG = ["#d1e2ea", "#bdb5db", "#a1ced2", "#dfc2ae", "#e4b1b2", "#c6daa9", "#ead9a1", "#b8cae9", "#d8c3de", "#c9c3b7"];
  const CROWN = "M-26 18 L-28 -16 Q-27 -20 -23 -17 L-12 -6 L-3 -27 Q0 -31 3 -27 L12 -6 L23 -17 Q27 -20 28 -16 L26 18 Q26 25 19 25 L-19 25 Q-26 25 -26 18Z";
  // Recompute automatic dots from the current kings.
  function autodot(c) { autodotV(c.p, c.s.v); }
  function autodotV(p, v) {
    const { n, reg } = p;
    for (let i = 0; i < n * n; i++) if (v[i] === 3) v[i] = 0;
    for (let k = 0; k < n * n; k++) if (v[k] === 2) {
      const kx = k % n, ky = (k / n) | 0;
      for (let i = 0; i < n * n; i++) {
        if (v[i] !== 0) continue;
        const x = i % n, y = (i / n) | 0;
        if (x === kx || y === ky || reg[i] === reg[k] || (Math.abs(x - kx) <= 1 && Math.abs(y - ky) <= 1)) v[i] = 3;
      }
    }
  }
  function conflicts(c) {
    const { n, reg } = c.p, v = c.s.v, ks = []; for (let i = 0; i < n * n; i++) if (v[i] === 2) ks.push(i);
    const bad = new Set();
    for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
      const i = ks[a], j = ks[b], ix = i % n, iy = (i / n) | 0, jx = j % n, jy = (j / n) | 0;
      if (ix === jx || iy === jy || reg[i] === reg[j] || (Math.abs(ix - jx) <= 1 && Math.abs(iy - jy) <= 1)) { bad.add(i); bad.add(j); }
    }
    return { bad, count: ks.length };
  }
  registerGame({
    id: "kings", name: "Kings", version: 4,
    blurb: "One king per row, column and colour. No touching.",
    sizes: ladder(SZ([5, 6, 7, 8, 9]), [["Easy", 2], ["Medium", 1], ["Hard", 0]], (n, g) => ({ n, giv: g })),
    help: `<p>Place one king in every row, every column and every coloured region. Kings can't touch each other, not even diagonally.</p><p><b>Tap</b> once for a dot (ruled out) and twice for a king. Placing a king dots every cell it rules out. <b>Drag</b> to dot several cells.</p>`,
    icon: `<svg viewBox="0 0 100 100"><defs><clipPath id="kc"><rect x="12" y="12" width="76" height="76" rx="12"/></clipPath></defs><g clip-path="url(#kc)"><rect x="12" y="12" width="76" height="76" fill="${REG[0]}"/><path d="M50 12h38v38H50z" fill="${REG[1]}"/><path d="M12 50h38v38H12z" fill="${REG[3]}"/><path d="M50 50h38v38H50z" fill="${REG[2]}"/></g><path d="M50 12v76M12 50h76" stroke="#111" stroke-width="4"/><rect x="12" y="12" width="76" height="76" rx="12" fill="none" stroke="#111" stroke-width="5"/><g transform="translate(31 31) scale(.42)"><path d="${CROWN}" fill="#14161b"/></g><g transform="translate(69 69) scale(.42)"><path d="${CROWN}" fill="#14161b"/></g><circle cx="69" cy="31" r="3.5" fill="#14161b"/><circle cx="31" cy="69" r="3.5" fill="#14161b"/></svg>`,
    async generate(sz, seed) {
      const k = GenCustom.kings(sz.n, makeRng(seed));
      k.giv = makeRng(seed + "|kg").shuffle([...Array(sz.n).keys()]).slice(0, sz.giv).map(r => r * sz.n + k.sol[r]);
      return k;
    },
    init(p) { const v = new Array(p.n * p.n).fill(0); for (const i of p.giv || []) v[i] = 2; autodotV(p, v); return { v }; },
    viewBox(c) { return [c.p.n * CELL + PAD * 2, c.p.n * CELL + PAD * 2]; },
    draw(c) {
      const { n, reg } = c.p, W = n * CELL, { bad } = conflicts(c);
      let s = `<defs><clipPath id="kb"><rect width="${W}" height="${W}" rx="26"/></clipPath></defs><g transform="translate(${PAD} ${PAD})"><g clip-path="url(#kb)">`;
      for (let i = 0; i < n * n; i++) s += `<rect x="${(i % n) * CELL}" y="${((i / n) | 0) * CELL}" width="${CELL + .5}" height="${CELL + .5}" fill="${REG[reg[i] % REG.length]}"/>`;
      let thin = "", thick = "";
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const i = y * n + x;
        if (x < n - 1) { const d = `M${(x + 1) * CELL} ${y * CELL}v${CELL}`; reg[i] !== reg[i + 1] ? thick += d : thin += d; }
        if (y < n - 1) { const d = `M${x * CELL} ${(y + 1) * CELL}h${CELL}`; reg[i] !== reg[i + n] ? thick += d : thin += d; }
      }
      s += `<path d="${thin}" stroke="rgba(30,35,45,.22)" stroke-width="3"/><path d="${thick}" stroke="#0e1014" stroke-width="8" stroke-linecap="round"/>`;
      for (let i = 0; i < n * n; i++) {
        const x = (i % n) * CELL + 50, y = ((i / n) | 0) * CELL + 50, v = c.s.v[i];
        if (v === 1 || v === 3) s += S.circ(x, y, 8, "#14161b");
        if (v === 2 && (c.p.giv || []).includes(i)) s += S.circ(x, y, 40, "rgba(20,22,27,.10)");
        if (v === 2) s += `<g transform="translate(${x} ${y + 2})"><path d="${CROWN}" fill="${bad.has(i) ? "#c94a46" : "#14161b"}"/></g>`;
      }
      s += `</g><rect width="${W}" height="${W}" rx="26" fill="none" stroke="#0e1014" stroke-width="10"/></g>`;
      return s;
    },
    status(c) { const { count, bad } = conflicts(c); return bad.size ? "Kings in conflict" : `${count} / ${c.p.n} kings`; },
    cell(c, x, y) { const n = c.p.n, cx = Math.floor((x - PAD) / CELL), cy = Math.floor((y - PAD) / CELL); return cx < 0 || cy < 0 || cx >= n || cy >= n ? -1 : cy * n + cx; },
    down(c, x, y) {
      const i = this.cell(c, x, y); if (i < 0) return;
      c.snap(); c.tmp.paint = { start: i, seen: new Set([i]), dots: false, fixed: (c.p.giv || []).includes(i) };
    },
    move(c, x, y) {
      const p = c.tmp.paint; if (!p) return;
      const i = this.cell(c, x, y); if (i < 0 || p.seen.has(i)) return;
      if (!p.dots) { p.dots = true; if (c.s.v[p.start] === 0 || c.s.v[p.start] === 3) c.s.v[p.start] = 1; }
      p.seen.add(i); if (c.s.v[i] === 0) c.s.v[i] = 1; c.render();
    },
    up(c) {
      const p = c.tmp.paint; c.tmp.paint = null; if (!p) return;
      if (!p.dots && p.fixed) { c.hist.pop(); return; }
      if (!p.dots) { const v = c.s.v[p.start]; c.s.v[p.start] = v === 3 ? 2 : (v + 1) % 3; }
      autodot(c);
      c.changed();
    },
    solved(c) { const { count, bad } = conflicts(c); if (count !== c.p.n || bad.size) return false; const n = c.p.n, rs = new Set(), cs = new Set(), gs = new Set(); for (let i = 0; i < n * n; i++) if (c.s.v[i] === 2) { rs.add((i / n) | 0); cs.add(i % n); gs.add(c.p.reg[i]); } return rs.size === n && cs.size === n && gs.size === n; },
    hint(c) {
      const { n, sol } = c.p, isK = i => sol[(i / n) | 0] === i % n;
      for (let i = 0; i < n * n; i++) if (c.s.v[i] === 2 && !isK(i)) { c.snap(); c.s.v[i] = 1; autodot(c); return true; }
      for (let r = 0; r < n; r++) { const i = r * n + sol[r]; if (c.s.v[i] !== 2) { c.snap(); c.s.v[i] = 2; autodot(c); return true; } }
      return false;
    },
  });
})();
