'use strict';
/* ============================================================
   RADELWISH MANIA — IKAN TAMBAHAN
   Kolam, Rawa, Laut Lepas + 3 spot tersembunyi (Gua Kristal,
   Danau Bintang, Palung Naga). Builder & dekorasi kustom ada di
   file ini; data spesies ada di bagian paling bawah.
   ============================================================ */
(function () {
  const { clamp, makeRamp, hex2rgb } = PA;
  const B = PA.builders, DECOR = PA.DECOR;
  const ramp = (list) => list.map(hex2rgb);

  /* ---------- alat bantu bersama ---------- */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (x, y) => (BAYER[((y | 0) & 3) * 4 + ((x | 0) & 3)] + 0.5) / 16 - 0.5;
  const LT = (() => { const a = [-0.5, -0.62, 0.62], n = Math.hypot(a[0], a[1], a[2]); return a.map((v) => v / n); })();
  // nada 0..4 dari pencahayaan (kiri-atas); bias menggeser terang/gelap
  const toneL = (l, x, y, dith, bias) => clamp(Math.round(l * 2.0 + 1.15 + (bias || 0) + bay(x, y) * (dith == null ? 0.45 : dith)), 0, 4);
  const colors = (sp) => (typeof sp.c === 'string' ? (() => { const a = sp.c.split(','); return { body: a[0], belly: a[1] || null, fin: a[2] || a[0], a1: a[3], a2: a[4] }; })() : sp.c);
  const setAccs = (g, c) => { if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2); };
  const eyeParts = (g, c) => ({ W: g.flat('eyeW', c.ec || '#f7f3e4'), P: g.flat('eyeP', c.ep || '#14121c') });
  function eyeAt(g, x, y, size, ids) {
    if (size <= 1) { g.px(x, y, ids.P); return; }
    if (size === 2) { g.px(x, y, ids.W); g.px(x + 1, y, ids.P); g.px(x, y + 1, ids.P); g.px(x + 1, y + 1, ids.P); return; }
    for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) g.px(x + dx, y + dy, ids.W);
    g.px(x + 1, y + 1, ids.P); g.px(x + 2, y + 1, ids.P); g.px(x + 1, y + 2, ids.P); g.px(x + 2, y + 2, ids.P);
  }
  const lamb = (nx, ny, nz) => nx * LT[0] + ny * LT[1] + nz * LT[2];

  /* Pemberi volume untuk bentuk apa pun: jarak ke tepi → tinggi → normal → nada.
     Semua piksel part `id` (atau part dalam o.same) dibulatkan seperti gundukan. */
  function shade(g, id, o) {
    o = o || {};
    const R = o.R || 4, kz = o.k || 1, dith = o.dith, bias = o.bias || 0;
    const w = g.w, h = g.h, n = w * h;
    const same = o.same ? (pid) => o.same.indexOf(pid) >= 0 : (pid) => pid === id;
    const own = (x, y) => x >= 0 && y >= 0 && x < w && y < h && same(g.p[y * w + x]);
    const z = new Float32Array(n);
    const ir = Math.ceil(R);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (g.p[y * w + x] !== id) continue;
      let m = R + 1;
      for (let dy = -ir; dy <= ir; dy++) for (let dx = -ir; dx <= ir; dx++) {
        const dd = dx * dx + dy * dy; if (dd >= m * m || own(x + dx, y + dy)) continue;
        m = Math.sqrt(dd);
      }
      const t = clamp((m - 0.5) / R, 0, 1);
      z[y * w + x] = Math.sqrt(1 - (1 - t) * (1 - t)) * R * kz;
    }
    const zz = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? z[y * w + x] : 0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (g.p[i] !== id || (o.skip && o.skip(x, y, i))) continue;
      const gx = (zz(x + 1, y) - zz(x - 1, y)) / 2, gy = (zz(x, y + 1) - zz(x, y - 1)) / 2;
      const m = Math.hypot(gx, gy, 1);
      let l = lamb(-gx / m, -gy / m, 1 / m);
      if (o.gl) l += o.gl(x, y);
      g.tov[i] = toneL(l, x, y, dith, bias) + 1;
    }
  }

  /* ---- tabung sepanjang jalur: dasar ular, belut, naga ---- */
  function makeSpine(pts, N) {
    const out = [];
    for (let i = 0; i <= N; i++) { const t = i / N, q = pts(t); out.push({ x: q[0], y: q[1], r: q[2], t }); }
    out.forEach((p, i) => {
      const a = out[Math.max(0, i - 1)], b = out[Math.min(N, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
      p.tx = tx; p.ty = ty; p.nx = -ty; p.ny = tx;
    });
    return out;
  }
  function tubeField(g, pts) {
    const w = g.w, h = g.h, n = w * h;
    const f = { w, h, best: new Float32Array(n).fill(9), vx: new Float32Array(n), vy: new Float32Array(n), s: new Float32Array(n), t: new Float32Array(n), ix: new Int16Array(n).fill(-1) };
    pts.forEach((p, i) => {
      const r = Math.max(p.r, 0.6);
      for (let py = Math.floor(p.y - r); py <= Math.ceil(p.y + r); py++) for (let px = Math.floor(p.x - r); px <= Math.ceil(p.x + r); px++) {
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const dx = px + 0.5 - p.x, dy = py + 0.5 - p.y, e = Math.hypot(dx, dy) / r, k = py * w + px;
        if (e <= 1 && e < f.best[k]) { f.best[k] = e; f.vx[k] = dx / r; f.vy[k] = dy / r; f.s[k] = (dx * p.nx + dy * p.ny) / r; f.t[k] = p.t; f.ix[k] = i; }
      }
    });
    return f;
  }
  const edgeFin = (g, pts, part, t0, t1, hf, side, tone, accEdge) => {
    // sirip memanjang di sisi punggung (side=-1) atau perut (+1) mengikuti jalur
    pts.forEach((p) => {
      if (p.t < t0 || p.t > t1) return;
      const u = (p.t - t0) / (t1 - t0), hh = hf(u, p);
      if (hh <= 0) return;
      for (let k = 0; k <= hh * 2; k++) {
        const d = p.r * 0.8 + k * 0.5, x = p.x + p.nx * side * -1 * d * -1, y = p.y + p.ny * side * d;
        g.px(p.x + p.nx * side * d, p.y + p.ny * side * d, part, k >= hh * 2 - 1 ? 3 : tone == null ? 2 : tone);
        if (accEdge && k >= hh * 2 - 1) g.a[Math.round(p.y + p.ny * side * d) * g.w + Math.round(p.x + p.nx * side * d)] = accEdge;
      }
    });
  };

  /* ========================================================================
     KECEBONG: kepala bulat gendut + ekor mungil, mata besar
     ======================================================================== */
  B.tadpole = function (sp, name) {
    const R = sp.R || 7, T = sp.T || 14, W = T + R * 2 + 6, H = R * 2 + 8;
    const g = new PA.Grid(W, H);
    const c = colors(sp); setAccs(g, c);
    const pBody = g.part('body', makeRamp(c.body), 'vol', {});
    const pBelly = g.part('belly', makeRamp(c.belly || c.body), 'vol', {});
    const pFin = g.part('fin_tail', makeRamp(c.fin || c.body), 'fin', { alpha: 0.85 });
    const ids = eyeParts(g, c);
    const pCheek = g.flat('pipi', c.cheek || '#ff8fa0', { noOl: true });
    const pMouth = g.flat('mulut', '#000'); g.parts[pMouth].color = makeRamp(c.body)[0];
    const pHi = g.flat('kilap', '#ffffff', { noOl: true });
    const xh = T + R + 2, yc = H / 2 + 0.5;
    // ekor: sirip tipis di kiri-kanan otot tengah
    const ty = (x) => yc + Math.sin((x / T) * 5.2 + 0.6) * 1.5 * (1 - x / T) * 1.3;
    for (let x = 1; x < xh - R * 0.5; x++) {
      const u = (x - 1) / (xh - R * 0.5 - 1); // 0 ujung → 1 pangkal
      const half = Math.sin(clamp(u * 1.08, 0, 1) * Math.PI * 0.5 + 0.0) * (R * 0.62) * (0.35 + 0.65 * u) + 0.6;
      const cy = ty(x);
      for (let y = Math.floor(cy - half); y <= Math.ceil(cy + half); y++) if (Math.abs(y + 0.5 - cy) <= half) g.px(x, y, pFin, Math.abs(y + 0.5 - cy) > half - 1.1 ? 3 : 2);
      const rr = (0.7 + u * u * R * 0.42);
      for (let y = Math.floor(cy - rr); y <= Math.ceil(cy + rr); y++) if (Math.abs(y + 0.5 - cy) <= rr) g.px(x, y, pBody);
    }
    // kepala-badan bulat
    const rx = R * 1.05, ry = R * 0.92;
    g.ellipse(xh, yc, rx, ry, pBody);
    g.ellipse(xh - 0.5, yc + ry * 0.55, rx * 0.8, ry * 0.58, pBelly);
    g.fill(0, (x, y) => false);
    // sambungkan ekor ke badan dengan sedikit tonjolan
    g.ellipse(xh - rx * 0.88, yc + 0.2, R * 0.55, R * 0.46, pBody);
    shade(g, pBody, { R: Math.min(R * 0.9, 5), same: [pBody], dith: 0.5, bias: 0.15 });
    shade(g, pBelly, { R: 3, bias: 0.45, dith: 0.4 });
    // bintik emas
    g.mapAcc((x, y, part, i) => (part.id === pBody && x > xh - rx * 0.6 && ((x * 7 + y * 5) % 13 === 0 || (x * 3 + y * 11) % 17 === 0) ? 1 : null));
    // mata besar
    const ex = Math.round(xh + rx * 0.22), ey = Math.round(yc - ry * 0.52);
    eyeAt(g, ex, ey, 3, ids);
    g.px(ex, ey, pHi);
    // pipi & mulut
    g.px(Math.round(xh + rx * 0.5), Math.round(yc + ry * 0.2), pCheek); g.px(Math.round(xh + rx * 0.5) + 1, Math.round(yc + ry * 0.2), pCheek);
    const mx = Math.round(xh + rx * 0.82), my = Math.round(yc + ry * 0.28);
    g.px(mx, my, pMouth); g.px(mx - 1, my + 1, pMouth); g.px(mx - 2, my + 1, pMouth);
    g.meta.anim = { type: 'tail', tailX: Math.round(T * 0.9), amp: 2, tailSpan: Math.round(T * 0.9) };
    return { g };
  };

  /* ========================================================================
     BELUT: tabung panjang dengan sirip rumbai neon
     ======================================================================== */
  B.eel = function (sp, name) {
    const L = sp.L, T = sp.T, amp = sp.amp || 5, waves = sp.waves || 1.5;
    const up = amp + T * 0.5 + 5, W = L + 8, Hh = Math.ceil(up * 2 + 4);
    const g = new PA.Grid(W, Hh);
    const c = colors(sp); setAccs(g, c);
    const pBody = g.part('body', makeRamp(c.body), 'vol', {});
    const pBelly = g.part('belly', makeRamp(c.belly || c.body), 'vol', {});
    const pFin = g.part('fin_ridge', makeRamp(c.fin || c.body), 'fin', {});
    const ids = eyeParts(g, c);
    const pGlow = g.glow('titik', c.dot || '#d8fff0', { noOl: true });
    const pMouth = g.flat('mulut', '#000'); g.parts[pMouth].color = makeRamp(c.body)[0];
    const yc = Hh / 2;
    const spine = (t) => {
      const env = 0.3 + 0.7 * Math.min(1, t * 1.25);
      const r0 = T / 2, r = t < 0.5 ? 0.5 + (r0 - 0.5) * Math.pow(t / 0.5, 0.8) : t < 0.88 ? r0 : r0 * (1 - Math.pow((t - 0.88) / 0.12, 1.6) * 0.45) + (t > 0.86 && t < 0.95 ? 0.35 : 0);
      return [3 + t * (L - 2), yc + Math.sin(t * waves * Math.PI * 2 + (sp.ph || 0)) * amp * env, r];
    };
    const pts = makeSpine(spine, Math.round(L * 3));
    // sirip punggung & dubur (rumbai)
    edgeFin(g, pts, pFin, 0.04, 0.88, (u) => 1.3 + 1.6 * Math.sin(Math.min(1, u * 1.1) * Math.PI * 0.85) + (u < 0.1 ? 0 : 0), -1, 2, 1);
    edgeFin(g, pts, pFin, 0.04, 0.62, (u) => 1.0 + 1.3 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.8), 1, 2, 1);
    const f = tubeField(g, pts);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x; if (f.best[k] > 1) continue;
      const vx = f.vx[k], vy = f.vy[k], z = Math.sqrt(Math.max(0, 1 - vx * vx - vy * vy));
      const belly = f.s[k] > 0.4;
      g.px(x, y, belly ? pBelly : pBody, toneL(lamb(vx, vy, z), x, y, 0.4, belly ? 0.35 : 0.1));
      // pola: cincin neon
      if (!belly && sp.stripe) { const u = f.t[k] * L; if (u % sp.stripe < 1.0 && u > 8) g.a[k] = 1; }
    }
    // bintik bercahaya di sisi
    pts.forEach((p, i) => { if (i % 9 === 0 && p.t > 0.12 && p.t < 0.9) { const x = Math.round(p.x - p.nx * p.r * 0.1), y = Math.round(p.y - p.ny * p.r * 0.1); if (g.get(x, y) === pBody) { g.px(x, y, pGlow); } } });
    // kepala
    const hp = pts[pts.length - 1], hq = pts[pts.length - 12];
    const ex = Math.round(hq.x - hq.nx * hq.r * 0.45 + hq.tx * 0.5), ey = Math.round(hq.y - hq.ny * hq.r * 0.45 + hq.ty * 0.5);
    eyeAt(g, ex - 1, ey - 1, 2, ids);
    for (let i = pts.length - 9; i < pts.length - 1; i++) { const p = pts[i]; g.px(p.x + p.nx * p.r * 0.38, p.y + p.ny * p.r * 0.38, pMouth); }
    const gp = pts[pts.length - 22]; g.px(gp.x + gp.nx * gp.r * 0.2 - 1, gp.y + gp.ny * gp.r * 0.2 - 1, pMouth); g.px(gp.x + gp.nx * gp.r * 0.45 - 1, gp.y + gp.ny * gp.r * 0.45, pMouth);
    g.meta.anim = { type: 'tail', tailX: Math.round(L * 0.55), amp: 2 };
    return { g, spine: pts };
  };

  /* ========================================================================
     ULAR AIR: tabung bersisik berlian, kepala segitiga, lidah bercabang
     ======================================================================== */
  B.snake = function (sp, name) {
    const L = sp.L, T = sp.T, amp = sp.amp || 7, waves = sp.waves || 1.4, lift = sp.lift || 5;
    const up = amp + T * 0.9 + lift + 4, W = L + 12, Hh = Math.ceil(up + amp + T * 0.9 + 6);
    const g = new PA.Grid(W, Hh);
    const c = colors(sp); setAccs(g, c);
    const pBody = g.part('body', makeRamp(c.body), 'vol', {});
    const pBelly = g.part('belly', makeRamp(c.belly || c.body), 'vol', {});
    const ids = eyeParts(g, c);
    const pTongue = g.flat('lidah', '#e8203a', { noOl: false });
    const pMouth = g.flat('mulut', '#000'); g.parts[pMouth].color = makeRamp(c.body)[0];
    const pNos = g.flat('hidung', '#000'); g.parts[pNos].color = makeRamp(c.body)[0];
    const yc = up;
    const spine = (t) => {
      const env = 0.25 + 0.75 * Math.min(1, t * 1.3);
      const r0 = T / 2;
      let r;
      if (t < 0.1) r = 0.6 + (r0 * 0.5 - 0.6) * (t / 0.1);
      else if (t < 0.8) r = r0 * (0.5 + 0.5 * Math.min(1, (t - 0.1) / 0.3));
      else if (t < 0.86) r = r0 * (1 - (t - 0.8) / 0.06 * 0.18);          // leher menyempit
      else if (t < 0.95) r = r0 * (0.82 + (t - 0.86) / 0.09 * 0.45);       // kepala melebar
      else r = r0 * (1.27 - (t - 0.95) / 0.05 * 0.7);                       // moncong
      const x = 4 + t * (L - 6) - (t > 0.85 ? (t - 0.85) * 0 : 0);
      const lf = Math.pow(clamp((t - 0.62) / 0.38, 0, 1), 1.6) * lift;
      return [x, yc + Math.sin(t * waves * Math.PI * 2 + (sp.ph || 0)) * amp * env - lf, r];
    };
    const pts = makeSpine(spine, Math.round(L * 3));
    const f = tubeField(g, pts);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x; if (f.best[k] > 1) continue;
      const vx = f.vx[k], vy = f.vy[k], z = Math.sqrt(Math.max(0, 1 - vx * vx - vy * vy)), t = f.t[k];
      const belly = f.s[k] > 0.5 && t < 0.9;
      const l = lamb(vx, vy, z);
      if (belly) { g.px(x, y, pBelly, toneL(l, x, y, 0.3, 0.55 + (Math.floor(t * L * 0.5) % 2 ? 0 : -0.3))); continue; }
      g.px(x, y, pBody, toneL(l, x, y, 0.5, 0.05));
      // pola
      if (t < 0.84) {
        const u = t * (L - 6) / (sp.sad || 7.5), fu = u - Math.floor(u), sv = f.s[k];
        const on = Math.abs(sv + 0.0) < 0.42 && (fu - 0.5) * (fu - 0.5) * 7 + sv * sv * 2.6 < 0.95;
        if (on) g.a[k] = 1;
        else if (Math.abs(sv) > 0.55 && Math.abs(fu - 0.5) > 0.3 && Math.abs(sv) < 0.92 && (x + y) % 2 === 0) g.a[k] = 2;
      }
    }
    // kepala
    const hp = pts[pts.length - 1], hq = pts[pts.length - 17];
    const nxh = hp.nx, nyh = hp.ny;
    // mata kuning bercelah
    const e0 = pts[pts.length - 20];
    const exx = Math.round(e0.x - e0.nx * e0.r * 0.28 + e0.tx * 1), eyy = Math.round(e0.y - e0.ny * e0.r * 0.28 + e0.ty * 1);
    g.px(exx, eyy - 1, ids.W); g.px(exx + 1, eyy - 1, ids.W); g.px(exx, eyy, ids.W); g.px(exx + 1, eyy, ids.W); g.px(exx, eyy + 1, ids.W); g.px(exx + 1, eyy + 1, ids.W);
    g.px(exx, eyy - 1, ids.P); g.px(exx, eyy, ids.P); g.px(exx, eyy + 1, ids.P);
    // mulut
    for (let i = pts.length - 38; i < pts.length - 2; i++) { const p = pts[i]; g.px(p.x + p.nx * p.r * 0.44, p.y + p.ny * p.r * 0.44, pMouth); }
    // lubang hidung
    g.px(hp.x - hp.tx * 2.5 - hp.nx * hp.r * 0.2, hp.y - hp.ty * 2.5 - hp.ny * hp.r * 0.2, pNos);
    // lidah bercabang
    const mp = pts[pts.length - 3], mx = mp.x + mp.tx * 2 + mp.nx * mp.r * 0.44, my = mp.y + mp.ty * 2 + mp.ny * mp.r * 0.44;
    for (let i = 0; i < 4; i++) g.px(mx + i * mp.tx, my + i * mp.ty + 0.2 * i, pTongue);
    g.px(mx + 4 * mp.tx + 1, my + 4 * mp.ty - 0.6, pTongue); g.px(mx + 4 * mp.tx + 1, my + 4 * mp.ty + 1.6, pTongue);
    g.meta.anim = { type: 'tail', tailX: Math.round(L * 0.45), amp: 2 };
    return { g };
  };


  /* ========================================================================
     DEKORASI untuk B.fish (didaftarkan di PA.DECOR)
     ======================================================================== */
  // bola berarsir cahaya kiri-atas
  function blob(g, part, cx, cy, rx, ry, bias, dith) {
    g.fill(part, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, (x, y) => {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      return toneL(lamb(nx, ny, nz), x, y, dith == null ? 0.4 : dith, bias || 0);
    });
  }
  const colAt = (arr, x) => (arr[clamp(x, 0, arr.length - 1)]);

  /* wen (benjolan kepala koki) */
  DECOR.wen = function (k) {
    const { g, x0, L, topY, botY } = k;
    const pw = g.part('wen', makeRamp(k.c.wen || '#ee4a2c'), 'vol', {});
    const x1 = x0 + Math.round(L * 0.58), x2 = x0 + L - 1;
    const n = 4;
    for (let i = 0; i < n; i++) {
      const cx = x1 + ((x2 - x1) * i) / (n - 1) - 0.5 * (i === n - 1 ? 1 : 0);
      const ty = colAt(topY, Math.round(cx)); if (ty == null) continue;
      const by = colAt(botY, Math.round(cx));
      const r = 2.6 + (i === 1 || i === 2 ? 0.7 : 0);
      blob(g, pw, cx, ty + 0.8 + (i === n - 1 ? 1.4 : 0), r, r * 0.92, 0.1);
    }
    // tutup kepala depan (pipi bawah wen)
    const fx = x2 - 1, ty2 = colAt(topY, fx), by2 = colAt(botY, fx);
    if (ty2 != null) blob(g, pw, fx + 0.5, ty2 + (by2 - ty2) * 0.3, 2.6, (by2 - ty2) * 0.3 + 1, 0.0);
  };

  /* sungut emas berkelok (4 helai) */
  DECOR.goldbarbel = function (k) {
    const { g, x0, L, topY, botY, c } = k;
    const w1 = g.flat('whiskA', c.whisk || '#c07a10', { noOl: true }), w2 = g.flat('whiskB', c.whisk2 || '#ffe27a', { noOl: true });
    const hx = x0 + L - 1, my = Math.round((topY[hx] + botY[hx]) / 2);
    const bez = (p0, p1, p2, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]); } return o; };
    const draw = (p0, p1, p2) => bez(p0, p1, p2, 48).forEach(([a, b], i) => { g.px(hx + a, my + b, w1); if (i % 9 > 5) g.px(hx + a, my + b - 1, w2); });
    draw([1, -3], [9, -11], [15, -2]); draw([0, -5], [6, -11], [11, -8]);
    draw([1, 2], [11, 10], [16, 5]); draw([-1, 4], [5, 13], [11, 10]);
  };

  /* lumut hijau di punggung & rumput air menggantung */
  DECOR.moss = function (k) {
    const { g, x0, L, topY, botY, H, c } = k;
    const pm = g.part('lumut', makeRamp(c.moss || '#6cb840'), 'vol', {});
    const pl = g.part('fin_alga', makeRamp(c.moss2 || '#4a9a3a'), 'fin', { ray: 'y' });
    const rnd = PA.rng('moss' + L + H);
    for (let x = x0 + Math.round(L * 0.1); x < x0 + Math.round(L * 0.78); x += 2) {
      const ty = topY[x]; if (ty == null) continue;
      const u = (x - x0) / L, d = 1.6 + 1.9 * Math.sin(Math.PI * clamp((u - 0.08) / 0.7, 0, 1)) * (0.5 + 0.5 * rnd());
      if (rnd() < 0.82) blob(g, pm, x + 0.5, ty + 0.6, 1.9 + rnd() * 0.9, d * 0.72, 0.15);
    }
    // gumpalan di sisi badan
    for (let i = 0; i < 5; i++) {
      const x = x0 + Math.round(L * (0.25 + rnd() * 0.45)), ty = topY[x], by = botY[x]; if (ty == null) continue;
      const y = ty + (by - ty) * (0.32 + rnd() * 0.4); blob(g, pm, x, y, 1.6 + rnd(), 1.2 + rnd() * 0.6, 0.1);
    }
    // helai rumput air
    [0.34, 0.5, 0.64, 0.2].forEach((u, i) => {
      const x = x0 + Math.round(L * u), by = botY[x]; if (by == null) return;
      const len = 4 + ((i * 3) % 4);
      for (let j = 0; j < len; j++) { g.px(x + Math.sin(j * 0.9 + i) * 0.9, by + 1 + j, pl, j === len - 1 ? 3 : 2); }
    });
  };

  /* sirip kecil kuning (finlet) antara sirip punggung/dubur dan ekor */
  DECOR.finlets = function (k) {
    const { g, x0, L, topY, botY, c } = k;
    const pf = g.part('fin_finlet', makeRamp(c.finlet || '#ffd83a'), 'fin', { ray: 'x' });
    for (let i = 0; i < 7; i++) {
      const t = 0.07 + i * 0.027, x = x0 + Math.round(L * t);
      const ty = topY[x], by = botY[x]; if (ty == null) continue;
      const h = 2 + (i < 3 ? 1 : 0);
      for (let j = 0; j < h; j++) { g.px(x - Math.floor(j * 0.6), ty - 1 - j, pf, j === h - 1 ? 3 : 2); g.px(x + 1 - Math.floor(j * 0.6), ty - 1 - j, pf, 2); }
      if (i < 6) for (let j = 0; j < h; j++) { g.px(x - Math.floor(j * 0.6) + 1, by + 1 + j, pf, j === h - 1 ? 3 : 2); g.px(x + 2 - Math.floor(j * 0.6), by + 1 + j, pf, 2); }
    }
  };

  /* moncong tombak marlin */
  DECOR.bill = function (k) {
    const { g, x0, L, yc, H } = k;
    const pb = g.part('bill', makeRamp(k.c.bill || '#3a4a66'), 'vol', {});
    const len = k.sp.hl || 20, hx = x0 + L - 3, y0 = Math.round(yc) - 1;
    for (let i = 0; i < len; i++) {
      const th = Math.max(1, Math.round(3.2 * (1 - i / len) + 0.6)), yy = y0 - Math.round(i * 0.07) + (i < 3 ? 0 : 0);
      for (let j = 0; j < th; j++) g.px(hx + i, yy + j, pb, j === 0 ? 3 : j === th - 1 ? 1 : 2);
    }
    // rahang bawah pendek
    for (let i = 0; i < 4; i++) g.px(hx + i - 1, y0 + 3 + (i > 2 ? 0 : 0), pb, 1);
  };

  /* kepala martil hiu */
  DECOR.hammer = function (k) {
    const { g, x0, L, H, yc, ids, topY, botY } = k;
    // hapus mata asli
    for (let i = 0; i < g.p.length; i++) if (g.p[i] === ids.pEyeW || g.p[i] === ids.pEyeP) { g.p[i] = ids.pBody; g.tov[i] = 0; g.a[i] = 0; }
    const hx = x0 + L - 5, bw = 6, top = Math.round(yc - H * 0.62), bot = Math.round(yc + H * 0.42);
    const pm = g.part('cephalofoil', makeRamp(k.c.hammer || k.c.body), 'vol', { belly: k.c.belly ? makeRamp(k.c.belly) : null });
    const pe = g.flat('eyeW2', k.c.ec || '#f6f2e0'), pp = g.flat('eyeP2', k.c.ep || '#14121c');
    for (let y = top; y <= bot; y++) {
      const v = (y - top) / (bot - top);
      const w = bw * (v < 0.12 ? 0.55 + v * 3.5 : v > 0.88 ? 0.55 + (1 - v) * 3.5 : 1);
      const ox = Math.round((1 - Math.abs(v - 0.5) * 2) * 1.2) - 0; // melengkung ke depan di tengah
      const x1 = hx + ox + (v < 0.3 ? 0 : 0);
      for (let x = Math.round(x1 - 1); x < x1 + w; x++) {
        const nx = (x - x1) / bw, tone = v < 0.14 ? 3 : v > 0.82 ? (pm ? 0 : 0) : nx < 0.3 ? (v < 0.5 ? 3 : 2) : nx > 0.7 ? 1 : 2;
        g.px(x, y, pm, v > 0.62 && (v > 0.72 || nx > 0.3) ? (v > 0.84 ? 1 : 5) : tone);
      }
    }
    // mata di ujung atas, lubang hidung di tepi depan
    g.px(hx + 2, top + 2, pe); g.px(hx + 3, top + 2, pp); g.px(hx + 2, top + 3, pp); g.px(hx + 3, top + 3, pp);
    g.px(hx + bw + 1, top + 6, pp); g.px(hx + bw, bot - 8, pp);
    // mulut di bawah
    const my = Math.round(yc + H * 0.26);
    for (let i = 0; i < 6; i++) g.px(hx - 2 + i, my + (i > 3 ? 1 : 0), pp);
  };

  /* rahang bawah arwana yang menengadah */
  DECOR.arojaw = function (k) {
    const { g, x0, L, topY, botY, ids } = k;
    const hx = x0 + L - 1, by = botY[hx], ty = topY[hx];
    for (let i = 0; i < 3; i++) { g.px(hx + 1 + i, by - 1 - i, ids.pBody, 1); g.px(hx + i, by - i, ids.pBody, 1); g.px(hx + i, by - 1 - i, ids.pBody, 2); }
  };

  /* rangka tembus pandang (ikan hantu) */
  DECOR.ribs = function (k) {
    const { g, x0, L, topY, botY, ids } = k;
    g.mapAcc((x, y, part) => {
      if (part.id !== ids.pBody) return null;
      const ta = topY[x], bt = botY[x]; if (ta == null) return null;
      const u = (x - x0 + 0.5) / L, v = bt > ta ? (y - ta) / (bt - ta) : 0.5;
      if (u > 0.1 && u < 0.8 && Math.abs(v - 0.44) < 0.07) return 1;
      if (u > 0.3 && u < 0.72 && (x - x0) % 3 === 0 && v > 0.12 && v < 0.88) { const arc = Math.abs(v - 0.44); return arc > 0.1 && arc < 0.4 + (u - 0.3) * -0.3 ? 2 : null; }
      if (u > 0.8 && u < 0.95 && ((Math.abs(v - 0.3) < 0.06) || (Math.abs(v - 0.62) < 0.05 && u < 0.9))) return 1;
      return null;
    });
  };

  /* kabut tipis di sekitar ikan hantu */
  DECOR.mist = function (k) {
    const { g, x0, L, H, yc, up, Hh, W } = k;
    const rnd = PA.rng('mist' + L);
    const m1 = g.glow('kabut1', k.c.mist || '#e8f4ff', { noOl: true, alpha: 0.28 }), m2 = g.glow('kabut2', k.c.mist || '#e8f4ff', { noOl: true, alpha: 0.16 });
    const wisp = (cx, cy, rx, ry, id) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { if (!g.in(x, y) || g.get(x, y)) continue; const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2; if (d <= 1 && rnd() < 0.9 - d * 0.4) g.px(x, y, id); } };
    for (let i = 0; i < 9; i++) { const cx = rnd() * W, cy = Hh - 2 - rnd() * 7; wisp(cx, cy, 4 + rnd() * 6, 1 + rnd() * 1.6, i % 2 ? m1 : m2); }
    for (let i = 0; i < 5; i++) { const cx = x0 * rnd(), cy = yc + (rnd() - 0.5) * H * 1.2; wisp(cx, cy, 3 + rnd() * 4, 1 + rnd() * 1.2, m2); }
  };

  /* wrapper: ikan transparan */
  B.ghostfish = function (sp, name) {
    const r = B.fish(sp, name);
    r.g.parts.forEach((p) => { if (p && (p.kind === 'vol' || p.kind === 'fin')) p.alpha = sp.alpha || 0.66; });
    return r;
  };

  /* sirip cupang: sirip dubur besar & rumbai perut + pita warna pelangi */
  DECOR.bettafins = function (k) {
    const { g, x0, L, H, topY, botY, ids } = k;
    const pa = ids.pAnal;
    const bx = x0 + Math.round(L * 0.62), by = botY[bx];
    const f = k.sp.af || 1;
    // sirip dubur lebar bergelombang
    const pts = [[bx, by - 1], [bx - 3, by + H * 0.45 * f], [bx - L * 0.18, by + H * 0.95 * f], [bx - L * 0.34, by + H * 0.8 * f], [bx - L * 0.5, by + H * 0.42 * f], [bx - L * 0.55, by - 1]];
    g.poly(pts, pa);
    // dua rumbai perut panjang
    for (let s = 0; s < 2; s++) for (let i = 0; i < H * 0.9; i++) { g.px(bx + 2 + s - i * 0.28, by + 1 + i * 0.95, pa, i % 2 ? 3 : 2); }
  };
  DECOR.rainbowfins = function (k) {
    const { g, x0, L, H, topY, botY, ids, yc, tl } = k;
    const cols = (k.sp.rb || ['#ff3a7c', '#ff7a2a', '#ffd22a', '#3ad870', '#2ac8ff', '#8a5aff']);
    const ref = [ids.pTail, ids.pDor, ids.pAnal];
    const bands = ref.map((id) => { const o = g.parts[id]; return cols.map((c, i) => g.part('fin_rb' + id + '_' + i, makeRamp(c), 'fin', { rayFrom: o.rayFrom, rayN: o.rayN, ray: o.ray })); });
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const i = y * g.w + x, pid = g.p[i], ri = ref.indexOf(pid);
      if (ri < 0) continue;
      let u;
      if (ri === 0) u = clamp((x0 - x) / tl, 0, 1) * 0.92 + clamp(Math.abs(y + 0.5 - yc) / (H * 0.8), 0, 1) * 0.3;
      else if (ri === 1) u = clamp((topY[clamp(x, 0, topY.length - 1)] - y) / (H * 0.7), 0, 1) * 0.85 + (1 - clamp((x - x0) / L, 0, 1)) * 0.3;
      else u = clamp((y - (botY[clamp(x, 0, botY.length - 1)] || yc)) / (H * 1.0), 0, 1) * 0.75 + (1 - clamp((x - x0) / L, 0, 1)) * 0.4;
      const b = Math.min(cols.length - 1, Math.floor(clamp(u, 0, 0.999) * cols.length));
      g.p[i] = bands[ri][b];
    }
  };


  /* aura lembut di sekeliling sprite (sisakan 1 px untuk outline) */
  function aura(g, hex, alpha, reach) {
    const id = g.glow('aura', hex, { noOl: true, alpha });
    const w = g.w, h = g.h, src = g.p.slice();
    const occ = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[y * w + x] > 0;
    reach = reach || 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (src[y * w + x]) continue;
      if (occ(x - 1, y) || occ(x + 1, y) || occ(x, y - 1) || occ(x, y + 1)) continue; // jatah outline
      let near = false;
      for (let dy = -reach; dy <= reach && !near; dy++) for (let dx = -reach; dx <= reach; dx++) if (Math.abs(dx) + Math.abs(dy) <= reach && occ(x + dx, y + dy)) { near = true; break; }
      if (near) g.px(x, y, id);
    }
    return id;
  }
  // kumpulkan jalur lengan/tentakel menjadi titik tabung
  const limbPts = (fn, N) => makeSpine(fn, N);
  const bez2 = (p0, p1, p2, t) => { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; };
  // lukis medan tabung dengan nada kilap (tone 4 untuk sorot)
  const tone4 = (l, x, y, dith, bias) => (l > 0.96 ? 4 : toneL(l, x, y, dith, bias));

  /* ========================================================================
     CUMI SAMUDRA (divine): mantel meruncing bersirip belah ketupat,
     mata emas raksasa, 8 lengan + 2 tentakel berujung gada, fotofor biru
     ======================================================================== */
  B.squid2 = function (sp, name) {
    const L = sp.L, R = sp.R, Hh = sp.H || 70, W = L + 6;
    const g = new PA.Grid(W, Hh);
    const c = colors(sp); setAccs(g, c);
    const pFin = g.part('fin_sirip', makeRamp(c.fin || c.body), 'fin', { rayFrom: [L * 0.2, Hh / 2], rayN: 8 });
    const pBody = g.part('body', makeRamp(c.body), 'vol', {});
    const pBelly = g.part('belly', makeRamp(c.belly || c.body), 'vol', {});
    const pArm = g.part('lengan', makeRamp(c.arm || c.body), 'vol', {});
    const pClub = g.part('gada', makeRamp(c.club || c.arm || c.body), 'vol', {});
    const pPho = g.glow('fotofor', c.pho || '#8afcff', { noOl: true });
    const pPho2 = g.glow('fotofor2', c.pho2 || '#ffffff', { noOl: true });
    const pRim = g.flat('mata_tepi', '#000', {}); g.parts[pRim].color = makeRamp(c.body)[0];
    const ids = eyeParts(g, c);
    const pHi = g.flat('kilap', '#ffffff', { noOl: true });
    const yc = Hh / 2 + 1, xm = Math.round(L * 0.5), xh = xm + 15;
    // sirip belah ketupat (di belakang mantel)
    g.poly([[xm * 0.66, yc - R * 0.6], [xm * 0.46, yc - R * 2.15], [xm * 0.16, yc - R * 1.65], [2, yc]], pFin);
    g.poly([[xm * 0.66, yc + R * 0.6], [xm * 0.46, yc + R * 2.0], [xm * 0.16, yc + R * 1.55], [2, yc]], pFin);
    // mantel + kepala
    const bodyFn = (t) => {
      const x = 4 + t * (xh - 4);
      let r;
      if (t < 0.78) r = R * Math.pow(Math.sin(Math.min(1, t / 0.62) * Math.PI / 2), 0.75) * (1 - 0.1 * Math.pow(t / 0.78, 2)) + 0.5;
      else if (t < 0.84) r = R * 0.86;
      else r = R * (0.86 - (t - 0.84) / 0.16 * 0.22);
      return [x, yc - Math.sin(t * Math.PI) * 1.2, Math.max(0.6, r)];
    };
    const mp = limbPts(bodyFn, Math.round(xh * 3));
    // lengan (8) & tentakel (2)
    const arms = [];
    const ys = [-22, -16, -10, -4.5, 1, 6.5, 12.5, 19];
    ys.forEach((yo, i) => {
      const d = 31 + ((i * 7) % 5) * 2.4, y0 = yc + (i - 3.5) * 1.5;
      const P0 = [xh - 3, y0], P1 = [xh + d * 0.5, y0 + yo * 0.25 + (i % 2 ? 3 : -3)], P2 = [xh + d, y0 + yo];
      arms.push(limbPts((t) => { const q = bez2(P0, P1, P2, t); return [q[0], q[1] + Math.sin(t * 6 + i) * 1.1 * t, 3.0 * (1 - t * 0.82) + 0.55]; }, 110));
    });
    [[-1, 0], [1, 1]].forEach(([sg, k]) => {
      const P0 = [xh - 2, yc + sg * 2], P1 = [xh + 26, yc + sg * 16], P2 = [xh + 49, yc + sg * 9];
      arms.push(limbPts((t) => { const q = bez2(P0, P1, P2, t); const club = t > 0.84 ? Math.sin((t - 0.84) / 0.16 * Math.PI * 0.95) * 2.3 : 0; return [q[0], q[1] + Math.sin(t * 7 + k) * 1.2 * t, 1.1 + club]; }, 150));
    });
    const all = mp.concat(...arms);
    const f = tubeField(g, all);
    const nb = mp.length;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x; if (f.best[k] > 1) continue;
      const vx = f.vx[k], vy = f.vy[k], z = Math.sqrt(Math.max(0, 1 - vx * vx - vy * vy)), l = lamb(vx, vy, z);
      const idx = f.ix[k], isBody = idx < nb, t = f.t[k];
      if (isBody) {
        const belly = f.s[k] > 0.52 && t > 0.1;
        g.px(x, y, belly ? pBelly : pBody, tone4(l, x, y, 0.45, belly ? 0.3 : 0.05));
        if (!belly && t > 0.12 && t < 0.8 && (x * 7 + y * 5) % 11 === 0 && f.s[k] < 0.2) g.a[k] = 2;
      } else {
        const lim = Math.floor((idx - nb) / 111 > 7 ? 8 + (idx - nb - 8 * 111) / 151 : (idx - nb) / 111);
        const isClub = lim >= 8 && t > 0.84;
        g.px(x, y, isClub ? pClub : pArm, tone4(l, x, y, 0.45, 0.05));
        if (!isClub && t > 0.2 && f.s[k] > 0.45 && ((x + y) % 3 === 0)) g.a[k] = 1;
      }
    }
    // fotofor di lambung mantel
    const mk = mp.filter((p) => p.t > 0.16 && p.t < 0.8);
    mk.forEach((p, i) => { if (i % 22 === 0) { const x = Math.round(p.x + p.nx * p.r * 0.62), y = Math.round(p.y + p.ny * p.r * 0.62); if (g.get(x, y) === pBelly || g.get(x, y) === pBody) { g.px(x, y, pPho); g.px(x + 1, y, pPho2); } } if (i % 22 === 11) { const x = Math.round(p.x - p.nx * p.r * 0.12), y = Math.round(p.y - p.ny * p.r * 0.12); if (g.get(x, y) === pBody) g.px(x, y, pPho); } });
    // mata raksasa
    const ex = xh - 5, ey = yc - 3, er = sp.eyeR || 6;
    g.ellipse(ex, ey, er + 1, er + 1, pRim);
    g.ellipse(ex, ey, er, er, ids.W);
    g.ellipse(ex + 0.5, ey, er * 0.55, er * 0.5, ids.P);
    g.rect(Math.round(ex - er * 0.35), Math.round(ey - er * 0.7), 2, 1, pHi); g.px(Math.round(ex - er * 0.35), Math.round(ey - er * 0.7) + 1, pHi);
    g.meta.anim = { type: 'tail', tailX: Math.round(xm * 0.6), amp: 1 };
    return { g };
  };

  /* ==================== DATA SPESIES (sementara: uji) ==================== */
  const F = PA.D.F;
  F('kecebong_gendut', 'Kecebong Gendut', 'common', 'kolam', [0.005, 0.03], 14, 1, 'Bulat, gemuk, dan selalu tersenyum. Sebentar lagi jadi katak.', { b: 'tadpole', R: 7, T: 15, c: { body: '#4a8a3a', belly: '#e0eca8', fin: '#8cc058', a1: '#f4e070', ec: '#fffbe8', ep: '#1a1a22' } }, { mv: 'float' });
  F('belut_neon', 'Belut Sawah Neon', 'rare', 'rawa', [0.3, 1.6], 260, 5, 'Meliuk di pematang, berpendar seperti lampu neon.', { b: 'eel', L: 66, T: 7, amp: 5, waves: 1.5, stripe: 7, c: { body: '#1a4a62', belly: '#98f0b8', fin: '#2ccaa8', a1: '#b8ff3a', a2: '#40e8ff', ec: '#e8fff0', ep: '#101820' } }, { mv: 'dart' });
  F('ular_zamrud', 'Ular Air Zamrud', 'epic', 'rawa', [1.5, 8], 1050, 6, 'Zamrud hidup yang berenang tenang di antara teratai.', { b: 'snake', L: 76, T: 9, amp: 6, waves: 1.4, lift: 5, c: { body: '#1fa062', belly: '#e8f4b0', a1: '#0c5a3a', a2: '#6ad8a0', ec: '#f4c830', ep: '#10181a' } }, { mv: 'smooth' });

  F('koki_mungil', 'Koki Mungil', 'uncommon', 'kolam', [0.05, 0.4], 70, 3, 'Bulat seperti bola salju, berjambul merah di kepala.', { b: 'fish', L: 24, H: 20, shape: 'round', tail: 'ribbon', tl: 14, tw: 1.25, dorsal: 'long', dm: 0.7, anal: 'short', pelvic: 1, pl: 0.4, ex: ['wen'], c: { body: '#fff0e2', belly: '#ffffff', fin: '#ffa468', a1: '#ff7a2a', a2: '#2a2a34', wen: '#ee4a2c', ec: '#ffffff', ep: '#14121c' }, pat: ['blotch'], eye: 2 }, { mv: 'float' });
  F('cupang_pelangi', 'Cupang Pelangi', 'rare', 'kolam', [0.02, 0.12], 300, 5, 'Siripnya mengembang seperti selendang pelangi.', { b: 'fish', L: 28, H: 11, shape: 'torp', tail: 'ribbon', tl: 20, tw: 1.75, dorsal: 'long', dm: 1.7, anal: 'long', dn: 12, ex: ['bettafins', 'rainbowfins'], c: { body: '#2a66d8', belly: '#8ad8ff', fin: '#ff3a7c', a1: '#40f0e0', a2: '#ff4aa8', ec: '#fffbe8', ep: '#10122a' }, pat: ['scales'], eye: 2 }, { mv: 'smooth' });
  F('lele_emas', 'Lele Emas Kolam', 'epic', 'kolam', [2, 9], 1250, 6, 'Kumisnya berkilau emas. Konon mengabulkan satu permintaan kecil.', { b: 'fish', L: 44, H: 17, shape: 'lele', tail: 'round', tl: 13, tw: 0.62, dorsal: 'long', dm: 0.5, anal: 'long', pelvic: 1, rp: 17, up: 4, dn: 4, ex: ['goldbarbel'], c: { body: '#f2b01c', belly: '#fff0a8', fin: '#e8801a', a1: '#fff6c0', a2: '#a8640a', ec: '#fff8e0', ep: '#2a1408' }, pat: ['scales'], eye: 3, eyeT: 0.8, eyeV: 0.2, mouthV: 3 });
  F('gabus_lumut', 'Gabus Lumut', 'uncommon', 'rawa', [0.8, 4], 58, 4, 'Punggungnya ditumbuhi lumut. Diam seperti batu, menyambar seperti kilat.', { b: 'fish', L: 40, H: 14, shape: 'torp', tail: 'round', dorsal: 'long', dm: 0.4, anal: 'long', rp: 3, up: 4, dn: 4, ex: ['moss', 'teeth'], c: { body: '#3c5a38', belly: '#d2d6a0', fin: '#4a6a40', a1: '#7a9a50', a2: '#1e3220', moss: '#6cb840', moss2: '#4a9a3a', ec: '#f4e49a', ep: '#14121c' }, pat: ['blotch2'], eye: 2 }, { mv: 'dart' });
  F('arwana_rawa', 'Arwana Rawa', 'epic', 'rawa', [3, 12], 1150, 6, 'Sisik besar berbingkai emas. Rahangnya menengadah angkuh.', { b: 'fish', L: 54, H: 17, shape: 'long', tail: 'fan', tw: 0.55, dorsal: 'long', dm: 0.7, anal: 'long', rp: 6, pl: 0.5, ex: ['diamond', 'whisker', 'arojaw'], c: { body: '#2e5240', belly: '#d8e6b8', fin: '#d8a838', a1: '#f4d060', a2: '#9ac070', ec: '#fff4c0', ep: '#14121c' }, pat: ['scales'], eye: 3 });
  F('ikan_kabut', 'Ikan Hantu Kabut', 'legendary', 'rawa', [4, 16], 6800, 8, 'Hanya tampak saat kabut turun. Tulangnya berpendar seperti lampu.', { b: 'ghostfish', alpha: 0.6, L: 46, H: 18, shape: 'fusi', tail: 'ribbon', tl: 20, tw: 1.1, dorsal: 'long', dm: 0.8, anal: 'long', rp: 3, dn: 6, ex: ['ribs', 'mist'], c: { body: '#bcd6e4', belly: '#f0faff', fin: '#d6eaf4', a1: '#ffffff', a2: '#8ad0f0', mist: '#e4f2ff', ec: '#c8fff4', ep: '#38d8c8' }, eye: 3 }, { night: true, mv: 'float' });
  F('tuna_biru', 'Tuna Sirip Biru', 'rare', 'laut', [20, 180], 240, 5, 'Torpedo biru baja yang tak pernah berhenti berenang.', { b: 'fish', L: 50, H: 21, shape: 'fusi', tail: 'lunate', tl: 15, tw: 1.0, dorsal: 'low', dm: 0.9, dorsal2: 1, anal: 'short', rp: 3, ex: ['finlets'], c: { body: '#1c3e78', belly: '#e0ecf4', fin: '#2a5496', a1: '#7ac4f0', a2: '#142a54', finlet: '#ffd83a', ec: '#fffbe8', ep: '#0e1220' }, pat: ['hstripe', 0.45, 0.53], eye: 3 }, { mv: 'dart' });
  F('marlin_biru', 'Marlin Biru', 'epic', 'laut', [90, 400], 1350, 7, 'Tombaknya membelah ombak. Pelompat yang tak tertandingi.', { b: 'fish', L: 56, H: 19, shape: 'torp', tail: 'lunate', tl: 16, tw: 1.0, dorsal: 'sail', dm: 1.0, anal: 'short', pelvic: 1, rp: 24, hl: 24, ex: ['bill'], c: { body: '#1c46a8', belly: '#e4eef6', fin: '#2a56c0', a1: '#8ad0ff', a2: '#0e2a66', bill: '#34445e', ec: '#fffbe8', ep: '#0e1220' }, pat: ['stripes', 7, 1], eye: 3 }, { mv: 'dart' });
  F('hiu_martil', 'Hiu Martil', 'epic', 'laut', [80, 350], 1200, 7, 'Kepala lebarnya memindai dasar laut seperti pendeteksi logam.', { b: 'fish', L: 52, H: 18, shape: 'shark', tail: 'lunate', tl: 17, tw: 0.95, dorsal: 'shark', dm: 1.0, anal: 'short', pl: 0.6, rp: 6, ex: ['hammer'], c: { body: '#6a7e98', belly: '#e8eef2', fin: '#566a84', a1: '#8aa0bc', a2: '#3a4a64', ec: '#f6f2e0', ep: '#14121c' } }, { mv: 'dart' });

  F('cumi_samudra', 'Cumi Raksasa Samudra', 'divine', 'laut', [1500, 6000], 27000, 9, 'Berkas cahaya biru menari di mantelnya. Matanya sebesar perisai.', { b: 'squid2', L: 126, R: 11, H: 72, eyeR: 6, c: { body: '#3a3ec0', belly: '#9a7ae8', fin: '#6a70f0', arm: '#5a48d0', club: '#8a6af0', a1: '#c8f4ff', a2: '#14106a', pho: '#8afcff', ec: '#ffd24a', ep: '#0a0820' } }, { night: true });

  /* ---------- SPOT TERSEMBUNYI (excl: hanya hidup di satu spot) ---------- */
  // Gua Kristal
  F('udang_kristal', 'Udang Kristal', 'rare', 'gua', [0.2, 1.4], 900, 5, 'Cangkangnya bening berfaset. Bersinar saat ada cahaya obor.', { b: 'shrimp', L: 32, T: 5, c: '#38a8e0,#bff0ff,#2a88c8,#ffffff,#1a5aa8', fx: 'crystal' }, { mv: 'dart', excl: true });
  F('ikan_gua_buta', 'Ikan Gua Buta', 'epic', 'gua', [1, 6], 4200, 7, 'Tak punya mata, tak butuh. Ia merasakan setiap riak di air.', { b: 'fish', L: 46, H: 20, shape: 'fusi', tail: 'fork', tl: 13, tw: 0.7, dorsal: 'low', anal: 'short', pat: ['lines'], c: { body: '#ece6f6', belly: '#ffffff', fin: '#d4c8f0', a1: '#a8e8ff', a2: '#c8b8ff' }, eye: 0, fx: 'lumi' }, { mv: 'float', excl: true });
  F('admin_prisma', 'ADMIN Prisma: Sang Geode', 'admin', 'gua', [3000, 3000], 55000000, 10, 'Seluruh tubuhnya adalah satu geode hidup. Cahaya masuk, pelangi keluar.', { b: 'fish', L: 74, H: 40, shape: 'round', tail: 'fan', tl: 24, tw: 0.9, dorsal: 'spiky', dm: 0.7, anal: 'short', ex: ['crown', 'halo', 'spines'], rp: 4, pat: ['cross'], c: { body: '#7a4ae0', belly: '#ffd8f8', fin: '#58e0ff', a1: '#ff7ad8', a2: '#fff08a', ec: '#fff8d0', ep: '#2a1060' }, eye: 3, fx: 'rainbow' }, { admin: 1, excl: true });
  // Danau Sakura
  F('ikan_kelopak', 'Ikan Kelopak', 'common', 'sakura', [0.1, 0.7], 18, 2, 'Sirip tipisnya seperti kelopak yang terbawa angin.', { b: 'fish', L: 22, H: 12, shape: 'fusi', tail: 'fan', tl: 9, tw: 0.9, dorsal: 'low', anal: 'short', c: '#ffc4d8,#fff0f6,#ffa8c4,#e8709c,#a8405c', pat: ['spots', 0.05], eye: 2 }, { excl: true });
  F('koi_sakura', 'Koi Sakura', 'uncommon', 'sakura', [0.6, 3], 90, 3, 'Koi putih dengan corak merah muda seperti kelopak yang menempel.', { b: 'fish', L: 30, H: 14, shape: 'fusi', tail: 'fan', tl: 11, tw: 1, dorsal: 'low', anal: 'short', c: '#fff4f6,#ffffff,#ffd0dc,#ff7a9c,#d84a78', pat: ['patches', 0.45], eye: 2 }, { excl: true });
  F('ubur_bunga', 'Ubur-ubur Bunga', 'rare', 'sakura', [0.3, 2], 320, 5, 'Kubahnya mekar seperti bunga sakura yang baru terbuka.', { b: 'jelly', R: 11, tent: 6, tlen: 24, c: '#ff9cc0,#ffd4e4,#ffb0cc,#fff0a0,#e8709c', pat: 'dots', glow: '#ffd4e4' }, { mv: 'float', excl: true });
  F('geisha_air', 'Ikan Geisha', 'epic', 'sakura', [1.5, 6], 1300, 6, 'Sisiknya berlapis seperti kimono, kipasnya terbuka perlahan.', { b: 'fish', L: 38, H: 22, shape: 'round', tail: 'fan', tl: 16, tw: 1.1, dorsal: 'long', anal: 'short', ex: ['halo'], c: { body: '#f4b0cc', belly: '#fff0f6', fin: '#ff7a9c', a1: '#c83a6a', a2: '#ffe08a' }, pat: ['scales'], eye: 3 }, { excl: true });
  F('kitsune_air', 'Kitsune Air', 'legendary', 'sakura', [8, 30], 7800, 8, 'Rubah air berekor sembilan yang hanya muncul saat sakura gugur.', { b: 'fish', L: 52, H: 24, shape: 'fusi', tail: 'ribbon', tl: 30, tw: 1.3, dorsal: 'long', anal: 'short', ex: ['wings', 'halo'], wh: 0.8, c: { body: '#fff0e0', belly: '#ffffff', fin: '#ff9a6a', a1: '#e8503a', a2: '#ffd4e4', wing: '#ffc4d8' }, pat: ['stripes'], eye: 3 }, { excl: true });
  F('ratu_hanami', 'Ratu Hanami', 'secret', 'sakura', [20, 90], 150000, 9, 'Ratu festival bunga. Kelopak gugur setiap ia berenang.', { b: 'fish', L: 58, H: 28, shape: 'fusi', tail: 'ribbon', tl: 32, tw: 1.4, dorsal: 'long', anal: 'short', ex: ['wings', 'crown', 'halo'], wh: 0.9, c: { body: '#ff9cc0', belly: '#fff4f8', fin: '#ffd4e4', a1: '#fff0a0', a2: '#ffffff', wing: '#ffe4ee', ec: '#fff6c0', ep: '#e8709c' }, pat: ['scales'], eye: 3 }, { mv: 'float', excl: true });
  F('admin_sakura', 'ADMIN Sakura: Dewi Musim Semi', 'admin', 'sakura', [2500, 2500], 60000000, 10, 'Musim semi hidup di dalam dirinya. Setiap sisiknya adalah satu kelopak yang tak pernah layu.', { b: 'fish', L: 70, H: 32, shape: 'fusi', tail: 'ribbon', tl: 40, tw: 1.5, dorsal: 'long', anal: 'short', ex: ['wings', 'crown', 'halo'], wh: 1.1, rp: 5, c: { body: '#ffb8d4', belly: '#ffffff', fin: '#ff7aa8', a1: '#ff4a88', a2: '#fff0a0', wing: '#ffe0ee', ec: '#fffbe0', ep: '#ff4a88' }, pat: ['scales'], eye: 3 }, { admin: 1, excl: true });
  // Danau Bintang
  F('rasi_bintang', 'Ikan Rasi Bintang', 'eternal', 'bintang', [30, 120], 880000, 10, 'Titik-titik di tubuhnya membentuk rasi yang tak ada di langit mana pun.', { b: 'fish', L: 60, H: 26, shape: 'fusi', tail: 'ribbon', tl: 26, tw: 1.1, dorsal: 'long', anal: 'short', ex: ['wings', 'halo'], wh: 0.7, c: { body: '#120c44', belly: '#3a2aa0', fin: '#8a78ee', a1: '#fff6c0', a2: '#c8b8ff', wing: '#b8a8ff' }, pat: ['stars'], eye: 3, ec: '#fff6c0', ep: '#120c44' }, { night: true, excl: true });
  F('ubur_komet', 'Ubur-ubur Komet', 'secret', 'bintang', [20, 90], 420000, 9, 'Kubahnya berkilau seperti fajar kecil. Tentakelnya menyisakan jejak cahaya.', { b: 'jelly', R: 18, tent: 9, tlen: 44, c: '#2a1a88,#7a58e8,#6a48d8,#ffe890,#ff9ad8', pat: 'dots', glowDots: 1, glow: '#fff0a0', fin2: '#b898ff' }, { mv: 'float', excl: true });
  F('admin_komet', 'ADMIN Komet: Pembawa Fajar', 'admin', 'bintang', [8000, 8000], 65000000, 10, 'Ia datang dari antara bintang. Ekornya membakar langit, matanya membawa pagi.', { b: 'fish', L: 70, H: 30, shape: 'fusi', tail: 'ribbon', tl: 44, tw: 1.6, dorsal: 'long', anal: 'short', ex: ['wings', 'crown', 'halo'], wh: 1.1, rp: 5, c: { body: '#fff4d0', belly: '#ffffff', fin: '#ffb040', a1: '#ff6a30', a2: '#ffe890', wing: '#ffd890', ec: '#fffbe0', ep: '#ff6a30' }, pat: ['scales'], eye: 3 }, { admin: 1, excl: true });
  // Palung Naga
  F('ikan_lentera', 'Ikan Lentera Abisal', 'secret', 'palung', [20, 160], 400000, 9, 'Lampunya satu-satunya cahaya di kedalaman ini. Jangan ikuti.', { b: 'fish', L: 48, H: 36, shape: 'round', tail: 'round', tl: 14, tw: 0.7, dorsal: 'none', anal: 'short', ex: ['lure', 'teeth'], c: { body: '#1a2638', belly: '#34506a', fin: '#26384c', a1: '#7af8ff', a2: '#e8ffff', ec: '#ffe890', ep: '#08101a' }, eye: 3 }, { night: true, mv: 'dart', excl: true });
  F('naga_palung', 'Naga Palung', 'eternal', 'palung', [3000, 12000], 900000, 10, 'Bukan dongeng pelaut. Sisiknya berpendar seperti lampu kota di dasar samudra.', { b: 'serpent', dragon: 1, L: 96, T: 14, waves: 1.1, amp: 11, c: '#08141c,#1a6a8a,#0e3a52,#58f0ff,#a0fff4', horn: '#58f0ff', pat: ['rings', 14], eye: 3, ec: '#aaffff', ep: '#001018' }, { excl: true });
  F('admin_leviathan', 'ADMIN Leviathan: Penjaga Palung', 'admin', 'palung', [900000, 900000], 80000000, 10, 'Palung ini adalah rumahnya. Kamu hanyalah tamu yang menarik tali terlalu keras.', { b: 'fish', L: 128, H: 56, shape: 'shark', tail: 'lunate', tl: 40, tw: 1.0, dorsal: 'shark', dm: 1.1, anal: 'short', ex: ['crown', 'halo', 'teeth', 'spines'], pl: 0.55, rp: 6, c: { body: '#08141e', belly: '#1c6a84', fin: '#0e3a52', a1: '#58f0ff', a2: '#ffd040', ec: '#ffe890', ep: '#ff2030' }, pat: ['scales'], eye: 3 }, { admin: 1, excl: true });
  PA.D.finalize();
})();
