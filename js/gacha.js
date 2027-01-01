'use strict';
/* Gacha RDW Gems: umpan, gaya (termasuk baju), joran, pet.
   Pool tetap penuh (item yang sudah dimiliki bisa keluar lagi). Duplikat otomatis dikembalikan 25–40% harga peti dalam bentuk RDW Gems sesuai rarity. */
(function () {
  const D = PA.D, G = PA.G, U = PA.UI, h = U.h;
  const S = () => G.state;
  const GIFT = 300;
  const RARE_GEMS = [0, 0, 0, 0, 3, 6, 12, 25, 50, 100, 200]; // per kelangkaan ikan (indeks = ri)
  const QUEST_GEMS = 25;
  const TIERS = ['Common', 'Rare', 'Epic', 'Legendary'];
  const DUP_RATE = [0.25, 0.30, 0.35, 0.40]; // refund duplikat: 25% Common · 30% Rare · 35% Epic · 40% Legendary
  const PITY = 30, MULTI = 10, MULTI_PAY = 8;

  const locked = (x) => x.lvl > S().lvl + 10;
  const BANNERS = [
    { id: 'umpan', n: 'Peti Umpan', tag: 'Stok 5–15×', cost: 50, d: 'Satu jenis umpan pilihan, langsung masuk tas (5–15 buah).',
      img: (x) => PA.baitURL(x.id), name: (x) => x.name,
      repeat: true, all: () => D.BAITS.filter((x) => x.price > 0),
      give: (x) => { const q = 5 + Math.floor(Math.random() * 11); S().baits[x.id] = (S().baits[x.id] || 0) + q; return '×' + q; } },
    { id: 'gaya', n: 'Peti Gaya', tag: 'Kostum & Aura', cost: 200, d: 'Baju, topi, sayap, aura & aksesori. Duplikat balik 25–40% Gems.',
      img: (x) => PA.Cosm.iconURL(x.id), name: (x) => x.n,
      all: () => D.COSM.filter((x) => x.price > 0), has: (x) => S().cosOwn.includes(x.id),
      give: (x) => { S().cosOwn.push(x.id); return 'Baru · Lemari'; } },
    { id: 'joran', n: 'Peti Joran', tag: 'Power 7+', cost: 400, d: 'Khusus joran Power 7–10 terbaik. Duplikat balik 25–40% Gems.',
      img: (x) => PA.rodURL(x), name: (x) => x.name, noLock: true,
      all: () => D.RODS.filter((x) => x.price > 0 && (x.p || 1) >= 7), has: (x) => S().rods.includes(x.id),
      give: (x) => { S().rods.push(x.id); return 'Baru · ⚡×' + (x.p || 1); } },
    { id: 'pet', n: 'Peti Pet', tag: 'Teman', cost: 300, d: 'Teman setia pemancing. Duplikat balik 25–40% Gems.',
      img: (x) => PA.petURL(x.id), name: (x) => x.n,
      all: () => D.PETS.filter((x) => x.price > 0), has: (x) => S().pets.includes(x.id),
      give: (x) => { S().pets.push(x.id); return 'Baru · Pet'; } },
  ];
  /* pool tetap penuh: item yang sudah dimiliki TIDAK dikeluarkan */
  BANNERS.forEach((b) => (b.pool = () => b.all().filter((x) => b.noLock || !locked(x))));

  /* makin mahal harga tokonya, makin jarang keluar */
  const weight = (x) => 1 / Math.sqrt(x.price);
  function pick(pool, r) {
    let t = pool.reduce((a, x) => a + weight(x), 0) * r;
    for (const x of pool) { t -= weight(x); if (t < 0) return x; }
    return pool[pool.length - 1];
  }
  function tierOf(b, x) {
    const all = b.all().slice().sort((a, c) => a.price - c.price), q = all.indexOf(x) / all.length;
    return q >= 0.95 ? 3 : q >= 0.8 ? 2 : q >= 0.5 ? 1 : 0;
  }
  const refundOf = (b, tier) => Math.max(1, Math.round(b.cost * (DUP_RATE[tier] || 0.25)));
  const costOf = (b, n) => b.cost * (n === MULTI ? MULTI_PAY : 1);

  function pull(id, n) {
    n = n === MULTI ? MULTI : 1;
    const b = BANNERS.find((x) => x.id === id), s = S();
    const pool = b.pool();
    if (!pool.length) return { err: 'empty' };
    if ((s.gems | 0) < costOf(b, n)) return { err: 'gems' };
    s.gems -= costOf(b, n);
    if (!s.gpity) s.gpity = {};
    const list = [];
    let bestTier = 0, totalRefund = 0;
    for (let i = 0; i < n; i++) {
      const rare = pool.filter((x) => tierOf(b, x) >= 2);
      const x = pick((s.gpity[id] | 0) + 1 >= PITY && rare.length ? rare : pool, Math.random());
      const tier = tierOf(b, x);
      if (tier > bestTier) bestTier = tier;
      s.gpity[id] = tier >= 2 ? 0 : (s.gpity[id] | 0) + 1;
      const isDup = !b.repeat && b.has(x);
      let note = '', refund = 0;
      if (isDup) {
        refund = refundOf(b, tier);
        s.gems += refund;
        totalRefund += refund;
        note = 'Duplikat +' + refund + ' Gems';
      } else {
        note = b.give(x);
      }
      list.push({ id: x.id, tier, name: b.name(x), img: b.img(x), note, dup: isDup, refund });
    }
    G.save(); G.emit('cos');
    return { list, bestTier, totalRefund };
  }
  PA.Gacha = { pull, pick, tierOf, costOf, refundOf, BANNERS, PITY, DUP_RATE, tab };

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

  /* ---------- state animasi ---------- */
  let sel = 'umpan', last = null, lastRefund = 0, rolling = false, rollTimer = 0;
  const pct = (v) => (v < 0.1 ? v.toFixed(2) : v.toFixed(1)) + '%';
  const gem = () => h('img', { class: 'gi', src: PA.iconURL('gem'), alt: 'gems' });
  const tierChip = (t) => h('span', { class: 'gt t' + t }, TIERS[t]);
  const $ = (id) => document.getElementById(id);

  function finishRoll() {
    if (!rolling) return;
    rolling = false;
    if (rollTimer) { clearTimeout(rollTimer); rollTimer = 0; }
    const ov = $('gstage'); if (ov) ov.remove();
    PA.Audio.play('unlock');
    U.refresh();
    const mb = $('mbody'); if (mb) mb.scrollTop = 0;
  }
  function showRollAnim(b, bestTier, onDone) {
    const old = $('gstage'); if (old) old.remove();
    const chest = h('div', { class: 'gchest t' + bestTier },
      h('div', { class: 'gchest-rays' }),
      h('div', { class: 'gchest-lid' }),
      h('div', { class: 'gchest-body' }, gem()),
      h('div', { class: 'gchest-lbl' }, 'Membuka ' + b.n + '…'),
      h('small', null, 'Tap untuk melewati'));
    const ov = h('div', { id: 'gstage', class: 'gstage t' + bestTier, onclick: onDone }, chest);
    document.body.appendChild(ov);
    rollTimer = setTimeout(onDone, 900);
  }

  /* ---------- menu ---------- */
  function tab(box) {
    const s = S();
    if (!s.gemGift) { s.gemGift = 1; G.addGems(GIFT, 'hadiah'); G.save(); U.hud && U.hud(true); U.refresh(); return; }
    const b = BANNERS.find((x) => x.id === sel), pool = b.pool(), all = b.all();
    const total = pool.reduce((a, x) => a + weight(x), 0);
    const owned = (x) => !b.repeat && b.has(x);
    const rows = all.slice().sort((a, c) => tierOf(b, c) - tierOf(b, a) || c.price - a.price);
    const side = h('div', { class: 'gside' }, BANNERS.map((x) =>
      h('button', { class: 'btn' + (x.id === sel ? ' on' : ''), onclick: () => {
        if (rolling) return;
        sel = x.id; last = null; lastRefund = 0; PA.Audio.play('tab'); U.refresh(); $('mbody').scrollTop = 0;
      } }, x.n)));
    const go = (n) => () => {
      if (rolling) return;
      const r = pull(b.id, n);
      if (r.err) { PA.Audio.play('error'); return; }
      rolling = true;
      last = r.list;
      lastRefund = r.totalRefund || 0;
      PA.Audio.play('click');
      showRollAnim(b, r.bestTier, finishRoll);
    };
    const buy = (n, label, cls) => h('button', {
      class: 'btn gbuy ' + cls,
      disabled: rolling || !pool.length || (s.gems | 0) < costOf(b, n),
      onclick: go(n)
    },
      n === MULTI ? h('i', { class: 'ghemat' }, 'Hemat ' + (100 - MULTI_PAY * 10) + '%') : null,
      h('span', null, label), h('b', null, gem(), PA.fmtFull(costOf(b, n))));
    const feat = rows.filter((x) => b.noLock || !locked(x)).slice(0, 2);
    const topItem = feat[0] || null;
    const count = s.gpity ? s.gpity[b.id] | 0 : 0, rare = pool.some((x) => tierOf(b, x) >= 2);
    const banner = h('div', { class: 'gsplit g-' + b.id },
      h('div', { class: 'gsplit-l' },
        topItem ? h('div', { class: 'gsplit-hero' },
          h('img', { src: b.img(topItem), alt: '' }),
          h('span', { class: 'gt t' + tierOf(b, topItem) }, TIERS[tierOf(b, topItem)] + ' · ' + b.tag)) : null,
        h('div', { class: 'gsplit-feat' }, feat.map((x) =>
          h('figure', null,
            h('img', { src: b.img(x), alt: '' }),
            h('figcaption', null, h('b', null, b.name(x)), h('span', null, TIERS[tierOf(b, x)])))))),
      h('div', { class: 'gsplit-r' },
        h('div', { class: 'gtop' },
          h('h3', null, b.n),
          h('button', { class: 'btn sm gbtn-rate', onclick: () => { const el = $('gisi'); if (el) el.scrollIntoView({ block: 'start' }); } }, 'Lihat peluang')),
        h('div', { class: 'gpity' },
          rare ? [h('small', null, 'Epic+ dijamin dalam ', h('b', null, String(PITY - count)), ' peti'), h('div', { class: 'gbar' }, h('i', { style: 'width:' + (count / PITY * 100) + '%' }))]
            : h('small', null, 'Belum ada Epic di peti untuk levelmu')),
        h('p', { class: 'gdesc' }, b.d),
        h('div', { class: 'gfoot' },
          buy(1, 'Buka 1×', 'one'), buy(MULTI, 'Buka ' + MULTI + '×', 'many'))));
    const main = h('div', { class: 'gmain' }, banner);
    if (last) {
      const resBox = h('div', { class: 'gres-wrap' },
        lastRefund > 0 ? h('div', { class: 'grefund-bar' }, gem(), 'Total refund duplikat: +', h('b', null, PA.fmtFull(lastRefund)), ' Gems') : null,
        h('div', { class: 'gres' }, last.map((r, i) =>
          h('div', { class: 'gcard t' + r.tier + (r.dup ? ' dup' : ''), style: '--d:' + (i * 65) + 'ms' },
            r.dup ? h('span', { class: 'gdup-tag' }, '+' + r.refund + ' Gems') : h('span', { class: 'gnew-tag' }, TIERS[r.tier]),
            h('img', { src: r.img, alt: '' }),
            h('b', null, r.name),
            h('small', null, r.note)))));
      main.insertBefore(resBox, banner);
    }
    main.appendChild(h('div', { id: 'gisi', class: 'ghead' },
      'Isi peti' + (b.repeat ? '' : ' · ' + all.filter(owned).length + '/' + all.length + ' dimiliki') + ' · Refund duplikat 25–40%'));
    main.appendChild(h('div', { class: 'glist' }, rows.map((x) => {
      const tr = tierOf(b, x);
      const isOwn = owned(x);
      const isLock = !b.noLock && locked(x);
      const state = isLock ? 'Lv ' + (x.lvl - 10) : pct(weight(x) / total * 100);
      return h('div', { class: 'grow1' + (isLock ? ' off' : '') + (isOwn ? ' own' : '') },
        h('img', { src: b.img(x), alt: '', loading: 'lazy' }),
        h('div', null,
          h('b', null, b.name(x)),
          h('span', { class: 'gmeta' }, tierChip(tr), isOwn ? h('em', { class: 'gref' }, '✓ +' + refundOf(b, tr) + ' Gems') : null)),
        h('span', { class: 'gpc' }, state));
    })));
    box.appendChild(h('div', { class: 'gx' }, side, main));
    box.appendChild(h('p', { class: 'small dim' },
      'Gems didapat dari naik level, ikan Epic+, dan misi. Duplikat otomatis dikonversi menjadi RDW Gems: Common 25%, Rare 30%, Epic 35%, Legendary 40% dari harga peti.'));
  }
  U.registerTab({ id: 'gacha', n: 'Gacha', i: 'gem', fn: tab }, 'indeks');
})();
