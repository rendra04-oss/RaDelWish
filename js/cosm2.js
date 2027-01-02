/* RaDelWish MANIA — kosmetik imut (tahap 2): 60+ item baru (telinga hewan, pita, kigurumi, rok, sepatu, aura) dan gambarnya.
   Memakai kait C.ext dari cosm.js; semua gambar statis di-cache per ukuran kepala & arah supaya ringan. */
(function () {
  'use strict';
  const PA = window.PA, D = PA && PA.D, C = PA && PA.Cosm;
  if (!D || !C || !C.ext || !C.int) return;
  const { px, star, WINGS } = C.int;
  const OL = '#3a2434';

  /* ---------- data item baru ---------- */
  const bonus = (price, ex) => {
    const L = price < 3000 ? 0.01 : price < 7000 ? 0.015 : price < 13000 ? 0.02 : price < 25000 ? 0.03 : price < 40000 ? 0.04 : price < 60000 ? 0.055 : 0.07;
    return Object.assign({ luck: L }, ex || {});
  };
  function add(slot, id, n, price, lvl, d, o, ex, more) {
    if (D.COI[id]) return;
    const it = { id, slot, n, price, lvl, b: bonus(price, ex), d, cute: 1 };
    if (o) it.o = o;
    if (more) Object.assign(it, more);
    D.COSM.push(it); D.COI[id] = it;
  }
  // topi
  add('hat', 'telinga_kucing', 'Telinga Kucing', 4000, 2, 'Telinga kucing abu-abu yang menggemaskan.');
  add('hat', 'telinga_kelinci', 'Telinga Kelinci', 6000, 3, 'Telinga panjang berbulu putih.', null, { xp: 0.01 }, { ics: 1.12, icy: 5 });
  add('hat', 'telinga_beruang', 'Telinga Beruang', 6000, 3, 'Telinga bulat cokelat yang lembut.');
  add('hat', 'pita_besar', 'Pita Besar', 5000, 2, 'Pita merah muda raksasa di atas kepala.');
  add('hat', 'mahkota_bunga', 'Mahkota Bunga', 12000, 5, 'Rangkaian bunga warna-warni.', null, { xp: 0.015 });
  add('hat', 'topi_stroberi', 'Topi Stroberi', 9000, 4, 'Manis, merah, dan berbiji.');
  add('hat', 'topi_jamur', 'Topi Jamur', 11000, 5, 'Tudung jamur merah berbintik putih.');
  add('hat', 'topi_bebek', 'Topi Bebek', 14000, 6, 'Bebek kuning kecil duduk di kepalamu.');
  add('hat', 'topi_koki', 'Topi Koki', 16000, 7, 'Putih mengembang, siap masak ikan.', null, { val: 0.01 }, { ics: 1.3, icy: 3 });
  add('hat', 'topi_tidur', 'Topi Tidur', 8000, 4, 'Topi tidur biru dengan pompom putih.');
  add('hat', 'baret', 'Baret Merah', 10000, 5, 'Gaya seniman di tepi danau.');
  // wajah
  add('face', 'pipi', 'Pipi Merona', 1500, 1, 'Rona merah muda di kedua pipi.');
  add('face', 'kumis_kucing', 'Kumis Kucing', 3500, 2, 'Tiga helai kumis di tiap pipi.');
  add('face', 'kacamata_bulat', 'Kacamata Bulat', 5000, 3, 'Bingkai emas bulat yang manis.', null, { xp: 0.01 });
  add('face', 'plester', 'Plester Imut', 2000, 1, 'Plester kecil di pipi, tanda pemberani.');
  add('face', 'bintang_pipi', 'Bintang Pipi', 3000, 2, 'Stiker bintang kuning di pipi.');
  // punggung
  add('back', 'ransel_beruang', 'Ransel Beruang', 12000, 6, 'Ransel beruang dengan telinga bulat.');
  add('back', 'ransel_kelinci', 'Ransel Kelinci', 12000, 6, 'Ransel kelinci bertelinga panjang.');
  add('back', 'sayap_mungil', 'Sayap Mungil', 35000, 10, 'Sayap pastel kecil yang mengepak pelan.', null, { speed: 0.02 });
  add('back', 'balon_hati', 'Balon Hati', 18000, 8, 'Balon hati yang melayang di belakangmu.');
  add('back', 'ekor_kucing', 'Ekor Kucing', 8000, 4, 'Ekor yang bergoyang-goyang.');
  // aura
  add('aura', 'cinta', 'Cincin Cinta', 15000, 7, 'Hati-hati kecil mengitari kakimu.');
  add('aura', 'gelembung', 'Cincin Gelembung', 12000, 5, 'Gelembung sabun naik perlahan.');
  add('aura', 'bunga', 'Cincin Bunga', 18000, 8, 'Bunga-bunga mekar di sekelilingmu.');
  add('aura', 'bintang_kecil', 'Bintang Kecil', 30000, 12, 'Bintang mungil berputar dan berkelip.');
  add('aura', 'kupu_aura', 'Kupu-kupu Menari', 55000, 16, 'Kupu-kupu pastel beterbangan.');
  // baju
  add('top', 'kaos_stroberi', 'Kaos Stroberi', 1800, 1, 'Putih krem dengan bintik stroberi.', { c: '#fff2f6', c2: '#ff5a7a', pat: 'dots', c3: '#ffc0d0' });
  add('top', 'kaos_garis', 'Kaos Garis Biru', 2200, 1, 'Garis-garis biru ala pelaut.', { c: '#ffffff', c2: '#4a7ad8', pat: 'stripe' });
  add('top', 'kaos_kucing', 'Kaos Kucing', 2800, 2, 'Ada gambar kepala kucing di dada.', { c: '#ffe6a8', c2: '#7a4a28', pat: 'cat' });
  add('top', 'kaos_hati', 'Kaos Hati', 3200, 2, 'Hati merah muda kecil di depan.', { c: '#ffc8dc', c2: '#ff4a7a', pat: 'heart' });
  add('top', 'daster', 'Daster Bunga', 6000, 3, 'Daster adem bermotif bunga.', { outfit: 'daster', c: '#ffd8e4', c2: '#ff7aa0', pat: 'floral', c3: '#ffffff' });
  add('top', 'sweater_krem', 'Sweater Krem', 7000, 4, 'Rajutan hangat warna susu.', { c: '#f4e4c8', c2: '#c8a070', pat: 'stripe' });
  add('top', 'piyama_bintang', 'Piyama Bintang', 9000, 5, 'Biru malam bertabur bintang.', { c: '#6a7ae0', c2: '#ffe27a', pat: 'star', c3: '#ffffff' });
  add('top', 'overall_denim', 'Overall Denim', 10000, 5, 'Kaos kuning dengan overall biru.', { outfit: 'overall', c: '#ffe27a', c2: '#fff4b0', bib: '#4a72b8' });
  add('top', 'batik', 'Kemeja Batik', 14000, 8, 'Motif batik cokelat keemasan.', { c: '#8a5a2a', c2: '#f0d090', pat: 'batik', c3: '#3a2414' }, { val: 0.01 });
  add('top', 'koko', 'Baju Koko', 12000, 7, 'Putih bersih, rapi, dan sopan.', { outfit: 'jacket', c: '#f4f4ec', c2: '#c8c0a0' });
  add('top', 'jas_hujan', 'Jas Hujan Kuning', 11000, 6, 'Anti basah saat gerimis di danau.', { outfit: 'hoodie', c: '#ffd23a', c2: '#fff0a0' });
  add('top', 'jaket_ojol', 'Jaket Hijau', 18000, 9, 'Jaket hijau tebal yang gagah.', { outfit: 'jacket', c: '#2aa84a', c2: '#0a5a2a' }, { speed: 0.01 });
  add('top', 'maid', 'Seragam Maid', 22000, 10, 'Hitam putih dengan pita manis.', { outfit: 'maid', c: '#2a2a3a', c2: '#ffffff', acc: ['ribbon'] });
  add('top', 'lolita', 'Gaun Lolita', 26000, 12, 'Gaun mengembang warna permen.', { outfit: 'lolita', c: '#ffc8e4', c2: '#ffffff', acc: ['ribbon'] });
  add('top', 'kebaya', 'Kebaya Pink', 30000, 13, 'Kebaya anggun dengan sulam bunga.', { outfit: 'kimono', c: '#ffa8c8', c2: '#f0c040', pat: 'floral', c3: '#ffffff' }, { xp: 0.02 });
  const KG = [
    ['beruang', 'Kigurumi Beruang', 20000, 6, '#a8703c', '#f4e0b8', 'Hangat dan empuk seperti beruang madu.'],
    ['kucing', 'Kigurumi Kucing', 20000, 6, '#f0a040', '#ffffff', 'Berkerudung kucing oranye bergaris.'],
    ['kelinci', 'Kigurumi Kelinci', 24000, 7, '#fff0f4', '#ffb0c8', 'Telinga panjang yang berayun-ayun.'],
    ['bebek', 'Kigurumi Bebek', 26000, 8, '#ffd84a', '#ff9a2a', 'Kwek kwek! Lengkap dengan paruh.'],
    ['panda', 'Kigurumi Panda', 32000, 9, '#f4f4f8', '#2a2a38', 'Hitam putih, bulat, dan lucu.'],
    ['katak', 'Kigurumi Katak', 36000, 10, '#8ad048', '#f4fcc8', 'Dua mata besar menonjol di atas.'],
    ['dino', 'Kigurumi Dino', 48000, 12, '#58c878', '#f0c850', 'Duri-duri kecil di sepanjang kepala.'],
    ['hiu', 'Kigurumi Hiu', 70000, 16, '#6a8ab8', '#f0f4fa', 'Sirip di atas kepala dan gigi mungil.'],
  ];
  KG.forEach(([k, n, p, l, c, c2, d]) => add('top', 'kigu_' + k, n, p, l, d, { outfit: 'hoodie', c, c2, hood: k }, k === 'hiu' ? { mut: 0.01 } : null));
  // celana & rok
  add('pants', 'rok_tutu', 'Rok Tutu', 8000, 4, 'Rok balet berlapis seperti permen kapas.', { legs: 'skirt', sk: 'tutu', c: '#ffb0d8', c2: '#ffffff' });
  add('pants', 'rok_polkadot', 'Rok Polkadot', 5000, 3, 'Titik-titik putih di atas merah muda.', { legs: 'skirt', c: '#ff6a8a', c2: '#ffffff', pat: 'dots' });
  add('pants', 'rok_kotak', 'Rok Kotak-kotak', 6500, 3, 'Kotak-kotak ala seragam.', { legs: 'skirt', c: '#d04a5a', c2: '#ffd0d8', pat: 'check' });
  add('pants', 'rok_panjang', 'Rok Panjang', 9000, 5, 'Jatuh anggun sampai ke betis.', { legs: 'skirt', sk: 'long', c: '#8a7ae0', c2: '#e8e0ff' });
  add('pants', 'celana_piyama', 'Celana Piyama', 4500, 2, 'Longgar dan nyaman untuk tidur.', { legs: 'long', c: '#8a9af0' });
  add('pants', 'pendek_mint', 'Celana Pendek Mint', 2500, 1, 'Segar seperti es krim mint.', { legs: 'short', c: '#7ae8c0' });
  add('pants', 'jeans_pink', 'Jeans Pink', 5500, 3, 'Denim merah muda yang ceria.', { legs: 'long', c: '#ff8ab8' });
  add('pants', 'celana_batik', 'Celana Batik', 12000, 7, 'Kain batik cokelat tua.', { legs: 'long', c: '#7a4a28' });
  // sepatu
  add('shoes', 'sepatu_pita', 'Sepatu Pita', 3500, 1, 'Sepatu merah muda yang manis.', { st: 'plain', c: '#ff9ac0' });
  add('shoes', 'boots_hujan', 'Boots Hujan', 8000, 4, 'Kuning tinggi, aman dari genangan.', { st: 'tall', c: '#ffd23a' });
  add('shoes', 'sandal_bunga', 'Sandal Bunga', 2800, 1, 'Sandal ringan berwarna permen.', { st: 'sandal', c: '#ff8ab8' });
  add('shoes', 'sepatu_mint', 'Sneaker Mint', 4500, 2, 'Hijau mint yang segar.', { st: 'sneaker', c: '#7ae8c0' });
  add('shoes', 'sepatu_lavender', 'Sneaker Lavender', 4500, 2, 'Ungu muda yang lembut.', { st: 'sneaker', c: '#b898f0' });
  add('shoes', 'boots_bulu', 'Boots Bulu', 22000, 9, 'Berbulu krem, empuk di setiap langkah.', { st: 'boot', c: '#e8cfa8' });

  /* ---------- alat gambar ---------- */
  const sc = {}; // cache gambar statis
  function stat(g, key, hx, ty, hw, dir, fn) {
    const k = key + ':' + hw + ':' + dir; let cv = sc[k];
    if (!cv) { cv = sc[k] = document.createElement('canvas'); cv.width = 48; cv.height = 48; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; fn(c, 24, 24, hw, dir); }
    g.drawImage(cv, Math.round(hx) - 24, Math.round(ty) - 24);
  }
  const side = (d) => d === 2 || d === 3;
  const mx = (x, w, d) => (d === 3 ? -x - w : x); // cermin posisi saat menghadap kanan
  function put(c, X, Y, rows, pal, flip) { // sprite ASCII; '.' = kosong
    const w = rows[0].length;
    rows.forEach((r, j) => { for (let i = 0; i < w; i++) { const ch = r[flip ? w - 1 - i : i], col = pal[ch]; if (col && ch !== '.') { c.fillStyle = col; c.fillRect(X + i, Y + j, 1, 1); } } });
  }
  function pe(c, cx, cy, rx, ry, col) { // elips piksel
    c.fillStyle = col;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      const dy = (y + 0.5 - cy) / ry; if (dy * dy > 1) continue;
      const dx = rx * Math.sqrt(1 - dy * dy), x0 = Math.round(cx - dx), x1 = Math.round(cx + dx);
      if (x1 > x0) c.fillRect(x0, y, x1 - x0, 1);
    }
  }
  const peo = (c, cx, cy, rx, ry, col, ol) => { pe(c, cx, cy, rx + 1, ry + 1, ol); pe(c, cx, cy, rx, ry, col); };
  function blob(c, ox, oy, rows, col, hi, ol, dk) { // bentuk dari baris [y,x0,x1) + garis tepi otomatis
    const set = {};
    rows.forEach(([y, a, b]) => { for (let x = a; x < b; x++) set[y + ',' + x] = 1; });
    const has = (x, y) => set[y + ',' + x];
    rows.forEach(([y, a, b]) => {
      for (let x = a; x < b; x++) {
        let col2 = col;
        if (!has(x - 1, y) || !has(x + 1, y) || !has(x, y - 1) || !has(x, y + 1)) col2 = ol;
        else if (hi && !has(x, y - 2)) col2 = hi;
        else if (dk && !has(x, y + 2)) col2 = dk;
        px(c, ox + x, oy + y, 1, 1, col2);
      }
    });
  }
  const mir = (rows) => rows.map(([y, a, b]) => [y, -b, -a]); // cermin bentuk blob
  function line(c, pts, col, th) { // garis tebal dari titik-titik
    pts.forEach(([x, y]) => px(c, x - (th >> 1), y - (th >> 1), th, th, col));
  }

  /* ---------- topi ---------- */
  const H = C.ext.hat;
  function earPair(id, rows, pal, farPal, top, inset) {
    const w = rows[0].length;
    H[id] = (g, _id, hx, ty, hw, t, dir) => stat(g, id, hx, ty, hw, dir, (c, ox, oy, h2, d) => {
      const k = Math.max(h2, 7), y = oy + top;
      if (!side(d)) { put(c, ox - (k + 1 - inset), y, rows, pal); put(c, ox + (k + 1 - inset) - w, y, rows, pal, true); }
      else { put(c, ox + mx(0, w, d), y, rows, farPal); put(c, ox + mx(-4, w, d), y, rows, pal); }
    });
  }
  earPair('telinga_kucing', ['...o...', '..oao..', '.oapao.', '.oapao.', 'oaaaaao', 'ooooooo'],
    { o: OL, a: '#dcdce8', p: '#ffb0c4' }, { o: OL, a: '#b4b4c8', p: '#e890a8' }, -2, 0);
  earPair('telinga_beruang', ['.oooo.', 'oaaaao', 'oappao', 'oappao', 'oooooo'],
    { o: OL, a: '#b8814e', p: '#f6d6b0' }, { o: OL, a: '#946334', p: '#d8b890' }, -1, 1);
  earPair('telinga_kelinci', ['.ooo.', 'oaaao', 'oapao', 'oapao', 'oapao', 'oapao', 'oaaao', 'oaaao', 'ooooo'],
    { o: OL, a: '#fbf6fc', p: '#ffb6cc' }, { o: OL, a: '#d8d0e0', p: '#e898b0' }, -5, 2);

  H.pita_besar = (g, id, hx, ty, hw, t, dir) => stat(g, id, hx, ty, hw, dir, (c, ox, oy, h2, d) => {
    const A = '#ff6aa8', B = '#ffb0d0', Dk = '#c8407c', sd = side(d), rx = sd ? 2.6 : 3.7, off = sd ? 3.4 : 5.4, cy = oy - 2, ry = 3.2;
    peo(c, ox - off, cy, rx, ry, A, OL); peo(c, ox + off, cy, rx, ry, A, OL);
    px(c, ox - off - 1, cy - 2, 2, 1, B); px(c, ox + off - 1, cy - 2, 2, 1, B);
    px(c, ox - off + 1, cy + 1, 1, 1, Dk); px(c, ox + off - 2, cy + 1, 1, 1, Dk);
    px(c, ox - 2, cy - 2, 4, 5, OL); px(c, ox - 1, cy - 1, 2, 3, Dk); px(c, ox - 1, cy - 1, 1, 1, A);
    if (!sd) { px(c, ox - 3, cy + 3, 2, 3, OL); px(c, ox - 2, cy + 3, 1, 2, A); px(c, ox + 1, cy + 3, 2, 3, OL); px(c, ox + 1, cy + 3, 1, 2, A); }
  });

  H.mahkota_bunga = (g, id, hx, ty, hw, t, dir) => stat(g, id, hx, ty, hw, dir, (c, ox, oy, h2, d) => {
    const sd = side(d), FL = [['#ff7aa8', '#a8325e'], ['#ffffff', '#8a90b0'], ['#ffd84a', '#b8800c'], ['#c8a0ff', '#6a48a8'], ['#ff9a6a', '#b04a20']];
    const FR = ['..o..', '.oao.', 'oayao', '.oao.', '..o..'];
    const pts = [];
    for (let i = -2; i <= 2; i++) pts.push([Math.round(sd ? i * 3.2 + (d === 2 ? 2 : -2) : i * 4.6), Math.round(oy + 1.5 + i * i * (sd ? 0.5 : 0.7))]);
    for (let i = -3; i <= 3; i++) { const x = Math.round(sd ? i * 2.2 + (d === 2 ? 2 : -2) : i * 3.4 - 1), y = Math.round(oy + 3 + (i * i) * (sd ? 0.3 : 0.45)); if (i % 2) { px(c, ox + x - 1, y, 3, 2, '#2a6a30'); px(c, ox + x - 1, y, 3, 1, '#4ab85a'); } }
    pts.forEach(([x, y], i) => {
      const [col, dk] = FL[i], mid = col === '#ffd84a' ? '#ff8a1a' : '#ffd84a';
      put(c, ox + x - 2, y - 2, FR, { o: dk, a: col, y: mid });
    });
  });

  H.topi_stroberi = (g, id, hx, ty, hw, t, dir) => stat(g, id, hx, ty, hw, dir, (c, ox, oy, h2) => {
    const K = Math.max(h2, 7);
    blob(c, ox, oy, [[-3, -3, 3], [-2, -5, 5], [-1, -7, 7], [0, -K, K], [1, -K - 1, K + 1], [2, -K - 1, K + 1], [3, -K, K]], '#f04458', '#ff7a88', '#6a1a2a', '#c02a40');
    [[-5, 0], [-1, -1], [3, 0], [6, 1], [-3, 2], [1, 2], [-7, 2], [4, 3]].forEach(([x, y]) => { px(c, ox + x, oy + y, 1, 1, '#ffe27a'); });
    blob(c, ox, oy, [[-6, -5, -3], [-6, -1, 1], [-6, 3, 5], [-5, -5, 5], [-4, -5, 5], [-3, -4, 4]], '#4ab85a', '#7ae088', '#1a4a2a', '#2a8a3a');
  });

  H.topi_jamur = (g, id, hx, ty, hw, t, dir) => stat(g, id, hx, ty, hw, dir, (c, ox, oy, h2) => {
    const K = Math.max(h2, 7);
    blob(c, ox, oy, [[-5, -3, 3], [-4, -6, 6], [-3, -8, 8], [-2, -K - 1, K + 1], [-1, -K - 2, K + 2], [0, -K - 2, K + 2], [1, -K - 2, K + 2]], '#e84a3c', '#ff7a6a', '#5a1818', '#b02a2a');
    blob(c, ox, oy, [[2, -K - 1, K + 1], [3, -K, K]], '#f4e0c0', null, '#5a1818', '#c8a888');
    pe(c, ox - 5, oy - 2.5, 2.2, 1.7, '#ffffff'); pe(c, ox + 2, oy - 3.5, 2.4, 1.8, '#ffffff'); pe(c, ox + 7, oy - 0.5, 1.8, 1.4, '#ffffff'); pe(c, ox - 1, oy - 0.2, 1.6, 1.2, '#ffffff'); pe(c, ox - 8, oy + 0.2, 1.3, 1, '#ffffff');
  });

  H.topi_bebek = (g, id, hx, ty, hw, t, dir) => stat(g, id, hx, ty, hw, dir, (c, ox, oy, h2, d) => {
    const K = Math.max(h2, 7) - 1, sd = side(d), fs = d === 2 ? -1 : 1;
    blob(c, ox, oy, [[-4, -3, 3], [-3, -5, 5], [-2, -7, 7], [-1, -K, K], [0, -K - 1, K + 1], [1, -K - 1, K + 1], [2, -K - 1, K + 1], [3, -K, K]], '#ffd84a', '#fff098', '#8a6a10', '#e0b028');
    if (d === 0) {
      px(c, ox - 4, oy - 1, 1, 2, '#2a2030'); px(c, ox + 3, oy - 1, 1, 2, '#2a2030'); px(c, ox - 4, oy - 1, 1, 1, '#ffffff'); px(c, ox + 3, oy - 1, 1, 1, '#ffffff');
      blob(c, ox, oy, [[3, -4, 4], [4, -4, 4], [5, -3, 3]], '#ff9a2a', '#ffc06a', '#8a4a10', '#d87010');
    } else if (sd) {
      px(c, ox + fs * 3 - (fs < 0 ? 0 : 0), oy - 1, 1, 2, '#2a2030');
      const rows = fs < 0 ? [[1, -12, -6], [2, -12, -6], [3, -11, -7]] : [[1, 6, 12], [2, 6, 12], [3, 7, 11]];
      blob(c, ox, oy, rows, '#ff9a2a', '#ffc06a', '#8a4a10', '#d87010');
    } else { px(c, ox - 1, oy - 6, 2, 2, '#ffd84a'); px(c, ox, oy - 7, 1, 1, '#ffd84a'); }
  });

  H.topi_koki = (g, id, hx, ty, hw, t, dir) => stat(g, id, hx, ty, hw, dir, (c, ox, oy, h2) => {
    const K = Math.max(h2, 7) - 1;
    blob(c, ox, oy, [[-9, -4, 4], [-8, -6, 6], [-7, -8, 8], [-6, -9, 9], [-5, -9, 9], [-4, -9, 9], [-3, -9, 9], [-2, -8, 8], [-1, -K, K], [0, -K, K], [1, -K, K], [2, -K, K], [3, -K, K]], '#ffffff', null, '#4a4a6a', '#e4eaf6');
    [-4, 0, 4].forEach((x) => px(c, ox + x, oy + 0, 1, 3, '#dfe6f4'));
    px(c, ox - 3, oy - 9, 1, 3, '#c8d0e4'); px(c, ox + 3, oy - 9, 1, 3, '#c8d0e4');
    px(c, ox - 7, oy - 5, 2, 1, '#e4eaf6'); px(c, ox + 5, oy - 5, 2, 1, '#e4eaf6');
  });

  H.topi_tidur = (g, id, hx, ty, hw, t, dir) => stat(g, id, hx, ty, hw, dir, (c, ox, oy, h2, d) => {
    const K = Math.max(h2, 7), sd = side(d), sg = d === 3 ? -1 : d === 2 ? 1 : (d === 1 ? -1 : 1);
    const tail = [[2, -4], [4, -5], [6, -5], [8, -4], [9, -2], [10, 1], [10, 4], [10, 6]];
    tail.forEach(([x, y]) => { const X = sd ? sg * (x * 0.75 + 1) : x * sg; px(c, ox + X - 2, oy + y - 2, 5, 5, '#2a3a78'); });
    tail.forEach(([x, y]) => { const X = sd ? sg * (x * 0.75 + 1) : x * sg; px(c, ox + X - 1, oy + y - 1, 3, 3, '#7a9af0'); });
    tail.forEach(([x, y]) => { const X = sd ? sg * (x * 0.75 + 1) : x * sg; px(c, ox + X - 1, oy + y - 1, 1, 1, '#a8c0ff'); });
    const ex = sd ? sg * (10 * 0.75 + 1) : 10 * sg;
    peo(c, ox + ex, oy + 8, 2.6, 2.6, '#ffffff', '#2a3a78');
    blob(c, ox, oy, [[-2, -4, 4], [-1, -6, 6], [0, -K, K], [1, -K, K], [2, -K - 1, K + 1], [3, -K - 1, K + 1]], '#7a9af0', '#a8c0ff', '#2a3a78', '#5a78d8');
    blob(c, ox, oy, [[2, -K - 1, K + 1], [3, -K - 1, K + 1]], '#ffffff', null, '#2a3a78', '#dfe6f4');
    [[-3, 0], [2, -1], [5, 1], [-6, 1]].forEach(([x, y]) => px(c, ox + x, oy + y, 1, 1, '#ffe27a'));
  });

  H.baret = (g, id, hx, ty, hw, t, dir) => stat(g, id, hx, ty, hw, dir, (c, ox, oy, h2, d) => {
    const sd = side(d), rx = sd ? 7 : 9, cxo = sd ? (d === 2 ? 2 : -2) : 1;
    peo(c, ox + cxo, oy - 1, rx, 3.4, '#d84a5a', '#5a1020');
    px(c, ox + cxo - rx + 1, oy + 1, rx * 2 - 1, 1, '#a02a3a');
    px(c, ox + cxo - rx + 3, oy - 3, rx - 1, 1, '#ff7a88');
    px(c, ox + cxo, oy - 6, 2, 2, '#a02a3a'); px(c, ox + cxo, oy - 6, 1, 1, '#ff7a88');
  });

  /* ---------- wajah ---------- */
  const F = C.ext.face;
  const P = (g, x, y, w, h, c) => px(g, x, y, w, h, c);
  F.pipi = (g, id, cx, ey, dir, t) => {
    const blush = (x, y) => { P(g, x + 1, y, 2, 1, '#ffa0bc'); P(g, x, y + 1, 4, 1, '#ff7a9c'); P(g, x + 1, y + 2, 2, 1, '#ff9ab4'); };
    if (dir === 0) { blush(cx - 7, ey + 2); blush(cx + 3, ey + 2); } else blush(dir === 2 ? cx - 8 : cx + 4, ey + 2);
  };
  F.kumis_kucing = (g, id, cx, ey, dir, t) => {
    const col = '#5a4658', W = (x, y, w) => P(g, x, y, w, 1, col);
    if (dir === 0) { W(cx - 9, ey + 1, 3); W(cx - 10, ey + 3, 4); W(cx - 9, ey + 5, 3); W(cx + 6, ey + 1, 3); W(cx + 6, ey + 3, 4); W(cx + 6, ey + 5, 3); }
    else { const x = dir === 2 ? cx - 10 : cx + 7; W(x, ey + 1, 3); W(x - (dir === 2 ? 1 : -1), ey + 3, 4); W(x, ey + 5, 3); }
  };
  F.kacamata_bulat = (g, id, cx, ey, dir, t) => {
    const ring = (x, y) => {
      const rows = ['.oooo.', 'o....o', 'o....o', 'o....o', 'o....o', '.oooo.'];
      rows.forEach((r, j) => { for (let i = 0; i < 6; i++) if (r[i] === 'o') P(g, x + i, y + j, 1, 1, '#d8a030'); });
      P(g, x + 1, y + 1, 1, 1, '#fff0a0'); P(g, x + 2, y, 1, 1, '#fff0a0');
      g.save(); g.globalAlpha = 0.18; P(g, x + 1, y + 1, 4, 4, '#a8d8ff'); g.restore();
    };
    if (dir === 0) { ring(cx - 7, ey - 2); ring(cx + 1, ey - 2); P(g, cx - 1, ey, 2, 1, '#d8a030'); P(g, cx - 8, ey, 1, 1, '#d8a030'); P(g, cx + 7, ey, 1, 1, '#d8a030'); }
    else { const sx = dir === 2 ? cx - 8 : cx + 3; ring(dir === 2 ? sx - 1 : sx, ey - 2); P(g, dir === 2 ? sx + 5 : sx - 4, ey, 4, 1, '#d8a030'); }
  };
  F.plester = (g, id, cx, ey, dir, t) => {
    const x = dir === 0 ? cx + 2 : dir === 2 ? cx - 8 : cx + 3, y = ey + 2;
    P(g, x, y, 6, 3, '#f6d6a8'); P(g, x, y, 6, 1, '#fff0d0'); P(g, x + 2, y, 2, 3, '#e8b878'); P(g, x + 2, y + 1, 1, 1, '#c89858'); P(g, x, y + 2, 6, 1, '#e8c090');
  };
  F.bintang_pipi = (g, id, cx, ey, dir, t) => {
    const x = dir === 0 ? cx + 5 : dir === 2 ? cx - 7 : cx + 5, y = ey + 3;
    P(g, x, y - 2, 1, 1, '#ffd84a'); P(g, x - 1, y - 1, 3, 1, '#ffd84a'); P(g, x - 2, y, 5, 1, '#ffd84a'); P(g, x - 1, y + 1, 3, 1, '#ffd84a'); P(g, x - 2, y + 2, 1, 1, '#ffd84a'); P(g, x + 2, y + 2, 1, 1, '#ffd84a');
    P(g, x, y, 1, 1, '#fff6b0'); if (Math.sin(t * 5) > 0.6) P(g, x + 3, y - 3, 1, 1, '#ffffff');
  };

  /* ---------- punggung ---------- */
  const B = C.ext.back;
  function packBody(c, ox, oy, d, col, hi, dk, ol) { // badan ransel: depan/belakang lebar, samping sempit
    if (side(d)) {
      const rows = [[4, 3, 9], [5, 2, 11], [6, 2, 12], [7, 2, 12], [8, 2, 12], [9, 2, 12], [10, 2, 12], [11, 2, 12], [12, 2, 12], [13, 2, 12], [14, 2, 12], [15, 2, 11], [16, 3, 10], [17, 4, 9]];
      blob(c, ox, oy, d === 2 ? rows : mir(rows), col, hi, ol, dk);
    } else {
      const rows = [[4, -6, 6], [5, -8, 8], [6, -9, 9], [7, -9, 9], [8, -9, 9], [9, -9, 9], [10, -9, 9], [11, -9, 9], [12, -9, 9], [13, -9, 9], [14, -9, 9], [15, -8, 8], [16, -7, 7], [17, -5, 5]];
      blob(c, ox, oy, rows, col, hi, ol, dk);
    }
  }
  B.ransel_beruang = (g, id, cx, cy, dir, t) => stat(g, id, cx, cy, 0, dir, (c, ox, oy, h2, d) => {
    const sd = side(d), eo = sd ? (d === 2 ? 7 : -7) : 0;
    const ear = (x) => { peo(c, ox + x, oy + 4.5, 2.6, 2.4, '#b07a48', '#3a2010'); pe(c, ox + x, oy + 5, 1.2, 1, '#f6d6b0'); };
    if (sd) ear(eo + (d === 2 ? 2 : -2)); else { ear(-7.5); ear(7.5); }
    packBody(c, ox, oy, d, '#b07a48', '#d09a64', '#8a5a30', '#3a2010');
    if (d === 1) {
      px(c, ox - 4, oy + 8, 2, 2, '#2a2030'); px(c, ox + 2, oy + 8, 2, 2, '#2a2030'); px(c, ox - 4, oy + 8, 1, 1, '#ffffff'); px(c, ox + 2, oy + 8, 1, 1, '#ffffff');
      pe(c, ox, oy + 11.5, 3.4, 2.6, '#f6d6b0'); px(c, ox - 1, oy + 10, 2, 1, '#2a2030'); px(c, ox, oy + 12, 1, 1, '#8a5a40');
      px(c, ox - 9, oy + 5, 1, 1, '#d09a64');
    } else if (!sd) { px(c, ox - 3, oy + 14, 6, 2, '#8a5a30'); px(c, ox - 1, oy + 15, 2, 1, '#e8c870'); }
  });
  B.ransel_kelinci = (g, id, cx, cy, dir, t) => stat(g, id, cx, cy, 0, dir, (c, ox, oy, h2, d) => {
    const sd = side(d), W = '#fbf6fc', Pk = '#ffb6cc', O2 = '#5a3a58';
    const ears = sd ? [d === 2 ? 1 : -1] : [-1, 1];
    ears.forEach((sg) => { // telinga lemas: naik sedikit lalu terkulai ke samping
      const pts = [];
      for (let i = 0; i <= 12; i++) { const u = i / 12, k = sd ? 0.55 : 1; pts.push([Math.round(ox + sg * (6 + 8 * u) * k + (sd ? sg * 1 : 0)), Math.round(oy + 4 - 18 * u + 20 * u * u)]); }
      pts.forEach(([x, y]) => px(c, x - 2, y - 2, 5, 5, O2)); pts.forEach(([x, y]) => px(c, x - 1, y - 1, 3, 3, W)); pts.forEach(([x, y], i) => { if (i > 1 && i < 11) px(c, x, y, 1, 1, Pk); });
    });
    packBody(c, ox, oy, d, W, '#ffffff', '#e4d8ec', O2);
    if (d === 1) {
      px(c, ox - 4, oy + 8, 2, 2, '#2a2030'); px(c, ox + 2, oy + 8, 2, 2, '#2a2030'); px(c, ox - 4, oy + 8, 1, 1, '#ffffff'); px(c, ox + 2, oy + 8, 1, 1, '#ffffff');
      px(c, ox - 1, oy + 11, 2, 1, Pk); px(c, ox, oy + 12, 1, 1, '#8a5a70'); px(c, ox - 7, oy + 10, 2, 1, '#ffc0d4'); px(c, ox + 5, oy + 10, 2, 1, '#ffc0d4');
    } else if (!sd) { px(c, ox - 3, oy + 14, 6, 2, '#e4d8ec'); px(c, ox - 1, oy + 15, 2, 1, Pk); }
  });
  WINGS.sayap_mungil = { fans: [{ n: 5, a0: -70, a1: -8, L: 19, w: 5 }, { n: 3, a0: 16, a1: 46, L: 13, w: 4 }], cols: ['#ffe6f4', '#d6ecff', '#fff4c0'], edge: '#ffffff', out: '#9a78b8', glow: '#ffb8e8', mem: '#fff0fa', sparkle: true };

  B.balon_hati = (g, id, cx, cy, dir, t) => {
    const sw = Math.sin(t * 1.6) * 2, bob = Math.sin(t * 2.1) * 1.4, bx = cx + (dir === 2 ? 11 : dir === 3 ? -11 : 11) + sw, by = cy - 14 + bob;
    // tali
    const x0 = cx + (dir === 2 ? 5 : dir === 3 ? -5 : 6), y0 = cy + 14;
    g.fillStyle = '#6a5a70';
    for (let i = 0; i <= 14; i++) { const u = i / 14; g.fillRect(Math.round(x0 + (bx - x0) * u + Math.sin(u * 3 + t * 2) * 1.2), Math.round(y0 + (by + 5 - y0) * u), 1, 1); }
    const rows = ['.oooo...oooo.', 'oaaaaooaaaaao', 'oabbaaaaaaaao', 'oabaaaaaaaaao', 'oaaaaaaaaaaao', '.oaaaaaaaaao.', '..oaaaaaaao..', '...oaaaaao...', '....oaaao....', '.....oao.....', '......o......'];
    const pal = { o: '#7a1a3a', a: '#ff5a8a', b: '#ffc0d4' };
    const X = Math.round(bx - 6), Y = Math.round(by - 5);
    rows.forEach((r, j) => { for (let i = 0; i < 13; i++) { const ch = r[i]; if (ch === '.') continue; let col = pal[ch]; if (ch === 'a' && (r[i + 1] === 'o' || (rows[j + 1] && rows[j + 1][i] === 'o'))) col = '#e03a6a'; g.fillStyle = col; g.fillRect(X + i, Y + j, 1, 1); } });
    px(g, X + 5, Y + 11, 3, 1, '#c82a58');
  };

  B.ekor_kucing = (g, id, cx, cy, dir, t) => {
    const wag = Math.sin(t * 3.2), sd = side(dir);
    const sg = dir === 2 ? 1 : dir === 3 ? -1 : 1;
    const pts = []; // titik tengah ekor
    for (let i = 0; i <= 13; i++) {
      const u = i / 13;
      let x, y;
      if (dir === 1) { x = cx + Math.sin(u * 3.1 + wag * 0.6) * (3 + u * 5); y = cy + 16 - u * 17; }
      else if (sd) { x = cx + sg * (4 + u * 9 + Math.sin(u * 3) * 2 + wag * u * 2); y = cy + 15 - u * 15 + u * u * 2; }
      else { x = cx + 5 + Math.sin(u * 3.3 + wag * 0.5) * 3 + u * 5 + wag * u * 1.5; y = cy + 16 - u * 17; }
      pts.push([Math.round(x), Math.round(y)]);
    }
    pts.forEach(([x, y]) => px(g, x - 2, y - 2, 4, 4, '#4a2a18'));
    pts.forEach(([x, y], i) => px(g, x - 1, y - 1, 2, 2, i > 10 ? '#fff4e8' : i % 4 === 3 ? '#b86a28' : '#f0a040'));
  };

  /* ---------- aura ---------- */
  const A = C.ext.aura;
  function glow(g, gx, gy, col, rx, ry, a) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const cy = gy - 14, rX = Math.max(12, rx * 0.72), rY = Math.max(17, ry * 2.1);
    const gr = g.createRadialGradient(gx, cy, 2, gx, cy, rY); gr.addColorStop(0, col + (a || '55')); gr.addColorStop(1, col + '00');
    g.fillStyle = gr; g.beginPath(); g.ellipse(gx, cy, rX, rY, 0, 0, 6.2832); g.fill(); g.restore();
  }
  const heartCv = {};
  function heart(g, x, y, col, big) {
    const k = col + (big ? 'b' : 's'); let cv = heartCv[k];
    if (!cv) {
      const rows = big ? ['.oo.oo.', 'oaaoaao', 'oaaaaao', '.oaaao.', '..oao..', '...o...'] : ['.a.a.', 'aaaaa', '.aaa.', '..a..'];
      cv = heartCv[k] = document.createElement('canvas'); cv.width = rows[0].length; cv.height = rows.length; const c = cv.getContext('2d');
      put(c, 0, 0, rows, { a: col, o: '#8a2048' });
      if (big) { c.fillStyle = '#ffffff'; c.fillRect(1, 1, 1, 1); }
    }
    g.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - cv.height / 2));
  }
  A.cinta = (g, id, gx, gy, t) => {
    glow(g, gx, gy, '#ff7aa8', 20, 8);
    for (let i = 0; i < 6; i++) {
      const a = t * 1.5 + i * 1.0472, x = gx + Math.cos(a) * 12.5, y = gy + Math.sin(a) * 5 - 2 - Math.sin(t * 3 + i * 1.7) * 1.3;
      heart(g, x, y, i % 2 ? '#ff6a9a' : '#ffa0c4', false);
    }
    for (let k = 0; k < 2; k++) {
      const q = (t * 0.4 + k * 0.5) % 1, x = gx + (k ? 11 : -11) + Math.sin(t * 2 + k * 3) * 2, y = gy - 2 - q * 28;
      g.save(); g.globalAlpha = Math.min(1, (1 - q) * 1.6); heart(g, x, y, '#ff7aa8', true); g.restore();
    }
  };
  A.gelembung = (g, id, gx, gy, t) => {
    glow(g, gx, gy, '#a8e0ff', 19, 8, '44');
    for (let i = 0; i < 7; i++) {
      const q = (t * 0.3 + i / 7) % 1, x = gx + Math.sin(t * 1.4 + i * 2.3) * (7 + (i % 3) * 2.5), y = gy + 2 - q * 32, r = 1.8 + (i % 3) * 0.9;
      g.save(); g.globalAlpha = Math.min(1, Math.sin(q * Math.PI) * 1.4);
      g.fillStyle = 'rgba(170,225,255,.30)'; g.beginPath(); g.arc(Math.round(x), Math.round(y), r, 0, 6.2832); g.fill();
      g.strokeStyle = 'rgba(240,252,255,.95)'; g.lineWidth = 1; g.beginPath(); g.arc(Math.round(x), Math.round(y), r, 0, 6.2832); g.stroke();
      px(g, x - r * 0.5, y - r * 0.6, 1, 1, '#ffffff');
      g.restore();
    }
  };
  A.bunga = (g, id, gx, gy, t) => {
    glow(g, gx, gy, '#ffc0e0', 20, 8, '44');
    const cols = ['#ff7aa8', '#ffffff', '#ffd84a', '#c8a0ff', '#ff9a6a', '#8ad8ff', '#ff7aa8', '#ffffff'];
    for (let i = 0; i < 8; i++) {
      const a = t * 0.7 + i * 0.7854, x = Math.round(gx + Math.cos(a) * 12.5), y = Math.round(gy + Math.sin(a) * 5 - 1), col = cols[i], mid = col === '#ffd84a' ? '#ff9a2a' : '#ffd84a';
      px(g, x - 1, y + 1, 3, 1, '#4ab85a');
      px(g, x, y - 1, 1, 1, col); px(g, x - 1, y, 3, 1, col); px(g, x, y + 1, 1, 1, col); px(g, x, y, 1, 1, mid);
    }
    for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1, x = gx + Math.sin(t + i * 2.2) * 9, y = gy - 18 + q * 18; px(g, x - 1, y, 2, 2, '#ffc0d8'); px(g, x, y + 1, 1, 1, '#ff8ab0'); }
  };
  A.bintang_kecil = (g, id, gx, gy, t) => {
    glow(g, gx, gy, '#ffe27a', 20, 8, '44');
    for (let i = 0; i < 6; i++) {
      const a = t * 1.3 + i * 1.0472, x = Math.round(gx + Math.cos(a) * 13), y = Math.round(gy - 3 - (i % 3) * 7 + Math.sin(a) * 4), tw = Math.sin(t * 5 + i * 2);
      const col = i % 2 ? '#fff6b0' : '#ffd24a';
      if (tw > 0.2) { px(g, x, y - 2, 1, 5, col); px(g, x - 2, y, 5, 1, col); px(g, x - 1, y - 1, 3, 3, col); px(g, x, y, 1, 1, '#ffffff'); }
      else { px(g, x, y - 1, 1, 3, col); px(g, x - 1, y, 3, 1, col); }
    }
  };
  const BFO = ['aa...aa', 'aaa.aaa', 'bbbkbbb', '.bb.bb.'], BFC = ['...a...', '..aka..', '..bkb..', '...k...'], bfC = {};
  function butter(g, x, y, ci, open) {
    const cols = [['#ff7ac0', '#ffc0e0'], ['#5ab0ff', '#b8e0ff'], ['#ffd040', '#fff0a0']][ci], k = ci + (open ? 'o' : 'c');
    let cv = bfC[k];
    if (!cv) { cv = bfC[k] = document.createElement('canvas'); cv.width = 7; cv.height = 4; put(cv.getContext('2d'), 0, 0, open ? BFO : BFC, { a: cols[0], b: cols[1], k: '#4a3050' }); }
    g.drawImage(cv, Math.round(x - 3), Math.round(y - 2));
  }
  A.kupu_aura = (g, id, gx, gy, t) => {
    glow(g, gx, gy, '#e8b0ff', 20, 8, '44');
    for (let i = 0; i < 3; i++) {
      const a = t * 0.9 + i * 2.0944, x = gx + Math.cos(a) * 14, y = gy - 6 - i * 5 + Math.sin(t * 1.3 + i * 2) * 5;
      butter(g, x, y, i, Math.sin(t * 13 + i * 2) > 0);
    }
  };

  /* ---------- kerudung kigurumi ---------- */
  const HOOD = {
    beruang: { c: '#a8703c', hi: '#c8905a', dk: '#7a4a24', trim: '#f4e0b8', ol: '#3a2010' },
    kucing: { c: '#f0a040', hi: '#ffc070', dk: '#c8782a', trim: '#ffffff', ol: '#6a3a10' },
    kelinci: { c: '#fff0f4', hi: '#ffffff', dk: '#e8c8d8', trim: '#ffb0c8', ol: '#7a4a64' },
    bebek: { c: '#ffd84a', hi: '#fff098', dk: '#e0b028', trim: '#ffe888', ol: '#7a5a10' },
    dino: { c: '#58c878', hi: '#88e8a0', dk: '#349858', trim: '#a8f0b8', ol: '#1a4a2a' },
    hiu: { c: '#6a8ab8', hi: '#9ab8e0', dk: '#4a6a98', trim: '#f0f4fa', ol: '#1e3050' },
    katak: { c: '#8ad048', hi: '#b8f070', dk: '#5a9a2c', trim: '#d8f8a0', ol: '#2a5a14' },
    panda: { c: '#f4f4f8', hi: '#ffffff', dk: '#c8ccd8', trim: '#dfe3ee', ol: '#2a2a38' },
  };
  function hoodRows(d) {
    if (d === 0) {
      const r = [[-2, -4, 4], [-1, -7, 7], [0, -9, 9], [1, -10, 10], [2, -10, 10], [3, -10, 10], [4, -10, 10], [5, -10, 10], [6, -10, 10], [7, -6, 6]];
      for (let y = 7; y <= 14; y++) { r.push([y, -10, -6]); r.push([y, 6, 10]); }
      r.push([15, -9, -6]); r.push([15, 6, 9]);
      return r;
    }
    if (d === 1) {
      const w = [4, 7, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 9, 8, 6], r = [];
      w.forEach((h, i) => r.push([i - 2, -h, h]));
      return r;
    }
    const r = [[-2, -3, 5], [-1, -6, 8], [0, -8, 9], [1, -9, 10], [2, -9, 10], [3, -9, 10], [4, -9, 10], [5, -9, 10], [6, -9, 10], [7, -8, 10]];
    for (let y = 8; y <= 14; y++) r.push([y, 1, 10]);
    r.push([15, 2, 9]); r.push([16, 3, 7]);
    return d === 2 ? r : mir(r);
  }
  const EAR_R = ['.oooo.', 'oaaaao', 'oappao', 'oappao', 'oooooo'], EAR_C = ['...o...', '..oao..', '.oapao.', '.oapao.', 'oaaaaao', 'ooooooo'], EAR_L = ['.ooo.', 'oaaao', 'oapao', 'oapao', 'oapao', 'oapao', 'oaaao', 'oaaao', 'ooooo'];
  function earsAt(c, ox, oy, rows, pal, farPal, y, xl, d) { // sepasang telinga di kerudung
    const w = rows[0].length;
    if (!side(d)) { put(c, ox + xl, oy + y, rows, pal); put(c, ox - xl - w, oy + y, rows, pal, true); }
    else { put(c, ox + mx(1, w, d), oy + y, rows, farPal); put(c, ox + mx(-5, w, d), oy + y, rows, pal); }
  }
  C.ext.hood = (g, kind, o, hx, ty, hw, t, dir) => {
    const h = HOOD[kind]; if (!h) return;
    stat(g, 'hood_' + kind, hx, ty, 0, dir, (c, ox, oy, h2, d) => {
      const sd = side(d), fs = d === 2 ? -1 : 1;
      const dark = (col) => ({ o: h.ol, a: col, p: kind === 'beruang' ? '#f4e0b8' : kind === 'panda' ? '#2a2a38' : '#ffb0c4' });
      const pal = dark(kind === 'panda' ? '#2a2a38' : h.c), far = dark(kind === 'panda' ? '#1a1a28' : h.dk);
      // bagian di belakang badan kerudung
      if (kind === 'beruang' || kind === 'panda') earsAt(c, ox, oy, EAR_R, pal, far, -4, -10, d);
      if (kind === 'kucing') { earsAt(c, ox, oy, EAR_C, { o: h.ol, a: h.c, p: '#ffb0c4' }, { o: h.ol, a: h.dk, p: '#e890a8' }, -6, -10, d); }
      if (kind === 'kelinci') earsAt(c, ox, oy, EAR_L, { o: h.ol, a: h.c, p: '#ffb0c8' }, { o: h.ol, a: h.dk, p: '#e898b0' }, -11, -8, d);
      blob(c, ox, oy, hoodRows(d), h.c, h.hi, h.ol, h.dk);
      if (d === 0) { px(c, ox - 8, oy + 6, 16, 1, h.trim); px(c, ox - 6, oy + 7, 1, 8, h.trim); px(c, ox + 5, oy + 7, 1, 8, h.trim); px(c, ox - 7, oy + 7, 1, 1, h.trim); px(c, ox + 6, oy + 7, 1, 1, h.trim); }
      else if (d === 1) { px(c, ox, oy, 1, 13, h.dk); px(c, ox - 1, oy + 12, 3, 1, h.dk); }
      else { px(c, ox + fs * 0 + (fs < 0 ? -9 : 8), oy + 5, 2, 3, h.trim); px(c, ox + (fs < 0 ? 0 : -1), oy + 8, 1, 7, h.trim); }
      // ciri khas
      if (kind === 'kucing') { [-2, 0, 2].forEach((x) => px(c, ox + (sd ? x * 0.7 + (fs < 0 ? 3 : -3) : x), oy - 1, 1, 2, '#c8782a')); }
      if (kind === 'panda' && d !== 1) { if (!sd) { px(c, ox - 9, oy + 8, 3, 5, '#2a2a38'); px(c, ox + 6, oy + 8, 3, 5, '#2a2a38'); } }
      if (kind === 'bebek') {
        if (d === 0) { px(c, ox - 4, oy + 2, 1, 2, '#2a2030'); px(c, ox + 3, oy + 2, 1, 2, '#2a2030'); px(c, ox - 4, oy + 2, 1, 1, '#ffffff'); px(c, ox + 3, oy + 2, 1, 1, '#ffffff'); blob(c, ox, oy, [[4, -4, 4], [5, -4, 4], [6, -3, 3]], '#ff9a2a', '#ffc06a', '#8a4a10', '#d87010'); }
        else if (sd) { px(c, ox + fs * 4 + (fs < 0 ? 0 : -1), oy + 2, 1, 2, '#2a2030'); blob(c, ox, oy, fs < 0 ? [[3, -13, -7], [4, -13, -7], [5, -12, -8]] : [[3, 7, 13], [4, 7, 13], [5, 8, 12]], '#ff9a2a', '#ffc06a', '#8a4a10', '#d87010'); }
      }
      if (kind === 'dino') {
        const SP = ['..o..', '.oao.', 'oaaao', 'ooooo'], pl = { o: '#8a5a10', a: '#f0c850' };
        if (!sd) [-6, 0, 6].forEach((x) => put(c, ox + x - 2, oy - (x ? 5 : 6), SP, pl)); else [-5, 1, 7].forEach((x) => put(c, ox + mx(x - 2, 5, d), oy - 6 + (Math.abs(x) > 5 ? 2 : 0), SP, pl));
      }
      if (kind === 'hiu') {
        const FIN = ['..o..', '.oao.', '.oao.', 'oaaao', 'oaaao', 'oaaao', 'ooooo'], FS = ['..oo...', '.oaao..', '.oaaao.', 'oaaaaoo', 'oaaaaao', 'ooooooo'], pl = { o: h.ol, a: h.dk };
        if (!sd) put(c, ox - 2, oy - 8, FIN, pl); else put(c, ox + mx(-2, 7, d), oy - 7, FS, pl, d === 3);
        if (d === 0) for (let x = -6; x <= 4; x += 2) px(c, ox + x, oy + 7, 1, 1, '#ffffff');
      }
      if (kind === 'katak') {
        const eye = (x, y) => { peo(c, ox + x, oy + y, 3.2, 3, d === 1 ? h.c : '#ffffff', h.ol); if (d !== 1) { px(c, ox + x - 1 + (sd ? fs : 0), oy + y, 2, 2, '#2a2030'); px(c, ox + x - 1 + (sd ? fs : 0), oy + y, 1, 1, '#ffffff'); } };
        if (!sd) { eye(-6, -3); eye(6, -3); } else { eye(mx(1, 0, d) + (fs < 0 ? 4 : -4), -4); eye(mx(1, 0, d) + (fs < 0 ? -2 : 2), -3); }
      }
    });
  };
})();
