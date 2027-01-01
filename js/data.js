'use strict';
/* ============================================================
   RADELWISH MANIA — DATA GAME
   Rarity, mutasi, rod, umpan, lokasi, skill, ikan
   ============================================================ */
(function () {
  const D = (PA.D = {});

  /* ---------- RARITY ---------- */
  // w = bobot dasar, k = seberapa besar Luck mendongkrak bobot, xp = XP dasar
  D.RAR = [
    { id: 'trash', name: 'Sampah', color: '#9a8f84', w: 14, k: -0.6, xp: 2, glow: 0 },
    { id: 'common', name: 'Common', color: '#c4ccd4', w: 50, k: 0, xp: 10, glow: 0 },
    { id: 'uncommon', name: 'Uncommon', color: '#72d492', w: 26, k: 0.3, xp: 22, glow: 0 },
    { id: 'rare', name: 'Rare', color: '#5eaaf2', w: 7.5, k: 0.6, xp: 50, glow: 0.3 },
    { id: 'epic', name: 'Epic', color: '#b584f2', w: 2.0, k: 1.3, xp: 120, glow: 0.5 },
    { id: 'legendary', name: 'Legendary', color: '#f2a640', w: 0.45, k: 2.2, xp: 300, glow: 0.7 },
    { id: 'divine', name: 'Divine', color: '#ffe9a6', w: 0.08, k: 3.5, xp: 800, glow: 0.85 },
    { id: 'secret', name: 'Secret', color: '#ff6ab4', w: 0.012, k: 5, xp: 2000, glow: 1 },
    { id: 'eternal', name: 'Eternal', color: '#52e6e0', w: 0.0015, k: 7, xp: 6000, glow: 1 },
    { id: 'admin', name: 'ADMIN', color: '#ff3b4e', w: 0, k: 0, xp: 60000, glow: 1 },
    { id: 'greatest', name: 'GREATEST', color: '#ffcf3a', w: 0, k: 0, xp: 500000, glow: 1, prism: true },
  ];
  D.RI = {}; D.RAR.forEach((r, i) => { r.i = i; D.RI[r.id] = i; });
  /* kekuatan joran (⚡) minimum agar senar tidak putus, menurut rarity ikan: trash..greatest */
  D.NEEDP = [1, 1, 1, 2, 3, 5, 6, 8, 9, 10, 10];
  D.needP = (ri) => D.NEEDP[Math.max(0, Math.min(10, ri | 0))];
  /* rarity tertinggi yang sanggup ditahan joran berkekuatan p */
  D.rodCapRi = (p) => { let m = 0; for (let i = 0; i < D.NEEDP.length; i++) if (D.NEEDP[i] <= p) m = i; return m; };
  D.ADMIN_BASE_ODDS = 10000000; // 1 : 10.000.000 per pancingan
  D.ADMIN_MIN_ODDS = 100000;    // batas terkecil setelah semua bonus (1 : 100.000)
  D.GREAT_BASE_ODDS = 100000000; // GREATEST: 1 : 100.000.000 per pancingan (10x lebih langka dari ADMIN)
  D.GREAT_MIN_ODDS = 1000000;    // batas terkecil setelah semua bonus (1 : 1.000.000)

  /* ---------- MUTASI ---------- */
  // w = bobot munculnya, m = pengali harga, kind = 'vis' (visual) | 'size'
  D.MUTS = [
    { id: 'albino', name: 'Albino', m: 1.6, w: 10, col: '#ffd9e4', fx: 'none', d: 'Pucat putih kemerahan, mata merah.' },
    { id: 'melanistic', name: 'Melanistik', m: 1.6, w: 10, col: '#8a84b8', fx: 'none', d: 'Gelap pekat seperti malam.' },
    { id: 'ancient', name: 'Purba', m: 1.8, w: 8, col: '#a8a890', fx: 'none', d: 'Bersisik batu berlumut.' },
    { id: 'sakura', name: 'Sakura', m: 2.2, w: 8, col: '#ffb0cc', fx: 'petal', d: 'Merah muda, kelopak berguguran.' },
    { id: 'neon', name: 'Neon', m: 2.2, w: 8, col: '#38e0ff', fx: 'spark', d: 'Warna menyala lembut.' },
    { id: 'lumi', name: 'Bercahaya', m: 2.4, w: 7, col: '#60e8f4', fx: 'bubble', d: 'Titik cahaya biru di sepanjang sisi.' },
    { id: 'frozen', name: 'Beku', m: 2.4, w: 6, col: '#c8f0ff', fx: 'snow', d: 'Diselimuti es dan embun beku.' },
    { id: 'radioactive', name: 'Radioaktif', m: 2.6, w: 6, col: '#a8f040', fx: 'bubble', d: 'Hijau berpendar, jangan disentuh.' },
    { id: 'golden', name: 'Emas', m: 3.0, w: 5, col: '#ffd24a', fx: 'spark', d: 'Seluruh tubuh berkilau emas.' },
    { id: 'electric', name: 'Listrik', m: 3.2, w: 5, col: '#fff27a', fx: 'arc', d: 'Percikan listrik di sekeliling.' },
    { id: 'magma', name: 'Magma', m: 3.4, w: 5, col: '#ff8a2a', fx: 'ember', d: 'Batu hitam dengan retakan lava.' },
    { id: 'ghost', name: 'Hantu', m: 3.6, w: 4, col: '#c8d8f0', fx: 'wisp', d: 'Tembus pandang, melayang pelan.' },
    { id: 'crystal', name: 'Kristal', m: 4.2, w: 3, col: '#a8e8ff', fx: 'spark', d: 'Tubuh berfaset seperti permata.' },
    { id: 'shadow', name: 'Bayangan', m: 4.5, w: 3, col: '#7a4ad8', fx: 'wisp', d: 'Selubung ungu pekat.' },
    { id: 'rainbow', name: 'Pelangi', m: 6, w: 2, col: '#ff8ad8', fx: 'spark', d: 'Gradasi pelangi yang bergeser pelan.' },
    { id: 'cosmic', name: 'Kosmik', m: 9, w: 1.5, col: '#8a78ee', fx: 'star', d: 'Tubuhnya berisi galaksi mini.' },
    { id: 'sambel', name: 'Sambel', m: 5, w: 2.2, col: '#e0301c', fx: 'chili', d: 'Berlumur sambal terasi. Pedasnya sampai ke ubun-ubun.' },
    { id: 'glitch', name: 'Glitch', m: 12, w: 1, col: '#3df5ff', fx: 'none', d: 'Data rusak, bentuk bergeser.' },
  ];
  /* ---------- TINGKAT UKURAN ---------- */
  // size = pengali berat, m = pengali harga, p = peluang dasar per tangkapan (bukan sampah), sc = skala tampilan, hb = seberapa kuat spot tersembunyi menaikkan peluangnya
  D.SIZES = [
    { id: 'tiny', name: 'Mungil', tier: 0, m: 1.4, size: 0.45, p: 0.045, hb: 0, sc: 0.72, col: '#f8c8d8', d: 'Kecil menggemaskan, dicari kolektor.' },
    { id: 'giant', name: 'Giant', tier: 1, m: 2, size: 2, p: 0.006, hb: 0.3, sc: 1.1, isl: 0.3, col: '#f0a860', d: 'Tubuhnya jauh lebih besar dari biasa. Berat 2× dari biasa.' },
    { id: 'ultra', name: 'Ultra Giant', tier: 2, m: 3.6, size: 3.2, p: 0.001, hb: 0.6, sc: 1.18, isl: 0.42, col: '#ff9a4a', d: 'Raksasa yang memenuhi layar. Berat 3,2× dari biasa.' },
    { id: 'kolosal', name: 'Kolosal', tier: 3, m: 7, size: 6, p: 0.00015, hb: 1, sc: 1.28, isl: 0.55, col: '#ff5a3a', d: 'Hampir tak muat di layar. Berat 6× dari biasa.' },
    { id: 'gigantic', name: 'Gigantic', tier: 4, m: 18, size: 12, p: 0.000015, hb: 1, sc: 1.4, isl: 0.7, col: '#ff2a6a', d: 'Legenda yang menutupi perairan. Berat 12× dari biasa.' },
  ];
  D.MI = {}; D.MUTS.forEach((m) => (D.MI[m.id] = m)); D.SIZES.forEach((m) => (D.MI[m.id] = m));

  /* ---------- LOKASI ---------- */
  D.LOCS = [
    { id: 'danau', name: 'Danau Tenang', lvl: 1, cost: 0, water: 'fresh', luck: 0, desc: 'Air jernih dan angin sepoi. Tempat belajar.',
      sky: ['#8ec9e6', '#bfe3ef', '#e9f1dd'], water: ['#58b0c0', '#2f7f9c', '#1a4a6a'], far: '#7fb0a0', near: '#5f9a7c', deco: 'lake', floor: '#c8b88c', mus: 0 },
    { id: 'kolam', name: 'Kolam Kecil', lvl: 3, cost: 800, water: 'fresh', luck: 0.01, desc: 'Kolam mungil di tepi desa. Ikan kecil yang lucu.',
      sky: ['#9cd8ea', '#c8ecf0', '#eef4dc'], water: ['#6cc0c8', '#3a90a8', '#1e5a78'], far: '#8ab8a0', near: '#6aa87c', deco: 'pond', floor: '#b8c890', mus: 0 },
    { id: 'sungai', name: 'Sungai Hutan', lvl: 5, cost: 1500, water: 'fresh', luck: 0.03, desc: 'Arus pelan di bawah pohon pinus.',
      sky: ['#9ad0d8', '#c4e4d8', '#e8eccb'], water: ['#4f9a8a', '#2c6e6a', '#16414a'], far: '#5f8a6a', near: '#3f6a52', deco: 'forest', floor: '#8a7a5a', mus: 1 },
    { id: 'rawa', name: 'Rawa Berkabut', lvl: 14, cost: 14000, water: 'swamp', luck: 0.06, desc: 'Air keruh, kabut tipis, dan sesuatu bergerak di bawah teratai.',
      sky: ['#8aa89a', '#b4c8b0', '#d8dcc0'], water: ['#5a8a6a', '#2e5a4a', '#173028'], far: '#587a5c', near: '#486a48', deco: 'swamp', floor: '#6a6a42', mus: 1 },
    { id: 'teluk', name: 'Teluk Pantai', lvl: 10, cost: 6000, water: 'salt', luck: 0.05, desc: 'Pasir putih, pohon kelapa, ombak kecil.',
      sky: ['#7cc6ee', '#b4e2f6', '#fbefd0'], water: ['#3fb2d0', '#2380b0', '#12476e'], far: '#8ab8a0', near: '#d8c898', deco: 'beach', floor: '#e0cfa0', mus: 2 },
    { id: 'karang', name: 'Terumbu Karang', lvl: 18, cost: 25000, water: 'salt', luck: 0.08, desc: 'Warna-warni dan ramai penghuni.',
      sky: ['#6fc0f0', '#a8e0f8', '#f8ecd0'], water: ['#2fc2cc', '#1d8fb4', '#0f4f84'], far: '#78b0b8', near: '#e8c8a0', deco: 'reef', floor: '#d8c8a0', mus: 2 },
    { id: 'sakura', name: 'Danau Sakura', lvl: 18, cost: 300000, water: 'fresh', luck: 0.09, desc: 'Kelopak sakura jatuh ke air yang tenang. Ikan-ikan cantik berkumpul di sini.',
      sky: ['#f8c8dc', '#ffe4ee', '#fff6ee'], water: ['#8ad0e0', '#4a98b8', '#235a80'], far: '#e8a8c4', near: '#f4c0d4', deco: 'lake', floor: '#e8b8c8', mus: 1 },
    { id: 'laut', name: 'Laut Lepas', lvl: 23, cost: 60000, water: 'salt', luck: 0.1, desc: 'Biru tanpa batas. Ikan besar berenang di bawah ombak.',
      sky: ['#5cb0ec', '#98d4f4', '#e8f0e0'], water: ['#2a9ad0', '#1668a8', '#0a3a72'], far: '#7aa8c0', near: '#d0c8a0', deco: 'ocean', floor: '#c0b890', mus: 2 },
    { id: 'dalam', name: 'Laut Dalam', lvl: 28, cost: 90000, water: 'salt', luck: 0.12, desc: 'Gelap, dingin, dan penuh yang aneh.',
      sky: ['#486a98', '#6a8ab4', '#a8b8c8'], water: ['#1f5a88', '#10305a', '#08142e'], far: '#4a6080', near: '#3a5070', deco: 'storm', floor: '#2a3a52', mus: 3 },
    { id: 'beku', name: 'Danau Beku', lvl: 36, cost: 220000, water: 'ice', luck: 0.15, desc: 'Es mengambang dan aurora di kejauhan.',
      sky: ['#b8d8f0', '#dceaf8', '#f4f6fa'], water: ['#6ab8d8', '#3a84b0', '#1a4870'], far: '#c8dcec', near: '#e8f2fa', deco: 'ice', floor: '#9ac4dc', mus: 4 },
    { id: 'magma', name: 'Laguna Magma', lvl: 45, cost: 600000, water: 'fire', luck: 0.2, desc: 'Gunung berapi menyalakan air.',
      sky: ['#6a3a3a', '#c0603a', '#f0a05a'], water: ['#8a3a2a', '#5a1e1a', '#2a0c0e'], far: '#5a2a2a', near: '#3a1a1c', deco: 'volcano', floor: '#3a1e1c', mus: 5 },
    { id: 'langit', name: 'Danau Langit', lvl: 55, cost: 1800000, water: 'sky', luck: 0.28, desc: 'Lautan awan di atas dunia.',
      sky: ['#a8b8f8', '#d8c8f8', '#fce0e8'], water: ['#b8d0f8', '#8aa8e8', '#5a70c0'], far: '#d0c8f4', near: '#f4e8f8', deco: 'sky', floor: '#98a8e0', mus: 6 },
    { id: 'hampa', name: 'Rongga Hampa', lvl: 70, cost: 6000000, water: 'void', luck: 0.4, desc: 'Retakan dunia. Hanya yang berani.',
      sky: ['#1a1030', '#2a1850', '#442878'], water: ['#2a1a58', '#180e3c', '#0a0620'], far: '#2a1a50', near: '#1a1038', deco: 'void', floor: '#1a1040', mus: 7 },
    { id: 'gua', name: 'Gua Kristal', lvl: 30, cost: 0, hidden: true, water: 'crystal', luck: 0.18, aBase: 2500000, aMin: 25000, szb: 3, desc: 'Pulau batu tersembunyi di tengah laut. Kristal berpendar, ikan raksasa mengintai. Butuh kapal.',
      sky: ['#2a2058', '#4a3a90', '#7a68c8'], water: ['#58c8e8', '#2a7ab8', '#143a78'], far: '#3a2a70', near: '#5a48a0', deco: 'cave', floor: '#4a3c88', mus: 4 },
    { id: 'bintang', name: 'Danau Bintang', lvl: 50, cost: 0, hidden: true, water: 'star', luck: 0.34, aBase: 1200000, aMin: 12000, szb: 5, desc: 'Pulau sunyi di tengah laut beku. Langit malam tak pernah berakhir di sini. Butuh kapal.',
      sky: ['#0c0c34', '#241a60', '#4a3a98'], water: ['#3a3a98', '#1a1868', '#0a0a38'], far: '#1a1450', near: '#2a2070', deco: 'stars', floor: '#2a2468', mus: 6 },
    { id: 'palung', name: 'Palung Naga', lvl: 65, cost: 0, hidden: true, water: 'abyss', luck: 0.48, aBase: 500000, aMin: 5000, szb: 10, desc: 'Pusaran di ujung samudra rawa. Penjaganya terlalu besar untuk dilihat sekaligus. Butuh kapal.',
      sky: ['#10202e', '#1c3a4a', '#2c5668'], water: ['#0e3a4e', '#082030', '#030a14'], far: '#0e2a3a', near: '#143848', deco: 'trench', floor: '#0a2230', mus: 3 },
  ];
  D.LI = {}; D.LOCS.forEach((l) => (D.LI[l.id] = l));

  /* ---------- KAPAL (semakin mahal = semakin cepat sampai) & PULAU RAHASIA di tengah laut ---------- */
  D.BOATS = [
    { id: 'rakit', name: 'Rakit Bambu', tier: 1, price: 1500, lvl: 8, spd: 1.0, tag: 'Sederhana', desc: 'Bambu diikat tali dengan layar daun kelapa. Pelan, tapi setia.' },
    { id: 'bebek', name: 'Bebek Karet Raksasa', tier: 2, price: 9000, lvl: 12, spd: 1.25, tag: 'Lucu', desc: 'Kuning, bulat, selalu tersenyum. Kwek kwek di tengah ombak!' },
    { id: 'layar', name: 'Perahu Layar Putih', tier: 3, price: 42000, lvl: 18, spd: 1.55, tag: 'Klasik', desc: 'Layar putih berlambang bintang. Ditiup angin, meluncur tenang.' },
    { id: 'semangka', name: 'Kapal Semangka', tier: 4, price: 150000, lvl: 26, spd: 1.9, tag: 'Lucu', desc: 'Seiris semangka segar yang bisa berlayar. Bijinya jadi jendela.' },
    { id: 'nelayan', name: 'Kapal Nelayan Gagah', tier: 5, price: 520000, lvl: 34, spd: 2.3, tag: 'Tangguh', desc: 'Lambung baja, kabin hangat, jaring raksasa. Tahan badai.' },
    { id: 'speed', name: 'Speedboat Kilat', tier: 6, price: 1800000, lvl: 44, spd: 2.9, tag: 'Kece', desc: 'Ramping, bergaris balap, mesin menderu. Ombak ditinggal jauh.' },
    { id: 'neko', name: 'Kapal Neko', tier: 7, price: 4500000, lvl: 52, spd: 3.4, tag: 'Imut', desc: 'Berkepala kucing dengan telinga lancip dan kumis. Mengeong saat berlabuh.' },
    { id: 'pesiar', name: 'Kapal Pesiar Elegan', tier: 8, price: 12000000, lvl: 60, spd: 4.0, tag: 'Elegan', desc: 'Tiga dek putih mewah, kaca biru, dan kolam renang di buritan.' },
    { id: 'galleon', name: 'Galleon Emas', tier: 9, price: 32000000, lvl: 68, spd: 4.8, tag: 'Megah', desc: 'Tiga tiang layar merah-emas, ukiran singa di haluan. Penguasa samudra.' },
    { id: 'naga', name: 'Kapal Naga Langit', tier: 10, price: 90000000, lvl: 75, spd: 6.0, tag: 'Legendaris', desc: 'Haluan naga bermata menyala, layar berpendar. Melesat seperti mimpi.' },
  ];
  D.BOI = {}; D.BOATS.forEach((b) => (D.BOI[b.id] = b)); /* indeks kapal (D.BI = indeks umpan) */
  /* tujuan rahasia: pulau kecil di tengah laut (cincin laut tiap peta). Butuh: kapal tier ≥ tier, level ≥ lvl, dan tiket (fee) per pelayaran. Pulang selalu gratis. */
  D.ISLES = [
    { id: 'sec_pemula', map: 'pemula', zone: 'danau', name: 'Kolam Keramat', at: 'W', lvl: 12, tier: 1, fee: 800, far: 1.0, terr: 'GRASS', rim: 'SAND', shape: 'oval',
      clue: 'Orang desa bercerita tentang pulau mungil di barat yang hanya tampak saat laut tenang.', msg: 'Kamu menemukan KOLAM KERAMAT! Ikan di sini jauh lebih besar.' },
    { id: 'sec_teluk', map: 'teluk', zone: 'teluk', name: 'Laguna Mutiara', at: 'NE', lvl: 16, tier: 2, fee: 2500, far: 1.1, terr: 'SAND', shape: 'crescent',
      clue: 'Kapten Laut pernah melihat laguna berkilau di timur laut, jauh di luar karang.', msg: 'Kamu menemukan LAGUNA MUTIARA! Ikan di sini jauh lebih besar.' },
    { id: 'sec_sakura', map: 'sakura', zone: 'sakura', name: 'Kolam Hanami', at: 'NW', lvl: 22, tier: 2, fee: 6000, far: 1.1, terr: 'PETAL', rim: 'SAND', shape: 'flower', lobes: 6, amp: 0.1,
      clue: 'Kelopak sakura hanyut ke barat laut. Ada taman rahasia di ujung arusnya.', msg: 'Kamu menemukan KOLAM HANAMI! Ikan di sini jauh lebih besar.' },
    { id: 'gua', map: 'pemula', zone: 'gua', name: 'Gua Kristal', at: 'N', lvl: 30, tier: 3, fee: 12000, far: 1.25, terr: 'CAVE', shape: 'crescent', lobes: 5, amp: 0.1,
      clue: 'Cahaya biru berpendar dari pulau batu di utara, di balik kabut laut.', msg: 'Kamu menemukan GUA KRISTAL! Ikan raksasa mengintai di sini.' },
    { id: 'sec_api', map: 'api', zone: 'magma', name: 'Kawah Rahasia', at: 'SW', lvl: 46, tier: 5, fee: 80000, far: 1.3, terr: 'ASH', shape: 'ring', lobes: 7, amp: 0.1,
      clue: 'Asap hitam mengepul dari karang di barat daya. Hanya kapal tangguh yang berani.', msg: 'Kamu menemukan KAWAH RAHASIA! Ikan di sini jauh lebih besar.' },
    { id: 'bintang', map: 'salju', zone: 'bintang', name: 'Danau Bintang', at: 'NW', lvl: 50, tier: 5, fee: 110000, far: 1.35, terr: 'STAR', shape: 'cross', lobes: 4, amp: 0.13,
      clue: 'Di barat laut, langit malam tak pernah berakhir di atas sebuah pulau sunyi.', msg: 'Kamu menemukan DANAU BINTANG! Langit malamnya abadi.' },
    { id: 'sec_awan', map: 'awan', zone: 'langit', name: 'Mata Air Pelangi', at: 'NE', lvl: 58, tier: 6, fee: 300000, far: 1.4, terr: 'CLOUD', shape: 'tri', lobes: 5, amp: 0.12,
      clue: 'Pelangi yang tak pernah hilang melengkung di timur laut. Ujungnya adalah sebuah pulau.', msg: 'Kamu menemukan MATA AIR PELANGI! Ikan di sini jauh lebih besar.' },
    { id: 'palung', map: 'rawa', zone: 'palung', name: 'Palung Naga', at: 'SE', lvl: 65, tier: 7, fee: 600000, far: 1.5, terr: 'ABYSS', shape: 'dumbbell', lobes: 3, amp: 0.14,
      clue: 'Pusaran raksasa berputar di tenggara. Penjaganya terlalu besar untuk dilihat sekaligus.', msg: 'Kamu menemukan PALUNG NAGA! Penjaganya sangat besar.' },
    { id: 'sec_hampa', map: 'hampa', zone: 'hampa', name: 'Inti Kehampaan', at: 'SE', lvl: 72, tier: 8, fee: 1200000, far: 1.6, terr: 'VOID', shape: 'crescent', lobes: 2, amp: 0.12,
      clue: 'Di tenggara, kegelapan memadat menjadi sebuah pulau. Tak ada yang kembali sama.', msg: 'Kamu menemukan INTI KEHAMPAAN! Ikan di sini jauh lebih besar.' },
  ];
  D.IL = {}; D.ISLES.forEach((i) => (D.IL[i.id] = i));
  D.ATDIR = { W: 'barat', E: 'timur', N: 'utara', S: 'selatan', NW: 'barat laut', NE: 'timur laut', SW: 'barat daya', SE: 'tenggara' };
  /* lama pelayaran (detik): jarak ÷ kecepatan kapal; kapal mahal = cepat sampai */
  D.sailSecs = (isle, boat) => { const spd = boat && boat.spd ? boat.spd : 1; return Math.max(3, Math.min(30, Math.round((16 * (isle.far || 1) / spd) * 10) / 10)); };

  /* ---------- ROD (Power 1-10) ---------- */
  // skin: warna shaft/aksen/ujung/reel. fx: partikel khas. mb: bias bobot mutasi.
  D.RODS = [
    { id: 'bambu', name: 'Joran Bambu', p: 1, price: 0, lvl: 1, luck: 0, speed: 0, ctrl: 0, mut: 0, val: 0, admin: 1,
      skin: { shaft: '#b8a04a', acc: '#6a8a3a', tip: '#e8e0b0', reel: '#8a6a3a' }, fx: 'none', eff: 'Sederhana', effd: 'Tidak ada efek khusus. Cocok untuk pemula.' , anim: { tier: 'max', label: 'Max Animasi', title: 'VOID SOVEREIGN', c1: '#ff3b4e', c2: '#9a6aff', desc: 'Segel kehampaan crimson terbuka saat kail mendarat, disusul sambaran energi gelap dan mahkota cipratan penuh.', circle: 'fire', fx: ['bolt', 'arcane', 'water', 'splash'] } },
    { id: 'kayu', name: 'Joran Kayu Apung', p: 2, price: 350, lvl: 2, luck: 0.05, speed: 0.12, ctrl: 0.02, mut: 0, val: 0, admin: 1,
      skin: { shaft: '#8a6a4a', acc: '#d8c8a0', tip: '#f0e8d0', reel: '#5a7a8a' }, fx: 'foam', eff: 'Angin Laut', effd: 'Ikan menggigit 12% lebih cepat.' },
    { id: 'besi', name: 'Joran Besi Biru', p: 3, price: 1500, lvl: 5, luck: 0.08, speed: 0.1, ctrl: 0.1, mut: 0, val: 0, admin: 1,
      skin: { shaft: '#5a78a0', acc: '#a8c0e0', tip: '#e0eaf8', reel: '#34425a' }, fx: 'glint', eff: 'Kokoh', effd: 'Zona tangkap 10% lebih lebar saat menarik.' },
    { id: 'karang', name: 'Joran Karang', p: 4, price: 5500, lvl: 9, luck: 0.15, speed: 0.12, ctrl: 0.06, mut: 0, val: 0.12, admin: 1,
      skin: { shaft: '#e8806a', acc: '#f8c8b0', tip: '#fff0e0', reel: '#c8506a' }, fx: 'bubble', eff: 'Berkah Karang', effd: 'Harga jual semua ikan +12%. Gelembung kecil mengikuti pancing.' },
    { id: 'sakura', name: 'Joran Sakura', p: 5, price: 16000, lvl: 14, luck: 0.28, speed: 0.15, ctrl: 0.08, mut: 0.01, val: 0, admin: 1, mb: { sakura: 5 },
      skin: { shaft: '#f0a0bc', acc: '#fff0f4', tip: '#ffd0e0', reel: '#a85a78' }, fx: 'petal', eff: 'Kelopak Keberuntungan', effd: 'Luck +28%. Mutasi Sakura 5x lebih sering.' },
    { id: 'frost', name: 'Joran Frost', p: 6, price: 48000, lvl: 20, luck: 0.32, speed: 0.15, ctrl: 0.12, mut: 0.03, val: 0, admin: 1, mb: { frozen: 5 },
      skin: { shaft: '#8ad0f0', acc: '#e8faff', tip: '#ffffff', reel: '#4a88b8' }, fx: 'snow', eff: 'Gigitan Es', effd: 'Mutasi +3%. Mutasi Beku 5x lebih sering.' },
    { id: 'petir', name: 'Joran Petir', p: 7, price: 140000, lvl: 27, luck: 0.38, speed: 0.4, ctrl: 0.12, mut: 0.03, val: 0, admin: 1, mb: { electric: 5 },
      skin: { shaft: '#3a3a58', acc: '#ffe85a', tip: '#fffbc0', reel: '#ffd02a' }, fx: 'arc', eff: 'Sambaran', effd: 'Gigitan 40% lebih cepat. Mutasi Listrik 5x lebih sering.' , anim: { tier: 'low', label: 'Low Animasi', title: 'THUNDER SURGE', c1: '#ffe85a', c2: '#72eeff', desc: 'Sambaran kilat tipis menyala di ujung joran dengan percikan listrik halus dan cipratan air saat menarik.', circle: null, fx: ['bolt', 'splash'] } },
    { id: 'inferno', name: 'Joran Inferno', p: 8, price: 420000, lvl: 35, luck: 0.5, speed: 0.25, ctrl: 0.14, mut: 0.06, val: 0.15, admin: 1, mb: { magma: 5, sambel: 4 },
      skin: { shaft: '#4a2a24', acc: '#ff7a2a', tip: '#ffd070', reel: '#c8341a' }, fx: 'ember', eff: 'Api Abadi', effd: 'Mutasi +6%, harga +15%. Mutasi Magma 5x lebih sering.' , anim: { tier: 'med', label: 'Medium Animasi', title: 'BLAZE VORTEX', c1: '#ff7a2a', c2: '#ffd070', desc: 'Cincin rune api berputar di sekitar pelampung disertai letupan bara dan hentakan air membara.', circle: 'fire', fx: ['water', 'splash'] } },
    { id: 'celestial', name: 'Joran Celestial', p: 9, price: 1600000, lvl: 45, luck: 0.75, speed: 0.3, ctrl: 0.16, mut: 0.05, val: 0.1, admin: 1.5, mb: { cosmic: 5, golden: 3 },
      skin: { shaft: '#3a3a8a', acc: '#ffe890', tip: '#ffffff', reel: '#8a78ee' }, fx: 'star', eff: 'Cahaya Bintang', effd: 'Luck +75%. Peluang ADMIN x1,5. Mutasi Kosmik & Emas lebih sering.' , anim: { tier: 'max', label: 'Max Animasi', title: 'ASTRAL CORONA', c1: '#ffe890', c2: '#8a78ee', desc: 'Segel bintang kosmik menyala penuh di permukaan air, memicu pancaran arcane dan ledakan cahaya saat strike.', circle: 'ice', fx: ['arcane', 'water', 'splash'] } },
    { id: 'hampa', name: 'Joran Penguasa Hampa', p: 10, price: 7000000, lvl: 60, luck: 1.1, speed: 0.35, ctrl: 0.2, mut: 0.08, val: 0.2, admin: 2.5, dbl: 0.08, mb: { glitch: 5, shadow: 5, rainbow: 3 },
      skin: { shaft: '#1a1030', acc: '#ff3b4e', tip: '#ffe9a6', reel: '#7a4ad8' }, fx: 'void', eff: 'Kehendak Admin', effd: 'Luck +110%, tangkapan ganda 8%, peluang ADMIN x2,5. Mutasi Glitch & Bayangan lebih sering.' },
    /* ---- joran tambahan: pilihan gaya & manfaat di tiap tingkat kekuatan ---- */
    { id: 'wortel', name: 'Joran Wortel', p: 1, price: 60, lvl: 1, luck: 0.03, speed: 0.05, ctrl: 0.02, mut: 0, val: 0, admin: 1,
      skin: { shaft: '#f08a2a', acc: '#6ac04a', tip: '#ffe0a0', reel: '#c8601a' }, fx: 'none', eff: 'Renyah', effd: 'Zona tangkap +2%. Lucu dan murah.' },
    { id: 'lidi', name: 'Joran Lidi Pink', p: 1, price: 90, lvl: 1, luck: 0.02, speed: 0.1, ctrl: 0.01, mut: 0, val: 0, admin: 1,
      skin: { shaft: '#ff9ec0', acc: '#fff0f4', tip: '#ffe0ec', reel: '#d85a8a' }, fx: 'petal', eff: 'Manis Banget', effd: 'Gigitan 10% lebih cepat. Kelopak mungil mengikuti pancing.' },
    { id: 'permen', name: 'Joran Permen', p: 2, price: 700, lvl: 3, luck: 0.06, speed: 0.16, ctrl: 0.03, mut: 0, val: 0, admin: 1,
      skin: { shaft: '#ff7aa0', acc: '#ffffff', tip: '#fff0a0', reel: '#58c0f0' }, fx: 'bubble', eff: 'Manis Lengket', effd: 'Gigitan 16% lebih cepat, zona tangkap +3%.' },
    { id: 'kucing', name: 'Joran Cakar Kucing', p: 2, price: 1100, lvl: 4, luck: 0.09, speed: 0.1, ctrl: 0.05, mut: 0, val: 0.04, admin: 1,
      skin: { shaft: '#f0b070', acc: '#fff4e0', tip: '#ffd0a0', reel: '#a8603a' }, fx: 'glint', eff: 'Meong Beruntung', effd: 'Luck +9%, harga jual +4%.' },
    { id: 'kelapa', name: 'Joran Kelapa', p: 3, price: 2400, lvl: 7, luck: 0.1, speed: 0.1, ctrl: 0.08, mut: 0, val: 0.08, admin: 1,
      skin: { shaft: '#b08850', acc: '#7ac05a', tip: '#f4e8c0', reel: '#5a4630' }, fx: 'foam', eff: 'Rezeki Pantai', effd: 'Harga jual semua ikan +8%.' },
    { id: 'mutiara', name: 'Joran Mutiara', p: 4, price: 7500, lvl: 11, luck: 0.17, speed: 0.1, ctrl: 0.08, mut: 0.01, val: 0.14, admin: 1,
      skin: { shaft: '#e8eef8', acc: '#c8a8e8', tip: '#ffffff', reel: '#8a78b8' }, fx: 'glint', eff: 'Kilau Mutiara', effd: 'Harga jual +14%, mutasi +1%.' },
    { id: 'lumut', name: 'Joran Rawa Lumut', p: 5, price: 24000, lvl: 16, luck: 0.3, speed: 0.12, ctrl: 0.12, mut: 0.03, val: 0, admin: 1, mb: { radioactive: 4, ancient: 4 },
      skin: { shaft: '#5a7a3a', acc: '#a8d060', tip: '#e8f8c0', reel: '#3a4a22' }, fx: 'bubble', eff: 'Lumut Misterius', effd: 'Mutasi +3%. Radioaktif & Purba 4x lebih sering.' },
    { id: 'aurora', name: 'Joran Aurora', p: 6, price: 62000, lvl: 22, luck: 0.34, speed: 0.15, ctrl: 0.15, mut: 0.03, val: 0, admin: 1, mb: { rainbow: 3, frozen: 3 },
      skin: { shaft: '#5ad8c0', acc: '#c8a8ff', tip: '#f0ffff', reel: '#4a6ad8' }, fx: 'snow', eff: 'Tirai Aurora', effd: 'Zona tangkap +15%, mutasi +3%. Pelangi & Beku lebih sering.' },
    { id: 'jade', name: 'Joran Naga Giok', p: 7, price: 190000, lvl: 29, luck: 0.42, speed: 0.3, ctrl: 0.14, mut: 0.02, val: 0.08, admin: 1,
      skin: { shaft: '#2a8a6a', acc: '#f2c24a', tip: '#e8ffe0', reel: '#c8341a' }, fx: 'ember', eff: 'Sisik Giok', effd: 'Gigitan 30% lebih cepat, harga jual +8%.' , anim: { tier: 'low', label: 'Low Animasi', title: 'JADE BREATH', c1: '#3ae8a8', c2: '#f2c24a', desc: 'Aura giok lembut mengalir di ujung joran dengan lingkaran alam tipis saat umpan menyentuh air.', circle: 'nature', fx: ['splash'] } },
    { id: 'pelangi', name: 'Joran Pelangi', p: 8, price: 560000, lvl: 37, luck: 0.55, speed: 0.25, ctrl: 0.16, mut: 0.07, val: 0, admin: 1, mb: { rainbow: 6, glitch: 2 },
      skin: { shaft: '#ff8ad8', acc: '#8affc8', tip: '#fff6a0', reel: '#8a78ee' }, fx: 'petal', eff: 'Busur Pelangi', effd: 'Mutasi +7%. Mutasi Pelangi 6x lebih sering.' , anim: { tier: 'med', label: 'Medium Animasi', title: 'PRISM CASCADE', c1: '#ff8ad8', c2: '#8affc8', desc: 'Gelombang warna prisma mengikuti lemparan kail dengan semburan cahaya dan mahkota cipratan ganda.', circle: 'ice', fx: ['arcane', 'splash'] } },
    { id: 'galaksi', name: 'Joran Galaksi', p: 9, price: 2200000, lvl: 47, luck: 0.8, speed: 0.3, ctrl: 0.17, mut: 0.06, val: 0.1, admin: 1.7, mb: { cosmic: 8 },
      skin: { shaft: '#1a1a5a', acc: '#ff8ad8', tip: '#c8e8ff', reel: '#58d8ff' }, fx: 'star', eff: 'Pusaran Galaksi', effd: 'Luck +80%, peluang ADMIN x1,7. Mutasi Kosmik 8x lebih sering.' , anim: { tier: 'max', label: 'Max Animasi', title: 'NEBULA RIFT', c1: '#ff8ad8', c2: '#58d8ff', desc: 'Pusaran nebula ganda berputar di air dengan kilatan bintang, cast arcane, dan gelombang energi penuh.', circle: 'nature', fx: ['arcane', 'bolt', 'splash'] } },
    { id: 'raja', name: 'Joran Sang Raja', p: 10, price: 9500000, lvl: 62, luck: 1.2, speed: 0.38, ctrl: 0.21, mut: 0.08, val: 0.22, admin: 2.8, dbl: 0.1, mb: { golden: 6, glitch: 5, shadow: 4 },
      skin: { shaft: '#f2c24a', acc: '#ff3b4e', tip: '#fffbd0', reel: '#1a1030' }, fx: 'arc', eff: 'Titah Raja', effd: 'Luck +120%, tangkapan ganda 10%, peluang ADMIN x2,8.' , anim: { tier: 'max', label: 'Max Animasi', title: 'IMPERIAL TEMPEST', c1: '#f2c24a', c2: '#ff3b4e', desc: 'Mahkota sihir emas berdenyut di bawah pelampung dengan badai petir, cast agung, dan ledakan strike maksimal.', circle: 'fire', fx: ['bolt', 'arcane', 'water', 'splash'] } },
  ];
  D.ROI = {}; D.RODS.forEach((r) => (D.ROI[r.id] = r));

  /* ---------- UMPAN ---------- */
  D.BAITS = [
    { id: 'roti', name: 'Roti', price: 3, lvl: 1, luck: 0, speed: 0.1, mut: 0, trash: 0.35, admin: 1, col: '#e8c890', d: 'Murah. Sampah berkurang 35%.' },
    { id: 'cacing', name: 'Cacing Tanah', price: 6, lvl: 1, luck: 0.05, speed: 0.2, mut: 0, trash: 0.1, admin: 1, col: '#e88a8a', d: 'Gigitan lebih cepat 20%.' },
    { id: 'udang', name: 'Udang Umpan', price: 16, lvl: 4, luck: 0.15, speed: 0.25, mut: 0, trash: 0.15, admin: 1, col: '#f0a070', d: 'Luck +15%, gigitan +25%.' },
    { id: 'jangkrik', name: 'Jangkrik', price: 32, lvl: 6, luck: 0.12, speed: 0.2, mut: 0, trash: 0.1, admin: 1, col: '#a8c860', water: 'fresh', wluck: 0.35, d: 'Luck +35% tambahan di air tawar (danau, sungai).' },
    { id: 'cumi', name: 'Cumi Segar', price: 60, lvl: 10, luck: 0.12, speed: 0.25, mut: 0, trash: 0.1, admin: 1, col: '#e8c8d8', water: 'salt', wluck: 0.35, d: 'Luck +35% tambahan di air laut.' },
    { id: 'glow', name: 'Umpan Glow', price: 160, lvl: 16, luck: 0.6, speed: 0.4, mut: 0.03, trash: 0.2, admin: 1, col: '#ff9a50', d: 'Epic. Luck +60%, gigitan +40%, mutasi +3%.' },
    { id: 'emas', name: 'Umpan Emas', price: 600, lvl: 24, luck: 1.2, speed: 0.3, mut: 0.02, trash: 0.3, admin: 1, col: '#ffd24a', val: 0.1, d: 'Luck +120%, harga jual +10%.' },
    { id: 'mutagen', name: 'Mutagen Cair', price: 1100, lvl: 30, luck: 0.5, speed: 0.2, mut: 0.12, trash: 0.2, admin: 1, col: '#a8f040', d: 'Mutasi +12%. Cari ikan aneh.' },
    { id: 'naga', name: 'Sisik Naga', price: 3500, lvl: 40, luck: 2.0, speed: 0.5, mut: 0.04, trash: 0.4, admin: 1.2, col: '#ff5a3a', d: 'Luck +200%, gigitan +50%.' },
    { id: 'hampa', name: 'Esens Hampa', price: 18000, lvl: 55, luck: 3.5, speed: 0.5, mut: 0.05, trash: 0.5, admin: 3, col: '#a070ff', d: 'Luck +350%. Peluang ADMIN & GREATEST x3.' },
    { id: 'mutiara', name: 'Umpan Mutiara', price: 2500, lvl: 20, luck: 0.8, speed: 0.3, mut: 0.02, trash: 0.2, admin: 1, col: '#e8f4ff', isle: 'teluk', zones: ['teluk', 'karang'], zl: 0.7, d: 'Dijual di Pulau Teluk. Luck +80%, +70% lagi di perairan Teluk & Karang.' },
    { id: 'lumut', name: 'Lumut Rawa', price: 3000, lvl: 25, luck: 0.8, speed: 0.35, mut: 0.05, trash: 0.2, admin: 1, col: '#7aa040', isle: 'rawa', zones: ['rawa', 'palung'], zl: 0.7, d: 'Dijual di Pulau Rawa. Luck +80%, +70% lagi di Rawa & Palung. Mutasi +5%.' },
    { id: 'kristales', name: 'Kristal Es', price: 3500, lvl: 30, luck: 0.9, speed: 0.4, mut: 0.03, trash: 0.2, admin: 1, col: '#a8e0ff', isle: 'salju', zones: ['beku', 'bintang'], zl: 0.7, d: 'Dijual di Pulau Salju. Luck +90%, +70% lagi di perairan Beku & Bintang.' },
    { id: 'bara', name: 'Bara Gunung', price: 5000, lvl: 35, luck: 1.0, speed: 0.4, mut: 0.06, trash: 0.2, admin: 1, col: '#ff7a2a', isle: 'api', zones: ['magma'], zl: 0.8, d: 'Dijual di Pulau Api. Luck +100%, +80% lagi di Magma. Mutasi +6%.' },
    { id: 'buluawan', name: 'Bulu Awan', price: 7000, lvl: 40, luck: 1.1, speed: 0.6, mut: 0.03, trash: 0.2, admin: 1, col: '#f4f8ff', isle: 'awan', zones: ['langit'], zl: 0.8, d: 'Dijual di Pulau Awan. Luck +110%, gigitan +60%, +80% lagi di Langit.' },
    { id: 'serpih', name: 'Serpih Hampa', price: 12000, lvl: 50, luck: 1.4, speed: 0.4, mut: 0.05, trash: 0.3, admin: 2, col: '#8a50e8', isle: 'hampa', zones: ['hampa'], zl: 1, d: 'Dijual di Pulau Hampa. Luck +140%, +100% lagi di Hampa. Peluang ADMIN x2.' },
    { id: 'kelopak', name: 'Kelopak Hanami', price: 4000, lvl: 28, luck: 0.9, speed: 0.3, mut: 0.03, trash: 0.2, admin: 1, col: '#ff9ac0', isle: 'sakura', zones: ['sakura'], zl: 0.8, val: 0.15, d: 'Dijual di Pulau Sakura. Luck +90%, +80% lagi di Sakura, harga jual +15%.' },
    /* ---- umpan tambahan ---- */
    { id: 'nasi', name: 'Nasi Kepal', price: 5, lvl: 1, luck: 0.03, speed: 0.18, mut: 0, trash: 0.3, admin: 1, col: '#f4f4ec', d: 'Murah dan imut. Gigitan +18%, sampah -30%.' },
    { id: 'keju', name: 'Keju Lubang', price: 12, lvl: 3, luck: 0.08, speed: 0.28, mut: 0, trash: 0.1, admin: 1, col: '#f6d44a', d: 'Gigitan +28%, luck +8%.' },
    { id: 'teri', name: 'Teri Segar', price: 45, lvl: 9, luck: 0.2, speed: 0.3, mut: 0, trash: 0.1, admin: 1, col: '#c4d6e6', water: 'salt', wluck: 0.3, d: 'Luck +30% tambahan di air laut.' },
    { id: 'kunang', name: 'Kunang-Kunang', price: 90, lvl: 13, luck: 0.3, speed: 0.3, mut: 0.01, trash: 0.15, admin: 1, col: '#d8f060', d: 'Luck +30%, gigitan +30%, mutasi +1%.' },
    { id: 'madu', name: 'Madu Manis', price: 150, lvl: 17, luck: 0.45, speed: 0.35, mut: 0, trash: 0.2, admin: 1, col: '#f0b030', val: 0.06, d: 'Luck +45%, harga jual +6%.' },
    { id: 'boba', name: 'Mutiara Boba', price: 220, lvl: 19, luck: 0.55, speed: 0.3, mut: 0.01, trash: 0.15, admin: 1, col: '#5a3a30', d: 'Kenyal dan lucu. Luck +55%.' },
    { id: 'permen', name: 'Permen Pelangi', price: 420, lvl: 22, luck: 0.7, speed: 0.35, mut: 0.03, trash: 0.2, admin: 1, col: '#ff8ad8', d: 'Luck +70%, mutasi +3%.' },
    { id: 'telur', name: 'Telur Emas', price: 850, lvl: 27, luck: 1.0, speed: 0.3, mut: 0, trash: 0.3, admin: 1, col: '#f2c24a', val: 0.12, d: 'Luck +100%, harga jual +12%.' },
    { id: 'jamur', name: 'Jamur Neon', price: 1500, lvl: 33, luck: 0.7, speed: 0.3, mut: 0.1, trash: 0.2, admin: 1, col: '#58f0c8', d: 'Mutasi +10%. Untuk pemburu ikan aneh.' },
    { id: 'ceri', name: 'Ceri Bintang', price: 2600, lvl: 38, luck: 1.4, speed: 0.4, mut: 0.04, trash: 0.3, admin: 1, col: '#e8304a', d: 'Luck +140%, gigitan +40%.' },
    { id: 'phoenix', name: 'Abu Phoenix', price: 9500, lvl: 48, luck: 2.8, speed: 0.5, mut: 0.05, trash: 0.45, admin: 1.6, col: '#ff8a2a', d: 'Luck +280%. Peluang ADMIN & GREATEST x1,6.' },
    /* ---- umpan v4.15 ---- */
    { id: 'pelet', name: 'Pelet Ikan', price: 9, lvl: 2, luck: 0.06, speed: 0.22, mut: 0, trash: 0.25, admin: 1, col: '#b07040', d: 'Gigitan +22%, sampah -25%.' },
    { id: 'kerang', name: 'Daging Kerang', price: 24, lvl: 5, luck: 0.1, speed: 0.2, mut: 0, trash: 0.15, admin: 1, col: '#e8d0b0', water: 'salt', wluck: 0.3, d: 'Luck +30% tambahan di air laut.' },
    { id: 'belalang', name: 'Belalang', price: 38, lvl: 8, luck: 0.18, speed: 0.22, mut: 0, trash: 0.1, admin: 1, col: '#8ac050', water: 'fresh', wluck: 0.3, d: 'Luck +30% tambahan di air tawar.' },
    { id: 'tahu', name: 'Tahu Goreng', price: 75, lvl: 11, luck: 0.25, speed: 0.3, mut: 0, trash: 0.2, admin: 1, col: '#e8b850', val: 0.04, d: 'Luck +25%, harga jual +4%.' },
    { id: 'tempe', name: 'Tempe Mendoan', price: 120, lvl: 15, luck: 0.35, speed: 0.35, mut: 0.01, trash: 0.2, admin: 1, col: '#c89040', d: 'Renyah. Luck +35%, gigitan +35%.' },
    { id: 'cilok', name: 'Cilok Pedas', price: 320, lvl: 21, luck: 0.6, speed: 0.45, mut: 0.02, trash: 0.2, admin: 1, col: '#e86040', d: 'Pedas bikin ikan lapar. Gigitan +45%.' },
    { id: 'rendang', name: 'Sisa Rendang', price: 700, lvl: 26, luck: 1.0, speed: 0.35, mut: 0.02, trash: 0.3, admin: 1, col: '#8a4a20', val: 0.08, d: 'Luck +100%, harga jual +8%.' },
    { id: 'plankton', name: 'Plankton Biru', price: 1800, lvl: 32, luck: 1.1, speed: 0.4, mut: 0.07, trash: 0.3, admin: 1, col: '#40c8ff', water: 'salt', wluck: 0.4, d: 'Bercahaya. Mutasi +7%.' },
    { id: 'esensi', name: 'Esensi Pelangi', price: 4500, lvl: 42, luck: 2.2, speed: 0.45, mut: 0.1, trash: 0.4, admin: 1.3, col: '#ff70c0', d: 'Luck +220%, mutasi +10%.' },
    { id: 'mata', name: 'Mata Kraken', price: 14000, lvl: 52, luck: 3.2, speed: 0.55, mut: 0.06, trash: 0.45, admin: 2, col: '#20e0a0', d: 'Luck +320%. Peluang ADMIN x2.' },
    { id: 'jantung', name: 'Jantung Naga', price: 30000, lvl: 65, luck: 4.2, speed: 0.6, mut: 0.07, trash: 0.6, admin: 3.5, col: '#ff3040', d: 'Luck +420%. Peluang ADMIN & GREATEST x3,5.' },
    { id: 'bintang_jatuh', name: 'Serpihan Bintang', price: 60000, lvl: 80, luck: 5.0, speed: 0.6, mut: 0.12, trash: 0.7, admin: 4, col: '#fff080', d: 'Umpan para legenda. Luck +500%, ADMIN x4.' },
  ];
  D.BI = {}; D.BAITS.forEach((b) => (D.BI[b.id] = b));
  /* golongan & mata uang umpan: Epic dan Admin dibeli dengan RDW Gems (harga per buah), sisanya koin */
  D.BAIT_CATS = ['Common', 'Uncommon', 'Rare', 'Epic', 'Admin'];
  D.BAITS.forEach((b) => {
    b.cat = b.admin > 1 ? 4 : b.price <= 32 ? 0 : b.price <= 350 ? 1 : b.price <= 1500 ? 2 : 3;
    b.gems = b.cat === 3 ? 2 : b.cat === 4 ? Math.ceil(b.admin * 3) : 0;
  });

  /* ---------- SKILL ---------- */
  // per level: efek. cost = biaya poin per level (array atau angka)
  /* pohon skill: 4 cabang; skill berikutnya (req) terbuka kalau yang sebelumnya sudah MAX */
  D.BRANCH = ['Keberuntungan', 'Tarikan', 'Kecepatan', 'Cuan'];
  D.SKILLS = [
    { id: 'luck', br: 0, name: 'Keberuntungan', icon: 'clover', max: 10, cost: 1, per: 0.04, d: (l) => `Luck +${l * 4}%`, dn: 'Menaikkan peluang ikan langka.' },
    { id: 'hunter', br: 0, req: 'luck', name: 'Pemburu Langka', icon: 'eye', max: 5, cost: 2, per: 0.08, d: (l) => `Sampah -${l * 8}%, bobot rare+ naik`, dn: 'Lebih jarang dapat sampah.' },
    { id: 'admin', br: 0, req: 'hunter', name: 'Berkah Admin', icon: 'crown', max: 5, cost: [4, 5, 6, 8, 10], per: 0.25, d: (l) => `Peluang ADMIN x${Math.pow(1.25, l).toFixed(2)}`, dn: 'Memperkecil angka 1 : 10 juta (ADMIN) dan 1 : 100 juta (GREATEST).' },
    { id: 'permata', br: 0, req: 'admin', name: 'Pencari Gems', icon: 'gem', max: 20, cost: 2, per: 0.005, d: (l) => `${(l * 0.5).toFixed(1)}% tiap tangkapan dapat 5 RDW Gems`, dn: 'Gems ikut tersangkut di kail.' },
    { id: 'ctrl', br: 1, name: 'Kendali Tarik', icon: 'target', max: 8, cost: 1, per: 0.03, d: (l) => `Zona tangkap +${l * 3}%`, dn: 'Zona hijau lebih lebar.' },
    { id: 'str', br: 1, req: 'ctrl', name: 'Tenaga Tarik', icon: 'fist', max: 8, cost: 1, per: 0.04, d: (l) => `Progress menarik +${l * 4}%`, dn: 'Ikan lebih cepat lelah.' },
    { id: 'hook', br: 1, req: 'str', name: 'Refleks Kail', icon: 'hook', max: 3, cost: 2, per: 0.4, d: (l) => `Waktu angkat +${(l * 0.4).toFixed(1)} detik`, dn: 'Lebih mudah mengangkat tepat waktu.' },
    { id: 'senar', br: 1, req: 'hook', name: 'Senar Baja', icon: 'lock', max: 10, cost: 2, per: 0.06, d: (l) => `Senar ${l * 6}% lebih tahan putus`, dn: 'Sentakan ikan tidak mudah memutus senar.' },
    { id: 'lari', br: 2, name: 'Langkah Angin', icon: 'bolt', max: 10, cost: 1, per: 0.12, d: (l) => `Jalan & terbang +${l * 12}% lebih cepat`, dn: 'Speed boost super kencang saat jalan & terbang (maks +120%).' },
    { id: 'speed', br: 2, name: 'Gigitan Cepat', icon: 'bolt', max: 8, cost: 1, per: 0.05, d: (l) => `Ikan menggigit ${l * 5}% lebih cepat`, dn: 'Waktu tunggu lebih singkat.' },
    { id: 'bait', br: 2, req: 'speed', name: 'Hemat Umpan', icon: 'worm', max: 8, cost: 1, per: 0.06, d: (l) => `${l * 6}% umpan tidak habis`, dn: 'Umpanmu awet.' },
    { id: 'giant', br: 2, req: 'bait', name: 'Mata Raksasa', icon: 'eye', max: 5, cost: [2, 2, 3, 4, 5], per: 0.2, d: (l) => `Peluang ikan Giant ke atas ×${(1 + l * 0.2).toFixed(1)}`, dn: 'Ikan berukuran Giant, Ultra Giant, Kolosal, dan Gigantic lebih sering muncul.' },
    { id: 'kilat', br: 2, req: 'giant', name: 'Tarikan Kilat', icon: 'sun', max: 10, cost: 2, per: 0.02, d: (l) => `Tarikan mulai dari ${30 + l * 2}%`, dn: 'Progres menarik sudah terisi lebih banyak.' },
    { id: 'merch', br: 3, name: 'Pedagang', icon: 'coin', max: 10, cost: 1, per: 0.05, d: (l) => `Harga jual +${l * 5}%`, dn: 'Dapat uang lebih banyak.' },
    { id: 'xp', br: 3, req: 'merch', name: 'Pelajar Cepat', icon: 'book', max: 8, cost: 1, per: 0.06, d: (l) => `XP +${l * 6}%`, dn: 'Naik level lebih cepat.' },
    { id: 'mut', br: 3, req: 'xp', name: 'Ahli Mutasi', icon: 'dna', max: 8, cost: 2, per: 0.006, d: (l) => `Peluang mutasi +${(l * 0.6).toFixed(1)}%`, dn: 'Ikan aneh lebih sering muncul.' },
    { id: 'lelang', br: 3, req: 'mut', name: 'Juru Lelang', icon: 'store', max: 20, cost: 2, per: 0.04, d: (l) => `Ikan mutasi dijual +${l * 4}%`, dn: 'Pembeli berani bayar mahal untuk ikan aneh.' },
  ];
  D.SI = {}; D.SKILLS.forEach((s) => (D.SI[s.id] = s));

  /* ---------- LEVEL ---------- */
  D.xpNeed = (lv) => Math.round(45 * Math.pow(Math.min(lv, 100), 1.6) + Math.max(0, lv - 100) * 300); /* di atas 100 naik lurus supaya 1500 masih masuk akal */
  D.MAX_LV = 1500;

  /* ---------- IKAN ---------- */
  D.FISH = [];
  const ALL = 'danau kolam sungai rawa teluk karang laut dalam beku magma langit hampa gua bintang palung sakura';
  // spot baru mewarisi ikan dari perairan induknya
  D.INHERIT = { kolam: ['danau'], rawa: ['sungai', 'danau'], laut: ['teluk', 'dalam'], gua: ['beku', 'dalam'], bintang: ['langit', 'hampa'], palung: ['dalam', 'hampa'], sakura: ['sungai', 'danau'] };
  function F(id, name, rar, locs, kg, price, diff, desc, sp, x) {
    const ls = (locs === '*' ? ALL : locs).split(' ');
    if (locs !== '*') for (const t in D.INHERIT) if (!ls.includes(t) && D.INHERIT[t].some((src) => ls.includes(src)) && !(x && x.excl)) ls.push(t);
    D.FISH.push(Object.assign({ id, name, rar, ri: D.RI[rar], locs: ls, kg, price, diff, desc, sp, mv: 'smooth', size: 1 }, x || {}));
  }

  /* ===== SAMPAH ===== */
  const ring = (n, ro, ri, ch) => { const rows = []; for (let y = 0; y < n; y++) { let r = ''; for (let x = 0; x < n; x++) { const d = Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2); r += d <= ro && d >= ri ? (x + y < n * 0.75 && d > ro - 1.8 ? 'h' : 't') : '.'; } rows.push(r); } return rows; };
  const mesh = (w, h) => { const rows = []; for (let y = 0; y < h; y++) { let r = ''; for (let x = 0; x < w; x++) { const inb = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)) < 0.95 - 0.1 * Math.sin(x * 0.9 + y); r += inb && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) ? 'n' : '.'; } rows.push(r); } return rows; };
  F('sepatu', 'Sepatu Bot Bekas', 'trash', '*', [0.4, 1.2], 2, 1, 'Entah milik siapa. Masih bau lumpur.', {
    b: 'item', pal: { b: '#7a5a3c', d: '#563c28', h: '#a07c58', s: '#3a2a20', g: '#5a8a4a' },
    map: ['...hbbbb......', '...hbbbb......', '...hbbbb......', '...hbbbg......', '...bbbbbd.....', '...bbbbbd.....', '..bbbbbbdd....', '.bbbbbbbbbbd..', 'bbbbgbbbbbbbd.', 'bbbbbbbbbbbbbd', 'sssssssssssssd', 'sddddddddddddd'] });
  F('kaleng', 'Kaleng Penyok', 'trash', '*', [0.05, 0.2], 1, 1, 'Kaleng minuman, sudah berkarat.', {
    b: 'item', pal: { h: '#e0e4e8', m: '#9aa4ac', d: '#6a747c', r: '#c8483c', w: '#f0e8d8' },
    map: ['.hhhhhhh.', '.mmmmmmm.', '.mrrrrrm.', '.mrwwwrm.', '.mrwwrrm.', '.mrrrrrm.', '.mmmmddm.', '.mmmdddm.', '.dmmmmdd.', '..dddddd.'] });
  F('ranting', 'Ranting Basah', 'trash', '*', [0.1, 0.6], 1, 1, 'Hanya sepotong kayu. Setidaknya ringan.', {
    b: 'item', pal: { b: '#8a6a44', d: '#5e4630', h: '#b08c5c', g: '#6a9a4a' },
    map: ['..............hb.', '.............hbb.', '...........hbbd..', '.........hbbbbd..', '.......hbbbbbd.g.', '...hhbbbbbbdd.gg.', 'hhbbbbbddddd.....', '.dddddd.........'] });
  F('botol', 'Botol Plastik', 'trash', '*', [0.02, 0.1], 1, 1, 'Seharusnya masuk tempat sampah.', {
    b: 'item', pal: { c: '#3a78c8', b: '#a8d8f0', h: '#e4f6ff', d: '#78b0d0', w: '#f4f4f0' },
    map: ['..ccc..', '..ccc..', '..ccc..', '.hbbbb.', 'hbbbbbd', 'hbbwwbd', 'hbbwwbd', 'hbbbbbd', 'hbbbbbd', 'hbbbbbd', 'hbbbbbd', '.dddddd'] });
  F('ban', 'Ban Karet', 'trash', '*', [2, 8], 3, 1, 'Berat dan licin. Siapa membuangnya?', { b: 'item', pal: { t: '#3a3a42', h: '#6a6a74' }, map: ring(14, 6.8, 2.8) });
  F('jaring', 'Jaring Robek', 'trash', '*', [0.2, 1.4], 2, 1, 'Jaring nelayan yang tersangkut.', { b: 'item', pal: { n: '#c8b078' }, map: mesh(18, 13) });
  F('tulang', 'Tulang Ikan', 'trash', '*', [0.02, 0.1], 1, 1, 'Sisa makan siang seseorang.', {
    b: 'item', pal: { w: '#ece6d4', d: '#b8b09a', e: '#2a2a2a' },
    map: ['..................', '....w..w..w..w....', '....w..w..w..w....', '..wwwwwwwwwwwwwwww', 'wwewwwwwwwwwwwwwwd', '.wwwwdwdwdwdwdww..', '....w..w..w..w....', '....w..w..w..w....'] });
  F('kresek', 'Kantong Kresek', 'trash', '*', [0.01, 0.05], 1, 1, 'Plastik hitam. Penyu tidak suka ini.', {
    b: 'item', pal: { h: '#58586a', w: '#2e2e3a', d: '#1c1c26', g: '#6a8a6a' },
    map: ['..hh....hh..', '.h..h..h..h.', '.h..hhhh..h.', '..wwwwwwww..', '.wwwwwwwwww.', '.wwhwwwwwww.', 'wwwwwwwwwwww', 'wwwdwwwwwwww', 'wwwwwwwdwwww', '.wwwwwwwwww.', '.wwwwdwwgww.', '..wwwwwwww..'] });

  /* ===== COMMON ===== */
  F('mas', 'Ikan Mas', 'common', 'danau sungai', [0.2, 1.4], 12, 2, 'Oranye cerah, gemar mengintip dari semak air.', { b: 'fish', L: 26, H: 15, shape: 'fusi', tail: 'fan', tw: 0.6, dorsal: 'long', anal: 'short', c: '#ee8f2e,#fbd48c,#f6a846,#ffe6b8,#c8481c', eye: 2 });
  F('mujair', 'Mujair', 'common', 'danau sungai', [0.2, 1.0], 10, 2, 'Si abu-abu hijau yang setia di dasar.', { b: 'fish', L: 28, H: 16, shape: 'fusi', tail: 'round', dorsal: 'long', anal: 'short', pelvic: 1, c: '#7d9482,#cdd8bc,#8fa496,#566a58,#3a4a3c', pat: ['stripes', 5, 1], eye: 2 });
  F('sepat', 'Sepat Siam', 'common', 'danau sungai', [0.1, 0.5], 11, 2, 'Sirip panjang melambai seperti selendang.', { b: 'fish', L: 22, H: 16, shape: 'tall', tail: 'fan', tw: 0.5, dorsal: 'long', dm: 0.5, anal: 'long', pelvic: 1, c: '#b8b894,#eceed0,#d8885a,#5a5a44,#8a8a68', pat: ['hstripe', 0.44, 0.56], eye: 2 });
  F('lele', 'Lele', 'common', 'sungai danau', [0.3, 2.0], 13, 2, 'Berkumis tajam, suka lumpur.', { b: 'fish', L: 32, H: 13, shape: 'cat', tail: 'round', dorsal: 'hump', dm: 0.6, anal: 'long', rp: 6, ex: ['whisker'], c: '#5e5a4a,#aaa68a,#4c483a,#8a866a', tk: 1.1, bk: 0.8, pat: ['freckle'], eye: 2 });
  F('teri', 'Ikan Teri', 'common', 'teluk karang', [0.01, 0.05], 5, 1, 'Kecil, berkelompok, perak berkilat.', { b: 'fish', L: 17, H: 7, shape: 'torp', tail: 'fork', tw: 0.5, dorsal: 'low', c: '#c4d6e6,#f4fbff,#a8c0d8,#6a8aa8', pat: ['hstripe', 0.38, 0.52], eye: 1, pect: 0 });
  F('kembung', 'Ikan Kembung', 'common', 'teluk', [0.1, 0.4], 10, 2, 'Bergaris-garis ombak di punggungnya.', { b: 'fish', L: 26, H: 11, shape: 'torp', tail: 'lunate', tw: 0.7, dorsal: 'low', dorsal2: 1, anal: 'short', c: '#3a7c8c,#e0eef0,#5a9caa,#1a3c4c', pat: ['tiger'], eye: 2 });
  F('kepe', 'Kepe-kepe', 'common', 'karang teluk', [0.05, 0.3], 11, 2, 'Berkilau kuning dengan garis di mata.', { b: 'fish', L: 20, H: 19, shape: 'tall', tail: 'fan', tw: 0.4, dorsal: 'long', dm: 0.55, anal: 'long', c: '#f6dc4a,#fff4b0,#f6dc4a,#1a1a24', pat: ['eyebar'], eye: 2 });
  F('bintang_laut', 'Bintang Laut', 'common', 'teluk karang', [0.05, 0.4], 9, 1, 'Pelan, tapi selalu pulang ke laut.', { b: 'star', R: 11, c: '#e8884a,#ffc890,#e07a3a,#fff0c8', face: 1 }, { mv: 'float' });
  F('salju', 'Ikan Salju', 'common', 'beku', [0.1, 0.6], 14, 2, 'Putih bersih seperti serpihan salju.', { b: 'fish', L: 22, H: 12, shape: 'fusi', tail: 'fork', dorsal: 'low', anal: 'short', c: '#d8ecf8,#ffffff,#bcdcf0,#7ab0d8,#4a80b0', pat: ['spots', 0.06], eye: 2 });
  F('abu', 'Ikan Abu', 'common', 'magma', [0.1, 0.7], 15, 2, 'Bintik bara menyala di kulit abu-abu.', { b: 'fish', L: 24, H: 12, shape: 'torp', tail: 'fan', dorsal: 'low', anal: 'short', c: '#5e5a56,#8e867c,#4e4a44,#ff8a2a,#c8401a', pat: ['dots'], eye: 2 });
  F('kapas', 'Ikan Kapas', 'common', 'langit', [0.05, 0.3], 15, 2, 'Bulat, empuk, seperti segumpal awan.', { b: 'fish', L: 20, H: 18, shape: 'round', tail: 'fan', tw: 0.45, dorsal: 'hump', dm: 0.5, anal: 'short', c: '#f8fbff,#ffffff,#dce8f4,#a8c8e8', eye: 2 }, { mv: 'float' });
  F('debu', 'Ikan Debu', 'common', 'hampa', [0.1, 0.5], 16, 2, 'Nyaris tak terlihat dalam gelap.', { b: 'fish', L: 22, H: 12, shape: 'fusi', tail: 'fork', dorsal: 'low', anal: 'short', c: '#4a4458,#7a7088,#5a5470,#b8a8d8', pat: ['freckle'], eye: 2 });
  F('gelap', 'Ikan Gelap', 'common', 'dalam', [0.1, 0.8], 15, 2, 'Titik cahaya kecil berbaris di sisinya.', { b: 'fish', L: 24, H: 14, shape: 'fusi', tail: 'fork', dorsal: 'low', anal: 'short', c: '#1e2c48,#34486c,#263c5e,#4ad0e0', pat: ['dotline'], eye: 2 }, { night: 1 });

  /* ===== UNCOMMON ===== */
  F('nila_merah', 'Nila Merah', 'uncommon', 'danau sungai', [0.4, 2.0], 36, 3, 'Merah jambu menyala, daging manis.', { b: 'fish', L: 30, H: 18, shape: 'fusi', tail: 'round', dorsal: 'long', anal: 'short', pelvic: 1, c: '#e8503a,#f8a890,#f06a50,#ffd0c0,#a82a20', pat: ['freckle'], eye: 2 });
  F('gurame', 'Gurame', 'uncommon', 'danau', [0.8, 4], 48, 3, 'Tenang, besar, dan bangga akan bibirnya.', { b: 'fish', L: 32, H: 22, shape: 'tall', tail: 'round', tw: 0.5, dorsal: 'long', dm: 0.5, anal: 'long', pelvic: 1, c: '#8a7a58,#e0d0a0,#a8905a,#5a4a30', pat: ['scales'], eye: 3 });
  F('patin', 'Patin Perak', 'uncommon', 'sungai', [0.8, 5], 52, 3, 'Perak berkilau dengan sirip punggung menjulang.', { b: 'fish', L: 34, H: 14, shape: 'torp', tail: 'fork', dorsal: 'fin', dm: 0.7, anal: 'long', rp: 5, ex: ['whisker'], c: '#8a9aa8,#e8eef2,#7a8a98,#4a5a68', eye: 2 });
  F('gabus', 'Ikan Gabus', 'uncommon', 'sungai', [0.5, 3], 55, 4, 'Pemangsa air tawar yang galak.', { b: 'fish', L: 36, H: 13, shape: 'torp', tail: 'round', dorsal: 'long', dm: 0.4, anal: 'long', c: '#4a5a3a,#c8c8a0,#5a6a44,#a8b078,#2a3a22', pat: ['blotch2'], eye: 2 }, { mv: 'dart' });
  F('bandeng', 'Bandeng', 'uncommon', 'teluk', [0.5, 3], 44, 3, 'Mata besar, ekor bercabang lebar.', { b: 'fish', L: 34, H: 14, shape: 'torp', tail: 'lunate', tw: 0.85, dorsal: 'low', anal: 'short', c: '#b8c8d4,#f4f8fb,#8aa0b0,#4a6074', eye: 3 });
  F('kakap', 'Kakap Merah', 'uncommon', 'teluk karang', [0.8, 5], 62, 3, 'Merah delima dengan mata berbinar.', { b: 'fish', L: 32, H: 18, shape: 'fusi', tail: 'fork', dorsal: 'long', anal: 'short', c: '#e04a48,#f8b8a0,#d03a3a,#fff0e0,#8a1a1a', eye: 3 });
  F('badut', 'Ikan Badut', 'uncommon', 'karang', [0.05, 0.3], 58, 3, 'Tiga pita putih dan selalu terlihat gembira.', { b: 'fish', L: 22, H: 14, shape: 'round', tail: 'round', tw: 0.45, dorsal: 'long', anal: 'short', c: '#f26a1a,#ff9a4a,#f26a1a,#fff6e6,#1a1a22', pat: ['bands'], fe: 2, eye: 2 });
  F('ubur', 'Ubur-ubur', 'uncommon', 'karang dalam', [0.1, 1.5], 50, 3, 'Berdenyut pelan. Jangan sentuh tentakelnya.', { b: 'jelly', R: 9, tent: 6, tlen: 20, c: '#e8a0d8,#f8d0f0,#f0b8e8,#fff0fc', pat: 'rings', glowDots: 1, fin2: '#f6c8f0' }, { mv: 'float' });
  F('kepiting', 'Kepiting Karang', 'uncommon', 'teluk karang', [0.2, 1.2], 56, 3, 'Capitnya lebih besar dari nyalinya.', { b: 'crab', L: 28, H: 22, c: '#d8704a,#f0a070,#c05a3a,#ffe0c0' }, { mv: 'dart' });
  F('udang', 'Udang Windu', 'uncommon', 'teluk karang', [0.1, 0.6], 60, 3, 'Berlompatan cepat ke belakang.', { b: 'shrimp', L: 28, T: 5, c: '#f0a080,#ffd0b8,#e88a68,#c84a2a' }, { mv: 'dart' });
  F('cumi', 'Cumi-cumi', 'uncommon', 'dalam teluk', [0.3, 2.0], 66, 3, 'Menyemprotkan tinta jika terkejut.', { b: 'octo', squid: 1, R: 6, L: 42, c: '#d8a0b0,#f8d8e0,#c06a84,#ffd8e0,#802a44', pat: 'spots' }, { night: 1 });
  F('kaca', 'Ikan Kaca', 'uncommon', 'beku danau', [0.05, 0.3], 52, 3, 'Tulang punggungnya terlihat dari luar.', { b: 'fish', L: 22, H: 11, shape: 'torp', tail: 'fork', dorsal: 'low', anal: 'short', c: '#cfe8f0,#f0fbff,#b8dce8,#ffffff,#7ab8d0', pat: ['hstripe', 0.45, 0.53], eye: 2 });
  F('bara', 'Ikan Bara', 'uncommon', 'magma', [0.3, 1.8], 64, 3, 'Sirip ekornya berkobar seperti api unggun.', { b: 'fish', L: 24, H: 13, shape: 'fusi', tail: 'fan', tw: 0.6, dorsal: 'low', anal: 'short', c: '#3a2a26,#7a3a22,#e8641e,#ffb040,#2a1a18', pat: ['spots', 0.1], eye: 2 });
  F('angin', 'Ikan Angin', 'uncommon', 'langit', [0.1, 0.8], 62, 3, 'Ringan dan cepat, melesat di antara awan.', { b: 'fish', L: 28, H: 11, shape: 'torp', tail: 'lunate', tw: 0.7, dorsal: 'low', anal: 'short', c: '#a8d0f0,#f4faff,#d8ecfb,#ffffff,#6a9ad0', pat: ['hstripe', 0.4, 0.5], eye: 2 }, { mv: 'dart' });
  F('bayangan', 'Ikan Bayangan', 'uncommon', 'hampa dalam', [0.2, 1.2], 66, 3, 'Muncul dan hilang tanpa suara.', { b: 'fish', L: 26, H: 13, shape: 'fusi', tail: 'fork', dorsal: 'low', anal: 'short', c: '#3a2a58,#5a4880,#4a3870,#a898e0,#1a1030', pat: ['dotline'], ec: '#d8c0ff', eye: 2 }, { night: 1 });

  /* ===== RARE ===== */
  F('koi', 'Koi Kohaku', 'rare', 'danau sungai', [1, 6], 190, 4, 'Merah-putih bak lukisan tinta.', { b: 'fish', L: 40, H: 20, shape: 'fusi', tail: 'fan', tw: 0.6, dorsal: 'low', anal: 'short', c: '#f6f0e8,#ffffff,#f8f4ee,#e0402a,#1a1a1e', pat: ['blotch'], eye: 3 });
  F('piranha', 'Piranha Hijau', 'rare', 'sungai', [0.4, 1.8], 170, 5, 'Gigi segitiga, selera tinggi.', { b: 'fish', L: 30, H: 20, shape: 'tall', tail: 'fan', tw: 0.5, dorsal: 'low', anal: 'short', ex: ['teeth'], c: '#6a8a98,#e8a060,#d84a2a,#f0c040,#14202a', pat: ['spots', 0.1], ec: '#f0b040', eye: 3 }, { mv: 'dart' });
  F('kerapu', 'Kerapu Macan', 'rare', 'teluk karang', [2, 12], 210, 4, 'Bintik-bintik, mulut lebar, sabar menunggu.', { b: 'fish', L: 38, H: 20, shape: 'blunt', tail: 'round', dorsal: 'long', dm: 0.6, anal: 'short', c: '#a8683a,#e8c8a0,#9a5a30,#f0e0c0,#5a2a14', pat: ['spots', 0.14], eye: 3 });
  F('buntal', 'Ikan Buntal', 'rare', 'karang teluk', [0.2, 1.4], 200, 5, 'Mengembung bila terancam. Jangan dimakan.', { b: 'fish', L: 24, H: 22, shape: 'round', tail: 'fan', tw: 0.3, tl: 5, dorsal: 'hump', dm: 0.5, anal: 'short', ex: ['spines'], c: '#e8b040,#f8e8b0,#f4c860,#a85a18,#6a3410', pat: ['spots', 0.12], eye: 3 }, { mv: 'float' });
  F('kuda_laut', 'Kuda Laut', 'rare', 'karang teluk', [0.01, 0.08], 230, 5, 'Sang ayah yang mengandung anaknya.', { b: 'horse', S: 1, c: '#e8b830,#f8e090,#d8a020,#9a5a10', pat: 'rings' }, { mv: 'float' });
  F('dori', 'Dori Biru', 'rare', 'karang', [0.1, 0.8], 220, 4, 'Biru sapphire dengan ekor kuning cerah.', { b: 'fish', L: 26, H: 20, shape: 'tall', tail: 'lunate', tw: 0.6, dorsal: 'long', dm: 0.55, anal: 'long', c: '#2a6ae0,#3a8ae8,#f2d84a,#f2d84a,#10163a', pat: ['gradx', 0.4], eye: 2 });
  F('gurita', 'Gurita Ungu', 'rare', 'karang dalam', [0.8, 6], 240, 5, 'Cerdas, pandai bersembunyi, delapan lengan.', { b: 'octo', R: 9, arms: 6, c: '#9a58c8,#d0a0f0,#7a40a8,#f0d8ff,#4a2070', pat: 'spots' }, { mv: 'float' });
  F('viper', 'Ikan Viper', 'rare', 'dalam hampa', [0.6, 3], 260, 5, 'Taring panjang dan mata kuning menyala.', { b: 'fish', L: 34, H: 12, shape: 'long', tail: 'fork', dorsal: 'low', dm: 0.6, anal: 'short', ex: ['teeth'], c: '#1a2a3a,#3a5a6a,#243a4a,#4ad0c8,#0a1218', pat: ['dotline'], ec: '#ffe060', eye: 3 }, { night: 1, mv: 'dart' });
  F('aurora', 'Ikan Aurora', 'rare', 'beku', [0.3, 2], 250, 4, 'Sisiknya memantulkan cahaya kutub.', { b: 'fish', L: 30, H: 14, shape: 'fusi', tail: 'ribbon', tl: 12, tw: 0.9, dorsal: 'long', anal: 'short', c: '#6ad8c8,#d0f8f0,#a878e8,#8af0d8,#c890f0', pat: ['gradx', 0.5], eye: 3 });
  F('ikan_magma', 'Ikan Magma', 'rare', 'magma', [0.8, 4], 270, 5, 'Retakan menyala di tubuh basaltnya.', { b: 'fish', L: 30, H: 16, shape: 'fusi', tail: 'fan', tw: 0.6, dorsal: 'low', anal: 'short', c: '#2a1a18,#5a2a1c,#e0501a,#ff9a30,#ffd060', pat: ['tiger'], eye: 2 });
  F('pelangi', 'Ikan Pelangi', 'rare', 'langit', [0.2, 1.2], 260, 4, 'Garis warna-warni setelah hujan.', { b: 'fish', L: 28, H: 15, shape: 'fusi', tail: 'fork', dorsal: 'low', anal: 'short', c: '#f04a6a,#fbd0d8,#f8c040,#f8c040,#40b8f0', pat: ['bandsv'], eye: 3 });
  F('hantu', 'Ikan Hantu', 'rare', 'hampa', [0.2, 1.4], 280, 5, 'Pucat dan berbisik. Ia sudah lama di sini.', { b: 'fish', L: 30, H: 14, shape: 'fusi', tail: 'ribbon', tl: 11, tw: 0.9, dorsal: 'low', anal: 'short', c: '#c8d4e8,#eef2fa,#dfe8f6,#8a9ac8,#5a6a98', ep: '#2a2a50', ec: '#ffffff', eye: 3 }, { night: 1 });
  F('barakuda', 'Barakuda', 'rare', 'teluk karang', [1, 6], 200, 5, 'Torpedo bergigi dari perairan hangat.', { b: 'fish', L: 44, H: 12, shape: 'torp', tail: 'fork', dorsal: 'low', dorsal2: 1, anal: 'short', ex: ['teeth'], c: '#7a8a98,#e8eef2,#6a7a88,#2a3a48,#1a2430', pat: ['dots'], eye: 3 }, { mv: 'dart' });

  /* ===== EPIC ===== */
  F('arwana', 'Arwana Super Red', 'epic', 'sungai danau', [2, 8], 720, 6, 'Naga air tawar. Sisik merah emasnya memukau.', { b: 'fish', L: 44, H: 16, shape: 'long', tail: 'fan', tw: 0.5, dorsal: 'long', dm: 0.7, anal: 'long', rp: 5, ex: ['whisker'], c: '#d8803a,#f6d890,#c8602a,#a84818,#4a2a18', pat: ['scales'], eye: 3 });
  F('arapaima', 'Arapaima Merah', 'epic', 'sungai', [20, 120], 900, 7, 'Raksasa Amazon. Ekornya merah darah.', { b: 'fish', L: 54, H: 17, shape: 'long', tail: 'round', tw: 0.55, dorsal: 'low', anal: 'short', c: '#5a6a58,#a8b090,#b8402e,#c85a3a,#2a3a2a', pat: ['scales'], eye: 3 });
  F('hiu_karang', 'Hiu Karang', 'epic', 'teluk karang', [30, 140], 850, 7, 'Penjaga terumbu. Tenang tapi tidak jinak.', { b: 'fish', L: 46, H: 20, shape: 'shark', tail: 'lunate', tw: 0.9, tl: 15, dorsal: 'shark', anal: 'short', ex: ['teeth'], c: '#6f8aa8,#e6eef4,#5a7490', pl: 0.5, eye: 2 }, { mv: 'dart' });
  F('singa', 'Ikan Singa', 'epic', 'karang', [0.4, 1.8], 760, 6, 'Rumbai sirip berduri berbisa.', { b: 'fish', L: 30, H: 20, shape: 'tall', tail: 'fan', tw: 0.55, dorsal: 'spiky', dm: 1.3, anal: 'short', pl: 0.9, c: '#c8402a,#f0d8c0,#e8a050,#fff0e0,#4a1a14', pat: ['stripes', 5, 1], eye: 3 });
  F('penyu', 'Penyu Hijau', 'epic', 'karang teluk', [40, 160], 800, 6, 'Berenang ribuan kilometer, selalu pulang.', { b: 'turtle', L: 44, H: 28, c: '#5a8a48,#9ab868,#7aa860,#2a4a28,#c8e8a0' }, { mv: 'float' });
  F('lentera', 'Ikan Lentera', 'epic', 'dalam hampa', [3, 20], 980, 7, 'Menggoda mangsa dengan lampu di kepalanya.', { b: 'fish', L: 36, H: 24, shape: 'round', tail: 'fan', tw: 0.4, dorsal: 'hump', anal: 'short', ex: ['lure', 'teeth'], rp: 10, c: '#3a2a58,#5a3e78,#4a3470,#c8b8f0', pat: ['freckle'], eye: 3 }, { night: 1, mv: 'float' });
  F('layar', 'Ikan Layar', 'epic', 'dalam teluk', [30, 90], 1100, 7, 'Perenang tercepat. Layarnya biru dan lebar.', { b: 'fish', L: 56, H: 18, shape: 'torp', tail: 'lunate', tw: 0.85, tl: 14, dorsal: 'sail', dm: 0.9, anal: 'short', ex: ['horn'], hl: 10, rp: 10, c: '#2a5a9a,#dde8f0,#3a78c0,#8ac8f0,#14284a', pat: ['spots', 0.06], eye: 3 }, { mv: 'dart' });
  F('kristal_es', 'Ikan Kristal Es', 'epic', 'beku', [1, 5], 880, 6, 'Seperti patung kaca yang berenang.', { b: 'fish', L: 32, H: 18, shape: 'fusi', tail: 'fork', tw: 0.6, dorsal: 'sail', dm: 0.5, anal: 'short', c: '#a8e0f8,#f0fcff,#d0f4ff,#ffffff,#6ab0e0', pat: ['cross'], eye: 3 });
  F('belut_api', 'Belut Api', 'epic', 'magma', [3, 15], 960, 7, 'Meliuk panas di antara lava.', { b: 'serpent', L: 58, T: 7, waves: 1.6, amp: 7, c: '#e8481a,#ffb040,#ff8a28,#ffe070,#4a1008', pat: ['bands', 14], eye: 2 }, { mv: 'dart' });
  F('pari_petir', 'Pari Petir', 'epic', 'langit', [8, 40], 920, 6, 'Berkelip kuning ketika langit bergemuruh.', { b: 'ray', L: 32, H: 26, tail: 18, c: '#f0d848,#fff4a0,#e8c030,#6a4a10', pat: 'spots' });
  F('ubur_hampa', 'Ubur Hampa', 'epic', 'hampa', [2, 12], 1000, 6, 'Kubah berisi bintang yang berkelip pelan.', { b: 'jelly', R: 14, tent: 7, tlen: 30, c: '#5a3aa8,#8a68d0,#7048c0,#c8a8ff,#e0d0ff', pat: 'dots', glowDots: 1, glow: '#e0d0ff', fin2: '#8a68d0' }, { night: 1, mv: 'float' });

  /* ===== LEGENDARY ===== */
  F('koi_naga', 'Koi Naga Emas', 'legendary', 'danau sungai', [8, 40], 3600, 8, 'Konon, koi yang berhasil memanjat air terjun.', { b: 'fish', L: 48, H: 22, shape: 'fusi', tail: 'ribbon', tl: 18, tw: 1.0, dorsal: 'long', anal: 'short', rp: 6, ex: ['whisker'], c: '#f0b030,#fff0a0,#f8d060,#fff6d0,#c8401a', pat: ['scales'], eye: 3 });
  F('manta', 'Pari Manta Raksasa', 'legendary', 'karang teluk', [200, 1200], 4400, 8, 'Terbang dalam diam di bawah cahaya.', { b: 'ray', L: 64, H: 44, tail: 30, c: '#2a3a58,#e8eef4,#2a3a58,#f4f8ff', pat: 'manta' }, { mv: 'float' });
  F('orca', 'Orca', 'legendary', 'dalam beku', [1500, 5000], 5200, 8, 'Paus pembunuh yang cerdik dan setia pada kawanan.', { b: 'fish', L: 62, H: 28, shape: 'whale', tail: 'fluke', tl: 20, tw: 0.9, dorsal: 'shark', dm: 0.75, anal: 'none', pl: 0.55, c: '#14161e,#f6f6f6,#1a1d28,#f6f6f6,#ffffff', pat: ['orca'], eye: 2 });
  F('narwhal', 'Narwhal Es', 'legendary', 'beku', [800, 1600], 4800, 8, 'Unicorn laut dengan gading spiral.', { b: 'fish', L: 58, H: 22, shape: 'whale', tail: 'fluke', tl: 18, tw: 0.8, dorsal: 'none', anal: 'none', ex: ['horn'], hl: 20, rp: 20, pl: 0.5, c: '#8a98a8,#e8eef2,#6a7888,#4a5868', pat: ['freckle'], eye: 2 });
  F('naga_magma', 'Naga Magma', 'legendary', 'magma', [200, 600], 5600, 9, 'Sisiknya mendidih; napasnya mencairkan batu.', { b: 'serpent', dragon: 1, L: 72, T: 12, waves: 1.3, amp: 9, c: '#2a1a18,#e8501a,#5a2a1c,#ffb040,#ffe070', horn: '#ffd080', pat: ['rings', 16], eye: 3 }, { mv: 'dart' });
  F('bintang_jatuh', 'Ikan Bintang Jatuh', 'legendary', 'langit', [3, 14], 4200, 8, 'Meninggalkan jejak cahaya di langit malam.', { b: 'fish', L: 40, H: 16, shape: 'fusi', tail: 'ribbon', tl: 16, tw: 1.0, dorsal: 'long', anal: 'short', c: '#2a3a8a,#8aa0f0,#ffe890,#ffffff,#ffd040', pat: ['stars'], fe: 2, eye: 3 }, { night: 1, mv: 'dart' });
  F('cumi_raksasa', 'Cumi Raksasa', 'legendary', 'dalam', [150, 600], 5000, 9, 'Legenda para pelaut. Mata sebesar piring.', { b: 'octo', squid: 1, R: 10, L: 70, c: '#b83a5a,#f0a0b0,#8a2a4a,#ffd0d8,#4a1028', pat: 'spots' }, { night: 1 });
  F('raja_bayangan', 'Raja Bayangan', 'legendary', 'hampa', [100, 400], 6200, 9, 'Bermahkota kegelapan, memerintah rongga hampa.', { b: 'fish', L: 52, H: 24, shape: 'shark', tail: 'lunate', tl: 16, tw: 0.9, dorsal: 'sail', dm: 0.6, anal: 'short', ex: ['teeth', 'crown'], c: '#120a24,#2a1a4a,#1e1238,#b070ff,#6a30c0', ec: '#ffd0ff', eye: 3 }, { night: 1 });

  /* ===== DIVINE ===== */
  F('paus_biru', 'Paus Biru Agung', 'divine', 'dalam karang teluk', [40000, 140000], 22000, 9, 'Makhluk terbesar yang pernah ada. Lagunya terdengar ribuan kilometer.', { b: 'fish', L: 86, H: 36, shape: 'whale', tail: 'fluke', tl: 26, tw: 0.9, dorsal: 'hump', dm: 0.35, anal: 'none', ex: ['halo'], pl: 0.5, c: '#3a6aa8,#dce8f4,#2c5088,#7ab0e8', pat: ['pleats'], eye: 2 });
  F('phoenix', 'Ikan Phoenix', 'divine', 'magma langit hampa', [20, 80], 20000, 9, 'Mati dalam api, lahir kembali dalam air.', { b: 'fish', L: 40, H: 18, shape: 'fusi', tail: 'ribbon', tl: 24, tw: 1.3, dorsal: 'long', anal: 'short', ex: ['wings'], wh: 1.1, c: { body: '#f05a1a', belly: '#ffd070', fin: '#ff8a20', a1: '#ffe890', a2: '#c0201a', wing: '#ffa030' }, pat: ['scales'], eye: 3 });
  F('seraphim', 'Seraphim Awan', 'divine', 'langit', [10, 40], 24000, 9, 'Penjaga langit. Sayapnya terbuat dari fajar.', { b: 'fish', L: 36, H: 24, shape: 'round', tail: 'lunate', tw: 0.7, dorsal: 'sail', dm: 0.5, anal: 'long', ex: ['wings', 'halo'], c: { body: '#f4efe0', belly: '#fffaee', fin: '#e8f0f8', a1: '#ffe58a', a2: '#9ad0f0', wing: '#fffdf4' }, pat: ['stripes', 3, 1], eye: 3, rp: 3 });
  F('poseidon', 'Raja Laut Poseidon', 'divine', 'dalam karang beku teluk', [300, 900], 26000, 9, 'Konon membawa trisula dari karang emas.', { b: 'fish', L: 62, H: 24, shape: 'torp', tail: 'lunate', tl: 16, tw: 0.9, dorsal: 'sail', dm: 0.8, anal: 'short', ex: ['horn', 'crown'], hl: 14, rp: 14, c: '#1a8ab0,#e0f4f8,#f0c040,#fff0a0,#0a4a6a', pat: ['bandsv'], eye: 3 });
  F('naga_surga', 'Naga Surgawi', 'divine', 'danau sungai langit', [400, 1200], 23000, 9, 'Berkah hujan bagi desa yang tenang.', { b: 'serpent', dragon: 1, halo: 1, L: 78, T: 12, waves: 1.3, amp: 9, c: '#2aa880,#f4e8b0,#e8c050,#fff0b0,#0a4a3a', horn: '#ffe9a6', pat: ['rings', 16], eye: 3 });

  /* ===== SECRET ===== */
  F('leviathan', 'Leviathan Hampa', 'secret', 'hampa dalam', [20000, 90000], 120000, 10, 'Ular laut purba. Bayangannya menelan lampu.', { b: 'serpent', dragon: 1, L: 92, T: 16, waves: 1.15, amp: 11, c: '#1a1030,#4a3a7a,#2a1a50,#a070ff,#ff50d0', horn: '#d8c0ff', pat: ['bin'], eye: 3, ec: '#ffd0f0', ep: '#ff3090' }, { night: 1 });
  F('megalodon', 'Megalodon Fosil', 'secret', 'dalam beku', [30000, 80000], 130000, 10, 'Hiu raksasa dari zaman es. Seharusnya sudah punah.', { b: 'fish', L: 86, H: 36, shape: 'shark', tail: 'lunate', tl: 24, tw: 1.0, dorsal: 'shark', dm: 0.8, anal: 'short', ex: ['teeth'], pl: 0.5, c: '#8a8a7a,#d8d4c0,#6a6a5c,#4a4a40,#2a2a20', pat: ['freckle'], ec: '#ffcc40', eye: 3 }, { night: 1 });
  F('glitch404', 'Ikan 404', 'secret', '*', [1, 404], 150000, 10, 'Ikan tidak ditemukan. Atau mungkin terlalu banyak.', { b: 'fish', L: 38, H: 20, shape: 'fusi', tail: 'fork', tw: 0.7, dorsal: 'low', anal: 'short', c: '#1a1a22,#3a3a4a,#2a2a38,#00ffd0,#ff30c0', pat: ['checker'], eye: 3, fx: 'glitch' });
  F('cermin', 'Ikan Cermin', 'secret', 'danau langit hampa', [2, 20], 140000, 10, 'Memantulkan wajah pemancingnya. Atau wajah seseorang lain.', { b: 'fish', L: 36, H: 24, shape: 'round', tail: 'lunate', tw: 0.7, dorsal: 'long', dm: 0.5, anal: 'long', c: '#cad8e6,#ffffff,#b8c8d8,#ffffff,#8aa0b8', pat: ['lines'], ec: '#ffffff', eye: 3, fx: 'crystal' });
  F('naga_endra', 'Naga Endra', 'secret', 'hampa langit', [10000, 40000], 160000, 10, 'Naga ungu dari dimensi lain. Bersinar lembut.', { b: 'serpent', dragon: 1, L: 84, T: 13, waves: 1.3, amp: 10, c: '#6a2ab8,#c890ff,#8a40d8,#ff70e0,#2a0a50', horn: '#ffe0ff', pat: ['bands', 14], eye: 3, ec: '#ffe0ff' }, { night: 1 });

  /* ===== ETERNAL ===== */
  F('ouroboros', 'Ouroboros Abadi', 'eternal', 'hampa langit magma beku', [50000, 200000], 700000, 10, 'Ular yang menggigit ekornya sendiri. Awal sekaligus akhir.', { b: 'ouro', R: 26, T: 9, c: '#2ab8a0,#f4e8a8,#e8c050,#fff0b0,#0a3a3a' });
  F('chrono', 'Ikan Waktu', 'eternal', 'hampa langit karang dalam', [5, 50], 800000, 10, 'Jarum di tubuhnya berputar mundur.', { b: 'fish', L: 34, H: 32, shape: 'round', tail: 'fan', tw: 0.5, dorsal: 'spiky', dm: 0.35, anal: 'short', ex: ['clock'], c: '#c8a850,#f4e8b8,#a88838,#fff4d0,#4a3a1a', eye: 3 });
  F('kosmos', 'Paus Galaksi', 'eternal', 'langit hampa dalam beku', [100000, 500000], 900000, 10, 'Di dalam tubuhnya ada gugusan bintang.', { b: 'fish', L: 92, H: 40, shape: 'whale', tail: 'fluke', tl: 28, tw: 0.9, dorsal: 'hump', dm: 0.3, anal: 'none', ex: ['halo'], pl: 0.5, c: '#0a0830,#3a2a98,#1a1260,#ffe890,#ff80e0', pat: ['stars'], eye: 2 });
  F('koi_abadi', 'Koi Keabadian', 'eternal', 'danau sungai langit teluk karang', [10, 60], 750000, 10, 'Sisik es dan cahaya. Tidak pernah menua.', { b: 'fish', L: 54, H: 24, shape: 'fusi', tail: 'ribbon', tl: 22, tw: 1.1, dorsal: 'long', anal: 'short', ex: ['wings', 'halo'], wh: 0.8, c: { body: '#e8fbff', belly: '#ffffff', fin: '#9af0e8', a1: '#40d0e0', a2: '#ffe890', wing: '#c8f8f4' }, pat: ['blotch'], eye: 3 });

  /* ===== ADMIN ===== */
  F('admin_koi', 'ADMIN Koi: Sang Pengelola', 'admin', '*', [100, 100], 50000000, 10, 'Ikan yang tidak seharusnya ada. Ia mengawasi servermu.', { b: 'fish', L: 60, H: 28, shape: 'fusi', tail: 'ribbon', tl: 26, tw: 1.2, dorsal: 'long', anal: 'short', ex: ['wings', 'crown', 'halo', 'whisker'], wh: 1.0, rp: 6, c: { body: '#f4b830', belly: '#fff2c0', fin: '#e8304a', a1: '#fff8d8', a2: '#ff5a7a', wing: '#ffe8a0' }, pat: ['scales'], eye: 3 }, { admin: 1 });
  F('admin_naga', 'ADMIN Naga: Root', 'admin', '*', [1000, 1000], 60000000, 10, 'Akses penuh. Satu sisiknya setara satu kerajaan.', { b: 'serpent', dragon: 1, halo: 1, crown: 1, L: 100, T: 15, waves: 1.2, amp: 12, c: '#14090a,#7a1018,#c82030,#ffd040,#ff6a30', horn: '#ffd040', pat: ['bin'], eye: 3, ec: '#fff0b0', ep: '#ff2030' }, { admin: 1 });
  F('admin_paus', 'ADMIN Paus: Kernel', 'admin', '*', [250000, 250000], 80000000, 10, 'Jantung sistem. Setiap denyutnya adalah satu tick.', { b: 'fish', L: 104, H: 46, shape: 'whale', tail: 'fluke', tl: 30, tw: 1.0, dorsal: 'hump', dm: 0.3, anal: 'none', ex: ['crown', 'halo'], pl: 0.5, c: { body: '#101a30', belly: '#2a4a8a', fin: '#ffd040', a1: '#ffd040', a2: '#40e0ff' }, pat: ['circuit'], eye: 3, ec: '#ffe890' }, { admin: 1 });

  /* ===== GREATEST ===== */
  F('iwak_pecel', 'IWAK PECEL', 'greatest', '*', [0.3, 0.3], 500000000, 10, 'Lele goreng yang berenang sendiri, lengkap dengan sambal dan lalapan, di atas piring seng bermandikan cahaya. Konon siapa pun yang menangkapnya tak akan lapar seumur hidup.', { b: 'pecel', W: 92, H: 92 }, { mv: 'dart' });

  F('mieayam', 'MIE AYAM', 'greatest', '*', [0.45, 0.45], 800000000, 10, 'Semangkuk mie ayam legendaris dengan ikan emas berjengger jago yang melompat dari kuahnya. Mie keriting, ayam kecap, pangsit renyah, bakso, dan sawi, semuanya masih mengepul. Konon yang menangkapnya tak akan pernah kelaparan lagi, dan selalu kebagian kuah tambahan.', { b: 'mieayam', W: 128, H: 128 }, { mv: 'float' });

  // Ikan tambahan (js/fish2.js) boleh memanggil PA.D.F(...) lalu PA.D.finalize().
  D.F = F;
  D.finalize = function () {
    D.FI = {}; D.FISH.forEach((f) => { D.FI[f.id] = f; f.np = D.needP(f.ri); });
    D.byRarity = {};
    D.RAR.forEach((r) => (D.byRarity[r.id] = D.FISH.filter((f) => f.rar === r.id)));
    D.speciesCount = D.FISH.length;
  };
  D.finalize();

  /* ---------- QUEST HARIAN ---------- */
  D.QUESTS = [
    { id: 'catch', t: (n) => `Tangkap ${n} ikan`, ev: 'catch', n: [10, 20, 35], r: (n) => ({ coin: n * 40, xp: n * 12 }) },
    { id: 'uncommon', t: (n) => `Tangkap ${n} ikan Uncommon atau lebih tinggi`, ev: 'catchU', n: [5, 10, 16], r: (n) => ({ coin: n * 120, xp: n * 30 }) },
    { id: 'rare', t: (n) => `Tangkap ${n} ikan Rare atau lebih tinggi`, ev: 'catchR', n: [1, 3, 5], r: (n) => ({ coin: n * 600, xp: n * 80 }) },
    { id: 'earn', t: (n) => `Hasilkan ${PA.fmt(n)} koin dari penjualan`, ev: 'earn', n: [500, 2000, 8000], r: (n) => ({ coin: Math.round(n * 0.25), xp: Math.round(n * 0.05) }) },
    { id: 'mut', t: (n) => `Tangkap ${n} ikan bermutasi`, ev: 'mut', n: [1, 2, 3], r: (n) => ({ coin: n * 900, xp: n * 120 }) },
    { id: 'trash', t: (n) => `Bersihkan ${n} sampah dari perairan`, ev: 'trash', n: [3, 5, 8], r: (n) => ({ coin: n * 60, xp: n * 10 }) },
    { id: 'perfect', t: (n) => `Lempar ${n}x dengan Perfect Cast`, ev: 'perfect', n: [3, 6, 10], r: (n) => ({ coin: n * 80, xp: n * 20 }) },
  ];

  /* ---------- PENCAPAIAN ---------- */
  D.ACH = [
    { id: 'first', n: 'Tangkapan Pertama', d: 'Tangkap ikan pertamamu.', ck: (s) => s.stats.catches >= 1, r: { coin: 100 } },
    { id: 'c100', n: 'Pemancing Sejati', d: 'Tangkap 100 ikan.', ck: (s) => s.stats.catches >= 100, r: { coin: 2000, sp: 1 } },
    { id: 'c1000', n: 'Ribuan Ikan', d: 'Tangkap 1.000 ikan.', ck: (s) => s.stats.catches >= 1000, r: { coin: 40000, sp: 2 } },
    { id: 'idx20', n: 'Kolektor', d: 'Temukan 20 spesies.', ck: (s) => PA.discovered(s) >= 20, r: { coin: 5000, sp: 1 } },
    { id: 'idx50', n: 'Ahli Ikan', d: 'Temukan 50 spesies.', ck: (s) => PA.discovered(s) >= 50, r: { coin: 60000, sp: 2 } },
    { id: 'rare', n: 'Berkilau', d: 'Tangkap ikan Rare.', ck: (s) => (s.stats.byRar[3] || 0) >= 1, r: { coin: 800 } },
    { id: 'legend', n: 'Legenda', d: 'Tangkap ikan Legendary.', ck: (s) => (s.stats.byRar[5] || 0) >= 1, r: { coin: 15000, sp: 1 } },
    { id: 'divine', n: 'Berkah Langit', d: 'Tangkap ikan Divine.', ck: (s) => (s.stats.byRar[6] || 0) >= 1, r: { coin: 90000, sp: 2 } },
    { id: 'secret', n: 'Rahasia Terbuka', d: 'Tangkap ikan Secret.', ck: (s) => (s.stats.byRar[7] || 0) >= 1, r: { coin: 500000, sp: 3 } },
    { id: 'eternal', n: 'Melampaui Waktu', d: 'Tangkap ikan Eternal.', ck: (s) => (s.stats.byRar[8] || 0) >= 1, r: { coin: 2500000, sp: 5 } },
    { id: 'admin', n: 'Mata Admin', d: 'Tangkap ikan ADMIN. 1 banding 10 juta.', ck: (s) => (s.stats.byRar[9] || 0) >= 1, r: { coin: 100000000, sp: 10 } },
    { id: 'greatest', n: 'Santapan Tertinggi', d: 'Tangkap ikan GREATEST. 1 banding 100 juta. Semoga sambalnya cukup.', ck: (s) => (s.stats.byRar[10] || 0) >= 1, r: { coin: 2000000000, sp: 25 } },
    { id: 'greatest2', n: 'Dua Hidangan Legenda', d: 'Tangkap IWAK PECEL dan MIE AYAM, keduanya.', ck: (s) => !!(s.dex.iwak_pecel && s.dex.mieayam), r: { coin: 5000000000, sp: 40 } },
    { id: 'sambel', n: 'Pedas Banget', d: 'Tangkap ikan bermutasi Sambel.', ck: (s) => Object.keys(s.dex).some((k) => s.dex[k].muts && s.dex[k].muts.sambel), r: { coin: 50000, sp: 1 } },
    { id: 'mut', n: 'Ilmuwan Gila', d: 'Tangkap 10 ikan bermutasi.', ck: (s) => s.stats.muts >= 10, r: { coin: 8000, sp: 1 } },
    { id: 'trash', n: 'Pahlawan Lingkungan', d: 'Tangkap 50 sampah.', ck: (s) => (s.stats.byRar[0] || 0) >= 50, r: { coin: 3000 } },
    { id: 'cast1k', n: 'Seribu Lemparan', d: 'Lempar pancing 1.000 kali.', ck: (s) => s.stats.casts >= 1000, r: { coin: 30000, sp: 1 } },
    { id: 'rod10', n: 'Penguasa Hampa', d: 'Miliki Joran Penguasa Hampa.', ck: (s) => s.rods.includes('hampa'), r: { coin: 1000000 } },
    { id: 'gold', n: 'Si Kaya', d: 'Kumpulkan 1 juta koin sekaligus.', ck: (s) => s.coins >= 1000000, r: { sp: 2 } },
    { id: 'boat1', n: 'Pelaut Baru', d: 'Miliki kapal pertamamu.', ck: (s) => (s.boats || []).length >= 1, r: { coin: 2000 } },
    { id: 'isle3', n: 'Penjelajah Laut', d: 'Temukan 3 pulau rahasia di tengah laut.', ck: (s) => D.ISLES.filter((i) => s.found && s.found[i.id]).length >= 3, r: { coin: 40000, sp: 1 } },
    { id: 'isle9', n: 'Legenda Samudra', d: 'Temukan semua 9 pulau rahasia.', ck: (s) => D.ISLES.every((i) => s.found && s.found[i.id]), r: { coin: 2000000, sp: 3 } },
    { id: 'boat10', n: 'Kapten Langit', d: 'Miliki Kapal Naga Langit.', ck: (s) => (s.boats || []).includes('naga'), r: { coin: 5000000, sp: 2 } },
  ];

  /* helper: spesies ditemukan */
  PA.discovered = (s) => Object.keys(s.dex).filter((k) => PA.D.FI[k] && PA.D.FI[k].rar !== 'trash').length;
})();
