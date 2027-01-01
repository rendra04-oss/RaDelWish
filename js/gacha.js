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
      repeat: true, all: () => D.BAITS.filter((x) => x.price > 0),
      give: (x) => { const q = 5 + Math.floor(Math.random() * 11); S().baits[x.id] = (S().baits[x.id] || 0) + q; return '×' + q; } },
    { id: 'gaya', n: 'Peti Gaya', cost: 200, d: 'Baju, topi, sayap, aura, dan aksesori yang belum kamu punya.', img: (x) => PA.Cosm.iconURL(x.id), name: (x) => x.n,
      all: () => D.COSM.filter((x) => x.price > 0), has: (x) => S().cosOwn.includes(x.id),
      give: (x) => { S().cosOwn.push(x.id); return 'Pakai di menu Lemari'; } },
    { id: 'joran', n: 'Peti Joran', cost: 400, d: 'Joran yang belum kamu punya.', img: (x) => PA.rodURL(x), name: (x) => x.name,
      all: () => D.RODS.filter((x) => x.price > 0), has: (x) => S().rods.includes(x.id),
      give: (x) => { S().rods.push(x.id); return 'Pakai lewat ikon joran'; } },
    { id: 'pet', n: 'Peti Pet', cost: 300, d: 'Teman baru yang belum kamu punya.', img: (x) => PA.petURL(x.id), name: (x) => x.n,
      all: () => D.PETS.filter((x) => x.price > 0), has: (x) => S().pets.includes(x.id),
      give: (x) => { S().pets.push(x.id); return 'Pakai di menu Pet'; } },
  ];
  BANNERS.forEach((b) => (b.pool = () => b.all().filter((x) => (b.repeat || !b.has(x)) && !locked(x))));

  /* makin mahal harga tokonya, makin jarang keluar */
  const weight = (x) => 1 / Math.sqrt(x.price);
  function pick(pool, r) {
    let t = pool.reduce((a, x) => a + weight(x), 0) * r;
    for (const x of pool) { t -= weight(x); if (t < 0) return x; }
    return pool[pool.length - 1];
  }
  /* kelangkaan dari urutan harga seluruh katalog, jadi tidak bergeser saat isi peti berkurang */
  const TIERS = ['Common', 'Rare', 'Epic', 'Legendary'];
  const PITY = 30, MULTI = 10, MULTI_PAY = 8;
  function tierOf(b, x) {
    const all = b.all().slice().sort((a, c) => a.price - c.price), q = all.indexOf(x) / all.length;
    return q >= 0.95 ? 3 : q >= 0.8 ? 2 : q >= 0.5 ? 1 : 0;
  }
  const costOf = (b, n) => b.cost * (n === MULTI ? MULTI_PAY : 1);
  function pull(id, n) {
    n = n === MULTI ? MULTI : 1;
    const b = BANNERS.find((x) => x.id === id), s = S();
    let pool = b.pool();
    if (!pool.length) return { err: 'empty' };
    if (!b.repeat && pool.length < n) return { err: 'few' };
    if ((s.gems | 0) < costOf(b, n)) return { err: 'gems' };
    s.gems -= costOf(b, n);
    if (!s.gpity) s.gpity = {};
    const list = [];
    for (let i = 0; i < n; i++) {
      pool = b.pool();
      const rare = pool.filter((x) => tierOf(b, x) >= 2);
      const x = pick((s.gpity[id] | 0) + 1 >= PITY && rare.length ? rare : pool, Math.random());
      const tier = tierOf(b, x);
      s.gpity[id] = tier >= 2 ? 0 : (s.gpity[id] | 0) + 1;
      list.push({ id: x.id, tier, name: b.name(x), img: b.img(x), note: b.give(x) });
    }
    G.save(); G.emit('cos');
    return { list };
  }
  PA.Gacha = { pull, pick, tierOf, costOf, BANNERS, PITY, tab };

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
  let sel = 'umpan', last = null;
  const pct = (v) => (v < 0.1 ? v.toFixed(2) : v.toFixed(1)) + '%';
  const gem = () => h('img', { class: 'gi', src: PA.iconURL('gem'), alt: 'gems' });
  const tierChip = (t) => h('span', { class: 'gt t' + t }, TIERS[t]);
  function tab(box) {
    const s = S();
    if (!s.gemGift) { s.gemGift = 1; G.addGems(GIFT, 'hadiah'); G.save(); U.hud && U.hud(true); U.refresh(); return; }
    const b = BANNERS.find((x) => x.id === sel), pool = b.pool(), all = b.all();
    const total = pool.reduce((a, x) => a + weight(x), 0);
    const owned = (x) => !b.repeat && b.has(x);
    const rows = all.slice().sort((a, c) => tierOf(b, c) - tierOf(b, a) || c.price - a.price);
    const side = h('div', { class: 'gside' }, BANNERS.map((x) => h('button', { class: 'btn' + (x.id === sel ? ' on' : ''), onclick: () => { sel = x.id; last = null; PA.Audio.play('tab'); U.refresh(); $('mbody').scrollTop = 0; } }, x.n)));
    const go = (n) => () => {
      const r = pull(b.id, n);
      if (r.err) { PA.Audio.play('error'); return; }
      last = r.list; PA.Audio.play('unlock'); U.refresh(); $('mbody').scrollTop = 0;
    };
    const buy = (n, label, cls) => h('button', { class: 'btn gbuy ' + cls, disabled: !pool.length || (!b.repeat && pool.length < n) || (s.gems | 0) < costOf(b, n), onclick: go(n) },
      n === MULTI ? h('i', { class: 'ghemat' }, 'Hemat ' + (100 - MULTI_PAY * 10) + '%') : null,
      h('span', null, label), h('b', null, gem(), PA.fmtFull(costOf(b, n))));
    const feat = rows.filter((x) => !owned(x) && !locked(x)).slice(0, 2);
    const count = s.gpity ? s.gpity[b.id] | 0 : 0, rare = pool.some((x) => tierOf(b, x) >= 2);
    const banner = h('div', { class: 'gban g-' + b.id },
      h('div', { class: 'gtop' }, h('h3', null, b.n), h('button', { class: 'btn sm', onclick: () => { $('gisi').scrollIntoView({ block: 'start' }); } }, 'Lihat peluang')),
      h('p', null, b.d),
      h('div', { class: 'gfeat' }, feat.length ? feat.map((x) => h('figure', null, h('img', { src: b.img(x), alt: '' }), h('figcaption', null, b.name(x), tierChip(tierOf(b, x))))) : h('b', null, pool.length ? '' : 'Semua sudah kamu punya')),
      h('div', { class: 'gfoot' },
        h('div', { class: 'gpity' }, rare ? [h('small', null, 'Epic ke atas dijamin dalam ', h('b', null, String(PITY - count)), ' peti'), h('div', { class: 'gbar' }, h('i', { style: 'width:' + (count / PITY * 100) + '%' }))] : h('small', null, 'Belum ada Epic di peti untuk levelmu')),
        buy(1, 'Buka 1×', 'one'), buy(MULTI, 'Buka ' + MULTI + '×', 'many')));
    const main = h('div', { class: 'gmain' }, banner);
    if (last) main.insertBefore(h('div', { class: 'gres' }, last.map((r) => h('div', { class: 'gcard t' + r.tier }, h('img', { src: r.img, alt: '' }), h('b', null, r.name), h('small', null, r.note)))), banner);
    main.appendChild(h('div', { id: 'gisi', class: 'ghead' }, 'Isi peti' + (b.repeat ? '' : ' · ' + all.filter(owned).length + '/' + all.length + ' dimiliki')));
    main.appendChild(h('div', { class: 'glist' }, rows.map((x) => {
      const state = owned(x) ? '✓ Punya' : locked(x) ? 'Lv ' + (x.lvl - 10) : pct(weight(x) / total * 100);
      return h('div', { class: 'grow1' + (owned(x) || locked(x) ? ' off' : '') }, h('img', { src: b.img(x), alt: '', loading: 'lazy' }), h('div', null, h('b', null, b.name(x)), tierChip(tierOf(b, x))), h('span', { class: 'gpc' }, state));
    })));
    box.appendChild(h('div', { class: 'gx' }, side, main));
    box.appendChild(h('p', { class: 'small dim' }, 'Gems didapat dari naik level, menangkap ikan Epic ke atas, dan hadiah misi. Peluang di daftar belum menghitung jaminan.'));
  }
  const $ = (id) => document.getElementById(id);
  U.registerTab({ id: 'gacha', n: 'Gacha', i: 'gem', fn: tab }, 'indeks');
})();
