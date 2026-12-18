'use strict';
/* ============================================================
   RADELWISH MANIA — DUNIA TERBUKA (peta, zona air, spot tersembunyi,
   tabrakan, gerak). Peta 192x128 petak (@8px) dibuat deterministik.
   ============================================================ */
PA.World = (function () {
  const D = PA.D;
  const TS = 8, MW = 192, MH = 128, N = MW * MH;
  /* medan */
  const T = { WATER: 0, GRASS: 1, FOREST: 2, SAND: 3, SNOW: 4, ASH: 5, MUD: 6, CLOUD: 7, VOID: 8, CAVE: 9, STAR: 10, ABYSS: 11, PATH: 12, WOOD: 13, CLIFF: 14, WET: 15, PETAL: 16 };
  const ZN = ['danau', 'kolam', 'sungai', 'rawa', 'teluk', 'karang', 'laut', 'dalam', 'beku', 'magma', 'langit', 'hampa', 'gua', 'bintang', 'palung', 'sakura'];
  const ZI = {}; ZN.forEach((z, i) => (ZI[z] = i));
  /* area daratan (nama di HUD) */
  const AREAS = [
    { id: 'desa', name: 'Desa RaDelWish', loc: 'danau' },
    { id: 'hutan', name: 'Hutan Pinus', loc: 'sungai' },
    { id: 'pantai', name: 'Pantai Teluk', loc: 'teluk' },
    { id: 'salju', name: 'Pegunungan Salju', loc: 'beku' },
    { id: 'vulkan', name: 'Gunung Api', loc: 'magma' },
    { id: 'awan', name: 'Pulau Awan', loc: 'langit' },
    { id: 'hampa', name: 'Retakan Hampa', loc: 'hampa' },
    { id: 'rawa', name: 'Rawa Berkabut', loc: 'rawa' },
    { id: 'gua', name: 'Gua Kristal', loc: 'gua', hidden: true },
    { id: 'bintang', name: 'Puncak Bintang', loc: 'bintang', hidden: true },
    { id: 'palung', name: 'Pulau Palung', loc: 'palung', hidden: true },
    { id: 'laut', name: 'Laut Lepas', loc: 'laut' },
    { id: 'sakura', name: 'Taman Sakura', loc: 'sakura' },
  ];
  const AI = {}; AREAS.forEach((a, i) => (AI[a.id] = i));

  let ter, zon, are, sol, dist, objs, inter, spawn, hidden, reach, built = false;
  const hash2 = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = (t) => t * t * (3 - 2 * t);
  function vnoise(x, y, sc, seed) {
    x /= sc; y /= sc; const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
    const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  const idx = (x, y) => y * MW + x;
  const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;

  /* ---------- pembuatan peta ---------- */
  function build() {
    if (built) return; built = true;
    ter = new Uint8Array(N); zon = new Uint8Array(N); are = new Uint8Array(N).fill(AI.laut); sol = new Uint8Array(N); dist = new Uint8Array(N);
    objs = []; inter = []; hidden = [];
    const rnd = PA.rng('radelwish-world-v2');
    const wob = (x, y, k) => (vnoise(x, y, 5, 11) - 0.5) * k + (vnoise(x, y, 2.2, 12) - 0.5) * k * 0.5;

    const blob = (cx, cy, rx, ry, terr, area, k, only) => {
      for (let y = Math.max(0, Math.floor(cy - ry - 3)); y <= Math.min(MH - 1, Math.ceil(cy + ry + 3)); y++)
        for (let x = Math.max(0, Math.floor(cx - rx - 3)); x <= Math.min(MW - 1, Math.ceil(cx + rx + 3)); x++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + wob(x, y, k == null ? 0.5 : k);
          if (d < 1) { const i = idx(x, y); if (only && !only.includes(ter[i])) continue; ter[i] = terr; if (area != null) are[i] = area; }
        }
    };
    const lake = (cx, cy, rx, ry, zone, k) => {
      for (let y = Math.max(0, Math.floor(cy - ry - 3)); y <= Math.min(MH - 1, Math.ceil(cy + ry + 3)); y++)
        for (let x = Math.max(0, Math.floor(cx - rx - 3)); x <= Math.min(MW - 1, Math.ceil(cx + rx + 3)); x++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + wob(x, y, k == null ? 0.35 : k);
          if (d < 1) { const i = idx(x, y); ter[i] = T.WATER; zon[i] = ZI[zone] + 1; }
        }
    };
    const brushLine = (pts, rad, fn) => {
      for (let k = 0; k < pts.length - 1; k++) {
        const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
        for (let s = 0; s <= n; s++) {
          const t = s / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
          for (let yy = Math.floor(y - rad); yy <= Math.ceil(y + rad); yy++) for (let xx = Math.floor(x - rad); xx <= Math.ceil(x + rad); xx++) if (inb(xx, yy) && (xx - x) ** 2 + (yy - y) ** 2 <= rad * rad) fn(xx, yy);
        }
      }
    };

    /* daratan utama */
    blob(96, 66, 31, 24, T.GRASS, AI.desa, 0.4);
    blob(96, 34, 41, 18, T.FOREST, AI.hutan, 0.6);
    blob(152, 30, 26, 16, T.SNOW, AI.salju, 0.7);
    blob(150, 72, 27, 21, T.SAND, AI.pantai, 0.5);
    blob(40, 70, 28, 22, T.ASH, AI.vulkan, 0.6);
    blob(30, 28, 16, 12, T.CLOUD, AI.awan, 0.5);
    blob(30, 108, 20, 12, T.VOID, AI.hampa, 0.6);
    blob(96, 106, 36, 16, T.MUD, AI.rawa, 0.7);
    blob(172, 112, 8, 6, T.ABYSS, AI.palung, 0.4);
    blob(110, 9, 10, 6, T.CAVE, AI.gua, 0.3);
    blob(168, 12, 10, 7, T.STAR, AI.bintang, 0.3);
    blob(62, 11, 12, 7, T.PETAL, AI.sakura, 0.45);
    /* transisi biome: desa lebih hijau dekat pusat */
    blob(96, 66, 22, 16, T.GRASS, AI.desa, 0.25);
    /* danau & kolam & air tawar */
    lake(96, 80, 14, 6.5, 'danau', 0.3);
    lake(77, 60, 4.2, 3, 'kolam', 0.25);
    brushLine([[136, 20], [126, 26], [116, 32], [106, 38], [98, 43], [90, 49], [84, 54]], 2.1, (x, y) => { const i = idx(x, y); ter[i] = T.WATER; zon[i] = ZI.sungai + 1; });
    lake(150, 32, 9.5, 5.5, 'beku');
    lake(36, 72, 10, 7, 'magma', 0.4);
    lake(30, 28, 5, 3.5, 'langit', 0.3);
    lake(30, 108, 6, 4, 'hampa', 0.3);
    [[78, 106, 8, 4.5], [100, 112, 9, 4.5], [118, 100, 6, 3.5], [88, 98, 4, 2.5]].forEach(([x, y, a, b]) => lake(x, y, a, b, 'rawa', 0.5));
    lake(110, 9, 4, 2.6, 'gua', 0.2);
    lake(168, 12, 4.2, 2.8, 'bintang', 0.2);
    lake(172, 112, 3.5, 2.6, 'palung', 0.2);
    lake(62, 11, 5, 3, 'sakura', 0.25);

    /* zona laut */
    const seaZone = (x, y) => {
      const e = (cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
      if (e(172, 112, 15, 10)) return 'palung';
      if (e(30, 28, 31, 20)) return 'langit';
      if (e(30, 108, 31, 19)) return 'hampa';
      if (x >= 181 || y <= 5) return 'dalam';
      if (e(176, 71, 14, 20)) return 'teluk';
      if (e(170, 98, 17, 11)) return 'karang';
      return 'laut';
    };
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); if (ter[i] === T.WATER && !zon[i]) zon[i] = ZI[seaZone(x, y)] + 1; }
    /* jalan & jembatan */
    const road = (pts, w, wood) => brushLine(pts, w / 2, (x, y) => { const i = idx(x, y); if (ter[i] === T.CLIFF) return; if (ter[i] === T.WATER) { ter[i] = T.WOOD; } else if (ter[i] !== T.WOOD) ter[i] = wood ? T.WOOD : T.PATH; });
    // pelataran desa
    brushLine([[96, 60]], 7, (x, y) => { const i = idx(x, y); if (ter[i] !== T.WATER) ter[i] = T.PATH; });
    road([[96, 60], [96, 46], [96, 30]], 3);
    road([[96, 30], [118, 32], [140, 31]], 3);
    road([[96, 30], [76, 30], [60, 29], [46, 28], [38, 28]], 3);
    road([[96, 60], [120, 62], [150, 64]], 3);
    road([[150, 64], [150, 70], [178, 70]], 3);
    road([[96, 60], [66, 62], [44, 64]], 3);
    road([[44, 64], [40, 80], [34, 92], [32, 102]], 3);
    road([[96, 60], [110, 76], [110, 90], [100, 98]], 3);
    road([[100, 98], [100, 106], [118, 108]], 3);
    road([[96, 62], [96, 70]], 3);
    road([[62, 28], [62, 20]], 3);
    brushLine([[62, 19], [62, 15]], 1.5, (x, y) => { const i = idx(x, y); if (ter[i] !== T.WATER && ter[i] !== T.PETAL) return; ter[i] = T.PATH; });
    // dermaga danau (kayu)
    brushLine([[96, 70], [96, 80]], 1.7, (x, y) => { ter[idx(x, y)] = T.WOOD; });
    brushLine([[88, 74], [88, 79]], 1, (x, y) => { ter[idx(x, y)] = T.WOOD; });
    // dermaga panjang ke laut dalam
    brushLine([[176, 70], [190, 70]], 1.7, (x, y) => { if (inb(x, y)) ter[idx(x, y)] = T.WOOD; });
    brushLine([[184, 66], [184, 74]], 1.2, (x, y) => { ter[idx(x, y)] = T.WOOD; });
    // dermaga kecil kolam, teluk, laut, karang
    brushLine([[77, 62], [77, 66]], 1, (x, y) => { if (ter[idx(x, y)] === T.WATER) ter[idx(x, y)] = T.WOOD; });
    brushLine([[160, 80], [166, 84], [170, 86]], 1.3, (x, y) => { ter[idx(x, y)] = T.WOOD; });
    brushLine([[150, 88], [152, 98], [160, 100]], 1.3, (x, y) => { ter[idx(x, y)] = T.WOOD; });
    brushLine([[60, 112], [56, 120], [56, 124]], 1.2, (x, y) => { ter[idx(x, y)] = T.WOOD; });
    brushLine([[98, 118], [98, 124]], 1.2, (x, y) => { ter[idx(x, y)] = T.WOOD; });
    brushLine([[24, 28], [22, 20]], 1.2, (x, y) => { ter[idx(x, y)] = T.WOOD; });
    brushLine([[24, 112], [24, 118]], 1.2, (x, y) => { ter[idx(x, y)] = T.WOOD; });
    brushLine([[44, 72], [48, 72]], 1.2, (x, y) => { if (inb(x, y) && ter[idx(x, y)] === T.WATER) ter[idx(x, y)] = T.WOOD; });
    brushLine([[142, 32], [146, 36]], 1.2, (x, y) => { ter[idx(x, y)] = T.WOOD; });

    /* spot tersembunyi: tebing menutup petak, hanya ada satu celah sempit */
    const seal = (terr, thick, gate, lakeZone) => {
      const mark = [];
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
        if (ter[idx(x, y)] !== terr || gate(x, y)) continue;
        let out = false;
        for (let dy = -thick; dy <= thick && !out; dy++) for (let dx = -thick; dx <= thick; dx++) {
          const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) { out = true; break; }
          const j = idx(nx, ny), t = ter[j];
          if (t === terr || t === T.CLIFF) continue;
          if (t === T.WATER && zon[j] === ZI[lakeZone] + 1) continue;
          out = true; break;
        }
        if (out) mark.push(idx(x, y));
      }
      mark.forEach((i) => { ter[i] = T.CLIFF; });
    };
    seal(T.CAVE, 2, (x, y) => x >= 108 && x <= 111 && y >= 11, 'gua');
    for (let y = 11; y <= 19; y++) for (let x = 108; x <= 111; x++) { const i = idx(x, y); if (ter[i] === T.WATER || ter[i] === T.CLIFF) ter[i] = y <= 15 ? T.CAVE : T.FOREST; if (y <= 15) are[i] = AI.gua; }
    seal(T.STAR, 2, (x, y) => x >= 165 && x <= 168 && y >= 14, 'bintang');
    for (let y = 14; y <= 24; y++) for (let x = 166; x <= 167; x++) { const i = idx(x, y); if (ter[i] === T.WATER || ter[i] === T.CLIFF || ter[i] === T.SNOW || ter[i] === T.STAR) { ter[i] = y <= 17 ? T.STAR : T.PATH; if (y <= 17) are[i] = AI.bintang; } }
    // Pulau Palung: jalur pasir basah (dangkal) dari rawa timur
    brushLine([[126, 108], [140, 110], [152, 113], [164, 112]], 1.1, (x, y) => { const i = idx(x, y); if (ter[i] === T.WATER) { ter[i] = T.WET; } });
    blob(172, 112, 8, 6, T.ABYSS, AI.palung, 0.4, [T.WATER, T.ABYSS]);
    lake(172, 112, 3.5, 2.6, 'palung', 0.2);
    brushLine([[164, 112], [168, 112]], 1.1, (x, y) => { const i = idx(x, y); if (ter[i] !== T.WATER) return; ter[i] = T.WET; });
    // wilayah area untuk jalur pasir
    for (let y = 100; y <= 124; y++) for (let x = 126; x <= 170; x++) if (ter[idx(x, y)] === T.WET) are[idx(x, y)] = AI.palung;

    /* jarak ke daratan (bayangan kedalaman air) */
    const q = []; dist.fill(255);
    for (let i = 0; i < N; i++) if (ter[i] !== T.WATER) { dist[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % MW, y = (i / MW) | 0, d = dist[i];
      if (d >= 9) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (inb(nx, ny)) { const j = idx(nx, ny); if (dist[j] === 255) { dist[j] = d + 1; q.push(j); } } });
    }

    placeAll(rnd);
    // tabrakan
    for (let i = 0; i < N; i++) if (ter[i] === T.WATER || ter[i] === T.CLIFF) sol[i] = 1;
    objs.forEach((o) => { if (o.fp) for (let dy = 0; dy < o.fp[3]; dy++) for (let dx = 0; dx < o.fp[2]; dx++) { const x = o.fp[0] + dx, y = o.fp[1] + dy; if (inb(x, y)) sol[idx(x, y)] = 1; } });
    // titik awal
    spawn = { x: 96 * TS + 4, y: 63 * TS };
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = Math.round(spawn.x / TS) + dx, y = Math.round(spawn.y / TS) + dy; if (inb(x, y)) sol[idx(x, y)] = 0; }
    computeReach();
  }

  /* ---------- objek & bangunan ---------- */
  function place(o) { objs.push(o); return o; }
  function placeAll(rnd) {
    const free = (x, y) => inb(x, y) && !sol0(x, y) && ter[idx(x, y)] !== T.PATH && ter[idx(x, y)] !== T.WOOD && ter[idx(x, y)] !== T.WET && !taken.has(y * MW + x);
    const sol0 = (x, y) => ter[idx(x, y)] === T.WATER || ter[idx(x, y)] === T.CLIFF;
    const taken = new Set();
    const nearWater = (x, y, d) => { for (let yy = -d; yy <= d; yy++) for (let xx = -d; xx <= d; xx++) if (inb(x + xx, y + yy) && ter[idx(x + xx, y + yy)] === T.WATER) return true; return false; };
    const nearRoad = (x, y, d) => { for (let yy = -d; yy <= d; yy++) for (let xx = -d; xx <= d; xx++) if (inb(x + xx, y + yy)) { const t = ter[idx(x + xx, y + yy)]; if (t === T.PATH || t === T.WOOD) return true; } return false; };
    const reserve = (x, y, w, h) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) taken.add(yy * MW + xx); };

    /* bangunan desa */
    const bld = (kind, tx, ty, w, h, label, act, extra) => {
      // tx,ty = petak kiri-atas lahan; objek digambar dengan dasar di bawah footprint
      const o = place(Object.assign({ kind, x: (tx + w / 2) * TS, y: (ty + h) * TS, fp: [tx, ty + h - 2, w, 2], label, act }, extra || {}));
      reserve(tx - 1, ty - 1, w + 2, h + 2);
      for (let yy = ty; yy < ty + h; yy++) for (let xx = tx; xx < tx + w; xx++) if (ter[idx(xx, yy)] === T.WATER) ter[idx(xx, yy)] = T.GRASS;
      inter.push({ id: act, label, x: o.x, y: o.y + 5, r: 16, act, kind });
      return o;
    };
    bld('shop', 80, 49, 8, 6, 'Toko', 'toko');
    bld('aq', 102, 46, 9, 8, 'Rumah Akuarium', 'akuarium_room');
    bld('salon', 82, 63, 6, 4, 'Salon Karakter & Pet', 'karakter');
    bld('shrine', 104, 63, 5, 4, 'Kuil Skill', 'skill');
    // papan-papan kecil
    const board = (kind, x, y, label, act) => { const o = place({ kind, x: x * TS, y: y * TS, fp: [x - 1, y - 1, 2, 1], label, act }); reserve(x - 2, y - 2, 4, 3); inter.push({ id: act, label, x: o.x, y: o.y + 6, r: 15, act, kind }); };
    board('board', 94, 54, 'Papan Misi', 'misi');
    board('sign', 99, 54, 'Peta Dunia', 'peta');
    board('sign', 91, 68, 'Statistik & Tas', 'tas');
    [[93, 59], [99, 59], [93, 65], [99, 65]].forEach(([x, y]) => { place({ kind: 'lamp', x: x * TS, y: y * TS, fp: [x, y - 1, 1, 1] }); reserve(x, y - 1, 1, 1); });
    place({ kind: 'well', x: 96 * TS, y: 52 * TS, fp: [95, 51, 2, 1] }); reserve(94, 49, 4, 4);
    // pondok di pantai & lampu dermaga
    [[94, 70], [94, 77]].forEach(([x, y]) => place({ kind: 'lamp', x: x * TS + 3, y: y * TS, fp: null, onWood: true }));
    [[184, 66], [184, 74]].forEach(([x, y]) => place({ kind: 'lamp', x: x * TS + 6, y: y * TS, fp: null, onWood: true }));
    place({ kind: 'sign', x: 160 * TS, y: 63 * TS, label: 'Dermaga Laut Dalam ➜', fp: null, noLabel: false }); reserve(159, 62, 2, 2);
    place({ kind: 'sign', x: 171 * TS, y: 68 * TS, label: 'Dermaga Laut Dalam', fp: null });
    place({ kind: 'sign', x: 44 * TS, y: 66 * TS, label: 'Gunung Api ➜', fp: null });
    place({ kind: 'sign', x: 98 * TS, y: 29 * TS, label: 'Hutan Pinus', fp: null });
    place({ kind: 'sign', x: 56 * TS, y: 30 * TS, label: 'Jembatan Awan ➜', fp: null });
    place({ kind: 'sign', x: 112 * TS, y: 93 * TS, label: 'Rawa Berkabut ↓', fp: null });
    place({ kind: 'sign', x: 138 * TS, y: 33 * TS, label: 'Pegunungan Salju ➜', fp: null });
    place({ kind: 'sign', x: 34 * TS, y: 94 * TS, label: 'Retakan Hampa ↓', fp: null });
    place({ kind: 'sign', x: 64 * TS, y: 27 * TS, label: 'Taman Sakura ↑', fp: null });
    // petunjuk samar spot rahasia (bukan nama)
    hidden.push({ id: 'gua', x: 110 * TS, y: 11 * TS, r: 7 * TS, msg: 'Kamu menemukan GUA KRISTAL! Ikan raksasa mengintai di sini.' });
    hidden.push({ id: 'bintang', x: 168 * TS, y: 13 * TS, r: 7 * TS, msg: 'Kamu menemukan DANAU BINTANG! Langit malamnya abadi.' });
    hidden.push({ id: 'palung', x: 172 * TS, y: 113 * TS, r: 8 * TS, msg: 'Kamu menemukan PALUNG NAGA! Penjaganya sangat besar.' });

    reserve(107, 10, 6, 10); reserve(164, 15, 6, 10); // koridor pintu rahasia tidak boleh tertutup dekor padat
    /* tebaran dekorasi */
    const scatter = (terr, kinds, dens, opt) => {
      opt = opt || {};
      for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
        const i = idx(x, y); if (ter[i] !== terr || !free(x, y)) continue;
        if (opt.area != null && are[i] !== opt.area) continue;
        const n = vnoise(x, y, 6, 31), r = hash2(x, y, 77);
        let p = dens * (0.35 + n * 1.3);
        if (nearRoad(x, y, 1)) p *= 0.1;
        if (opt.shore && nearWater(x, y, 1)) p *= opt.shore;
        if (r > p) continue;
        const kind = kinds[Math.floor(hash2(x, y, 5) * kinds.length)];
        addDecor(kind, x, y);
      }
    };
    const SOLIDK = { tree: 1, pine: 1, palm: 1, snowpine: 1, swamptree: 1, deadtree: 1, cloudtree: 1, voidcrystal: 1, rock: 1, bigrock: 1, startree: 1, sakuratree: 1, crystal: 1, cactus: 1, lavarock: 1, snowrock: 1, stump: 1, abysscrystal: 1 };
    function addDecor(kind, x, y) {
      const o = { kind, x: x * TS + 4 + (hash2(x, y, 9) - 0.5) * 3, y: (y + 1) * TS, v: Math.floor(hash2(x, y, 13) * 4) };
      if (SOLIDK[kind]) o.fp = [x, y, 1, 1];
      if (kind === 'bigrock') { o.fp = [x, y, 2, 1]; taken.add(y * MW + x + 1); }
      taken.add(y * MW + x);
      place(o);
    }
    scatter(T.GRASS, ['tree', 'flower', 'flower', 'bush', 'tuft', 'tuft', 'tuft', 'flower'], 0.1, { shore: 0.5 });
    scatter(T.FOREST, ['pine', 'pine', 'pine', 'tree', 'bush', 'tuft', 'stump', 'mush'], 0.34);
    scatter(T.SAND, ['palm', 'shell', 'tuft', 'rock', 'starfish'], 0.06, { shore: 0.4 });
    scatter(T.SNOW, ['snowpine', 'snowpine', 'snowrock', 'tuft', 'snowpine'], 0.2);
    scatter(T.ASH, ['lavarock', 'deadtree', 'rock', 'ember', 'lavarock'], 0.17);
    scatter(T.MUD, ['swamptree', 'reed', 'reed', 'mush', 'swamptree', 'deadtree'], 0.17, { shore: 2.2 });
    scatter(T.CLOUD, ['cloudtree', 'puff', 'cloudflower', 'puff'], 0.14);
    scatter(T.VOID, ['voidcrystal', 'voidshard', 'voidcrystal'], 0.16);
    scatter(T.CAVE, ['crystal', 'crystal', 'cavegrass'], 0.18, { shore: 0.5 });
    scatter(T.STAR, ['startree', 'starflower', 'starflower'], 0.15);
    scatter(T.ABYSS, ['abysscrystal', 'bigrock'], 0.1);
    scatter(T.PETAL, ['sakuratree', 'sakuratree', 'petalflower', 'petalflower', 'bush', 'tuft'], 0.2, { shore: 0.6 });
    // alang-alang di tepi air (semua biome tawar)
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const i = idx(x, y); const t = ter[i];
      if (!free(x, y) || t === T.SAND || t === T.SNOW || t === T.CAVE || t === T.CLOUD || t === T.VOID || t === T.ASH || t === T.ABYSS || t === T.STAR || t === T.PETAL) continue;
      if (zon[i] && false) continue;
      if (nearWater(x, y, 1) && hash2(x, y, 41) < 0.22 && !nearRoad(x, y, 2)) addDecor('reed', x, y);
    }
    // teratai di danau/rawa/kolam
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const i = idx(x, y); if (ter[i] !== T.WATER || taken.has(y * MW + x)) continue;
      const z = ZN[zon[i] - 1]; if (z !== 'rawa' && z !== 'kolam' && z !== 'danau' && z !== 'sungai') continue;
      if (dist[i] >= 1 && dist[i] <= 3 && hash2(x, y, 55) < (z === 'rawa' ? 0.12 : 0.045)) { place({ kind: 'lily', x: x * TS + 4, y: y * TS + 6, v: Math.floor(hash2(x, y, 3) * 3), fp: null, water: true }); }
    }
    // bunga kristal di pintu rahasia + semak penutup
    [[108, 15], [109, 15], [110, 15], [111, 15]].forEach(([x, y]) => { if (hash2(x, y, 1) < 0.0) return; });
    [[109, 17], [110, 17], [111, 17]].forEach(([x, y], k) => { if (k !== 1) { place({ kind: 'bush', x: x * TS + 4, y: (y + 1) * TS, v: k, fp: null }); } });
    place({ kind: 'bush', x: 109 * TS + 4, y: 14 * TS + 8, v: 1, fp: null }); place({ kind: 'bush', x: 111 * TS + 4, y: 14 * TS + 8, v: 2, fp: null });
    // bayangan: spot rahasia ada kilau samar
    objs.sort((a, b) => a.y - b.y);
  }

  /* ---------- keterjangkauan (BFS) untuk teleport & uji ---------- */
  function computeReach() {
    reach = new Uint8Array(N);
    const sx = Math.round(spawn.x / TS), sy = Math.round(spawn.y / TS), q = [idx(sx, sy)]; reach[q[0]] = 1;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % MW, y = (i / MW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (inb(nx, ny)) { const j = idx(nx, ny); if (!reach[j] && !sol[j]) { reach[j] = 1; q.push(j); } } }
    }
  }
  /* titik berdiri terdekat dari zona air tertentu (untuk teleport) */
  const spotCache = {};
  function shoreSpot(loc) {
    if (spotCache[loc]) return spotCache[loc];
    const z = ZI[loc] + 1; let best = null, bd = 1e9, sx = 0, sy = 0, n = 0;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (ter[idx(x, y)] === T.WATER && zon[idx(x, y)] === z) { sx += x; sy += y; n++; }
    if (!n) return (spotCache[loc] = { x: spawn.x, y: spawn.y });
    const cx = sx / n, cy = sy / n;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = idx(x, y); if (!reach[i] || ter[i] === T.WATER) continue;
      // berdiri di petak yang bertetangga air zona itu
      let ok = false; for (let dy = -2; dy <= 2 && !ok; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(x + dx, y + dy) && ter[idx(x + dx, y + dy)] === T.WATER && zon[idx(x + dx, y + dy)] === z) { ok = true; break; }
      if (!ok) continue;
      const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x: x * TS + 4, y: y * TS + 4 }; }
    }
    return (spotCache[loc] = best || { x: spawn.x, y: spawn.y });
  }

  /* ---------- kueri ---------- */
  const tileAt = (px, py) => { const x = Math.floor(px / TS), y = Math.floor(py / TS); return inb(x, y) ? idx(x, y) : -1; };
  function zoneAt(px, py) { const i = tileAt(px, py); return i >= 0 && ter[i] === T.WATER ? ZN[zon[i] - 1] : null; }
  function areaAt(px, py) {
    const i = tileAt(px, py); if (i < 0) return AREAS[AI.laut];
    if (ter[i] === T.WATER) { const z = ZN[zon[i] - 1]; return { id: 'air_' + z, name: D.LI[z] ? D.LI[z].name : z, loc: z, water: true }; }
    return AREAS[are[i]] || AREAS[0];
  }
  function blocked(px, py) { const i = tileAt(px, py); return i < 0 || !!sol[i]; }
  function boxBlocked(x, y) { return blocked(x - 3, y - 2) || blocked(x + 3, y - 2) || blocked(x - 3, y + 1) || blocked(x + 3, y + 1); }
  /* gerak dengan geser sepanjang tembok; mengembalikan true bila bergerak */
  function move(e, dx, dy) {
    let moved = false;
    if (dx && !boxBlocked(e.x + dx, e.y)) { e.x += dx; moved = true; }
    if (dy && !boxBlocked(e.x, e.y + dy)) { e.y += dy; moved = true; }
    e.x = Math.max(6, Math.min(MW * TS - 6, e.x)); e.y = Math.max(8, Math.min(MH * TS - 4, e.y));
    return moved;
  }
  /* sinar dari (x,y) ke arah ang sejauh dist: titik air terjauh yang kontigu dari tepi pertama */
  function castTarget(x, y, ang, distPx) {
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const x0 = x + cs * 7, y0 = y + sn * 5;
    let lastWater = null, firstWater = null;
    for (let d = 0; d <= distPx; d += 2) {
      const px = x0 + cs * d, py = y0 + sn * d, z = zoneAt(px, py);
      if (z) { if (!firstWater) firstWater = { x: px, y: py, z, d }; lastWater = { x: px, y: py, z, d }; }
      else if (firstWater) break; // melewati pulau kecil: berhenti
    }
    return { end: { x: x0 + cs * distPx, y: y0 + sn * distPx, z: zoneAt(x0 + cs * distPx, y0 + sn * distPx) }, first: firstWater, last: lastWater };
  }
  function nearestInter(px, py) {
    let best = null, bd = 1e9;
    inter.forEach((o) => { const d = Math.hypot(o.x - px, o.y - py); if (d < o.r && d < bd) { bd = d; best = o; } });
    return best;
  }
  function checkHidden(px, py) {
    for (const h of hidden) if (Math.hypot(px - h.x, py - h.y) < h.r) return h;
    return null;
  }

  return {
    TS, MW, MH, T, ZN, ZI, AREAS, AI,
    build, tileAt, zoneAt, areaAt, move, castTarget, nearestInter, checkHidden, shoreSpot, boxBlocked,
    get ter() { return ter; }, get zon() { return zon; }, get are() { return are; }, get sol() { return sol; }, get dist() { return dist; },
    get objs() { return objs; }, get inter() { return inter; }, get spawn() { return spawn; }, get hidden() { return hidden; }, get reach() { return reach; },
    hash2, vnoise,
  };
})();
