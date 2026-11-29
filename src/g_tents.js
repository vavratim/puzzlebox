/* Tents. g: 1 tree. v: 0 empty, 1 tent, 2 grass */
(() => {
  const CELL = 100, PAD = 10, G = 4, NUM = 70;
  const TREE = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-5" y="12" width="10" height="24" rx="3" fill="#8a6644"/><circle cx="0" cy="-4" r="27" fill="#3f8a55"/><circle cx="-9" cy="-12" r="16" fill="#58a76a"/><circle cx="8" cy="-16" r="9" fill="#74bf82" opacity=".8"/></g>`;
  const TENT = (x, y, bad) => `<g transform="translate(${x} ${y + 4})"><path d="M0 -32 L34 26 H-34Z" fill="${bad ? "#d9625c" : "#e5965f"}"/><path d="M0 -32 L34 26 H0Z" fill="${bad ? "#b94b46" : "#c97946"}"/><path d="M0 -6 L13 26 H-13Z" fill="#3b2a22"/><path d="M-38 27H38" stroke="#14171d" stroke-width="5" stroke-linecap="round" opacity=".5"/></g>`;
  function check(c) {
    const { w, h } = c.p, v = c.s.v, bad = new Set();
    for (let i = 0; i < w * h; i++) if (v[i] === 1) {
      const x = i % w, y = (i / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && v[ny * w + nx] === 1) { bad.add(i); bad.add(ny * w + nx); } }
    }
    const cnt = [];
    for (let k = 0; k < w; k++) { let t = 0, e = 0; for (let y = 0; y < h; y++) { const i = y * w + k; if (v[i] === 1) t++; else if (!v[i] && !c.p.g[i]) e++; } cnt.push([t, e]); }
    for (let k = 0; k < h; k++) { let t = 0, e = 0; for (let x = 0; x < w; x++) { const i = k * w + x; if (v[i] === 1) t++; else if (!v[i] && !c.p.g[i]) e++; } cnt.push([t, e]); }
    return { bad, cnt };
  }
  registerGame({
    id: "tents", name: "Tents", version: 1,
    blurb: "Pitch one tent beside every tree.",
    sizes: [{ label: "6 × 6", p: "6x6de" }, { label: "8 × 8", p: "8x8de" }, { label: "10 × 10 · tricky", p: "10x10dt" }, { label: "12 × 12 · tricky", p: "12x12dt" }],
    defaultSize: 1,
    help: `<p>Every tree gets its own tent, directly above, below, left or right of it.</p><p>Tents never touch each other, not even diagonally. The numbers count the tents in each row and column.</p><p><b>Tap</b> to cycle tent → grass → empty. <b>Drag</b> to lay grass on several cells.</p>`,
    icon: `<svg viewBox="0 0 100 100"><rect x="12" y="12" width="76" height="76" rx="12" fill="#2a3a30"/><g transform="translate(34 50) scale(.55)">${TREE(0, 0)}</g><g transform="translate(68 52) scale(.55)">${TENT(0, 0)}</g></svg>`,
    async generate(sz, seed) { const d = await tatham("tents", sz.p, seed); return { w: d.w, h: d.h, g: [...d.g].map(Number), n: d.n, s: [...d.s].map(Number) }; },
    init(p) { return { v: p.g.map(() => 0) }; },
    viewBox(c) { return [c.p.w * CELL + PAD * 2 + NUM, c.p.h * CELL + PAD * 2 + NUM]; },
    draw(c) {
      const { w, h, g, n } = c.p, { bad, cnt } = check(c), S2 = CELL - 2 * G;
      let s = `<g transform="translate(${PAD} ${PAD})">`;
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) * CELL + G, y = ((i / w) | 0) * CELL + G, v = c.s.v[i];
        s += S.rect(x, y, S2, S2, 14, v === 2 ? "#2f4a37" : g[i] ? "#2c3b31" : "#283029");
        if (v === 2) s += `<g fill="#5f9a6a" opacity=".9"><path d="M${x + 34} ${y + 62}l4 -16 4 16z"/><path d="M${x + 46} ${y + 62}l4 -20 4 20z"/><path d="M${x + 58} ${y + 62}l4 -14 4 14z"/></g>`;
      }
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) * CELL + 50, y = ((i / w) | 0) * CELL + 50;
        if (g[i]) s += TREE(x, y);
        if (c.s.v[i] === 1) s += TENT(x, y, bad.has(i));
      }
      const nfill = (k) => { const [t, e] = cnt[k], want = n[k]; return t > want || t + e < want ? C.red : t === want ? "#5d6470" : C.ink; };
      for (let x = 0; x < w; x++) s += S.text(x * CELL + 50, h * CELL + 38, n[x], 40, nfill(x), 'font-weight="700"');
      for (let y = 0; y < h; y++) s += S.text(w * CELL + 36, y * CELL + 50, n[w + y], 40, nfill(w + y), 'font-weight="700"');
      return s + "</g>";
    },
    status(c) { const t = c.s.v.filter(v => v === 1).length, want = c.p.s.filter(Boolean).length; return `${t} / ${want} tents`; },
    cell(c, x, y) { const cx = Math.floor((x - PAD) / CELL), cy = Math.floor((y - PAD) / CELL); return cx < 0 || cy < 0 || cx >= c.p.w || cy >= c.p.h ? -1 : cy * c.p.w + cx; },
    down(c, x, y) { const i = this.cell(c, x, y); if (i < 0 || c.p.g[i]) return; c.snap(); c.tmp.paint = { start: i, seen: new Set([i]), drag: false }; },
    move(c, x, y) {
      const p = c.tmp.paint; if (!p) return; const i = this.cell(c, x, y); if (i < 0 || p.seen.has(i)) return;
      if (!p.drag) { p.drag = true; if (!c.s.v[p.start]) c.s.v[p.start] = 2; }
      p.seen.add(i); if (!c.p.g[i] && !c.s.v[i]) c.s.v[i] = 2; c.render();
    },
    up(c) { const p = c.tmp.paint; c.tmp.paint = null; if (!p) return; if (!p.drag) { const v = c.s.v[p.start]; c.s.v[p.start] = v === 0 ? 1 : v === 1 ? 2 : 0; } c.changed(); },
    solved(c) { return c.p.s.every((t, i) => (t === 1) === (c.s.v[i] === 1)); },
    hint(c) {
      const { s } = c.p, v = c.s.v;
      let i = v.findIndex((x, k) => x === 1 && !s[k]);
      if (i >= 0) { c.snap(); v[i] = 2; return true; }
      i = s.findIndex((x, k) => x && v[k] !== 1);
      if (i < 0) return false;
      c.snap(); v[i] = 1; return true;
    },
  });
})();
