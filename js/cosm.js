/* RaDelWish MANIA — kosmetik (topi, punggung, aura kaki) dengan bonus, title beranimasi, dan profil pemain */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const D = PA.D, G = PA.G;
  const C = (PA.Cosm = {});
  C.ext = { hat: {}, face: {}, back: {}, aura: {}, hood: null }; // kait untuk cosm2.js (item imut)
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
    { id: 'sy_elang', slot: 'back', n: 'Sayap Elang', price: 2500000, lvl: 48, b: { luck: 0.15, val: 0.05 }, d: 'Bulu cokelat lebar, gagah saat terbang.' },
    { id: 'sy_gagak', slot: 'back', n: 'Sayap Gagak', price: 7000000, lvl: 60, b: { luck: 0.19, mut: 0.04 }, d: 'Hitam berkilau kebiruan.' },
    { id: 'sy_fenix', slot: 'back', n: 'Sayap Fenix', price: 45000000, lvl: 80, b: { luck: 0.34, val: 0.1, mut: 0.04 }, d: 'Bulu emas merah yang menyala.' },
    { id: 'au_daun', slot: 'aura', n: 'Cincin Daun', price: 90000, lvl: 18, b: { luck: 0.04, xp: 0.03 }, d: 'Daun hijau mengikuti langkahmu.' },
    { id: 'au_salju', slot: 'aura', n: 'Cincin Salju', price: 700000, lvl: 34, b: { luck: 0.09, mut: 0.015 }, d: 'Butiran es putih kebiruan.' },
    { id: 'au_emas', slot: 'aura', n: 'Cincin Emas', price: 10000000, lvl: 64, b: { luck: 0.2, val: 0.09 }, d: 'Debu emas di setiap jejak.' },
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
  /* gelar = hadiah tugas. p(s) = kemajuan sekarang, g = target (dipakai juga untuk bilah kemajuan) */
  const T = (id, n, anim, need, g, p) => ({ id, n, anim, need, g, p, test: (s) => p(s) >= g });
  const rare = (s, ri) => bar(s, ri);
  const skMax = (s) => D.SKILLS.filter((k) => (s.skills[k.id] | 0) >= k.max).length;
  D.STITLES = [
    T('pemula', 'Pemula', 'none', 'Dari awal', 1, () => 1),
    T('tunas', 'Tunas Baru', 'none', 'Tangkap 1 ikan', 1, (s) => s.stats.catches),
    T('tukang', 'Tukang Umpan', 'none', 'Lempar pancing 25 kali', 25, (s) => s.stats.casts),
    T('penabung', 'Si Penabung', 'gold', 'Kumpulkan 1.000 koin', 1000, (s) => s.coins),
    T('sahabat', 'Sahabat Hewan', 'shine', 'Miliki 2 pet', 2, (s) => (s.pets || []).length),
    T('modis', 'Si Modis', 'rainbow', 'Miliki 3 kosmetik', 3, (s) => (s.cosOwn || []).length),
    T('jelajah', 'Penjelajah', 'shine', 'Buka 3 area memancing', 3, (s) => s.locs.length),
    T('penyabar', 'Si Penyabar', 'shine', '100 kali melempar pancing', 100, (s) => s.stats.casts),
    T('rajin', 'Anak Rajin', 'shine', 'Klaim 10 misi harian', 10, (s) => s.stats.quests || 0),
    T('sampah', 'Sahabat Lingkungan', 'ice', 'Angkut 30 sampah dari air', 30, (s) => rare(s, 0) - rare(s, 1)),
    T('pemburu', 'Pemburu Langka', 'shine', 'Tangkap ikan Legendary', 1, (s) => rare(s, 5)),
    T('kolektor', 'Kolektor Ikan', 'rainbow', 'Isi 40 spesies di indeks', 40, dexN),
    T('mutan', 'Pemburu Mutasi', 'glitch', '50 ikan bermutasi', 50, (s) => s.stats.muts),
    T('es', 'Penguasa Es', 'ice', 'Buka Danau Beku', 1, (s) => +s.locs.includes('beku')),
    T('juru', 'Juru Kail', 'ice', 'Tangkap 500 ikan', 500, (s) => s.stats.catches),
    T('jitu', 'Penembak Jitu', 'neon', '50 lemparan sempurna', 50, (s) => s.stats.perfect || 0),
    T('ahliaq', 'Ahli Akuarium', 'ice', 'Buka 12 slot akuarium', 12, (s) => s.aqSlots || 0),
    T('maniak', 'Maniak Joran', 'gold', 'Miliki 5 joran', 5, (s) => s.rods.length),
    T('setia', 'Pemain Setia', 'rainbow', 'Bermain 10 jam', 36000, (s) => Math.floor(s.stats.play || 0)),
    T('spesialis', 'Sang Spesialis', 'neon', 'Maksimalkan 4 skill', 4, skMax),
    T('juragan', 'Juragan Koin', 'gold', 'Total penghasilan 1 juta', 1e6, (s) => s.stats.earned),
    T('kosmik', 'Penjelajah Kosmik', 'neon', 'Buka Danau Langit', 1, (s) => +s.locs.includes('langit')),
    T('legenda', 'Legenda Samudra', 'neon', 'Tangkap ikan Eternal', 1, (s) => rare(s, 8)),
    T('sultan', 'Sultan Pancing', 'gold', 'Punya 10 juta koin', 1e7, (s) => s.coins),
    T('badai', 'Penguasa Badai', 'neon', 'Tangkap 5.000 ikan', 5000, (s) => s.stats.catches),
    T('arsip', 'Sang Arsiparis', 'prism', 'Isi 100 spesies di indeks', 100, dexN),
    T('raksasa', 'Penakluk Raksasa', 'fire', 'Tangkap ikan 1 ton atau lebih', 1000, (s) => Math.floor(s.stats.best || 0)),
    T('grandmaster', 'Grand Master', 'prism', 'Maksimalkan semua skill', 16, skMax),
    T('miliarder', 'Miliarder Laut', 'prism', 'Total penghasilan 1 miliar', 1e9, (s) => s.stats.earned),
    T('mitos', 'Pemburu Mitos', 'fire', 'Tangkap 10 ikan Eternal atau lebih langka', 10, (s) => rare(s, 8)),
    T('admin', 'Pembasmi ADMIN', 'fire', 'Tangkap ikan ADMIN', 1, (s) => rare(s, 9)),
    T('greatest', 'SANG GREATEST', 'prism', 'Tangkap ikan GREATEST', 1, (s) => rare(s, 10)),
  ];
  const isleOf = (l) => (D.IL && D.IL[l] ? 'rahasia' : PA.World.mapOfLoc(l)); // perairan pulau rahasia di laut punya kelompok sendiri
  D.inIsle = (f, mid) => f.locs.some((l) => isleOf(l) === mid);
  D.isleFish = (mid) => D.FISH.filter((f) => f.rar !== 'trash' && D.inIsle(f, mid));
  /* satu gelar per pulau: lengkapi sebagian besar indeks pulau itu */
  [['pemula', 'Penjaga Desa', 'gold'], ['teluk', 'Penguasa Teluk', 'ice'], ['sakura', 'Pendekar Sakura', 'rainbow'], ['salju', 'Raja Es Abadi', 'ice'], ['api', 'Penakluk Api', 'fire'], ['awan', 'Penunggang Awan', 'shine'], ['rawa', 'Tetua Rawa', 'glitch'], ['hampa', 'Tuan Kehampaan', 'neon']].forEach(([mid, n, anim]) => {
    const g = Math.min(20, Math.ceil(D.isleFish(mid).length * 0.8)); // pulau kecil ikannya sedikit: cukup 80%
    D.STITLES.push(T('isle_' + mid, n, anim, 'Temukan ' + g + ' spesies di pulaunya', g, (s) => D.isleFish(mid).filter((f) => s.dex[f.id]).length));
  });
  const TIERS = [['Mudah', ['pemula', 'tunas', 'tukang', 'penabung', 'sahabat', 'modis', 'jelajah', 'penyabar']],
    ['Sedang', ['rajin', 'sampah', 'pemburu', 'kolektor', 'mutan', 'es', 'juru', 'jitu', 'ahliaq', 'maniak', 'setia', 'spesialis']],
    ['Sulit', ['juragan', 'kosmik', 'legenda', 'sultan', 'badai', 'arsip', 'raksasa', 'isle_pemula', 'isle_teluk', 'isle_sakura', 'isle_salju', 'isle_api', 'isle_awan', 'isle_rawa', 'isle_hampa']],
    ['Legenda', ['grandmaster', 'miliarder', 'mitos', 'admin', 'greatest']]];
  D.STITLES.forEach((t) => { TIERS.forEach(([n, ids], ti) => { const k = ids.indexOf(t.id); if (k >= 0) { t.tier = n; t.ti = ti; t.ord = ti * 100 + k; } }); if (t.ord == null) { t.ord = 999; t.ti = 0; } });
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
    if (c.price > 0) return 'gacha'; /* gaya berbayar hanya lewat Peti Gaya */
    s.cosOwn.push(id); s.cos[c.slot] = id; G.save(); G.emit('cos'); return 'ok';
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

  function drawHat(g, id, hx, ty, hw, t, dir) {
    if (C.ext.hat[id]) return C.ext.hat[id](g, id, hx, ty, hw, t, dir);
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
    if (C.ext.face[id]) return C.ext.face[id](g, id, cx, ey, dir, t);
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
    if (C.ext.back[id]) return C.ext.back[id](g, id, cx, cy, dir, t);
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
    sy_elang: { fans: [{ n: 9, a0: -70, a1: 2, L: 36, w: 6 }, { n: 6, a0: 12, a1: 58, L: 24, w: 5 }], cols: ['#8a5a30', '#a8733c', '#3a2414'], edge: '#e8c888', out: '#24160a', glow: '#ffcf80' },
    sy_gagak: { fans: [{ n: 10, a0: -74, a1: 4, L: 36, w: 6 }, { n: 6, a0: 14, a1: 62, L: 24, w: 5 }], cols: ['#20222e', '#2c3148', '#0a0c14'], edge: '#5a78c8', out: '#000000', glow: '#4a5aa8' },
    sy_fenix: { fans: [{ n: 10, a0: -82, a1: -2, L: 39, w: 7 }, { n: 7, a0: 10, a1: 66, L: 28, w: 6 }], cols: ['#ffb020', '#ff5a1a', '#c81e14'], edge: '#fff0a0', out: '#6a1204', glow: '#ff9a20', fire: true, sparkle: true },
    kupu: { fans: [{ n: 7, a0: -78, a1: -8, L: 30, w: 6 }, { n: 5, a0: 14, a1: 62, L: 21, w: 5 }], cols: ['#ffb0d8', '#ff7ab8', '#8ac8ff'], edge: '#ffffff', out: '#5a2a58', glow: '#ffa8e0', mem: '#ffc8e8', dots: true },
    malaikat: { fans: [{ n: 9, a0: -74, a1: -4, L: 33, w: 6 }, { n: 6, a0: 10, a1: 58, L: 23, w: 5 }], cols: ['#ffffff', '#f4f8ff', '#ffe9a6'], edge: '#ffd24a', out: '#b8a070', glow: '#fff0b0', halo: true },
    iblis: { fans: [{ n: 5, a0: -84, a1: -4, L: 34, w: 3 }, { n: 3, a0: 14, a1: 46, L: 22, w: 3 }], cols: ['#8a1a2a', '#c8283a', '#4a0a18'], edge: '#ff5a6a', out: '#200408', glow: '#ff2a3a', mem: '#7a1424', bat: true },
    api: { fans: [{ n: 9, a0: -76, a1: -2, L: 34, w: 6 }, { n: 6, a0: 12, a1: 60, L: 24, w: 5 }], cols: ['#ff5a1a', '#ff9a2a', '#ffd84a'], edge: '#fff4b0', out: '#7a1a08', glow: '#ff8a2a', fire: true },
    kristal: { fans: [{ n: 8, a0: -80, a1: -6, L: 36, w: 6 }, { n: 5, a0: 12, a1: 56, L: 25, w: 5 }], cols: ['#bdf4ff', '#7ae0ff', '#e8fcff'], edge: '#ffffff', out: '#2a6a9a', glow: '#7af0ff', sparkle: true },
    semesta: { fans: [{ n: 10, a0: -80, a1: -2, L: 38, w: 7 }, { n: 7, a0: 10, a1: 64, L: 27, w: 6 }], cols: ['#6a3ad8', '#b04af0', '#3a1a8a'], edge: '#ffe0ff', out: '#12062e', glow: '#a86aff', mem: '#2a1260', sparkle: true, stars: true },
  };
  /* satu bulu: daun meruncing + tulang tengah, ujung berwarna lain */
  function feather(g, x0, y0, x1, y1, w, col, tip, out, edge) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w * 0.62, ny = dx / l * w * 0.62, mx = x0 + dx * 0.55, my = y0 + dy * 0.55;
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, col); gr.addColorStop(0.62, col); gr.addColorStop(1, tip);
    g.fillStyle = gr; g.strokeStyle = out; g.lineWidth = 1.05;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx, my + ny, x1, y1); g.quadraticCurveTo(mx - nx, my - ny, x0, y0); g.fill(); g.stroke();
    g.strokeStyle = edge; g.globalAlpha = 0.6; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx * 0.1, my + ny * 0.1, x0 + dx * 0.86, y0 + dy * 0.86); g.stroke(); g.globalAlpha = 1;
  }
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
          if (!W.bat) feather(g, px0 + sgn * 2 * sq, py0, px0 + dx * len, py0 + dy * len + 5, fan.w * (fi ? 0.95 : 1), W.cols[(j + fi) % 2], W.cols[2], W.out, W.edge);
          else { g.strokeStyle = W.cols[(j + fi) % 2]; g.lineCap = 'round'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(px0, py0); g.quadraticCurveTo(px0 + dx * len * 0.55, py0 + dy * len * 0.55 - 4, px0 + dx * len, py0 + dy * len + 5); g.stroke(); }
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
        if (!W.bat && !fi) for (let j = 0; j < 6; j++) { // bulu penutup pendek bertumpuk di pangkal
          const k = j / 5, an = (fan.a0 * 0.8 + (fan.a1 - fan.a0) * k * 0.8 + 14) * Math.PI / 180 + flap * 0.16, ln = fan.L * 0.42 * Math.max(0.6, sq);
          feather(g, px0, py0 - 1, px0 + Math.cos(an) * sgn * (side ? 0.6 : 1) * ln, py0 + Math.sin(an) * ln + 3, fan.w * 0.9, W.cols[0], W.cols[1], W.out, W.edge);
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
  function drawAura(g, id, gx, gy, t) { if (C.ext.aura[id]) return C.ext.aura[id](g, id, gx, gy, t); // aura tebal: cincin berpendar (pita), partikel besar, efek khas per jenis
    const n = 30, spin = t * (id === 'petir' ? 5 : 2);
    const col = { sakura: ['#ffb0cc', '#ff7aa8'], air: ['#a8e8ff', '#4ab8f0'], petir: ['#fff27a', '#ffffff'], galaksi: ['#c8b8ff', '#7a58e8'], pelangi: null, hampa: ['#ff3b4e', '#5a2a9a'], au_daun: ['#b8f070', '#3aa848'], au_salju: ['#ffffff', '#8ad0ff'], au_emas: ['#fff2a0', '#e8a818'] }[id];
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
      const hx = Math.round(dir === 2 ? cx - 1 : dir === 3 ? cx + 1 : cx), hw2 = Math.max(4, Math.round(hd.hw * 0.8));
      if (cs.face && (!only || only === 'face')) drawFace(g, cs.face, hx, dy + hd.top + 12, dir, t);
      if (cs.hat && (!only || only === 'hat')) drawHat(g, cs.hat, hx, dy + hd.top, hw2, t, dir);
      else if (!cs.hat && !only && cs.top && C.ext.hood) { const ti = D.COI[cs.top]; if (ti && ti.o && ti.o.hood) C.ext.hood(g, ti.o.hood, ti.o, hx, dy + hd.top, hw2, t, dir); } // kerudung kigurumi
    }
  };
  C.int = { px, star, headOf, WINGS, SLOTS4, SLOTN };
  const iconC = {}, iconU = {};
  const DRESSY = ['dress', 'sailor', 'kimono', 'maid', 'lolita', 'daster'];
  C.icon = function (id, size) {
    size = size || 36;
    const k = id + ':' + size; if (iconC[k]) return iconC[k];
    const c = D.COI[id]; const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    if (c.slot === 'top' || c.slot === 'pants' || c.slot === 'shoes') {
      const o = c.o || {};
      const sk = (c.slot === 'pants' && o.legs === 'skirt') || DRESSY.includes(o.outfit) || o.hood || id === 'gaun_putri' || id === 'kimono_sakura' || id === 'seragam' ? 'cewek' : 'cowok', cs = { look: { skin: 0, style: 11, hair: 0, eye: 0, es: 1 } }; cs[c.slot] = id;
      if (c.slot === 'top' && ['gaun_putri', 'kimono_sakura', 'seragam'].includes(id)) cs.pants = 'rok_sekolah';
      const src = PA.charFrame(sk, cs, 'down');
      if (c.slot === 'top' && o.hood) { // kigurumi: kepala berkerudung hewan + badan
        const sh0 = { w: src.width, h: src.height, feetY: 31, down: [src] }, sc = cv.height / 42;
        g.save(); g.scale(sc, sc); g.translate((cv.width / sc - src.width) / 2, 13); g.drawImage(src, 0, 0); C.draw(g, { top: id }, 0, 0, sh0, 0, 0.6, 1); g.restore();
        return (iconC[k] = cv);
      }
      const W = c.slot === 'top' ? 22 : c.slot === 'pants' ? 18 : 14, y0 = c.slot === 'top' ? 17 : c.slot === 'pants' ? 23 : 27, hh = c.slot === 'top' ? 14 : c.slot === 'pants' ? 9 : 6;
      const sc = Math.min(size / W, size / hh) * 0.94, dw = W * sc, dh = hh * sc;
      g.drawImage(src, Math.round((src.width - W) / 2), y0, W, hh, (size - dw) / 2, (size - dh) / 2, dw, dh);
      return (iconC[k] = cv);
    }
    if (c.slot === 'face') {
      const sh = { w: 36, h: 36, feetY: 28, head: { top: 7, cx: 18, hw: 6 } };
      g.save(); const sc = size / 36, ics = c.ics || 1.55; g.scale(sc, sc); g.translate(18, 20 + (c.icy || 0)); g.scale(ics, ics); g.translate(-18, -20);
      g.fillStyle = '#ffe3d0'; g.beginPath(); g.ellipse(18, 19, 11, 10, 0, 0, 6.2832); g.fill(); px(g, 13, 18, 3, 3, '#2a2030'); px(g, 20, 18, 3, 3, '#2a2030'); px(g, 13, 18, 1, 1, '#fff'); px(g, 20, 18, 1, 1, '#fff');
      C.draw(g, { face: id }, 0, 0, sh, 0, 0.6, 1, 'face'); g.restore(); return (iconC[k] = cv);
    }
    // topi / punggung / aura: gambar di kanvas besar lalu pas-kan otomatis ke ikon
    const T = 96, tmp = document.createElement('canvas'); tmp.width = tmp.height = T; const tg = tmp.getContext('2d'); tg.imageSmoothingEnabled = false;
    const sh = { w: 28, h: 36, feetY: 60, head: { top: 50, cx: 48, hw: c.cute ? 8.75 : 6 } };
    let x0 = 0, y0 = 0, x1 = T, y1 = T;
    if (c.slot === 'aura') {
      tg.fillStyle = 'rgba(28,36,66,.92)'; tg.beginPath(); tg.ellipse(48, 59, 18, 7.5, 0, 0, 6.2832); tg.fill();
      sh.w = 96; C.draw(tg, { aura: id }, 0, 0, sh, 0, 0.6, 0, 'aura'); x0 = 28; x1 = 68; y0 = 27; y1 = 67;
    } else {
      sh.w = 96; if (c.slot === 'hat') C.draw(tg, { hat: id }, 0, 0, sh, 0, 0.6, 1, 'hat'); else C.draw(tg, { back: id }, 0, 34, sh, 1, 0.6, 1, 'back');
      const d = tg.getImageData(0, 0, T, T).data; let mnx = T, mny = T, mxx = -1, mxy = -1, sum = 0, cnt = 0;
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const q = (y * T + x) * 4; if (d[q + 3] > 100) { if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; sum += d[q] * 0.3 + d[q + 1] * 0.59 + d[q + 2] * 0.11; cnt++; } }
      if (mxx >= 0) { x0 = mnx; x1 = mxx + 1; y0 = mny; y1 = mxy + 1; }
      if (cnt && sum / cnt > 190) { g.fillStyle = 'rgba(86,104,156,.92)'; g.beginPath(); g.arc(size / 2, size / 2, size * 0.48, 0, 6.2832); g.fill(); } // item pucat: beri alas gelap
    }
    const bw = x1 - x0, bh = y1 - y0, sc = Math.min(size * 0.88 / bw, size * 0.88 / bh, 5), dw = bw * sc, dh = bh * sc;
    g.drawImage(tmp, x0, y0, bw, bh, (size - dw) / 2, (size - dh) / 2, dw, dh);
    return (iconC[k] = cv);
  };
  C.iconURL = (id) => iconU[id] || (iconU[id] = C.icon(id, 72).toDataURL());

  /* ---------- UI: pembantu (tab Lemari & profil ada di lemari.js) ---------- */
  const U = () => PA.UI;
  const TI_ICONS = ['✦', '🌊', '✨', '👑'];
  function titleEl(id, big) {
    const t = C.titleOf(id), ti = Math.min(3, Math.max(0, t.ti || 0));
    const w = document.createElement('span');
    w.className = 'tw tr' + ti + (big ? ' big' : '');
    if (ti >= 1) {
      const wl = document.createElement('i'); wl.className = 'tw-wing l'; wl.setAttribute('aria-hidden', 'true'); wl.textContent = ti >= 3 ? '🪽' : '❮';
      w.appendChild(wl);
    }
    const ic = document.createElement('i'); ic.className = 'tw-ico'; ic.setAttribute('aria-hidden', 'true'); ic.textContent = TI_ICONS[ti];
    w.appendChild(ic);
    const e = document.createElement('span'); e.className = 'stl ti-' + t.anim + (big ? ' big' : ''); e.textContent = t.n;
    w.appendChild(e);
    if (ti >= 2) {
      const sp = document.createElement('i'); sp.className = 'tw-sheen'; sp.setAttribute('aria-hidden', 'true');
      w.appendChild(sp);
    }
    if (ti >= 1) {
      const wr = document.createElement('i'); wr.className = 'tw-wing r'; wr.setAttribute('aria-hidden', 'true'); wr.textContent = ti >= 3 ? '🪽' : '❯';
      w.appendChild(wr);
    }
    return w;
  }
  C.titleEl = titleEl;
  /* ---------- profil pemain ---------- */
  const wt = (m) => (m >= 60 ? Math.floor(m / 60) + ' jam ' + (m % 60) + ' mnt' : m + ' mnt');
  C.visitAq = async function (uid, name) {
    const r = await PA.MP.visitAq(uid), M = { ok: '', off: 'Online belum aktif', aq: 'Keluar dari akuarium dulu', busy: 'Selesaikan memancing dulu', none: (name || 'Pemain ini') + ' belum membagikan akuarium', err: 'Gagal memuat akuarium, coba lagi' };
    if (r === 'ok') { try { U().close(); } catch (e) { /* abaikan */ } U().toast('Mengunjungi akuarium ' + (name || ''), 'good'); } else U().toast(M[r] || 'Tidak bisa berkunjung', 'warn');
  };
  C.wt = wt;
})();
