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
    { id: 'pantai', name: 'Pantai Timur', loc: 'laut' },
    { id: 'padang', name: 'Padang Barat', loc: 'kolam' },
    { id: 'selatan', name: 'Tanjung Selatan', loc: 'danau' },
    { id: 'laut', name: 'Laut Lepas', loc: 'laut' },
    { id: 'gua', name: 'Gua Kristal', loc: 'gua', hidden: true, fid: 'gua' },
    { id: 'keramat', name: 'Kolam Keramat', loc: 'danau', hidden: true, fid: 'sec_pemula' },
  ];
  /* ---------- PULAU (setiap pulau = 1 peta sendiri, ukuran sama) ---------- */
  const MAPS = [
    { id: 'pemula', name: 'Pulau Pemula', desc: 'Desa RaDelWish, kolam, danau, sungai, laut lepas dan laut dalam.', locs: ['kolam', 'danau', 'sungai', 'laut', 'dalam', 'gua'], sea: 'laut' },
    { id: 'teluk', name: 'Pulau Teluk', desc: 'Pantai pasir putih, laguna dan terumbu karang.', locs: ['teluk', 'karang'], terr: 'SAND', cterr: 'GRASS', zones: ['teluk', 'karang', 'teluk', 'karang', 'teluk'], sea: 'teluk', sea2: 'karang',
      areas: ['Kota Pelabuhan', 'Tebing Utara', 'Pantai Barat', 'Pantai Timur', 'Tanjung Selatan'], lakes: ['Laguna Barat Laut', 'Terumbu Timur Laut', 'Laguna Barat Daya', 'Terumbu Tenggara', 'Teluk Utara'],
      cove: { name: 'Laguna Mutiara', pos: 'NE', zone: 'teluk' } },
    { id: 'rawa', name: 'Pulau Rawa', desc: 'Rawa berkabut dan hutan bakau. Palung Naga tersembunyi di tenggara.', locs: ['rawa', 'palung'], terr: 'MUD', zones: ['rawa', 'rawa', 'rawa', 'rawa', 'rawa'], sea: 'rawa',
      areas: ['Kampung Rawa', 'Hutan Bakau', 'Paya Barat', 'Paya Timur', 'Muara Kabut'], lakes: ['Rawa Barat Laut', 'Rawa Timur Laut', 'Rawa Barat Daya', 'Rawa Tenggara', 'Rawa Utara'],
      cove: { id: 'palung', terr: 'ABYSS', zone: 'palung', pos: 'SE', msg: 'Kamu menemukan PALUNG NAGA! Penjaganya sangat besar.' } },
    { id: 'salju', name: 'Pulau Salju', desc: 'Pegunungan es, danau beku. Danau Bintang tersembunyi di barat laut.', locs: ['beku', 'bintang'], terr: 'SNOW', zones: ['beku', 'beku', 'beku', 'beku', 'beku'], sea: 'beku',
      areas: ['Kampung Es', 'Puncak Beku', 'Lembah Salju', 'Hutan Es Timur', 'Padang Salju'], lakes: ['Danau Beku Barat Laut', 'Danau Beku Timur Laut', 'Danau Es Barat Daya', 'Danau Es Tenggara', 'Danau Aurora'],
      cove: { id: 'bintang', terr: 'STAR', zone: 'bintang', pos: 'NW', msg: 'Kamu menemukan DANAU BINTANG! Langit malamnya abadi.' } },
    { id: 'api', name: 'Pulau Api', desc: 'Gunung berapi, lahar, dan laguna magma.', locs: ['magma'], terr: 'ASH', zones: ['magma', 'magma', 'magma', 'magma', 'magma'], sea: 'magma',
      areas: ['Desa Vulkan', 'Kawah Utama', 'Lereng Barat', 'Ladang Abu', 'Tanjung Bara'], lakes: ['Laguna Magma Barat', 'Laguna Api Timur', 'Kolam Lava Barat Daya', 'Kawah Cair Tenggara', 'Kawah Utama'],
      cove: { name: 'Kawah Rahasia', pos: 'SW', zone: 'magma' } },
    { id: 'awan', name: 'Pulau Awan', desc: 'Kota di atas awan, danau langit.', locs: ['langit'], terr: 'CLOUD', zones: ['langit', 'langit', 'langit', 'langit', 'langit'], sea: 'langit',
      areas: ['Kota Awan', 'Menara Angin', 'Taman Kabut', 'Teras Langit', 'Tepi Awan'], lakes: ['Danau Langit Barat', 'Danau Langit Timur', 'Telaga Awan Barat', 'Telaga Awan Timur', 'Danau Pelangi'],
      cove: { name: 'Mata Air Pelangi', pos: 'NE', zone: 'langit' } },
    { id: 'hampa', name: 'Pulau Hampa', desc: 'Retakan dunia yang gelap. Ikan ADMIN & Greatest lebih sering.', locs: ['hampa'], terr: 'VOID', zones: ['hampa', 'hampa', 'hampa', 'hampa', 'hampa'], sea: 'hampa',
      areas: ['Pusat Retakan', 'Gerbang Hampa', 'Reruntuhan Barat', 'Lembah Kristal Gelap', 'Jurang Selatan'], lakes: ['Retakan Barat', 'Retakan Timur', 'Rongga Barat Daya', 'Rongga Tenggara', 'Pusaran Utara'],
      cove: { name: 'Inti Kehampaan', pos: 'SE', zone: 'hampa' } },
    { id: 'sakura', name: 'Pulau Sakura', desc: 'Taman hanami, kelopak jatuh di danau yang tenang.', locs: ['sakura'], terr: 'PETAL', zones: ['sakura', 'sakura', 'sakura', 'sakura', 'sakura'], sea: 'sakura',
      areas: ['Taman Hanami', 'Bukit Sakura', 'Jalan Kelopak', 'Kuil Sakura', 'Tepi Danau'], lakes: ['Danau Sakura Barat', 'Danau Hanami Timur', 'Telaga Kelopak', 'Telaga Bunga', 'Danau Sakura Utara'],
      cove: { name: 'Kolam Hanami', pos: 'NW', zone: 'sakura' } },
  ];
  const MI = {}, LOCMAP = {};
  MAPS.forEach((m) => { MI[m.id] = m; m.locs.forEach((l) => (LOCMAP[l] = m.id)); });
  MAPS.slice(1).forEach((m) => {
    ['c', 'n', 'w', 'e', 's'].forEach((k, i) => AREAS.push({ id: m.id + '_' + k, name: m.areas[i], loc: m.locs[0] }));
    AREAS.push({ id: m.id + '_sea', name: 'Perairan ' + m.name.replace('Pulau ', ''), loc: m.locs[0] });
    const cv = m.cove, name = cv.name || (PA.D.LI[cv.id] && PA.D.LI[cv.id].name) || 'Spot Rahasia';
    cv.name = name; cv.id = cv.id || 'sec_' + m.id; cv.real = !!(PA.D.LI[cv.id]);
    AREAS.push({ id: m.id + '_cove', name, loc: cv.zone, hidden: true, cove: true, fid: cv.id });
  });
  const AI = {}; AREAS.forEach((a, i) => (AI[a.id] = i));
  let curMap = 'pemula'; const store = {};

  let ter, zon, are, sol, dist, objs, inter, spawn, hidden, reach, wnm, wn, taken;
  const hash2 = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = (t) => t * t * (3 - 2 * t);
  function vnoise(x, y, sc, seed) {
    x /= sc; y /= sc; const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
    const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  const idx = (x, y) => y * MW + x;
  const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
  const compass = (x, y) => { const dx = x - 96, dy = y - 64, a = Math.atan2(dy, dx) / Math.PI * 4; const k = ((Math.round(a) % 8) + 8) % 8; return ['Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut', 'Utara', 'Timur Laut'][k]; };

  /* ---------- pembuatan peta ---------- */
  function load(id) {
    if (!MI[id]) id = 'pemula';
    curMap = id;
    if (!store[id]) build(id);
    const c = store[id];
    ter = c.ter; zon = c.zon; are = c.are; sol = c.sol; dist = c.dist; objs = c.objs; inter = c.inter; spawn = c.spawn; hidden = c.hidden; reach = c.reach; wnm = c.wnm; wn = c.wn;
    return id;
  }
  function build(id) {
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
    /* spot tersembunyi: tebing menutup petak kecuali satu celah sempit */
    const cove = (c) => {
      const mask = new Uint8Array(N), area = AI[c.area];
      for (let y = Math.max(0, Math.floor(c.cy - c.ry - 3)); y <= Math.min(MH - 1, Math.ceil(c.cy + c.ry + 3)); y++)
        for (let x = Math.max(0, Math.floor(c.cx - c.rx - 3)); x <= Math.min(MW - 1, Math.ceil(c.cx + c.rx + 3)); x++) {
          const d = ((x - c.cx) / c.rx) ** 2 + ((y - c.cy) / c.ry) ** 2 + wob(x, y, 0.3);
          if (d < 1) { const i = idx(x, y); mask[i] = 1; ter[i] = c.terr; are[i] = area; zon[i] = 0; wnm[i] = 0; }
        }
      lake(c.cx, c.cy, c.lrx, c.lry, c.zone, 0.2, c.lname, c.sec);
      const side = c.gate, gate = (x, y) => side === 's' ? (Math.abs(x - c.cx) <= 1.6 && y >= c.cy + c.ry - 4) : side === 'n' ? (Math.abs(x - c.cx) <= 1.6 && y <= c.cy - c.ry + 4) : side === 'e' ? (Math.abs(y - c.cy) <= 1.6 && x >= c.cx + c.rx - 4) : (Math.abs(y - c.cy) <= 1.6 && x <= c.cx - c.rx + 4);
      const ring = [];
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
        const i = idx(x, y); if (!mask[i] || ter[i] === T.WATER || gate(x, y)) continue;
        let out = false;
        for (let dy = -2; dy <= 2 && !out; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) { out = true; break; } if (!mask[idx(nx, ny)]) { out = true; break; } }
        if (out) ring.push(i);
      }
      ring.forEach((i) => { ter[i] = T.CLIFF; });
      const gx = side === 'e' ? c.cx + c.rx : side === 'w' ? c.cx - c.rx : c.cx, gy = side === 's' ? c.cy + c.ry : side === 'n' ? c.cy - c.ry : c.cy;
      const inner = [c.cx + (gx - c.cx) * 0.45, c.cy + (gy - c.cy) * 0.45];
      brushLine([inner, [gx, gy], c.to], 1.4, (x, y) => { const i = idx(x, y), t = ter[i]; if (t === T.WATER) ter[i] = T.WOOD; else if (t === T.CLIFF) { if (gate(x, y)) ter[i] = T.PATH; } else if (t !== T.WOOD && !(mask[i] && t !== T.PATH && gate(x, y) === false && false)) ter[i] = T.PATH; });
      for (let k = 0; k <= 12; k++) { const t = k / 12, px = Math.round(gx + (c.to[0] - gx) * t), py = Math.round(gy + (c.to[1] - gy) * t); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) taken.add((py + dy) * MW + px + dx); }
      for (let y = Math.floor(c.cy - c.ry - 1); y <= Math.ceil(c.cy + c.ry + 1); y++) for (let x = Math.floor(c.cx - c.rx - 1); x <= Math.ceil(c.cx + c.rx + 1); x++) if (inb(x, y) && mask[y * MW + x] && ter[y * MW + x] !== T.CLIFF) taken.add(y * MW + x);
      hidden.push({ id: c.hid, x: c.cx * TS, y: c.cy * TS, r: (c.rx + 1) * TS, msg: c.msg, name: c.name, sec: !!c.sec });
    };
    ctx.blob = blob; ctx.lake = lake; ctx.road = road; ctx.pier = pier; ctx.pathTo = pathTo; ctx.cove = cove; ctx.brushLine = brushLine;

    const zoneOfSea = (fn) => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); if (ter[i] === T.WATER && !zon[i]) zon[i] = ZI[fn(x, y)] + 1; } };
    if (id === 'pemula') buildPemula(ctx, zoneOfSea); else buildTemplate(ctx, MI[id], zoneOfSea);

    /* jarak ke daratan (bayangan kedalaman air) */
    const q = []; dist.fill(255);
    for (let i = 0; i < N; i++) if (ter[i] !== T.WATER) { dist[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % MW, y = (i / MW) | 0, d = dist[i];
      if (d >= 9) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (inb(nx, ny)) { const j = idx(nx, ny); if (dist[j] === 255) { dist[j] = d + 1; q.push(j); } } });
    }
    placeAll(rnd, id);
    for (let i = 0; i < N; i++) if (ter[i] === T.WATER || ter[i] === T.CLIFF) sol[i] = 1;
    objs.forEach((o) => { if (o.fp) for (let dy = 0; dy < o.fp[3]; dy++) for (let dx = 0; dx < o.fp[2]; dx++) { const x = o.fp[0] + dx, y = o.fp[1] + dy; if (inb(x, y)) sol[idx(x, y)] = 1; } });
    spawn = { x: 96 * TS + 4, y: 63 * TS };
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = Math.round(spawn.x / TS) + dx, y = Math.round(spawn.y / TS) + dy; if (inb(x, y)) sol[idx(x, y)] = 0; }
    computeReach();
    store[id] = { ter, zon, are, sol, dist, objs, inter, spawn, hidden, reach, wnm, wn };
  }

  /* ---------- PULAU PEMULA ---------- */
  function buildPemula(C, seaZones) {
    const { blob, lake, road, pier, brushLine, cove } = C;
    blob(96, 66, 31, 24, T.GRASS, AI.desa, 0.4);
    blob(96, 34, 41, 18, T.FOREST, AI.hutan, 0.6);
    blob(150, 72, 22, 16, T.SAND, AI.pantai, 0.5);
    blob(46, 68, 22, 18, T.GRASS, AI.padang, 0.5);
    blob(96, 96, 30, 11, T.GRASS, AI.selatan, 0.5);
    blob(110, 9, 10, 6, T.CAVE, AI.gua, 0.3);
    blob(96, 66, 22, 16, T.GRASS, AI.desa, 0.25);
    /* air tawar: banyak area mancing */
    lake(96, 80, 14, 6.5, 'danau', 0.3, 'Danau Tenang');
    lake(46, 78, 7, 4, 'danau', 0.3, 'Danau Barat');
    lake(150, 82, 6, 3.4, 'danau', 0.3, 'Danau Pasir');
    lake(77, 60, 4.2, 3, 'kolam', 0.25, 'Kolam Kecil');
    lake(122, 66, 3.8, 2.7, 'kolam', 0.25, 'Kolam Pelangi');
    lake(70, 38, 3.8, 2.6, 'kolam', 0.25, 'Kolam Pinus');
    brushLine([[136, 20], [126, 26], [116, 32], [106, 38], [98, 43], [90, 49], [84, 54]], 2.1, (x, y) => { const i = idx(x, y); ter[i] = T.WATER; zon[i] = ZI.sungai + 1; wnm[i] = 0; });
    const rv = (wn.push({ name: 'Sungai Hutan', sec: false }), wn.length);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); if (ter[i] === T.WATER && zon[i] === ZI.sungai + 1) wnm[i] = rv; }
    lake(110, 9, 4, 2.6, 'gua', 0.2, 'Gua Kristal');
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
    pier([[120, 70], [122, 65]], 1);
    pier([[96, 70], [96, 80]], 1.7);
    pier([[88, 74], [88, 79]], 1);
    pier([[168, 71], [189, 71]], 1.7); pier([[184, 66], [184, 76]], 1.2);
    pier([[96, 106], [96, 119]], 1.4);
    pier([[28, 68], [9, 68]], 1.4);
    pier([[80, 18], [80, 7]], 1.4);
    pier([[77, 62], [77, 66]], 1); pier([[46, 75], [46, 81]], 1); pier([[150, 78], [150, 85]], 1); pier([[72, 38], [70, 40]], 1);
    pier([[110, 92], [110, 96]], 1);
    /* Gua Kristal (spot rahasia utama): celah sempit di sisi selatan */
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
    hidden.push({ id: 'gua', x: 110 * TS, y: 11 * TS, r: 7 * TS, msg: 'Kamu menemukan GUA KRISTAL! Ikan raksasa mengintai di sini.' });
    /* Kolam Keramat: spot rahasia bonus di padang barat */
    cove({ cx: 30, cy: 52, rx: 10, ry: 7, terr: T.GRASS, area: 'keramat', zone: 'danau', lrx: 4, lry: 2.6, lname: 'Kolam Keramat', gate: 's', to: [34, 66], hid: 'sec_pemula', sec: true, name: 'Kolam Keramat', msg: 'Kamu menemukan KOLAM KERAMAT! Ikan di sini jauh lebih besar.' });
  }

  /* ---------- PULAU LAIN (templat besar, tiap pulau punya tema sendiri) ---------- */
  function buildTemplate(C, M, seaZones) {
    const { blob, lake, road, pier, pathTo, cove } = C;
    const terr = T[M.terr], cterr = T[M.cterr || M.terr], A = (k) => AI[M.id + '_' + k];
    blob(96, 64, 46, 33, cterr, A('c'), 0.6);
    blob(66, 50, 27, 20, terr, A('w'), 0.6);
    blob(132, 52, 29, 20, terr, A('e'), 0.6);
    blob(96, 34, 34, 13, terr, A('n'), 0.55);
    blob(96, 94, 32, 12, terr, A('s'), 0.55);
    blob(135, 84, 23, 14, terr, A('e'), 0.55);
    blob(58, 84, 21, 14, terr, A('w'), 0.55);
    blob(96, 64, 30, 22, cterr, A('c'), 0.35);
    const LP = [[66, 48, 9, 5.5], [126, 48, 10, 6], [62, 80, 8, 5], [128, 84, 9, 5.5], [96, 34, 7, 3.6]];
    LP.forEach((p, i) => lake(p[0], p[1], p[2], p[3], M.zones[i], 0.3, M.lakes[i]));
    seaZones(M.sea2 ? (x, y) => (((x - 96) / 66) ** 2 + ((y - 64) / 48) ** 2 < 1 ? M.sea : M.sea2) : () => M.sea);
    /* jalan dari plaza ke tiap danau + dermaga ke laut */
    brushLinePlaza(C);
    LP.forEach((p) => pathTo(96, 64, p[0], p[1], 3, 4));
    pathTo(96, 64, 0, 64, 3, 11); pathTo(96, 64, 192, 64, 3, 11); pathTo(96, 64, 96, 128, 3, 11);
    /* spot rahasia */
    const cv = M.cove, pos = { NE: [152, 28, 's', [146, 46]], SE: [154, 104, 'n', [146, 86]], NW: [40, 30, 's', [52, 48]], SW: [38, 100, 'n', [50, 84]] }[cv.pos];
    cove({ cx: pos[0], cy: pos[1], rx: 10, ry: 7, terr: cv.terr ? T[cv.terr] : terr, area: M.id + '_cove', zone: cv.zone, lrx: 4, lry: 2.6, lname: cv.name, gate: pos[2], to: pos[3], hid: cv.id, sec: !cv.real, name: cv.name,
      msg: cv.msg || ('Kamu menemukan ' + cv.name.toUpperCase() + '! Ikan di sini jauh lebih besar.') });
  }
  function brushLinePlaza(C) { C.brushLine([[96, 64]], 7, (x, y) => { const i = idx(x, y); if (ter[i] !== T.WATER) ter[i] = T.PATH; }); }

  /* ---------- objek & bangunan ---------- */
  function place(o) { objs.push(o); return o; }
  function placeAll(rnd, id) {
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
      inter.push({ id: act, label, x: o.x, y: o.y + 5, r: 16, act, kind });
      return o;
    };
    const board = (kind, x, y, label, act) => { const o = place({ kind, x: x * TS, y: y * TS, fp: [x - 1, y - 1, 2, 1], label, act }); reserve(x - 2, y - 2, 4, 3); inter.push({ id: act, label, x: o.x, y: o.y + 6, r: 15, act, kind }); };
    const lamp4 = () => [[93, 59], [99, 59], [93, 65], [99, 65]].forEach(([x, y]) => { place({ kind: 'lamp', x: x * TS, y: y * TS, fp: [x, y - 1, 1, 1] }); reserve(x, y - 1, 1, 1); });

    if (id === 'pemula') {
      bld('shop', 80, 49, 8, 6, 'Toko', 'toko');
      bld('aq', 102, 46, 9, 8, 'Rumah Akuarium', 'akuarium_room');
      bld('salon', 82, 63, 6, 4, 'Salon Karakter & Pet', 'karakter');
      bld('shrine', 104, 63, 5, 4, 'Kuil Skill', 'skill');
      board('board', 94, 54, 'Papan Misi', 'misi');
      board('sign', 99, 54, 'Peta Dunia', 'peta');
      board('sign', 91, 68, 'Statistik & Tas', 'tas');
      lamp4();
      place({ kind: 'well', x: 96 * TS, y: 52 * TS, fp: [95, 51, 2, 1] }); reserve(94, 49, 4, 4);
      [[94, 70], [94, 77]].forEach(([x, y]) => place({ kind: 'lamp', x: x * TS + 3, y: y * TS, fp: null, onWood: true }));
      [[184, 66], [184, 76]].forEach(([x, y]) => place({ kind: 'lamp', x: x * TS + 6, y: y * TS, fp: null, onWood: true }));
      place({ kind: 'sign', x: 160 * TS, y: 63 * TS, label: 'Dermaga Laut Dalam ➜', fp: null }); reserve(159, 62, 2, 2);
      place({ kind: 'sign', x: 98 * TS, y: 29 * TS, label: 'Hutan Pinus', fp: null });
      place({ kind: 'sign', x: 112 * TS, y: 93 * TS, label: 'Tanjung Selatan ↓', fp: null });
      place({ kind: 'sign', x: 56 * TS, y: 63 * TS, label: 'Padang Barat ⬅', fp: null });
      reserve(107, 10, 6, 10);
    } else {
      bld('shop', 80, 56, 8, 6, 'Toko', 'toko');
      board('board', 94, 56, 'Papan Misi', 'misi');
      board('sign', 99, 56, 'Dermaga Antar Pulau', 'peta');
      board('sign', 91, 70, 'Statistik & Tas', 'tas');
      lamp4();
      place({ kind: 'sign', x: 104 * TS, y: 63 * TS, label: M.name, fp: null }); reserve(103, 62, 2, 2);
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
    const SOLIDK = { tree: 1, pine: 1, palm: 1, snowpine: 1, swamptree: 1, deadtree: 1, cloudtree: 1, voidcrystal: 1, rock: 1, bigrock: 1, startree: 1, sakuratree: 1, crystal: 1, cactus: 1, lavarock: 1, snowrock: 1, stump: 1, abysscrystal: 1 };
    function addDecor(kind, x, y) {
      const o = { kind, x: x * TS + 4 + (hash2(x, y, 9) - 0.5) * 3, y: (y + 1) * TS, v: Math.floor(hash2(x, y, 13) * 4) };
      if (SOLIDK[kind]) o.fp = [x, y, 1, 1];
      if (kind === 'bigrock') { o.fp = [x, y, 2, 1]; taken.add(y * MW + x + 1); }
      taken.add(y * MW + x);
      place(o);
    }
    const SC = {
      [T.GRASS]: [['tree', 'flower', 'flower', 'bush', 'tuft', 'tuft', 'tuft', 'flower'], 0.1, { shore: 0.5 }],
      [T.FOREST]: [['pine', 'pine', 'pine', 'tree', 'bush', 'tuft', 'stump', 'mush'], 0.34],
      [T.SAND]: [['palm', 'shell', 'tuft', 'rock', 'starfish'], 0.06, { shore: 0.4 }],
      [T.SNOW]: [['snowpine', 'snowpine', 'snowrock', 'tuft', 'snowpine'], 0.2],
      [T.ASH]: [['lavarock', 'deadtree', 'rock', 'ember', 'lavarock'], 0.17],
      [T.MUD]: [['swamptree', 'reed', 'reed', 'mush', 'swamptree', 'deadtree'], 0.17, { shore: 2.2 }],
      [T.CLOUD]: [['cloudtree', 'puff', 'cloudflower', 'puff'], 0.14],
      [T.VOID]: [['voidcrystal', 'voidshard', 'voidcrystal'], 0.16],
      [T.CAVE]: [['crystal', 'crystal', 'cavegrass'], 0.18, { shore: 0.5 }],
      [T.STAR]: [['startree', 'starflower', 'starflower'], 0.15],
      [T.ABYSS]: [['abysscrystal', 'bigrock'], 0.1],
      [T.PETAL]: [['sakuratree', 'sakuratree', 'petalflower', 'petalflower', 'bush', 'tuft'], 0.2, { shore: 0.6 }],
    };
    [T.GRASS, T.FOREST, T.SAND, T.SNOW, T.ASH, T.MUD, T.CLOUD, T.VOID, T.CAVE, T.STAR, T.ABYSS, T.PETAL].forEach((t) => { const c = SC[t]; scatter(t, c[0], c[1], c[2]); });
    const noReed = [T.SAND, T.SNOW, T.CAVE, T.CLOUD, T.VOID, T.ASH, T.ABYSS, T.STAR, T.PETAL];
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const i = idx(x, y); const t = ter[i];
      if (!free(x, y) || noReed.includes(t)) continue;
      if (nearWater(x, y, 1) && hash2(x, y, 41) < 0.22 && !nearRoad(x, y, 2)) addDecor('reed', x, y);
    }
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const i = idx(x, y); if (ter[i] !== T.WATER || taken.has(y * MW + x)) continue;
      const z = ZN[zon[i] - 1]; if (z !== 'rawa' && z !== 'kolam' && z !== 'danau' && z !== 'sungai') continue;
      if (dist[i] >= 1 && dist[i] <= 3 && hash2(x, y, 55) < (z === 'rawa' ? 0.12 : 0.045)) { place({ kind: 'lily', x: x * TS + 4, y: y * TS + 6, v: Math.floor(hash2(x, y, 3) * 3), fp: null, water: true }); }
    }
    if (id === 'pemula') {
      [[109, 17], [110, 17], [111, 17]].forEach(([x, y], k) => { if (k !== 1) place({ kind: 'bush', x: x * TS + 4, y: (y + 1) * TS, v: k, fp: null }); });
      place({ kind: 'bush', x: 109 * TS + 4, y: 14 * TS + 8, v: 1, fp: null }); place({ kind: 'bush', x: 111 * TS + 4, y: 14 * TS + 8, v: 2, fp: null });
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
  function move(e, dx, dy) {
    let moved = false;
    if (dx && !boxBlocked(e.x + dx, e.y)) { e.x += dx; moved = true; }
    if (dy && !boxBlocked(e.x, e.y + dy)) { e.y += dy; moved = true; }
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
  const build0 = () => { load(curMap); };

  return {
    TS, MW, MH, T, ZN, ZI, AREAS, AI, MAPS,
    build: build0, load, mapOfLoc: (l) => LOCMAP[l] || 'pemula', mapInfo: (id) => MI[id],
    get cur() { return curMap; },
    tileAt, zoneAt, areaAt, secretAt, move, castTarget, nearestInter, checkHidden, shoreSpot, boxBlocked,
    get ter() { return ter; }, get zon() { return zon; }, get are() { return are; }, get sol() { return sol; }, get dist() { return dist; },
    get objs() { return objs; }, get inter() { return inter; }, get spawn() { return spawn; }, get hidden() { return hidden; }, get reach() { return reach; },
    hash2, vnoise,
  };
})();
