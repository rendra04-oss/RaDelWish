/* RaDelWish MANIA — joran HD (vektor halus di atas kanvas resolusi perangkat) + efek joran
   Dipakai render.js: PA.RodHD.queue(...) tiap frame, lalu PA.RodHD.flush(g, ...) di kanvas overlay. */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const rgb = (h) => PA.hex2rgb(h);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = (c, a) => (a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
  const WHITE = [255, 255, 255], BLACK = [10, 14, 22];
  const cache = {};
  function pal(rod) {
    let c = cache[rod.id]; if (c) return c;
    const s = rod.skin, sh = rgb(s.shaft);
    c = cache[rod.id] = { shaft: sh, dark: mix(sh, BLACK, 0.45), deep: mix(sh, BLACK, 0.7), hi: mix(sh, WHITE, 0.5), acc: rgb(s.acc), tip: rgb(s.tip), reel: rgb(s.reel), reelD: mix(rgb(s.reel), BLACK, 0.45), reelH: mix(rgb(s.reel), WHITE, 0.55) };
    return c;
  }
  const FXC = { petal: [255, 158, 192], snow: [168, 232, 255], arc: [255, 242, 122], ember: [255, 122, 42], star: [200, 184, 255], void: [255, 59, 78], bubble: [168, 232, 255], foam: [232, 248, 255], glint: [255, 255, 255] };

  /* ---------- gambar batang joran ---------- */
  function rodShape(g, rod, pts, S, t, o) {
    const c = pal(rod), n = pts.length - 1, P = rod.p;
    if (n < 4) return;
    const wAt = (k) => (2.7 - 1.9 * k + (P >= 8 && k < 0.4 ? 0.5 : 0)) * S;
    const nrm = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; let nx = -dy, ny = dx; if (ny > 0) { nx = -nx; ny = -ny; } return [nx, ny]; }; // normal mengarah ke atas
    g.lineCap = 'round'; g.lineJoin = 'round';
    // halo penguat untuk joran kuat
    if (P >= 4) {
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = css(c.acc, (0.1 + 0.015 * Math.min(8, P - 4)) * (0.8 + 0.2 * Math.sin(t * 4)) * o.k);
      g.lineWidth = wAt(0) * 3.2; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0] * S, p[1] * S) : g.moveTo(p[0] * S, p[1] * S))); g.stroke();
      g.strokeStyle = css(c.acc, 0.12 * o.k); g.lineWidth = wAt(0) * 1.9; g.stroke();
      g.globalCompositeOperation = 'source-over';
    }
    const seg = (i, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(pts[i][0] * S, pts[i][1] * S); g.lineTo(pts[i + 1][0] * S, pts[i + 1][1] * S); g.stroke(); };
    for (let i = 0; i < n; i++) seg(i, wAt((i + 0.5) / n) + 0.9 * S, 'rgba(10,14,22,.95)'); // garis luar
    for (let i = 0; i < n; i++) { // badan
      const k = (i + 0.5) / n, w = wAt(k);
      const col = k < 0.2 ? mix(c.reel, c.reelD, 0.25) : mix(c.shaft, c.tip, Math.max(0, k - 0.7) * 1.2);
      seg(i, w, css(col));
    }
    for (let i = 0; i < n; i++) { // bayangan sisi bawah
      const k = (i + 0.5) / n, w = wAt(k), nn = nrm(i), sh = k < 0.2 ? c.reelD : c.dark;
      g.strokeStyle = css(sh, 0.85); g.lineWidth = w * 0.34; g.beginPath(); g.moveTo(pts[i][0] * S - nn[0] * w * 0.3, pts[i][1] * S - nn[1] * w * 0.3); g.lineTo(pts[i + 1][0] * S - nn[0] * w * 0.3, pts[i + 1][1] * S - nn[1] * w * 0.3); g.stroke();
    }
    for (let i = 0; i < n; i++) { // kilau sisi atas
      const k = (i + 0.5) / n, w = wAt(k), nn = nrm(i), hi = k < 0.2 ? c.reelH : c.hi;
      g.strokeStyle = css(hi, 0.9); g.lineWidth = Math.max(0.5 * S, w * 0.26); g.beginPath(); g.moveTo(pts[i][0] * S + nn[0] * w * 0.24, pts[i][1] * S + nn[1] * w * 0.24); g.lineTo(pts[i + 1][0] * S + nn[0] * w * 0.24, pts[i + 1][1] * S + nn[1] * w * 0.24); g.stroke();
    }
    // balutan genggaman
    for (let i = 1; i < n * 0.2; i += 2) { const nn = nrm(i), w = wAt(i / n) * 0.5, p = pts[i]; g.strokeStyle = css(c.reelD, 0.8); g.lineWidth = 0.45 * S; g.beginPath(); g.moveTo(p[0] * S - nn[0] * w - nn[1] * 0.3 * S, p[1] * S - nn[1] * w + nn[0] * 0.3 * S); g.lineTo(p[0] * S + nn[0] * w + nn[1] * 0.3 * S, p[1] * S + nn[1] * w - nn[0] * 0.3 * S); g.stroke(); }
    // cincin aksen
    [0.24, 0.42, 0.6, 0.78, 0.92].forEach((k, q) => {
      const i = Math.min(n - 1, Math.round(n * k)), nn = nrm(i), w = wAt(k) * 0.62, p = pts[i];
      g.strokeStyle = css(q % 2 ? c.tip : c.acc); g.lineWidth = (0.8 - k * 0.3) * S;
      g.beginPath(); g.moveTo(p[0] * S - nn[0] * w, p[1] * S - nn[1] * w); g.lineTo(p[0] * S + nn[0] * w, p[1] * S + nn[1] * w); g.stroke();
    });
    // pemandu tali (cincin kecil di bawah batang)
    [0.36, 0.54, 0.72, 0.88, 0.99].forEach((k, q) => {
      const i = Math.min(n, Math.round(n * k)), nn = nrm(Math.min(n - 1, i)), w = wAt(k) * 0.5, p = pts[i], r = (0.95 - q * 0.1) * S;
      g.strokeStyle = css(mix(c.tip, WHITE, 0.3)); g.lineWidth = 0.38 * S; g.beginPath(); g.arc(p[0] * S - nn[0] * (w + r * 0.8), p[1] * S - nn[1] * (w + r * 0.8), r, 0, 6.2832); g.stroke();
    });
    // reel
    const ri = Math.min(n, 6), pr = pts[ri], nr = nrm(Math.min(n - 1, ri)), rr = 2.7 * S, off = wAt(ri / n) * 0.5 + rr * 0.85;
    const rx = pr[0] * S - nr[0] * off, ry = pr[1] * S - nr[1] * off;
    g.fillStyle = 'rgba(10,14,22,.95)'; g.beginPath(); g.arc(rx, ry, rr + 0.55 * S, 0, 6.2832); g.fill();
    let gr = g.createRadialGradient(rx - rr * 0.35, ry - rr * 0.4, rr * 0.1, rx, ry, rr);
    gr.addColorStop(0, css(c.reelH)); gr.addColorStop(0.55, css(c.reel)); gr.addColorStop(1, css(c.reelD));
    g.fillStyle = gr; g.beginPath(); g.arc(rx, ry, rr, 0, 6.2832); g.fill();
    g.strokeStyle = css(c.acc, 0.9); g.lineWidth = 0.4 * S; g.beginPath(); g.arc(rx, ry, rr * 0.62, 0, 6.2832); g.stroke();
    g.fillStyle = css(c.tip); g.beginPath(); g.arc(rx, ry, rr * 0.2, 0, 6.2832); g.fill();
    const ca = (o.reeling ? t * 14 : 0.6) + 1.2; // engkol
    const cx2 = rx + Math.cos(ca) * rr * 1.25, cy2 = ry + Math.sin(ca) * rr * 1.25;
    g.strokeStyle = 'rgba(10,14,22,.95)'; g.lineWidth = 0.9 * S; g.beginPath(); g.moveTo(rx, ry); g.lineTo(cx2, cy2); g.stroke();
    g.strokeStyle = css(c.hi); g.lineWidth = 0.45 * S; g.beginPath(); g.moveTo(rx, ry); g.lineTo(cx2, cy2); g.stroke();
    g.fillStyle = css(c.acc); g.beginPath(); g.arc(cx2, cy2, 0.65 * S, 0, 6.2832); g.fill();
    // ujung
    const tp = pts[n], tx = tp[0] * S, ty = tp[1] * S;
    g.fillStyle = 'rgba(10,14,22,.95)'; g.beginPath(); g.arc(tx, ty, 1.15 * S, 0, 6.2832); g.fill();
    gr = g.createRadialGradient(tx, ty, 0, tx, ty, 1.0 * S); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, css(c.tip)); gr.addColorStop(1, css(c.acc));
    g.fillStyle = gr; g.beginPath(); g.arc(tx, ty, 0.95 * S, 0, 6.2832); g.fill();
  }

  /* ---------- partikel HD ---------- */
  const parts = [], bolts = [];
  const trails = {};
  const rnd = Math.random;
  function spawn(p) { if (parts.length < 320) parts.push(p); }
  function onRod(pts, a, b) { const k = a + rnd() * (b - a), i = Math.min(pts.length - 1, Math.floor(k * (pts.length - 1))); return pts[i]; }

  function emitFx(rod, pts, cam, dt, act, key, t) {
    const fx = rod.fx || 'none', pw = 0.7 + rod.p * 0.06, acc = act * pw;
    const W = (p) => [p[0] + cam.x, p[1] + cam.y];
    const spawnN = (per, fn) => { let a = (emitFx.acc[key + fx] || 0) + dt * per * acc; while (a >= 1) { a -= 1; fn(); } emitFx.acc[key + fx] = a; };
    if (fx === 'petal') spawnN(9, () => { const p = W(onRod(pts, 0.3, 1)); spawn({ ty: 'petal', x: p[0], y: p[1], vx: (rnd() - 0.3) * 8, vy: 4 + rnd() * 5, a: rnd() * 6.28, va: (rnd() - 0.5) * 4, s: 1.1 + rnd() * 1.1, life: 2.2, max: 2.2, ph: rnd() * 6.28, col: rnd() < 0.5 ? [255, 192, 216] : [255, 142, 184] }); });
    else if (fx === 'snow') spawnN(11, () => { const p = W(onRod(pts, 0.3, 1)); spawn({ ty: 'snow', x: p[0], y: p[1], vx: (rnd() - 0.5) * 6, vy: 4 + rnd() * 4, a: rnd() * 6.28, va: (rnd() - 0.5) * 2, s: 1 + rnd() * 1.1, life: 2.2, max: 2.2, ph: rnd() * 6.28 }); });
    else if (fx === 'arc') {
      spawnN(2, () => { const p0 = W(onRod(pts, 0.2, 1)); let x = p0[0], y = p0[1]; const a = rnd() * 6.28, L = 7 + rnd() * 9, ps = [[x, y]]; for (let i = 1; i <= 6; i++) { x = p0[0] + Math.cos(a) * L * i / 6 + (rnd() - 0.5) * 4; y = p0[1] + Math.sin(a) * L * i / 6 + (rnd() - 0.5) * 4; ps.push([x, y]); } bolts.push({ ps, life: 0.14, max: 0.14 }); if (bolts.length > 14) bolts.shift(); });
      spawnN(8, () => { const p = W(onRod(pts, 0.4, 1)); spawn({ ty: 'spark', x: p[0], y: p[1], vx: (rnd() - 0.5) * 30, vy: (rnd() - 0.5) * 30, s: 0.6 + rnd() * 0.5, life: 0.35, max: 0.35, col: [255, 248, 170] }); });
    }
    else if (fx === 'ember') {
      spawnN(24, () => { const p = W(onRod(pts, 0.35, 1)); spawn({ ty: 'flame', x: p[0] + (rnd() - 0.5) * 2, y: p[1], vx: (rnd() - 0.5) * 5, vy: -8 - rnd() * 10, s: 1.5 + rnd() * 1.6, life: 0.9, max: 0.9 }); });
      spawnN(5, () => { const p = W(onRod(pts, 0.5, 1)); spawn({ ty: 'smoke', x: p[0], y: p[1] - 3, vx: (rnd() - 0.5) * 4, vy: -7 - rnd() * 4, s: 1.4 + rnd(), life: 1.5, max: 1.5 }); });
    }
    else if (fx === 'star') spawnN(9, () => { const p = W(onRod(pts, 0.25, 1)); spawn({ ty: 'star', x: p[0] + (rnd() - 0.5) * 6, y: p[1] + (rnd() - 0.5) * 6, vx: (rnd() - 0.5) * 3, vy: -3 - rnd() * 3, s: 1 + rnd() * 1.6, life: 1.2, max: 1.2, ph: rnd() * 6.28, col: rnd() < 0.5 ? [255, 246, 192] : [200, 184, 255] }); });
    else if (fx === 'void') {
      spawnN(10, () => { const p = W(onRod(pts, 0.4, 1)); spawn({ ty: 'wisp', x: p[0], y: p[1], vx: (rnd() - 0.5) * 6, vy: -4 - rnd() * 5, s: 1.6 + rnd() * 1.6, life: 1.4, max: 1.4, col: rnd() < 0.5 ? [120, 60, 200] : [255, 59, 78] }); });
      spawnN(8, () => { const p = W(onRod(pts, 0.5, 1)); spawn({ ty: 'spark', x: p[0], y: p[1], vx: (rnd() - 0.5) * 14, vy: -6 - rnd() * 8, s: 0.6, life: 0.7, max: 0.7, col: [255, 90, 110] }); });
    }
    else if (fx === 'bubble') spawnN(7, () => { const p = W(onRod(pts, 0.4, 1)); spawn({ ty: 'bubble', x: p[0], y: p[1], vx: 0, vy: -6 - rnd() * 5, s: 0.9 + rnd() * 1.4, life: 1.8, max: 1.8, ph: rnd() * 6.28 }); });
    else if (fx === 'foam') spawnN(8, () => { const p = W(onRod(pts, 0.4, 1)); spawn({ ty: 'puff', x: p[0], y: p[1], vx: (rnd() - 0.5) * 6, vy: -1 - rnd() * 3, s: 1 + rnd() * 1.2, life: 1.0, max: 1.0 }); });
    else if (fx === 'glint') spawnN(3, () => { const p = W(onRod(pts, 0.3, 1)); spawn({ ty: 'star', x: p[0], y: p[1], vx: 0, vy: 0, s: 0.9 + rnd() * 0.8, life: 0.6, max: 0.6, ph: 0, col: [255, 255, 255] }); });
  }
  emitFx.acc = {};

  function stepParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.ty === 'petal') { p.a += p.va * dt; p.x += Math.sin(p.ph + (p.max - p.life) * 3) * 5 * dt; }
      else if (p.ty === 'snow') { p.a += p.va * dt; p.x += Math.sin(p.ph + (p.max - p.life) * 2) * 4 * dt; }
      else if (p.ty === 'bubble') p.x += Math.sin(p.ph + (p.max - p.life) * 4) * 4 * dt;
      else if (p.ty === 'flame' || p.ty === 'smoke') p.vx *= 0.98;
    }
    for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].life -= dt; if (bolts[i].life <= 0) bolts.splice(i, 1); }
  }
  function star4(g, x, y, r, rot) {
    g.beginPath();
    for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  }
  function radial(g, x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, css(col, a)); gr.addColorStop(1, css(col, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
  function drawParts(g, cam, S, sx, sy) {
    const X = (x) => (x - cam.x + sx) * S, Y = (y) => (y - cam.y + sy) * S;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i], k = p.life / p.max, x = X(p.x), y = Y(p.y), s = p.s * S;
      if (p.ty === 'petal') {
        g.save(); g.translate(x, y); g.rotate(p.a); g.scale(1, 0.6 + 0.4 * Math.abs(Math.sin(p.a * 1.7))); g.globalAlpha = Math.min(1, k * 2.2);
        const gr = g.createLinearGradient(-s, 0, s, 0); gr.addColorStop(0, css(p.col)); gr.addColorStop(1, '#fff0f6'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(-s, 0); g.bezierCurveTo(-s * 0.6, -s * 0.9, s * 0.7, -s * 0.8, s, 0); g.bezierCurveTo(s * 0.7, s * 0.8, -s * 0.6, s * 0.9, -s, 0); g.fill(); g.restore();
      } else if (p.ty === 'snow') {
        g.save(); g.translate(x, y); g.rotate(p.a); g.globalAlpha = Math.min(1, k * 2.2); g.strokeStyle = '#eefcff'; g.lineWidth = 0.28 * S; g.lineCap = 'round';
        for (let a = 0; a < 3; a++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.beginPath(); g.moveTo(s * 0.55, 0); g.lineTo(s * 0.8, -s * 0.28); g.moveTo(s * 0.55, 0); g.lineTo(s * 0.8, s * 0.28); g.moveTo(-s * 0.55, 0); g.lineTo(-s * 0.8, -s * 0.28); g.moveTo(-s * 0.55, 0); g.lineTo(-s * 0.8, s * 0.28); g.stroke(); }
        g.restore();
        g.globalCompositeOperation = 'lighter'; radial(g, x, y, s * 1.6, [168, 232, 255], 0.25 * Math.min(1, k * 2)); g.globalCompositeOperation = 'source-over';
      } else if (p.ty === 'spark') {
        g.globalCompositeOperation = 'lighter'; radial(g, x, y, s * 2.2, p.col, 0.9 * k); g.fillStyle = css([255, 255, 255], k); g.beginPath(); g.arc(x, y, s * 0.5, 0, 6.2832); g.fill(); g.globalCompositeOperation = 'source-over';
      } else if (p.ty === 'flame') {
        const r = s * (0.4 + 0.9 * k); g.globalCompositeOperation = 'lighter';
        const col = k > 0.66 ? [255, 236, 150] : k > 0.33 ? [255, 150, 50] : [220, 60, 30];
        radial(g, x, y, r * 2.2, col, 0.55 * Math.min(1, k * 2.2)); radial(g, x, y, r * 0.9, [255, 245, 200], 0.55 * k); g.globalCompositeOperation = 'source-over';
      } else if (p.ty === 'smoke') {
        radial(g, x, y, s * (1.6 + (1 - k) * 2), [70, 64, 70], 0.28 * k);
      } else if (p.ty === 'star') {
        const tw = p.ph === 0 ? Math.sin(Math.PI * (1 - k)) : 0.5 + 0.5 * Math.sin(p.ph + (p.max - p.life) * 9);
        g.globalCompositeOperation = 'lighter'; g.fillStyle = css(p.col, Math.min(1, k * 2) * (0.35 + 0.65 * tw)); star4(g, x, y, s * (0.8 + tw), 0); radial(g, x, y, s * 2, p.col, 0.3 * k * tw); g.globalCompositeOperation = 'source-over';
      } else if (p.ty === 'wisp') {
        g.globalCompositeOperation = 'lighter'; radial(g, x, y, s * (1 + (1 - k) * 1.8), p.col, 0.4 * k); g.globalCompositeOperation = 'source-over';
      } else if (p.ty === 'bubble') {
        g.globalAlpha = Math.min(1, k * 2); g.strokeStyle = 'rgba(220,244,255,.95)'; g.lineWidth = 0.3 * S; g.beginPath(); g.arc(x, y, s, 0, 6.2832); g.stroke();
        g.fillStyle = 'rgba(168,232,255,.18)'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * 0.35, y - s * 0.35, s * 0.26, 0, 6.2832); g.fill(); g.globalAlpha = 1;
      } else if (p.ty === 'puff') {
        radial(g, x, y, s * (1 + (1 - k)), [244, 251, 255], 0.55 * k);
      }
    }
    // petir
    if (bolts.length) {
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
      bolts.forEach((b) => {
        const a = b.life / b.max; g.beginPath(); b.ps.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))));
        g.strokeStyle = css([255, 226, 70], 0.55 * a); g.lineWidth = 1.5 * S; g.stroke(); g.strokeStyle = css([255, 255, 230], a); g.lineWidth = 0.5 * S; g.stroke();
      });
      g.globalCompositeOperation = 'source-over';
    }
  }

  /* hiasan menetap per joran (digambar sebagai bagian dari joran) */
  function rodDeco(g, rod, pts, S, t, o) {
    const fx = rod.fx || 'none', n = pts.length - 1, c = pal(rod), tp = pts[n], tx = tp[0] * S, ty = tp[1] * S, act = o.k;
    g.globalCompositeOperation = 'lighter';
    const col = FXC[fx] || (rod.p >= 3 ? [143, 216, 255] : null);
    if (col) radial(g, tx, ty, (4.5 + rod.p * 0.45) * S, col, (0.35 + 0.15 * Math.sin(t * 5)) * Math.min(1, 0.5 + rod.p * 0.08) * act);
    if (fx === 'snow') { g.strokeStyle = css([210, 245, 255], 0.5 + 0.2 * Math.sin(t * 3)); g.lineWidth = 0.4 * S; g.beginPath(); for (let i = Math.floor(n * 0.3); i <= n; i++) i === Math.floor(n * 0.3) ? g.moveTo(pts[i][0] * S, pts[i][1] * S - 0.6 * S) : g.lineTo(pts[i][0] * S, pts[i][1] * S - 0.6 * S); g.stroke(); [0.4, 0.58, 0.75, 0.9].forEach((k) => { const p = pts[Math.round(n * k)]; g.fillStyle = 'rgba(225,250,255,.85)'; g.beginPath(); g.moveTo(p[0] * S - 0.6 * S, p[1] * S + 1 * S); g.lineTo(p[0] * S + 0.6 * S, p[1] * S + 1 * S); g.lineTo(p[0] * S, p[1] * S + 3.4 * S); g.fill(); }); }
    else if (fx === 'arc') { g.strokeStyle = css([255, 244, 150], 0.45 + 0.4 * Math.abs(Math.sin(t * 17))); g.lineWidth = 0.5 * S; g.beginPath(); for (let i = Math.floor(n * 0.2); i <= n; i++) { const z = (i % 2 ? -1 : 1) * 1.1 * S; i === Math.floor(n * 0.2) ? g.moveTo(pts[i][0] * S, pts[i][1] * S) : g.lineTo(pts[i][0] * S + z, pts[i][1] * S - z * 0.4); } g.stroke(); }
    else if (fx === 'ember') { g.strokeStyle = css([255, 120, 40], 0.4 + 0.25 * Math.sin(t * 7)); g.lineWidth = 0.7 * S; g.beginPath(); for (let i = Math.floor(n * 0.2); i <= n; i++) i === Math.floor(n * 0.2) ? g.moveTo(pts[i][0] * S, pts[i][1] * S) : g.lineTo(pts[i][0] * S, pts[i][1] * S); g.stroke(); }
    else if (fx === 'star') { for (let i = 0; i < 4; i++) { const a = t * 2.6 + i * 1.57, ox = Math.cos(a) * 5.5 * S, oy = Math.sin(a) * 2.6 * S; g.fillStyle = css(i % 2 ? [255, 246, 192] : [200, 184, 255], 0.9); star4(g, tx + ox, ty + oy, 0.9 * S, a); g.fillStyle = css([200, 184, 255], 0.25); g.beginPath(); g.arc(tx + Math.cos(a - 0.5) * 5.5 * S, ty + Math.sin(a - 0.5) * 2.6 * S, 0.5 * S, 0, 6.2832); g.fill(); } }
    else if (fx === 'void') { for (let i = 0; i < 16; i++) { const a = t * 3.2 + i * 0.393, rr = (3.4 + Math.sin(t * 2 + i) * 0.8) * S, f = i / 16; g.fillStyle = css(i % 2 ? [255, 59, 78] : [140, 80, 230], 0.2 + 0.7 * f); g.beginPath(); g.arc(tx + Math.cos(a) * rr * 1.3, ty + Math.sin(a) * rr * 0.65, (0.25 + f * 0.5) * S, 0, 6.2832); g.fill(); } g.strokeStyle = css([255, 59, 78], 0.35); g.lineWidth = 0.35 * S; g.beginPath(); g.ellipse(tx, ty, 4.4 * S, 2.2 * S, 0, 0, 6.2832); g.stroke(); }
    else if (fx === 'glint') { const k = (t * 0.55) % 1, p = pts[Math.min(n, Math.floor(n * (0.2 + k * 0.8)))], r = (2.2 + Math.sin(k * 3.14) * 2.2) * S, px = p[0] * S, py = p[1] * S; g.strokeStyle = css(WHITE, Math.sin(k * 3.14)); g.lineWidth = 0.4 * S; g.beginPath(); g.moveTo(px - r, py); g.lineTo(px + r, py); g.moveTo(px, py - r); g.lineTo(px, py + r); g.stroke(); radial(g, px, py, r * 0.8, WHITE, 0.6 * Math.sin(k * 3.14)); }
    else if (fx === 'petal' || fx === 'bubble' || fx === 'foam') { radial(g, tx, ty, 3 * S, FXC[fx], 0.25); }
    g.globalCompositeOperation = 'source-over';
    void c;
  }

  /* ---------- antrean per frame ---------- */
  const Q = [];
  let lastT = 0;
  const RH = {
    queue(key, rod, pts, active, reeling) { if (Q.length < 24) Q.push({ key, rod, pts, k: active ? 1 : 0.55, reeling: !!reeling }); },
    clear() { Q.length = 0; },
    flush(g, cam, S, sx, sy, t, dt, parts_on) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      stepParts(dt);
      for (let qi = 0; qi < Q.length; qi++) {
        const q = Q[qi], pts = q.pts.map((p) => [p[0] + sx, p[1] + sy]);
        // jejak ayunan ujung
        const tr = (trails[q.key] = trails[q.key] || []), tp = pts[pts.length - 1];
        tr.push([tp[0] + cam.x, tp[1] + cam.y, t]); while (tr.length && t - tr[0][2] > 0.22) tr.shift();
        if (tr.length > 2) {
          const col = FXC[q.rod.fx] || pal(q.rod).acc; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
          for (let i = 1; i < tr.length; i++) { const a = 1 - (t - tr[i][2]) / 0.22, d = Math.hypot(tr[i][0] - tr[i - 1][0], tr[i][1] - tr[i - 1][1]); if (d < 0.8) continue; g.strokeStyle = css(col, 0.5 * a * Math.min(1, d / 3)); g.lineWidth = (0.4 + 1.6 * a) * S; g.beginPath(); g.moveTo((tr[i - 1][0] - cam.x + sx) * S, (tr[i - 1][1] - cam.y + sy) * S); g.lineTo((tr[i][0] - cam.x + sx) * S, (tr[i][1] - cam.y + sy) * S); g.stroke(); }
          g.globalCompositeOperation = 'source-over';
        }
        rodShape(g, q.rod, pts, S, t, q);
        rodDeco(g, q.rod, pts, S, t, q);
        if (parts_on) emitFx(q.rod, q.pts, cam, dt, q.k, q.key, t);
      }
      drawParts(g, cam, S, sx, sy);
      Q.length = 0;
      for (const k in trails) if (!trails[k].length || t - trails[k][trails[k].length - 1][2] > 1) delete trails[k];
      lastT = t; void lastT;
    },
    reset() { parts.length = 0; bolts.length = 0; Q.length = 0; },
    /* ikon joran HD untuk UI */
    icon(rod, size) {
      size = size || 44; const K = 4, cv = document.createElement('canvas'); cv.width = cv.height = size * K; const g = cv.getContext('2d');
      const len = size - 8, pts = []; let x = 4, y = size - 7, a = -0.95;
      for (let i = 0; i <= len; i++) { pts.push([x, y]); const kk = i / len; a = -0.95 + -0.22 * kk * kk * 1.4; x += Math.cos(a); y += Math.sin(a); }
      const S = K * 0.9; g.save(); g.translate(size * K * 0.04, size * K * 0.02);
      rodShape(g, rod, pts.map((p) => [p[0], p[1]]), K * 0.9, 0.5, { k: 1, reeling: false });
      rodDeco(g, rod, pts, K * 0.9, 0.5, { k: 0.8 });
      g.restore(); void S; return cv;
    },
  };
  PA.RodHD = RH;
  const urls = {};
  PA.rodURL = (rod) => urls[rod.id] || (urls[rod.id] = RH.icon(rod).toDataURL());
})();
