# Puzzle Box

Ad-free logic puzzles as a single-file offline PWA: Pipes, Snap, Kings, Shikaku, Atoms, Flood, Mosaic, Tower, Light Up, Tents, Galaxies, Unruly, Pattern.

- `index.html` – the built app (everything inlined, ~270 KB).
- `src/` – app source (shell, per-game modules, custom generators for Snap/Kings).
- `gen/` – C shims that expose puzzle + solution from Tatham's generators; compiled with Emscripten into one WASM module.
- `build.py` – assembles `index.html`.

Pipes, Shikaku, Mosaic, Flood and Atoms puzzles are generated with [Simon Tatham's Portable Puzzle Collection](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/) (MIT licence, see `LICENSE-sgt-puzzles`).
