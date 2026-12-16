'use strict';
/* ============================================================
   RADELWISH MANIA — RUMAH AKUARIUM
   Ruangan yang bisa dijelajahi: 6 tangki di dinding + 6 tangki berdiri
   (= 12 slot), konsol pengatur, karpet, pintu keluar, 12 tema.
   Ikan di s.aq tampil berenang di tangki sesuai nomor slotnya.
   ============================================================ */
PA.Aqua = (function () {
  const G = PA.G, D = PA.D;
  const RW = 736, RH = 400, WALLH = 56, NW = 12, NF = 12; // 12 tangki dinding + 12 tangki berdiri = 24 slot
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

  /* ---------- tangki: bagian dalam (air + pasir + dekor statis) ---------- */
  const TK = { wall: { w: 40, h: 30 }, floor: { w: 30, h: 32 } };
  const slotCache = new Map();
  function slotBg(th, slot) {
    const key = th.id + '|' + slot; let s = slotCache.get(key); if (s) return s;
    const kind = slot < NW ? 'wall' : 'floor', { w, h } = TK[kind];
    const [c, g] = mk(w, h), rnd = PA.rng('slot' + key);
    const sandT = h - 5, bands = 7;
    for (let i = 0; i < bands; i++) rect(g, 0, Math.round(i * h / bands), w, Math.ceil(h / bands) + 1, mix(th.wt[0], th.wt[1], i / (bands - 1)));
    // dither antar-pita
    for (let i = 1; i < bands; i++) { const yy = Math.round(i * h / bands); for (let x = (i & 1); x < w; x += 2) rect(g, x, yy - 1, 1, 1, mix(th.wt[0], th.wt[1], (i - 0.5) / (bands - 1))); }
    // dekor
    const blades = [], n = kind === 'wall' ? 4 : 3, list = [];
    for (let i = 0; i < n; i++) list.push(th.dec[(i + slot) % th.dec.length]);
    list.forEach((name, i) => {
      const px = Math.round((i + 0.5) * w / n + (rnd() - 0.5) * 4);
      if (name === 'weed' || name === 'kelp') {
        const nb = name === 'kelp' ? 2 : 3;
        for (let b = 0; b < nb; b++) blades.push({ x: px - 3 + b * 3 + Math.floor(rnd() * 2), y: sandT + 1, h: name === 'kelp' ? Math.min(h - 8, 18 + Math.floor(rnd() * 8)) : 8 + Math.floor(rnd() * 5), ph: rnd() * 6.28, amp: name === 'kelp' ? 2.4 : 1.6, c1: th.pal.a, c2: th.pal.b });
      } else { const sp = decSprite(th, name, slot % 3); g.drawImage(sp, px - (sp.width >> 1), sandT - sp.height + 2); }
    });
    // pasir
    rect(g, 0, sandT, w, h - sandT, th.sd[0]); rect(g, 0, sandT, w, 1, mix(th.sd[0], '#ffffff', 0.35));
    for (let i = 0; i < w * 1.2; i++) rect(g, Math.floor(rnd() * w), sandT + 1 + Math.floor(rnd() * (h - sandT - 1)), 1, 1, rnd() < 0.5 ? th.sd[1] : mix(th.sd[0], '#ffffff', 0.3));
    s = { c, blades, w, h, sandT }; slotCache.set(key, s); return s;
  }
  /* jendela terkunci */
  const lockCache = {};
  function lockWin(kind) {
    if (lockCache[kind]) return lockCache[kind];
    const { w, h } = TK[kind], [c, g] = mk(w, h);
    rect(g, 0, 0, w, h, '#0a141c'); g.fillStyle = '#14222e';
    for (let k = 0; k < w + h; k += 6) for (let j = 0; j < h; j++) { const xx = k - j; if (xx >= 0 && xx < w) g.fillRect(xx, j, 1, 1); }
    const cx = w >> 1, cy = (h >> 1) - 1;
    rect(g, cx - 3, cy - 5, 6, 1, '#c8c8d0'); rect(g, cx - 4, cy - 4, 2, 4, '#c8c8d0'); rect(g, cx + 2, cy - 4, 2, 4, '#c8c8d0');
    rect(g, cx - 5, cy, 10, 7, OL); rect(g, cx - 4, cy + 1, 8, 5, '#ffd24a'); rect(g, cx - 4, cy + 1, 8, 1, '#fff08a'); rect(g, cx - 1, cy + 3, 2, 2, OL);
    return (lockCache[kind] = c);
  }
  /* ikan di tangki: kanvas berskala (lembut) */
  const fcache = new Map();
  function fishFrame(spr, k, fr) {
    const kk = Math.round(k * 20) / 20, key = spr.key + '|' + (spr.mut || '') + '|' + kk + '|' + fr;
    let c = fcache.get(key); if (c) return c;
    const src = spr.frames[fr % spr.frames.length];
    const w = Math.max(1, Math.round(spr.w * kk)), h = Math.max(1, Math.round(spr.h * kk));
    if (kk >= 1) c = src; else { c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); }
    fcache.set(key, c); return c;
  }
  function fishScale(it, spr, w, h) {
    const sc = it.size && D.MI[it.size] ? D.MI[it.size].sc : 1;
    const base = Math.min(1, w * 0.56 / spr.w);
    return Math.min(base * sc, w * 0.92 / spr.w, h * 0.78 / spr.h);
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

  /* isi tangki yang hidup: ikan, gelembung, ikan hias, sinar, kaca */
  function tankLive(ctx, th, slot, x, y, it, open, T) {
    const kind = slot < NW ? 'wall' : 'floor', { w, h } = TK[kind];
    if (!open) { ctx.drawImage(lockWin(kind), x, y); return; }
    const sb = slotBg(th, slot);
    ctx.drawImage(sb.c, x, y);
    // rumput laut bergoyang
    for (const b of sb.blades) for (let r = 0; r < b.h; r++) { const k = r / b.h; ctx.fillStyle = (r & 3) === 3 ? b.c2 : b.c1; ctx.fillRect(x + b.x + Math.round(Math.sin(T * 1.5 + b.ph + r * 0.28) * b.amp * k), y + b.y - r, 2, 1); }
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    // ikan hias kecil
    for (let i = 0; i < 2; i++) {
      const sp = 0.5 + i * 0.23, ph = slot * 1.7 + i * 3.1, fx = x + 3 + (Math.sin(T * sp + ph) * 0.5 + 0.5) * (w - 9), fy = y + 4 + (Math.sin(T * sp * 1.6 + ph * 2) * 0.5 + 0.5) * (sb.sandT - 14), dir = Math.cos(T * sp + ph) >= 0;
      ctx.fillStyle = i ? th.pal.c : th.gl; ctx.fillRect(Math.round(fx), Math.round(fy), 3, 1); ctx.fillRect(Math.round(fx) + (dir ? -1 : 3), Math.round(fy) - (T * 6 + i & 1 ? 1 : 0), 1, 2);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(fx) + (dir ? 2 : 0), Math.round(fy), 1, 1);
    }
    // ikan hasil tangkapan
    const f = it && D.FI[it.id];
    if (f) {
      const spr = PA.fishSprite(f, it.mut || null), k = fishScale(it, spr, w, h);
      const fw = spr.w * k, fh = spr.h * k, sd = hsh(it.uid || slot), sp = 0.32 + sd * 0.22, ph = sd * 6.28;
      const ax = Math.max(0, (w - fw) / 2 - 1), ay = Math.max(0, (sb.sandT - fh) / 2 - 1);
      const fx = x + w / 2 + Math.sin(T * sp + ph) * ax, fy = y + sb.sandT / 2 + Math.sin(T * sp * 1.7 + ph * 2) * ay * 0.8, right = Math.cos(T * sp + ph) >= 0;
      const ri = f.ri || 0, rc = D.RAR[ri] ? D.RAR[ri].color : '#fff';
      if (ri >= 5) { ctx.globalAlpha = 0.13 + 0.07 * Math.sin(T * 3 + ph) + (ri >= 9 ? 0.1 : 0); ctx.fillStyle = rc; ctx.beginPath(); ctx.ellipse(fx, fy, fw * 0.7 + 3, fh * 0.8 + 3, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1; }
      const fr = fishFrame(spr, k, Math.floor(T * 6 + ph) % spr.frames.length);
      ctx.save(); ctx.translate(Math.round(fx), Math.round(fy)); if (!right) ctx.scale(-1, 1); ctx.drawImage(fr, -(fr.width >> 1), -(fr.height >> 1)); ctx.restore();
      if (ri >= 5) for (let i = 0; i < 3; i++) { const v = (T * 0.7 + i * 0.33 + ph) % 1; ctx.globalAlpha = Math.sin(v * 3.1416); ctx.fillStyle = rc; ctx.fillRect(Math.round(fx + Math.sin(ph + i * 2.1) * fw * 0.5), Math.round(fy - fh * 0.3 - v * 8), 1, 1); } ctx.globalAlpha = 1;
    }
    // gelembung
    ctx.fillStyle = '#e8ffff';
    for (let i = 0; i < 3; i++) { const v = (T * (0.18 + i * 0.05) + hsh(slot * 7 + i)) % 1; ctx.globalAlpha = 0.75 * Math.sin(v * 3.1416) + 0.1; ctx.fillRect(Math.round(x + 2 + hsh(slot * 3 + i * 11) * (w - 5) + Math.sin(T * 2 + i) * 0.7), Math.round(y + sb.sandT - v * (sb.sandT - 2)), i === 1 ? 2 : 1, i === 1 ? 2 : 1); }
    // sinar matahari menembus air
    ctx.globalAlpha = 0.07; ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 2; k++) { const x0 = x + ((T * 2.2 + k * (w / 2 + 5)) % (w + 14)) - 7; for (let yy = 0; yy < sb.sandT; yy++) ctx.fillRect(Math.round(x0 - yy * 0.5), y + yy, 4 - k, 1); }
    ctx.restore();
    // permukaan air
    ctx.globalAlpha = 0.55; ctx.fillStyle = mix(th.wt[0], '#ffffff', 0.6);
    for (let xx = 0; xx < w; xx++) ctx.fillRect(x + xx, y + Math.round(Math.sin(T * 2.2 + xx * 0.45 + slot) * 0.6), 1, 1);
    // kaca
    ctx.globalAlpha = 0.22; ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2, y + 3, 2, h - 9); ctx.fillRect(x + 5, y + 3, 1, 6);
    ctx.globalAlpha = 0.09; ctx.fillRect(x + w - 6, y + 2, 3, h - 6);
    ctx.globalAlpha = 1;
  }

  /* ============================================================
     BAKE RUANGAN (lantai, dinding, karpet, pintu, bingkai tangki)
     ============================================================ */
  const WX = (i) => 22 + 57 * i;               // x jendela tangki dinding
  const FPOS = []; // tangki berdiri slot 12..23 (x tengah, y kaki): 4 kolom x 3 baris
  [150, 242, 334].forEach((y) => [100, 252, 484, 636].forEach((x) => FPOS.push([x, y])));
  const CX = RW / 2, CON = { x: CX, y: 150 }, CARP = CX - 16;
  const SOL = [];                                // kotak padat [x,y,w,h] (koordinat kaki)
  const DECO = [];                               // perabot (benda y-sorted)
  FPOS.forEach(([x, y]) => SOL.push([x - 18, y - 9, 36, 10]));
  SOL.push([CON.x - 14, CON.y - 9, 28, 10]);
  [[40, 200], [696, 200], [40, 300], [696, 300], [CX - 90, 330], [CX + 90, 330]].forEach(([x, y]) => { SOL.push([x - 15, y - 6, 30, 7]); DECO.push({ k: 'bench', x, y }); });
  [[22, 72], [714, 72], [22, 386], [714, 386], [CX - 70, 74], [CX + 70, 74], [CX - 50, 220], [CX + 50, 220], [CX - 50, 290], [CX + 50, 290]].forEach(([x, y]) => { SOL.push([x - 5, y - 4, 10, 6]); DECO.push({ k: 'plant', x, y }); });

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
    // bingkai tangki dinding
    for (let i = 0; i < NW; i++) {
      const x0 = WX(i);
      rect(g, x0 - 6, 47, 52, 5, th.trim); rect(g, x0 - 6, 47, 52, 1, mix(th.trim, '#ffffff', 0.4)); rect(g, x0 - 6, 52, 52, 2, th.trimD);
      rect(g, x0 - 4, 9, 48, 39, OL); rect(g, x0 - 3, 10, 46, 37, th.trim); rect(g, x0 - 2, 11, 44, 35, th.trimD); rect(g, x0 - 1, 12, 42, 33, OL);
      rect(g, x0, 13, 40, 30, '#06121c');
      rect(g, x0 - 3, 10, 46, 1, mix(th.trim, '#ffffff', 0.5)); rect(g, x0 + 12, 49, 16, 3, OL);
    }
    for (let i = 0; i < 7; i++) rect(g, 0, H + i, RW, 1, 'rgba(0,0,0,' + (0.3 - i * 0.04).toFixed(2) + ')');
  }
  function bakeRoom(th) {
    const [c, g] = mk(RW, RH), rnd = PA.rng('aqroom' + th.id);
    floorBake(g, th, rnd); wallBake(g, th, rnd);
    // karpet
    const [c1, c2] = th.cp;
    rect(g, CARP, 98, 32, RH - 98, c1); rect(g, CARP, 98, 2, RH - 98, c2); rect(g, CARP + 30, 98, 2, RH - 98, c2); rect(g, CARP + 4, 98, 1, RH - 98, th.trim); rect(g, CARP + 27, 98, 1, RH - 98, th.trim);
    for (let y = 106; y < RH - 6; y += 12) { rect(g, CARP + 13, y, 6, 1, c2); rect(g, CARP + 15, y - 2, 2, 5, c2); rect(g, CARP + 14, y - 1, 4, 3, c2); }
    for (let x = CARP; x < CARP + 32; x += 3) rect(g, x, 96, 2, 2, th.trim);
    // pintu & keset
    const DY = RH - 16; rect(g, CARP - 8, DY, 48, 16, mix(c1, '#000000', 0.45)); rect(g, CARP - 8, DY, 48, 1, th.trim); rect(g, CARP - 8, DY, 1, 16, th.trim); rect(g, CARP + 39, DY, 1, 16, th.trim);
    for (let i = 0; i < 5; i++) rect(g, CARP + 8 + i, DY + 4 + i, 16 - i * 2, 1, th.trim);
    rect(g, CARP - 10, DY - 6, 5, 22, th.trimD); rect(g, CARP + 37, DY - 6, 5, 22, th.trimD); rect(g, CARP - 10, DY - 6, 5, 2, th.trim); rect(g, CARP + 37, DY - 6, 5, 2, th.trim);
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
    if (kind === 'tank') {                       // badan tangki berdiri 36x50 (jendela di 3,6 ukuran 30x32)
      [c, g] = mk(36, 50);
      rect(g, 0, 0, 36, 4, th.trim); rect(g, 0, 0, 36, 1, mix(th.trim, '#ffffff', 0.5)); rect(g, 1, 4, 34, 1, th.trimD); rect(g, 6, 3, 24, 1, mix(th.gl, '#ffffff', 0.4));
      rect(g, 0, 4, 36, 36, OL); rect(g, 1, 5, 34, 34, th.trimD); rect(g, 2, 5, 32, 34, th.trim); rect(g, 2, 5, 32, 1, mix(th.trim, '#ffffff', 0.4)); rect(g, 3, 6, 30, 32, '#06121c');
      rect(g, 0, 40, 36, 10, OL); rect(g, 1, 41, 34, 8, th.wl[0]); rect(g, 1, 41, 34, 1, th.trim); rect(g, 1, 48, 34, 1, mix(th.wl[0], '#000000', 0.4)); rect(g, 4, 43, 12, 4, th.wl[1]); rect(g, 20, 43, 12, 4, th.wl[1]);
      rect(g, 15, 44, 6, 2, th.trim);
    } else if (kind === 'console') {              // konsol 28x24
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
  for (let i = 0; i < NW; i++) INTER.push({ act: 'aq_tank', slot: i, x: WX(i) + 20, y: 64, r: 25 });
  FPOS.forEach(([x, y], k) => INTER.push({ act: 'aq_tank', slot: NW + k, x, y: y + 6, r: 22 }));
  INTER.push({ act: 'aq_deco', x: CON.x, y: CON.y + 9, r: 22, label: 'Konsol Akuarium' });
  INTER.push({ act: 'aq_exit', x: CX, y: RH - 8, r: 18, label: 'Pintu Keluar' });
  function nearest(px, py) {
    let best = null, bd = 1e9;
    for (let i = 0; i < INTER.length; i++) { const o = INTER[i], d = Math.hypot(o.x - px, o.y - py); if (d < o.r && d < bd) { bd = d; best = o; } }
    return best;
  }

  function drawBack(ctx, cam, T, W, H) {
    const th = ensure(), [ox, oy] = camPt(cam);
    ctx.fillStyle = '#070d14'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(bg.c, ox, oy);
    const aq = AQD(), sl = SLOTS();
    for (let i = 0; i < NW; i++) {
      const x = ox + WX(i); if (x < -60 || x > W + 20) continue;
      tankLive(ctx, th, i, x, oy + 13, aq[i], i < sl, T);
      // plakat kelangkaan
      const f = aq[i] && D.FI[aq[i].id];
      if (f && i < sl) { const rc = D.RAR[f.ri || 0].color; ctx.fillStyle = rc; ctx.fillRect(x + 13, oy + 49, 14, 1); ctx.globalAlpha = 0.5; ctx.fillRect(x + 13, oy + 50, 14, 1); ctx.globalAlpha = 1; }
    }
  }
  function items(ctx, cam, T, ents) {
    const th = ensure(), [ox, oy] = camPt(cam), aq = AQD(), sl = SLOTS(), W = ctx.canvas.width;
    FPOS.forEach(([x, y], k) => {
      const sx = ox + x; if (sx < -30 || sx > W + 30) return;
      ents.push({ y, f: () => {
        ctx.drawImage(furn(th, 'tank'), sx - 18, oy + y - 50);
        tankLive(ctx, th, NW + k, sx - 15, oy + y - 44, aq[NW + k], NW + k < sl, T);
        const f = aq[NW + k] && D.FI[aq[NW + k].id];
        if (f && NW + k < sl) { ctx.fillStyle = D.RAR[f.ri || 0].color; ctx.fillRect(sx - 4, oy + y - 6, 8, 1); }
      } });
    });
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
    const th = ensure(), [ox, oy] = camPt(cam), sl = SLOTS();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.85 + 0.15 * Math.sin(T * 1.3);
    const g1 = glowC(th.gl, 46, 13), g2 = glowC(th.gl, 34, 10);
    for (let i = 0; i < NW; i++) { const x = ox + WX(i) + 20; if (x < -50 || x > W + 50 || i >= sl) continue; ctx.globalAlpha = 0.5 * pulse; ctx.drawImage(g1, Math.round(x - 46), Math.round(oy + 60 - 13)); }
    FPOS.forEach(([x, y], k) => { const sx = ox + x; if (sx < -50 || sx > W + 50 || NW + k >= sl) return; ctx.globalAlpha = 0.5 * pulse; ctx.drawImage(g2, Math.round(sx - 34), Math.round(oy + y + 2 - 10)); });
    ctx.globalAlpha = 0.45; ctx.drawImage(glowC(th.gl, 30, 9), Math.round(ox + CON.x - 30), Math.round(oy + CON.y + 4 - 9));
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
    if (slot >= SLOTS()) return 'Tangki ' + (slot + 1) + ' · Terkunci';
    if (!it) return 'Tangki ' + (slot + 1) + ' · Kosong';
    const f = D.FI[it.id]; if (!f) return 'Tangki ' + (slot + 1);
    let t = f.name;
    if (it.size && D.MI[it.size]) t += ' ' + D.MI[it.size].name.toUpperCase();
    if (it.mut && D.MI[it.mut]) t += ' · ' + D.MI[it.mut].name;
    return t + ' · ' + PA.fmtKg(it.kg);
  }
  function labels() {
    const n = PA.Play.near, out = [], aq = AQD();
    out.push({ text: 'Pintu Keluar', x: CX, y: RH - 30, cls: 'aqt' });
    const pend = G.aqPending && !VIS ? G.aqPending() : 0;
    out.push({ text: VIS ? 'Akuarium ' + VIS.n + ' · ' + cur().name : 'Konsol · ' + cur().name + (pend > 0 ? ' · +' + PA.fmt(pend) + ' koin' : ''), x: CON.x, y: CON.y - 26, cls: 'aqt' });
    if (n && n.act === 'aq_tank') {
      const sl = n.slot, top = sl < NW ? 8 : FPOS[sl - NW][1] - 54;
      out.push({ text: itemLabel(aq[sl], sl), x: sl < NW ? WX(sl) + 20 : FPOS[sl - NW][0], y: top, cls: 'aqt' });
    }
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
    RW, RH, bounds: { w: RW, h: RH }, slotPos: (i) => (i < NW ? { x: WX(i) + 20, y: 64 } : { x: FPOS[i - NW][0], y: FPOS[i - NW][1] + 6 }),
    spawn: () => ({ x: CX, y: RH - 32 }), move, nearest, drawBack, items, drawFront, labels,
    tint: () => cur().tint, theme: cur, previewURL, boxBlocked, pack, unpack, labelFor: (sl) => itemLabel(AQD()[sl], sl),
    setVisit: (v) => { VIS = v || null; bg = { id: '', c: null }; }, visiting: () => VIS, slots: SLOTS,
  };
})();
