'use strict';
/* Gacha RDW Gems: umpan, gaya (termasuk baju), joran, pet. Tanpa duplikat: isi peti hanya yang belum dimiliki.
   Gems hanya didapat dari bermain (hadiah awal, naik level, ikan Epic+, misi), tidak dijual. */
(function () {
  const D = PA.D, G = PA.G, U = PA.UI, h = U.h;
  const S = () => G.state;
  const GIFT = 300;
  const RARE_GEMS = [0, 0, 0, 0, 3, 6, 12, 25, 50, 100, 200]; // per kelangkaan ikan (indeks = ri)
  const QUEST_GEMS = 25;

  const locked = (x) => x.lvl > S().lvl + 10;
  const BANNERS = [
    { id: 'umpan', n: 'Peti Umpan', cost: 50, d: 'Satu jenis umpan, 5 sampai 15 buah.', img: (x) => PA.baitURL(x.id), name: (x) => x.name,
      pool: () => D.BAITS.filter((x) => x.price > 0 && !locked(x)),
      give: (x) => { const q = 5 + Math.floor(Math.random() * 11); S().baits[x.id] = (S().baits[x.id] || 0) + q; return '×' + q; } },
    { id: 'gaya', n: 'Peti Gaya', cost: 200, d: 'Baju, topi, sayap, aura, dan aksesori yang belum kamu punya.', img: (x) => PA.Cosm.iconURL(x.id), name: (x) => x.n,
      pool: () => D.COSM.filter((x) => x.price > 0 && !S().cosOwn.includes(x.id) && !locked(x)),
      give: (x) => { S().cosOwn.push(x.id); return 'Pakai di menu Lemari'; } },
    { id: 'joran', n: 'Peti Joran', cost: 400, d: 'Joran yang belum kamu punya.', img: (x) => PA.rodURL(x), name: (x) => x.name,
      pool: () => D.RODS.filter((x) => x.price > 0 && !S().rods.includes(x.id) && !locked(x)),
      give: (x) => { S().rods.push(x.id); return 'Pakai lewat ikon joran'; } },
    { id: 'pet', n: 'Peti Pet', cost: 300, d: 'Teman baru yang belum kamu punya.', img: (x) => PA.petURL(x.id), name: (x) => x.n,
      pool: () => D.PETS.filter((x) => x.price > 0 && !S().pets.includes(x.id) && !locked(x)),
      give: (x) => { S().pets.push(x.id); return 'Pakai di menu Pet'; } },
  ];

  /* makin mahal harga tokonya, makin jarang keluar */
  const weight = (x) => 1 / Math.sqrt(x.price);
  function pick(pool, r) {
    let t = pool.reduce((a, x) => a + weight(x), 0) * r;
    for (const x of pool) { t -= weight(x); if (t < 0) return x; }
    return pool[pool.length - 1];
  }
  function pull(id) {
    const b = BANNERS.find((x) => x.id === id), s = S(), pool = b.pool();
    if (!pool.length) return { err: 'empty' };
    if ((s.gems | 0) < b.cost) return { err: 'gems' };
    const x = pick(pool, Math.random());
    s.gems -= b.cost;
    const note = b.give(x);
    G.save(); G.emit('cos');
    return { name: b.name(x), img: b.img(x), note };
  }
  PA.Gacha = { pull, pick, BANNERS };

  /* ---------- sumber gems ---------- */
  G.on('level', (lv) => {
    const s = S(); let n = 0;
    for (let l = (s.gemLv || lv - 1) + 1; l <= lv; l++) n += 15 + (l % 10 ? 0 : 50);
    if (n) { s.gemLv = lv; G.addGems(n, 'level'); }
  });
  G.on('catch', (res) => {
    const n = res.reduce((a, r) => a + (r.item.dev ? 0 : RARE_GEMS[D.FI[r.item.id].ri] || 0), 0);
    if (n) G.addGems(n, 'ikan');
  });
  const claim = G.claimQuest;
  G.claimQuest = function (i) { const r = claim.call(G, i); if (r) G.addGems(QUEST_GEMS, 'misi'); return r; };

  /* ---------- menu ---------- */
  let last = null;
  function tab(b) {
    const s = S();
    if (!s.gemGift) { s.gemGift = 1; G.addGems(GIFT, 'hadiah'); G.save(); U.hud && U.hud(true); }
    b.appendChild(h('div', { class: 'gwallet' }, h('img', { src: PA.iconURL('gem'), alt: '' }), h('b', null, PA.fmtFull(s.gems | 0) + ' RDW Gems')));
    b.appendChild(h('p', { class: 'small dim' }, 'Gems didapat dari naik level, menangkap ikan Epic ke atas, dan hadiah misi.'));
    if (last) b.appendChild(h('div', { class: 'gwin' }, h('img', { src: last.img, alt: '' }), h('div', null, h('h4', null, last.name), h('small', null, last.banner + ' · ' + last.note))));
    const list = h('div', { class: 'list' }); b.appendChild(list);
    BANNERS.forEach((bn) => {
      const pool = bn.pool(), total = pool.reduce((a, x) => a + weight(x), 0);
      const odds = h('details', null, h('summary', null, 'Isi dan peluang'),
        h('p', { class: 'small' }, pool.slice().sort((a, c) => a.price - c.price).map((x) => bn.name(x) + ' ' + (weight(x) / total * 100).toFixed(1) + '%').join(', ')));
      const btn = h('button', { class: 'btn cta', disabled: !pool.length || (s.gems | 0) < bn.cost, onclick: () => {
        const r = pull(bn.id);
        if (r.err) { PA.Audio.play('error'); return; }
        last = Object.assign({ banner: bn.n }, r); PA.Audio.play('unlock'); U.refresh(); $('mbody').scrollTop = 0;
      } }, pool.length ? 'Buka · ' + bn.cost + ' gems' : 'Sudah lengkap');
      list.appendChild(h('div', { class: 'item' }, h('div', { class: 'grow' }, h('h4', null, bn.n), h('p', null, bn.d), pool.length ? odds : null), btn));
    });
  }
  const $ = (id) => document.getElementById(id);
  U.registerTab({ id: 'gacha', n: 'Gacha', i: 'gem', fn: tab }, 'indeks');
})();
