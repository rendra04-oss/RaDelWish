'use strict';
/* ============================================================
   RADELWISH MANIA — RUMAH AKUARIUM
   Ruangan yang bisa dijelajahi: satu KOLAM RAKSASA di tengah dengan
   jembatan kaca, semua ikan s.aq berenang bebas di dalamnya, 12 tema.
   ============================================================ */
PA.Aqua = (function () {
  const G = PA.G, D = PA.D;
  const RW = 736, RH = 400, WALLH = 56; // satu kolam raksasa (kapasitas hingga 24 ikan)
  const PX = 70, PY = 84, PW = 596, PH = 224, BY = PY + 112; // kolam & garis jembatan barat-timur
  const S = () => G.state;
  const OL = '#0b1620';

  /* ---------- util warna ---------- */
  const h2r = (c) => { c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; };
  const r2h = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = h2r(a), y = h2r(b); return r2h([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); };
  const hsh = (v) => { v = String(v); let h = 2166136261; for (let i = 0; i < v.length; i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const rect = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

  /* ============================================================
     TEMA AKUARIUM
     fl lantai[3] · wl dinding[2] · trim/trimD · cp karpet[2] · wt air[atas,bawah]
     sd pasir[2] · rk batu[3] · gl cahaya · tint warna ruangan · pal warna dekor
     ============================================================ */
  const AQT = [
    { id: 'klasik', name: 'Klasik Biru', price: 0, lvl: 1, bonus: 0, d: 'Ruang pamer kayu hangat dengan tangki biru jernih.',
      fl: ['#9a6e3e', '#86602f', '#5e4020'], flp: 'wood', wl: ['#2e6f88', '#265c72'], wlp: 'panel', trim: '#e0b878', trimD: '#8a6a3a', cp: ['#b03a48', '#d65a62'],
      wt: ['#62d0ec', '#1a5c9c'], sd: ['#e4d4a0', '#b8a470'], rk: ['#46505e', '#6a7686', '#98a4b4'], gl: '#8ae8ff', tint: [255, 250, 242],
      pal: { a: '#2f9a4a', b: '#62d070', c: '#ee6a84', d: '#ffd0da' }, dec: ['weed', 'rock', 'coral', 'shell', 'weed'], fx: 'bubble' },
    { id: 'terumbu', name: 'Terumbu Karang', price: 1500, lvl: 3, bonus: 0.05, d: 'Lantai pasir pantai, karang warna-warni, dinding bersisik.',
      fl: ['#e6d6a2', '#d8c690', '#b8a672'], flp: 'sand', wl: ['#2a98a8', '#238a9a'], wlp: 'scale', trim: '#ff9f7a', trimD: '#b0603c', cp: ['#ff8a70', '#ffb090'],
      wt: ['#6ef0e0', '#1496c8'], sd: ['#f4e6b4', '#d8c48c'], rk: ['#7a6a5a', '#a89480', '#d4c4a8'], gl: '#7ff5e4', tint: [255, 252, 244],
      pal: { a: '#ff6a7a', b: '#ffb0a0', c: '#ffd24a', d: '#fff0b0' }, dec: ['coral', 'fan', 'anemone', 'coral', 'shell'], fx: 'bubble' },
    { id: 'kelp', name: 'Hutan Kelp', price: 4000, lvl: 6, bonus: 0.08, d: 'Rimba rumput laut raksasa yang bergoyang pelan.',
      fl: ['#35603c', '#2b5232', '#1c3a24'], flp: 'stone', wl: ['#1c4a3c', '#163c30'], wlp: 'brick', trim: '#8acb7a', trimD: '#3a6a3a', cp: ['#2a7a4a', '#46a864'],
      wt: ['#52c88a', '#0e4a46'], sd: ['#a8b27a', '#7c8a58'], rk: ['#2e3e34', '#4a6256', '#7a9a86'], gl: '#9dffb8', tint: [225, 248, 228],
      pal: { a: '#2a8a44', b: '#5ecb62', c: '#b8e86a', d: '#e8ffb0' }, dec: ['kelp', 'kelp', 'weed', 'rock', 'kelp'], fx: 'bubble' },
    { id: 'sakura', name: 'Sakura Zen', price: 9000, lvl: 10, bonus: 0.12, d: 'Taman Jepang tenang: lentera batu, bonsai, kelopak jatuh.',
      fl: ['#c89a62', '#b88a54', '#8a6438'], flp: 'wood', wl: ['#f2d8dc', '#e8c6cc'], wlp: 'shoji', trim: '#7a4a30', trimD: '#4a2c1c', cp: ['#c43a58', '#e45c78'],
      wt: ['#8adcf0', '#2a78b8'], sd: ['#f0e4c8', '#cdbf9c'], rk: ['#5a5a62', '#868692', '#b4b4c0'], gl: '#ffb8d8', tint: [255, 244, 246],
      pal: { a: '#6a4a38', b: '#9a7458', c: '#ff9ec0', d: '#ffd8e6' }, dec: ['bonsai', 'lantern', 'rock', 'weed', 'bonsai'], fx: 'petal' },
    { id: 'es', name: 'Kristal Es', price: 20000, lvl: 15, bonus: 0.16, d: 'Gua es beku, pilar kristal, salju turun di dalam ruangan.',
      fl: ['#cfe8f6', '#bcdcee', '#8fb8d4'], flp: 'tile', wl: ['#7aa8d0', '#6a98c4'], wlp: 'ice', trim: '#f2fbff', trimD: '#8fb8d4', cp: ['#4a88c8', '#78b0e8'],
      wt: ['#9aeaff', '#2a74b8'], sd: ['#eaf6ff', '#c4dff0'], rk: ['#6a8aae', '#94b4d4', '#cce8fa'], gl: '#bfefff', tint: [232, 244, 255],
      pal: { a: '#78b8e8', b: '#c4ecff', c: '#e8fbff', d: '#ffffff' }, dec: ['spike', 'crystal', 'spike', 'rock', 'spike'], fx: 'snow' },
    { id: 'atlantis', name: 'Istana Atlantis', price: 45000, lvl: 20, bonus: 0.22, d: 'Aula marmer berpilar emas dengan harta karun kuno.',
      fl: ['#e8e4dc', '#d4cfc4', '#a8a090'], flp: 'marble', wl: ['#2c6a9a', '#245a86'], wlp: 'panel', trim: '#ffd860', trimD: '#a07820', cp: ['#2a58a8', '#4c80d8'],
      wt: ['#4ac8f0', '#103c88'], sd: ['#f0e0b0', '#c8b684'], rk: ['#7a7468', '#a8a094', '#d8d0c0'], gl: '#8ce8ff', tint: [250, 250, 255],
      pal: { a: '#d8b440', b: '#ffe888', c: '#40d8e8', d: '#c4fbff' }, dec: ['column', 'castle', 'chest', 'coin', 'column'], fx: 'bubble' },
    { id: 'lava', name: 'Lava Obsidian', price: 100000, lvl: 25, bonus: 0.28, d: 'Batu obsidian hitam dengan retakan lava yang membara.',
      fl: ['#2a2630', '#221e28', '#141018'], flp: 'stone', cracks: true, wl: ['#3a2a30', '#2e2026'], wlp: 'brick', trim: '#ff8a3a', trimD: '#a03a14', cp: ['#a02a18', '#e05a24'],
      wt: ['#f0884a', '#6a1810'], sd: ['#4a3a3a', '#2e2424'], rk: ['#2a2428', '#4a4048', '#7a6c76'], gl: '#ff9a40', tint: [255, 222, 200],
      pal: { a: '#3a3038', b: '#6a5a64', c: '#ff7a20', d: '#ffd060' }, dec: ['spike', 'rock', 'crystal', 'spike', 'rock'], fx: 'ember' },
    { id: 'kristal', name: 'Gua Kristal', price: 250000, lvl: 32, bonus: 0.34, d: 'Gua bawah tanah penuh permata yang berpendar ungu-biru.',
      fl: ['#2a3a58', '#223250', '#18243c'], flp: 'stone', wl: ['#1e2a4a', '#18223e'], wlp: 'crystal', trim: '#a890ff', trimD: '#5a48a8', cp: ['#5a3ab8', '#8a62e8'],
      wt: ['#6ae8e8', '#1a4a98'], sd: ['#a8b8d8', '#7888b0'], rk: ['#2a3450', '#44547a', '#7488b4'], gl: '#8af0ff', tint: [215, 225, 255],
      pal: { a: '#6a58d0', b: '#a890ff', c: '#6af0ff', d: '#d8fcff' }, dec: ['crystal', 'crystal', 'rock', 'crystal'], fx: 'spark' },
    { id: 'neon', name: 'Neon Cyber', price: 600000, lvl: 40, bonus: 0.42, d: 'Ruang kota malam: lantai grid, tabung neon magenta & cyan.',
      fl: ['#14102a', '#1a1438', '#ff3ad8'], flp: 'grid', wl: ['#120c26', '#0e0a1e'], wlp: 'grid', trim: '#ff3ad8', trimD: '#8a1a78', cp: ['#2a1a6a', '#ff3ad8'],
      wt: ['#3af0ff', '#6a1ab8'], sd: ['#2a2050', '#1a1438'], rk: ['#1a1438', '#2e2468', '#5a4ab8'], gl: '#ff5ae0', tint: [190, 180, 240],
      pal: { a: '#2a1a60', b: '#4a2aa0', c: '#ff3ad8', d: '#3af0ff' }, dec: ['neon', 'neon', 'rock', 'neon'], fx: 'spark' },
    { id: 'galaksi', name: 'Galaksi Kosmik', price: 1500000, lvl: 50, bonus: 0.55, d: 'Ruang angkasa: bintang berkelip, nebula, bintang laut kosmik.',
      fl: ['#0e0a2a', '#140e38', '#3a2a7a'], flp: 'space', wl: ['#0a0620', '#0c0828'], wlp: 'star', trim: '#c8b0ff', trimD: '#6a58b0', cp: ['#3a2a8a', '#7a5ae8'],
      wt: ['#8a6af0', '#1a0e60'], sd: ['#3a2a6a', '#2a1e52'], rk: ['#1e1648', '#3a2e78', '#6a58b8'], gl: '#c8a8ff', tint: [200, 190, 245],
      pal: { a: '#4a3aa0', b: '#8a78f0', c: '#ffe27a', d: '#fff6c8' }, dec: ['star', 'crystal', 'star', 'rock', 'star'], fx: 'star' },
    { id: 'candy', name: 'Pelangi Permen', price: 4000000, lvl: 60, bonus: 0.7, d: 'Dunia permen manis: lollipop raksasa, lantai papan catur pink.',
      fl: ['#ffe0ec', '#ffc4dc', '#ff9ac0'], flp: 'tile', wl: ['#ffb8d8', '#ffa4cc'], wlp: 'stripe', trim: '#ffffff', trimD: '#e888b0', cp: ['#6ad8f0', '#ff7ac0'],
      wt: ['#9af0ff', '#c07af0'], sd: ['#fff0c0', '#ffd88a'], rk: ['#c86a98', '#ee90ba', '#ffc4dc'], gl: '#ffb0e8', tint: [255, 246, 252],
      pal: { a: '#ff6ab0', b: '#ffb0d8', c: '#6ad8f0', d: '#fff27a' }, dec: ['candy', 'shell', 'candy', 'coral', 'candy'], fx: 'spark' },
    { id: 'emas', name: 'Istana Emas', price: 12000000, lvl: 70, bonus: 0.9, d: 'Aula sultan bermarmer emas, tirai merah, tumpukan koin.',
      fl: ['#f2e6b4', '#e0cf90', '#b8a050'], flp: 'marble', wl: ['#7a1c2e', '#6a1626'], wlp: 'panel', trim: '#ffd860', trimD: '#a07a1c', cp: ['#a01830', '#d83a54'],
      wt: ['#ffe49a', '#d08a20'], sd: ['#fff0b0', '#e0c070'], rk: ['#8a6a1c', '#c8a030', '#ffe07a'], gl: '#ffe070', tint: [255, 244, 218],
      pal: { a: '#e0b030', b: '#fff08a', c: '#ff5a7a', d: '#ffd0dc' }, dec: ['coin', 'chest', 'column', 'coin', 'shell'], fx: 'spark' },
  ];
  D.AQT = AQT; D.AQTI = {}; AQT.forEach((t) => (D.AQTI[t.id] = t));
  const themeOf = (id) => D.AQTI[id] || AQT[0];
  let VIS = null; // {uid,n,th,sl,aq:[...]} saat mengunjungi akuarium pemain lain
  const AQD = () => (VIS ? VIS.aq : S().aq), SLOTS = () => (VIS ? VIS.sl : S().aqSlots);
  const cur = () => themeOf(VIS ? VIS.th : S().aqTheme);

  /* ---------- fungsi tema di G ---------- */
  G.aqThemeObj = () => cur();
  G.aqBonus = () => 1 + cur().bonus;
  G.aqThemeBuy = function (id) {
    const s = S(), t = D.AQTI[id]; if (!t) return 'none';
    if (s.aqThemes.includes(id)) return 'have';
    if (s.lvl < t.lvl) return 'lvl';
    if (s.coins < t.price) return 'coin';
    s.coins -= t.price; s.aqThemes.push(id); s.aqTheme = id; G.aqCollect && G.aqCollect();
    G.emit('aqtheme', id); G.save(); return 'ok';
  };
  G.aqThemeSet = function (id) {
    const s = S(); if (!D.AQTI[id] || !s.aqThemes.includes(id)) return false;
    G.aqCollect && G.aqCollect(); s.aqTheme = id; G.emit('aqtheme', id); G.save(); return true;
  };

  /* ============================================================
     DEKOR TANGKI (sprite kecil prosedural, di-bake)
     ============================================================ */
  const prism = (r, x, base, w, h, c1, c2, c3) => { r(x, base - h + 2, w, h - 2, c1); r(x + 1, base - h, Math.max(1, w - 2), 2, c1); r(x, base - h + 2, 1, h - 2, c2); r(x + w - 1, base - h + 2, 1, h - 2, c3); r(x + 1, base - h, 1, 2, c2); };
  /* [lebar, tinggi, gambar(r, P, rnd, g, th)] */
  const DEC = {
    rock: [12, 7, (r, P, rnd, g, th) => { const [d, m, l] = th.rk; r(3, 0, 6, 1, OL); r(1, 1, 10, 1, OL); r(0, 2, 12, 4, OL); r(1, 6, 10, 1, OL); r(3, 1, 6, 1, l); r(2, 2, 5, 1, l); r(1, 3, 10, 2, m); r(2, 5, 8, 1, m); r(8, 3, 3, 2, d); r(7, 5, 3, 1, d); }],
    coral: [13, 13, (r, P, rnd) => {
      const br = (x, y, len, ang, dp) => { for (let i = 0; i < len; i++) r(Math.round(x + Math.cos(ang) * i), Math.round(y + Math.sin(ang) * i), 2, 2, dp > 1 ? P.a : P.b); const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len; if (dp > 0) { br(ex, ey, len * 0.72, ang - 0.5 - rnd() * 0.25, dp - 1); br(ex, ey, len * 0.72, ang + 0.5 + rnd() * 0.25, dp - 1); } else r(Math.round(ex), Math.round(ey), 2, 2, P.c); };
      r(4, 11, 5, 2, P.a); br(6, 10, 4, -Math.PI / 2, 2);
    }],
    fan: [13, 11, (r, P) => { r(6, 9, 1, 2, P.a); for (let a = -76; a <= 76; a += 10) { const an = (a - 90) * Math.PI / 180; for (let i = 2; i < 9; i++) r(Math.round(6 + Math.cos(an) * i), Math.round(10 + Math.sin(an) * i), 1, 1, i > 7 ? P.c : (a % 20 === 0 ? P.b : P.a)); } }],
    crystal: [10, 14, (r, P) => { prism(r, 0, 14, 3, 8, P.c, P.d, P.b); prism(r, 3, 14, 4, 14, P.c, P.d, P.b); prism(r, 7, 14, 3, 6, P.c, P.d, P.b); r(4, 4, 1, 4, '#ffffff'); }],
    spike: [10, 13, (r, P) => { const sp = (cx, bw, h) => { for (let i = 0; i < h; i++) { const w = Math.max(1, Math.round(i / h * bw)); r(cx - (w >> 1), 13 - h + i, w, 1, P.a); r(cx - (w >> 1), 13 - h + i, 1, 1, P.d); if (w > 2) r(cx - (w >> 1) + 1, 13 - h + i, 1, 1, P.b); } }; sp(3, 5, 8); sp(7, 6, 13); }],
    chest: [12, 9, (r) => { r(1, 0, 10, 1, OL); r(0, 1, 12, 8, OL); r(1, 1, 10, 3, '#a8683a'); r(1, 2, 10, 1, '#c8844a'); r(1, 4, 10, 4, '#7a4a24'); r(5, 3, 2, 3, '#ffd24a'); r(5, 4, 2, 1, '#fff08a'); r(1, 4, 10, 1, '#ffd24a'); r(2, 8, 8, 1, '#5a3418'); }],
    castle: [16, 16, (r, P, rnd, g, th) => { const [d, m, l] = [mix(P.a, '#000', 0.25), P.a, P.b]; r(0, 4, 5, 12, OL); r(11, 4, 5, 12, OL); r(4, 8, 8, 8, OL); r(1, 1, 3, 3, OL); r(12, 1, 3, 3, OL); r(1, 5, 3, 11, m); r(12, 5, 3, 11, m); r(5, 9, 6, 7, m); r(1, 5, 1, 11, l); r(12, 5, 1, 11, l); r(5, 9, 1, 7, l); r(1, 2, 1, 2, m); r(3, 2, 1, 2, m); r(12, 2, 1, 2, m); r(14, 2, 1, 2, m); r(6, 6, 4, 3, OL); r(7, 5, 2, 1, OL); r(7, 7, 2, 2, P.c); r(7, 12, 2, 4, OL); r(2, 8, 1, 2, P.c); r(13, 8, 1, 2, P.c); r(2, 12, 1, 2, d); r(13, 12, 1, 2, d); r(8, 0, 1, 5, '#caa860'); r(9, 0, 3, 2, P.c); }],
    lantern: [9, 15, (r, P, rnd, g, th) => { const [d, m, l] = th.rk; r(2, 13, 5, 2, OL); r(3, 12, 3, 1, m); r(3, 6, 3, 6, OL); r(4, 7, 1, 5, m); r(1, 3, 7, 4, OL); r(2, 4, 5, 2, P.c); r(3, 4, 3, 1, '#fff6c0'); r(0, 1, 9, 2, OL); r(1, 0, 7, 1, OL); r(1, 1, 7, 1, P.a); r(3, 0, 3, 1, P.b); }],
    column: [9, 18, (r) => { r(1, 4, 7, 14, OL); r(0, 15, 9, 3, OL); r(1, 5, 5, 11, '#f0ece2'); r(6, 5, 2, 11, '#c8c2b2'); r(2, 5, 1, 11, '#fffcf4'); r(1, 16, 7, 2, '#d8d2c4'); r(2, 4, 1, 1, OL); r(5, 3, 2, 1, OL); r(1, 4, 3, 1, '#f0ece2'); r(5, 4, 3, 1, '#c8c2b2'); r(3, 9, 1, 3, '#b8b2a2'); }],
    shell: [9, 6, (r, P) => { r(1, 5, 7, 1, OL); r(0, 3, 9, 2, OL); r(1, 1, 7, 2, OL); r(3, 0, 3, 1, OL); r(1, 3, 7, 2, P.c); r(2, 2, 5, 1, P.d); r(4, 1, 1, 4, P.a); r(2, 2, 1, 3, P.a); r(6, 2, 1, 3, P.a); r(1, 5, 7, 1, P.a); }],
    star: [9, 9, (r, P) => { for (let k = 0; k < 5; k++) { const an = (k * 72 - 90) * Math.PI / 180; for (let i = 1; i <= 4; i++) r(Math.round(4 + Math.cos(an) * i), Math.round(4 + Math.sin(an) * i), 1, 1, i > 3 ? P.d : P.c); } r(3, 3, 3, 3, P.c); r(4, 4, 1, 1, P.a); r(3, 3, 1, 1, P.d); }],
    neon: [5, 14, (r, P) => { r(1, 0, 3, 13, mix(P.c, '#000000', 0.5)); r(2, 0, 1, 13, P.c); r(2, 1, 1, 11, '#ffffff'); r(0, 13, 5, 1, OL); r(1, 12, 3, 1, P.d); }],
    candy: [9, 16, (r, P) => { r(4, 8, 1, 8, '#ffffff'); r(4, 10, 1, 1, P.a); r(4, 13, 1, 1, P.a); const cx = 4, cy = 4; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, y); if (d <= 4.2) { const ang = Math.atan2(y, x); const sw = (Math.floor((ang + 3.1416) / 6.2832 * 6 + d * 0.9) % 3 + 3) % 3; r(cx + x, cy + y, 1, 1, d > 3.4 ? OL : [P.a, P.b, P.c][sw]); } } }],
    coin: [13, 6, (r) => { r(5, 0, 3, 1, '#a07a1c'); r(3, 1, 7, 1, '#a07a1c'); r(1, 2, 11, 1, '#a07a1c'); r(0, 3, 13, 3, '#a07a1c'); r(5, 1, 3, 1, '#ffd860'); r(3, 2, 7, 1, '#ffd860'); r(1, 3, 11, 2, '#f0b830'); r(2, 5, 9, 1, '#d09820'); r(4, 2, 2, 1, '#fff6b0'); r(8, 3, 2, 1, '#fff6b0'); r(2, 4, 1, 1, '#fff6b0'); }],
    bonsai: [14, 15, (r, P) => { r(3, 11, 8, 4, OL); r(4, 11, 6, 3, '#8a5a38'); r(4, 11, 6, 1, '#a8744c'); r(6, 6, 2, 5, '#5a3a24'); r(5, 8, 1, 1, '#5a3a24'); r(8, 7, 1, 1, '#5a3a24'); [[1, 3, 6, 4], [7, 2, 6, 4], [4, 0, 6, 4]].forEach(([x, y, w, h]) => { r(x, y + 1, w, h - 1, P.c); r(x + 1, y, w - 2, h + 1, P.c); r(x + 1, y + 1, 2, 1, P.d); r(x + w - 2, y + h - 1, 1, 1, mix(P.c, '#000000', 0.25)); }); }],
    anemone: [11, 9, (r, P) => { r(3, 7, 5, 2, P.a); r(4, 6, 3, 1, P.a); for (let k = 0; k < 7; k++) { const x = 1 + k * 1.5, h = 3 + (k % 3); for (let i = 0; i < h; i++) r(Math.round(x + (k - 3) * i * 0.18), 6 - i, 1, 1, i === h - 1 ? P.c : P.b); } }],
  };
  const decCache = new Map();
  function decSprite(th, name, v) {
    const key = th.id + '|' + name + '|' + v; let s = decCache.get(key); if (s) return s;
    const d = DEC[name]; const [c, g] = mk(d[0], d[1]); const rnd = PA.rng(key);
    d[2]((x, y, w, h, col) => rect(g, x, y, w, h, col), th.pal, rnd, g, th);
    decCache.set(key, c); return c;
  }

  /* ikan di tangki: kanvas berskala (lembut) */
  const fcache = new Map();
  function fishFrame(spr, k, fr) {
    const kk = Math.round(k * 20) / 20, key = spr.key + '|' + (spr.mut || '') + '|' + kk + '|' + fr;
    let c = fcache.get(key); if (c) return c;
    const src = spr.frames[fr % spr.frames.length];
    const w = Math.max(1, Math.round(spr.w * kk)), h = Math.max(1, Math.round(spr.h * kk));
    if (kk === 1 && !PA.hdSprite) c = src; else { c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(PA.hdSprite ? PA.hdSprite(src) : src, 0, 0, w, h); }
    fcache.set(key, c); return c;
  }
  const KGP = [[0.01, 14], [0.1, 20], [1, 30], [10, 46], [100, 70], [1000, 104]];
  function fishLenPx(it) { // panjang ikan di kolam raksasa (px) menurut bobot; ukuran Giant dst membesarkan lagi
    const kg = Math.max(0.01, it.kg || 0.01); let L = KGP[KGP.length - 1][1];
    for (let i = 1; i < KGP.length; i++) if (kg <= KGP[i][0]) { const [k0, l0] = KGP[i - 1], [k1, l1] = KGP[i]; L = l0 + (l1 - l0) * (Math.log(kg / k0) / Math.log(k1 / k0)); break; }
    const sc = it.size && D.MI[it.size] ? D.MI[it.size].sc : 1; if (sc > 1) L *= Math.min(2.4, Math.sqrt(sc));
    return Math.min(150, L);
  }
  const glowCache = {};
  function glowC(col, rw, rh) {
    const key = col + '|' + rw + '|' + rh; if (glowCache[key]) return glowCache[key];
    const [c, g] = mk(rw * 2, rh * 2); g.imageSmoothingEnabled = true;
    const rgb = h2r(col);
    g.save(); g.scale(1, rh / rw);
    const gr = g.createRadialGradient(rw, rw, 0, rw, rw, rw);
    gr.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.55)`); gr.addColorStop(0.5, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.2)`); gr.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, rw * 2, rw * 2); g.restore();
    glowCache[key] = c; return c;
  }

  /* ============================================================
     KOLAM RAKSASA — satu akuarium besar di tengah ruangan, jembatan kaca
     membelah kolam (utara-selatan & barat-timur). Semua ikan berenang bebas.
     ============================================================ */
  const poolCache = new Map();
  function poolBase(th) {
    let r = poolCache.get(th.id); if (r) return r;
    const [c, g] = mk(PW, PH), rnd = PA.rng('pool' + th.id), blades = [];
    const bands = 12;
    for (let i = 0; i < bands; i++) rect(g, 0, Math.round(i * PH / bands), PW, Math.ceil(PH / bands) + 1, mix(th.wt[0], th.wt[1], i / (bands - 1)));
    for (let i = 1; i < bands; i++) { const yy = Math.round(i * PH / bands); for (let x = (i & 1); x < PW; x += 2) rect(g, x, yy - 1, 1, 1, mix(th.wt[0], th.wt[1], (i - 0.5) / (bands - 1))); }
    const inBridge = (x, y, m) => Math.abs(x - (CX - PX)) < 16 + m || Math.abs(y - (BY - PY)) < 16 + m;
    // hamparan pasir dasar (tembus air)
    g.globalAlpha = 0.55;
    for (let i = 0; i < 30; i++) { const x = rnd() * PW, y = PH * (0.25 + rnd() * 0.75), rx = 26 + rnd() * 60, ry = 8 + rnd() * 20; g.fillStyle = rnd() < 0.5 ? th.sd[0] : th.sd[1]; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); g.fill(); }
    g.globalAlpha = 1;
    for (let i = 0; i < 900; i++) rect(g, Math.floor(rnd() * PW), Math.floor(rnd() * PH), 1, 1, rnd() < 0.5 ? th.sd[1] : mix(th.sd[0], '#ffffff', 0.3));
    // dekor besar tersebar (skala 1-3x), dihindari area jembatan
    const names = th.dec.filter((n) => n !== 'weed' && n !== 'kelp'), plant = th.dec.filter((n) => n === 'weed' || n === 'kelp');
    const quads = [[0, 0], [1, 0], [0, 1], [1, 1]];
    quads.forEach(([qx, qy], qi) => {
      const x0 = qx ? CX - PX + 22 : 10, x1 = qx ? PW - 10 : CX - PX - 22, y0 = qy ? BY - PY + 22 : 10, y1 = qy ? PH - 8 : BY - PY - 22;
      for (let k = 0; k < 9; k++) {
        const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), name = names.length ? names[(k + qi) % names.length] : 'rock';
        if (k % 3 === 2 && plant.length) { const kelp = plant[0] === 'kelp' || rnd() < 0.4; for (let b = 0; b < 3; b++) blades.push({ x: x - 4 + b * 4, y: y + 4, h: kelp ? 16 + Math.floor(rnd() * 16) : 8 + Math.floor(rnd() * 8), ph: rnd() * 6.28, amp: kelp ? 3 : 1.8, c1: th.pal.a, c2: th.pal.b }); continue; }
        const sp = decSprite(th, name, (k + qi) % 3), sc = k === 0 ? 3 : k % 4 === 1 ? 2 : 1;
        g.globalAlpha = 0.18; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, y + 1, sp.width * sc * 0.5, 2 * sc, 0, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        g.drawImage(sp, Math.round(x - sp.width * sc / 2), Math.round(y - sp.height * sc), sp.width * sc, sp.height * sc);
      }
    });
    void inBridge;
    // gelap di tepi (kedalaman)
    const vg = g.createRadialGradient(PW / 2, PH / 2, PH * 0.3, PW / 2, PH / 2, PW * 0.62); vg.addColorStop(0, 'rgba(0,20,40,0)'); vg.addColorStop(1, 'rgba(0,20,40,.38)'); g.fillStyle = vg; g.fillRect(0, 0, PW, PH);
    r = { c, blades }; poolCache.set(th.id, r); return r;
  }
  const brCache = new Map();
  function bridgeC(th, vert) {
    const key = th.id + (vert ? 'v' : 'h'); let c = brCache.get(key); if (c) return c;
    const len = vert ? PH + 22 : PW + 12, w = 28, [cv, g] = mk(vert ? w : len, vert ? len : w);
    const R = (x, y, ww, hh, col) => (vert ? rect(g, y === undefined ? 0 : y, x, hh, ww, col) : rect(g, x, y, ww, hh, col));
    void R;
    g.globalAlpha = 0.16; g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); g.globalAlpha = 1;
    // papan kaca & rel
    const line = (a, b, col, al) => { g.globalAlpha = al == null ? 1 : al; g.fillStyle = col; if (vert) g.fillRect(a, 0, b, len); else g.fillRect(0, a, len, b); g.globalAlpha = 1; };
    for (let i = 10; i < len - 4; i += 12) { g.globalAlpha = 0.3; g.fillStyle = th.trimD; if (vert) g.fillRect(2, i, w - 4, 1); else g.fillRect(i, 2, 1, w - 4); g.globalAlpha = 1; }
    line(0, 2, OL); line(2, 2, th.trim); line(3, 1, mix(th.trim, '#ffffff', 0.5)); line(w - 2, 2, OL); line(w - 4, 2, th.trim);
    for (let i = 4; i < len - 2; i += 40) { g.fillStyle = OL; if (vert) { g.fillRect(0, i, 5, 4); g.fillRect(w - 5, i, 5, 4); } else { g.fillRect(i, 0, 4, 5); g.fillRect(i, w - 5, 4, 5); } g.fillStyle = th.gl; if (vert) { g.fillRect(1, i + 1, 3, 2); g.fillRect(w - 4, i + 1, 3, 2); } else { g.fillRect(i + 1, 1, 2, 3); g.fillRect(i + 1, w - 4, 2, 3); } }
    brCache.set(key, cv); return cv;
  }
  const fp = []; // posisi ikan terakhir digambar (untuk label)
  function drawPool(ctx, ox, oy, T, W, H, th) {
    const base = poolBase(th), x = ox + PX, y = oy + PY;
    if (x > W + 20 || y > H + 20 || x + PW < -20 || y + PH < -20) { fp.length = 0; return; }
    ctx.drawImage(base.c, x, y);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, PW, PH); ctx.clip();
    // rumput laut bergoyang
    for (const b of base.blades) for (let r = 0; r < b.h; r++) { const k = r / b.h; ctx.fillStyle = (r & 3) === 3 ? b.c2 : b.c1; ctx.fillRect(x + b.x + Math.round(Math.sin(T * 1.4 + b.ph + r * 0.25) * b.amp * k), y + b.y - r, 2, 1); }
    // kawanan ikan hias
    for (let sc = 0; sc < 4; sc++) {
      const sp = 0.09 + sc * 0.03, ph = sc * 1.9, lx = PW / 2 + Math.sin(T * sp + ph) * (PW * 0.42), ly = PH / 2 + Math.sin(T * sp * 1.6 + ph * 2) * (PH * 0.36), dir = Math.cos(T * sp + ph) >= 0;
      for (let i = 0; i < 7; i++) {
        const o = i * 0.35, fx = lx - (dir ? 1 : -1) * (i % 3) * 5 + Math.sin(T * 2 + i * 1.3) * 3, fy = ly + (i - 3) * 3 + Math.sin(T * 1.6 + i * 2.1 + sc) * 2.5;
        ctx.fillStyle = (i + sc) % 3 === 0 ? th.pal.c : (i & 1 ? th.gl : th.pal.b); const px = Math.round(x + fx), py = Math.round(y + fy);
        ctx.fillRect(px, py, 3, 1); ctx.fillRect(px + (dir ? -1 : 3), py - ((T * 6 + i) & 1 ? 1 : 0), 1, 2); ctx.fillStyle = '#fff'; ctx.fillRect(px + (dir ? 2 : 0), py, 1, 1); void o;
      }
    }
    // ikan tangkapan
    const aq = AQD(), sl = SLOTS(); fp.length = 0;
    for (let i = 0; i < Math.min(sl, aq.length); i++) {
      const it = aq[i], f = it && D.FI[it.id]; if (!f) continue;
      const spr = PA.fishSprite(f, it.mut || null), len = fishLenPx(it), k = Math.min(3, len / Math.max(spr.w, spr.h)), fw = spr.w * k, fh = spr.h * k;
      const sd = hsh(it.id + i), sp = 0.07 + sd * 0.09, ph = sd * 6.28, ph2 = hsh('y' + it.id + i) * 6.28;
      const ax = Math.max(4, PW / 2 - fw / 2 - 10), ay = Math.max(4, PH / 2 - fh / 2 - 8);
      const fx = x + PW / 2 + Math.sin(T * sp + ph) * ax, fy = y + PH / 2 + Math.sin(T * sp * 1.43 + ph2) * ay * (0.92 + 0.08 * Math.sin(T * 0.3 + ph)), right = Math.cos(T * sp + ph) >= 0;
      fp.push({ i, x: fx - ox, y: fy - oy, fw, fh });
      const ri = f.ri || 0, rc = D.RAR[ri] ? D.RAR[ri].color : '#fff';
      if (ri >= 5) { ctx.globalAlpha = 0.12 + 0.07 * Math.sin(T * 3 + ph) + (ri >= 9 ? 0.1 : 0); ctx.fillStyle = rc; ctx.beginPath(); ctx.ellipse(fx, fy, fw * 0.7 + 4, fh * 0.8 + 4, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.globalAlpha = 0.16; ctx.fillStyle = '#001018'; ctx.beginPath(); ctx.ellipse(fx + 3, fy + fh * 0.45 + 3, fw * 0.42, fh * 0.2, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
      const fr = fishFrame(spr, k, Math.floor(T * 15 + ph * 2) % spr.frames.length);
      ctx.save(); ctx.translate(Math.round(fx), Math.round(fy)); if (!right) ctx.scale(-1, 1); ctx.drawImage(fr, -(fr.width >> 1), -(fr.height >> 1)); ctx.restore();
      if (ri >= 5) for (let q = 0; q < 3; q++) { const v = (T * 0.7 + q * 0.33 + ph) % 1; ctx.globalAlpha = Math.sin(v * 3.1416); ctx.fillStyle = rc; ctx.fillRect(Math.round(fx + Math.sin(ph + q * 2.1) * fw * 0.5), Math.round(fy - fh * 0.3 - v * 9), 1, 1); } ctx.globalAlpha = 1;
    }
    // gelembung naik
    ctx.fillStyle = '#e8ffff';
    for (let i = 0; i < 46; i++) { const v = (T * (0.1 + hsh('b' + i) * 0.08) + hsh('bv' + i)) % 1, bx = x + 8 + hsh('bx' + i) * (PW - 16) + Math.sin(T * 1.7 + i) * 1.2; ctx.globalAlpha = 0.7 * Math.sin(v * 3.1416) + 0.05; ctx.fillRect(Math.round(bx), Math.round(y + PH - 6 - v * (PH - 10)), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1); }
    // cahaya menembus air (kaustik)
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.05; ctx.fillStyle = th.gl;
    for (let k = 0; k < 16; k++) { const x0 = ((T * 5 + k * 41) % (PW + 80)) - 40; for (let yy = 0; yy < PH; yy += 2) ctx.fillRect(Math.round(x + x0 - yy * 0.45), y + yy, 5 + (k & 3), 2); }
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#fff';
    for (let i = 0; i < 34; i++) { const v = Math.sin(T * (0.8 + hsh('s' + i)) + i * 3.3); if (v > 0.55) ctx.fillRect(Math.round(x + hsh('sx' + i) * PW), Math.round(y + hsh('sy' + i) * PH), 2, 1); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.restore();
    // jembatan kaca
    ctx.drawImage(bridgeC(th, false), x - 6, y + (BY - PY) - 14);
    ctx.drawImage(bridgeC(th, true), x + (CX - PX) - 14, y - 6);
    // permata di persimpangan
    const cxs = x + CX - PX, cys = y + BY - PY; ctx.fillStyle = OL; ctx.fillRect(cxs - 5, cys - 5, 10, 10); ctx.fillStyle = th.trim; ctx.fillRect(cxs - 4, cys - 4, 8, 8); ctx.fillStyle = th.gl; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(T * 2); ctx.fillRect(cxs - 2, cys - 2, 4, 4); ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.fillRect(cxs - 1, cys - 1, 1, 1);
  }

  /* ============================================================
     BAKE RUANGAN (lantai, dinding, karpet, pintu, bingkai tangki)
     ============================================================ */
  const CX = RW / 2, CON = { x: CX - 132, y: 352 }, PAN = { x: CX + 132, y: 352 }, CARP = CX - 16;
  const SOL = [];                                // kotak padat [x,y,w,h] (koordinat kaki)
  const DECO = [];                               // perabot (benda y-sorted)
  { const L = CX - 14, R = CX + 14, T1 = BY - 14, B1 = BY + 14; // empat sisi kolam padat; dua jembatan bisa dilewati
    SOL.push([PX, PY, L - PX, T1 - PY], [R, PY, PX + PW - R, T1 - PY], [PX, B1, L - PX, PY + PH - B1], [R, B1, PX + PW - R, PY + PH - B1]); }
  SOL.push([CON.x - 14, CON.y - 9, 28, 10], [PAN.x - 14, PAN.y - 9, 28, 10]);
  [[34, 150], [702, 150], [34, 260], [702, 260], [120, 342 + 30], [616, 342 + 30]].forEach(([x, y]) => { SOL.push([x - 15, y - 6, 30, 7]); DECO.push({ k: 'bench', x, y }); });
  [[20, 76], [716, 76], [20, 384], [716, 384], [CX - 62, 336], [CX + 62, 336], [34, 205], [702, 205]].forEach(([x, y]) => { SOL.push([x - 5, y - 4, 10, 6]); DECO.push({ k: 'plant', x, y }); });

  function floorBake(g, th, rnd) {
    const [a, b, d] = th.fl, y0 = WALLH;
    rect(g, 0, y0, RW, RH - y0, a);
    switch (th.flp) {
      case 'wood':
        for (let y = y0, row = 0; y < RH; y += 8, row++) { let x = -((row * 37) % 48); while (x < RW) { const w = 40 + ((row * 13 + x + 480) & 15), sh = rnd(); rect(g, x, y, w, 8, sh < 0.33 ? a : sh < 0.66 ? b : mix(a, b, 0.5)); rect(g, x, y, w, 1, mix(a, '#ffffff', 0.12)); rect(g, x + w - 1, y, 1, 8, d); if (rnd() < 0.4) rect(g, x + 4 + Math.floor(rnd() * (w - 10)), y + 3 + Math.floor(rnd() * 3), 4, 1, mix(a, d, 0.5)); x += w; } rect(g, 0, y + 7, RW, 1, d); }
        break;
      case 'tile': case 'marble':
        for (let y = y0, j = 0; y < RH; y += 16, j++) for (let x = 0, i = 0; x < RW; x += 16, i++) {
          const base = (i + j) & 1 ? b : a; rect(g, x, y, 16, 16, base); rect(g, x, y, 16, 1, mix(base, '#ffffff', 0.18)); rect(g, x, y, 1, 16, mix(base, '#ffffff', 0.1)); rect(g, x, y + 15, 16, 1, d); rect(g, x + 15, y, 1, 16, d);
          if (th.flp === 'marble' && rnd() < 0.5) { const vx = x + 2 + Math.floor(rnd() * 8), vy = y + 2 + Math.floor(rnd() * 8); for (let s = 0; s < 8; s++) rect(g, vx + s, vy + (s >> 1) + (s > 4 ? 1 : 0), 1, 1, mix(base, d, 0.55)); }
          if (th.flp === 'tile' && ((i + j) & 1) && rnd() < 0.3) rect(g, x + 3 + Math.floor(rnd() * 8), y + 3 + Math.floor(rnd() * 8), 2, 1, '#ffffff');
        }
        break;
      case 'sand':
        for (let i = 0; i < 1500; i++) rect(g, Math.floor(rnd() * RW), y0 + Math.floor(rnd() * (RH - y0)), 1, 1, rnd() < 0.5 ? b : d);
        for (let y = y0 + 6; y < RH; y += 10) for (let x = Math.floor(rnd() * 20); x < RW; x += 26 + Math.floor(rnd() * 14)) rect(g, x, y, 6, 1, mix(a, '#ffffff', 0.3));
        for (let i = 0; i < 26; i++) { const x = Math.floor(rnd() * RW), y = y0 + 6 + Math.floor(rnd() * (RH - y0 - 8)); rect(g, x, y, 4, 3, mix(th.pal.b, '#ffffff', 0.2)); rect(g, x + 1, y + 1, 2, 1, th.pal.c); }
        break;
      case 'stone':
        for (let y = y0, row = 0; y < RH; y += 12, row++) { let x = -(row * 11 % 24); while (x < RW) { const w = 22 + Math.floor(rnd() * 12), base = rnd() < 0.5 ? a : b; rect(g, x, y, w, 12, base); rect(g, x, y, w, 1, mix(base, '#ffffff', 0.12)); rect(g, x + w - 1, y, 1, 12, d); for (let k = 0; k < 4; k++) rect(g, x + 2 + Math.floor(rnd() * (w - 4)), y + 2 + Math.floor(rnd() * 8), 1, 1, mix(base, '#ffffff', 0.2)); x += w; } rect(g, 0, y + 11, RW, 1, d); }
        if (th.cracks) for (let k = 0; k < 14; k++) { let x = Math.floor(rnd() * RW), y = y0 + 4 + Math.floor(rnd() * (RH - y0 - 8)); const len = 6 + Math.floor(rnd() * 14); for (let s = 0; s < len; s++) { rect(g, x - 1, y - 1, 3, 3, 'rgba(255,90,20,.18)'); rect(g, x, y, 1, 1, s % 3 ? '#ff7a20' : '#ffd060'); x += rnd() < 0.5 ? 1 : 0; y += rnd() < 0.55 ? 1 : (rnd() < 0.5 ? -1 : 0); x += 1; } }
        break;
      case 'grid':
        for (let y = y0, j = 0; y < RH; y += 16, j++) for (let x = 0, i = 0; x < RW; x += 16, i++) { rect(g, x, y, 16, 16, (i + j) & 1 ? b : a); }
        g.globalAlpha = 0.16; for (let y = y0; y < RH; y += 16) { rect(g, 0, y - 1, RW, 3, d); } for (let x = 0; x < RW; x += 16) rect(g, x - 1, y0, 3, RH - y0, d); g.globalAlpha = 0.65;
        for (let y = y0; y < RH; y += 16) rect(g, 0, y, RW, 1, d); for (let x = 0; x < RW; x += 16) rect(g, x, y0, 1, RH - y0, d); g.globalAlpha = 1;
        for (let y = y0; y < RH; y += 16) for (let x = 0; x < RW; x += 16) rect(g, x - 1, y - 1, 3, 3, th.pal.d);
        break;
      case 'space':
        for (let i = 0; i < 9; i++) { const x = rnd() * RW, y = y0 + rnd() * (RH - y0), r = 24 + rnd() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, i % 2 ? 'rgba(120,70,220,.35)' : 'rgba(220,80,180,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
        for (let i = 0; i < 220; i++) rect(g, Math.floor(rnd() * RW), y0 + Math.floor(rnd() * (RH - y0)), 1, 1, rnd() < 0.2 ? '#fff6c8' : rnd() < 0.5 ? '#b8a8ff' : '#ffffff');
        for (let y = y0; y < RH; y += 24) rect(g, 0, y, RW, 1, 'rgba(160,140,255,.12)'); for (let x = 0; x < RW; x += 24) rect(g, x, y0, 1, RH - y0, 'rgba(160,140,255,.12)');
        break;
    }
    for (let i = 0; i < 7; i++) { g.globalAlpha = 0.3 - i * 0.042; rect(g, 0, y0 + i, RW, 1, '#000000'); } g.globalAlpha = 1;
  }
  function wallBake(g, th, rnd) {
    const [a, b] = th.wl, H = WALLH;
    rect(g, 0, 0, RW, H, a);
    switch (th.wlp) {
      case 'panel':
        for (let x = 0; x < RW; x += 8) rect(g, x, 0, 1, 34, b);
        rect(g, 0, 34, RW, 2, th.trim); rect(g, 0, 36, RW, 1, th.trimD);
        for (let x = 4; x < RW - 14; x += 28) { rect(g, x, 39, 22, 9, b); rect(g, x + 1, 40, 20, 7, a); rect(g, x, 39, 22, 1, mix(a, '#ffffff', 0.22)); rect(g, x + 1, 47, 20, 1, mix(b, '#000000', 0.2)); }
        break;
      case 'brick':
        for (let y = 0, r = 0; y < H; y += 6, r++) { rect(g, 0, y + 5, RW, 1, b); for (let x = (r & 1) * 8; x < RW; x += 16) { rect(g, x + 15, y, 1, 5, b); if (rnd() < 0.3) rect(g, x + 1, y + 1, 14, 3, mix(a, '#ffffff', 0.08)); } }
        break;
      case 'scale':
        for (let y = 0, r = 0; y < H; y += 6, r++) for (let x = (r & 1) * 6 - 6; x < RW; x += 12) { rect(g, x + 3, y, 6, 1, b); rect(g, x + 1, y + 1, 2, 1, b); rect(g, x + 9, y + 1, 2, 1, b); rect(g, x, y + 2, 1, 3, b); rect(g, x + 11, y + 2, 1, 3, b); rect(g, x + 4, y + 2, 4, 1, mix(a, '#ffffff', 0.14)); }
        break;
      case 'shoji':
        for (let x = 0; x < RW; x += 16) rect(g, x, 0, 2, H - 6, th.trim); for (const y of [12, 24, 36]) rect(g, 0, y, RW, 2, th.trim);
        for (let i = 0; i < 40; i++) rect(g, Math.floor(rnd() * RW), Math.floor(rnd() * 44), 3, 1, mix(a, '#ffffff', 0.4));
        for (let i = 0; i < 16; i++) { const x = Math.floor(rnd() * RW), y = 4 + Math.floor(rnd() * 36); rect(g, x, y, 2, 1, th.pal.c); rect(g, x + 1, y + 1, 1, 1, th.pal.d); }
        break;
      case 'ice': case 'crystal':
        for (let x = -12; x < RW; x += 24) { g.fillStyle = b; g.beginPath(); g.moveTo(x, H); g.lineTo(x + 12 + (th.wlp === 'crystal' ? Math.floor(rnd() * 8 - 4) : 0), th.wlp === 'crystal' ? Math.floor(rnd() * 14) : 4); g.lineTo(x + 24, H); g.fill(); g.fillStyle = mix(b, th.pal.c || '#ffffff', 0.35); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x + 12, H); g.lineTo(x + 12, 6); g.lineTo(x + 24, H); g.fill(); g.globalAlpha = 1; rect(g, x + 12, 8, 1, H - 14, mix(b, '#ffffff', 0.5)); }
        break;
      case 'grid':
        for (let x = 0; x < RW; x += 16) rect(g, x, 0, 1, H, mix(a, th.trim, 0.3)); for (let y = 0; y < H; y += 16) rect(g, 0, y + 6, RW, 1, mix(a, th.trim, 0.3));
        for (let i = 0; i < 30; i++) rect(g, Math.floor(rnd() * RW / 4) * 4, 8 + Math.floor(rnd() * 34), 2, 2, rnd() < 0.5 ? th.pal.c : th.pal.d);
        break;
      case 'star':
        for (let i = 0; i < 4; i++) { const x = rnd() * RW, y = rnd() * H, r = 30 + rnd() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, i % 2 ? 'rgba(130,80,230,.35)' : 'rgba(230,90,170,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
        for (let i = 0; i < 90; i++) rect(g, Math.floor(rnd() * RW), Math.floor(rnd() * 46), 1, 1, rnd() < 0.25 ? '#fff6c8' : '#ffffff');
        break;
      case 'stripe':
        for (let x = 0; x < RW; x += 8) rect(g, x, 0, 8, H, (x >> 3) & 1 ? b : a);
        for (let x = 0; x < RW; x += 16) rect(g, x + 3, 12 + (x & 8), 2, 2, '#ffffff');
        break;
    }
    rect(g, 0, 0, RW, 3, th.trim); rect(g, 0, 3, RW, 1, th.trimD);
    rect(g, 0, H - 6, RW, 6, th.trimD); rect(g, 0, H - 6, RW, 1, th.trim);
    // jendela panorama ke kolam (hiasan)
    for (let i = 0; i < 6; i++) {
      const x0 = 30 + i * 118, cx = x0 + 30;
      rect(g, x0 - 3, 10, 66, 38, OL); rect(g, x0 - 2, 11, 64, 36, th.trim); rect(g, x0 - 1, 12, 62, 34, th.trimD); rect(g, x0, 13, 60, 32, OL);
      for (let j = 0; j < 8; j++) rect(g, x0 + 1, 14 + j * 4, 58, 4, mix(th.wt[0], th.wt[1], j / 7));
      for (let k = 0; k < 4; k++) { g.globalAlpha = 0.1; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x0 + 8 + k * 14, 14); g.lineTo(x0 + 14 + k * 14, 14); g.lineTo(x0 + 6 + k * 14, 44); g.lineTo(x0 + 2 + k * 14, 44); g.fill(); g.globalAlpha = 1; }
      rect(g, x0 + 1, 41, 58, 3, th.sd[0]); rect(g, x0 + 10 + (i % 3) * 8, 36, 3, 5, th.pal.a); rect(g, x0 + 38, 35, 4, 6, th.pal.c); rect(g, cx - 8 + (i & 1) * 6, 24, 4, 1, th.gl); rect(g, cx - 4 + (i & 1) * 6, 23, 1, 3, th.gl);
      rect(g, x0 - 3, 10, 66, 1, mix(th.trim, '#ffffff', 0.5)); rect(g, x0 - 4, 48, 68, 3, th.trim); rect(g, x0 - 4, 51, 68, 2, th.trimD);
    }
    for (let i = 0; i < 7; i++) rect(g, 0, H + i, RW, 1, 'rgba(0,0,0,' + (0.3 - i * 0.04).toFixed(2) + ')');
  }
  function bakeRoom(th) {
    const [c, g] = mk(RW, RH), rnd = PA.rng('aqroom' + th.id);
    floorBake(g, th, rnd); wallBake(g, th, rnd);
    // karpet
    const [c1, c2] = th.cp;
    const CY0 = PY + PH + 4; rect(g, CARP, CY0, 32, RH - CY0, c1); rect(g, CARP, CY0, 2, RH - CY0, c2); rect(g, CARP + 30, CY0, 2, RH - CY0, c2); rect(g, CARP + 4, CY0, 1, RH - CY0, th.trim); rect(g, CARP + 27, CY0, 1, RH - CY0, th.trim);
    // karpet panjang di tepi atas & bawah kolam
    rect(g, PX - 14, CY0 + 2, PW + 28, 1, th.trimD); rect(g, 0, 56, 0, 0, c1);
    for (let y = CY0 + 8; y < RH - 6; y += 12) { rect(g, CARP + 13, y, 6, 1, c2); rect(g, CARP + 15, y - 2, 2, 5, c2); rect(g, CARP + 14, y - 1, 4, 3, c2); }
    for (let x = CARP; x < CARP + 32; x += 3) rect(g, x, CY0 - 2, 2, 2, th.trim);
    // pintu & keset
    const DY = RH - 16; rect(g, CARP - 8, DY, 48, 16, mix(c1, '#000000', 0.45)); rect(g, CARP - 8, DY, 48, 1, th.trim); rect(g, CARP - 8, DY, 1, 16, th.trim); rect(g, CARP + 39, DY, 1, 16, th.trim);
    for (let i = 0; i < 5; i++) rect(g, CARP + 8 + i, DY + 4 + i, 16 - i * 2, 1, th.trim);
    rect(g, CARP - 10, DY - 6, 5, 22, th.trimD); rect(g, CARP + 37, DY - 6, 5, 22, th.trimD); rect(g, CARP - 10, DY - 6, 5, 2, th.trim); rect(g, CARP + 37, DY - 6, 5, 2, th.trim);
    // bingkai kolam raksasa (batu + trim), kaca di tepi
    rect(g, PX - 8, PY - 8, PW + 16, PH + 16, OL); rect(g, PX - 7, PY - 7, PW + 14, PH + 14, th.trimD); rect(g, PX - 6, PY - 6, PW + 12, PH + 12, th.trim); rect(g, PX - 6, PY - 6, PW + 12, 1, mix(th.trim, '#ffffff', 0.5));
    rect(g, PX - 3, PY - 3, PW + 6, PH + 6, OL); rect(g, PX - 2, PY - 2, PW + 4, PH + 4, mix(th.gl, '#ffffff', 0.3));
    for (let i = 0; i < PW + 16; i += 24) { rect(g, PX - 8 + i, PY - 8, 2, 2, mix(th.trim, '#ffffff', 0.6)); rect(g, PX - 8 + i, PY + PH + 6, 2, 2, th.trimD); }
    for (let i = 0; i < PH + 16; i += 24) { rect(g, PX - 8, PY - 8 + i, 2, 2, mix(th.trim, '#ffffff', 0.6)); rect(g, PX + PW + 6, PY - 8 + i, 2, 2, th.trimD); }
    // bayangan kolam di lantai
    g.globalAlpha = 0.25; for (let i = 0; i < 6; i++) rect(g, PX - 8 - i, PY + PH + 8 + i, PW + 16 + 2 * i, 1, '#000000'); g.globalAlpha = 1;
    // dinding samping (bayangan)
    for (let i = 0; i < 8; i++) { g.globalAlpha = 0.34 - i * 0.04; rect(g, i, 0, 1, RH, '#000000'); rect(g, RW - 1 - i, 0, 1, RH, '#000000'); } g.globalAlpha = 1;
    return c;
  }
  let bg = { id: '', c: null };
  function ensure() {
    const th = cur();
    if (bg.id !== th.id) { bg = { id: th.id, c: bakeRoom(th) }; baked = {}; }
    return th;
  }
  let baked = {};

  /* ---------- perabot ---------- */
  function furn(th, kind) {
    const key = th.id + kind; if (baked[key]) return baked[key];
    let w, h, g, c;
    if (kind === 'console') {              // konsol 28x24
      [c, g] = mk(28, 24);
      rect(g, 0, 8, 28, 16, OL); rect(g, 1, 9, 26, 14, th.wl[0]); rect(g, 1, 9, 26, 1, th.trim); rect(g, 1, 22, 26, 1, mix(th.wl[0], '#000000', 0.4)); rect(g, 3, 13, 9, 7, th.wl[1]); rect(g, 16, 13, 9, 7, th.wl[1]); rect(g, 12, 16, 4, 2, th.trim);
      rect(g, 2, 0, 24, 9, OL); rect(g, 3, 1, 22, 7, th.trimD); rect(g, 4, 2, 20, 5, '#06121c');
    } else if (kind === 'bench') {                // bangku 30x13
      [c, g] = mk(30, 13);
      rect(g, 0, 3, 30, 7, OL); rect(g, 1, 4, 28, 5, th.cp[0]); rect(g, 1, 4, 28, 1, th.cp[1]); rect(g, 2, 9, 2, 4, OL); rect(g, 26, 9, 2, 4, OL); rect(g, 3, 9, 1, 3, th.trim); rect(g, 26, 9, 1, 3, th.trim);
      rect(g, 4, 5, 6, 3, th.cp[1]); rect(g, 20, 5, 6, 3, th.cp[1]);
    } else {                                      // pot tanaman 12x20
      [c, g] = mk(12, 20);
      rect(g, 2, 14, 8, 6, OL); rect(g, 3, 14, 6, 5, '#b8643c'); rect(g, 3, 14, 6, 1, '#d88a58'); rect(g, 7, 15, 2, 4, '#8a4624'); rect(g, 1, 13, 10, 2, '#c8744a');
      for (const [x, y, k] of [[5, 3, 0], [2, 6, 1], [8, 6, 1], [4, 9, 0], [7, 10, 0]]) { rect(g, x, y, 2, 6, OL); rect(g, x, y + 1, 2, 5, k ? th.pal.a : th.pal.b); rect(g, x, y + 1, 1, 3, mix(k ? th.pal.a : th.pal.b, '#ffffff', 0.3)); }
      rect(g, 5, 11, 2, 3, '#2a5a2a');
    }
    return (baked[key] = c);
  }

  /* ============================================================
     API
     ============================================================ */
  const camPt = (cam) => [Math.round(-cam.x), Math.round(-cam.y)];
  function solidAt(x, y) { for (let i = 0; i < SOL.length; i++) { const r = SOL[i]; if (x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]) return true; } return false; }
  function boxBlocked(x, y) { return solidAt(x - 3, y - 2) || solidAt(x + 3, y - 2) || solidAt(x - 3, y + 1) || solidAt(x + 3, y + 1); }
  function move(e, dx, dy) {
    let moved = false;
    if (dx && !boxBlocked(e.x + dx, e.y)) { e.x += dx; moved = true; }
    if (dy && !boxBlocked(e.x, e.y + dy)) { e.y += dy; moved = true; }
    e.x = Math.max(11, Math.min(RW - 11, e.x)); e.y = Math.max(64, Math.min(RH - 3, e.y));
    return moved;
  }
  /* titik interaksi */
  const INTER = [];
  INTER.push({ id: 'aq_tank', act: 'aq_tank', slot: 0, x: PAN.x, y: PAN.y + 9, r: 22, label: 'Panel Ikan' });
  INTER.push({ id: 'aq_deco', act: 'aq_deco', x: CON.x, y: CON.y + 9, r: 22, label: 'Konsol Tema' });
  INTER.push({ id: 'aq_npc', act: 'aq_npc', x: CX, y: 74, r: 24, label: 'Penjaga Akuarium' });
  INTER.push({ id: 'aq_exit', act: 'aq_exit', x: CX, y: RH - 12, r: 18, label: 'Pintu Keluar' });
  function nearest(px, py) {
    let best = null, bd = 1e9;
    for (let i = 0; i < INTER.length; i++) { const o = INTER[i], d = Math.hypot(o.x - px, o.y - py); if (d < o.r && d < bd) { bd = d; best = o; } }
    return best;
  }

  function drawBack(ctx, cam, T, W, H) {
    const th = ensure(), [ox, oy] = camPt(cam);
    ctx.fillStyle = '#070d14'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(bg.c, ox, oy);
    drawPool(ctx, ox, oy, T, W, H, th);
    if (PA.Interior && PA.Interior.drawRing) {
      PA.Interior.drawRing(ctx, ox + CX, oy + RH - 12, 16, '#7affb2', T, 'Keluar');
      PA.Interior.drawRing(ctx, ox + CX, oy + 76, 14, th.gl || '#62e0ff', T, '');
    }
  }
  function items(ctx, cam, T, ents) {
    const th = ensure(), [ox, oy] = camPt(cam), W = ctx.canvas.width;
    // NPC Penjaga Akuarium di anjungan atas kolam
    ents.push({
      y: 72,
      f: () => {
        ctx.save(); ctx.translate(ox + CX, oy + 70);
        const bob = Math.round(Math.sin(T * 3.2) * 0.7);
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-6, 5, 12, 3);
        ctx.fillStyle = '#1f7aa8'; ctx.fillRect(-5, -6 + bob, 10, 12);
        ctx.fillStyle = '#7ce8ff'; ctx.fillRect(-4, -3 + bob, 8, 2);
        ctx.fillStyle = '#f2c7a2'; ctx.fillRect(-4, -14 + bob, 8, 8);
        ctx.fillStyle = '#1a3552'; ctx.fillRect(-5, -16 + bob, 10, 4);
        ctx.fillStyle = '#181818'; ctx.fillRect(-2, -10 + bob, 1.5, 1.5); ctx.fillRect(1, -10 + bob, 1.5, 1.5);
        ctx.font = 'bold 5.5px monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#0d1520'; ctx.fillText('Penjaga Akuarium', 0.7, -19.3 + bob);
        ctx.fillStyle = '#9cf2ff'; ctx.fillText('Penjaga Akuarium', 0, -20 + bob);
        const P = PA.Play && PA.Play.P;
        if (P && Math.hypot(P.x - CX, P.y - 74) < 42) {
          const msg = 'Koleksi ikanmu keren!';
          ctx.font = 'bold 5px monospace';
          const bw = ctx.measureText(msg).width + 8;
          ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fillRect(-bw / 2, -33 + bob, bw, 10);
          ctx.fillStyle = '#0f2336'; ctx.fillText(msg, 0, -26 + bob);
        }
        ctx.restore();
      }
    });
    ents.push({ y: PAN.y, f: () => {
      const sx = ox + PAN.x - 14, sy = oy + PAN.y - 24; ctx.drawImage(furn(th, 'console'), sx, sy);
      ctx.fillStyle = th.gl; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(T * 2); ctx.fillRect(sx + 8, sy + 4, 12, 2); ctx.globalAlpha = 1;
    } });
    ents.push({ y: CON.y, f: () => {
      const sx = ox + CON.x - 14, sy = oy + CON.y - 24;
      ctx.drawImage(furn(th, 'console'), sx, sy);
      const pend = G.aqPending ? G.aqPending() : 0, lv = Math.min(1, pend / 2000);
      ctx.fillStyle = th.gl; for (let i = 0; i < 4; i++) { const v = 0.35 + 0.65 * Math.abs(Math.sin(T * (1.2 + i * 0.4) + i)); ctx.globalAlpha = 0.9; ctx.fillRect(sx + 6 + i * 4, sy + 6 - Math.round(v * 3), 3, Math.max(1, Math.round(v * 3))); }
      ctx.globalAlpha = 1; if (pend > 0) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(sx + 21, sy + 3, 2, 2); ctx.fillStyle = '#fff6b0'; ctx.fillRect(sx + 21, sy + 3, 1, 1); }
    } });
    DECO.forEach((d) => {
      const sx = ox + d.x; if (sx < -30 || sx > W + 30) return;
      ents.push({ y: d.y, f: () => { const sp = furn(th, d.k); ctx.drawImage(sp, sx - (sp.width >> 1), oy + d.y - sp.height + 1); } });
    });
  }
  /* cahaya tangki + partikel suasana (setelah tint) */
  function drawFront(ctx, cam, T, W, H) {
    const th = ensure(), [ox, oy] = camPt(cam);
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.85 + 0.15 * Math.sin(T * 1.3);
    { const gp = glowC(th.gl, 150, 44); ctx.globalAlpha = 0.18 * pulse; ctx.drawImage(gp, Math.round(ox + PX + PW / 2 - 150), Math.round(oy + PY + PH + 2 - 44), 300, 88); ctx.drawImage(gp, Math.round(ox + PX + PW / 2 - 150), Math.round(oy + PY - 40), 300, 88); }
    ctx.globalAlpha = 0.45; [CON, PAN].forEach((c) => ctx.drawImage(glowC(th.gl, 30, 9), Math.round(ox + c.x - 30), Math.round(oy + c.y + 4 - 9)));
    // partikel tema
    const fx = th.fx, n = fx === 'bubble' ? 0 : 70;
    for (let i = 0; i < n; i++) {
      const r1 = hsh(i * 3 + 1), r2 = hsh(i * 3 + 2), r3 = hsh(i * 3 + 3);
      let x, y, col = '#ffffff', a = 0.8, sz = 1;
      if (fx === 'petal') { y = ((T * (7 + r3 * 6) + r2 * RH) % (RH + 20)) - 10; x = r1 * RW + Math.sin(T * 0.9 + i) * 10 + y * 0.15; col = i % 3 ? '#ffb8d0' : '#ffe0ec'; sz = i % 4 ? 1 : 2; }
      else if (fx === 'snow') { y = ((T * (6 + r3 * 7) + r2 * RH) % (RH + 20)) - 10; x = r1 * RW + Math.sin(T * 0.7 + i) * 6; col = '#ffffff'; }
      else if (fx === 'ember') { y = RH - ((T * (6 + r3 * 8) + r2 * RH) % (RH + 20)) + 10; x = r1 * RW + Math.sin(T * 1.2 + i) * 5; col = i % 2 ? '#ffb040' : '#ff6a2a'; }
      else if (fx === 'star') { x = r1 * RW; y = r2 * RH; a = Math.max(0, Math.sin(T * (1 + r3 * 2) + i * 2)); col = i % 3 ? '#fff6c8' : '#c8b8ff'; }
      else { x = r1 * RW + Math.sin(T * 0.5 + i) * 4; y = ((r2 * RH + T * 4 * (0.4 + r3)) % RH); a = Math.max(0, Math.sin(T * (1.5 + r3 * 2) + i)); col = i % 2 ? th.gl : '#ffffff'; }
      if (a <= 0.05) continue;
      ctx.globalAlpha = a * 0.75; ctx.fillStyle = col; ctx.fillRect(Math.round(ox + x), Math.round(oy + y), sz, sz);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  /* label DOM */
  function itemLabel(it, slot) {
    if (slot >= SLOTS()) return 'Slot ' + (slot + 1) + ' · Terkunci';
    if (!it) return 'Slot ' + (slot + 1) + ' · Kosong';
    const f = D.FI[it.id]; if (!f) return 'Ikan ' + (slot + 1);
    let t = f.name;
    if (it.size && D.MI[it.size]) t += ' ' + D.MI[it.size].name.toUpperCase();
    if (it.mut && D.MI[it.mut]) t += ' · ' + D.MI[it.mut].name;
    return t + ' · ' + PA.fmtKg(it.kg);
  }
  function labels() {
    const out = [], aq = AQD(), P = PA.Play.P;
    out.push({ text: 'Pintu Keluar', x: CX, y: RH - 30, cls: 'aqt' });
    const pend = G.aqPending && !VIS ? G.aqPending() : 0;
    out.push({ text: VIS ? 'Akuarium ' + VIS.n + ' · ' + cur().name : 'Konsol Tema · ' + cur().name + (pend > 0 ? ' · +' + PA.fmt(pend) + ' koin' : ''), x: CON.x, y: CON.y - 26, cls: 'aqt' });
    out.push({ text: 'Panel Ikan · ' + Math.min(SLOTS(), aq.length) + '/' + SLOTS() + ' ikan', x: PAN.x, y: PAN.y - 26, cls: 'aqt' });
    let best = null, bd = 70; fp.forEach((f) => { const d = Math.hypot(f.x - P.x, f.y - P.y); if (d < bd) { bd = d; best = f; } });
    if (best) out.push({ text: itemLabel(aq[best.i], best.i), x: best.x, y: best.y - best.fh / 2 - 6, cls: 'aqt' });
    return out;
  }

  /* gambar mini tema untuk daftar pilihan */
  const pvCache = {};
  function previewURL(id) {
    if (pvCache[id]) return pvCache[id];
    const th = themeOf(id), [c, g] = mk(72, 44);
    rect(g, 0, 0, 72, 44, th.fl[0]); for (let x = 0; x < 72; x += 12) rect(g, x, 20, 1, 24, th.fl[2]); for (let y = 20; y < 44; y += 8) rect(g, 0, y, 72, 1, th.fl[2]);
    rect(g, 0, 0, 72, 22, th.wl[0]); for (let x = 0; x < 72; x += 6) rect(g, x, 0, 1, 18, th.wl[1]); rect(g, 0, 0, 72, 2, th.trim); rect(g, 0, 18, 72, 4, th.trimD);
    rect(g, 30, 22, 12, 22, th.cp[0]); rect(g, 30, 22, 1, 22, th.cp[1]); rect(g, 41, 22, 1, 22, th.cp[1]);
    [[6, 4], [48, 4]].forEach(([x, y]) => { rect(g, x - 1, y - 1, 20, 16, OL); rect(g, x, y, 18, 14, th.trim); for (let i = 0; i < 6; i++) rect(g, x + 1, y + 1 + i * 2, 16, 2, mix(th.wt[0], th.wt[1], i / 5)); rect(g, x + 1, y + 11, 16, 2, th.sd[0]); rect(g, x + 4, y + 8, 2, 3, th.pal.a); rect(g, x + 10, y + 7, 3, 4, th.pal.c); rect(g, x + 7, y + 4, 4, 2, th.gl); });
    rect(g, 6, 26, 18, 10, OL); rect(g, 7, 27, 16, 2, th.trim); for (let i = 0; i < 5; i++) rect(g, 8, 29 + i, 14, 1, mix(th.wt[0], th.wt[1], i / 4)); rect(g, 10, 32, 3, 3, th.pal.c); rect(g, 16, 31, 4, 2, th.gl);
    rect(g, 48, 26, 18, 10, OL); rect(g, 49, 27, 16, 2, th.trim); for (let i = 0; i < 5; i++) rect(g, 50, 29 + i, 14, 1, mix(th.wt[0], th.wt[1], i / 4)); rect(g, 54, 31, 3, 3, th.pal.a); rect(g, 59, 32, 4, 2, th.pal.b);
    return (pvCache[id] = c.toDataURL());
  }

  G.on('aqtheme', () => { bg = { id: '', c: null }; });
  /* paket akuarium untuk dibagikan: "id,mut,size,kg;..." */
  const pack = () => { const s = S(); return s.aq.slice(0, s.aqSlots).map((it) => [it.id, it.mut || '', it.size || '', Math.round(it.kg * 100) / 100].join(',')).join(';'); };
  const unpack = (str) => String(str || '').split(';').slice(0, 24).map((q) => { const p = q.split(','); const f = D.FI[p[0]]; if (!f) return null; return { uid: 0, id: p[0], mut: p[1] && D.MI[p[1]] ? p[1] : null, size: p[2] && D.MI[p[2]] ? p[2] : null, kg: Math.max(0.01, Math.min(1e7, +p[3] || 0.01)) }; }).filter(Boolean);
  return {
    RW, RH, bounds: { w: RW, h: RH }, slotPos: () => ({ x: PAN.x, y: PAN.y + 9 }),
    spawn: () => ({ x: CX, y: RH - 32 }), move, nearest, drawBack, items, drawFront, labels,
    tint: () => cur().tint, theme: cur, previewURL, boxBlocked, pack, unpack, labelFor: (sl) => itemLabel(AQD()[sl], sl),
    fishPoints: () => fp.slice(), setVisit: (v) => { VIS = v || null; bg = { id: '', c: null }; }, visiting: () => VIS, slots: SLOTS,
  };
})();
