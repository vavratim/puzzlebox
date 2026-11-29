/* Snap: draw one path through every cell, visiting numbers in order. */
(() => {
  const CELL = 100, PAD = 14;
  const adj = (w, a, b) => { const ax = a % w, ay = (a / w) | 0, bx = b % w, by = (b / w) | 0; return Math.abs(ax - bx) + Math.abs(ay - by) === 1; };
  function nextNum(c, path) { let k = 1; for (const i of path) { const v = c.p.nums[i]; if (v !== undefined) k = v + 1; } return k; }
  registerGame({
    id: "snap", name: "Snap", version: 2,
    blurb: "One line through every cell, numbers in order.",
    sizes: [{ label: "5 × 5", n: 5 }, { label: "6 × 6", n: 6 }, { label: "7 × 7", n: 7 }],
    defaultSize: 0,
    tools: ["clear", "undo", "hint"],
    help: `<p>Draw a single path that starts at <b>1</b>, passes through the numbers in order, and fills every cell of the grid.</p><p><b>Drag</b> from 1, or from the end of your path. Drag back over the path to undo part of it.</p>`,
    icon: `<svg viewBox="0 0 100 100"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a7cf83"/><stop offset="1" stop-color="#cdc98c"/></linearGradient></defs><path d="M30 70V30H70V54" stroke="url(#sg)" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="30" cy="70" r="11" fill="${C.ink}"/><circle cx="70" cy="54" r="11" fill="${C.ink}"/><g font-size="13" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="#14171d" font-family="ui-rounded,system-ui"><text x="30" y="71">1</text><text x="70" y="55">2</text></g></svg>`,
    async generate(sz, seed) { const r = GenCustom.snap(sz.n, sz.n, makeRng(seed)); return { w: r.w, h: r.h, nums: r.nums, K: r.K, sol: r.path }; },
    init() { return { path: [] }; },
    viewBox(c) { return [c.p.w * CELL + PAD * 2, c.p.h * CELL + PAD * 2]; },
    draw(c) {
      const { w, h, nums } = c.p, W = w * CELL, H = h * CELL;
      let s = `<defs><linearGradient id="pg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="${H}"><stop offset="0" stop-color="#a6cf82"/><stop offset=".55" stop-color="#bccb86"/><stop offset="1" stop-color="#d3c78e"/></linearGradient></defs><g transform="translate(${PAD} ${PAD})">`;
      let gl = ""; for (let x = 1; x < w; x++) gl += `M${x * CELL} 0V${H}`; for (let y = 1; y < h; y++) gl += `M0 ${y * CELL}H${W}`;
      s += `<path d="${gl}" stroke="#444a55" stroke-width="3"/>`;
      s += S.rect(0, 0, W, H, 26, "none", `stroke="#a3a8b1" stroke-width="6"`);
      const p = c.s.path;
      if (p.length) {
        const pts = p.map(i => `${(i % w) * CELL + 50} ${((i / w) | 0) * CELL + 50}`);
        s += p.length === 1 ? S.circ((p[0] % w) * CELL + 50, ((p[0] / w) | 0) * CELL + 50, 35, "url(#pg)")
          : `<path d="M${pts.join("L")}" stroke="url(#pg)" stroke-width="70" stroke-linecap="round" stroke-linejoin="round" fill="none"${c.solved ? ' class="snapwin"' : ""}/>`;
      }
      for (const k in nums) { const i = +k, x = (i % w) * CELL + 50, y = ((i / w) | 0) * CELL + 50; s += S.circ(x, y, 25, C.ink) + S.text(x, y + 1, nums[k], 30, "#14171d", 'font-weight="700" font-family="ui-monospace,SFMono-Regular,Menlo,monospace"'); }
      return s + "</g>";
    },
    status(c) { const left = c.p.w * c.p.h - c.s.path.length; return left ? `${left} cells to go` : ""; },
    cell(c, x, y) { const cx = Math.floor((x - PAD) / CELL), cy = Math.floor((y - PAD) / CELL); return cx < 0 || cy < 0 || cx >= c.p.w || cy >= c.p.h ? -1 : cy * c.p.w + cx; },
    down(c, x, y) {
      const i = this.cell(c, x, y); if (i < 0) return;
      const p = c.s.path, at = p.indexOf(i);
      c.snap(); c.tmp.dragging = true; c.tmp.dirty = false;
      if (at >= 0) { if (at < p.length - 1) { p.length = at + 1; c.tmp.dirty = true; } }
      else if (!p.length && c.p.nums[i] === 1) { p.push(i); c.tmp.dirty = true; }
      else if (p.length && adj(c.p.w, p[p.length - 1], i)) { this.tryAdd(c, i); }
      else if (c.p.nums[i] === 1) { p.length = 0; p.push(i); c.tmp.dirty = true; }
      else { c.tmp.dragging = false; c.hist.pop(); return; }
      c.render();
    },
    tryAdd(c, i) {
      const p = c.s.path, n = c.p.nums[i];
      if (n !== undefined && n !== nextNum(c, p)) return false;
      if (n === c.p.K && p.length !== c.p.w * c.p.h - 1) { /* allow reaching end early, it just won't solve */ }
      p.push(i); c.tmp.dirty = true; return true;
    },
    move(c, x, y) {
      if (!c.tmp.dragging) return;
      const i = this.cell(c, x, y); const p = c.s.path; if (i < 0 || !p.length) return;
      const last = p[p.length - 1]; if (i === last) return;
      // allow fast drags: step along straight lines
      if (p.length > 1 && i === p[p.length - 2]) { p.pop(); c.tmp.dirty = true; c.render(); return; }
      const at = p.indexOf(i);
      if (at >= 0) { p.length = at + 1; c.tmp.dirty = true; c.render(); return; }
      const w = c.p.w, lx = last % w, ly = (last / w) | 0, ix = i % w, iy = (i / w) | 0;
      if (lx === ix || ly === iy) {
        const sx = Math.sign(ix - lx), sy = Math.sign(iy - ly); let cx = lx, cy = ly;
        while (cx !== ix || cy !== iy) { cx += sx; cy += sy; const j = cy * w + cx; if (p.includes(j) || !this.tryAdd(c, j)) break; }
        c.render();
      }
    },
    up(c) { if (!c.tmp.dragging) return; c.tmp.dragging = false; if (c.tmp.dirty) c.changed(); else c.hist.pop(); },
    solved(c) { const p = c.s.path; return p.length === c.p.w * c.p.h && c.p.nums[p[p.length - 1]] === c.p.K; },
    hint(c) {
      const sol = c.p.sol, p = c.s.path; let k = 0;
      while (k < p.length && p[k] === sol[k]) k++;
      if (k >= sol.length) return false;
      c.snap(); p.length = k; p.push(sol[k]);
      return true;
    },
  });
})();
