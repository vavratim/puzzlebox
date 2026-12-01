/* Mosaic (Tatham Mosaic / Fill-a-Pix). v: 0 unknown, 1 filled, 2 empty */
(() => {
  const CELL = 100, PAD = 10, GAP = 4, FILL = "#8fb1e3", FILL_RIM = "#6a8fc7";
  const around = (p, i) => { const { w, h } = p, x = i % w, y = (i / w) | 0, out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push(ny * w + nx); } return out; };
  function clueState(c, i) {
    const n = c.p.c[i]; if (n < 0) return null;
    let f = 0, u = 0; for (const j of around(c.p, i)) { if (c.s.v[j] === 1) f++; else if (c.s.v[j] === 0) u++; }
    if (f > n || f + u < n) return "bad";
    if (u === 0 || f === n) return "done";
    return "open";
  }
  registerGame({
    id: "mosaic", name: "Mosaic", version: 3,
    blurb: "Fill cells so each clue counts its 3×3 block.",
    sizes: ladder(SZ([6, 7, 8, 10, 12]), [["Easy", .25], ["Medium", .1], ["Hard", 0]], (n, g) => ({ p: `${n}x${n}`, giv: g })),
    help: `<p>Each number says how many cells are filled in the 3×3 block around it, itself included.</p><p><b>Tap</b> to fill, tap again to mark empty, again to clear. <b>Drag</b> to paint several cells. Clues dim once they're satisfied.</p>`,
    icon: `<svg viewBox="0 0 100 100">${[[0, 0, 1], [1, 0, 0], [2, 0, 1], [0, 1, 0], [1, 1, 1], [2, 1, 0], [0, 2, 1], [1, 2, 0], [2, 2, 1]].map(([x, y, f]) => `<rect x="${12 + x * 26}" y="${12 + y * 26}" width="24" height="24" rx="6" fill="${f ? FILL : C.tile}"/>`).join("")}<text x="50" y="51" font-size="16" font-weight="800" fill="${C.bg}" text-anchor="middle" dominant-baseline="central" font-family="ui-rounded,system-ui">5</text></svg>`,
    async generate(sz, seed) { const d = await tatham("mosaic", sz.p, seed); return { w: d.w, h: d.h, c: d.c, s: [...d.s].map(Number), giv: pickGivens(d.w * d.h, sz.giv, seed) }; },
    init(p) { const v = p.c.map(() => 0); for (const i of p.giv || []) v[i] = p.s[i] ? 1 : 2; return { v }; },
    viewBox(c) { return [c.p.w * CELL + PAD * 2, c.p.h * CELL + PAD * 2]; },
    draw(c) {
      const { w, h } = c.p;
      let s = `<g transform="translate(${PAD} ${PAD})">`;
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) * CELL + GAP, y = ((i / w) | 0) * CELL + GAP, v = c.s.v[i], S2 = CELL - 2 * GAP;
        if (v === 1) s += S.rect(x, y, S2, S2, 16, FILL_RIM) + S.rect(x, y, S2, S2 - 6, 16, FILL);
        else if (v === 2) s += S.rect(x, y, S2, S2, 16, "#1c2028") + S.circ(x + S2 / 2, y + S2 / 2, 6, "#3d434e");
        else s += S.rect(x, y, S2, S2, 16, C.tile);
      }
      for (let i = 0; i < w * h; i++) {
        const st = clueState(c, i); if (!st) continue;
        const v = c.s.v[i];
        let fill = v === 1 ? "#13161c" : C.ink, op = 1;
        if (st === "done") op = v === 1 ? .45 : .35;
        if (st === "bad") fill = C.red;
        if (v === 2 && st !== "bad") s += S.rect((i % w) * CELL + GAP, ((i / w) | 0) * CELL + GAP, CELL - 2 * GAP, CELL - 2 * GAP, 16, "#1c2028");
        s += S.text((i % w) * CELL + 50, ((i / w) | 0) * CELL + 50 - (v === 1 ? 3 : 0), c.p.c[i], 46, fill, `font-weight="800" opacity="${op}"`);
      }
      return s + "</g>";
    },
    status(c) { let k = 0; c.p.c.forEach((n, i) => { if (n >= 0 && clueState(c, i) !== "done") k++; }); return k ? `${k} clues open` : ""; },
    cell(c, x, y) { const cx = Math.floor((x - PAD) / CELL), cy = Math.floor((y - PAD) / CELL); return cx < 0 || cy < 0 || cx >= c.p.w || cy >= c.p.h ? -1 : cy * c.p.w + cx; },
    down(c, x, y) {
      const i = this.cell(c, x, y); if (i < 0 || (c.p.giv || []).includes(i)) return;
      c.snap();
      const nv = (c.s.v[i] + 1) % 3;
      c.tmp.paint = { val: nv, seen: new Set([i]) };
      c.s.v[i] = nv; c.render();
    },
    move(c, x, y) {
      const p = c.tmp.paint; if (!p) return;
      const i = this.cell(c, x, y); if (i < 0 || p.seen.has(i) || (c.p.giv || []).includes(i)) return;
      p.seen.add(i); c.s.v[i] = p.val; c.render();
    },
    up(c) { if (c.tmp.paint) { c.tmp.paint = null; c.changed(); } },
    solved(c) { return c.p.s.every((f, i) => (f === 1) === (c.s.v[i] === 1)); },
    hint(c) {
      const { w, h } = c.p, want = i => c.p.s[i] ? 1 : 2;
      const wrong = []; for (let i = 0; i < w * h; i++) if (c.s.v[i] && c.s.v[i] !== want(i)) wrong.push(i);
      let pick = wrong[0];
      if (pick === undefined) {
        const cand = []; for (let i = 0; i < w * h; i++) if (!c.s.v[i]) cand.push(i);
        if (!cand.length) return false;
        const score = i => around(c.p, i).reduce((a, j) => a + (c.p.c[j] >= 0 && clueState(c, j) === "open" ? 1 : 0), 0);
        cand.sort((a, b) => score(b) - score(a)); pick = cand[0];
      }
      c.snap(); c.s.v[pick] = want(pick); return true;
    },
  });
})();
