'use strict';
/* ============================================================
   RADELWISH MANIA — builder bentuk ikan & makhluk laut
   ============================================================ */
(function () {
  const { clamp, makeRamp, hex2rgb, rng } = PA;
  const B = (PA.builders = {});

  /* ---------- profil tubuh (t: 0=ekor → 1=kepala, nilai = setengah tinggi/H) ---------- */
  const PROFILES = {
    fusi: [[0, 0.1], [0.16, 0.2], [0.38, 0.45], [0.6, 0.5], [0.8, 0.4], [0.93, 0.22], [1, 0.07]],
    torp: [[0, 0.1], [0.2, 0.2], [0.45, 0.3], [0.75, 0.32], [0.92, 0.2], [1, 0.07]],
    round: [[0, 0.1], [0.08, 0.2], [0.2, 0.42], [0.45, 0.5], [0.72, 0.46], [0.9, 0.32], [1, 0.14]],
    tall: [[0, 0.1], [0.18, 0.2], [0.42, 0.48], [0.58, 0.5], [0.8, 0.34], [1, 0.07]],
    shark: [[0, 0.08], [0.22, 0.2], [0.5, 0.46], [0.72, 0.46], [0.9, 0.26], [1, 0.04]],
    whale: [[0, 0.1], [0.12, 0.2], [0.34, 0.46], [0.6, 0.5], [0.82, 0.45], [0.94, 0.31], [1, 0.07]],
    cat: [[0, 0.1], [0.25, 0.22], [0.55, 0.36], [0.85, 0.44], [1, 0.36]],
    lele: [[0, 0.17], [0.18, 0.27], [0.5, 0.37], [0.8, 0.43], [0.94, 0.42], [1, 0.31]],
    flat: [[0, 0.1], [0.12, 0.3], [0.4, 0.5], [0.7, 0.5], [0.92, 0.3], [1, 0.1]],
    long: [[0, 0.06], [0.2, 0.22], [0.5, 0.28], [0.85, 0.26], [1, 0.1]],
    blunt: [[0, 0.1], [0.2, 0.2], [0.45, 0.4], [0.75, 0.46], [0.95, 0.4], [1, 0.3]],
  };
  function prof(shape, t) {
    const p = PROFILES[shape] || PROFILES.fusi;
    for (let i = 1; i < p.length; i++)
      if (t <= p[i][0]) {
        const a = p[i - 1], b = p[i], k = (t - a[0]) / (b[0] - a[0] || 1);
        const s = k * k * (3 - 2 * k) * 0.55 + k * 0.45;
        return a[1] + (b[1] - a[1]) * s;
      }
    return p[p.length - 1][1];
  }

  const DORSAL = {
    low: { x1: 0.3, x2: 0.62, h: 0.26, fn: (u) => Math.pow(Math.sin(Math.PI * u), 0.8) },
    long: { x1: 0.14, x2: 0.8, h: 0.3, fn: (u) => (u < 0.25 ? u / 0.25 : 1 - (u - 0.25) * 0.5) },
    sail: { x1: 0.28, x2: 0.76, h: 0.85, fn: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.9) },
    spiky: { x1: 0.2, x2: 0.78, h: 0.4, fn: (u) => (Math.floor(u * 9) % 2 ? 0.45 : 1) * (0.6 + 0.4 * Math.sin(Math.PI * u)) },
    shark: { x1: 0.36, x2: 0.62, h: 0.62, fn: (u) => (u < 0.2 ? u / 0.2 : 1 - ((u - 0.2) / 0.8) * 1.0) },
    ridge: { x1: 0.16, x2: 0.82, h: 0.14, fn: (u) => 0.6 + 0.4 * Math.sin(u * 20) },
    hump: { x1: 0.4, x2: 0.7, h: 0.2, fn: (u) => Math.sin(Math.PI * u) },
    fin: { x1: 0.34, x2: 0.66, h: 0.42, fn: (u) => (u < 0.15 ? u / 0.15 : 1 - ((u - 0.15) / 0.85) * 0.9) },
  };
  PA.DORSAL = DORSAL;

  function tailPolys(kind, x0, yc, tl, th) {
    switch (kind) {
      case 'fork': return [[[x0 + 1, yc - 1.3], [x0 - tl, yc - th], [x0 - tl * 0.55, yc], [x0 - tl, yc + th], [x0 + 1, yc + 1.3]]];
      case 'lunate': return [[[x0 + 1, yc - 1.2], [x0 - tl * 0.55, yc - th * 0.6], [x0 - tl, yc - th * 1.2], [x0 - tl * 0.62, yc], [x0 - tl, yc + th * 1.2], [x0 - tl * 0.55, yc + th * 0.6], [x0 + 1, yc + 1.2]]];
      case 'fan': return [[[x0 + 1, yc - 1.3], [x0 - tl * 0.5, yc - th], [x0 - tl, yc - th * 0.7], [x0 - tl, yc + th * 0.7], [x0 - tl * 0.5, yc + th], [x0 + 1, yc + 1.3]]];
      case 'round': return [[[x0 + 1, yc - 1.3], [x0 - tl * 0.35, yc - th], [x0 - tl * 0.8, yc - th * 0.85], [x0 - tl, yc - th * 0.3], [x0 - tl, yc + th * 0.3], [x0 - tl * 0.8, yc + th * 0.85], [x0 - tl * 0.35, yc + th], [x0 + 1, yc + 1.3]]];
      case 'spike': return [[[x0 + 1, yc - 1.8], [x0 - tl, yc], [x0 + 1, yc + 1.8]]];
      case 'ribbon': return [
        [[x0 + 1, yc - 1.2], [x0 - tl * 0.5, yc - th * 1.1], [x0 - tl, yc - th * 0.5], [x0 - tl * 0.7, yc - th * 0.05], [x0 + 1, yc]],
        [[x0 + 1, yc + 1.2], [x0 - tl * 0.55, yc + th * 1.2], [x0 - tl * 1.05, yc + th * 0.6], [x0 - tl * 0.6, yc + th * 0.1], [x0 + 1, yc]],
      ];
      case 'fluke': return [[[x0 + 1, yc - 2], [x0 - tl * 0.35, yc - th * 0.5], [x0 - tl * 0.95, yc - th * 1.25], [x0 - tl, yc - th * 0.9], [x0 - tl * 0.58, yc - th * 0.3], [x0 - tl * 0.62, yc], [x0 - tl * 0.58, yc + th * 0.3], [x0 - tl, yc + th * 0.9], [x0 - tl * 0.95, yc + th * 1.25], [x0 - tl * 0.35, yc + th * 0.5], [x0 + 1, yc + 2]]];
      case 'none': return [];
      default: return [[[x0 + 1, yc - 1.3], [x0 - tl, yc - th], [x0 - tl, yc + th], [x0 + 1, yc + 1.3]]];
    }
  }

  /* ---------- pola kulit ---------- */
  function makePattern(pat, seed, ctx) {
    const nz = PA.noise2(seed), nz2 = PA.noise2(seed + 'b');
    const r = PA.rng(seed + 'pat');
    const [name, a, b, c] = pat;
    switch (name) {
      case 'stripes': { // garis vertikal
        const n = a || 3, w = b || 1;
        return (u, v, x) => {
          for (let i = 0; i < n; i++) {
            const c0 = 0.3 + (0.5 * i) / Math.max(1, n - 1 || 1);
            const cx = ctx.x0 + c0 * ctx.L;
            if (Math.abs(x + 0.5 - cx) <= w / 2) return 1;
          }
          return 0;
        };
      }
      case 'hstripe': return (u, v) => (u > 0.18 && u < 0.92 && v > (a || 0.42) && v < (b || 0.56) ? 1 : 0);
      case 'hstripe2': return (u, v) => (u > 0.2 && u < 0.9 && ((v > 0.3 && v < 0.4) || (v > 0.58 && v < 0.68)) ? 1 : 0);
      case 'spots': {
        const d = a || 0.08;
        return (u, v, x, y) => (u > 0.12 && nz2(x * 0.9, y * 0.9) > 1 - d * 2.2 && (x + y) % 2 === 0 ? 1 : 0);
      }
      case 'dots': {
        const d = a || 0.1;
        return (u, v, x, y) => {
          if (u < 0.2) return 0;
          const hx = (x * 7 + y * 13) % 11;
          return hx === 0 || (hx === 5 && (x % 2)) ? 1 : 0;
        };
      }
      case 'blotch': return (u, v, x, y) => {
        const n = nz(x * 0.28, y * 0.28);
        if (n > 0.66) return 1;
        if (n < 0.2 && nz2(x * 0.4, y * 0.4) > 0.5) return 2;
        return 0;
      };
      case 'blotch2': return (u, v, x, y) => {
        const n = nz(x * 0.24, y * 0.3);
        if (n > 0.62) return 1;
        if (n < 0.3 && nz2(x * 0.5, y * 0.5) > 0.55) return 2;
        return 0;
      };
      case 'bands': return (u, v, x) => { // belang badut: putih berbingkai hitam
        const cs = [0.36, 0.62, 0.86].slice(0, a || 3);
        for (const c0 of cs) {
          const cx = ctx.x0 + c0 * ctx.L, d = Math.abs(x + 0.5 - cx);
          if (d <= 1.5) return 1;
          if (d <= 2.5) return 2;
        }
        return 0;
      };
      case 'grad': return (u, v) => (v < (a || 0.5) ? 1 : 0);
      case 'gradx': return (u) => (u < (a || 0.45) ? 1 : 0);
      case 'tiger': return (u, v, x, y) => (u > 0.12 && (x * 1 + y * 1.5) % 6 < 1.6 ? 1 : 0);
      case 'saddle': return (u, v, x) => {
        for (const c0 of [0.36, 0.6, 0.82]) { if (Math.abs(x + 0.5 - (ctx.x0 + c0 * ctx.L)) <= 1.6 && v < 0.5) return 1; }
        return 0;
      };
      case 'mask': return (u, v) => (u > 0.78 ? 1 : 0);
      case 'tailcol': return (u) => (u < 0.22 ? 1 : 0);
      case 'dotline': return (u, v, x) => (u > 0.2 && u < 0.9 && v > 0.4 && v < 0.52 && x % 3 === 0 ? 1 : 0);
      case 'scales': return (u, v, x, y) => (u > 0.2 && u < 0.86 && v > 0.2 && v < 0.85 && (x + (y >> 0)) % 2 === 0 && y % 2 === 0 ? 1 : 0);
      case 'checker': return (u, v, x, y) => (u > 0.18 && ((x >> 1) + (y >> 1)) % 2 === 0 ? 1 : 0);
      case 'cross': return (u, v, x, y) => (u > 0.15 && (x % 4 === 0 || y % 4 === 0) ? 1 : 0);
      case 'stars': return (u, v, x, y) => { const h = (x * 31 + y * 17) % 13; return h === 0 ? 1 : h === 6 ? 2 : 0; };
      case 'circuit': return (u, v, x, y) => {
        if (u < 0.12) return 0;
        const r = y % 6, row = (y / 6) | 0, xx = (x + row * 4) % 8;
        if (r === 0 && xx < 6) return xx === 5 ? 2 : 1;
        if ((xx === 5 || xx === 0) && (r === 1 || r === 2) && row % 2 === 0) return 1;
        return 0;
      };
      case 'pleats': return (u, v, x, y) => (u > 0.28 && v > 0.55 && v < 0.95 && y % 2 === 0 ? 1 : 0);
      case 'twotone': return (u, v) => (v > (a || 0.55) ? 1 : 0);
      case 'eyebar': return (u) => (u > 0.76 && u < 0.86 ? 1 : 0);
      case 'bandsv': return (u, v) => (v > 0.3 && v < 0.45 ? 1 : v >= 0.45 && v < 0.6 ? 2 : 0);
      case 'orca': return (u, v) => { const eye = ((u - 0.74) / 0.07) ** 2 + ((v - 0.34) / 0.12) ** 2 <= 1; const sad = u > 0.38 && u < 0.56 && v < 0.5 && v > 0.12; return eye || sad ? 1 : 0; };
      case 'lines': return (u, v, x, y) => (u > 0.2 && y % 3 === 0 && v > 0.2 && v < 0.8 ? 1 : 0);
      case 'crisp': return (u, v, x, y) => { // kulit goreng: remah kriuk terang + gosong gelap
        const h = (x * 37 + y * 57 + ((x * y) % 7) * 13) % 23;
        if (u < 0.12) return 0;
        if (h === 0) return 1;
        if (h === 5 && v < 0.62) return 2;
        if (v < 0.2 && (x + y * 2) % 5 === 0) return 2;
        if (v > 0.74 && h === 9) return 1;
        if (v > 0.45 && v < 0.56 && u > 0.2 && u < 0.78 && x % 4 === 0) return 2; // garis rusuk
        return 0;
      };
      case 'freckle': return (u, v, x, y) => (u > 0.25 && (x * 5 + y * 11) % 17 === 0 ? 1 : 0);
      default: return () => 0;
    }
  }
  PA.makePattern = makePattern;

  function setupAccents(g, c) {
    if (c.a1) g.setAcc(1, c.a1);
    if (c.a2) g.setAcc(2, c.a2);
  }

  /* ---------- mata ---------- */
  function drawEye(g, ex, ey, size, ec, pc, ids) {
    ec = ec || '#f7f3e4';
    const { eyeW, eyeP } = ids;
    if (size <= 1) { g.px(ex, ey, eyeP); return; }
    if (size >= 4) { const r = size / 2, cx = ex + r - 0.5, cy = ey + r - 0.5;
      for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) { const d = Math.hypot(ex + dx - cx, ey + dy - cy); if (d <= r) g.px(ex + dx, ey + dy, d <= r * 0.62 && ex + dx >= cx - r * 0.25 ? eyeP : eyeW); }
      return; }
    if (size === 2) {
      g.px(ex, ey, eyeW); g.px(ex + 1, ey, eyeP); g.px(ex, ey + 1, eyeP); g.px(ex + 1, ey + 1, eyeP);
      return;
    }
    // 3x3: cincin sklera + pupil 2x2 menghadap depan
    for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) g.px(ex + dx, ey + dy, eyeW);
    g.px(ex + 1, ey + 1, eyeP); g.px(ex + 2, ey + 1, eyeP); g.px(ex + 1, ey + 2, eyeP); g.px(ex + 2, ey + 2, eyeP);
  }

  /* ---------- builder: IKAN umum ---------- */
  B.fish = function (sp, name) {
    const L = sp.L, H = sp.H;
    const ex = sp.ex || [];
    const tl = sp.tl != null ? sp.tl : Math.round(L * 0.28);
    const th = H * (sp.tw != null ? sp.tw : 0.5);
    const dsl = sp.dorsal === undefined ? 'low' : sp.dorsal;
    const D = dsl && DORSAL[dsl];
    const dh = D ? Math.max(2, Math.round(H * D.h * (sp.dm || 1))) : 0;
    const tailExtra = Math.max(0, Math.ceil(th - H / 2)) + 1;
    let up = Math.max(dh + 1, tailExtra, 2);
    if (ex.includes('wings')) up = Math.max(up, Math.round(H * 0.95) + 2);
    if (ex.includes('halo')) up = Math.max(up, dh + 8);
    if (ex.includes('crown')) up = Math.max(up, dh + 4);
    if (ex.includes('lure')) up = Math.max(up, Math.round(H * 0.7) + 4);
    if (ex.includes('spines')) up += 2;
    up += sp.up || 0;
    const ah = sp.anal === 'long' ? Math.round(H * 0.28) : sp.anal === 'short' ? Math.round(H * 0.18) : 0;
    let dn = Math.max(tailExtra, ah + 2, 3) + (ex.includes('spines') ? 2 : 0) + (sp.dn || 0);
    const rp = (sp.rp || 0) + (ex.includes('spines') ? 2 : 0) + 1;
    const W = tl + L + rp, Hh = up + H + dn;
    const g = new PA.Grid(W, Hh);
    const c = typeof sp.c === 'string' ? (() => { const a = sp.c.split(','); return { body: a[0], belly: a[1] || null, fin: a[2] || a[0], a1: a[3], a2: a[4] }; })() : sp.c;
    setupAccents(g, c);
    const bodyRamp = makeRamp(c.body), finRamp = makeRamp(c.fin || c.body);
    const rest = g.parts.length;
    const pTail = g.part('fin_tail', finRamp, 'fin', { rayFrom: [tl + 1, up + H / 2 + (sp.yo || 0)], rayN: sp.rayN || 4.2 });
    const pDor = g.part('fin_dorsal', finRamp, 'fin', { ray: 'x' });
    const pAnal = g.part('fin_anal', finRamp, 'fin', { ray: 'x' });
    const pBody = g.part('body', bodyRamp, 'vol', { belly: c.belly ? makeRamp(c.belly) : null, sheen: null });
    const pPect = g.part('fin_pect', makeRamp(c.fin2 || c.fin || c.body), 'fin', { ray: 'y', sep: true });
    const pGill = g.flat('gill', '#000000');
    g.parts[pGill].color = bodyRamp[0].map((v) => v);
    const pEyeW = g.flat('eyeW', c.ec || '#f7f3e4');
    const pEyeP = g.flat('eyeP', c.ep || '#14121c');
    const pMouth = g.flat('mouth', '#000');
    g.parts[pMouth].color = bodyRamp[0];

    const x0 = tl, yc = up + H / 2 + (sp.yo || 0);
    const tk = sp.tk || 1, bk = sp.bk || 1, curve = sp.curve || 0;
    const topY = [], botY = [];
    for (let x = 0; x < W; x++) {
      const t = (x - x0 + 0.5) / L;
      if (t < 0 || t > 1) { topY[x] = botY[x] = null; continue; }
      const f = prof(sp.shape || 'fusi', t) * H;
      const cy = yc - Math.sin(t * Math.PI) * curve;
      let a = Math.ceil(cy - f * tk - 0.5 + 0.001), b = Math.floor(cy + f * bk - 0.5);
      if (b < a) { a = Math.round(cy - 0.5); b = a; }
      topY[x] = a; botY[x] = b;
    }
    const ycA = (x) => { const t = (x - x0 + 0.5) / L; return yc - Math.sin(clamp(t, 0, 1) * Math.PI) * curve; };

    // ekor
    const tails = tailPolys(sp.tail || 'fork', x0, yc, tl, th);
    tails.forEach((p) => g.poly(p, pTail));
    // sirip punggung
    if (D) {
      const x1 = x0 + Math.round(D.x1 * L), x2 = x0 + Math.round(D.x2 * L);
      for (let x = x1; x <= x2; x++) {
        if (topY[x] == null) continue;
        const u = (x - x1) / Math.max(1, x2 - x1);
        const hh = Math.max(1, Math.round(dh * D.fn(u)));
        for (let k = 0; k <= hh; k++) g.px(x, topY[x] - k + 1, pDor);
      }
      if (sp.dorsal2) {
        const a1 = x0 + Math.round(0.08 * L), a2 = x0 + Math.round(0.24 * L);
        for (let x = a1; x <= a2; x++) { if (topY[x] == null) continue; const hh = Math.max(1, Math.round(dh * 0.5 * Math.sin(Math.PI * (x - a1) / (a2 - a1)))); for (let k = 0; k <= hh; k++) g.px(x, topY[x] - k + 1, pDor); }
      }
    }
    // sirip dubur
    if (sp.anal && sp.anal !== 'none') {
      const x1 = x0 + Math.round((sp.anal === 'long' ? 0.2 : 0.3) * L), x2 = x0 + Math.round((sp.anal === 'long' ? 0.72 : 0.5) * L);
      for (let x = x1; x <= x2; x++) {
        if (botY[x] == null) continue;
        const u = (x - x1) / Math.max(1, x2 - x1);
        const hh = Math.max(1, Math.round(ah * Math.pow(Math.sin(Math.PI * (0.15 + u * 0.7)), 0.9)));
        for (let k = 0; k <= hh; k++) g.px(x, botY[x] + k - 1, pAnal);
      }
    }
    // sirip perut (ventral)
    if (sp.pelvic) {
      const px = x0 + Math.round(0.58 * L);
      if (botY[px] != null) for (let k = 0; k < 3; k++) { g.px(px - k, botY[px] + k, pAnal); g.px(px - k - 1, botY[px] + k, pAnal); }
    }
    const decoCtx = { g, x0, L, H, yc, topY, botY, W, Hh, tl, c, ids: { pBody, pTail, pDor, pAnal, pPect }, sp, up };
    ex.forEach((e) => PRE[e] && PRE[e](decoCtx));
    // tubuh
    for (let x = 0; x < W; x++) if (topY[x] != null) for (let y = topY[x]; y <= botY[x]; y++) g.px(x, y, pBody);
    // pola
    const ctx = { x0, L, H }, hs = sp._hd ? 1 / sp._hd : 1;
    if (sp.pat) {
      const fn = makePattern(sp.pat, name, ctx);
      g.mapAcc((x, y, part) => {
        if (part.id !== pBody) return null;
        const u = (x - x0 + 0.5) / L, ta = topY[x], bt = botY[x];
        const v = bt > ta ? (y - ta) / (bt - ta) : 0.5;
        return fn(u, v, x * hs, y * hs) || 0;
      });
    }
    if (sp.pat2) {
      const fn2 = makePattern(sp.pat2, name + '2', ctx);
      g.mapAcc((x, y, part, i) => {
        if (part.id !== pBody || g.a[i]) return null;
        const u = (x - x0 + 0.5) / L, ta = topY[x], bt = botY[x];
        const v = bt > ta ? (y - ta) / (bt - ta) : 0.5;
        return fn2(u, v, x * hs, y * hs) || 0;
      });
    }
    // aksen sirip (ujung ekor / sirip bergaris)
    if (sp.fa) {
      g.mapAcc((x, y, part) => {
        if (part.id === pTail && sp.fa.includes('t') && x < x0 - tl * 0.55) return sp.fa.includes('2') ? 2 : 1;
        if ((part.id === pDor || part.id === pAnal) && sp.fa.includes('d') && (y === (part.id === pDor ? topY[x] - Math.round(dh * 0.9) : 0))) return 1;
        return null;
      });
    }
    if (sp.fe) { // tepi sirip beraksen
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, pid = g.p[i];
        if (pid === pTail || pid === pDor || pid === pAnal) {
          if (g.get(x - 1, y) !== pid || g.get(x, y - 1) !== pid || g.get(x, y + 1) !== pid) g.a[i] = sp.fe;
        }
      }
    }
    // sirip dada
    if (sp.pect !== 0) {
      const px = x0 + Math.round(0.66 * L), py = Math.round(ycA(px)) + Math.round(H * 0.04);
      const pl = Math.max(3, Math.round(H * (sp.pl || 0.34)));
      const poly = [[px + 1, py - 1], [px - pl, py + pl * 0.8 + 0.5], [px - pl * 0.4, py + pl * 0.95 + 0.5], [px + 1, py + 2.2]];
      g.poly(poly, pPect);
    }
    // insang
    if (sp.gill !== false && sp.shape !== 'whale' && L >= 20) {
      const gx = x0 + Math.round(0.76 * L);
      for (let x = gx - 2; x <= gx + 2; x++) {
        if (topY[x] == null) continue;
        const ta = topY[x], bt = botY[x];
        for (let y = ta + 2; y <= bt - 2; y++) {
          const k = (y - yc) / (H * 0.5);
          const cx = gx + Math.round(k * k * 1.6);
          if (x === cx && g.get(x, y) === pBody) g.px(x, y, pGill);
        }
      }
    }
    // mata
    const eT = sp.eyeT || 0.84, esz = sp.eye || (L >= 34 ? 3 : L >= 18 ? 2 : 1);
    const exx = x0 + Math.round(L * eT) - (esz > 1 ? 1 : 0);
    const eyy = Math.round(topY[clamp(exx, 0, W - 1)] + (botY[clamp(exx, 0, W - 1)] - topY[clamp(exx, 0, W - 1)]) * (sp.eyeV || 0.28));
    drawEye(g, exx, eyy, esz, c.ec, c.ep, { eyeW: pEyeW, eyeP: pEyeP });
    // mulut
    const hx = x0 + L - 1;
    if (topY[hx] != null) {
      const my = Math.round((topY[hx] + botY[hx]) / 2) + (sp.mouthV || 1);
      g.px(hx, my, pMouth); if (L >= 24) g.px(hx - 1, my + (sp.beak ? 0 : 0), pMouth);
    }
    // tonjolan kilap punggung
    g.parts[pBody].sheen = [x0 + Math.round(L * 0.4), x0 + Math.round(L * 0.82)];

    decoCtx.ids.pEyeW = pEyeW; decoCtx.ids.pEyeP = pEyeP;
    if (sp.shape === 'whale') {
      const jx1 = x0 + L - 1;
      const jy = (x) => Math.round(yc + H * 0.13 + (jx1 - x) * 0.04);
      for (let x = jx1 - 1; x > x0 + L * 0.6; x--) if (topY[x] != null && g.get(x, jy(x)) === pBody) g.px(x, jy(x), pMouth);
    }
    ex.forEach((e) => DECOR[e] && DECOR[e](decoCtx));

    g.meta.anim = { type: sp.anim || 'tail', tailX: tl + Math.round(L * (sp._hd ? 0.5 : 0.3)), amp: sp.amp || (L > 44 ? 2 : 1) };
    return { g, ctx: decoCtx };
  };

  /* ---------- dekorasi ---------- */
  const PRE = {
    wings(k) {
      const { g, x0, L, H, topY, c } = k;
      const bx = x0 + Math.round(L * 0.5), by = topY[bx] + 3;
      const wh = Math.round(H * (k.sp.wh || 1.0)) + 5;
      const pw = g.part('fin_wing', makeRamp(c.wing || '#fff4d8'), 'fin', { rayFrom: [bx, by], rayN: 5.2, top: 'light' });
      const tips = [], n = 7;
      for (let i = 0; i < n; i++) {
        const a = -1.38 - (i / (n - 1)) * 1.62;
        const len = wh * (i % 2 === 0 ? 1.18 : 0.98) * (0.78 + 0.22 * Math.sin((i / (n - 1)) * Math.PI));
        tips.push([bx + Math.cos(a) * len * 1.12, by + Math.sin(a) * len]);
        if (i < n - 1) { const a2 = a - 0.1; tips.push([bx + Math.cos(a2) * len * 0.78, by + Math.sin(a2) * len * 0.78]); }
      }
      g.poly([[bx + 2, by + 3], [bx + 1, by - 2], ...tips, [bx - 2, by + 3]], pw);
    },
  };
  const DECOR = {
    whisker(k) {
      const { g, x0, L, topY, botY, c } = k;
      const hx = x0 + L - 1;
      const pw = g.flat('whisk', '#000'); g.parts[pw].color = makeRamp(c.body)[1];
      const my = Math.round((topY[hx] + botY[hx]) / 2) + 1;
      [[1, 0], [2, 1], [3, 1], [4, 2], [5, 3]].forEach(([a, b]) => g.px(hx + a, my + b, pw));
      [[1, -1], [2, -2], [3, -2], [4, -3]].forEach(([a, b]) => g.px(hx + a, my + b, pw));
      [[1, 1], [2, 2], [2, 3], [3, 4]].forEach(([a, b]) => g.px(hx + a - 1, my + b, pw));
    },
    barbels(k) { DECOR.whisker(k); },
    halo(k) {
      const { g, x0, L, topY, H } = k;
      const ph = g.glow('halo', '#ffd870', { noOl: true });
      const ph2 = g.glow('halo2', '#fff6cf', { noOl: true });
      const rx = clamp(L * 0.1, 5.5, 12), ry = rx * 0.34;
      const cx = x0 + L * 0.74;
      let tmin = 999; for (let x = Math.round(cx - 4); x <= Math.round(cx + 4); x++) if (topY[x] != null) tmin = Math.min(tmin, topY[x]);
      const cy = tmin - ry - 2.5;
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
        if (d <= 1 && d > 0.45) g.px(x, y, y < cy ? ph2 : ph);
      }
    },
    crown(k) {
      const { g, x0, L, topY } = k;
      const pc = g.part('deco_crown', makeRamp('#f6c846'), 'vol', { top: 'light' });
      const w = clamp(Math.round(L * 0.1) | 1, 7, 15), half = (w - 1) / 2;
      const cx = x0 + Math.round(L * 0.74);
      let tmin = 999; for (let x = cx - half; x <= cx + half; x++) if (topY[x] != null) tmin = Math.min(tmin, topY[x]);
      const base = tmin - 1;
      g.rect(cx - half, base - 1, w, 2, pc);
      const sp = half >= 5 ? 5 : 3;
      for (let i = 0; i < sp; i++) { const dx = -half + Math.round((i * (w - 1)) / (sp - 1)); const hh = i % 2 === 0 ? 3 : 2; for (let h = 0; h < hh; h++) g.px(cx + dx, base - 2 - h, pc); }
      const gem = g.glow('gem', '#ff4f6a', { noOl: true });
      g.px(cx, base - 1, gem); if (w > 9) { g.px(cx - 3, base - 1, gem); g.px(cx + 3, base - 1, gem); }
    },
    horn(k) {
      const { g, x0, L, yc } = k;
      const ph = g.part('horn', makeRamp('#f2ecd8'), 'vol', { top: 'light' });
      const hx = x0 + L - 2, hy = Math.round(yc) - 1;
      const len = k.sp.hl || 9;
      for (let i = 0; i < len; i++) g.px(hx + i, hy - Math.round(i * 0.18), ph, i % 3 === 0 ? 1 : 3);
    },
    lure(k) {
      const { g, x0, L, topY, H } = k;
      const pl = g.part('fin_stalk', makeRamp(k.c.fin || k.c.body), 'fin', { ray: null });
      const hx = x0 + Math.round(L * 0.8), hy = topY[hx];
      let last = [hx, hy];
      for (let i = 0; i <= 18; i++) { const t = i / 18; const x = hx + t * 10, y = hy - Math.sin(t * Math.PI * 0.9) * (H * 0.66) + t * 2; g.px(x, y, pl); g.px(x, y + 1, pl); last = [x, y]; }
      const bx = Math.round(last[0]) + 1, by = Math.round(last[1]) + 2;
      const gl = g.glow('lure', '#e8fffa', { noOl: true }), gl2 = g.glow('lure2', '#58f0d0', { noOl: true });
      g.rect(bx - 1, by - 1, 3, 3, gl2); g.px(bx, by, gl);
      k.g.meta.lureAt = [bx, by];
    },
    teeth(k) {
      const { g, x0, L, topY, botY } = k;
      const pt = g.flat('teeth', '#f6f4ea');
      const hx = x0 + L - 1, my = Math.round((topY[hx] + botY[hx]) / 2) + 2;
      [[0, 0], [-2, 1], [-4, 1], [-1, -1], [-3, -1]].forEach(([a, b], i) => g.px(hx + a - 1, my + b + (i > 2 ? -1 : 0), pt));
    },
    spines(k) {
      const { g, x0, L, topY, botY, c } = k;
      const ps = g.flat('spine', '#000'); g.parts[ps].color = makeRamp(c.fin || c.body)[3];
      for (let x = x0 + 2; x < x0 + L - 1; x += 3) {
        if (topY[x] != null) { g.px(x, topY[x] - 1, ps); }
        if (botY[x] != null) { g.px(x, botY[x] + 1, ps); }
      }
      for (let y = 0; y < g.h; y += 3) {
        // ujung depan
      }
    },
    clock(k) {
      const { g, x0, L, H, yc, ids } = k;
      const cx = x0 + L * 0.46, cy = yc, r = H * 0.36;
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        const i = y * g.w + x;
        if (g.p[i] !== ids.pBody) continue;
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
        if (Math.abs(d - r) < 0.75) g.a[i] = 1;
        else if (d < r - 0.7 && d > r - 2.6) { const a = Math.atan2(dy, dx); const k12 = ((a / (Math.PI * 2)) * 12 + 12) % 1; if (k12 < 0.12 || k12 > 0.9) g.a[i] = 1; }
      }
      const hand = (ang, len, th) => { for (let s = 0; s <= len; s += 0.5) { const px = Math.round(cx + Math.cos(ang) * s), py = Math.round(cy + Math.sin(ang) * s); for (let a = 0; a < th; a++) { const i = (py + a) * g.w + px; if (g.p[i] === ids.pBody) g.a[i] = 2; } } };
      hand(-Math.PI * 0.62, r * 0.5, 1); hand(Math.PI * 0.12, r * 0.78, 1);
      const pg = g.glow('hub', '#fff4d0', { noOl: true }); g.px(Math.round(cx), Math.round(cy), pg);
    },
    /* sambal terasi di punggung: gundukan, tetesan, biji cabai, rawit hijau */
    sambal(k) {
      const { g, x0, L, topY } = k;
      const ps = g.part('sambal', makeRamp('#e83a1e'), 'vol', { top: 'light' });
      const seed = g.flat('seed', '#ffe9a0'), dk = g.flat('terasi', '#4a0c08');
      const cx = x0 + Math.round(L * 0.46), cy = topY[cx] + 3;
      g.ellipse(cx, cy, 11, 5.4, ps);
      g.ellipse(cx - 7.5, cy + 1.6, 5, 3.6, ps); g.ellipse(cx + 7.5, cy + 1.3, 5.4, 3.8, ps);
      [[-8, 3], [0, 5], [8, 3]].forEach(([dx, len]) => {
        for (let j = 0; j < len; j++) { g.px(cx + dx, cy + 3 + j, ps, 2); g.px(cx + dx + 1, cy + 3 + j, ps, 1); }
        g.px(cx + dx, cy + 3 + len, ps, 3); g.px(cx + dx + 1, cy + 3 + len, ps, 2);
      });
      [[-6, 0], [-1, 1], [3, -1], [7, 1], [-3, -3], [1, 3], [9, 2], [-9, 1]].forEach(([dx, dy]) => g.px(cx + dx, cy + dy, seed));
      [[-4, -1], [5, 0], [-8, 3]].forEach(([dx, dy]) => g.px(cx + dx, cy + dy, dk));
      [[-6, -3], [-5, -3], [-7, -2], [3, -4], [4, -4]].forEach(([dx, dy]) => g.px(cx + dx, cy + dy, ps, 4));
      // cabai rawit hijau menancap di atas sambal
      const pg = g.part('rawit', makeRamp('#44b43c'), 'vol', { top: 'light' });
      g.brush([[cx - 4, cy - 3.4, 1.4], [cx + 1, cy - 6.2, 1.4], [cx + 6, cy - 6.4, 1.0], [cx + 9.5, cy - 4.4, 0.5]], pg);
      const st = g.flat('stem', '#2a6a28'); g.px(cx - 6, cy - 3, st); g.px(cx - 6, cy - 4, st); g.px(cx - 7, cy - 4, st);
    },
    /* sungut lele: melengkung halus (2 atas, 2 bawah) */
    barbel4(k) {
      const { g, x0, L, topY, botY } = k;
      const w1 = g.flat('whiskA', '#6a3010', { noOl: true }), w2 = g.flat('whiskB', '#e8b050', { noOl: true });
      const hx = x0 + L - 1, my = Math.round((topY[hx] + botY[hx]) / 2);
      const bez = (p0, p1, p2, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]); } return o; };
      const draw = (p0, p1, p2) => {
        const pts = bez(p0, p1, p2, 48);
        pts.forEach(([a, b], i) => { g.px(hx + a, my + b, w1); if (i % 9 > 5) g.px(hx + a, my + b - 1, w2); });
      };
      draw([1, -4], [10, -13], [15, -2]);
      draw([0, -6], [6, -12], [11, -8]);
      draw([1, 3], [11, 11], [16, 5]);
      draw([-1, 5], [5, 14], [11, 11]);
    },
    flame(k) {
      const { g, ids } = k;
      // sirip berapi: ganti warna dengan gradasi api
    },
  };
  PA.DECOR = DECOR;
})();

/* ============================================================
   BUILDER LAIN: naga/ular laut, pari, ubur-ubur, gurita, kuda laut,
   penyu, kepiting, bintang laut, udang, benda (sampah)
   ============================================================ */
(function () {
  const { clamp, makeRamp, hex2rgb } = PA;
  const B = PA.builders;

  function colors(sp) {
    return typeof sp.c === 'string' ? (() => { const a = sp.c.split(','); return { body: a[0], belly: a[1] || null, fin: a[2] || a[0], a1: a[3], a2: a[4] }; })() : sp.c;
  }
  function eye2(g, x, y, size, ids) {
    if (size <= 1) { g.px(x, y, ids.P); return; }
    if (size === 2) { g.px(x, y, ids.W); g.px(x + 1, y, ids.P); g.px(x, y + 1, ids.P); g.px(x + 1, y + 1, ids.P); return; }
    for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) g.px(x + dx, y + dy, ids.W);
    g.px(x + 1, y + 1, ids.P); g.px(x + 2, y + 1, ids.P); g.px(x + 1, y + 2, ids.P); g.px(x + 2, y + 2, ids.P);
  }
  function eyeParts(g, c) { return { W: g.flat('eyeW', c.ec || '#f7f3e4'), P: g.flat('eyeP', c.ep || '#14121c') }; }

  /* ---------- NAGA / ULAR LAUT ---------- */
  B.serpent = function (sp, name) {
    const L = sp.L, T = sp.T, amp = sp.amp || Math.round(T * 1.2), waves = sp.waves || 1.4;
    const headPad = sp.dragon ? 10 : 6, up = (sp.dragon ? 14 : 4) + amp + (sp.halo ? 9 : 0) + (sp.crown ? 5 : 0), dn = amp + 4;
    const W = L + headPad, Hh = up + dn + Math.round(T);
    const g = new PA.Grid(W, Hh);
    const c = colors(sp);
    if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2);
    const pBody = g.part('body', makeRamp(c.body), 'vol', { belly: c.belly ? makeRamp(c.belly) : null });
    const pFin = g.part('fin_ridge', makeRamp(c.fin || c.body), 'fin', { ray: 'x' });
    const ids = eyeParts(g, c);
    const yc = up + T / 2;
    const tmap = new Float32Array(W * Hh).fill(-1);
    const spine = (t) => [3 + t * (L - 4), yc + Math.sin(t * waves * Math.PI * 2 + (sp.ph || 0)) * amp * (0.25 + 0.75 * Math.min(1, t * 1.3))];
    const rad = (t) => { const k = t < 0.15 ? 0.25 + t * 2.4 : t < 0.8 ? 0.6 + (t - 0.15) * 0.6 : 1 - (t - 0.8) * 1.2; return (T / 2) * clamp(k, 0.22, 1) + (t > 0.9 && sp.dragon ? 0.4 : 0); };
    const N = 90, path = [];
    for (let i = 0; i <= N; i++) { const t = i / N, [x, y] = spine(t); path.push([x, y, rad(t), t]); }
    // sirip punggung / surai
    if (sp.ridge !== false) {
      for (let i = 4; i < N - 2; i += (sp.dragon ? 4 : 5)) {
        const [x, y, r, t] = path[i];
        const hgt = Math.max(2, Math.round(r * (sp.dragon ? 1.0 : 0.7) * (0.6 + 0.4 * Math.sin(t * 3))));
        for (let k = 0; k <= hgt; k++) { g.px(x, y - r - k + 1, pFin); if (k < hgt - 1) g.px(x - 1, y - r - k + 1, pFin); }
      }
    }
    // tubuh
    for (let i = 0; i < path.length - 1; i++) {
      const [x, y, r, t] = path[i];
      const rr = Math.max(r, 0.7);
      for (let py = Math.floor(y - rr); py <= Math.ceil(y + rr); py++)
        for (let px = Math.floor(x - rr); px <= Math.ceil(x + rr); px++) {
          const dx = px + 0.5 - x, dy = py + 0.5 - y;
          if (dx * dx + dy * dy > rr * rr) continue;
          const d = dy / rr;
          const tone = rr < 1.8 ? 2 : d < -0.5 ? 1 : d < 0.3 ? 2 : d < 0.65 ? (c.belly ? 5 : 2) : (c.belly ? 6 : 1);
          const hl = d < -0.12 && d > -0.5 && rr > 2.5 && dx > -rr * 0.2 && dx < rr * 0.3 && (px + py) % 2 === 0 ? 3 : null;
          g.px(px, py, pBody, hl != null ? hl : tone);
          tmap[py * W + px] = t;
        }
    }
    // pola
    if (sp.pat) {
      const [name2, a] = sp.pat;
      g.mapAcc((x, y, part) => {
        if (part.id !== pBody) return null;
        const t = tmap[y * W + x];
        if (name2 === 'bands') return Math.floor(t * (a || 14)) % 2 ? 1 : 0;
        if (name2 === 'scales') return (x + y) % 3 === 0 ? 1 : 0;
        if (name2 === 'rings') return Math.floor(t * (a || 18)) % 3 === 0 ? 1 : 0;
        if (name2 === 'dots') return (x * 3 + y * 5) % 11 === 0 ? 1 : 0;
        if (name2 === 'bin') return (x % 3 === 0 && y % 3 === 0) || (x % 3 === 1 && y % 2 === 0 && (x * y) % 5 === 0) ? 1 : 0;
        return 0;
      });
    }
    // kepala
    const [hx, hy, hr] = path[N];
    const [hx2, hy2] = path[N - 8];
    const ang = Math.atan2(hy - hy2, hx - hx2);
    const hrx = (sp.dragon ? T * 0.78 : T * 0.62), hry = sp.dragon ? T * 0.52 : T * 0.45;
    const hcx = hx + Math.cos(ang) * 1.5, hcy = hy + Math.sin(ang) * 1.5;
    g.ellipse(hcx + 1, hcy, hrx, hry, pBody, (x, y) => ((y - hcy) / hry < -0.4 ? 1 : (y - hcy) / hry < 0.3 ? 2 : c.belly ? 5 : 2));
    // moncong
    if (sp.dragon) {
      g.ellipse(hcx + hrx * 0.7, hcy + hry * 0.15, hrx * 0.6, hry * 0.62, pBody, (x, y) => ((y - hcy) / hry < -0.2 ? 2 : c.belly ? 5 : 2));
      const pm = g.flat('mouth', '#000'); g.parts[pm].color = makeRamp(c.body)[0];
      g.line(hcx + hrx * 0.35, hcy + hry * 0.5, hcx + hrx * 1.3, hcy + hry * 0.4, pm);
      const pt = g.flat('teeth', '#f6f4ea');
      g.px(hcx + hrx * 1.1, hcy + hry * 0.25, pt); g.px(hcx + hrx * 0.8, hcy + hry * 0.3, pt);
      // tanduk
      const ph = g.part('horn', makeRamp(c.horn || '#f2e6c0'), 'vol', { top: 'light' });
      g.line(hcx - hrx * 0.2, hcy - hry * 0.8, hcx - hrx * 1.1, hcy - hry * 2.3, ph, 2);
      g.line(hcx + hrx * 0.15, hcy - hry * 0.9, hcx - hrx * 0.1, hcy - hry * 2.6, ph, 2);
      // kumis
      const pw = g.part('fin_whisker', makeRamp(c.fin || c.body), 'fin', {});
      for (let k = 0; k < 14; k++) { const t = k / 13; g.px(hcx + hrx * 1.0 + t * 6, hcy + hry * 0.5 + Math.sin(t * 3.4) * 3 + t * 5, pw); g.px(hcx + hrx * 0.9 + t * 5, hcy + hry * 0.15 - Math.sin(t * 3) * 2 - t * 3, pw); }
      // surai di belakang kepala
      for (let k = 0; k < 6; k++) g.line(hcx - hrx * 0.4 - k * 0.6, hcy - hry * 0.6, hcx - hrx * 1.4 - k * 1.6, hcy - hry * 0.6 - 4 + k * 1.4, pFin, 2);
    } else {
      g.ellipse(hcx + hrx * 0.6, hcy + hry * 0.1, hrx * 0.7, hry * 0.7, pBody, (x, y) => ((y - hcy) / hry < -0.3 ? 2 : c.belly ? 5 : 2));
    }
    eye2(g, Math.round(hcx + hrx * 0.15), Math.round(hcy - hry * 0.45), sp.eye || 2, ids);
    if (sp.crown) {
      const pc = g.part('deco_crown', makeRamp('#f6c846'), 'vol', { top: 'light' });
      const cx = Math.round(hcx + hrx * 0.1), base = Math.round(hcy - hry * 1.0) - 1;
      g.rect(cx - 4, base - 1, 9, 2, pc);
      [-4, -2, 0, 2, 4].forEach((dx, i) => { for (let h = 0; h < (i % 2 ? 2 : 3); h++) g.px(cx + dx, base - 2 - h, pc); });
      const gem = g.glow('gem', '#ff4f6a', { noOl: true }); g.px(cx, base - 1, gem);
    }
    if (sp.halo) {
      const ph = g.glow('halo', '#ffd870', { noOl: true }), ph2 = g.glow('halo2', '#fff6cf', { noOl: true });
      const cx = hcx - hrx * 0.2, cy = hcy - hry * 2.6 - 4;
      const hrx2 = Math.max(6, T * 0.55), hry2 = hrx2 * 0.34;
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const d = ((x + 0.5 - cx) / hrx2) ** 2 + ((y + 0.5 - cy) / hry2) ** 2; if (d <= 1 && d > 0.45) g.px(x, y, y < cy ? ph2 : ph); }
    }
    g.meta.anim = { type: 'tail', tailX: Math.round(L * 0.5), amp: 1 };
    return { g };
  };

  /* ---------- PARI (tampak atas melayang) ---------- */
  B.ray = function (sp, name) {
    const L = sp.L, H = sp.H, tailL = sp.tail || Math.round(L * 0.5);
    const W = L + tailL + 4, Hh = H + 4;
    const g = new PA.Grid(W, Hh);
    const c = colors(sp);
    if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2);
    const pBody = g.part('body', makeRamp(c.body), 'vol', { belly: null });
    const pFin = g.part('fin_tail', makeRamp(c.fin || c.body), 'fin', { ray: null });
    const ids = eyeParts(g, c);
    const x0 = tailL, cy = Hh / 2;
    // ekor: cambuk tipis
    for (let i = 0; i < tailL + 5; i++) { const t = i / (tailL + 5); g.px(x0 - i + 3, cy + Math.sin(t * 4.5) * 1.2, pFin); if (i > tailL * 0.4) continue; g.px(x0 - i + 3, cy + 1 + Math.sin(t * 4.5) * 1.2, pFin); }
    const half = (u) => {
      if (u < 0 || u > 1) return -1;
      const k = 0.58;
      const w = u < k ? Math.pow(Math.sin((u / k) * Math.PI / 2), 0.9) * (0.72 + 0.28 * (u / k)) : Math.pow(Math.cos(((u - k) / (1 - k)) * Math.PI / 2), 0.75);
      return (H / 2) * w;
    };
    g.fill(pBody, (x, y) => Math.abs(y - cy) <= half((x - x0) / L), (x, y) => {
      const u = (x - x0) / L, v = Math.abs(y - cy) / Math.max(1, half(u));
      return v < 0.22 ? 3 : v < 0.62 ? 2 : v < 0.88 ? 1 : 0;
    });
    // bercak bahu (sabit) dan garis insang
    g.mapAcc((x, y, part) => {
      if (part.id !== pBody) return null;
      const u = (x - x0) / L, v = (y - cy) / (H / 2);
      if (sp.pat === 'manta') {
        const a = ((u - 0.52) / 0.12) ** 2 + ((Math.abs(v) - 0.45) / 0.3) ** 2 <= 1;
        const b2 = ((u - 0.74) / 0.07) ** 2 + (v / 0.3) ** 2 <= 1;
        return a || b2 ? 1 : 0;
      }
      if (sp.pat === 'spots') return (x * 7 + y * 3) % 13 === 0 ? 1 : 0;
      return 0;
    });
    const hx = x0 + L;
    g.line(hx - 4, cy - 3, hx + 1, cy - 5, pBody, 2, 2); g.line(hx - 4, cy + 3, hx + 1, cy + 5, pBody, 2, 2);
    eye2(g, Math.round(x0 + L * 0.86), Math.round(cy - H * 0.2), 2, ids);
    eye2(g, Math.round(x0 + L * 0.86), Math.round(cy + H * 0.1), 2, ids);
    g.meta.anim = { type: 'flap', amp: sp.amp || 2 };
    return { g };
  };

  /* ---------- UBUR-UBUR ---------- */
  B.jelly = function (sp, name) {
    const R = sp.R, tent = sp.tent || 6, tl = sp.tlen || Math.round(R * 2.2);
    const W = R * 2 + 6, Hh = Math.round(R * 1.2) + tl + 4;
    const g = new PA.Grid(W, Hh);
    const c = colors(sp);
    if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2);
    const pDome = g.part('body', makeRamp(c.body), 'vol', { top: 'light', alpha: 0.88, belly: null });
    const pT = g.part('fin_tent', makeRamp(c.fin || c.body), 'fin', { ray: null, alpha: 0.78 });
    const pArm = g.part('fin_arm', makeRamp(c.fin2 || c.fin || c.body), 'fin', { ray: 'x', alpha: 0.9 });
    const pGl = g.glow('glow', c.glow || '#bff8ff', { noOl: true });
    const ids = eyeParts(g, c);
    const cx = W / 2, cy = Math.round(R * 1.05) + 2;
    // tentakel panjang bergelombang
    for (let i = 0; i < tent; i++) {
      const px = cx - R * 0.8 + (i / (tent - 1)) * R * 1.6;
      const len = tl * (0.7 + 0.3 * ((i * 7) % 3) / 2);
      for (let k = 0; k < len; k++) g.px(px + Math.sin(k * 0.5 + i * 1.7) * 1.4, cy + R * 0.3 + k, pT);
    }
    // lengan oral
    for (let i = -1; i <= 1; i++) {
      const len = tl * 0.55;
      for (let k = 0; k < len; k++) { const x = cx + i * 2.6 + Math.sin(k * 0.45 + i) * 1.5; g.px(x, cy + R * 0.3 + k, pArm); g.px(x + 1, cy + R * 0.3 + k, pArm); }
    }
    // kubah: setengah elips + rok bergelombang
    const skirt = (x) => cy + R * 0.28 + Math.sin(x * 1.2) * 1.0;
    g.fill(pDome, (x, y) => {
      const dx = (x - cx) / R, dy = (y - cy) / (R * 1.0);
      return (dy <= 0 && dx * dx + dy * dy <= 1) || (dy > 0 && y <= skirt(x) && Math.abs(dx) <= Math.sqrt(Math.max(0, 1 - (dy * 1.3) ** 2)) * 1.0 + 0.0);
    });
    g.mapAcc((x, y, part) => {
      if (part.id !== pDome) return null;
      const d = Math.hypot((x - cx) / R, (y - cy) / R);
      if (sp.pat === 'rings') return Math.abs(d - 0.7) < 0.09 || Math.abs(d - 0.4) < 0.07 ? 1 : 0;
      if (sp.pat === 'rays') { const a = Math.atan2(y - cy, x - cx); return Math.floor(a * 6) % 2 && d > 0.25 ? 1 : 0; }
      if (sp.pat === 'dots') return (x * 5 + y * 3) % 9 === 0 && d < 0.85 ? 1 : 0;
      return 0;
    });
    // titik cahaya di tepi kubah
    if (sp.glowDots) for (let a = 0; a < 7; a++) { const ang = Math.PI + (a / 6) * Math.PI; g.px(cx + Math.cos(ang) * (R - 1), cy + Math.sin(ang) * (R - 1), pGl); }
    if (sp.face) { g.px(cx - 2, cy - 1, ids.P); g.px(cx + 2, cy - 1, ids.P); }
    g.meta.anim = { type: 'pulse', waveY: cy + 1, amp: 1 };
    return { g };
  };

  /* ---------- GURITA / CUMI ---------- */
  B.octo = function (sp, name) {
    const R = sp.R, squid = !!sp.squid;
    const W = squid ? sp.L : R * 5 + 6, Hh = squid ? R * 2 + 6 : R * 4 + 6;
    const g = new PA.Grid(W, Hh);
    const c = colors(sp);
    if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2);
    const pBody = g.part('body', makeRamp(c.body), 'vol', { belly: c.belly ? makeRamp(c.belly) : null, top: 'light' });
    const pTent = g.part('fin_tent', makeRamp(c.fin || c.body), 'fin', { ray: null });
    const pSuck = g.flat('sucker', c.suck || '#ffd8e0');
    const ids = eyeParts(g, c);
    if (!squid) {
      const cx = W / 2, cy = R * 1.25 + 1;
      const tn = sp.arms || 6;
      for (let i = 0; i < tn; i++) {
        const f = i / (tn - 1) * 2 - 1;            // -1..1
        const sx = cx + f * R * 0.8;
        const path = [];
        const len = R * (2.0 + (1 - Math.abs(f)) * 0.5);
        for (let k = 0; k <= 22; k++) {
          const t = k / 22;
          const out = f * (t * R * 1.5 + t * t * R * 0.9);
          const curlT = Math.max(0, t - 0.62) / 0.38;
          path.push([sx + out + Math.sin(t * 6 + i * 1.3) * 1.0 * t - Math.sign(f || 1) * curlT * curlT * R * 0.9 * (i % 2 ? 1 : 0.6),
                     cy + R * 0.55 + t * len * 0.8 - curlT * R * 0.35 * (1 + Math.abs(f)),
                     Math.max(0.6, R * 0.34 * (1 - t * 0.85))]);
        }
        g.brush(path, pTent, (x, y, px, py, r) => ((y - py) / r < -0.2 ? 2 : 1));
        for (let k = 4; k < 20; k += 3) { const p = path[k]; g.px(p[0], p[1] + p[2] * 0.35, pSuck); }
      }
      g.ellipse(cx, cy, R * 1.05, R * 1.2, pBody);
      g.mapAcc((x, y, part) => {
        if (part.id !== pBody) return null;
        if (sp.pat === 'spots') return (x * 7 + y * 5) % 11 === 0 ? 1 : 0;
        if (sp.pat === 'rings') return Math.abs(Math.hypot((x - cx) / R, (y - cy) / (R * 1.1)) - 0.62) < 0.09 ? 1 : 0;
        return 0;
      });
      eye2(g, Math.round(cx - R * 0.55), Math.round(cy + R * 0.35), 3, ids);
      eye2(g, Math.round(cx + R * 0.1), Math.round(cy + R * 0.35), 3, ids);
      g.meta.anim = { type: 'wave', waveY: Math.round(cy + R * 0.9), amp: 1 };
    } else {
      const L = W, cy = Hh / 2 - 2;
      // mantel meruncing + sirip segitiga di ujung (kiri)
      g.poly([[L * 0.02, cy], [L * 0.22, cy - R * 1.5], [L * 0.34, cy - R * 0.9], [L * 0.34, cy + R * 0.9], [L * 0.22, cy + R * 1.5]], pTent);
      g.fill(pBody, (x, y) => { const u = (x - L * 0.12) / (L * 0.5); return u >= 0 && u <= 1 && Math.abs(y - cy) <= R * (0.25 + Math.sin(Math.min(1, u * 1.1) * 1.6) * 0.85); }, (x, y) => ((y - cy) / R < -0.4 ? 3 : (y - cy) / R < 0.35 ? 2 : 1));
      g.ellipse(L * 0.64, cy, L * 0.14, R * 0.6, pBody, (x, y) => ((y - cy) / R < -0.2 ? 2 : 1));
      // lengan + 2 tentakel panjang
      for (let i = 0; i < 6; i++) { const yy = cy - R * 0.5 + i * (R / 5); g.line(L * 0.74, yy * 0.4 + cy * 0.6, L * 0.74 + L * 0.2 + (i % 2) * 2, yy + (i - 2.5) * 0.6, pTent, 1); }
      g.line(L * 0.74, cy - 1, L * 0.99, cy - R * 0.8, pTent, 1); g.line(L * 0.74, cy + 1, L * 0.99, cy + R * 0.8, pTent, 1);
      g.mapAcc((x, y, part) => (part.id === pBody && sp.pat === 'spots' && (x * 5 + y * 3) % 7 === 0 ? 1 : 0));
      eye2(g, Math.round(L * 0.62), Math.round(cy - R * 0.25), 3, ids);
      g.meta.anim = { type: 'tail', tailX: Math.round(L * 0.3), amp: 1 };
    }
    return { g };
  };

  /* ---------- KUDA LAUT ---------- */
  B.horse = function (sp, name) {
    const S = sp.S || 1;
    const W = 30 * S, Hh = 40 * S;
    const g = new PA.Grid(W, Hh);
    const c = colors(sp);
    if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2);
    const pBody = g.part('body', makeRamp(c.body), 'vol', { belly: null });
    const pFin = g.part('fin_dorsal', makeRamp(c.fin || c.body), 'fin', { ray: 'y' });
    const ids = eyeParts(g, c);
    const P = [[19, 6, 3.3], [16.5, 10, 3.4], [13.5, 15, 4.9], [12.5, 21, 4.8], [13.5, 26, 3.5], [16.5, 29.5, 2.5], [19.5, 31, 1.8], [22, 29.5, 1.5], [22.5, 26.5, 1.2], [20.5, 25.5, 1.1]].map((p) => [p[0] * S, p[1] * S, p[2] * S, 0]);
    // sirip punggung
    for (let k = 0; k < 9 * S; k++) { const y = (14 * S) + k; for (let d = 0; d < 4 * S; d++) g.px(6 * S + d - (k > 4 * S ? (k - 4 * S) * 0 : 0) + Math.round(Math.sin(k * 0.6) * 0.8), y, pFin); }
    g.brush(P, pBody, (x, y, px, py, r) => { const d = (x - px) / r; return d < -0.45 ? 1 : d < 0.25 ? 2 : d < 0.65 ? 3 : 2; });
    // moncong
    g.brush([[22 * S, 7 * S, 1.5 * S], [26 * S, 8 * S, 1.2 * S]], pBody, (x, y, px, py, r) => ((y - py) / r < -0.3 ? 2 : 1));
    // mahkota & tonjolan
    [[15, 2.5], [17.5, 1.5], [20, 2.2]].forEach(([x, y]) => g.px(x * S, y * S, pBody, 1));
    // perut bergaris
    g.mapAcc((x, y, part) => {
      if (part.id !== pBody) return null;
      if (sp.pat === 'rings') return y > 13 * S && y < 29 * S && y % 3 === 0 ? 1 : 0;
      if (sp.pat === 'spots') return (x * 5 + y * 7) % 11 === 0 ? 1 : 0;
      return 0;
    });
    eye2(g, Math.round(19 * S), Math.round(5 * S), 2, ids);
    g.meta.anim = { type: 'curl', waveY: Math.round(22 * S), amp: 1 };
    return { g };
  };

  /* ---------- PENYU ---------- */
  B.turtle = function (sp, name) {
    const L = sp.L, H = sp.H;
    const W = L + 8, Hh = H + 8;
    const g = new PA.Grid(W, Hh);
    const c = colors(sp);
    if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2);
    const pShell = g.part('body', makeRamp(c.body), 'vol', { top: 'light' });
    const pSkin = g.part('fin_skin', makeRamp(c.fin || '#8fb070'), 'fin', { ray: null, sep: true });
    const ids = eyeParts(g, c);
    const cx = L * 0.46 + 2, cy = H * 0.5 + 2;
    // sirip belakang, ekor
    g.poly([[cx - L * 0.3, cy + H * 0.15], [cx - L * 0.5, cy + H * 0.42], [cx - L * 0.28, cy + H * 0.42], [cx - L * 0.1, cy + H * 0.2]], pSkin);
    g.poly([[cx - L * 0.4, cy], [cx - L * 0.52, cy + 1.5], [cx - L * 0.4, cy + 2]], pSkin);
    // kepala
    g.ellipse(cx + L * 0.46, cy + H * 0.02, L * 0.17, H * 0.2, pSkin);
    // cangkang
    g.ellipse(cx, cy, L * 0.38, H * 0.46, pShell);
    g.ellipse(cx + L * 0.05, cy + H * 0.34, L * 0.34, H * 0.17, pShell, () => 1);
    g.mapAcc((x, y, part) => {
      if (part.id !== pShell) return null;
      const dy = y - cy;
      if (dy > H * 0.3) return 0;
      const hx = Math.floor((x + ((Math.floor(dy / 4) & 1) * 3)) / 6);
      return (x + ((Math.floor(dy / 4) & 1) * 3)) % 6 === 0 || Math.floor(dy) % 4 === 0 ? 1 : 0;
    });
    // sirip depan besar
    g.poly([[cx + L * 0.12, cy + H * 0.15], [cx + L * 0.42, cy + H * 0.62], [cx + L * 0.28, cy + H * 0.68], [cx - L * 0.02, cy + H * 0.3]], pSkin);
    eye2(g, Math.round(cx + L * 0.5), Math.round(cy - H * 0.1), 2, ids);
    g.meta.anim = { type: 'bob', amp: 1 };
    return { g };
  };

  /* ---------- KEPITING ---------- */
  B.crab = function (sp, name) {
    const L = sp.L, H = sp.H;
    const g = new PA.Grid(L + 4, H + 4);
    const c = colors(sp);
    if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2);
    const pBody = g.part('body', makeRamp(c.body), 'vol', { top: 'light', belly: null });
    const pLeg = g.part('fin_leg', makeRamp(c.fin || c.body), 'fin', { ray: null, sep: true });
    const ids = eyeParts(g, c);
    const cx = (L + 4) / 2, cy = H * 0.62 + 2;
    // kaki
    for (let s = -1; s <= 1; s += 2)
      for (let i = 0; i < 3; i++) {
        const sx = cx + s * L * 0.2, sy = cy + (i - 1) * 1.6;
        g.line(sx, sy, cx + s * (L * 0.36 + i * 0.5), sy + 2 + i, pLeg, 1);
        g.line(cx + s * (L * 0.36 + i * 0.5), sy + 2 + i, cx + s * (L * 0.46 + i * 0.4), sy + 6 + i * 0.6, pLeg, 1);
      }
    // capit
    for (let s = -1; s <= 1; s += 2) {
      const ax = cx + s * L * 0.3, ay = cy - 1;
      const clx = cx + s * L * 0.4, cly = H * 0.22 + 2;
      g.line(ax, ay, clx, cly + 3, pLeg, 2);
      g.ellipse(clx, cly, L * 0.13, H * 0.2, pBody);
      g.px(clx, cly - H * 0.1, 0); g.px(clx, cly - H * 0.2, 0); g.px(clx + s * 0, cly - H * 0.2 + 1, 0);
    }
    g.ellipse(cx, cy, L * 0.31, H * 0.28, pBody);
    g.mapAcc((x, y, part) => (part.id === pBody && sp.pat === 'spots' && (x * 5 + y * 3) % 7 === 0 ? 1 : 0));
    // mata bertangkai
    [-1, 1].forEach((s) => { g.line(cx + s * 3, cy - H * 0.22, cx + s * 4, cy - H * 0.4, pLeg, 1); eye2(g, Math.round(cx + s * 4 - 1), Math.round(cy - H * 0.46), 2, ids); });
    g.meta.anim = { type: 'bob', amp: 1 };
    return { g };
  };

  /* ---------- BINTANG LAUT ---------- */
  B.star = function (sp, name) {
    const R = sp.R;
    const g = new PA.Grid(R * 2 + 4, R * 2 + 4);
    const c = colors(sp);
    if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2);
    const pBody = g.part('body', makeRamp(c.body), 'vol', { top: 'light' });
    const ids = eyeParts(g, c);
    const cx = R + 2, cy = R + 2.5, pts = [];
    const n = sp.arms || 5;
    for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, r = i % 2 === 0 ? R : R * 0.42; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    g.poly(pts, pBody, (x, y) => { const d = Math.hypot(x - cx, y - cy) / R; return d < 0.3 ? 3 : d < 0.62 ? 2 : 1; });
    g.mapAcc((x, y, part) => {
      if (part.id !== pBody) return null;
      const d = Math.hypot(x - cx, y - cy);
      const a = Math.atan2(y - cy, x - cx);
      const da = Math.abs(((a + Math.PI / 2) * n / (Math.PI * 2)) % 1 - 0.5);
      return d > 3 && (Math.round(d) % 3 === 0) && da < 0.5 && (x + y) % 2 === 0 ? 1 : 0;
    });
    if (sp.face) { g.px(cx - 2, cy - 1, ids.P); g.px(cx + 1, cy - 1, ids.P); g.px(cx - 1, cy + 1, ids.P); g.px(cx, cy + 1, ids.P); }
    g.meta.anim = { type: 'bob', amp: 1 };
    return { g };
  };

  /* ---------- UDANG ---------- */
  B.shrimp = function (sp, name) {
    const L = sp.L, T = sp.T;
    const W = L + 10, Hh = Math.round(T * 4) + 8;
    const g = new PA.Grid(W, Hh);
    const c = colors(sp);
    if (c.a1) g.setAcc(1, c.a1); if (c.a2) g.setAcc(2, c.a2);
    const pBody = g.part('body', makeRamp(c.body), 'vol', { belly: null });
    const pFin = g.part('fin_tail', makeRamp(c.fin || c.body), 'fin', { ray: 'y' });
    const ids = eyeParts(g, c);
    const path = [];
    for (let i = 0; i <= 30; i++) { const t = i / 30; path.push([3 + t * (L - 2), Hh * 0.36 + Math.sin(Math.min(1, t * 1.1) * 2.4 - 0.5) * T * 1.1 + (1 - t) * T * 0.9, T * (0.36 + 0.28 * Math.sin(t * 2.6 + 0.2)), t]); }
    g.poly([[path[0][0], path[0][1] - 2], [path[0][0] - 5, path[0][1] + 1], [path[0][0] - 3, path[0][1] + 4], [path[0][0] + 1, path[0][1] + 2]], pFin);
    g.brush(path, pBody, (x, y, px, py, r) => { const d = (y - py) / r; return d < -0.4 ? 1 : d < 0.3 ? 2 : 3; });
    g.mapAcc((x, y, part) => (part.id === pBody && (x % 4 === 0) ? 1 : 0));
    const [hx, hy] = path[30];
    for (let i = 0; i < 9; i++) { g.px(hx + 1 + i, hy - T * 0.6 - i * 0.35, pFin); g.px(hx + 1 + i, hy - T * 0.2 + i * 0.1, pFin); }
    for (let i = 0; i < 5; i++) g.px(path[8 + i * 3][0], path[8 + i * 3][1] + T * 0.5 + 1, pFin);
    eye2(g, Math.round(hx - 1), Math.round(hy - T * 0.45), 2, ids);
    g.meta.anim = { type: 'tail', tailX: Math.round(L * 0.25), amp: 1 };
    return { g };
  };

  /* ---------- BENDA / SAMPAH (peta ASCII) ---------- */
  B.item = function (sp, name) {
    const rows = sp.map, W = Math.max(...rows.map((r) => r.length)), Hh = rows.length;
    const g = new PA.Grid(W, Hh);
    const parts = {};
    for (const ch in sp.pal) parts[ch] = g.flat('k' + ch, sp.pal[ch]);
    rows.forEach((r, y) => r.split('').forEach((ch, x) => { if (parts[ch]) g.px(x, y, parts[ch]); }));
    g.meta.anim = { type: 'bob', amp: 1 };
    return { g };
  };
})();

/* ---------- OUROBOROS: ular melingkar menggigit ekornya ---------- */
(function () {
  const { makeRamp, clamp } = PA;
  PA.builders.ouro = function (sp) {
    const R = sp.R, T = sp.T;
    const S = Math.ceil((R + T) * 2 + 14);
    const g = new PA.Grid(S, S);
    const c = typeof sp.c === 'string' ? (() => { const a = sp.c.split(','); return { body: a[0], belly: a[1], fin: a[2], a1: a[3], a2: a[4] }; })() : sp.c;
    g.setAcc(1, c.a1 || '#fff0b0'); g.setAcc(2, c.a2 || '#0a3a3a');
    const pBody = g.part('body', makeRamp(c.body), 'vol', { belly: c.belly ? makeRamp(c.belly) : null });
    const pFin = g.part('fin_ridge', makeRamp(c.fin || c.body), 'fin', { ray: 'x' });
    const pW = g.flat('eyeW', '#fff6d8'), pP = g.flat('eyeP', '#2a0a10');
    const pG = g.glow('halo', '#ffe69a', { noOl: true });
    const cx = S / 2, cy = S / 2 + 1, tmap = new Float32Array(S * S).fill(-1);
    const a0 = -0.15, sweep = Math.PI * 2 - 0.55, N = 160;
    const pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + t * sweep; const r = (T / 2) * (0.22 + 0.78 * Math.pow(Math.min(1, t * 1.25), 0.8)) * (t > 0.92 ? 1.12 : 1); pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R, r, t, a]); }
    // sirip punggung (di sisi luar)
    for (let i = 8; i < N - 6; i += 5) { const [x, y, r, t, a] = pts[i]; const len = Math.max(2, Math.round(r * 0.9)); for (let k = 1; k <= len; k++) { g.px(x + Math.cos(a) * (r + k), y + Math.sin(a) * (r + k), pFin); } }
    pts.forEach(([x, y, r, t]) => {
      for (let py = Math.floor(y - r); py <= Math.ceil(y + r); py++) for (let px = Math.floor(x - r); px <= Math.ceil(x + r); px++) {
        const dx = px + 0.5 - x, dy = py + 0.5 - y;
        if (dx * dx + dy * dy > r * r) continue;
        const d = dy / r; const tone = r < 1.8 ? 2 : d < -0.5 ? 1 : d < 0.3 ? 2 : d < 0.65 ? 5 : 6;
        g.px(px, py, pBody, tone); tmap[py * S + px] = t;
      }
    });
    g.mapAcc((x, y, part) => { if (part.id !== pBody) return null; const t = tmap[y * S + x]; return Math.floor(t * 28) % 3 === 0 ? 1 : (x + y) % 5 === 0 ? 2 : 0; });
    // kepala (ujung t=1) membuka mulut menggigit ekor
    const [hx, hy, hr, , ha] = pts[N];
    const dirx = -Math.sin(ha), diry = Math.cos(ha); // arah singgung (searah putaran)
    g.ellipse(hx + dirx * 2, hy + diry * 2, hr * 1.25, hr * 0.95, pBody, (x, y) => ((y - hy) / hr < -0.3 ? 1 : 2));
    const tipx = cx + Math.cos(a0) * R, tipy = cy + Math.sin(a0) * R;
    g.px(Math.round(hx + dirx * 5), Math.round(hy + diry * 5), pBody, 2);
    g.px(Math.round(hx + dirx * hr * 0.4 - Math.cos(ha) * hr * 0.4), Math.round(hy + diry * hr * 0.4 - Math.sin(ha) * hr * 0.4), pW);
    g.px(Math.round(hx + dirx * hr * 0.6 - Math.cos(ha) * hr * 0.4), Math.round(hy + diry * hr * 0.6 - Math.sin(ha) * hr * 0.4), pP);
    // lingkaran cahaya samar di tengah
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (Math.abs(d - (R - T * 0.95)) < 0.55 && ((x + y) % 2 === 0) && !g.p[y * S + x]) g.px(x, y, pG); }
    g.meta.anim = { type: 'bob', amp: 1 };
    return { g };
  };
})();

/* ============================================================
   BUILDER KHUSUS: IWAK PECEL (GREATEST)
   Lele goreng di atas piring seng, dikelilingi sinar matahari
   dan lalapan. Dua lapis: bg (statis + kilau) dan ikan (animasi ekor).
   ============================================================ */
(function () {
  const { makeRamp } = PA;

  function padGrid(g, W, H, ox, oy) {
    const n = new PA.Grid(W, H);
    n.parts = g.parts; n.acc = g.acc; n.meta = g.meta;
    for (let y = 0; y < g.h; y++)
      for (let x = 0; x < g.w; x++) {
        const s = y * g.w + x, d = (y + oy) * W + x + ox;
        if (d < 0 || d >= W * H || x + ox < 0 || x + ox >= W) continue;
        n.p[d] = g.p[s]; n.a[d] = g.a[s]; n.tov[d] = g.tov[s];
      }
    n.parts.forEach((p) => {
      if (!p) return;
      if (p.rayFrom) p.rayFrom = [p.rayFrom[0] + ox, p.rayFrom[1] + oy];
      if (p.sheen) p.sheen = [p.sheen[0] + ox, p.sheen[1] + oy];
    });
    return n;
  }

  PA.builders.pecel = function (sp, name) {
    const W = sp.W || 92, H = sp.H || 92, cx = W / 2, cy = H / 2 + 1;
    const fsp = Object.assign({
      b: 'fish', L: 54, H: 25, shape: 'lele', tail: 'round', tl: 15, tw: 0.62, dorsal: 'long', dm: 0.5, anal: 'long',
      pl: 0.34, pat: ['crisp'], eye: 3, eyeT: 0.8, eyeV: 0.2, mouthV: 3, rp: 18, up: 5, dn: 5,
      ex: ['sambal', 'barbel4'],
      c: { body: '#d98a2a', belly: '#f7d070', fin: '#9a5418', fin2: '#b8691e', a1: '#ffe9a0', a2: '#6a2c0c', ec: '#fff8e4', ep: '#2a1408' },
    }, sp.fish || {});
    fsp.c = Object.assign({}, fsp.c, { ec: '#fff8e4', ep: '#2a1408' });
    const fish = PA.builders.fish(fsp, name);
    const f = fish.ctx;
    const ox = Math.round(cx - (f.x0 + f.L * 0.5)), oy = Math.round(cy - 2 - f.yc);
    const g = padGrid(fish.g, W, H, ox, oy);
    const an = fish.g.meta.anim;
    g.meta.anim = { type: 'tail', tailX: an.tailX + ox, tailSpan: an.tailX, amp: 2 };

    /* ---------- lapisan latar ---------- */
    const bg = new PA.Grid(W, H);
    const rayA = bg.flat('bg_rayA', '#ffd23a'), rayB = bg.flat('bg_rayB', '#ff9a2c'), rayH = bg.flat('bg_rayH', '#fff6b8');
    const R = 29;
    const tips = [];
    for (let i = 0; i < 16; i++) {
      const th = (i * Math.PI) / 8 - Math.PI / 2, long = i % 2 === 0;
      const rt = long ? 45 : 37, ha = long ? 0.2 : 0.17, rb = 22;
      const tip = [cx + Math.cos(th) * rt, cy + Math.sin(th) * rt];
      tips.push(tip);
      bg.poly([tip, [cx + Math.cos(th - ha) * rb, cy + Math.sin(th - ha) * rb], [cx + Math.cos(th + ha) * rb, cy + Math.sin(th + ha) * rb]], long ? rayA : rayB);
      bg.line(cx + Math.cos(th) * (R + 1), cy + Math.sin(th) * (R + 1), cx + Math.cos(th) * (rt - 5), cy + Math.sin(th) * (rt - 5), rayH, 1);
    }
    // bayangan piring
    const edge = bg.flat('bg_edge', '#17284f'), rimD = bg.flat('bg_rimD', '#1f4a92'), rim = bg.flat('bg_rim', '#2d62b8'), rimL = bg.flat('bg_rimL', '#6c9cec');
    const gold = bg.flat('bg_gold', '#f6c83a'), wht = bg.flat('bg_wht', '#f6f8fb'), well = bg.flat('bg_well', '#e6ebf2'), wellD = bg.flat('bg_wellD', '#cfd8e4'), petal = bg.flat('bg_petal', '#8fb4ee');
    const dist = (x, y) => Math.hypot(x - cx, y - cy);
    const ang = (x, y) => Math.atan2(y - cy, x - cx);
    bg.fill(edge, (x, y) => dist(x, y) <= R + 1.4);
    bg.fill(rim, (x, y) => dist(x, y) <= R);
    bg.fill(rimL, (x, y) => dist(x, y) <= R && dist(x, y) > R - 1.7 && ang(x, y) > -3.0 && ang(x, y) < -1.0);
    bg.fill(rimD, (x, y) => dist(x, y) <= R && dist(x, y) > R - 2 && ang(x, y) > 0.2 && ang(x, y) < 2.0);
    bg.fill(gold, (x, y) => dist(x, y) <= R - 4.6 && dist(x, y) > R - 5.7);
    bg.fill(wht, (x, y) => dist(x, y) <= R - 5.7);
    bg.fill(well, (x, y) => dist(x, y) <= R - 9);
    bg.fill(wellD, (x, y) => dist(x, y) <= R - 9 && dist(x, y) > R - 11 && ang(x, y) > 0.1 && ang(x, y) < 2.4);
    bg.fill(wht, (x, y) => dist(x, y) <= R - 11);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI * 2) / 12; bg.px(cx + Math.cos(a) * (R - 7.3), cy + Math.sin(a) * (R - 7.3), petal); }

    // lalapan: timun, tomat, kemangi, kol, tempe
    const disc = (x0, y0, r, id) => bg.fill(id, (x, y) => Math.hypot(x - x0, y - y0) <= r);
    const cuR = bg.flat('cu_rim', '#2f7d3a'), cuI = bg.flat('cu_in', '#c4e69c'), cuC = bg.flat('cu_core', '#eaf8cc'), cuS = bg.flat('cu_seed', '#7fb858');
    const cucumber = (x, y, r) => { disc(x, y, r, cuR); disc(x, y, r - 1, cuI); disc(x, y, r - 2.4, cuC); [[0, -1], [1, 1], [-1, 1]].forEach(([a, b]) => bg.px(x + a, y + b, cuS)); };
    const tmR = bg.flat('tm_rim', '#c8321e'), tmI = bg.flat('tm_in', '#ef5a3c'), tmL = bg.flat('tm_light', '#ffb59e'), tmC = bg.flat('tm_core', '#ffd9c8');
    const tomato = (x, y, r) => { disc(x, y, r, tmR); disc(x, y, r - 1, tmI); for (let k = 0; k < 3; k++) { const a = (k * Math.PI * 2) / 3 + 0.5; for (let s = 1; s < r - 1; s += 1) bg.px(x + Math.cos(a) * s, y + Math.sin(a) * s, tmL); } disc(x, y, 1, tmC); };
    const lfD = bg.flat('lf_d', '#2a7f34'), lfL = bg.flat('lf_l', '#4cb04a'), lfV = bg.flat('lf_v', '#a4e08a');
    const leaf = (x, y, a, len) => {
      for (let t = 0; t <= len; t += 0.5) {
        const w = Math.sin((t / len) * Math.PI) * (len * 0.3) + 0.4;
        for (let s = -w; s <= w; s += 0.5) { const px = x + Math.cos(a) * t - Math.sin(a) * s, py = y + Math.sin(a) * t + Math.cos(a) * s; bg.px(px, py, s < 0 ? lfL : lfD); }
        bg.px(x + Math.cos(a) * t, y + Math.sin(a) * t, lfV);
      }
    };
    const kolD = bg.flat('kol_d', '#b4d886'), kolL = bg.flat('kol_l', '#dcf2b4'), kolV = bg.flat('kol_v', '#8ebc5e');
    const cabbage = (x, y) => { bg.ellipse(x, y, 6, 3.6, kolD); bg.ellipse(x - 1, y - 1, 5, 2.6, kolL); for (let i = -4; i <= 4; i += 2) bg.px(x + i, y + (i % 4 ? 0 : -1), kolV); bg.px(x - 3, y + 1, kolV); bg.px(x + 3, y + 1, kolV); };
    const tpB = bg.flat('tp_b', '#8a5a22'), tpL = bg.flat('tp_l', '#d6a850'), tpD = bg.flat('tp_d', '#4a2c0c'), tpF = bg.flat('tp_f', '#f0d68a');
    const tempe = (x, y) => { bg.rect(x, y, 10, 5, tpB); bg.rect(x, y, 10, 1, tpL); bg.rect(x + 1, y + 1, 8, 3, tpF); for (let i = 0; i < 6; i++) bg.px(x + 1 + ((i * 3) % 8), y + 1 + (i % 3), tpD); bg.rect(x, y + 4, 10, 1, tpD); };
    cucumber(26, 66, 5); cucumber(35, 72, 4.4);
    leaf(20, 58, -0.2, 8); leaf(21, 62, 0.5, 7); leaf(65, 62, 3.4, 8);
    tomato(63, 70, 5); cabbage(53, 74); tempe(42, 71);
    // kremesan di piring
    const kr = bg.flat('kremes', '#d9a03e'), kr2 = bg.flat('kremes2', '#f7d97a');
    [[34, 60], [40, 63], [47, 62], [53, 64], [30, 63], [57, 60], [44, 66]].forEach(([x, y], i) => { bg.px(x, y, kr); bg.px(x + 1, y, kr2); if (i % 2) bg.px(x, y + 1, kr); });

    const ofs = PA.MARGIN + 1;
    const bgFrame = function (buf, res, k, n) {
      // kilau bergantian pada sinar
      const W2 = res.w, A = res.parts.findIndex((p) => p && p.name === 'bg_rayA'), B = res.parts.findIndex((p) => p && p.name === 'bg_rayB');
      if (k % 2 === 1) {
        const ca = res.parts[A].color, cb = res.parts[B].color;
        for (let i = 0; i < res.pp.length; i++) {
          if (res.tt[i] === 9) continue;
          const pid = res.pp[i];
          const c = pid === A ? cb : pid === B ? ca : null;
          if (c) { buf[i * 4] = c[0]; buf[i * 4 + 1] = c[1]; buf[i * 4 + 2] = c[2]; }
        }
      }
      // percikan cahaya di ujung sinar panjang
      for (let j = 0; j < 4; j++) {
        const idx = (2 * k + 4 * j) % 16, t = tips[idx], sx = Math.round(t[0]) + ofs, sy = Math.round(t[1]) + ofs;
        const put = (x, y, c, a) => { if (x < 0 || y < 0 || x >= W2 || y >= res.h) return; const i = (y * W2 + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = Math.max(buf[i + 3], a); };
        put(sx, sy, [255, 255, 255], 255);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => put(sx + a, sy + b, [255, 246, 184], 235));
      }
    };
    return { g, bg, bgFrame };
  };
})();
