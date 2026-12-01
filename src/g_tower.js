/* Tower: code-breaking (Mastermind). */
(() => {
  const PAL = ["#6fa3ea", "#86b884", "#e3c35d", "#e27c70", "#a98fd9", "#e79fc3", "#5cbcb5"];
  const ROWH = 86, WIDTH = 580;
  function score(code, g) {
    let ex = 0; const a = [], b = [];
    code.forEach((v, i) => { if (g[i] === v) ex++; else { a.push(v); b.push(g[i]); } });
    let near = 0; for (const v of b) { const k = a.indexOf(v); if (k >= 0) { near++; a.splice(k, 1); } }
    return [ex, near];
  }
  registerGame({
    id: "tower", name: "Tower", version: 3,
    blurb: "Crack the hidden colour code.",
    sizes: [{ label: "3 pegs · 5 colours", pegs: 3, k: 5, rows: 8, dup: false }, { label: "4 pegs · 5 colours", pegs: 4, k: 5, rows: 10, dup: false }, { label: "4 pegs · 6 colours", pegs: 4, k: 6, rows: 10, dup: false }, { label: "4 pegs · 6 colours · repeats", pegs: 4, k: 6, rows: 10, dup: true }, { label: "5 pegs · 6 colours · repeats", pegs: 5, k: 6, rows: 12, dup: true }, { label: "5 pegs · 7 colours · repeats", pegs: 5, k: 7, rows: 12, dup: true }],
    tools: ["hint"],
    help: `<p>Guess the hidden code. After each guess you get feedback:</p><p><b>●</b> right colour in the right place<br><b>○</b> right colour in the wrong place</p><p>Tap the colours at the bottom to fill the next slot, tap a slot to empty it, then tap <b>Check</b>.</p>`,
    icon: `<svg viewBox="0 0 100 100"><g stroke="#cbbfb3" stroke-width="3"><path d="M18 30H82M18 52H82M18 74H82"/></g><circle cx="38" cy="18" r="9" fill="${PAL[0]}"/><circle cx="62" cy="18" r="9" fill="${PAL[1]}"/><circle cx="38" cy="41" r="8" fill="#454b56"/><circle cx="62" cy="41" r="8" fill="#454b56"/><circle cx="38" cy="63" r="8" fill="#454b56"/><circle cx="62" cy="63" r="8" fill="#454b56"/><circle cx="38" cy="86" r="9" fill="${PAL[0]}"/><circle cx="62" cy="86" r="9" fill="${PAL[1]}"/></svg>`,
    async generate(sz, seed) {
      const r = makeRng(seed), code = [];
      while (code.length < sz.pegs) { const v = r.int(sz.k); if (sz.dup || !code.includes(v)) code.push(v); }
      return { pegs: sz.pegs, k: sz.k, rows: sz.rows, code };
    },
    init(p) { return { done: [], cur: new Array(p.pegs).fill(-1), fixed: [] }; },
    viewBox(c) { return [WIDTH, 150 + c.p.rows * ROWH + 190]; },
    geom(c) { const { pegs } = c.p, sp = Math.min(96, 360 / pegs), x0 = WIDTH / 2 - (pegs - 1) * sp / 2; return { sp, x0 }; },
    draw(c) {
      const { pegs, rows, k, code } = c.p, { sp, x0 } = this.geom(c), s0 = [];
      const finished = c.solved || c.lost;
      let s = "";
      // secret
      for (let i = 0; i < pegs; i++) s += finished ? S.circ(x0 + i * sp, 66, 36, PAL[code[i]]) : S.circ(x0 + i * sp, 66, 36, "#232831", `stroke="#3a404b" stroke-width="4"`) + S.text(x0 + i * sp, 67, "?", 34, "#5d6470", 'font-weight="700"');
      const top = 150, rowsY = r => top + (rows - 1 - r) * ROWH; // row 0 at bottom
      for (let r = 0; r <= rows; r++) s += S.line(WIDTH / 2 - 190, top + r * ROWH, WIDTH / 2 + 190, top + r * ROWH, "#cdbfb2", 4, 'opacity=".75"');
      const active = c.s.done.length;
      for (let r = 0; r < rows; r++) {
        const y = rowsY(r) + ROWH / 2, d = c.s.done[r];
        const vals = d ? d.g : r === active && !finished ? c.s.cur : null;
        for (let i = 0; i < pegs; i++) {
          const v = vals ? vals[i] : -1, x = x0 + i * sp;
          if (v >= 0) s += S.circ(x, y, 31, PAL[v]) + (r === active && c.s.fixed.includes(i) ? S.circ(x, y, 7, "rgba(0,0,0,.35)") : "");
          else s += S.circ(x, y, 28, r === active && !finished ? "#4a505c" : "#353a44");
        }
        if (d) { // feedback
          const fx = WIDTH / 2 + 212, pts = []; for (let q = 0; q < d.f[0]; q++) pts.push(1); for (let q = 0; q < d.f[1]; q++) pts.push(2);
          pts.forEach((t, q) => { const cx = fx + (q % 3) * 24, cy = y - 12 + Math.floor(q / 3) * 24; s += t === 1 ? S.circ(cx, cy, 9, C.ink) : S.circ(cx, cy, 8, "none", `stroke="${C.ink}" stroke-width="3"`); });
        }
        if (r === active && !finished) {
          const full = c.s.cur.every(v => v >= 0);
          s += `<g opacity="${full ? 1 : .45}">` + S.rect(WIDTH / 2 + 200, y - 34, 68, 68, 14, C.tile) + `<g transform="translate(${WIDTH / 2 + 234} ${y}) scale(2.2) translate(-12 -12)" stroke="${C.ink}" stroke-width="2" fill="none" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></g></g>`;
        }
      }
      // palette
      const py = top + rows * ROWH + 95, ps = Math.min(84, 520 / k), px0 = WIDTH / 2 - (k - 1) * ps / 2;
      for (let i = 0; i < k; i++) s += S.circ(px0 + i * ps, py, ps * .4, PAL[i]);
      c.tmp.g = { top, rowsY, py, ps, px0, sp, x0 };
      return s;
    },
    status(c) { const left = c.p.rows - c.s.done.length; return c.solved || c.lost ? "" : `${left} guess${left === 1 ? "" : "es"} left`; },
    down() {},
    up(c, x, y) {
      const g = c.tmp.g, { pegs, rows, k } = c.p, active = c.s.done.length; if (!g) return;
      if (Math.abs(y - g.py) < g.ps * .55) { // palette
        const i = Math.round((x - g.px0) / g.ps); if (i < 0 || i >= k) return;
        const slot = c.s.cur.indexOf(-1); if (slot < 0) return;
        if (!c.p.dup && c.s.cur.includes(i)) return;
        c.snap(); c.s.cur[slot] = i; c.changed(); return;
      }
      const ay = g.rowsY(active) + ROWH / 2;
      if (Math.abs(y - ay) < ROWH / 2) {
        if (x > WIDTH / 2 + 185) { // check
          if (!c.s.cur.every(v => v >= 0)) return;
          c.snap(); c.s.done.push({ g: c.s.cur.slice(), f: score(c.p.code, c.s.cur) });
          c.s.cur = c.s.fixed.length ? c.s.cur.map((v, i) => c.s.fixed.includes(i) ? v : -1) : new Array(pegs).fill(-1);
          c.changed(); return;
        }
        const i = Math.round((x - g.x0) / g.sp); if (i < 0 || i >= pegs || c.s.cur[i] < 0 || c.s.fixed.includes(i)) return;
        c.snap(); c.s.cur[i] = -1; c.changed();
      }
    },
    solved(c) { const d = c.s.done[c.s.done.length - 1]; return !!d && d.f[0] === c.p.pegs; },
    lost(c) { return c.s.done.length >= c.p.rows; },
    loseTitle: "Out of guesses",
    loseText(c) { return "The code is shown at the top."; },
    hint(c) {
      const free = c.p.code.map((_, i) => i).filter(i => !c.s.fixed.includes(i));
      if (!free.length) { if (c.s.cur.every(v => v >= 0)) { c.snap(); c.s.done.push({ g: c.s.cur.slice(), f: score(c.p.code, c.s.cur) }); return true; } return false; }
      const i = free[0], v = c.p.code[i];
      c.snap();
      if (!c.p.dup) c.s.cur = c.s.cur.map((x, j) => x === v && j !== i ? -1 : x);
      c.s.cur[i] = v; c.s.fixed.push(i); return true;
    },
  });
})();
