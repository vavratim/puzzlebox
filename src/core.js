/* Puzzle Box core: shell, persistence, input, history, win flow. */
"use strict";
const C = {
  bg: "#161a21", tile: "#2b3039", tileHi: "#363c47", ink: "#eef2f9", mut: "#8b929e",
  line: "#262b34", acc: "#d8cc80", red: "#ef7d7a", dark: "#0f1217",
};
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* Seeded RNG */
function hashStr(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; }; }
function makeRng(seed) { let a = hashStr(seed)(); const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.int = n => Math.floor(f() * n); f.pick = a => a[Math.floor(f() * a.length)]; f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return f; }

/* Tatham generator (WASM) */
let genMod = null;
async function tatham(fn, params, seed) {
  if (!genMod) genMod = await PBGen();
  return JSON.parse(genMod.ccall("pb_" + fn, "string", ["string", "string"], [params, seed]));
}

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};

const GAMES = [];
const PROMPT_EVERY = 25; // ask to move up after this many clean solves at a level
/* Level ladders: each size runs through its tiers (easy -> hard) before the next size starts. */
function ladder(sizes, tiers, mk) { const out = []; for (const s of sizes) for (const t of tiers) out.push(Object.assign({ label: `${s[0]} · ${t[0]}` }, mk(s[1], t[1]))); return out; }
const SZ = ns => ns.map(n => [`${n} × ${n}`, n]);
const TIER3 = [["Easy", 0], ["Medium", 1], ["Hard", 2]];
function pickGivens(n, frac, seed) { if (!frac) return []; const r = makeRng(seed + "|giv"); return r.shuffle([...Array(n).keys()]).slice(0, Math.max(1, Math.round(n * frac))); }
const prog = { get: id => store.get("pb2prog:" + id, { top: 0, wins: 0 }), set: (id, v) => store.set("pb2prog:" + id, v) };
function registerGame(g) { GAMES.push(g); }

/* Icons */
const ICON = {
  back: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  help: '<path d="M5 4h14a2 2 0 012 2v9a2 2 0 01-2 2h-6l-4 3.5V17H5a2 2 0 01-2-2V6a2 2 0 012-2z"/><path d="M10 9a2 2 0 113 1.7c-.6.4-1 .8-1 1.5"/><circle cx="12" cy="14.6" r=".5" fill="currentColor"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8l1.6 1.9 2.4-.6.7 2.4 2.4.7-.6 2.4 1.9 1.6-1.9 1.6.6 2.4-2.4.7-.7 2.4-2.4-.6L12 21.2l-1.6-1.9-2.4.6-.7-2.4-2.4-.7.6-2.4L3.6 12l1.9-1.6-.6-2.4 2.4-.7.7-2.4 2.4.6z"/>',
  clear: '<path d="M14.6 4.4l5 5-8.6 8.6H6.2l-2.6-2.6a1.6 1.6 0 010-2.2z"/><path d="M9.4 9.6l5 5M6 20h12"/>',
  undo: '<path d="M9 5L4.5 9.5 9 14"/><path d="M4.5 9.5H14a5 5 0 010 10h-3"/>',
  hint: '<path d="M4 20L15 9M13.5 7.5l3 3"/><path d="M8 3v3M6.5 4.5h3M18 13v3M16.5 14.5h3M19 3.5v2M18 4.5h2"/>',
  restart: '<path d="M20 11a8 8 0 00-14.6-4.5M4 4v3h3"/><path d="M4 13a8 8 0 0014.6 4.5M20 20v-3h-3"/>',
};
const svgIcon = (k, cls = "") => `<svg viewBox="0 0 24 24" class="${cls}">${ICON[k]}</svg>`;

/* ---------- App ---------- */
const App = {
  game: null, ctx: null, timer: null,

  home() {
    this.stopTimer();
    this.game = null;
    document.body.dataset.view = "home";
    const grid = $("#games");
    grid.innerHTML = GAMES.map(g => {
      const sv = store.get("pb2:" + g.id);
      const pr = prog.get(g.id), lv = `Level ${pr.top + 1}`;
      const tag = sv && !sv.solved && sv.v === g.version ? `${lv} · Resume` : pr.top || pr.wins ? lv : "";
      return `<button class="gtile" data-id="${g.id}"><div class="gicon">${g.icon}</div><div class="gname">${g.name}</div><div class="gblurb">${g.blurb}</div>${tag ? `<div class="gtag">${tag}</div>` : ""}</button>`;
    }).join("");
  },

  async open(id, fresh) {
    const g = GAMES.find(x => x.id === id);
    this.game = g;
    document.body.dataset.view = "game";
    document.body.dataset.game = id;
    $("#title").textContent = g.name;
    $("#board").innerHTML = "";
    $("#overlay").classList.remove("open");
    const sv = !fresh && store.get("pb2:" + id);
    if (sv && sv.puzzle && sv.v === g.version) {
      this.ctx = this.makeCtx(g, sv.size, sv.n, sv.puzzle, sv.play, sv.hist || [], sv.elapsed || 0, sv.solved, sv.hints || 0);
    } else {
      await this.newPuzzle(Math.min(store.get("pb2size:" + id, prog.get(id).top), prog.get(id).top));
      return;
    }
    this.mount();
  },

  async newPuzzle(size) {
    const g = this.game;
    const nKey = "pb2n:" + g.id + ":" + size;
    const n = store.get(nKey, 0) + 1;
    store.set(nKey, n);
    store.set("pb2size:" + g.id, size);
    $("#title").textContent = g.name;
    $("#board").innerHTML = '<div class="loading">Generating…</div>';
    await new Promise(r => setTimeout(r, 30));
    const seed = `${g.id}|${size}|${n}|${Date.now() % 100000}`;
    const puzzle = await g.generate(g.sizes[size], seed);
    this.ctx = this.makeCtx(g, size, n, puzzle, g.init(puzzle), [], 0, false, 0);
    this.mount();
    this.save();
  },

  makeCtx(g, size, n, puzzle, play, hist, elapsed, solved, hints) {
    const ctx = {
      g, size, n, p: puzzle, s: play, hist, elapsed, solved, hints, lost: false, tmp: {},
      snap() { hist.push(JSON.stringify(ctx.s)); if (hist.length > 300) hist.shift(); },
      render: () => this.render(),
      changed: () => this.changed(),
    };
    return ctx;
  },

  mount() {
    const { g } = this.ctx;
    $("#title").textContent = g.name;
    this.levels();
    const tools = g.tools || ["clear", "undo", "hint"];
    $("#tools").innerHTML = tools.map(t => `<button class="tool" data-tool="${t}" aria-label="${t}">${svgIcon(t)}</button>`).join("");
    $("#helptext").innerHTML = g.help;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.id = "svg";
    $("#board").innerHTML = "";
    $("#board").appendChild(svg);
    this.svg = svg;
    this.ctx.tmp = {};
    if (g.mount) g.mount(this.ctx, svg);
    this.render();
    this.startTimer();
    if (!store.get("pb2seen:" + g.id)) { store.set("pb2seen:" + g.id, 1); this.sheet("help"); }
    if (this.ctx.solved) this.showWin(true);
  },

  levels() {
    const { g, size } = this.ctx, pr = prog.get(g.id), L = g.sizes.length;
    const tail = size === pr.top ? ` · ${pr.wins} clean` : " · replay";
    $("#sub").innerHTML = `Level ${size + 1} of ${L} · ${g.sizes[size].label}${tail}`;
    const up = $("#upbtn"); if (up) up.hidden = pr.top >= L - 1;
    $("#sizes").innerHTML = g.sizes.map((s, i) => i <= pr.top
      ? `<button class="row size${i === size ? " sel" : ""}" data-size="${i}"><span class="tick">✓</span><span class="lvn">${i + 1}</span>${s.label}</button>`
      : `<div class="row locked"><span class="tick"></span><span class="lvn">${i + 1}</span>${s.label}<span class="lk">Locked</span></div>`).join("");
  },

  recordWin(c) {
    const pr = prog.get(c.g.id), L = c.g.sizes.length;
    c.offerUp = false; c.counted = false;
    if (c.hints === 0 && c.size === pr.top) {
      c.counted = true;
      pr.wins++;
      if (pr.wins % PROMPT_EVERY === 0 && pr.top < L - 1) c.offerUp = true;
      prog.set(c.g.id, pr);
    }
  },
  moveUp() {
    const g = this.ctx.g, pr = prog.get(g.id);
    if (pr.top < g.sizes.length - 1) { pr.top++; pr.wins = 0; prog.set(g.id, pr); }
    this.newPuzzle(pr.top);
  },

  layout() {
    const { g } = this.ctx;
    const [vw, vh] = g.viewBox(this.ctx);
    const box = $("#board").getBoundingClientRect();
    const sc = Math.min(box.width / vw, box.height / vh);
    this.svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
    this.svg.setAttribute("width", Math.floor(vw * sc));
    this.svg.setAttribute("height", Math.floor(vh * sc));
    this.vw = vw; this.vh = vh;
  },

  render() {
    if (!this.ctx) return;
    this.layout();
    const g = this.ctx.g;
    if (g.update) g.update(this.ctx, this.svg); else this.svg.innerHTML = g.draw(this.ctx);
    const st = g.status ? g.status(this.ctx) : "";
    $("#status").innerHTML = st || "";
    const u = $('[data-tool="undo"]'); if (u) u.disabled = !this.ctx.hist.length || this.ctx.solved;
  },

  changed() {
    const ctx = this.ctx;
    if (!ctx.solved && ctx.g.solved(ctx)) {
      ctx.solved = true;
      this.recordWin(ctx);
      this.levels();
      this.render();
      this.save();
      if (navigator.vibrate) navigator.vibrate([20, 40, 20]);
      setTimeout(() => this.showWin(), 450);
      return;
    }
    if (!ctx.solved && ctx.g.lost && ctx.g.lost(ctx)) { ctx.lost = true; this.render(); this.save(); setTimeout(() => this.showLose(), 350); return; }
    this.render();
    this.save();
  },

  save() {
    const c = this.ctx; if (!c) return;
    store.set("pb2:" + c.g.id, { v: c.g.version, size: c.size, n: c.n, puzzle: c.p, play: c.s, hist: c.hist.slice(-60), elapsed: c.elapsed, solved: c.solved, hints: c.hints });
  },

  startTimer() { this.stopTimer(); this.timer = setInterval(() => { if (this.ctx && !this.ctx.solved && document.visibilityState === "visible") this.ctx.elapsed++; }, 1000); },
  stopTimer() { clearInterval(this.timer); },

  tool(t) {
    const c = this.ctx; if (!c || c.solved) return;
    if (t === "undo") { if (c.hist.length) { c.s = JSON.parse(c.hist.pop()); c.lost = false; c.tmp = {}; this.render(); this.save(); } return; }
    if (t === "clear") { c.snap(); c.s = c.g.init(c.p); c.lost = false; c.tmp = {}; this.render(); this.save(); return; }
    if (t === "restart") { c.snap(); c.s = c.g.init(c.p); c.lost = false; c.tmp = {}; this.render(); this.save(); return; }
    if (t === "hint") { if (c.g.hint(c)) { c.hints++; this.changed(); } return; }
    if (c.g.onTool) c.g.onTool(c, t);
  },

  fmt(s) { const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, "0")}`; },
  showWin(quiet) {
    const c = this.ctx;
    const pr = prog.get(c.g.id), L = c.g.sizes.length;
    const how = c.hints >= 99 ? "solution shown" : c.hints ? `${c.hints} hint${c.hints > 1 ? "s" : ""}` : "";
    const close = $("#ovclose");
    close.textContent = "View board"; close.onclick = null;
    if (c.offerUp && !quiet) {
      $("#ovtitle").textContent = `${pr.wins} clean solves`;
      $("#ovtext").textContent = `Ready for level ${pr.top + 2}: ${c.g.sizes[pr.top + 1].label}?`;
      $("#ovmain").textContent = "Move up";
      $("#ovmain").onclick = () => { $("#overlay").classList.remove("open"); this.moveUp(); };
      close.textContent = "Stay here";
      close.onclick = () => this.newPuzzle(c.size);
    } else {
      let note = this.fmt(c.elapsed);
      if (c.hints && c.size === pr.top) note += ` · ${how} · doesn't count toward your clean solves`;
      else if (c.counted) note += ` · ${pr.wins} clean at this level`;
      else if (how) note += " · " + how;
      $("#ovtitle").textContent = "Solved";
      $("#ovtext").textContent = note;
      $("#ovmain").textContent = "Next puzzle";
      $("#ovmain").onclick = () => { $("#overlay").classList.remove("open"); this.newPuzzle(c.size); };
    }
    $("#overlay").classList.add("open");
    if (quiet) $("#overlay").classList.add("open");
  },
  showLose() {
    const c = this.ctx;
    $("#ovtitle").textContent = c.g.loseTitle || "Out of moves";
    $("#ovtext").textContent = c.g.loseText ? c.g.loseText(c) : "Give it another go.";
    $("#ovmain").textContent = "Try again";
    $("#ovmain").onclick = () => { $("#overlay").classList.remove("open"); this.tool("restart"); };
    $("#overlay").classList.add("open");
  },

  sheet(which) {
    $("#helpsec").hidden = which !== "help";
    $("#setsec").hidden = which !== "set";
    $("#sheet").classList.add("open");
  },

  /* Input: convert pointer events to board coords */
  bindInput() {
    const board = $("#board");
    let active = null;
    const pt = e => {
      const r = this.svg.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * this.vw, (e.clientY - r.top) / r.height * this.vh];
    };
    board.addEventListener("pointerdown", e => {
      const c = this.ctx; if (!c || !this.svg || c.solved || c.lost) return;
      e.preventDefault();
      try { board.setPointerCapture(e.pointerId); } catch (_) {}
      active = e.pointerId;
      const [x, y] = pt(e);
      c.g.down && c.g.down(c, x, y, e);
    });
    board.addEventListener("pointermove", e => {
      if (active !== e.pointerId) return;
      const c = this.ctx; const [x, y] = pt(e);
      c.g.move && c.g.move(c, x, y, e);
    });
    const up = e => {
      if (active !== e.pointerId) return;
      active = null;
      const c = this.ctx; const [x, y] = pt(e);
      c.g.up && c.g.up(c, x, y, e);
    };
    board.addEventListener("pointerup", up);
    board.addEventListener("pointercancel", up);
    board.addEventListener("contextmenu", e => e.preventDefault());
    board.addEventListener("touchstart", e => e.preventDefault(), { passive: false });
  },

  init() {
    document.addEventListener("click", e => {
      const t = e.target.closest("[data-id],[data-tool],[data-size],#back,#helpbtn,#gear,#newbtn,#solvebtn,#resetbtn,#upbtn,#sheet,[data-close],#ovclose");
      if (!t) return;
      if (t.dataset.id) { history.pushState({ g: t.dataset.id }, ""); this.open(t.dataset.id); return; }
      if (t.dataset.tool) { this.tool(t.dataset.tool); return; }
      if (t.dataset.size) { $("#sheet").classList.remove("open"); this.newPuzzle(+t.dataset.size); return; }
      if (t.id === "back") { history.state && history.state.g ? history.back() : this.home(); return; }
      if (t.id === "helpbtn") { this.sheet("help"); return; }
      if (t.id === "gear") { this.sheet("set"); return; }
      if (t.id === "newbtn") { $("#sheet").classList.remove("open"); this.newPuzzle(this.ctx.size); return; }
      if (t.id === "solvebtn") { $("#sheet").classList.remove("open"); const c = this.ctx; if (c && !c.solved) { c.snap(); let k = 0; while (!c.solved && c.g.hint(c) && k++ < 2000) { if (c.g.solved(c)) break; } c.hints = 99; this.changed(); } return; }
      if (t.id === "upbtn") { $("#sheet").classList.remove("open"); this.moveUp(); return; }
      if (t.id === "resetbtn") { const g = this.ctx.g; prog.set(g.id, { top: 0, wins: 0 }); $("#sheet").classList.remove("open"); this.newPuzzle(0); return; }
      if (t.id === "ovclose") { $("#overlay").classList.remove("open"); return; }
      if (t.id === "sheet" && e.target === t || t.hasAttribute("data-close")) { $("#sheet").classList.remove("open"); return; }
    });
    window.addEventListener("popstate", () => { if (document.body.dataset.view === "game") { this.save(); this.home(); } });
    window.addEventListener("resize", () => this.render());
    document.addEventListener("visibilitychange", () => this.save());
    this.bindInput();
    this.home();
  },
};

/* Shared SVG helpers */
const S = {
  rect: (x, y, w, h, r, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`,
  circ: (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`,
  text: (x, y, t, size, fill, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" dominant-baseline="central" ${extra}>${t}</text>`,
  line: (x1, y1, x2, y2, stroke, w, extra = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`,
};
