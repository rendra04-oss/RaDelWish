'use strict';
/* ============================================================
   RADELWISH MANIA — renderer adegan (canvas resolusi rendah, skala bulat)
   ============================================================ */
PA.Render = (function () {
  const { clamp, lerp, hex2rgb, makeRamp } = PA;
  const D = PA.D;
  let cv, ctx, W = 320, H = 180, SC = 4;
  let L = {};
  let T = 0;                   // waktu animasi
  let decor = null, decorKey = '', tinted = null, tintKey = '', floorC = null, cloudsC = null;
  let amb = [], parts = [], stars = [], rainDrops = [], catchAnim = null, shake = 0, flash = 0;
  const sil = new Map(), fishIc = {};

  const css = (c, a) => (a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const hx = hex2rgb;
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

  /* ---------- primitif gambar pixel ---------- */
  function ell(c, cx, cy, rx, ry, col) {
    for (let y = -Math.floor(ry); y <= Math.floor(ry); y++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.4)) ** 2)));
      R(c, cx - w, cy + y, w * 2 + 1, 1, col);
    }
  }
  function blob(c, cx, cy, rx, ry, ramp) { // gumpalan berbayang
    ell(c, cx, cy + 1, rx, ry, css(ramp[1]));
    ell(c, cx - 1, cy - 1, rx * 0.8, ry * 0.8, css(ramp[2]));
    ell(c, cx - rx * 0.25, cy - ry * 0.35, rx * 0.4, ry * 0.35, css(ramp[3]));
  }
  function tri(c, x, y, w, h, col) { for (let i = 0; i < h; i++) { const ww = Math.round((w * (i + 1)) / h); R(c, x - (ww >> 1), y + i, ww, 1, col); } }
  function hills(c, rnd, base, amp, col, seedF) {
    const ph = rnd() * 6, f2 = 0.025 + rnd() * 0.02;
    for (let x = 0; x < W; x++) {
      const h = Math.round(base - amp * (0.5 + 0.5 * Math.sin(x * f2 * seedF + ph)) - amp * 0.35 * Math.sin(x * 0.07 + ph * 2));
      R(c, x, h, 1, L.yw - h + 1, col);
    }
  }
  function pine(c, x, by, h, cd, cm, cl) {
    R(c, x, by - 2, 1, 2, '#3a2a1c');
    for (let k = 0; k < 4; k++) { const ty = by - 2 - h + k * (h / 4.2) | 0; tri(c, x, ty, 5 + k * 3, Math.round(h / 3.2), cd); tri(c, x - 1, ty, 4 + k * 3, Math.round(h / 3.4), cm); }
    R(c, x - 1, by - h, 1, 1, cl);
  }
  function palm(c, x, by, h, lean) {
    for (let i = 0; i < h; i++) R(c, x + Math.round(Math.sin(i / h * 1.2) * lean), by - i, 2, 1, i % 3 ? '#8a6a44' : '#6a4a2c');
    const tx = x + Math.round(Math.sin(1.2) * lean), ty = by - h;
    const fr = [[-8, 2], [-6, -2], [-3, -4], [3, -4], [6, -2], [8, 2]];
    fr.forEach(([dx, dy]) => { for (let i = 0; i <= 8; i++) { const t = i / 8; R(c, tx + dx * t, ty + dy * t + t * t * 5, 1, 1, i % 2 ? '#3f8a4a' : '#5aa85a'); R(c, tx + dx * t, ty + dy * t + t * t * 5 + 1, 1, 1, '#2f6a3a'); } });
    R(c, tx, ty + 1, 2, 2, '#6a4a2c');
  }
  function rtree(c, x, by, h, ramp) { R(c, x, by - h * 0.4, 2, h * 0.4, '#5a3e28'); blob(c, x + 1, by - h * 0.7, h * 0.42, h * 0.36, ramp); }
  function mountain(c, x, by, w, h, col, snow) {
    for (let i = 0; i < h; i++) { const ww = Math.round(w * (i + 1) / h); R(c, x - (ww >> 1), by - h + i, ww, 1, col); }
    if (snow) for (let i = 0; i < h * 0.32; i++) { const ww = Math.round(w * (i + 1) / h); R(c, x - (ww >> 1), by - h + i, ww, 1, snow); if (i > 2) R(c, x - (ww >> 1) + ((i * 7) % 5), by - h + i, 2, 1, col); }
  }
  function kelp(c, x, by, h, col, col2) { for (let i = 0; i < h; i++) { const dx = Math.round(Math.sin(i * 0.5 + x) * 1.4); R(c, x + dx, by - i, 2, 1, i % 4 === 0 ? col2 : col); } }
  function rock(c, x, y, w, h, ramp) { ell(c, x, y, w, h, css(ramp[0])); ell(c, x - 1, y - 1, w - 1, h - 1, css(ramp[1])); ell(c, x - 2, y - 2, Math.max(1, w * 0.45), Math.max(1, h * 0.4), css(ramp[2])); }
  function coral(c, x, by, kind, col, rnd) {
    const rp = makeRamp(col);
    if (kind === 0) { // bercabang
      const br = (px, py, len, dir, d) => { for (let i = 0; i < len; i++) { R(c, px + dir * i * 0.4, py - i, 2, 1, css(rp[i % 3 ? 2 : 3])); } if (d < 2) { br(px + dir * len * 0.4, py - len, len * 0.65, -1, d + 1); br(px + dir * len * 0.4, py - len, len * 0.65, 1, d + 1); } };
      br(x, by, 9 + (rnd() * 5 | 0), 0, 0);
    } else if (kind === 1) { blob(c, x, by - 4, 6, 5, rp); for (let i = 0; i < 6; i++) R(c, x - 4 + i * 1.6, by - 5 + (i % 2), 1, 1, css(rp[1])); }
    else { // kipas
      for (let i = -5; i <= 5; i++) { const hh = 8 - Math.abs(i) * 0.6; R(c, x + i, by - hh, 1, hh, css(rp[(i + 5) % 2 ? 2 : 1])); }
      R(c, x, by - 2, 1, 2, css(rp[0]));
    }
  }
  function crystals(c, x, by, col, rnd, n) {
    const rp = makeRamp(col);
    for (let i = 0; i < n; i++) { const h = 6 + (rnd() * 10 | 0), w = 2 + (rnd() * 2 | 0), px = x + i * 4 - n * 2 + (rnd() * 3 | 0); for (let k = 0; k < h; k++) { const ww = k > h - 3 ? 1 : w; R(c, px - (ww >> 1), by - k, ww, 1, css(rp[k % 5 < 2 ? 2 : 1])); } R(c, px - 1, by - h + 2, 1, 3, css(rp[4])); }
  }

  /* ---------- tata letak ---------- */
  function computeLayout() {
    const land = W >= H * 1.05;
    const yw = Math.round(H * (land ? 0.42 : 0.3));
    const dockX = Math.round(W * (land ? 0.3 : 0.4));
    L = { W, H, yw, dockX, deckY: yw - 3, charX: dockX - 26, floorY: H - 12, land };
  }

  /* ---------- dekor statis per lokasi ---------- */
  function buildDecor(loc) {
    const key = loc.id + W + 'x' + H;
    if (key === decorKey && decor) return;
    decorKey = key; tintKey = '';
    const rnd = PA.rng('decor' + loc.id);
    decor = document.createElement('canvas'); decor.width = W; decor.height = H;
    const c = decor.getContext('2d');
    const far = makeRamp(css(loc.far).length ? rgbHex(loc.far) : loc.far), near = makeRamp(rgbHex(loc.near));
    const yw = L.yw;
    const d = loc.deco;
    // ---- di atas air ----
    if (d === 'lake') {
      hills(c, rnd, yw - 4, 14, css(far[2]), 1); hills(c, rnd, yw - 1, 8, css(far[1]), 1.6);
      for (let i = 0; i < 14; i++) { const x = rnd() * W; rtree(c, x | 0, yw - 1, 8 + rnd() * 6, makeRamp(i % 2 ? '#4f8a5a' : '#5f9a4e')); }
    } else if (d === 'forest') {
      hills(c, rnd, yw - 8, 18, css(far[2]), 0.8);
      for (let i = 0; i < 22; i++) { const x = (i / 22) * W + rnd() * 10; pine(c, x | 0, yw + 1, 16 + rnd() * 14, '#27503e', '#356a4a', '#6aa878'); }
      for (let i = 0; i < 7; i++) pine(c, (rnd() * L.dockX * 0.8) | 0, yw + 4, 26 + rnd() * 10, '#1d3a2e', '#2a5a40', '#5a9a6a');
    } else if (d === 'beach') {
      hills(c, rnd, yw - 2, 6, css(far[2]), 2);
      ell(c, W * 0.78, yw, 40, 7, '#e8d8a8'); ell(c, W * 0.78, yw - 1, 36, 5, '#f4e8b8');
      palm(c, (W * 0.7) | 0, yw - 3, 26, 3); palm(c, (W * 0.82) | 0, yw - 3, 20, -3); palm(c, (W * 0.88) | 0, yw - 3, 15, 2);
    } else if (d === 'reef') {
      hills(c, rnd, yw - 3, 8, css(far[1]), 1.3);
      ell(c, W * 0.7, yw, 22, 5, '#b8a888'); ell(c, W * 0.7 - 2, yw - 3, 14, 5, '#d4c4a0'); ell(c, W * 0.7 + 8, yw - 7, 7, 4, '#c8b890');
      // perahu layar jauh
      R(c, W * 0.42, yw - 3, 12, 2, '#6a4a30'); R(c, W * 0.42 + 5, yw - 15, 1, 12, '#5a4028'); tri(c, W * 0.42 + 4, yw - 15, 8, 11, '#f4ecd8');
    } else if (d === 'storm') {
      hills(c, rnd, yw - 6, 8, '#3a4a64', 1.4);
      // mercusuar
      const lx = (W * 0.8) | 0; R(c, lx, yw - 26, 5, 26, '#d8d0c0'); R(c, lx, yw - 20, 5, 3, '#c04a4a'); R(c, lx, yw - 12, 5, 3, '#c04a4a'); R(c, lx - 1, yw - 29, 7, 3, '#4a4a58'); R(c, lx + 1, yw - 27, 3, 2, '#ffe890');
    } else if (d === 'ice') {
      for (let i = 0; i < 7; i++) { const x = (i / 7) * W + rnd() * 20; mountain(c, x | 0, yw, 40 + rnd() * 30, 22 + rnd() * 28, '#aac4dc', '#f2f8ff'); }
      for (let i = 0; i < 5; i++) { const x = rnd() * W; mountain(c, x | 0, yw + 1, 22 + rnd() * 18, 8 + rnd() * 10, '#dcecf8', '#ffffff'); }
    } else if (d === 'volcano') {
      const vx = (W * 0.72) | 0;
      mountain(c, vx, yw, 120, 50, '#3a2226', null); mountain(c, vx - 2, yw, 100, 44, '#4a2c2c', null);
      R(c, vx - 9, yw - 50, 18, 3, '#ff7a2a'); R(c, vx - 6, yw - 51, 12, 2, '#ffd070');
      for (let i = 0; i < 6; i++) R(c, vx - 8 + i * 3, yw - 47, 1, 12 + (i % 3) * 5, 'rgba(255,120,40,.5)');
      hills(c, rnd, yw - 3, 6, '#2e1a1e', 1.7);
    } else if (d === 'sky') {
      for (let i = 0; i < 4; i++) { const x = (rnd() * (W - 60) + 30) | 0, y = yw - 20 - rnd() * 40 | 0; ell(c, x, y + 4, 18, 4, '#b8a888'); ell(c, x, y + 1, 16, 4, '#8ac878'); ell(c, x, y - 1, 15, 2, '#a8e090'); for (let k = 0; k < 8; k++) R(c, x - 8 + k * 2, y + 5 + k % 3, 1, 4 + k % 4, '#9a8a6a'); R(c, x + 3, y + 5, 2, 16, 'rgba(200,236,255,.6)'); }
      // pelangi lembut
      const cols = ['#ff9a9a', '#ffd89a', '#fff29a', '#b8f0a0', '#a0d8ff', '#c8a8f8'];
      for (let r = 0; r < cols.length; r++) for (let x = 0; x < W; x++) { const cx = W * 0.5, rad = 90 + r * 2; const dy = Math.sqrt(Math.max(0, rad * rad - (x - cx) * (x - cx))); const y = yw + 22 - dy * 0.6; if (y < yw) { c.globalAlpha = 0.22; R(c, x, y, 1, 2, cols[r]); c.globalAlpha = 1; } }
    } else if (d === 'void') {
      for (let i = 0; i < 9; i++) { const x = (rnd() * W) | 0, y = (yw - 14 - rnd() * (yw - 24)) | 0, w = 4 + rnd() * 10; rock(c, x, y, w, w * 0.6, makeRamp('#3a2a66')); R(c, x - 1, y + w * 0.6 + 1, 2, 2 + rnd() * 4, 'rgba(160,110,255,.4)'); }
      // retakan cahaya
      for (let i = 0; i < 3; i++) { let x = (W * (0.45 + i * 0.18)) | 0, y = 4; while (y < yw - 4) { R(c, x, y, 1, 2, 'rgba(180,120,255,.8)'); x += (rnd() * 3 | 0) - 1; y += 2; } }
    }
    // ---- dermaga ----
    const dx = L.dockX, dy = L.deckY;
    for (let p = 0; p < 2; p++) { const px = p ? dx - 6 : 8; R(c, px, dy + 5, 3, yw - dy + 18, '#4a3622'); R(c, px, dy + 5, 1, yw - dy + 18, '#6a4e32'); }
    R(c, 0, dy + 4, dx, 3, '#5a4028'); R(c, 0, dy + 4, dx, 1, '#7a5a38');
    R(c, 0, dy, dx, 4, '#a07a4c'); R(c, 0, dy, dx, 1, '#c8a06a');
    for (let x = 6; x < dx; x += 9) R(c, x, dy, 1, 4, '#7a5a38');
    R(c, dx - 1, dy, 2, 4, '#8a6840');
    // lentera
    R(c, dx - 6, dy - 12, 2, 12, '#4a3622'); R(c, dx - 8, dy - 15, 6, 4, '#2a2a30'); R(c, dx - 7, dy - 14, 4, 2, '#ffe090');
    // tali & ember
    R(c, 10, dy - 2, 6, 3, '#6a5a44'); R(c, 11, dy - 3, 4, 1, '#8a7a60'); R(c, 12, dy - 1, 2, 1, '#2a2a22');
    // ---- dasar laut ----
    floorC = document.createElement('canvas'); floorC.width = W; floorC.height = H;
    const f = floorC.getContext('2d');
    const fl = makeRamp(rgbHex(loc.floor));
    const fy = L.floorY;
    for (let x = 0; x < W; x++) { const h = Math.round(5 + 3 * Math.sin(x * 0.05 + 1) + 2 * Math.sin(x * 0.13)); R(f, x, H - h, 1, h, css(fl[2])); R(f, x, H - h, 1, 1, css(fl[3])); if (rnd() < 0.3) R(f, x, H - h + 2 + (rnd() * 3 | 0), 1, 1, css(fl[1])); }
    R(f, 0, H - 3, W, 3, css(fl[1]));
    const wf = d;
    for (let i = 0; i < 4; i++) rock(f, (rnd() * W) | 0, H - 5, 3 + rnd() * 5, 2 + rnd() * 3, makeRamp(d === 'volcano' ? '#3a2a2a' : d === 'ice' ? '#7aa8c8' : d === 'void' ? '#3a2a66' : '#7a8a8a'));
    if (wf === 'lake' || wf === 'forest' || wf === 'beach') for (let i = 0; i < 12; i++) kelp(f, (rnd() * W) | 0, H - 4, 8 + (rnd() * 14 | 0), wf === 'forest' ? '#2a6a44' : '#4a9a5a', '#78c878');
    if (wf === 'beach') for (let i = 0; i < 4; i++) { const x = (rnd() * W) | 0; R(f, x, H - 6, 3, 2, '#f4c8c0'); R(f, x, H - 7, 2, 1, '#fff0e8'); }
    if (wf === 'reef') { const cs = ['#e85a8a', '#f0a040', '#8a6ae8', '#40c8c0', '#f06a4a']; for (let i = 0; i < 12; i++) coral(f, (rnd() * W) | 0, H - 4, i % 3, cs[i % cs.length], rnd); for (let i = 0; i < 6; i++) kelp(f, (rnd() * W) | 0, H - 4, 8 + (rnd() * 8 | 0), '#3a9a6a', '#7ad88a'); }
    if (wf === 'storm') for (let i = 0; i < 9; i++) { const x = (rnd() * W) | 0; kelp(f, x, H - 4, 10 + (rnd() * 12 | 0), '#2a5a8a', '#4ad0e0'); R(f, x, H - 6 - (rnd() * 10 | 0), 1, 1, '#9af0ff'); }
    if (wf === 'ice') for (let i = 0; i < 5; i++) crystals(f, (rnd() * W) | 0, H - 4, '#8adcf4', rnd, 3);
    if (wf === 'volcano') for (let i = 0; i < 7; i++) { const x = (rnd() * W) | 0; R(f, x, H - 4, 5, 1, '#ff7a2a'); R(f, x + 1, H - 5, 3, 1, '#ffd070'); }
    if (wf === 'sky') for (let i = 0; i < 6; i++) { ell(f, (rnd() * W) | 0, H - 4, 12 + rnd() * 10, 3, '#d8e0ff'); }
    if (wf === 'sky') for (let i = 0; i < 3; i++) crystals(f, (rnd() * W) | 0, H - 4, '#c8b8ff', rnd, 2);
    if (wf === 'void') { for (let i = 0; i < 5; i++) crystals(f, (rnd() * W) | 0, H - 4, '#a070ff', rnd, 3); for (let i = 0; i < 8; i++) kelp(f, (rnd() * W) | 0, H - 4, 8 + (rnd() * 12 | 0), '#4a2a8a', '#c898ff'); }
  }
  const rgbHex = (c) => (typeof c === 'string' ? c : PA.rgb2hex(c));

  /* awan */
  function buildClouds() {
    const mk = (col, sh) => {
      const c = document.createElement('canvas'); c.width = 48; c.height = 16;
      const x = c.getContext('2d');
      ell(x, 14, 10, 12, 4, col); ell(x, 26, 7, 10, 5, col); ell(x, 36, 10, 9, 4, col); ell(x, 22, 12, 20, 3, col);
      ell(x, 22, 14, 18, 1, sh);
      return c;
    };
    cloudsC = { day: mk('#ffffff', '#dce8f2'), night: mk('#5a6488', '#444c70'), dusk: mk('#ffd6c0', '#e8aa98') };
  }

  /* ---------- ikan ambien ---------- */
  function ambientPool(locId) {
    return D.FISH.filter((f) => f.locs.includes(locId) && f.ri >= 1 && f.ri <= 4 && f.sp.b !== 'item');
  }
  function spawnAmbient(a, first) {
    const loc = PA.G.locOf(), night = PA.G.isNight();
    const pool = ambientPool(loc.id);
    if (!pool.length) return;
    const wts = pool.map((f) => ([0, 60, 30, 12, 4][f.ri] || 1) * (f.night ? (night ? 3 : 0.3) : 1));
    let r = Math.random() * wts.reduce((p, q) => p + q, 0), f = pool[0];
    for (let i = 0; i < pool.length; i++) { r -= wts[i]; if (r <= 0) { f = pool[i]; break; } }
    const mut = Math.random() < 0.06 ? D.MUTS[(Math.random() * 15) | 0].id : null;
    const spr = PA.fishSprite(f, mut && PA.MUTFX[mut] ? mut : null);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const sz = spr.w;
    a.f = f; a.spr = spr; a.mut = mut; a.dir = dir;
    a.x = first ? Math.random() * W : (dir > 0 ? -sz - 5 : W + 5);
    a.y0 = L.yw + 14 + Math.random() * Math.max(10, L.floorY - L.yw - 34 - spr.h * 0.5);
    a.sp = (f.mv === 'dart' ? 14 : f.mv === 'float' ? 5 : 8) + Math.random() * 8;
    a.ph = Math.random() * 6; a.depthA = 0.55 + Math.random() * 0.4;
    a.fl = f.mv === 'float';
  }
  function resetAmbient() {
    const n = L.land ? 9 : 7;
    amb = []; for (let i = 0; i < n; i++) { const a = {}; spawnAmbient(a, true); amb.push(a); }
  }

  /* siluet (ikan mendekat) */
  function silhouette(spr, k) {
    const key = spr.key + '|' + (spr.mut || '') + '|' + k;
    let s = sil.get(key); if (s) return s;
    s = document.createElement('canvas'); s.width = spr.w; s.height = spr.h;
    const x = s.getContext('2d');
    x.drawImage(spr.frames[k % spr.frames.length], 0, 0);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#071622'; x.fillRect(0, 0, spr.w, spr.h);
    sil.set(key, s); return s;
  }

  /* ---------- partikel ---------- */
  function emit(type, x, y, o) {
    if (PA.G.state.set.reduceFx && type !== 'splash' && type !== 'coin' && type !== 'burst') { if (Math.random() < 0.7) return; }
    o = o || {};
    parts.push(Object.assign({ type, x, y, vx: 0, vy: 0, life: 1, max: 1, col: '#fff', sz: 1, g: 0 }, o));
    if (parts.length > 700) parts.splice(0, parts.length - 700);
  }
  const FX = {
    bubble: (x, y) => emit('bubble', x, y, { vy: -8 - Math.random() * 8, vx: (Math.random() - 0.5) * 4, life: 2 + Math.random() * 2, max: 4, col: 'rgba(220,244,255,.8)' }),
    petal: (x, y) => emit('p', x, y, { vx: (Math.random() - 0.3) * 8, vy: 6 + Math.random() * 6, life: 1.6, max: 1.6, col: Math.random() < 0.5 ? '#ffc0d8' : '#ff9ec0', sz: 2 }),
    snow: (x, y) => emit('p', x, y, { vx: (Math.random() - 0.5) * 6, vy: 5 + Math.random() * 5, life: 1.8, max: 1.8, col: '#f0fbff' }),
    arc: (x, y) => emit('p', x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 8, { vx: 0, vy: 0, life: 0.18, max: 0.18, col: Math.random() < 0.5 ? '#fff8c0' : '#ffe14a' }),
    ember: (x, y) => emit('p', x, y, { vx: (Math.random() - 0.5) * 6, vy: -8 - Math.random() * 8, life: 1.1, max: 1.1, col: Math.random() < 0.5 ? '#ffb040' : '#ff6a2a' }),
    star: (x, y) => emit('p', x + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 10, { vx: 0, vy: -2, life: 0.9, max: 0.9, col: Math.random() < 0.5 ? '#fff6c0' : '#c8b8ff' }),
    void: (x, y) => emit('p', x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 8, { vx: (Math.random() - 0.5) * 6, vy: -3, life: 0.9, max: 0.9, col: Math.random() < 0.5 ? '#ff3b4e' : '#a070ff', sz: 2 }),
    foam: (x, y) => emit('p', x, y, { vx: (Math.random() - 0.5) * 6, vy: 4, life: 0.7, max: 0.7, col: '#f4fbff' }),
    glint: (x, y) => emit('p', x, y, { life: 0.4, max: 0.4, col: '#ffffff' }),
    spark: (x, y) => emit('p', x, y, { vy: -3, life: 0.7, max: 0.7, col: '#fff0a0' }),
    chili: (x, y) => emit('p', x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 6, { vx: (Math.random() - 0.5) * 6, vy: -5 - Math.random() * 6, life: 0.9, max: 0.9, col: Math.random() < 0.5 ? '#ff4a2a' : Math.random() < 0.5 ? '#ffd060' : '#c8201a' }),
    wisp: (x, y) => emit('p', x, y, { vy: -4, vx: (Math.random() - 0.5) * 3, life: 1.2, max: 1.2, col: 'rgba(140,100,220,.8)' }),
  };
  function burst(ri, x, y) {
    const r = D.RAR[ri], col = hx(r.color);
    const n = [0, 6, 10, 16, 24, 36, 48, 60, 70, 90, 150][ri];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = 12 + Math.random() * (20 + ri * 4);
      emit('p', x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 12, g: 28, life: 1.0 + Math.random() * (0.6 + ri * 0.15), max: 1.6 + ri * 0.15, col: ri === 10 ? css(PA.hsl2rgb(Math.random() * 360, 0.9, 0.62)) : ri === 9 ? (Math.random() < 0.5 ? '#ff3b4e' : '#ffd24a') : css(mixc(col, [255, 255, 255], Math.random() * 0.5)), sz: ri >= 5 && Math.random() < 0.4 ? 2 : 1 });
    }
  }
  function splash(x, y, n) {
    for (let i = 0; i < (n || 10); i++) emit('p', x, y, { vx: (Math.random() - 0.5) * 24, vy: -10 - Math.random() * 18, g: 60, life: 0.5, max: 0.5, col: Math.random() < 0.5 ? '#e8f8ff' : '#a8d8f0' });
  }

  /* ---------- langit & benda langit ---------- */
  function skyPalette(loc) {
    const G = PA.G, d = G.daylight(), h = G.hour();
    const day = loc.sky.map(hx);
    const night = day.map((c, i) => mixc(c, [10, 14, 44], 0.86 - i * 0.04));
    let cols = day.map((c, i) => mixc(night[i], c, d));
    const warm = Math.max(0, 1 - Math.abs(d - 0.5) * 2.4) * (d > 0.02 && d < 0.98 ? 1 : 0);
    if (warm > 0) cols = cols.map((c, i) => mixc(c, i === 0 ? [140, 90, 150] : i === 1 ? [255, 160, 110] : [255, 200, 130], warm * (0.2 + i * 0.12)));
    if (loc.deco === 'void') cols = loc.sky.map(hx);
    if (loc.deco === 'storm') cols = cols.map((c) => mixc(c, [70, 80, 100], 0.25));
    const rain = G.env.wAmt;
    if (rain > 0.02) cols = cols.map((c) => mixc(c, [110, 124, 140], rain * 0.45));
    return { cols, d, h, warm };
  }
  function drawSky(sp) {
    const [a, b, c2] = sp.cols;
    const steps = Math.ceil(L.yw / 3);
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const col = t < 0.55 ? mixc(a, b, t / 0.55) : mixc(b, c2, (t - 0.55) / 0.45);
      R(ctx, 0, i * 3, W, 3, css(col));
    }
  }
  function drawCelestial(sp, loc) {
    const G = PA.G, h = G.hour();
    const night = 1 - sp.d;
    if (night > 0.05 || loc.deco === 'void') {
      const a = loc.deco === 'void' ? 1 : night;
      stars.forEach((s) => { const tw = 0.6 + 0.4 * Math.sin(T * 0.8 + s.p); ctx.globalAlpha = clamp(a * tw, 0, 1) * (s.y < L.yw ? 1 : 0); R(ctx, s.x, s.y, 1, 1, s.b ? '#fff6d0' : '#c8d4ff'); if (s.b && tw > 0.9) { R(ctx, s.x - 1, s.y, 3, 1, 'rgba(255,246,208,.5)'); R(ctx, s.x, s.y - 1, 1, 3, 'rgba(255,246,208,.5)'); } });
      ctx.globalAlpha = 1;
    }
    // matahari (06-18) & bulan (18-06)
    const dayT = ((h - 6 + 24) % 24) / 12;
    if (loc.deco === 'void') { ell(ctx, W * 0.5, L.yw * 0.4, 16, 16, 'rgba(120,70,200,.35)'); ell(ctx, W * 0.5, L.yw * 0.4, 11, 11, 'rgba(200,160,255,.6)'); ell(ctx, W * 0.5, L.yw * 0.4, 7, 7, '#e8d8ff'); return; }
    if (dayT < 1) {
      const x = lerp(-8, W + 8, dayT), y = L.yw - 6 - Math.sin(Math.PI * dayT) * (L.yw * 0.78);
      const warm = sp.warm;
      ctx.globalAlpha = 0.12; ell(ctx, x, y, 17, 17, '#fff2b0'); ctx.globalAlpha = 0.2; ell(ctx, x, y, 12, 12, '#fff2b0'); ctx.globalAlpha = 1;
      ell(ctx, x, y, 7, 7, css(mixc([255, 244, 180], [255, 170, 100], warm))); ell(ctx, x - 1, y - 1, 5, 5, css(mixc([255, 252, 220], [255, 210, 150], warm)));
      L.sunX = x;
    } else {
      const mt = dayT - 1, x = lerp(-8, W + 8, mt), y = L.yw - 6 - Math.sin(Math.PI * mt) * (L.yw * 0.78);
      ctx.globalAlpha = 0.14; ell(ctx, x, y, 14, 14, '#c8d8ff'); ctx.globalAlpha = 1;
      ell(ctx, x, y, 6, 6, '#eef0d8'); ell(ctx, x + 2, y - 1, 5, 5, css(sp.cols[0]));
      R(ctx, x - 3, y + 1, 2, 2, '#d0d2b8'); R(ctx, x - 2, y - 3, 1, 1, '#d0d2b8');
      L.sunX = x;
    }
  }
  function drawClouds(sp, loc) {
    if (loc.deco === 'void') return;
    const n = loc.deco === 'storm' ? 6 : loc.deco === 'sky' ? 5 : 4;
    const k = sp.d > 0.6 ? 'day' : sp.d < 0.25 ? 'night' : 'dusk';
    for (let i = 0; i < n; i++) {
      const sp2 = 2 + i * 1.3, x = ((T * sp2 + i * 97) % (W + 60)) - 40, y = 6 + ((i * 23) % Math.max(10, L.yw - 40));
      ctx.globalAlpha = loc.deco === 'storm' ? 0.95 : 0.85;
      ctx.drawImage(cloudsC[loc.deco === 'storm' && k === 'day' ? 'night' : k], Math.round(x), y);
    }
    ctx.globalAlpha = 1;
  }
  function tintLayer(sp, loc) {
    const key = [Math.round(sp.d * 24), Math.round(sp.warm * 12), decorKey, Math.round(PA.G.env.wAmt * 6)].join();
    if (key === tintKey && tinted) return tinted;
    tintKey = key;
    if (!tinted || tinted.width !== W || tinted.height !== H) { tinted = document.createElement('canvas'); tinted.width = W; tinted.height = H; }
    const x = tinted.getContext('2d');
    x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.drawImage(decor, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    const night = 1 - sp.d;
    if (loc.deco !== 'void') { x.fillStyle = `rgba(16,22,64,${(night * 0.52).toFixed(3)})`; x.fillRect(0, 0, W, H); }
    if (sp.warm > 0) { x.fillStyle = `rgba(255,140,70,${(sp.warm * 0.16).toFixed(3)})`; x.fillRect(0, 0, W, H); }
    if (PA.G.env.wAmt > 0.05) { x.fillStyle = `rgba(90,104,124,${(PA.G.env.wAmt * 0.25).toFixed(3)})`; x.fillRect(0, 0, W, H); }
    x.globalCompositeOperation = 'source-over';
    return tinted;
  }

  /* ---------- air ---------- */
  function drawWater(sp, loc) {
    const yw = L.yw;
    const w0 = loc.water.map(hx);
    const dark = loc.deco === 'void' ? 0 : (1 - sp.d) * 0.55;
    const wc = w0.map((c) => mixc(c, [8, 14, 40], dark));
    const rain = PA.G.env.wAmt;
    const bandH = 3, n = Math.ceil((H - yw) / bandH);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      let col = t < 0.4 ? mixc(wc[0], wc[1], t / 0.4) : mixc(wc[1], wc[2], (t - 0.4) / 0.6);
      if (rain > 0.02) col = mixc(col, [90, 106, 120], rain * 0.2);
      R(ctx, 0, yw + i * bandH, W, bandH, css(col));
    }
    L.waterCols = wc;
  }
  function drawSurface(sp, loc) {
    const yw = L.yw, wc = L.waterCols;
    const hi = mixc(wc[0], [255, 255, 255], 0.35 * (0.4 + sp.d * 0.6));
    for (let x = 0; x < W; x++) {
      const dy = Math.round(Math.sin(x * 0.22 + T * 1.6) * 0.8 + Math.sin(x * 0.07 - T * 0.9) * 0.6);
      R(ctx, x, yw + dy, 1, 1, css(hi));
    }
    // garis gelombang bawah permukaan
    ctx.globalAlpha = 0.18;
    for (let k = 0; k < 4; k++) {
      const y = yw + 4 + k * 5;
      for (let x = ((k * 13 + T * (6 + k * 2)) | 0) % 14 - 14; x < W; x += 14) R(ctx, x, y, 6 + k, 1, '#ffffff');
    }
    ctx.globalAlpha = 1;
    // kilau matahari/bulan
    if (L.sunX != null && (sp.d > 0.15 || loc.deco === 'void')) {
      for (let i = 0; i < 14; i++) {
        const y = yw + 2 + i * 2, w = 2 + ((i * 5 + T * 6) | 0) % 5;
        if (((i * 7 + (T * 3 | 0)) % 3) === 0) continue;
        ctx.globalAlpha = 0.5 * (1 - i / 16) * (0.4 + sp.d * 0.6);
        R(ctx, L.sunX + Math.sin(T * 2 + i) * (2 + i * 0.4) - w / 2, y, w, 1, '#fff6d0');
      }
      ctx.globalAlpha = 1;
    }
    if (loc.deco === 'ice') {
      for (let i = 0; i < 5; i++) { const x = ((i * 83 + T * 2) % (W + 40)) - 20, y = yw + 1 + (i % 2); ell(ctx, x, y, 12, 2, '#e8f4fc'); ell(ctx, x, y - 1, 9, 1, '#ffffff'); }
    }
    if (loc.deco === 'volcano') { ctx.globalAlpha = 0.25 + 0.1 * Math.sin(T * 1.3); R(ctx, 0, yw + 1, W, 4, '#ff7a2a'); ctx.globalAlpha = 1; }
  }
  function drawRays(sp) {
    if (sp.d < 0.2 && PA.G.locOf().deco !== 'void') return;
    ctx.globalAlpha = 0.05 * (0.5 + sp.d * 0.5);
    for (let i = 0; i < 4; i++) {
      const x0 = ((i * 91 + T * 3) % (W + 60)) - 30, w = 10 + i * 4;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(x0, L.yw); ctx.lineTo(x0 + w, L.yw); ctx.lineTo(x0 + w - 36, H); ctx.lineTo(x0 - 36, H); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- ikan ambien ---------- */
  function drawAmbient(dt, sp) {
    amb.forEach((a) => {
      a.x += a.dir * a.sp * dt;
      const y = a.y0 + Math.sin(T * (a.fl ? 0.8 : 1.4) + a.ph) * (a.fl ? 5 : 2.5);
      if ((a.dir > 0 && a.x > W + 8) || (a.dir < 0 && a.x < -a.spr.w - 8)) { spawnAmbient(a, false); return; }
      const fr = a.spr.frames[((T * (a.sp > 12 ? 8 : 5) + a.ph) | 0) % 4];
      ctx.globalAlpha = a.depthA * (0.55 + sp.d * 0.35);
      if (a.dir > 0) ctx.drawImage(fr, Math.round(a.x), Math.round(y));
      else { ctx.save(); ctx.translate(Math.round(a.x) + fr.width, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(fr, 0, 0); ctx.restore(); }
      ctx.globalAlpha = 1;
      if (a.mut && Math.random() < dt * 2.5) { const m = D.MI[a.mut]; if (FX[m.fx]) FX[m.fx](a.x + a.spr.w / 2, y + a.spr.h / 2); }
    });
  }

  /* ---------- gambar utama ---------- */
  function drawUnderwaterDeco(sp, loc) {
    ctx.globalAlpha = 1;
    ctx.drawImage(floorC, 0, 0);
    if (loc.deco === 'volcano') { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(T * 2); R(ctx, 0, H - 5, W, 2, '#ff7a2a'); ctx.globalAlpha = 1; }
    if (loc.deco === 'storm' || loc.deco === 'void') { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(T * 1.5); for (let i = 0; i < 6; i++) R(ctx, (i * 53 + 11) % W, H - 6 - (i * 7) % 14, 1, 1, loc.deco === 'void' ? '#d8b8ff' : '#9af0ff'); ctx.globalAlpha = 1; }
  }
  function depthOverlay(sp) {
    const g = ctx.createLinearGradient(0, L.yw, 0, H);
    const dk = 0.28 + (1 - sp.d) * 0.25;
    g.addColorStop(0, 'rgba(6,16,36,0)'); g.addColorStop(1, `rgba(6,16,36,${dk})`);
    ctx.fillStyle = g; ctx.fillRect(0, L.yw, W, H - L.yw);
  }

  /* posisi pancing */
  function bobPos(spr) {
    const fs = PA.G.fs, sw = spr ? spr.w : 20, sh = spr ? spr.h : 12;
    const t = clamp(((fs.distF || 0.6) - 0.3) / 0.7, 0, 1);
    const lo = L.dockX + 36, hi = Math.max(lo, W - 58 - sw);
    const bx = Math.round(lo + t * Math.max(14, Math.min(W - L.dockX - 36 - 46, hi - lo)));
    const minY = L.yw + 10 + Math.round(sh / 2), maxY = Math.max(minY, L.floorY - 6 - Math.round(sh / 2));
    const hy = Math.round(minY + clamp(((fs.depthF || 0.6) - 0.25) / 0.75, 0, 1) * (maxY - minY));
    return { bx, hy };
  }
  function charPose() {
    const st = PA.G.fs.st;
    return st === 'charge' ? 'cast' : st === 'reel' || st === 'bite' ? 'reel' : 'idle';
  }

  function drawFishing(dt, sp) {
    const G = PA.G, fs = G.fs, rod = G.rodOf();
    const pose = charPose();
    const ch = PA.angler(pose);
    const bob = pose === 'idle' ? Math.round(Math.sin(T * 1.8) * 0.5 + 0.5) : 0;
    const ox = L.charX, oy = L.deckY - 33 + bob;
    // tint karakter ringan
    ctx.drawImage(ch.canvas, ox, oy);
    const hand = [ox + ch.hand[0], oy + ch.hand[1]];
    const hs = fs.item ? PA.fishSprite(D.FI[fs.item.id], fs.item.mut || null) : null;
    const { bx, hy } = bobPos(hs);
    let ang = -0.82, bend = 0.15, st = fs.st;
    const t = fs.t;
    if (st === 'charge') { ang = -0.9 - fs.power * 1.3; bend = -0.1; }
    else if (st === 'cast') { const p = clamp(t / 0.3, 0, 1); ang = lerp(-2.2, -0.55, p * p); bend = lerp(-0.3, 0.2, p); }
    else if (st === 'wait') { ang = -0.72; bend = 0.3 + Math.sin(T * 1.1) * 0.03; }
    else if (st === 'bite') { ang = -0.72; bend = 0.45 + Math.sin(T * 40) * 0.1; }
    else if (st === 'reel') { const r = fs.reel; ang = -0.95 + Math.sin(T * 24) * 0.02 * (r ? r.shake : 0); bend = 0.5 + (r ? (1 - r.prog) * 0.25 : 0) + Math.sin(T * 30) * 0.05 * (r ? r.shake : 0); }
    else if (st === 'result') { ang = -0.85; bend = 0.1; }
    const tip = PA.drawRod(ctx, rod, hand[0] + 1, hand[1], ang, bend, T, 34 + (rod.p >= 8 ? 2 : 0));
    // efek joran
    if (rod.fx !== 'none' && Math.random() < dt * 14 && FX[rod.fx]) FX[rod.fx](tip.x, tip.y);

    // tali + pelampung
    let bobX = tip.x, bobY = tip.y, hookX = null, hookY = null;
    const yw = L.yw;
    let lineA = 0.85;
    if (st === 'cast') {
      const p = clamp((t - 0.12) / 0.63, 0, 1);
      bobX = lerp(tip.x, bx, p); bobY = lerp(tip.y, yw, p * p * 0.35 + p * 0.65) - Math.sin(Math.PI * p) * (26 + 10 * (fs.power || 0));
      if (p < 1 && t > 0.12) FX.foam(bobX, bobY);
      line(tip.x, tip.y, bobX, bobY, 5, '#e6eef0', 0.85);
    } else if (st === 'wait' || st === 'bite' || st === 'reel') {
      let bdip = 0;
      if (st === 'wait') bdip = Math.sin(T * 2.2) * 0.8;
      let hyy = hy;
      let bxx = bx;
      if (st === 'bite') { bdip = 3 + Math.sin(T * 30) * 1.2; }
      if (st === 'reel' && fs.reel) {
        bxx = bx - (bx - L.dockX - 20) * Math.pow(fs.reel.prog, 2.2) * 0.45;
        hyy = lerp(hy, yw + 12, Math.pow(fs.reel.prog, 1.6) * 0.85);
        bdip = 2;
      }
      bobX = bxx; bobY = yw + bdip - 1; hookX = bxx; hookY = hyy;
      line(tip.x, tip.y, bobX, bobY, st === 'wait' ? 3 : 1, '#e6eef0', 0.85);
      // tali bawah air
      ctx.globalAlpha = 0.5; R(ctx, bobX, yw + 1, 1, hookY - yw, '#e8f0f4'); ctx.globalAlpha = 1;
      // pelampung
      R(ctx, bobX - 2, bobY - 2 + 0, 5, 3, '#f4f0e8'); R(ctx, bobX - 2, bobY - 2, 5, 2, '#e04a4a'); R(ctx, bobX - 1, bobY - 3, 3, 1, '#e04a4a'); R(ctx, bobX, bobY - 5, 1, 2, '#e8e8e8');
      // kail + umpan
      R(ctx, hookX - 1, hookY, 3, 1, '#c8d0d8'); R(ctx, hookX + 1, hookY - 1, 1, 1, '#c8d0d8'); R(ctx, hookX - 1, hookY + 1, 1, 1, '#c8d0d8');
      if (fs.usedBait) { const bc = PA.baitCanvas(fs.usedBait); ctx.drawImage(bc, hookX - 5, hookY + 1, Math.round(bc.width * 0.6), Math.round(bc.height * 0.6)); }
      if (st === 'wait' && G.state.set.reduceFx === false && Math.random() < dt * 1.2) FX.bubble(hookX, hookY);
      // ikan mendekat
      if (fs.item) {
        const f = D.FI[fs.item.id];
        const spr = PA.fishSprite(f, fs.item.mut || null);
        const appr = fs.biteIn - t;
        if (st === 'wait' && appr < 2.4) {
          const p = 1 - clamp(appr / 2.4, 0, 1), e = 1 - Math.pow(1 - p, 2);
          const sx = lerp(W + spr.w * 0.5, hookX + 2, e), sy = hookY - spr.h / 2 + Math.sin(T * 5) * 1.5 * (1 - e);
          drawHooked(spr, sx, sy, f, 0.6 * (0.4 + e * 0.6), true);
        } else if (st === 'bite') {
          drawHooked(spr, hookX + 2 + Math.sin(T * 26) * 1.2, hookY - spr.h / 2 + Math.sin(T * 30) * 1.2, f, 1, false);
        } else if (st === 'reel') {
          const r = fs.reel;
          drawHooked(spr, hookX + 2 + Math.sin(T * 18) * 2.2 * r.shake, hookY - spr.h / 2 + Math.sin(T * 22) * 2.4 * r.shake, f, 1, false);
          if (Math.random() < dt * 8) splash(hookX, yw, 2);
        }
      }
      if (fs.item && D.FI[fs.item.id].ri >= 9 && (st === 'bite' || st === 'reel')) { FX.star(hookX + 8, hookY); if (Math.random() < 0.5) FX.star(hookX + 8, hookY); }
      if (st === 'bite') {
        // tanda seru
        const by = yw - 18 - Math.round(Math.abs(Math.sin(T * 12)) * 2);
        R(ctx, bobX - 3, by - 1, 7, 12, '#2a2418'); R(ctx, bobX - 2, by, 5, 10, '#ffe27a'); R(ctx, bobX - 1, by + 1, 3, 5, '#d83a2a'); R(ctx, bobX - 1, by + 7, 3, 2, '#d83a2a');
      }
      if (st === 'wait') { for (let i = 0; i < 2; i++) { const rr = ((T * 0.7 + i * 0.5) % 1); ctx.globalAlpha = (1 - rr) * 0.4; R(ctx, bobX - 3 - rr * 8, yw + 1, 7 + rr * 16, 1, '#ffffff'); } ctx.globalAlpha = 1; }
    } else { // idle / charge: tali menggantung
      line(tip.x, tip.y, tip.x + 2, tip.y + 12, 2, '#e6eef0', 0.8);
    }
    L.hook = hookX != null ? { x: hookX, y: hookY } : null;
    L.bob = { x: bobX, y: bobY };
    L.tip = tip;
    L.hand = hand;
  }
  function drawHooked(spr, x, y, f, alpha, silh) {
    const fr = spr.frames[((T * 8) | 0) % 4];
    x = Math.round(x); y = Math.round(clamp(y, L.yw + 2, H - 3 - spr.h));
    ctx.save(); ctx.translate(x + fr.width, y); ctx.scale(-1, 1);
    if (silh) {
      if (f.ri >= 3) { const col = hx(D.RAR[f.ri].color); ctx.globalAlpha = 0.1 + 0.05 * Math.sin(T * 5); ell(ctx, fr.width / 2, fr.height / 2, fr.width * 0.75, fr.height * 0.9, css(col)); }
      ctx.globalAlpha = alpha;
      ctx.drawImage(silhouette(spr, ((T * 8) | 0) % 4), 0, 0);
    } else { ctx.globalAlpha = alpha; ctx.drawImage(fr, 0, 0); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function line(x0, y0, x1, y1, sag, col, a) {
    ctx.globalAlpha = a; ctx.fillStyle = col;
    const n = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) { const t = i / n; const x = lerp(x0, x1, t), y = lerp(y0, y1, t) + Math.sin(Math.PI * t) * sag; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    ctx.globalAlpha = 1;
  }

  /* hasil tangkapan melompat */
  function drawCatchAnim(dt) {
    if (!catchAnim) return;
    const a = catchAnim; a.t += dt;
    const p = clamp(a.t / a.dur, 0, 1);
    const x = lerp(a.x0, a.x1, p), y = lerp(a.y0, a.y1, p) - Math.sin(Math.PI * p) * 42;
    const fr = a.spr.frames[((T * 12) | 0) % 4];
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(p * 5.0 * (a.dir)); ctx.drawImage(fr, -fr.width / 2, -fr.height / 2); ctx.restore();
    if (Math.random() < dt * 40) emit('p', x, y, { vy: 6, g: 20, life: 0.4, max: 0.4, col: '#e8f8ff' });
    if (p >= 1) catchAnim = null;
  }

  /* ---------- UI reel di kanvas ---------- */
  function drawReel() {
    const fs = PA.G.fs;
    if (fs.st !== 'reel' || !fs.reel || fs.auto) return;
    const r = fs.reel, f = D.FI[fs.item.id];
    const bh = Math.min(Math.round(H * 0.62), 130), bw = 13;
    const bx = W - 34 - (L.land ? 0 : 0), by = Math.round(L.yw - 8 + (H - L.yw - bh) * 0.25 + (L.land ? 0 : 0));
    const top = Math.max(8, Math.round((H - bh) / 2) - 6);
    // bingkai
    R(ctx, bx - 3, top - 3, bw + 6, bh + 6, 'rgba(10,20,34,.78)'); R(ctx, bx - 2, top - 2, bw + 4, bh + 4, '#2a3c52'); R(ctx, bx - 1, top - 1, bw + 2, bh + 2, '#0e1a2a');
    // jalur
    for (let i = 0; i < bh; i += 6) R(ctx, bx, top + i, bw, 3, 'rgba(60,90,120,.35)');
    // zona
    const zh = Math.round(r.zoneH * bh), zy = top + Math.round((1 - r.z) * bh - zh / 2);
    const inside = r.inside;
    R(ctx, bx, zy, bw, zh, inside ? '#5ed08a' : '#3a9a64');
    R(ctx, bx, zy, bw, 2, inside ? '#b8f4c8' : '#78c898'); R(ctx, bx, zy + zh - 2, bw, 2, '#2a7a4c');
    R(ctx, bx + 1, zy + 2, 2, zh - 4, 'rgba(255,255,255,.25)');
    // ikan
    const fy = top + Math.round((1 - r.f) * bh);
    const ic = fishIc[f.ri] || (fishIc[f.ri] = PA.fishIconCanvas(D.RAR[f.ri].color));
    ctx.drawImage(ic, bx + 1 - 0, fy - 4);
    // progres
    const px = bx + bw + 6, pw = 6;
    R(ctx, px - 2, top - 3, pw + 4, bh + 6, 'rgba(10,20,34,.78)'); R(ctx, px - 1, top - 2, pw + 2, bh + 4, '#2a3c52'); R(ctx, px, top - 1, pw, bh + 2, '#0e1a2a');
    const ph = Math.round(clamp(r.prog, 0, 1) * bh);
    const pc = r.prog > 0.66 ? '#f2c24a' : r.prog > 0.33 ? '#8ad06a' : '#e0644a';
    R(ctx, px, top + bh - ph, pw, ph, pc); R(ctx, px, top + bh - ph, 2, ph, 'rgba(255,255,255,.3)');
  }

  /* ---------- hujan ---------- */
  function drawRain(dt) {
    const a = PA.G.env.wAmt;
    if (a < 0.03) return;
    if (!rainDrops.length) for (let i = 0; i < 90; i++) rainDrops.push({ x: Math.random() * W, y: Math.random() * H, v: 120 + Math.random() * 80 });
    ctx.fillStyle = 'rgba(200,220,240,.55)';
    const n = Math.floor(rainDrops.length * a);
    for (let i = 0; i < n; i++) {
      const d = rainDrops[i];
      d.y += d.v * dt; d.x -= d.v * 0.15 * dt;
      if (d.y > (d.y < L.yw + 2 ? L.yw : H) && d.y > L.yw) { if (Math.random() < 0.3) emit('p', d.x, L.yw, { vy: -8, g: 40, life: 0.25, max: 0.25, col: '#e8f4ff' }); d.y = Math.random() * -20; d.x = Math.random() * (W + 30); }
      if (d.y < L.yw + 1) ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 3);
      if (d.y > H) { d.y = -5; d.x = Math.random() * (W + 30); }
    }
  }
  function drawParticles(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = clamp(p.life / Math.min(p.max, 0.6), 0, 1);
      ctx.globalAlpha = p.type === 'bubble' ? 0.8 * a : a;
      if (p.type === 'bubble') { if (p.y < L.yw) { parts.splice(i, 1); continue; } R(ctx, p.x, p.y, 2, 2, 'rgba(210,240,255,.55)'); R(ctx, p.x, p.y, 1, 1, '#ffffff'); }
      else R(ctx, p.x, p.y, p.sz, p.sz, p.col);
    }
    ctx.globalAlpha = 1;
  }
  function drawLamp(sp) {
    const nl = 1 - sp.d; if (nl < 0.1) return;
    const lx = L.dockX - 5, ly = L.deckY - 12;
    for (let i = 3; i >= 1; i--) { ctx.globalAlpha = 0.07 * nl * (4 - i); ell(ctx, lx, ly, 9 + i * 7, 7 + i * 6, '#ffd890'); }
    ctx.globalAlpha = 1;
  }
  function drawBirds(sp, loc) {
    if (sp.d < 0.4 || ['void', 'volcano', 'storm'].includes(loc.deco) || PA.G.env.wAmt > 0.3) return;
    for (let i = 0; i < 2; i++) {
      const x = ((T * (9 + i * 3) + i * 140) % (W + 40)) - 20, y = 14 + i * 12 + Math.sin(T * 1.2 + i) * 3;
      const fl = ((T * 5 + i) | 0) % 2;
      R(ctx, x, y + (fl ? 0 : 1), 2, 1, '#3a3a48'); R(ctx, x + 2, y + (fl ? 1 : 0), 1, 1, '#3a3a48'); R(ctx, x + 3, y + (fl ? 0 : 1), 2, 1, '#3a3a48');
    }
  }
  function drawAurora(sp, loc) {
    if (!(loc.deco === 'ice' || loc.deco === 'sky') || sp.d > 0.55) return;
    const a = (0.55 - sp.d) * 0.7;
    for (let k = 0; k < 3; k++) for (let x = 0; x < W; x += 2) {
      const y = 10 + k * 7 + Math.sin(x * 0.04 + T * 0.4 + k) * 6;
      ctx.globalAlpha = a * (0.35 + 0.2 * Math.sin(x * 0.1 + T + k));
      R(ctx, x, y, 2, 14 - k * 2, k === 1 ? '#a070ff' : '#58f0b8');
    }
    ctx.globalAlpha = 1;
  }
  function drawVolcanoFx(dt, loc) {
    if (loc.deco !== 'volcano') return;
    if (Math.random() < dt * 9) emit('p', W * 0.72 + (Math.random() - 0.5) * 12, L.yw - 52, { vx: (Math.random() - 0.3) * 8, vy: -10 - Math.random() * 8, life: 3, max: 3, col: 'rgba(90,70,70,.5)', sz: 3 });
    if (Math.random() < dt * 6) emit('p', W * 0.72 + (Math.random() - 0.5) * 10, L.yw - 50, { vx: (Math.random() - 0.5) * 18, vy: -22 - Math.random() * 10, g: 40, life: 1.2, max: 1.2, col: '#ff8a2a' });
  }


  /* ---------- pemain lain (multiplayer): perahu kecil di danau yang sama ---------- */
  const gTags = new Map(), rodCol = {};
  const HATS = ['#d85a4a', '#4a8ad8', '#58b868', '#e0a838', '#a870d8', '#e0e0d8', '#3a3a48'];
  const hashS = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function rodShaft(id) { if (!rodCol[id]) { const r = D.ROI && D.ROI[id]; rodCol[id] = (r && r.skin && r.skin.shaft) || '#c8a860'; } return rodCol[id]; }
  function ghostSlots() {
    const lo = L.dockX + 74, hi = W - 34;
    return { lo, hi, max: clamp(Math.floor((hi - lo) / 34) + 1, 1, 7) };
  }
  function drawGhosts(dt) {
    const layer = document.getElementById('gtags'), MP = PA.MP;
    const sl = ghostSlots();
    const list = MP && layer ? MP.ghosts(sl.max) : [];
    gTags.forEach((t, uid) => { if (!list.some((g) => g.uid === uid)) { t.el.remove(); gTags.delete(uid); } });
    if (!list.length) return;
    const rect = cv.getBoundingClientRect(), k = rect.width / W;
    list.forEach((g) => {
      const seed = hashS(g.uid), slotF = sl.max === 1 ? 0.5 : g.slot / (sl.max - 1);
      const gx = Math.round(lerp(sl.lo, sl.hi, slotF));
      const wy = L.yw + 2 + (g.slot % 2) * 6;                 // garis air perahu ini
      const bob = Math.sin(T * 1.3 + (seed % 97)) * 0.8;
      const gy = Math.round(wy - 1 + bob);
      let t = gTags.get(g.uid);
      if (!t) { const el = document.createElement('div'); el.className = 'gtag'; const nm = document.createElement('span'); el.appendChild(nm); layer.appendChild(el); t = { el, nm, bub: null, lastN: '', x: 0, y: 0 }; gTags.set(g.uid, t); }
      t.x = gx; t.y = gy; t.wy = wy;
      // lambung + kayu
      R(ctx, gx - 11, gy - 3, 2, 2, '#8a6038'); R(ctx, gx + 10, gy - 3, 2, 2, '#8a6038');
      R(ctx, gx - 10, gy - 2, 21, 3, '#6b4a2e'); R(ctx, gx - 9, gy + 1, 19, 1, '#3e2a1a'); R(ctx, gx - 10, gy - 3, 21, 1, '#b08850'); R(ctx, gx - 2, gy - 2, 1, 3, '#4a3220');
      // pemancing
      const hat = HATS[seed % HATS.length], body = ['#4a7ab0', '#58a878', '#c0603a', '#8a68b8', '#d0a040'][(seed >> 3) % 5];
      R(ctx, gx - 5, gy - 8, 5, 5, body); R(ctx, gx - 4, gy - 12, 4, 4, '#e8b48a'); R(ctx, gx - 5, gy - 13, 6, 2, hat); R(ctx, gx - 4, gy - 11, 1, 1, '#2a1a10');
      R(ctx, gx, gy - 7, 3, 1, '#e8b48a');
      // joran + tali + pelampung
      const st = g.st, shaft = rodShaft(g.rod), hx0 = gx + 3, hy0 = gy - 7;
      let bend = st === 'reel' ? 3 + Math.sin(T * 20 + seed) : st === 'bite' ? 2 + Math.sin(T * 30) : 0;
      const tipX = hx0 + 13, tipY = hy0 - 9 + bend;
      const n = 14; for (let i = 0; i <= n; i++) { const p = i / n; R(ctx, hx0 + (tipX - hx0) * p, hy0 + (tipY - hy0) * p + Math.sin(p * Math.PI) * -0.8 * (bend ? 1 : 0), 1, 1, shaft); }
      if (st !== 'idle') {
        const dist = 14 + (seed % 9) + (st === 'reel' ? -6 : 0);
        const bxx = tipX + dist, byy = wy + (st === 'bite' ? 2 + Math.sin(T * 30) : st === 'wait' ? Math.sin(T * 2 + seed) * 0.6 : 1);
        line(tipX, tipY, bxx, byy, st === 'wait' ? 3 : 1, '#e6eef0', 0.8);
        R(ctx, bxx - 1, byy - 2, 3, 2, '#e04a4a'); R(ctx, bxx - 1, byy, 3, 1, '#f4f0e8');
        if (st === 'wait') { const rr = (T * 0.6 + (seed % 5) * 0.2) % 1; ctx.globalAlpha = (1 - rr) * 0.35; R(ctx, bxx - 2 - rr * 6, wy + 1, 5 + rr * 12, 1, '#ffffff'); ctx.globalAlpha = 1; }
        if (st === 'bite') { const by2 = wy - 18 - Math.round(Math.abs(Math.sin(T * 12)) * 2); R(ctx, bxx - 1, by2, 3, 8, '#2a2418'); R(ctx, bxx, by2 + 1, 1, 4, '#ffe27a'); R(ctx, bxx, by2 + 6, 1, 1, '#d83a2a'); }
        if (st === 'reel' && Math.random() < dt * 5) splash(bxx, wy, 1);
        t.bx = bxx;
      } else { line(tipX, tipY, tipX + 1, tipY + 9, 2, '#e6eef0', 0.6); t.bx = tipX + 14; }
      // label DOM (tajam, di atas kanvas)
      const label = g.n + '  Lv' + g.lv;
      if (t.lastN !== label) { t.nm.textContent = label; t.lastN = label; }
      t.el.style.transform = `translate(${Math.round(rect.left + gx * k)}px, ${Math.round(rect.top + (gy - 17) * k)}px) translate(-50%, -100%)`;
      const sy = g.say;
      if (sy && !t.bub) { t.bub = document.createElement('div'); t.bub.className = 'gbub'; t.bub.textContent = sy; t.el.appendChild(t.bub); t.sayT = sy; }
      else if (t.bub && (!sy || t.sayT !== sy)) { t.bub.remove(); t.bub = null; if (sy) { t.bub = document.createElement('div'); t.bub.className = 'gbub'; t.bub.textContent = sy; t.el.appendChild(t.bub); t.sayT = sy; } }
    });
  }
  function ghostPop(uid, text, color, ri) {
    const t = gTags.get(uid), layer = document.getElementById('gtags'); if (!t || !layer) return;
    const rect = cv.getBoundingClientRect(), k = rect.width / W;
    const el = document.createElement('div'); el.className = 'gpop' + (ri >= 10 ? ' prism' : ''); el.textContent = text; if (ri < 10) el.style.color = color;
    el.style.left = Math.round(rect.left + (t.bx || t.x) * k) + 'px'; el.style.top = Math.round(rect.top + (t.wy - 8) * k) + 'px';
    layer.appendChild(el); setTimeout(() => el.remove(), 2400);
    burst(ri, t.bx || t.x, t.wy - 4);
  }
  function clearGhosts() { gTags.forEach((t) => t.el.remove()); gTags.clear(); }

  /* ---------- API ---------- */
  let lastLoc = '';
  function setupLoc() {
    const loc = PA.G.locOf();
    buildDecor(loc); resetAmbient(); lastLoc = loc.id + W + H;
    PA.Audio.setLoc(D.LOCS.indexOf(loc));
  }
  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const land = vw >= vh;
    const user = PA.G.state.set.scale || 0;
    SC = user ? user : land ? Math.max(2, Math.round(vh / 190)) : Math.max(2, Math.round(vw / 210));
    SC = Math.max(1, Math.min(SC, 8));
    W = Math.ceil(vw / SC); H = Math.ceil(vh / SC);
    cv.width = W; cv.height = H;
    cv.style.width = W * SC + 'px'; cv.style.height = H * SC + 'px';
    ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    computeLayout();
    stars = []; const rs = PA.rng('stars'); for (let i = 0; i < 70; i++) stars.push({ x: (rs() * W) | 0, y: (rs() * L.yw * 0.9) | 0, p: rs() * 6, b: rs() < 0.2 });
    decorKey = ''; setupLoc();
  }
  function init(canvas) {
    cv = canvas; buildClouds();
    resize();
    window.addEventListener('resize', () => { resize(); });
  }
  function frame(dt) {
    T += dt;
    const loc = PA.G.locOf();
    if (lastLoc !== loc.id + W + H) setupLoc();
    const sp = skyPalette(loc);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawSky(sp); drawCelestial(sp, loc); drawAurora(sp, loc); drawClouds(sp, loc); drawBirds(sp, loc);
    ctx.drawImage(tintLayer(sp, loc), 0, 0);
    drawVolcanoFx(dt, loc);
    drawWater(sp, loc);
    drawUnderwaterDeco(sp, loc);
    drawAmbient(dt, sp);
    depthOverlay(sp); drawRays(sp);
    drawSurface(sp, loc);
    // dermaga bagian atas air digambar ulang di atas air (agar tiang terlihat di dalam air)
    ctx.drawImage(tintLayer(sp, loc), 0, 0, L.dockX + 2, H, 0, 0, L.dockX + 2, H);
    drawLamp(sp);
    drawGhosts(dt);
    drawFishing(dt, sp);
    drawCatchAnim(dt);
    drawParticles(dt);
    drawRain(dt);
    drawReel();
    // ambien partikel mutasi pada ikan di kail
  }

  PA.G.on('splash', () => { if (L.bob) splash(L.bob.x, L.yw, 12); PA.Audio.play('splash'); });
  PA.G.on('bite', () => { if (L.bob) splash(L.bob.x, L.yw, 6); });

  return {
    init, frame, emit, FX, burst, splash, ghostPop, clearGhosts,
    get L() { return L; }, get W() { return W; }, get H() { return H; }, get SC() { return SC; }, resize,
    startCatch(item) {
      const f = D.FI[item.id], spr = PA.fishSprite(f, item.mut || null);
      const h = L.hook || { x: L.dockX + 60, y: L.yw + 30 };
      catchAnim = { spr, t: 0, dur: 0.62, x0: h.x, y0: L.yw, x1: L.charX + 14, y1: L.deckY - 48, dir: 1 };
      splash(h.x, L.yw, 14);
    },
    catchPoint() { return { x: L.charX + 14, y: L.deckY - 48 }; },
    reset() { setupLoc(); },
  };
})();
