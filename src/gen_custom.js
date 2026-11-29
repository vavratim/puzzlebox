/* Custom generators: Snap (ordered Hamiltonian path) and Kings (one per row/col/region, no touching). */
"use strict";
const GenCustom = (() => {
  /* ---------- Snap ---------- */
  function hamPath(w, h, rng) {
    const n = w * h; let path = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) path.push(y * w + (y % 2 ? w - 1 - x : x));
    const nbrs = i => { const x = i % w, y = (i / w) | 0, o = []; if (x > 0) o.push(i - 1); if (x < w - 1) o.push(i + 1); if (y > 0) o.push(i - w); if (y < h - 1) o.push(i + w); return o; };
    const pos = new Int32Array(n);
    const reidx = () => path.forEach((c, i) => pos[c] = i);
    reidx();
    const iters = n * n * 4;
    for (let t = 0; t < iters; t++) {
      if (rng() < .5) path.reverse(), reidx();
      const end = path[n - 1], cand = nbrs(end).filter(c => pos[c] !== n - 2), nb = cand[Math.floor(rng() * cand.length)];
      const j = pos[nb];
      const seg = path.slice(j + 1).reverse(); path = path.slice(0, j + 1).concat(seg);
      for (let k = j + 1; k < n; k++) pos[path[k]] = k;
    }
    return path;
  }
  // count solutions (cap 2); returns {count, alt}
  function snapSolve(w, h, nums, K, limit = 400000) {
    const n = w * h, start = Object.keys(nums).find(k => nums[k] === 1) | 0, endC = +Object.keys(nums).find(k => nums[k] === K);
    const nb = []; for (let i = 0; i < n; i++) { const x = i % w, y = (i / w) | 0, o = []; if (x > 0) o.push(i - 1); if (x < w - 1) o.push(i + 1); if (y > 0) o.push(i - w); if (y < h - 1) o.push(i + w); nb.push(o); }
    const vis = new Uint8Array(n), path = [start]; vis[start] = 1;
    let count = 0, alt = null, nodes = 0;
    const deadOk = cur => {
      // every unvisited cell needs >=2 available neighbours (counting cur), except at most the end cell
      let ones = 0;
      for (let i = 0; i < n; i++) if (!vis[i]) {
        let d = 0; for (const j of nb[i]) if (!vis[j] || j === cur) d++;
        if (d === 0) return false;
        if (d === 1 && i !== endC) { ones++; if (ones > 1) return false; }
      }
      // connectivity
      let first = -1, total = 0; for (let i = 0; i < n; i++) if (!vis[i]) { total++; if (first < 0) first = i; }
      if (!total) return true;
      const seen = new Uint8Array(n), st = [first]; seen[first] = 1; let k = 1;
      while (st.length) for (const j of nb[st.pop()]) if (!vis[j] && !seen[j]) { seen[j] = 1; k++; st.push(j); }
      return k === total;
    };
    const rec = (cur, nextNum) => {
      if (count > 1 || ++nodes > limit) return;
      if (path.length === n) { if (cur === endC) { count++; if (count === 1) alt = path.slice(); else alt = [alt, path.slice()]; } return; }
      if (!deadOk(cur)) return;
      for (const j of nb[cur]) {
        if (vis[j]) continue;
        const num = nums[j];
        if (num !== undefined && num !== nextNum) continue;
        if (j === endC && path.length !== n - 1) continue;
        vis[j] = 1; path.push(j);
        rec(j, num !== undefined ? nextNum + 1 : nextNum);
        path.pop(); vis[j] = 0;
        if (count > 1 || nodes > limit) return;
      }
    };
    rec(start, 2);
    return { count: nodes > limit ? 99 : count, sols: count > 1 ? alt : null };
  }
  function prune(cand, sorted) {
    const { w, h, path } = cand, n = w * h, t0 = Date.now();
    let keep = sorted.slice();
    const order = keep.slice(1, -1).sort(() => Math.random() - .5);
    for (const pi of order) {
      if (Date.now() - t0 > 900) break;
      const trial = keep.filter(q => q !== pi), nums = {};
      trial.forEach((q, k) => nums[path[q]] = k + 1);
      if (snapSolve(w, h, nums, trial.length, 60000).count === 1) keep = trial;
    }
    const nums = {}; keep.forEach((q, k) => nums[path[q]] = k + 1);
    return { w, h, nums, K: keep.length, path };
  }
  function snap(w, h, rng) {
    const n = w * h, t0 = Date.now(), budget = 700;
    let best = null;
    for (let attempt = 0; attempt < 12; attempt++) {
      const path = hamPath(w, h, rng);
      const idx = new Set([0, n - 1]);
      const extra = Math.max(2, Math.round(n / (n > 40 ? 5 : 6)));
      // spread initial checkpoints roughly evenly with jitter
      for (let k = 1; k <= extra; k++) idx.add(Math.min(n - 2, Math.max(1, Math.round(k * (n - 1) / (extra + 1) + (rng() - .5) * (n / extra) * .6))));
      const gapFill = () => { const so = [...idx].sort((a, b) => a - b); let g = 0, at = 1; for (let i = 1; i < so.length; i++) if (so[i] - so[i - 1] > g) { g = so[i] - so[i - 1]; at = so[i - 1] + Math.max(1, Math.floor(g / 2 + (rng() - .5) * g * .4)); } idx.add(Math.min(n - 2, at)); };
      for (let round = 0; round < 30; round++) {
        const sorted = [...idx].sort((a, b) => a - b), nums = {};
        sorted.forEach((pi, k) => nums[path[pi]] = k + 1);
        const r = snapSolve(w, h, nums, sorted.length, 120000);
        const cand = { w, h, nums, K: sorted.length, path };
        if (r.count === 1) return prune(cand, sorted);
        best = cand;
        if (Date.now() - t0 > budget) return best;
        if (r.count === 99) { gapFill(); continue; }
        if (r.count === 0) break;
        let d = -1;
        for (const a of r.sols) for (let i = 0; i < n; i++) if (a[i] !== path[i]) { d = Math.max(d, i); break; }
        if (d <= 0 || idx.has(d)) gapFill(); else idx.add(Math.min(n - 2, d));
      }
    }
    return best;
  }

  /* ---------- Kings ---------- */
  function kingsCount(n, reg, cap = 2) {
    let count = 0, sol = null; const col = new Int8Array(n).fill(-1), usedC = new Uint8Array(n), usedR = new Uint8Array(n);
    const rec = r => {
      if (count >= cap) return;
      if (r === n) { count++; if (!sol) sol = Array.from(col); return; }
      for (let x = 0; x < n; x++) {
        if (usedC[x]) continue; const g = reg[r * n + x]; if (usedR[g]) continue;
        if (r > 0 && Math.abs(col[r - 1] - x) <= 1) continue;
        col[r] = x; usedC[x] = 1; usedR[g] = 1; rec(r + 1); usedC[x] = 0; usedR[g] = 0;
      }
    };
    rec(0);
    return { count, sol };
  }
  function kings(n, rng) {
    for (let attempt = 0; attempt < 4000; attempt++) {
      // placement
      const col = []; const used = new Uint8Array(n);
      const place = r => { if (r === n) return true; const xs = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } for (const x of xs) { if (used[x] || (r && Math.abs(col[r - 1] - x) <= 1)) continue; used[x] = 1; col[r] = x; if (place(r + 1)) return true; used[x] = 0; } return false; };
      if (!place(0)) continue;
      const reg = new Int8Array(n * n).fill(-1);
      col.forEach((x, r) => reg[r * n + x] = r);
      let left = n * n - n;
      // grow with bias: pick random region weighted to keep sizes uneven but compact
      while (left) {
        const r = Math.floor(rng() * n), front = [];
        for (let i = 0; i < n * n; i++) if (reg[i] === r) { const x = i % n, y = (i / n) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < n && ny < n && reg[ny * n + nx] < 0) front.push(ny * n + nx); } }
        if (!front.length) continue;
        reg[front[Math.floor(rng() * front.length)]] = r; left--;
      }
      const isKing = new Uint8Array(n * n); col.forEach((x, r) => isKing[r * n + x] = 1);
      const conn = (g) => { let first = -1, tot = 0; for (let i = 0; i < n * n; i++) if (reg[i] === g) { tot++; if (first < 0) first = i; } if (!tot) return false; const seen = new Uint8Array(n * n), st = [first]; seen[first] = 1; let k = 1; while (st.length) { const i = st.pop(), x = i % n, y = (i / n) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue; const j = ny * n + nx; if (!seen[j] && reg[j] === g) { seen[j] = 1; k++; st.push(j); } } } return k === tot; };
      for (let it = 0; it < 60; it++) {
        const res = kingsCount(n, reg);
        if (res.count === 1) return { n, reg: Array.from(reg), sol: col };
        // alternative solution: res.sol may equal ours; find a different one
        let alt = null; { let cnt = 0; const c2 = new Int8Array(n).fill(-1), uC = new Uint8Array(n), uR = new Uint8Array(n);
          const rec = r => { if (alt) return; if (r === n) { if (c2.some((x, i) => x !== col[i])) alt = Array.from(c2); return; } for (let x = 0; x < n; x++) { const g = reg[r * n + x]; if (uC[x] || uR[g] || (r && Math.abs(c2[r - 1] - x) <= 1)) continue; c2[r] = x; uC[x] = 1; uR[g] = 1; rec(r + 1); uC[x] = 0; uR[g] = 0; if (alt) return; } }; rec(0); }
        if (!alt) break;
        // move one of alt's king cells into a neighbouring region
        const cells = alt.map((x, r) => r * n + x).filter(i => !isKing[i]);
        let done = false;
        for (const i of cells.sort(() => rng() - .5)) {
          const x = i % n, y = (i / n) | 0, from = reg[i];
          const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => reg[b * n + a]).filter(g => g !== from);
          for (const g of opts.sort(() => rng() - .5)) { reg[i] = g; if (conn(from)) { done = true; break; } reg[i] = from; }
          if (done) break;
        }
        if (!done) break;
      }
    }
    return null;
  }
  return { snap, snapSolve, kings, kingsCount };
})();
if (typeof module !== "undefined") module.exports = GenCustom;
