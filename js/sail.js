'use strict';
/* ============================================================
   RADELWISH MANIA — KAPAL (v4.8)
   Beli kapal, menu Pelabuhan, animasi naik kapal & berlayar ke pulau rahasia di tengah laut.
   Dunia/dermaga/pulau ada di world.js, data di data.js; file ini = logika + layar animasi + menu.
   ============================================================ */
PA.Sail = (function () {
  const G = PA.G, D = PA.D, Wd = PA.World, Pl = PA.Play;
  const S = () => G.state;
  const fmtFull = (n) => (PA.fmtFull || PA.fmt)(n);
  const play = (n) => { try { PA.Audio.play(n); } catch (e) { /* abaikan */ } };
  const toast = (m, k) => { try { PA.UI.toast(m, k); } catch (e) { /* abaikan */ } };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const rng = (seed) => { let s = (seed | 0) || 1; return () => ((s = (s * 1664525 + 1013904223) | 0) >>> 0) / 4294967296; };
  const mapName = (id) => { try { return Wd.mapInfo(id).name; } catch (e) { return String(id); } };
  const mapTerr = (id) => { try { return Wd.mapInfo(id).terr || 'GRASS'; } catch (e) { return 'GRASS'; } };
  const seaZone = (id) => { try { return Wd.mapInfo(id).sea || 'laut'; } catch (e) { return 'laut'; } };

  /* ============================================================
     KEPEMILIKAN, PEMBELIAN, SYARAT
     ============================================================ */
  const owned = (id) => !!(S().boats && S().boats.includes(id));
  function current() { const s = S(); return s.boat && owned(s.boat) && D.BOI[s.boat] ? D.BOI[s.boat] : null; }
  const mooredId = () => { const b = current(); return b ? b.id : 'rakit'; };

  function buyBoat(id) {
    const s = S(), b = D.BOI[id]; if (!b) return 'none';
    if (!Array.isArray(s.boats)) s.boats = [];
    if (s.boats.includes(id)) return 'own';
    if (s.lvl < b.lvl) return 'lvl';
    if (s.coins < b.price) return 'coin';
    s.coins -= b.price; s.boats.push(id);
    const cur = current(); if (!cur || b.tier >= cur.tier) s.boat = id; /* kapal lebih lemah tidak menggantikan yang terbaik */
    try { G.checkAch(); } catch (e) { /* abaikan */ }
    G.save(); return 'ok';
  }
  function equipBoat(id) { const s = S(); if (!owned(id)) return false; s.boat = id; G.save(); return true; }

  /* syarat berlayar: level → punya kapal → tier kapal → koin tiket */
  function check(it) {
    const s = S(), bt = current(), secs = D.sailSecs(it, bt || D.BOI.rakit);
    if (s.lvl < it.lvl) return { ok: false, code: 'lvl', msg: 'Butuh Lv ' + it.lvl, secs };
    if (!bt) return { ok: false, code: 'boat', msg: 'Beli kapal dulu', secs };
    if (bt.tier < it.tier) return { ok: false, code: 'tier', msg: 'Butuh kapal Tier ' + it.tier + '+', secs };
    if (s.coins < it.fee) return { ok: false, code: 'coin', msg: 'Koin kurang', secs };
    return { ok: true, code: 'ok', msg: '', secs };
  }

  const urlCache = {};
  function boatURL(id) {
    if (urlCache[id]) return urlCache[id];
    let u = '';
    try { const a = PA.WorldArt.get('boat_' + id); if (a && a.c) u = a.c.toDataURL('image/png'); } catch (e) { /* abaikan */ }
    return (urlCache[id] = u);
  }

  /* ============================================================
     PELABUHAN: posisi & pindah ke dermaga
     ============================================================ */
  const harborSpot = () => { const hb = Wd.harbor; return hb ? (hb.stand || hb) : null; };
  function atHarbor() {
    const st = harborSpot(), P = Pl.P;
    return !!st && Pl.mode === 'world' && Math.hypot(P.x - st.x, P.y - st.y) <= 110;
  }
  /* pindah gratis ke dermaga Pelabuhan sebuah pulau (lalu, opsional, jalankan `then` setelah layar terang) */
  function toHarbor(mid, then) {
    if (V || Pl.sail || Pl.fade || G.fs.st !== 'idle') return false;
    const tgt = mid || Wd.cur;
    Pl.startFade(() => {
      try {
        if (Pl.mode === 'aq' && PA.Aqua) PA.Aqua.setVisit(null);
        if (Wd.cur !== tgt) Pl.setMap(tgt);
        const hb = Wd.harbor, st = harborSpot();
        if (st) Pl.placeAt(st.x, st.y, hb.face);
        PA.Render.reset(); PA.Render.warm();
      } catch (e) { if (window.console) console.error(e); }
      if (then) { let n = 0; const wait = () => { if (Pl.fade && n++ < 60) setTimeout(wait, 80); else { try { then(); } catch (e) { /* abaikan */ } } }; setTimeout(wait, 120); }
    });
    play('click'); return true;
  }

  /* ============================================================
     PELAYARAN (animasi layar penuh)
     ============================================================ */
  let V = null, root = null, cvs = null, g = null, raf = 0, wd = 0, lastT = 0, TSC = 1;
  const BS = 1.5, T_IN = 0.4, T_BOARD = 2.4, T_ARR = 2.0, T_OUT = 0.45, PIER_O = 112, PIER_D = 84;

  /* titik kaki penumpang di dek & tinggi avatar (satuan piksel seni kapal 72×56, jangkar (36,46)) */
  const DECK = { rakit: [44, 35, 28], bebek: [34, 29, 26], layar: [44, 35, 24], semangka: [30, 34, 26], nelayan: [45, 34, 22], speed: [24, 30, 22], neko: [36, 37, 26], pesiar: [56, 27, 14], galleon: [30, 33, 16], naga: [44, 35.6, 20] };

  const TERR = {
    GRASS: { land: '#4f9a48', top: '#7ccc5c', a: '#2f7a3c', b: '#4fae52', deco: 'tree' },
    MUD: { land: '#5a5a38', top: '#7a7a48', a: '#3a6a3a', b: '#5a8a50', deco: 'tree' },
    SAND: { land: '#d8c488', top: '#f2e2a8', a: '#3f9a4a', b: '#6cc060', deco: 'palm' },
    PETAL: { land: '#d89ab8', top: '#f6c8dc', a: '#f08cb4', b: '#ffc0d8', deco: 'sakura' },
    SNOW: { land: '#dce8f4', top: '#ffffff', a: '#4a8a78', b: '#7ab8a0', deco: 'pine' },
    CAVE: { land: '#43377e', top: '#6a5cb4', a: '#5ee0ff', b: '#ff8ae0', deco: 'crystal' },
    ASH: { land: '#3a2a2a', top: '#5c3c34', a: '#ff6a2a', b: '#ffb04a', deco: 'volcano' },
    STAR: { land: '#24205c', top: '#4a3c98', a: '#6a58c8', b: '#ffe58a', deco: 'pine' },
    CLOUD: { land: '#e8e0fa', top: '#ffffff', a: '#ffffff', b: '#dcd0f8', deco: 'puff' },
    ABYSS: { land: '#12303c', top: '#245462', a: '#3ad0c8', b: '#0e4a58', deco: 'rock' },
    VOID: { land: '#241448', top: '#4a2a88', a: '#b46cff', b: '#6ce0ff', deco: 'shard' },
  };

  const hx = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mixA = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rgb = (c, al) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (al == null ? 1 : al) + ')';
  function zpal(z) {
    const l = D.LI[z] || D.LI.laut || D.LI.danau;
    return { sky: l.sky.map(hx), water: l.water.map(hx), far: hx(l.far || '#7fb0a0') };
  }
  function palette(k) {
    const a = V.pF, b = V.pT, m = (x, y) => mixA(x, y, k);
    const sky = [m(a.sky[0], b.sky[0]), m(a.sky[1], b.sky[1]), m(a.sky[2], b.sky[2])];
    const water = [m(a.water[0], b.water[0]), m(a.water[1], b.water[1]), m(a.water[2], b.water[2])];
    const lum = (sky[0][0] * 0.3 + sky[0][1] * 0.59 + sky[0][2] * 0.11) / 255;
    return { sky, water, far: m(a.far, b.far), lum, dark: clamp((0.32 - lum) / 0.22, 0, 1) };
  }

  const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
  const poly = (c, pts) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
  function cloud(c, x, y, s) {
    c.beginPath(); c.ellipse(x, y + 4 * s, 17 * s, 5 * s, 0, 0, 6.2832); c.fill();
    circ(c, x - 7 * s, y + 1 * s, 6 * s); circ(c, x + 2 * s, y - 3 * s, 8 * s); circ(c, x + 10 * s, y + 1 * s, 5.5 * s);
  }

  /* hiasan daratan menurut jenis medan */
  const DECO = {
    tree(c, x, y, s, T) { c.fillStyle = '#6b4a2a'; c.fillRect(x - 1.4 * s, y - 8 * s, 2.8 * s, 8 * s); c.fillStyle = T.a; circ(c, x, y - 12 * s, 6.5 * s); c.fillStyle = T.b; circ(c, x - 2 * s, y - 14 * s, 3.6 * s); },
    palm(c, x, y, s, T, t) {
      c.strokeStyle = '#8a6a3a'; c.lineWidth = 2.2 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3 * s, y - 9 * s, x + s, y - 17 * s); c.stroke();
      c.strokeStyle = T.a; c.lineWidth = 2.4 * s; const sw = Math.sin(t * 1.6 + x) * 1.2 * s;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + s, y - 17 * s); c.quadraticCurveTo(x + i * 6 * s + sw, y - 24 * s + Math.abs(i) * 2 * s, x + i * 10 * s + sw, y - 15 * s + Math.abs(i) * 4 * s); c.stroke(); }
    },
    sakura(c, x, y, s, T) { c.fillStyle = '#7a4a3a'; c.fillRect(x - 1.4 * s, y - 8 * s, 2.8 * s, 8 * s); c.fillStyle = T.a; circ(c, x, y - 13 * s, 7.5 * s); circ(c, x - 5 * s, y - 10 * s, 5 * s); circ(c, x + 5 * s, y - 10 * s, 5 * s); c.fillStyle = T.b; circ(c, x - 2 * s, y - 15 * s, 3 * s); circ(c, x + 3 * s, y - 12 * s, 2.4 * s); },
    pine(c, x, y, s, T) { c.fillStyle = '#5a4a3a'; c.fillRect(x - 1.2 * s, y - 5 * s, 2.4 * s, 5 * s); c.fillStyle = T.a; poly(c, [x - 7 * s, y - 4 * s, x, y - 15 * s, x + 7 * s, y - 4 * s]); poly(c, [x - 5.5 * s, y - 10 * s, x, y - 20 * s, x + 5.5 * s, y - 10 * s]); c.fillStyle = T.b; circ(c, x, y - 20.5 * s, 1.3 * s); },
    puff(c, x, y, s, T) { c.fillStyle = T.b; c.beginPath(); c.ellipse(x, y - 2 * s, 11 * s, 4 * s, 0, 0, 6.2832); c.fill(); c.fillStyle = T.a; circ(c, x - 4 * s, y - 6 * s, 5 * s); circ(c, x + 3 * s, y - 8 * s, 6.5 * s); circ(c, x + 8 * s, y - 5 * s, 4 * s); },
    crystal(c, x, y, s, T, t) {
      c.globalAlpha = 0.2 + 0.1 * Math.sin(t * 2 + x); c.fillStyle = T.a; circ(c, x, y - 9 * s, 11 * s); c.globalAlpha = 1;
      c.fillStyle = T.a; poly(c, [x - 4 * s, y, x - 2 * s, y - 18 * s, x + 2 * s, y - 7 * s, x + 3 * s, y]); c.fillStyle = T.b; poly(c, [x + 1 * s, y, x + 5 * s, y - 12 * s, x + 8 * s, y]);
    },
    volcano(c, x, y, s, T, t) {
      c.fillStyle = '#3a2422'; poly(c, [x - 22 * s, y, x - 5 * s, y - 24 * s, x + 5 * s, y - 24 * s, x + 22 * s, y]);
      c.fillStyle = T.a; poly(c, [x - 5 * s, y - 24 * s, x + 5 * s, y - 24 * s, x + 2 * s, y - 20 * s, x - 2 * s, y - 21 * s]);
      c.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3); c.fillStyle = T.b; circ(c, x, y - 26 * s, 8 * s); c.globalAlpha = 0.35; c.fillStyle = '#6a5a5a'; circ(c, x + 3 * s + Math.sin(t) * 2 * s, y - 33 * s, 5 * s); circ(c, x + 7 * s, y - 40 * s, 4 * s); c.globalAlpha = 1;
    },
    rock(c, x, y, s, T, t) { c.fillStyle = T.b; poly(c, [x - 9 * s, y, x - 6 * s, y - 10 * s, x - 1 * s, y - 15 * s, x + 5 * s, y - 9 * s, x + 9 * s, y]); c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2.4 + x); c.fillStyle = T.a; circ(c, x - 1 * s, y - 8 * s, 1.8 * s); c.globalAlpha = 1; },
    shard(c, x, y, s, T, t) { for (let i = 0; i < 3; i++) { const yy = y - (9 + i * 6) * s + Math.sin(t * 1.5 + i + x) * 2 * s, xx = x + (i - 1) * 7 * s; c.fillStyle = i % 2 ? T.a : T.b; poly(c, [xx, yy - 6 * s, xx + 3.5 * s, yy, xx, yy + 6 * s, xx - 3.5 * s, yy]); } },
  };

  /* daratan di tepi layar: x = garis pantai, dir +1 = daratan di kanan, -1 = di kiri */
  function drawLand(x, dir, terr, seed) {
    const T = TERR[terr] || TERR.GRASS, WY = V.WY, ly = WY - 25, W = V.LW, far = dir > 0 ? W + 40 : -40;
    if ((dir > 0 && x > W + 60) || (dir < 0 && x < -60)) return;
    g.fillStyle = T.land; g.beginPath(); g.moveTo(x, WY + 4); g.lineTo(x, WY - 3);
    g.quadraticCurveTo(x + dir * 14, WY - 5, x + dir * 30, ly + 2); g.lineTo(far, ly); g.lineTo(far, WY + 4); g.closePath(); g.fill();
    g.fillStyle = T.top; g.beginPath(); g.moveTo(x + dir * 30, ly + 2); g.lineTo(far, ly); g.lineTo(far, ly + 5); g.lineTo(x + dir * 30, ly + 7); g.closePath(); g.fill();
    const f = DECO[T.deco] || DECO.tree, r = rng(seed);
    for (let i = 0; i < 9; i++) {
      const dx = 40 + i * 34 + r() * 14, sc = 0.9 + r() * 0.5, px = x + dir * dx;
      if (px < -40 || px > W + 40) continue;
      f(g, px, ly + 3, sc, T, V.t);
    }
  }
  /* dermaga kayu: xEnd = ujung bebas, dir -1 = badan ke kiri, +1 = ke kanan */
  function drawPier(xEnd, dir, len) {
    const WY = V.WY, top = WY - 13, x0 = dir < 0 ? xEnd - len : xEnd;
    if (x0 > V.LW + 12 || x0 + len < -12) return;
    g.fillStyle = '#6a4626'; for (let k = 0; k * 26 <= len - 4; k++) g.fillRect(x0 + 3 + k * 26 - 1.5, top + 4, 3, 22); g.fillRect(x0 + len - 4.5, top + 4, 3, 22);
    g.fillStyle = '#c0925a'; g.fillRect(x0, top, len, 4); g.fillStyle = '#8a6238'; g.fillRect(x0, top + 4, len, 3);
    g.fillStyle = 'rgba(70,40,15,.45)'; for (let k = 0; k * 9 < len; k++) g.fillRect(x0 + k * 9, top, 0.7, 4);
    const lx = dir < 0 ? xEnd - 6 : xEnd + 6;
    g.fillStyle = '#4a3220'; g.fillRect(lx - 1, top - 20, 2, 20);
    g.fillStyle = '#ffd877'; circ(g, lx, top - 22, 2.6); g.globalAlpha = 0.16 + 0.05 * Math.sin(V.t * 3); circ(g, lx, top - 22, 11); g.globalAlpha = 1;
  }

  /* ---------- avatar pemain ---------- */
  function upscale(c, n) { const r = document.createElement('canvas'); r.width = c.width * n; r.height = c.height * n; const x = r.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, r.width, r.height); return r; }
  const crispMap = new WeakMap();
  function crisp(c, n) { let r = crispMap.get(c); if (!r) { r = upscale(c, n); crispMap.set(c, r); } return r; }
  function buildAvatar() {
    const s = S(); let cs = null;
    try { cs = PA.Cosm && PA.Cosm.self ? PA.Cosm.self() : null; } catch (e) { cs = null; }
    const sh = PA.charSheet(s.char, cs), frs = sh.right || sh.down, MX = 30, MT = 40, MB = 16, W = sh.w + MX * 2, H = sh.h + MT + MB, N = 4;
    const mk = (fr) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      try { if (cs && PA.Cosm && PA.Cosm.draw) PA.Cosm.draw(x, cs, MX, MT, sh, 3, 0, 0); } catch (e) { /* abaikan */ }
      x.drawImage(frs[fr % frs.length], MX, MT);
      try { if (cs && PA.Cosm && PA.Cosm.draw) PA.Cosm.draw(x, cs, MX, MT, sh, 3, 0, 1); } catch (e) { /* abaikan */ }
      return upscale(c, N);
    };
    const walk = [0, 1, 2, 3].map(mk);
    return { walk, idle: walk[0], k: N, cx: (MX + sh.w / 2) * N, fy: (MT + sh.feetY) * N, sh: sh.h };
  }
  /* kaki di (x,y), tinggi badan h (satuan layar) */
  function drawAv(x, y, h, fr, bob) {
    const A = V.av; if (!A) return;
    const c = fr < 0 ? A.idle : A.walk[fr & 3], q = h / (A.sh * A.k); /* kanvas sudah diperbesar A.k kali */
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(c, x - A.cx * q, y - A.fy * q + (bob || 0), c.width * q, c.height * q);
  }

  /* ---------- gerak ---------- */
  function dist(u) {
    const ta = V.ta, td = V.td, v = V.v;
    if (u <= 0) return 0;
    if (u < ta) return 0.5 * v * u * u / ta;
    if (u < V.secs - td) return 0.5 * v * ta + v * (u - ta);
    const r = V.secs - Math.min(u, V.secs); return V.D - 0.5 * v * r * r / td;
  }
  function motion(dt) {
    const u = V.t - V.tB; let vel = 0;
    if (u > 0 && u < V.secs) { const r = V.secs - u; vel = u < V.ta ? V.v * u / V.ta : r < V.td ? V.v * r / V.td : V.v; }
    V.scroll = u <= 0 ? 0 : u >= V.secs ? V.D : dist(u); V.vel = vel; V.velN = vel / V.v;
    const acc = u > 0 && u < V.ta ? 1 : 0, brk = u > V.secs - V.td && u < V.secs ? 1 : 0;
    const want = -0.03 * acc + 0.02 * brk - 0.02 * V.spdN * V.velN;
    V.trim = lerp(V.trim, want, 1 - Math.exp(-4 * dt));
    if (vel > 3) {
      V.sprayAcc += dt * (12 + 46 * V.spdN) * V.velN;
      while (V.sprayAcc >= 1) { V.sprayAcc -= 1; if (V.parts.length < 70) V.parts.push({ x: V.bx + V.bw * 0.46, y: V.WY - 3, vx: 6 + Math.random() * 16, vy: -(16 + Math.random() * 36), age: 0, life: 0.5 + Math.random() * 0.4, r: 0.8 + Math.random() * 1.3 }); }
      V.foamAcc += dt * (16 + 30 * V.spdN) * V.velN;
      while (V.foamAcc >= 1) { V.foamAcc -= 1; if (V.foam.length < 60) V.foam.push({ x: V.bx - V.bw * 0.42 + Math.random() * 8, y: V.WY + Math.random() * 6, w: 3 + Math.random() * (4 + 5 * V.spdN), age: 0, life: 1.1 + Math.random() * 0.8 }); }
    }
    for (let i = V.parts.length - 1; i >= 0; i--) { const p = V.parts[i]; p.age += dt; if (p.age > p.life) { V.parts.splice(i, 1); continue; } p.vy += 130 * dt; p.x += (p.vx - vel * 0.55) * dt; p.y += p.vy * dt; }
    for (let i = V.foam.length - 1; i >= 0; i--) { const f = V.foam[i]; f.age += dt; if (f.age > f.life) { V.foam.splice(i, 1); continue; } f.x -= vel * dt; }
    V.flash = Math.max(0, V.flash - dt * 3);
  }

  /* posisi penumpang menurut waktu */
  function avState() {
    const b = V.t - T_IN, bw = V.bw, bx = V.bx, WY = V.WY, top = WY - 13, dk = V.deck, deckX = bx + dk.x, deckY = WY + dk.y;
    const pe = bx - bw * 0.5 - 8, start = pe - 130;
    if (V.t < V.tB) {
      if (b < 1.45) return { x: lerp(start, pe, clamp(b / 1.45, 0, 1)), y: top, fr: Math.floor(Math.max(0, b) * 9) & 3, on: false };
      if (b < 1.9) { const k = (b - 1.45) / 0.45; return { x: lerp(pe, deckX, ease(k)), y: lerp(top, deckY, k) - Math.sin(k * Math.PI) * 14, fr: 1, on: false, hop: true }; }
      return { on: true, fr: -1 };
    }
    if (V.t < V.tS) return { on: true, fr: -1 };
    const a = V.t - V.tS, pd = bx + bw * 0.5 + 20;
    if (a < 0.4) return { on: true, fr: -1 };
    if (a < 0.85) { const k = (a - 0.4) / 0.45; return { x: lerp(deckX, pd, ease(k)), y: lerp(deckY, top, k) - Math.sin(k * Math.PI) * 14, fr: 1, on: false, hop: true }; }
    return { x: pd + (a - 0.85) * 70, y: top, fr: Math.floor(a * 9) & 3, on: false };
  }

  /* ---------- gambar adegan ---------- */
  /* ---------- tema background & efek HD unik tiap kapal ---------- */
  const BOAT_THEME = {
    rakit:    { sky: ['#8ed8f8', '#c6f0ff', '#fff0c8'], water: ['#2e9ab8', '#1c6d92', '#104460'], fx: 'leaf',   col: '#88e86a', col2: '#fff2a0' },
    bebek:    { sky: ['#78c8ff', '#ffd6f0', '#fff7b8'], water: ['#35b5e8', '#1d82c4', '#134e85'], fx: 'bubble', col: '#fff59d', col2: '#ffffff' },
    layar:    { sky: ['#4ea4f0', '#8cd2ff', '#eaf8ff'], water: ['#2288cc', '#155c99', '#0c3566'], fx: 'wind',   col: '#ffffff', col2: '#bfeaff' },
    semangka: { sky: ['#ff9c8a', '#ffd09c', '#fff4b8'], water: ['#28b59a', '#167d75', '#0b4a4a'], fx: 'seed',   col: '#ff5268', col2: '#6aff88' },
    nelayan:  { sky: ['#38587a', '#5f86a8', '#b8cddb'], water: ['#1f5a78', '#123850', '#091f30'], fx: 'spark',  col: '#9ce6ff', col2: '#ffd980' },
    speed:    { sky: ['#12224a', '#2654a8', '#60c8ff'], water: ['#0f5fa8', '#083a75', '#041f48'], fx: 'turbo',  col: '#5ef2ff', col2: '#ffffff' },
    neko:     { sky: ['#ff9cd4', '#ffd0eb', '#fff0f8'], water: ['#6088d8', '#3c5cb0', '#233675'], fx: 'sakura', col: '#ffb8df', col2: '#ffffff' },
    pesiar:   { sky: ['#1f3a6e', '#d67080', '#ffd080'], water: ['#1c5a98', '#103766', '#081e3d'], fx: 'luxury', col: '#ffe89a', col2: '#ffffff' },
    galleon:  { sky: ['#381c18', '#b8502a', '#ffd26a'], water: ['#1f466e', '#112948', '#071426'], fx: 'gold',   col: '#ffd34d', col2: '#ff8a3d' },
    naga:     { sky: ['#0c0a2e', '#3c1868', '#a83279'], water: ['#18124a', '#0c082e', '#050318'], fx: 'dragon', col: '#ff6a30', col2: '#b878ff' },
  };
  function drawBoatFX(g, bt, bx, WY, bob, t, LW, LH, HY, velN) {
    const th = BOAT_THEME[bt.id] || BOAT_THEME.rakit;
    // Glow aura di sekitar lambung sesuai kapal
    g.save();
    g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(bx, WY + bob - 4, 2, bx, WY + bob - 4, 34 + bt.tier * 3);
    gr.addColorStop(0, th.col + '55');
    gr.addColorStop(0.55, th.col2 + '22');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(bx - 70, WY - 70, 140, 120);
    // Sun / aurora rays di langit
    g.globalAlpha = 0.09 + 0.04 * Math.sin(t * 1.6);
    g.fillStyle = th.col2;
    for (let i = 0; i < 4; i++) {
      const rx = LW * (0.15 + i * 0.23) + Math.sin(t * 0.4 + i) * 14;
      g.beginPath(); g.moveTo(rx, 0); g.lineTo(rx + 28, 0); g.lineTo(rx - 18, HY); g.lineTo(rx - 44, HY); g.closePath(); g.fill();
    }
    // Partikel khas tiap kapal (HD smooth)
    const cnt = 10 + Math.min(18, bt.tier * 2);
    for (let i = 0; i < cnt; i++) {
      const life = ((t * (1.2 + velN * 1.5) + i * 0.37) % 1);
      const px = bx - V.bw * 0.38 - life * (52 + bt.tier * 6 + velN * 42);
      const py = WY + bob - 2 - Math.sin(life * 3.14 + i) * (th.fx === 'dragon' || th.fx === 'sakura' ? 14 : 6) + ((i % 3) - 1) * 3;
      g.globalAlpha = (1 - life) * 0.85;
      g.fillStyle = (i & 1) ? th.col : th.col2;
      if (th.fx === 'turbo' || th.fx === 'wind' || th.fx === 'dragon') {
        g.fillRect(px - 6, py - 1, 8 + life * 10, th.fx === 'dragon' ? 2.4 : 1.4);
      } else if (th.fx === 'bubble' || th.fx === 'luxury' || th.fx === 'gold') {
        g.beginPath(); g.arc(px, py - life * 8, 1.2 + (i % 3) * 0.6, 0, 6.2832); g.fill();
      } else {
        g.beginPath(); g.ellipse(px, py, 2.2, 1.2, life * 4 + i, 0, 6.2832); g.fill();
      }
    }
    // Cincin sihir kecil di bawah haluan untuk kapal Tier 7+
    if (bt.tier >= 7) {
      g.globalAlpha = 0.38 + 0.15 * Math.sin(t * 5);
      g.strokeStyle = th.col;
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(bx + V.bw * 0.18, WY + bob + 2, 14 + bt.tier * 0.6, 4.2, 0, 0, 6.2832);
      g.stroke();
    }
    g.restore();
  }
  function scene() {
    const LW = V.LW, LH = V.LH, HY = V.HY, WY = V.WY, bx = V.bx, t = V.t, ph = V.scroll;
    g.setTransform(V.u, 0, 0, V.u, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const p = clamp(ph / V.D, 0, 1), pl = palette(ease(clamp((p - 0.35) / 0.5, 0, 1)));
    const bth = BOAT_THEME[V.boat.id];
    if (bth) {
      const k = 0.68;
      pl.sky = [mixA(pl.sky[0], hx(bth.sky[0]), k), mixA(pl.sky[1], hx(bth.sky[1]), k), mixA(pl.sky[2], hx(bth.sky[2]), k)];
      pl.water = [mixA(pl.water[0], hx(bth.water[0]), k), mixA(pl.water[1], hx(bth.water[1]), k), mixA(pl.water[2], hx(bth.water[2]), k)];
    }
    /* langit */
    let gr = g.createLinearGradient(0, 0, 0, HY); gr.addColorStop(0, rgb(pl.sky[0])); gr.addColorStop(0.55, rgb(pl.sky[1])); gr.addColorStop(1, rgb(pl.sky[2]));
    g.fillStyle = gr; g.fillRect(0, 0, LW, HY + 1);
    if (pl.dark > 0.02) { const r = rng(77); for (let i = 0; i < 36; i++) { const sx = r() * LW, sy = r() * HY * 0.85, sz = 0.6 + r() * 0.8; g.globalAlpha = pl.dark * (0.45 + 0.55 * Math.sin(t * 2 + i * 1.3) * 0.5 + 0.25); g.fillStyle = '#fff'; g.fillRect(sx, sy, sz, sz); } g.globalAlpha = 1; }
    if (pl.lum > 0.5) { const sx = LW * 0.8, sy = HY * 0.42, sg = g.createRadialGradient(sx, sy, 0, sx, sy, 38); sg.addColorStop(0, 'rgba(255,250,225,.95)'); sg.addColorStop(0.25, 'rgba(255,246,210,.55)'); sg.addColorStop(1, 'rgba(255,246,210,0)'); g.fillStyle = sg; g.fillRect(sx - 40, sy - 40, 80, 80); g.fillStyle = '#fffbe8'; circ(g, sx, sy, 8.5); }
    /* awan */
    g.fillStyle = pl.dark > 0.5 ? 'rgba(140,130,190,.4)' : 'rgba(255,255,255,.6)';
    for (let i = 0; i < 6; i++) { const span = LW + 120, cx = (((i * 97 + 40 - ph * 0.05 - t * 2.5) % span) + span) % span - 60, cy = HY * (0.12 + 0.5 * (((i * 53) % 100) / 100)); cloud(g, cx, cy, 0.8 + (i % 3) * 0.35); }
    /* bukit jauh di cakrawala */
    g.fillStyle = rgb(pl.far, 0.75);
    [[0.18, 80, 9], [0.52, 120, 13], [0.88, 70, 8]].forEach((h, i) => { const span = LW + 200, x = (((h[0] * LW - ph * 0.12) % span) + span) % span - 100; g.beginPath(); g.moveTo(x - h[1] / 2, HY + 1); g.quadraticCurveTo(x, HY - h[2] * 2, x + h[1] / 2, HY + 1); g.closePath(); g.fill(); });
    /* pulau tujuan muncul di cakrawala */
    { const T = TERR[V.tT] || TERR.GRASS, e = ease(p), s = lerp(0.35, 1.25, e), cx = lerp(LW + 70, LW * 0.8, e);
      if (cx - 80 * s < LW) { g.fillStyle = rgb(mixA(pl.far, hx(T.land), 0.55)); g.beginPath(); g.moveTo(cx - 78 * s, HY + 2); g.quadraticCurveTo(cx - 40 * s, HY - 30 * s, cx, HY - 34 * s); g.quadraticCurveTo(cx + 44 * s, HY - 30 * s, cx + 78 * s, HY + 2); g.closePath(); g.fill();
        const f = DECO[T.deco] || DECO.tree; g.globalAlpha = 0.9; f(g, cx - 18 * s, HY - 20 * s, 0.7 * s, T, t); f(g, cx + 14 * s, HY - 24 * s, 0.8 * s, T, t); g.globalAlpha = 1; } }
    /* laut */
    gr = g.createLinearGradient(0, HY, 0, LH); gr.addColorStop(0, rgb(mixA(pl.water[0], pl.sky[2], 0.35))); gr.addColorStop(0.2, rgb(pl.water[0])); gr.addColorStop(0.62, rgb(pl.water[1])); gr.addColorStop(1, rgb(pl.water[2]));
    g.fillStyle = gr; g.fillRect(0, HY, LW, LH - HY);
    const seaGr = gr;
    waves(ph, t, 12, 0);
    /* daratan & dermaga asal (kiri) dan tujuan (kanan) */
    const xEndO = bx - V.bw * 0.5 - 4 - ph, xEndD = bx + V.bw * 0.5 + 6 + (V.D - ph);
    drawLand(xEndO - PIER_O, -1, V.tF, V.seed + 3); drawPier(xEndO, -1, PIER_O);
    drawLand(xEndD + PIER_D, 1, V.tT, V.seed + 9); drawPier(xEndD, 1, PIER_D);
    /* tali tambat */
    const top = WY - 13, rb = WY - 12 * BS * 0.55;
    if (V.t < V.tB - 0.35) { const k = clamp((V.t - T_IN - (T_BOARD - 0.8)) / 0.45, 0, 1); rope(bx - V.bw * 0.36, rb, xEndO - 4, top + 2, 3 + 9 * ease(k)); }
    else if (V.t > V.tS + 0.2) rope(bx + V.bw * 0.36, rb, xEndD + 4, top + 2, 3);
    /* kapal + penumpang */
    const st = avState(), bob = Math.sin(t * 2.1) * (1.1 + 0.9 * V.spdN), roll = Math.sin(t * 1.55 + 1) * 0.016 + V.trim;
    g.save(); g.translate(bx, WY + bob); g.rotate(roll);
    const a = V.art;
    if (a) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(V.boatImg, -a.ox * BS, -a.oy * BS, a.w * BS, a.h * BS); } else fallbackBoat();
    if (st.on) drawAv(V.deck.x, V.deck.y, V.deck.ah, -1, 0);
    g.restore();
    if (!st.on) drawAv(st.x, st.y, V.deck.ah, st.fr, 0);
    drawBoatFX(g, V.boat, bx, WY, bob, t, LW, LH, HY, V.velN);
    /* lapisan air di depan lambung */
    const fy = WY + bob * 0.3 - 1;
    g.fillStyle = seaGr; g.beginPath(); g.moveTo(bx - V.bw, fy + 1);
    for (let x = bx - V.bw; x <= bx + V.bw; x += 6) g.lineTo(x, fy + Math.sin((x + ph * 1.0) * 0.12 + t * 2.2) * 0.9 + 1);
    g.lineTo(bx + V.bw, WY + 30); g.lineTo(bx - V.bw, WY + 30); g.closePath(); g.fill();
    waves(ph, t, 12, 1);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.1; g.beginPath();
    for (let x = bx - V.bw * 0.62; x <= bx + V.bw * 0.62; x += 5) { const yy = fy + 1 + Math.sin((x + ph) * 0.12 + t * 2.2) * 0.9; if (x === bx - V.bw * 0.62) g.moveTo(x, yy); else g.lineTo(x, yy); }
    g.stroke();
    /* jejak busa, percikan, garis kecepatan */
    g.fillStyle = '#fff';
    V.foam.forEach((f) => { g.globalAlpha = 0.55 * (1 - f.age / f.life); g.beginPath(); g.ellipse(f.x, f.y, f.w * (0.6 + f.age * 0.5), 1.4, 0, 0, 6.2832); g.fill(); });
    V.parts.forEach((q) => { g.globalAlpha = 0.85 * (1 - q.age / q.life); circ(g, q.x, q.y, q.r); });
    g.globalAlpha = 1;
    if (V.boat.spd >= 2.9 && V.velN > 0.45) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.8; const r = rng(Math.floor(t * 14)); g.beginPath(); for (let i = 0; i < 9; i++) { const x = r() * LW, y = HY + 8 + r() * (LH - HY - 10), l = 20 + r() * 50 * V.velN; g.moveTo(x, y); g.lineTo(x - l, y); } g.stroke(); }
    /* ombak depan */
    g.fillStyle = rgb(pl.water[2], 0.85); g.beginPath(); g.moveTo(0, LH);
    for (let x = 0; x <= LW + 8; x += 8) g.lineTo(x, LH - 9 + Math.sin((x + ph * 1.4) * 0.045 + t * 1.8) * 3.2);
    g.lineTo(LW + 8, LH); g.closePath(); g.fill();
    if (V.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + (V.flash * 0.9).toFixed(3) + ')'; g.fillRect(0, 0, LW, LH); }
  }
  function waves(ph, t, N, near) { /* near=0: baris di belakang kapal; near=1: baris di depan lambung */
    const HY = V.HY, LH = V.LH, LW = V.LW, WY = V.WY;
    for (let i = 0; i < N; i++) {
      const d = i / (N - 1), y = HY + 4 + (LH - HY - 6) * Math.pow(d, 1.7), par = 0.15 + 0.85 * d, amp = 0.5 + d * 2.2, fr = 0.05 - d * 0.03, off = ph * par + t * (4 + 14 * d);
      if ((y >= WY - 1) !== !!near) continue;
      g.strokeStyle = 'rgba(255,255,255,' + (0.1 + 0.12 * d).toFixed(3) + ')'; g.lineWidth = 0.6 + d * 1.2; g.beginPath();
      for (let x = -4; x <= LW + 6; x += 7) { const yy = y + Math.sin((x + off) * fr + i * 1.7) * amp; if (x < 0) g.moveTo(x, yy); else g.lineTo(x, yy); }
      g.stroke();
    }
  }
  function rope(x1, y1, x2, y2, slack) { g.strokeStyle = '#e0cb94'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + slack, x2, y2); g.stroke(); }
  function fallbackBoat() { g.fillStyle = '#8a5a30'; poly(g, [-40, -6, 40, -6, 30, 12, -30, 12]); g.fillStyle = '#f4efe4'; g.fillRect(-1.5, -40, 3, 34); poly(g, [2, -38, 28, -10, 2, -10]); }

  /* ---------- bilah atas/bawah & kendali ---------- */
  function bars() {
    const e = V.el; if (!e) return;
    let p, txt;
    if (V.t < V.tB) { p = 0; txt = 'Naik kapal…'; }
    else if (V.t < V.tS) { p = clamp(V.scroll / V.D, 0, 1); txt = Math.max(0, Math.ceil(V.tS - V.t)) + ' dtk'; }
    else { p = 1; txt = 'Tiba!'; }
    e.prog.style.width = (p * 100).toFixed(1) + '%'; if (e.eta.textContent !== txt) e.eta.textContent = txt;
    V.canSkip = false;
  }
  function skipNow() {}
  function onKey() {}

  /* ---------- siklus hidup ---------- */
  function injectCss() {
    if (document.getElementById('sail-css')) return;
    const st = document.createElement('style'); st.id = 'sail-css';
    st.textContent = [
      '.sail{position:fixed;inset:0;z-index:9500;background:#06121c;touch-action:none;opacity:0;user-select:none;-webkit-user-select:none}',
      '.sail .sl-cv{position:absolute;inset:0;width:100%;height:100%;display:block}',
      '.sail .sl-top{position:absolute;left:0;right:0;top:0;display:flex;justify-content:space-between;align-items:flex-start;gap:.6rem;padding:calc(env(safe-area-inset-top,0px) + .55rem) calc(env(safe-area-inset-right,0px) + .8rem) .7rem calc(env(safe-area-inset-left,0px) + .8rem);background:linear-gradient(rgba(5,15,30,.55),rgba(5,15,30,0));color:#fff;pointer-events:none}',
      '.sail .sl-route{display:flex;flex-direction:column;min-width:0;text-shadow:0 2px 0 rgba(0,0,0,.45)}',
      '.sail .sl-route b{font-size:1.05rem;font-weight:900}',
      '.sail small{font-size:.78rem;font-weight:800;opacity:.88}',
      '.sail .sl-boat{display:flex;align-items:center;gap:.4rem;font-weight:900;font-size:.92rem;text-shadow:0 2px 0 rgba(0,0,0,.45);text-align:right}',
      '.sail .sl-boat span{display:flex;flex-direction:column;align-items:flex-end}',
      '.sail .sl-bimg{height:2.3rem;width:auto}',
      '.sail .sl-bot{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;gap:.7rem;padding:.9rem calc(env(safe-area-inset-right,0px) + .8rem) calc(env(safe-area-inset-bottom,0px) + .6rem) calc(env(safe-area-inset-left,0px) + .8rem);background:linear-gradient(rgba(5,15,30,0),rgba(5,15,30,.55));color:#fff}',
      '.sail .sl-prog{flex:0 1 26rem;height:.7rem;border-radius:99px;background:rgba(255,255,255,.28);border:2px solid #fff;overflow:hidden}',
      '.sail .sl-prog i{display:block;height:100%;width:0;background:linear-gradient(#ffe38a,#ffb52e)}',
      '.sail .sl-eta{font-weight:900;font-size:.9rem;min-width:4.4rem;text-shadow:0 2px 0 rgba(0,0,0,.45);font-variant-numeric:tabular-nums}',
      '.sail .sl-skip{pointer-events:auto}',
      /* menu Pelabuhan */
      '.bimg{width:5.6rem;height:4.3rem;flex:none;display:grid;place-items:center;background:linear-gradient(#bfe6fa 0 58%,#3f8fc0 58%,#2d6fa3);border:2px solid var(--line);border-radius:12px;overflow:hidden}',
      '.bimg img{max-width:96%;max-height:96%}',
      '.chips{display:flex;flex-wrap:wrap;gap:.25rem;margin-top:.3rem}.chips .tag{margin:0}',
      '.tag.okc{color:#16824a;border-color:#7fd8a8;background:#eafcf2}.tag.badc{color:#c0392b;border-color:#f2a49a;background:#fff1ef}',
      '.item.focus{animation:slfocus 1.1s ease 2}@keyframes slfocus{50%{box-shadow:0 0 0 4px #ffd263,0 2px 0 rgba(39,80,138,.18)}}',
    ].join('\n');
    document.head.appendChild(st);
  }
  function resize() {
    if (!V || !cvs) return;
    const cw = window.innerWidth || 800, ch = window.innerHeight || 400;
    let dpr = Math.min(window.devicePixelRatio || 1, /Android|Mobile/i.test(navigator.userAgent) ? 1.25 : 2); const mx = /Android|Mobile/i.test(navigator.userAgent) ? 9e5 : 2.1e6; if (cw * ch * dpr * dpr > mx) dpr = Math.sqrt(mx / (cw * ch));
    cvs.width = Math.max(2, Math.round(cw * dpr)); cvs.height = Math.max(2, Math.round(ch * dpr));
    const u = Math.min(cvs.height / 200, cvs.width / 250);
    V.u = u; V.LW = cvs.width / u; V.LH = cvs.height / u; V.HY = V.LH * 0.5; V.WY = V.LH * 0.74; V.bx = V.LW * 0.46;
  }
  function mount() {
    injectCss();
    const h = PA.UI.h, b = V.boat;
    cvs = h('canvas', { class: 'sl-cv' });
    const prog = h('i'), eta = h('span', { class: 'sl-eta' });
    root = h('div', { id: 'sail', class: 'sail' }, cvs,
      h('div', { class: 'sl-top' }, h('div', { class: 'sl-route' }, h('b', null, V.title), h('small', null, V.sub)),
        h('div', { class: 'sl-boat' }, h('img', { class: 'sl-bimg', src: boatURL(b.id), alt: '' }), h('span', null, b.name, h('small', null, 'Tier ' + b.tier + ' · ×' + b.spd.toFixed(1))))),
      h('div', { class: 'sl-bot' }, h('div', { class: 'sl-prog' }, prog), eta));
    V.el = { prog, eta }; document.body.appendChild(root);
    g = cvs.getContext('2d'); resize();
    window.addEventListener('resize', resize); window.addEventListener('keydown', onKey, true);
  }
  function doTeleport() {
    if (!V || V.tp) return; V.tp = true;
    try { const d = V.dest; Pl.placeAt(d.x, d.y, d.dir); PA.Render.reset(); PA.Render.warm(); } catch (e) { if (window.console) console.error(e); }
    try { G.save(); } catch (e) { /* abaikan */ }
  }
  function frame(dt) {
    V.t += dt; const t = V.t;
    if (!V.tp && t >= T_IN) { doTeleport(); V.cover = true; } /* dunia sudah di tujuan, tertutup layar animasi */
    if (!V.out && t >= V.tA) { V.out = true; V.cover = false; try { Pl.scanHidden(); } catch (e) { /* abaikan */ } }
    if (t >= V.tE) { finish(); return; }
    const sf = V.sfx;
    if (!sf.cast && t >= T_IN + T_BOARD - 0.5) { sf.cast = true; play('cast'); }
    if (!sf.hop && t >= T_IN + 1.45) { sf.hop = true; play('splash'); play('oar'); } if (!sf.wv && t >= T_IN + 2.8) { sf.wv = true; play('wave'); }
    if (!sf.dock && t >= V.tS) { sf.dock = true; play('unlock'); }
    root.style.opacity = clamp(t < T_IN ? t / T_IN : t > V.tA ? 1 - (t - V.tA) / T_OUT : 1, 0, 1).toFixed(3);
    motion(dt); scene(); bars();
  }
  function loop(now) {
    if (!V) return;
    raf = requestAnimationFrame(loop);
    const cap = PA.Perf && PA.Perf.fpsCap ? PA.Perf.fpsCap() : 60;
    if (cap < 90 && now - lastT < 1000 / cap - 3) return;
    const dt = clamp((now - lastT) / 1000, 0, 0.05) * TSC; lastT = now;
    try { frame(dt); } catch (e) { if (window.console) console.error(e); if (V && ++V.errs > 3) finish(); }
  }
  function finish() {
    const v = V; if (!v || v.done) return; v.done = true;
    clearTimeout(wd); cancelAnimationFrame(raf);
    try { if (!v.tp) doTeleport(); } catch (e) { /* abaikan */ }
    v.cover = false;
    try { window.removeEventListener('resize', resize); window.removeEventListener('keydown', onKey, true); } catch (e) { /* abaikan */ }
    try { if (root && root.parentNode) root.parentNode.removeChild(root); } catch (e) { /* abaikan */ }
    root = cvs = g = null; V = null; Pl.sail = null;
    try { Pl.scanHidden(); } catch (e) { /* abaikan */ }
    try { PA.Render.snap(); } catch (e) { /* abaikan */ }
    try { G.save(); } catch (e) { /* abaikan */ }
  }
  function startVoyage(o) {
    const bt = o.boat, spd = bt.spd || 1, ta = Math.min(1.4, o.secs * 0.3), td = ta, v = 38 * spd;
    const art = (() => { try { return PA.WorldArt.get('boat_' + bt.id); } catch (e) { return null; } })();
    const dk = DECK[bt.id] || [40, 34, 22], ox = art ? art.ox : 36, oy = art ? art.oy : 46;
    const tB = T_IN + T_BOARD, tS = tB + o.secs, tA = tS + T_ARR;
    V = {
      kind: o.kind, it: o.it, boat: bt, secs: o.secs, dest: o.dest, title: o.title, sub: o.sub,
      pF: zpal(o.zFrom), pT: zpal(o.zTo), tF: o.tFrom || 'GRASS', tT: o.tTo || 'GRASS', seed: o.seed | 0,
      t: 0, cover: false, tp: false, done: false, out: false, flash: 0, errs: 0, canSkip: false,
      v, ta, td, D: v * (o.secs - (ta + td) / 2), scroll: 0, vel: 0, velN: 0, trim: 0, spdN: Math.min(1, spd / 6), sprayAcc: 0, foamAcc: 0,
      tB, tS, tA, tE: tA + T_OUT, parts: [], foam: [], u: 1, LW: 400, LH: 200, HY: 100, WY: 148, bx: 184,
      art, bw: (art ? art.w : 72) * BS, deck: { x: (dk[0] - ox) * BS, y: (dk[1] - oy) * BS, ah: dk[2] * BS },
      sfx: { cast: false, hop: false, dock: false }, boatImg: art ? crisp(art.c, 2) : null, av: null, el: null,
    };
    Pl.sail = V;
    try { V.av = buildAvatar(); } catch (e) { V.av = null; if (window.console) console.error(e); }
    try { mount(); lastT = performance.now(); raf = requestAnimationFrame(loop); } catch (e) { if (window.console) console.error(e); finish(); return false; }
    wd = setTimeout(finish, (V.tE + 10) * 1000);
    play('click');
    return true;
  }

  /* ---------- naik kapal / pulang ---------- */
  function go(id) {
    const it = D.IL[id]; if (!it) return false;
    if (V || Pl.sail || Pl.fade) return false;
    if (G.fs.st !== 'idle') { toast('Selesaikan memancing dulu', 'warn'); return false; }
    if (Wd.cur !== it.map) { toast('Tujuan itu ada di ' + mapName(it.map) + '.', 'warn'); return false; }
    if (!atHarbor()) { toast('Naik kapal dari dermaga Pelabuhan.', 'warn'); return false; }
    const ck = check(it); if (!ck.ok) { toast(ck.msg, 'warn'); play('error'); return false; }
    const isl = (Wd.isles || []).find((x) => x.id === id); if (!isl) { toast('Pulau tidak ditemukan.', 'bad'); return false; }
    const s = S(), found = !!(s.found && s.found[id]), bt = current();
    s.coins -= it.fee; s.sailed = (s.sailed | 0) + 1; G.save();
    const ok = startVoyage({
      kind: 'go', it, boat: bt, secs: ck.secs, dest: { x: isl.arrive.x, y: isl.arrive.y, dir: isl.face },
      title: found ? mapName(it.map) + '  ➜  ' + it.name : 'Menuju pulau rahasia…', sub: found ? 'Tiket ' + fmtFull(it.fee) + ' koin' : 'Tiket ' + fmtFull(it.fee) + ' koin · tujuan belum ditemukan',
      zFrom: seaZone(it.map), zTo: it.zone, tFrom: mapTerr(it.map), tTo: it.terr, seed: id.length * 7 + it.lvl,
    });
    if (!ok) { s.coins += it.fee; s.sailed = Math.max(0, (s.sailed | 0) - 1); G.save(); }
    return ok;
  }
  function back(it) {
    if (V || Pl.sail || Pl.fade || !it) return false;
    const hb = Wd.harbor, st = harborSpot(); if (!st) return false;
    const bt = current() || D.BOI.rakit;
    return startVoyage({
      kind: 'back', it, boat: bt, secs: D.sailSecs(it, bt), dest: { x: st.x, y: st.y, dir: hb.face },
      title: it.name + '  ➜  Pelabuhan ' + mapName(it.map), sub: 'Pulang gratis',
      zFrom: it.zone, zTo: seaZone(it.map), tFrom: it.terr, tTo: mapTerr(it.map), seed: id7(it.id) + 5,
    });
  }
  const id7 = (s) => { let n = 0; for (let i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) | 0; return Math.abs(n) % 997; };
  function nearestIsle() {
    const P = Pl.P, TS = Wd.TS; let best = null, bd = 1e9;
    (Wd.isles || []).forEach((i) => { const d = Math.hypot(P.x - i.cx * TS, P.y - i.cy * TS); if (d < bd) { bd = d; best = i; } });
    return best && D.IL[best.id] ? D.IL[best.id] : null;
  }
  function askReturn() {
    if (V || Pl.sail || Pl.fade) return;
    if (G.fs.st !== 'idle') { toast('Selesaikan memancing dulu', 'warn'); return; }
    const it = nearestIsle(); if (!it) return;
    const secs = D.sailSecs(it, current() || D.BOI.rakit);
    PA.UI.ask('Pulang ke Pelabuhan ' + mapName(it.map) + '? Gratis, perjalanan sekitar ' + secs + ' detik.', () => { back(it); });
  }

  /* ============================================================
     MENU PELABUHAN
     ============================================================ */
  let subTab = 'berlayar', focusId = null;
  function openFor(locId) {
    const it = D.IL[locId]; if (!it) return;
    focusId = locId; subTab = 'berlayar';
    PA.UI.open('pelabuhan');
  }
  function tabPort(b) {
    const U = PA.UI, h = U.h, ico = U.ico, coin = U.coin, s = S(), bt = current();
    const bar = h('div', { class: 'sub' }, [['berlayar', 'Berlayar'], ['kapal', 'Kapal']].map(([k, n]) => h('button', { class: 'btn sm' + (subTab === k ? ' on' : ''), onclick: () => { subTab = k; play('tab'); U.refresh(); } }, n)));
    b.appendChild(bar);
    if (subTab === 'kapal') return tabBoats(b);
    /* kartu kapal yang dipakai */
    b.appendChild(h('div', { class: 'item' + (bt ? ' eq' : '') },
      h('div', { class: 'bimg' }, bt && h('img', { src: boatURL(bt.id), alt: '' }), !bt && ico('boat', 'big')),
      h('div', { class: 'grow' },
        h('h4', null, bt ? bt.name : 'Belum punya kapal', bt && h('span', { class: 'tag' }, 'Tier ' + bt.tier)),
        h('p', null, bt ? 'Kecepatan ×' + bt.spd.toFixed(1) + ' · makin cepat, makin singkat perjalanannya.' : 'Kapal termurah: Rakit Bambu, ' + fmtFull(D.BOI.rakit.price) + ' koin (Lv ' + D.BOI.rakit.lvl + ').')),
      h('div', { class: 'act' }, h('button', { class: 'btn sm' + (bt ? '' : ' cta'), onclick: () => { subTab = 'kapal'; play('tab'); U.refresh(); } }, bt ? 'Ganti Kapal' : 'Beli Kapal'))));
    const dock = atHarbor();
    b.appendChild(h('p', { class: 'small dim', style: 'margin:.45rem 0 .2rem' }, dock ? 'Kamu di dermaga. Pilih tujuan, lalu ketuk Berlayar. Pulang dari pulau rahasia gratis.' : 'Naik kapal hanya dari dermaga Pelabuhan di tiap pulau. Ketuk "Ke Pelabuhan" (gratis).'));
    const list = h('div', { class: 'list' }); b.appendChild(list);
    let lastMap = null;
    D.ISLES.forEach((it) => {
      if (it.map !== lastMap) { lastMap = it.map; list.appendChild(h('div', { class: 'sect' }, mapName(it.map) + (it.map === Wd.cur ? ' (kamu di sini)' : ''))); }
      const found = !!(s.found && s.found[it.id]), ck = check(it), here = Wd.cur === it.map, ready = here && dock;
      const lz = D.LI[it.zone] || D.LI.danau;
      const chip = (okc, txt) => h('span', { class: 'tag ' + (okc ? 'okc' : 'badc') }, txt);
      let btn;
      if (!ready && it.map === Wd.cur) btn = h('button', { class: 'btn sm', disabled: true }, 'Jalan ke dermaga');
      else if (!ready) btn = h('button', { class: 'btn sm', onclick: () => { focusId = it.id; if (toHarbor(it.map, () => PA.UI.open('pelabuhan'))) U.close(); else toast('Selesaikan memancing dulu', 'warn'); } }, 'Ke pulaunya');
      else if (!ck.ok) btn = h('button', { class: 'btn sm', disabled: true }, ck.code === 'tier' ? 'Kapal kurang' : ck.msg);
      else btn = h('button', { class: 'btn sm cta', onclick: () => U.ask('Berlayar ke ' + (found ? it.name : 'pulau rahasia') + '? Tiket ' + fmtFull(it.fee) + ' koin, perjalanan sekitar ' + ck.secs + ' detik.', () => { U.close(); go(it.id); }) }, 'Berlayar');
      const row = h('div', { class: 'item' + (focusId === it.id ? ' focus' : ''), 'data-isle': it.id },
        h('div', { class: 'ic', style: found ? `background:linear-gradient(${lz.sky[0]} 0 45%, ${lz.water[0]} 45% 70%, ${lz.water[2]} 70%);width:4rem` : 'width:4rem' }, !found && ico('lock', 'big')),
        h('div', { class: 'grow' },
          h('h4', null, found ? it.name : '??? Pulau Rahasia', found && h('span', { class: 'tag', style: 'color:#b8860b' }, 'Ditemukan')),
          h('p', null, found ? 'Pulang dari sana gratis lewat dermaga pulau.' : it.clue),
          h('div', { class: 'chips' }, chip(s.lvl >= it.lvl, 'Lv ' + it.lvl), chip(!!bt && bt.tier >= it.tier, 'Kapal T' + it.tier + '+'), chip(s.coins >= it.fee, 'Tiket ' + fmtFull(it.fee)), h('span', { class: 'tag' }, '⏱ ' + ck.secs + ' dtk'))),
        h('div', { class: 'act' }, btn));
      list.appendChild(row);
    });
    if (focusId) { const id = focusId; focusId = null; setTimeout(() => { const el = b.querySelector('[data-isle="' + id + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }, 40); }
  }
  function tabBoats(b) {
    const U = PA.UI, h = U.h, ico = U.ico, coin = U.coin, s = S(), list = h('div', { class: 'list' });
    b.appendChild(h('p', { class: 'small dim', style: 'margin:.1rem 0 .4rem' }, 'Kapal lebih mahal = lebih cepat sampai. Tujuan jauh butuh Tier kapal yang cukup.'));
    b.appendChild(list);
    D.BOATS.slice().sort((a, c) => a.tier - c.tier).forEach((bt) => {
      const own = owned(bt.id), eq = own && s.boat === bt.id, lock = !own && s.lvl < bt.lvl;
      let btn;
      if (eq) btn = h('button', { class: 'btn sm', disabled: true }, 'Dipakai');
      else if (own) btn = h('button', { class: 'btn sm ok', onclick: () => { equipBoat(bt.id); play('tab'); toast(bt.name + ' dipakai', 'good'); U.refresh(); } }, 'Pakai');
      else if (lock) btn = h('button', { class: 'btn sm', disabled: true }, 'Butuh Lv ' + bt.lvl);
      else btn = h('button', { class: 'btn sm cta', disabled: s.coins < bt.price, onclick: () => U.ask('Beli ' + bt.name + ' seharga ' + fmtFull(bt.price) + ' koin?', () => { const r = buyBoat(bt.id); play(r === 'ok' ? 'buy' : 'error'); if (r === 'ok') toast(bt.name + ' dibeli!', 'good'); U.refresh(); }) }, 'Beli ', coin(bt.price));
      list.appendChild(h('div', { class: 'item' + (eq ? ' eq' : '') + (lock ? ' lock' : '') },
        h('div', { class: 'bimg' }, h('img', { src: boatURL(bt.id), alt: bt.name })),
        h('div', { class: 'grow' },
          h('h4', null, bt.name, h('span', { class: 'tag' }, 'Tier ' + bt.tier), bt.tag && h('span', { class: 'tag', style: 'color:#b8860b' }, bt.tag)),
          h('p', null, bt.desc),
          h('div', { class: 'chips' }, h('span', { class: 'tag' }, '⚡ ×' + bt.spd.toFixed(1) + ' cepat'), h('span', { class: 'tag ' + (s.lvl >= bt.lvl ? 'okc' : 'badc') }, 'Lv ' + bt.lvl), !own && h('span', { class: 'tag ' + (s.coins >= bt.price ? 'okc' : 'badc') }, fmtFull(bt.price) + ' koin'))),
        h('div', { class: 'act' }, btn)));
    });
  }

  try { injectCss(); } catch (e) { /* abaikan */ }
  /* petunjuk saat level pertama kapal tercapai */
  try { G.on('level', (lv) => { if (lv === D.BOI.rakit.lvl) toast('Kapal pertama bisa dibeli di Pelabuhan (dermaga kayu) tiap pulau!', 'good'); }); } catch (e) { /* abaikan */ }
  try { if (PA.UI && PA.UI.registerTab && !PA.UI.TABS.find((t) => t.id === 'pelabuhan')) PA.UI.registerTab({ id: 'pelabuhan', n: 'Pelabuhan', i: 'boat', fn: tabPort, hid: true }); } catch (e) { if (window.console) console.error(e); }

  return {
    owned, boat: current, mooredId, buyBoat, equipBoat, check, boatURL, atHarbor, toHarbor, go, back, askReturn, openFor,
    get active() { return V; }, setTimeScale(k) { TSC = k > 0 ? k : 1; },
  };
})();
