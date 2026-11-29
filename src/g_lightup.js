/* Light Up (Akari). g: -2 white, -1 black, 0..4 numbered black. v: 0 empty, 1 bulb, 2 marked */
(() => {
  const CELL = 100, PAD = 10, G = 4;
  const rays = (p, i) => { const { w, h, g } = p, x = i % w, y = (i / w) | 0, out = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let nx = x + dx, ny = y + dy; while (nx >= 0 && ny >= 0 && nx < w && ny < h && g[ny * w + nx] === -2) { out.push(ny * w + nx); nx += dx; ny += dy; } } return out; };
  const orth = (p, i) => { const { w, h } = p, x = i % w, y = (i / w) | 0, out = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push(ny * w + nx); } return out; };
  function analyse(c) {
    const p = c.p, n = p.w * p.h, lit = new Uint8Array(n), clash = new Set(), clue = {};
    for (let i = 0; i < n; i++) if (c.s.v[i] === 1) { lit[i] = 1; for (const j of rays(p, i)) { lit[j] = 1; if (c.s.v[j] === 1) { clash.add(i); clash.add(j); } } }
    for (let i = 0; i < n; i++) if (p.g[i] >= 0) {
      const nb = orth(p, i).filter(j => p.g[j] === -2), b = nb.filter(j => c.s.v[j] === 1).length, free = nb.filter(j => c.s.v[j] === 0 && !lit[j]).length;
      clue[i] = b > p.g[i] || b + free < p.g[i] ? "bad" : b === p.g[i] ? "done" : "open";
    }
    return { lit, clash, clue };
  }
  registerGame({
    id: "lightup", name: "Light Up", version: 1,
    blurb: "Place bulbs until every white cell glows.",
    sizes: [{ label: "7 × 7 · easy", p: "7x7b20s4d0" }, { label: "10 × 10 · tricky", p: "10x10b20s4d1" }, { label: "12 × 12 · hard", p: "12x12b20s4d2" }],
    defaultSize: 0,
    help: `<p>Place bulbs so every open cell is lit. A bulb lights its whole row and column until a wall blocks it.</p><p>Bulbs can't shine on each other, and a numbered wall must touch exactly that many bulbs (above, below, left and right).</p><p><b>Tap</b> to cycle bulb → no-bulb mark → empty.</p>`,
    icon: `<svg viewBox="0 0 100 100"><defs><radialGradient id="lg"><stop offset="0" stop-color="#fff6c4"/><stop offset=".5" stop-color="#f0d779"/><stop offset="1" stop-color="#d8b955"/></radialGradient></defs><rect x="12" y="12" width="76" height="76" rx="12" fill="${C.tile}"/><rect x="12" y="38" width="76" height="24" fill="#4c4630"/><rect x="38" y="12" width="24" height="76" fill="#4c4630"/><rect x="64" y="64" width="24" height="24" rx="6" fill="#0d1014"/><text x="76" y="77" font-size="15" font-weight="800" fill="${C.ink}" text-anchor="middle" dominant-baseline="central" font-family="ui-rounded,system-ui">1</text><circle cx="50" cy="50" r="13" fill="url(#lg)"/></svg>`,
    async generate(sz, seed) { const d = await tatham("lightup", sz.p, seed); return { w: d.w, h: d.h, g: d.g, s: [...d.s].map(Number) }; },
    init(p) { return { v: p.g.map(() => 0) }; },
    viewBox(c) { return [c.p.w * CELL + PAD * 2, c.p.h * CELL + PAD * 2]; },
    draw(c) {
      const { w, h, g } = c.p, { lit, clash, clue } = analyse(c), S2 = CELL - 2 * G;
      let s = `<defs><radialGradient id="bulb" cx=".42" cy=".38" r=".62"><stop offset="0" stop-color="#fff8d2"/><stop offset=".45" stop-color="#f3da7c"/><stop offset="1" stop-color="#d4b350"/></radialGradient><radialGradient id="bulbx" cx=".42" cy=".38" r=".62"><stop offset="0" stop-color="#ffd2cf"/><stop offset="1" stop-color="#d8605b"/></radialGradient><radialGradient id="glow"><stop offset="0" stop-color="rgba(243,218,124,.35)"/><stop offset="1" stop-color="rgba(243,218,124,0)"/></radialGradient></defs><g transform="translate(${PAD} ${PAD})">`;
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) * CELL + G, y = ((i / w) | 0) * CELL + G;
        if (g[i] === -2) s += S.rect(x, y, S2, S2, 14, lit[i] ? (c.solved ? "#5c5434" : "#4a4430") : C.tile);
        else s += S.rect(x, y, S2, S2, 14, "#0c0f13");
      }
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) * CELL + 50, y = ((i / w) | 0) * CELL + 50;
        if (g[i] >= 0) { const st = clue[i]; s += S.text(x, y + 1, g[i], 46, st === "bad" ? C.red : C.ink, `font-weight="800" opacity="${st === "done" ? .35 : 1}"`); }
        if (c.s.v[i] === 1) { const bad = clash.has(i); s += S.circ(x, y, 46, "url(#glow)") + S.circ(x, y + 2, 25, "rgba(0,0,0,.25)") + S.circ(x, y, 25, bad ? "url(#bulbx)" : "url(#bulb)") + S.circ(x - 8, y - 9, 6, "rgba(255,255,255,.55)"); }
        if (c.s.v[i] === 2) s += S.circ(x, y, 7, lit[i] ? "#8a8360" : "#5a606b");
      }
      return s + "</g>";
    },
    status(c) { const { lit } = analyse(c); let k = 0; c.p.g.forEach((v, i) => { if (v === -2 && !lit[i]) k++; }); return k ? `${k} cells in the dark` : ""; },
    cell(c, x, y) { const cx = Math.floor((x - PAD) / CELL), cy = Math.floor((y - PAD) / CELL); return cx < 0 || cy < 0 || cx >= c.p.w || cy >= c.p.h ? -1 : cy * c.p.w + cx; },
    down(c, x, y) { const i = this.cell(c, x, y); if (i < 0 || c.p.g[i] !== -2) return; c.snap(); c.tmp.paint = { val: (c.s.v[i] + 1) % 3, seen: new Set([i]) }; c.s.v[i] = c.tmp.paint.val; c.render(); },
    move(c, x, y) { const p = c.tmp.paint; if (!p || p.val !== 2) return; const i = this.cell(c, x, y); if (i < 0 || p.seen.has(i) || c.p.g[i] !== -2) return; p.seen.add(i); if (c.s.v[i] === 0) c.s.v[i] = 2; c.render(); },
    up(c) { if (c.tmp.paint) { c.tmp.paint = null; c.changed(); } },
    solved(c) { const { lit, clash, clue } = analyse(c); return clash.size === 0 && c.p.g.every((v, i) => v !== -2 || lit[i]) && Object.values(clue).every(s => s === "done"); },
    hint(c) {
      const { s, g } = c.p, v = c.s.v;
      let i = v.findIndex((x, k) => x === 1 && !s[k]);
      if (i >= 0) { c.snap(); v[i] = 2; return true; }
      i = s.findIndex((x, k) => x && v[k] !== 1);
      if (i < 0) return false;
      c.snap(); v[i] = 1; return true;
    },
  });
})();
