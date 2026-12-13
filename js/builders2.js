'use strict';
/* ============================================================
   BUILDER KHUSUS: MIE AYAM (GREATEST) — kanvas 128×128 (sprite paling detail)
   Lapisan depan : ikan emas berjengger ayam jago dengan ekor "mie" yang melambai.
   Lapisan latar : mangkuk ayam jago porselen, mie keriting, ayam kecap, pangsit
                   goreng, bakso, sawi, daun bawang, bawang goreng, sambal,
                   kuah berminyak, uap panas, dan sinar matahari merah-emas.
   ============================================================ */
(function () {
  const { clamp, makeRamp, hex2rgb } = PA;
  const B = PA.builders;
  const ramp = (list) => list.map(hex2rgb);

  /* jengger & pial ayam jago untuk ikan */
  PA.DECOR.comb = function (k) {
    const { g, x0, L, topY, botY } = k;
    const pc = g.part('comb', ramp(['#5a0612', '#a3101f', '#df2a33', '#ff6450', '#ffb4a0']), 'vol', { top: 'light' });
    const cx0 = x0 + Math.round(L * 0.7);
    const xs = [0, 4, 8, 12, 15].map((d) => cx0 + d);
    const hs = [3.2, 5.4, 6.4, 5.2, 3.0];
    xs.forEach((x, i) => {
      const ty = topY[clamp(x, 0, topY.length - 1)];
      if (ty == null) return;
      const cy = ty - hs[i] * 0.55, ry = hs[i], rx = 2.6;
      g.fill(pc, (px, py) => ((px - x) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1, (px, py) => {
        const nx = (px - x) / rx, ny = (py - cy) / ry;
        const l = -0.55 * nx - 0.65 * ny + 0.5;
        return l > 0.85 ? 4 : l > 0.45 ? 3 : l > 0.0 ? 2 : l > -0.5 ? 1 : 0;
      });
    });
    // pial di bawah dagu
    const wx = x0 + L - 5, wy = botY[clamp(wx, 0, botY.length - 1)];
    if (wy != null) {
      g.fill(pc, (px, py) => ((px - wx) / 2.4) ** 2 + ((py - (wy + 3)) / 4.2) ** 2 <= 1, (px, py) => (px < wx ? 3 : 2) - (py > wy + 5 ? 1 : 0));
    }
  };

  /* sisik berlian halus (jaring tipis) */
  PA.DECOR.diamond = function (k) {
    const { g, x0, L, topY, botY, ids } = k;
    g.mapAcc((x, y, part) => {
      if (part.id !== ids.pBody) return null;
      const u = (x - x0 + 0.5) / L, ta = topY[x], bt = botY[x];
      if (ta == null || u < 0.14 || u > 0.84) return null;
      const v = bt > ta ? (y - ta) / (bt - ta) : 0.5;
      if (v < 0.1 || v > 0.86) return null;
      const a = (x + y) % 6, b = (x - y + 600) % 6;
      if (a === 0 && b === 0) return 1;
      if (a === 0 || b === 0) return v < 0.5 ? 2 : 0;
      return null;
    });
  };
  /* ekor berupa helai mie keriting */
  PA.DECOR.noodletail = function (k) {
    const { g, x0, yc } = k;
    const pm = g.part('ekor_mie', ramp(['#9a5812', '#c8841c', '#f2b838', '#ffd864', '#fff2b0']), 'vol', { top: 'light' });
    const N = 9;
    for (let i = 0; i < N; i++) {
      const a = (i / (N - 1) - 0.5) * 1.5, len = 24 + (i % 3) * 3 + (i === 4 ? 4 : 0), ph = i * 1.3;
      const pts = [];
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const wob = Math.sin(t * 8.5 + ph) * (1 + t * 2.6);
        pts.push([x0 + 1 - t * len * Math.cos(a * 0.9), yc + Math.sin(a) * t * len * 0.95 + wob, 1.7 - t * 0.55]);
      }
      g.brush(pts, pm, (px, py, bx, by, r) => (py < by - r * 0.35 ? 4 : py < by + r * 0.2 ? 3 : py < by + r * 0.7 ? 2 : 1));
    }
  };

  function padGrid(g, W, H, ox, oy) {
    const n = new PA.Grid(W, H);
    n.parts = g.parts; n.acc = g.acc; n.meta = g.meta;
    for (let y = 0; y < g.h; y++)
      for (let x = 0; x < g.w; x++) {
        const s = y * g.w + x, dx = x + ox, dy = y + oy;
        if (dx < 0 || dx >= W || dy < 0 || dy >= H) continue;
        const d = dy * W + dx;
        n.p[d] = g.p[s]; n.a[d] = g.a[s]; n.tov[d] = g.tov[s];
      }
    n.parts.forEach((p) => {
      if (!p) return;
      if (p.rayFrom) p.rayFrom = [p.rayFrom[0] + ox, p.rayFrom[1] + oy];
      if (p.sheen) p.sheen = [p.sheen[0] + ox, p.sheen[1] + oy];
    });
    return n;
  }

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (x, y) => (BAYER[((y | 0) & 3) * 4 + ((x | 0) & 3)] + 0.5) / 16 - 0.5;
  // cahaya dari kiri-atas; l dalam [-1,1] → nada 0..4 dengan dither halus
  const toneL = (l, x, y, dith) => clamp(Math.round(l * 2.1 + 1.55 + bay(x, y) * (dith == null ? 0.75 : dith)), 0, 4);
  const LIGHT = (() => { const a = [-0.5, -0.62, 0.6], n = Math.hypot(...a); return a.map((v) => v / n); })();
  const lam = (nx, ny, nz) => nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];

  B.mieayam = function (sp, name) {
    const W = sp.W || 128, H = sp.H || 128, CX = W / 2;
    const rnd = PA.rng('mieayam-hd-v1');

    /* ======================= IKAN (lapisan depan) ======================= */
    const fsp = Object.assign({
      b: 'fish', L: 68, H: 28, shape: 'fusi', tail: 'none', tl: 27, tw: 0.9,
      dorsal: 'long', dm: 0.5, anal: 'short', pl: 0.36, eye: 3, eyeT: 0.8, eyeV: 0.3, mouthV: 2,
      rp: 14, up: 8, dn: 6, fe: 2,
      ex: ['diamond', 'noodletail', 'comb', 'whisker'],
      c: { body: '#f2a024', belly: '#fff3c4', fin: '#ffd23c', fin2: '#ff7a2a', a1: '#ffe7a0', a2: '#d2551a', ec: '#fffaf0', ep: '#2a0e06' },
    }, sp.fish || {});
    const fish = B.fish(fsp, name);
    const f = fish.ctx;
    const ox = Math.round(CX - (f.x0 + f.L * 0.5)), oy = Math.round(27 - f.yc);
    const g = padGrid(fish.g, W, H, ox, oy);
    const an = fish.g.meta.anim;
    g.meta.anim = { type: 'tail', tailX: an.tailX + ox, tailSpan: an.tailX, amp: 3 };

    /* ======================= LATAR (mangkuk + isi) ======================= */
    const bg = new PA.Grid(W, H);
    const P = (n, list, o) => bg.part(n, ramp(list), 'vol', Object.assign({ top: 'light' }, o || {}));
    const F = (n, hex, o) => bg.flat(n, hex, o);

    /* --- sinar --- */
    // cahaya lembut di belakang mangkuk
    [[60, 0.14], [54, 0.18]].forEach(([r, a], i) => { const gl = F('bg_glow' + i, '#ffe9a0', { alpha: a, noOl: true }); bg.fill(gl, (x, y) => Math.hypot(x - 64, y - 66) <= r); });
    const rayA = F('bg_rayA', '#d41f34'), rayB = F('bg_rayB', '#ff8a24'), rayH = F('bg_rayH', '#ffe9a0');
    const RCX = CX, RCY = 66, tips = [], NR = 20;
    for (let i = 0; i < NR; i++) {
      const th = (i * Math.PI * 2) / NR - Math.PI / 2, long = i % 2 === 0;
      const rt = long ? 64 : 58, ha = long ? 0.2 : 0.16, rb = 40;
      const tip = [RCX + Math.cos(th) * rt, RCY + Math.sin(th) * rt]; tips.push(tip);
      bg.poly([tip, [RCX + Math.cos(th - ha) * rb, RCY + Math.sin(th - ha) * rb], [RCX + Math.cos(th + ha) * rb, RCY + Math.sin(th + ha) * rb]], long ? rayA : rayB);
      bg.line(RCX + Math.cos(th) * 40, RCY + Math.sin(th) * 40, RCX + Math.cos(th) * (rt - 6), RCY + Math.sin(th) * (rt - 6), rayH, 1);
    }
    // medali merah-emas di belakang mangkuk supaya mie kuning menonjol
    const MED = P('medali', ['#3e0618', '#6c0f26', '#9c1a34', '#c82c46', '#ee6a80']);
    const RING = P('medali_emas', ['#6a3c06', '#b07a18', '#eeb42a', '#ffe070', '#fffac8']);
    bg.fill(MED, (x, y) => Math.hypot(x - RCX, y - RCY) <= 47, (x, y) => {
      const d = Math.hypot(x - RCX, y - RCY) / 47; return clamp(Math.round(3.5 - d * 2.7 + bay(x, y) * 0.9 - (y - RCY) / 47 * 0.35), 0, 4);
    });
    bg.fill(RING, (x, y) => { const d = Math.hypot(x - RCX, y - RCY); return d > 47 && d <= 49.6; }, (x, y) => { const a = Math.atan2(y - RCY, x - RCX); return a < -0.4 && a > -2.8 ? 4 : a > 0.4 && a < 2.7 ? 1 : 3; });
    for (let i = 0; i < 24; i++) { const a = (i * Math.PI * 2) / 24 + 0.13; const x = RCX + Math.cos(a) * 44.3, y = RCY + Math.sin(a) * 44.3; bg.px(x, y, RING, 4); }
    // bayangan di lantai
    const shadow = F('bg_shadow', '#2a0a06', { alpha: 0.5, noOl: true });
    bg.ellipse(CX, 122.6, 34, 3.4, shadow);

    /* --- geometri mangkuk --- */
    const RY0 = 82, RX = 46, RYo = 10, RXi = 42, RYi = 8, BD = 34;
    const dx = (x) => Math.abs(x - CX);
    const rimLowO = (x) => { const d = dx(x) / RX; return d >= 1 ? RY0 : RY0 + RYo * Math.sqrt(1 - d * d); };
    const rimUpO = (x) => { const d = dx(x) / RX; return d >= 1 ? RY0 : RY0 - RYo * Math.sqrt(1 - d * d); };
    const lip = (x) => { const d = dx(x) / RXi; return d >= 1 ? RY0 : RY0 + RYi * Math.sqrt(1 - d * d); };
    const bodyBot = (x) => { const d = dx(x) / RX; return d >= 1 ? RY0 : RY0 + BD * Math.sqrt(1 - d * d); };

    const PORC = P('porselen', ['#7e8db0', '#b4c0da', '#e2e9f5', '#f8faff', '#ffffff']);
    const PORCW = P('porselen_in', ['#5a6a92', '#8a98bc', '#b6c2dc', '#dae2f2', '#f4f8ff']);
    const GOLD = P('emas', ['#6a3c06', '#b07a18', '#eeb42a', '#ffe070', '#fffac8']);
    const JADE = P('pita_hijau', ['#08402e', '#17745a', '#2aa578', '#5cd2a0', '#b0f4d4']);
    const BROTH = P('kuah', ['#5a2a06', '#8c4a0e', '#bd7218', '#e8a032', '#ffd978']);
    const NOOD = P('mie', ['#9a5812', '#c8841c', '#efb234', '#ffd662', '#fff2ae']);
    const NOODS = P('mie_kecap', ['#4a200a', '#7a3c10', '#a8601a', '#d08a2e', '#f2bd62']);
    const CHICK = P('ayam', ['#3a1a0a', '#68301a', '#9a4c22', '#c9742e', '#f6b46c']);
    const SAWI = P('sawi', ['#10481a', '#25772c', '#4aa844', '#7fd36a', '#d0f5a4']);
    const SAWIS = P('sawi_batang', ['#4c8a2c', '#7cb84a', '#b0e070', '#d8f6a0', '#f4ffd0']);
    const PANG = P('pangsit', ['#522a0c', '#8a5018', '#c4862e', '#eab252', '#ffe498']);
    const BAKS = P('bakso', ['#6e5e4a', '#9d8a6e', '#c7b392', '#e5d6b6', '#fbf3de']);
    const SCAL = P('daun_bawang', ['#14561a', '#2a8a30', '#54be4a', '#a4ea84', '#e6ffc8']);
    const SHAL = P('bawang_goreng', ['#6a3a0e', '#a8681a', '#d89a2e', '#f3c95c', '#fff0a0']);
    const SAMB = P('sambal', ['#4e0606', '#9a1212', '#d6281a', '#f25c3a', '#ffb494']);
    const ROOS = P('ayam_jago', ['#560a12', '#9a1422', '#d62a30', '#f25a46', '#ffa88e']);
    const ROOT = P('ayam_ekor', ['#0a3a30', '#12705a', '#1fa27e', '#4ed0a4', '#a4f0d0']);
    const ROOB = P('ayam_biru', ['#0a2858', '#16489a', '#2a78d6', '#5eaaf4', '#b8dcff']);
    const LEG = P('kaki', ['#7a4a08', '#c08a14', '#f0b82a', '#ffdc5e', '#fff6b4']);

    /* --- bagian dalam mangkuk, bibir, dinding --- */
    // kuah & dinding dalam (seluruh bukaan)
    bg.fill(BROTH, (x, y) => ((x - CX) / RXi) ** 2 + ((y - RY0) / RYi) ** 2 <= 1, (x, y) => {
      const nx = (x - CX) / RXi, ny = (y - RY0) / RYi; return clamp(Math.round(2.2 - ny * 0.8 + bay(x, y) * 0.7 - nx * 0.4), 0, 4);
    });
    // dinding luar
    bg.fill(PORC, (x, y) => { const d = dx(x); return d <= RX && y > rimLowO(x) - 0.5 && y <= bodyBot(x); }, (x, y) => {
      const nx = (x - CX) / RX, v = clamp((y - RY0) / BD, 0, 1.2);
      const nz = Math.sqrt(Math.max(0.02, 1 - nx * nx));
      const l = lam(nx * 0.95, -0.1 + v * 0.65, nz * 0.85) + 0.1;
      // kilap vertikal di sisi kiri
      if (nx > -0.62 && nx < -0.5 && v > 0.1 && v < 0.8) return 4;
      // pantulan lembut di sisi kanan bawah
      if (nx > 0.62 && nx < 0.74 && v > 0.15 && v < 0.78) return 2 + (bay(x, y) > 0.1 ? 1 : 0);
      return toneL(l, x, y, 0.7);
    });
    // kaki mangkuk (foot ring)
    const footHW = (y) => 14.5 + (y - 112) * 0.3;
    bg.fill(PORCW, (x, y) => y >= 112 && y <= 122.4 && dx(x) <= footHW(y) && y <= 122 - Math.max(0, (dx(x) - 14)) * 0.5 + 0.6 && y >= bodyBot(x) - 4.2, (x, y) => {
      const nx = (x - CX) / 17; const l = -0.5 * nx + 0.45 - (y - 112) * 0.03;
      return clamp(Math.round(l * 2.6 + 2 + bay(x, y) * 0.5), 0, 4);
    });
    bg.fill(PORC, (x, y) => y >= 112 && y <= 122.4 && dx(x) <= footHW(y) - 1.6 && y <= 121 - Math.max(0, (dx(x) - 13)) * 0.45 && y >= bodyBot(x) - 4, (x, y) => {
      const nx = (x - CX) / 17; const l = -0.5 * nx + 0.5 - (y - 112) * 0.045;
      return clamp(Math.round(l * 2.4 + 2.1 + bay(x, y) * 0.5), 0, 4);
    });
    // pita hijau di bawah bibir
    bg.fill(JADE, (x, y) => dx(x) <= RX - 1 && y > rimLowO(x) + 2.4 && y <= rimLowO(x) + 6, (x, y) => {
      const nx = (x - CX) / RX, v = (y - rimLowO(x) - 2.4) / 3.6;
      return clamp(Math.round(2.4 - nx * 1.4 - v * 1.3 + bay(x, y) * 0.5), 0, 4);
    });
    bg.fill(GOLD, (x, y) => dx(x) <= RX - 1 && ((y > rimLowO(x) + 1.3 && y <= rimLowO(x) + 2.4) || (y > rimLowO(x) + 6 && y <= rimLowO(x) + 7)), (x, y) => { const nx = (x - CX) / RX; return clamp(Math.round(3 - nx * 1.3 + bay(x, y) * 0.6), 1, 4); });
    // bibir mangkuk (cincin antara bukaan dalam dan tepi luar)
    const inRimRing = (x, y) => { const o = ((x - CX) / RX) ** 2 + ((y - RY0) / RYo) ** 2 <= 1, i = ((x - CX) / RXi) ** 2 + ((y - RY0) / RYi) ** 2 <= 1; return o && !i; };
    bg.fill(PORC, inRimRing, (x, y) => {
      const nx = (x - CX) / RX, ny = (y - RY0) / RYo; const l = -0.62 * nx - 0.3 * ny + 0.55;
      return clamp(Math.round(l * 2.6 + 2.1 + bay(x, y) * 0.6), 1, 4);
    });
    // garis emas di bibir
    bg.fill(GOLD, (x, y) => { const d = ((x - CX) / (RX - 1.5)) ** 2 + ((y - RY0) / (RYo - 1.2)) ** 2; return d <= 1.02 && d >= 0.9 && ((x - CX) / RX) ** 2 + ((y - RY0) / RYo) ** 2 <= 1; }, (x) => (x < CX ? 3 : 2));

    /* --- gundukan mie --- */
    const bump = (x) => 2.1 * Math.sin(x * 0.43) + 1.5 * Math.sin(x * 0.17 + 1.2) + 0.9 * Math.sin(x * 0.9 + 0.4);
    const domeTop = (x) => { const d = dx(x) / 42; return d >= 1 ? RY0 : RY0 - 38 * Math.pow(1 - d * d, 0.58) + bump(x) * Math.min(1, (1 - d) * 3); };
    const inMound = (x, y) => y >= domeTop(x) && y <= lip(x) - 3.2;
    const moundTone = (x, y) => {
      const t = domeTop(x), h = RY0 - t + 1, d = (x - CX) / 42;
      const ny = clamp(-(y - (RY0 - h * 0.45)) / (h * 0.65), -1, 1);
      const nx = clamp(d, -1, 1), nz = Math.sqrt(Math.max(0.04, 1 - nx * nx * 0.6 - ny * ny * 0.3));
      return lam(nx * 0.9, -ny * 0.9, nz) - 0.12;
    };
    bg.fill(NOOD, inMound, (x, y) => toneL(moundTone(x, y), x, y, 0.5));
    // helai mie keriting: tiga nada (kilau, badan, bayangan) tebal 3 px
    const sx = (x, y) => (bg.get(Math.round(x), Math.round(y)) === NOOD);
    for (let row = 0; row < 15; row++) {
      for (let seg = 0; seg < 3; seg++) {
        const y0 = 46 + row * 3.0 + rnd() * 1.6, x0 = 18 + seg * 27 + rnd() * 18, len = 16 + rnd() * 26, ph = rnd() * 6.28, am = 1.4 + rnd() * 1.9, fq = 0.32 + rnd() * 0.3, sl = (rnd() - 0.5) * 0.5;
        for (let t = 0; t < len; t += 0.5) {
          const x = x0 + t, y = y0 + Math.sin(ph + t * fq) * am + t * sl, xr = Math.round(x), yr = Math.round(y);
          if (!sx(x, y)) continue;
          const base = toneL(moundTone(xr, yr), xr, yr, 0.15);
          bg.px(x, y - 1, NOOD, clamp(base + 2, 0, 4));
          bg.px(x, y, NOOD, clamp(base + 1, 0, 4));
          if (sx(x, y + 1)) bg.px(x, y + 1, NOOD, clamp(base - 1, 0, 4));
          if (sx(x, y + 2)) bg.px(x, y + 2, NOOD, clamp(base - 2, 0, 4));
        }
      }
    }
    // beberapa helai menjuntai melewati bibir mangkuk (kiri & kanan)
    const drape = (x0, y0, dir, k) => {
      const pts = []; for (let t = 0; t <= 1.001; t += 0.07) pts.push([x0 + dir * (Math.sin(t * 2.2) * 5 + k * 1.5 + t * 2), y0 + t * (11 + k * 2.5), 1.5 - t * 0.35]);
      bg.brush(pts, NOOD, (px, py, bx, by) => (px < bx - 0.3 ? 4 : px < bx + 0.6 ? 3 : 2));
    };
    drape(CX - 40, RY0 + 2, -1, 0); drape(CX - 41, RY0 + 1, -1, 1); drape(CX + 40, RY0 + 2, 1, 0); drape(CX + 41, RY0 + 1, 1, 1);
    // minyak kuah: kilau di sekeliling mie bawah
    bg.fill(BROTH, (x, y) => y > lip(x) - 3.2 && y <= lip(x) - 0.2 && dx(x) < RXi - 0.5, (x, y) => (((x * 3 + y) % 7 === 0) ? 4 : ((x + y) % 4 === 0 ? 3 : 2)));
    [[CX - 30, 88.5, 3.2], [CX + 24, 90, 2.6], [CX - 8, 91.4, 2], [CX + 36, 86.8, 1.6]].forEach(([x, y, r]) => { bg.ellipse(x, y, r, 0.9, BROTH, () => 4); });

    /* --- helper bentuk --- */
    const lit = (cx, cy, rx, ry, rot, extra) => (x, y) => {
      const c = Math.cos(rot), s = Math.sin(rot), u = ((x - cx) * c + (y - cy) * s) / rx, v = (-(x - cx) * s + (y - cy) * c) / ry;
      const nz = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      // putar normal kembali ke ruang gambar
      const nx = u * c - v * s, ny = u * s + v * c;
      return toneL(lam(nx, ny, nz) + (extra || 0), x, y, 0.55);
    };
    const eAt = (cx, cy, rx, ry, rot) => (x, y) => {
      const c = Math.cos(rot), s = Math.sin(rot), u = ((x - cx) * c + (y - cy) * s) / rx, v = (-(x - cx) * s + (y - cy) * c) / ry; return u * u + v * v <= 1;
    };
    const ell = (part, cx, cy, rx, ry, rot, extra) => bg.fill(part, eAt(cx, cy, rx, ry, rot || 0), lit(cx, cy, rx, ry, rot || 0, extra));

    /* --- saus kecap di bawah ayam --- */
    bg.fill(NOODS, (x, y) => bg.get(Math.floor(x), Math.floor(y)) === NOOD && ((x - 60) / 22) ** 2 + ((y - 66) / 11) ** 2 <= 1 + Math.sin(x * 0.6) * 0.12, (x, y) => clamp(toneL(moundTone(x, y), x, y, 0.5) - 0 + ((x * 7 + y * 3) % 5 === 0 ? 1 : 0), 0, 4));

    /* --- sawi (kanan belakang) --- */
    const leaf = (cx, cy, len, wid, ang) => {
      const c = Math.cos(ang), s = Math.sin(ang);
      bg.fill(SAWI, (x, y) => {
        const u = ((x - cx) * c + (y - cy) * s) / len, v = (-(x - cx) * s + (y - cy) * c) / wid;
        const w = Math.sin((u + 1) * Math.PI / 2) ** 0.8; return Math.abs(u) <= 1 && Math.abs(v) <= w * (0.95 + 0.12 * Math.sin(u * 7));
      }, (x, y) => {
        const u = ((x - cx) * c + (y - cy) * s) / len, v = (-(x - cx) * s + (y - cy) * c) / wid;
        if (Math.abs(v) < 0.1 && u > -0.7) return 4;                       // tulang daun
        if (Math.abs(Math.abs(v) - Math.abs(u) * 0.5 - 0.25) < 0.07 && Math.abs(u) < 0.8) return 3; // urat
        return toneL(-0.25 * (v) - 0.4 * (u * 0.2) + 0.3 + (v < 0 ? 0.35 : -0.15), x, y, 0.6);
      });
      // batang
      for (let t = -1; t < -0.55; t += 0.04) { const px = cx + c * t * len, py = cy + s * t * len; bg.px(px, py, SAWIS, 3); bg.px(px - s, py + c, SAWIS, 2); }
    };
    leaf(88, 56, 15, 6.6, -0.55); leaf(80, 50, 13, 5.6, -1.0); leaf(93, 63, 11, 5, 0.1);

    /* --- pangsit goreng (kiri belakang) --- */
    const wonton = (cx, cy, s, rot) => {
      const c = Math.cos(rot), sn = Math.sin(rot), ph = cx * 0.7;
      const rr = (u, v) => { const th = Math.atan2(v, u); return 1 + 0.11 * Math.sin(th * 6 + ph) + 0.06 * Math.sin(th * 11 + 1); };
      const inside = (x, y) => {
        const u = ((x - cx) * c + (y - cy) * sn) / s, v = (-(x - cx) * sn + (y - cy) * c) / (s * 0.72);
        // segitiga membulat: sisi bawah lebar, puncak kanan
        const q = Math.hypot(u, v) * (1 + Math.max(0, -u) * 0.12) / rr(u, v);
        return q <= 0.98 && (v > -0.95 + (u + 1) * 0.28 * 0 && Math.abs(v) <= 1.0);
      };
      bg.fill(PANG, inside, (x, y) => {
        const u = ((x - cx) * c + (y - cy) * sn) / s, v = (-(x - cx) * sn + (y - cy) * c) / (s * 0.72);
        let l = -0.55 * u - 0.7 * v + 0.45;
        if (Math.abs(v + u * 0.3) < 0.09) l -= 0.7;                  // lipatan tengah
        if ((Math.floor(x * 0.8 + y * 1.3) % 6) === 0 && (x + y) % 3 === 0) l += 0.7;   // gelembung renyah
        if ((x * 13 + y * 7) % 19 === 0) l -= 0.8;                    // bercak gosong
        if (Math.hypot(u, v) > 0.8) l += (v < 0 ? 0.35 : -0.5);       // tepi
        return toneL(l, x, y, 0.45);
      });
    };
    wonton(36, 66, 12, -0.4); wonton(46, 57, 9.5, 0.5); wonton(27, 74, 8, -0.8);

    /* --- ayam kecap (potongan dadu) --- */
    const chicken = [];
    for (let i = 0; i < 17; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd());
      chicken.push([59 + Math.cos(a) * r * 22, 68 + Math.sin(a) * r * 9, 3.0 + rnd() * 2.6, 2.2 + rnd() * 1.6, rnd() * 3.14]);
    }
    chicken.sort((a, b) => a[1] - b[1]);
    chicken.forEach(([cx, cy, rx, ry, rot]) => {
      if (!inMound(cx, cy) && cy < 88) { if (cy > lip(cx) - 4) return; }
      ell(CHICK, cx, cy, rx, ry, rot, 0.05);
      // kilau saus
      const hx = cx - rx * 0.4, hy = cy - ry * 0.5; bg.px(hx, hy, CHICK, 4); bg.px(hx + 1, hy, CHICK, 4);
      bg.px(hx, hy + 1, CHICK, 3); bg.px(hx + 2, hy, CHICK, 3);
      bg.px(cx + rx * 0.2, cy + ry * 0.4, CHICK, 1);
    });

    /* --- bakso --- */
    const bakso = (cx, cy, r) => {
      ell(BAKS, cx, cy, r, r, 0, 0.12);
      for (let i = 0; i < 7; i++) { const a = rnd() * 6.283, d = rnd() * r * 0.7; bg.px(cx + Math.cos(a) * d, cy + Math.sin(a) * d + 1, BAKS, 1); }
      bg.px(cx - r * 0.42, cy - r * 0.5, BAKS, 4); bg.px(cx - r * 0.42 + 1, cy - r * 0.5, BAKS, 4); bg.px(cx - r * 0.42, cy - r * 0.5 + 1, BAKS, 3);
    };
    bakso(84, 74, 6.8); bakso(73, 81, 5.6);

    /* --- sambal (kiri depan) --- */
    ell(SAMB, 48, 81, 8.4, 4.0, 0.08, 0.15);
    ell(SAMB, 53, 79.6, 4.6, 2.8, -0.2, 0.2);
    ell(SAMB, 43.5, 80.2, 3.6, 2.4, 0.3, 0.05);
    [[45, 79.6], [50, 81.6], [53.5, 78.6], [47, 83], [41.5, 81]].forEach(([x, y], i) => { bg.px(x, y, SAMB, i % 2 ? 4 : 3); bg.px(x + 1, y, SAMB, 2); });
    [[46.5, 78.6], [51, 80.2], [49, 77.4], [44, 82]].forEach(([x, y]) => bg.px(x, y, SHAL, 4));

    /* --- daun bawang --- */
    for (let i = 0; i < 20; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd());
      const x = 62 + Math.cos(a) * r * 34, y = 70 + Math.sin(a) * r * 17;
      if (y < domeTop(x) + 3 || y > lip(x) - 4) continue;
      const rx = 1.6 + rnd() * 0.9, ry = 1.0 + rnd() * 0.5, rot = rnd() * 3.14;
      bg.fill(SCAL, eAt(x, y, rx, ry, rot), (px, py) => { const q = ((px - x) ** 2 + (py - y) ** 2) / (rx * rx); return q < 0.28 ? 4 : q < 0.7 ? 3 : 1; });
    }
    // irisan panjang
    for (let i = 0; i < 6; i++) { const x = 30 + rnd() * 62, y = 62 + rnd() * 22; if (y > lip(x) - 4 || y < domeTop(x) + 3) continue; const a = rnd() * 3.14; bg.line(x, y, x + Math.cos(a) * 4, y + Math.sin(a) * 2, SCAL, 1, 3); bg.px(x, y, SCAL, 4); }

    /* --- bawang goreng --- */
    for (let i = 0; i < 64; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd());
      const x = 62 + Math.cos(a) * r * 38, y = 66 + Math.sin(a) * r * 20;
      if (y < domeTop(x) + 2 || y > lip(x) - 3.5) continue;
      const t = rnd() < 0.35 ? 4 : rnd() < 0.6 ? 3 : 2;
      bg.px(x, y, SHAL, t); if (rnd() < 0.5) bg.px(x + 1, y, SHAL, t - 1 < 0 ? 0 : t - 1);
    }

    /* --- hiasan ayam jago di dinding mangkuk --- */
    const rcx = CX, rcy = 106;
    // ekor tiga warna
    bg.brush([[rcx - 7, rcy + 2, 1.5], [rcx - 12, rcy - 3, 1.6], [rcx - 13, rcy - 9, 1.2]], ROOT, (px, py, bx, by) => (py < by ? 3 : 2));
    bg.brush([[rcx - 6, rcy + 3, 1.4], [rcx - 13, rcy + 1, 1.5], [rcx - 17, rcy - 4, 1.1]], ROOB, (px, py, bx, by) => (py < by ? 3 : 2));
    bg.brush([[rcx - 6, rcy + 1, 1.3], [rcx - 10, rcy - 6, 1.4], [rcx - 8, rcy - 11, 1.0]], ROOS, (px, py, bx, by) => (py < by ? 3 : 2));
    // badan
    bg.fill(ROOS, (x, y) => ((x - rcx) / 7.4) ** 2 + ((y - rcy) / 5.4) ** 2 <= 1, (x, y) => { const nx = (x - rcx) / 7.4, ny = (y - rcy) / 5.4; return toneL(lam(nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))) + 0.1, x, y, 0.5); });
    // sayap
    bg.fill(ROOB, (x, y) => ((x - (rcx - 1)) / 4.2) ** 2 + ((y - (rcy + 0.6)) / 2.6) ** 2 <= 1, (x, y) => ((y - rcy) < 0.2 ? 3 : 2));
    // leher pendek & kepala
    bg.brush([[rcx + 4.2, rcy - 1.6, 2.8], [rcx + 6.2, rcy - 4.4, 2.5]], ROOS, (px, py, bx) => (px < bx ? 3 : 2));
    bg.ellipse(rcx + 7.4, rcy - 6.6, 2.8, 2.7, ROOS, (x, y) => (y < rcy - 7 ? 3 : 2));
    // jengger, paruh, mata, pial
    [[rcx + 6, rcy - 9.4], [rcx + 7.8, rcy - 10.2], [rcx + 9.4, rcy - 9.2]].forEach(([x, y]) => bg.ellipse(x, y, 1.3, 1.3, ROOS, () => 4));
    bg.poly([[rcx + 9.8, rcy - 7.4], [rcx + 13.4, rcy - 6.4], [rcx + 10, rcy - 5.4]], LEG, () => 3);
    bg.px(rcx + 8, rcy - 7.1, CHICK, 0);
    bg.px(rcx + 10, rcy - 4.6, ROOS, 1); bg.px(rcx + 10, rcy - 3.6, ROOS, 2);
    // kaki
    [[-1, 0], [2, 0]].forEach(([o]) => { bg.line(rcx + o + 0.5, rcy + 5, rcx + o + 0.5, rcy + 8.6, LEG, 1, 3); bg.line(rcx + o - 1.4, rcy + 8.8, rcx + o + 2, rcy + 8.8, LEG, 1, 2); });
    // daun hias di kiri & kanan
    // untaian titik emas di bawah pita hijau
    for (let x = CX - 40; x <= CX + 40; x += 4.2) {
      const y = rimLowO(x) + 9.6;
      if (dx(x) > RX - 6 || y > bodyBot(x) - 6) continue;
      if (dx(x) < 17) continue;
      bg.px(x, y, GOLD, x < CX ? 4 : 3); bg.px(x + 1, y, GOLD, x < CX ? 3 : 2);
    }
    // daun hias kecil mengapit ayam jago
    const lf = (x0, y0, dir, ang) => {
      const c = Math.cos(ang), sn = Math.sin(ang), len = 6.2, w = 2.2;
      bg.fill(ROOT, (x, y) => { const xx = (x - x0) * dir; const u = (xx * c + (y - y0) * sn) / len - 0.5, v = (-xx * sn + (y - y0) * c) / w; return u * u * 4 + v * v <= 1; },
        (x, y) => { const v = (-(x - x0) * dir * sn + (y - y0) * c); return v < -0.5 ? 3 : v > 0.8 ? 1 : 2; });
    };
    lf(CX - 15, 109, -1, -0.5); lf(CX - 15, 111, -1, 0.25); lf(CX + 17, 109, 1, -0.5); lf(CX + 17, 111, 1, 0.25);
    // garis tipis emas dekat kaki
    bg.fill(GOLD, (x, y) => dx(x) < 36 && Math.abs(y - (bodyBot(x) - 4.2)) < 0.55 && bodyBot(x) - 4.2 > rimLowO(x) + 12, (x) => (x < CX ? 3 : 2));

    /* --- tinta tepi internal: pisahkan topping dari latar --- */
    const ink = [BAKS, PANG, SAWI, SAMB, SCAL, ROOS, ROOT, ROOB, CHICK];
    const snap = bg.p.slice();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, id = snap[i];
      if (ink.indexOf(id) < 0) continue;
      const n = [snap[i - 1], snap[i + 1], snap[i - W], snap[i + W]];
      if (n.some((q) => q && q !== id && ink.indexOf(q) < 0 || q === 0)) bg.tov[i] = id === CHICK ? 2 : 1;
    }

    /* --- animasi latar: kilau sinar, uap panas, percikan --- */
    const ofs = PA.MARGIN + 1;
    const steam = [[104, 0.0, 66], [112, 2.1, 52], [16, 3.0, 70], [9, 4.6, 56]];
    const bgFrame = function (buf, res, k, n) {
      const W2 = res.w, A = res.parts.findIndex((p) => p && p.name === 'bg_rayA'), Bi = res.parts.findIndex((p) => p && p.name === 'bg_rayB');
      if (k % 2 === 1) {
        const ca = res.parts[A].color, cb = res.parts[Bi].color;
        for (let i = 0; i < res.pp.length; i++) {
          if (res.tt[i] === 9) continue;
          const pid = res.pp[i], c = pid === A ? cb : pid === Bi ? ca : null;
          if (c) { buf[i * 4] = c[0]; buf[i * 4 + 1] = c[1]; buf[i * 4 + 2] = c[2]; }
        }
      }
      const put = (x, y, c, a) => {
        if (x < 0 || y < 0 || x >= W2 || y >= res.h) return;
        const i = (y * W2 + x) * 4;
        if (a >= 255) { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255; return; }
        const da = buf[i + 3] / 255, aa = a / 255, oa = aa + da * (1 - aa);
        for (let q = 0; q < 3; q++) buf[i + q] = (c[q] * aa + buf[i + q] * da * (1 - aa)) / oa;
        buf[i + 3] = oa * 255;
      };
      // uap naik dari gundukan mie
      steam.forEach(([x0, ph, yb], si) => {
        const phase = ph + (k * Math.PI * 2) / n;
        for (let y = yb; y > yb - 46; y--) {
          const t = (yb - y) / 46, xx = x0 + Math.sin(y * 0.24 + phase) * (2 + t * 3.2);
          const a = Math.round(170 * (1 - t) * (0.55 + 0.45 * Math.sin(si + y * 0.1 + k)));
          if (a < 12) continue;
          const px = Math.round(xx) + ofs, py = y + ofs;
          put(px, py, [255, 250, 240], a); put(px + 1, py, [255, 250, 240], Math.round(a * 0.7));
          if (t < 0.7) put(px - 1, py, [255, 250, 240], Math.round(a * 0.35));
        }
      });
      // percikan di ujung sinar
      for (let j = 0; j < 5; j++) {
        const idx = (3 * k + 4 * j) % NR, t = tips[idx], sx0 = Math.round(t[0]) + ofs, sy0 = Math.round(t[1]) + ofs;
        put(sx0, sy0, [255, 255, 255], 255);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => put(sx0 + a, sy0 + b, [255, 242, 176], 235));
      }
    };
    return { g, bg, bgFrame };
  };
})();
