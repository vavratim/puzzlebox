/* Pipes (Tatham Net). Bits: R=1 U=2 L=4 D=8 */
(() => {
  const DIRS = [[1, 1, 0, 4], [2, 0, -1, 8], [4, -1, 0, 1], [8, 0, 1, 2]]; // bit, dx, dy, opposite
  const rotCW = m => ((m & 1) ? 8 : 0) | ((m & 2) ? 1 : 0) | ((m & 4) ? 2 : 0) | ((m & 8) ? 4 : 0);
  const rotN = (m, n) => { n = ((n % 4) + 4) % 4; while (n--) m = rotCW(m); return m; };
  const CELL = 100, W = 24, B = 4.5, BULB = 23;
  const OUT = "#b7bbc3";

  const mask = (c, i) => rotN(c.p.t[i], c.s.r[i]);

  function powered(c) {
    const { w, h, cx, cy } = c.p, on = new Uint8Array(w * h);
    const st = [cy * w + cx]; on[st[0]] = 1;
    while (st.length) {
      const i = st.pop(), x = i % w, y = (i / w) | 0, m = mask(c, i);
      for (const [b, dx, dy, o] of DIRS) {
        if (!(m & b)) continue;
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx; if (on[j] || !(mask(c, j) & o)) continue;
        on[j] = 1; st.push(j);
      }
    }
    return on;
  }

  // Shape for a base mask, drawn in cell-local coords centred on (0,0).
  function shape(m, isSource) {
    const arms = DIRS.filter(d => m & d[0]);
    const end = d => [d[1] * 50, d[2] * 50];
    let paths = [];
    const deg = arms.length;
    if (deg === 2) {
      const [a, b] = arms.map(end);
      if (a[0] === -b[0] && a[1] === -b[1]) paths.push(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`);
      else paths.push(`M${a[0]} ${a[1]}Q0 0 ${b[0]} ${b[1]}`);
    } else for (const d of arms) { const [x, y] = end(d); paths.push(`M${x} ${y}L0 0`); }
    const joint = deg >= 3;
    const bulb = deg === 1 || isSource;
    const r = isSource ? BULB + 3 : BULB;
    let o = "", f = "";
    for (const p of paths) { o += `<path d="${p}" stroke="${OUT}" stroke-width="${W + 2 * B}" fill="none"/>`; f += `<path class="pf" d="${p}" stroke-width="${W}" fill="none"/>`; }
    if (joint && !bulb) { o += `<circle r="${W / 2 + B}" fill="${OUT}"/>`; f += `<circle class="pc" r="${W / 2}"/>`; }
    if (bulb) { o += `<circle r="${r + B}" fill="${OUT}"/>`; f += `<circle class="pc" r="${r}"/>`; }
    if (isSource) f += `<circle r="9.5" fill="${C.bg}" stroke="${OUT}" stroke-width="${B}"/>`;
    return o + f;
  }

  registerGame({
    id: "pipes", name: "Pipes", version: 4,
    blurb: "Turn the tiles until every pipe joins one network.",
    sizes: ladder(SZ([5, 6, 7, 8, 9]), [["Easy", .35], ["Medium", .15], ["Hard", 0]], (n, g) => ({ p: `${n}x${n}`, giv: g })),
    tools: ["clear", "undo", "hint"],
    help: `<p>Every tile must connect into a single network fed from the ringed source, with no open ends.</p><p><b>Tap</b> a tile to turn it clockwise. Connected pipes fill with gold.</p><p>Locked tiles sit on a lighter square with a small dot in the corner and cannot be turned. Easy and Medium levels start with some tiles locked in place, and the wand turns one tile to its correct position and locks it.</p>`,
    icon: `<svg viewBox="0 0 100 100"><g transform="translate(50 50) scale(.72)"><path d="M-50 0Q0 0 0 50" stroke="${OUT}" stroke-width="33" fill="none"/><path d="M-50 0Q0 0 0 50" stroke="${C.acc}" stroke-width="24" fill="none"/><path d="M0 0L60 0" stroke="${OUT}" stroke-width="33"/><circle cx="62" r="27.5" fill="${OUT}"/><path d="M0 0L60 0" stroke="${C.acc}" stroke-width="24"/><circle cx="62" r="23" fill="${C.acc}"/></g></svg>`,
    async generate(sz, seed) {
      const d = await tatham("net", sz.p, seed);
      const hex = s => [...s].map(ch => parseInt(ch, 16));
      const t = hex(d.t), s = hex(d.s);
      return { w: d.w, h: d.h, cx: d.w >> 1, cy: d.h >> 1, t, s, giv: pickGivens(t.length, sz.giv, seed) };
    },
    init(p) {
      const r = p.t.map(() => 0), lock = p.t.map(() => 0);
      for (const i of p.giv || []) { let k = 0; while (rotN(p.t[i], k) !== p.s[i] && k < 4) k++; r[i] = k; lock[i] = 1; }
      return { r, lock };
    },
    viewBox(c) { return [c.p.w * CELL + 20, c.p.h * CELL + 20]; },
    mount(c, svg) {
      const { w, h, cx, cy } = c.p;
      let s = `<style>
        #svg .pf{stroke:${C.bg};transition:stroke .25s} #svg .pc{fill:${C.bg};transition:fill .25s}
        #svg .on .pf{stroke:${C.acc}} #svg .on .pc{fill:${C.acc}}
        #svg .tl{transition:transform .16s cubic-bezier(.3,.7,.4,1);transform-box:fill-box;transform-origin:50% 50%}
        #svg.won .on .pf{stroke:#e6dc9a} #svg.won .on .pc{fill:#e6dc9a}
      </style><g transform="translate(10 10)">`;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        s += `<g class="lk" opacity="0"><rect x="${x * CELL + 4}" y="${y * CELL + 4}" width="${CELL - 8}" height="${CELL - 8}" rx="16" fill="#252b35" stroke="#343b47" stroke-width="2.5"/><circle cx="${x * CELL + 17}" cy="${y * CELL + 17}" r="4.5" fill="#5d6573"/></g>`;
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, ox = x * CELL + 50, oy = y * CELL + 50;
        s += `<g class="tl" id="t${i}"><g transform="translate(${ox} ${oy})"><rect x="-50" y="-50" width="100" height="100" fill="none"/>${shape(c.p.t[i], x === cx && y === cy)}</g></g>`;
      }
      svg.innerHTML = s + "</g>";
      c.tmp.els = c.p.t.map((_, i) => svg.querySelector("#t" + i));
      c.tmp.lks = [...svg.querySelectorAll(".lk")];
    },
    update(c, svg) {
      if (!c.tmp.els) this.mount(c, svg);
      const on = powered(c);
      c.tmp.els.forEach((el, i) => {
        el.style.transform = `rotate(${c.s.r[i] * 90}deg)`;
        el.classList.toggle("on", !!on[i]);
        c.tmp.lks[i].setAttribute("opacity", c.s.lock[i] && !c.solved ? 1 : 0);
      });
      svg.classList.toggle("won", !!c.solved);
    },
    status(c) { const on = powered(c); let k = 0; on.forEach(v => k += v); return `${k} / ${on.length} connected`; },
    cell(c, x, y) { const cx = Math.floor((x - 10) / CELL), cy = Math.floor((y - 10) / CELL); return cx < 0 || cy < 0 || cx >= c.p.w || cy >= c.p.h ? -1 : cy * c.p.w + cx; },
    down(c, x, y) { c.tmp.down = this.cell(c, x, y); },
    up(c, x, y) {
      const i = this.cell(c, x, y);
      if (i < 0 || i !== c.tmp.down || c.s.lock[i]) return;
      c.snap(); c.s.r[i]++; c.changed();
    },
    solved(c) {
      const { w, h } = c.p, on = powered(c);
      for (let i = 0; i < w * h; i++) {
        if (!on[i]) return false;
        const m = mask(c, i), x = i % w, y = (i / w) | 0;
        for (const [b, dx, dy, o] of DIRS) if (m & b) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h || !(mask(c, ny * w + nx) & o)) return false; }
      }
      return true;
    },
    hint(c) {
      const { w, h } = c.p, on = powered(c);
      const bad = [];
      for (let i = 0; i < w * h; i++) if (!c.s.lock[i] && mask(c, i) !== c.p.s[i]) bad.push(i);
      if (!bad.length) { // all already matching: lock remaining
        const free = c.p.t.map((_, i) => i).filter(i => !c.s.lock[i]); if (!free.length) return false; c.snap(); c.s.lock[free[0]] = 1; return true;
      }
      // prefer a tile touching the powered network
      const near = bad.filter(i => { const x = i % w, y = (i / w) | 0; return DIRS.some(([, dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < w && ny < h && on[ny * w + nx]; }); });
      const i = (near.length ? near : bad)[0];
      c.snap();
      let k = 0; while (mask(c, i) !== c.p.s[i] && k < 4) { c.s.r[i]++; k++; }
      c.s.lock[i] = 1;
      return true;
    },
  });
})();
