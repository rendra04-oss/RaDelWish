/* Ikan bergambar (js/imgart.js): mengganti gambar spesies yang cocok dan menambah spesies baru. */
(() => {
  const D = PA.D;
  // id spesies: [nama gambar, lebar logis, gerak, kuat gerak, varian warna]
  const set = (id, a, lw, anim, amp, v) => { const f = D.FI[id]; if (f) f.sp = { img: { a, lw, anim, amp, v }, fx: f.sp.fx }; };
  set('teri', 'teri', 24, 'tail', 1.2);
  set('kepe', 'kepe', 27, 'tail', 1);
  set('barakuda', 'barakuda', 58, 'tail', 1.6);
  set('kerapu', 'grouper', 50, 'tail', 1.4, { h: 22, s: 0.65, l: 0.95 }); // merah → cokelat loreng
  set('kepiting', 'batcrab', 32, 'flap', 0.8);
  set('bintang_laut', 'bintang', 25, 'flap', 0.35);
  set('cumi', 'cumi', 44, 'tail', 2);
  set('cumi_raksasa', 'cumi', 72, 'tail', 2.4, { h: -22, l: 0.76 });
  set('badut', 'badut', 29);
  set('ubur', 'ubur', 24);
  set('ubur_hampa', 'ubur', 34, undefined, undefined, { h: -78, s: 0.72, l: 0.62 });
  set('hiu_karang', 'hiu', 62, 'tail', 1.8, { m: [0.9, 0.98, 1.12] });
  set('megalodon', 'hiu', 110, 'tail', 2.6, { l: 0.9, m: [1.1, 0.98, 0.78] });

  const add = (id, name, rar, locs, kg, price, diff, desc, art, x) => {
    if (D.FI[id]) return;
    D.F(id, name, rar, locs, kg, price, diff, desc, { img: art }, x);
  };
  add('sebelah', 'Ikan Sebelah', 'common', 'teluk karang', [0.2, 1.5], 15, 2, 'Pipih seperti daun, dua matanya di satu sisi.', { a: 'sebelah', lw: 34, anim: 'tail', amp: 1 });
  add('simping', 'Kerang Simping', 'common', 'karang teluk', [0.05, 0.3], 12, 1, 'Cangkangnya bergaris seperti kipas.', { a: 'simping', lw: 22, anim: 'bob', amp: 0.5 }, { mv: 'float' });
  add('kerang_darah', 'Kerang Darah', 'common', 'teluk', [0.02, 0.15], 9, 1, 'Dagingnya merah, enak direbus sebentar.', { a: 'darah', lw: 22, anim: 'bob', amp: 0.4 }, { mv: 'float' });
  add('kepiting_malu', 'Kepiting Malu', 'uncommon', 'karang teluk', [0.2, 0.8], 48, 3, 'Menutup wajahnya dengan capit kalau dilihat.', { a: 'boxcrab', lw: 30, anim: 'flap', amp: 0.6 }, { mv: 'dart' });
  add('rajungan', 'Rajungan', 'uncommon', 'teluk', [0.15, 0.9], 58, 3, 'Biru berbintik, perenang paling lincah di antara kepiting.', { a: 'rajungan', lw: 40, anim: 'flap', amp: 0.9 }, { mv: 'dart' });
  add('sotong', 'Sotong', 'uncommon', 'teluk karang', [0.3, 3], 60, 3, 'Warnanya bisa berganti secepat kedipan mata.', { a: 'sotong', lw: 40, anim: 'tail', amp: 1.6 }, { mv: 'float' });
  add('kuwe', 'Ikan Kuwe', 'uncommon', 'teluk karang', [1, 8], 66, 4, 'Petarung kuat bergaris emas. Tarikannya keras.', { a: 'kuwe', lw: 46, anim: 'tail', amp: 1.5 }, { mv: 'dart' });
  add('kerapu_sunu', 'Kerapu Sunu', 'rare', 'karang', [1, 6], 250, 4, 'Merah menyala bertabur bintik. Primadona pasar ikan.', { a: 'grouper', lw: 46, anim: 'tail', amp: 1.3 });
  add('buntal_kotak', 'Buntal Kotak', 'rare', 'karang', [0.2, 1.5], 230, 4, 'Badannya persegi, berenang seperti kardus kecil.', { a: 'kotak', lw: 34, anim: 'tail', amp: 0.8 }, { mv: 'float' });
  add('ayam_ayam', 'Ayam-ayam Titan', 'rare', 'karang teluk', [1, 8], 260, 5, 'Giginya kuat, galak menjaga sarangnya.', { a: 'ayam', lw: 44, anim: 'tail', amp: 1.2 });
  add('mola', 'Mola-mola', 'epic', 'dalam karang', [200, 1200], 980, 6, 'Bulat raksasa yang suka berjemur di permukaan.', { a: 'mola', lw: 46, anim: 'bob', amp: 0.8 }, { mv: 'float' });
  add('tuna', 'Tuna Sirip Biru', 'epic', 'dalam teluk', [60, 300], 1200, 8, 'Torpedo laut dalam. Nilainya luar biasa.', { a: 'tuna', lw: 66, anim: 'tail', amp: 1.8 }, { mv: 'dart' });
  add('kepiting_raja', 'Kepiting Raja', 'epic', 'beku dalam', [1.5, 9], 1050, 6, 'Kaki panjang berduri dari perairan sedingin es.', { a: 'kingcrab', lw: 46, anim: 'flap', amp: 0.6 });
  add('hiu_putih', 'Hiu Putih', 'legendary', 'dalam', [600, 2000], 5400, 9, 'Penguasa samudra. Jangan sampai joranmu patah.', { a: 'hiu', lw: 84, anim: 'tail', amp: 2.2 }, { mv: 'dart' });
  // makhluk fantasi (paket "free")
  add('ikan_bintil', 'Ikan Bintil', 'uncommon', 'rawa teluk', [0.5, 3], 70, 3, 'Wajahnya selalu cemberut, punggungnya penuh benjolan.', { a: 'bintil', lw: 38, anim: 'tail', amp: 0.8 }, { mv: 'float' });
  add('ubur_kristal', 'Ubur-ubur Kristal', 'rare', 'teluk karang', [0.2, 2], 270, 4, 'Bening kebiruan dan berkilau kalau kena sinar.', { a: 'kristal', lw: 30, anim: 'bob', amp: 0.9 }, { mv: 'float' });
  add('pari_daun', 'Pari Daun', 'rare', 'rawa karang', [4, 25], 300, 5, 'Hijau seperti daun jatuh, meluncur pelan di air.', { a: 'manta', lw: 48, anim: 'flap', amp: 0.8 }, { mv: 'float' });
  add('naga_pita', 'Naga Pita Safir', 'epic', 'dalam karang', [2, 14], 1150, 7, 'Meliuk seperti pita biru di arus laut dalam.', { a: 'pita', lw: 56, anim: 'tail', amp: 2 });
  add('ikan_balon', 'Ikan Balon Udara', 'epic', 'langit', [0.3, 2], 990, 6, 'Terbang pelan digendong tiga gelembung.', { a: 'balon', lw: 30, anim: 'bob', amp: 1 }, { mv: 'float' });
  add('telur_samudra', 'Gugus Telur Samudra', 'epic', 'palung hampa', [1, 6], 1050, 5, 'Tiga butir berdenyut pelan. Jangan diketuk.', { a: 'gugus', lw: 32, anim: 'bob', amp: 0.5 }, { mv: 'float' });
  add('udang_naga', 'Udang Naga', 'legendary', 'karang dalam', [3, 18], 4600, 8, 'Berkumis panjang seperti naga, perutnya menyala biru.', { a: 'naga', lw: 52, anim: 'tail', amp: 1.4 }, { mv: 'dart' });
  add('pari_iblis', 'Pari Iblis', 'legendary', 'palung hampa', [100, 600], 6000, 9, 'Mata kuningnya menyala di palung paling gelap.', { a: 'iblis', lw: 72, anim: 'flap', amp: 1 });
  D.finalize();
})();
