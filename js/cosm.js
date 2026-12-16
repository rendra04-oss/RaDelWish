/* RaDelWish MANIA — kosmetik (topi, punggung, aura kaki) dengan bonus, title beranimasi, dan profil pemain */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const D = PA.D, G = PA.G;
  const C = (PA.Cosm = {});
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------- data ---------- */
  D.COSM = [
    { id: 'jerami', slot: 'hat', n: 'Topi Jerami', price: 1500, lvl: 1, b: { luck: 0.02 }, d: 'Topi petani yang adem.' },
    { id: 'nelayan', slot: 'hat', n: 'Topi Nelayan', price: 9000, lvl: 8, b: { luck: 0.04, speed: 0.03 }, d: 'Topi ember khas pemancing.' },
    { id: 'penyihir', slot: 'hat', n: 'Topi Penyihir', price: 45000, lvl: 18, b: { luck: 0.06, mut: 0.01 }, d: 'Bertabur bintang kecil yang berkelip.' },
    { id: 'mahkota', slot: 'hat', n: 'Mahkota Emas', price: 250000, lvl: 30, b: { luck: 0.09, val: 0.05 }, d: 'Permata merah dan biru berkilau.' },
    { id: 'halo', slot: 'hat', n: 'Halo Neon', price: 1500000, lvl: 45, b: { luck: 0.14, mut: 0.02, val: 0.05 }, d: 'Cincin cahaya melayang di atas kepala.' },
    { id: 'naga', slot: 'hat', n: 'Tanduk Naga', price: 8000000, lvl: 60, b: { luck: 0.2, mut: 0.03 }, d: 'Tanduk merah dengan percikan api.' },
    { id: 'ransel', slot: 'back', n: 'Ransel Pemancing', price: 3000, lvl: 1, b: { luck: 0.015 }, d: 'Muat banyak umpan.' },
    { id: 'kupu', slot: 'back', n: 'Sayap Kupu-kupu', price: 30000, lvl: 12, b: { luck: 0.05, speed: 0.03 }, d: 'Mengepak pelan, warna pastel.' },
    { id: 'jubah', slot: 'back', n: 'Jubah Bintang', price: 180000, lvl: 28, b: { luck: 0.08, xp: 0.08 }, d: 'Jubah malam dengan bintang berkelip.' },
    { id: 'malaikat', slot: 'back', n: 'Sayap Malaikat', price: 900000, lvl: 42, b: { luck: 0.13, val: 0.06 }, d: 'Bulu putih berujung emas.' },
    { id: 'iblis', slot: 'back', n: 'Sayap Iblis', price: 4000000, lvl: 55, b: { luck: 0.17, mut: 0.03 }, d: 'Sayap kelelawar merah gelap.' },
    { id: 'api', slot: 'back', n: 'Sayap Api', price: 15000000, lvl: 68, b: { luck: 0.25, mut: 0.04, val: 0.08 }, d: 'Menyala dan menebar bara.' },
    { id: 'sakura', slot: 'aura', n: 'Cincin Sakura', price: 6000, lvl: 1, b: { luck: 0.02 }, d: 'Kelopak merah muda berputar di kaki.' },
    { id: 'air', slot: 'aura', n: 'Cincin Air', price: 40000, lvl: 14, b: { luck: 0.02, speed: 0.05 }, d: 'Riak biru yang menari.' },
    { id: 'petir', slot: 'aura', n: 'Cincin Petir', price: 200000, lvl: 26, b: { luck: 0.07, speed: 0.05 }, d: 'Percikan listrik kuning.' },
    { id: 'galaksi', slot: 'aura', n: 'Cincin Galaksi', price: 1200000, lvl: 40, b: { luck: 0.12, xp: 0.1 }, d: 'Debu bintang ungu berpendar.' },
    { id: 'pelangi', slot: 'aura', n: 'Cincin Pelangi', price: 6000000, lvl: 56, b: { luck: 0.18, val: 0.08 }, d: 'Warna berganti tanpa henti.' },
    { id: 'hampa', slot: 'aura', n: 'Cincin Hampa', price: 20000000, lvl: 70, b: { luck: 0.28, mut: 0.05 }, d: 'Pusaran gelap berurat merah.' },
    { id: 'kacamata', slot: 'face', n: 'Kacamata Hitam', price: 2500, lvl: 1, b: { luck: 0.015 }, d: 'Gaya santai di tepi danau.' },
    { id: 'hati', slot: 'face', n: 'Kacamata Hati', price: 6000, lvl: 4, b: { luck: 0.02, xp: 0.02 }, d: 'Lensa merah muda berbentuk hati.' },
    { id: 'goggle', slot: 'face', n: 'Goggle Selam', price: 30000, lvl: 10, b: { luck: 0.04, speed: 0.03 }, d: 'Lensa cyan dengan tali karet.' },
    { id: 'masker', slot: 'face', n: 'Masker Ninja', price: 90000, lvl: 20, b: { luck: 0.05, val: 0.03 }, d: 'Kain gelap penutup separuh wajah.' },
    { id: 'visor', slot: 'face', n: 'Visor Cyber', price: 600000, lvl: 35, b: { luck: 0.09, xp: 0.05 }, d: 'Pita neon yang berkedip.' },
    { id: 'mata', slot: 'face', n: 'Mata Naga', price: 3500000, lvl: 52, b: { luck: 0.15, mut: 0.03 }, d: 'Mata merah membara berkilat.' },
  ];
  D.COI = {}; D.COSM.forEach((c) => (D.COI[c.id] = c));
  const SLOTN = { hat: 'Topi', face: 'Wajah', back: 'Punggung', aura: 'Aura kaki' }, SLOTS4 = ['hat', 'face', 'back', 'aura'];
  const bar = (s, ri) => { const t = s.stats.byRar || {}; let n = 0; for (const k in t) if (+k >= ri) n += t[k] || 0; return n; };
  const dexN = (s) => Object.keys(s.dex || {}).length;
  D.STITLES = [
    { id: 'pemula', n: 'Pemula', anim: 'none', need: 'Dari awal', test: () => true },
    { id: 'penyabar', n: 'Si Penyabar', anim: 'shine', need: '100 kali melempar pancing', test: (s) => s.stats.casts >= 100 },
    { id: 'pemburu', n: 'Pemburu Langka', anim: 'shine', need: 'Tangkap ikan Legendary', test: (s) => bar(s, 5) >= 1 },
    { id: 'kolektor', n: 'Kolektor Ikan', anim: 'rainbow', need: 'Isi 40 spesies di indeks', test: (s) => dexN(s) >= 40 },
    { id: 'mutan', n: 'Pemburu Mutasi', anim: 'glitch', need: '50 ikan bermutasi', test: (s) => s.stats.muts >= 50 },
    { id: 'raja', n: 'Raja Danau', anim: 'gold', need: 'Capai level 25', test: (s) => s.lvl >= 25 },
    { id: 'juragan', n: 'Juragan Koin', anim: 'gold', need: 'Total penghasilan 1 juta', test: (s) => s.stats.earned >= 1e6 },
    { id: 'es', n: 'Penguasa Es', anim: 'ice', need: 'Buka Danau Beku', test: (s) => s.locs.includes('beku') },
    { id: 'kosmik', n: 'Penjelajah Kosmik', anim: 'neon', need: 'Buka Danau Langit', test: (s) => s.locs.includes('langit') },
    { id: 'legenda', n: 'Legenda Samudra', anim: 'neon', need: 'Tangkap ikan Eternal', test: (s) => bar(s, 8) >= 1 },
    { id: 'sultan', n: 'Sultan Pancing', anim: 'gold', need: 'Punya 10 juta koin', test: (s) => s.coins >= 1e7 },
    { id: 'dewa', n: 'Dewa Pancing', anim: 'fire', need: 'Capai level 60', test: (s) => s.lvl >= 60 },
    { id: 'admin', n: 'Pembasmi ADMIN', anim: 'fire', need: 'Tangkap ikan ADMIN', test: (s) => bar(s, 9) >= 1 },
    { id: 'greatest', n: 'SANG GREATEST', anim: 'prism', need: 'Tangkap ikan GREATEST', test: (s) => bar(s, 10) >= 1 },
    { id: 'tunas', n: 'Tunas Baru', anim: 'none', need: 'Tangkap 1 ikan', test: (s) => s.stats.catches >= 1 },
    { id: 'tukang', n: 'Tukang Umpan', anim: 'none', need: 'Lempar pancing 25 kali', test: (s) => s.stats.casts >= 25 },
    { id: 'bocah', n: 'Bocah Danau', anim: 'shine', need: 'Capai level 5', test: (s) => s.lvl >= 5 },
    { id: 'penabung', n: 'Si Penabung', anim: 'gold', need: 'Punya 1.000 koin', test: (s) => s.coins >= 1000 },
    { id: 'sahabat', n: 'Sahabat Hewan', anim: 'shine', need: 'Miliki 2 pet', test: (s) => (s.pets || []).length >= 2 },
    { id: 'modis', n: 'Si Modis', anim: 'rainbow', need: 'Miliki 3 kosmetik', test: (s) => (s.cosOwn || []).length >= 3 },
    { id: 'jelajah', n: 'Penjelajah', anim: 'shine', need: 'Buka 3 danau', test: (s) => s.locs.length >= 3 },
    { id: 'juru', n: 'Juru Kail', anim: 'ice', need: 'Tangkap 500 ikan', test: (s) => s.stats.catches >= 500 },
    { id: 'jitu', n: 'Penembak Jitu', anim: 'neon', need: '50 tarikan sempurna', test: (s) => (s.stats.perfect || 0) >= 50 },
    { id: 'ahliaq', n: 'Ahli Akuarium', anim: 'ice', need: 'Buka 12 slot kolam raksasa', test: (s) => (s.aqSlots || 0) >= 12 },
    { id: 'maniak', n: 'Maniak Joran', anim: 'gold', need: 'Miliki 5 joran', test: (s) => s.rods.length >= 5 },
    { id: 'setia', n: 'Pemain Setia', anim: 'rainbow', need: 'Bermain 10 jam', test: (s) => (s.stats.play || 0) >= 36000 },
    { id: 'badai', n: 'Penguasa Badai', anim: 'neon', need: 'Tangkap 5.000 ikan', test: (s) => s.stats.catches >= 5000 },
    { id: 'arsip', n: 'Sang Arsiparis', anim: 'prism', need: 'Isi 100 spesies di indeks', test: (s) => dexN(s) >= 100 },
    { id: 'raksasa', n: 'Penakluk Raksasa', anim: 'fire', need: 'Tangkap ikan 1 ton atau lebih', test: (s) => (s.stats.best || 0) >= 1000 },
    { id: 'miliarder', n: 'Miliarder Laut', anim: 'prism', need: 'Total penghasilan 1 miliar', test: (s) => s.stats.earned >= 1e9 },
    { id: 'mitos', n: 'Pemburu Mitos', anim: 'fire', need: 'Tangkap 10 ikan Eternal atau lebih langka', test: (s) => bar(s, 8) >= 10 },
  ];
  const TIERS = [['Mudah', ['pemula', 'tunas', 'tukang', 'bocah', 'penabung', 'sahabat', 'modis', 'jelajah', 'penyabar']],
    ['Sedang', ['pemburu', 'kolektor', 'mutan', 'raja', 'es', 'juru', 'jitu', 'ahliaq', 'maniak', 'setia']],
    ['Sulit', ['juragan', 'kosmik', 'legenda', 'sultan', 'badai', 'arsip', 'raksasa']],
    ['Legenda', ['dewa', 'miliarder', 'mitos', 'admin', 'greatest']]];
  D.STITLES.forEach((t) => { TIERS.forEach(([n, ids], ti) => { const k = ids.indexOf(t.id); if (k >= 0) { t.tier = n; t.ord = ti * 100 + k; } }); if (t.ord == null) t.ord = 999; });
  D.STITLES.sort((a, b) => a.ord - b.ord);
  D.STI = {}; D.STITLES.forEach((t) => (D.STI[t.id] = t));

  /* ---------- logika ---------- */
  const S = () => G.state;
  G.cosBonus = function () {
    const s = S(), o = { luck: 0, speed: 0, mut: 0, val: 0, xp: 0 };
    if (!s.cos) return o;
    SLOTS4.forEach((k) => { const c = D.COI[s.cos[k]]; if (c && s.cosOwn && s.cosOwn.includes(c.id)) for (const q in c.b) o[q] = (o[q] || 0) + c.b[q]; });
    return o;
  };
  G.cosBuy = function (id) {
    const s = S(), c = D.COI[id]; if (!c) return 'none';
    if (s.cosOwn.includes(id)) return 'own';
    if (s.lvl < c.lvl) return 'lvl';
    if (s.coins < c.price) return 'coin';
    s.coins -= c.price; s.cosOwn.push(id); s.cos[c.slot] = id; G.save(); G.emit('cos'); return 'ok';
  };
  G.cosUse = function (id) {
    const s = S(), c = D.COI[id]; if (!c || !s.cosOwn.includes(id)) return;
    s.cos[c.slot] = s.cos[c.slot] === id ? '' : id; G.save(); G.emit('cos');
  };
  G.titleOk = (id) => { const t = D.STI[id]; return !!t && t.test(S()); };
  G.titleUse = function (id) { if (!G.titleOk(id)) return false; S().title = id; G.save(); G.emit('cos'); return true; };
  C.tag = () => { const c = S().cos || {}; return [c.hat || '', c.back || '', c.aura || '', c.face || ''].join('|'); };
  C.parse = (tag) => { if (!tag) return null; const p = String(tag).split('|'); const o = { hat: D.COI[p[0]] && D.COI[p[0]].slot === 'hat' ? p[0] : '', back: D.COI[p[1]] && D.COI[p[1]].slot === 'back' ? p[1] : '', aura: D.COI[p[2]] && D.COI[p[2]].slot === 'aura' ? p[2] : '', face: D.COI[p[3]] && D.COI[p[3]].slot === 'face' ? p[3] : '' }; return o.hat || o.back || o.aura || o.face ? o : null; };
  C.self = () => { const s = S(); if (!s.cos || !s.cosOwn) return null; const o = { hat: s.cosOwn.includes(s.cos.hat) ? s.cos.hat : '', back: s.cosOwn.includes(s.cos.back) ? s.cos.back : '', aura: s.cosOwn.includes(s.cos.aura) ? s.cos.aura : '', face: s.cosOwn.includes(s.cos.face) ? s.cos.face : '' }; return o.hat || o.back || o.aura || o.face ? o : null; };
  C.titleOf = (id) => (D.STI[id] || D.STI.pemula);
  C.pf = () => { const s = S(); let best = 0; const t = s.stats.byRar || {}; for (const k in t) if (t[k] > 0) best = Math.max(best, +k); return [s.stats.catches | 0, dexN(s), best, Math.floor((s.stats.play || 0) / 60)].join('|'); };
  C.bonusText = (b) => { const L = { luck: 'Luck', speed: 'Gigitan', mut: 'Mutasi', val: 'Harga jual', xp: 'XP' }, out = []; for (const k in b) out.push(L[k] + ' +' + Math.round(b[k] * 1000) / 10 + '%'); return out.join(' · '); };

  /* ---------- gambar kosmetik di karakter ---------- */
  function headOf(sh) { // atas kepala & titik tengah dari sprite menghadap bawah
    if (sh.head) return sh.head;
    if (sh._head) return sh._head;
    let top = 2, cx = sh.w / 2, hw = 6;
    try {
      const cv = sh.down[0], g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data;
      let ty = -1, mn = 99, mx = 0;
      for (let y = 0; y < cv.height && ty < 0; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 40) { ty = y; break; }
      if (ty >= 0) { top = ty; for (let y = ty; y < ty + 8; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 40) { mn = Math.min(mn, x); mx = Math.max(mx, x); } cx = (mn + mx + 1) / 2; hw = Math.max(4, (mx - mn + 1) / 2); }
    } catch (e) { /* abaikan */ }
    return (sh._head = { top, cx, hw });
  }
  const px = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const star = (g, x, y, col) => { px(g, x, y - 1, 1, 3, col); px(g, x - 1, y, 3, 1, col); };

  function drawHat(g, id, hx, ty, hw, t) {
    const R = (x, y, w, h, c) => px(g, hx + x, ty + y, w, h, c);
    if (id === 'jerami') { R(-hw - 2, 2, hw * 2 + 4, 2, '#8a6a2a'); R(-hw - 2, 1, hw * 2 + 4, 1, '#e8c870'); R(-hw + 1, -3, hw * 2 - 2, 4, '#f0d888'); R(-hw + 1, -3, hw * 2 - 2, 1, '#fff0b0'); R(-hw + 1, 0, hw * 2 - 2, 1, '#c8302a'); }
    else if (id === 'nelayan') { R(-hw - 2, 2, hw * 2 + 4, 2, '#2a4a3a'); R(-hw - 1, 1, hw * 2 + 2, 1, '#6a9a78'); R(-hw + 1, -3, hw * 2 - 2, 4, '#5a8a68'); R(-hw + 1, -3, hw * 2 - 2, 1, '#8ac098'); R(-hw + 1, 0, hw * 2 - 2, 1, '#e8d878'); R(hw - 3, -1, 2, 2, '#fff'); }
    else if (id === 'penyihir') {
      R(-hw - 3, 2, hw * 2 + 6, 2, '#2a1658'); R(-hw - 2, 1, hw * 2 + 4, 1, '#6a46b8');
      const lv = [[hw * 2 - 2, 0, 3], [hw * 2 - 5, -3, 3], [hw * 2 - 8, -6, 3], [Math.max(2, hw * 2 - 11), -9, 3]];
      lv.forEach(([w, y, hh], i) => { R(-Math.floor(w / 2) + (i > 1 ? 1 : 0), y, w, hh, i % 2 ? '#5a38a0' : '#4a2a8a'); R(-Math.floor(w / 2) + (i > 1 ? 1 : 0), y, w, 1, '#8a6ad8'); });
      R(-hw + 1, 0, hw * 2 - 2, 1, '#ffd24a');
      if (Math.sin(t * 5) > -0.3) star(g, hx + 1, ty - 5, '#fff6b0'); if (Math.sin(t * 4 + 2) > 0) px(g, hx - 3, ty - 1, 1, 1, '#ffe27a');
    }
    else if (id === 'mahkota') {
      R(-hw + 1, -1, hw * 2 - 2, 3, '#d8a020'); R(-hw + 1, -1, hw * 2 - 2, 1, '#ffe27a'); R(-hw + 1, 1, hw * 2 - 2, 1, '#8a5a10');
      [-hw + 1, -1, hw - 3].forEach((x, i) => { R(x, -4, 2, 3, '#f0c030'); R(x, -4, 2, 1, '#fff0a0'); px(g, hx + x, ty - 5, 2, 1, i === 1 ? '#5ac8ff' : '#ff4a5a'); });
      R(-1, 0, 2, 2, '#5ac8ff'); if (Math.sin(t * 6) > 0.5) star(g, hx - hw + 2, ty - 5, '#fff');
    }
    else if (id === 'halo') {
      const by = ty - 4 + Math.round(Math.sin(t * 3) * 1);
      g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(hx, by, 1, hx, by, 13); gr.addColorStop(0, 'rgba(120,255,240,.4)'); gr.addColorStop(1, 'rgba(120,255,240,0)'); g.fillStyle = gr; g.fillRect(hx - 14, by - 10, 28, 20); g.globalCompositeOperation = 'source-over';
      R(-hw + 1, by - ty, hw * 2 - 2, 1, '#b8fff6'); R(-hw + 2, by - ty - 1, hw * 2 - 4, 1, '#58f0e0'); R(-hw + 2, by - ty + 1, hw * 2 - 4, 1, '#58f0e0'); R(-hw + 3, by - ty - 1, hw * 2 - 6, 1, '#e8fffc');
    }
    else if (id === 'naga') {
      [-1, 1].forEach((s2) => { const bx = hx + s2 * (hw - 1); px(g, bx - (s2 < 0 ? 2 : 0), ty + 1, 3, 2, '#2a1018'); px(g, bx + s2 * 1 - (s2 < 0 ? 1 : 0), ty - 1, 2, 3, '#c82a2a'); px(g, bx + s2 * 2 - (s2 < 0 ? 1 : 0), ty - 3, 2, 3, '#ff5a3a'); px(g, bx + s2 * 3 - (s2 < 0 ? 1 : 0), ty - 5, 1, 2, '#ffd070'); });
      const f = (Math.sin(t * 12) + 1) / 2; px(g, hx - 1, ty - 3 - Math.round(f * 2), 2, 2, f > 0.5 ? '#ffb040' : '#ff6a2a');
    }
  }
  function wingRows(g, cx, cy, side, w, h, fl, colA, colB, shape) {
    for (let r = 0; r < h; r++) {
      const k = r / h; let ww;
      if (shape === 'bat') ww = Math.round(w * (r < 3 ? 0.5 + r * 0.17 : 1 - Math.abs(k - 0.35) * 0.7) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.5 + 0.1)) + 0.25));
      else if (shape === 'butter') ww = Math.round(w * (k < 0.55 ? 0.65 + k * 0.6 : 1.15 - (k - 0.55) * 1.7));
      else ww = Math.round(w * (1 - k * 0.55) * (0.7 + 0.3 * Math.sin(Math.PI * Math.min(1, k * 1.8))));
      ww = Math.max(1, ww);
      const x0 = side < 0 ? cx - ww - Math.round(fl * (1 - k * 0.3)) : cx + Math.round(fl * (1 - k * 0.3));
      px(g, x0, cy + r - Math.round(fl * 0.4 * (1 - k)), ww, 1, r % 3 === 1 ? colB : colA);
      px(g, side < 0 ? x0 : x0 + ww - 1, cy + r - Math.round(fl * 0.4 * (1 - k)), 1, 1, 'rgba(16,10,24,.9)');
    }
  }
  function drawFace(g, id, cx, ey, dir, t) {
    if (dir === 1) return;
    const front = dir === 0, sx = dir === 2 ? cx - 8 : cx + 3;
    const P = (x, y, w, h, c) => px(g, x, y, w, h, c);
    if (id === 'kacamata') {
      if (front) { P(cx - 6, ey - 1, 5, 4, '#10141c'); P(cx + 1, ey - 1, 5, 4, '#10141c'); P(cx - 1, ey, 2, 1, '#10141c'); P(cx - 5, ey, 1, 1, '#6aa8e8'); P(cx + 2, ey, 1, 1, '#6aa8e8'); P(cx - 6, ey - 1, 5, 1, '#3a4660'); P(cx + 1, ey - 1, 5, 1, '#3a4660'); }
      else { P(sx, ey - 1, 5, 4, '#10141c'); P(sx + 1, ey, 1, 1, '#6aa8e8'); P(sx, ey - 1, 5, 1, '#3a4660'); P(dir === 2 ? sx + 5 : sx - 3, ey, 3, 1, '#10141c'); }
    } else if (id === 'hati') {
      const heart = (x, y) => { P(x, y, 2, 1, '#ff5a8a'); P(x + 3, y, 2, 1, '#ff5a8a'); P(x - 1, y + 1, 7, 1, '#ff7aa8'); P(x, y + 2, 5, 1, '#ff5a8a'); P(x + 1, y + 3, 3, 1, '#e03a6a'); P(x + 2, y + 4, 1, 1, '#c02a56'); P(x, y + 1, 1, 1, '#ffd0e0'); };
      if (front) { heart(cx - 6, ey - 1); heart(cx + 1, ey - 1); P(cx - 1, ey, 2, 1, '#e03a6a'); } else heart(sx, ey - 1);
    } else if (id === 'goggle') {
      const lens = (x) => { P(x, ey - 1, 5, 5, '#1a2a3a'); P(x + 1, ey, 3, 3, '#58e0f0'); P(x + 1, ey, 1, 1, '#ffffff'); P(x + 3, ey + 2, 1, 1, '#2a9ac0'); };
      if (front) { P(cx - 8, ey + 1, 16, 1, '#2a2a34'); lens(cx - 6); lens(cx + 1); P(cx - 1, ey + 1, 2, 1, '#e8a02a'); } else { lens(sx); P(dir === 2 ? sx + 5 : sx - 5, ey + 1, 5, 1, '#2a2a34'); }
    } else if (id === 'masker') {
      if (front) { P(cx - 5, ey + 3, 11, 4, '#1c2030'); P(cx - 5, ey + 3, 11, 1, '#3a4260'); P(cx - 6, ey + 2, 1, 2, '#1c2030'); P(cx + 6, ey + 2, 1, 2, '#1c2030'); P(cx - 2, ey + 5, 5, 1, '#0e1220'); }
      else { P(sx - (dir === 2 ? 0 : -1), ey + 3, 6, 4, '#1c2030'); P(sx - (dir === 2 ? 0 : -1), ey + 3, 6, 1, '#3a4260'); }
    } else if (id === 'visor') {
      const hue = (Math.sin(t * 4) + 1) / 2, c1 = hue > 0.5 ? '#ff3ad8' : '#3af0ff';
      if (front) { P(cx - 7, ey - 1, 14, 3, '#14102a'); P(cx - 6, ey, 12, 1, c1); P(cx - 6 + Math.floor(((t * 14) % 12)), ey, 2, 1, '#ffffff'); P(cx - 7, ey + 2, 14, 1, '#6a1ab8'); }
      else { P(sx - 1, ey - 1, 7, 3, '#14102a'); P(sx, ey, 5, 1, c1); }
    } else if (id === 'mata') {
      const pu = 0.6 + 0.4 * Math.sin(t * 6);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * pu; g.fillStyle = '#ff3a1a';
      const xs = front ? [cx - 5, cx + 2] : [sx + 1];
      xs.forEach((x) => { g.beginPath(); g.arc(x + 1.5, ey + 1, 4.5, 0, 6.2832); g.fill(); }); g.restore();
      xs.forEach((x) => { P(x, ey, 3, 2, '#ff2a10'); P(x + 1, ey, 1, 2, '#ffe27a'); P(x, ey - 1, 3, 1, '#7a0a08'); });
    }
  }
  function drawBack(g, id, cx, cy, dir, t, hh) {
    const side = dir === 2 || dir === 3, fl = (Math.sin(t * 3.4) + 1) * 1.6, off = side ? (dir === 2 ? 2 : -2) : 0;
    if (id === 'ransel') { px(g, cx - 5 + off, cy + 1, 10, 9, '#3a2418'); px(g, cx - 4 + off, cy + 1, 8, 8, '#8a5a30'); px(g, cx - 4 + off, cy + 1, 8, 1, '#b8844a'); px(g, cx - 2 + off, cy + 5, 4, 3, '#6a3e20'); px(g, cx - 1 + off, cy + 6, 2, 1, '#e8c870'); return; }
    if (id === 'jubah') {
      const sw = Math.round(Math.sin(t * 2) * 1.2);
      for (let r = 0; r < 15; r++) { const w = 12 + Math.round(r * 0.55) + (side ? -4 : 0); px(g, cx - Math.floor(w / 2) + Math.round(sw * r / 14) + off, cy + r, w, 1, r % 4 === 3 ? '#16204a' : '#1e2c66'); px(g, cx - Math.floor(w / 2) + Math.round(sw * r / 14) + off, cy + r, 1, 1, '#0a1030'); }
      [[-3, 3], [3, 7], [-1, 11], [4, 12], [-4, 8]].forEach(([x, y], i) => { if (Math.sin(t * 4 + i * 1.7) > -0.2) px(g, cx + x + off, cy + y, 1, 1, i % 2 ? '#fff6b0' : '#c8b8ff'); });
      return;
    }
    const sp = side ? 7 : 11, w = side ? 11 : 17;
    const pal = { kupu: ['#ffb0d8', '#8ac8ff', 'butter'], malaikat: ['#ffffff', '#ffe9a6', 'feather'], iblis: ['#8a1a2a', '#4a0a18', 'bat'], api: ['#ff7a2a', '#ffd04a', 'feather'] }[id];
    if (!pal) return;
    if (id === 'malaikat') { g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(cx, cy + 6, 2, cx, cy + 6, 22); gr.addColorStop(0, 'rgba(255,240,180,.25)'); gr.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = gr; g.fillRect(cx - 24, cy - 16, 48, 44); g.globalCompositeOperation = 'source-over'; }
    const hgt = id === 'kupu' ? 14 : 16;
    if (side) wingRows(g, cx + off, cy, dir === 2 ? 1 : -1, w, hgt, fl, pal[0], pal[1], pal[2]);
    else { wingRows(g, cx - 5, cy - 4, -1, w, hgt + 2, fl, pal[0], pal[1], pal[2]); wingRows(g, cx + 5, cy - 4, 1, w, hgt + 2, fl, pal[0], pal[1], pal[2]); }
    if (id === 'api' && Math.random() < 0.3) px(g, cx + (Math.random() - 0.5) * 24, cy + 4 + Math.random() * 12, 1, 1, '#ffd04a');
    void sp; void hh;
  }
  function drawAura(g, id, gx, gy, t) {
    const n = 22, spin = t * (id === 'petir' ? 5 : 2);
    const col = { sakura: ['#ffb0cc', '#ff7aa8'], air: ['#a8e8ff', '#4ab8f0'], petir: ['#fff27a', '#ffffff'], galaksi: ['#c8b8ff', '#7a58e8'], pelangi: null, hampa: ['#ff3b4e', '#5a2a9a'] }[id];
    g.globalCompositeOperation = 'lighter';
    const base = col ? col[1] : '#ffffff';
    const gr = g.createRadialGradient(gx, gy, 1, gx, gy, 15); gr.addColorStop(0, base + '55'); gr.addColorStop(1, base + '00'); g.fillStyle = gr; g.beginPath(); g.ellipse(gx, gy, 15, 7, 0, 0, 6.2832); g.fill();
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < n; i++) {
      const a = spin + i * (6.2832 / n), rx = 11 + (id === 'air' ? Math.sin(t * 3 + i) * 1.2 : 0), x = gx + Math.cos(a) * rx, y = gy + Math.sin(a) * rx * 0.42;
      const c = id === 'pelangi' ? 'hsl(' + ((i * 16 + t * 90) % 360 | 0) + ',95%,62%)' : (i % 3 === 0 ? col[1] : col[0]);
      if (id === 'petir') { if ((i + Math.floor(t * 12)) % 3 === 0) { px(g, x, y - 1, 1, 3, c); px(g, x + 1, y, 1, 1, '#fff'); } continue; }
      px(g, x, y, i % 2 ? 2 : 1, 1, c);
      if (id === 'galaksi' && Math.sin(t * 4 + i) > 0.6) star(g, x, y - 2, '#fff');
      if (id === 'hampa' && i % 4 === 0) px(g, gx + Math.cos(a * -1.5) * 5, gy + Math.sin(a * -1.5) * 2, 1, 1, '#ff3b4e');
    }
    if (id === 'sakura') { for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; px(g, gx + Math.sin(t + i * 2.1) * 8, gy - 12 + q * 12, 2, 1, '#ffc0d8'); } }
    if (id === 'hampa') { g.fillStyle = 'rgba(30,8,40,.35)'; g.beginPath(); g.ellipse(gx, gy, 8, 3.2, 0, 0, 6.2832); g.fill(); }
  }
  /* fase 0 = di belakang karakter (aura, punggung bila tak menghadap atas); fase 1 = di depan (topi, punggung saat menghadap atas) */
  C.draw = function (g, cs, dx, dy, sh, dir, t, phase, only) {
    if (!cs) return;
    const hd = headOf(sh), cx = dx + hd.cx, shy = dy + 12;
    if (phase === 0) {
      if (cs.aura && (!only || only === 'aura')) drawAura(g, cs.aura, dx + sh.w / 2, dy + sh.feetY - 1, t);
      if (cs.back && dir !== 1 && (!only || only === 'back')) drawBack(g, cs.back, dx + sh.w / 2, shy, dir, t);
    } else {
      if (cs.back && dir === 1 && (!only || only === 'back')) drawBack(g, cs.back, dx + sh.w / 2, shy, dir, t);
      if (cs.face && (!only || only === 'face')) drawFace(g, cs.face, Math.round(dir === 2 ? cx - 1 : dir === 3 ? cx + 1 : cx), dy + hd.top + 12, dir, t);
      if (cs.hat && (!only || only === 'hat')) drawHat(g, cs.hat, Math.round(dir === 2 ? cx - 1 : dir === 3 ? cx + 1 : cx), dy + hd.top, Math.max(4, Math.round(hd.hw * 0.8)), t);
    }
  };
  const iconC = {};
  C.icon = function (id, size) {
    const k = id + ':' + (size || 36); if (iconC[k]) return iconC[k];
    const c = D.COI[id]; const cv = document.createElement('canvas'); cv.width = cv.height = size || 36; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const sh = { w: 36, h: 36, feetY: 28, head: { top: c.slot === 'hat' ? 24 : 12, cx: 18, hw: 6 } };
    g.save(); const sc = (size || 36) / 36; g.scale(sc, sc); g.translate(18, 20); g.scale(1.55, 1.55); g.translate(-18, -20);
    if (c.slot === 'hat') C.draw(g, { hat: id }, 0, 0, sh, 0, 0.6, 1, 'hat');
    else if (c.slot === 'face') { sh.head.top = 7; C.draw(g, { face: id }, 0, 0, sh, 0, 0.6, 1, 'face'); }
    else if (c.slot === 'back') { C.draw(g, { back: id }, 0, 0, sh, 0, 0.6, 0, 'back'); }
    else C.draw(g, { aura: id }, 0, 0, sh, 0, 0.6, 0, 'aura');
    g.restore(); return (iconC[k] = cv);
  };
  C.iconURL = (id) => C.icon(id, 72).toDataURL();

  /* ---------- UI: tab Gaya ---------- */
  const U = () => PA.UI;
  let mode = 'cos';
  function titleEl(id, big) { const t = C.titleOf(id); const w = document.createElement('span'); w.className = 'tw'; const e = document.createElement('span'); e.className = 'stl ti-' + t.anim + (big ? ' big' : ''); e.textContent = t.n; w.appendChild(e); return w; }
  C.titleEl = titleEl;
  function tabGaya(b) {
    const u = U(), h = u.h, s = S();
    b.appendChild(h('div', { class: 'sub' }, [['cos', 'Kosmetik'], ['rod', 'Skin Joran'], ['ti', 'Title']].map(([id, n]) => h('button', { class: 'btn sm' + (mode === id ? ' on' : ''), onclick: () => { mode = id; PA.Audio.play('tab'); u.refresh(); } }, n))));
    if (mode === 'ti') {
      b.appendChild(h('p', { class: 'small dim', style: 'margin:.3rem 0' }, 'Title tampil di atas namamu dan terlihat semua pemain. Buka dengan mencapai syaratnya.'));
      const list = h('div', { class: 'list' }); b.appendChild(list);
      D.STITLES.forEach((t) => {
        const ok = t.test(s), on = s.title === t.id;
        list.appendChild(h('div', { class: 'item' + (on ? ' eq' : '') + (ok ? '' : ' lock') },
          h('div', { class: 'grow' }, h('h4', null, titleEl(t.id, true)), h('p', null, h('b', { class: 'gold' }, '[' + (t.tier || '?') + '] '), ok ? 'Terbuka · ' + t.need : 'Syarat: ' + t.need)),
          h('div', { class: 'act' }, on ? h('button', { class: 'btn sm', disabled: true }, 'Dipakai') : h('button', { class: 'btn sm ' + (ok ? 'ok' : ''), disabled: !ok, onclick: () => { G.titleUse(t.id); PA.Audio.play('unlock'); u.refresh(); } }, ok ? 'Pakai' : 'Terkunci'))));
      });
      return;
    }
    if (mode === 'rod') {
      b.appendChild(h('p', { class: 'small dim', style: 'margin:.3rem 0' }, 'Skin hanya mengubah tampilan joran, efek, dan warna pelampung. Statistik tetap dari joran yang kamu pegang. Joran yang kamu miliki gratis dipakai sebagai skin.'));
      const list = h('div', { class: 'list' }); b.appendChild(list);
      const cur = G.skinOf().id;
      D.RODS.forEach((r) => {
        const ok = G.skinOk(r.id), on = cur === r.id;
        let btn;
        if (ok) btn = h('button', { class: 'btn sm ' + (on ? '' : 'ok'), disabled: on, onclick: () => { G.skinUse(r.id); PA.Audio.play('unlock'); u.refresh(); } }, on ? 'Dipakai' : 'Pakai');
        else btn = h('button', { class: 'btn sm cta', disabled: s.coins < G.skinPrice(r.id), onclick: () => { const x = G.skinBuy(r.id); PA.Audio.play(x === 'ok' ? 'unlock' : 'error'); u.refresh(); } }, u.coin ? u.coin(G.skinPrice(r.id)) : '$' + G.skinPrice(r.id));
        list.appendChild(h('div', { class: 'item' + (on ? ' eq' : '') },
          h('div', { class: 'ic' }, h('img', { src: PA.rodURL(r), alt: r.name, style: 'image-rendering:auto;max-width:92%;max-height:92%' })),
          h('div', { class: 'grow' }, h('h4', null, r.name), h('p', null, 'Efek: ' + r.eff)), h('div', { class: 'act' }, btn)));
      });
      return;
    }
    const cb = G.cosBonus();
    b.appendChild(h('div', { class: 'item me', style: 'margin:.3rem 0' }, h('div', { class: 'grow' }, h('h4', null, 'Bonus kosmetik aktif'), h('p', { class: 'gold' }, Object.values(cb).some((v) => v) ? C.bonusText(Object.fromEntries(Object.entries(cb).filter(([, v]) => v))) : 'Belum ada yang dipakai'))));
    SLOTS4.forEach((slot) => {
      b.appendChild(h('div', { class: 'sect' }, SLOTN[slot]));
      const list = h('div', { class: 'list' }); b.appendChild(list);
      D.COSM.filter((c) => c.slot === slot).forEach((c) => {
        const own = s.cosOwn.includes(c.id), on = s.cos[slot] === c.id, lock = !own && s.lvl < c.lvl;
        let btn;
        if (own) btn = h('button', { class: 'btn sm ' + (on ? '' : 'ok'), onclick: () => { G.cosUse(c.id); PA.Audio.play(on ? 'click' : 'unlock'); u.refresh(); } }, on ? 'Lepas' : 'Pakai');
        else if (lock) btn = h('button', { class: 'btn sm', disabled: true }, 'Butuh Lv ' + c.lvl);
        else btn = h('button', { class: 'btn sm cta', disabled: s.coins < c.price, onclick: () => { const r = G.cosBuy(c.id); PA.Audio.play(r === 'ok' ? 'unlock' : 'error'); if (r === 'ok') u.toast('Memakai ' + c.n, 'good'); u.refresh(); } }, u.coin ? u.coin(c.price) : '$' + c.price);
        list.appendChild(h('div', { class: 'item' + (on ? ' eq' : '') + (lock ? ' lock' : '') },
          h('div', { class: 'ic' }, h('img', { src: C.iconURL(c.id), alt: c.n, style: 'image-rendering:pixelated;max-width:92%;max-height:92%' })),
          h('div', { class: 'grow' }, h('h4', null, c.n), h('p', null, c.d), h('p', { class: 'gold' }, C.bonusText(c.b))),
          h('div', { class: 'act' }, btn)));
      });
    });
  }
  const tabIdx = () => U().TABS.findIndex((t) => t.id === 'gaya');
  if (U() && tabIdx() < 0) U().registerTab({ id: 'gaya', n: 'Gaya', i: 'star', fn: tabGaya }, 'karakter');

  /* ---------- profil pemain ---------- */
  let ov = null;
  const wt = (m) => (m >= 60 ? Math.floor(m / 60) + ' jam ' + (m % 60) + ' mnt' : m + ' mnt');
  C.visitAq = async function (uid, name) {
    const r = await PA.MP.visitAq(uid), M = { ok: '', off: 'Online belum aktif', aq: 'Keluar dari akuarium dulu', busy: 'Selesaikan memancing dulu', none: (name || 'Pemain ini') + ' belum membagikan akuarium', err: 'Gagal memuat akuarium, coba lagi' };
    if (r === 'ok') { try { U().close(); } catch (e) { /* abaikan */ } U().toast('Mengunjungi akuarium ' + (name || ''), 'good'); } else U().toast(M[r] || 'Tidak bisa berkunjung', 'warn');
  };
  C.openProfile = function (uid) {
    const N = PA.Net, s = S(), me = !uid || uid === 'me' || (N && uid === N.uid);
    let p;
    if (me) {
      const pf = C.pf().split('|'); p = { n: s.name, lv: s.lvl, ch: s.char, ti: s.title, cs: C.tag(), pf: C.pf(), loc: s.loc, rod: s.rod, pt: s.pet, me: true, _pf: pf };
    } else { p = N && N.players.find((x) => x.uid === uid); if (!p) { U().toast('Pemain sudah tidak online', 'warn'); return; } }
    const pf = String(p.pf || '').split('|').map((x) => +x || 0);
    if (ov) ov.remove();
    const h = U().h, close = () => { if (ov) { ov.remove(); ov = null; } };
    const cs = me ? C.parse(C.tag()) : C.parse(p.cs);
    const cell = (k, v) => h('div', { class: 'pfc' }, h('b', null, v), h('small', null, k));
    const L = D.LI && D.LI[p.loc], R = D.ROI && D.ROI[p.rod], rar = D.RAR[clamp(pf[2] || 0, 0, 10)];
    ov = h('div', { id: 'prof', onclick: (e) => { if (e.target === ov) close(); } }, h('div', { class: 'pcard' },
      h('div', { class: 'phead' }, h('img', { src: PA.portraitURL(p.ch || 'mimi'), alt: '' }), h('div', { class: 'pn' }, h('h3', null, p.n, ' ', h('span', { class: 'tag' }, 'Lv ' + p.lv)), titleEl(p.ti && D.STI[p.ti] ? p.ti : 'pemula', true))),
      h('div', { class: 'pcos' }, SLOTS4.map((k) => { const id = cs && cs[k]; return h('div', { class: 'pslot' + (id ? ' on' : '') }, id ? h('img', { src: C.iconURL(id), alt: '' }) : null, h('small', null, id ? D.COI[id].n : SLOTN[k])); })),
      h('div', { class: 'pgrid' }, cell('Tangkapan', (pf[0] || 0).toLocaleString('id-ID')), cell('Spesies', pf[1] || 0), cell('Terbaik', rar ? rar.name : '-'), cell('Waktu main', wt(pf[3] || 0))),
      h('p', { class: 'small dim', style: 'margin:.5rem 0 0;text-align:center' }, (L ? L.name : '') + (R ? ' · ' + R.name : '') + (p.pt && D.PI && D.PI[p.pt] ? ' · Pet ' + D.PI[p.pt].n : '')),
      h('div', { class: 'pbtn' },
        !me && PA.MP && PA.MP.goTo ? h('button', { class: 'btn sm ok', onclick: () => { const r = PA.MP.goTo(p.uid); close(); if (r === 'ok') { U().close(); U().toast('Menuju ' + p.n, 'good'); } else U().toast(r === 'aq' ? 'Keluar dari akuarium dulu' : r === 'busy' ? 'Selesaikan memancing dulu' : 'Tidak bisa menemui sekarang', 'warn'); } }, 'Temui') : null,
        !me ? h('button', { class: 'btn sm cta', onclick: () => { close(); C.visitAq(p.uid, p.n); } }, 'Akuarium') : null,
        me ? h('button', { class: 'btn sm cta', onclick: () => { close(); U().open('gaya'); } }, 'Ganti gaya') : null,
        h('button', { class: 'btn sm', onclick: close }, 'Tutup'))));
    document.body.appendChild(ov);
  };
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ov) { ov.remove(); ov = null; } });
})();
