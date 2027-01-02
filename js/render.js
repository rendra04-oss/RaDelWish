'use strict';
/* ============================================================
   RADELWISH MANIA — renderer dunia terbuka TOP-DOWN
   (kanvas resolusi rendah, skala bulat; tanah di-bake per chunk 64px)
   ============================================================ */
PA.Render = (function () {
  const { clamp, lerp } = PA;
  const D = PA.D, Wd = PA.World, TS = Wd.TS, MW = Wd.MW, MH = Wd.MH, T = Wd.T;
  const GUV = () => { // resolusi dasar tanah/air: sesuai tingkat grafis, tapi tidak melebihi kerapatan piksel layar (menggambar lebih rapat dari layar hanya membuang CPU)
    let sc = 3; try { sc = Math.floor(baseScale() * dprNow()); } catch (e) { /* belum siap: pakai tebakan */ }
    return Math.max(1, Math.min(PA.Perf ? PA.Perf.lv().gu : 2, sc));
  }, DX8 = [1, 1, 0, -1, -1, -1, 0, 1], DY8 = [0, 1, 1, 1, 0, -1, -1, -1], NW = 8, WPX = MW * TS, HPX = MH * TS, CH = 64, CX = WPX / CH, CY = HPX / CH;
  const hx = PA.hex2rgb;
  let hd = null, hg = null, hdOn = false, hsx = 0, hsy = 0;
  let cv, ctx, W = 320, H = 180, Q = 1, SC = 3, TT = 0, shake = 0;
  const cam = { x: 0, y: 0 }, camF = { x: 0, y: 0 }; // cam = posisi bulat untuk menggambar, camF = posisi halus
  let parts = [], rings = [], catchAnim = null, lastBob = null;
  const sil = new Map(), fishIc = {};
  let ter, zon, dist;

  const css = (c, a) => (a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const ihash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  /* value-noise cepat (tabel 256x256) */
  const NT = new Float32Array(65536);
  (function () { const r = PA.rng('rdw-noise-v2'); for (let i = 0; i < 65536; i++) NT[i] = r(); })();
  function vn(x, y, sc, off) {
    x = x / sc + off * 13.37; y = y / sc + off * 7.77;
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const i0 = xi & 255, i1 = (xi + 1) & 255, j0 = (yi & 255) << 8, j1 = ((yi + 1) & 255) << 8;
    const a = NT[j0 + i0], b = NT[j0 + i1], c = NT[j1 + i0], d = NT[j1 + i1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /* ---------- palet medan ---------- */
  const hxs = (a) => a.map(hx);
  const TP = {};
  TP[T.GRASS] = hxs(['#2c7436', '#3c8a3e', '#4c9f48', '#60b356', '#7ccb68']);
  TP[T.FOREST] = hxs(['#1c5632', '#276a3a', '#358044', '#449450', '#58aa60']);
  TP[T.SAND] = hxs(['#b89e66', '#cdb57e', '#dfca96', '#ecdcae', '#f8eec8']);
  TP[T.SNOW] = hxs(['#a6bcd6', '#c6d8e8', '#dce9f5', '#eef6fc', '#ffffff']);
  TP[T.ASH] = hxs(['#2a262a', '#3a363a', '#4a444a', '#5c565a', '#726c70']);
  TP[T.MUD] = hxs(['#30321c', '#40422a', '#525630', '#646a3a', '#788046']);
  TP[T.CLOUD] = hxs(['#c4b8e6', '#d8cef2', '#eae4fa', '#f8f2ff', '#ffffff']);
  TP[T.VOID] = hxs(['#10081e', '#1a0e30', '#241442', '#301a56', '#40226c']);
  TP[T.CAVE] = hxs(['#18263a', '#223648', '#2e465a', '#3a586e', '#4a6c84']);
  TP[T.STAR] = hxs(['#10103a', '#181850', '#222264', '#2c2c7a', '#3a3a92']);
  TP[T.ABYSS] = hxs(['#0a262c', '#103840', '#184852', '#205a66', '#2a6e7e']);
  TP[T.PETAL] = hxs(['#7a8a4a', '#8c9c58', '#a0ae68', '#b8c47c', '#d0daa0']);
  TP[T.PATH] = hxs(['#9c8054', '#b09464', '#c4a874', '#d4b884', '#e4c898']);
  TP[T.CLIFF] = hxs(['#363646', '#4a4a58', '#5e5e72', '#767a8e', '#9496ac']);
  TP[T.WET] = hxs(['#86764e', '#98885e', '#aa9a6c', '#bcac7c', '#cebe8e']);
  const WOODP = hxs(['#54381f', '#6a4829', '#805c36', '#966f44', '#aa8452']);
  const GRASSDET = [[255, 150, 176], [255, 220, 110], [235, 235, 255], [190, 160, 255]];

  /* warna air per zona: [dangkal, dalam, buih, kilau] */
  const WZ = {
    danau: ['#72d4d6', '#2a78a6', '#ffffff', '#e8ffff'], kolam: ['#7edccb', '#2e8c98', '#ffffff', '#eaffff'], sungai: ['#7acad8', '#2c76a0', '#ffffff', '#e8ffff'],
    rawa: ['#78a35c', '#2e4a2a', '#d6e8b0', '#c8e090'], teluk: ['#7ae8e0', '#2894c6', '#ffffff', '#ffffff'], karang: ['#70f0e0', '#1ea6d0', '#ffffff', '#fff8f0'],
    laut: ['#52b4ea', '#1a58a0', '#ffffff', '#e0f4ff'], dalam: ['#3078c0', '#08245e', '#bcd8ff', '#9cc8ff'], beku: ['#d2f0fb', '#78b6de', '#ffffff', '#ffffff'],
    magma: ['#ffba44', '#c0301a', '#ffd070', '#fff0a0'], langit: ['#d4eaff', '#8ca6f0', '#ffffff', '#fff4ff'], hampa: ['#6a3a9a', '#180a2e', '#b070f0', '#ff80a0'],
    sakura: ['#9ee0e8', '#3a8aa8', '#ffffff', '#ffe8f2'],
    gua: ['#5cf2e2', '#1a7a98', '#d8fffa', '#ffffff'], bintang: ['#5c5ccc', '#12123a', '#a8a8ff', '#ffffff'], palung: ['#1c7c8a', '#02121a', '#58c8d0', '#a0ffff'],
  };
  const ZP = Wd.ZN.map((z) => { const a = WZ[z] || WZ.danau; return { sh: hx(a[0]), dp: hx(a[1]), fo: hx(a[2]), hi: hx(a[3]), z }; });
  let wsh, wdp, distF;

  /* ============================================================
     CHUNK: bake tanah + air (sekali per chunk, malas)
     ============================================================ */
  const chunks = new Array(CX * CY);
  const PADN = 4, SZ = CH + PADN * 2, tt = new Uint8Array(SZ * SZ);
  function prepWater() {
    ter = Wd.ter; zon = Wd.zon; dist = Wd.dist;
    const N = MW * MH; wsh = new Float32Array(N * 3); wdp = new Float32Array(N * 3); distF = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      distF[i] = ter[i] === T.WATER ? Math.min(dist[i], 9) : 0;
      if (ter[i] === T.WATER && zon[i]) { const z = ZP[zon[i] - 1]; wsh[i * 3] = z.sh[0]; wsh[i * 3 + 1] = z.sh[1]; wsh[i * 3 + 2] = z.sh[2]; wdp[i * 3] = z.dp[0]; wdp[i * 3 + 1] = z.dp[1]; wdp[i * 3 + 2] = z.dp[2]; }
    }
    blurZones();
  }
  /* kaburkan warna zona antar tile AIR saja (2 lintasan, radius 2) supaya batas laut/laut dalam/zona elips jadi gradasi, bukan garis tegas */
  function blurZones() {
    const N = MW * MH, isW = new Uint8Array(N), tmp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) isW[i] = ter[i] === T.WATER && zon[i] ? 1 : 0;
    const pass = (A, horiz, R) => {
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
        const i = y * MW + x; if (!isW[i]) continue;
        let n = 0, r = 0, g = 0, b = 0;
        for (let k = -R; k <= R; k++) {
          const xx = horiz ? x + k : x, yy = horiz ? y : y + k; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue;
          const j = yy * MW + xx; if (!isW[j]) continue; n++; r += A[j * 3]; g += A[j * 3 + 1]; b += A[j * 3 + 2];
        }
        tmp[i * 3] = r / n; tmp[i * 3 + 1] = g / n; tmp[i * 3 + 2] = b / n;
      }
      for (let i = 0; i < N; i++) if (isW[i]) { A[i * 3] = tmp[i * 3]; A[i * 3 + 1] = tmp[i * 3 + 1]; A[i * 3 + 2] = tmp[i * 3 + 2]; }
    };
    [wsh, wdp].forEach((A) => { for (let it = 0; it < 2; it++) { pass(A, true, 2); pass(A, false, 2); } });
  }
  function terrAt(wx, wy) {
    if (wx < 0 || wy < 0 || wx >= WPX || wy >= HPX) return T.WATER;
    const t0 = ter[(wy >> 3) * MW + (wx >> 3)];
    if (t0 === T.WOOD) return T.WOOD;
    const ox = (vn(wx, wy, 7, 71) - 0.5) * 5 + (vn(wx, wy, 2.6, 72) - 0.5) * 2.2;
    const oy = (vn(wx, wy, 7, 73) - 0.5) * 5 + (vn(wx, wy, 2.6, 74) - 0.5) * 2.2;
    let tx = Math.floor((wx + ox) / 8), ty = Math.floor((wy + oy) / 8);
    tx = tx < 0 ? 0 : tx >= MW ? MW - 1 : tx; ty = ty < 0 ? 0 : ty >= MH ? MH - 1 : ty;
    const t = ter[ty * MW + tx];
    return t === T.WOOD ? t0 : t;
  }
  const isWoodAt = (tx, ty) => tx >= 0 && ty >= 0 && tx < MW && ty < MH && ter[ty * MW + tx] === T.WOOD;
  const CONT = { [T.GRASS]: 1, [T.FOREST]: 1, [T.SAND]: 1, [T.WET]: 1, [T.PATH]: 1, [T.SNOW]: 1 };
  function landRGB(t, wx, wy, edge, below) {
    const pal = TP[t] || TP[T.GRASS];
    const n1 = vn(wx, wy, 7, 3), n2 = vn(wx, wy, 3.2, 5), h = ihash(wx, wy, 1), h2 = ihash(wx, wy, 2);
    let v = n1 * 0.82 + n2 * 0.18;
    if (t === T.FOREST) v -= 0.06;
    if (CONT[t]) { // tanah/rumput bersih & halus: piksel acak dijarangkan agar berkesan clean HD dan ringan
      let vv = v;
      if (t === T.GRASS || t === T.FOREST) vv += (vn(wx, wy, 32, 13) - 0.5) * 0.18;
      const q = Math.max(0, Math.min(1, (vv - 0.2) / 0.6)) * 2, qi = q >= 2 ? 1 : q | 0, qf = q - qi, ca = pal[1 + qi], cb = pal[2 + qi];
      let col = [ca[0] + (cb[0] - ca[0]) * qf, ca[1] + (cb[1] - ca[1]) * qf, ca[2] + (cb[2] - ca[2]) * qf];
      if (t === T.GRASS || t === T.FOREST) {
        const bl = vn(wx * 0.5, wy * 1.4, 5.5, 11);
        if (bl > 0.74) col = mixc(col, pal[4], Math.min(0.35, (bl - 0.74) * 1.4)); else if (bl < 0.26) col = mixc(col, pal[0], Math.min(0.3, (0.26 - bl) * 1.2));
        if (h2 < 0.0025) col = mixc(col, pal[0], 0.35);
        else if (h2 > 0.9985 && t === T.GRASS) col = GRASSDET[(wx + wy) & 3];
      } else if (t === T.SAND || t === T.WET) {
        if (Math.sin(wy * 0.7 + n1 * 6) > 0.96) col = mixc(col, pal[4], 0.24);
        if (h2 < 0.002) col = mixc(col, pal[0], 0.28);
      } else if (t === T.PATH) {
        if (vn(wx * 0.6, wy * 0.6, 3.8, 19) > 0.86) col = mixc(col, pal[0], 0.22); // kerikil jarang
        if (h2 < 0.003) col = mixc(col, pal[0], 0.3);
      } else if (t === T.SNOW) {
        if (n1 < 0.28) col = mixc(col, pal[2], 0.38); if (h2 > 0.997) col = pal[4];
      }
      if (edge === 1) { if (t === T.SAND || t === T.PATH) return TP[T.WET][2]; col = mixc(col, pal[0], 0.48); }
      else if (edge === 2) col = mixc(col, pal[0], 0.14);
      return col;
    }
    let tone = v < 0.4 ? 1 : v < 0.57 ? 2 : 3;
    let col = null;
    switch (t) {
      case T.GRASS: case T.FOREST:
        if (h2 < 0.035) tone = 0; else if (h2 > 0.982) tone = 4;
        else if (h2 > 0.9968 && t === T.GRASS) col = GRASSDET[(wx + wy) & 3];
        break;
      case T.SAND: case T.WET:
        if (h2 < 0.02) tone = 0; else if (h2 > 0.985) tone = 4;
        else if (Math.sin(wy * 0.9 + n1 * 9) > 0.93) tone = Math.min(4, tone + 1);
        break;
      case T.SNOW:
        tone = v < 0.34 ? 1 : v < 0.58 ? 3 : 3; if (n1 < 0.3) tone = 2; if (h2 > 0.992) tone = 4; else if (h2 < 0.012) tone = 1;
        break;
      case T.ASH:
        if (Math.abs(vn(wx, wy, 8, 17) - 0.5) < 0.016) col = [200, 78 + (h * 50 | 0), 26]; else if (h2 > 0.9988) col = [255, 150, 50]; else if (h2 < 0.03) tone = 0;
        break;
      case T.MUD:
        if (vn(wx, wy, 6, 21) > 0.72) col = mixc(pal[1], [64, 96, 74], 0.7); else if (h2 < 0.03) tone = 0; else if (h2 > 0.99) tone = 4;
        break;
      case T.CLOUD: if (h2 > 0.985) tone = 4; tone = Math.min(4, Math.max(1, tone + 1)); break;
      case T.VOID:
        if (Math.abs(vn(wx, wy, 9, 23) - 0.5) < 0.017) col = [210, 60 + (h * 40 | 0), 110]; else if (h2 > 0.994) col = [190, 120, 255]; break;
      case T.CAVE:
        if (h2 > 0.992) col = [90, 235, 228]; else if (Math.abs(vn(wx, wy, 7, 25) - 0.5) < 0.014) tone = 4; break;
      case T.STAR:
        if (h2 > 0.992) col = [255, 255, 235]; else if (h2 > 0.975) tone = 4; break;
      case T.PETAL: if (h2 > 0.93) col = h2 > 0.97 ? [255, 214, 228] : [255, 164, 196]; else if (h2 < 0.04) tone = 0; break;
      case T.ABYSS: if (Math.abs(vn(wx, wy, 8, 27) - 0.5) < 0.015) tone = 4; else if (h2 > 0.994) col = [120, 240, 240]; break;
      case T.PATH:
        if (h2 < 0.045) tone = 0; else if (h2 > 0.965) tone = 4; break;
      case T.CLIFF: {
        const s = ihash(wx >> 1, 7, 9); tone = s < 0.3 ? 1 : s < 0.75 ? 2 : 3;
        if ((wy & 7) === 0) tone = Math.max(0, tone - 1);
        if (below) tone = Math.max(0, tone - 1);
        break;
      }
      default: break;
    }
    if (!col) {
      if (edge === 1) { if (t === T.SAND || t === T.PATH) return TP[T.WET][2]; tone = 0; }
      else if (edge === 2 && ((wx + wy) & 1)) tone = Math.max(0, tone - 1);
      col = pal[tone < 0 ? 0 : tone > 4 ? 4 : tone];
    }
    return col;
  }
  function woodRGB(wx, wy) {
    const tx = wx >> 3, ty = wy >> 3;
    const hz = (isWoodAt(tx - 1, ty) + isWoodAt(tx + 1, ty)) >= (isWoodAt(tx, ty - 1) + isWoodAt(tx, ty + 1));
    const u = hz ? wx : wy, v = hz ? wy & 7 : wx & 7;
    const plank = u >> 2, gap = (u & 3) === 3;
    let tone = 2 + (ihash(plank, hz ? ty : tx, 5) < 0.5 ? 0 : 1) - (ihash(plank, 3, hz ? tx : ty) < 0.2 ? 1 : 0);
    if (gap) tone = 0;
    const sideA = hz ? !isWoodAt(tx, ty - 1) : !isWoodAt(tx - 1, ty), sideB = hz ? !isWoodAt(tx, ty + 1) : !isWoodAt(tx + 1, ty);
    if (sideA && v < 1) tone = 4; else if (sideA && v < 2) tone = Math.max(tone, 3);
    if (sideB && v > 6) tone = 0; else if (sideB && v > 5) tone = 1;
    if (!gap && ihash(wx, wy, 8) > 0.97) tone = Math.max(0, tone - 1);
    return WOODP[tone];
  }

  /* ---------- 2.5D/3D Terraform & Elevation (baked, 0 overhead FPS) ---------- */
  function tfHeight(wx, wy, t) {
    if (t === T.WATER) return 0;
    if (t === T.WOOD) return 0.9;
    const base = t === T.CLIFF ? 3.2 : (t === T.SAND || t === T.WET) ? 0.55 : t === T.PATH ? 1.15 : 1.45;
    const hill = (vn(wx, wy, 26, 131) - 0.5) * 1.15 + (vn(wx, wy, 10, 137) - 0.5) * 0.42;
    return Math.max(0.25, base + (t === T.CLIFF ? hill * 0.65 : hill));
  }
  function bake(cx, cy) {
    const X0 = cx * CH, Y0 = cy * CH;
    for (let j = 0; j < SZ; j++) { const wy = Y0 + j - PADN; for (let i = 0; i < SZ; i++) tt[j * SZ + i] = terrAt(X0 + i - PADN, wy); }
    let base = document.createElement('canvas'); base.width = base.height = CH;
    const bctx = base.getContext('2d'), img = bctx.createImageData(CH, CH), d = img.data;
    let hasWater = false, foamD = null, lavaA = null; const hL = new Array(NW).fill(null), wL = new Array(NW).fill(null); const sparks = [];
    for (let j = 0; j < CH; j++) {
      const wy = Y0 + j;
      for (let i = 0; i < CH; i++) {
        const wx = X0 + i, k = (j + PADN) * SZ + (i + PADN), t = tt[k];
        let col;
        const o = (j * CH + i) * 4;
        if (t === T.WOOD) { col = woodRGB(wx, wy); }
        else if (t === T.WATER) {
          hasWater = true;
          // bilinear: kedalaman + warna zona
          const gx = (wx + 0.5) / TS - 0.5, gy = (wy + 0.5) / TS - 0.5;
          let x0 = Math.floor(gx), y0 = Math.floor(gy); const fx = gx - x0, fy = gy - y0;
          let dd = 0, wsum = 0, sr = 0, sg = 0, sb = 0, dr = 0, dg = 0, db = 0;
          for (let q = 0; q < 4; q++) {
            const xx = x0 + (q & 1), yy = y0 + (q >> 1); const w = ((q & 1) ? fx : 1 - fx) * ((q >> 1) ? fy : 1 - fy);
            const cxx = xx < 0 ? 0 : xx >= MW ? MW - 1 : xx, cyy = yy < 0 ? 0 : yy >= MH ? MH - 1 : yy, ti = cyy * MW + cxx;
            dd += (xx < 0 || yy < 0 || xx >= MW || yy >= MH ? 9 : distF[ti]) * w;
            if (ter[ti] === T.WATER && zon[ti]) { wsum += w; sr += wsh[ti * 3] * w; sg += wsh[ti * 3 + 1] * w; sb += wsh[ti * 3 + 2] * w; dr += wdp[ti * 3] * w; dg += wdp[ti * 3 + 1] * w; db += wdp[ti * 3 + 2] * w; }
          }
          if (wsum < 0.001) { const ti = (Math.min(MH - 1, Math.max(0, wy >> 3))) * MW + Math.min(MW - 1, Math.max(0, wx >> 3)); const z = ZP[Math.max(0, zon[ti] - 1)]; sr = z.sh[0]; sg = z.sh[1]; sb = z.sh[2]; dr = z.dp[0]; dg = z.dp[1]; db = z.dp[2]; wsum = 1; }
          sr /= wsum; sg /= wsum; sb /= wsum; dr /= wsum; dg /= wsum; db /= wsum;
          let f = Math.min(1, dd / 13); f = Math.pow(f, 0.8);
          const ff = Math.min(1, Math.max(0, f + (BAY[((j & 3) << 2) | (i & 3)] / 16 - 0.47) * 0.035));
          let r = sr + (dr - sr) * ff, g = sg + (dg - sg) * ff, b = sb + (db - sb) * ff;
          { // kedalaman lebih gelap + variasi warna lembut skala besar + tepi dangkal kehijauan: air tampak punya volume
            const dk = 1 - 0.3 * ff * ff, tv = 1 + (vn(wx, wy, 22, 61) - 0.5) * 0.16 + (vn(wx, wy, 9, 63) - 0.5) * 0.06;
            r *= dk * tv; g *= dk * tv; b *= (1 - 0.14 * ff * ff) * tv;
            if (ff < 0.3) { const k = (0.3 - ff) * 0.45; r += (150 - r) * k * 0.5; g += (215 - g) * k * 0.4; b += (170 - b) * k * 0.3; }
          }
          // bayangan dermaga + tebing pantai 3D (AO & drop shadow dari daratan utara/barat)
          const above = tt[(j + PADN - 3) * SZ + (i + PADN)];
          if (above === T.WOOD) { r *= 0.72; g *= 0.74; b *= 0.8; }
          const n1 = tt[(j + PADN - 1) * SZ + (i + PADN)], n2 = tt[(j + PADN - 2) * SZ + (i + PADN)], w1 = tt[(j + PADN) * SZ + (i + PADN - 1)];
          if (n1 !== T.WATER && n1 !== T.WOOD) {
            // Dinding tepi pulau 3D tepat di bawah garis pantai
            if (n1 === T.CLIFF) { r = r * 0.38 + 44; g = g * 0.38 + 46; b = b * 0.38 + 58; }
            else { r *= 0.50; g *= 0.54; b *= 0.62; }
          } else if (n2 !== T.WATER && n2 !== T.WOOD) {
            r *= 0.78; g *= 0.80; b *= 0.86;
          } else if (w1 !== T.WATER && w1 !== T.WOOD) {
            r *= 0.84; g *= 0.86; b *= 0.90;
          }
          // jarak ke daratan (buih)
          let dl = 9;
          for (let rr = 1; rr <= 3 && dl === 9; rr++) {
            for (let dy = -rr; dy <= rr && dl === 9; dy++) for (let dx = -rr; dx <= rr; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) !== rr) continue;
              const nt = tt[(j + PADN + dy) * SZ + (i + PADN + dx)];
              if (nt !== T.WATER && nt !== T.WOOD) { dl = rr; break; }
            }
          }
          const zi = zon[Math.min(MW * MH - 1, Math.max(0, (Math.min(MH - 1, wy >> 3)) * MW + Math.min(MW - 1, wx >> 3)))] - 1;
          const zp = ZP[Math.max(0, zi)], zid = zp.z;
          // tekstur khas zona
          const nA = vn(wx, wy, 5, 31);
          if (zid === 'magma') { // lahar: aliran pijar, lempeng kerak gelap, dan retakan kuning menyala
            const flow = vn(wx, wy, 11, 41), vein = Math.abs(vn(wx + 3, wy, 9, 43) - 0.5), crust = vn(wx, wy, 13, 47);
            let hot = 0.55 + 0.45 * flow;
            r = 190 + 65 * flow; g = 52 + 96 * flow * flow; b = 20 + 14 * flow;
            if (crust > 0.56) { const k = Math.min(1, (crust - 0.56) / 0.09); r -= (r - 78) * k; g -= (g - 26) * k; b -= (b - 20) * k; hot *= 1 - 0.7 * k; }
            if (vein < 0.045) { const k = 1 - vein / 0.045; r += (255 - r) * k; g += (226 - g) * k; b += (96 - b) * k; hot = Math.max(hot, k); }
            if (!lavaA) lavaA = new Float32Array((CH / 4) * (CH / 4));
            lavaA[(j >> 2) * (CH / 4) + (i >> 2)] += hot / 16;
          }
          else if (zid === 'beku') { if (Math.abs(vn(wx, wy, 7, 43) - 0.5) < 0.014) { r = 250; g = 254; b = 255; } }
          else if (zid === 'rawa') { if (vn(wx, wy, 5, 45) > 0.66) { r *= 0.86; g *= 0.94; b *= 0.82; } }
          else if (zid === 'langit') { if (nA > 0.62) { r = Math.min(255, r + 18); g = Math.min(255, g + 12); b = Math.min(255, b + 8); } }
          else if (zid === 'hampa') { if (ihash(wx, wy, 47) > 0.996) { r = 255; g = 90; b = 130; } }
          else if (zid === 'bintang') { if (ihash(wx, wy, 49) > 0.994) { r = 255; g = 255; b = 240; } }
          if (dl === 1) { r += (255 - r) * 0.1; g += (255 - g) * 0.1; b += (255 - b) * 0.1; }
          if (zid !== 'magma' && zid !== 'beku') { // kaustik (jaring cahaya) di perairan dangkal + pusaran gelap di perairan dalam
            const q1w = (vn(wx, wy, 6, 76) - 0.5) * 9, q2w = (vn(wx, wy, 6, 77) - 0.5) * 9, c1 = Math.abs(vn(wx + q1w, wy + q2w, 7, 71) - 0.5), c2 = Math.abs(vn(wx + 9 - q2w, wy + 5 + q1w, 5, 73) - 0.5), kc = Math.max(0, 1 - Math.min(c1, c2) / 0.03); // koordinat dipelintir agar jaring cahaya tidak kotak-kotak
            if (kc > 0) { const w = kc * 17 * (1 - ff * 0.7); r += w * 0.8; g += w; b += w * 1.05; }
            if (ff > 0.55) { const sw = vn(wx, wy * 1.7, 15, 75); if (sw > 0.6) { const q = (sw - 0.6) * 0.5; r *= 1 - q; g *= 1 - q * 0.8; b *= 1 - q * 0.5; } }
          }
          col = [r, g, b];
          if (dl <= 7 && zid !== 'rawa') { // ombak menyapu pantai: garis buih maju-mundur (periodik, per fase)
            const ofs = (vn(wx, wy, 20, 91) - 0.5) * 5;
            for (let k = 0; k < NW; k++) {
              const sw = 0.5 + 0.5 * Math.sin(k * 6.2832 / NW + ofs), fr = 1.5 + 5 * sw;
              if (dl <= fr + 0.4) { const a = dl >= fr - 1.1 ? Math.round(90 + 110 * vn(wx, wy, 8, 97)) : Math.round(55 * (1 - dl / fr)); if (a > 6) { let h = wL[k]; if (!h) h = wL[k] = new Uint8ClampedArray(CH * CH * 4); h[o] = zp.fo[0]; h[o + 1] = zp.fo[1]; h[o + 2] = zp.fo[2]; h[o + 3] = a; } }
            }
          }
          // buih / kilau
          if (dl <= 3 && zid !== 'rawa') {
            if (!foamD) foamD = new Uint8ClampedArray(CH * CH * 4);
            const sh = vn(wx, wy, 6, 95), a = dl === 1 ? Math.round(95 + 130 * sh) : dl === 2 ? (sh > 0.55 ? ((i + j) & 1 ? 130 : 70) : 0) : (ihash(wx, wy, 51) < 0.2 ? 55 : 0); // buih tidak rata: tepi pantai tidak lagi garis putih kaku
            if (a) { foamD[o] = zp.fo[0]; foamD[o + 1] = zp.fo[1]; foamD[o + 2] = zp.fo[2]; foamD[o + 3] = a; }
          } else if (dl > 3) {
            const ha = ff > 0.85 ? 70 : 118, wr = (vn(wx, wy, 26, 81) - 0.5) * 9, wr2 = (vn(wx, wy, 14, 83) - 0.5) * 6, m2 = Math.min(1, Math.max(0, (vn(wx, wy, 18, 89) - 0.35) / 0.3));
            const m1 = Math.min(1, Math.max(0, (vn(wx, wy * 2.6, 7, 87) - 0.52) / 0.16)); // memecah riak jadi garis-garis pendek
            const d1 = (wx * 0.12 + wy * 0.99 + wr) * 0.52, d2 = (wx * -0.3 + wy * 0.95 + wr2) * 0.9; // riak mendatar + riak halus sedikit miring (periodik)
            for (let k = 0; k < NW; k++) {
              const t = k * 6.2832 / NW, v1 = 0.5 + 0.5 * Math.sin(d1 - t), v2 = 0.5 + 0.5 * Math.sin(d2 - t * 2);
              const q1 = v1 * v1, sv = Math.min(1, q1 * q1 * q1 * m1 * 1.3 + Math.pow(v2, 14) * 0.3 * m2 * m1);
              if (sv > 0.05) { let h = hL[k]; if (!h) h = hL[k] = new Uint8ClampedArray(CH * CH * 4); h[o] = zp.hi[0]; h[o + 1] = zp.hi[1]; h[o + 2] = zp.hi[2]; h[o + 3] = Math.round(ha * sv); }
            }
            if (dl > 3 && ihash(wx, wy, 53) < 0.0045) sparks.push(i, j, ihash(wx, wy, 55), zid === 'magma' ? 1 : zid === 'hampa' ? 2 : zid === 'bintang' ? 3 : 0);
          }
        } else {
          // darat: tepi basah dekat air
          let edge = 0;
          if (t !== T.CLIFF) {
            for (let dy = -2; dy <= 2 && edge !== 1; dy++) for (let dx = -2; dx <= 2; dx++) {
              if (tt[(j + PADN + dy) * SZ + (i + PADN + dx)] === T.WATER) { const dm = Math.max(Math.abs(dx), Math.abs(dy)); if (dm === 1) { edge = 1; break; } edge = 2; }
            }
          }
          const below = t === T.CLIFF && tt[(j + PADN + 2) * SZ + (i + PADN)] !== T.CLIFF;
          col = landRGB(t, wx, wy, edge, below);
          // 2.5D/3D Terraform: hill-shading arah matahari (NW -> SE) + teras kontur + bibir pantai 3D
          {
            const hC = tfHeight(wx, wy, t);
            const tE = tt[(j + PADN) * SZ + (i + PADN + 1)], tW = tt[(j + PADN) * SZ + (i + PADN - 1)];
            const tS = tt[(j + PADN + 1) * SZ + (i + PADN)], tN = tt[(j + PADN - 1) * SZ + (i + PADN)];
            const gx = tfHeight(wx + 2, wy, tE) - tfHeight(wx - 2, wy, tW);
            const gy = tfHeight(wx, wy + 2, tS) - tfHeight(wx, wy - 2, tN);
            let shade = 1.0 - (gx * 0.26 + gy * 0.30);
            // Teras kontur halus (efek lapisan voxel bertingkat)
            const terrBand = Math.abs((hC * 1.8) % 1 - 0.08);
            if (terrBand < 0.075 && t !== T.SAND && t !== T.WET) shade *= 0.85;
            // Highlight bibir utara/barat & bayangan bibir selatan di dekat air / jurang
            if (tN === T.WATER) shade *= 1.16;
            if (tS === T.WATER) shade *= 0.72;
            if (tN === T.CLIFF && t !== T.CLIFF) shade *= 0.72;
            if (tW === T.CLIFF && t !== T.CLIFF) shade *= 0.84;
            shade = shade < 0.54 ? 0.54 : shade > 1.28 ? 1.28 : shade;
            col = [
              Math.min(255, Math.max(0, Math.round(col[0] * shade))),
              Math.min(255, Math.max(0, Math.round(col[1] * shade))),
              Math.min(255, Math.max(0, Math.round(col[2] * shade)))
            ];
          }
          if (t === T.SAND || t === T.PATH || t === T.WET) { // pasir basah tergerus ombak: gelap + riak buih di ujung sapuan
            let ld = 99; const li = j + PADN, lj = i + PADN;
            for (let st = 1; st <= 4 && ld === 99; st++) for (let q = 0; q < 8; q++) {
              const ddx = DX8[q] * st, ddy = DY8[q] * st;
              if (tt[(li + ddy) * SZ + (lj + ddx)] === T.WATER) { ld = st * (q & 1 ? 1.41 : 1); break; }
            }
            if (ld < 99) {
              const ofs = (vn(wx, wy, 20, 91) - 0.5) * 5;
              for (let k = 0; k < NW; k++) {
                const sw = 0.5 + 0.5 * Math.sin(k * 6.2832 / NW + ofs), reach = 4.6 * sw - 0.2;
                if (ld <= reach) { let h = wL[k]; if (!h) h = wL[k] = new Uint8ClampedArray(CH * CH * 4); if (reach - ld < 0.95) { h[o] = 255; h[o + 1] = 255; h[o + 2] = 255; h[o + 3] = 200; } else { h[o] = 62; h[o + 1] = 46; h[o + 2] = 30; h[o + 3] = Math.round(96 * (1 - ld / 6)); } }
              }
            }
          }
        }
        d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
      }
    }
    bctx.putImageData(img, 0, 0);
    const GU = GUV();
    if (GU > 1) { // resolusi dasar 2–3×: haluskan piksel tunggal (death-pixel) & tangga diagonal, lalu pertajam sedikit
      const big = document.createElement('canvas'); big.width = big.height = CH * GU; const bg = big.getContext('2d');
      bg.imageSmoothingEnabled = false; bg.drawImage(base, 0, 0, CH * GU, CH * GU);
      base = big;
    }
    let lava = null;
    if (lavaA) { const n = CH / 4; lava = document.createElement('canvas'); lava.width = lava.height = n; const lc = lava.getContext('2d'), li = lc.createImageData(n, n);
      for (let q = 0; q < n * n; q++) { li.data[q * 4] = 255; li.data[q * 4 + 1] = 196; li.data[q * 4 + 2] = 140; li.data[q * 4 + 3] = Math.round(255 * Math.min(1, lavaA[q])); } lc.putImageData(li, 0, 0); }
    const mk = (arr) => { if (!arr) return null; const c = document.createElement('canvas'); c.width = c.height = CH; c.getContext('2d').putImageData(new ImageData(arr, CH, CH), 0, 0); return c; };
    return { c: base, lava, foam: mk(foamD), hw: hL.map(mk), ws: wL.map(mk), sp: sparks, water: hasWater || wL.some(Boolean) };
  }
  let fbChunk = null;
  function fallbackChunk() {
    if (fbChunk) return fbChunk;
    const c = document.createElement('canvas'); c.width = c.height = CH; const x = c.getContext('2d'); x.fillStyle = '#1f66a8'; x.fillRect(0, 0, CH, CH);
    return (fbChunk = { c, foam: null, h1: null, h2: null, sp: [], water: false });
  }
  /* dunia 320×224 = 1120 chunk: simpan paling banyak CHUNK_CAP, buang yang terjauh dari kamera supaya memori tetap ringan */
  const CHUNK_CAP = (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.deviceMemory || 4) <= 3) ? 90 : 200; let chunkN = 0;
  function clearChunks() { chunks.fill(undefined); chunkN = 0; }
  function evictChunks(cx, cy) {
    const arr = [];
    for (let i = 0; i < chunks.length; i++) if (chunks[i] && chunks[i] !== fbChunk) arr.push([((i % CX) - cx) ** 2 + (((i / CX) | 0) - cy) ** 2, i]);
    arr.sort((a, b) => b[0] - a[0]);
    const drop = arr.length - Math.floor(CHUNK_CAP * 0.78);
    for (let k = 0; k < drop; k++) { chunks[arr[k][1]] = undefined; chunkN--; }
  }
  function chunkAt(cx, cy) {
    const i = cy * CX + cx; let ch = chunks[i]; if (ch) return ch;
    try { ch = bake(cx, cy); } catch (e) { if (window.console) console.error('bake chunk ' + cx + ',' + cy, e); ch = fallbackChunk(); }
    chunks[i] = ch;
    if (ch !== fbChunk && ++chunkN > CHUNK_CAP) evictChunks(cx, cy);
    return ch;
  }

  /* ============================================================
     partikel & efek
     ============================================================ */
  function emit(type, x, y, o) {
    if (PA.G.state.set.reduceFx && type !== 'splash' && type !== 'coin' && type !== 'burst') { if (Math.random() < 0.7) return; }
    parts.push(Object.assign({ type, x, y, vx: 0, vy: 0, life: 1, max: 1, col: '#fff', sz: 1, g: 0 }, o || {}));
    if (parts.length > 900) parts.splice(0, parts.length - 900);
  }
  const rnd = () => Math.random();
  const FX = {
    bubble: (x, y) => emit('p', x, y, { vy: -7 - rnd() * 6, vx: (rnd() - 0.5) * 4, life: 1.1 + rnd(), max: 1.5, col: 'rgba(220,244,255,.9)', sz: 2 }),
    petal: (x, y) => emit('p', x, y, { vx: (rnd() - 0.3) * 10, vy: 5 + rnd() * 6, life: 1.6, max: 1.6, col: rnd() < 0.5 ? '#ffc0d8' : '#ff8eb8', sz: 2 }),
    snow: (x, y) => emit('p', x, y, { vx: (rnd() - 0.5) * 8, vy: 5 + rnd() * 5, life: 1.6, max: 1.6, col: '#f0fbff', sz: 2 }),
    arc: (x, y) => emit('p', x + (rnd() - 0.5) * 12, y + (rnd() - 0.5) * 12, { life: 0.22, max: 0.22, col: rnd() < 0.5 ? '#fff8c0' : '#ffe14a', sz: 2, em: 1 }),
    ember: (x, y) => emit('p', x, y, { vx: (rnd() - 0.5) * 8, vy: -9 - rnd() * 9, life: 1.1, max: 1.1, col: rnd() < 0.5 ? '#ffb040' : '#ff6a2a', sz: 2, em: 1 }),
    star: (x, y) => emit('p', x + (rnd() - 0.5) * 12, y + (rnd() - 0.5) * 12, { vy: -3, life: 1.0, max: 1.0, col: rnd() < 0.5 ? '#fff6c0' : '#c8b8ff', sz: 2, em: 1 }),
    void: (x, y) => emit('p', x + (rnd() - 0.5) * 10, y + (rnd() - 0.5) * 10, { vx: (rnd() - 0.5) * 8, vy: -4, life: 1, max: 1, col: rnd() < 0.5 ? '#ff3b4e' : '#a070ff', sz: 2, em: 1 }),
    foam: (x, y) => emit('p', x, y, { vx: (rnd() - 0.5) * 8, vy: 3, life: 0.6, max: 0.6, col: '#f4fbff', sz: 1 }),
    glint: (x, y) => emit('p', x, y, { life: 0.45, max: 0.45, col: '#ffffff', sz: 2, em: 1 }),
    spark: (x, y) => emit('p', x + (rnd() - 0.5) * 6, y + (rnd() - 0.5) * 6, { vy: -4, life: 0.8, max: 0.8, col: rnd() < 0.5 ? '#fff0a0' : '#ffffff', sz: 2, em: 1 }),
    chili: (x, y) => emit('p', x + (rnd() - 0.5) * 8, y + (rnd() - 0.5) * 6, { vx: (rnd() - 0.5) * 8, vy: -6 - rnd() * 6, life: 0.9, max: 0.9, col: rnd() < 0.5 ? '#ff4a2a' : rnd() < 0.5 ? '#ffd060' : '#c8201a', sz: 2, em: 1 }),
    wisp: (x, y) => emit('p', x, y, { vy: -5, vx: (rnd() - 0.5) * 4, life: 1.2, max: 1.2, col: 'rgba(160,120,240,.85)', sz: 2, em: 1 }),
    none: () => {},
  };
  function ring(x, y, r1, life, col) { rings.push({ x, y, r: 1, r1: r1 || 10, life, max: life, col: col || '#ffffff' }); if (rings.length > 80) rings.shift(); }
  function burst(ri, x, y) {
    const r = D.RAR[ri], col = hx(r.color);
    const n = [0, 8, 12, 20, 30, 44, 58, 72, 84, 110, 190][ri];
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, sp = 14 + rnd() * (22 + ri * 5);
      emit('p', x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 14, g: 30, life: 1.0 + rnd() * (0.6 + ri * 0.15), max: 1.6 + ri * 0.15, col: ri === 10 ? css(PA.hsl2rgb(rnd() * 360, 0.9, 0.62)) : ri === 9 ? (rnd() < 0.5 ? '#ff3b4e' : '#ffd24a') : css(mixc(col, [255, 255, 255], rnd() * 0.5)), sz: ri >= 4 && rnd() < 0.5 ? 2 : 1, em: 1 });
    }
    if (ri >= 3) { ring(x, y, 18 + ri * 3, 0.8, r.color); if (ri >= 6) ring(x, y, 32 + ri * 4, 1.1, r.color); }
  }
  function splash(x, y, n) {
    for (let i = 0; i < (n || 10); i++) emit('p', x, y, { vx: (rnd() - 0.5) * 26, vy: -10 - rnd() * 18, g: 70, life: 0.5, max: 0.5, col: rnd() < 0.5 ? '#e8f8ff' : '#a8d8f0', sz: 1 });
    ring(x, y, 8 + (n || 10) * 0.4, 0.7, '#ffffff');
  }
  function stepParticles(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.life -= dt; if (r.life <= 0) { rings.splice(i, 1); continue; } r.r = 1 + (r.r1 - 1) * (1 - r.life / r.max); }
  }
  function drawParticles(lit) {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]; if (!!p.em !== lit) continue;
      const sx = p.x - cam.x, sy = p.y - cam.y; if (sx < -4 || sy < -4 || sx > W + 4 || sy > H + 4) continue;
      ctx.globalAlpha = clamp(p.life / Math.min(p.max, 0.6), 0, 1); ctx.fillStyle = p.col;
      if (p.halo) { const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.28; ctx.fillRect(Math.round(sx) - 2, Math.round(sy) - 1, p.sz + 4, p.sz + 2); ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 2, p.sz + 2, p.sz + 4); ctx.globalAlpha = a; }
      ctx.fillRect(Math.round(sx), Math.round(sy), p.sz, p.sz);
    }
    ctx.globalAlpha = 1;
  }
  function drawRings() {
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i], sx = r.x - cam.x, sy = r.y - cam.y; if (sx < -60 || sy < -40 || sx > W + 60 || sy > H + 40) continue;
      const a = clamp(r.life / r.max, 0, 1);
      const rx = r.r, ry = r.r * 0.52;
      ctx.save();
      ctx.translate(Math.round(sx) + 0.5, Math.round(sy) + 0.5);
      // Cahaya lembut di dalam riak
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.22;
      ctx.fillStyle = r.col;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.2832); ctx.fill();
      // Cincin luar bercahaya + cincin dalam kontras
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = r.col;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = a * 0.55;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.68, ry * 0.68, 0, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* ============================================================
     cahaya & lingkungan
     ============================================================ */
  const glowC = {};
  function glow(col, r) {
    const key = col + '|' + r; if (glowC[key]) return glowC[key];
    const c = document.createElement('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d'); const rgb = hx(col);
    for (let k = 5; k >= 1; k--) { x.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.1 + (5 - k) * 0.025})`; x.beginPath(); x.ellipse(r, r, r * k / 5, r * k / 5 * 0.82, 0, 0, 6.2832); x.fill(); }
    return (glowC[key] = c);
  }
  const AMB = { gua: [118, 150, 196], hampa: [150, 110, 170], palung: [96, 140, 160], vulkan: [255, 232, 210], rawa: [214, 232, 214], awan: [255, 250, 255], salju: [238, 244, 255], bintang: [86, 92, 160] };
  let amb = [255, 255, 255], ambDark = 0;
  function ambient(dt) {
    const G = PA.G, area = G.area ? G.area.id : 'desa', inRoom = PA.Play.mode === 'aq' || PA.Play.mode === 'int';
    let d = G.daylight();
    if (area === 'bintang') d = Math.min(d, 0.04);
    const night = [74, 92, 156], day = [255, 255, 255];
    let c = mixc(night, day, d);
    const warm = d > 0.02 && d < 0.98 ? Math.max(0, 1 - Math.abs(d - 0.5) * 2.2) : 0;
    if (warm > 0) c = mixc(c, [255, 176, 120], warm * 0.35);
    const rain = G.env.wAmt;
    if (rain > 0.02) { const wk = G.env.wk, T = { rain: [[168, 180, 200], 0.38], snow: [[214, 228, 250], 0.3], heat: [[255, 220, 150], 0.22], sakura: [[255, 214, 232], 0.2], storm: [[96, 108, 138], 0.55] }[wk] || [[168, 180, 200], 0.38]; c = mixc(c, T[0], rain * T[1]); }
    if (AMB[area]) { const a = AMB[area]; c = [c[0] * a[0] / 255, c[1] * a[1] / 255, c[2] * a[2] / 255]; }
    if (inRoom && PA.Aqua) { const t = PA.Aqua.tint(); if (t) c = t; }
    const k = Math.min(1, dt * 2.5);
    amb = [amb[0] + (c[0] - amb[0]) * k, amb[1] + (c[1] - amb[1]) * k, amb[2] + (c[2] - amb[2]) * k];
    ambDark = 1 - (amb[0] + amb[1] + amb[2]) / 765;
  }
  const LIGHTK = { lamp: ['#ffe2a0', 26, -22], crystal: ['#7af0ff', 16, -12], cavegrass: ['#7af0e0', 8, -4], lavarock: ['#ff8a30', 14, -6], ember: ['#ff9a40', 8, -2], startree: ['#ffe890', 18, -14], starflower: ['#fff0a0', 8, -4], voidcrystal: ['#c080ff', 18, -14], voidshard: ['#c080ff', 8, -3], abysscrystal: ['#60f0f0', 18, -12], shrine: ['#9fe8ff', 26, -16], shop: ['#ffd890', 30, -18], salon: ['#ffc0d8', 24, -14], aq: ['#8ae8ff', 34, -20], cloudflower: ['#ffd8f0', 8, -4], mush: ['#ffb0a0', 5, -3] };
  const lights = [], lavaVis = [], glints = [];
  const HERO_Y = -10;
  /* objek pemancar cahaya dikumpulkan sekali per peta, lalu disaring per frame menurut radius cahayanya (tidak muncul mendadak di tepi layar) */
  let litObjs = [], litSrc = null, litN = -1;
  function collectLights() {
    const objs = Wd.objs;
    if (litSrc !== objs || litN !== objs.length) { litSrc = objs; litN = objs.length; litObjs = objs.filter((o) => LIGHTK[o.kind] && !o.water); }
    for (let i = 0; i < litObjs.length; i++) {
      const o = litObjs[i], lk = LIGHTK[o.kind], R = lk[1] * 2.6, y = o.y + lk[2];
      if (o.x < cam.x - R || o.x > cam.x + W + R || y < cam.y - R || y > cam.y + H + R) continue;
      lights.push({ x: o.x, y, gy: o.y - 6, r: lk[1], col: lk[0], k: o.kind });
    }
  }
  /* peta cahaya beresolusi 1/2: warna suasana + kolam cahaya, lalu DIKALIKAN ke layar, jadi lampu memunculkan lagi warna asli di sekitarnya */
  const LMS = 2;
  const POOLC = { lamp: '#ff9a30', shop: '#ffa440', salon: '#ff9c90', lavarock: '#ff7a28', ember: '#ff7a28', mush: '#e0806c', startree: '#f0c050', starflower: '#d0b060', crystal: '#40c8e8', cavegrass: '#30c0a8', abysscrystal: '#30c8c8', aq: '#48c0e0', shrine: '#60c4f0', voidcrystal: '#a850f0', voidshard: '#9048d8', cloudflower: '#e090b8' };
  let lm = null, lg = null;
  const pools = {};
  const softMap = () => (Wd.cur === 'salju' || Wd.cur === 'awan' ? 0.55 : 1); // tanah putih (salju/awan) gampang silau: lampu diredam
  function poolTex(col) {
    if (pools[col]) return pools[col];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), rgb = hx(col), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    const at = (a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
    g.addColorStop(0, at(1)); g.addColorStop(0.3, at(0.85)); g.addColorStop(0.65, at(0.36)); g.addColorStop(1, at(0));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (pools[col] = c);
  }
  function applyLight(inRoom) {
    if (!(amb[0] < 252 || amb[1] < 252 || amb[2] < 252)) return;
    ctx.globalCompositeOperation = 'multiply';
    if (inRoom || (PA.Perf && !PA.Perf.lv().fx)) { ctx.fillStyle = css(amb); ctx.fillRect(-4, -4, W + 8, H + 8); ctx.globalCompositeOperation = 'source-over'; return; }
    const ax = Math.floor((cam.x - 4) / LMS) * LMS, ay = Math.floor((cam.y - 4) / LMS) * LMS, lw = Math.ceil((W + 8) / LMS) + 2, lh = Math.ceil((H + 8) / LMS) + 2;
    if (!lm) { lm = document.createElement('canvas'); lg = lm.getContext('2d'); }
    if (lm.width !== lw || lm.height !== lh) { lm.width = lw; lm.height = lh; }
    lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.fillStyle = css(amb); lg.fillRect(0, 0, lw, lh);
    lg.globalCompositeOperation = 'lighter'; lg.imageSmoothingEnabled = true;
    const dk = clamp(ambDark * 1.6, 0, 1), soft = softMap();
    for (let i = 0; i < lavaVis.length; i += 3) { lg.globalAlpha = 1; lg.drawImage(lavaVis[i], (lavaVis[i + 1] - ax) / LMS, (lavaVis[i + 2] - ay) / LMS, CH / LMS, CH / LMS); }
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i], hero = l.k === 'hero', friend = l.k === 'friend', bob = l.k === 'bob';
      const rad = hero ? 62 : friend ? 40 : bob ? 24 : l.r * 2.5, fl = hero || friend || bob ? 1 : 0.92 + 0.08 * Math.sin(TT * 3 + l.x * 0.7);
      const col = hero || friend ? '#ffac50' : bob ? '#d0b878' : POOLC[l.k] || l.col, a = hero ? 0.8 : friend ? 0.65 : bob ? 0.7 : 0.82;
      const cy = l.gy != null ? (l.y + l.gy) / 2 : l.y;
      lg.globalAlpha = Math.min(1, dk * a * fl * soft);
      lg.drawImage(poolTex(col), (l.x - rad - ax) / LMS, (cy - rad * 0.82 - ay) / LMS, rad * 2 / LMS, rad * 1.64 / LMS);
    }
    lg.globalAlpha = 1; lg.globalCompositeOperation = 'source-over';
    ctx.drawImage(lm, ax - cam.x, ay - cam.y, lw * LMS, lh * LMS); /* tanpa penghalusan: jauh lebih ringan, dan selaras dengan piksel dunia */
    ctx.globalCompositeOperation = 'source-over';
  }
  /* kilau air saat gelap: digambar sesudah pencahayaan supaya berkilat seperti pantulan bulan */
  function drawGlints() {
    if (!glints.length) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#9cc4ff';
    for (let i = 0; i < glints.length; i += 4) { ctx.globalAlpha = glints[i + 2]; ctx.fillRect(glints[i], glints[i + 1], glints[i + 3], 1); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function drawLights() {
    if (PA.Perf && PA.Perf.level() === 0 && (PA.G.env.night || 0) < 0.25) return;
    if (PA.Perf && !PA.Perf.lv().fx) return;
    const dk = clamp(ambDark * 1.5, 0, 1), soft = softMap();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      if (l.k === 'hero' || l.k === 'friend' || l.k === 'bob') continue;
      const always = l.k === 'crystal' || l.k === 'voidcrystal' || l.k === 'abysscrystal' || l.k === 'lavarock' || l.k === 'startree' || l.k === 'starflower' || l.k === 'ember';
      const a = always ? 0.35 + dk * 0.65 : dk; if (a < 0.04) continue;
      const g = glow(l.col, l.r), fl = 0.88 + 0.12 * Math.sin(TT * 3 + l.x * 0.7);
      ctx.globalAlpha = Math.min(1, a * fl * 0.38 * soft * soft); ctx.drawImage(g, Math.round(l.x - cam.x - l.r), Math.round(l.y - cam.y - l.r * 0.82)); // pendar tipis saja: penerangan utama sudah dari peta cahaya
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /* hujan & partikel ambien per area */
  let rain = [], fogT = 0, flakes = [], petals = [], gusts = [], flash = 0, flashT = 8;
  const WSEED = (n, f) => { const a = []; for (let i = 0; i < n; i++) a.push(f(i)); return a; };
  function drawWeather(dt) {
    const G = PA.G, a = G.env.wAmt, wk = G.env.wk;
    if (a > 0.03 && PA.Play.mode === 'world') {
      if (wk === 'rain' || wk === 'storm') {
        const st = wk === 'storm';
        if (!rain.length) rain = WSEED(260, () => ({ x: Math.random() * 1.4, y: Math.random(), v: 0.7 + Math.random() * 0.6 }));
        ctx.fillStyle = st ? 'rgba(190,206,230,.7)' : 'rgba(205,224,244,.6)'; const n = Math.floor((st ? 260 : 140) * a * (PA.Perf ? PA.Perf.partScale() : 1));
        const wind = st ? 0.7 : 0.25, len = st ? 6 : 3;
        for (let i = 0; i < n; i++) { const d = rain[i]; d.y += d.v * dt * (st ? 2.6 : 1.8); d.x -= d.v * dt * wind; if (d.y > 1) { d.y = -0.05; d.x = Math.random() * 1.4; } if (d.x < -0.1) d.x += 1.4; const px = Math.round(d.x * W), py = Math.round(d.y * H); ctx.fillRect(px, py, 1, len); if (st) ctx.fillRect(px - 1, py + len, 1, 2); }
        if (Math.random() < dt * (st ? 55 : 40) * a) { const wx = cam.x + Math.random() * W, wy = cam.y + Math.random() * H; if (Wd.zoneAt(wx, wy)) ring(wx, wy, 5, 0.45, '#ffffff'); }
        if (st) {
          if (!gusts.length) gusts = WSEED(7, () => ({ x: Math.random() * 1.3, y: Math.random(), l: 20 + Math.random() * 40, v: 1.4 + Math.random() }));
          ctx.fillStyle = 'rgba(235,242,255,.22)';
          for (let i = 0; i < gusts.length; i++) { const g = gusts[i]; g.x -= g.v * dt * 1.1 * a; if (g.x < -0.3) { g.x = 1.2; g.y = Math.random(); } ctx.fillRect(Math.round(g.x * W), Math.round(g.y * H), Math.round(g.l), 1); }
          flashT -= dt; if (flashT <= 0) { flash = 1; flashT = 6 + Math.random() * 9; try { PA.Audio.play('thunder'); } catch (e) { /* tanpa suara */ } }
          if (flash > 0.01) { ctx.fillStyle = 'rgba(235,240,255,' + (flash * 0.55).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); flash *= Math.pow(0.04, dt); }
        }
      } else if (wk === 'snow') {
        if (!flakes.length) flakes = WSEED(340, () => ({ x: Math.random(), y: Math.random(), v: 0.06 + Math.random() * 0.12, s: Math.random() < 0.12 ? 3 : Math.random() < 0.7 ? 2 : 1, ph: Math.random() * 6.28 }));
        ctx.fillStyle = '#f6fcff'; const n = Math.floor(flakes.length * a * (PA.Perf ? PA.Perf.partScale() : 1));
        for (let i = 0; i < n; i++) { const d = flakes[i]; d.y += d.v * dt * 0.9; d.x += Math.sin(TT * 0.8 + d.ph) * dt * 0.02 - dt * 0.006; if (d.y > 1.02) { d.y = -0.03; d.x = Math.random(); } if (d.x < 0) d.x += 1; const fx = Math.round(d.x * W), fy = Math.round(d.y * H); ctx.globalAlpha = 0.6 + 0.4 * d.s / 3; ctx.fillRect(fx, fy, d.s, d.s); if (d.s === 3) { ctx.fillRect(fx - 1, fy + 1, 5, 1); ctx.fillRect(fx + 1, fy - 1, 1, 5); } }
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(236,246,255,' + (0.1 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      } else if (wk === 'sakura') {
        if (!petals.length) petals = WSEED(190, () => ({ x: Math.random() * 1.3, y: Math.random(), v: 0.06 + Math.random() * 0.08, ph: Math.random() * 6.28, c: Math.random() < 0.5 ? '#ff9cc2' : Math.random() < 0.5 ? '#ffd0e2' : '#ff6fa6' }));
        const n = Math.floor(petals.length * a * (PA.Perf ? PA.Perf.partScale() : 1));
        for (let i = 0; i < n; i++) { const d = petals[i]; d.y += d.v * dt; d.x -= (0.03 + Math.sin(TT * 0.9 + d.ph) * 0.02) * dt * 1.4; if (d.y > 1.03) { d.y = -0.03; d.x = Math.random() * 1.3; } if (d.x < -0.05) d.x += 1.3; const f = Math.floor((TT * 3 + d.ph) % 2); ctx.fillStyle = d.c; const px = Math.round(d.x * W), py = Math.round(d.y * H); if (f) { ctx.fillRect(px, py, 3, 2); ctx.fillRect(px + 1, py + 2, 1, 1); } else { ctx.fillRect(px, py, 2, 3); ctx.fillRect(px + 2, py + 1, 1, 1); } }
        ctx.fillStyle = 'rgba(255,180,214,' + (0.1 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      } else if (wk === 'heat') {
        // silau matahari + riak panas
        const g = ctx.createRadialGradient(W * 0.86, -H * 0.1, 4, W * 0.86, -H * 0.1, Math.max(W, H) * 0.95);
        g.addColorStop(0, 'rgba(255,240,170,' + (0.62 * a).toFixed(3) + ')'); g.addColorStop(0.5, 'rgba(255,200,110,' + (0.2 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,200,110,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,236,180,' + (0.07 * a).toFixed(3) + ')';
        for (let i = 0; i < 9; i++) { const y = ((i * 53 + TT * 6) % (H + 20)) - 10, off = Math.sin(TT * 1.6 + i * 1.7) * 6; ctx.fillRect(Math.round(off + 10), Math.round(y), Math.max(20, W - 20), 2); }
        if (Math.random() < dt * 3 * a) emit('p', cam.x + Math.random() * W, cam.y + H * (0.4 + Math.random() * 0.6), { vy: -6, vx: (Math.random() - 0.5) * 3, life: 1.6, max: 1.6, col: '#fff2b0', sz: 1 });
      }
    }
    const ar = G.area ? G.area.id : '';
    if (ar === 'rawa' || ar === 'hampa' || ar === 'gua') {
      fogT += dt; ctx.globalAlpha = ar === 'rawa' ? 0.1 : 0.07; ctx.fillStyle = ar === 'hampa' ? '#c08ae0' : ar === 'gua' ? '#a8f0ff' : '#e8f4dc';
      for (let i = 0; i < 6; i++) { const fx = ((fogT * (3 + i) + i * 90) % (W + 160)) - 80, fy = (i * 47 + 20) % H, rw = 60 + i * 12; ctx.beginPath(); ctx.ellipse(Math.round(fx), Math.round(fy), rw, 18 + i * 2, 0, 0, 6.2832); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  }
  let ambT = 0;
  function ambientParts(dt) {
    if (PA.Play.mode !== 'world') return;
    ambT += dt; if (ambT < 0.06) return; ambT = 0;
    const G = PA.G, ar = G.area ? G.area.id : '', night = G.isNight();
    const rx = () => cam.x + Math.random() * W, ry = () => cam.y + Math.random() * H;
    if (ar === 'salju') { if (Math.random() < 0.6) emit('p', rx(), cam.y - 2, { vx: (Math.random() - 0.5) * 6 - 4, vy: 9 + Math.random() * 7, life: H / 9, max: 3, col: '#f4fcff', sz: Math.random() < 0.3 ? 2 : 1 }); }
    else if (ar === 'vulkan') { if (Math.random() < 0.5) emit('p', rx(), cam.y + H + 2, { vx: (Math.random() - 0.5) * 8, vy: -10 - Math.random() * 12, life: 5, max: 3, col: Math.random() < 0.5 ? '#ffb040' : '#ff6a2a', sz: 1, em: 1 }); }
    else if (ar === 'awan') { if (Math.random() < 0.35) emit('p', rx(), ry(), { vx: 3, vy: -2, life: 1.8, max: 1.8, col: Math.random() < 0.5 ? '#ffe0f4' : '#ffffff', sz: 1 }); }
    else if (ar === 'hampa') { if (Math.random() < 0.4) emit('p', rx(), ry(), { vx: (Math.random() - 0.5) * 6, vy: -4, life: 1.8, max: 1.8, col: Math.random() < 0.5 ? '#ff3b4e' : '#a070ff', sz: 1, em: 1 }); }
    else if (ar === 'bintang') { if (Math.random() < 0.5) emit('p', rx(), ry(), { vy: -2, life: 1.4, max: 1.4, col: Math.random() < 0.5 ? '#fff6c0' : '#c8b8ff', sz: 1, em: 1, halo: 1 }); }
    else if (ar === 'gua') { if (Math.random() < 0.45) emit('p', rx(), ry(), { vx: 1, vy: -3, life: 2, max: 2, col: '#8af4ff', sz: 1, em: 1, halo: 1 }); }
    else if (ar === 'sakura') { if (Math.random() < 0.55) emit('p', rx(), cam.y - 2, { vx: 5 + Math.random() * 5, vy: 7 + Math.random() * 5, life: H / 7, max: 4, col: Math.random() < 0.5 ? '#ffb0cc' : '#ffdbe8', sz: Math.random() < 0.4 ? 2 : 1 }); }
    else if (ar === 'palung') { if (Math.random() < 0.4) emit('p', rx(), ry(), { vy: -5, life: 1.8, max: 1.8, col: 'rgba(160,255,255,.8)', sz: 1, em: 1 }); }
    else if (night && (ar === 'hutan' || ar === 'rawa' || ar === 'desa')) { if (Math.random() < 0.3) emit('p', rx(), ry(), { vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, life: 2.2, max: 2.2, col: '#f4ff90', sz: 1, em: 1, halo: 1 }); }
    else if (!night && (ar === 'desa' || ar === 'hutan') && G.env.wAmt < 0.2 && Math.random() < 0.08) { const o = { x: rx(), y: ry(), vx: 6 + Math.random() * 5, vy: -2 + Math.random() * 4, life: 3, max: 3, col: ['#ffd24a', '#ffffff', '#ff9ec0'][(Math.random() * 3) | 0], sz: 2 }; emit('p', o.x, o.y, o); }
  }

  /* ============================================================
     objek dunia (disortir menurut y) + entitas
     ============================================================ */
  const SHAD = { tree: 9, pine: 7, palm: 6, snowpine: 7, swamptree: 9, cloudtree: 9, deadtree: 5, rock: 5, bigrock: 9, voidcrystal: 5, crystal: 5, stump: 4, bush: 5, well: 8, board: 8, startree: 5, lavarock: 6, snowrock: 5, abysscrystal: 5, lamp: 2, sign: 3, shop: 28, aq: 32, salon: 21, shrine: 18 };
  const SWAY = { tree: 1, pine: 1, palm: 1, snowpine: 1, swamptree: 1, cloudtree: 1, startree: 1, reed: 1, flower: 1, tuft: 1, bush: 1 };
  let shTex = null;
  function shadow(x, y, rx) { // bayangan lembut, arah & panjang mengikuti matahari (siang pendek di bawah, pagi/sore memanjang), malam samar
    if (!shTex) { shTex = document.createElement('canvas'); shTex.width = 64; shTex.height = 24; const g = shTex.getContext('2d'), gr = g.createRadialGradient(32, 12, 1, 32, 12, 30); gr.addColorStop(0, 'rgba(6,14,20,.46)'); gr.addColorStop(0.55, 'rgba(6,14,20,.30)'); gr.addColorStop(1, 'rgba(6,14,20,0)'); g.save(); g.scale(1, 0.4); g.translate(0, 18); g.fillStyle = gr; g.fillRect(0, -20, 64, 60); g.restore(); }
    const hr = PA.G.hour(), day = hr >= 6 && hr < 18, st = day ? (hr - 6) / 12 : 0.5, off = day ? -(st - 0.5) * 2 : 0.3, len = day ? 1 + Math.abs(st - 0.5) * 1.3 : 1.15;
    const w = rx * 2 * len, h = Math.max(3, rx * 0.95), cx = Math.round(x + off * rx * 0.7);
    ctx.globalAlpha = day ? 1 : 0.4; ctx.imageSmoothingEnabled = true; ctx.drawImage(shTex, cx - w / 2, Math.round(y) - h / 2, w, h); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  }
  const objVis = [];
  const MOOR_S = 0.74;
  /* animasi pixel-art ringan (ALL ASSETS.zip, di-inline base64 agar bebas lag & aman di APK/OTA) */
  const ANIM_PROPS = {
    amber: "data:image/png;base64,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",
    gate: "data:image/png;base64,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",
    mlamp: "data:image/png;base64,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",
    gcap: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAgAAAABACAYAAABsv8+/AAAWRUlEQVR4nO2dDaxV1ZXH92MeH++hRYuIlra8YFVQEw1WrYVOjW1xRpGYEtv4kdTB6GhMDJW2MDEjQxsS6IglpFaL0TJJxTjkNbRaM+1Yo+MHVQuRjOUpCoFOW8XHq1A+Xh+id/Lf3HVYd999vu49+9xzzl7/5Oa9+3nOb6+991ln77XX7hrfPVqJRCKRSCTyS6M6fQIikUgkEonylzgAIpFIJBJ5KHEARCKRSCTyUOIAiEQikUjkobo7efDRJ46t2V7/4MBIl/JAwi/8tteFX/iVBxL+sR3n7+rEKgACn3jzHWrOnXMa3tu46c9KLbxTDf/tg8pWBM6/9Pu3NLy3eMMm4Rd+4Rd+4Rf+rso5AICf+cR6/f/Znx7f9P6bfzik/w78ab8avu32ylUC8E/7z3XqpJ4xauL4serq889oeP+JrTvU0KGRSvPD/jZ2XgY79h5QO792U6Xtf9Pnz7F+Zt1L2ypt/54HH1Azpkyw1gGwQ1Xm993+0v7XFab/z9UBoMZ/zaWfiP0sHIGqNQLiX3ntpbGfrWInkKTzqzo/XfyEX/h95Jf2/0Ch+v9Rnaj8aQRvMWyupExqhR+frRo/tG/4SKLvnP7xHoXv+Gx/4Rf+KvFD0v6L0//n4gAAAPMdELwaPc+f4O6fPl/2SsArPx/mjBPYq8JP9n/nL8OxZbD6N6/pToI+WyX7U70Gv60M+Ov02Srxt6Iq8ftqf2n/DxSy/3c+BcCNf/ii85reN6cDwpyD3ldfV0MP31+64SDiN9lnn3WqdQ6MzwFViR8yy8A2FEpDXyY7VGZ+G3uUqmZ/zs/Zbfa3lUGV+H20PyTtv3j9v/NlgD3jRjdAmAURNxpA36Pf+uDAiCqTiN9kf2H7e9rQCAThwutRv1VWflsZoJKb3jCv+F1v7VI9+w5Wht/Gefjg4YbXe0/orWT9N9kxvIu5YNvdkNn58d+qAr+v9ve5/fcWtP93OgLAvT9TttGAsIpPOjr4vjry6w3qr4MHS+EF2viTcIeVQxX4W7W9r/bn5VB2/lbqPi+HsvP7bn+StP/i9P/OYgA+NumEYLmfudafoGxGptdtF3+t1WvU2L6phZ8PCuMHFzzbJLKWUQn5bWVgs33Ue8H3S8qfhN322Srxp2E3v1Pm9s/lq/19bv9zCtz/O3MARsZP1H/RcJ/618dDP8cv+GaFx3fpceX3vq7KpCh+DGslcYB4GdicqDLwT71mVmgdMG1vlgfn3zt0VJWZ37ShyRxVFnFtqOj13+QPs7f5Hh4zb7g8uPhPvLE8bUDsL+2/DP2/01UAmM8545a5+n8CiROGSPAwC61sDcDGb1NYA5hwxUUNzGXkRyQvX/KTxP4ksw68srpflU1g3/HQk8HFK8yGYXdDvM10TzpZXbxwviobP79og5/aNynqAsDtDn7EDJRJYn+/2/9ACfp/50GAOqjjyi/o/8c89bwuCFRmm/AePhOmI/XfKZOIn9ihMH4SPjf001+Xnp2W8RA/FGX/uHpQtjLQ/PVzxv9jUvDbOsSoAKEiCszmxQ12TcsPux+JCA4sqsT+frf/MvT/LQcB0rrEURNP088/Gnq3aYlC2PrfsAAPLnhO8J4JnJbNbLn6+kIsBWmFH3M/o9/6v9BKYJYBPH5q9GXnx/nT3VCUAwjB5oiOvvDs04NOv+z8ZhkkqQNoAz7zQ1Vq/z7bX9q/KmT/35IDwPP5k8LSFlJB8YoA7d74YsP3MVeE18LWC7++eKU6umePGtm1uxDGBz9fw4rkFbbc1Wn5eSOgpVJl4McmFnH25/Y0+akMzAZPKho/Upou/NIFqexPTOgI0blH1QEaOiwq/5qh1xpew3IuW+dk8vM6bisDiL9PwlDyrtuXFIbfd/v73v5nVqT/T+0AELxtIx+s6Q/LXYzvkbd0wbr7Qn+fD/OhsAAOFdn4cY0gDT9EWbB85Odzhqj8ReQ3O/+s7c9VRH7z4u8bv+/29739z6xQ/5/KAUiyk1+SDQywjKF78uTY4yWBNpdE2IZi8jB+mg0chL+a/LgLQMOtMn/UZiZ6K1OlKs3vu/2l/a+vFH/iIEA+n2G7+HMh+cHQw/fXwk4EUCO7duv/x19ycW3+Y98N3uu/7h516OVXupKe08nXzG+aNthy9fWhx84jn3la/kXPHf/dVV+8PTU/lkqR6ttoOuOPsz2ky+m223PjR8RsQ+BRxLHb5Y8KROO5y/PiH3fTN9T0y84PXtv85jtq9LcWOa3/lL3NHALuRP3/0ob7m1Kq3jnxArG/tH/p/7NyAIJ8xvUh+rDhf64J865X+3+xPnNDcK9n7PKlauqUCc3n88T6TJ0Akx8dYFQOazgkEwbd83/4L99WM2f2Ne+p7pAfozyXftL+OeJHkOeYHO3fZIsp2fPX7l11/Pdf2qau+FyfOn1Ub3Dnx5Un/wrjbhxlse5sd/YnO8PRNrl5gG9e7d+WTx13aWJ/af/S/490ZTYCwO+ycbEP28yCZ+1CJ3DgxWdqWc5dAP7EWZfrIJkwbxSvD8R4oWkVlcPatnHDUcf8CBKBDWwdICqnK36wbvrjbtX3iUlq158HgwQdFK3asJbVsf3DhuJc8J8ysLOhDAb6t1o/lxc/2T8vfjOfue1O2FzdgzumUXcvc8aPIKlW70LTynf7+97+D1e0/x+V1PvBOkZuXNqqkB5QQ8rOehRvkrkOVCZ6xMFjyAPwcWuCUTg473a3UUzCz8XLICl/UnH+OLnkhwO4un+r/ouGbzb+tPyfVacGjzh+eP3gNzfRcM0PxaVwbcjZfeUXnPBjyJfsH7avOt2RZs0PRWUvIxE/bJA1P6//GO61jUJQmxT7S/uX/n9sra0RAIpcxLpFStBAa/SjEhpknbiAPB/btIO5pTCkDQOv7eH2jpuWny/jcM0fNhxFwUhZ8fMlKp3m767fhaLTwXyXLRo7a/ub/KQwfhdJOwL+fQeDoXi6AJplQHPRhx3wQ1QGneA3RyJMJyBIPuOI33f7+9j+q9z/J54CQCWgRA70NyyzEU9gkYUQKEH/45jkiVEnELWlMLyg9zf2tzUMQw2A1El+21CsuaUm7wSz4C+S/Tk/OBF8hr21uXjGNBf8pDB+eN9Z8/d85tzguXkB5AF4TXfmGfHbZON3cfEz+W1l4Jrfd/v73P6nVrj/T+QA4GBmSl/bZ/D6Wef0qe0PPalm3DI3WMPIAZJGOJr6uztvU8pIJ8kLwlTaXceiFHiTIezDJ52gamf26fdGLpyuI3GRxSotf9QQGPHb2MMqW1ZlEPw+S+lp094Z09TFk4ac2t/GH5YiNW9+uvvD0Cxfw5sFf3BhrafSNZ1g1/Uf4W77/v5CvV99WBnQuaBDxl7nLvmhsDLIkh0S+0v7VxXt/2MdAO053L1Mz73wyogfnzbpeBDKhwhIuWWuNv7eR3/SNfz27zU0X+KAeaOxd++xeiMED0/30MuvNJ2H9qotOaVxHqZ3rodonjqec1qfe4vBSCY/sUPg/9+ecapr8iR9fvtunKO9r6M3LOh6vW70e5//j+C34Km9dtNdTefBDZ+En7ND5hCtmWUsa37K595g/1nnqalKqe3/s7nB/kn4uVrlb7I/njuwP0T1yuSnBB5v/uN1XdToM+X/036dHhQbo5gXwag7kiz4Z2+4P+hore1/Vv0mAdeoi+bmxs/LIIg/Yu9hiZjuKMX+0v6l/+9qaQSACiH4sbrnicN/uObBYye+7dgexzA+fQ/r+xEpSsJc/UbLycQFf0DUuZABeLChOTRnPm9XJj95XuD/qM6/oz5E91fGz40fLNFZd19sI4jjNzdVCuPH+2F3CO3w0+YscfZ3wf/BmZ/S+bST8Gclzq/AX3/dxu/a/rgIm5vKmDnE+YUgK/v/5to7Ytv/mBzsn5Y/bHogjcT+0v5VRfv/xDEAwQlTQ8CXJ08O7vCfXvWkeunupfoz8H7PW7nY+jvak1m+VHWvebCWdDgIn8PIAVIooiAARXnF40Sf3TL0rmpHWfFTJWqHny8BwnDTSYObrd8j47vkf+y5fvU79V5ifr1Esx1+1af2nX6qHmJLYn/cAU7tGZM7/yf/7ZvW38FdYjv2h73HROTR58KdASlvfgxZmgFKtFY6q/ofxk9LBN99eaBj9d93+/vS/sve/6feDtjwXILC+PKiuWrn4P5aXBSsrgARARLDb/8+9LivL15ZC+ZDWAW3eXw4B0SMZr2DUrv8cUrDD6Eh7Pv0nMjtI13z6yU8ixaoWxPwI5FIu/y9Ce1/hoMdtJLy487TdgGMuyON48fipyMJ+Tttf7RzRCTThiZJ1Er7x0WV6j/fROWky87X5yD2l/Yv/f9I60GAYcJJrV3yaO3WFTfo5wc2vaDnMLixebIeHq0PiPFrjhdg3BwIRB4TvkczX/C0zJ2zAk2Z5XT7yCh+2xINni0qS37d2VnKYNuWt9Xflt7jlP/WJT+orV3xzUT8SCDigj/U/o63D43ij0sYcuKls/Gnkvy1PYN6XhTCBe8d1XzRy5I/rP6/8exWNbxqpdhf2r/0/1nsBUD/R/7gpJP1nffuV495aLYlekHQzmfObfJ46HnD0j9jU4SgIC65uEaRlqbwnSw3hkjDfyRhxqieivLTWl26AyTR3U/V7U/8cRnzKmv/P+xRh+sOgE2V5/fd/p63/yMl6v+70+4CCCXNM4w5mmPZstPJ3CAIevzyf7YGTtAcDIIN02wk1OouUE9s3aH++/L5kfxxSzS63tqlevYd1Okiw/jNAJKFZ/1DJH/ajSTSqBX7UyPfX5+H2/+rVxPXhTT8NAdZVH4ehJN0WVIR+fkWwEk222lnCVYR+X23v7T/9ZXs/0clhcdQPj2u2/rzYEOCd1ff1/Wr3x6LAE0SjGKqPhSmdd0X52uvyLz4Q19/5sdNWx+ScPGPSyOc1RaQyL2MzjCOn9Kj6spw8HDDcxg/it80PrR6+3+F8rsU7YIFfnqY/Mt/ax+yIqHxhykr/iQrSdq5+LXKz+1eZn6utPaPUln4fba/7+1/ZoX7/1GtbgGJiEQ+TAEDwBt7f2N/02dt0ZoIlrAFPGA+JyxQBNGTVAh8G0Vc/F14f1H7P6fhR6BGGv4w4Zg2fsgV/1ee6bfu/27yQ2H8NrXCz51AHBvHo7JH43HBH7YFKOqiC/6oACKz/ufFb2Yaw3OX/ObxOs3vs/19b/8zK97/RzoAPeNGh76HoQ0EMpxywz81VILFb/xMF4K5NtUGf/68qxQFkMCAPLoxTNTwOLwrRfFDNv4Nb7zQxG86QHH8YR1gJ/iR0a1dfhf2p8afh/1tF0CX/Db702ud4Edbx9AnhL88kMkFP5Y2mWVAc8li/3z5pf1Xu/8PjQGAp9F7zXy98QQC+fiGO2ZgHwIRVsy7Si1ZtCBwAuCRqLdVaNCD9lbmXaULb8WqR4LPoHPRCYOMjX74MRHgwOXi7ld7WsuXxkZz2vhRCWDQVvmxbpMqAR2XHzNv/nc+OhzsfW5eBFzw08UGou0ucQ5UB0x+F94/8ScJ5smSn4Qc56gHOnmIUd/y4qf2D/Fd30iUlTNrfqQb5gFk5tI5sX9+/L63/4GK9/+xMQCYs8AJYVgeBsADz/E6z4u8c7A52AEnRXP6NK+P18yT3fzQIw3LZ/jFno7JzwdbIq6c/lWngR9cVAnwQKdk24aT+BGQQkEpxA9vjTy2JPy8ctFx+Wt58WPuilI403nggV24TEXZH+zksSfhx10HXWxwPHQIOAfOf+302c4aPynJ9p9Z8tPx6Bj4iwsBPybV/zz46XhJXs+Sn6SXEBoX/zz5fbe/7+3fh/4/1gGwydYIEAyx4OZ7gucAPm3hXTWaozeD9D6/fFkNmZPmjftUcPK2YBk4G5T1iL9H+yybu4RlKToe5eHW3jDrlLgDxPlpPoj4bbLxc/EOx1be4IdX7pL/lIGdOqmKeT7gNx1A0/7t8PO0p/jfttlHHvbnDrDtdRf8UZHiedd/87jk+NvOsar8Ptvf9/bf60H/n2gZIOYwsKzBtvEEhjRsHggKYS37P/Ik6sa0LaOg+ZMZ2PDACCZdu+TRhtzTLoRz2Xxwmh6W5CLjh/FzJeWP2t2Qnw9p2Xcecs6vI3jr55TG/q3yQ7YysKV+vXXJD5zzQ/q4Kes/Vyv137YNqam8+OmcePvLgz9OYn/3/L63/96K9/+hIwBYc8gjGs1GiYQHB158pgEeJ/Ojm38YAFOAQ5wwp2HuYGXeadgaAt+NKmtxfnjCfBkHHlH8pFb4TW56TndfneC33fWF8fO7gFbtb5a1vvh00P50Tnnxk+JynefJbyoP/jiJ/aX9u9KIJ/1/d4JCqJkeKn8/zcEeefi7aoFSNdNrwe8c2PRCja+JjBK8TxT8SyEpE7NSJ/lNY/MG4AN/lIRf+IVf+KvM35tT/x8bA4CT44ELPKDBJtMLTCr8PnIp4xElvI9jmMsvXEn4G/kxtyX8wh8m4Rf+KvMvqlj/3/JmQCiEldO/GruvsS4QpWrwfrgXRFsnmoWAwImoQiBDkBdFiRFGD76nDh4azmU+1Hd+CnK5dvps4Rd+4Y+Q8FePv0r9f6pVADi4Xt9fF9b7m9mg4rwgWiIRJkRT8qUTtuWDFF0JeGRHwuPcX/60YcMGF8qCP07ET562bfkI50eKSDz+/f0tufDr9a11Yb2rS35+tyH8wi/8wt9p/qr1/y0tA3x61fH9l3GiKASzIFAIlOCACoQu/vCCopZIcGH5IF/qgO+hkHA8ZEWCrvhcn35MvPmOXPLl58kPxfGT8uLniSvS8JNc8fcuWuw1f+3eVcIv/N7y59X+n65Q/5/aAYAXsvUXvwwi/QFF3hrmJegR9zuIkLQVAtZHnnVOn/59etg+w59jMwY84pZQZCHinzJyfH8EF/xQEn7KloZkGXnyc7nih+L4edaw2pnHv+cLPxLF0F9zqZIv/PTwlZ/++sjfqfY/pSL9f9f47uh8x2Hi+YhtJwmPx4x2RMHQXAjJTIRgfgZrPeHxXPJsf+3ly+brz5K3hahJc7tNzJ+4zgzF+cPWeObBb8ud/eGaB3Pjj8rHLfzVr/9F4If2zph27LsDO73j99n+nW7/iyrQ/7c0BQDhIEhHyIdDuABh3qmbwuhB3GfiZG63aeZJdiXit+XxTsoPtcPPuen/PPmRjrMI/HzLTZ/4O13/i8BPF348fOT32f6dbv8rK9D/t7wKAEIE5PZtu2rwdkzPxiY9L3JOX402TYB4NKTNQyKR9wMxD6fW7trMTvLDAcqEH8tH2Dkp3/gREFMvA1/5+TmpnCT8wl8Ufq/b/6bW+/+WpwBM0XwGz05kW+oAYTjDBLPB24ZRbENQeWwIESfhF378FX7hJwm/8KuC87c1AsCFeQr9N8FnuTdDhZc0bSINm/BRhCJI+IVf/03wWeEXfv5c+IV/bYf4W44BcK0o74erCN6fCwm/8Au/8Md9TviF/1Ab/JmNALQjc1ODOHgMrSzYtksPo1TB+MIv/FzCL/zCL/wqB/7MYgDaFY+GDJs7qbKEX/jpf+EXfuWZhH9ZR/gL4wCIRCKRSCTKT4WNARCJRCKRSORO4gCIRCKRSOShxAEQiUQikchDiQMgEolEIpGHEgdAJBKJRCIP9f9OtT9cfAYXrQAAAABJRU5ErkJggg=="
  };
  const ANIM_IMG = {};
  Object.keys(ANIM_PROPS).forEach((k) => { const im = new Image(); im.src = ANIM_PROPS[k]; ANIM_IMG[k] = im; });
  function drawAnimProp(key, sx, sy, w, h, seed) {
    const im = ANIM_IMG[key];
    if (!im || !im.complete || !im.naturalWidth) return false;
    const fr = (Math.floor(TT * 6 + seed * 3) % 8);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, fr * 64, 0, 64, 64, Math.round(sx - w * 0.5), Math.round(sy - h), w, h);
    return true;
  }
  function drawObj(o) {
    if (o.kind === 'moored') { /* kapal tertambat di dermaga: tampil kapal yang sedang dipakai pemain */
      const a = PA.WorldArt.get('boat_' + (PA.Sail ? PA.Sail.mooredId() : 'rakit'), 0); if (!a) return;
      const mx = Math.round(o.x - cam.x), my = Math.round(o.y - cam.y), bob = Math.round(Math.sin(TT * 1.3 + o.x) * 0.8);
      ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(mx, my + 1, 26, 3.4, 0, 0, 6.2832); ctx.fill(); ctx.restore();
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
      ctx.drawImage(a.c, mx - a.ox * MOOR_S, my - a.oy * MOOR_S + bob, a.w * MOOR_S, a.h * MOOR_S); ctx.imageSmoothingEnabled = false; return;
    }
    if (o.kind === 'lamp') {
      const sx = Math.round(o.x - cam.x), sy = Math.round(o.y - cam.y);
      shadow(sx, sy - 1, 4);
      const key = (o.v || 0) % 2 === 0 ? 'amber' : 'gate';
      if (drawAnimProp(key, sx, sy + 2, 24, 24, (o.x * 0.05) + (o.y * 0.03))) return;
    }
    if (o.kind === 'mush') {
      const sx = Math.round(o.x - cam.x), sy = Math.round(o.y - cam.y);
      const key = (o.v || 0) % 2 === 0 ? 'mlamp' : 'gcap';
      if (drawAnimProp(key, sx, sy + 2, 16, 16, (o.x * 0.07) + (o.y * 0.04))) return;
    }
    const art = PA.WorldArt.get(o.kind, o.v || 0); if (!art) return;
    const sx = Math.round(o.x - cam.x), sy = Math.round(o.y - cam.y), dx = sx - art.ox, dy = sy - art.oy;
    if (art.frames && art.frames.length > 1) { drawPerson(o, art); return; }
    if (SHAD[o.kind] && !o.water) shadow(sx, sy - 1, art.img ? art.w * 0.36 : SHAD[o.kind]);
    const K = art.k || 1; if (K > 1 && !art.img) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; }
    // pohon bergambar tinggi: tembus pandang kalau pemain ada di baliknya
    const me = PA.Play.P;
    if (art.img && art.h > 30 && me.y < o.y - 2 && me.y > o.y - art.h + 4 && Math.abs(me.x - o.x) < art.w * 0.55) ctx.globalAlpha = 0.18;
    if (o.water) { const bob = Math.round(Math.sin(TT * 1.4 + o.x) * 0.6); ctx.drawImage(art.c, dx, dy + bob, art.w, art.h); ctx.imageSmoothingEnabled = false; return; }
    if (SWAY[o.kind] && art.h > 16) {
      const wb = PA.G.env.weather === 'storm' ? 1 + PA.G.env.wAmt * 2.4 : 1, sw = Math.round(Math.sin(TT * (1.3 * wb) + o.x * 0.07 + o.y * 0.05) * 0.75 * wb), cut = Math.floor(art.h * 0.55);
      ctx.drawImage(art.c, 0, 0, art.w * K, cut * K, dx + sw, dy, art.w, cut); ctx.drawImage(art.c, 0, cut * K, art.w * K, (art.h - cut) * K, dx, dy + cut, art.w, art.h - cut);
    } else if (SWAY[o.kind]) { const sw = Math.round(Math.sin(TT * 1.6 + o.x * 0.09) * 0.6); ctx.drawImage(art.c, dx + sw, dy, art.w, art.h); }
    else ctx.drawImage(art.c, dx, dy, art.w, art.h);
    ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  }
  /* warga: diam + berkedip (bingkai 0/1); yang punya o.dx jalan bolak-balik mendatar (y tetap, jadi urutan gambar aman) */
  function drawPerson(o, art) {
    let x = 0, fr = (TT + o.x * 0.01) % 3.4 < 0.15 ? 1 : 0, left = false;
    if (o.dx) {
      const walk = o.dx / 14, rest = 3, half = walk + rest, t = (TT + o.x * 0.1) % (2 * half), back = t >= half, u = (back ? t - half : t) - rest;
      const p = u > 0 ? u / walk * o.dx : 0;
      x = back ? o.dx - p : p;
      if (u > 0) { fr = 2 + (Math.floor(TT * 6) % 4); left = back; }
    }
    const sx = Math.round(o.x + x - cam.x), sy = Math.round(o.y - cam.y);
    shadow(sx, sy - 1, 6);
    if (left) { ctx.save(); ctx.translate(sx * 2, 0); ctx.scale(-1, 1); }
    ctx.drawImage(art.frames[fr], sx - art.ox, sy - art.oy, art.w, art.h);
    if (left) ctx.restore();
  }

  /* ---------- karakter / pet ---------- */
  const DIRN = ['down', 'up', 'left', 'right'];
  const SET = () => PA.G.state.set;
  const PARTS = () => SET().parts !== false && (!PA.Perf || PA.Perf.level() > 0);
  const HOLDS = new Map(); // label & tinggi ikan yang dipegang (dipakai worldTags)
  /* gerakan emote: geser, arah, rebah */
  function emoFx(k, age) {
    if (k === 'joget') { const w = Math.sin(age * 15); return { ox: Math.round(w * 1.7), oy: -Math.round(Math.abs(Math.sin(age * 15)) * 1.5), dir: null, rot: 0 }; }
    if (k === 'muter') return { ox: 0, oy: 0, dir: [0, 2, 1, 3][Math.floor(age * 9) % 4], rot: 0 };
    if (k === 'lompat') return { ox: 0, oy: -Math.round(Math.abs(Math.sin(age * 6.2)) * 11), dir: null, rot: 0 };
    if (k === 'rebahan') return { ox: 0, oy: 0, dir: null, rot: Math.min(1, age / 0.22) };
    return null;
  }
  function drawAura(x, y, col, k, rod) {
    const c1 = (rod && rod.anim && rod.anim.c1) || col || '#8fd8ff';
    const c2 = (rod && rod.anim && rod.anim.c2) || '#ffffff';
    const cx = Math.round(x - cam.x), cy = Math.round(y - cam.y);
    const rBig = 18 + Math.round(k * 7);
    const pulse = 0.5 + 0.5 * Math.sin(TT * 4.2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Selubung aura penuh menutupi seluruh badan (kaki -> torso -> kepala)
    ctx.globalAlpha = Math.min(0.65, (0.20 + 0.14 * pulse) * (0.65 + k));
    ctx.drawImage(glow(c1, rBig), cx - rBig, cy - rBig - 14);
    ctx.globalAlpha = Math.min(0.45, (0.14 + 0.12 * pulse) * (0.6 + k));
    ctx.drawImage(glow(c2, Math.round(rBig * 0.72)), cx - Math.round(rBig * 0.72), cy - Math.round(rBig * 0.72) - 18);
    // 4 percikan energi vertikal membungkus badan (super ringan, 0 lag)
    for (let i = 0; i < 4; i++) {
      const ph = ((TT * 1.4 + i * 0.25) % 1);
      const wx = cx + Math.sin(TT * 3.8 + i * 1.7) * (8 + k * 2.5);
      const wy = cy - 2 - ph * 28;
      ctx.globalAlpha = (1 - ph) * 0.78;
      ctx.fillStyle = (i & 1) ? c2 : c1;
      ctx.fillRect(Math.round(wx), Math.round(wy), 2, 3);
    }
    ctx.restore();
  }
  /* ikan yang dipegang / dipratinjau di atas kepala; mengembalikan tingginya */
  /* panjang ikan (piksel dunia) menurut BERAT; tingkat Giant+ menurut pulau (1 pulau ≈ 480 px) */
  const KGT = [[0.01, 7], [0.1, 10], [1, 15], [10, 24], [100, 38], [1000, 56]], ISL = 480;
  function fishLen(item) {
    const kg = Math.max(0.01, item.kg || 0.01);
    let L;
    if (kg <= KGT[0][0]) L = KGT[0][1];
    else if (kg >= KGT[KGT.length - 1][0]) L = KGT[KGT.length - 1][1] * (1 + Math.log10(kg / 1000) * 0.5);
    else { let i = 1; while (kg > KGT[i][0]) i++; const a = KGT[i - 1], b = KGT[i], k = Math.log(kg / a[0]) / Math.log(b[0] / a[0]); L = a[1] + (b[1] - a[1]) * k; }
    const z = item.size && D.MI[item.size];
    if (z && z.isl) L = Math.max(L, z.isl * ISL);
    return L;
  }
  /* lengan + tangan (kulit) dari bahu ke tangan, melengkung ke luar */
  function drawArm(sx, sy, hx, hy, bulge, sleeve) {
    const mx = (sx + hx) / 2 + bulge, my = (sy + hy) / 2;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const path = () => { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, hx, hy); };
    path(); ctx.strokeStyle = '#3b2216'; ctx.lineWidth = 4.6; ctx.stroke();
    path(); ctx.strokeStyle = sleeve || '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    // bagian bawah lengan (kulit): gambar ulang 55% akhir kurva
    const t0 = 0.55, a = [sx + (mx - sx) * t0, sy + (my - sy) * t0], ex = [hx, hy];
    const q = (t) => [(1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * hx, (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * hy];
    ctx.beginPath(); const p0 = q(t0); ctx.moveTo(p0[0], p0[1]); for (let i = 1; i <= 6; i++) { const pt = q(t0 + (1 - t0) * i / 6); ctx.lineTo(pt[0], pt[1]); }
    ctx.strokeStyle = '#f3c49c'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, 2.6, 0, 7); ctx.fillStyle = '#3b2216'; ctx.fill();
    ctx.beginPath(); ctx.arc(hx, hy, 1.8, 0, 7); ctx.fillStyle = '#f7d0aa'; ctx.fill();
    ctx.restore();
  }
  let ROD_HAND = null;
  function drawHold(hold, x, y, sh, key, label) {
    const it = hold.item, f = D.FI[it.id]; if (!f) return 0;
    const spr = PA.fishSprite(f, it.mut || null);
    const sc = fishLen(it) / Math.max(spr.w, spr.h), hw = spr.w * sc, hh = spr.h * sc;
    const bob = Math.sin(TT * 3 + (x % 7)) * 1.4, cx = Math.round(x - cam.x), cy = Math.round(y - cam.y - sh.feetY - Math.min(hh / 2 + 4, 64) + bob);
    const mut = it.mut && D.MI[it.mut] ? D.MI[it.mut] : null, col = mut ? mut.col : D.RAR[f.ri].color;
    if (mut || f.ri >= 4) { const gr = Math.round(Math.max(hw, hh) * 0.9 + 6); ctx.globalAlpha = hold.held ? 0.38 : 0.3; ctx.drawImage(glow(col, gr), cx - gr, cy - gr); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (hold.held !== false) {
      const bx = Math.round(x - cam.x), shy = Math.round(y - cam.y - sh.feetY) + 22, reach = Math.min(Math.max(hw * 0.32, 6), 11), hy2 = Math.max(shy - 11, cy + Math.min(hh * 0.25, 6)) + Math.sin(TT * 3 + 1) * 0.5;
      drawArm(bx - 7, shy, bx - reach, hy2, -5, '#e9eef5'); drawArm(bx + 7, shy, bx + reach, hy2, 5, '#e9eef5');
    }
    const fr = spr.frames[Math.floor(TT * 14) % spr.frames.length];
    ctx.save(); ctx.globalAlpha = 1; ctx.translate(cx, cy); ctx.rotate(Math.sin(TT * 2.2) * 0.07); ctx.scale(sc, sc); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(fishHD(fr), -spr.w / 2, -spr.h / 2, spr.w, spr.h); ctx.imageSmoothingEnabled = false; ctx.restore(); ctx.globalAlpha = 1;
    if (PARTS() && Math.random() < 0.12) FX.spark(x + (Math.random() - 0.5) * Math.min(hw, 60), y - sh.feetY - Math.min(hh / 2 + 4, 64));
    HOLDS.set(key, { h: Math.min(Math.round(hh) + 5, 70), label, col: D.RAR[f.ri].color });
    return Math.min(Math.round(hh) + 5, 70);
  }
  /* ---------- sprite HD: perhalus tepi piksel (EPX) lalu gambar pada resolusi layar ---------- */
  let hdMap = new WeakMap();
  function epx(src) {
    const w = src.width, h = src.height, sg = src.getContext('2d'), sd = sg.getImageData(0, 0, w, h), q = new Uint32Array(sd.data.buffer);
    const out = document.createElement('canvas'); out.width = w * 2; out.height = h * 2; const og = out.getContext('2d'), od = og.createImageData(w * 2, h * 2), d = new Uint32Array(od.data.buffer), W2 = w * 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const P = q[y * w + x], A = y > 0 ? q[(y - 1) * w + x] : 0, B = x < w - 1 ? q[y * w + x + 1] : 0, C = x > 0 ? q[y * w + x - 1] : 0, D2 = y < h - 1 ? q[(y + 1) * w + x] : 0;
      let p1 = P, p2 = P, p3 = P, p4 = P;
      if (C === A && C !== D2 && A !== B) p1 = A;
      if (A === B && A !== C && B !== D2) p2 = B;
      if (D2 === C && D2 !== B && C !== A) p3 = C;
      if (B === D2 && B !== A && D2 !== C) p4 = D2;
      const o = y * 2 * W2 + x * 2; d[o] = p1; d[o + 1] = p2; d[o + W2] = p3; d[o + W2 + 1] = p4;
    }
    og.putImageData(od, 0, 0); return out;
  }
  let hdMap2 = hdMap; const epxN = () => (PA.Perf ? PA.Perf.lv().epx : 2);
  function hdOf(c, passes) { let r = hdMap2.get(c); if (!r) { r = c; const n = passes != null ? Math.min(passes, Math.max(1, epxN())) : epxN(); for (let i = 0; i < n; i++) r = epx(r); hdMap2.set(c, r); } return r; }
  /* ikan "poles": EPX 4× + tepi dilembutkan + kilau atas & bayangan perut (di-cache per frame) → tampak seperti ilustrasi, bukan piksel kasar */
  const fishMap = new WeakMap();
  function fishHD(fr) {
    let o = fishMap.get(fr); if (o) return o;
    if (fr.img) return fr; // gambar pixel art jadi: tampilkan apa adanya
    const r = fr.k2 ? (fr.k2 >= 3 ? fr : epx(fr)) : epx(epx(fr)); o = document.createElement('canvas'); o.width = r.width; o.height = r.height; const g = o.getContext('2d');
    try {
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      if (!PA.Perf || PA.Perf.level() >= 2) { g.filter = 'blur(' + (fr.k2 >= 3 ? 1.1 : 1.5) + 'px)'; g.drawImage(r, 0, 0); g.filter = 'none'; } else { g.drawImage(r, 0, 0); }
      g.globalAlpha = 0.5; g.drawImage(r, 0, 0); g.globalAlpha = 1; // pertahankan detail & garis tepi
      g.globalCompositeOperation = 'destination-in'; g.drawImage(r, 0, 0); // siluet tetap tajam
      g.globalCompositeOperation = 'source-atop';
      const gr = g.createLinearGradient(0, 0, 0, o.height); gr.addColorStop(0, 'rgba(255,255,255,.26)'); gr.addColorStop(0.35, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(10,25,60,0)'); gr.addColorStop(1, 'rgba(10,25,60,.3)');
      g.fillStyle = gr; g.fillRect(0, 0, o.width, o.height);
      const rg = g.createRadialGradient(o.width * 0.5, o.height * 0.32, 0, o.width * 0.5, o.height * 0.32, o.width * 0.38); rg.addColorStop(0, 'rgba(255,255,255,.2)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, o.width, o.height);
      g.globalCompositeOperation = 'source-over';
    } catch (e) { g.globalCompositeOperation = 'source-over'; g.drawImage(r, 0, 0); }
    fishMap.set(fr, o); return o;
  }
  function blitHD(c, x, y, passes) { // x,y koordinat logis (boleh pecahan 1/Q)
    if (epxN() === 0) { ctx.drawImage(c, Math.round(x * Q) / Q, Math.round(y * Q) / Q); return; }
    const h = hdOf(c, passes); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(h, Math.round(x * Q) / Q, Math.round(y * Q) / Q, c.width, c.height); ctx.imageSmoothingEnabled = false;
  }
  PA.hdSprite = (c) => fishHD(c);
  /* aksesoris tebal & HD: kontur gelap tebal (efek stiker) + cahaya lembut di sekeliling, dibuat sekali lalu di-cache */
  function cosBold(c, glowOnly, soft) {
    const P = 6, W = c.width + P * 2, H = c.height + P * 2, o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d');
    try {
      const t = document.createElement('canvas'); t.width = W; t.height = H; const tg = t.getContext('2d');
      tg.drawImage(c, P, P);
      if (!glowOnly && soft) { // piksel pudar (cahaya lembut di belakang sayap/aura) jangan ikut jadi bayangan gelap besar: hanya bagian padat yang diberi kontur
        const im = tg.getImageData(0, 0, W, H), d = im.data;
        for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 128 ? 255 : 0;
        tg.putImageData(im, 0, 0);
      }
      tg.globalCompositeOperation = 'source-in'; tg.fillStyle = glowOnly ? '#ffffff' : '#101428'; tg.fillRect(0, 0, W, H);
      if (!PA.Perf || PA.Perf.level() >= 2) { g.filter = 'blur(' + (glowOnly ? 5 : 3) + 'px)'; g.globalAlpha = glowOnly ? 0.9 : 0.28; g.drawImage(t, 0, 0); g.drawImage(t, 0, 0); g.filter = 'none'; g.globalAlpha = 1; } else { g.globalAlpha = glowOnly ? 0.55 : 0.22; g.drawImage(t, 0, 0); g.globalAlpha = 1; }
      if (!glowOnly) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.drawImage(t, Math.round(Math.cos(a) * 2), Math.round(Math.sin(a) * 2)); }
      g.drawImage(c, P, P);
      if (!glowOnly) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16; g.drawImage(c, P, P - 1); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    } catch (e) { g.drawImage(c, P, P); }
    o._pad = P; return o;
  }
  const cosCache = new Map();
  function cosHD(cs, dx, dy, sh, dir, ph) {
    if (!cs) return;
    const ti = !cs.hat && cs.top && PA.D.COI[cs.top], hood = ti && ti.o && ti.o.hood ? cs.top : ''; // tudung kigurumi (tampil bila tidak memakai topi)
    if (ph === 0 ? !(cs.aura || (cs.back && dir !== 1)) : !(cs.hat || cs.face || hood || (cs.back && dir === 1))) return;
    const key = (sh.key || sh.id || '') + '|' + cs.hat + cs.back + cs.aura + (cs.face || '') + hood + '|' + dir + ph + '|' + Math.floor(TT * (PA.Perf ? PA.Perf.cosFps() : 9));
    let c = cosCache.get(key); const MX = 30, MT = 40, MB = 16;
    if (!c) {
      const o = document.createElement('canvas'); o.width = sh.w + MX * 2; o.height = sh.h + MT + MB; const g = o.getContext('2d'); g.imageSmoothingEnabled = false;
      PA.Cosm.draw(g, cs, MX, MT, sh, dir, TT, ph); c = epxN() === 0 ? o : epx(o);
      if (PA.Perf && PA.Perf.level() > 0) {
        const wingsOn = !!(cs.back && PA.Cosm.int && PA.Cosm.int.WINGS && PA.Cosm.int.WINGS[cs.back]); // sayap & aura punya cahaya lembut di belakangnya
        c = cosBold(c, ph === 0 && !!cs.aura && !cs.back, ph === 0 ? !!(cs.aura || wingsOn) : (dir === 1 && wingsOn));
      }      cosCache.set(key, c); if (cosCache.size > 220) cosCache.delete(cosCache.keys().next().value);
    }
    const e0 = epxN() === 0, pd = c._pad || 0, k0 = e0 ? 1 : 0.5; ctx.imageSmoothingEnabled = !e0; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(c, Math.round((dx - MX - pd * k0) * Q) / Q, Math.round((dy - MT - pd * k0) * Q) / Q, c.width * k0, c.height * k0); ctx.imageSmoothingEnabled = false;
  }
  /* terbang: diri sendiri dari P.fly; pemain lain terlihat terbang kalau bersayap di atas air/rintangan */
  const lifts = new WeakMap(), trails = new WeakMap();
  function liftOf(e, x, y, cs) {
    const me = e === PA.Play.P, up = me ? !!e.fly : !!(cs && cs.back && PA.Cosm.int.WINGS[cs.back] && PA.Play.mode === 'world' && PA.World.blockedAt(x, y));
    const h = (lifts.get(e) || 0); const n = up ? Math.min(15, h + 1) : Math.max(0, h - 1.5); lifts.set(e, n); return n;
  }
  const TRAIL = { sakura: '#ff8ab8', air: '#6ac8ff', petir: '#ffe84a', galaksi: '#a888ff', hampa: '#ff3b6a', au_daun: '#7ae060', au_salju: '#d8f4ff', au_emas: '#ffd040' };
  function drawTrail(e, x, y, cs, moving) {
    const w = cs.back && PA.Cosm.int.WINGS[cs.back];
    const col = cs.aura ? (cs.aura === 'pelangi' ? 'hsl(' + ((TT * 120) % 360 | 0) + ',95%,65%)' : TRAIL[cs.aura] || '#ffd0f0') : (w && e.fly ? w.glow : null);
    let q = trails.get(e); if (!q) { if (!col || !moving) return; q = []; trails.set(e, q); }
    const last = q[q.length - 1];
    if (last && Math.hypot(last.x - x, last.y - y) > 40) q.length = 0; // teleport: jangan tarik garis panjang
    if (col && moving && (!last || Math.hypot(last.x - x, last.y - y) > 2)) q.push({ x, y, t: TT });
    while (q.length && (TT - q[0].t > 0.55 || TT < q[0].t || q.length > 24)) q.shift();
    if (!col || q.length < 2) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.strokeStyle = col;
    for (let i = 1; i < q.length; i++) {
      const k = (i / q.length) * Math.max(0, 1 - (TT - q[i].t) / 0.55);
      for (const [wd, al, dy] of [[9, 0.22, -6], [3, 0.7, -6], [1.5, 0.5, -1]]) { ctx.globalAlpha = al * k; ctx.lineWidth = wd * k + 0.5; ctx.beginPath(); ctx.moveTo(q[i - 1].x - cam.x, q[i - 1].y - cam.y + dy); ctx.lineTo(q[i].x - cam.x, q[i].y - cam.y + dy); ctx.stroke(); }
    }
    ctx.restore();
  }
  function drawChar(id, e, x, y, opt) {
    const cs = opt.cs && PA.Cosm ? opt.cs : null, sh = PA.charSheet(id, cs), fx = opt.emo ? emoFx(opt.emo.k, opt.emo.age) : null;
    const dir = fx && fx.dir != null ? fx.dir : e.dir, dn = DIRN[dir], moving = opt.moving && !fx;
    const lift = liftOf(e, x, y, cs), walk = moving && lift < 1; // saat terbang tidak ada gerak langkah
    const seed = opt.seed || 0;
    const fr = walk ? Math.floor(opt.t * 10) % 4 : 0;
    const walkWave = walk ? Math.sin(opt.t * 10) : 0;
    const bob = walk ? -Math.abs(walkWave) * 1.9 : Math.sin(TT * 2.5 + seed) * 0.45;
    const sxA = walk ? (1 + Math.abs(walkWave) * 0.025) : (1 - Math.sin(TT * 2.5 + seed) * 0.012);
    const syA = walk ? (1 - Math.abs(walkWave) * 0.025) : (1 + Math.sin(TT * 2.5 + seed) * 0.022);
    const tilt = walk ? Math.sin(opt.t * 10) * (dir === 2 ? -0.045 : dir === 3 ? 0.045 : 0.025) : Math.sin(TT * 1.6 + seed) * 0.008;
    const ox = fx ? fx.ox : 0, oy = (fx ? fx.oy : 0) - (lift ? Math.round(lift + Math.sin(TT * 5) * 1.5) : 0);
    const dx = Math.round(x - cam.x - sh.w / 2 + ox), dy = Math.round(y - cam.y - sh.feetY + bob + oy), dx0 = x - cam.x - sh.w / 2 + ox, dy0 = y - cam.y - sh.feetY + bob + oy;
    const shR = oy < -2 ? 5 : (walk ? Math.max(5.6, 7 - Math.abs(walkWave) * 0.9) : 7);
    if (cs) drawTrail(e, x, y - lift, cs, opt.moving);
    shadow(x - cam.x, y - cam.y - 1, shR);
    if (opt.aura) drawAura(x, y, opt.aura.col, opt.aura.k, opt.rod ? PA.G.rodOf() : null);
    if (fx && fx.rot) {
      ctx.save(); ctx.translate(Math.round(x - cam.x), Math.round(y - cam.y - 2)); ctx.rotate(-Math.PI / 2 * fx.rot); blitHD(sh.right[0], -Math.round(sh.w / 2), -sh.feetY); ctx.restore();
      return { dx, dy, sh };
    }
    const rodCb = fx ? null : opt.rod; ROD_HAND = null;
    if (cs) cosHD(cs, dx, dy, sh, dir, 0);
    if (rodCb && dir === 1) rodCb(dx, dy, sh);
    // squash & stretch + tilt halus berpusat di kaki (ringan, tanpa filter)
    const pvX = x - cam.x + ox, pvY = y - cam.y + oy;
    ctx.save();
    ctx.translate(pvX, pvY);
    if (tilt) ctx.rotate(tilt);
    ctx.scale(sxA, syA);
    ctx.translate(-pvX, -pvY);
    if (sh.hi) { const hc = !walk && dn === 'down' && sh.hi.blink && (TT + seed * 1.7) % (3.3 + (seed * 0.53) % 1.9) < 0.14 ? sh.hi.blink[0] : sh.hi[dn][fr]; ctx.drawImage(hc, Math.round(dx0 * Q) / Q, Math.round(dy0 * Q) / Q, hc.width / 2, hc.height / 2); } // avatar sprite NPC: gambar 2x lalu diperkecil, seperti NPC lain
    else blitHD(sh[dn][fr], dx0, dy0);
    ctx.restore();
    if (cs) cosHD(cs, dx, dy, sh, dir, 1);
    if (rodCb && dir !== 1) rodCb(dx, dy, sh);
    if (rodCb && ROD_HAND && !opt.hold && dir !== 1) { // satu lengan & satu tangan bersih memegang gagang joran (saat balik badan disembunyikan di belakang badan)
      const hx = ROD_HAND[0] + Math.sin(TT * 9) * (opt.reeling ? 1 : 0.2), hy = ROD_HAND[1], sgn = ROD_HAND[0] >= dx + sh.w / 2 ? 1 : -1;
      drawArm(dx + sh.w / 2 + 5 * sgn, dy + 22, hx, hy, 1.5 * sgn, '#e9eef5');
    }
    if (opt.hold) drawHold(opt.hold, x + ox, y + oy, sh, opt.holdKey || 'me', opt.holdLabel || '');
    return { dx, dy, sh };
  }
  function drawPet(id, p, x, y) {
    const sh = PA.petSheet(id), fr = p.moving ? Math.floor(p.wt * 8) % 4 : (Math.floor(p.wt * 2) % 2) * (sh.floats ? 1 : 0);
    const img = sh.hiR ? (p.dir === 2 ? sh.hiL : sh.hiR)[p.moving ? Math.floor(p.wt * 12) % sh.nw : sh.nw + Math.floor(p.wt * 5) % sh.ni] : (p.dir === 2 ? sh.left : sh.right)[fr]; // pet hewan: bingkai animasi resolusi penuh
    const pWave = Math.sin(TT * (p.moving ? 10 : 3.2) + x * 0.05);
    const hover = sh.floats ? Math.sin(TT * 3) * 1.7 - 3 : (p.moving ? -Math.abs(pWave) * 1.6 : pWave * 0.35);
    const pSy = sh.floats ? 1 : (1 + (p.moving ? -Math.abs(pWave) * 0.04 : pWave * 0.025));
    const pSx = sh.floats ? 1 : (1 / pSy);
    const px = x - cam.x, py = y - cam.y;
    shadow(px, py - 1, sh.floats ? 4 : (p.moving ? Math.max(4.8, 6 - Math.abs(pWave) * 0.8) : 6));
    ctx.save();
    ctx.translate(px, py + hover);
    ctx.scale(pSx, pSy);
    if (sh.hiR) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, Math.round(-sh.w / 2 * Q) / Q, Math.round((-sh.h + 3) * Q) / Q, sh.w, sh.h); ctx.imageSmoothingEnabled = false; } else blitHD(img, -sh.w / 2, -sh.h + 3);
    ctx.restore();
  }

  /* ---------- memancing (top-down) ---------- */
  function silhouette(spr, k) {
    const key = spr.key + '|' + (spr.mut || '') + '|' + k; let s = sil.get(key); if (s) return s;
    const sw = spr.pw || spr.w, sh = spr.ph || spr.h; s = document.createElement('canvas'); s.width = sw; s.height = sh; const x = s.getContext('2d');
    x.drawImage(spr.frames[k % spr.frames.length], 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#06182a'; x.fillRect(0, 0, sw, sh);
    sil.set(key, s); return s;
  }
  function fishScale(item, spr) {
    return fishLen(item) / Math.max(spr.w, spr.h);
  }
  function drawFishAt(spr, x, y, ang, sc, alpha, silh, ri) {
    const sx = x - cam.x, sy = y - cam.y; if (sx < -60 || sy < -60 || sx > W + 60 || sy > H + 60) return;
    let hs = spr._hs; if (hs === undefined) { hs = 0; const k = String(spr.key || spr.w + 'x' + spr.h); for (let i = 0; i < k.length; i++) hs = (hs * 31 + k.charCodeAt(i)) >>> 0; spr._hs = hs; }
    const pr = (hs % 997) / 997, ph = x * 0.05 + y * 0.037 + pr * 40; // kepribadian per spesies: ada yang santai, ada yang gesit
    const burst = 0.5 + 0.5 * Math.sin(TT * (0.7 + pr * 0.9) + ph), sp = 0.55 + pr * 0.7 + burst * 0.9; // meluncur ↔ mengibas cepat
    const fk = Math.floor(TT * (7 + 14 * sp) + x * 0.11 + y * 0.07), fr = spr.frames[fk % spr.frames.length];
    const wob = Math.sin(TT * (4 + 5 * sp) + ph) * (0.05 + 0.07 * burst) + Math.sin(TT * 1.3 + ph * 1.7) * 0.04;
    ang += wob; // badan meliuk mengikuti kibasan ekor
    ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); ctx.rotate(ang); if (Math.cos(ang) < 0) ctx.scale(1, -1); ctx.scale(sc * (1 + 0.035 * Math.sin(TT * (5 + 4 * sp) + ph)), sc * (1 - 0.045 * Math.sin(TT * (5 + 4 * sp) + ph + 1)));
    if (silh) {
      if (ri >= 3) { ctx.globalAlpha = 0.13 + 0.05 * Math.sin(TT * 5); ctx.fillStyle = D.RAR[ri].color; ctx.beginPath(); ctx.ellipse(0, 0, spr.w * 0.75, spr.h * 0.95, 0, 0, 6.2832); ctx.fill(); }
      ctx.globalAlpha = alpha; ctx.drawImage(silhouette(spr, fk % spr.frames.length), -spr.w / 2, -spr.h / 2, spr.w, spr.h);
    } else { ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(fishHD(fr), -spr.w / 2, -spr.h / 2, spr.w, spr.h); ctx.imageSmoothingEnabled = false; }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  /* tali pancing cepat: 1 stroke bezier (ganti 100-250x fillRect per frame -> FPS jauh lebih stabil) */
  function lineTo(x0, y0, x1, y1, sag, col, a, lw) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = col;
    ctx.lineWidth = lw || 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + sag * 1.35, x1, y1);
    ctx.stroke();
    ctx.restore();
  }
  /* tali elektrik berpilin putih-cyan saat tarik/reel & getar ringan saat gigit (tanpa shadowBlur) */
  function drawReelLine(x0, y0, x1, y1, tense, col, isBite) {
    const dx = x1 - x0, dy = y1 - y0, ln = Math.hypot(dx, dy) || 1;
    const nx = -dy / ln, ny = dx / ln;
    const segs = 14;
    const amp = isBite ? 1.8 : (tense ? 4.4 : 2.8);
    const freq = isBite ? 3.5 : (tense ? 6.5 : 4.5);
    const spd = isBite ? 24 : (tense ? 22 : 13);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // 1) aura cyan lembut (1 path, tanpa shadowBlur)
    ctx.globalAlpha = isBite ? 0.35 : (tense ? 0.62 : 0.42);
    ctx.strokeStyle = col || '#72eeff';
    ctx.lineWidth = tense ? 2.9 : 2.1;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, env = Math.sin(Math.PI * t);
      const w = (Math.sin(t * freq * 3.14159 - TT * spd) * 0.72 + Math.sin(t * freq * 6.28318 + TT * (spd * 0.85)) * 0.28) * amp * env;
      const sx = x0 + dx * t + nx * w, sy = y0 + dy * t + ny * w + env * (tense ? 0.5 : 1.3);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    // 2) inti putih tajam di atasnya (berlawanan fase sedikit biar efek spiral hidup)
    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = tense ? '#ffffff' : (isBite ? '#fff6c8' : '#e8fbff');
    ctx.lineWidth = tense ? 1.25 : 1.05;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, env = Math.sin(Math.PI * t);
      const w = Math.sin(t * freq * 3.14159 - TT * spd + 0.55) * amp * 0.75 * env;
      const sx = x0 + dx * t + nx * w, sy = y0 + dy * t + ny * w + env * (tense ? 0.5 : 1.3);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();
  }
  /* cipratan air ringan di sekitar pelampung saat tarik/reel (nol alokasi) */
  function drawReelSplash(px, py, tense) {
    const p1 = (TT * (tense ? 3.2 : 2.1)) % 1;
    const p2 = (TT * (tense ? 3.2 : 2.1) + 0.5) % 1;
    ctx.save();
    ctx.strokeStyle = tense ? '#e6fcff' : '#c8efff';
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = (1 - p1) * 0.72;
    ctx.beginPath(); ctx.ellipse(px, py + 1, 5 + p1 * (tense ? 14 : 9), 2 + p1 * (tense ? 5 : 3.2), 0, 0, 6.2832); ctx.stroke();
    ctx.globalAlpha = (1 - p2) * 0.58;
    ctx.beginPath(); ctx.ellipse(px, py + 1, 4 + p2 * (tense ? 12 : 8), 1.6 + p2 * (tense ? 4.2 : 2.8), 0, 0, 6.2832); ctx.stroke();
    // 4 titik percikan kecil memantul
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      const ph = (TT * (tense ? 4.5 : 3.0) + i * 0.25) % 1;
      const ang = (i * 1.5708) + TT * 1.4;
      const rx = px + Math.cos(ang) * (4 + ph * (tense ? 9 : 6));
      const ry = py - Math.sin(ph * 3.14159) * (tense ? 8 : 5) + 1;
      ctx.globalAlpha = (1 - ph) * 0.85;
      ctx.fillRect(Math.round(rx), Math.round(ry), tense ? 2 : 1.5, tense ? 2 : 1.5);
    }
    ctx.restore();
  }
  const RODV = [[0.5, 0.5], [-0.5, -0.85], [-0.95, -0.35], [0.95, -0.35]];
  function rodAngle(P, fs, rod) {
    const a = P.aim, st = fs.st, bv = RODV[P.dir];
    let fx = bv[0] + Math.cos(a) * 0.4, fy = bv[1] + Math.sin(a) * 0.28, bend = 0.25, jit = 0;
    if (st === 'charge') { fx = -Math.cos(a) * 0.3 + bv[0] * 0.3; fy = -0.95; bend = -0.2 - fs.power * 0.3; }
    else if (st === 'cast') { const p = clamp(fs.t / 0.22, 0, 1); fx = lerp(-Math.cos(a) * 0.3 + bv[0] * 0.3, fx, p); fy = lerp(-0.95, fy, p); bend = lerp(-0.4, 0.25, p); }
    else if (st === 'wait') bend = 0.3 + Math.sin(TT * 1.1) * 0.03;
    else if (st === 'bite') bend = 0.6 + Math.sin(TT * 40) * 0.12;
    else if (st === 'reel') { const r = fs.reel, pl = r ? r.pull : 0; bend = 0.6 + (r ? (1 - r.prog) * 0.25 : 0) + pl * 0.035 + Math.sin(TT * 30) * (0.04 + pl * 0.012) * (r ? r.shake : 0); jit = Math.sin(TT * 24) * (0.02 + pl * 0.006) * (r ? r.shake : 0); }
    else if (st === 'result') bend = 0.15;
    return { ang: Math.atan2(fy, fx) + jit, bend };
  }
  let rodFxT = 0;
  /* gambar joran + tali + pelampung + ikan, dipanggil oleh gambar pemain */
  const FS = { tip: null, bob: null, hand: null };
  function drawRodFor(dx, dy, sh) {
    const G = PA.G, fs = G.fs, P = PA.Play.P, rod = G.rodOf();
    const showing = fs.st !== 'idle' || P.aimShow > 0 || PA.Hud.rodOut();
    FS.tip = null;
    if (!showing) return;
    const hd = sh.hand[DIRN[P.dir]], hxp = dx + hd[0], hyp = dy + hd[1];
    const ra = rodAngle(P, fs, rod);
    const len = 23 + Math.min(8, rod.p);
    const tip = PA.drawRod(ctx, rod, hxp, hyp, ra.ang, ra.bend, TT, len, null);
    if (hdOn && P.dir !== 1) PA.RodHD.queue('me', rod, tip.pts, fs.st !== 'idle', fs.st === 'reel');
    FS.tip = tip; FS.hand = [hxp, hyp]; ROD_HAND = [hxp, hyp];
  }

  function bobWorld(fs, P) {
    const c = fs.cast; if (!c) return null;
    let x = c.x, y = c.y;
    if (fs.st === 'reel' && fs.reel) {
      const r = fs.reel, k = Math.pow(r.prog, 1.8) * 0.5;
      const dxp = P.x - c.x, dyp = P.y - c.y, ln = Math.hypot(dxp, dyp) || 1, nx = -dyp / ln, ny = dxp / ln;
      const off = (r.f - 0.5) * 26 * (1 - r.prog * 0.5);
      x = lerp(c.x, P.x, k) + nx * off; y = lerp(c.y, P.y, k) + ny * off;
      if (!Wd.zoneAt(x, y)) { if (lastBob) { x = lastBob.x; y = lastBob.y; } else { x = c.x; y = c.y; } }
    } else if (fs.st === 'wait') { x += Math.sin(TT * 1.3) * 0.5; y += Math.sin(TT * 1.9) * 0.4; }
    else if (fs.st === 'bite') { x += Math.sin(TT * 31) * 0.8; y += Math.sin(TT * 27) * 0.8; }
    lastBob = { x, y };
    return { x, y };
  }
  /* di bawah entitas: siluet ikan, riak */
  function drawUnderwater(dt) {
    const G = PA.G, fs = G.fs, P = PA.Play.P;
    if (PA.Play.mode !== 'world') return;
    // panduan bidik
    const showAim = fs.st === 'idle' && (P.aimShow > 0);
    const chargeAim = fs.st === 'charge';
    if (showAim || chargeAim) {
      const pw = chargeAim ? fs.power : 0.6, tg = PA.Play.target(pw), a = P.aim;
      const ex = tg.ok ? tg.x : tg.ex ? tg.ex.x : P.x + Math.cos(a) * PA.Play.reach(pw), ey = tg.ok ? tg.y : tg.ex ? tg.ex.y : P.y + Math.sin(a) * PA.Play.reach(pw);
      let okc = '#7dffa8';
      if (tg.ok) { const cz = PA.Play.canFishZone(tg.zone); if (!cz.ok) okc = cz.locked ? '#ffd24a' : '#ff6a6a'; } else okc = '#ff6a6a';
      const sx0 = P.x - cam.x, sy0 = P.y - 8 - cam.y, sx1 = ex - cam.x, sy1 = ey - cam.y;
      const n = Math.floor(Math.hypot(sx1 - sx0, sy1 - sy0) / 5);
      ctx.fillStyle = okc;
      for (let i = 1; i <= n; i++) { const t = i / (n + 1); ctx.globalAlpha = chargeAim ? 0.55 : 0.3; ctx.fillRect(Math.round(lerp(sx0, sx1, t)), Math.round(lerp(sy0, sy1, t)), 1, 1); }
      ctx.globalAlpha = (chargeAim ? 0.95 : 0.6) * (0.75 + 0.25 * Math.sin(TT * 8));
      const rx = Math.round(sx1), ry = Math.round(sy1), rr = 4 + (chargeAim ? Math.round(Math.sin(TT * 10) * 1) : 0);
      ctx.fillRect(rx - rr, ry, 2, 1); ctx.fillRect(rx + rr - 1, ry, 2, 1); ctx.fillRect(rx, ry - Math.round(rr * 0.55), 1, 2); ctx.fillRect(rx, ry + Math.round(rr * 0.55) - 1, 1, 2);
      ctx.globalAlpha = 1;
    }
    const c = fs.cast; if (!c || !fs.item) return;
    const st = fs.st; // ikan misteri: tidak ada siluet, bayangan, atau getaran ikan — hanya riak umum & kekuatan tarikan
    if (st !== 'wait' && st !== 'bite' && st !== 'reel') return;
    const b = bobWorld(fs, P) || { x: c.x, y: c.y };
    if (st === 'wait') {
      const appr = fs.biteIn - fs.t;
      if (appr < 1.6 && Math.random() < dt * 5) ring(b.x, b.y, 6, 0.6, '#ffffff'); // riak "sundulan" sebelum gigitan (sama untuk semua ikan)
      if (Math.random() < dt * 1.1) ring(b.x, b.y, 8 + Math.random() * 3, 1.1, '#ffffff');
    } else if (st === 'bite') {
      if (Math.random() < dt * 14) ring(b.x, b.y, 12, 0.5, '#ffffff');
    } else if (st === 'reel' && fs.reel) {
      const r = fs.reel;
      if (Math.random() < dt * (6 + r.pull * 2)) splash(b.x, b.y, 2 + (r.pull >> 1));
      if (r.pull >= 4 && Math.random() < dt * 3) ring(b.x, b.y, 14 + r.pull * 2, 0.7, '#ffffff');
    }
  }
  /* di atas entitas: tali, pelampung, tanda seru */
  /* ---------- Magic Circles & PVFX Spritesheets (aktif untuk Joran Power >= 7) ---------- */
  const MAGIC_SRC = {
    fire: 'data:image/png;base64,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',
    ice: 'data:image/png;base64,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',
    nature: 'data:image/png;base64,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'
  };
  const MAGIC_IMG = {};
  Object.keys(MAGIC_SRC).forEach((k) => { const im = new Image(); im.src = MAGIC_SRC[k]; MAGIC_IMG[k] = im; });
  const PVFX_META = {"splash": {"src": "data:image/png;base64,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", "frames": [[0, 0, 96, 96, 50, 48, 70], [96, 0, 96, 96, 50, 48, 70], [192, 0, 96, 96, 50, 48, 70], [288, 0, 96, 96, 50, 48, 70], [384, 0, 96, 96, 50, 48, 70], [0, 96, 96, 96, 50, 48, 70], [96, 96, 96, 96, 50, 48, 70], [192, 96, 96, 96, 50, 48, 70], [288, 96, 96, 96, 50, 48, 70], [384, 96, 96, 96, 50, 48, 70], [0, 192, 96, 96, 50, 48, 70], [96, 192, 96, 96, 50, 48, 70], [192, 192, 96, 96, 50, 48, 70], [288, 192, 96, 96, 50, 48, 70]]}, "bolt": {"src": "data:image/png;base64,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", "frames": [[0, 0, 64, 64, 60, 42, 32], [64, 0, 64, 64, 60, 42, 32], [128, 0, 64, 64, 60, 42, 32], [192, 0, 64, 64, 60, 42, 32], [256, 0, 64, 64, 60, 42, 32], [320, 0, 64, 64, 60, 42, 32], [384, 0, 64, 64, 60, 42, 32], [448, 0, 64, 64, 60, 42, 32], [0, 64, 64, 64, 60, 42, 32], [64, 64, 64, 64, 60, 42, 32], [128, 64, 64, 64, 60, 42, 32], [192, 64, 64, 64, 60, 42, 32]]}, "water": {"src": "data:image/png;base64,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", "frames": [[0, 0, 72, 52, 70, 50, 26], [72, 0, 72, 52, 70, 50, 26], [144, 0, 72, 52, 70, 50, 26], [216, 0, 72, 52, 70, 50, 26], [288, 0, 72, 52, 70, 50, 26], [360, 0, 72, 52, 70, 50, 26], [432, 0, 72, 52, 70, 50, 26], [504, 0, 72, 52, 70, 50, 26], [0, 52, 72, 52, 70, 50, 26], [72, 52, 72, 52, 70, 50, 26], [144, 52, 72, 52, 70, 50, 26], [216, 52, 72, 52, 70, 50, 26], [288, 52, 72, 52, 70, 50, 26], [360, 52, 72, 52, 70, 50, 26], [432, 52, 72, 52, 70, 50, 26], [504, 52, 72, 52, 70, 50, 26], [0, 104, 72, 52, 70, 50, 26], [72, 104, 72, 52, 70, 50, 26]]}, "arcane": {"src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAgAAAACACAMAAABKiSE5AAAAwFBMVEXbUv6hOeHcXf/UKv/6Q/9jIJv/yP0tEFCZM///pP9IG2z///+DMLv/of+/gP8AAAD3aP/3c/+8Qv//AP/GOP/HSf/IRv/9ef7+gP//hP/4Vv///f+jO9f/5/+AAP+vAP/2cv/sa/QAAP//2P+0QexbHZPWZv+zN//TVf/rZ//OUv9wJK2+Q/+qVf+rKf//l/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3GIa0AAAAMHRSTlP//0cGBv///wX//wH/BAQADg8NAQsrFP8D/wf///8CAyn/Af///wcNDSs3/yQDBv+KXsK2AAAZDUlEQVR42u1dDWOaStMVoybt2/tkYREQiYoCQoj6///dO2cWjVE+Fm2S29vdNjaxQmDnzJmP3RkGz2b81WNgpsAAwAwDADMMAMwwADDDAMAMAwAzDADM+LeM+dwA4C8d67WkMZ/jdb02APjLpE9SXyyOAODv1gYA/Uf0x4p/IZfLneM48zm97JZLeuNzIGAA8K8U/3LpOE+uu9/P5/u96z45znL5ORD4jwMABvQuO4zxtThak/h3JP39g3NkAOdhTxjYEQTWBgDaQ4ahndhC2LYdhvImRYT1hf2N5PrrLpvIn8QP6bvbrTuf4xUYIAjAEPQ7W9ypAP9VAAQZRL9a+RgEgyzorYcwwzwifL++lUP6yp/UH+J3IXUFAEf99OAyCehPgciEb+PeRfCdAHh8/Abxk/D9FcZMDUxE0Ev8cpmFQoiQXpIwg+6tb6AQxSD6h5L8nac9Cdwj4XuOBxNA/xAIPILAnkhAEwGSqW/lF8VqZQMFshcAouj3QiCl8YXyh/hnsxX4n//6voKA7jXIVC5zEj2Rx6ygQTDI+9IvHPl4ucyypXLhteXvPnik7yR9/oIPANnTl+t6RAJaCCDxC7HZbF54kB7gZ9kHANPoozPdGxDRFYbSNOqPmhRH9eQQunsIXJDpH4HBR+QMqHfGUlP904zPgQEAFHSsyPr4YHDk89DPMPEZ4EMQiDXl75C8tx44gBmAUAj998gSuI4eAgLS/aP0aQyHwxV4IHiOtQFwj6FgqUWD6B5iOZc5nYvQoC9/qD8JLFxSMLXbERKjxTKEQIkEpJb8l3kJ8ftFHub0lwAA+OTaCMApyIAUSgibDVFItow7D14r+W9J0FsPzr/nzeeMAN93PH5bIaDjRCNb8G/eVGO1AgQ2wo5v9QF6WISjqCINYukVz+saEZI/K3saAYY0KIqOIrn0oNIaCCDLTbIjiY/C3HNzz8tdLw9H9AZJUc+a4xTEwC8vc6WB85dhIUTcdTAdtnt6gPIT+fu+dwSA5wEBHr9NCHjatZ4oJgdIrFj8bP74hSBAb/h1btDvdQI7yDrq6w9yKHa6Wx0bko5J/j8fUxlFj4+P47E1Ho+jhyjayZEgsdqim4YzthchCcCyrOrFC9mGZAupJ/+sgOSLaoCE/awLPjAAe4iZfh+L/G06BQCm0zcPFECXAgzsO4xAzOKG+EPyGWg8eMR/K8LjZiVG3x0GPvaSvgrEzhzwqJOLQPU/wyUpPtnSrWONaTa30YCYMyI7ANPQaYYh65+EHitJyrJMkkGSWMQFBVChYYBJ/iHUf1O8En9AjfPXohgONyJsRcCa4n+X/ziJEj/9AQD4G0QEiVN9YNlynoDCHyJ82x49xKfxMLJtXJKwg08EgJah6DTmJxkTITpIhpJLvDs60bWexcXtk5BJ/nuncqXZgSbV2UfRkv2AoMMM50QURU4TXrL4CQV0DoJA/pOsQJ6m687USyZI/0n8rpfwIPS8Fpj+rC0YkAsYABdC9pPEeXsjsQMAm81kQj84CcsfjuDTrhmG0haQvxBeHE/i2N1O4q2zj2OPbRIhQP4WANRqYqd0jj5i+5kHJ4cI8bCLFMj+6PhEXTwibJL/CPJXppT0z6mMJyFgBHoQ7d57xvJ3oP44OhkSADzHTSwHHFBmXQGdjOOM9L0IARs60H18hOhCICBrMSFHAthuie8JNST96dEEbOh7AMnzttsOChDQ9JXISf2d7cFx/QNiCodIIGcEXNnAGxmg5rD02vMDiddkUFoQcDzJerFjMlR5UPp2d+76PrYRgPAkyX/Mcnd4MBLGhADpiXYKINiBJfLS8gaOU5IIBlOY4IoDmF06fHBJZyD5J24CEvGmU8/9+Vg6ZEKIFcRSttgeIgAK9+DykbpPNtMTAOgyBkARARLh4cNToyWSMPYk5QfcvE9/PN9RmHEfgA1yA2StJHtG+tcfr9NrRDVE4aS+XUdfQYPlv2UOJ0FuGQEarkRkswFAvKTCKAjAY0OAeWAjUI7bCAAGoCwthwQ4PRt0BYnlhjAC7RQAH5LkX1oEIDLjJQ5+K52ydH8SAlq8SClZTnS3bP8nmwFhbwgADCF/+olxSDOCjzVdhCJ623ti7fGqYJJ16MlTboCoB8DgvtxfWsdpDgmfrsHdOxckMKgn/3f/QC5BXK6jKBxQcNxz5WngkEggWJMULOPXOt5RfPyD51IwwH5g2kIAYVGURPwEoTc+9PWV/3kDGD1vxH7gupUAws2LVZIKe6fjS1wBUTgpYNhEAbAAe9woCIBM/gYyHygA8LcD+AEIDmla9o02AADYiBHSBQ57oPjV/B05xSP+zwYANLu0WrmPGpWUkJ8L+NE/sttbjNJz7ID8WYFZhdkQnF9JvQzThBh+CfKA54CDX/kvJgFvEQXARqQt6hsWP0OHIgeHpTccUPw/ZAw4ROMOUUASRbLNhuSCqD4nwubfTvHfkK/ASQb5L6KAvAE+a7YA0FsS8vRtwko/iAGAeKAI4G2KaBAfgQ1Y15tAVvKH+Eh/lQIwFZARYHoI9H2ANRTRXa5vkf+C+cqtXpxFt1/5eMKF3O3drcs3wBpIKNq6+53s8CPSkCxAuGD4s/xfIcEhTsFcSBSwoBjPHjdeggx/jskDTBz+3aR6Kh1MJDyFS+iQF5AMWl15OsPLyytdQPl+AhxOAYFVEjTChqOlcnroRkEAcACO8lcIoFNQLOD7W2UDGuIANvMijPdbl6bvDTOAu3+jCXS3+xjh6aUb2AaANbmkGM66PwDWS+Q0vIqAvX0nitIL8CgJsgAr+X0AUVR3BlLvQbR8Ipak+z8qsFJhmgHi1ye2AZHVQHgySoqi8CzytzB5JL7D4eXlZTbDJDowSMXMT9oYABZgTkEkzX75quT/whfw5iVebs03fiybXQCydEgBkqzZ76vkzwiY8psqQbhtdAIyBoDHBOCcMxjSSA7FggBApg2AJTHvdEpcvOwf8ks2uzSJNHlskGWH15Ce2x3lwbAIZjM+A945swE1F0AgBL+PImX+PJagEiBDiA0hRYIkwrT++skOi6LIXYt8NqW/h8Mc6Vylw8jE5eRktKVh5DLbvBQIPVmEM/x6QgAzSOINXl6yZSMA9ggBlQUgAhgOT/InBJAhoWCQbQBCwX0DAJAD3tgPFPpvAYAhXwCuHksJ2/hBxYi6AFgT704HM0KAu+6d1F/AEJMIDph+mN+FPgDIBSQN5huAANQN0Ftnc1dzAY/P0v61shEDKP6ABrIAoQOKQ+AEkJuQtgWBYW4xf4CDAYB5JUG6AisPOwJBOsPLfKC8r+H78UNYEALA/EUsF80AgOfiQ+Cbec3gN33eHNIAAMkAEG6sXKDX4/2/KicoduEE+H6sCQDpbKd0htl0e6W+3SGD3JPGTcFiLzMSn7fvYID0gxrt4Q5XNzBnCiBa378DoG5VgAAgfq0oCNyDqx1FoiwAlh+9NR7vd0tmgOYgYDbLKQZg7wOH/5irE7AnQqE9MUBbGLCmIJAMPQWRU4W/H+pwsDDJZMCBYN3RdbKed7xZlwYsFAC2TADV/DEDgjgUAIqPycAOAFiDg1UDgGdNAFjJYE4n0ADAYwMAaAZng2sANGVBfgEA4/E7AOj4w2ygAOA5CgB+3A4A5wwAkODhZgDEOP4dAMXXA4Dv/0YAsAmwrDoTUDcmcY0JsMj5rTUBUdrsR76bACs5HA7WlQlIm/Lgm5l/bgIsEiGNMxOwgwn40QwAQWfIlQtJt84IwAmsPiaAfAAKI8rp8Hj8DHcAs0DiKT/TBMS+/8EEWDx/M+uDCbjIBd7mBNb98kOtE2hZ9U5g2hJIvDuBFo8rJzBtWJ9IVj8+OIEQYTzACY5O4JKdwOZ0vPB/5MccAgSoAGRxHFiyE+iLtNMJnPh+WSEoxuHAj0tOYJFsyi91AukK6PaPTuAk9pucwMmdYaDaidAjDIxaV4TOwkC6/KswsPFg2x/4YXQWBioAnYWBvCRst+XxZ/DhVRiI6SMAKQS98XIAhYHj1jAw9otfhf8D2dxXnn+WwGuJMDCxYitcfn4YOHkPA4+3r8LAQ2MYGB/iuxJBNY5ZSyIoTZ/bF4VbE0FxM3hC20rCRXSeCML9XyWC0uY0jrAGnAjiONBSGsQE4GE9PvcHZShbgmA6QzEc+m6ZeNUJqsNLgk9pJb++IhHkH+L6RNDEb04ExfelgmsQ0JgKTsldiDv2VDSngidR87Gk3mUCJ6AtFUwibEsFz6yktJyySgUfNYh0CEnYZGCVrbuCkAoeDovc9/0PqWB/4pflr+RrUsF+fSqYzFHfVPBdK0JNi0FQ4EODGxl3LwZFhxbmwGIf+QIti0HJoGzeG7zm7UDYB1KzGDTxSIaWxmJQMSxeHewmwSpQdbz/40dS9lkMGtQtBvm6i0FxXLsY5DcvBvUdkzrKuFwSrlsOjiD/uIFw3g1R83JwK3lk5OOP0+bl4Ji0+8IG1iwHh8TgE397hM9m6k+3SULQKbWXg+kU2E0EQ1LyOq5v+b2Wg1npb18OjvsuB/ceB50PXW0IIfvdYv3jODpSQfuGkOe2DSGll6b1G0ImcVSuVt0bQorcs8iPS7y3Snt93h1Y+pobQrD1I3f5EKIBD0lAtSHE19wQQv5mwmb/9g0hsTNxsBfE8/Q2hPQdDXrYbtwncZR2uRGROnscRXVbwjrHxZYwmoRqS9h4vI/i2Cf5d20JK4uiyLEtDyoMBmHxV1vCRPeWsEWWId0SYgcAtoQ52BlYbQmLY50tYZ5355awDW8JO8RHBfqELWGNxBC3oqazOEaVD8XPalP/x02hOoUBF5tCSXnZDx9jQ1gUC7+dAEgMaZoLIABLgnAG6Itp1PFQH4LikC4kYlvhpnFTaNyCnNOmUKfaFDpRhR09N4UqovfimLQAALhhU+gkvlH+ZNxbYiSts6ZHK4H6onTCZIChWReCbeHitC3c91EXQOPBjfS3hWMrP0nPSoABl/1HbAuncfO2cJ58/W3hANzN28KVptujB+jPw4dt4b7etvD4cAcHsOo2/6fOCU4fo3MdIPq0R3EpGYGZECPJEKAxdlRhdVUYMu46D7w4EvWxMCRJuE7bY1T0KAzxzwtDKBZ8KXoVhsB7u7EwZHQsAvlQGLJR713r4OBmVW2RYFqnr9pKfEEpfVehVGmYt4x2qskKSsN2v6E0rOhTGhafl4aR/Ashsl6lYR7nBG8oDUNtPIV7qAd9Lw1TpYJC1JSHavoAkzjuh4FTLd+JxL+qQlxya4BTcSjKQ/sXh4oPxaH8Q9mnODQ+Lw4tuDh00bM4lGtCbyoOjckKrIbDU3FoVSkq7FHNh3WdwNutwpHEn79qyLFAa4ia8nChWx6+fC8PrxpMkAan+uXhsSoPD1V5uK/KwzWu/KI8nBHQuzw85vLw1erlbGw2XB5+OwDim81CHD9/9Ui5Ocxq5V82iNCG0OK9QcSMXlSDiLR3g4ilahARf3ODiA0qRfs1iPjTR8AQONfgm1rEJKpFjPhzW8SsyJ29pUXMfwACaBLlV+PWJlFR1SXqz20ShWY5390k6rsG2sQB+nZya5u46KTBf2ybONnZmeY/3isYwru56C06Nor80mEaRf7u8af1izWtYv9yAJhm0WaYdvFmmAdGmIFhHhljhgGAGQYAZhgAmGEAYIYBgBkGAGYYAJhhAGCGAYAZBgBm/LsBkJoJNgC4Z0h5+7Nf6cCgGvc9P9YA4FsAQOILA8GDvpGy/9GjTORhEIS5yEb9z2AAgHHPZpr1gkXA07/ou54twwxbu8XxK8j67OsEdnJUBNg8UBqQA0VG3P0BcOtWBCJenvrqhX7sczBpbHWsENU5SKMDbfELwIdQI2AATj8YCPQCAFnQUESQAfFov5lbh7nNBTnHASnm4VrPLEiSvq3U9wSgJKHXQIsFZMiYyUIyHWG4S+klEGHGaAoNAnQBwARsq9IqW/SrqyH6tbms6ij/mb/CWfJABwBBRdyQWIDizA9vdKv/COUAmXB2J7NPDsHOEYAAsYiBgA4AdpkqLKoev83FRdlOl4FPyl/Rt/BxKmCJpj/t1N/KbI/Jai+kjOSCvgkrg96lwzLgesxrtodd4EpNg4BuALAQSGTDi+evY/I73cJFztrvK96ABisuEYCAnXc8OUSOBNH9NVsrXgcdjWQX/Yt6Y88QMGZAAwBEocKH9IuVMgErX1VIE4W2AYArwIOMn90MZY1Ua59Iyp1icTzBur1Gj/wOIRI7ENcSlPQmfMI2f4TkH4CqmlpogdgCg4AOAJAHVhDrr+yj9ec/wEBh21FH2B8o9ieohNGBP8z/pFyoxyTQZsbliJHSICJlHUTQyAEKIy0IAb5q0WUAcAz7IsgfwmbCDbkwcqHoV9mBdi8MD15GMW52Zi2iU2QvwAEia7YCzNF22Pg7gpCNSVOrV7L/Y9EeLAZkYnpXCv9VDBCxpFdQw4nq7TKJo8orYFy0TZ7MbXb98joVS2XOjoCdy2b/H+Fi0BZfMCMFTf7DWHTlG8AB7X7E3w2AEC2WZgiYSPQHvHNsGYbgiv8rbJldYg94f7LeRZCCrUAThiR7HGG7BofsldQ+MAe9HLqVG2FCaNyABgBI5n+a4QUZg6otzLG+fCFADm2NlgL4iy3NKLhtBRBSL6WwRbsvWCJs+B+x65Ss3AnRK6vxVwEghP9n2/VeEgX4NjzBJgpY52TkG/j/ZCPQrEvk61pyRso47LrgkD8W1LqIkY5myzCyTSRQD4AdeimubNHYiRh+AKlZowuHOK+9mXYGCqh140ac6Ol+IGGEz41qCGCsqdhBz8TmXwSAzOZmik1uerQABaya+q2Tg7ZqdREqnqcwIa9TTMQdVezYMugTsAHy6vBsrLliSB+1M0MBNQAIuM1qiwijUMXyQZMHQAdP2hrKTSDnei+AU/5Co59LxAocXof4Y121RjLA5AJqACA4h9fSTS+iyV8NGzquozsh0HNo+W3xIUbTxpqexZKX60KdSw7R9+nS0gT5ONN9vKF0MpEbG3AFAO6yiwDwuY0COKFbM9PrgMlBdjSGjCUHAsH6SoMRAmpSuJ1cZvPgAoY73ZvehcYNrAEAO/kCLFxP4xPk9UVTJL+AZuuQcIDPXfkZnAPWpfDrhWH0Atd37LDVzCSDrgEgVrAAIIBDA3/DABfDVd1Uh2w/NJRwxx8Mr53DTgey5bNkQXqYdXIYOqKVvxIAIVx8AQvQROMxDDCW9sO6KA6KrROHE1Vcx3GBrR+bBXACgkud7uHYY13CBIJXAEASgLi53Q9fIA6gcO3qU1gG0mrHDSuC3tsf+odLTs8t9K55EYjk4lcFuaYHefIjjRd4DQD4gKLjSfGSl/RqQMLv63nx9vWjm9De2tZVYfYCLwAQaiQRz2POjjWHvxEAa5sZoAsAzAD2uiYNRGKtSfCkWp+UYPVcFwA5ffgCAIEd7PTveheMAwMAHQBE0eQj20v1KW0ApHF6HwCizwGAbQBwZQIiTROAT+mbgFTXBCR9TIAwJuB3AyCKKiewHQCLCdaLLwFAHl3Gvp2+E3j1Zi8n0DZO4GeEgXjSTsczA0PxgxigNgxEJlijlgxeRHJ/GBjdFwaOTRhYlwgaFnY8bEUAnr/TkAiyV3Zy6EbAzrYHh6Q2EaRZitiQCEr7JILGJhF0DQDk+YXfvp4/4QXj+lTwSmM5n/WXGOD3p4LHfVLBY5MKvgaAVAs9bYtBz/HBbnj84nExqNsFsAerexeDRM1i0LjPYtDYLAZdA+C5WuttefovWwC/fTm4k7+TH8n3LwePjQtwDQCQM2QYtUgPz99t3RAiO9XXH7RsCNGJIho2hNhmQ8idAHjOmAKulwMmJzuP5/K2bAnzO1b00q4tYVrLyQ1bwmyzJexeAOwEr/VBDz9sCcBCMG8G6NoUSrJt9a7Tzk2hOj5Ew6ZQe2w2hd4JgLNt4Urm7xCA/Lu3hfOeb1mTP5pU8v/UbeF6nh02DxkXsAEA74Uhl8mAKNIqDPGrwpDL3b0KT9qFIVGb+prCkM8DwFlp2IX4o56lYVcijFXtl+/fWBqmTqhXGtYWyJrSsFYAQIuPxaHyJPzorDi0bXJbi0NRFsS1w59YHGqb4tB7AdBdHt6WJvhQHn7le/PTnD+3PNxuLg/nZUlTHt4JgOeIG0Qg3VPTIKJr6s4aRFy0eOG+I6CHoLlNkGkQ8S8AQKRaxKApTF2LmM4Y671FTKBaxDxft4hJ0xYJCWFaxHwvAJSq+TPVJKpqE+XbmrHT/U2ihGkS9a0mgDNC723iAIAebeLSujZx9lmbOI0ondtCkhS5TZw0beK+AQA3N4pUntZZo8gKRGeNInUSdXbyCY0ix6ZRZA8AVK1iae6jPq1ilXE/axWLTUaKBI6tYjVSddwqltsFHlvFMghvahW7O7aKHY8N/fcCgBrr9W0tw39Hs+iETIFITLPobwXA880941W7eJjd29rF/yOCQHULJxn+07tdvEDUoJ4XYfMPRvy3AuDecdtTI/C8j3+UAP8JbnlgRBD+T3mEWfC/MDAPjPjTAFDJ8a5HxvxfNcwjY/5UAJjxXwCAGQYAZhgAmPHvHP8P/0KMyXikwXoAAAAASUVORK5CYII=", "frames": [[0, 0, 64, 64, 70, 32, 34], [64, 0, 64, 64, 70, 32, 34], [128, 0, 64, 64, 70, 32, 34], [192, 0, 64, 64, 70, 32, 34], [256, 0, 64, 64, 70, 32, 34], [320, 0, 64, 64, 70, 32, 34], [384, 0, 64, 64, 70, 32, 34], [448, 0, 64, 64, 70, 32, 34], [0, 64, 64, 64, 70, 32, 34], [64, 64, 64, 64, 70, 32, 34], [128, 64, 64, 64, 70, 32, 34], [192, 64, 64, 64, 70, 32, 34], [256, 64, 64, 64, 70, 32, 34]]}};
  const PVFX_IMG = {};
  Object.keys(PVFX_META).forEach((k) => { const im = new Image(); im.src = PVFX_META[k].src; PVFX_IMG[k] = im; });
  const activePvfx = [];
  // Titik pusat (pivot) eksplisit agar animasi selalu presisi di tengah pelampung
  const PVFX_PIVOT = {
    splash: [48, 70],
    bolt:   [32, 32],
    water:  [36, 26],
    arcane: [32, 32]
  };
  function spawnPvfx(key, x, y, sc, followBob) {
    if (!PVFX_META[key] || activePvfx.length > 10) return;
    activePvfx.push({ key, x, y, t: 0, sc: sc || 0.7, follow: !!followBob });
  }
  function drawMagicCircle(key, px, py, rad, rot, alpha) {
    const im = MAGIC_IMG[key];
    if (!im || !im.complete || !im.naturalWidth) return;
    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));
    ctx.scale(1, 0.52);
    ctx.rotate(rot);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, -rad, -rad, rad * 2, rad * 2);
    ctx.restore();
  }
  function drawActivePvfx(dt) {
    for (let i = activePvfx.length - 1; i >= 0; i--) {
      const p = activePvfx[i], meta = PVFX_META[p.key], im = PVFX_IMG[p.key];
      if (!meta || !im || !im.complete) { activePvfx.splice(i, 1); continue; }
      p.t += dt * 1000;
      let acc = 0, fr = null;
      for (let j = 0; j < meta.frames.length; j++) {
        acc += meta.frames[j][4];
        if (p.t < acc) { fr = meta.frames[j]; break; }
      }
      if (!fr) { activePvfx.splice(i, 1); continue; }
      const bx = (p.follow && lastBob) ? lastBob.x : p.x;
      const by = (p.follow && lastBob) ? lastBob.y : p.y;
      const sx = bx - cam.x, sy = by - cam.y;
      const pv = PVFX_PIVOT[p.key] || [fr[5], fr[6]];
      const dw = fr[2] * p.sc, dh = fr[3] * p.sc;
      ctx.save();
      ctx.globalCompositeOperation = p.key === 'splash' ? 'source-over' : 'lighter';
      ctx.globalAlpha = p.key === 'splash' ? 0.92 : 0.95;
      ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], Math.round(sx - pv[0] * p.sc), Math.round(sy - pv[1] * p.sc), Math.round(dw), Math.round(dh));
      ctx.restore();
    }
  }
  let pvfxTickT = 0;
  /* VFX trail ringan terinspirasi palet elemental (tanpa ctx.filter, ramah RAM 2 GB / 60 FPS) */
  const TRAIL_MAX = (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) ? 8 : 16;
  const castTrail = [];
  const rodTrail = [];
  function pushTrail(arr, x, y, life) {
    arr.push({ x, y, life, max: life });
    if (arr.length > TRAIL_MAX) arr.shift();
  }
  function drawRibbonTrail(arr, dt, col, coreCol, wBase) {
    if (!arr.length) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
    if (arr.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < arr.length; i++) {
      const a = arr[i - 1], b = arr[i];
      const f = clamp(b.life / b.max, 0, 1);
      ctx.globalAlpha = f * 0.42;
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1, wBase * f);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.globalAlpha = f * 0.72;
      ctx.strokeStyle = coreCol;
      ctx.lineWidth = Math.max(0.6, wBase * 0.42 * f);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }
  function drawFishingOver(dt) {
    const G = PA.G, fs = G.fs, P = PA.Play.P, st = fs.st, rod = G.rodOf();
    if (PA.Play.mode !== 'world') return;
    const tip = FS.tip;
    // efek joran (tebal & terlihat)
    if (tip && !hdOn) rodEffects(dt, tip, rod, st);
    const trailCol = (rod && RODFXC[rod.fx || 'none']) || '#8be8ff';
    if (!tip || !fs.cast || (st !== 'cast' && st !== 'wait' && st !== 'bite' && st !== 'reel')) {
      if (castTrail.length) castTrail.length = 0;
      if (activePvfx.length && st === 'idle') activePvfx.length = 0;
      if (rodTrail.length) drawRibbonTrail(rodTrail, dt, trailCol, '#ffffff', 3.2);
      if (tip && (st === 'charge' || st === 'result')) lineTo(tip.x, tip.y, tip.x + (st === 'charge' ? -1 : 2), tip.y + 8, 2, '#e6eef0', 0.75);
      return;
    }
    const c = fs.cast; let bx, by, lift = 0;
    const tx = tip.x + cam.x, ty = tip.y + cam.y;
    if (st === 'cast') {
      const p = clamp((fs.t - 0.1) / 0.62, 0, 1), e = p * (2 - p);
      bx = lerp(tx, c.x, e); by = lerp(ty, c.y, e); lift = Math.sin(Math.PI * p) * (16 + 22 * (fs.power || 0.5));
      if (p > 0 && p < 1 && Math.random() < dt * 40) FX.foam(bx, by - lift);
      const px = bx - cam.x, py = by - cam.y - lift;
      if (p > 0.02 && p < 0.99) pushTrail(castTrail, px, py, 0.24);
      drawRibbonTrail(castTrail, dt, trailCol, '#ffffff', 3.6);
      lineTo(tip.x, tip.y, px, py, 4, '#e6eef0', 0.85);
      bobberDraw(px, py, 0);
      return;
    }
    const b = bobWorld(fs, P) || { x: c.x, y: c.y };
    const px = b.x - cam.x, py = b.y - cam.y;
    if (castTrail.length) drawRibbonTrail(castTrail, dt, trailCol, '#ffffff', 3.2);
    if (st === 'bite' || st === 'reel') {
      pushTrail(rodTrail, tip.x, tip.y, st === 'reel' ? 0.26 : 0.18);
      drawRibbonTrail(rodTrail, dt, st === 'bite' ? '#ffe27a' : trailCol, '#ffffff', st === 'reel' ? 3.8 : 2.6);
    } else if (rodTrail.length) {
      drawRibbonTrail(rodTrail, dt, trailCol, '#ffffff', 2.6);
    }
    const rAnim = (rod && rod.p >= 7 && rod.anim) ? rod.anim : null;
    if (rAnim) {
      const tier = rAnim.tier;
      const pulse = 0.85 + 0.15 * Math.sin(TT * (tier === 'max' ? 8 : tier === 'med' ? 5 : 3));
      const baseRad = tier === 'max' ? 28 : tier === 'med' ? 21 : 15;
      const spd = tier === 'max' ? 2.2 : tier === 'med' ? 1.4 : 0.8;
      if (rAnim.circle && (st === 'bite' || st === 'reel' || (st === 'wait' && tier !== 'low'))) {
        drawMagicCircle(rAnim.circle, px, py + 1, baseRad * pulse, TT * spd, st === 'wait' ? 0.36 : (tier === 'max' ? 0.82 : tier === 'med' ? 0.62 : 0.42));
        if (tier === 'max') drawMagicCircle(rAnim.circle === 'fire' ? 'ice' : 'fire', px, py + 1, baseRad * 0.68 * pulse, -TT * spd * 1.4, st === 'wait' ? 0.25 : 0.56);
      }
      pvfxTickT -= dt;
      if ((st === 'bite' || st === 'reel') && pvfxTickT <= 0) {
        pvfxTickT = tier === 'max' ? 0.42 : tier === 'med' ? 0.62 : 0.9;
        const fxs = rAnim.fx || [];
        if (fxs.length) {
          const pick = fxs[Math.floor(Math.random() * fxs.length)];
          spawnPvfx(pick, b.x, b.y, tier === 'max' ? 0.72 : tier === 'med' ? 0.58 : 0.46, true);
        }
      }
    }
    const tense = st === 'reel' && fs.reel && fs.reel.inside;
    if (st === 'reel') {
      drawReelLine(tip.x, tip.y, px, py - 1, tense, (rAnim && rAnim.c1) || (tense ? '#72eeff' : (trailCol || '#9ae8ff')), false);
      drawReelSplash(px, py, tense);
    } else if (st === 'bite') {
      drawReelLine(tip.x, tip.y, px, py - 1, false, (rAnim && rAnim.c2) || '#ffe27a', true);
    } else {
      lineTo(tip.x, tip.y, px, py - 1, 4, '#e6eef0', 0.9, 1.1);
    }
    if (activePvfx.length) drawActivePvfx(dt);
    bobberDraw(px, py, st === 'bite' ? 2 + Math.sin(TT * 30) : st === 'wait' ? Math.sin(TT * 2.2) * 0.8 : (tense ? 1.5 + Math.sin(TT * 26) * 0.6 : 1));
    if (fs.usedBait && st === 'wait') { const bc = PA.baitCanvas(fs.usedBait); ctx.globalAlpha = 0.75; ctx.drawImage(bc, Math.round(px + 4), Math.round(py + 1), Math.round(bc.width * 0.5), Math.round(bc.height * 0.5)); ctx.globalAlpha = 1; }
    if (st === 'wait' || st === 'bite') baitFx(dt, b, px, py, fs.usedBait && D.BI[fs.usedBait], st);
    if (st === 'bite') {
      const by2 = py - 24 - Math.round(Math.abs(Math.sin(TT * 12)) * 2);
      R(px - 4, by2 - 1, 8, 14, '#2a2418'); R(px - 3, by2, 6, 12, '#ffe27a'); R(px - 1, by2 + 1, 3, 6, '#d83a2a'); R(px - 1, by2 + 8, 3, 3, '#d83a2a');
    }
  }
  let baitT = 0, ringT = 0;
  /* efek umpan di pelampung: cahaya warna umpan, percikan naik, cincin riak */
  function baitFx(dt, b, px, py, bait, st) {
    const col = bait ? bait.col : '#ffffff', bite = st === 'bite';
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (bite ? 0.55 : 0.3) + 0.15 * Math.sin(TT * 6);
    ctx.drawImage(glow(col, 9), Math.round(px - 9), Math.round(py - 9)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (!PARTS()) return;
    baitT += dt; const rate = bite ? 30 : 12;
    while (baitT > 1 / rate) { baitT -= 1 / rate; emit('p', b.x + (rnd() - 0.5) * 10, b.y + (rnd() - 0.5) * 4, { vy: -5 - rnd() * 6, vx: (rnd() - 0.5) * 6, life: 0.7 + rnd() * 0.5, max: 1.1, col: rnd() < 0.35 ? '#ffffff' : col, sz: rnd() < 0.3 ? 2 : 1 }); }
    ringT += dt; if (ringT > (bite ? 0.45 : 1.25)) { ringT = 0; ring(b.x, b.y, bite ? 15 : 9, bite ? 0.6 : 1.1, col); }
  }
  function bobberDraw(x, y, dip, rod) { // model pelampung mengikuti joran
    const im = PA.bobberImg(rod || PA.G.rodOf()), top = im.height - 2; x = Math.round(x); y = Math.round(y + dip);
    R(x - 4, y - 1, 9, 2, 'rgba(0,0,0,.22)');
    ctx.drawImage(im, 0, 0, 9, top, x - 4, y - top, 9, top);
    ctx.globalAlpha = 0.45; ctx.drawImage(im, 0, top, 9, 2, x - 4, y, 9, 2); ctx.globalAlpha = 1; // bagian terendam
  }
  /* efek joran yang tebal: aura, partikel padat, jejak */
  const RODFXC = { petal: '#ff9ec0', snow: '#a8e8ff', arc: '#fff27a', ember: '#ff7a2a', star: '#c8b8ff', void: '#ff3b4e', bubble: '#a8e8ff', foam: '#e8f8ff', glint: '#ffffff', none: null };
  function rodEffects(dt, tip, rod, st) {
    const fx = rod.fx || 'none', col = RODFXC[fx];
    if (!col) return;
    const strong = Math.min(1, 0.45 + rod.p * 0.08), act = st === 'idle' ? 0.5 : 1;
    // aura menyala di sepanjang ujung joran
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (0.35 + 0.2 * Math.sin(TT * 5)) * strong * act;
    ctx.drawImage(glow(col, 10 + Math.round(rod.p * 1.6)), Math.round(tip.x - 10 - Math.round(rod.p * 1.6)), Math.round(tip.y - 8 - Math.round(rod.p * 1.3)));
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (!PARTS()) return;
    rodFxT += dt; const rate = (14 + rod.p * 5) * act;
    while (rodFxT > 1 / rate) {
      rodFxT -= 1 / rate;
      if (FX[fx]) { const pts = FS.tip && FS.tip.pts; const q = pts ? pts[Math.floor(pts.length * (0.55 + Math.random() * 0.45))] : [tip.x, tip.y]; FX[fx](q[0] + cam.x, q[1] + cam.y); }
    }
  }

  function drawCatchAnim(dt) {
    if (!catchAnim) return;
    const a = catchAnim; a.t += dt; const P = PA.Play.P;
    const p = clamp(a.t / a.dur, 0, 1);
    const x = lerp(a.x0, P.x, p), y = lerp(a.y0, P.y - 26, p) - Math.sin(Math.PI * p) * 34;
    const fr = a.spr.frames[Math.floor(TT * 16) % a.spr.frames.length], sc = a.sc;
    ctx.save(); ctx.translate(Math.round(x - cam.x), Math.round(y - cam.y)); ctx.rotate(p * 5.0); ctx.scale(sc, sc); { const kq = fr.img ? fr.k2 : fr.k2 ? (fr.k2 >= 3 ? fr.k2 : 2) : 1, fw = fr.width / kq, fh = fr.height / kq; ctx.drawImage(fishHD(fr), -fw / 2, -fh / 2, fw, fh); } ctx.restore();
    if (Math.random() < dt * 40) emit('p', x, y, { vy: 6, g: 20, life: 0.4, max: 0.4, col: '#e8f8ff', sz: 1 });
    if (p >= 1) catchAnim = null;
  }

  /* ============================================================
     HUD tarikan: kanvas layar (piksel CSS) di samping avatar. Ukurannya tetap, tidak ikut zoom dunia
     (zoom in/out tidak lagi membuat menarik ikan lebih mudah). Ikan misteri: ikon netral, tanpa warna rarity.
     ============================================================ */
  let rv = null, rg = null, rvW = 0, rvH = 0, rvD = 1, rvOn = false, rvFF = 'system-ui, sans-serif';
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fishGlyph(g, x, y, s, col, alpha) { // ikon ikan netral: tidak membocorkan jenis atau tier
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = alpha; g.fillStyle = col;
    g.beginPath(); g.ellipse(2, 0, 9, 5.5, 0, 0, 6.2832); g.fill();
    g.beginPath(); g.moveTo(-6, 0); g.lineTo(-13, -6); g.lineTo(-13, 6); g.closePath(); g.fill();
    g.fillStyle = '#10243a'; g.beginPath(); g.arc(7, -1.4, 1.6, 0, 6.2832); g.fill();
    g.restore();
  }
  function rvText(g, t, x, y, size, col, al) { g.font = '800 ' + size + 'px ' + rvFF; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#0a1c3c'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
  const fadeAlpha = (t) => { const p = t % 3.6; return p < 2.3 ? 1 : p < 2.6 ? 1 - ((p - 2.3) / 0.3) * 0.92 : p < 3.3 ? 0.08 : 0.08 + ((p - 3.3) / 0.3) * 0.92; };
  function drawReel() {
    const fs = PA.G.fs, reeling = fs.st === 'reel' && fs.reel, biting = fs.st === 'bite' && fs.biteWin && fs.item;
    if (!reeling && !biting) { if (rvOn) { rv.style.display = 'none'; rvOn = false; } return; }
    if (!rv) { rv = document.createElement('canvas'); rv.id = 'reelhud'; rv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:4;display:none'; document.body.appendChild(rv); rg = rv.getContext('2d'); try { rvFF = getComputedStyle(document.body).fontFamily || rvFF; } catch (e) { /* abaikan */ } }
    const vw = window.innerWidth, vh = window.innerHeight, dp = Math.min(/Android|Mobile/i.test(navigator.userAgent) ? 1 : 2, window.devicePixelRatio || 1);
    if (rvW !== vw || rvH !== vh || rvD !== dp) { rvW = vw; rvH = vh; rvD = dp; rv.width = Math.round(vw * dp); rv.height = Math.round(vh * dp); }
    if (!rvOn) { rv.style.display = ''; rvOn = true; }
    const g = rg; g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, vw, vh);
    const rect = cv.getBoundingClientRect(), S = rect.width / W, P = PA.Play.P;
    const ax = rect.left + (P.x - cam.x) * S, ay = rect.top + (P.y - 14 - cam.y) * S, half = 13 * S + 18;
    const toRight = !(fs.cast && fs.cast.x > P.x);

    if (biting) {
      const w = 12, h = Math.round(clamp(vh * 0.24, 88, 128));
      const bx = clamp(toRight ? ax + half : ax - half - w, 10, vw - w - 10);
      const by = Math.max(46, Math.min(ay - h / 2, vh - h - 115));
      const rem = clamp(1 - fs.t / fs.biteWin, 0, 1), blink = Math.sin(TT * 18) > 0;
      g.fillStyle = 'rgba(0,0,0,.25)'; rrect(g, bx, by + 2, w, h, w / 2); g.fill();
      g.fillStyle = 'rgba(240,248,255,.92)'; rrect(g, bx, by, w, h, w / 2); g.fill();
      g.lineWidth = 2; g.strokeStyle = blink ? '#ffe27a' : '#183252'; rrect(g, bx, by, w, h, w / 2); g.stroke();
      const fh = Math.max(8, Math.round((h - 4) * rem));
      const bGrad = g.createLinearGradient(0, by + h - fh, 0, by + h);
      if (rem < 0.3) { bGrad.addColorStop(0, '#ff9a6a'); bGrad.addColorStop(1, '#ff5a3a'); }
      else { bGrad.addColorStop(0, '#fff08a'); bGrad.addColorStop(1, '#f5a81c'); }
      g.fillStyle = bGrad; rrect(g, bx + 2, by + h - 2 - fh, w - 4, fh, (w - 4) / 2); g.fill();
      rvText(g, 'ANGKAT!', bx + w / 2, by - 13, 12, blink ? '#ffe27a' : '#ffffff');
      return;
    }

    const r = fs.reel, has = (k) => r.tw.indexOf(k) >= 0, tt = TT;
    const th = Math.round(clamp(vh * 0.40, 145, 240));
    const tw = 22, pw = 8, lw = 5, gap = 6;
    const showLine = has('sentak') || r.def > 0;
    const totW = tw + gap + pw + (showLine ? gap + lw : 0);

    // Posisi vertikal tegak lurus tepat di samping karakter (bebas kotak hitam!)
    let x0 = toRight ? ax + half : ax - half - totW;
    if (x0 + totW > vw - 10) x0 = ax - half - totW;
    if (x0 < 10) x0 = ax + half;
    if (r.laneOff) x0 += r.laneOff; // twist 'pindah' menggeser bar kiri/kanan
    x0 = clamp(x0, 10, vw - totW - 10);
    const y0 = Math.max(54, Math.min(ay - th / 2, vh - th - 122));
    const cx = x0 + totW / 2;

    g.save();
    // Efek goyang halus saat twist goyang / sentakan
    const sw = r.swayK > 0 ? r.swayK : 0, jk = r.jPh === 2 ? 1 : 0;
    if (sw > 0 || jk) {
      g.translate(cx, y0 + th / 2);
      g.translate(Math.sin(tt * 17) * (sw * 5 + jk * 2.5), Math.cos(tt * 23) * (sw * 2 + jk * 2));
      g.rotate(Math.sin(tt * 13) * sw * 0.04);
      g.translate(-cx, -(y0 + th / 2));
    }

    // Urutan kolom: track ikan paling dekat karakter
    const colZ = toRight ? x0 : x0 + totW - tw;
    const colP = toRight ? x0 + tw + gap : colZ - gap - pw;
    const colL = toRight ? colP + pw + gap : colP - gap - lw;
    const tb = y0 + th;
    const GC = ['#6ad88a', '#a8e060', '#f2d24a', '#f29a3a', '#ee5a3a', '#ff2d6a'];

    // Garis bayangan jalur pindah (saat twist 'pindah' aktif)
    if (has('pindah') && Math.abs((r.laneTgt || 0) - (r.laneOff || 0)) > 4) {
      const gx = clamp((toRight ? ax + half : ax - half - totW) + (r.laneTgt || 0), 10, vw - totW - 10);
      g.save(); g.globalAlpha = 0.4; g.setLineDash([6, 4]); g.lineWidth = 1.6; g.strokeStyle = '#8ae8ff';
      rrect(g, toRight ? gx : gx + totW - tw, y0, tw, th, tw / 2); g.stroke(); g.restore();
    }

    // Label mini bersih di atas & bawah bar (tanpa kotak gelap)
    if (r.msgT > 0) {
      rvText(g, r.msg, cx, y0 - 15, 11.5, r.msg.indexOf('TERBALIK') >= 0 ? '#e6a8ff' : r.msg === 'GOYANG!' || r.msg === 'KILAT!' || r.msg === 'PINDAH!' ? '#8ae8ff' : '#ff8a6a');
    } else if (r.flash > 0 && r.round > 1) {
      g.globalAlpha = Math.min(1, r.flash * 1.5);
      rvText(g, 'RONDE ' + r.round + '!', cx, y0 - 15, 12, '#ffe27a');
      g.globalAlpha = 1;
    } else {
      rvText(g, 'R' + r.round + '/' + r.rounds, cx, y0 - 12, 10, '#ffe68c');
    }
    rvText(g, PA.G.PULLN[r.pull], cx, tb + 12, 9.5, GC[r.pull]);

    // ---- BAR 1: TRACK VERTIKAL PUTIH/TERANG + ZONA HIJAU GLOSSY
    g.fillStyle = 'rgba(0,0,0,.28)'; rrect(g, colZ, y0 + 2, tw, th, tw / 2); g.fill();
    const trBg = g.createLinearGradient(colZ, 0, colZ + tw, 0);
    trBg.addColorStop(0, 'rgba(244,250,255,.94)');
    trBg.addColorStop(1, 'rgba(206,226,244,.92)');
    g.fillStyle = trBg; rrect(g, colZ, y0, tw, th, tw / 2); g.fill();

    const zoneTint = r.rev ? 'rgba(155,75,230,.32)' : r.revPh === 1 && Math.sin(tt * 20) > 0 ? 'rgba(155,75,230,.22)' : r.jPh === 2 ? 'rgba(235,65,45,.32)' : r.jPh === 1 && Math.sin(tt * 20) > 0 ? 'rgba(255,155,45,.25)' : null;
    if (zoneTint) { g.fillStyle = zoneTint; rrect(g, colZ, y0, tw, th, tw / 2); g.fill(); }

    // Zona hijau bergerak vertikal (r.z: 0 bawah -> 1 atas)
    const zh = Math.max(22, r.zh * th), zy = clamp(y0 + (1 - r.z) * th - zh / 2, y0 + 2, tb - zh - 2);
    g.save(); rrect(g, colZ + 1.5, y0 + 1.5, tw - 3, th - 3, (tw - 3) / 2); g.clip();
    const zGrad = g.createLinearGradient(colZ, 0, colZ + tw, 0);
    if (r.inside) {
      zGrad.addColorStop(0, '#66f0a2');
      zGrad.addColorStop(0.55, '#2ec878');
      zGrad.addColorStop(1, '#1d9e5c');
    } else {
      zGrad.addColorStop(0, '#5ad695');
      zGrad.addColorStop(1, '#26985e');
    }
    g.fillStyle = zGrad; rrect(g, colZ + 2, zy, tw - 4, zh, (tw - 4) / 2); g.fill();
    // Kilau putih vertikal tipis di sisi kiri bar hijau
    g.fillStyle = r.inside ? 'rgba(255,255,255,.52)' : 'rgba(255,255,255,.30)';
    rrect(g, colZ + 4, zy + 4, 3, Math.max(6, zh - 8), 1.5); g.fill();
    g.restore();

    // Garis tepi navy tipis rapi
    g.lineWidth = 2;
    g.strokeStyle = r.def > 0 && Math.sin(tt * 16) > 0 ? '#ff4a36' : r.inside ? '#196e43' : '#183252';
    rrect(g, colZ, y0, tw, th, tw / 2); g.stroke();

    // Anak ikan pengecoh + ikan asli (kontras hitam bersih!)
    const fcx = colZ + tw / 2;
    if (r.kids) r.kids.forEach((k) => {
      const ky = y0 + 10 + (1 - k.f) * (th - 20);
      fishGlyph(g, fcx, ky, 0.65, '#5b7692', 0.45);
    });
    const fa = has('hilang') ? fadeAlpha(r.fadeT) : 1;
    const fy = y0 + 10 + (1 - r.f) * (th - 20);
    if (r.kids) {
      g.globalAlpha = fa; g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,196,46,' + (0.7 + 0.3 * Math.sin(tt * 9)) + ')';
      g.beginPath(); g.arc(fcx, fy, 9.5, 0, 6.2832); g.stroke(); g.globalAlpha = 1;
    }
    fishGlyph(g, fcx, fy, 0.9, '#142230', fa);

    // Panah arah arus kecil
    if (has('arus')) {
      const a = r.cur, dir = a >= 0 ? -1 : 1, py = y0 + th / 2, px = colZ + (toRight ? -7 : tw + 7);
      g.fillStyle = '#0e8fd4';
      g.beginPath(); g.moveTo(px, py + dir * 10); g.lineTo(px - 4, py + dir * 2); g.lineTo(px + 4, py + dir * 2); g.closePath(); g.fill();
    }

    // ---- BAR 2: PROGRESS BAR VERTIKAL SUPER RAMPING
    g.fillStyle = 'rgba(0,0,0,.25)'; rrect(g, colP, y0 + 1.5, pw, th, pw / 2); g.fill();
    g.fillStyle = 'rgba(12,26,46,.78)'; rrect(g, colP, y0, pw, th, pw / 2); g.fill();
    const pr = clamp(r.prog, 0, 1), pfh = Math.round((th - 2) * pr);
    if (pfh > 3) {
      const pGrad = g.createLinearGradient(0, tb, 0, y0);
      if (pr > 0.66) { pGrad.addColorStop(0, '#ffd447'); pGrad.addColorStop(1, '#58e88f'); }
      else if (pr > 0.33) { pGrad.addColorStop(0, '#ffaa3b'); pGrad.addColorStop(1, '#ffe470'); }
      else { pGrad.addColorStop(0, '#e84535'); pGrad.addColorStop(1, '#ff9854'); }
      g.fillStyle = pGrad; rrect(g, colP + 1, tb - 1 - pfh, pw - 2, pfh, (pw - 2) / 2); g.fill();
    }
    g.lineWidth = 1.4; g.strokeStyle = 'rgba(22,48,80,.9)'; rrect(g, colP, y0, pw, th, pw / 2); g.stroke();
    if (pr > 0.05) {
      rvText(g, '★', colP + pw / 2, y0 - 8, 9.5, pr > 0.66 ? '#ffe26a' : 'rgba(255,255,255,.55)');
    }

    // ---- BAR 3 (opsional): SENAR saat twist sentakan / joran lemah
    if (showLine) {
      const lv = clamp(r.line, 0, 1), lh = Math.round((th - 2) * lv);
      g.fillStyle = 'rgba(10,20,36,.78)'; rrect(g, colL, y0, lw, th, lw / 2); g.fill();
      if (lh > 2) {
        g.fillStyle = lv > 0.6 ? '#6ce695' : lv > 0.3 ? '#ffd24a' : '#ff563f';
        rrect(g, colL + 0.5, tb - 1 - lh, lw - 1, lh, (lw - 1) / 2); g.fill();
      }
    }

    g.restore();
  }
  /* ============================================================
     label DOM (nama bangunan, nama pemain lain)
     ============================================================ */
  const tagPool = new Map();
  let tagLayer = null;
  function tag(key, text, wx, wy, cls, dy) {
    if (!tagLayer) tagLayer = document.getElementById('wtags'); if (!tagLayer) return;
    let t = tagPool.get(key);
    if (!t) { const el = document.createElement('div'); el.className = 'wtag ' + (cls || ''); const sp = document.createElement('span'); el.appendChild(sp); tagLayer.appendChild(el); t = { el, sp, text: '', seen: 0 }; tagPool.set(key, t); }
    if (t.text !== text) { t.sp.textContent = text; t.text = text; }
    const k = cv.getBoundingClientRect(); const kx = k.width / W;
    t.el.style.transform = `translate(${Math.round(k.left + (wx - cam.x) * kx)}px, ${Math.round(k.top + (wy - cam.y + (dy || 0)) * kx)}px) translate(-50%, -100%)`;
    t.seen = frameNo; t.el.style.display = '';
    return t;
  }
  let frameNo = 0;
  function sweepTags() { tagPool.forEach((t, k) => { if (t.seen !== frameNo) { if (t.el.style.display !== 'none') t.el.style.display = 'none'; if (frameNo - t.seen > 120) { t.el.remove(); tagPool.delete(k); } } }); }
  function clearGhosts() { tagPool.forEach((t) => t.el.remove()); tagPool.clear(); }
  function ghostPop(uid, text, color, ri) {
    const layer = document.getElementById('gtags'); if (!layer) return;
    const o = PA.MP && PA.MP.posOf ? PA.MP.posOf(uid) : null; if (!o) return;
    const k = cv.getBoundingClientRect().width / W, rect = cv.getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'gpop' + (ri >= 10 ? ' prism' : ''); el.textContent = text; if (ri < 10) el.style.color = color;
    el.style.left = Math.round(rect.left + (o.x - cam.x) * k) + 'px'; el.style.top = Math.round(rect.top + (o.y - 34 - cam.y) * k) + 'px';
    layer.appendChild(el); setTimeout(() => el.remove(), 2400);
    burst(ri, o.x, o.y - 14);
  }

  /* ============================================================
     frame utama
     ============================================================ */
  /* ---------- skala & zoom (cubit 2 jari / scroll mouse) ---------- */
  let zoomC = 1, zoomT = 1, zoomIdle = 0, pinching = false, zoomSaved = 1;
  const dprNow = () => Math.max(1, window.devicePixelRatio || 1);
  function baseScale() {
    const vw = window.innerWidth, vh = window.innerHeight, user = PA.G.state.set.scale || 0;
    const auto = vw >= vh ? Math.round(vh / 195) : Math.round(vw / 210);
    return user ? Math.max(1, Math.min(user, 8)) : Math.max(2, Math.min(auto, 8));
  }
  const clampFov = (v) => Math.max(50, Math.min(110, Math.round(Number(v) || 70)));
  const fovToZoom = (v) => 70 / clampFov(v);
  function zoomRange() { // zoom-out terjauh dibatasi (±960×640 px dunia)
    const b = baseScale(), d = dprNow(), vw = window.innerWidth, vh = window.innerHeight;
    const full = Math.max(0.5, vw / 960, vh / 640); // zoom-out terjauh: ±960×640 px dunia (tidak terlalu jauh)
    return [Math.min(1, full / b), Math.max(1, Math.floor(Math.min(b * 2.3, 14) * d) / d / b)];
  }
  const clampZ = (z) => { const r = zoomRange(); return z < r[0] ? r[0] : z > r[1] ? r[1] : z; };
  function snapZoom(z) { const b = baseScale(), d = dprNow(), c = clampZ(z); if (b * c < 1) return c; return clampZ(Math.max(1, Math.round(b * c * d) / d) / b); } // pas ke piksel perangkat → piksel tetap tajam
  function applyScale(force) {
    const gu = GUV(); if (gu !== curGU) { curGU = gu; clearChunks(); } // layar/tingkat berubah: tanah dipanggang ulang pada resolusi yang cocok
    const vw = window.innerWidth, vh = window.innerHeight, S = baseScale() * (zoomC = clampZ(zoomC));
    const nW = Math.ceil(vw / S), nH = Math.ceil(vh / S);
    const LVp = PA.Perf ? PA.Perf.lv() : { cap: 1900000, qMax: 3, hdDpr: 1.5, hd: true };
    let nQ = Math.max(1, Math.min(LVp.qMax, Math.floor(S * dprNow()))); while (nQ > 1 && nW * nH * nQ * nQ > LVp.cap) nQ--; // resolusi kanvas = resolusi layar (karakter HD)
    if (!force && nW === W && nH === H && nQ === Q && Math.abs(S - SC) < 1e-4) return;
    const oW = W, oH = H; SC = S;
    if (force || nW !== W || nH !== H || nQ !== Q) {
      W = nW; H = nH; Q = nQ; cv.width = W * Q; cv.height = H * Q; ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
      if (!force) { const dx = (oW - W) / 2, dy = (oH - H) / 2; camF.x += dx; camF.y += dy; cam.x = Math.round(camF.x); cam.y = Math.round(camF.y); } // zoom terpusat di tengah layar
    }
    cv.style.width = W * SC + 'px'; cv.style.height = H * SC + 'px'; cv.style.imageRendering = SC < 1.5 ? 'auto' : '';
    if (hd) { hdOn = !!hg && LVp.hd; hd.style.display = hdOn ? '' : 'none'; const d = Math.min(dprNow(), LVp.hdDpr || 1), pw = Math.round(W * SC * d), ph = Math.round(H * SC * d); if (hd.width !== pw || hd.height !== ph) { hd.width = pw; hd.height = ph; } hd.style.width = W * SC + 'px'; hd.style.height = H * SC + 'px'; }
  }
  function setFov(v) {
    const f = clampFov(v);
    try { PA.G.state.set.fov = f; } catch (e) { /* abaikan */ }
    zoomC = zoomT = zoomSaved = clampZ(fovToZoom(f));
    try { PA.G.state.set.zoom = +zoomT.toFixed(3); } catch (e) { /* abaikan */ }
    applyScale(true);
    return f;
  }
  function resize() { zoomC = zoomT = clampZ(fovToZoom(PA.G.state.set.fov || 70)); applyScale(true); }
  function zoomLive() { /* zoom cubit/scroll dinonaktifkan — pakai FOV di Pengaturan */ }
  function zoomEnd() { pinching = false; zoomIdle = 0; }
  function stepZoom() { /* terkunci ke FOV agar kamera stabil & bebas lag */ }
  function init(canvas) {
    cv = canvas;
    try {
      if (PA.RodHD) { hd = document.createElement('canvas'); hd.id = 'hdfx'; hd.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;image-rendering:auto;z-index:1'; cv.parentNode.insertBefore(hd, cv.nextSibling); hg = hd.getContext('2d'); hdOn = !!hg; }
    } catch (e) { hd = null; hg = null; hdOn = false; }
    prepWater(); zoomC = zoomT = zoomSaved = clampZ(fovToZoom(PA.G.state.set.fov || 70)); resize(); snapCam();
    window.addEventListener('resize', resize);
  }
  function snapCam() { camTarget(); camF.x = camTx; camF.y = camTy; cam.x = Math.round(camF.x); cam.y = Math.round(camF.y); }
  let camTx = 0, camTy = 0;
  function camTarget() {
    const P = PA.Play.P;
    if (PA.Play.mode === 'aq' && PA.Aqua) {
      const b = PA.Aqua.bounds;
      camTx = b.w <= W ? -(W - b.w) / 2 : clamp(P.x - W / 2, 0, b.w - W);
      camTy = b.h <= H ? -(H - b.h) / 2 : clamp(P.y - 14 - H / 2, 0, b.h - H);
    } else if (PA.Play.mode === 'int' && PA.Interior) {
      const b = PA.Interior.bounds;
      camTx = b.w <= W ? -(W - b.w) / 2 : clamp(P.x - W / 2, 0, b.w - W);
      camTy = b.h <= H ? -(H - b.h) / 2 : clamp(P.y - 8 - H / 2, 0, b.h - H);
    } else {
      let fx = P.x, fy = P.y - 12; const fs = PA.G.fs, c = fs.cast;
      if (c && (fs.st === 'cast' || fs.st === 'wait' || fs.st === 'bite' || fs.st === 'reel' || fs.st === 'result')) { fx = lerp(fx, c.x, 0.45); fy = lerp(fy, c.y, 0.45); }
      else if (fs.st === 'charge' || P.aimShow > 0) { const k = fs.st === 'charge' ? 0.22 + fs.power * 0.5 : 0.35; fx += Math.cos(P.aim) * 36 * k; fy += Math.sin(P.aim) * 36 * k; }
      camTx = clamp(fx - W / 2, 0, Math.max(0, WPX - W)); camTy = clamp(fy - H / 2, 0, Math.max(0, HPX - H));
      if (W > WPX) camTx = -(W - WPX) / 2; if (H > HPX) camTy = -(H - HPX) / 2;
    }
  }
  let bakeBudget = 0, curGU = GUV(), wvT = 0, wvPh = 0, wsPh = 0, windS = 1;
  function drawGround() {
    const c0 = Math.max(0, Math.floor(cam.x / CH)), c1 = Math.min(CX - 1, Math.floor((cam.x + W - 1) / CH));
    const r0 = Math.max(0, Math.floor(cam.y / CH)), r1 = Math.min(CY - 1, Math.floor((cam.y + H - 1) / CH));
    const wan = SET().wanim !== false, EV = PA.G.env, wA = EV.wAmt || 0, stormy = EV.weather === 'storm' ? wA : 0, rainy = EV.weather === 'rain' ? wA : 0;
    const dtw = Math.min(0.1, Math.max(0, TT - wvT)); wvT = TT; // ombak ikut cuaca: hujan & badai membuat ombak lebih cepat, lebih tinggi, dan sapuan pantai lebih jauh
    windS += ((1 + rainy * 0.7 + stormy * 2.1) - windS) * Math.min(1, dtw * 0.8);
    if (wan) { wvPh += dtw * 1.6 * windS; wsPh += dtw * 1.1 * (1 + stormy * 1.1 + rainy * 0.3); }
    const wsp = wan ? wsPh : 2.3, wsi = Math.floor(wsp) % NW, wsf = wsp - Math.floor(wsp), wp = wan ? wvPh : 3.4, wi = Math.floor(wp) % NW, wf = wp - Math.floor(wp), fa = (0.62 + 0.38 * Math.sin(TT * (1.7 + stormy))) * (1 + stormy * 0.25);
    const cm = 1 + stormy * 0.9 + rainy * 0.3; // penguat kilau puncak ombak
    ctx.fillStyle = '#0a2860'; ctx.fillRect(0, 0, W, H);
    const smq = PA.Perf ? PA.Perf.lv().sm : 'low'; ctx.imageSmoothingEnabled = !!smq; if (smq) ctx.imageSmoothingQuality = smq;
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const ch = chunkAt(cx, cy), x = cx * CH - Math.round(cam.x), y = cy * CH - Math.round(cam.y);
      ctx.drawImage(ch.c, x, y, CH, CH);
      if (ch.lava) lavaVis.push(ch.lava, cx * CH, cy * CH);
      if (ch.water) {
        if (ch.hw) { const l0 = ch.hw[wi], l1 = ch.hw[(wi + 1) % NW]; if (l0) { ctx.globalAlpha = 1 - wf; ctx.drawImage(l0, x, y); } if (l1) { ctx.globalAlpha = wf; ctx.drawImage(l1, x, y); }
          if (cm > 1.02) { const e2 = Math.min(1, cm - 1); if (l0) { ctx.globalAlpha = (1 - wf) * e2; ctx.drawImage(l0, x, y); } if (l1) { ctx.globalAlpha = wf * e2; ctx.drawImage(l1, x, y); } } }
        if (ch.ws) { const l0 = ch.ws[wsi], l1 = ch.ws[(wsi + 1) % NW]; if (l0) { ctx.globalAlpha = 1 - wsf; ctx.drawImage(l0, x, y); } if (l1) { ctx.globalAlpha = wsf; ctx.drawImage(l1, x, y); }
          if (stormy > 0.1) { if (l0) { ctx.globalAlpha = (1 - wsf) * stormy * 0.8; ctx.drawImage(l0, x, y); } if (l1) { ctx.globalAlpha = wsf * stormy * 0.8; ctx.drawImage(l1, x, y); } } }
        if (ch.foam) { ctx.globalAlpha = Math.min(1, fa); ctx.drawImage(ch.foam, x, y + (fa > 0.9 ? 0 : 0)); }
        ctx.globalAlpha = 1;
        const sp = ch.sp;
        for (let i = 0; i < sp.length; i += 4) {
          const v = Math.sin(TT * 1.7 + sp[i + 2] * 40); if (v < 0.86) continue;
          if (ambDark > 0.25 && sp[i + 3] === 0) { glints.push(x + sp[i], y + sp[i + 1], Math.min(1, (v - 0.8) * 4) * 0.55, v > 0.96 ? 2 : 1); continue; }
          ctx.fillStyle = sp[i + 3] === 1 ? '#fff0a0' : sp[i + 3] === 2 ? '#ff80b0' : '#ffffff'; ctx.globalAlpha = (v - 0.8) * 4;
          ctx.fillRect(x + sp[i], y + sp[i + 1], v > 0.96 ? 2 : 1, 1);
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.imageSmoothingEnabled = false;
  }

  function frame(dt) {
    TT += dt; frameNo++;
    const Pl = PA.Play, P = Pl.P, pet = Pl.pet, G = PA.G, s = G.state;
    stepZoom(dt);
    camTarget();
    const k = Math.min(1, dt * 7); camF.x += (camTx - camF.x) * k; camF.y += (camTy - camF.y) * k;
    if (Math.abs(camTx - camF.x) < 0.3) camF.x = camTx; if (Math.abs(camTy - camF.y) < 0.3) camF.y = camTy;
    cam.x = Math.round(camF.x); cam.y = Math.round(camF.y); // kamera bulat: tanah, objek, dan label selalu sejajar (tanpa getar 1px)
    let sx = 0, sy = 0; if (shake > 0) { shake = Math.max(0, shake - dt); sx = Math.round((Math.random() - 0.5) * 4 * shake * 3); sy = Math.round((Math.random() - 0.5) * 4 * shake * 3); }
    ctx.setTransform(Q, 0, 0, Q, sx * Q, sy * Q);
    ambient(dt);
    lights.length = 0; lavaVis.length = 0; glints.length = 0;
    const inAq = Pl.mode === 'aq' && PA.Aqua;
    const inInt = Pl.mode === 'int' && PA.Interior;
    const inRoom = inAq || inInt;
    const ents = [];
    if (inAq) {
      PA.Aqua.drawBack(ctx, cam, TT, W, H);
    } else if (inInt) {
      PA.Interior.drawBack(ctx, cam, TT, W, H);
    } else {
      // bake budget pertama kali: pastikan chunk sekitar siap
      drawGround();
      drawUnderwater(dt);
      drawRings();
      // Lingkaran interaksi + garis panduan di depan setiap pintu bangunan (auto-masuk)
      if (Wd.inter && PA.Interior && PA.Interior.drawRing) {
        const x0 = cam.x - 40, x1 = cam.x + W + 40, y0 = cam.y - 40, y1 = cam.y + H + 40;
        for (let i = 0; i < Wd.inter.length; i++) {
          const it = Wd.inter[i];
          if (it.x < x0 || it.x > x1 || it.y < y0 || it.y > y1) continue;
          const isBld = it.act === 'akuarium_room' || PA.Interior.has(it.act);
          if (!isBld) continue;
          const col = it.act === 'gaya' ? '#ff9be2' : it.act === 'skill' ? '#7ce8ff' : it.act === 'akuarium_room' ? '#62e0ff' : '#ffd36b';
          // Guide line dari depan pintu ke tengah lingkaran
          ctx.save();
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
          ctx.lineDashOffset = -TT * 12;
          ctx.beginPath();
          ctx.moveTo(Math.round(it.x - cam.x), Math.round(it.y - cam.y - 10));
          ctx.lineTo(Math.round(it.x - cam.x), Math.round(it.y - cam.y + 4));
          ctx.stroke();
          ctx.restore();
          PA.Interior.drawRing(ctx, it.x - cam.x, it.y - cam.y + 4, 13, col, TT, 'Masuk');
        }
      }
    }
    // entitas
    const chId = s.char || 'cewek';
    HOLDS.clear();
    const Hd = PA.Hud, hs = !inRoom ? Hd.holdSelf() : null, rodSt = PA.G.rodOf();
    let aura = null;
    if (!inRoom && (hs == null) && (Hd.rodOut() || PA.G.fs.st !== 'idle')) { const ac = RODFXC[rodSt.fx || 'none'] || (rodSt.p >= 3 ? '#8fd8ff' : null); if (ac) aura = { col: ac, k: Math.min(1, 0.35 + rodSt.p * 0.09) * (PA.G.fs.st === 'idle' ? 0.7 : 1) }; }
    if (aura && PARTS() && Math.random() < dt * (3 + aura.k * 8)) emit('p', P.x + (Math.random() - 0.5) * 14, P.y - 3 - Math.random() * 8, { vy: -9 - Math.random() * 7, vx: (Math.random() - 0.5) * 3, life: 0.9 + Math.random() * 0.5, max: 1.3, col: Math.random() < 0.4 ? '#ffffff' : aura.col, sz: Math.random() < 0.3 ? 2 : 1 });
    const hf = hs && hs.item ? D.FI[hs.item.id] : null;
    const hlabel = hf ? ((hs.item.mut && D.MI[hs.item.mut] ? D.MI[hs.item.mut].name + ' ' : '') + hf.name + ' · ' + D.RAR[hf.ri].name + ' · ' + PA.Hud.wt(hs.item.kg).replace('gr', ' gr').replace('kg', ' kg')) : '';
    ents.push({ y: P.y + (P.fly ? 200 : 0), f: () => drawChar(chId, P, P.x, P.y, { moving: P.moving, t: P.wt, rod: hs ? null : drawRodFor, seed: 1, emo: Hd.emoSelf(), cs: PA.Cosm && PA.Cosm.self(), hold: hs, holdLabel: hlabel, aura }) });
    ents.push({ y: pet.y - 0.5, f: () => drawPet(s.pet || 'oren', pet, pet.x, pet.y) });
    const others = PA.MP && PA.MP.others ? PA.MP.others(inRoom ? 'aq' : 'world', cam.x - 30, cam.y - 40, cam.x + W + 30, cam.y + H + 40) : [];
    others.forEach((o) => {
      ents.push({ y: o.y, f: () => drawOther(o) });
      if (o.pt && PA.D.PI && PA.D.PI[o.pt]) { // pet milik pemain lain mengikuti pemiliknya
        const q = OPETS.get(o.uid) || { x: o.x - 14, y: o.y + 3, dir: 3, wt: 0, moving: false, seen: 0 }; OPETS.set(o.uid, q); q.seen = frameNo;
        const sh = PA.petSheet(o.pt), bx = { 0: -13, 1: 13, 2: 15, 3: -15 }[o.dir | 0] || -13, by = { 0: -3, 1: 7, 2: 3, 3: 3 }[o.dir | 0] || 3;
        const tx = o.x + bx, ty = o.y + by + 3, dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy); q.moving = false;
        if (d > 90) { q.x = tx; q.y = ty; } else if (d > 4) { const sp = Math.min(d * 4.2, 70) * dt, k = Math.min(1, sp / d); q.x += dx * k; q.y += dy * k; q.moving = true; if (Math.abs(dx) > 1.5) q.dir = dx > 0 ? 3 : 2; q.wt += dt; } else q.wt += dt * 0.25;
        ents.push({ y: q.y - 0.5, f: () => drawPet(o.pt, q, q.x, q.y) });
      }
    });
    OPETS.forEach((q, u) => { if (frameNo - q.seen > 30) OPETS.delete(u); });
    // objek terlihat
    objVis.length = 0;
    if (inAq) PA.Aqua.items(ctx, cam, TT, ents);
    else if (inInt) PA.Interior.items(ctx, cam, TT, ents);
    else {
      const objs = Wd.objs, x0 = cam.x - 60, x1 = cam.x + W + 60, y0 = cam.y - 4, y1 = cam.y + H + 90;
      for (let i = 0; i < objs.length; i++) { const o = objs[i]; if (o.y < y0 || o.y > y1 + 0 || o.x < x0 || o.x > x1) continue; if (o.water) continue; objVis.push(o); }
      collectLights();
      if (ambDark > 0.08) {
        lights.push({ x: P.x, y: P.y + HERO_Y, r: 0, k: 'hero' });
        for (let i = 0; i < others.length; i++) lights.push({ x: others[i].x, y: others[i].y + HERO_Y, r: 0, k: 'friend' });
        const fst = G.fs.st; if (fst === 'wait' || fst === 'bite' || fst === 'reel') { const bp = bobWorld(G.fs, P); if (bp) lights.push({ x: bp.x, y: bp.y, r: 0, k: 'bob' }); }
      }
      // objek air (teratai) digambar tepat di atas air
      for (let i = 0; i < objs.length; i++) { const o = objs[i]; if (!o.water || o.y < y0 || o.y > cam.y + H + 12 || o.x < x0 || o.x > x1) continue; drawObj(o); }
    }
    ents.sort((a, b) => a.y - b.y);
    let ei = 0;
    if (inRoom) { for (let i = 0; i < ents.length; i++) ents[i].f(); }
    else {
      for (let i = 0; i < objVis.length; i++) {
        const o = objVis[i];
        while (ei < ents.length && ents[ei].y <= o.y) ents[ei++].f();
        drawObj(o);
      }
      while (ei < ents.length) ents[ei++].f();
    }
    drawCatchAnim(dt);
    // kubangan tersembunyi (puddle Secret fish): riak halus ungu-cyan + bintang kecil
    const _sp = Wd.secretPuddle && Wd.secretPuddle();
    if (_sp) {
      const _px = _sp.x - cam.x, _py = _sp.y - cam.y;
      if (_px > -40 && _px < W + 40 && _py > -40 && _py < H + 40) {
        const _p = 0.5 + 0.5 * Math.sin(TT * 2.8);
        ctx.save();
        ctx.globalAlpha = 0.34 + _p * 0.18;
        ctx.fillStyle = '#251a4a';
        ctx.beginPath(); ctx.ellipse(_px, _py, 22, 11, 0, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = '#ff6ab4'; ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.42 + _p * 0.3;
        ctx.beginPath(); ctx.ellipse(_px, _py, 15 + _p * 5, 7 + _p * 2.5, 0, 0, 6.2832); ctx.stroke();
        ctx.fillStyle = '#72eeff'; ctx.globalAlpha = 0.7 + _p * 0.3;
        ctx.fillRect(Math.round(_px + Math.sin(TT * 1.9) * 9), Math.round(_py - 2 + Math.cos(TT * 2.3) * 4), 2, 2);
        ctx.fillStyle = '#ffe9ff';
        ctx.fillRect(Math.round(_px + Math.cos(TT * 2.5) * 6), Math.round(_py + Math.sin(TT * 1.6) * 3), 1.5, 1.5);
        ctx.restore();
      }
    }
    drawFishingOver(dt);
    stepParticles(dt); ambientParts(dt);
    // jejak langkah
    if (P.moving && Pl.mode === 'world' && Math.random() < dt * 5) { const t = Wd.ter[Wd.tileAt(P.x, P.y)]; if (t === T.SAND || t === T.PATH || t === T.ASH || t === T.MUD) emit('p', P.x + (Math.random() - 0.5) * 4, P.y - 1, { vy: -3, life: 0.5, max: 0.5, col: t === T.SAND || t === T.PATH ? '#e8d8a8' : '#8a8488', sz: 1 }); else if (t === T.WET) ring(P.x, P.y, 6, 0.5, '#ffffff'); }
    drawParticles(false);
    // pencahayaan hari/malam, lalu pendar lampu, kilau air, dan partikel yang memancarkan cahaya
    applyLight(inRoom);
    drawLights();
    drawGlints();
    drawParticles(true);
    if (inRoom) PA.Aqua.drawFront(ctx, cam, TT, W, H);
    drawWeather(dt);
    drawReel();
    // label dunia
    worldTags(inRoom, others);
    sweepTags();
    // fade layar
    if (Pl.fade) { ctx.fillStyle = `rgba(6,14,22,${clamp(Pl.fade.a, 0, 1)})`; ctx.fillRect(-4, -4, W + 8, H + 8); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (hdOn) { hg.setTransform(1, 0, 0, 1, 0, 0); hg.clearRect(0, 0, hd.width, hd.height); PA.RodHD.flush(hg, cam, hd.width / W, sx, sy, TT, dt, PARTS()); }
  }

  /* pemain lain (multiplayer) */
  const EMO_O = {}, OPETS = new Map();
  function otherEmo(o) {
    if (!o.em) { delete EMO_O[o.uid]; return null; }
    const pr = String(o.em).split('.'), k = pr[0], seq = pr[1]; let r = EMO_O[o.uid];
    if (!r || r.k !== k || r.seq !== seq) r = EMO_O[o.uid] = { k, seq, t0: TT };
    const age = TT - r.t0; return age > (PA.Hud.DUR[k] || 3.4) ? null : { k, age };
  }
  function drawOther(o) {
    const e = { dir: o.dir || 0 }, hold = PA.Hud.parseHold(o.hd), emo = otherEmo(o);
    const rodo = D.ROI[o.rod] || D.RODS[0], ac = RODFXC[rodo.fx || 'none'] || (rodo.p >= 3 ? '#8fd8ff' : null);
    const hs = { cs: PA.Cosm && PA.Cosm.parse(o.cs), moving: !!o.mv, t: TT + (o.seed || 0), seed: o.seed || 0, rod: null, emo, hold, holdKey: 'u' + o.uid, aura: !hold && ac ? { col: ac, k: Math.min(1, 0.3 + rodo.p * 0.08) * (o.st && o.st !== 'idle' ? 1 : 0.6) } : null };
    if (hold) { const f = D.FI[hold.item.id]; hs.holdLabel = (hold.item.mut ? D.MI[hold.item.mut].name + ' ' : '') + f.name; }
    if (!hold) {
      hs.rod = (dx, dy, sh) => {
        const hd = sh.hand[DIRN[e.dir]], a = o.aim || 0, idle = !o.st || o.st === 'idle';
        const ang = idle ? Math.atan2(RODV[e.dir][1], RODV[e.dir][0]) : Math.atan2(Math.sin(a) * 0.75 - 0.5, Math.cos(a)); const bend = o.st === 'bite' ? 0.6 + Math.sin(TT * 40) * 0.1 : o.st === 'reel' ? 0.7 : 0.3;
        const tip = PA.drawRod(ctx, rodo, dx + hd[0], dy + hd[1], ang, bend, TT, 20, null);
        if (hdOn) PA.RodHD.queue('u' + o.uid, rodo, tip.pts, !idle, o.st === 'reel');
        if (o.bx != null && !idle) { const bx = o.bx - cam.x, by = o.by - cam.y; lineTo(tip.x, tip.y, bx, by - 1, o.st === 'wait' ? 4 : 1, '#e6eef0', 0.8); bobberDraw(bx, by, o.st === 'bite' ? 2 : 0, rodo); if (o.st === 'wait' && Math.random() < 0.02) ring(o.bx, o.by, 8, 1, '#ffffff'); if (o.st === 'bite') { R(bx - 3, by - 20, 6, 10, '#ffe27a'); R(bx - 1, by - 19, 3, 5, '#d83a2a'); } if (PARTS() && Math.random() < dt60() * 10) emit('p', o.bx + (Math.random() - 0.5) * 8, o.by, { vy: -6, life: 0.8, max: 0.8, col: ac || '#ffffff', sz: 1 }); }
      };
    }
    drawChar(o.ch || 'cewek', e, o.x, o.y, hs);
  }
  const dt60 = () => 1 / 60;
  function charTags(key, name, cls, x, y, ti, uid) {
    const hd = HOLDS.get(key), M = PA.MP, Hd = PA.Hud;
    const top = y - 36; // selalu tetap di atas kepala player meski memegang ikan raksasa
    const tt = ti && PA.D.STI[ti] && ti !== 'pemula' ? PA.D.STI[ti] : null;
    const isVip = key === 'me' && PA.G && PA.G.state && PA.G.state.vip;
    const nt = tag(key === 'me' ? 'me' : 'u' + key.slice(1), name, x, top, cls + (tt ? ' has-ti' : '') + (isVip ? ' has-vip' : ''), 0);
    if (nt) {
      if (isVip) {
        if (!nt.vipEl) { nt.vipEl = document.createElement('b'); nt.vipEl.className = 'nvip vip-tag'; nt.vipEl.textContent = '👑 VIP'; nt.sp.parentNode.insertBefore(nt.vipEl, nt.sp); }
      } else if (nt.vipEl) { nt.vipEl.remove(); nt.vipEl = null; }
      if (tt) {
        if (!nt.tiEl) { nt.tiEl = document.createElement('em'); nt.tiEl.className = 'nti'; nt.sp.parentNode.insertBefore(nt.tiEl, nt.sp); }
        if (!nt.tiIn) { nt.tiIn = document.createElement('i'); nt.tiEl.appendChild(nt.tiIn); }
        if (nt.tiAnim !== tt.anim || nt.tiTier !== (tt.ti || 0)) {
          nt.tiAnim = tt.anim; nt.tiTier = (tt.ti || 0);
          nt.tiEl.className = 'nti tr' + (tt.ti || 0);
          nt.tiIn.className = 'ti-' + tt.anim;
        }
        if (nt.tiIn.textContent !== tt.n) nt.tiIn.textContent = tt.n;
      } else if (nt.tiEl) { nt.tiEl.remove(); nt.tiEl = null; nt.tiIn = null; nt.tiAnim = null; }
      if (uid && !nt.el._pf) { nt.el._pf = 1; nt.el.style.pointerEvents = 'auto'; nt.el.style.cursor = 'pointer'; nt.el.addEventListener('click', () => PA.Cosm && PA.Cosm.openProfile(uid)); }
      const spk = !!(PA.Voice && PA.Voice.room() && PA.Voice.isSpeaking(key === 'me' ? PA.Net && PA.Net.uid : key.slice(1)));
      if (nt.talk !== spk) { nt.talk = spk; nt.el.classList.toggle('talk', spk); }
    }
    let ey = top - 16;
    if (hd) {
      const t = tag('h' + key, hd.label, x, top - 15, 'hold', 0);
      if (t) t.el.style.setProperty('--rc', hd.col);
      ey -= 16;
    }
    const sid = key === 'me' ? PA.Net && PA.Net.uid : key.slice(1), say = M && M.saidOf && sid ? M.saidOf(sid) : '';
    if (say) { tag('b' + key, say, x, ey, 'bub', 0); ey -= 26; }
    const em = key === 'me' ? Hd.emoSelf() : (EMO_O[key.slice(1)] && (TT - EMO_O[key.slice(1)].t0 < (Hd.DUR[EMO_O[key.slice(1)].k] || 3.4)) ? EMO_O[key.slice(1)] : null);
    const ek = em && Hd.EMOJI[em.k]; if (ek) tag('e' + key, ek, x, ey, 'emo', 0);
  }
  function worldTags(inRoom, others) {
    const P = PA.Play.P;
    others.forEach((o) => charTags('u' + o.uid, o.n + ' Lv' + o.lv, 'ply', o.x, o.y, o.ti, o.uid));
    charTags('me', PA.G.state.name, 'me', P.x, P.y, PA.G.state.title);
    if (inRoom) { PA.Aqua.labels().forEach((l, i) => tag('aq' + i, l.text, l.x, l.y, l.cls || '', 0)); return; }
    const objs = Wd.objs;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i]; if (!o.label || o.noLabel) continue;
      if (o.x < cam.x - 40 || o.x > cam.x + W + 40 || o.y < cam.y - 10 || o.y > cam.y + H + 90) continue;
      const art = PA.WorldArt.get(o.kind, 0); const hgt = art ? art.oy : 20;
      const big = o.kind === 'shop' || o.kind === 'aq' || o.kind === 'salon' || o.kind === 'shrine';
      const near = Math.hypot(o.x - P.x, o.y - P.y) < Math.min(60, 26 * SC); // zoom jauh: papan kecil hanya muncul jika sangat dekat (tidak numpuk)
      if (!big && !near) continue;
      tag('o' + i, o.label, o.x, o.y - hgt, big ? 'bld' : 'sg', -2);
    }
  }

  PA.G.on('splash', () => {
    const spot = (PA.G.fs && PA.G.fs.cast) || lastBob;
    if (spot) {
      lastBob = { x: spot.x, y: spot.y };
      splash(spot.x, spot.y, 12);
      const r = PA.G.rodOf && PA.G.rodOf();
      if (r && r.p >= 7 && r.anim) spawnPvfx('splash', spot.x, spot.y, r.anim.tier === 'max' ? 0.78 : r.anim.tier === 'med' ? 0.62 : 0.48, true);
    }
    PA.Audio.play('splash'); if (PA.Audio.rodFx) { const rf = PA.G.rodOf && PA.G.rodOf(); if (rf) PA.Audio.rodFx(rf.fx || (rf.anim && rf.anim.circle) || 'none', 'cast'); }
  });
  PA.G.on('bite', () => {
    const spot = (PA.G.fs && PA.G.fs.cast) || lastBob;
    if (spot) {
      lastBob = { x: spot.x, y: spot.y };
      splash(spot.x, spot.y, 8);
      ring(spot.x, spot.y, 16, 0.7, '#ffffff'); if (PA.Audio.rodFx) { const rf = PA.G.rodOf && PA.G.rodOf(); if (rf) PA.Audio.rodFx(rf.fx || (rf.anim && rf.anim.circle) || 'none', 'bite'); }
      const r = PA.G.rodOf && PA.G.rodOf();
      if (r && r.p >= 7 && r.anim) {
        const fx = (r.anim.fx && r.anim.fx[0]) || 'splash';
        spawnPvfx(fx, spot.x, spot.y, r.anim.tier === 'max' ? 0.85 : r.anim.tier === 'med' ? 0.66 : 0.5, true);
      }
    }
  });


  /* ---------- Penghitung FPS ringan (opsional via Pengaturan) ---------- */
  let _fpsEl = null, _fpsCnt = 0, _fpsLast = performance.now();
  function tickFps() {
    const show = !!(PA.G && PA.G.state && PA.G.state.set && PA.G.state.set.showFps);
    if (!show) { if (_fpsEl && _fpsEl.style.display !== 'none') _fpsEl.style.display = 'none'; return; }
    if (!_fpsEl) {
      _fpsEl = document.createElement('div');
      _fpsEl.id = 'fps-badge';
      _fpsEl.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;padding:2px 7px;border-radius:8px;background:rgba(10,16,28,.78);border:1px solid rgba(255,255,255,.25);font:900 11px/1.2 monospace;color:#6dff8a;pointer-events:none;font-variant-numeric:tabular-nums;';
      document.body.appendChild(_fpsEl);
    }
    _fpsEl.style.display = '';
    _fpsCnt++;
    const now = performance.now();
    if (now - _fpsLast >= 400) {
      const fps = Math.round((_fpsCnt * 1000) / (now - _fpsLast));
      _fpsCnt = 0; _fpsLast = now;
      _fpsEl.textContent = fps + ' FPS';
      _fpsEl.style.color = fps >= 50 ? '#6dff8a' : fps >= 30 ? '#ffd859' : '#ff6b6b';
    }
  }
  const API = {
    init, frame, emit, FX, burst, splash, ghostPop, clearGhosts, resize, ring,
    fishHD: (fr) => fishHD(fr),
    reloadWorld() { clearChunks(); try { prepWater(); } catch (e) { if (window.console) console.error(e); } try { snapCam(); } catch (e) {} },
    get L() { return {}; }, get W() { return W; }, get H() { return H; }, get SC() { return SC; }, get cam() { return cam; },
    opetCount: () => OPETS.size, zoomLive, zoomEnd, zoomRange, setFov, get fov() { return clampFov(PA.G.state.set.fov || 70); }, get zoom() { return zoomC; }, get zoomTarget() { return zoomT; },
    toScreen(wx, wy) { const r = cv.getBoundingClientRect(), k = r.width / W; return { x: r.left + (wx - cam.x) * k, y: r.top + (wy - cam.y) * k }; },
    shake(t) { shake = Math.max(shake, t || 0.5); },
    startCatch(item) {
      const f = D.FI[item.id], spr = PA.fishSprite(f, item.mut || null), c = PA.G.fs.cast, b = lastBob || (c && { x: c.x, y: c.y }) || { x: PA.Play.P.x, y: PA.Play.P.y + 20 };
      catchAnim = { spr, t: 0, dur: 0.7, x0: b.x, y0: b.y, sc: Math.min(fishLen(item), 90) / Math.max(spr.w, spr.h) };
      splash(b.x, b.y, 14);
    },
    catchPoint() { const P = PA.Play.P; return { x: P.x, y: P.y - 30 }; },
    reset() { parts.length = 0; rings.length = 0; catchAnim = null; lastBob = null; clearGhosts(); snapCam(); },
    warm() { const c0 = Math.floor(cam.x / CH), c1 = Math.floor((cam.x + W) / CH), r0 = Math.floor(cam.y / CH), r1 = Math.floor((cam.y + H) / CH); for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) if (x >= 0 && y >= 0 && x < CX && y < CY) chunkAt(x, y); },
    snap: snapCam,
    bakeChunk: chunkAt,
    chunkW() { const k = chunks.find((c) => c); return k ? k.c.width : 0; },
    applyQuality() { hdMap = new WeakMap(); hdMap2 = hdMap; cosCache.clear(); if (curGU !== GUV()) { curGU = GUV(); clearChunks(); } applyScale(true); },
    get Q() { return Q; },
  };
  return API;
})();