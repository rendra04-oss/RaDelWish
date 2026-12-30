'use strict';
/* ============================================================
   RADELWISH MANIA — seni dunia: pohon, batu, bangunan, dekorasi
   (digambar prosedural dengan PA.Grid, di-cache per jenis/varian)
   ============================================================ */
PA.WorldArt = (function () {
  const { makeRamp, hex2rgb } = PA;
  const cache = {};
  const hash = (a, b, c) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /* helper: grid + parts */
  function make(w, h, anchorX, anchorY, fn, opt) {
    const K = PA.Perf && PA.Perf.level() === 0 ? 1 : 2; // super-sampling: bentuk pohon/bangunan lebih halus; ukuran logis tetap
    let g;
    PA.Grid.K = K;
    try {
      g = new PA.Grid(w, h);
      const V = (n, hex, o) => g.part(n, makeRamp(hex), 'vol', Object.assign({ top: 'light' }, o || {}));
      const F = (n, hex) => g.flat(n, hex);
      const G = (n, hex) => g.glow(n, hex, { noOl: true });
      fn(g, V, F, G);
    } finally { PA.Grid.K = 1; }
    const res = PA.renderGrid(g, Object.assign({ ow: K }, opt || {}));
    const c = PA.toCanvas(res.rgba, res.w, res.h);
    return { c, ox: anchorX + 1, oy: anchorY + 1, w: res.w / K, h: res.h / K, k: K };
  }
  const blobs = (g, p, list) => list.forEach(([x, y, rx, ry]) => g.ellipse(x, y, rx, ry, p));
  const tri = (g, p, cx, top, w, h) => g.poly([[cx, top], [cx + w / 2, top + h], [cx - w / 2, top + h]], p);

  /* ---------- pohon & tumbuhan ---------- */
  const GREENS = ['#4aa84a', '#5aa83a', '#3a9a58', '#e8a030'];
  const kinds = {
    tree(v) { return make(32, 40, 16, 37, (g, V) => {
      const tr = V('trunk', '#7a5230'), lf = V('leaf', GREENS[v % 4]), lf2 = V('leaf2', v % 4 === 3 ? '#f0c050' : '#7cc85a');
      g.rect(14, 26, 4, 12, tr); g.px(13, 37, tr); g.px(18, 37, tr);
      blobs(g, lf, [[16, 16, 12, 10], [8, 21, 7, 6], [24, 21, 7, 6], [16, 9, 8, 6]]);
      blobs(g, lf2, [[12, 12, 4, 3], [20, 15, 3, 2], [9, 19, 2, 2]]);
    }); },
    pine(v) { return make(24, 42, 12, 39, (g, V) => {
      const tr = V('trunk', '#6a4428'), a = V('a', v % 2 ? '#2f7a4a' : '#2a6e44'), b = V('b', '#3a8c54');
      g.rect(11, 33, 3, 6, tr);
      tri(g, a, 12, 18, 18, 14); tri(g, b, 12, 9, 15, 12); tri(g, a, 12, 1, 11, 11); tri(g, a, 12, 25, 22, 12);
    }); },
    snowpine(v) { return make(24, 42, 12, 39, (g, V) => {
      const tr = V('trunk', '#5a4030'), a = V('a', '#2e6a58'), s = V('snow', '#f4fafe');
      g.rect(11, 33, 3, 6, tr);
      tri(g, a, 12, 18, 18, 14); tri(g, a, 12, 9, 15, 12); tri(g, a, 12, 1, 11, 11); tri(g, a, 12, 25, 22, 12);
      g.poly([[12, 1], [15, 6], [9, 6]], s); g.poly([[12, 9], [17, 15], [8, 15]], s, null); g.poly([[12, 18], [18, 24], [6, 24]], s); g.poly([[12, 25], [20, 31], [4, 31]], s);
      g.fill(a, (x, y) => y > 6 && y < 9 && Math.abs(x - 12) < 5 && false);
    }); },
    palm(v) { return make(34, 42, 17, 39, (g, V) => {
      const tr = V('trunk', '#a88458'), lf = V('leaf', '#3a9a48'), lf2 = V('leaf2', '#58b84e'), co = V('coco', '#6a4a2a');
      const lean = v % 2 ? 3 : -3;
      g.brush([[17, 39, 1.8], [17 + lean * 0.4, 28, 1.6], [17 + lean, 14, 1.3]], tr);
      const tx = 17 + lean, ty = 12;
      [[-1, -0.35], [-0.7, -0.9], [0.1, -1], [0.8, -0.8], [1, -0.2], [-0.9, 0.2], [0.9, 0.3]].forEach(([dx, dy], i) => {
        const pts = [[tx, ty, 1.5], [tx + dx * 7, ty + dy * 7 - 2, 1.4], [tx + dx * 13, ty + dy * 9 + 3, 0.9]];
        g.brush(pts, i % 2 ? lf2 : lf);
      });
      g.ellipse(tx - 1, ty + 2, 1.5, 1.5, co); g.ellipse(tx + 2, ty + 2, 1.5, 1.5, co);
    }); },
    swamptree(v) { return make(34, 40, 17, 37, (g, V) => {
      const tr = V('trunk', '#4a3a2a'), lf = V('leaf', '#4a6a3a'), lf2 = V('leaf2', '#68884a'), moss = V('moss', '#8aa860');
      g.brush([[17, 38, 3], [15, 30, 2.2], [18, 22, 2]], tr); g.line(12, 38, 15, 33, tr, 2); g.line(23, 38, 19, 33, tr, 2);
      blobs(g, lf, [[17, 15, 13, 8], [8, 19, 6, 5], [26, 19, 6, 5]]); blobs(g, lf2, [[13, 11, 5, 3], [22, 14, 4, 2]]);
      [6, 10, 14, 19, 23, 27].forEach((x, i) => g.line(x, 20, x + (i % 2 ? 1 : -1), 28 + (i % 3) * 3, moss, 1));
    }); },
    deadtree(v) { return make(30, 38, 15, 35, (g, V) => {
      const tr = V('trunk', v % 2 ? '#5a4a42' : '#4a3a38');
      g.brush([[15, 36, 2.2], [14, 24, 1.8], [15, 12, 1.2]], tr);
      g.line(14, 22, 5, 14, tr, 1.4); g.line(5, 14, 3, 8, tr, 1); g.line(15, 16, 25, 8, tr, 1.4); g.line(25, 8, 27, 3, tr, 1); g.line(14, 28, 22, 22, tr, 1.2); g.line(15, 12, 14, 4, tr, 1);
    }); },
    cloudtree(v) { return make(32, 38, 16, 35, (g, V) => {
      const tr = V('trunk', '#f4e0ec'), lf = V('leaf', v % 2 ? '#ffc0dc' : '#d0c0ff'), lf2 = V('leaf2', '#ffffff');
      g.rect(14, 24, 4, 12, tr);
      blobs(g, lf, [[16, 15, 12, 9], [8, 20, 7, 5], [24, 20, 7, 5], [16, 8, 8, 5]]); blobs(g, lf2, [[12, 12, 4, 2.5], [21, 16, 3, 2]]);
      g.px(10, 17, tr); g.px(22, 13, tr); g.px(16, 20, tr);
    }); },
    sakuratree(v) { return make(34, 40, 17, 37, (g, V) => {
      const tr = V('trunk', '#5a3a34'), l1 = V('leaf', v % 2 ? '#ff9cc0' : '#ffb0cc'), l2 = V('leaf2', '#ffd4e4'), l3 = V('leaf3', '#e8709c');
      g.brush([[17, 38, 2.4], [16, 26, 1.8], [17, 16, 1.2]], tr); g.line(16, 24, 8, 17, tr, 1.3); g.line(17, 20, 26, 14, tr, 1.3);
      blobs(g, l3, [[17, 15, 14, 9], [8, 20, 8, 5], [26, 20, 8, 5]]); blobs(g, l1, [[17, 13, 13, 8], [9, 18, 7, 4], [25, 18, 7, 4], [17, 7, 8, 4]]); blobs(g, l2, [[12, 10, 4, 2.5], [22, 13, 4, 2.5], [17, 6, 3, 2], [8, 17, 3, 2]]);
      [[6, 27], [27, 29], [14, 33], [22, 35]].forEach(([x, y]) => { g.px(x, y, l2); g.px(x + 1, y, l1); });
    }); },
    petalflower(v) { return make(10, 10, 5, 9, (g, V) => { const s = V('s', '#4c9f48'), p1 = V('p1', v % 2 ? '#ff9cc0' : '#ffd4e4'), p2 = V('p2', '#fff0a0'); g.line(5, 9, 5, 5, s, 1); g.px(5, 3, p2); g.px(4, 3, p1); g.px(6, 3, p1); g.px(5, 2, p1); g.px(5, 4, p1); g.px(2, 8, p1); g.px(8, 7, p1); }); },
    voidcrystal(v) { return make(22, 34, 11, 31, (g, V, F, G) => {
      const c1 = V('c1', '#8a4ad8'), c2 = V('c2', '#c07af8'), c3 = V('c3', '#5a2a98'), gl = G('gl', '#e0b0ff');
      g.poly([[11, 1], [16, 10], [15, 31], [7, 31], [6, 10]], c1); g.poly([[11, 1], [16, 10], [11, 13]], c2); g.poly([[4, 14], [8, 31], [1, 31]], c3); g.poly([[18, 17], [21, 31], [14, 31]], c3);
      g.px(9, 12, gl); g.px(9, 13, gl); g.px(10, 11, gl); g.px(13, 20, gl);
    }); },
    voidshard(v) { return make(12, 14, 6, 12, (g, V, F, G) => { const c = V('c', '#7a3ac8'), gl = G('gl', '#d8a8ff'); g.poly([[6, 1], [10, 10], [2, 10]], c); g.px(5, 5, gl); }); },
    crystal(v) { return make(22, 30, 11, 27, (g, V, F, G) => {
      const cols = ['#58d8f0', '#88a8ff', '#78f0c8', '#e890f8'], c = V('c', cols[v % 4]), c2 = V('c2', '#d8fcff'), gl = G('gl', '#ffffff');
      g.poly([[11, 2], [15, 12], [14, 27], [8, 27], [7, 12]], c); g.poly([[11, 2], [15, 12], [11, 14]], c2); g.poly([[4, 14], [7, 27], [1, 27]], c); g.poly([[18, 17], [21, 27], [14, 27]], c);
      g.px(10, 10, gl); g.px(10, 11, gl);
    }); },
    cavegrass(v) { return make(10, 10, 5, 9, (g, V, F, G) => { const c = V('c', '#58e8c8'), gl = G('gl', '#d8fff4'); g.line(2, 9, 2, 5, c, 1); g.line(5, 9, 5, 3, c, 1); g.line(8, 9, 8, 6, c, 1); g.px(2, 4, gl); g.px(5, 2, gl); g.px(8, 5, gl); }); },
    startree(v) { return make(26, 36, 13, 33, (g, V, F, G) => {
      const tr = V('trunk', '#5a4a98'), gl = G('gl', '#ffe890');
      g.brush([[13, 34, 2], [13, 22, 1.5], [13, 12, 1.1]], tr); g.line(13, 22, 5, 14, tr, 1.2); g.line(13, 18, 22, 10, tr, 1.2);
      [[13, 6], [4, 12], [22, 8], [8, 18], [19, 17]].forEach(([x, y]) => { g.px(x, y, gl); g.px(x - 1, y, gl); g.px(x + 1, y, gl); g.px(x, y - 1, gl); g.px(x, y + 1, gl); });
    }); },
    starflower(v) { return make(8, 10, 4, 9, (g, V, F, G) => { const s = V('s', '#6a5ab8'), gl = G('gl', '#fff0a0'); g.line(4, 9, 4, 4, s, 1); g.px(4, 3, gl); g.px(3, 3, gl); g.px(5, 3, gl); g.px(4, 2, gl); }); },
    abysscrystal(v) { return make(22, 30, 11, 27, (g, V, F, G) => {
      const c = V('c', '#1a8aa8'), c2 = V('c2', '#58e8f0'), gl = G('gl', '#a8ffff');
      g.brush([[11, 27, 3], [11, 18, 2.2], [11, 8, 1.4]], c); g.line(11, 20, 4, 12, c, 1.5); g.line(11, 16, 19, 8, c, 1.5);
      [[11, 6], [4, 11], [19, 7], [8, 17], [14, 22]].forEach(([x, y]) => { g.px(x, y, gl); g.px(x, y + 1, c2); });
    }); },
    rock(v) { return make(16, 12, 8, 10, (g, V) => { const r = V('r', v % 2 ? '#8a8c98' : '#7a7c88'), r2 = V('r2', '#a8aab8'); g.ellipse(8, 7, 7, 4.6, r); g.ellipse(6, 5, 3.5, 2, r2); }); },
    bigrock(v) { return make(28, 20, 14, 17, (g, V) => { const r = V('r', '#7a7c88'), r2 = V('r2', '#a0a2b0'); g.ellipse(14, 11, 13, 7.5, r); g.ellipse(9, 7, 6, 3.5, r2); g.ellipse(21, 12, 5, 4, r); }); },
    lavarock(v) { return make(18, 16, 9, 13, (g, V, F, G) => { const r = V('r', '#3a2e30'), r2 = V('r2', '#5a4a4c'), gl = G('gl', '#ff7a2a'); g.ellipse(9, 9, 8, 5.5, r); g.ellipse(7, 6, 4, 2.5, r2); g.line(5, 9, 9, 11, gl, 1); g.line(9, 11, 13, 8, gl, 1); }); },
    snowrock(v) { return make(16, 14, 8, 11, (g, V) => { const r = V('r', '#7a8498'), s = V('s', '#f4fafe'); g.ellipse(8, 8, 7, 4.6, r); g.ellipse(8, 5, 5.5, 2.6, s); }); },
    stump(v) { return make(12, 12, 6, 10, (g, V) => { const t = V('t', '#7a5230'), t2 = V('t2', '#c8a070'); g.rect(2, 4, 8, 6, t); g.ellipse(6, 4, 4, 2, t2); }); },
    bush(v) { return make(18, 14, 9, 12, (g, V) => { const b = V('b', ['#3a9a48', '#4aa850', '#2e8a40'][v % 3]), b2 = V('b2', '#78c860'); blobs(g, b, [[9, 8, 7, 5], [4, 9, 4, 3.5], [14, 9, 4, 3.5]]); blobs(g, b2, [[7, 6, 2.5, 1.6]]); if (v % 3 === 1) { g.px(5, 8, V('f', '#ff7a9a')); g.px(11, 7, V('f2', '#ffd24a')); } }); },
    tuft(v) { return make(10, 8, 5, 7, (g, V) => { const t = V('t', ['#3a8a3a', '#2e7a3a', '#4a9a3a'][v % 3]); g.line(2, 7, 1, 3, t, 1); g.line(4, 7, 4, 1, t, 1); g.line(6, 7, 7, 2, t, 1); g.line(8, 7, 9, 4, t, 1); }); },
    flower(v) { const cols = ['#ff7a9a', '#ffd24a', '#a8a0ff', '#ffffff']; return make(8, 10, 4, 9, (g, V) => { const s = V('s', '#3a8a3a'), f = V('f', cols[v % 4]), c = V('c', '#ffe27a'); g.line(4, 9, 4, 4, s, 1); g.px(3, 6, s); g.px(5, 7, s); g.px(3, 3, f); g.px(5, 3, f); g.px(4, 2, f); g.px(4, 4, f); g.px(4, 3, c); }); },
    mush(v) { return make(10, 10, 5, 9, (g, V) => { const c = V('c', v % 2 ? '#e8503a' : '#e8a040'), s = V('s', '#f4ecd8'); g.rect(4, 6, 2, 3, s); g.ellipse(5, 5, 4, 2.6, c); g.px(3, 4, V('d', '#ffffff')); g.px(6, 5, V('d2', '#ffffff')); }); },
    reed(v) { return make(10, 18, 5, 16, (g, V) => { const s = V('s', '#6a9a3a'), b = V('b', '#6a4020'); g.line(3, 17, 2, 5, s, 1); g.line(6, 17, 7, 3, s, 1); g.line(5, 17, 5, 7, s, 1); g.rect(6, 2, 2, 4, b); g.rect(1, 4, 2, 3, b); }); },
    lily(v) { return make(12, 8, 6, 5, (g, V) => { const p = V('p', '#4a9a50'), f = V('f', '#ffb0d0'); g.ellipse(6, 4, 5, 2.6, p); g.px(6, 1, f); g.px(5, 2, f); g.px(7, 2, f); g.px(6, 2, V('c', '#ffe27a')); }, { }); },
    shell(v) { return make(8, 7, 4, 6, (g, V) => { const s = V('s', v % 2 ? '#ffd0e0' : '#fff0d8'); g.ellipse(4, 4, 3, 2.2, s); g.px(4, 3, V('l', '#e8a8b8')); }); },
    starfish(v) { return make(10, 10, 5, 8, (g, V) => { const s = V('s', '#f08a4a'); g.poly([[5, 0], [6.5, 3.5], [10, 4], [7, 6.5], [8, 10], [5, 8], [2, 10], [3, 6.5], [0, 4], [3.5, 3.5]], s); }); },
    ember(v) { return make(8, 6, 4, 5, (g, V, F, G) => { const a = V('a', '#4a3a3a'), gl = G('gl', '#ff8a30'); g.ellipse(4, 3, 3, 1.8, a); g.px(3, 3, gl); g.px(5, 2, gl); }); },
    puff(v) { return make(16, 10, 8, 8, (g, V) => { const c = V('c', '#ffffff'); blobs(g, c, [[8, 6, 6, 3], [4, 6, 3.5, 2.5], [12, 6, 3.5, 2.5], [8, 4, 3.5, 2.5]]); }); },
    cloudflower(v) { return make(8, 10, 4, 9, (g, V, F, G) => { const s = V('s', '#a8a0e8'), gl = G('gl', '#ffd8f0'); g.line(4, 9, 4, 4, s, 1); g.px(4, 3, gl); g.px(3, 3, gl); g.px(5, 3, gl); g.px(4, 2, gl); }); },
    lamp(v) { return make(10, 30, 5, 28, (g, V, F, G) => { const p = V('p', '#4a4a58'), l = G('l', '#ffe8a0'); g.rect(4, 8, 2, 20, p); g.rect(3, 26, 4, 2, p); g.rect(2, 3, 6, 6, V('h', '#f0e0a8')); g.rect(3, 4, 4, 4, l); g.rect(2, 2, 6, 1, p); }); },
    sign(v) { return make(18, 26, 9, 24, (g, V) => { const p = V('p', '#7a5230'), b = V('b', '#b88a54'); g.rect(8, 8, 2, 16, p); g.rect(2, 3, 14, 7, b); g.rect(3, 4, 12, 1, V('h', '#d8b078')); g.px(4, 6, p); g.px(7, 6, p); g.px(10, 6, p); g.px(13, 6, p); }); },
    well(v) { return make(24, 26, 12, 23, (g, V) => { const s = V('s', '#8a8c98'), s2 = V('s2', '#a8aab8'), w = V('w', '#4aa0d0'), wd = V('wd', '#7a5230'), r = V('r', '#b85a3a'); g.ellipse(12, 18, 9, 5, s); g.ellipse(12, 16, 7, 3.2, w); g.rect(4, 6, 2, 13, wd); g.rect(18, 6, 2, 13, wd); g.poly([[2, 7], [12, 0], [22, 7]], r); g.rect(3, 15, 18, 1, s2); }); },
    board(v) { return make(30, 30, 15, 27, (g, V) => { const wd = V('wd', '#7a5230'), b = V('b', '#c89a64'), pa = V('pa', '#fff4d8'), pa2 = V('pa2', '#ffe0a0'); g.rect(4, 22, 2, 5, wd); g.rect(24, 22, 2, 5, wd); g.rect(1, 3, 28, 20, wd); g.rect(3, 5, 24, 16, b); g.rect(5, 7, 7, 8, pa); g.rect(14, 7, 8, 5, pa2); g.rect(15, 13, 10, 6, pa); g.px(8, 7, V('r', '#d83a2a')); g.px(18, 7, V('r2', '#d83a2a')); g.rect(6, 17, 5, 3, pa2); }); },
  };

  /* ---------- bangunan ---------- */
  kinds.shop = () => make(72, 60, 36, 57, (g, V, F, G) => {
    const wall = V('wall', '#e8d0a0'), wall2 = V('wall2', '#c8aa78'), roof = V('roof', '#c8483a'), roof2 = V('roof2', '#e8e0d0'), wd = V('wd', '#7a5230'), glass = V('glass', '#8ad0e8'), lt = G('lt', '#ffe8a0');
    g.rect(6, 26, 60, 32, wall); g.rect(6, 26, 60, 3, wall2); g.rect(6, 54, 60, 4, V('base', '#8a8c98'));
    g.poly([[2, 28], [10, 6], [62, 6], [70, 28]], roof);
    for (let i = 0; i < 9; i++) if (i % 2 === 0) g.poly([[2 + i * 7.6, 28], [10 + i * 6.8, 6], [10 + (i + 1) * 6.8, 6], [2 + (i + 1) * 7.6, 28]], roof2);
    g.rect(2, 28, 68, 3, V('eave', '#8a2a20'));
    g.rect(28, 36, 16, 22, wd); g.rect(30, 38, 12, 20, V('door', '#a8703c')); g.px(40, 48, lt);
    g.rect(10, 36, 14, 12, wd); g.rect(12, 38, 10, 8, glass); g.rect(48, 36, 14, 12, wd); g.rect(50, 38, 10, 8, glass);
    g.rect(14, 38, 2, 8, V('r1', '#d8f4ff')); g.rect(52, 38, 2, 8, V('r2', '#d8f4ff'));
    g.rect(24, 31, 24, 5, V('sg', '#fff0c8')); g.rect(26, 32, 20, 3, wd);
    g.rect(8, 50, 8, 8, V('crate', '#b88a54')); g.rect(56, 48, 8, 10, V('barrel', '#8a5a30'));
  });
  kinds.aq = () => make(84, 74, 42, 71, (g, V, F, G) => {
    const wall = V('wall', '#8ac0d8'), wall2 = V('wall2', '#5a98b8'), roof = V('roof', '#2a6a98'), glass = V('glass', '#a8e8ff'), wd = V('wd', '#e8f4fa'), lt = G('lt', '#d8fcff'), fish = V('fish', '#ffa040'), fish2 = V('fish2', '#ff6a8a');
    g.rect(6, 32, 72, 38, wall); g.rect(6, 32, 72, 3, wall2); g.rect(6, 66, 72, 4, V('base', '#6a8aa0'));
    g.ellipse(42, 28, 28, 22, glass); g.ellipse(42, 28, 28, 22, glass, () => 3);
    g.poly([[10, 34], [18, 8], [66, 8], [74, 34]], roof);
    g.ellipse(42, 14, 17, 11, glass); g.ellipse(42, 14, 14, 8, V('inner', '#5ac0e8'));
    g.ellipse(38, 14, 3, 1.6, fish); g.poly([[41, 14], [45, 12], [45, 16]], fish); g.ellipse(48, 17, 2.5, 1.2, fish2); g.poly([[50.5, 17], [53, 15.5], [53, 18.5]], fish2);
    for (let x = 22; x <= 62; x += 10) g.rect(x, 6, 1, 16, wd);
    g.rect(32, 46, 20, 24, V('frame', '#e8f4fa')); g.rect(34, 48, 16, 22, V('door', '#5aa8d0')); g.rect(41, 48, 2, 22, V('dl', '#e8f4fa')); g.px(46, 60, lt);
    [[12, 40], [58, 40]].forEach(([x, y]) => { g.rect(x, y, 14, 14, V('fr' + x, '#e8f4fa')); g.rect(x + 1, y + 1, 12, 12, V('wi' + x, '#58b8e0')); g.ellipse(x + 5, y + 7, 2.5, 1.3, fish); g.ellipse(x + 9, y + 5, 2, 1, fish2); });
    g.rect(18, 24, 48, 3, V('sg', '#fff8e0'));
  });
  kinds.salon = () => make(54, 46, 27, 43, (g, V, F, G) => {
    const tent = V('tent', '#ff7aa8'), tent2 = V('tent2', '#fff4f8'), wd = V('wd', '#7a5230'), cl = V('cl', '#f8e0c0'), lt = G('lt', '#ffe8a0');
    g.rect(4, 22, 46, 21, cl); g.rect(4, 40, 46, 3, V('base', '#a8a8b8'));
    g.poly([[1, 24], [27, 2], [53, 24]], tent);
    for (let i = 0; i < 6; i++) if (i % 2 === 0) g.poly([[27, 2], [1 + i * 8.7, 24], [1 + (i + 1) * 8.7, 24]], tent2);
    g.rect(21, 28, 12, 15, wd); g.rect(23, 30, 8, 13, V('d', '#b88a54')); g.px(29, 37, lt);
    g.rect(7, 28, 10, 8, wd); g.rect(8, 29, 8, 6, V('w1', '#ffd8e8')); g.rect(37, 28, 10, 8, wd); g.rect(38, 29, 8, 6, V('w2', '#d8e8ff'));
    g.px(27, 0, V('fl', '#ffd24a')); g.px(26, 1, V('fl2', '#ffd24a')); g.px(28, 1, V('fl3', '#ffd24a'));
  });
  kinds.shrine = () => make(46, 46, 23, 43, (g, V, F, G) => {
    const red = V('red', '#d8483a'), dk = V('dk', '#3a3a4a'), stone = V('stone', '#a8aab8'), gold = V('gold', '#ffd24a'), gl = G('gl', '#c8f0ff');
    g.rect(4, 12, 4, 31, red); g.rect(38, 12, 4, 31, red); g.rect(2, 8, 42, 4, red); g.rect(0, 5, 46, 3, dk); g.rect(6, 15, 34, 3, red);
    g.poly([[0, 5], [5, 2], [41, 2], [46, 5]], dk);
    g.rect(14, 38, 18, 5, stone); g.rect(18, 34, 10, 4, stone);
    g.poly([[23, 20], [27, 26], [23, 32], [19, 26]], gl); g.px(23, 25, V('s', '#ffffff')); g.px(23, 26, gold);
  });


  const NPCOUT = [['#d8483a', '#f4e0b0'], ['#3a9a68', '#e8f0d0'], ['#4a70d8', '#f4f4ff'], ['#9a50c8', '#f0e0ff']];
  kinds.npc = (v) => make(20, 34, 10, 32, (g, V) => {
    const [c1, c2] = NPCOUT[v % 4], sk = V('sk', '#e8b48a'), cl = V('cl', c1), cl2 = V('cl2', c2), hr = V('hr', ['#3a2a20', '#8a5a30', '#d8d8e0', '#2a2a40'][v % 4]), dk = V('dk', '#2a2a3a');
    g.ellipse(10, 11, 7, 7, sk); g.ellipse(10, 6, 7.5, 4, hr); g.px(7, 11, dk); g.px(13, 11, dk); g.px(10, 14, V('m', '#c0705a'));
    g.poly([[4, 32], [6, 18], [14, 18], [16, 32]], cl); g.rect(7, 19, 6, 3, cl2); g.rect(3, 20, 3, 8, cl); g.rect(14, 20, 3, 8, cl); g.px(4, 28, sk); g.px(15, 28, sk);
    g.rect(6, 30, 3, 3, dk); g.rect(11, 30, 3, 3, dk);
    g.rect(15, 24, 5, 7, V('bag', '#b88a54'));
  });

  /* ---------- bangunan khas tiap pulau ---------- */
  kinds.lighthouse = () => make(44, 66, 22, 63, (g, V, F, G) => {
    const w = V('w', '#f4f0e8'), r = V('r', '#d8483a'), dk = V('dk', '#3a3a4a'), lt = G('lt', '#fff0a0'), st = V('st', '#8a8c98');
    g.rect(8, 58, 28, 6, st); g.poly([[10, 58], [34, 58], [29, 16], [15, 16]], w);
    g.poly([[11, 48], [33, 48], [32, 40], [12, 40]], r); g.poly([[14, 30], [30, 30], [29, 22], [15, 22]], r);
    g.rect(18, 46, 8, 12, V('door', '#7a5230')); g.rect(20, 33, 4, 5, V('win', '#8ad0e8'));
    g.rect(10, 12, 24, 4, dk); g.rect(14, 4, 16, 8, lt); g.rect(14, 3, 16, 1, dk); g.poly([[12, 4], [22, 0], [32, 4]], r);
  });
  kinds.dukun = () => make(54, 54, 27, 51, (g, V, F, G) => {
    const wd = V('wd', '#6a4a30'), th = V('th', '#7a8a3a'), th2 = V('th2', '#9aaa4a'), gl = G('gl', '#9aff9a'), sk = V('sk', '#f0e8d0');
    [[8, 36], [20, 36], [34, 36], [44, 36]].forEach(([x, y]) => g.rect(x, y, 3, 16, wd));
    g.rect(4, 26, 46, 12, wd); g.rect(4, 36, 46, 3, V('fl', '#4a3220'));
    g.poly([[0, 28], [27, 4], [54, 28]], th); g.poly([[6, 28], [27, 9], [48, 28]], th2); g.poly([[0, 28], [27, 4], [27, 8], [4, 28]], th);
    g.rect(22, 28, 10, 10, V('dr', '#2a1a10')); g.px(27, 33, gl); g.ellipse(14, 31, 3, 3, gl); g.ellipse(41, 31, 3, 3, gl);
    g.ellipse(27, 20, 3, 3, sk); g.px(26, 19, V('e', '#2a1a10')); g.px(28, 19, V('e2', '#2a1a10'));
  });
  kinds.igloo = () => make(56, 46, 28, 43, (g, V, F, G) => {
    const s = V('s', '#f4fafe'), s2 = V('s2', '#c8e0f0'), dk = V('dk', '#2a3a5a'), lt = G('lt', '#ffe8a0');
    g.ellipse(26, 30, 24, 16, s); g.rect(2, 30, 48, 12, s); g.ellipse(26, 18, 14, 8, s);
    for (let i = 0; i < 4; i++) g.line(4 + i * 3, 36 - i * 7, 48 - i * 3, 36 - i * 7, s2, 1);
    g.ellipse(26, 42, 9, 9, dk); g.rect(17, 36, 18, 7, dk); g.px(26, 38, lt);
    g.rect(40, 20, 6, 8, V('ch', '#8a8c98')); g.px(43, 18, V('sm', '#d8e0f0'));
  });
  kinds.forge = () => make(60, 56, 30, 53, (g, V, F, G) => {
    const st = V('st', '#7a7c88'), st2 = V('st2', '#9a9caa'), rf = V('rf', '#3a2a30'), gl = G('gl', '#ff8a2a'), dk = V('dk', '#2a2028');
    g.rect(4, 22, 52, 30, st); g.rect(4, 22, 52, 3, st2); g.rect(4, 48, 52, 4, dk);
    g.poly([[0, 24], [8, 8], [52, 8], [60, 24]], rf); g.rect(40, -0, 8, 12, st); g.rect(41, 0, 6, 2, gl);
    g.rect(20, 34, 20, 18, dk); g.ellipse(30, 44, 8, 7, gl); g.rect(8, 32, 8, 8, V('an', '#4a4a58')); g.rect(44, 36, 8, 4, V('ab', '#5a5a68'));
  });
  kinds.skytower = () => make(40, 70, 20, 67, (g, V, F, G) => {
    const w = V('w', '#f4f8ff'), b = V('b', '#58a0e8'), gl = G('gl', '#d8f4ff'), gd = V('gd', '#ffd24a');
    g.poly([[8, 66], [32, 66], [28, 20], [12, 20]], w); g.rect(6, 62, 28, 5, V('st', '#c8d8f0'));
    g.ellipse(20, 20, 13, 9, b); g.poly([[14, 12], [20, 0], [26, 12]], b); g.px(20, 0, gd);
    g.rect(17, 50, 6, 12, V('dr', '#5a78b8')); [[16, 36], [20, 30], [16, 26]].forEach(([x, y]) => g.rect(x, y, 4, 3, gl));
  });
  kinds.altar = () => make(48, 52, 24, 49, (g, V, F, G) => {
    const st = V('st', '#4a4458'), st2 = V('st2', '#6a6480'), gl = G('gl', '#c88aff');
    g.rect(4, 44, 40, 5, st); g.rect(8, 40, 32, 5, st2); [[10, 18], [34, 18]].forEach(([x, y]) => { g.rect(x, y, 5, 24, st); g.rect(x - 1, y - 3, 7, 4, st2); });
    g.rect(14, 34, 20, 6, st2); g.poly([[24, 6], [30, 18], [24, 30], [18, 18]], gl); g.px(24, 14, V('sp', '#ffffff'));
  });
  kinds.pavilion = () => make(60, 56, 30, 53, (g, V, F, G) => {
    const rd = V('rd', '#f08ab0'), rd2 = V('rd2', '#ffd0e0'), wd = V('wd', '#8a4a38'), cl = V('cl', '#fff0e0'), lt = G('lt', '#ffe8a0');
    g.rect(8, 30, 44, 22, cl); g.rect(8, 48, 44, 5, V('bs', '#a8a0a8')); [[8, 28], [26, 28], [50, 28]].forEach(([x]) => g.rect(x, 30, 3, 22, wd));
    g.poly([[2, 32], [12, 20], [48, 20], [58, 32]], rd); g.poly([[10, 22], [18, 8], [42, 8], [50, 22]], rd2); g.poly([[18, 10], [30, 0], [42, 10]], rd);
    g.rect(24, 36, 12, 16, V('dr', '#6a3a2a')); g.px(34, 44, lt); g.rect(12, 36, 8, 8, V('w1', '#ffd8e8')); g.rect(40, 36, 8, 8, V('w2', '#ffd8e8'));
  });


  /* ---------- kapal (10 tingkat) & perlengkapan pelabuhan ----------
     semua kapal 72×56, haluan menghadap kanan, garis air di y≈46 (jangkar tengah-bawah) */
  const WAVEBASE = (g, V) => V('foamb', '#ffffff');
  kinds.boat_rakit = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const b1 = V('b1', '#d8c070'), b2 = V('b2', '#b89a48'), rope = V('rope', '#7a5230'), pole = V('pole', '#8a6038'), flag = V('flag', '#e8483a'), brl = V('brl', '#8a5a30'), gl = G('gl', '#ffe8a0'), net = V('net', '#e8d8a0'), nd = F('nd', '#7a6228');
    for (let r = 0; r < 4; r++) { const y = 35 + r * 3; g.poly([[8, y], [63, y], [64, y + 3], [7, y + 3]], r % 2 ? b2 : b1); g.ellipse(7.4, y + 1.5, 1.7, 1.7, r % 2 ? b1 : b2); [14, 26, 38, 50, 59].forEach((x, i) => g.px(x + (r % 2) * 3, y + 1, nd)); }
    [[19, 35], [45, 35]].forEach(([x]) => g.poly([[x, 35], [x + 3, 35], [x + 3.4, 47], [x + 0.4, 47]], rope));
    g.rect(34, 11, 2, 25, pole); g.poly([[36, 11], [48, 14.5], [36, 18]], flag); g.line(34.5, 21, 31, 21, rope, 1); g.ellipse(31, 23.6, 1.9, 2.4, gl);
    g.rect(10, 27, 7, 8, brl); g.rect(10, 29, 7, 1, rope); g.rect(10, 32, 7, 1, rope); g.ellipse(13.5, 27, 3.5, 1.3, V('brl2', '#b88a54'));
    g.ellipse(50, 33.4, 5.5, 2.4, net); g.line(46, 33, 54, 33, rope, 0.8);
    g.line(55, 36, 67, 22, pole, 1.2); g.line(67, 22, 68.6, 34, V('ln', '#e8f4ff'), 0.6);
  });
  kinds.boat_bebek = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const y1 = V('y1', '#ffd83a'), y2 = V('y2', '#f0b01e'), or = V('or', '#ff8a2a'), or2 = V('or2', '#e8661a'), cap = V('cap', '#e8403a'), cap2 = V('cap2', '#b82a2a'), bl = V('bl', '#58b0f0'), bl2 = V('bl2', '#e8f4ff'), pk = V('pk', '#ff9ab8'), pole = V('pole', '#9a6a3a'), dk = F('dk', '#2a1a20'), wh = F('wh', '#ffffff'), gd = V('gd', '#ffe27a');
    g.ellipse(36, 37, 27, 10.5, y1);
    g.poly([[13, 35], [6, 27.5], [5.5, 22], [10, 24], [18, 31]], y1);
    g.ellipse(52, 29, 9.5, 9, y1);
    g.ellipse(54, 19, 10.5, 9.8, y1);
    g.poly([[62.5, 18], [71.5, 21.2], [62.5, 24]], or); g.poly([[62.5, 22.4], [70, 23.2], [62.5, 26]], or2);
    g.ellipse(31, 37.5, 12.5, 6.4, y2); g.ellipse(30, 35.6, 9, 3.4, y1); g.ellipse(23, 38, 3, 2, y2);
    g.ellipse(36, 44.8, 26, 3.2, bl); for (let x = 12; x <= 58; x += 6) g.ellipse(x, 44.8, 2.2, 3, bl2);
    g.ellipse(54, 11.6, 8.6, 4.4, cap); g.poly([[45.5, 13.6], [64, 12.2], [65.5, 15], [44.5, 15.6]], cap2); g.ellipse(54.4, 10.8, 1.5, 1.5, gd);
    g.ellipse(58.4, 18.4, 1.7, 2.1, dk); g.px(58, 17, wh); g.ellipse(57, 23, 2.2, 1.3, pk);
    g.rect(8, 9, 1.2, 15, pole); g.poly([[9.2, 9], [18, 11.4], [9.2, 14.4]], pk);
  });
  kinds.boat_layar = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const hull = V('hull', '#f4f6fa'), blue = V('blue', '#3a78c8'), wood = V('wood', '#a8743c'), sail = V('sail', '#fffaf0'), sail2 = V('sail2', '#d6e8f8'), flag = V('flag', '#e8483a'), gl = F('gl', '#9ad8f0'), red = V('red', '#e8483a'), wh = V('wh', '#ffffff');
    g.poly([[5, 37], [66, 37], [71, 33.5], [61, 47], [11, 47]], hull);
    g.poly([[6.5, 41], [68, 41], [65.6, 44.4], [9, 44.4]], blue);
    g.rect(8, 35, 56, 2, wood); g.rect(34, 5, 2, 31, wood);
    g.poly([[33, 7], [33, 34], [8, 34]], sail); g.poly([[37, 10], [66, 34], [37, 34]], sail2);
    g.line(33, 14, 14, 33, V('sm', '#e4dccb'), 0.7); g.line(33, 22, 20, 33.5, V('sm2', '#e4dccb'), 0.7); g.line(37, 16, 57, 33, V('sm3', '#b8d0ea'), 0.7);
    g.poly([[35, 1.2], [46, 3.8], [35, 6.4]], flag);
    [20, 31, 42, 53].forEach((x) => g.ellipse(x, 38.6, 1.4, 1.4, gl));
    g.ellipse(13, 42, 2.6, 2.6, red); g.ellipse(13, 42, 1.2, 1.2, wh);
  });
  kinds.boat_semangka = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const rind = V('rind', '#2f9a3a'), stripe = V('stripe', '#1a6a2a'), pale = V('pale', '#f4f0b8'), flesh = V('flesh', '#ff4a5a'), seed = F('seed', '#2a1a20'), leaf = V('leaf', '#5ac85a'), vein = V('vein', '#a8f0a0'), stem = V('stem', '#6a8a3a'), flag = V('flag', '#ffd24a'), dk = F('dk', '#2a1a20'), pk = V('pk', '#ff9ab8');
    g.fill(rind, (x, y) => y >= 34 && ((x - 36) / 31) ** 2 + ((y - 34) / 13.5) ** 2 <= 1);
    [10, 17, 24, 31, 38, 45, 52, 59, 65].forEach((x, i) => { const dx = (x - 36) * 0.14; g.line(x, 36, x + dx, 46.4 - Math.abs(x - 36) * 0.18, stripe, 1.1); });
    g.ellipse(36, 34, 30.4, 4.6, pale); g.ellipse(36, 34.4, 28, 3.4, flesh);
    [14, 21, 28, 36, 44, 51, 58].forEach((x, i) => g.ellipse(x, 34.2 + (i % 2) * 0.8, 0.9, 1.2, seed));
    g.rect(35, 9, 2, 25, stem); g.poly([[37, 9], [58, 14], [62, 22], [54, 30], [37, 32]], leaf); g.line(37, 31, 57, 16, vein, 1); g.line(44, 25, 54, 27, vein, 0.7); g.line(45, 20, 52, 14.6, vein, 0.7);
    g.poly([[34.6, 3.4], [45, 5.8], [34.6, 8.4]], flag);
    g.ellipse(51, 40.4, 1.2, 1.7, dk); g.ellipse(58, 40.4, 1.2, 1.7, dk); g.px(50.6, 39.4, V('hl', '#ffffff')); g.px(57.6, 39.4, V('hl2', '#ffffff'));
    g.px(52.4, 43.6, dk); g.px(53.6, 44.4, dk); g.px(54.6, 44.6, dk); g.px(55.6, 44.4, dk); g.px(56.8, 43.6, dk);
    g.ellipse(47.4, 43, 2, 1.1, pk); g.ellipse(61.6, 43, 2, 1.1, pk);
  });
  kinds.boat_nelayan = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const hull = V('hull', '#2f5f9a'), red = V('red', '#d8483a'), wh = V('wh', '#f2f4f8'), wood = V('wood', '#a8743c'), glass = F('glass', '#9ad8f0'), dk = V('dk', '#3a3a48'), net = V('net', '#d8c890'), gl = G('gl', '#ffe8a0'), ring = V('ring', '#ff7a2a'), rope = V('rope', '#6a4a2a');
    g.poly([[3, 34], [66, 34], [72, 27.5], [62, 47], [8, 47]], hull);
    g.poly([[4.6, 37.6], [69, 37.6], [67, 41], [6, 41]], wh); g.poly([[8, 43], [63.6, 43], [62, 47], [8.6, 47]], red);
    g.rect(12, 15, 28, 3, red); g.rect(14, 18, 24, 16, wh); g.rect(30, 4, 5, 12, dk); g.rect(30, 4, 5, 2, red); g.rect(30, 9, 5, 1.4, red);
    [17, 24.4, 31.8].forEach((x) => g.rect(x, 21, 5, 5.4, glass)); g.rect(18, 28, 6, 6, V('dr', '#8a5a30')); g.ellipse(26.5, 13.6, 1.4, 1.4, gl);
    g.rect(52, 10, 2.2, 24, wood); g.line(53, 12, 66, 26, wood, 1.3); g.line(66, 26, 66.6, 32.4, rope, 0.8); g.line(53, 13, 47, 21, rope, 0.7);
    g.ellipse(46, 32.2, 5.4, 2.7, net); g.line(41.4, 32, 50.6, 32, rope, 0.7);
    g.ellipse(60, 38.6, 2.4, 2.4, ring); g.ellipse(60, 38.6, 1, 1, wh); g.ellipse(9, 36, 1.5, 1.5, gl);
  });
  kinds.boat_speed = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const hull = V('hull', '#e8403a'), wh = V('wh', '#ffffff'), strip = V('strip', '#ffd24a'), glass = F('glass', '#7ad8f8'), fr = V('fr', '#3a3a4a'), eng = V('eng', '#40404e'), gl = G('gl', '#8af0ff'), seat = V('seat', '#2a2a3a'), cy = V('cy', '#2ac8e8'), spr = V('spr', '#e8f8ff');
    g.poly([[5, 35.4], [28, 34.4], [52, 31], [70.6, 26.6], [66.4, 33.4], [59, 41], [49.6, 46.4], [7, 46.4]], hull);
    g.poly([[6, 39.4], [60, 38.4], [57, 41.6], [7, 43]], wh); g.poly([[7, 43], [57, 41.6], [51, 45.2], [8, 45.4]], cy);
    g.poly([[27, 38.4], [34, 38.4], [31.4, 42], [37, 42], [26, 46], [28.6, 42.8], [24, 42.8]], strip);
    g.poly([[35, 33.2], [43, 22], [47.6, 22.4], [45.4, 33]], glass); g.line(35, 33, 43, 22, fr, 1.3); g.line(45.4, 33, 47.6, 22.4, fr, 1.1);
    g.rect(19, 29.4, 11, 4.6, seat); g.rect(30, 30, 3, 3, fr);
    g.rect(0.6, 31, 5.6, 13, eng); g.rect(1.6, 43, 3, 5, eng); g.ellipse(3.4, 28.8, 3, 2.4, eng);
    g.rect(10, 25, 1, 10, fr); g.poly([[11, 25], [18, 27], [11, 29]], strip); g.ellipse(66, 29.6, 2, 1.2, gl);
    g.ellipse(0.8, 46.6, 3.4, 1.6, spr); g.ellipse(61, 45.8, 4.6, 1.8, spr); g.ellipse(66, 42.6, 2.6, 1.4, spr);
  });
  kinds.boat_neko = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const body = V('body', '#fff0e0'), body2 = V('body2', '#ffb8cc'), pk = V('pk', '#ff8aa8'), dk = F('dk', '#3a2a30'), wh = F('wh', '#ffffff'), gold = V('gold', '#ffd24a'), sail = V('sail', '#8ad0f8'), sail2 = V('sail2', '#d8f0ff'), wood = V('wood', '#a8743c'), red = V('red', '#e8483a'), hr = V('hr', '#ff5a8a');
    g.brush([[9, 41, 2.6], [3.6, 35, 2.3], [3.6, 28, 2.1], [8, 22.4, 1.9], [13, 22.6, 1.5]], body);
    g.ellipse(3.8, 31.4, 2.3, 1.05, body2); g.ellipse(5.4, 25.4, 2, 1, body2);
    g.poly([[5, 38], [57, 36], [62, 41], [57, 47], [11, 47], [4, 44]], body); g.poly([[6, 41.4], [59, 40.4], [57, 43.6], [7, 44.6]], body2);
    g.rect(24, 8, 2, 29, wood); g.poly([[26, 9], [26, 34], [42, 34]], sail); g.poly([[26, 9], [26, 34], [32, 34], [32, 18]], sail2); g.ellipse(32.4, 27, 1.5, 1.2, pk); [[30.4, 24.6], [32.4, 24.2], [34.4, 24.6]].forEach(([x, y]) => g.ellipse(x, y, 0.6, 0.8, pk)); g.poly([[24.6, 2.6], [32.6, 4.2], [24.6, 7.6]], hr);
    g.ellipse(58, 29.6, 12.4, 10.6, body);
    g.poly([[47.6, 24], [49.6, 9.6], [58.8, 19]], body); g.poly([[57.4, 19], [66.4, 9.6], [69.4, 24.4]], body);
    g.poly([[49.6, 20.6], [50.6, 13], [55.6, 18.2]], pk); g.poly([[61.4, 18.4], [65.6, 13], [66.4, 21.6]], pk);
    g.ellipse(53.6, 29.4, 1.8, 2.5, dk); g.ellipse(63.4, 29.4, 1.8, 2.5, dk); g.px(53, 28, wh); g.px(62.8, 28, wh);
    g.ellipse(58.5, 32.4, 1.4, 0.9, pk); g.px(57.2, 34.4, dk); g.px(58.4, 35, dk); g.px(59.8, 34.4, dk);
    g.line(44.6, 31, 51, 32.4, dk, 0.6); g.line(44.6, 34.4, 51, 34, dk, 0.6); g.line(66, 32.4, 70.6, 31, dk, 0.6); g.line(66, 34, 70.6, 34.4, dk, 0.6);
    g.ellipse(50.6, 33.6, 2.2, 1.3, pk); g.ellipse(66.6, 33.6, 2.2, 1.3, pk);
    g.ellipse(58, 39.4, 8.4, 2.1, red); g.ellipse(58, 42.2, 2, 2, gold); g.px(58, 41, V('bh', '#fff2b0'));
  });
  kinds.boat_pesiar = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const wh = V('wh', '#f6f8fc'), navy = V('navy', '#1f3a6a'), gold = V('gold', '#e8c04a'), glass = F('glass', '#7ad0f0'), glass2 = F('glass2', '#2a5a88'), dk = V('dk', '#3a4458'), gl = G('gl', '#ffe8a0'), red = V('red', '#d8283a'), trim = V('trim', '#d4dae6');
    g.poly([[2, 37], [64, 37], [72, 30.6], [63, 47], [8, 47]], wh);
    g.poly([[5, 41.4], [68, 41.4], [64.6, 47], [8.2, 47]], navy); g.poly([[3.6, 39], [69.6, 39], [68.8, 40.6], [4.2, 40.6]], gold);
    g.poly([[8, 37], [9, 28], [56, 28], [63, 37]], wh); for (let x = 12; x <= 52; x += 6) g.rect(x, 31, 4, 3.2, glass); g.rect(9, 27, 50, 1.6, trim);
    g.poly([[14, 28], [15, 20], [48, 20], [54, 28]], wh); for (let x = 19; x <= 43; x += 6) g.rect(x, 22.4, 4, 3, glass); g.rect(14, 19, 36, 1.6, trim);
    g.poly([[21, 20], [22, 13], [42, 13], [45, 20]], wh); g.rect(24.4, 15, 15.6, 3.4, glass2); g.rect(21, 12, 22, 1.4, gold);
    g.rect(28, 3.6, 7, 9, navy); g.rect(28, 6.2, 7, 1.8, gold); g.ellipse(31.5, 3.6, 3.5, 1, dk);
    g.rect(42, 4, 1.2, 9, dk); g.ellipse(42.6, 3.6, 4, 1, dk); g.rect(3.2, 17, 1, 11, dk); g.poly([[4.2, 17], [11, 19], [4.2, 21.4]], red);
    g.ellipse(61, 35, 1.6, 1.6, gl); g.ellipse(7, 35, 1.4, 1.4, gl);
  });
  kinds.boat_galleon = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const hull = V('hull', '#5a3420'), hull2 = V('hull2', '#7a4a2c'), gold = V('gold', '#ffd24a'), sail = V('sail', '#fff4d8'), sail2 = V('sail2', '#f0d8a0'), red = V('red', '#c8283a'), dk = F('dk', '#2a1a14'), mast = V('mast', '#6a4428'), gl = G('gl', '#ffe8a0');
    g.poly([[2, 21.6], [18, 21.6], [18, 33.4], [60, 33.4], [68.4, 26.4], [71.4, 29.4], [62, 47], [10, 47], [3.4, 40]], hull);
    g.poly([[2, 21.6], [18, 21.6], [18, 23.8], [2, 23.8]], gold); g.rect(18, 32, 42, 1.6, gold); g.poly([[4, 43], [64, 43], [62.8, 45.4], [5.4, 45.4]], gold);
    [22, 31, 40, 49].forEach((x) => { g.ellipse(x, 38.4, 2.2, 2.2, gold); g.ellipse(x, 38.4, 1.2, 1.2, dk); });
    g.rect(3, 26, 13, 6, hull2); g.rect(5, 27, 3, 3, F('w1', '#ffd88a')); g.rect(10, 27, 3, 3, F('w2', '#ffd88a'));
    g.rect(21, 10, 2, 23, mast); g.rect(39, 2, 2, 31, mast); g.rect(55, 9, 2, 24, mast);
    const sq = (cx, x0, x1, y0, y1, sg) => g.poly([[cx - x0, y0], [cx + x0, y0], [cx + x1, y1 - 2], [cx, y1 + 0.8], [cx - x1, y1 - 2]], sg);
    sq(22, 7, 8.4, 16, 29, sail); sq(22, 5.4, 6.6, 9, 15, sail2); sq(40, 9.4, 10.6, 15.6, 30, sail); sq(40, 7, 8.4, 4, 14.4, sail2); sq(56, 6.4, 7.6, 17, 29.4, sail); sq(56, 4.8, 5.8, 10, 15.8, sail2);
    g.ellipse(40, 23, 3.4, 3.4, gold); g.ellipse(40, 23, 1.8, 1.8, red);
    g.poly([[39.4, 0], [48, 1.8], [39.4, 4]], gold); g.poly([[21.4, 7.6], [28, 9.2], [21.4, 11]], red); g.poly([[55.4, 6.6], [62, 8.2], [55.4, 10]], gold);
    g.line(62, 30, 72, 21.6, mast, 1.4); g.poly([[63.4, 29], [71, 22.4], [63.4, 15.4]], sail2);
    g.ellipse(70.2, 28.4, 2.2, 2.2, gold); g.rect(1.4, 14, 1, 8, mast); g.ellipse(1.9, 13, 2, 2.6, gl);
  });
  kinds.boat_naga = () => make(72, 56, 36, 46, (g, V, F, G) => {
    const jade = V('jade', '#2fbf9a'), jade2 = V('jade2', '#8af4d0'), gold = V('gold', '#ffd24a'), red = V('red', '#d8283a'), red2 = V('red2', '#ff6a5a'), wh = F('wh', '#ffffff'), dk = F('dk', '#16303a'), gl = G('gl', '#fff0a0'), pearl = G('pearl', '#fff6c8'), cl = V('cl', '#f4faff'), cl2 = V('cl2', '#c8e4f8');
    g.ellipse(18, 47.6, 8, 2.6, cl2); g.ellipse(32, 48.6, 11, 3.2, cl); g.ellipse(46, 47.6, 8, 2.8, cl2); g.ellipse(55, 47.4, 5, 2, cl);
    g.poly([[9, 35.6], [53, 35.6], [57, 33], [54, 46.6], [14, 46.6], [7, 41.4]], jade);
    g.poly([[9, 38.8], [55, 38.8], [54.4, 41.2], [10, 41.2]], gold); for (let x = 13; x <= 51; x += 4) for (let y = 43.4; y <= 45.4; y += 2) g.px(x + (y > 44 ? 2 : 0), y, jade2);
    g.brush([[11, 38, 2.4], [5.6, 33.4, 2.1], [4, 27, 1.9], [7, 21.4, 1.6], [12.6, 18.4, 1.3]], jade); g.poly([[12.6, 18.4], [18.6, 12.6], [17.4, 20.4]], red2); g.poly([[9.4, 18], [10, 11.6], [14.4, 17]], red);
    g.brush([[51, 38, 3.4], [58, 34, 3.2], [61.4, 28, 2.8]], jade); g.ellipse(63, 22.6, 6, 5, jade); g.poly([[64, 19.6], [69, 20], [69, 25.4], [63.4, 27.4]], jade);
    g.poly([[60.6, 18.4], [55.4, 9.8], [64.4, 16.6]], gold); g.poly([[57.6, 21.6], [50.6, 16.6], [55.6, 25.8]], red); g.poly([[55.6, 25.8], [49, 23.4], [53.4, 29.6]], red2);
    g.poly([[63.6, 25.6], [69, 25], [69, 28.4], [63.6, 28.4]], dk); g.px(66, 25.6, wh); g.px(68, 25.6, wh); g.ellipse(63.6, 21, 1.5, 1.5, gl);
    g.line(67, 28, 69, 33.4, gold, 0.8); g.line(64, 28.4, 65, 33, gold, 0.8);
    g.rect(31, 3, 2, 33, V('mast', '#7a4a2c')); g.poly([[33, 4], [52, 8.6], [50, 31], [33, 34]], red);
    [10, 16, 22, 28].forEach((y) => g.line(33, y, 51.2, y + (y < 20 ? 0.7 : -0.4), gold, 0.9)); g.ellipse(41.6, 19, 4, 4, gold); g.ellipse(41.6, 19, 2.4, 2.4, red2);
    g.poly([[31, 11], [31, 31], [15, 29.6], [17, 12.6]], V('sail2', '#7ad8e8')); [16, 22].forEach((y) => g.line(31, y, 16.6, y - 0.2, V('bat', '#2a9ab8'), 0.8));
    [[22, 37.2], [33, 37.2], [44, 37.2]].forEach(([x, y]) => g.ellipse(x, y, 1.5, 1.5, pearl));
  });
  kinds.moored = () => kinds.boat_rakit();
  kinds.buoy = (v) => make(12, 20, 6, 16, (g, V, F, G) => {
    const c = V('c', ['#e8403a', '#ffd24a', '#3aa8e8', '#58c868'][v % 4]), w = V('w', '#ffffff'), dk = V('dk', '#3a3a4a'), gl = G('gl', ['#ffb0a8', '#fff0a0', '#a8e0ff', '#c0ffc8'][v % 4]);
    g.poly([[2.4, 15.4], [9.6, 15.4], [8, 6.6], [4, 6.6]], c); g.poly([[3.1, 11.6], [8.9, 11.6], [8.4, 9.4], [3.6, 9.4]], w); g.ellipse(6, 15.4, 3.8, 1.6, dk);
    g.rect(5.4, 2.4, 1.2, 4.4, dk); g.ellipse(6, 2.2, 1.7, 1.7, gl);
  });
  kinds.crate = (v) => make(18, 16, 9, 15, (g, V) => {
    if (v % 2) {
      const b = V('b', '#8a5a30'), b2 = V('b2', '#b88a54'), band = V('band', '#4a4a58'), rope = V('rope', '#c8b070');
      g.ellipse(5.4, 9.6, 4.2, 5.2, b); g.rect(1.4, 5.6, 8, 1.2, band); g.rect(1.4, 11.2, 8, 1.2, band); g.ellipse(5.4, 5.2, 3.8, 1.4, b2);
      g.ellipse(13.4, 12, 3.6, 3.6, rope); g.ellipse(13.4, 12, 1.6, 1.6, V('ropei', '#9a8450'));
    } else {
      const c = V('c', '#b88a54'), c2 = V('c2', '#d8aa70'), dk = V('dk', '#7a5230');
      g.rect(1, 6, 9, 9, c); g.rect(1, 6, 9, 1.4, c2); g.line(1.6, 6.6, 9.4, 14.6, dk, 0.8); g.line(9.4, 6.6, 1.6, 14.6, dk, 0.8);
      g.rect(8, 1, 8, 8, c2); g.rect(8, 1, 8, 1.2, V('c3', '#f0cc90')); g.line(8.6, 1.6, 15.4, 8.4, dk, 0.8);
    }
  });

  /* ---------- seni bergambar (js/imgart.js): k = 2, jadi 1 piksel gambar = setengah piksel dunia ---------- */
  const PEOPLE = ['v_pria', 'v_wanita', 'v_gadis'];
  function fromImg(kind, v) {
    const name = kind === 'npc' || kind === 'villager' ? PEOPLE[v % 3] : 'w_' + kind + v, s = PA.IMGART && PA.IMGART[name];
    if (!s) return null;
    const a = PA.imgDecode(name), px = a.w * a.h, frames = [];
    for (let f = 0; f < a.n; f++) {
      const rgba = new Uint8ClampedArray(px * 4);
      for (let i = 0; i < px; i++) { const c = a.pal[a.idx[f * px + i]]; if (c) rgba.set([c[0], c[1], c[2], 255], i * 4); }
      frames.push(PA.toCanvas(rgba, a.w, a.h));
    }
    return { c: frames[0], frames, ox: s.ax / 2, oy: a.h / 2, w: a.w / 2, h: a.h / 2, k: 2, img: true };
  }

  /* ---------- API ---------- */
  function get(kind, v) {
    v = v || 0; const key = kind + ':' + (v % 4);
    if (!(key in cache)) { const f = kinds[kind]; let r = null; try { r = fromImg(kind, v % 4) || (f ? f(v % 4) : null); } catch (e) { if (window.console) console.error('worldart ' + kind, e); } cache[key] = r; }
    return cache[key];
  }
  return { get, kinds };
})();
