'use strict';
/* ============================================================
   RADELWISH MANIA — DUNIA TERBUKA (peta, zona air, spot tersembunyi,
   tabrakan, gerak). Tiap pulau = pulau 192x128 petak (@8px) yang ditanam di
   dunia 320x224 (cincin laut tempat pulau rahasia, hanya bisa dicapai dengan
   kapal). Semua dibuat deterministik.
   ============================================================ */
PA.World = (function () {
  const D = PA.D;
  const TS = 8, GW = 192, GH = 128; // ukuran satu pulau (ruang pembuat)
  const WW = 320, WH = 224, OX = (WW - GW) >> 1, OY = (WH - GH) >> 1; // dunia = pulau + cincin laut (pulau rahasia ada di cincin ini)
  let MW = GW, MH = GH, N = MW * MH; // ukuran aktif: pembuat pakai GW×GH, setelah ditanam pakai WW×WH
  const setDims = (w, h) => { MW = w; MH = h; N = w * h; };
  /* medan */
  const T = { WATER: 0, GRASS: 1, FOREST: 2, SAND: 3, SNOW: 4, ASH: 5, MUD: 6, CLOUD: 7, VOID: 8, CAVE: 9, STAR: 10, ABYSS: 11, PATH: 12, WOOD: 13, CLIFF: 14, WET: 15, PETAL: 16 };
  const ZN = ['danau', 'kolam', 'sungai', 'rawa', 'teluk', 'karang', 'laut', 'dalam', 'beku', 'magma', 'langit', 'hampa', 'gua', 'bintang', 'palung', 'sakura'];
  const ZI = {}; ZN.forEach((z, i) => (ZI[z] = i));
  /* area daratan (nama di HUD) */
  const AREAS = [
    { id: 'desa', name: 'Desa RaDelWish', loc: 'danau' },
    { id: 'hutan', name: 'Hutan Pinus', loc: 'sungai' },
    { id: 'pantai', name: 'Pantai Timur', loc: 'laut' },
    { id: 'padang', name: 'Padang Barat', loc: 'kolam' },
    { id: 'selatan', name: 'Tanjung Selatan', loc: 'danau' },
    { id: 'laut', name: 'Laut Lepas', loc: 'laut' },
  ];
  /* ---------- PULAU (setiap pulau = 1 peta sendiri, ukuran sama) ---------- */
  const MAPS = [
    { id: 'pemula', name: 'Pulau Pemula', desc: 'Desa RaDelWish, kolam, danau, sungai, laut lepas dan laut dalam.', locs: ['kolam', 'danau', 'sungai', 'laut', 'dalam', 'gua'], sea: 'laut' },
    { id: 'teluk', name: 'Pulau Teluk', desc: 'Pantai pasir putih, laguna dan terumbu karang.', locs: ['teluk', 'karang'], terr: 'SAND', cterr: 'GRASS', zones: ['teluk', 'karang', 'teluk', 'karang', 'teluk'], sea: 'teluk', sea2: 'karang',
      areas: ['Kota Pelabuhan', 'Tebing Utara', 'Pantai Barat', 'Pantai Timur', 'Tanjung Selatan'], lakes: ['Laguna Barat Laut', 'Terumbu Timur Laut', 'Laguna Barat Daya', 'Terumbu Tenggara', 'Teluk Utara'] },
    { id: 'rawa', name: 'Pulau Rawa', desc: 'Rawa berkabut dan hutan bakau. Palung Naga tersembunyi di tenggara.', locs: ['rawa', 'palung'], terr: 'MUD', zones: ['rawa', 'rawa', 'rawa', 'rawa', 'rawa'], sea: 'rawa',
      areas: ['Kampung Rawa', 'Hutan Bakau', 'Paya Barat', 'Paya Timur', 'Muara Kabut'], lakes: ['Rawa Barat Laut', 'Rawa Timur Laut', 'Rawa Barat Daya', 'Rawa Tenggara', 'Rawa Utara'] },
    { id: 'salju', name: 'Pulau Salju', desc: 'Pegunungan es, danau beku. Danau Bintang tersembunyi di barat laut.', locs: ['beku', 'bintang'], terr: 'SNOW', zones: ['beku', 'beku', 'beku', 'beku', 'beku'], sea: 'beku',
      areas: ['Kampung Es', 'Puncak Beku', 'Lembah Salju', 'Hutan Es Timur', 'Padang Salju'], lakes: ['Danau Beku Barat Laut', 'Danau Beku Timur Laut', 'Danau Es Barat Daya', 'Danau Es Tenggara', 'Danau Aurora'] },
    { id: 'api', name: 'Pulau Api', desc: 'Gunung berapi, lahar, dan laguna magma.', locs: ['magma'], terr: 'ASH', zones: ['magma', 'magma', 'magma', 'magma', 'magma'], sea: 'magma',
      areas: ['Desa Vulkan', 'Kawah Utama', 'Lereng Barat', 'Ladang Abu', 'Tanjung Bara'], lakes: ['Laguna Magma Barat', 'Laguna Api Timur', 'Kolam Lava Barat Daya', 'Kawah Cair Tenggara', 'Kawah Utama'] },
    { id: 'awan', name: 'Pulau Awan', desc: 'Kota di atas awan, danau langit.', locs: ['langit'], terr: 'CLOUD', zones: ['langit', 'langit', 'langit', 'langit', 'langit'], sea: 'langit',
      areas: ['Kota Awan', 'Menara Angin', 'Taman Kabut', 'Teras Langit', 'Tepi Awan'], lakes: ['Danau Langit Barat', 'Danau Langit Timur', 'Telaga Awan Barat', 'Telaga Awan Timur', 'Danau Pelangi'] },
    { id: 'hampa', name: 'Pulau Hampa', desc: 'Retakan dunia yang gelap. Ikan ADMIN & Greatest lebih sering.', locs: ['hampa'], terr: 'VOID', zones: ['hampa', 'hampa', 'hampa', 'hampa', 'hampa'], sea: 'hampa',
      areas: ['Pusat Retakan', 'Gerbang Hampa', 'Reruntuhan Barat', 'Lembah Kristal Gelap', 'Jurang Selatan'], lakes: ['Retakan Barat', 'Retakan Timur', 'Rongga Barat Daya', 'Rongga Tenggara', 'Pusaran Utara'] },
    { id: 'sakura', name: 'Pulau Sakura', desc: 'Taman hanami, kelopak jatuh di danau yang tenang.', locs: ['sakura'], terr: 'PETAL', zones: ['sakura', 'sakura', 'sakura', 'sakura', 'sakura'], sea: 'sakura',
      areas: ['Taman Hanami', 'Bukit Sakura', 'Jalan Kelopak', 'Kuil Sakura', 'Tepi Danau'], lakes: ['Danau Sakura Barat', 'Danau Hanami Timur', 'Telaga Kelopak', 'Telaga Bunga', 'Danau Sakura Utara'] },
  ];
  const MI = {}, LOCMAP = {};
  MAPS.forEach((m) => { MI[m.id] = m; m.locs.forEach((l) => (LOCMAP[l] = m.id)); });
  MAPS.slice(1).forEach((m) => {
    ['c', 'n', 'w', 'e', 's'].forEach((k, i) => AREAS.push({ id: m.id + '_' + k, name: m.areas[i], loc: m.locs[0] }));
    AREAS.push({ id: m.id + '_sea', name: 'Perairan ' + m.name.replace('Pulau ', ''), loc: m.locs[0] });
  });
  /* pulau rahasia di tengah laut: daratannya punya nama area sendiri (tersembunyi di peta sampai ditemukan) */
  (D.ISLES || []).forEach((it) => AREAS.push({ id: 'isle_' + it.id, name: it.name, loc: it.zone, hidden: true, isle: true, fid: it.id }));
  const AI = {}; AREAS.forEach((a, i) => (AI[a.id] = i));
  let curMap = 'pemula'; const store = {};

  let ter, zon, are, sol, dist, objs, inter, spawn, hidden, reach, wnm, wn, taken, harbor, isles;
  const hash2 = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = (t) => t * t * (3 - 2 * t);
  function vnoise(x, y, sc, seed) {
    x /= sc; y /= sc; const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
    const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  const idx = (x, y) => y * MW + x;
  const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
  const compass = (x, y) => { const dx = x - MW / 2, dy = y - MH / 2, a = Math.atan2(dy, dx) / Math.PI * 4; const k = ((Math.round(a) % 8) + 8) % 8; return ['Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut', 'Utara', 'Timur Laut'][k]; };

  /* ---------- pembuatan peta ---------- */
  function load(id) {
    if (!MI[id]) id = 'pemula';
    curMap = id;
    setDims(WW, WH);
    if (!store[id]) build(id);
    const c = store[id];
    ter = c.ter; zon = c.zon; are = c.are; sol = c.sol; dist = c.dist; objs = c.objs; inter = c.inter; spawn = c.spawn; hidden = c.hidden; reach = c.reach; wnm = c.wnm; wn = c.wn; harbor = c.harbor; isles = c.isles;
    return id;
  }
  /* pulau dibuat di ruang 192×128 (generator tiap pulau), lalu ditanam di tengah dunia 320×224: cincin laut + pelabuhan + pulau rahasia */
  function build(id) {
    setDims(GW, GH);
    try { buildIsland(id); } finally { setDims(WW, WH); }
  }
  function buildIsland(id) {
    ter = new Uint8Array(N); zon = new Uint8Array(N); are = new Uint8Array(N).fill(AI[id === 'pemula' ? 'laut' : id + '_sea']); sol = new Uint8Array(N); dist = new Uint8Array(N);
    wnm = new Uint8Array(N); wn = []; taken = new Set();
    objs = []; inter = []; hidden = [];
    const rnd = PA.rng('radelwish-world-' + id);
    const wob = (x, y, k) => (vnoise(x, y, 5, 11) - 0.5) * k + (vnoise(x, y, 2.2, 12) - 0.5) * k * 0.5;
    const ctx = { wob };

    const blob = (cx, cy, rx, ry, terr, area, k, only) => {
      for (let y = Math.max(0, Math.floor(cy - ry - 3)); y <= Math.min(MH - 1, Math.ceil(cy + ry + 3)); y++)
        for (let x = Math.max(0, Math.floor(cx - rx - 3)); x <= Math.min(MW - 1, Math.ceil(cx + rx + 3)); x++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + wob(x, y, k == null ? 0.5 : k);
          if (d < 1) { const i = idx(x, y); if (only && !only.includes(ter[i])) continue; ter[i] = terr; if (area != null) are[i] = area; }
        }
    };
    const nameOf = (name, sec) => { if (!name) return 0; wn.push({ name, sec: !!sec }); return Math.min(255, wn.length); };
    const lake = (cx, cy, rx, ry, zone, k, name, sec) => {
      const nm = nameOf(name, sec);
      for (let y = Math.max(0, Math.floor(cy - ry - 3)); y <= Math.min(MH - 1, Math.ceil(cy + ry + 3)); y++)
        for (let x = Math.max(0, Math.floor(cx - rx - 3)); x <= Math.min(MW - 1, Math.ceil(cx + rx + 3)); x++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + wob(x, y, k == null ? 0.35 : k);
          if (d < 1) { const i = idx(x, y); ter[i] = T.WATER; zon[i] = ZI[zone] + 1; wnm[i] = nm; }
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
    const road = (pts, w, wood) => brushLine(pts, w / 2, (x, y) => { const i = idx(x, y); if (ter[i] === T.CLIFF) return; if (ter[i] === T.WATER) { ter[i] = T.WOOD; } else if (ter[i] !== T.WOOD) ter[i] = wood ? T.WOOD : T.PATH; });
    const pier = (pts, rad) => brushLine(pts, rad, (x, y) => { const i = idx(x, y); if (ter[i] === T.WATER) ter[i] = T.WOOD; });
    /* jalan dari (x0,y0) ke arah (x1,y1): berhenti di tepi air lalu dermaga kayu sepanjang len petak */
    const pathTo = (x0, y0, x1, y1, w, len) => {
      const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; let hit = -1;
      for (let d = 0; d < L; d += 0.5) {
        const x = Math.round(x0 + ux * d), y = Math.round(y0 + uy * d); if (!inb(x, y)) break;
        if (ter[idx(x, y)] === T.WATER) { hit = d; break; }
      }
      const end = hit < 0 ? L : hit;
      road([[x0, y0], [x0 + ux * end, y0 + uy * end]], w);
      if (hit >= 0) pier([[x0 + ux * (hit - 1), y0 + uy * (hit - 1)], [x0 + ux * (hit + len), y0 + uy * (hit + len)]], 1.3);
    };
    ctx.blob = blob; ctx.lake = lake; ctx.road = road; ctx.pier = pier; ctx.pathTo = pathTo; ctx.brushLine = brushLine;

    let ringFn = null;
    const zoneOfSea = (fn) => { ringFn = fn; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); if (ter[i] === T.WATER && !zon[i]) zon[i] = ZI[fn(x, y)] + 1; } };
    if (id === 'pemula') buildPemula(ctx, zoneOfSea); else buildTemplate(ctx, MI[id], zoneOfSea);
    const hb = planHarbor(id, ctx);
    computeDist(); /* jarak ke daratan (bayangan kedalaman air) */
    placeAll(rnd, id, hb);
    toWorld(id, hb, ringFn);
  }

  /* ---------- PELABUHAN, PULAU RAHASIA & CINCIN LAUT ---------- */
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const wobM = (x, y, k) => (vnoise(x, y, 5, 11) - 0.5) * k + (vnoise(x, y, 2.2, 12) - 0.5) * k * 0.5;
  function brushM(pts, rad, fn) {
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
      for (let s = 0; s <= n; s++) {
        const t = s / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        for (let yy = Math.floor(y - rad); yy <= Math.ceil(y + rad); yy++) for (let xx = Math.floor(x - rad); xx <= Math.ceil(x + rad); xx++) if (inb(xx, yy) && (xx - x) ** 2 + (yy - y) ** 2 <= rad * rad) fn(xx, yy);
      }
    }
  }
  const woodM = (pts, rad, area) => brushM(pts, rad, (x, y) => { const i = idx(x, y); if (ter[i] === T.WATER) { ter[i] = T.WOOD; if (area != null) are[i] = area; } });
  function computeDist() {
    dist = new Uint8Array(N); dist.fill(255);
    const q = [];
    for (let i = 0; i < N; i++) if (ter[i] !== T.WATER) { dist[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % MW, y = (i / MW) | 0, d = dist[i];
      if (d >= 9) continue;
      for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (inb(nx, ny)) { const j = idx(nx, ny); if (dist[j] === 255) { dist[j] = d + 1; q.push(j); } } }
    }
  }
  /* titik tambat kapal: air terbuka di samping dermaga (jarak menyamping & posisi sepanjang dermaga dicoba bergantian) */
  function berth(sx, sy, dx, dy, L) {
    const qx = -dy, qy = dx, lats = dx ? [4, 5, 6] : [7, 8, 9];
    for (const lat of lats) for (const sd of [1, -1]) for (const k of [L - 3, L - 5, L - 1, L - 7]) {
      const ax = sx + dx * k + qx * lat * sd, ay = sy + dy * k + qy * lat * sd;
      let ok = true;
      for (let yy = -1; yy <= 1 && ok; yy++) for (let xx = -4; xx <= 4; xx++) { const tx = ax + xx, ty = ay + yy; if (!inb(tx, ty) || ter[idx(tx, ty)] !== T.WATER) { ok = false; break; } }
      if (ok) return { x: ax * TS + 4, y: ay * TS + 6 };
    }
    return null;
  }
  /* pelabuhan: jalan dari plaza ke pantai laut lepas terdekat + dermaga kayu menjorok ke laut (ruang pulau, sebelum ditanam ke dunia) */
  function planHarbor(id, C) {
    const pl = PLAZA[id] || [96, 64], px = pl[0], py = pl[1];
    const outer = new Uint8Array(N), q = [];
    const seed = (x, y) => { const i = idx(x, y); if (!outer[i] && ter[i] === T.WATER) { outer[i] = 1; q.push(i); } };
    for (let x = 0; x < MW; x++) { seed(x, 0); seed(x, MH - 1); }
    for (let y = 0; y < MH; y++) { seed(0, y); seed(MW - 1, y); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const j = idx(nx, ny); if (!outer[j] && ter[j] === T.WATER) { outer[j] = 1; q.push(j); } } }
    /* bangunan plaza: jangan ditembus jalan pelabuhan */
    const KO = id === 'pemula'
      ? [[79, 48, 10, 8], [101, 45, 11, 10], [81, 62, 8, 6], [103, 62, 7, 6], [92, 52, 4, 3], [97, 52, 4, 3], [89, 66, 4, 3], [94, 49, 4, 4], [93, 58, 1, 1], [99, 58, 1, 1], [93, 64, 1, 1], [99, 64, 1, 1]]
      : [[px - 17, py - 9, 10, 8], [px + 10, py - 9, 8, 7], [px - 4, py - 10, 4, 3], [px + 1, py - 10, 4, 3], [px - 7, py + 4, 4, 3], [px + 4, py + 2, 3, 3], [px - 3, py - 6, 1, 1], [px + 3, py - 6, 1, 1], [px - 3, py, 1, 1], [px + 3, py, 1, 1]];
    const ko = new Uint8Array(N);
    KO.forEach(([x, y, w, h]) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (inb(xx, yy)) ko[idx(xx, yy)] = 1; });
    const pass = (x, y) => inb(x, y) && ter[idx(x, y)] !== T.WATER && ter[idx(x, y)] !== T.CLIFF && !ko[idx(x, y)];
    const wd = new Int16Array(N).fill(-1), par = new Int32Array(N).fill(-1), st = idx(px, py);
    wd[st] = 0; const bq = [st];
    for (let h = 0; h < bq.length; h++) {
      const i = bq[h], x = i % MW, y = (i / MW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy; if (!pass(nx, ny)) continue;
        if (dx && dy && (!pass(x + dx, y) || !pass(x, y + dy))) continue;
        const j = idx(nx, ny); if (wd[j] >= 0) continue; wd[j] = wd[i] + 1; par[j] = i; bq.push(j);
      }
    }
    let best = null, bs = 1e9;
    const scan = (run, lat) => {
      for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) {
        const i = idx(x, y); if (wd[i] < 0 || ter[i] === T.WOOD) continue;
        for (const [dx, dy] of D4) {
          let ok = true;
          for (let k = 1; k <= run && ok; k++) for (let s = -lat; s <= lat; s++) { const nx = x + dx * k + dy * s, ny = y + dy * k + dx * s; if (!inb(nx, ny) || !outer[idx(nx, ny)]) { ok = false; break; } }
          if (!ok) continue;
          const sc = wd[i] + (dy ? 14 : 0); if (sc < bs) { bs = sc; best = { sx: x, sy: y, dx, dy }; }
        }
      }
    };
    scan(11, 3); if (!best) scan(9, 2); if (!best) scan(7, 1);
    if (!best) return null;
    /* jalan lurus dari plaza ke pantai (jalur terpendek disederhanakan jadi garis lurus yang tetap di daratan) */
    const pts = []; for (let c = idx(best.sx, best.sy); c >= 0; c = par[c]) pts.push([c % MW, (c / MW) | 0]); pts.reverse();
    const los = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2)); for (let s = 0; s <= n; s++) { const t = s / n; if (!pass(Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t))) return false; } return true; };
    const way = [pts[0]]; for (let a = 0; a < pts.length - 1;) { let b = pts.length - 1; while (b > a + 1 && !los(pts[a], pts[b])) b--; way.push(pts[b]); a = b; }
    C.brushLine(way, 1.5, (x, y) => { const i = idx(x, y); if (ko[i]) return; const t = ter[i]; if (t !== T.WATER && t !== T.CLIFF && t !== T.WOOD) ter[i] = T.PATH; });
    const { sx, sy, dx, dy } = best, L = 10;
    C.pier([[sx + dx, sy + dy], [sx + dx * L, sy + dy * L]], 1.4);
    C.pier([[sx + dx * (L - 1), sy + dy * (L - 1)], [sx + dx * L, sy + dy * L]], 2.2);
    ter[idx(sx, sy)] = T.PATH;
    return { sx, sy, dx, dy, L, ex: sx + dx * L, ey: sy + dy * L };
  }

  /* ---------- pulau rahasia di cincin laut (ruang dunia) ---------- */
  const AT = { W: [30, 112], E: [290, 112], N: [160, 22], S: [160, 202], NW: [38, 26], NE: [282, 26], SW: [38, 198], SE: [282, 198] };
  function buildIslet(it) {
    const [cx, cy] = AT[it.at] || AT.W, terr = T[it.terr], rimT = it.rim ? T[it.rim] : 0, area = AI['isle_' + it.id], real = !!D.LI[it.id];
    const rx = 12.5, ry = 8.5, L = 7;
    const vx = WW / 2 - cx, vy = WH / 2 - cy, side = Math.abs(vx) * 0.62 > Math.abs(vy) ? (vx > 0 ? 'E' : 'W') : (vy > 0 ? 'S' : 'N');
    const dv = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] }[side], pv = [-dv[1], dv[0]];
    const mask = new Uint8Array(N), rimM = new Uint8Array(N);
    for (let y = Math.floor(cy - ry - 4); y <= Math.ceil(cy + ry + 4); y++) for (let x = Math.floor(cx - rx - 4); x <= Math.ceil(cx + rx + 4); x++) {
      if (!inb(x, y)) continue;
      const ux = (x - cx) / rx, uy = (y - cy) / ry; let d = ux * ux + uy * uy;
      if (it.lobes) { const R = 1 + (it.amp || 0.12) * Math.sin(it.lobes * Math.atan2(uy, ux)); d /= R * R; }
      d += wobM(x, y, 0.3);
      if (d < 1) { const i = idx(x, y); mask[i] = 1; ter[i] = terr; zon[i] = 0; wnm[i] = 0; are[i] = area; if (rimT && d > 0.58) rimM[i] = 1; }
    }
    /* danau rahasia (bentuk khas tiap pulau) */
    wn.push({ name: it.name, sec: !real, isle: it.id }); const nm = Math.min(255, wn.length), zi = ZI[it.zone] + 1;
    const lk = (dx, dy, lrx, lry) => { for (let y = Math.floor(cy + dy - lry - 3); y <= Math.ceil(cy + dy + lry + 3); y++) for (let x = Math.floor(cx + dx - lrx - 3); x <= Math.ceil(cx + dx + lrx + 3); x++) { if (!inb(x, y)) continue; const d = ((x - cx - dx) / lrx) ** 2 + ((y - cy - dy) / lry) ** 2 + wobM(x, y, 0.2); if (d < 1) { const i = idx(x, y); ter[i] = T.WATER; zon[i] = zi; wnm[i] = nm; rimM[i] = 0; } } };
    const land = (dx, dy, lrx, lry) => { for (let y = Math.floor(cy + dy - lry - 2); y <= Math.ceil(cy + dy + lry + 2); y++) for (let x = Math.floor(cx + dx - lrx - 2); x <= Math.ceil(cx + dx + lrx + 2); x++) { if (!inb(x, y)) continue; const d = ((x - cx - dx) / lrx) ** 2 + ((y - cy - dy) / lry) ** 2 + wobM(x, y, 0.25), i = idx(x, y); if (d < 1 && ter[i] === T.WATER) { ter[i] = terr; zon[i] = 0; wnm[i] = 0; } } };
    const sh = it.shape || 'oval', a = sh === 'oval' ? 4.8 : 5.6, b = sh === 'oval' ? 3.3 : 3.9;
    if (sh === 'crescent') { lk(0, 0, a * 1.2, b * 1.25); land(a * 0.55, -b * 0.5, a * 0.78, b * 0.85); }
    else if (sh === 'dumbbell') { lk(-a * 0.95, 0, a * 0.68, b * 0.95); lk(a * 0.95, 0, a * 0.68, b * 0.95); lk(0, 0, a * 0.55, b * 0.5); }
    else if (sh === 'cross') { lk(0, 0, a * 1.25, b * 0.6); lk(0, 0, a * 0.55, b * 1.25); }
    else if (sh === 'ring') { lk(0, 0, a * 1.3, b * 1.3); land(0, 0, a * 0.45, b * 0.5); }
    else if (sh === 'tri') { for (let k = 0; k < 3; k++) { const an = Math.PI / 2 + k * 2.0944; lk(Math.cos(an) * a * 0.65, Math.sin(an) * b * 0.65, a * 0.55, b * 0.55); } lk(0, 0, a * 0.4, b * 0.4); }
    else if (sh === 'flower') { for (let k = 0; k < 5; k++) { const an = -Math.PI / 2 + k * 1.2566; lk(Math.cos(an) * a * 0.72, Math.sin(an) * b * 0.7, a * 0.5, b * 0.5); } lk(0, 0, a * 0.5, b * 0.5); }
    else lk(0, 0, a, b);
    if (rimT) for (let i = 0; i < N; i++) if (rimM[i] && ter[i] === terr) ter[i] = rimT;
    /* dermaga: dari pantai terluar searah pulau induk */
    const px0 = Math.round(cx), py0 = Math.round(cy); let k = 0;
    while (k < 40 && inb(px0 + dv[0] * (k + 1), py0 + dv[1] * (k + 1)) && mask[idx(px0 + dv[0] * (k + 1), py0 + dv[1] * (k + 1))]) k++;
    const sx = px0 + dv[0] * k, sy = py0 + dv[1] * k, ex = sx + dv[0] * L, ey = sy + dv[1] * L;
    woodM([[sx + dv[0], sy + dv[1]], [ex, ey]], 1.4, area); woodM([[sx + dv[0] * (L - 1), sy + dv[1] * (L - 1)], [ex, ey]], 2.2, area);
    for (let kk = -7; kk <= 1; kk++) for (let s = -2; s <= 2; s++) taken.add(idx(sx + dv[0] * kk + pv[0] * s, sy + dv[1] * kk + pv[1] * s));
    /* hiasan pulau */
    for (let y = Math.floor(cy - ry - 3); y <= Math.ceil(cy + ry + 3); y++) for (let x = Math.floor(cx - rx - 3); x <= Math.ceil(cx + rx + 3); x++) {
      if (!inb(x, y)) continue; const i = idx(x, y); if (!mask[i] || taken.has(i)) continue;
      const t = ter[i], c = SC[t]; if (!c || t === T.PATH || t === T.WOOD) continue;
      let p = c[1] * 1.25 * (0.35 + vnoise(x, y, 6, 31) * 1.3);
      if (c[2] && c[2].shore) { let nw = false; for (let yy = -1; yy <= 1 && !nw; yy++) for (let xx = -1; xx <= 1; xx++) if (inb(x + xx, y + yy) && ter[idx(x + xx, y + yy)] === T.WATER) { nw = true; break; } if (nw) p *= c[2].shore; }
      if (hash2(x, y, 77) > p) continue;
      addDecor(c[0][Math.floor(hash2(x, y, 5) * c[0].length)], x, y);
    }
    /* perlengkapan dermaga: lampu, papan, kapal tertambat, pintu pulang */
    const T8 = (tx, ty, ox, oy) => ({ x: tx * TS + (ox == null ? 4 : ox), y: ty * TS + (oy == null ? 6 : oy) });
    [-2, 2].forEach((s) => { const tx = sx + dv[0] * (L - 1) + pv[0] * s, ty = sy + dv[1] * (L - 1) + pv[1] * s, p = T8(tx, ty, 4, 7); place({ kind: 'lamp', x: p.x, y: p.y, fp: null, onWood: true }); });
    { const p = T8(sx + dv[0] * 2 + pv[0] * 2, sy + dv[1] * 2 + pv[1] * 2, 4, 8); place({ kind: 'sign', x: p.x, y: p.y, label: 'Dermaga Pulang', fp: null }); }
    { const bt = berth(sx, sy, dv[0], dv[1], L); if (bt) place({ kind: 'moored', x: bt.x, y: bt.y, water: true, fp: null }); }
    const ip = T8(ex - dv[0] * 2, ey - dv[1] * 2, 4, 6);
    inter.push({ id: 'pulang', label: 'Dermaga Pulang', x: ip.x, y: ip.y, r: 26, act: 'pulang', kind: 'dock' });
    hidden.push({ id: it.id, x: cx * TS, y: cy * TS, r: (rx + L + 3) * TS, msg: it.msg, name: it.name, sec: !real });
    return { id: it.id, name: it.name, cx, cy, rx, ry, side, sx, sy, ex, ey, arrive: { x: (sx + dv[0] * 3) * TS + 4, y: (sy + dv[1] * 3) * TS + 5 }, face: dv[1] > 0 ? 1 : dv[1] < 0 ? 0 : dv[0] > 0 ? 2 : 3, area };
  }
  /* pelampung & karang di laut lepas supaya cincin laut tidak kosong */
  function ringDecor() {
    for (let gy = 8; gy < WH - 8; gy += 16) for (let gx = 8; gx < WW - 8; gx += 16) {
      const x = gx + Math.floor((hash2(gx, gy, 71) - 0.5) * 12), y = gy + Math.floor((hash2(gx, gy, 72) - 0.5) * 12);
      if (!inb(x, y)) continue; const i = idx(x, y);
      if (ter[i] !== T.WATER || dist[i] < 6) continue;
      const r = hash2(x, y, 73);
      if (r < 0.3) place({ kind: 'buoy', x: x * TS + 4, y: y * TS + 6, v: Math.floor(hash2(x, y, 74) * 3), fp: null, water: true });
      else if (r < 0.42) place({ kind: r < 0.37 ? 'rock' : 'bigrock', x: x * TS + 4, y: (y + 1) * TS, v: Math.floor(hash2(x, y, 75) * 4), fp: null });
    }
  }
  /* tanam pulau (ruang pembuat 192x128) ke dunia 320x224, tambah pulau rahasia + laut luas, lalu hitung ulang jarak/tabrakan/jangkauan */
  function toWorld(id, hb, ringFn) {
    const gter = ter, gzon = zon, gare = are, gwnm = wnm;
    setDims(WW, WH);
    ter = new Uint8Array(N); zon = new Uint8Array(N); are = new Uint8Array(N).fill(AI[id === 'pemula' ? 'laut' : id + '_sea']); wnm = new Uint8Array(N); sol = new Uint8Array(N);
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) zon[y * WW + x] = ZI[ringFn(x - OX, y - OY)] + 1;
    for (let y = 0; y < GH; y++) { const gi = y * GW, wi = (y + OY) * WW + OX; for (let x = 0; x < GW; x++) { ter[wi + x] = gter[gi + x]; zon[wi + x] = gzon[gi + x]; are[wi + x] = gare[gi + x]; wnm[wi + x] = gwnm[gi + x]; } }
    const dx0 = OX * TS, dy0 = OY * TS;
    objs.forEach((o) => { o.x += dx0; o.y += dy0; if (o.fp) o.fp = [o.fp[0] + OX, o.fp[1] + OY, o.fp[2], o.fp[3]]; });
    inter.forEach((o) => { o.x += dx0; o.y += dy0; });
    taken = new Set(); hidden = [];
    const fdir = (dx, dy) => (dy > 0 ? 0 : dy < 0 ? 1 : dx < 0 ? 2 : 3); /* arah hadap: 0 bawah, 1 atas, 2 kiri, 3 kanan */
    harbor = hb ? { sx: hb.sx + OX, sy: hb.sy + OY, dx: hb.dx, dy: hb.dy, ex: hb.ex + OX, ey: hb.ey + OY, x: (hb.sx + hb.dx * 5 + OX) * TS + 4, y: (hb.sy + hb.dy * 5 + OY) * TS + 5, stand: { x: (hb.sx + hb.dx * 6 + OX) * TS + 4, y: (hb.sy + hb.dy * 6 + OY) * TS + 5 }, face: fdir(hb.dx, hb.dy) } : null;
    isles = [];
    (D.ISLES || []).filter((it) => it.map === id).forEach((it) => isles.push(buildIslet(it)));
    computeDist();
    ringDecor();
    objs.sort((a, b) => a.y - b.y);
    for (let i = 0; i < N; i++) if (ter[i] === T.WATER || ter[i] === T.CLIFF) sol[i] = 1;
    objs.forEach((o) => { if (o.fp) for (let dy = 0; dy < o.fp[3]; dy++) for (let dx = 0; dx < o.fp[2]; dx++) { const x = o.fp[0] + dx, y = o.fp[1] + dy; if (inb(x, y)) sol[idx(x, y)] = 1; } });
    const SPW = PLAZA[id] || [96, 64]; spawn = { x: (SPW[0] + OX) * TS + 4, y: (SPW[1] + OY - 1) * TS };
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = Math.round(spawn.x / TS) + dx, y = Math.round(spawn.y / TS) + dy; if (inb(x, y)) sol[idx(x, y)] = 0; }
    computeReach();
    store[id] = { ter, zon, are, sol, dist, objs, inter, spawn, hidden, reach, wnm, wn, harbor, isles };
  }

  /* ---------- PULAU PEMULA ---------- */
  function buildPemula(C, seaZones) {
    const { blob, lake, road, pier, brushLine } = C;
    blob(96, 66, 31, 24, T.GRASS, AI.desa, 0.4);
    blob(96, 34, 41, 18, T.FOREST, AI.hutan, 0.6);
    blob(150, 72, 22, 16, T.SAND, AI.pantai, 0.5);
    blob(46, 68, 22, 18, T.GRASS, AI.padang, 0.5);
    blob(96, 96, 30, 11, T.GRASS, AI.selatan, 0.5);
    blob(96, 66, 22, 16, T.GRASS, AI.desa, 0.25);
    /* air tawar rapi (tanpa genangan kecil di tengah desa): 1 danau utama + 2 danau samping + 1 kolam rahasia tersembunyi di ujung hutan */
    lake(96, 81, 16, 7.5, 'danau', 0.28, 'Danau Tenang');
    lake(44, 79, 8.5, 4.8, 'danau', 0.28, 'Danau Barat');
    lake(152, 82, 8.0, 4.5, 'danau', 0.28, 'Danau Pasir');
    /* Zona eksklusif / kolam tersembunyi jauh di pojok utara-barat hutan (bukan di tengah desa) */
    blob(34, 24, 11, 8, T.FOREST, AI.hutan, 0.45);
    lake(34, 24, 5.2, 3.6, 'kolam', 0.2, 'Kolam Rahasia');
    hidden.push({ id: 'pemula_kolam_rahasia', x: 34 * TS, y: 24 * TS, r: 10 * TS, msg: 'Kamu menemukan ZONA RAHASIA: Kolam Tersembunyi!', name: 'Kolam Rahasia', sec: true });
    brushLine([[136, 20], [126, 26], [116, 32], [106, 38], [98, 43], [90, 49], [84, 54]], 2.1, (x, y) => { const i = idx(x, y); ter[i] = T.WATER; zon[i] = ZI.sungai + 1; wnm[i] = 0; });
    const rv = (wn.push({ name: 'Sungai Hutan', sec: false }), wn.length);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); if (ter[i] === T.WATER && zon[i] === ZI.sungai + 1) wnm[i] = rv; }
    seaZones((x, y) => (((x - 96) / 86) ** 2 + ((y - 64) / 60) ** 2 > 1 ? 'dalam' : 'laut'));
    /* jalan & jembatan */
    brushLine([[96, 60]], 7, (x, y) => { const i = idx(x, y); if (ter[i] !== T.WATER) ter[i] = T.PATH; });
    road([[96, 60], [96, 46], [96, 30]], 3);
    road([[96, 30], [80, 24]], 3);
    road([[96, 36], [74, 38]], 2);
    road([[96, 30], [118, 32], [134, 31]], 3);
    road([[96, 60], [120, 62], [150, 64]], 3);
    road([[150, 64], [150, 70], [168, 71]], 3);
    road([[150, 72], [150, 80]], 2);
    road([[96, 60], [66, 62], [46, 64]], 3);
    road([[46, 64], [46, 74]], 2);
    road([[46, 64], [30, 68]], 3);
    road([[96, 60], [110, 76], [110, 90], [100, 98], [96, 104]], 3);
    road([[96, 62], [96, 70]], 3);
    road([[98, 70], [120, 71]], 2);
    pier([[96, 70], [96, 80]], 1.7);
    pier([[88, 74], [88, 79]], 1);
    pier([[168, 71], [189, 71]], 1.7); pier([[184, 66], [184, 76]], 1.2);
    pier([[96, 106], [96, 119]], 1.4);
    pier([[28, 68], [9, 68]], 1.4);
    pier([[80, 18], [80, 7]], 1.4);
pier([[46, 75], [46, 81]], 1); pier([[150, 78], [150, 85]], 1);
    pier([[110, 92], [110, 96]], 1);
  }

  /* ---------- PULAU LAIN: tiap pulau punya bentuk & tata letak sendiri ---------- */
  const PLAZA = { teluk: [96, 36], rawa: [96, 64], salju: [96, 65], api: [96, 90], awan: [96, 64], hampa: [62, 64], sakura: [96, 34] };
  const LPFX = { teluk: ['Laguna', 'Terumbu'], rawa: ['Rawa'], salju: ['Danau Beku', 'Danau Es'], api: ['Laguna Magma', 'Kolam Lava'], awan: ['Telaga Awan', 'Danau Langit'], hampa: ['Rongga', 'Retakan'], sakura: ['Danau Sakura', 'Telaga Kelopak'] };
  function buildTemplate(C, M, seaZones) {
    const { blob, lake, brushLine, pathTo } = C;
    const terr = T[M.terr], cterr = T[M.cterr || M.terr], A = (k) => AI[M.id + '_' + k], pl = PLAZA[M.id], px = pl[0], py = pl[1];
    const ar = (x, y) => { const dx = x - px, dy = y - py; if (Math.hypot(dx, dy) < 18) return A('c'); return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? A('e') : A('w')) : (dy > 0 ? A('s') : A('n')); };
    const B = (x, y, rx, ry, t, k) => blob(x, y, rx, ry, t == null ? terr : t, ar(x, y), k == null ? 0.55 : k);
    let li = 0; const LK = (x, y, rx, ry, zone, name) => { const pf = LPFX[M.id]; lake(x, y, rx, ry, zone, 0.3, name || (pf[li % pf.length] + ' ' + (Math.hypot(x - 96, y - 64) < 12 ? 'Tengah' : compass(x, y)))); li++; };
    const bridge = (a, b2, w) => brushLine([a, b2], (w || 2.4) / 2, (x, y) => { const i = idx(x, y), t = ter[i]; if (t === T.WATER) ter[i] = T.WOOD; else if (t !== T.WOOD && t !== T.CLIFF) ter[i] = T.PATH; });
    const spots = []; // titik jalan dari plaza
    let sea = () => M.sea;
    if (M.id === 'teluk') { /* teluk berbentuk bulan sabit membuka ke selatan, dengan karang di mulut teluk */
      for (let k = 0; k <= 16; k++) { const a = (-0.12 + k / 16 * 1.24) * Math.PI, x = 96 + 50 * Math.cos(a + Math.PI), y = 70 - 38 * Math.sin(a); B(x, y, 13, 10, k % 3 === 1 ? cterr : terr, 0.5); }
      B(96, 34, 24, 12, cterr, 0.5); B(58, 102, 11, 7); B(134, 102, 12, 7); B(96, 112, 9, 5);
      LK(58, 52, 7, 4, 'teluk'); LK(134, 52, 7, 4, 'karang'); LK(96, 22, 8, 3.4, 'teluk'); LK(58, 102, 5, 3, 'karang'); LK(134, 102, 5, 3, 'teluk');
      sea = (x, y) => (((x - 96) / 66) ** 2 + ((y - 64) / 48) ** 2 < 1 ? M.sea : M.sea2);
      bridge([px, py + 4], [78, 74]); bridge([78, 74], [58, 100], 2); bridge([px, py + 4], [114, 74]); bridge([114, 74], [134, 100], 2); bridge([60, 96], [96, 110], 2);
      spots.push([58, 52], [134, 52], [96, 22]);
    } else if (M.id === 'rawa') { /* gugusan pulau lumpur kecil dengan jembatan kayu */
      const IS = [[96, 64, 17, 13], [58, 46, 15, 11], [134, 48, 16, 11], [52, 88, 14, 10], [138, 90, 15, 10], [96, 26, 14, 9], [96, 104, 15, 9], [22, 66, 10, 8], [172, 70, 9, 7], [20, 100, 8, 6]];
      IS.forEach((q) => B(q[0], q[1], q[2], q[3], q[0] === 96 && q[1] === 64 ? cterr : terr, 0.8));
      LK(58, 46, 6, 3.4, 'rawa'); LK(134, 48, 7, 3.6, 'rawa'); LK(52, 88, 5, 3, 'rawa'); LK(138, 90, 6, 3.4, 'rawa'); LK(96, 104, 6, 3, 'rawa'); LK(96, 26, 5, 2.6, 'rawa');
      [[58, 46], [134, 48], [52, 88], [138, 90], [96, 26], [96, 104]].forEach((q) => bridge([px, py], q));
      bridge([52, 88], [20, 100], 2); bridge([58, 46], [22, 66], 2); bridge([134, 48], [172, 70], 2);
      spots.push([58, 46]);
    } else if (M.id === 'salju') { /* punggung pegunungan memanjang diagonal */
      for (let k = 0; k <= 12; k++) { const t = k / 12; B(36 + 120 * t, 104 - 76 * t, 17 + 3 * Math.sin(k * 1.7), 13 + 2 * Math.cos(k * 1.3), terr, 0.7); }
      B(112, 80, 14, 10); B(70, 52, 14, 9, terr, 0.7); B(96, 65, 20, 15, cterr, 0.45);
      LK(54, 92, 7, 4.5, 'beku'); LK(78, 78, 7, 4, 'beku'); LK(118, 50, 8, 5, 'beku'); LK(140, 36, 6, 3.6, 'beku', 'Danau Aurora'); LK(112, 82, 7, 4, 'beku');
      pathTo(px, py, 54, 92, 3, 4); pathTo(px, py, 118, 50, 3, 4); pathTo(px, py, 112, 82, 3, 4);
      spots.push([54, 92]);
    } else if (M.id === 'api') { /* gunung berapi bulat dengan kaldera di tengah */
      B(96, 62, 46, 40, terr, 0.6); B(96, 64, 30, 26, terr, 0.4);
      LK(96, 54, 13, 8, 'magma', 'Kawah Utama'); LK(54, 66, 7, 4, 'magma'); LK(140, 68, 8, 4.4, 'magma'); LK(64, 30, 6, 3.4, 'magma'); LK(134, 30, 6, 3.4, 'magma');
      [[64, 76], [66, 50], [96, 38], [128, 50], [128, 78]].forEach((q, k, arr) => { const n = arr[(k + 1) % arr.length]; });
      road2(C, [[96, 90], [70, 86], [54, 72]], 3); road2(C, [[96, 90], [124, 86], [140, 74]], 3); road2(C, [[54, 72], [48, 52], [64, 34]], 3); road2(C, [[140, 74], [146, 52], [134, 34]], 3); road2(C, [[96, 90], [96, 100]], 3);
      pathTo(px, py, 96, 54, 3, 5); pathTo(px, py, 0, 90, 3, 10); pathTo(px, py, 192, 90, 3, 10);
    } else if (M.id === 'awan') { /* pulau-pulau awan simetris, dihubungkan jembatan awan */
      const IS = [[96, 64, 20, 14], [48, 40, 16, 11], [144, 40, 16, 11], [48, 90, 16, 11], [144, 90, 16, 11], [96, 20, 12, 8], [96, 108, 12, 8]];
      IS.forEach((q) => B(q[0], q[1], q[2], q[3], terr, 0.35));
      LK(48, 40, 7, 4, 'langit'); LK(144, 40, 7, 4, 'langit'); LK(48, 90, 7, 4, 'langit'); LK(144, 90, 7, 4, 'langit'); LK(96, 20, 5, 2.6, 'langit', 'Danau Pelangi');
      [[48, 40], [144, 40], [48, 90], [144, 90], [96, 20], [96, 108]].forEach((q) => bridge([px, py], q, 2.6));
    } else if (M.id === 'hampa') { /* dua dataran dipisah jurang besar */
      B(56, 64, 38, 40, terr, 0.7); B(142, 64, 38, 40, terr, 0.7); B(62, 64, 20, 18, cterr, 0.4);
      lake(98, 64, 6, 52, 'hampa', 0.5, 'Retakan Besar'); li++;
      LK(40, 36, 7, 4, 'hampa'); LK(40, 94, 7, 4, 'hampa'); LK(154, 40, 7, 4, 'hampa'); LK(156, 90, 8, 4, 'hampa'); LK(78, 100, 5, 3, 'hampa');
      bridge([84, 40], [112, 40], 2.4); bridge([84, 64], [112, 64], 2.6); bridge([84, 88], [112, 88], 2.4); bridge([112, 64], [150, 64], 3); bridge([112, 40], [150, 44], 2); bridge([112, 88], [154, 90], 2);
      pathTo(px, py, 40, 36, 3, 4); pathTo(px, py, 40, 94, 3, 4); pathTo(px, py, 78, 100, 3, 4); pathTo(px, py, 0, 64, 3, 11); pathTo(px, py, 192, 20, 3, 6);
    } else { /* sakura: cincin taman mengelilingi danau hanami */
      B(96, 64, 50, 38, terr, 0.5); B(96, 36, 26, 12, cterr, 0.4); B(52, 100, 12, 8); B(140, 100, 12, 8);
      lake(96, 66, 20, 12, 'sakura', 0.3, 'Danau Hanami'); li++;
      LK(48, 58, 6, 4, 'sakura'); LK(146, 58, 6, 4, 'sakura'); LK(66, 94, 6, 3.6, 'sakura'); LK(126, 94, 6, 3.6, 'sakura');
      road2(C, [[96, 40], [70, 44], [60, 64], [66, 86], [96, 92], [126, 86], [134, 64], [122, 44], [96, 40]], 3);
      pathTo(px, py, 96, 66, 3, 6); pathTo(px, py, 48, 58, 3, 4); pathTo(px, py, 146, 58, 3, 4); pathTo(66, 86, 66, 94, 3, 4); pathTo(126, 86, 126, 94, 3, 4);
      bridge([66, 90], [52, 100], 2); bridge([126, 90], [140, 100], 2);
    }
    seaZones(sea);
    brushLine([[px, py]], 7, (x, y) => { const i = idx(x, y); if (ter[i] !== T.WATER) ter[i] = T.PATH; });
    spots.forEach((q) => pathTo(px, py, q[0], q[1], 3, 4));
    if (M.id === 'teluk') { pathTo(px, py, 96, 0, 3, 8); }
    if (M.id === 'salju') { pathTo(px, py, 0, 120, 3, 10); pathTo(px, py, 192, 20, 3, 10); }
    if (M.id === 'sakura') { pathTo(px, py, 96, 0, 3, 10); }
  }
  function road2(C, pts, w) { C.road(pts, w); }

  /* ---------- objek & bangunan ---------- */
  function place(o) { objs.push(o); return o; }
  const SOLIDK = { tree: 1, pine: 1, palm: 1, snowpine: 1, swamptree: 1, deadtree: 1, cloudtree: 1, voidcrystal: 1, rock: 1, bigrock: 1, startree: 1, sakuratree: 1, crystal: 1, cactus: 1, lavarock: 1, snowrock: 1, stump: 1, abysscrystal: 1 };
  function addDecor(kind, x, y) {
    const o = { kind, x: x * TS + 4 + (hash2(x, y, 9) - 0.5) * 3, y: (y + 1) * TS, v: Math.floor(hash2(x, y, 13) * 4) };
    if (SOLIDK[kind]) o.fp = [x, y, 1, 1];
    if (kind === 'bigrock') { o.fp = [x, y, 2, 1]; taken.add(y * MW + x + 1); }
    taken.add(y * MW + x);
    place(o);
  }
  const SC = {
    [T.GRASS]: [['tree', 'flower', 'flower', 'bush', 'tuft', 'tuft', 'tuft', 'flower'], 0.065, { shore: 0.5 }],
    [T.FOREST]: [['pine', 'pine', 'pine', 'tree', 'bush', 'tuft', 'stump', 'mush'], 0.17],
    [T.SAND]: [['palm', 'shell', 'tuft', 'rock', 'starfish'], 0.045, { shore: 0.4 }],
    [T.SNOW]: [['snowpine', 'snowpine', 'snowrock', 'tuft', 'snowpine'], 0.13],
    [T.ASH]: [['lavarock', 'deadtree', 'rock', 'ember', 'lavarock'], 0.12],
    [T.MUD]: [['swamptree', 'reed', 'reed', 'mush', 'swamptree', 'deadtree'], 0.11, { shore: 2.2 }],
    [T.CLOUD]: [['cloudtree', 'puff', 'cloudflower', 'puff'], 0.1],
    [T.VOID]: [['voidcrystal', 'voidshard', 'voidcrystal'], 0.11],
    [T.CAVE]: [['crystal', 'crystal', 'cavegrass'], 0.12, { shore: 0.5 }],
    [T.STAR]: [['startree', 'starflower', 'starflower'], 0.1],
    [T.ABYSS]: [['abysscrystal', 'bigrock'], 0.1],
    [T.PETAL]: [['sakuratree', 'sakuratree', 'petalflower', 'petalflower', 'bush', 'tuft'], 0.13, { shore: 0.6 }],
  };
  function placeAll(rnd, id, hb) {
    const free = (x, y) => inb(x, y) && !sol0(x, y) && ter[idx(x, y)] !== T.PATH && ter[idx(x, y)] !== T.WOOD && ter[idx(x, y)] !== T.WET && !taken.has(y * MW + x);
    const sol0 = (x, y) => ter[idx(x, y)] === T.WATER || ter[idx(x, y)] === T.CLIFF;
    const nearWater = (x, y, d) => { for (let yy = -d; yy <= d; yy++) for (let xx = -d; xx <= d; xx++) if (inb(x + xx, y + yy) && ter[idx(x + xx, y + yy)] === T.WATER) return true; return false; };
    const nearRoad = (x, y, d) => { for (let yy = -d; yy <= d; yy++) for (let xx = -d; xx <= d; xx++) if (inb(x + xx, y + yy)) { const t = ter[idx(x + xx, y + yy)]; if (t === T.PATH || t === T.WOOD) return true; } return false; };
    const reserve = (x, y, w, h) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) taken.add(yy * MW + xx); };
    const M = MI[id];

    const bld = (kind, tx, ty, w, h, label, act, extra) => {
      const o = place(Object.assign({ kind, x: (tx + w / 2) * TS, y: (ty + h) * TS, fp: [tx, ty + h - 2, w, 2], label, act }, extra || {}));
      reserve(tx - 1, ty - 1, w + 2, h + 2);
      for (let yy = ty; yy < ty + h; yy++) for (let xx = tx; xx < tx + w; xx++) if (ter[idx(xx, yy)] === T.WATER) ter[idx(xx, yy)] = T.GRASS;
      inter.push({ id: act, label, x: o.x, y: o.y + 5, r: 16, act, kind, isl: !!(extra && extra.isl) });
      return o;
    };
    const board = (kind, x, y, label, act) => { const o = place({ kind, x: x * TS, y: y * TS, fp: [x - 1, y - 1, 2, 1], label, act }); reserve(x - 2, y - 2, 4, 3); inter.push({ id: act, label, x: o.x, y: o.y + 6, r: 15, act, kind }); };
    const lamp4 = () => [[89, 58], [103, 58], [89, 66], [103, 66]].forEach(([x, y]) => { place({ kind: 'lamp', x: x * TS, y: y * TS, fp: [x, y - 1, 1, 1] }); reserve(x, y - 1, 1, 1); });

    if (id === 'pemula') {
      bld('shop', 80, 49, 8, 6, 'Toko', 'toko');
      bld('aq', 102, 46, 9, 8, 'Rumah Akuarium', 'akuarium_room');
      bld('salon', 82, 63, 6, 4, 'Salon & Lemari Gaya', 'gaya');
      bld('shrine', 104, 63, 5, 4, 'Kuil Skill', 'skill');
      bld('shrine', 92, 46, 5, 4, 'Guild Petualang', 'guild');
      board('board', 90, 54, 'Papan Misi', 'misi');
      board('sign', 101, 52, 'Peta Dunia', 'peta');
      board('sign', 91, 68, 'Statistik & Tas', 'tas');
      lamp4();
      [['Pemandu', 0, 95, 61, 'npctut'], ['Bu Warung', 1, 85, 56, 'npcshop']].forEach(([nm, v, x, y, act]) => { const o = place({ kind: 'npc', v, x: x * TS + 4, y: (y + 1) * TS, fp: [x, y, 1, 1], label: nm, act }); reserve(x - 1, y - 1, 3, 3); inter.push({ id: act, label: 'Bicara: ' + nm, x: o.x, y: o.y + 2, r: 10, act, kind: 'npc', npc: nm }); });
      place({ kind: 'well', x: 101 * TS, y: 56 * TS, fp: [100, 55, 2, 1] }); reserve(99, 54, 4, 3);
      [[94, 70], [94, 77]].forEach(([x, y]) => place({ kind: 'lamp', x: x * TS + 3, y: y * TS, fp: null, onWood: true }));
      [[184, 66], [184, 76]].forEach(([x, y]) => place({ kind: 'lamp', x: x * TS + 6, y: y * TS, fp: null, onWood: true }));
      place({ kind: 'sign', x: 160 * TS, y: 63 * TS, label: 'Dermaga Laut Dalam ➜', fp: null }); reserve(159, 62, 2, 2);
      place({ kind: 'sign', x: 98 * TS, y: 29 * TS, label: 'Hutan Pinus', fp: null });
      place({ kind: 'sign', x: 112 * TS, y: 93 * TS, label: 'Tanjung Selatan ↓', fp: null });
      place({ kind: 'sign', x: 56 * TS, y: 63 * TS, label: 'Padang Barat ⬅', fp: null });
    } else {
      const pl = PLAZA[id], qx = pl[0], qy = pl[1];
      bld('shop', qx - 16, qy - 8, 8, 6, 'Toko', 'toko');
      board('board', qx - 2, qy - 8, 'Papan Misi', 'misi');
      board('sign', qx + 3, qy - 8, 'Dermaga Antar Pulau', 'peta');
      board('sign', qx - 5, qy + 6, 'Statistik & Tas', 'tas');
      [[qx - 3, qy - 5], [qx + 3, qy - 5], [qx - 3, qy + 1], [qx + 3, qy + 1]].forEach(([x, y]) => { place({ kind: 'lamp', x: x * TS, y: y * TS, fp: [x, y - 1, 1, 1] }); reserve(x, y - 1, 1, 1); });
      place({ kind: 'sign', x: (qx + 9) * TS, y: (qy - 1) * TS, label: M.name, fp: null }); reserve(qx + 8, qy - 2, 2, 2);
      const LM = { teluk: ['lighthouse', 'Mercusuar Pelaut (Indeks Ikan)', 'indeks'], rawa: ['dukun', 'Gubuk Dukun Rawa (Skill)', 'skill'], salju: ['igloo', 'Igloo Penjahit (Lemari)', 'gaya'], api: ['forge', 'Pandai Besi Api (Toko)', 'toko'], awan: ['skytower', 'Menara Langit (Misi)', 'misi'], hampa: ['altar', 'Altar Hampa (Skill)', 'skill'], sakura: ['pavilion', 'Paviliun Teh (Lemari)', 'gaya'] }[id];
      if (LM) bld(LM[0], qx + 11, qy - 8, 6, 5, LM[1], LM[2], { isl: true });
      const NP = { teluk: ['Kapten Laut', 0], rawa: ['Mbah Rawa', 0], salju: ['Nenek Salju', 1], api: ['Pak Bara', 0], awan: ['Peri Awan', 1], hampa: ['Penjaga Hampa', 0], sakura: ['Nona Hanami', 1] }[id];  // 0 pria, 1 wanita
      if (NP) { const nx = qx + 5, ny = qy + 3; const o = place({ kind: 'npc', v: NP[1], x: nx * TS + 4, y: (ny + 1) * TS, fp: [nx, ny, 1, 1], label: NP[0] + ' (Umpan Pulau)', act: 'npcbait' }); reserve(nx - 1, ny - 1, 3, 3); inter.push({ id: 'npcbait', label: 'Bicara: ' + NP[0], x: o.x, y: o.y + 4, r: 10, act: 'npcbait', kind: 'npc', npc: NP[0], isl: true }); }
    }

    if (hb) { /* pelabuhan kapal: lampu di dek, papan petunjuk, peti, kapal tertambat, titik interaksi */
      const { sx, sy, dx, dy, L, ex, ey } = hb, qx = -dy, qy = dx;
      for (let k = -4; k <= L + 1; k++) for (let sd = -4; sd <= 4; sd++) taken.add(idx(sx + dx * k + qx * sd, sy + dy * k + qy * sd));
      const P8 = (tx, ty, ox, oy) => ({ x: tx * TS + ox, y: ty * TS + oy });
      [-2, 2].forEach((sd) => { const p = P8(sx + dx * (L - 1) + qx * sd, sy + dy * (L - 1) + qy * sd, 4, 7); place({ kind: 'lamp', x: p.x, y: p.y, fp: null, onWood: true }); });
      { const p = P8(sx - dx * 2 + qx * 3, sy - dy * 2 + qy * 3, 4, 8); place({ kind: 'sign', x: p.x, y: p.y, label: 'Pelabuhan Kapal ➜', fp: null }); }
      { const tx = sx - dx * 3 - qx * 3, ty = sy - dy * 3 - qy * 3; if (free(tx, ty)) { const p = P8(tx, ty, 4, 8); place({ kind: 'crate', x: p.x, y: p.y + 0, v: 0, fp: [tx, ty - 0, 1, 1] }); } }
      { const tx = sx - dx * 3 - qx * 4, ty = sy - dy * 3 - qy * 4; if (free(tx, ty)) { const p = P8(tx, ty, 4, 8); place({ kind: 'crate', x: p.x, y: p.y, v: 1, fp: [tx, ty, 1, 1] }); } }
      const bt = berth(sx, sy, dx, dy, L); if (bt) place({ kind: 'moored', x: bt.x, y: bt.y, fp: null, water: true });
      const ip = P8(ex - dx * 2, ey - dy * 2, 4, 6);
      inter.push({ id: 'pelabuhan', label: 'Pelabuhan Kapal', x: ip.x, y: ip.y, r: 24, act: 'pelabuhan', kind: 'harbor' });
    }

    const scatter = (terr, kinds, dens, opt) => {
      opt = opt || {};
      for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
        const i = idx(x, y); if (ter[i] !== terr || !free(x, y)) continue;
        const n = vnoise(x, y, 6, 31), r = hash2(x, y, 77);
        let p = dens * (0.35 + n * 1.3);
        if (nearRoad(x, y, 1)) p *= 0.1;
        if (opt.shore && nearWater(x, y, 1)) p *= opt.shore;
        if (r > p) continue;
        const kind = kinds[Math.floor(hash2(x, y, 5) * kinds.length)];
        addDecor(kind, x, y);
      }
    };
    [T.GRASS, T.FOREST, T.SAND, T.SNOW, T.ASH, T.MUD, T.CLOUD, T.VOID, T.CAVE, T.STAR, T.ABYSS, T.PETAL].forEach((t) => { const c = SC[t]; scatter(t, c[0], c[1], c[2]); });
    const noReed = [T.SAND, T.SNOW, T.CAVE, T.CLOUD, T.VOID, T.ASH, T.ABYSS, T.STAR, T.PETAL];
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const i = idx(x, y); const t = ter[i];
      if (!free(x, y) || noReed.includes(t)) continue;
      if (nearWater(x, y, 1) && hash2(x, y, 41) < 0.12 && !nearRoad(x, y, 2)) addDecor('reed', x, y);
    }
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const i = idx(x, y); if (ter[i] !== T.WATER || taken.has(y * MW + x)) continue;
      const z = ZN[zon[i] - 1]; if (z !== 'rawa' && z !== 'kolam' && z !== 'danau' && z !== 'sungai') continue;
      if (dist[i] >= 1 && dist[i] <= 3 && hash2(x, y, 55) < (z === 'rawa' ? 0.12 : 0.045)) { place({ kind: 'lily', x: x * TS + 4, y: y * TS + 6, v: Math.floor(hash2(x, y, 3) * 3), fp: null, water: true }); }
    }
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
  /* titik berdiri terdekat dari zona air tertentu (untuk teleport); semua badan air zona itu, pilih yang paling dekat pusat zona */
  const spotCache = {};
  function shoreSpot(loc) {
    const key = curMap + ':' + loc;
    if (spotCache[key]) return spotCache[key];
    const z = ZI[loc] + 1, comp = new Int16Array(N); let bestC = 0, bestN = 0, nc = 0;
    for (let i0 = 0; i0 < N; i0++) {
      if (comp[i0] || ter[i0] !== T.WATER || zon[i0] !== z) continue;
      nc++; const q = [i0]; comp[i0] = nc;
      for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (inb(nx, ny)) { const j = idx(nx, ny); if (!comp[j] && ter[j] === T.WATER && zon[j] === z) { comp[j] = nc; q.push(j); } } }); }
      if (q.length > bestN) { bestN = q.length; bestC = nc; }
    }
    if (!bestN) return (spotCache[key] = { x: spawn.x, y: spawn.y });
    let best = null, bd = 1e9; const sx = spawn.x / TS, sy = spawn.y / TS;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = idx(x, y); if (!reach[i] || ter[i] === T.WATER || ter[i] === T.WOOD && false) continue;
      let ok = false; for (let dy = -2; dy <= 2 && !ok; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(x + dx, y + dy) && comp[idx(x + dx, y + dy)] === bestC) { ok = true; break; }
      if (!ok) continue;
      const d = (x - sx) ** 2 + (y - sy) ** 2; if (d < bd) { bd = d; best = { x: x * TS + 4, y: y * TS + 4 }; }
    }
    return (spotCache[key] = best || { x: spawn.x, y: spawn.y });
  }

  /* ---------- kueri ---------- */
  const tileAt = (px, py) => { const x = Math.floor(px / TS), y = Math.floor(py / TS); return inb(x, y) ? idx(x, y) : -1; };
  function zoneAt(px, py) { const i = tileAt(px, py); return i >= 0 && ter[i] === T.WATER ? ZN[zon[i] - 1] : null; }
  function waterInfo(i, x, y) {
    const z = ZN[zon[i] - 1], k = wnm[i], nm = k ? wn[k - 1] : null, li = D.LI[z];
    return { id: 'air_' + z + '_' + (k || compass(x, y)), name: nm ? nm.name : (li ? li.name : z) + ' ' + compass(x, y), loc: z, water: true, sec: !!(nm && nm.sec) };
  }
  function areaAt(px, py) {
    const i = tileAt(px, py); if (i < 0) return AREAS[AI.laut];
    if (ter[i] === T.WATER) return waterInfo(i, Math.floor(px / TS), Math.floor(py / TS));
    return AREAS[are[i]] || AREAS[0];
  }
  function secretAt(px, py) { const i = tileAt(px, py); if (i < 0 || ter[i] !== T.WATER) return false; const k = wnm[i]; return !!(k && wn[k - 1] && wn[k - 1].sec); }
  function blocked(px, py) { const i = tileAt(px, py); return i < 0 || !!sol[i]; }
  function boxBlocked(x, y) { return blocked(x - 3, y - 2) || blocked(x + 3, y - 2) || blocked(x - 3, y + 1) || blocked(x + 3, y + 1); }
  /* terbang: lewati air & rintangan, tapi pulau rahasia tetap harus dicapai dengan kapal */
  const intoIsle = (e, x, y) => hidden.some((h) => Math.hypot(x - h.x, y - h.y) < h.r && Math.hypot(e.x - h.x, e.y - h.y) >= h.r);
  function move(e, dx, dy, fly) {
    let moved = false;
    const stop = (x, y) => (fly ? intoIsle(e, x, y) : boxBlocked(x, y));
    if (dx && !stop(e.x + dx, e.y)) { e.x += dx; moved = true; }
    if (dy && !stop(e.x, e.y + dy)) { e.y += dy; moved = true; }
    e.x = Math.max(6, Math.min(MW * TS - 6, e.x)); e.y = Math.max(8, Math.min(MH * TS - 4, e.y));
    return moved;
  }
  function castTarget(x, y, ang, distPx) {
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const x0 = x + cs * 7, y0 = y + sn * 5;
    let lastWater = null, firstWater = null;
    for (let d = 0; d <= distPx; d += 2) {
      const px = x0 + cs * d, py = y0 + sn * d, z = zoneAt(px, py);
      if (z) { if (!firstWater) firstWater = { x: px, y: py, z, d }; lastWater = { x: px, y: py, z, d }; }
      else if (firstWater) break;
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
  /* pulau rahasia di titik dunia (danau/daratan pulau kecil itu) → definisi D.ISLES, atau null */
  function isleAt(px, py) {
    const i = tileAt(px, py); if (i < 0) return null;
    if (ter[i] === T.WATER) { const k = wnm[i], w = k ? wn[k - 1] : null; return w && w.isle ? D.IL[w.isle] || null : null; }
    const a = AREAS[are[i]]; return a && a.isle ? D.IL[a.fid] || null : null;
  }
  /* kubangan rahasia (bukan pulau) — clue: tepi barat daya dekat air Padang Barat / Desa */
  function secretPuddle() {
    if (curMap !== 'pemula' || !spawn) return null;
    return { x: spawn.x - 196, y: spawn.y + 132, r: 24, clue: 'Kubangan berkilau tersembunyi di tepi barat daya dekat air...' };
  }
  function isSecretPuddle(px, py) {
    const sp = secretPuddle(); if (!sp) return false;
    return Math.hypot(px - sp.x, py - sp.y) <= sp.r;
  }
  const build0 = () => { load(curMap); };

  return {
    TS, MW: WW, MH: WH, WW, WH, OX, OY, IW: GW, IH: GH, T, ZN, ZI, AREAS, AI, MAPS,
    build: build0, load, mapOfLoc: (l) => LOCMAP[l] || 'pemula', mapInfo: (id) => MI[id],
    get cur() { return curMap; },
    tileAt, zoneAt, areaAt, secretAt, secretPuddle, isSecretPuddle, blockedAt: boxBlocked, move, castTarget, nearestInter, checkHidden, shoreSpot, boxBlocked, isleAt,
    get harbor() { return harbor; }, get isles() { return isles; },
    get ter() { return ter; }, get zon() { return zon; }, get are() { return are; }, get sol() { return sol; }, get dist() { return dist; },
    get objs() { return objs; }, get inter() { return inter; }, get spawn() { return spawn; }, get hidden() { return hidden; }, get reach() { return reach; },
    hash2, vnoise,
  };
})();
