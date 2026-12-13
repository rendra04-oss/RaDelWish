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
  const mutTags = (it) => [it.mut && h('span', { class: 'tag', style: 'color:' + D.MI[it.mut].col }, D.MI[it.mut].name), it.size && h('span', { class: 'tag', style: 'color:' + D.MI[it.size].col }, D.MI[it.size].name)];
  const coin = (n) => h('span', { class: 'gold' }, ico('coin'), ' ', fmt(n));
  const oddsText = (p) => '1 : ' + (p <= 0 ? '∞' : PA.fmtFull(Math.max(1, Math.round(1 / p))));

  /* ---------- toast ---------- */
  function toast(msg, kind) {
    const t = h('div', { class: 'toast ' + (kind || '') }, msg);
    const box = $('toasts'); box.appendChild(t);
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
    const tabs = $('mtabs'); tabs.innerHTML = '';
    TABS.forEach((x) => {
      const bd = badgeOf(x);
      tabs.appendChild(h('button', { class: 'tab' + (x.id === cur ? ' on' : ''), onclick: () => { if (x.id !== cur) open(x.id); } }, h('img', { src: PA.iconURL(x.i), alt: '' }), x.n, bd && h('em', null, bd)));
    });
    body.innerHTML = '';
    t.fn(body);
    body.scrollTop = keep;
    const on = tabs.querySelector('.on'); if (on && reset) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  const subBar = (key, list, def) => h('div', { class: 'sub' }, list.map(([k, n]) => h('button', { class: 'btn sm' + ((sub[key] || def) === k ? ' on' : ''), onclick: () => { sub[key] = k; PA.Audio.play('tab'); refresh(); } }, n)));

  /* ============================================================
     TOKO
     ============================================================ */
  function tabShop(b) {
    const s = S(), k = sub.toko || 'joran';
    b.appendChild(subBar('toko', [['joran', 'Joran'], ['umpan', 'Umpan'], ['tas', 'Tas']], 'joran'));
    const list = h('div', { class: 'list' }); b.appendChild(list);
    if (k === 'joran') D.RODS.forEach((r) => list.appendChild(rodItem(r)));
    else if (k === 'umpan') D.BAITS.forEach((x) => list.appendChild(baitItem(x)));
    else {
      const cost = G.bagCost();
      list.appendChild(h('div', { class: 'item' },
        h('div', { class: 'ic' }, h('img', { src: PA.iconURL('bag'), style: 'width:2.2rem', alt: '' })),
        h('div', { class: 'grow' }, h('h4', null, 'Perluas Tas'), h('p', null, `Kapasitas sekarang ${G.bagCap()} ikan. Setiap upgrade +10 slot.`)),
        h('div', { class: 'act' }, h('button', { class: 'btn sm cta', disabled: s.coins < cost, onclick: () => { if (G.buyBag()) { PA.Audio.play('buy'); toast('Tas diperluas +10', 'good'); } else PA.Audio.play('error'); refresh(); } }, coin(cost)))));
    }
  }
  function statLine(parts) { return parts.filter(Boolean).join(' · '); }
  function rodItem(r) {
    const s = S(), own = s.rods.includes(r.id), eq = s.rod === r.id, lock = !own && s.lvl < r.lvl;
    const st = statLine([`Luck +${Math.round(r.luck * 100)}%`, `Gigit +${Math.round(r.speed * 100)}%`, `Zona +${Math.round(r.ctrl * 100)}%`, r.mut ? `Mutasi +${Math.round(r.mut * 100)}%` : '', r.val ? `Harga +${Math.round(r.val * 100)}%` : '', r.admin > 1 ? `ADMIN ×${r.admin}` : '', r.dbl ? `Ganda ${Math.round(r.dbl * 100)}%` : '']);
    let btn;
    if (eq) btn = h('button', { class: 'btn sm', disabled: true }, 'Dipakai');
    else if (own) btn = h('button', { class: 'btn sm ok', onclick: () => { G.equipRod(r.id); PA.Audio.play('click'); refresh(); } }, 'Pakai');
    else if (lock) btn = h('button', { class: 'btn sm', disabled: true }, 'Butuh Lv ' + r.lvl);
    else btn = h('button', { class: 'btn sm cta', disabled: s.coins < r.price, onclick: () => { const res = G.buyRod(r.id); PA.Audio.play(res === 'ok' ? 'buy' : 'error'); if (res === 'ok') toast(r.name + ' dibeli!', 'good'); refresh(); } }, coin(r.price));
    return h('div', { class: 'item' + (eq ? ' eq' : '') + (lock ? ' lock' : '') },
      h('div', { class: 'ic' }, h('img', { src: PA.rodURL(r), style: 'width:2.8rem;height:2.8rem', alt: '' })),
      h('div', { class: 'grow' }, h('h4', null, r.name, h('span', { class: 'pw' }, '⚡ ×' + r.p)), h('p', null, st), h('p', { class: 'gold' }, r.eff + ': ' + r.effd)),
      h('div', { class: 'act' }, btn));
  }
  function baitItem(x) {
    const s = S(), n = s.baits[x.id] || 0, lock = s.lvl < x.lvl, eq = s.bait === x.id;
    const buy = (q) => h('button', { class: 'btn sm cta', disabled: lock || s.coins < x.price * q, onclick: () => { const res = G.buyBait(x.id, q); PA.Audio.play(res === 'ok' ? 'buy' : 'error'); refresh(); } }, `×${q} `, coin(x.price * q));
    return h('div', { class: 'item' + (eq ? ' eq' : '') + (lock ? ' lock' : '') },
      h('div', { class: 'ic' }, h('img', { src: PA.baitURL(x.id), style: 'width:2.4rem', alt: '' })),
      h('div', { class: 'grow' }, h('h4', null, x.name, h('span', { class: 'pw' }, 'Dimiliki ' + n)), h('p', null, x.d), lock && h('p', { class: 'bad' }, 'Butuh Lv ' + x.lvl)),
      h('div', { class: 'act' }, buy(10), buy(50), n > 0 && !eq && h('button', { class: 'btn sm ok', onclick: () => { G.equipBait(x.id); PA.Audio.play('click'); refresh(); } }, 'Pakai'), eq && h('button', { class: 'btn sm', disabled: true }, 'Dipakai')));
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
    const s = S(), dev = s.set.dev;
    if (sub.dexId && D.FI[sub.dexId]) return dexDetail(b, D.FI[sub.dexId]);
    const total = D.FISH.filter((f) => f.rar !== 'trash').length, got = PA.discovered(s);
    b.appendChild(h('div', { class: 'row', style: 'margin-bottom:.4rem' }, h('b', null, `Ditemukan ${got}/${total}`), h('div', { class: 'grow bar' }, h('i', { style: `width:${(got / total) * 100}%` }))));
    const fl = sub.dexF == null ? -1 : sub.dexF;
    b.appendChild(h('div', { class: 'sub' }, [-1, ...D.RAR.map((r, i) => i)].map((i) => h('button', { class: 'btn sm' + (fl === i ? ' on' : ''), style: i >= 0 && fl !== i ? 'color:' + D.RAR[i].color : '', onclick: () => { sub.dexF = i; PA.Audio.play('tab'); refresh(); } }, i < 0 ? 'Semua' : D.RAR[i].name))));
    const grid = h('div', { class: 'grid' }); b.appendChild(grid);
    D.FISH.filter((f) => fl < 0 || f.ri === fl).forEach((f) => {
      const d = s.dex[f.id], known = !!d || dev;
      grid.appendChild(h('button', { class: 'cell' + (known ? '' : ' unk'), onclick: () => { sub.dexId = f.id; sub.dexMut = null; PA.Audio.play('click'); refresh(); $('mbody').scrollTop = 0; } },
        h('div', { class: 'im' }, fishImg(f, null)),
        h('div', { class: 'nm' }, known ? f.name : '???'),
        h('div', { class: 'bar', style: `background:${f.ri >= 10 ? 'linear-gradient(90deg,#ff7a8a,#ffd36a,#6ad0ff)' : D.RAR[f.ri].color}`, title: D.RAR[f.ri].name }),
        d && h('div', { class: 'dim' }, '×' + d.n)));
    });
  }
  function dexDetail(b, f) {
    const s = S(), d = s.dex[f.id], dev = s.set.dev, known = !!d || dev;
    b.appendChild(h('button', { class: 'btn sm', onclick: () => { sub.dexId = null; PA.Audio.play('back'); refresh(); } }, '← Kembali'));
    const mut = sub.dexMut || null;
    const spr = PA.fishSprite(f, mut);
    const sc = Math.max(1, Math.min(5, Math.floor(150 / Math.max(spr.w, spr.h))));
    const cv = h('canvas', { width: spr.w, height: spr.h, style: `width:${spr.w * sc}px;height:${spr.h * sc}px;${known ? '' : 'filter:brightness(0) opacity(.5)'}` });
    const cx = cv.getContext('2d'); let fi = 0;
    const draw = () => { cx.clearRect(0, 0, spr.w, spr.h); cx.drawImage(spr.frames[fi++ % spr.frames.length], 0, 0); };
    draw(); dexTimer = setInterval(draw, 160);
    const r = D.RAR[f.ri];
    b.appendChild(h('div', { class: 'item', style: 'margin-top:.5rem;flex-direction:column;text-align:center' },
      h('div', { style: `width:100%;min-height:${Math.max(160, spr.h * sc + 24)}px;display:grid;place-items:center;background:radial-gradient(circle at 50% 55%, ${r.prism ? '#6a5a30' : r.color + '55'} 0, #0b222c 70%);border:2px solid #000` }, cv),
      h('div', null, rarBadge(f.ri), f.night && h('span', { class: 'tag' }, 'Malam')),
      h('h3', { style: 'margin:.2rem 0' }, known ? f.name : '???'),
      h('p', { style: 'font-style:italic' }, known ? f.desc : 'Belum pernah ditangkap.'),
      h('table', { class: 't' },
        h('tr', null, h('td', null, 'Habitat'), h('td', { class: 'r' }, f.locs.length >= 9 ? 'Semua tempat' : f.locs.map((l) => D.LI[l].name).join(', '))),
        h('tr', null, h('td', null, 'Berat'), h('td', { class: 'r' }, known ? (f.kg[0] === f.kg[1] ? PA.fmtKg(f.kg[0]) : PA.fmtKg(f.kg[0]) + ' – ' + PA.fmtKg(f.kg[1])) : '???')),
        h('tr', null, h('td', null, 'Harga dasar'), h('td', { class: 'r' }, known ? coin(f.price) : '???')),
        h('tr', null, h('td', null, 'Kesulitan tarik'), h('td', { class: 'r' }, '★'.repeat(Math.ceil(f.diff / 2)) + '☆'.repeat(5 - Math.ceil(f.diff / 2)))),
        h('tr', null, h('td', null, 'Ditangkap'), h('td', { class: 'r' }, d ? d.n + '×' : '0×')),
        h('tr', null, h('td', null, 'Rekor berat'), h('td', { class: 'r' }, d ? PA.fmtKg(d.best) : '-'))),
    ));
    if (f.ri > 0) {
      b.appendChild(h('div', { class: 'sect' }, 'Mutasi ' + (d ? Object.keys(d.muts).length : 0) + '/' + D.MUTS.length));
      const chips = h('div', { class: 'sub' });
      chips.appendChild(h('button', { class: 'btn sm' + (!mut ? ' on' : ''), onclick: () => { sub.dexMut = null; refresh(); } }, 'Asli'));
      D.MUTS.forEach((m) => {
        const has = (d && d.muts[m.id]) || dev;
        if (!PA.MUTFX[m.id] || (m.id === 'giant' || m.id === 'tiny')) { chips.appendChild(h('span', { class: 'tag', style: has ? 'color:' + m.col : 'opacity:.4' }, has ? m.name + (d && d.muts[m.id] ? ' ×' + d.muts[m.id] : '') : '???')); return; }
        chips.appendChild(h('button', { class: 'btn sm' + (mut === m.id ? ' on' : ''), style: has ? '' : 'opacity:.4', disabled: !has, onclick: () => { sub.dexMut = m.id; refresh(); } }, has ? m.name : '???'));
      });
      b.appendChild(chips);
    }
    if (dev) b.appendChild(h('button', { class: 'btn cta', style: 'width:100%;margin-top:.6rem', onclick: () => { G.devForce = { id: f.id, mut: sub.dexMut || null }; PA.Audio.play('unlock'); toast('Lemparan berikutnya: ' + f.name, 'warn'); close(); } }, 'DEV: pancing ikan ini di lemparan berikutnya'));
  }

  /* ============================================================
     SKILL & KEBANGKITAN
     ============================================================ */
  function tabSkill(b) {
    const s = S();
    b.appendChild(h('div', { class: 'row', style: 'margin-bottom:.5rem' }, h('span', { class: 'big gold' }, ico('star'), ' ', s.sp), h('span', { class: 'muted small' }, 'poin skill · +1 tiap level, +1 bonus tiap kelipatan 5'),
      h('button', { class: 'btn sm right', onclick: () => { const cost = s.lvl * 100; const spent = D.SKILLS.some((x) => G.skill(x.id) > 0); if (!spent) return toast('Belum ada skill dipakai'); ask(`Reset semua skill? Biaya ${PA.fmtFull(cost)} koin. Poin dikembalikan.`, () => { if (s.coins < cost) { PA.Audio.play('error'); return toast('Koin kurang', 'bad'); } s.coins -= cost; G.respec(); PA.Audio.play('unlock'); refresh(); }); } }, 'Reset')));
    const list = h('div', { class: 'list' }); b.appendChild(list);
    D.SKILLS.forEach((sd) => {
      const lv = G.skill(sd.id), max = lv >= sd.max, c = max ? 0 : G.skillCost(sd, lv);
      list.appendChild(h('div', { class: 'item' },
        h('div', { class: 'ic' }, h('img', { src: PA.iconURL(sd.icon), style: 'width:2rem', alt: '' })),
        h('div', { class: 'grow' }, h('h4', null, sd.name, h('span', { class: 'pw' }, `Lv ${lv}/${sd.max}`)), h('p', null, sd.dn), h('p', { class: 'gold' }, lv ? sd.d(lv) : 'Belum aktif', !max && ' → ' + sd.d(lv + 1)), h('div', { class: 'pips' }, Array.from({ length: sd.max }, (_, i) => h('i', { class: i < lv ? 'on' : '' })))),
        h('div', { class: 'act' }, h('button', { class: 'btn sm cta', disabled: max || s.sp < c, onclick: () => { const r = G.upSkill(sd.id); PA.Audio.play(r === 'ok' ? 'unlock' : 'error'); refresh(); } }, max ? 'MAX' : '+ ' + c + ' poin'))));
    });
    // kebangkitan
    const gain = G.ascendGain();
    b.appendChild(h('div', { class: 'sect' }, 'Kebangkitan (Prestise)'));
    b.appendChild(h('div', { class: 'item' },
      h('div', { class: 'ic' }, ico('crown', 'big')),
      h('div', { class: 'grow' }, h('h4', null, 'Bintang: ' + (s.stars || 0) + ' ★'), h('p', null, 'Mulai ulang dari Lv 1 (koin, joran, level, skill hilang). Indeks, akuarium, statistik tetap. Tiap ★: Luck +3%, harga +5%, peluang ADMIN & GREATEST +2%.'), h('p', { class: 'gold' }, G.canAscend() ? `Dapat +${gain} ★ sekarang` : 'Butuh Lv 50')),
      h('div', { class: 'act' }, h('button', { class: 'btn sm bad', disabled: !G.canAscend(), onclick: () => ask(`Bangkit sekarang? Kamu mendapat +${gain} ★ tetapi kembali ke Lv 1.`, () => { G.ascend(); PA.Audio.play('level'); PA.UI.afterReset && PA.UI.afterReset(); close(); toast('Kebangkitan! +' + gain + ' ★', 'good'); }, { cls: 'bad', yes: 'Bangkit' }) }, 'Bangkit'))));
  }

  /* ============================================================
     PETA
     ============================================================ */
  function tabMap(b) {
    const s = S(), list = h('div', { class: 'list' }); b.appendChild(list);
    D.LOCS.forEach((l) => {
      const own = s.locs.includes(l.id), here = s.loc === l.id, lock = !own && s.lvl < l.lvl;
      const n = D.FISH.filter((f) => f.locs.includes(l.id)).length;
      let btn;
      if (here) btn = h('button', { class: 'btn sm', disabled: true }, 'Di sini');
      else if (own) btn = h('button', { class: 'btn sm ok', onclick: () => { G.setLoc(l.id); PA.Audio.play('unlock'); close(); } }, 'Pergi');
      else if (lock) btn = h('button', { class: 'btn sm', disabled: true }, 'Butuh Lv ' + l.lvl);
      else btn = h('button', { class: 'btn sm cta', disabled: s.coins < l.cost, onclick: () => { const r = G.unlockLoc(l.id); PA.Audio.play(r === 'ok' ? 'unlock' : 'error'); if (r === 'ok') { toast(l.name + ' terbuka!', 'good'); close(); } } }, coin(l.cost));
      list.appendChild(h('div', { class: 'item' + (here ? ' eq' : '') + (lock ? ' lock' : '') },
        h('div', { class: 'ic', style: `background:linear-gradient(${l.sky[0]} 0 45%, ${l.water[0]} 45% 70%, ${l.water[2]} 70%);width:4rem` }),
        h('div', { class: 'grow' }, h('h4', null, l.name), h('p', null, l.desc), h('p', { class: 'gold' }, `Luck +${Math.round(l.luck * 100)}% · ${n} spesies` + (l.id === 'hampa' ? ' · ADMIN & GREATEST ×1,5' : ''))),
        h('div', { class: 'act' }, btn)));
    });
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
  function tabAq(b) {
    const s = S();
    const pend = h('b', { class: 'gold' }, '');
    const upd = () => { pend.textContent = ''; pend.append(ico('coin'), ' ' + PA.fmtFull(G.aqPending())); };
    upd(); aqTimer = setInterval(upd, 1000);
    b.appendChild(h('div', { class: 'item' },
      h('div', { class: 'ic' }, ico('tank', 'big')),
      h('div', { class: 'grow' }, h('h4', null, 'Akuarium Pasif'), h('p', null, `Ikan di akuarium menghasilkan ±${PA.fmt(G.aqRate())} koin/menit (maks 8 jam offline). Ikan langka menghasilkan jauh lebih banyak.`), h('p', null, 'Siap diambil: ', pend)),
      h('div', { class: 'act' }, h('button', { class: 'btn sm cta', onclick: () => { const n = G.aqCollect(); PA.Audio.play(n ? 'sell' : 'error'); if (n) toast('+' + fmt(n) + ' koin', 'good'); refresh(); } }, 'Ambil'))));
    const grid = h('div', { class: 'grid', style: 'margin-top:.6rem' }); b.appendChild(grid);
    for (let i = 0; i < s.aqSlots; i++) {
      const it = s.aq[i];
      if (it) { const f = D.FI[it.id]; grid.appendChild(h('button', { class: 'cell', title: 'Ketuk untuk mengambil kembali', onclick: () => { const r = G.aqTake(it.uid); PA.Audio.play(r === 'ok' ? 'click' : 'error'); if (r === 'bag') toast('Tas penuh', 'bad'); refresh(); } }, h('div', { class: 'im' }, fishImg(f, it.mut)), h('div', { class: 'nm' }, f.name), h('div', { class: 'gold' }, '+' + PA.fmt(G.valueOf(it) * 0.0006) + '/mnt'))); }
      else grid.appendChild(h('button', { class: 'cell', onclick: () => { sub.toko = null; open('tas'); toast('Ketuk ikon akuarium di ikanmu', 'warn'); } }, h('div', { class: 'im dim', style: 'font-size:2rem' }, '+'), h('div', { class: 'dim' }, 'Kosong')));
    }
    if (s.aqSlots < 12) { const c = G.aqSlotCost(); b.appendChild(h('button', { class: 'btn cta', style: 'margin-top:.6rem', disabled: s.coins < c, onclick: () => { if (G.aqBuySlot()) { PA.Audio.play('buy'); toast('Slot baru!', 'good'); } refresh(); } }, 'Tambah slot ', coin(c))); }
  }

  /* ============================================================
     STATISTIK + TABEL PELUANG
     ============================================================ */
  function tabStats(b) {
    const s = S(), c = G.calc(), ot = G.oddsTable(c), st = s.stats;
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
  let verTaps = 0, verT = 0;
  function tabSettings(b) {
    const s = S(), set = s.set;
    const sw = (key, label, desc, on) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, desc && h('small', null, desc)), h('button', { class: 'switch' + (set[key] ? ' on' : ''), 'aria-label': label, onclick: () => { set[key] = !set[key]; PA.Audio.play('click'); on && on(); G.save(); refresh(); } }));
    const slider = (key, label, on) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, h('input', { type: 'range', min: 0, max: 100, value: Math.round(set[key] * 100), oninput: (e) => { set[key] = e.target.value / 100; on && on(); }, onchange: () => { G.save(); PA.Audio.play('click'); } })));
    const sel = (key, label, opts, desc, on) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, desc && h('small', null, desc)), h('select', { style: 'width:9rem', onchange: (e) => { set[key] = +e.target.value; G.save(); on && on(); PA.Audio.play('click'); } }, opts.map(([v, n]) => h('option', { value: v, selected: set[key] === v }, n))));
    b.appendChild(h('div', { class: 'sect' }, 'Suara'));
    b.appendChild(slider('music', 'Musik', () => PA.Audio.setMusic(set.music)));
    b.appendChild(slider('sfx', 'Efek suara', () => PA.Audio.setSfx(set.sfx)));
    b.appendChild(h('div', { class: 'sect' }, 'Kenyamanan mata & kontrol'));
    b.appendChild(sw('comfort', 'Mode nyaman mata', 'Warna lebih lembut dan sedikit lebih redup.', () => document.body.classList.toggle('comfort', set.comfort)));
    b.appendChild(sw('reduceFx', 'Kurangi efek', 'Partikel & kilau dikurangi (hemat baterai).'));
    b.appendChild(sw('vibrate', 'Getar', 'Getar saat ikan menggigit (perangkat mobile).'));
    b.appendChild(sel('assist', 'Bantuan menarik', [[0, 'Mati'], [1, 'Ringan'], [2, 'Sedang'], [3, 'Besar']], 'Memperlebar zona hijau agar lebih santai.'));
    b.appendChild(sel('autoSell', 'Jual otomatis', [[-1, 'Tidak'], [0, 'Sampah'], [1, '≤ Common'], [2, '≤ Uncommon'], [3, '≤ Rare']], 'Ikan biasa langsung dijual (ikan baru & bermutasi tetap ditampilkan).'));
    b.appendChild(sw('skipCard', 'Lewati kartu ikan biasa', 'Kartu hanya muncul untuk Rare ke atas, ikan baru, atau mutasi.'));
    b.appendChild(sel('scale', 'Ukuran pixel', [[0, 'Otomatis'], [2, '2×'], [3, '3×'], [4, '4×'], [5, '5×'], [6, '6×']], 'Perbesar jika layar terlalu kecil.', () => PA.Render.resize()));
    b.appendChild(h('div', { class: 'sect' }, 'Profil & data'));
    b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Nama pemancing', h('input', { type: 'text', maxlength: 16, value: s.name, onchange: (e) => { s.name = (e.target.value || 'Pemancing').slice(0, 16); G.save(); } }))));
    const ta = h('textarea', { placeholder: 'Tempel kode simpanan di sini untuk memuat…' });
    b.appendChild(h('div', { class: 'setrow', style: 'flex-direction:column;align-items:stretch' },
      h('div', { class: 'lab' }, 'Cadangan data', h('small', null, 'Salin kode ini untuk memindahkan progres ke perangkat lain.')), ta,
      h('div', { class: 'row' },
        h('button', { class: 'btn sm grow', onclick: () => { ta.value = G.exportSave(); ta.select(); try { navigator.clipboard.writeText(ta.value).then(() => toast('Kode disalin', 'good'), () => toast('Salin manual dari kotak', 'warn')); } catch (e) { toast('Salin manual dari kotak', 'warn'); } } }, 'Ekspor'),
        h('button', { class: 'btn sm grow', onclick: () => ask('Memuat kode akan menimpa progres sekarang. Lanjut?', () => { if (G.importSave(ta.value)) { PA.Audio.play('unlock'); PA.UI.afterReset && PA.UI.afterReset(); close(); toast('Progres dimuat', 'good'); } else { PA.Audio.play('error'); toast('Kode tidak valid', 'bad'); } }) }, 'Impor'))));
    b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Hapus semua progres', h('small', null, 'Tidak bisa dibatalkan.')), h('button', { class: 'btn sm bad', onclick: () => ask('Hapus SEMUA progres dan mulai dari awal?', () => { G.reset(); PA.UI.afterReset && PA.UI.afterReset(); close(); toast('Mulai dari awal', 'warn'); }, { cls: 'bad', yes: 'Hapus' }) }, 'Reset')));
    b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Lihat tutorial lagi'), h('button', { class: 'btn sm', onclick: () => { close(); PA.UI.tutorial && PA.UI.tutorial(); } }, 'Tampilkan')));
    if (set.dev) {
      b.appendChild(h('div', { class: 'sect' }, 'Mode pengembang (uji coba)'));
      const dv = (label, fn, cls) => h('button', { class: 'btn sm ' + (cls || ''), onclick: () => { fn(); PA.Audio.play('click'); G.save(); refresh(); } }, label);
      b.appendChild(h('div', { class: 'sub' },
        dv('+1jt koin', () => G.addCoins(1e6)), dv('+1M koin', () => G.addCoins(1e9)), dv('+10 level', () => { for (let i = 0; i < 10; i++) { G.state.xp = D.xpNeed(G.state.lvl); G.addXp(0); } }),
        dv('+10 poin skill', () => (S().sp += 10)), dv('Buka semua joran & peta', () => { D.RODS.forEach((r) => !S().rods.includes(r.id) && S().rods.push(r.id)); D.LOCS.forEach((l) => !S().locs.includes(l.id) && S().locs.push(l.id)); D.BAITS.forEach((x) => (S().baits[x.id] = (S().baits[x.id] || 0) + 100)); }),
        dv('Hujan', () => { G.env.weather = 'rain'; G.env.wTimer = 60; }), dv('Malam', () => { G.env.t = 0.62; }), dv('Siang', () => { G.env.t = 0.25; })));
      b.appendChild(h('p', { class: 'small dim' }, 'Buka Indeks → pilih ikan → tombol “DEV: pancing ikan ini” untuk memaksa ikan (termasuk ADMIN & GREATEST) di lemparan berikutnya.'));
    }
    b.appendChild(h('div', { class: 'sect' }, 'Tentang'));
    b.appendChild(h('p', { class: 'small muted', style: 'line-height:1.4', onclick: () => { verTaps++; clearTimeout(verT); verT = setTimeout(() => (verTaps = 0), 1500); if (verTaps >= 5) { verTaps = 0; set.dev = !set.dev; G.save(); toast(set.dev ? 'Mode pengembang AKTIF' : 'Mode pengembang mati', 'warn'); refresh(); } } }, 'RaDelWish MANIA v1.3 · dibuat dengan HTML5 Canvas, tanpa library. ' + D.FISH.length + ' ikan, ' + D.RODS.length + ' joran, ' + D.BAITS.length + ' umpan, ' + D.MUTS.length + ' mutasi. (Ketuk tulisan ini 5× untuk mode pengembang.)'));
  }

  return { registerTab, h, $, ico, toast, ask, open, close, refresh, rarBadge, rarName, fishImg, mutTags, coin, oddsText, claimable, TABS, isOpen: () => !$('modal').hidden };
})();
