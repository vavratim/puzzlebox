/* Unruly: two tile types; equal counts per row/col; never three alike in a line. v: -1 empty, 0 = sun, 1 = moon */
(() => {
  const CELL = 100, PAD = 10, G = 5;
  const T = [
    { base: "#7fa3dc", hi: "#a9c3ec", sym: (x, y) => S.circ(x, y, 17, "#161a21") },                                            // blue, dot
    { base: "#86bd8b", hi: "#b2d8b3", sym: (x, y) => S.rect(x - 16, y - 16, 32, 32, 8, "none", 'stroke="#161a21" stroke-width="6"') }, // green, square
  ];
  function errors(c) {
    const { w, h } = c.p, v = c.s.v, bad = new Set();
    const line = (cells) => {
      for (let k = 0; k + 2 < cells.length; k++) { const [a, b, d] = [cells[k], cells[k + 1], cells[k + 2]]; if (v[a] >= 0 && v[a] === v[b] && v[b] === v[d]) { bad.add(a); bad.add(b); bad.add(d); } }
      for (const t of [0, 1]) { const n = cells.filter(i => v[i] === t).length; if (n > cells.length / 2) cells.forEach(i => { if (v[i] === t) bad.add(i); }); }
    };
    for (let y = 0; y < h; y++) line([...Array(w)].map((_, x) => y * w + x));
    for (let x = 0; x < w; x++) line([...Array(h)].map((_, y) => y * w + x));
    return bad;
  }
  registerGame({
    id: "unruly", name: "Unruly", version: 1,
    blurb: "Balance two tiles. Never three alike in a row.",
    sizes: [{ label: "6 × 6", p: "6x6de" }, { label: "8 × 8", p: "8x8de" }, { label: "10 × 10", p: "10x10dn" }, { label: "12 × 12", p: "12x12dn" }],
    defaultSize: 0,
    help: `<p>Fill every cell with a blue or a green tile.</p><p>Each row and column has as many blue as green, and no three of the same tile can sit next to each other in a line.</p><p><b>Tap</b> to cycle blue → green → empty. Tiles that break a rule are outlined in red.</p>`,
    icon: `<svg viewBox="0 0 100 100"><defs><clipPath id="uc" clipPathUnits="objectBoundingBox"><rect width="1" height="1" rx=".22"/></clipPath></defs>${[[0, 0, 0], [1, 0, 1], [0, 1, 1], [1, 1, 0]].map(([x, y, t]) => `<g clip-path="url(#uc)"><rect x="${14 + x * 38}" y="${14 + y * 38}" width="34" height="34" fill="${T[t].base}"/><path d="M${14 + x * 38} ${14 + y * 38}h34L${14 + x * 38} ${48 + y * 38}z" fill="${T[t].hi}"/></g>${t ? `<rect x="${24 + x * 38}" y="${24 + y * 38}" width="14" height="14" rx="3" fill="none" stroke="#161a21" stroke-width="3"/>` : `<circle cx="${31 + x * 38}" cy="${31 + y * 38}" r="7" fill="#161a21"/>`}`).join("")}</svg>`,
    async generate(sz, seed) { const d = await tatham("unruly", sz.p, seed); return { w: d.w, h: d.h, g: [...d.g].map(ch => ch === "." ? -1 : ch === "1" ? 0 : 1), s: [...d.s].map(ch => ch === "1" ? 0 : 1) }; },
    init(p) { return { v: p.g.slice() }; },
    viewBox(c) { return [c.p.w * CELL + PAD * 2, c.p.h * CELL + PAD * 2]; },
    draw(c) {
      const { w, h, g } = c.p, bad = errors(c), S2 = CELL - 2 * G;
      let s = `<defs><clipPath id="tcl" clipPathUnits="objectBoundingBox"><rect width="1" height="1" rx=".2"/></clipPath></defs><g transform="translate(${PAD} ${PAD})">`;
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) * CELL + G, y = ((i / w) | 0) * CELL + G, v = c.s.v[i];
        if (v < 0) { s += S.rect(x, y, S2, S2, 18, "#262b33") + S.rect(x + 3, y + 3, S2 - 6, S2 - 6, 15, C.tile); continue; }
        const t = T[v];
        s += `<g clip-path="url(#tcl)"><rect x="${x}" y="${y}" width="${S2}" height="${S2}" fill="${t.base}"/><path d="M${x} ${y}h${S2}L${x} ${y + S2}z" fill="${t.hi}"/></g>`;
        s += t.sym(x + S2 / 2, y + S2 / 2);
        if (g[i] >= 0) s += S.rect(x + 8, y + 8, S2 - 16, S2 - 16, 12, "none", 'stroke="rgba(22,26,33,.18)" stroke-width="3"');
        if (bad.has(i)) s += S.rect(x - 1, y - 1, S2 + 2, S2 + 2, 19, "none", `stroke="${C.red}" stroke-width="6"`);
      }
      return s + "</g>";
    },
    status(c) { const e = c.s.v.filter(v => v < 0).length; return e ? `${e} cells to fill` : ""; },
    cell(c, x, y) { const cx = Math.floor((x - PAD) / CELL), cy = Math.floor((y - PAD) / CELL); return cx < 0 || cy < 0 || cx >= c.p.w || cy >= c.p.h ? -1 : cy * c.p.w + cx; },
    down(c, x, y) { c.tmp.d = this.cell(c, x, y); },
    up(c, x, y) {
      const i = this.cell(c, x, y); if (i < 0 || i !== c.tmp.d || c.p.g[i] >= 0) return;
      c.snap(); const v = c.s.v[i]; c.s.v[i] = v === -1 ? 0 : v === 0 ? 1 : -1; c.changed();
    },
    solved(c) { return c.s.v.every(v => v >= 0) && errors(c).size === 0; },
    hint(c) {
      const { s } = c.p, v = c.s.v;
      let i = v.findIndex((x, k) => x >= 0 && x !== s[k]);
      if (i < 0) i = v.findIndex(x => x < 0);
      if (i < 0) return false;
      c.snap(); v[i] = s[i]; return true;
    },
  });
})();
