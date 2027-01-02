'use strict';
/* Gacha RDW Gems: umpan, gaya, joran (Power 7+), pet, kunci dungeon. Duplikat dikembalikan 25–40% harga peti.
   Gems hanya didapat dari dungeon (monster, boss, relik boss), tidak dijual. */
(function () {
  const D = PA.D, G = PA.G, U = PA.UI, h = U.h;
  const S = () => G.state;
  const TIERS = ['Common', 'Rare', 'Epic', 'Legendary'];
  const DUP_RATE = [0.25, 0.30, 0.35, 0.40]; // refund duplikat: 25% Common · 30% Rare · 35% Epic · 40% Legendary
  const PITY = 30, MULTI = 10, MULTI_PAY = 8;
  const KEYS = [{ id: 'k1', name: '1 Kunci Dungeon', q: 1, price: 1 }, { id: 'k2', name: '2 Kunci Dungeon', q: 2, price: 4 }, { id: 'k5', name: '5 Kunci Dungeon', q: 5, price: 25 }];
  let keyPic = '';
  function keyURL() {
    if (keyPic) return keyPic;
    const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d');
    g.fillStyle = '#6a4a10'; g.fillRect(3, 5, 10, 12); g.fillRect(12, 9, 10, 4); g.fillRect(16, 12, 3, 5); g.fillRect(20, 12, 2, 4);
    g.fillStyle = '#ffd24a'; g.fillRect(4, 6, 8, 10); g.fillRect(12, 10, 9, 2); g.fillRect(17, 12, 1, 4);
    g.fillStyle = '#8a4fe0'; g.fillRect(6, 9, 4, 4); g.fillStyle = '#fff'; g.fillRect(5, 7, 3, 1); g.fillRect(6, 10, 1, 1);
    return (keyPic = c.toDataURL());
  }

  const NOTIF_ITEMS = [
    { id: 'lampion',  n: 'Koi Lampion',         orn: '🏮', c1: '#8e1925', c2: '#ffcc5c', price: 200 },
    { id: 'kapten',   n: 'Kapten Harta Karun',  orn: '☠️', c1: '#6b3d12', c2: '#f7c948', price: 220 },
    { id: 'sapphire', n: 'Sapphire Crystal',    orn: '💎', c1: '#1458a8', c2: '#80e5ff', price: 320 },
    { id: 'inferno',  n: 'Inferno Ember',       orn: '🔥', c1: '#b82c0e', c2: '#ffb74d', price: 360 },
    { id: 'neon',     n: 'Neon Cyber',          orn: '⚡', c1: '#2b145c', c2: '#4ef2ff', price: 420 },
    { id: 'prism',    n: 'Cosmic Prism',        orn: '🌌', c1: '#0e586e', c2: '#c084fc', price: 520 },
    { id: 'naga',     n: 'Naga Giok',           orn: '🐉', c1: '#0e7a62', c2: '#ffd85a', price: 720 },
    { id: 'royal',    n: 'Royal Greatest',      orn: '👑', c1: '#6b4108', c2: '#ffe27a', price: 980 },
  ];
  const notifPic = {};
  function notifURL(id) {
    if (notifPic[id]) return notifPic[id];
    const it = NOTIF_ITEMS.find((x) => x.id === id) || NOTIF_ITEMS[0];
    const c = document.createElement('canvas'); c.width = 64; c.height = 40;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 64, 40);
    gr.addColorStop(0, it.c1); gr.addColorStop(1, '#101428');
    g.fillStyle = gr; g.beginPath(); g.roundRect(2, 6, 60, 28, 14); g.fill();
    g.strokeStyle = it.c2; g.lineWidth = 3; g.stroke();
    g.font = '18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(it.orn, 32, 21);
    return (notifPic[id] = c.toDataURL());
  }
  PA.NOTIF_ITEMS = NOTIF_ITEMS;
  PA.notifURL = notifURL;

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
      img: (x) => PA.rodURL(x), name: (x) => x.name,
      all: () => D.RODS.filter((x) => (x.p || 1) >= 7), has: (x) => S().rods.includes(x.id),
      give: (x) => { S().rods.push(x.id); return 'Baru · ⚡×' + (x.p || 1); } },
    { id: 'pet', n: 'Peti Pet', tag: 'Teman', cost: 300, d: 'Teman setia pemancing. Duplikat balik 25–40% Gems.',
      img: (x) => PA.petURL(x.id), name: (x) => x.n,
      all: () => D.PETS.filter((x) => x.price > 0), has: (x) => S().pets.includes(x.id),
      give: (x) => { S().pets.push(x.id); return 'Baru · Pet'; } },
    { id: 'notif', n: 'Peti Notif', tag: 'Bingkai Notif', cost: 250, d: 'Bingkai animasi Notif Global (Naga Giok, Koi Lampion, Royal Greatest, dll).',
      img: (x) => notifURL(x.id), name: (x) => x.orn + ' ' + x.n,
      all: () => NOTIF_ITEMS, has: (x) => (S().notifOwn || []).includes(x.id),
      give: (x) => { if (!S().notifOwn) S().notifOwn = []; S().notifOwn.push(x.id); return 'Baru · Lemari'; } },
    { id: 'kunci', n: 'Peti Kunci', tag: 'Dungeon', cost: 60, d: 'Kunci untuk masuk dungeon tingkat 2 ke atas.',
      img: () => keyURL(), name: (x) => x.name, repeat: true, all: () => KEYS,
      give: (x) => { S().dkeys = (S().dkeys | 0) + x.q; return 'Punya ' + S().dkeys + ' kunci'; } },
  ];
  /* pool tetap penuh (yang sudah dimiliki bisa keluar lagi) dan tanpa kunci level */
  BANNERS.forEach((b) => (b.pool = () => b.all()));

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
  const refundOf = (b, tier) => (PA.Rust ? PA.Rust.gachaRefund(b.cost, tier) : Math.max(1, Math.round(b.cost * (DUP_RATE[tier] || 0.25))));
  const costOf = (b, n) => (PA.Rust ? PA.Rust.gachaCost(b.cost, n === MULTI) : (b.cost * (n === MULTI ? MULTI_PAY : 1)));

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
      s.gpity[id] = PA.Rust ? PA.Rust.gachaPityNext(s.gpity[id] | 0, tier, PITY) : (tier >= 2 ? 0 : (s.gpity[id] | 0) + 1);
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
  const show = (id) => { sel = id; U.open('gacha'); };
  PA.Gacha = { show, pull, pick, tierOf, costOf, refundOf, BANNERS, PITY, DUP_RATE, tab };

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
  function tab(box, opts) {
    const s = S();
    const embed = !!(opts && opts.embed);
    if (embed && opts.bannerId) sel = opts.bannerId;
    const b = BANNERS.find((x) => x.id === sel) || BANNERS[0], pool = b.pool(), all = b.all();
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
    const feat = rows.slice(0, 2);
    const topItem = feat[0] || null;
    const count = s.gpity ? s.gpity[b.id] | 0 : 0, rare = pool.some((x) => tierOf(b, x) >= 2);
    const art = (PA.GACHA_ART && (PA.GACHA_ART[b.id] || PA.GACHA_ART.pet)) || '';
    const artStyle = art ? 'background-image:url("' + art + '")' : '';
    const rateBtn = (cls) => h('button', { class: 'btn sm ' + (cls || 'gbtn-rate'), onclick: () => { const el = $('gisi'); if (el) el.scrollIntoView({ block: 'start' }); } }, 'Lihat peluang');
    const sparkles = () => h('div', { class: 'gspk', 'aria-hidden': 'true' },
      h('i', { style: 'left:14%;top:22%;--sd:0s' }),
      h('i', { style: 'left:48%;top:16%;--sd:.7s' }),
      h('i', { style: 'left:78%;top:28%;--sd:1.4s' }),
      h('i', { style: 'left:30%;top:58%;--sd:1.1s' }),
      h('i', { style: 'left:66%;top:52%;--sd:.35s' }));
    const isSplit = b.id === 'joran' || b.id === 'gaya';
    const topPct = topItem ? pct(weight(topItem) / total * 100) : '';
    let banner;
    if (isSplit) {
      banner = h('div', { class: 'gsplit g-' + b.id },
        h('div', { class: 'gsplit-l has-art', style: artStyle },
          sparkles(),
          h('div', { class: 'gsheen', 'aria-hidden': 'true' }),
          h('div', { class: 'gsplit-scrim' }),
          topItem ? h('div', { class: 'gsplit-hero' },
            h('img', { class: 'gfloat', src: b.img(topItem), alt: '' }),
            h('span', { class: 'gt gpill-rate t' + tierOf(b, topItem) }, TIERS[tierOf(b, topItem)] + ' · ' + topPct)) : null,
          h('div', { class: 'gsplit-feat' }, feat.map((x) =>
            h('figure', null,
              h('img', { src: b.img(x), alt: '' }),
              h('figcaption', null,
                h('b', null, b.name(x)),
                h('span', null, b.id === 'joran' ? '⚡ ' + (x.p || 1) : TIERS[tierOf(b, x)])))))),
        h('div', { class: 'gsplit-r' },
          h('div', { class: 'gtop' }, h('h3', null, b.n), rateBtn('gbtn-rate')),
          h('div', { class: 'gpity' },
            rare ? [h('small', null, 'Epic+ dijamin dalam ', h('b', null, String(PITY - count)), ' peti'), h('div', { class: 'gbar' }, h('i', { style: 'width:' + (count / PITY * 100) + '%' }))]
              : h('small', null, 'Peti ini tanpa jaminan')),
          h('p', { class: 'gdesc' }, b.d),
          h('div', { class: 'gfoot' },
            buy(1, 'Buka 1×', 'one'), buy(MULTI, 'Buka ' + MULTI + '×', 'many'))));
    } else {
      const f0 = feat[0] || null, f1 = feat[1] || null;
      const fChip = (x, sideCls) => x ? h('div', { class: 'ghero-item ' + sideCls },
        h('img', { class: 'gfloat', src: b.img(x), alt: '' }),
        h('div', null,
          h('b', null, b.name(x)),
          h('span', { class: 'ghero-tier t' + tierOf(b, x) }, TIERS[tierOf(b, x)]))) : null;
      banner = h('div', { class: 'ghero g-' + b.id },
        h('div', { class: 'ghero-top', style: artStyle },
          sparkles(),
          h('div', { class: 'gsheen', 'aria-hidden': 'true' }),
          h('div', { class: 'ghero-scrim' }),
          h('div', { class: 'ghero-hdr' },
            h('div', { class: 'ghero-ttl' },
              h('h3', null, b.n),
              h('span', { class: 'ghero-sub' }, b.tag)),
            rateBtn('ghero-rate')),
          h('div', { class: 'ghero-items' },
            fChip(f0, 'left'),
            fChip(f1, 'right'))),
        h('div', { class: 'ghero-bar' },
          h('div', { class: 'ghero-ico' }, topItem ? h('img', { src: b.img(topItem), alt: '' }) : gem()),
          h('div', { class: 'ghero-pity' },
            rare ? [
              h('div', { class: 'ghero-ptxt' }, 'Epic+ dijamin dalam ', h('b', null, String(PITY - count)), ' peti ', h('em', null, count + '/' + PITY)),
              h('div', { class: 'gbar' }, h('i', { style: 'width:' + (count / PITY * 100) + '%' }))
            ] : [
              h('div', { class: 'ghero-ptxt' }, h('b', null, b.tag), ' · Tanpa jaminan'),
              h('div', { class: 'gbar' }, h('i', { style: 'width:100%;opacity:.35' }))
            ]),
          h('div', { class: 'ghero-acts' },
            buy(1, 'Buka 1×', 'one'), buy(MULTI, 'Buka ' + MULTI + '×', 'many'))));
    }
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
      const state = pct(weight(x) / total * 100);
      return h('div', { class: 'grow1' + (isOwn ? ' own' : '') },
        h('img', { src: b.img(x), alt: '', loading: 'lazy' }),
        h('div', null,
          h('b', null, b.name(x)),
          h('span', { class: 'gmeta' }, tierChip(tr), isOwn ? h('em', { class: 'gref' }, '✓ +' + refundOf(b, tr) + ' Gems') : null)),
        h('span', { class: 'gpc' }, state));
    })));
    box.appendChild(embed ? h('div', { class: 'gx embed' }, main) : h('div', { class: 'gx' }, side, main));
    box.appendChild(h('p', { class: 'small dim' },
      'RDW Gems didapat dari mengalahkan monster dan boss dungeon. Duplikat otomatis dikonversi menjadi RDW Gems: Common 25%, Rare 30%, Epic 35%, Legendary 40% dari harga peti.'));
  }
  U.registerTab({ id: 'gacha', n: 'Gacha', i: 'gem', fn: tab }, 'indeks');
})();
