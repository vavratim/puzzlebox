/* Atoms (Tatham Bridges) */
(() => {
  const CELL = 100, PAD = 30, R = 36;
  const key = (a, b) => a < b ? a + "-" + b : b + "-" + a;

  function prep(d) {
    const { w, h } = d, is = d.is.map(([x, y, n]) => ({ x, y, n }));
    const at = new Map(is.map((p, i) => [p.y * w + p.x, i]));
    const nb = is.map(p => {
      const out = {};
      for (const [dir, dx, dy] of [["r", 1, 0], ["d", 0, 1], ["l", -1, 0], ["u", 0, -1]]) {
        let x = p.x + dx, y = p.y + dy;
        while (x >= 0 && y >= 0 && x < w && y < h) { if (at.has(y * w + x)) { out[dir] = at.get(y * w + x); break; } x += dx; y += dy; }
      }
      return out;
    });
    const sol = {};
    is.forEach((p, i) => {
      if (nb[i].r !== undefined) { const v = +d.lh[p.y * w + p.x + 1]; if (v) sol[key(i, nb[i].r)] = v; }
      if (nb[i].d !== undefined) { const v = +d.lv[(p.y + 1) * w + p.x]; if (v) sol[key(i, nb[i].d)] = v; }
    });
    return { w, h, maxb: d.maxb, is, nb, sol };
  }
  const deg = (c, i) => { let s = 0; for (const k in c.s.b) { const [a, b] = k.split("-").map(Number); if (a === i || b === i) s += c.s.b[k]; } return s; };
  function seg(p, k) { const [a, b] = k.split("-").map(Number), A = p.is[a], B = p.is[b]; return A.y === B.y ? { hz: true, c: A.y, lo: Math.min(A.x, B.x), hi: Math.max(A.x, B.x) } : { hz: false, c: A.x, lo: Math.min(A.y, B.y), hi: Math.max(A.y, B.y) }; }
  const cross = (s, t) => s.hz !== t.hz && (s.hz ? (t.c > s.lo && t.c < s.hi && s.c > t.lo && s.c < t.hi) : (s.c > t.lo && s.c < t.hi && t.c > s.lo && t.c < s.hi));
  function blockers(c, k) { const s = seg(c.p, k); return Object.keys(c.s.b).filter(q => c.s.b[q] && cross(s, seg(c.p, q))); }
  function connected(c) {
    const n = c.p.is.length, adj = Array.from({ length: n }, () => []);
    for (const k in c.s.b) if (c.s.b[k]) { const [a, b] = k.split("-").map(Number); adj[a].push(b); adj[b].push(a); }
    const seen = new Set([0]), st = [0]; while (st.length) for (const j of adj[st.pop()]) if (!seen.has(j)) { seen.add(j); st.push(j); }
    return seen.size === n;
  }
  const px = v => PAD + v * CELL + 50;

  registerGame({
    id: "atoms", name: "Atoms", version: 2,
    blurb: "Bond every atom with the number of links it shows.",
    sizes: [{ label: "Small · easy", p: "7x7i30e10m2d0" }, { label: "Medium", p: "8x8i30e10m2d1" }, { label: "Large · hard", p: "10x10i30e10m2d2" }],
    defaultSize: 0,
    help: `<p>Connect the atoms with straight bonds so each atom has as many bonds as its number. Up to two bonds can join the same pair. Bonds can't cross, and all atoms must end up in one connected group.</p><p><b>Drag</b> from one atom toward another to add a bond. A third drag removes them. <b>Tap</b> a bond to remove one.</p>`,
    icon: `<svg viewBox="0 0 100 100"><path d="M26 30H74" stroke="${C.ink}" stroke-width="5"/><path d="M22 34V72M30 34V72" stroke="${C.ink}" stroke-width="5"/><circle cx="26" cy="28" r="14" fill="${C.ink}"/><circle cx="74" cy="28" r="14" fill="${C.bg}" stroke="${C.ink}" stroke-width="4"/><circle cx="26" cy="74" r="14" fill="${C.ink}"/><g font-size="16" font-weight="800" text-anchor="middle" dominant-baseline="central" font-family="ui-rounded,system-ui"><text x="26" y="29" fill="${C.bg}">3</text><text x="74" y="29" fill="${C.ink}">2</text><text x="26" y="75" fill="${C.bg}">2</text></g></svg>`,
    async generate(sz, seed) { return prep(await tatham("bridges", sz.p, seed)); },
    init() { return { b: {} }; },
    viewBox(c) { return [c.p.w * CELL + PAD * 2, c.p.h * CELL + PAD * 2]; },
    draw(c) {
      const { w, h, is } = c.p;
      let s = "";
      let grid = "";
      for (let x = 0; x < w; x++) grid += `M${px(x)} ${PAD}V${PAD + h * CELL}`;
      for (let y = 0; y < h; y++) grid += `M${PAD} ${px(y)}H${PAD + w * CELL}`;
      s += `<path d="${grid}" stroke="#262b34" stroke-width="4"/>`;
      for (const k in c.s.b) {
        const n = c.s.b[k]; if (!n) continue;
        const [a, b] = k.split("-").map(Number), A = is[a], B = is[b];
        const hz = A.y === B.y, x1 = px(A.x), y1 = px(A.y), x2 = px(B.x), y2 = px(B.y);
        if (n === 1) s += S.line(x1, y1, x2, y2, C.ink, 8, 'stroke-linecap="round"');
        else { const o = 10; s += hz ? S.line(x1, y1 - o, x2, y2 - o, C.ink, 7) + S.line(x1, y1 + o, x2, y2 + o, C.ink, 7) : S.line(x1 - o, y1, x2 - o, y2, C.ink, 7) + S.line(x1 + o, y1, x2 + o, y2, C.ink, 7); }
      }
      const d = c.tmp.drag;
      if (d && d.to !== undefined) { const A = is[d.from], B = is[d.to]; s += S.line(px(A.x), px(A.y), px(B.x), px(B.y), C.acc, 8, `stroke-dasharray="2 16" stroke-linecap="round" opacity="${d.blocked ? .3 : .95}"`); }
      is.forEach((p, i) => {
        const dg = deg(c, i), x = px(p.x), y = px(p.y), sel = d && (d.from === i || d.to === i);
        if (dg > p.n) s += S.circ(x, y, R + 2, C.ink, `stroke="${C.red}" stroke-width="9"`) + S.text(x, y + 1, p.n, 46, "#1a1d24", 'font-weight="800"');
        else if (dg === p.n) s += S.circ(x, y, R + 2, C.ink) + S.text(x, y + 1, p.n, 46, "#1a1d24", 'font-weight="800"');
        else s += S.circ(x, y, R, C.bg, `stroke="${sel ? C.acc : C.ink}" stroke-width="8"`) + S.text(x, y + 1, p.n, 46, C.ink, 'font-weight="800"');
      });
      return s;
    },
    status(c) { const left = c.p.is.filter((p, i) => deg(c, i) !== p.n).length; return left ? `${left} atoms to go` : (connected(c) ? "" : "Not all connected"); },
    island(c, x, y) { const gx = (x - PAD - 50) / CELL, gy = (y - PAD - 50) / CELL; let best = -1, bd = .5; c.p.is.forEach((p, i) => { const dd = Math.hypot(p.x - gx, p.y - gy); if (dd < bd) { bd = dd; best = i; } }); return best; },
    down(c, x, y) {
      const i = this.island(c, x, y);
      if (i >= 0) { c.tmp.drag = { from: i, x0: x, y0: y }; c.render(); return; }
      c.tmp.tap = [x, y];
    },
    move(c, x, y) {
      const d = c.tmp.drag; if (!d) return;
      const dx = x - d.x0, dy = y - d.y0; let to;
      if (Math.hypot(dx, dy) > 30) { const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : (dy > 0 ? "d" : "u"); to = c.p.nb[d.from][dir]; }
      if (to !== d.to) { d.to = to; d.blocked = to !== undefined && !c.s.b[key(d.from, to)] && blockers(c, key(d.from, to)).length > 0; c.render(); }
    },
    up(c, x, y) {
      const d = c.tmp.drag; c.tmp.drag = null;
      if (d) {
        if (d.to === undefined || d.blocked) { c.render(); return; }
        const k = key(d.from, d.to); c.snap();
        c.s.b[k] = ((c.s.b[k] || 0) + 1) % (c.p.maxb + 1); if (!c.s.b[k]) delete c.s.b[k];
        c.changed(); return;
      }
      const t = c.tmp.tap; c.tmp.tap = null; if (!t) return;
      // tap on a bridge removes one
      for (const k in c.s.b) {
        const sg = seg(c.p, k), gx = (x - PAD - 50) / CELL, gy = (y - PAD - 50) / CELL;
        const on = sg.hz ? Math.abs(gy - sg.c) < .3 && gx > sg.lo && gx < sg.hi : Math.abs(gx - sg.c) < .3 && gy > sg.lo && gy < sg.hi;
        if (on) { c.snap(); c.s.b[k]--; if (!c.s.b[k]) delete c.s.b[k]; c.changed(); return; }
      }
    },
    solved(c) { return c.p.is.every((p, i) => deg(c, i) === p.n) && connected(c); },
    hint(c) {
      const sol = c.p.sol;
      const wrong = Object.keys(c.s.b).find(k => (sol[k] || 0) < c.s.b[k]);
      c.snap();
      if (wrong) { if (sol[wrong]) c.s.b[wrong] = sol[wrong]; else delete c.s.b[wrong]; return true; }
      const miss = Object.keys(sol).find(k => (c.s.b[k] || 0) !== sol[k]);
      if (!miss) { c.hist.pop(); return false; }
      for (const q of blockers(c, miss)) delete c.s.b[q];
      c.s.b[miss] = sol[miss]; return true;
    },
  });
})();
