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
    { id: 'kupluk', slot: 'hat', n: 'Kupluk Salju', price: 20000, lvl: 6, b: { luck: 0.04, mut: 0.005 }, d: 'Kupluk rajut merah dengan pom-pom putih.' },
    { id: 'bando', slot: 'hat', n: 'Bando Sakura', price: 20000, lvl: 6, b: { luck: 0.03, xp: 0.04 }, d: 'Bunga sakura merah muda di kedua sisi.' },
    { id: 'kristal', slot: 'back', n: 'Sayap Kristal', price: 28000000, lvl: 75, b: { luck: 0.3, mut: 0.05, val: 0.08 }, d: 'Bulu kristal es yang berkilau tajam.' },
    { id: 'semesta', slot: 'back', n: 'Sayap Semesta', price: 65000000, lvl: 85, b: { luck: 0.4, mut: 0.06, xp: 0.12 }, d: 'Selaput galaksi dengan bintang yang berkelip.' },
    { id: 'kaos_putih', slot: 'top', n: 'Kaos Putih', price: 800, lvl: 1, b: { luck: 0.01 }, o: { c: '#f2f4fa', c2: '#c8d0e0' }, d: 'Kaos polos yang nyaman.' },
    { id: 'kaos_merah', slot: 'top', n: 'Kaos Merah', price: 1500, lvl: 1, b: { luck: 0.01 }, o: { c: '#e8483c', c2: '#ffd0c8' }, d: 'Merah menyala, semangat mancing.' },
    { id: 'hoodie_biru', slot: 'top', n: 'Hoodie Biru', price: 8000, lvl: 5, b: { luck: 0.02 }, o: { outfit: 'hoodie', c: '#3a6ad8', c2: '#e4eeff' }, d: 'Hangat untuk pagi berkabut.' },
    { id: 'hoodie_hitam', slot: 'top', n: 'Hoodie Hitam', price: 12000, lvl: 8, b: { luck: 0.025 }, o: { outfit: 'hoodie', c: '#2c2c3a', c2: '#e8283c' }, d: 'Gaya misterius, tali merah.' },
    { id: 'jaket_kulit', slot: 'top', n: 'Jaket Kulit', price: 40000, lvl: 12, b: { luck: 0.03, speed: 0.02 }, o: { outfit: 'jacket', c: '#3a2a24', c2: '#d8a020' }, d: 'Jaket tebal dengan resleting emas.' },
    { id: 'seragam', slot: 'top', n: 'Seragam Pelaut', price: 60000, lvl: 15, b: { luck: 0.03, xp: 0.03 }, o: { outfit: 'sailor', c: '#f4f8ff', c2: '#3a6ac8', acc: ['ribbon'] }, d: 'Seragam sekolah rapi.' },
    { id: 'kimono_sakura', slot: 'top', n: 'Kimono Sakura', price: 120000, lvl: 20, b: { luck: 0.05 }, o: { outfit: 'kimono', c: '#ffb0cc', c2: '#e8508c' }, d: 'Motif sakura yang anggun.' },
    { id: 'seragam_ninja', slot: 'top', n: 'Seragam Ninja', price: 180000, lvl: 25, b: { luck: 0.05, val: 0.02 }, o: { outfit: 'ninja', c: '#2a2a3a', c2: '#e84048' }, d: 'Senyap dan gesit.' },
    { id: 'mantel_malam', slot: 'top', n: 'Mantel Malam', price: 600000, lvl: 35, b: { luck: 0.08, xp: 0.04 }, o: { outfit: 'coat', c: '#1c2034', c2: '#3a6ad8' }, d: 'Mantel panjang biru malam.' },
    { id: 'gaun_putri', slot: 'top', n: 'Gaun Putri', price: 900000, lvl: 40, b: { luck: 0.09, val: 0.04 }, o: { outfit: 'dress', c: '#f8c8ec', c2: '#ffffff' }, d: 'Gaun pesta yang mengembang.' },
    { id: 'jubah_naga', slot: 'top', n: 'Jubah Naga', price: 6000000, lvl: 58, b: { luck: 0.16, mut: 0.02 }, o: { outfit: 'cape', c: '#8a1a2a', c2: '#ffd04a' }, d: 'Jubah merah dengan sulaman naga emas.' },
    { id: 'baju_emas', slot: 'top', n: 'Baju Emas', price: 14000000, lvl: 66, b: { luck: 0.2, val: 0.08, mut: 0.02 }, o: { outfit: 'jacket', c: '#f0c030', c2: '#fff4b0' }, d: 'Berkilau seperti harta karun.' },
    { id: 'jeans', slot: 'pants', n: 'Celana Jeans', price: 1000, lvl: 1, b: { luck: 0.01 }, o: { legs: 'long', c: '#3a5a9a' }, d: 'Biru klasik.' },
    { id: 'celana_hitam', slot: 'pants', n: 'Celana Hitam', price: 3000, lvl: 3, b: { luck: 0.012 }, o: { legs: 'long', c: '#22222c' }, d: 'Rapi dan serbaguna.' },
    { id: 'kargo', slot: 'pants', n: 'Celana Kargo', price: 12000, lvl: 7, b: { luck: 0.015, speed: 0.02 }, o: { legs: 'long', c: '#6a7a4a' }, d: 'Banyak kantong untuk umpan.' },
    { id: 'pendek', slot: 'pants', n: 'Celana Pendek', price: 1500, lvl: 1, b: { luck: 0.01 }, o: { legs: 'short', c: '#3a8ad8' }, d: 'Santai di tepi danau.' },
    { id: 'pendek_pantai', slot: 'pants', n: 'Celana Pantai', price: 9000, lvl: 6, b: { luck: 0.02 }, o: { legs: 'short', c: '#ff8a3a' }, d: 'Oranye cerah ala pantai.' },
    { id: 'rok_sekolah', slot: 'pants', n: 'Rok Sekolah', price: 4000, lvl: 3, b: { luck: 0.01, xp: 0.015 }, o: { legs: 'skirt', c: '#3a6ac8' }, d: 'Rok lipit biru.' },
    { id: 'rok_pink', slot: 'pants', n: 'Rok Pink', price: 15000, lvl: 9, b: { luck: 0.02 }, o: { legs: 'skirt', c: '#ff7aa8' }, d: 'Manis dan ceria.' },
    { id: 'celana_emas', slot: 'pants', n: 'Celana Emas', price: 5000000, lvl: 55, b: { luck: 0.12, val: 0.06 }, o: { legs: 'long', c: '#d8a020' }, d: 'Tenunan benang emas.' },
    { id: 'sneaker', slot: 'shoes', n: 'Sneaker Merah', price: 1200, lvl: 1, b: { luck: 0.01 }, o: { st: 'sneaker', c: '#e84048' }, d: 'Sol putih, siap lari.' },
    { id: 'sepatu_hitam', slot: 'shoes', n: 'Sepatu Hitam', price: 2000, lvl: 2, b: { luck: 0.01 }, o: { st: 'plain', c: '#22222c' }, d: 'Sepatu formal mengkilap.' },
    { id: 'sandal', slot: 'shoes', n: 'Sandal Jepit', price: 1500, lvl: 1, b: { luck: 0.008 }, o: { st: 'sandal', c: '#c8884a' }, d: 'Ringan dan adem.' },
    { id: 'boots_kulit', slot: 'shoes', n: 'Boots Kulit', price: 25000, lvl: 10, b: { luck: 0.02, speed: 0.03 }, o: { st: 'boot', c: '#5a3a24' }, d: 'Kuat menembus lumpur.' },
    { id: 'boots_salju', slot: 'shoes', n: 'Boots Salju', price: 70000, lvl: 16, b: { luck: 0.04 }, o: { st: 'boot', c: '#e8f0ff' }, d: 'Bulu putih tebal.' },
    { id: 'sepatu_neon', slot: 'shoes', n: 'Sneaker Neon', price: 400000, lvl: 30, b: { luck: 0.07, speed: 0.04 }, o: { st: 'sneaker', c: '#3af0ff' }, d: 'Menyala di malam hari.' },
    { id: 'boots_api', slot: 'shoes', n: 'Boots Api', price: 3000000, lvl: 50, b: { luck: 0.13, mut: 0.02 }, o: { st: 'boot', c: '#c8302a' }, d: 'Panas membara.' },
    { id: 'sepatu_emas', slot: 'shoes', n: 'Boots Emas', price: 9000000, lvl: 62, b: { luck: 0.18, val: 0.06 }, o: { st: 'boot', c: '#f0c030' }, d: 'Setiap langkah berkilau.' },
    { id: 'kacamata', slot: 'face', n: 'Kacamata Hitam', price: 2500, lvl: 1, b: { luck: 0.015 }, d: 'Gaya santai di tepi danau.' },
    { id: 'hati', slot: 'face', n: 'Kacamata Hati', price: 6000, lvl: 4, b: { luck: 0.02, xp: 0.02 }, d: 'Lensa merah muda berbentuk hati.' },
    { id: 'goggle', slot: 'face', n: 'Goggle Selam', price: 30000, lvl: 10, b: { luck: 0.04, speed: 0.03 }, d: 'Lensa cyan dengan tali karet.' },
    { id: 'masker', slot: 'face', n: 'Masker Ninja', price: 90000, lvl: 20, b: { luck: 0.05, val: 0.03 }, d: 'Kain gelap penutup separuh wajah.' },
    { id: 'visor', slot: 'face', n: 'Visor Cyber', price: 600000, lvl: 35, b: { luck: 0.09, xp: 0.05 }, d: 'Pita neon yang berkedip.' },
    { id: 'mata', slot: 'face', n: 'Mata Naga', price: 3500000, lvl: 52, b: { luck: 0.15, mut: 0.03 }, d: 'Mata merah membara berkilat.' },
  ];
  D.COI = {}; D.COSM.forEach((c) => (D.COI[c.id] = c));
  const SLOTN = { hat: 'Topi', face: 'Wajah', back: 'Punggung / Sayap', aura: 'Aura kaki', top: 'Baju', pants: 'Celana / Rok', shoes: 'Sepatu' }, SLOTS4 = ['hat', 'face', 'back', 'aura', 'top', 'pants', 'shoes'];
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
  const curLook = () => { const s = S(), c = D.CI[s.char]; return c && c.custom && s.look ? PA.lookCode(s.look) : ''; };
  C.tag = () => { const c = S().cos || {}; return [c.hat || '', c.back || '', c.aura || '', c.face || '', c.top || '', c.pants || '', c.shoes || '', curLook()].join('|'); };
  const okSlot = (id, slot) => (D.COI[id] && D.COI[id].slot === slot ? id : '');
  C.parse = (tag) => {
    if (!tag) return null; const p = String(tag).split('|');
    const o = { hat: okSlot(p[0], 'hat'), back: okSlot(p[1], 'back'), aura: okSlot(p[2], 'aura'), face: okSlot(p[3], 'face'), top: okSlot(p[4], 'top'), pants: okSlot(p[5], 'pants'), shoes: okSlot(p[6], 'shoes'), look: PA.lookParse(p[7]) };
    return o.hat || o.back || o.aura || o.face || o.top || o.pants || o.shoes || o.look ? o : null;
  };
  C.self = () => {
    const s = S(); if (!s.cos || !s.cosOwn) return null;
    const own = (k) => (s.cosOwn.includes(s.cos[k]) ? s.cos[k] : '');
    const o = { hat: own('hat'), back: own('back'), aura: own('aura'), face: own('face'), top: own('top'), pants: own('pants'), shoes: own('shoes'), look: curLook() ? PA.lookParse(curLook()) : null };
    return o.hat || o.back || o.aura || o.face || o.top || o.pants || o.shoes || o.look ? o : null;
  };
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
    else if (id === 'kupluk') {
      R(-hw, -2, hw * 2, 5, '#d8383c'); R(-hw, -2, hw * 2, 1, '#f46a6a'); R(-hw - 1, 2, hw * 2 + 2, 2, '#f4f4f8');
      for (let i = -hw + 1; i < hw; i += 2) R(i, -1, 1, 3, '#a82028');
      R(-2, -6, 5, 4, '#fafcff'); R(-1, -7, 3, 1, '#fafcff'); R(-2, -6, 2, 1, '#cfe0ff'); R(1, -4, 2, 2, '#cfd8ee');
    }
    else if (id === 'bando') {
      R(-hw, 0, hw * 2, 1, '#e8508c'); R(-hw + 1, -1, hw * 2 - 2, 1, '#ff90b8');
      [-1, 1].forEach((s2) => { const fx = s2 * (hw - 1); R(fx - 1, -3, 3, 3, '#ffb4cc'); R(fx, -4, 1, 1, '#ffd8e6'); R(fx, -2, 1, 1, '#fff0a0'); R(fx - 2, -2, 1, 1, '#ff8ab0'); R(fx + 2, -2, 1, 1, '#ff8ab0'); });
      if (Math.sin(t * 4) > 0.6) star(g, hx + hw, ty - 5, '#fff');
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
    if (id === 'ransel') { // ransel besar: kantong utama, tutup, kantong samping, gulungan tikar, tali (mencuat melewati badan supaya terlihat)
      const wd = side ? 14 : 25, x0 = cx - Math.floor(wd / 2) + off;
      px(g, x0 - 1, cy - 4, wd + 2, 5, '#2a1a10'); px(g, x0, cy - 3, wd, 4, '#6a8a4a'); px(g, x0, cy - 3, wd, 1, '#9ac070'); px(g, x0 + 2, cy - 2, wd - 4, 1, '#3a5a2a'); // gulungan tikar di atas
      px(g, x0 - 1, cy + 1, wd + 2, 15, '#3a2418'); px(g, x0, cy + 1, wd, 14, '#8a5a30'); px(g, x0, cy + 1, wd, 2, '#b8844a'); px(g, x0, cy + 13, wd, 2, '#6a3e20');
      px(g, x0 + 2, cy + 6, wd - 4, 6, '#6a3e20'); px(g, x0 + 2, cy + 6, wd - 4, 1, '#a8703c'); px(g, cx - 1 + off, cy + 8, 3, 2, '#e8c870'); px(g, cx + off, cy + 8, 1, 1, '#fff2b0');
      if (!side) { px(g, x0 - 4, cy + 5, 4, 8, '#3a2418'); px(g, x0 - 3, cy + 6, 3, 6, '#7a4c28'); px(g, x0 + wd, cy + 5, 4, 8, '#3a2418'); px(g, x0 + wd, cy + 6, 3, 6, '#7a4c28'); px(g, x0 - 3, cy + 6, 3, 1, '#b8844a'); px(g, x0 + wd, cy + 6, 3, 1, '#b8844a'); } // kantong samping
      px(g, x0 + 3, cy + 1, 2, 5, '#2a1a10'); px(g, x0 + wd - 5, cy + 1, 2, 5, '#2a1a10'); // tali bahu
      return; }
    if (id === 'jubah') { // jubah lebar berkibar: kerah, lipatan, tepi bergelombang, bintang kecil
      const sw = Math.round(Math.sin(t * 2) * 1.6), R = 24;
      for (let r = 0; r < R; r++) {
        const w = 24 + Math.round(r * 0.95) + (side ? -8 : 0), wob = Math.round(Math.sin(t * 3 + r * 0.5) * (r / R) * 1.5), xs = cx - Math.floor(w / 2) + Math.round(sw * r / R) + wob + off;
        const base = r % 5 === 4 ? '#16204a' : r < 3 ? '#2c3c8a' : '#1e2c66';
        px(g, xs - 1, cy + r - 1, w + 2, 1, '#0a1030'); px(g, xs, cy + r, w, 1, base);
        px(g, xs, cy + r, 2, 1, '#0a1030'); px(g, xs + w - 2, cy + r, 2, 1, '#0a1030'); // tepi gelap
        for (let f = 5; f < w - 3; f += 6) px(g, xs + f + (r > 8 ? Math.round((r - 8) * 0.1) : 0), cy + r, 1, 1, '#2e3e92'); // lipatan
      }
      px(g, cx - 8 + off, cy - 1, 16, 3, '#c8283a'); px(g, cx - 8 + off, cy - 1, 16, 1, '#ff6a7a'); px(g, cx - 1 + off, cy - 1, 3, 3, '#ffd24a'); // kerah merah + pengait emas
      [[-6, 5], [6, 9], [-2, 13], [7, 16], [-8, 11], [2, 19], [-5, 18]].forEach(([x, y], i) => { if (Math.sin(t * 4 + i * 1.7) > -0.3) { px(g, cx + x + off, cy + y, 2, 2, i % 2 ? '#fff6b0' : '#c8b8ff'); } });
      return;
    }
    const W = WINGS[id]; if (!W) return;
    thickWings(g, W, cx, cy, dir, t);
    void hh;
  }
  /* ---------- sayap tebal: kipas bulu berlapis + selaput + cahaya ---------- */
  const WINGS = {
    kupu: { fans: [{ n: 7, a0: -78, a1: -8, L: 30, w: 6 }, { n: 5, a0: 14, a1: 62, L: 21, w: 5 }], cols: ['#ffb0d8', '#ff7ab8', '#8ac8ff'], edge: '#ffffff', out: '#5a2a58', glow: '#ffa8e0', mem: '#ffc8e8', dots: true },
    malaikat: { fans: [{ n: 9, a0: -74, a1: -4, L: 33, w: 6 }, { n: 6, a0: 10, a1: 58, L: 23, w: 5 }], cols: ['#ffffff', '#f4f8ff', '#ffe9a6'], edge: '#ffd24a', out: '#b8a070', glow: '#fff0b0', halo: true },
    iblis: { fans: [{ n: 5, a0: -84, a1: -4, L: 34, w: 3 }, { n: 3, a0: 14, a1: 46, L: 22, w: 3 }], cols: ['#8a1a2a', '#c8283a', '#4a0a18'], edge: '#ff5a6a', out: '#200408', glow: '#ff2a3a', mem: '#7a1424', bat: true },
    api: { fans: [{ n: 9, a0: -76, a1: -2, L: 34, w: 6 }, { n: 6, a0: 12, a1: 60, L: 24, w: 5 }], cols: ['#ff5a1a', '#ff9a2a', '#ffd84a'], edge: '#fff4b0', out: '#7a1a08', glow: '#ff8a2a', fire: true },
    kristal: { fans: [{ n: 8, a0: -80, a1: -6, L: 36, w: 6 }, { n: 5, a0: 12, a1: 56, L: 25, w: 5 }], cols: ['#bdf4ff', '#7ae0ff', '#e8fcff'], edge: '#ffffff', out: '#2a6a9a', glow: '#7af0ff', sparkle: true },
    semesta: { fans: [{ n: 10, a0: -80, a1: -2, L: 38, w: 7 }, { n: 7, a0: 10, a1: 64, L: 27, w: 6 }], cols: ['#6a3ad8', '#b04af0', '#3a1a8a'], edge: '#ffe0ff', out: '#12062e', glow: '#a86aff', mem: '#2a1260', sparkle: true, stars: true },
  };
  function thickWings(g, W, cx, cy, dir, t) {
    const side = dir === 2 || dir === 3, flap = Math.sin(t * 3.4), sq = side ? 0.5 : 1;
    const draw1 = (sgn, ox) => {
      const px0 = cx + ox, py0 = cy + 2;
      // cahaya di belakang sayap
      g.save(); g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(px0 + sgn * 12 * sq, py0, 2, px0 + sgn * 12 * sq, py0, 34 * Math.max(0.6, sq)); gr.addColorStop(0, W.glow + '55'); gr.addColorStop(1, W.glow + '00'); g.fillStyle = gr; g.fillRect(px0 - 44, py0 - 40, 88, 80); g.restore();
      W.fans.forEach((fan, fi) => {
        const tips = [[px0, py0 + (fi ? 3 : -1)]];
        for (let j = 0; j < fan.n; j++) {
          const k = fan.n > 1 ? j / (fan.n - 1) : 0, base = (fan.a0 + (fan.a1 - fan.a0) * k) * Math.PI / 180;
          const ang = base + flap * 0.2 * (fi ? 0.7 : 1) * (1 - k * 0.3) + Math.sin(t * 2 + j) * 0.03;
          const len = fan.L * (W.bat ? 0.8 + 0.2 * Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.1)) : 0.72 + 0.28 * Math.sin(Math.PI * (0.25 + 0.75 * (1 - Math.abs(k - 0.25)))) ) * Math.max(0.55, sq + (side ? 0.2 : 0));
          const dx = Math.cos(ang) * sgn * (side ? 0.6 : 1), dy = Math.sin(ang);
          const col = W.cols[(j + fi) % 2], col2 = W.cols[2];
          for (let sidx = 2, st = Math.ceil(len); sidx <= st; sidx++) {
            const u = sidx / len, wd = Math.max(1, Math.round(fan.w * (W.bat ? 0.5 : 1) * (1 - Math.pow(u, 1.6) * 0.78)));
            const x = px0 + dx * sidx, y = py0 + dy * sidx + u * u * 5;
            px(g, x - wd / 2 - 1 * (sgn < 0 ? 0 : 0), y - wd / 2, 2, wd, W.out);          // garis tepi
          }
          for (let sidx = 2, st = Math.ceil(len); sidx <= st; sidx++) {
            const u = sidx / len, wd = Math.max(1, Math.round(fan.w * (W.bat ? 0.5 : 1) * (1 - Math.pow(u, 1.6) * 0.78)) - 1);
            const x = px0 + dx * sidx, y = py0 + dy * sidx + u * u * 5;
            px(g, x - wd / 2, y - wd / 2, 2, wd, u > 0.7 ? col2 : col);
            if (wd > 1) px(g, x - wd / 2, y - wd / 2, 2, 1, W.edge);                         // kilau atas
          }
          const tx = px0 + dx * len, ty = py0 + Math.sin(ang) * len + 5;
          tips.push([tx, ty]);
          if (W.sparkle && Math.sin(t * 5 + j * 1.9 + fi) > 0.7) star(g, Math.round(tx), Math.round(ty), '#ffffff');
          if (W.fire && Math.random() < 0.05) px(g, tx + (Math.random() - 0.5) * 4, ty - Math.random() * 6, 1, 1, '#ffe27a');
        }
        if (W.mem) { // selaput antar jari
          g.save(); g.globalAlpha = 0.85; g.fillStyle = W.mem; g.beginPath(); g.moveTo(tips[0][0], tips[0][1]);
          for (let i = 1; i < tips.length; i++) { const q = tips[i], pq = tips[i - 1], mx = (q[0] + pq[0]) / 2 * 0.9 + px0 * 0.1, my = (q[1] + pq[1]) / 2 - 1; if (i > 1) g.quadraticCurveTo(mx, my + 3, q[0], q[1]); else g.lineTo(q[0], q[1]); }
          g.closePath(); g.fill(); g.restore();
          if (W.bat) for (let i = 1; i < tips.length; i++) { g.strokeStyle = W.out; g.lineWidth = 1.2; g.beginPath(); g.moveTo(tips[0][0], tips[0][1]); g.lineTo(tips[i][0], tips[i][1]); g.stroke(); }
        }
        // pangkal sayap tebal (otot/penutup bulu)
        g.fillStyle = W.cols[0]; g.beginPath(); g.ellipse(px0 + sgn * 5 * sq, py0 + (fi ? 4 : -2), 7 * Math.max(0.6, sq), 5, sgn * -0.3, 0, 6.2832); g.fill();
        g.fillStyle = W.edge; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(px0 + sgn * 6 * sq, py0 + (fi ? 3 : -3), 4 * Math.max(0.6, sq), 2, sgn * -0.3, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        if (W.dots) for (let i = 0; i < 4; i++) px(g, px0 + sgn * (9 + i * 5) * sq, py0 + (fi ? 5 : -6) - i * (fi ? -1 : 2), 2, 2, i % 2 ? '#ffffff' : '#8a5ad8');
      });
      if (W.stars) for (let i = 0; i < 6; i++) if (Math.sin(t * 3 + i * 2.3 + sgn) > 0.2) px(g, px0 + sgn * (6 + i * 5) * sq, py0 - 14 + ((i * 7) % 24), 1, 1, '#fff');
    };
    if (side) draw1(dir === 2 ? 1 : -1, dir === 2 ? 2 : -2);
    else { draw1(-1, -4); draw1(1, 4); }
    if (W.halo) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,240,170,.12)'; g.beginPath(); g.ellipse(cx, cy + 6, 20, 16, 0, 0, 6.2832); g.fill(); g.restore(); }
  }
  function drawAura(g, id, gx, gy, t) { // aura tebal: cincin berpendar (pita), partikel besar, efek khas per jenis
    const n = 30, spin = t * (id === 'petir' ? 5 : 2);
    const col = { sakura: ['#ffb0cc', '#ff7aa8'], air: ['#a8e8ff', '#4ab8f0'], petir: ['#fff27a', '#ffffff'], galaksi: ['#c8b8ff', '#7a58e8'], pelangi: null, hampa: ['#ff3b4e', '#5a2a9a'] }[id];
    const base = col ? col[1] : '#ffffff', rim = col ? col[0] : '#ffffff';
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(gx, gy, 1, gx, gy, 20); gr.addColorStop(0, base + '88'); gr.addColorStop(0.6, base + '44'); gr.addColorStop(1, base + '00'); g.fillStyle = gr; g.beginPath(); g.ellipse(gx, gy, 20, 9, 0, 0, 6.2832); g.fill();
    // pita cincin (tebal) + garis terang tipis di tepi luar
    const band = (rx, ry, w, c, al) => { g.globalAlpha = al; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(gx, gy, rx, ry, 0, 0, 6.2832); g.stroke(); };
    if (id === 'pelangi') { const hue = (t * 90) % 360; band(12, 5, 3.4, 'hsl(' + hue + ',95%,60%)', 0.55); band(12.5, 5.3, 1.4, 'hsl(' + ((hue + 80) % 360) + ',100%,75%)', 0.8); band(9, 3.7, 1.6, 'hsl(' + ((hue + 200) % 360) + ',95%,65%)', 0.55); }
    else { band(12, 5, 3.4, base, 0.5); band(12.6, 5.3, 1.3, rim, 0.8); band(8.6, 3.5, 1.4, base, 0.4); }
    g.restore();
    g.globalCompositeOperation = 'source-over';
    if (id === 'air') { for (let k = 0; k < 2; k++) { const q = (t * 0.6 + k * 0.5) % 1; g.save(); g.globalAlpha = (1 - q) * 0.8; g.strokeStyle = '#e8fbff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(gx, gy, 5 + q * 16, 2 + q * 6.5, 0, 0, 6.2832); g.stroke(); g.restore(); } }
    for (let i = 0; i < n; i++) {
      const a = spin + i * (6.2832 / n), rx = 12 + (id === 'air' ? Math.sin(t * 3 + i) * 1.4 : 0), x = gx + Math.cos(a) * rx, y = gy + Math.sin(a) * rx * 0.42;
      const c = id === 'pelangi' ? 'hsl(' + ((i * 12 + t * 90) % 360 | 0) + ',95%,62%)' : (i % 3 === 0 ? col[1] : col[0]);
      if (id === 'petir') { if ((i + Math.floor(t * 12)) % 3 === 0) { px(g, x - 1, y - 3, 2, 5, c); px(g, x + 1, y - 1, 2, 2, '#fff'); px(g, x - 2, y + 1, 2, 2, c); } continue; }
      px(g, x - 1, y - 1, i % 2 ? 3 : 2, 2, c);
      if (i % 5 === 0) px(g, x, y - 3 - Math.round(Math.sin(t * 3 + i) * 1.5), 2, 2, rim); // percik naik
      if (id === 'galaksi' && Math.sin(t * 4 + i) > 0.5) star(g, x, y - 3, '#fff');
      if (id === 'hampa' && i % 3 === 0) { px(g, gx + Math.cos(a * -1.5) * 6 - 1, gy + Math.sin(a * -1.5) * 2.4 - 1, 2, 2, '#ff3b4e'); px(g, x - 1, y - 4 - (i % 4), 1, 3, '#5a2a9a'); }
    }
    if (id === 'petir') { const f = Math.floor(t * 9) % 4; for (let k = 0; k < 3; k++) { const a0 = (f + k * 2.1) * 1.3, x0 = gx + Math.cos(a0) * 10, y0 = gy + Math.sin(a0) * 4; g.strokeStyle = '#fffbd0'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0 - 9); g.lineTo(x0 + 2, y0 - 5); g.lineTo(x0 - 1, y0 - 4); g.lineTo(x0 + 1, y0 + 1); g.stroke(); } }
    if (id === 'sakura') { for (let i = 0; i < 5; i++) { const q = (t * 0.7 + i / 5) % 1; const x = gx + Math.sin(t + i * 2.1) * 10, y = gy - 16 + q * 16; px(g, x - 1, y, 3, 2, '#ffc0d8'); px(g, x, y + 1, 2, 1, '#ff8ab0'); } }
    if (id === 'hampa') { g.fillStyle = 'rgba(30,8,40,.5)'; g.beginPath(); g.ellipse(gx, gy, 10, 4, 0, 0, 6.2832); g.fill(); }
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
    if (c.slot === 'top' || c.slot === 'pants' || c.slot === 'shoes') {
      const sk = c.slot === 'pants' && c.o.legs === 'skirt' || id === 'gaun_putri' || id === 'kimono_sakura' || id === 'seragam' ? 'cewek' : 'cowok', cs = {}; cs[c.slot] = id;
      if (c.slot === 'top' && ['gaun_putri', 'kimono_sakura', 'seragam'].includes(id)) cs.pants = 'rok_sekolah';
      const sh = PA.charSheet(sk, cs), src = sh.down[0], y0 = c.slot === 'top' ? 15 : c.slot === 'pants' ? 22 : 27, hh = c.slot === 'top' ? 11 : c.slot === 'pants' ? 8 : 5, ww = Math.min(src.width, c.slot === 'top' ? 28 : 16);
      const sc = Math.min(cv.width / ww, cv.height / hh) * 0.95, dw = ww * sc, dh = hh * sc;
      g.drawImage(src, Math.round((src.width - ww) / 2), y0, ww, hh, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
      return (iconC[k] = cv);
    }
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
      h('div', { class: 'phead' }, h('img', { src: PA.portraitURL(p.ch || 'mimi', cs), alt: '' }), h('div', { class: 'pn' }, h('h3', null, p.n, ' ', h('span', { class: 'tag' }, 'Lv ' + p.lv)), titleEl(p.ti && D.STI[p.ti] ? p.ti : 'pemula', true))),
      h('div', { class: 'pcos' }, SLOTS4.map((k) => { const id = cs && cs[k]; return h('div', { class: 'pslot' + (id ? ' on' : '') }, id ? h('img', { src: C.iconURL(id), alt: '' }) : null, h('small', null, id ? D.COI[id].n : SLOTN[k])); })),
      h('div', { class: 'pgrid' }, cell('Tangkapan', (pf[0] || 0).toLocaleString('id-ID')), cell('Spesies', pf[1] || 0), cell('Terbaik', rar ? rar.name : '-'), cell('Waktu main', wt(pf[3] || 0))),
      (me ? (PA.Ctl && PA.Ctl.pid) : p.pi) ? h('p', { class: 'pfid', title: 'ID unik akun' }, 'ID ' + (me ? PA.Ctl.pid : p.pi)) : null,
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
