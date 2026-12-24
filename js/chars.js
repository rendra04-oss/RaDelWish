'use strict';
/* ============================================================
   RADELWISH MANIA — avatar cowok/cewek (atur di Lemari) & pet (14)
   Sprite chibi dibuat prosedural: gaya rambut, warna, baju, motif, aksesori.
   4 arah (kanan = cermin kiri) x 4 frame jalan.
   ============================================================ */
(function () {
  const { makeRamp, clamp } = PA;
  const D = PA.D;

  /* ---------- DATA KARAKTER ---------- */
  /* Hanya dua avatar dasar: Cowok & Cewek. Kulit, rambut, mata diatur di Lemari; baju & aksesori dari item kosmetik.
     Avatar anime lama sudah dihapus. Id lamanya dipetakan ke cowok/cewek (D.LEGACY) supaya save lama dan pemain
     yang belum update tetap tampil wajar. es = gaya mata (0 tajam, 1 imut). */
  D.CHARS = [
    { id: 'cowok', n: 'Cowok', type: 'dasar', custom: true, g: 'm', es: 0, d: 'Avatar cowok. Atur kulit, rambut, dan mata di Lemari, lalu padukan baju, celana, sepatu, dan aksesori sesukamu.', skin: '#f0cfb0', hair: '#2a2420', hair2: '#5a4a40', eye: '#4a3020', style: 'short', top: '#e8ecf4', top2: '#c8d0e0', bottom: '#3a4258', shoes: '#4a3a30', legs: 'long', accent: '#5a8ae8', acc: [] },
    { id: 'cewek', n: 'Cewek', type: 'dasar', custom: true, g: 'f', es: 1, d: 'Avatar cewek. Atur kulit, rambut, dan mata di Lemari, lalu padukan baju, rok atau celana, sepatu, dan aksesori sesukamu.', skin: '#ffe3d0', hair: '#5a3a2a', hair2: '#8a6448', eye: '#3a78d8', style: 'long', top: '#f8dcea', top2: '#ffffff', bottom: '#6a7ac0', shoes: '#8a5a4a', legs: 'skirt', accent: '#ff7aa8', acc: [], blush: true },
  ];
  D.LEGACY = {
    mimi: { g: 'cewek', skin: '#ffe3d0', hair: '#ff9ec8', eye: '#e0508c', style: 'twin', es: 1 },
    nami: { g: 'cewek', skin: '#ffe6d4', hair: '#7ac8f4', eye: '#3a78d8', style: 'bob', es: 1 },
    yuzu: { g: 'cewek', skin: '#ffe2cc', hair: '#ffb840', eye: '#d86a1a', style: 'long', es: 1 },
    luna: { g: 'cewek', skin: '#fde4d6', hair: '#b8a0f0', eye: '#7a4ad8', style: 'bob', es: 1 },
    momo: { g: 'cewek', skin: '#ffe4d2', hair: '#8ad8b8', eye: '#2a9a78', style: 'short', es: 1 },
    tobi: { g: 'cowok', skin: '#f2c8a0', hair: '#8a5a38', eye: '#4a3020', style: 'messy', es: 1 },
    ren: { g: 'cowok', skin: '#f0cfb0', hair: '#26242e', eye: '#e04048', style: 'spiky', es: 0 },
    kaito: { g: 'cowok', skin: '#f4d8be', hair: '#d8dce8', eye: '#4a8ae8', style: 'ponytail', es: 0 },
    akira: { g: 'cowok', skin: '#e8b890', hair: '#e8402a', eye: '#2a2a3a', style: 'spiky', es: 0 },
    rin: { g: 'cewek', skin: '#f6e0d2', hair: '#1c1428', eye: '#b04af0', style: 'long', es: 0 },
    shiro: { g: 'cowok', skin: '#fbe8dc', hair: '#f4f6fc', eye: '#e8283c', style: 'messy', es: 0 },
    hana: { g: 'cewek', skin: '#f2d2b6', hair: '#3ac878', eye: '#1a8a50', style: 'ponytail', es: 0 },
  };
  /* Indeks warna LAMA tidak boleh bergeser (dipakai save & pemain lain). Warna baru selalu ditambah di belakang. */
  D.LOOK = {
    skin: ['#ffe3d0', '#f6d2b0', '#e8b890', '#c8946a', '#9a6a46', '#6a4430', '#ffeee2', '#d4a070'],
    hair: ['#2a2420', '#5a3a2a', '#8a5a38', '#c89a58', '#f0d070', '#e8402a', '#ff9ec8', '#7ac8f4', '#8ad8b8', '#b8a0f0', '#f4f6fc', '#3ac878', '#1a1a2e', '#7a3a22', '#ffb840', '#d8a8f0', '#ffb88a', '#a8f0e8', '#ff6a8a', '#4a6ae8'],
    eye: ['#4a3020', '#3a78d8', '#2a9a78', '#b04af0', '#e04048', '#d8a020', '#e0508c', '#6ac8ff', '#303040', '#ff8a3a', '#9a9aa8', '#3a6a3a'],
    style: ['short', 'spiky', 'messy', 'ponytail', 'long', 'bob', 'twin', 'bun', 'twinbun', 'braid', 'curly', 'buzz'],
    styleN: ['Pendek', 'Runcing', 'Acak', 'Kuncir', 'Panjang', 'Bob', 'Kuncir Dua', 'Cepol', 'Cepol Dua', 'Kepang', 'Keriting', 'Cepak'],
    eyeN: ['Tajam', 'Imut'],
  };
  const b36 = (n) => n.toString(36);
  /* kode penampilan 4 karakter: kulit, gaya rambut, warna rambut, (warna mata + 12 bila mata imut) */
  PA.lookCode = (l) => { l = l || {}; return b36(l.skin | 0) + b36(l.style | 0) + b36(l.hair | 0) + b36((l.eye | 0) + (l.es | 0 ? 12 : 0)); };
  PA.lookParse = (c) => { c = String(c || ''); if (!/^[0-9a-z]{4}$/.test(c)) return null; const L = D.LOOK, v = (i, a) => { const n = parseInt(c[i], 36); return n < a.length ? n : 0; }, e = parseInt(c[3], 36), ei = e % 12; return { skin: v(0, L.skin), style: v(1, L.style), hair: v(2, L.hair), eye: ei < L.eye.length ? ei : 0, es: e >= 12 ? 1 : 0 }; };
  D.CI = {}; D.CHARS.forEach((c) => (D.CI[c.id] = c));
  Object.keys(D.LEGACY).forEach((k) => (D.CI[k] = D.CI[D.LEGACY[k].g]));
  /* id apa pun (termasuk id anime lama / tak dikenal) → 'cowok' atau 'cewek' */
  PA.charId = (id) => (D.CI[id] ? D.CI[id].id : 'cewek');
  const nearIdx = (arr, hex) => { const t = PA.hex2rgb(hex); let bi = 0, bd = 1e9; arr.forEach((c, i) => { const q = PA.hex2rgb(c), d = (q[0] - t[0]) ** 2 + (q[1] - t[1]) ** 2 + (q[2] - t[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
  /* penampilan avatar anime lama → pengaturan kulit/rambut/mata terdekat */
  PA.legacyLook = (id) => { const o = D.LEGACY[id]; if (!o) return null; const L = D.LOOK; return { skin: nearIdx(L.skin, o.skin), style: Math.max(0, L.style.indexOf(o.style)), hair: nearIdx(L.hair, o.hair), eye: nearIdx(L.eye, o.eye), es: o.es | 0 }; };
  /* penampilan bawaan cowok/cewek dalam indeks palet (titik awal kustomisasi di Lemari) */
  PA.baseLook = (id) => { const c = D.CI[id] || D.CI.cewek, L = D.LOOK; return { skin: nearIdx(L.skin, c.skin), style: Math.max(0, L.style.indexOf(c.style)), hair: nearIdx(L.hair, c.hair), eye: nearIdx(L.eye, c.eye), es: c.es | 0 }; };
  /* migrasi save: avatar anime → cowok/cewek bertampilan serupa + 4 item imut sebagai hadiah. true bila ada perubahan */
  PA.fixAvatar = function (s) {
    if (!s) return false;
    const lg = D.LEGACY[s.char];
    if (lg) {
      s.look = PA.legacyLook(s.char); s.char = lg.g; s.avMig = 1;
      if (!Array.isArray(s.cosOwn)) s.cosOwn = [];
      ['pita_besar', 'kaos_stroberi', 'rok_polkadot', 'sepatu_pita'].forEach((id) => { if (D.COI && D.COI[id] && !s.cosOwn.includes(id)) s.cosOwn.push(id); });
      return true;
    }
    if (s.char !== 'cowok' && s.char !== 'cewek') { s.char = 'cewek'; return true; }
    return false;
  };

  /* ---------- DATA PET ---------- */
  // perk: luck, speed, mut, val, trash, admin, xp, ctrl (bonus tambahan)
  D.PETS = [
    { id: 'oren', n: 'Oren', kind: 'cat', d: 'Kucing oren gendut. Selalu minta ikan.', col: '#f0a040', col2: '#ffe0a8', price: 0, lvl: 1, perk: { luck: 0.02 }, pd: 'Luck +2%' },
    { id: 'shiba', n: 'Shiba', kind: 'dog', d: 'Anjing Shiba setia dengan senyum lebar.', col: '#e8a860', col2: '#fff4e0', price: 1500, lvl: 3, perk: { val: 0.05 }, pd: 'Harga jual +5%' },
    { id: 'mochi', n: 'Mochi', kind: 'blob', d: 'Bulat, putih, empuk. Jangan ditekan.', col: '#fff4f8', col2: '#ffc0d8', price: 4000, lvl: 6, perk: { xp: 0.05 }, pd: 'XP +5%' },
    { id: 'kuning', n: 'Kuning', kind: 'duck', d: 'Anak bebek kuning yang berjalan goyang-goyang.', col: '#ffd83a', col2: '#ff9a2a', price: 8000, lvl: 8, perk: { speed: 0.06 }, pd: 'Gigitan lebih cepat 6%' },
    { id: 'kerok', n: 'Kerok', kind: 'frog', d: 'Katak hijau yang suka sampah. Aneh.', col: '#58c868', col2: '#d8f8b0', price: 14000, lvl: 12, perk: { trash: 0.12 }, pd: 'Sampah berkurang 12%' },
    { id: 'jeli', n: 'Jeli', kind: 'jelly', d: 'Ubur-ubur mungil yang melayang di sampingmu.', col: '#78d8f8', col2: '#d8f4ff', price: 26000, lvl: 15, perk: { ctrl: 0.05 }, pd: 'Zona tarik +5%' },
    { id: 'pentol', n: 'Pentol', kind: 'meatball', d: 'Bakso bulat bersaus. Entah kenapa ia hidup.', col: '#b8783a', col2: '#e8401a', price: 45000, lvl: 18, perk: { val: 0.08 }, pd: 'Harga jual +8%' },
    { id: 'hitam', n: 'Hitam', kind: 'cat', d: 'Kucing hitam bermata emas. Pembawa untung, katanya.', col: '#2a2a38', col2: '#ffe060', price: 70000, lvl: 22, perk: { luck: 0.05 }, pd: 'Luck +5%' },
    { id: 'lotl', n: 'Lotl', kind: 'axolotl', d: 'Axolotl merah muda dengan insang berbulu.', col: '#ffb0c8', col2: '#ff6a9a', price: 120000, lvl: 26, perk: { luck: 0.03, xp: 0.04 }, pd: 'Luck +3% · XP +4%' },
    { id: 'hoot', n: 'Hoot', kind: 'owl', d: 'Burung hantu bijak yang menghitung lemparanmu.', col: '#a8805a', col2: '#f0e0c0', price: 260000, lvl: 32, perk: { xp: 0.09 }, pd: 'XP +9%' },
    { id: 'kitsune', n: 'Kitsune', kind: 'fox2', d: 'Rubah ekor dua. Ekor ketiganya masih dalam proses.', col: '#f4f0f8', col2: '#e85a4a', price: 600000, lvl: 40, perk: { mut: 0.012 }, pd: 'Peluang mutasi +1,2%' },
    { id: 'hantu', n: 'Hantu', kind: 'ghost', d: 'Hantu kecil ramah. Takut dengan lampu kilat.', col: '#e4ecff', col2: '#8aa0e8', price: 1500000, lvl: 48, perk: { admin: 0.1, mut: 0.006 }, pd: 'ADMIN +10% · mutasi +0,6%' },
    { id: 'drako', n: 'Drako', kind: 'dragon', d: 'Naga bayi merah. Sesekali bersin api kecil.', col: '#e8503a', col2: '#ffd070', price: 5000000, lvl: 58, perk: { admin: 0.18, luck: 0.04 }, pd: 'ADMIN +18% · Luck +4%' },
    { id: 'pecel', n: 'Iwak Pecel Mini', kind: 'fishpet', d: 'Iwak pecel kecil yang melayang. Hadiah bagi yang pernah menangkap yang asli.', col: '#c8863a', col2: '#58b848', price: 0, lvl: 1, need: 'iwak_pecel', perk: { admin: 0.3, luck: 0.06, val: 0.1 }, pd: 'ADMIN +30% · Luck +6% · Harga +10%' },
    { id: 'naga_emas', n: 'Naga Emas', kind: 'dragon', d: 'Naga emas muda. Sisiknya berkilau seperti harta karun.', col: '#f0c030', col2: '#fff0a0', price: 20000000, lvl: 66, perk: { admin: 0.3, luck: 0.08, val: 0.1 }, pd: 'ADMIN +30% · Luck +8% · Harga +10%' },
    { id: 'rubah_biru', n: 'Kitsune Biru', kind: 'fox2', d: 'Rubah ekor sembilan penuh api biru. Mutasi suka padanya.', col: '#cfe8ff', col2: '#3a6ae8', price: 35000000, lvl: 72, perk: { mut: 0.03, luck: 0.1, xp: 0.1 }, pd: 'Mutasi +3% · Luck +10% · XP +10%' },
    { id: 'hantu_semesta', n: 'Hantu Semesta', kind: 'ghost', d: 'Hantu yang menelan bintang. Dunia terasa lebih beruntung.', col: '#6a4ae8', col2: '#ffd0ff', price: 60000000, lvl: 80, perk: { admin: 0.5, luck: 0.12, mut: 0.04 }, pd: 'ADMIN +50% · Luck +12% · Mutasi +4%' },
    { id: 'paus_mini', n: 'Paus Langit', kind: 'fishpet', d: 'Paus mungil yang berenang di udara dan menarik ikan langka.', col: '#58c8f8', col2: '#e8fcff', price: 120000000, lvl: 88, perk: { admin: 0.7, luck: 0.15, val: 0.2, speed: 0.1 }, pd: 'ADMIN +70% · Luck +15% · Harga +20% · Cepat +10%' },
  ];
  D.PI = {}; D.PETS.forEach((p) => (D.PI[p.id] = p));
  PA.G.petPerk = function () { const p = D.PI[PA.G.state.pet]; return (p && PA.G.state.pets.includes(p.id) && p.perk) || {}; };
  /* ganti karakter / beli & pakai pet */
  PA.G.charUse = function (id) { if (!D.CI[id]) return false; id = D.CI[id].id; PA.G.state.char = id; PA.G.emit('char', id); PA.G.save(); return true; };
  PA.G.petUse = function (id) { const s = PA.G.state; if (!D.PI[id] || !s.pets.includes(id)) return false; s.pet = id; PA.G.emit('pet', id); PA.G.save(); return true; };
  PA.G.petBuy = function (id) {
    const s = PA.G.state, p = D.PI[id]; if (!p) return 'none';
    if (s.pets.includes(id)) return 'have';
    if (p.need && !s.dex[p.need]) return 'need';
    if (!p.need && s.lvl < p.lvl) return 'lvl';
    if (s.coins < (p.price || 0)) return 'coin';
    s.coins -= p.price || 0; s.pets.push(id); s.pet = id; PA.G.emit('pet', id); PA.G.save(); return 'ok';
  };

  /* ============================================================
     GENERATOR KARAKTER
     ============================================================ */
  const GW = 26, GH = 34, CX = 13, HY = 11;
  const DRESSES = ['dress', 'sailor', 'kimono', 'maid', 'lolita', 'daster'], SAMESK = ['dress', 'maid', 'lolita', 'daster'];
  PA.shadeHex = (hex, k) => shade(hex, k);
  function shade(hex, k) { const c = PA.hex2rgb(hex).map((v) => clamp(Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k), 0, 255)); return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''); }
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; };

  function drawChar(S, dir, fr) {
    const g = new PA.Grid(GW, GH);
    const V = (n, hex) => g.part(n, makeRamp(hex), 'vol', { top: 'light' });
    const I = {
      skin: V('skin', S.skin), hair: V('hair', S.hair), hair2: V('hair2', S.hair2 || S.hair), top: V('top', S.top), top2: V('top2', S.top2 || S.top),
      bot: V('bot', S.bottom), shoe: V('shoe', S.shoes), acc: V('acc', S.accent), bib: V('bib', S.bib || S.bottom), p1: g.flat('p1', S.top2 || S.top), p2: g.flat('p2', S.pat2 || S.accent || '#ffd84a'), q1: g.flat('q1', S.bottom2 || S.top2 || '#ffffff'), eyeW: g.flat('eyeW', '#ffffff'), eyeI: g.flat('eyeI', S.eye), eyeD: g.flat('eyeD', shade(S.eye, 0.55)), eyeL: g.flat('eyeL', shade(S.eye, 1.45)),
      pup: g.flat('pup', '#1a1024'), blush: g.flat('blush', '#ff8fa4'), mouth: g.flat('mouth', '#a8504c'), lash: g.flat('lash', '#2a1a2e'),
    };
    const side = dir === 'left', back = dir === 'up', front = dir === 'down';
    const step = fr === 1 ? 1 : fr === 3 ? -1 : 0;     // 1: kaki kiri depan, -1: kanan depan
    const by = fr === 1 || fr === 3 ? 1 : 0;           // naik-turun
    const cx = side ? CX - 0.5 : CX;
    const hy = HY + by, ty = 18 + by;                  // kepala & atas badan
    const longOutfit = ['coat', 'cape', 'kimono'].includes(S.outfit);
    const dress = DRESSES.includes(S.outfit);

    /* ---- rambut belakang ---- */
    hairBack(g, S, I, dir, cx, hy, by);
    /* ---- kaki ---- */
    const legTop = 24 + by;
    const shoeP = I.shoe, legP = S.outfit === 'ninja' || S.outfit === 'jacket' || S.outfit === 'coat' || S.outfit === 'cape' || S.outfit === 'overall' || S.outfit === 'hoodie' ? I.bot : I.skin;
    let legC = dress ? I.skin : legP;
    if (S.legs === 'long') legC = I.bot; else if (S.legs === 'short' || S.legs === 'skirt') legC = I.skin;
    const sst = S.shoeStyle || 'plain';
    if (!side) {
      const lift = (k) => (step === k ? 1 : 0);
      [[-3, 1], [1, -1]].forEach(([dx, k]) => {
        const l = lift(k); const x0 = Math.round(cx + dx - 0.5);
        g.rect(x0, legTop, 3, 5 - l - by, legC);
        if (S.legs === 'short') g.rect(x0, legTop, 3, 2, I.bot);
        if (sst === 'boot') g.rect(x0, 26 - l, 3, 4, shoeP);
        else if (sst === 'sneaker') { g.rect(x0, 28 - l, 3, 1, shoeP); g.rect(x0, 29 - l, 3, 1, I.eyeW); }
        else if (sst === 'sandal') { g.rect(x0, 28 - l, 3, 1, I.skin); g.rect(x0, 29 - l, 3, 1, shoeP); }
        else if (sst === 'tall') { g.rect(x0, 24 - l, 3, 6 + l, shoeP); g.rect(x0, 24 - l, 3, 1, I.eyeW); }
        else g.rect(x0 - 0, 28 - l, 3, 2, shoeP);
        if (S.outfit === 'ninja') g.rect(x0, 26 - l, 3, 1, I.top2);
      });
    } else {
      const f = step * 2;  // maju/mundur
      [f, -f].forEach((ff, i) => {
        const x0 = Math.round(cx - 1 + ff), xs = i ? Math.round(cx - 1 - f) : Math.round(cx - 2 + f);
        g.rect(x0, legTop, 3, 5 - by, legC);
        if (S.legs === 'short') g.rect(x0, legTop, 3, 2, I.bot);
        if (sst === 'boot') g.rect(i ? x0 : xs + 1, 26, 3, 4, shoeP);
        else if (sst === 'sneaker') { g.rect(i ? x0 - 1 : xs, 28, 4, 1, shoeP); g.rect(i ? x0 - 1 : xs, 29, 4, 1, I.eyeW); }
        else if (sst === 'sandal') { g.rect(i ? x0 - 1 : xs, 28, 4, 1, I.skin); g.rect(i ? x0 - 1 : xs, 29, 4, 1, shoeP); }
        else if (sst === 'tall') { g.rect(i ? x0 : xs + 1, 24, 3, 6, shoeP); g.rect(i ? x0 - 1 : xs, 28, 4, 2, shoeP); g.rect(i ? x0 : xs + 1, 24, 3, 1, I.eyeW); }
        else g.rect(i ? x0 - 0 : xs, 28, 4, 2, shoeP);
      });
    }
    /* ---- badan ---- */
    body(g, S, I, dir, cx, ty, by, step, dress, longOutfit);
    if (S.legs === 'skirt' && !dress && !longOutfit) skirt(g, S, I, dir, cx, ty);
    /* ---- kepala ---- */
    g.ellipse(cx, hy, 8, 7.2, I.skin, (x, y) => { const d = ((x - cx) / 8) * 0.45 + ((y - hy) / 7.2) * 0.75; return d > 0.9 ? 1 : d > 0.3 ? 2 : 3; });
    if (side) { g.rect(Math.round(cx - 8), hy + 1, 1, 3, I.skin, 3); } // pipi
    /* ---- wajah ---- */
    if (front) face(g, S, I, cx, hy);
    else if (side) faceSide(g, S, I, cx, hy);
    /* ---- rambut depan ---- */
    hairFront(g, S, I, dir, cx, hy);
    /* ---- aksesori ---- */
    accessories(g, S, I, dir, cx, hy, ty, by);
    return g;
  }

  function hairBack(g, S, I, dir, cx, hy, by) {
    const st = S.style, h = I.hair;
    if (st === 'twin') {
      if (dir === 'left') { g.ellipse(cx + 6, hy + 3, 2.4, 5.5, h); g.ellipse(cx + 7, hy + 7, 1.8, 3, I.hair2, () => 1); }
      else [-1, 1].forEach((s) => { g.ellipse(cx + s * 9, hy + 4, 2.2, 5.6, h); g.rect(Math.round(cx + s * 9 - 1), hy + 8, 3, 2, I.hair2, 1); });
    } else if (st === 'bob') {
      g.ellipse(cx + (dir === 'left' ? 1.5 : 0), hy + 1.5, 9.2, 8.6, h);
      if (dir === 'up') g.rect(Math.round(cx - 9), hy, 19, 7, h);
    } else if (st === 'long') {
      if (dir === 'left') g.poly([[cx - 2, hy - 5], [cx + 8, hy - 3], [cx + 9, hy + 12], [cx + 5, hy + 14], [cx - 2, hy + 8]], h);
      else g.poly([[cx - 9, hy - 2], [cx + 9, hy - 2], [cx + 10, hy + 12 + (dir === 'up' ? 2 : 0)], [cx + 5, hy + 14], [cx - 5, hy + 14], [cx - 10, hy + 12 + (dir === 'up' ? 2 : 0)]], h);
    } else if (st === 'ponytail') {
      if (dir === 'left') { g.poly([[cx + 5, hy - 5], [cx + 11, hy - 2], [cx + 13, hy + 8], [cx + 10, hy + 12], [cx + 9, hy + 3], [cx + 5, hy]], h); }
      else if (dir === 'up') g.poly([[cx - 2, hy - 2], [cx + 2, hy - 2], [cx + 3, hy + 11], [cx, hy + 13], [cx - 3, hy + 11]], h);
      else { g.poly([[cx + 5, hy - 6], [cx + 10, hy - 4], [cx + 11, hy + 6], [cx + 9, hy + 9], [cx + 8, hy + 2], [cx + 5, hy - 2]], h); }
    } else if (st === 'messy') {
      g.ellipse(cx, hy - 1, 9, 8, h);
    } else if (st === 'braid') { // kepang: ruas bergantian hair/hair2 + karet
      g.ellipse(cx + (dir === 'left' ? 1.5 : 0), hy + 1, 9, 8.2, h);
      const seg = (x, n) => { for (let i = 0; i < n; i++) g.ellipse(x, hy + 4 + i * 2, 1.9, 1.5 + (i % 2) * 0.4, i % 2 ? I.hair2 : h); };
      if (dir === 'left') { seg(cx + 7.5, 5); g.rect(Math.round(cx + 7), hy + 14, 2, 1, I.acc); }
      else [-1, 1].forEach((s) => { seg(cx + s * 8.6, 5); g.rect(Math.round(cx + s * 8.6) - 1, hy + 14, 2, 1, I.acc); });
    } else if (st === 'curly') { // keriting mengembang: bola-bola kecil di tepi
      const ox = dir === 'left' ? 1.5 : 0;
      g.ellipse(cx + ox, hy - 0.8, 9.6, 8.6, h);
      for (let k = 0; k < 11; k++) { const a = Math.PI * (-0.12 + 1.24 * (k / 10)); g.ellipse(cx + ox + Math.cos(a) * 9.3, hy - 1 - Math.sin(a) * 8.1 + 1.5, 2.3, 2.1, k % 2 ? I.hair2 : h); }
      if (dir === 'up') g.rect(Math.round(cx - 9), hy, 19, 6, h);
    }
  }

  function hairFront(g, S, I, dir, cx, hy) {
    const st = S.style, h = I.hair, h2 = I.hair2;
    const rx = 8.8, ry = 7.9, cy = hy - 0.7;
    const cap = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
    const spiky = st === 'spiky', messy = st === 'messy', buzz = st === 'buzz';
    let hl = null; // batas poni
    if (dir === 'up') {
      g.fill(h, (x, y) => cap(x, y) || (y > hy && y < hy + 5 && Math.abs(x - cx) < 8));
      if (spiky || messy) tufts(g, h, cx, hy, st, 'up');
    } else if (dir === 'down') {
      hl = (x) => hy - 3 + (buzz ? -1 : spiky ? (Math.floor(x) % 3 === 0 ? 2 : Math.floor(x) % 3 === 1 ? 1 : 0) : messy ? Math.round(hash(Math.floor(x), 1, 3) * 3) : Math.abs(x - cx) > 5 ? 3 : Math.abs(x - cx) < 1 ? 1 : 0);
      g.fill(h, (x, y) => cap(x, y) && y < hl(x));
      // poni tengah / belahan
      if (!spiky && !buzz) { g.px(cx - 1, hy - 4, h2, 3); g.px(cx, hy - 4, h2, 3); }
      if (['twin', 'bob', 'long', 'braid'].includes(st)) { g.rect(Math.round(cx - 8), hy - 2, 2, 8, h); g.rect(Math.round(cx + 6), hy - 2, 2, 8, h); }
      if (st === 'ponytail' || st === 'short' || st === 'bun' || st === 'twinbun' || st === 'curly' || spiky || messy) { g.rect(Math.round(cx - 8), hy - 2, 1, 4, h); g.rect(Math.round(cx + 7), hy - 2, 1, 4, h); }
      if (spiky || messy) tufts(g, h, cx, hy, st, 'down');
    } else { // samping (hadap kiri)
      hl = (x) => hy - 2 + (x < cx - 4 ? 2 : 0);
      g.fill(h, (x, y) => cap(x, y) && (y < hl(x) || x > cx + 0.5));
      g.fill(h, (x, y) => cap(x, y) && x > cx - 1 && y < hy + 6);
      if (['long', 'bob', 'twin', 'braid'].includes(st)) g.fill(h, (x, y) => x > cx + 1 && x < cx + 8 && y >= hy && y < hy + 7 && ((x - cx) / 7.6) ** 2 + ((y - hy) / 8) ** 2 <= 1);
      if (spiky || messy) tufts(g, h, cx, hy, st, 'left');
    }
    // cepol / poni keriting (digambar di atas tudung rambut)
    if (st === 'bun') { const bx = dir === 'left' ? cx + 2.5 : cx; g.ellipse(bx, hy - 8.4, 3.2, 2.7, h); g.rect(Math.round(bx - 2), hy - 7, 5, 1, h2, 3); }
    else if (st === 'twinbun') { if (dir === 'left') g.ellipse(cx + 3.2, hy - 7.8, 2.7, 2.6, h); else [-1, 1].forEach((s) => g.ellipse(cx + s * 6.3, hy - 7.6, 2.7, 2.6, h)); }
    else if (st === 'curly' && dir === 'down') { for (let i = -3; i <= 3; i++) g.ellipse(cx + i * 2.3, hy - 4.3 + (Math.abs(i) > 1 ? 1 : 0), 1.9, 1.6, i % 2 ? h2 : h); }
    // kilau rambut (cincin anime)
    for (let x = Math.round(cx - 5); x <= Math.round(cx + 3); x++) { const y = hy - 5; if (g.get(x, y) === h) g.tov[y * g.w + x] = 5; }
    if (dir !== 'up') for (let x = Math.round(cx - 4); x <= Math.round(cx + 1); x++) { const y = hy - 6; if (g.get(x, y) === h) g.tov[y * g.w + x] = 4; }
  }
  function tufts(g, h, cx, hy, st, dir) {
    const n = st === 'spiky' ? 5 : 4;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1, x = cx + u * 6.2 * (dir === 'left' ? 0.8 : 1) + (dir === 'left' ? 1.5 : 0);
      const hh = st === 'spiky' ? 4 + (i % 2) * 2 + (i === 2 ? 2 : 0) : 2 + Math.round(hash(i, 5, 9) * 3);
      const lean = st === 'spiky' ? u * 1.5 : (hash(i, 2, 4) - 0.5) * 3;
      g.poly([[x - 2, hy - 5], [x + lean, hy - 6 - hh], [x + 2, hy - 5]], h);
    }
  }

  function eyeCute(g, I, x, y, k) { // 3x4, kilau kiri-atas
    g.rect(x, y - 1, 3, 1, I.lash);
    g.px(x + (k ? 0 : 0), y, I.eyeW); g.px(x + 1, y, I.eyeD); g.px(x + 2, y, I.eyeD);
    g.px(x, y + 1, I.eyeI); g.px(x + 1, y + 1, I.pup); g.px(x + 2, y + 1, I.eyeI);
    g.px(x, y + 2, I.eyeL); g.px(x + 1, y + 2, I.eyeI); g.px(x + 2, y + 2, I.eyeL);
  }
  function eyeCool(g, I, x, y, k) { // 3x3 tajam + garis kelopak
    g.rect(x - (k ? 0 : 1), y - 1, 4, 1, I.lash);
    g.px(x, y, I.eyeD); g.px(x + 1, y, I.eyeD); g.px(x + 2, y, I.eyeD);
    g.px(x, y + 1, I.eyeI); g.px(x + 1, y + 1, I.pup); g.px(x + 2, y + 1, I.eyeI);
    g.px(x, y + 2, I.eyeL); g.px(x + 1, y + 2, I.eyeL); g.px(x + 2, y + 2, I.eyeI);
    g.px(k ? x + 2 : x, y, I.eyeW);
  }
  function face(g, S, I, cx, hy) {
    const cute = !!S.cute;
    const ex = [Math.round(cx - 5), Math.round(cx + 2)], ey = hy + 1;
    ex.forEach((x, k) => (cute ? eyeCute(g, I, x, ey, k) : eyeCool(g, I, x, ey, k)));
    if (S.blush) { g.px(cx - 6, hy + 4, I.blush); g.px(cx - 5, hy + 4, I.blush); g.px(cx + 5, hy + 4, I.blush); g.px(cx + 6, hy + 4, I.blush); }
    if (S.acc.includes('mask')) { g.rect(Math.round(cx - 4), hy + 4, 9, 3, I.top); g.rect(Math.round(cx - 4), hy + 4, 9, 1, I.top2); }
    else if (cute) { g.px(cx - 0.5, hy + 5, I.mouth); g.px(cx + 0.5, hy + 5, I.mouth); }
    else { g.px(cx - 1, hy + 5, I.mouth); g.px(cx, hy + 5, I.mouth); }
  }
  function faceSide(g, S, I, cx, hy) {
    const cute = !!S.cute, x = Math.round(cx - 6), ey = hy + 1;
    if (cute) { g.rect(x, ey - 1, 3, 1, I.lash); g.px(x, ey, I.eyeD); g.px(x + 1, ey, I.eyeD); g.px(x + 2, ey, I.eyeW); g.px(x, ey + 1, I.pup); g.px(x + 1, ey + 1, I.eyeI); g.px(x + 2, ey + 1, I.eyeI); g.px(x, ey + 2, I.eyeI); g.px(x + 1, ey + 2, I.eyeL); g.px(x + 2, ey + 2, I.eyeL); }
    else { g.rect(x - 1, ey - 1, 4, 1, I.lash); g.px(x, ey, I.eyeD); g.px(x + 1, ey, I.eyeD); g.px(x + 2, ey, I.eyeW); g.px(x, ey + 1, I.pup); g.px(x + 1, ey + 1, I.eyeI); g.px(x + 2, ey + 1, I.eyeI); g.px(x, ey + 2, I.eyeL); g.px(x + 1, ey + 2, I.eyeI); }
    g.px(cx - 8, hy + 3, I.skin, 1);
    if (S.blush) { g.px(cx - 5, hy + 4, I.blush); g.px(cx - 4, hy + 4, I.blush); }
    if (S.acc.includes('mask')) g.rect(Math.round(cx - 8), hy + 4, 5, 3, I.top);
    else { g.px(cx - 6, hy + 5, I.mouth); g.px(cx - 5, hy + 5, I.mouth); }
  }

  function body(g, S, I, dir, cx, ty, by, step, dress, longOutfit) {
    const side = dir === 'left';
    const o = S.outfit;
    const top = I.top, top2 = I.top2;
    const w0 = side ? 5 : 5;
    // lengan belakang (samping)
    const swing = step;
    if (side) g.rect(Math.round(cx + 1 - swing * 2), ty + 1, 3, 6, I.skin);
    // torso
    if (o === 'coat' || o === 'cape' || o === 'kimono') {
      g.poly([[cx - 5, ty], [cx + 5, ty], [cx + 6.5, ty + 8], [cx - 6.5, ty + 8]], top);
      if (!side && dir === 'down') { g.rect(Math.round(cx - 0.5), ty + 1, 1, 8, top2); g.rect(Math.round(cx - 5), ty + 7, 11, 1, top2); }
      if (o === 'kimono') { g.rect(Math.round(cx - 6), ty + 4, 13, 2, top2); }
      if (o === 'cape' && dir === 'up') g.poly([[cx - 6, ty - 1], [cx + 6, ty - 1], [cx + 7.5, ty + 9], [cx - 7.5, ty + 9]], top);
    } else if (dress) {
      g.poly([[cx - 4.5, ty], [cx + 4.5, ty], [cx + 5, ty + 4], [cx - 5, ty + 4]], top);
      const sb = o === 'daster' ? 10 : 8, sw = o === 'daster' ? 7.6 : 7; g.poly([[cx - 4.5, ty + 3], [cx + 4.5, ty + 3], [cx + sw, ty + sb], [cx - sw, ty + sb]], SAMESK.includes(o) ? top : I.bot);
      if (o === 'sailor') { g.rect(Math.round(cx - 3), ty, 7, 1, top2); if (dir === 'down') { g.px(cx - 3, ty + 1, top2); g.px(cx + 3, ty + 1, top2); g.px(cx - 2, ty + 2, top2); g.px(cx + 2, ty + 2, top2); g.px(cx, ty + 2, I.acc); g.px(cx, ty + 3, I.acc); } }
      if (o === 'dress') { g.rect(Math.round(cx - 7), ty + 7, 15, 1, I.top2); if (dir === 'down') g.rect(Math.round(cx - 0.5), ty + 3, 1, 1, I.acc); }
      else if (o === 'maid') { // celemek putih + renda
        g.rect(Math.round(cx - 3), ty + 1, 7, 7, top2); g.rect(Math.round(cx - 3), ty, 1, 2, top2); g.rect(Math.round(cx + 3), ty, 1, 2, top2);
        if (dir === 'down') { g.px(cx - 1, ty + 3, top); g.px(cx + 1, ty + 3, top); g.px(cx, ty + 4, I.acc); }
        g.rect(Math.round(cx - 7), ty + 7, 15, 1, top2);
      } else if (o === 'lolita') { // dua lapis renda + pita
        g.rect(Math.round(cx - 6), ty + 5, 13, 1, top2); g.rect(Math.round(cx - 7), ty + 7, 15, 1, top2);
        for (let x = -7; x <= 7; x += 2) g.px(cx + x, ty + 8, top2);
        if (dir === 'down') { g.rect(Math.round(cx - 2), ty + 1, 5, 2, I.acc); g.px(cx, ty + 2, top2); }
      } else if (o === 'daster') { // daster longgar: kerah + tepi bawah
        g.rect(Math.round(cx - 8), ty + 9, 17, 1, top2);
        if (dir === 'down') g.rect(Math.round(cx - 2), ty, 5, 1, top2);
      }
    } else {
      const wd = o === 'ninja' ? 4.5 : 5;
      g.poly([[cx - wd, ty], [cx + wd, ty], [cx + wd + 0.5, ty + 7], [cx - wd - 0.5, ty + 7]], top);
      if (o === 'overall') { g.rect(Math.round(cx - 4), ty + 3, 9, 5, I.bib); g.rect(Math.round(cx - 3), ty, 1, 4, I.bib); g.rect(Math.round(cx + 3), ty, 1, 4, I.bib); if (dir === 'down') { g.px(cx - 3, ty + 3, I.acc); g.px(cx + 3, ty + 3, I.acc); } }
      else if (o === 'jacket') { if (dir === 'down') { g.rect(Math.round(cx - 0.5), ty, 1, 7, top2); } g.rect(Math.round(cx - 5), ty + 6, 11, 1, top2); g.rect(Math.round(cx - 4), ty + 7, 9, 2, I.bot); }
      else if (o === 'hoodie') { if (dir === 'up') g.poly([[cx - 5, ty - 1], [cx + 5, ty - 1], [cx + 4, ty + 3], [cx - 4, ty + 3]], top2); if (dir === 'down') { g.rect(Math.round(cx - 3), ty, 7, 1, top2); g.px(cx - 1, ty + 1, top2); g.px(cx + 1, ty + 1, top2); g.rect(Math.round(cx - 3), ty + 5, 7, 2, top2, 1); } g.rect(Math.round(cx - 4), ty + 7, 9, 2, I.bot); }
      else if (o === 'ninja') { g.rect(Math.round(cx - 5), ty + 5, 11, 1, top2); g.rect(Math.round(cx - 4), ty + 6, 9, 3, I.bot); if (dir === 'down') g.rect(Math.round(cx - 0.5), ty, 1, 5, top2); }
    }
    if (S.pat) decor(g, S.pat, Math.round(cx) - 4, ty + 1, 9, o === 'daster' ? 8 : 6, I.p1, I.p2, dir === 'down');
    // syal / aksen leher
    if (S.acc.includes('scarf')) { g.rect(Math.round(cx - 5), ty - 1, 11, 3, I.acc); if (dir === 'down') g.rect(Math.round(cx + 2), ty + 2, 3, 6, I.acc); else if (side) g.rect(Math.round(cx + 4), ty, 3, 7, I.acc); else g.rect(Math.round(cx - 5), ty + 2, 3, 5, I.acc); }
    if (S.acc.includes('ribbon') && dir === 'down') { g.rect(Math.round(cx - 2), ty + 1, 5, 2, I.acc); g.px(cx, ty + 2, I.top2); }
    // lengan depan
    if (!side) {
      const a = step;
      [[-1, 1], [1, -1]].forEach(([s, k]) => { const x = Math.round(cx + s * 6 - (s < 0 ? 1 : 0)); const dy = step === k ? 1 : step === -k ? -1 : 0; g.rect(x, ty + 1 + dy, 2, 5, o === 'kimono' || o === 'coat' || o === 'cape' || o === 'ninja' || o === 'jacket' || o === 'hoodie' ? top : I.skin); g.rect(x, ty + 6 + dy, 2, 1, I.skin); });
    } else {
      g.rect(Math.round(cx - 1 + step * 2), ty + 1, 3, 6, dress && o !== 'kimono' ? I.skin : top); g.rect(Math.round(cx - 1 + step * 2), ty + 6, 3, 1, I.skin);
    }
  }

  /* rok: mini (bawaan), tutu mengembang, panjang; motif dari item celana */
  function skirt(g, S, I, dir, cx, ty) {
    const k = S.skirt, c = Math.round(cx);
    if (k === 'tutu') {
      g.poly([[cx - 4.5, ty + 6], [cx + 4.5, ty + 6], [cx + 8.5, ty + 10], [cx - 8.5, ty + 10]], I.bot);
      g.poly([[cx - 6, ty + 8], [cx + 6, ty + 8], [cx + 9.5, ty + 11], [cx - 9.5, ty + 11]], I.bot);
      for (let x = -9; x <= 9; x += 2) g.px(c + x, ty + 11, I.bot);
      g.rect(c - 5, ty + 6, 11, 1, I.top2);
      if (S.skPat) decor(g, S.skPat, c - 5, ty + 7, 11, 3, I.q1, I.q1, dir === 'down');
    } else if (k === 'long') {
      g.poly([[cx - 4.5, ty + 6], [cx + 4.5, ty + 6], [cx + 6.8, ty + 10], [cx - 6.8, ty + 10]], I.bot);
      g.rect(Math.round(cx - 6.5), ty + 9, 13, 1, I.top2);
      if (S.skPat) decor(g, S.skPat, c - 4, ty + 7, 9, 2, I.q1, I.q1, dir === 'down');
    } else {
      g.poly([[cx - 4.5, ty + 6], [cx + 4.5, ty + 6], [cx + 7, ty + 11], [cx - 7, ty + 11]], I.bot);
      g.rect(Math.round(cx - 7), ty + 10, 14, 1, I.top2);
      if (S.skPat) decor(g, S.skPat, c - 4, ty + 7, 9, 3, I.q1, I.q1, dir === 'down');
    }
  }
  /* motif kain kecil di dalam kotak (x0,y0,w,h): titik, garis, kotak-kotak, bintang, hati, kucing, bunga, batik */
  function decor(g, kind, x0, y0, w, h, c1, c2, front) {
    const P = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) g.px(x0 + x, y0 + y, c); };
    if (kind === 'dots') { for (let y = 0; y < h; y += 2) for (let x = ((y >> 1) % 2) * 1; x < w; x += 3) P(x, y, c1); }
    else if (kind === 'stripe') { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x++) P(x, y, c1); }
    else if (kind === 'check') { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (((x >> 1) + (y >> 1)) % 2 === 0) P(x, y, c1); }
    else if (kind === 'star') { for (let y = 0, r = 0; y < h; y += 3, r++) for (let x = r % 2 ? 4 : 1; x < w; x += 5) { P(x, y, c1); P(x - 1, y + 1, c1); P(x, y + 1, c2); P(x + 1, y + 1, c1); P(x, y + 2, c1); } }
    else if (kind === 'floral') { for (let y = 0, r = 0; y < h; y += 4, r++) for (let x = r % 2 ? 5 : 1; x < w; x += 6) { P(x, y, c1); P(x - 1, y + 1, c1); P(x, y + 1, c2); P(x + 1, y + 1, c1); P(x, y + 2, c1); } }
    else if (kind === 'batik') { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x + y) & 3, b = (x - y + 64) & 3; if (a === 0 || b === 0) P(x, y, c1); else if (a === 2 && b === 2) P(x, y, c2); } }
    else if (front && kind === 'heart') { const ox = (w >> 1) - 2, oy = Math.max(0, (h - 4) >> 1); [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]].forEach(([x, y]) => P(ox + x, oy + y, c1)); }
    else if (front && kind === 'cat') { const ox = (w >> 1) - 2, oy = Math.max(0, (h - 4) >> 1); [[0, 0], [4, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2], [2, 2], [4, 2], [1, 3], [2, 3], [3, 3]].forEach(([x, y]) => P(ox + x, oy + y, c1)); P(ox + 1, oy + 2, c2); P(ox + 3, oy + 2, c2); }
    else if (!front && (kind === 'heart' || kind === 'cat')) { for (let y = 0; y < h; y += 3) for (let x = 1; x < w; x += 4) P(x, y, c1); }
  }

  function accessories(g, S, I, dir, cx, hy, ty, by) {
    S.acc.forEach((a) => {
      const A = I.acc, side = dir === 'left', back = dir === 'up';
      if (a === 'bow') {
        const x = side ? cx + 4 : cx + 5, y = hy - 6;
        g.poly([[x - 4, y - 2], [x, y], [x - 4, y + 2]], A); g.poly([[x + 4, y - 2], [x, y], [x + 4, y + 2]], A); g.px(x, y, I.top2); g.px(x, y - 1, I.top2);
        if (dir === 'down') { g.poly([[cx - 9, hy - 3], [cx - 6, hy - 5], [cx - 6, hy - 1]], A); }
      } else if (a === 'catears' || a === 'foxears') {
        const fox = a === 'foxears', c2 = S.hair;
        [-1, 1].forEach((s) => {
          const x = cx + s * (side ? 3 : 5) + (side ? 3 : 0), y = hy - 7;
          if (side && s < 0) return;
          g.poly([[x - 3, y + 2], [x - (fox ? 1 : 2), y - 5 - (fox ? 1 : 0)], [x + 3, y + 1]], c2);
          if (!back) g.poly([[x - 2, y + 1], [x - 1, y - 2], [x + 1.5, y + 1]], fox ? I.hair2 : I.acc);
        });
      } else if (a === 'bearhood') {
        g.ellipse(cx, hy - 5, 8, 4.5, I.top2); g.ellipse(cx - 6.5, hy - 8, 2.6, 2.6, I.top2); g.ellipse(cx + 6.5, hy - 8, 2.6, 2.6, I.top2);
        g.px(cx - 6, hy - 8, I.acc); g.px(cx + 6, hy - 8, I.acc);
        if (!back) { g.fill(I.top2, (x, y) => y >= hy - 8 && y < hy - 5 && Math.abs(x - cx) < 8 && ((x - cx) / 8.6) ** 2 + ((y - hy + 1) / 7.9) ** 2 <= 1); }
      } else if (a === 'bucket') {
        g.ellipse(cx, hy - 6, 9, 2.2, I.top); g.ellipse(cx, hy - 8, 5.5, 3.4, I.top); g.rect(Math.round(cx - 5), hy - 7, 11, 1, I.top2);
      } else if (a === 'star') {
        const x = side ? cx - 2 : cx - 5, y = hy - 4; if (!back) { g.px(x, y - 1, A); g.px(x - 1, y, A); g.px(x, y, A); g.px(x + 1, y, A); g.px(x, y + 1, A); }
      } else if (a === 'clip') {
        if (!back) { const x = side ? cx - 3 : cx - 5; g.px(x, hy - 3, A); g.px(x + 1, hy - 3, A); g.px(x + 1, hy - 4, A); g.px(x, hy - 2, I.top2); }
      } else if (a === 'glasses') {
        if (dir === 'down') { g.rect(Math.round(cx - 6), hy, 5, 1, I.lash); g.rect(Math.round(cx + 1), hy, 5, 1, I.lash); }
      } else if (a === 'goggles') {
        const y = hy - 5;
        g.rect(Math.round(cx - 8), y, 17, 2, I.top2);
        if (dir === 'down') { g.ellipse(cx - 3.5, y - 0.5, 2.8, 2.3, A); g.ellipse(cx + 3.5, y - 0.5, 2.8, 2.3, A); g.px(cx - 4, y - 1, I.eyeW); g.px(cx + 3, y - 1, I.eyeW); }
        else if (side) { g.ellipse(cx - 2, y - 0.5, 2.8, 2.3, A); g.px(cx - 3, y - 1, I.eyeW); }
      } else if (a === 'headphones') {
        const y = hy - 1;
        g.rect(Math.round(cx - 8), hy - 7, 1, 7, I.top); g.rect(Math.round(cx + 8), hy - 7, 1, 7, I.top);
        g.rect(Math.round(cx - 7), hy - 8, 15, 1, I.top);
        if (dir === 'down') { g.rect(Math.round(cx - 10), y - 1, 3, 5, I.top2); g.rect(Math.round(cx + 8), y - 1, 3, 5, I.top2); g.px(cx - 9, y, A); g.px(cx + 9, y, A); }
        else if (side) { g.rect(Math.round(cx), y - 1, 4, 5, I.top2); g.px(cx + 2, y + 1, A); }
        else { g.rect(Math.round(cx - 10), y - 1, 3, 5, I.top2); g.rect(Math.round(cx + 8), y - 1, 3, 5, I.top2); }
      } else if (a === 'headband') {
        const y = hy - 4;
        g.rect(Math.round(cx - 8), y, 17, 2, I.acc);
        if (dir === 'down') { g.rect(Math.round(cx - 3), y - 0, 7, 2, I.top2); g.px(cx, y, I.top); g.px(cx, y + 1, I.top); }
        if (side) g.rect(Math.round(cx + 6), y, 5, 2, I.acc);
        if (back) g.rect(Math.round(cx + 6), y + 1, 4, 3, I.acc);
      } else if (a === 'tail') {
        const col = S.id === 'luna' ? I.hair : I.hair;
        if (dir === 'left') { g.ellipse(cx + 8, ty + 9, 3, 5, I.hair); g.ellipse(cx + 9, ty + 12, 2, 2.5, I.hair2); }
        else if (dir === 'up') { g.ellipse(cx + 5, ty + 9, 3.5, 6, I.hair); g.ellipse(cx + 6, ty + 13, 2, 2.5, I.hair2); }
        else { g.ellipse(cx + 8, ty + 9, 2.4, 5, I.hair); g.ellipse(cx + 8, ty + 12.5, 2, 2, I.hair2); }
      }
    });
  }

  const olOf = (S) => { const c = PA.hex2rgb(S.hair).map((v, i) => Math.round(v * 0.22 + [26, 16, 40][i] * 0.78)); return c; };
  /* ---------- render & cache ---------- */
  const sheetCache = {};
  const flip = (cv) => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.translate(cv.width, 0); x.scale(-1, 1); x.drawImage(cv, 0, 0); return c; };
  /* PA.charSheet(id) → { down:[4 canvas], up:[4], left:[4], right:[4], w, h, feetY } */
  const SPECC = new Map();
  /* spec akhir = karakter dasar + tampilan (kulit/rambut/mata) + pakaian (baju/celana/sepatu) */
  PA.charSpec = function (id, cs) {
    const base = D.CI[id] || D.CI.cewek, S = Object.assign({}, base);
    S.cute = !!base.es;
    if (base.custom && cs && cs.look) {
      const L = D.LOOK, k = cs.look;
      S.skin = L.skin[k.skin] || S.skin; S.style = L.style[k.style] || S.style; S.hair = L.hair[k.hair] || S.hair; S.eye = L.eye[k.eye] || S.eye;
      S.hair2 = (PA.shadeHex || ((x) => x))(S.hair, 1.35);
      S.cute = (k.es | 0) === 1;
    }
    if (cs) {
      const t = cs.top && D.COI[cs.top], p = cs.pants && D.COI[cs.pants], sh = cs.shoes && D.COI[cs.shoes];
      if (t && t.o) { S.outfit = t.o.outfit || undefined; S.top = t.o.c; S.top2 = t.o.c2 || t.o.c; S.pat = t.o.pat; S.pat2 = t.o.c3; S.bib = t.o.bib; if (t.o.acc) S.acc = (S.acc || []).concat(t.o.acc); }
      if (p && p.o) { S.legs = p.o.legs; S.bottom = p.o.c; S.bottom2 = p.o.c2; S.skirt = p.o.sk; S.skPat = p.o.pat; if (!t && S.outfit && DRESSES.includes(S.outfit) && p.o.legs !== 'skirt') S.outfit = undefined; }
      if (sh && sh.o) { S.shoeStyle = sh.o.st; S.shoes = sh.o.c; }
      if (t && t.o && DRESSES.includes(t.o.outfit) && p && p.o) { S.legs = p.o.legs; }
    }
    return S;
  };
  PA.charKey = (id, cs) => { if (!cs) return id; const c = D.CI[id], t = cs.top || '', p = cs.pants || '', sh = cs.shoes || '', l = c && c.custom && cs.look ? PA.lookCode(cs.look) : ''; return t || p || sh || l ? id + '|' + [t, p, sh, l].join(',') : id; };
  PA.charSheet = function (id, cs) {
    const key = PA.charKey(id, cs);
    if (sheetCache[key]) return sheetCache[key];
    const S = PA.charSpec(id, cs);
    const sh = { w: 0, h: 0, feetY: 0, hand: { down: [0, 0], up: [0, 0], left: [0, 0], right: [0, 0] } };
    ['down', 'up', 'left'].forEach((dir) => {
      sh[dir] = [0, 1, 2, 3].map((fr) => {
        const g = drawChar(S, dir, fr);
        const res = PA.renderGrid(g, { olColor: olOf(S) });
        const cv = PA.toCanvas(res.rgba, res.w, res.h); sh.w = res.w; sh.h = res.h; return cv;
      });
    });
    sh.right = sh.left.map(flip);
    sh.feetY = 31; // baris kaki (dalam sprite, termasuk padding 1)
    sh.hand = { down: [sh.w / 2 + 6, 24], up: [sh.w / 2 - 6, 24], left: [sh.w / 2 - 7, 24], right: [sh.w / 2 + 7, 24] };
    sh.id = id; sh.key = key; sheetCache[key] = sh;
    const ks = Object.keys(sheetCache); if (ks.length > 90) { for (const k of ks) { if (!D.CI[k]) { delete sheetCache[k]; if (Object.keys(sheetCache).length <= 70) break; } } }
    return sh;
  };
  /* satu bingkai saja (ikon & pratinjau kecil): jauh lebih murah daripada charSheet penuh */
  const frameCache = {}; let frameN = 0;
  PA.charFrame = function (id, cs, dir) {
    dir = dir || 'down';
    const key = PA.charKey(id, cs) + '#' + dir;
    if (frameCache[key]) return frameCache[key];
    const S = PA.charSpec(id, cs);
    const res = PA.renderGrid(drawChar(S, dir === 'right' ? 'left' : dir, 0), { olColor: olOf(S) });
    let cv = PA.toCanvas(res.rgba, res.w, res.h);
    if (dir === 'right') cv = flip(cv);
    if (frameN++ > 260) { for (const k in frameCache) delete frameCache[k]; frameN = 0; }
    return (frameCache[key] = cv);
  };
  /* potret wajah untuk HUD */
  const portCache = {};
  PA.charPortrait = function (id, cs) {
    const key = PA.charKey(id, cs);
    if (portCache[key]) return portCache[key];
    const sh = PA.charSheet(id, cs), src = sh.down[0];
    const c = document.createElement('canvas'); c.width = 22; c.height = 20;
    c.getContext('2d').drawImage(src, 2, 1, 22, 20, 0, 0, 22, 20);
    return (portCache[key] = c);
  };
  PA.charURL = (id, cs) => PA.charSheet(id, cs).down[0].toDataURL();
  PA.portraitURL = (id, cs) => PA.charPortrait(id, cs).toDataURL();

  /* ============================================================
     GENERATOR PET  (sisi kiri; kanan = cermin) — sprite ±16x14
     ============================================================ */
  const petCache = {};
  function drawPet(P, fr) {
    const g = new PA.Grid(22, 20);
    const V = (n, hex) => g.part(n, makeRamp(hex), 'vol', { top: 'light' });
    const c1 = V('c1', P.col), c2 = V('c2', P.col2), eye = g.flat('eye', '#1a1020'), shine = g.flat('shine', '#ffffff');
    const k = P.kind, bob = fr % 2, step = fr === 1 ? 1 : fr === 3 ? -1 : 0;
    const bx = 11, by = 11 - (k === 'ghost' || k === 'jelly' || k === 'fishpet' ? 3 : 0) - (k === 'ghost' || k === 'jelly' || k === 'fishpet' ? bob : 0);
    const legs = (y, col, n) => { [-4, -1, 2, 5].slice(0, n || 4).forEach((dx, i) => { const lift = (i + (step > 0 ? 0 : 1)) % 2 === 0 && step !== 0 ? 1 : 0; g.rect(bx + dx - 1, y - lift, 2, 3 + lift, col); }); };
    const E = (x, y) => { g.px(x, y, eye); g.px(x, y + 1, eye); g.px(x - 1, y, shine); };
    if (k === 'cat' || k === 'dog' || k === 'fox2') {
      legs(15, c1); g.ellipse(bx, by + 1, 7.5, 5, c1); g.ellipse(bx - 1, by + 3, 5, 2.5, c2);
      const hx = bx - 7, hyy = by - 3 + bob * 0;
      g.ellipse(hx, hyy, 5, 4.4, c1);
      if (k === 'cat') { g.poly([[hx - 4, hyy - 2], [hx - 3, hyy - 7], [hx, hyy - 3]], c1); g.poly([[hx, hyy - 3], [hx + 2, hyy - 7], [hx + 4, hyy - 2]], c1); g.px(hx - 3, hyy - 4, c2); g.px(hx + 2, hyy - 4, c2); }
      else if (k === 'dog') { g.poly([[hx - 4, hyy - 2], [hx - 4, hyy - 7], [hx - 1, hyy - 3]], c1); g.poly([[hx, hyy - 3], [hx + 3, hyy - 7], [hx + 4, hyy - 2]], c1); g.ellipse(hx - 3, hyy + 1.5, 2.6, 2, c2); g.px(hx - 5, hyy + 1, eye); }
      else { g.poly([[hx - 4, hyy - 2], [hx - 3, hyy - 8], [hx, hyy - 3]], c1); g.poly([[hx, hyy - 3], [hx + 2, hyy - 8], [hx + 4, hyy - 2]], c1); g.px(hx - 3, hyy - 5, c2); g.px(hx + 2, hyy - 5, c2); g.ellipse(hx - 3, hyy + 1.5, 2.2, 1.6, c2); }
      E(hx - 2, hyy - 1); if (k !== 'dog') g.px(hx - 5, hyy + 1, c2);
      // ekor
      if (k === 'fox2') { g.ellipse(bx + 9, by - 2, 3, 5, c1); g.ellipse(bx + 9, by - 6, 2, 2, c2); g.ellipse(bx + 8, by + 1, 3, 4, c1); g.ellipse(bx + 9, by + 4, 2, 1.5, c2); }
      else g.poly([[bx + 6, by], [bx + 11, by - 6 - bob], [bx + 12, by - 4 - bob], [bx + 7, by + 2]], k === 'dog' ? c1 : c1);
      if (k === 'cat' && P.id === 'oren') { g.rect(bx - 2, by - 3, 1, 3, c2); g.rect(bx + 1, by - 3, 1, 3, c2); }
    } else if (k === 'blob' || k === 'meatball') {
      g.ellipse(bx, by + 2 + (bob ? 0 : 0.5), 8, 6 - bob * 0.6, c1);
      if (k === 'blob') { g.ellipse(bx - 3, by + 3, 2, 1.2, c2); g.ellipse(bx + 3, by + 3, 2, 1.2, c2); g.px(bx - 4, by + 1, eye); g.px(bx - 4, by + 2, eye); g.px(bx + 3, by + 1, eye); g.px(bx + 3, by + 2, eye); g.px(bx - 0.5, by + 3, eye); g.px(bx + 0.5, by + 3, eye); }
      else { g.rect(bx - 6, by - 2, 12, 2, c2); g.px(bx - 4, by + 1, shine); g.px(bx - 4, by + 2, eye); g.px(bx + 3, by + 1, shine); g.px(bx + 3, by + 2, eye); g.rect(bx - 1, by + 4, 3, 1, eye); g.rect(bx - 0.5, by - 9, 1, 6, c2); legs(16, c2, 2); }
    } else if (k === 'duck') {
      g.ellipse(bx + 1, by + 2, 7, 5, c1); g.ellipse(bx - 4, by - 3, 4.2, 4, c1); g.poly([[bx - 8, by - 3], [bx - 11, by - 2], [bx - 8, by - 1]], c2);
      E(bx - 5, by - 5); g.poly([[bx + 7, by], [bx + 10, by - 1 - bob], [bx + 8, by + 3]], c1); g.rect(bx - 3 + step, by + 7, 2, 3, c2); g.rect(bx + 2 - step, by + 7, 2, 3, c2); g.ellipse(bx + 2, by + 2, 3.5, 2.5, V('w', P.col), (x, y) => 3);
    } else if (k === 'frog') {
      g.ellipse(bx, by + 3, 7.5, 5, c1); g.ellipse(bx, by + 5, 5, 2.5, c2); g.ellipse(bx - 4, by - 2, 2.5, 2.5, c1); g.ellipse(bx + 4, by - 2, 2.5, 2.5, c1);
      g.px(bx - 4, by - 2, shine); g.px(bx + 4, by - 2, shine); g.px(bx - 3, by - 1, eye); g.px(bx + 5, by - 1, eye); g.rect(bx - 3, by + 3, 7, 1, eye);
      g.rect(bx - 8, by + 7 - (step > 0 ? 1 : 0), 4, 2, c1); g.rect(bx + 5, by + 7 - (step < 0 ? 1 : 0), 4, 2, c1);
    } else if (k === 'jelly' || k === 'ghost') {
      const ghost = k === 'ghost';
      g.ellipse(bx, by - 1, 7, ghost ? 6.5 : 5.5, c1);
      if (ghost) { g.rect(bx - 7, by - 1, 15, 6, c1); for (let i = 0; i < 5; i++) g.rect(bx - 7 + i * 3, by + 5 + ((i + bob) % 2), 3, 2, c1); g.ellipse(bx - 3, by - 2, 1.4, 2, eye); g.ellipse(bx + 3, by - 2, 1.4, 2, eye); g.rect(bx - 1, by + 2, 3, 1, c2); g.px(bx - 4, by - 3, shine); }
      else { for (let i = 0; i < 4; i++) g.rect(bx - 5 + i * 3.3, by + 3, 1, 6 + ((i + bob) % 2) * 2, c2); g.ellipse(bx - 3, by, 1, 1.5, eye); g.ellipse(bx + 2, by, 1, 1.5, eye); g.px(bx - 4, by - 2, shine); g.px(bx - 2, by + 2, c2); g.px(bx + 2, by + 2, c2); }
    } else if (k === 'axolotl') {
      g.ellipse(bx + 2, by + 3, 8, 3.6, c1); legs(15, c1, 4); g.ellipse(bx - 5, by + 1, 5, 4, c1); g.poly([[bx + 8, by + 2], [bx + 14, by + 3 + bob], [bx + 8, by + 5]], c1);
      [[-5, -5, -2], [-7, -3, -4], [-3, -6, -5]].forEach(([dx, dy]) => { g.rect(bx + dx - 4, by + dy - 1 + 3, 3, 1, c2); });
      g.rect(bx - 10, by - 2, 3, 1, c2); g.rect(bx - 10, by, 3, 1, c2); g.rect(bx - 9, by - 4, 3, 1, c2); E(bx - 6, by - 0); g.px(bx - 8, by + 3, c2);
    } else if (k === 'owl') {
      g.ellipse(bx, by + 1, 6.5, 7, c1); g.ellipse(bx - 0.5, by + 3, 4, 4, c2); g.poly([[bx - 6, by - 4], [bx - 5, by - 9], [bx - 2, by - 5]], c1); g.poly([[bx + 2, by - 5], [bx + 5, by - 9], [bx + 6, by - 4]], c1);
      g.ellipse(bx - 3, by - 2, 2.6, 2.6, c2); g.ellipse(bx + 3, by - 2, 2.6, 2.6, c2); g.px(bx - 3, by - 2, eye); g.px(bx + 3, by - 2, eye); g.px(bx - 4, by - 3, shine); g.px(bx + 2, by - 3, shine); g.poly([[bx - 1, by - 1], [bx + 1, by - 1], [bx, by + 1]], V('bk', '#ffb02a'));
      g.rect(bx - 3 + step, by + 8, 2, 2, V('ft', '#ffb02a')); g.rect(bx + 1 - step, by + 8, 2, 2, V('ft2', '#ffb02a'));
    } else if (k === 'dragon') {
      legs(15, c1, 2); g.ellipse(bx + 1, by + 2, 6.5, 4.5, c1); g.ellipse(bx, by + 4, 4, 2, c2); const hx = bx - 6, hyy = by - 3;
      g.ellipse(hx, hyy, 4.4, 4, c1); g.px(hx - 3, hyy - 5, c2); g.px(hx - 1, hyy - 5, c2); g.px(hx - 3, hyy - 4, c2); g.px(hx - 1, hyy - 4, c2); g.rect(hx - 6, hyy + 1, 2, 2, c1); E(hx - 2, hyy - 1);
      g.poly([[bx - 1, by - 2], [bx + 2, by - 8 - bob], [bx + 5, by - 2]], c2); g.poly([[bx + 5, by + 1], [bx + 12, by - 1 + bob], [bx + 6, by + 4]], c1); g.px(bx + 12, by - 1 + bob, c2);
    } else if (k === 'fishpet') {
      g.ellipse(bx, by + 2, 7.5, 4.2, c1); g.ellipse(bx - 1, by + 4, 5, 1.6, V('l', '#f0d8a0')); g.poly([[bx + 6, by + 2], [bx + 11, by - 2 + bob * 2], [bx + 11, by + 6 - bob * 2]], c2); g.poly([[bx - 1, by - 2], [bx + 2, by - 5], [bx + 4, by - 2]], c2);
      g.px(bx - 5, by + 1, eye); g.px(bx - 5, by, shine); g.rect(bx - 2, by - 1, 1, 4, c2); g.rect(bx + 1, by - 1, 1, 4, c2); g.px(bx - 2, by + 2, V('s', '#e8401a'), 3);
    }
    return g;
  }
  /* PA.petSheet(id) → { left:[4], right:[4], w, h } */
  PA.petSheet = function (id) {
    if (petCache[id]) return petCache[id];
    const P = D.PI[id] || D.PETS[0];
    const left = [0, 1, 2, 3].map((fr) => { const res = PA.renderGrid(drawPet(P, fr), {}); return PA.toCanvas(res.rgba, res.w, res.h); });
    const sh = { left, right: left.map(flip), w: left[0].width, h: left[0].height, floats: ['jelly', 'ghost', 'fishpet'].includes(P.kind) };
    return (petCache[id] = sh);
  };
  PA.petURL = (id) => PA.petSheet(id).left[0].toDataURL();
})();
