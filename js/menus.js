'use strict';
/* ============================================================
   RADELWISH MANIA — menu & jendela (Toko, Tas, Indeks, Skill, Peta, Misi,
   Akuarium, Statistik, Pengaturan) + utilitas DOM
   ============================================================ */
PA.UI = (function () {
  const G = PA.G, D = PA.D, S = () => G.state, fmt = PA.fmt;
  const $ = (id) => document.getElementById(id);

  /* ---------- hyperscript mini (selalu textContent: aman dari teks pengguna) ---------- */
  function h(tag, attrs) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, v);
    }
    const add = (c) => {
      if (c == null || c === false) return;
      if (Array.isArray(c)) c.forEach(add);
      else if (c instanceof Node) e.appendChild(c);
      else e.appendChild(document.createTextNode(String(c)));
    };
    for (let i = 2; i < arguments.length; i++) add(arguments[i]);
    return e;
  }
  const ico = (n, cls) => h('img', { class: 'ico' + (cls ? ' ' + cls : ''), src: PA.iconURL(n), alt: '' });
  const rarBadge = (ri) => { const r = D.RAR[ri]; return h('span', { class: 'rar' + (r.prism ? ' prism' : ''), style: r.prism ? '' : 'background:' + r.color }, r.name.toUpperCase()); };
  const rarName = (ri) => { const r = D.RAR[ri]; return h('span', { class: r.prism ? 'txt-prism' : '', style: r.prism ? '' : 'color:' + r.color }, r.name); };
  const fishImg = (f, mut, cls) => h('img', { src: PA.fishURL(f, mut), alt: f.name, class: cls || '' });
  /* daftar panjang: ikon diisi bertahap (maks ~12 ms per giliran) supaya layar tidak beku */
  const lazyQ = [];
  function pump() { const t = performance.now(); while (lazyQ.length && performance.now() - t < 12) { const [i, f] = lazyQ.shift(); if (i.isConnected) i.src = PA.fishURL(f, null); } if (lazyQ.length) setTimeout(pump, 16); }
  function lazyFish(f) { const i = h('img', { alt: '' }); if (!lazyQ.length) setTimeout(pump, 0); lazyQ.push([i, f]); return i; }
  const mutTags = (it) => [it.mut && h('span', { class: 'tag', style: 'color:' + D.MI[it.mut].col }, D.MI[it.mut].name), it.size && h('span', { class: 'tag', style: 'color:' + D.MI[it.size].col }, D.MI[it.size].name)];
  const coin = (n) => h('span', { class: 'gold' }, ico('coin'), ' ', fmt(n));
  const oddsText = (p) => '1 : ' + (p <= 0 ? '∞' : PA.fmtFull(Math.max(1, Math.round(1 / p))));

  /* ---------- toast ---------- */
  function toast(msg, kind) {
    const t = h('div', { class: 'toast ' + (kind || '') }, msg);
    const box = $('toasts');
    [...box.children].forEach((x) => { if (x.textContent === t.textContent) x.remove(); });
    box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => t.remove(), 2500);
  }

  /* ---------- dialog konfirmasi (tanpa window.confirm) ---------- */
  function ask(text, yes, opt) {
    opt = opt || {};
    const d = $('dlg');
    d.innerHTML = ''; d.hidden = false;
    const close = () => { d.hidden = true; d.innerHTML = ''; };
    d.appendChild(h('div', { class: 'dlgbox px' },
      h('p', null, text),
      h('div', { class: 'btns' },
        opt.noCancel ? null : h('button', { class: 'btn', onclick: () => { PA.Audio.play('back'); close(); opt.onNo && opt.onNo(); } }, opt.no || 'Batal'),
        h('button', { class: 'btn ' + (opt.cls || 'cta'), onclick: () => { close(); yes && yes(); } }, opt.yes || 'Ya')),
    ));
  }

  /* ---------- kerangka modal ---------- */
  const TABS = [
    { id: 'toko', n: 'Toko', i: 'store', fn: tabShop },
    { id: 'tas', n: 'Tas', i: 'bag', fn: tabBag, badge: () => (S().bag.length >= G.bagCap() ? '!' : 0) },
    { id: 'indeks', n: 'Indeks', i: 'book', fn: tabDex },
    { id: 'skill', n: 'Skill', i: 'star', fn: tabSkill, badge: () => S().sp },
    { id: 'peta', n: 'Peta', i: 'map', fn: tabMap },
    { id: 'misi', n: 'Misi', i: 'scroll', fn: tabQuests, badge: () => claimable() },
    { id: 'akuarium', n: 'Akuarium', i: 'tank', fn: tabAq, badge: () => (G.aqPending() > 0 ? '$' : 0) },
    { id: 'karakter', n: 'Pet', i: 'heart', fn: tabChar },
    { id: 'stat', n: 'Statistik', i: 'target', fn: tabStats },
    { id: 'atur', n: 'Atur', i: 'gear', fn: tabSettings },
  ];
  const TI = {}; TABS.forEach((t) => (TI[t.id] = t));
  function registerTab(t, beforeId) { const i = beforeId ? TABS.findIndex((x) => x.id === beforeId) : -1; if (i < 0) TABS.push(t); else TABS.splice(i, 0, t); TI[t.id] = t; }
  let cur = null; const sub = {}; let dexTimer = 0, aqTimer = 0;

  function claimable() { return S().quests.list.filter((q) => !q.claimed && q.prog >= q.n).length; }
  function badgeOf(t) { const v = t.badge ? t.badge() : 0; return v ? String(v > 99 ? '99+' : v) : ''; }

  function open(id, opts) {
    opts = opts || {};
    if (opts.sub) sub[id] = opts.sub;
    G.ensureQuests();
    const first = $('modal').hidden;
    $('modal').hidden = false; cur = id;
    PA.Audio.play(first ? 'click' : 'tab');
    $('mclose').firstChild.src = PA.iconURL('cross');
    render(true);
    PA.UI.onOpen && PA.UI.onOpen(first);
  }
  function close() {
    if ($('modal').hidden) return;
    $('modal').hidden = true; cur = null; clearInterval(dexTimer); clearInterval(aqTimer);
    PA.Audio.play('back');
    PA.UI.onClose && PA.UI.onClose();
  }
  function refresh() { if (cur) render(false); PA.UI.hud && PA.UI.hud(true); }
  function render(reset) {
    clearInterval(dexTimer); clearInterval(aqTimer);
    const t = TI[cur], body = $('mbody'), keep = reset ? 0 : body.scrollTop;
    $('mtitle').textContent = t.n;
    body.innerHTML = ''; body.dataset.tab = cur;
    t.fn(body);
    $('mcur').replaceChildren(...['coin', 'gem'].map((k) => h('span', null, ico(k), PA.fmtFull((k === 'coin' ? S().coins : S().gems) | 0))));
    body.scrollTop = keep;
  }
  const subBar = (key, list, def) => h('div', { class: 'sub' }, list.map(([k, n]) => h('button', { class: 'btn sm' + ((sub[key] || def) === k ? ' on' : ''), onclick: () => { sub[key] = k; PA.Audio.play('tab'); refresh(); } }, n)));

  /* ============================================================
     TOKO
     ============================================================ */
  const shopOpen = { gacha: true, koleksi: false, pass: false };
  const VIP_COST = 2500;
  function tabShop(b) {
    const s = S();
    // default view: gacha Peti Joran
    let k = sub.toko || 'gacha:joran';
    if (k === 'joran') k = 'col:rod';
    if (k === 'umpan') k = 'col:bait';
    if (k === 'gacha') k = 'gacha:joran';
    if (k === 'tas') k = 'pass:tas';

    const go = (id) => () => { sub.toko = id; PA.Audio.play('tab'); refresh(); };
    const grp = (gid, label, iconKey, kids) => {
      const open = !!shopOpen[gid];
      const hdr = h('button', {
        class: 'acc-hdr' + (open ? ' open' : ''),
        onclick: () => { shopOpen[gid] = !shopOpen[gid]; PA.Audio.play('tab'); refresh(); }
      },
        iconKey === 'bait' ? h('img', { class: 'ico', src: PA.baitURL(s.bait || (D.BAITS[0] && D.BAITS[0].id) || 'cacing'), alt: '' }) : ico(iconKey),
        h('span', null, label),
        h('i', { class: 'acc-chev' }, open ? '▾' : '▸'));
      const box = h('div', { class: 'acc-kids' + (open ? ' open' : '') },
        kids.map(([id, nm, ic]) => h('button', {
          class: 'acc-kid' + (k === id ? ' on' : ''),
          onclick: go(id)
        }, ic ? h('span', { class: 'acc-dot' }, ic) : null, h('span', null, nm))));
      return h('div', { class: 'acc-grp' }, hdr, box);
    };

    const side = h('div', { class: 'toko-side acc-side' },
      grp('gacha', 'Gacha', 'gem', [
        ['gacha:joran', 'Peti Joran', '🎣'],
        ['gacha:gaya', 'Peti Gaya', '🎁'],
        ['gacha:pet', 'Peti Pet', '🐾'],
        ['gacha:umpan', 'Peti Umpan', '🪱'],
        ['gacha:notif', 'Peti Notif', '📢'],
        ['gacha:kunci', 'Peti Kunci', '🗝️'],
      ]),
      grp('koleksi', 'Koleksi', 'rod', [
        ['col:rod', 'Rod', '⚡'],
        ['col:bait', 'Umpan', '🪝'],
        ['col:pet', 'Pet', '⭐'],
      ]),
      grp('pass', 'Pass & Tas', 'bag', [
        ['pass:vip', 'VIP Pass', '👑'],
        ['pass:tas', 'Tas', '🎒'],
      ])
    );

    const main = h('div', { class: 'toko-main' });
    if (k.startsWith('gacha:')) {
      PA.Gacha.tab(main, { embed: true, bannerId: k.slice(6) });
    } else if (k === 'col:rod') {
      const own = D.RODS.filter((r) => s.rods.includes(r.id)).sort((a, c) => (c.id === s.rod) - (a.id === s.rod) || c.p - a.p || c.luck - a.luck);
      const rest = D.RODS.filter((r) => !s.rods.includes(r.id)).sort((a, c) => a.p - c.p || a.price - c.price);
      const can = rest.filter((r) => s.lvl >= r.lvl), lock = rest.filter((r) => s.lvl < r.lvl);
      const allRods = own.concat(can, lock);
      main.appendChild(h('div', { class: 'rod-topinfo' },
        h('span', { class: 'rod-cnt' }, `${own.length}/${D.RODS.length} dimiliki · Geser ke samping →`),
        h('span', { class: 'rod-hint' }, 'Makin tinggi ⚡, makin kuat lawan ikan langka.')));
      main.appendChild(h('div', { class: 'rod-carousel' }, allRods.map((r) => rodItem(r))));
    } else if (k === 'col:bait') {
      main.appendChild(baitPanel());
    } else if (k === 'col:pet') {
      const pets = (D.PETS || []).filter((p) => p && p.id);
      const ownPets = s.pets || [];
      main.appendChild(h('div', { class: 'rod-topinfo' },
        h('span', { class: 'rod-cnt' }, `Pet (${ownPets.length}/${pets.length} dimiliki)`),
        h('span', { class: 'rod-hint' }, 'Buka Peti Pet di Gacha atau beli langsung.')));
      main.appendChild(h('div', { class: 'pet-grid' }, pets.map((p) => {
        const has = ownPets.includes(p.id), eq = s.pet === p.id;
        return h('div', { class: 'pet-card' + (eq ? ' eq' : has ? ' own' : '') },
          h('img', { src: PA.petURL(p.id), alt: p.n }),
          h('b', null, p.n),
          h('small', null, p.d || 'Teman setia pemancing'),
          eq ? h('button', { class: 'btn sm rbtn-eq', disabled: true }, '✓ Dipakai')
            : has ? h('button', { class: 'btn sm on rbtn-use', onclick: () => { s.pet = p.id; G.save(); PA.Audio.play('click'); refresh(); } }, 'Pakai')
            : h('button', { class: 'btn sm cta', disabled: (s.coins || 0) < (p.price || 0), onclick: () => { if ((s.coins || 0) >= (p.price || 0)) { s.coins -= (p.price || 0); s.pets.push(p.id); G.save(); PA.Audio.play('buy'); toast(p.n + ' dibeli!', 'good'); } else PA.Audio.play('error'); refresh(); } }, coin(p.price || 0)));
      })));
    } else if (k === 'pass:vip') {
      const isVip = !!s.vip;
      main.appendChild(h('div', { class: 'vip-card' + (isVip ? ' active' : '') },
        h('div', { class: 'vip-hdr' },
          h('span', { class: 'vip-crown' }, '👑'),
          h('div', null,
            h('h3', null, 'Status VIP ', h('span', { class: 'vip-tag' }, '👑 VIP')),
            h('p', null, isVip ? 'VIP aktif permanen di akunmu!' : 'Aktifkan tag VIP eksklusif permanen dengan RDW Gems.'))),
        h('div', { class: 'vip-perks' },
          h('span', null, '💰 +30% Koin jual ikan'),
          h('span', null, '⭐ +25% XP mancing & misi'),
          h('span', null, '🍀 +20% Luck'),
          h('span', null, '🎒 +10 Slot Tas permanen'),
          h('span', null, '👑 Tag emas [VIP] di PP & dunia'),
          h('span', null, '✨ Tampil di Notif Global')),
        isVip
          ? h('button', { class: 'btn sm rbtn-eq vip-btn', disabled: true }, '✓ VIP Aktif Permanen')
          : h('button', {
              class: 'btn cta vip-btn',
              disabled: (s.gems | 0) < VIP_COST,
              onclick: () => {
                if ((s.gems | 0) < VIP_COST) { PA.Audio.play('error'); return; }
                s.gems -= VIP_COST; s.vip = true;
                G.save();
                PA.Audio.play('unlock');
                toast('👑 Tag VIP Aktif Permanen!', 'good');
                if (PA.UI && PA.UI.hud) PA.UI.hud(true);
                refresh();
              }
            }, ico('gem'), ' Aktifkan · ' + fmt(VIP_COST) + ' Gems')));
    } else if (k === 'pass:tas') {
      const cost = G.bagCost();
      const cap = G.bagCap();
      const list = h('div', { class: 'tas-grid' }, [
        h('div', { class: 'tas-card' },
          h('img', { src: PA.iconURL('bag'), alt: '' }),
          h('b', null, '+10 Slot Tas'),
          h('small', null, `Kapasitas sekarang: ${cap} ikan`),
          h('button', { class: 'btn sm cta', disabled: s.coins < cost, onclick: () => { if (G.buyBag()) { PA.Audio.play('buy'); toast('Tas diperluas +10', 'good'); } else PA.Audio.play('error'); refresh(); } }, coin(cost))),
        h('div', { class: 'tas-card' },
          h('img', { src: PA.iconURL('bag'), alt: '' }),
          h('b', null, '+30 Slot Tas'),
          h('small', null, 'Paket hemat 3× upgrade'),
          h('button', { class: 'btn sm cta', disabled: s.coins < cost * 3, onclick: () => { let ok = 0; for (let i = 0; i < 3; i++) { if (G.buyBag()) ok++; } if (ok) { PA.Audio.play('buy'); toast(`Tas diperluas +${ok * 10}`, 'good'); } else PA.Audio.play('error'); refresh(); } }, coin(cost * 3))),
      ]);
      main.appendChild(h('div', { class: 'rod-topinfo' },
        h('span', { class: 'rod-cnt' }, `Tas Ikan · ${s.bag.length}/${cap} terisi`),
        h('span', { class: 'rod-hint' }, 'Permanen di akunmu.')));
      main.appendChild(list);
    }

    b.appendChild(h('div', { class: 'toko-wrap' }, side, main));
  }
  function statLine(parts) { return parts.filter(Boolean).join(' · '); }
  /* baris ringkas untuk barang yang masih terkunci (satu baris, tanpa tombol beli) */
  function lockedRow(name, need, src, tag) {
    return h('div', { class: 'item lock mini' },
      h('div', { class: 'ic' }, h('img', { src, alt: '', style: 'image-rendering:auto' })),
      h('div', { class: 'grow' }, h('h4', null, name, tag && h('span', { class: 'pw' }, tag))),
      h('div', { class: 'act' }, h('span', { class: 'tag' }, 'Butuh ' + need)));
  }
  const ROD_STATS = [['luck', 'Luck'], ['speed', 'Gigit'], ['ctrl', 'Zona'], ['mut', 'Mutasi'], ['val', 'Harga']];
  function rodItem(r) {
    const s = S(), own = s.rods.includes(r.id), eq = s.rod === r.id, cur = D.RODS.find((x) => x.id === s.rod) || D.RODS[0];
    let btn;
    const locked = !own && s.lvl < (r.lvl || 1);
    if (eq) btn = h('button', { class: 'btn sm rbtn-eq', disabled: true }, '✓ Dipakai');
    else if (own) btn = h('button', { class: 'btn sm on rbtn-use', onclick: () => { G.equipRod(r.id); PA.Audio.play('click'); refresh(); } }, 'Pakai');
    else if (locked) btn = h('button', { class: 'btn sm rbtn-lock', disabled: true }, 'Butuh Lv ' + r.lvl);
    else btn = h('button', { class: 'btn sm cta rbtn-buy', disabled: s.coins < r.price, onclick: () => { const res = G.buyRod(r.id); PA.Audio.play(res === 'ok' ? 'buy' : 'error'); if (res === 'ok') toast(r.name + ' dibeli!', 'good'); refresh(); } }, coin(r.price));
    const bars = ROD_STATS.map(([k, n]) => {
      const v = r[k] || 0, d = Math.round((v - (cur[k] || 0)) * 100), max = Math.max(...D.RODS.map((x) => x[k] || 0)) || 1;
      return h('div', { class: 'stb' }, h('span', null, n), h('div', { class: 'stbar' }, h('i', { class: 'k-' + k, style: 'width:' + Math.min(100, (v / max) * 100) + '%' })),
        h('b', null, '+' + Math.round(v * 100) + '%'), h('em', { class: d > 0 ? 'up' : d < 0 ? 'dn' : '' }, !eq && d ? (d > 0 ? '▲' : '▼') + Math.abs(d) : ''));
    });
    const ac1 = (r.anim && r.anim.c1) || (r.skin && r.skin.acc) || '#c8b080';
    const ac2 = (r.anim && r.anim.c2) || (r.skin && r.skin.reel) || ac1;
    const cardCls = 'item rodc rp-' + r.p + (r.anim ? ' has-anim' : '') + (eq ? ' eq' : '') + (locked ? ' is-lock' : '');
    return h('div', { class: cardCls, style: '--ac1:' + ac1 + ';--ac2:' + ac2 },
      h('div', { class: 'rhead' }, h('div', { class: 'ic' }, h('img', { src: PA.rodURL(r), alt: '' })),
        h('div', { class: 'grow' },
          h('h4', null, r.name),
          r.anim ? h('div', { class: 'ra-under' }, h('span', { class: 'ra-badge' }, '✦ BERANIMASI')) : null,
          h('span', { class: 'pw' }, '⚡ ×' + r.p), ' ', rarBadge(D.rodCapRi(r.p)))),
      bars,
      r.admin > 1 || r.dbl ? h('p', { class: 'small r-meta' }, statLine([r.admin > 1 ? `ADMIN ×${r.admin}` : '', r.dbl ? `Ganda ${Math.round(r.dbl * 100)}%` : ''])) : null,
      h('p', { class: 'small gold r-eff' }, r.eff + ': ' + r.effd),
      r.anim ? h('div', { class: 'rod-anim t-' + r.anim.tier },
        h('b', { class: 'ra-title' }, r.anim.title),
        h('p', { class: 'ra-desc' }, r.anim.desc)) : null,
      btn);
  }
  function baitPanel() {
    const s = S(), have = (x) => s.baits[x.id] || 0, cat = sub.baitCat == null ? -1 : sub.baitCat;
    const all = D.BAITS.filter((x) => cat < 0 || x.cat === cat).sort((a, c) => a.cat - c.cat || a.price - c.price);
    const x = all.find((y) => y.id === sub.baitSel) || all.find((y) => y.id === s.bait) || all[0];
    const n = have(x), eq = s.bait === x.id;
    const chips = [x.luck ? `Luck +${Math.round(x.luck * 100)}%` : '', x.speed ? `Gigit +${Math.round(x.speed * 100)}%` : '', x.mut ? `Mutasi +${Math.round(x.mut * 100)}%` : '', x.trash < 1 && x.trash > 0 ? `Sampah −${Math.round(x.trash * 100)}%` : '', x.admin > 1 ? `ADMIN ×${x.admin}` : ''].filter(Boolean);
    const buy = (q) => h('button', { class: 'btn sm cta', disabled: x.gems ? (s.gems | 0) < x.gems * q : s.coins < x.price * q, onclick: () => { const res = G.buyBait(x.id, q); PA.Audio.play(res === 'ok' ? 'buy' : 'error'); refresh(); } }, `Beli ${q} `, x.gems ? h('span', null, ico('gem'), ' ', fmt(x.gems * q)) : coin(x.price * q));
    const det = h('div', { class: 'item bdet' + (eq ? ' eq' : '') },
      h('img', { class: 'bbig', src: PA.baitURL(x.id), alt: '' }),
      h('h4', null, x.name), h('div', null, h('span', { class: 'gt c' + x.cat }, D.BAIT_CATS[x.cat]), ' ', h('span', { class: 'pw' }, 'Punya ' + n)),
      h('p', null, x.d),
      chips.length ? h('div', null, chips.map((c) => h('span', { class: 'tag' }, c))) : null,
      eq ? h('button', { class: 'btn sm', disabled: true }, '✓ Dipakai') : n > 0 ? h('button', { class: 'btn sm on', onclick: () => { G.equipBait(x.id); PA.Audio.play('click'); refresh(); } }, 'Pakai') : null,
      h('div', { class: 'bbuy' }, buy(10), buy(50)));
    const grid = h('div', { class: 'bgrid' }, all.map((y) => h('button', { class: 'bsl c' + y.cat + (y === x ? ' on' : ''), 'aria-label': y.name, title: y.name, onclick: () => { sub.baitSel = y.id; PA.Audio.play('tab'); refresh(); } },
      h('img', { src: PA.baitURL(y.id), alt: '' }), h('b', null, have(y)), s.bait === y.id ? h('i', null, '✓') : null)));
    const cats = h('div', { class: 'sub' }, ['Semua'].concat(D.BAIT_CATS).map((nm, i) => h('button', { class: 'btn sm' + (cat === i - 1 ? ' on' : ''), onclick: () => { sub.baitCat = i - 1; sub.baitSel = null; PA.Audio.play('tab'); refresh(); } }, nm)));
    return h('div', null, cats, h('div', { class: 'baitp' }, det, grid));
  }

  /* ============================================================
     TAS
     ============================================================ */
  function sellOne(it) {
    const s = S(), i = s.bag.indexOf(it); if (i < 0) return;
    s.bag.splice(i, 1);
    const v = G.sell(it, true);
    G.checkAch(); PA.Audio.play('sell'); toast('+' + fmt(v) + ' koin', 'good');
  }
  function tabBag(b) {
    const s = S(), cap = G.bagCap(), n = s.bag.length;
    b.appendChild(h('div', { class: 'row', style: 'margin-bottom:.4rem' }, ico('bag'), h('b', null, `Tas ${n}/${cap}`), h('div', { class: 'grow bar' }, h('i', { style: `width:${Math.min(100, (n / cap) * 100)}%;background:${n >= cap ? 'var(--bad)' : 'var(--ok)'}` }))));
    const total = s.bag.reduce((a, it) => a + (it.fav ? 0 : G.valueOf(it)), 0);
    const bulk = (label, pred, cls) => h('button', { class: 'btn sm ' + (cls || ''), onclick: () => { const r = G.sellBag(pred); if (r.n) { PA.Audio.play('sell'); toast(`Terjual ${r.n} ikan: +${fmt(r.tot)}`, 'good'); } else PA.Audio.play('error'); refresh(); } }, label);
    b.appendChild(h('div', { class: 'sub' },
      bulk('Jual semua (' + fmt(total) + ')', () => true, 'cta'),
      bulk('≤ Uncommon', (it) => D.FI[it.id].ri <= 2),
      bulk('≤ Rare', (it) => D.FI[it.id].ri <= 3),
      bulk('Hanya sampah', (it) => D.FI[it.id].ri === 0)));
    b.appendChild(h('p', { class: 'small dim', style: 'margin:0 0 .5rem' }, 'Tandai ★ untuk melindungi ikan dari “Jual semua”. Ikan di Akuarium menghasilkan koin pasif.'));
    if (!n) { b.appendChild(h('div', { class: 'empty' }, 'Tasmu kosong. Ayo mancing!')); return; }
    const items = s.bag.slice().sort((a, c) => D.FI[c.id].ri - D.FI[a.id].ri || G.valueOf(c) - G.valueOf(a));
    const list = h('div', { class: 'list' }); b.appendChild(list);
    items.forEach((it) => {
      const f = D.FI[it.id];
      list.appendChild(h('div', { class: 'item' },
        h('div', { class: 'ic', style: it.fav ? 'border-color:var(--gold)' : '' }, fishImg(f, it.mut)),
        h('div', { class: 'grow' }, h('h4', null, f.name), h('p', null, rarName(f.ri), ' · ', PA.fmtKg(it.kg), ' · ', coin(G.valueOf(it))), h('div', null, mutTags(it))),
        h('div', { class: 'act' },
          h('button', { class: 'btn sm cta', onclick: () => { sellOne(it); refresh(); } }, 'Jual'),
          h('div', { class: 'row' },
            h('button', { class: 'btn sm grow' + (it.fav ? ' on' : ''), onclick: () => { it.fav = !it.fav; PA.Audio.play('click'); refresh(); } }, '★'),
            h('button', { class: 'btn sm grow', title: 'Taruh di akuarium', onclick: () => { const r = G.aqPut(it.uid); PA.Audio.play(r === 'ok' ? 'unlock' : 'error'); toast(r === 'ok' ? 'Masuk akuarium' : r === 'full' ? 'Akuarium penuh' : '', r === 'ok' ? 'good' : 'bad'); refresh(); } }, ico('tank'))))));
    });
  }

  /* ============================================================
     INDEKS
     ============================================================ */
  function tabDex(b) {
    const s = S(), dev = false; // mode dev dihapus: kontrol game kini lewat Admin Panel web
    if (sub.dexId && D.FI[sub.dexId]) return dexDetail(b, D.FI[sub.dexId]);
    /* indeks dipisah per pulau; bawaan: pulau tempatmu berdiri */
    const isle = sub.dexI || PA.World.cur, pool = D.FISH.filter((f) => isle === 'all' || D.inIsle(f, isle));
    const mids = [...new Set(D.LOCS.map((l) => (D.IL && D.IL[l.id] ? 'rahasia' : PA.World.mapOfLoc(l.id))))];
    b.appendChild(h('div', { class: 'sub' }, ['all', ...mids].map((m) => h('button', { class: 'btn sm' + (isle === m ? ' on' : ''), 'data-dexisle': m, onclick: () => { sub.dexI = m; PA.Audio.play('tab'); refresh(); } }, m === 'all' ? 'Semua pulau' : m === 'rahasia' ? 'Pulau Rahasia' : PA.World.mapInfo(m).name))));
    const real = pool.filter((f) => f.rar !== 'trash'), total = real.length, got = real.filter((f) => s.dex[f.id]).length;
    b.appendChild(h('div', { class: 'row', style: 'margin-bottom:.4rem' }, h('b', null, `Ditemukan ${got}/${total}`), h('div', { class: 'grow bar' }, h('i', { style: `width:${total ? (got / total) * 100 : 0}%` }))));
    const fl = sub.dexF == null ? -1 : sub.dexF;
    b.appendChild(h('div', { class: 'sub' }, [-1, ...D.RAR.map((r, i) => i)].map((i) => h('button', { class: 'btn sm' + (fl === i ? ' on' : ''), style: i >= 0 && fl !== i ? 'color:' + D.RAR[i].color : '', onclick: () => { sub.dexF = i; PA.Audio.play('tab'); refresh(); } }, i < 0 ? 'Semua' : D.RAR[i].name))));
    const grid = h('div', { class: 'grid' }); b.appendChild(grid);
    pool.filter((f) => fl < 0 || f.ri === fl).sort((a, b) => a.ri - b.ri).forEach((f) => { // spesies tambahan ikut kelompok rarity-nya
      const d = s.dex[f.id], known = !!d || dev;
      grid.appendChild(h('button', { class: 'cell' + (known ? '' : ' unk'), onclick: () => { sub.dexId = f.id; sub.dexMut = null; PA.Audio.play('click'); refresh(); $('mbody').scrollTop = 0; } },
        h('div', { class: 'im' }, lazyFish(f)),
        h('div', { class: 'nm' }, known ? f.name : '???'),
        h('div', { class: 'bar', style: `background:${f.ri >= 10 ? 'linear-gradient(90deg,#ff7a8a,#ffd36a,#6ad0ff)' : D.RAR[f.ri].color}`, title: D.RAR[f.ri].name }),
        d && h('div', { class: 'dim' }, '×' + d.n),
        (f.np || 1) >= 2 && h('div', { class: 'np' + ((f.np || 1) > G.rodOf().p ? ' hi' : '') }, '⚡' + f.np)));
    });
  }
  function dexDetail(b, f) {
    const s = S(), d = s.dex[f.id], dev = false, known = !!d;
    b.appendChild(h('button', { class: 'btn sm', onclick: () => { sub.dexId = null; PA.Audio.play('back'); refresh(); } }, '← Kembali'));
    const mut = sub.dexMut || null;
    const spr = PA.fishSprite(f, mut);
    const sc = Math.max(1, Math.min(5, Math.floor(150 / Math.max(spr.w, spr.h))));
    const cv = h('canvas', { width: spr.w * 4, height: spr.h * 4, style: `width:${spr.w * sc}px;height:${spr.h * sc}px;${known ? '' : 'filter:brightness(0) opacity(.5)'}` });
    const cx = cv.getContext('2d'); let fi = 0;
    const draw = () => { cx.clearRect(0, 0, spr.w * 4, spr.h * 4); const fr = spr.frames[fi++ % spr.frames.length]; cx.imageSmoothingEnabled = !fr.img; cx.drawImage(PA.hdSprite ? PA.hdSprite(fr) : fr, 0, 0, spr.w * 4, spr.h * 4); };
    draw(); dexTimer = setInterval(draw, 66);
    const r = D.RAR[f.ri];
    b.appendChild(h('div', { class: 'item', style: 'margin-top:.5rem;flex-direction:column;text-align:center' },
      h('div', { style: `width:100%;min-height:${Math.max(160, spr.h * sc + 24)}px;display:grid;place-items:center;background:radial-gradient(circle at 50% 55%, ${r.prism ? '#6a5a30' : r.color + '55'} 0, #0b222c 70%);border:2px solid #000` }, cv),
      h('div', null, rarBadge(f.ri), f.night && h('span', { class: 'tag' }, 'Malam'), (f.np || 1) >= 2 && h('span', { class: 'tag', style: 'font-weight:900;color:' + ((f.np || 1) > G.rodOf().p ? 'var(--bad)' : 'var(--ok)') }, '⚡×' + f.np + ' joran')),
      h('h3', { style: 'margin:.2rem 0' }, known ? f.name : '???'),
      h('p', { style: 'font-style:italic' }, known ? f.desc : 'Belum pernah ditangkap.'),
      h('table', { class: 't' },
        h('tr', null, h('td', null, 'Habitat'), h('td', { class: 'r' }, f.locs.length >= 9 ? 'Semua tempat' : f.locs.map((l) => D.LI[l].name).join(', '))),
        h('tr', null, h('td', null, 'Berat'), h('td', { class: 'r' }, known ? (f.kg[0] === f.kg[1] ? PA.fmtKg(f.kg[0]) : PA.fmtKg(f.kg[0]) + ' – ' + PA.fmtKg(f.kg[1])) : '???')),
        h('tr', null, h('td', null, 'Harga dasar'), h('td', { class: 'r' }, known ? coin(f.price) : '???')),
        h('tr', null, h('td', null, 'Syarat joran'), h('td', { class: 'r', style: 'font-weight:900;color:' + ((f.np || 1) > G.rodOf().p ? 'var(--bad)' : 'var(--ok)') }, (f.np || 1) <= 1 ? 'Joran apa pun' : 'Membutuhkan joran ⚡×' + f.np)),
        h('tr', null, h('td', null, 'Kesulitan tarik'), h('td', { class: 'r' }, '★'.repeat(Math.ceil(f.diff / 2)) + '☆'.repeat(5 - Math.ceil(f.diff / 2)))),
        h('tr', null, h('td', null, 'Ditangkap'), h('td', { class: 'r' }, d ? d.n + '×' : '0×')),
        h('tr', null, h('td', null, 'Rekor berat'), h('td', { class: 'r' }, d ? PA.fmtKg(d.best) : '-'))),
    ));
    if ((f.np || 1) > G.rodOf().p) b.appendChild(h('p', { class: 'bad small', style: 'margin:.4rem 0 0;font-weight:800' }, `Jorannmu ⚡×${G.rodOf().p} terlalu lemah: senar akan putus saat ikan ini menyambar. Cari joran ⚡×${f.np} atau lebih di Toko.`));
    if (f.ri > 0) {
      b.appendChild(h('div', { class: 'sect' }, 'Mutasi & Ukuran ' + (d ? Object.keys(d.muts).length : 0) + '/' + (D.MUTS.length + D.SIZES.length)));
      const chips = h('div', { class: 'sub' });
      chips.appendChild(h('button', { class: 'btn sm' + (!mut ? ' on' : ''), onclick: () => { sub.dexMut = null; refresh(); } }, 'Asli'));
      D.MUTS.concat(D.SIZES).forEach((m) => {
        const has = (d && d.muts[m.id]) || dev;
        if (!PA.MUTFX[m.id]) { chips.appendChild(h('span', { class: 'tag', style: has ? 'color:' + m.col : 'opacity:.4' }, has ? m.name + (d && d.muts[m.id] ? ' ×' + d.muts[m.id] : '') : '???')); return; }
        chips.appendChild(h('button', { class: 'btn sm' + (mut === m.id ? ' on' : ''), style: has ? '' : 'opacity:.4', disabled: !has, onclick: () => { sub.dexMut = m.id; refresh(); } }, has ? m.name : '???'));
      });
      b.appendChild(chips);
    }
    const isDev = !!(PA.Dev && (PA.Dev.role() === 'admin' || PA.Dev.role() === 'dev'));
    if (isDev) {
      b.appendChild(h('div', { class: 'sect' }, 'Kontrol Developer'));
      b.appendChild(h('button', {
        class: 'btn cta',
        style: 'width:100%;margin-top:.3rem',
        onclick: () => {
          const isSize = !!(mut && D.SIZES && D.SIZES.some((x) => x.id === mut));
          G.devForce = { id: f.id, mut: isSize ? null : (mut || null), size: isSize ? mut : null };
          PA.Audio.play('unlock');
          toast('Lemparan berikutnya: ' + f.name + (mut && D.MI[mut] ? ' (' + D.MI[mut].name + ')' : ''), 'warn');
          close();
        }
      }, 'Pancing ikan ini selanjutnya'));
    }
  }

  /* ============================================================
     POHON SKILL: maksimalkan satu skill untuk membuka skill di bawahnya
     ============================================================ */
  function tabSkill(b) {
    const s = S();
    b.appendChild(h('div', { class: 'row', style: 'margin-bottom:.3rem' }, h('span', { class: 'big gold' }, ico('star'), ' ', s.sp), h('span', { class: 'muted small' }, 'poin skill'),
      h('button', { class: 'btn sm right', onclick: () => { const cost = s.lvl * 100; const spent = D.SKILLS.some((x) => G.skill(x.id) > 0); if (!spent) return toast('Belum ada skill dipakai'); ask(`Reset semua skill? Biaya ${PA.fmtFull(cost)} koin. Poin dikembalikan.`, () => { if (s.coins < cost) { PA.Audio.play('error'); return toast('Koin kurang', 'bad'); } s.coins -= cost; G.resetSkills(); refresh(); }); } }, 'Reset')));
    b.appendChild(h('p', { class: 'small dim', style: 'margin:0 0 .5rem' }, 'Maksimalkan satu skill untuk membuka skill di bawahnya. Poin: tiap naik level (sampai Lv 200) dan tiap kelipatan 5.'));
    const tree = h('div', { class: 'tree' }); b.appendChild(tree);
    D.BRANCH.forEach((bn, bi) => {
      const col = h('div', { class: 'branch' }, h('h5', null, bn)); tree.appendChild(col);
      D.SKILLS.filter((x) => x.br === bi).forEach((sd) => {
        const lv = G.skill(sd.id), max = lv >= sd.max, open = G.skillOpen(sd) || lv > 0, c = max ? 0 : G.skillCost(sd, lv);
        if (sd.req) col.appendChild(h('i', { class: 'link' + (open ? ' on' : '') }));
        col.appendChild(h('div', { class: 'node' + (max ? ' max' : open ? '' : ' lock') },
          h('div', { class: 'nh' }, h('img', { src: PA.iconURL(open ? sd.icon : 'lock'), alt: '' }), h('b', null, sd.name), h('span', { class: 'pw' }, `${lv}/${sd.max}`)),
          h('p', null, open ? sd.dn : 'Terkunci: maksimalkan ' + D.SI[sd.req].name + ' dulu.'),
          h('p', { class: 'gold' }, lv ? sd.d(lv) : sd.d(1), lv && !max ? ' → ' + sd.d(lv + 1) : ''),
          h('button', { class: 'btn sm cta', disabled: max || !open || s.sp < c, onclick: () => { const r = G.upSkill(sd.id); PA.Audio.play(r === 'ok' ? 'unlock' : 'error'); if (r === 'ok') G.save(); refresh(); } }, max ? 'MAX' : !open ? 'Terkunci' : '+ ' + c + ' poin')));
      });
    });
  }

  /* ============================================================
     PETA
     ============================================================ */
  /* ---------- peta mini dunia ---------- */
  const MM = { key: '', c: null };
  const MMCOL = { 1: '#6ab04a', 2: '#3a7a3a', 3: '#e8d49a', 4: '#f0f6fa', 5: '#5a4a4a', 6: '#5a6a3a', 7: '#d8d0f0', 8: '#5a3a8a', 9: '#7a6ac0', 10: '#2a2a70', 11: '#1a4a5a', 12: '#b89a6a', 13: '#8a5a2a', 14: '#666', 15: '#c8b88a', 16: '#e8a0c0' };
  const MMZ = { danau: '#3a9ad8', kolam: '#58c8e0', sungai: '#2a8ac0', rawa: '#2a5a3a', teluk: '#3ac0d0', karang: '#20a8b0', laut: '#2a6fa8', dalam: '#12407a', beku: '#7ac8e8', magma: '#e8501a', langit: '#c0b0f0', hampa: '#401a70', gua: '#58e0f0', bintang: '#6a6ae8', palung: '#0a3a4a', sakura: '#58b8d0' };
  const MMI = { toko: '#ffd24a', akuarium_room: '#4ad8f0', karakter: '#ff7ac0', gaya: '#ff7ac0', skill: '#a070ff', misi: '#ffb040', peta: '#ffffff', tas: '#c0a070' };
  function miniMap() {
    const Wd = PA.World, sc = 3, s = S(), key = Wd.cur + '|' + Object.keys(s.found || {}).sort().join(',');
    if (MM.key !== key || !MM.c) {
      const c = document.createElement('canvas'); c.width = Wd.MW * sc; c.height = Wd.MH * sc; const x = c.getContext('2d');
      const seaC = MMZ[(Wd.mapInfo(Wd.cur) || {}).sea] || '#2a6fa8', isSecret = (k) => { const ar = Wd.AREAS[Wd.are[k]]; return !!(ar && ar.hidden && !(s.found || {})[ar.fid]); };
      for (let j = 0; j < Wd.MH; j++) for (let i = 0; i < Wd.MW; i++) {
        const k = j * Wd.MW + i, t = Wd.ter[k], secret = isSecret(k);
        x.fillStyle = secret ? seaC : t === 0 ? (MMZ[Wd.ZN[Wd.zon[k] - 1]] || '#2a6fa8') : (MMCOL[t] || '#6ab04a'); /* pulau rahasia yang belum ditemukan tampak seperti laut biasa */
        x.fillRect(i * sc, j * sc, sc, sc);
        if (!secret && Wd.sol[k] && t !== 0 && t !== 14) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(i * sc + 1, j * sc + 1, sc - 1, sc - 1); }
      }
      Wd.inter.forEach((o) => { if (isSecret(Math.floor(o.y / 8) * Wd.MW + Math.floor(o.x / 8))) return; const px = Math.round(o.x / 8 * sc), py = Math.round(o.y / 8 * sc); x.fillStyle = '#000'; x.fillRect(px - 3, py - 3, 7, 7); x.fillStyle = MMI[o.act] || '#fff'; x.fillRect(px - 2, py - 2, 5, 5); });
      MM.key = key; MM.c = c;
    }
    return MM.c;
  }
  const HINT = { gua: 'Pulau Pemula: di balik tebing di utara hutan.', bintang: 'Pulau Salju: pojok barat laut, di balik tebing.', palung: 'Pulau Rawa: pojok tenggara, di balik tebing.' };
  function tabMap(b) {
    const s = S(), Wd = PA.World, Pl = PA.Play;
    b.appendChild(h('div', { class: 'sect', style: 'margin-top:0' }, 'Peta Dunia RaDelWish'));
    const cvs = h('canvas', { width: Wd.MW * 3, height: Wd.MH * 3, style: 'width:100%;image-rendering:pixelated;border:2px solid #000;background:#0b222c' });
    const cx = cvs.getContext('2d'); cx.drawImage(miniMap(), 0, 0);
    let px = Pl.P.x, py = Pl.P.y;
    if (Pl.mode === 'aq') { const d = Wd.inter.find((i) => i.act === 'akuarium_room'); if (d) { px = d.x; py = d.y; } }
    const mx = Math.round(px / 8 * 3), my = Math.round(py / 8 * 3);
    if (PA.MP && PA.MP.positions) PA.MP.positions().forEach((o) => { const ox = Math.round(o.x / 8 * 3), oy = Math.round(o.y / 8 * 3); cx.fillStyle = '#000'; cx.fillRect(ox - 3, oy - 3, 7, 7); cx.fillStyle = '#5cf08a'; cx.fillRect(ox - 2, oy - 2, 5, 5); });
    cx.fillStyle = '#000'; cx.fillRect(mx - 5, my - 1, 11, 3); cx.fillRect(mx - 1, my - 5, 3, 11);
    cx.fillStyle = '#ff3b4e'; cx.fillRect(mx - 4, my, 9, 1); cx.fillRect(mx, my - 4, 1, 9);
    b.appendChild(cvs);
    b.appendChild(h('p', { class: 'small dim', style: 'margin:.3rem 0 .6rem' }, 'Kamu di ' + Wd.mapInfo(Wd.cur).name + '. Tanda merah = posisimu, titik hijau = pemain lain. Kotak berwarna = bangunan (kuning Toko, biru Akuarium, merah muda Salon, ungu Skill, oranye Misi). Pindah cepat hanya antar pulau; di dalam satu pulau, jalan kaki ke perairannya.'));
    const list = h('div', { class: 'list' }); b.appendChild(list);
    if (D.ISLES && PA.Sail) {
      const nf = D.ISLES.filter((i) => s.found && s.found[i.id]).length;
      list.appendChild(h('div', { class: 'item' }, h('div', { class: 'ic' }, ico('boat', 'big')),
        h('div', { class: 'grow' }, h('h4', null, 'Pelabuhan Kapal'), h('p', null, 'Beli kapal, lalu berlayar ke pulau rahasia di tengah laut. Pulau rahasia ditemukan: ' + nf + '/' + D.ISLES.length + '.')),
        h('div', { class: 'act' }, h('button', { class: 'btn sm cta', onclick: () => open('pelabuhan') }, 'Buka'))));
    }
    const travel = (locId) => { if (G.fs.st !== 'idle') { toast('Selesaikan memancing dulu', 'warn'); return; } close(); Pl.teleportTo(locId); };
    const known = (l) => !l.hidden || (s.found && s.found[l.id]);
    const zoneRow = (l) => {
      const hid = !!l.hidden, islet = !!(D.IL && D.IL[l.id]), own = s.locs.includes(l.id), lock = !own && (hid || islet) && s.lvl < l.lvl;
      if (!known(l)) return h('div', { class: 'item lock' }, h('div', { class: 'ic' }, ico('lock', 'big')),
        h('div', { class: 'grow' }, h('h4', null, '??? Spot Tersembunyi'), h('p', null, (D.IL && D.IL[l.id] && D.IL[l.id].clue) || HINT[l.id] || 'Jelajahi ujung-ujung dunia.'), h('p', { class: 'gold' }, 'Ikan di sini bisa jauh melampaui Eternal!')));
      const n = D.FISH.filter((f) => f.locs.includes(l.id)).length;
      let btn;
      if (own && islet) btn = h('button', { class: 'btn sm cta', onclick: () => { if (G.fs.st !== 'idle') { toast('Selesaikan memancing dulu', 'warn'); return; } if (PA.Sail) PA.Sail.openFor(l.id); } }, 'Naik Kapal');
      else if (own) btn = h('span', { class: 'tag', style: 'color:var(--ok)' }, 'Terbuka');
      else if (lock) btn = h('button', { class: 'btn sm', disabled: true }, 'Butuh Lv ' + l.lvl);
      else btn = h('button', { class: 'btn sm cta', disabled: s.coins < l.cost, onclick: () => { const r = G.unlockLoc(l.id); PA.Audio.play(r === 'ok' ? 'unlock' : 'error'); if (r === 'ok') { toast(l.name + ' terbuka!', 'good'); refresh(); } } }, 'Buka ', coin(l.cost));
      return h('div', { class: 'item' + (lock ? ' lock' : '') },
        h('div', { class: 'ic', style: `background:linear-gradient(${l.sky[0]} 0 45%, ${l.water[0]} 45% 70%, ${l.water[2]} 70%);width:4rem` }),
        h('div', { class: 'grow' }, h('h4', null, l.name, hid && h('span', { class: 'tag', style: 'color:#ffd36a' }, 'Rahasia')), h('p', null, l.desc), h('p', { class: 'gold' }, `Luck +${Math.round(l.luck * 100)}% · ${n} spesies` + (l.szb > 1 ? ` · ikan raksasa ×${l.szb}` : '') + (l.id === 'hampa' ? ' · ADMIN & GREATEST ×1,5' : ''))),
        h('div', { class: 'act' }, btn));
    };
    /* satu tombol pindah per pulau */
    const land = D.LOCS.filter((l) => !(D.IL && D.IL[l.id]));
    [...new Set(land.map((l) => Wd.mapOfLoc(l.id)))].forEach((mid) => {
      const zones = land.filter((l) => Wd.mapOfLoc(l.id) === mid), here = mid === Wd.cur, mine = zones.find((l) => s.locs.includes(l.id) && known(l));
      list.appendChild(h('div', { class: 'row isle' }, h('b', { class: 'grow' }, Wd.mapInfo(mid).name),
        h('button', { class: 'btn sm ok', 'data-isle-go': mid, disabled: here || !mine, onclick: () => travel(mine.id) }, here ? 'Kamu di sini' : mine ? 'Pergi' : 'Buka areanya dulu')));
      zones.forEach((l) => list.appendChild(zoneRow(l)));
    });
    const sea = D.LOCS.filter((l) => D.IL && D.IL[l.id]);
    if (sea.length) { list.appendChild(h('div', { class: 'row isle' }, h('b', null, 'Pulau rahasia di laut'))); sea.forEach((l) => list.appendChild(zoneRow(l))); }
  }

  /* ============================================================
     MISI & PENCAPAIAN
     ============================================================ */
  function tabQuests(b) {
    const s = S(), k = sub.misi || 'harian';
    b.appendChild(subBar('misi', [['harian', 'Harian'], ['prestasi', 'Pencapaian']], 'harian'));
    if (k === 'harian') {
      b.appendChild(h('p', { class: 'small dim', style: 'margin:0 0 .5rem' }, 'Misi diperbarui setiap hari.'));
      const list = h('div', { class: 'list' }); b.appendChild(list);
      s.quests.list.forEach((q, i) => {
        const t = D.QUESTS.find((x) => x.id === q.tid), r = t.r(q.n), done = q.prog >= q.n;
        list.appendChild(h('div', { class: 'item' },
          h('div', { class: 'grow' }, h('h4', null, t.t(q.n)), h('div', { class: 'bar qbar' }, h('i', { style: `width:${(q.prog / q.n) * 100}%` })), h('p', null, `${PA.fmt(q.prog)}/${PA.fmt(q.n)} · Hadiah: `, coin(r.coin), ` + ${PA.fmt(r.xp)} XP`)),
          h('div', { class: 'act' }, h('button', { class: 'btn sm ' + (done && !q.claimed ? 'cta' : ''), disabled: !done || q.claimed, onclick: () => { const rr = G.claimQuest(i); if (rr) { PA.Audio.play('unlock'); toast('Hadiah diambil!', 'good'); } refresh(); } }, q.claimed ? 'Selesai' : done ? 'Ambil' : 'Belum'))));
      });
    } else {
      const list = h('div', { class: 'list' }); b.appendChild(list);
      D.ACH.forEach((a) => {
        const got = !!s.ach[a.id];
        list.appendChild(h('div', { class: 'item' + (got ? ' eq' : ' lock') },
          h('div', { class: 'ic' }, ico(got ? 'check' : 'lock', 'big')),
          h('div', { class: 'grow' }, h('h4', null, a.n), h('p', null, a.d), h('p', { class: 'gold' }, 'Hadiah: ', a.r.coin ? coin(a.r.coin) : '', a.r.sp ? ` +${a.r.sp} poin skill` : ''))));
      });
    }
  }

  /* ============================================================
     AKUARIUM
     ============================================================ */
  const rt = (v) => (v < 10 ? v.toFixed(1).replace('.', ',') : PA.fmt(v));
  function tabAq(b) {
    const s = S(), mode = sub.akuarium || 'tank', th = D.AQTI[s.aqTheme] || D.AQT[0];
    const pend = h('b', { class: 'gold' }, '');
    const upd = () => { pend.textContent = ''; pend.append(ico('coin'), ' ' + PA.fmtFull(G.aqPending())); };
    upd(); aqTimer = setInterval(upd, 1000);
    const inRoom = PA.Play && PA.Play.mode === 'aq';
    b.appendChild(h('div', { class: 'item' },
      h('div', { class: 'ic' }, ico('tank', 'big')),
      h('div', { class: 'grow' }, h('h4', null, 'Akuarium Pasif'), h('p', null, `Ikan yang dipajang menghasilkan ±${rt(G.aqRate())} koin/menit (maks 8 jam offline). Tema "${th.name}" memberi bonus +${Math.round(th.bonus * 100)}%.`), h('p', null, 'Siap diambil: ', pend)),
      h('div', { class: 'act' },
        h('button', { class: 'btn sm cta', onclick: () => { const n = G.aqCollect(); PA.Audio.play(n ? 'sell' : 'error'); if (n) toast('+' + fmt(n) + ' koin', 'good'); refresh(); } }, 'Ambil'),
        !inRoom && h('button', { class: 'btn sm', onclick: () => { if (G.fs.st !== 'idle') return toast('Selesaikan memancing dulu', 'warn'); close(); PA.Play.enterAq(); } }, 'Kunjungi'))));
    b.appendChild(subBar('akuarium', [['tank', 'Tangki Ikan'], ['tema', 'Tema Ruangan (' + s.aqThemes.length + '/' + D.AQT.length + ')']], 'tank'));
    if (mode === 'tema') {
      const list = h('div', { class: 'list' }); b.appendChild(list);
      D.AQT.forEach((t) => {
        const own = s.aqThemes.includes(t.id), on = s.aqTheme === t.id, lock = !own && s.lvl < t.lvl;
        let btn;
        if (on) btn = h('button', { class: 'btn sm', disabled: true }, 'Dipakai');
        else if (own) btn = h('button', { class: 'btn sm ok', onclick: () => { G.aqThemeSet(t.id); PA.Audio.play('unlock'); toast('Tema ' + t.name + ' dipasang', 'good'); refresh(); } }, 'Pakai');
        else if (lock) btn = h('button', { class: 'btn sm', disabled: true }, 'Butuh Lv ' + t.lvl);
        else btn = h('button', { class: 'btn sm cta', disabled: s.coins < t.price, onclick: () => { const r = G.aqThemeBuy(t.id); PA.Audio.play(r === 'ok' ? 'unlock' : 'error'); if (r === 'ok') toast('Tema ' + t.name + ' dibeli & dipasang!', 'good'); refresh(); } }, 'Beli ', coin(t.price));
        list.appendChild(h('div', { class: 'item' + (on ? ' eq' : '') + (lock ? ' lock' : '') },
          h('div', { class: 'ic', style: 'width:5.6rem;height:3.5rem;padding:0' }, h('img', { src: PA.Aqua.previewURL(t.id), alt: t.name, style: 'width:100%;height:100%;image-rendering:pixelated' })),
          h('div', { class: 'grow' }, h('h4', null, t.name), h('p', null, t.d), h('p', { class: 'gold' }, t.bonus ? 'Koin akuarium +' + Math.round(t.bonus * 100) + '%' : 'Tema awal')),
          h('div', { class: 'act' }, btn)));
      });
      return;
    }
    const grid = h('div', { class: 'grid', style: 'margin-top:.2rem' }); b.appendChild(grid);
    const mul = G.aqBonus ? G.aqBonus() : 1;
    for (let i = 0; i < 24; i++) {
      const it = s.aq[i];
      if (i >= s.aqSlots) { grid.appendChild(h('button', { class: 'cell lock', onclick: () => toast('Beli slot baru lewat tombol di bawah', 'warn') }, h('div', { class: 'im' }, ico('lock', 'big')), h('div', { class: 'nm dim' }, 'Tangki ' + (i + 1)))); continue; }
      if (it) { const f = D.FI[it.id]; grid.appendChild(h('button', { class: 'cell', title: 'Ketuk untuk mengambil kembali', onclick: () => { const r = G.aqTake(it.uid); PA.Audio.play(r === 'ok' ? 'click' : 'error'); if (r === 'bag') toast('Tas penuh', 'bad'); refresh(); } }, h('div', { class: 'im' }, fishImg(f, it.mut)), h('div', { class: 'nm' }, (i + 1) + '. ' + f.name), h('div', { class: 'gold' }, '+' + rt(G.valueOf(it) * 0.0006 * mul) + '/mnt'))); }
      else grid.appendChild(h('button', { class: 'cell', onclick: () => { sub.toko = null; open('tas'); toast('Ketuk ikon akuarium di ikanmu', 'warn'); } }, h('div', { class: 'im dim', style: 'font-size:2rem' }, '+'), h('div', { class: 'dim' }, 'Kosong ' + (i + 1))));
    }
    if (s.aqSlots < 24) { const c = G.aqSlotCost(); b.appendChild(h('button', { class: 'btn cta', style: 'margin-top:.6rem', disabled: s.coins < c, onclick: () => { if (G.aqBuySlot()) { PA.Audio.play('buy'); toast('Slot baru!', 'good'); } refresh(); } }, 'Tambah slot tangki ', coin(c))); }
  }

  /* ============================================================
     KARAKTER & PET
     ============================================================ */
  function tabChar(b) {
    const s = S();
    b.appendChild(h('p', { class: 'small dim', style: 'margin:0 0 .4rem' }, 'Pet mengikutimu berkeliling dan memberi bonus pasif selama dipakai. Pet yang dibeli menjadi milikmu selamanya.'));
    const list = h('div', { class: 'list' }); b.appendChild(list);
    D.PETS.forEach((p) => {
      const own = s.pets.includes(p.id), on = s.pet === p.id, need = p.need && !s.dex[p.need], lock = !own && !need && s.lvl < p.lvl;
      let btn;
      if (on) btn = h('button', { class: 'btn sm', disabled: true }, 'Dipakai');
      else if (own) btn = h('button', { class: 'btn sm ok', onclick: () => { G.petUse(p.id); PA.Audio.play('unlock'); refresh(); } }, 'Pakai');
      else if (need) btn = h('button', { class: 'btn sm', disabled: true }, 'Tangkap ' + (D.FI[p.need] ? D.FI[p.need].name : '???'));
      else if (lock) btn = h('button', { class: 'btn sm', disabled: true }, 'Butuh Lv ' + p.lvl);
      else btn = h('button', { class: 'btn sm cta', disabled: s.coins < p.price, onclick: () => { const r = G.petBuy(p.id); PA.Audio.play(r === 'ok' ? 'unlock' : 'error'); if (r === 'ok') toast(p.n + ' kini milikmu!', 'good'); refresh(); } }, p.price ? ['Adopsi ', coin(p.price)] : 'Ambil');
      list.appendChild(h('div', { class: 'item' + (on ? ' eq' : '') + (lock || need ? ' lock' : '') },
        h('div', { class: 'ic' }, h('img', { src: PA.petURL(p.id), alt: p.n, style: 'image-rendering:pixelated;max-width:90%;max-height:90%' })),
        h('div', { class: 'grow' }, h('h4', null, p.n), h('p', null, p.d), h('p', { class: 'gold' }, p.pd)),
        h('div', { class: 'act' }, btn)));
    });
  }

  /* ============================================================
     STATISTIK + TABEL PELUANG
     ============================================================ */
  function tabStats(b) {
    const s = S(), c = G.calc(), ot = G.oddsTable(c), st = s.stats;
    if (PA.Ctl && PA.Ctl.pid) b.appendChild(h('div', { class: 'pidbox' }, h('small', null, 'ID Akun'), h('b', null, PA.Ctl.pid), h('button', { class: 'btn sm', onclick: () => { try { navigator.clipboard.writeText(PA.Ctl.pid).then(() => toast('ID disalin', 'good'), () => toast('ID: ' + PA.Ctl.pid)); } catch (e) { toast('ID: ' + PA.Ctl.pid); } } }, 'Salin')));
    b.appendChild(h('div', { class: 'sect' }, 'Peluang per lemparan (kondisi sekarang)'));
    const t = h('table', { class: 't' });
    t.appendChild(h('tr', null, h('th', null, 'Rarity'), h('th', { class: 'r' }, 'Peluang'), h('th', { class: 'r' }, 'Pernah')));
    ot.slice().reverse().forEach((o) => {
      const sp = o.i >= 9;
      t.appendChild(h('tr', { style: sp ? 'background:rgba(255,211,106,.07)' : '' }, h('td', null, rarName(o.i)), h('td', { class: 'r' }, sp ? h('b', null, oddsText(o.p)) : (o.p * 100 < 0.01 ? '<0,01%' : (o.p * 100).toFixed(o.p < 0.01 ? 2 : 1) + '%') + '  (' + oddsText(o.p) + ')'), h('td', { class: 'r' }, st.byRar[o.i] || 0)));
    });
    b.appendChild(t);
    b.appendChild(h('p', { class: 'small dim' }, `Memperkecil angka ADMIN & GREATEST: skill Berkah Admin, joran Celestial/Hampa, umpan Sisik Naga/Esens Hampa, lokasi Rongga Hampa, dan bintang Kebangkitan. Batas terkecil: ADMIN 1 : ${PA.fmtFull(D.ADMIN_MIN_ODDS)}, GREATEST 1 : ${PA.fmtFull(D.GREAT_MIN_ODDS)}. Lemparan sejak ADMIN terakhir: ${PA.fmtFull(st.sinceAdmin)}.`));
    b.appendChild(h('div', { class: 'sect' }, 'Kekuatanmu'));
    const rows = [['Luck', '×' + c.luck.toFixed(2)], ['Kecepatan gigit', '×' + c.speed.toFixed(2)], ['Peluang mutasi', (c.mut * 100).toFixed(1) + '%'], ['Pengali harga', '×' + c.val.toFixed(2)], ['Pengali sampah', '×' + c.trash.toFixed(2)], ['Pengali ADMIN/GREATEST', '×' + c.admin.toFixed(2)], ['Zona tarik', '+' + Math.round(c.ctrl * 100) + '%'], ['Tangkapan ganda', Math.round(c.dbl * 100) + '%']];
    b.appendChild(h('table', { class: 't' }, rows.map(([a, v]) => h('tr', null, h('td', null, a), h('td', { class: 'r' }, v)))));
    b.appendChild(h('div', { class: 'sect' }, 'Catatan perjalanan'));
    const rows2 = [['Waktu bermain', PA.fmtTime(st.play)], ['Total lemparan', PA.fmtFull(st.casts)], ['Total ikan', PA.fmtFull(st.catches)], ['Ikan bermutasi', PA.fmtFull(st.muts)], ['Perfect cast', PA.fmtFull(st.perfect)], ['Ikan lepas', PA.fmtFull(st.escapes)], ['Total koin didapat', PA.fmtFull(st.earned)], ['Ikan terberat', st.bestFish ? D.FI[st.bestFish].name + ' ' + PA.fmtKg(st.best) : '-'], ['Spesies ditemukan', PA.discovered(s) + '/' + D.FISH.filter((f) => f.rar !== 'trash').length]];
    b.appendChild(h('table', { class: 't' }, rows2.map(([a, v]) => h('tr', null, h('td', null, a), h('td', { class: 'r' }, v)))));
  }

  /* ============================================================
     PENGATURAN
     ============================================================ */
    function setHelpers() {
    const s = S(), set = s.set;
    const sw = (key, label, desc, on) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, desc && h('small', null, desc)), h('button', { class: 'switch' + (set[key] ? ' on' : ''), 'aria-label': label, onclick: () => { set[key] = !set[key]; PA.Audio.play('click'); on && on(); G.save(); refresh(); } }));
    const slider = (key, label, on) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, h('input', { type: 'range', min: 0, max: 100, value: Math.round(set[key] * 100), oninput: (e) => { set[key] = e.target.value / 100; on && on(); }, onchange: () => { G.save(); PA.Audio.play('click'); } })));
    const sel = (key, label, opts, desc, on) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, desc && h('small', null, desc)), h('select', { style: 'width:9rem', onchange: (e) => { set[key] = +e.target.value; G.save(); on && on(); PA.Audio.play('click'); } }, opts.map(([v, n]) => h('option', { value: v, selected: set[key] === v }, n))));
    return { s, set, sw, slider, sel };
  }
  function tabSettings(b) {
    const { s, set, sw, slider, sel } = setHelpers();
    b.appendChild(h('div', { class: 'sect' }, 'Suara'));
    b.appendChild(slider('music', 'Musik', () => PA.Audio.setMusic(set.music)));
    b.appendChild(slider('sfx', 'Efek suara', () => PA.Audio.setSfx(set.sfx)));
    b.appendChild(h('div', { class: 'sect' }, 'Kenyamanan mata & kontrol'));
    b.appendChild(sw('comfort', 'Mode nyaman mata', 'Warna lebih lembut dan sedikit lebih redup.', () => document.body.classList.toggle('comfort', set.comfort)));
    b.appendChild(sw('reduceFx', 'Kurangi efek', 'Partikel & kilau dikurangi (hemat baterai).'));
    b.appendChild(sw('showFps', 'Tampilkan FPS', 'Munculkan angka FPS real-time di pojok kiri atas.'));
    b.appendChild(sw('vibrate', 'Getar', 'Getar saat ikan menggigit (perangkat mobile).'));
    b.appendChild(sel('autoSell', 'Jual otomatis', [[-1, 'Tidak'], [0, 'Sampah'], [1, '≤ Common'], [2, '≤ Uncommon'], [3, '≤ Rare']], 'Ikan biasa langsung dijual (ikan baru & bermutasi tetap ditampilkan).'));
    b.appendChild(sw('skipCard', 'Lewati kartu ikan biasa', 'Kartu hanya muncul untuk Rare ke atas, ikan baru, atau mutasi.'));
    b.appendChild(sel('scale', 'Ukuran pixel', [[0, 'Otomatis'], [2, '2×'], [3, '3×'], [4, '4×'], [5, '5×'], [6, '6×']], 'Perbesar jika layar terlalu kecil.', () => PA.Render.resize()));
    {
      const curFov = Math.max(50, Math.min(110, Math.round(set.fov || 70)));
      const fTag = h('b', { style: 'min-width:34px;text-align:right;font-variant-numeric:tabular-nums' }, curFov >= 110 ? 'Pro' : String(curFov));
      const fInp = h('input', { type: 'range', min: 50, max: 110, step: 5, value: curFov, style: 'flex:1;max-width:140px',
        oninput: (e) => { const v = +e.target.value; fTag.textContent = v >= 110 ? 'Pro' : String(v); set.fov = v; PA.Render.setFov(v); },
        onchange: (e) => { const v = +e.target.value; set.fov = v; PA.Render.setFov(v); G.save(); }
      });
      b.appendChild(h('div', { class: 'setrow' },
        h('div', { class: 'lab' }, 'FOV (Bidang Pandang)', h('small', null, 'Stabil tanpa zoom in/out. 70 = Normal, 110 = Quake Pro.')),
        h('div', { class: 'row', style: 'align-items:center;gap:6px;flex:1;justify-content:flex-end' }, fInp, fTag,
          h('button', { class: 'btn sm', onclick: () => { set.fov = 70; fInp.value = 70; fTag.textContent = '70'; PA.Render.setFov(70); G.save(); toast('FOV: 70 (Normal)', 'good'); } }, 'Reset'))));
    }
    b.appendChild(h('div', { class: 'sect' }, 'Notifikasi Global'));
    if (set.notifGlobal === undefined) set.notifGlobal = true;
    b.appendChild(sw('notifGlobal', 'Tampilkan notif global', 'Muncul saat player mendapat ikan Eternal ke atas.'));
    b.appendChild(sel('notifStyle', 'Model banner notif', [
      [0, 'Otomatis (Sesuai Langka)'],
      [1, '🐉 Naga Giok'],
      [2, '🏮 Koi Lampion'],
      [3, '☠️ Kapten Harta Karun'],
      [4, '💎 Sapphire'],
      [5, '🔥 Inferno'],
      [6, '⚡ Neon Cyber'],
      [7, '🌌 Cosmic Prism'],
      [8, '👑 Royal Greatest']
    ], 'Makin langka ikannya, makin keren animasi & model banner otomatisnya.'));
    b.appendChild(h('div', { class: 'setrow' },
      h('div', { class: 'lab' }, 'Tes model notif', h('small', null, 'Lihat langsung contoh banner sesuai pilihan di atas.')),
      h('button', { class: 'btn sm on', onclick: () => {
        const sample = D.FISH.find((x) => x.ri >= 10) || D.FISH[D.FISH.length - 1];
        const styles = [null, 'naga', 'lampion', 'kapten', 'sapphire', 'inferno', 'neon', 'prism', 'royal'];
        const chosen = styles[set.notifStyle || 0] || 'royal';
        PA.UI.showFishBanner && PA.UI.showFishBanner(S().name || 'Sheraphine', sample, 16.9, chosen);
        PA.Audio.play('unlock');
      } }, 'Tes')));
    settingsData(b);
  }
  function settingsData(b) {
    const s = S(), set = s.set;
    b.appendChild(h('div', { class: 'sect' }, 'Profil & data'));
    {
      const rst = PA.Rust ? PA.Rust.status() : { ready: false };
      b.appendChild(h('div', { class: 'setrow' },
        h('div', { class: 'lab' }, 'Engine Inti', h('small', null, rst.ready ? ('Rust/WASM aktif (' + rst.source + ', ABI v' + rst.abi + ')') : 'Mode fallback JavaScript (core.wasm belum dimuat)')),
        h('b', { style: rst.ready ? 'color:#26b36f' : 'color:#8a94a8' }, rst.ready ? 'RUST ✓' : 'JS')));
    }

    b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Nama pemancing', h('input', { type: 'text', maxlength: 16, value: s.name, onchange: (e) => { s.name = (e.target.value || 'Pemancing').slice(0, 16); G.save(); } }))));
    b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Foto & avatar profil'), h('button', { class: 'btn sm', onclick: () => { close(); PA.UI.openProfileSetup(); } }, 'Ubah')));
    const ta = h('textarea', { placeholder: 'Tempel kode simpanan di sini untuk memuat…' });
    b.appendChild(h('div', { class: 'setrow', style: 'flex-direction:column;align-items:stretch' },
      h('div', { class: 'lab' }, 'Cadangan data', h('small', null, 'Salin kode ini untuk memindahkan progres ke perangkat lain.')), ta,
      h('div', { class: 'row' },
        h('button', { class: 'btn sm grow', onclick: () => { ta.value = G.exportSave(); ta.select(); try { navigator.clipboard.writeText(ta.value).then(() => toast('Kode disalin', 'good'), () => toast('Salin manual dari kotak', 'warn')); } catch (e) { toast('Salin manual dari kotak', 'warn'); } } }, 'Ekspor'),
        h('button', { class: 'btn sm grow', onclick: () => ask('Memuat kode akan menimpa progres sekarang. Lanjut?', () => { if (G.importSave(ta.value)) { PA.Audio.play('unlock'); PA.UI.afterReset && PA.UI.afterReset(); close(); toast('Progres dimuat', 'good'); } else { PA.Audio.play('error'); toast('Kode tidak valid', 'bad'); } }) }, 'Impor'))));
    b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Hapus semua progres', h('small', null, 'Tidak bisa dibatalkan.')), h('button', { class: 'btn sm bad', onclick: () => ask('Hapus SEMUA progres dan mulai dari awal?', () => { G.reset(); PA.UI.afterReset && PA.UI.afterReset(); close(); toast('Mulai dari awal', 'warn'); }, { cls: 'bad', yes: 'Hapus' }) }, 'Reset')));
    b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Lihat tutorial lagi'), h('button', { class: 'btn sm', onclick: () => { close(); PA.UI.tutorial && PA.UI.tutorial(); } }, 'Tampilkan')));
    b.appendChild(h('div', { class: 'sect' }, 'Tentang'));
    b.appendChild(h('p', { class: 'small muted', style: 'line-height:1.4' }, 'RaDelWish MANIA v' + (window.PA_VERSION || '3') + ' · dibuat dengan HTML5 Canvas, tanpa library. ' + D.FISH.length + ' ikan, ' + D.RODS.length + ' joran, ' + D.BAITS.length + ' umpan, ' + D.MUTS.length + ' mutasi, ' + D.SIZES.length + ' ukuran, ' + D.COSM.length + ' item gaya, ' + D.PETS.length + ' pet.'));
  }

  return { registerTab, setHelpers, settingsData, sellOne, h, $, ico, toast, ask, open, close, refresh, rarBadge, rarName, fishImg, lazyFish, mutTags, coin, oddsText, claimable, TABS, isOpen: () => !$('modal').hidden };
})();
