'use strict';
/* ============================================================
   RADELWISH MANIA v3 — HUD baru: hotbar + tombol Tas, pegang ikan & joran,
   pilih cepat umpan/rod, menu grid, emote, chat dock, kabar ikan, target harian,
   dan editor tata letak HUD (geser + skala, tersimpan di G.state.hud)
   ============================================================ */
(function () {
  const G = PA.G, D = PA.D, U = PA.UI, h = U.h, $ = U.$, fmt = PA.fmt;
  const S = () => G.state;
  const Hd = (PA.Hud = { editing: false, assign: null });
  const toast = (m, k) => U.toast(m, k);
  const NET = () => PA.Net;

  /* ---------- ikon tambahan ---------- */
  const I = (pal, map) => ({ pal, map });
  Object.assign(PA.ICONS, {
    chat: I({ w: '#f4f8ff', b: '#5a8ad8', d: '#9ab4e0' }, ['.wwwwwww.', 'wwwwwwwww', 'wwbwbwbww', 'wwwwwwwwd', '.wwwwwwd.', '..ww.....', '..w......']),
    smile: I({ y: '#ffd34a', k: '#5a3a10', h: '#fff0a0', s: '#d89a1a' }, ['..yyyyy..', '.yhyyyyy.', 'yykyyykyy', 'yyyyyyyys', 'ykyyyyyks', '.ykkkkkys', '..sssss..']),
    grid: I({ a: '#4a8ae8', b: '#f2a040', c: '#58c868', d: '#e85a6a' }, ['aaa.bbb.ccc', 'aaa.bbb.ccc', 'aaa.bbb.ccc', '...........', 'ddd.aaa.bbb', 'ddd.aaa.bbb', 'ddd.aaa.bbb']),
    trophy: I({ y: '#f2c24a', h: '#fff0a8', s: '#c08a22', b: '#8a6a44' }, ['yyyyyyyyy', 'yhyyyyyyy', '.yyyyyyy.', '..yyyyy..', '...yyy...', '....y....', '...bbb...', '..bbbbb..']),
    paw: I({ p: '#e8a070', s: '#b87040', h: '#ffd0a8' }, ['.p..p..p.', 'ph.pp.php', '.p..pp.p.', '..pppppp.', '.pppppppp', '.ppphhppp', '..pp..pp.']),
    mail: I({ w: '#f4ecd8', s: '#b8a880', r: '#e85a4a' }, ['wwwwwwwwww', 'wsw....wsw', 'wwsw..wsww', 'wwwswwswww', 'wwwwrrwwww', 'wwwwwwwwww']),
    home: I({ r: '#d85a4a', w: '#f4ecd8', b: '#8a6a44', d: '#5a4028', g: '#8ad0e8' }, ['....rr....', '...rrrr...', '..rrrrrr..', '.rrrrrrrr.', 'wwwwwwwwww', 'wggwwwwggw', 'wggwdddwgg', 'wwwwdddwww']),
    plus: I({ g: '#58c868', h: '#b8f4c0' }, ['..ggg..', '..ghg..', 'ggghggg', 'ghhhhhg', 'ggghggg', '..ghg..', '..ggg..']),
    gift: I({ r: '#e85a6a', y: '#f2c24a', p: '#ffb0b8', d: '#a83a4a' }, ['..yy.yy..', '.y..y..y.', 'rrrryrrrr', 'rpprprrrd', 'yyyyyyyyy', 'rpprprrrd', 'rrrryrrrd', 'rrrryrrdd']),
    sword: I({ a: '#c8d0d8', s: '#8a96a4', y: '#f2c24a', b: '#7a5a30' }, ['......aa', '.....aas', '....aas.', '...aas..', 'y.aas...', '.yas....', '..yb....', '.b.yb...']),
    cook: I({ w: '#f4f4f4', g: '#9aa8b8', d: '#5a6878', o: '#f2a040' }, ['..ww.ww..', '.wwwwwww.', '.wwwwwww.', '.ddddddd.', '.dgggggd.', '.dgoogod.', '.ddddddd.']),
  });
  const icon = (n) => PA.iconURL(n);

  /* ---------- util ---------- */
  const wt = (kg) => { const v = kg < 1 ? Math.round(kg * 1000) + 'gr' : (kg < 10 ? kg.toFixed(2) : kg < 100 ? kg.toFixed(1) : String(Math.round(kg))) + 'kg'; return v.replace('.', ','); };
  Hd.wt = wt;
  const rarCol = (ri) => D.RAR[ri].color;
  const mutName = (it) => (it.mut && D.MI[it.mut] ? D.MI[it.mut].name + ' ' : '');
  Hd.rarCol = rarCol;
  const pops = () => { $('mpop').hidden = true; $('qpop').hidden = true; $('epan').hidden = true; $('spop').hidden = true; };
  Hd.closePops = pops;
  const play = (n, a) => { try { PA.Audio.play(n, a); } catch (e) { /* abaikan */ } };
  const syncMe = () => { try { PA.MP && PA.MP.sync && PA.MP.sync(); } catch (e) { /* abaikan */ } };

  /* ============================================================
     HOTBAR: slot 0 = joran, slot 1..8 = ikan di tas
     ============================================================ */
  let held = false;
  const slotEls = [];
  function buildHot() {
    const hot = $('hot'); hot.innerHTML = ''; slotEls.length = 0;
    for (let i = 0; i <= G.HOTN; i++) {
      const b = h('button', { class: 'slot ' + (i ? 'empty' : 'rodslot'), 'data-i': i, 'aria-label': i ? 'Slot ikan ' + i : 'Joran' }, h('i', { class: 'sk' }, String(i + 1)), h('img', { alt: '' }), h('span', { class: 'sw' }));
      let timer = 0, lp = false;
      if (i) {
        b.addEventListener('pointerdown', () => { lp = false; clearTimeout(timer); timer = setTimeout(() => { lp = true; Hd.openAssign(i - 1); }, 520); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => clearTimeout(timer)));
      }
      b.addEventListener('click', () => { if (lp) { lp = false; return; } Hd.pick(i); });
      hot.appendChild(b);
      slotEls.push({ b, img: b.querySelector('img'), sw: b.querySelector('.sw'), key: '' });
    }
  }
  function updateHot() {
    const s = S(); G.hotClean();
    if (s.hsel === 0) held = false;
    if (PA.Play.mode !== 'world') held = false;
    for (let i = 0; i <= G.HOTN; i++) {
      const e = slotEls[i]; if (!e) continue;
      if (i === 0) {
        const rod = G.rodOf(), k = rod.id + (s.hsel === 0 ? 's' : '');
        if (e.key !== k) { e.key = k; e.img.style.imageRendering = 'auto'; e.img.src = PA.rodURL(rod); e.sw.textContent = '⚡' + rod.p; e.b.classList.toggle('sel', s.hsel === 0); }
        continue;
      }
      const it = G.hotItem(i - 1), sel = s.hsel === i, k = (it ? it.uid + '|' + it.kg : 'e') + (sel ? 's' : '') + (sel && held ? 'h' : '');
      if (e.key === k) continue; e.key = k;
      e.b.classList.toggle('empty', !it); e.b.classList.toggle('sel', sel); e.b.classList.toggle('held', sel && held);
      if (it) { const f = D.FI[it.id]; e.b.style.setProperty('--rc', rarCol(f.ri)); e.img.src = PA.fishURL(f, it.mut); e.sw.textContent = wt(it.kg); e.b.title = mutName(it) + f.name; }
      else { e.b.style.removeProperty('--rc'); e.img.removeAttribute('src'); e.sw.textContent = ''; e.b.title = 'Kosong: tekan lama untuk memasang ikan'; }
    }
  }
  Hd.pick = function (i) {
    const s = S(), fs = G.fs, Pl = PA.Play; G.hotClean();
    if (i === 0) { if (s.hsel !== 0 || held) { s.hsel = 0; held = false; play('tab'); syncMe(); updateHot(); } return; }
    const it = G.hotItem(i - 1);
    if (!it) { Hd.openAssign(i - 1); return; }
    if (Pl.mode !== 'world') { toast('Ikan hanya bisa dipegang di luar ruangan', 'warn'); return; }
    if (s.hsel === i) { s.hsel = 0; held = false; play('back'); syncMe(); updateHot(); return; }
    if (fs.st !== 'idle') { toast('Selesaikan pancingan dulu', 'warn'); return; }
    fs.auto = false; s.hsel = i; held = false; play('tab'); syncMe(); updateHot();
  };
  Hd.openAssign = function (slot) {
    if (!S().bag.length) { toast('Tasmu kosong. Tangkap ikan dulu!', 'warn'); return; }
    Hd.assign = slot; toast('Pilih ikan untuk slot ' + (slot + 2), ''); U.open('tas');
  };
  /* tombol aksi: kalau slot ikan terpilih → PEGANG / LEPAS (true = sudah ditangani) */
  Hd.onAct = function () {
    const s = S(); if (s.hsel <= 0 || PA.Play.mode !== 'world') return false;
    const it = G.hotItem(s.hsel - 1); if (!it) return false;
    held = !held; play(held ? 'unlock' : 'click');
    const f = D.FI[it.id]; toast(held ? 'Memegang ' + mutName(it) + f.name : 'Ikan disimpan lagi', held ? 'good' : '');
    updateHot(); syncMe(); return true;
  };
  Hd.fishSel = () => { const s = S(); if (s.hsel <= 0 || PA.Play.mode !== 'world') return null; return G.hotItem(s.hsel - 1); };
  Hd.isHeld = () => held;
  Hd.rodOut = () => S().hsel === 0 && PA.Play.mode === 'world' && !(emo && emo.k === 'rebahan');
  /* untuk render: ikan yang sedang dipratinjau/dipegang pemain */
  Hd.holdSelf = function () { const it = Hd.fishSel(); return it ? { item: it, held } : null; };
  Hd.heldTag = function () { const it = Hd.fishSel(); return it ? it.id + '|' + (it.mut || '') + '|' + (it.size || '') + '|' + (Math.round(it.kg * 100) / 100) : ''; }; // dipratinjau pun terlihat pemain lain
  Hd.parseHold = function (tag) {
    if (!tag) return null; const p = String(tag).split('|'), f = D.FI[p[0]]; if (!f) return null;
    return { item: { id: f.id, mut: p[1] && D.MI[p[1]] ? p[1] : null, size: p[2] && D.MI[p[2]] ? p[2] : null, kg: Math.max(0.01, Math.min(1e7, +p[3] || 0.01)) }, held: true };
  };

  /* ============================================================
     EMOTE
     ============================================================ */
  const EMOJI = { e1: '😀', e2: '😂', e3: '😍', e4: '😎', e5: '😭' };
  const ACTS = [['joget', 'Joget'], ['muter', 'Muter'], ['lompat', 'Lompat'], ['rebahan', 'Rebahan']];
  Hd.EMOJI = EMOJI;
  const DUR = { e1: 3.4, e2: 3.4, e3: 3.4, e4: 3.4, e5: 3.4, joget: 3.4, muter: 2.4, lompat: 1.5, rebahan: 1e9 };
  Hd.DUR = DUR;
  let emo = null, emoSeq = 0;
  Hd.emote = function (k) {
    if (PA.Play.mode !== 'world' && /^(joget|muter|lompat|rebahan)$/.test(k)) { toast('Gerakan ini hanya di luar ruangan', 'warn'); return; }
    if (G.fs.st !== 'idle') { toast('Selesaikan pancingan dulu', 'warn'); return; }
    emoSeq = (emoSeq + 1) % 1000; emo = { k, t0: performance.now() / 1000, seq: emoSeq };
    play('click'); pops(); syncMe();
  };
  Hd.emoSelf = () => (emo ? { k: emo.k, age: performance.now() / 1000 - emo.t0 } : null);
  Hd.emoTag = () => (emo ? emo.k + '.' + emo.seq : '');
  function stepEmo() {
    if (!emo) return; const P = PA.Play.P, age = performance.now() / 1000 - emo.t0;
    if (age > DUR[emo.k] || (P.moving && emo.k !== 'lompat') || G.fs.st !== 'idle') { emo = null; syncMe(); }
  }
  function buildEmo() {
    const p = $('epan'); p.className = 'px'; p.innerHTML = '';
    Object.keys(EMOJI).forEach((k) => p.appendChild(h('button', { class: 'ep', onclick: () => Hd.emote(k), 'aria-label': 'Emote' }, EMOJI[k])));
    ACTS.forEach(([k, n]) => p.appendChild(h('button', { class: 'ep act', onclick: () => Hd.emote(k) }, n)));
  }

  /* ============================================================
     PILIH CEPAT: UMPAN & ROD
     ============================================================ */
  function openQuick(kind) {
    const p = $('qpop'), s = S(), was = p.dataset.k;
    if (!p.hidden && was === kind) { p.hidden = true; return; }
    pops(); p.innerHTML = ''; p.className = 'px'; p.dataset.k = kind; p.hidden = false;
    if (kind === 'bait') {
      p.appendChild(h('h5', null, 'PILIH UMPAN'));
      const have = D.BAITS.filter((b) => (s.baits[b.id] || 0) > 0).sort((a, c) => c.price - a.price);
      have.forEach((b) => p.appendChild(h('button', { class: 'ql' + (s.bait === b.id ? ' eq' : ''), onclick: () => { G.equipBait(b.id); play('click'); p.hidden = true; G.save(); } }, h('img', { src: PA.baitURL(b.id), alt: '' }), h('div', null, b.name, h('small', null, b.d)), h('b', null, '×' + s.baits[b.id]))));
      if (!have.length) p.appendChild(h('div', { class: 'small muted' }, 'Belum punya umpan.'));
      p.appendChild(h('button', { class: 'ql', onclick: () => { p.hidden = true; U.open('toko', { sub: 'umpan' }); } }, h('img', { src: icon('store'), alt: '' }), h('div', null, 'Beli di Toko', h('small', null, 'Umpan lebih bagus, luck lebih tinggi'))));
    } else {
      p.appendChild(h('h5', null, 'PILIH JORAN'));
      D.RODS.filter((r) => s.rods.includes(r.id)).sort((a, c) => c.p - a.p || c.luck - a.luck).forEach((r) => p.appendChild(h('button', { class: 'ql' + (s.rod === r.id ? ' eq' : ''), onclick: () => { G.equipRod(r.id); play('click'); p.hidden = true; G.save(); } }, h('img', { src: PA.rodURL(r), alt: '' }), h('div', null, r.name, h('small', null, 'Tahan ' + D.RAR[D.rodCapRi(r.p)].name + ' · Luck +' + Math.round(r.luck * 100) + '%')), h('b', null, '⚡×' + r.p))));
      p.appendChild(h('button', { class: 'ql', onclick: () => { p.hidden = true; U.open('toko', { sub: 'joran' }); } }, h('img', { src: icon('store'), alt: '' }), h('div', null, 'Beli di Toko', h('small', null, 'Joran lebih kuat'))));
    }
    play('tab');
  }

  /* ============================================================
     MENU GRID
     ============================================================ */
  function buildMenu() {
    const p = $('mpop'); p.className = 'px'; p.innerHTML = '';
    U.TABS.forEach((t) => {
      const v = t.badge ? t.badge() : 0;
      p.appendChild(h('button', { class: 'mt', onclick: () => { pops(); U.open(t.id); } }, h('img', { src: icon(t.i), alt: '' }), t.n, v ? h('em', null, String(v > 99 ? '99+' : v)) : null));
    });
    p.appendChild(h('button', { class: 'mt', onclick: () => { pops(); Hd.edit(true); } }, h('img', { src: icon('grid'), alt: '' }), 'Atur HUD'));
    p.appendChild(h('button', { class: 'mt', onclick: () => { pops(); U.help(); } }, h('b', { class: 'qm' }, '?'), 'Bantuan'));
  }
  function toggleMenu() { const p = $('mpop'), open = p.hidden; pops(); if (open) { buildMenu(); p.hidden = false; play('tab'); } }

  /* ============================================================
     CHAT DOCK
     ============================================================ */
  let chOpen = false, chSig = '', chLock = 0;
  const prevOpen = PA.MP && PA.MP.chatOpen;
  function chatList() { // chat global saja; terbuka = riwayat 50 pesan yang bisa digulir
    const n = NET(), arr = (n && n.chat) || [];
    return chOpen ? arr.slice(-50) : arr.slice(-4);
  }
  function renderChat(force) {
    const n = NET(), list = chatList(), now = n ? n.now() : Date.now();
    const sig = chOpen + '|' + list.map((m) => m.k || m.t).join(',') + '|' + (n ? n.status : '') + '|' + list.map((m) => (now - m.t > 40000 ? 'o' : 'n')).join('');
    if (sig === chSig && !force) return; chSig = sig;
    const log = $('chlog'), atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 28, prevTop = log.scrollTop, wasOpen = log.classList.contains('scr');
    log.classList.toggle('scr', chOpen); log.innerHTML = '';
    if (n && n.status !== 'online') { log.appendChild(h('div', { class: 'cm sys' }, 'Online belum aktif: chat butuh server.')); return; }
    if (!list.length && (chOpen || Hd.editing)) log.appendChild(h('div', { class: 'cm sys' }, 'Belum ada obrolan. Sapa pemain lain!'));
    list.forEach((m) => {
      const old = now - m.t > 40000; if (old && !chOpen && now - m.t > 120000) return;
      log.appendChild(h('div', { class: 'cm' + (m.u === n.uid ? ' me' : '') + (old ? ' old' : '') }, h('b', null, m.n + ': '), m.m));
    });
    // pertahankan posisi gulir: ke bawah hanya bila pemain memang sedang di bawah (atau baru dibuka)
    if (chOpen) log.scrollTop = !wasOpen || atEnd ? log.scrollHeight : prevTop;
  }
  function setChat(open) {
    chOpen = !!open; $('chat').classList.toggle('open', chOpen); renderChat(true);
    if (chOpen) { try { PA.MP.readChat(); } catch (e) { /* abaikan */ } setTimeout(() => { try { $('chin').focus(); } catch (e) { /* abaikan */ } }, 60); } else { try { $('chin').blur(); } catch (e) { /* abaikan */ } }
    play('tab');
  }
  function bindChat() {
    if (PA.MP) PA.MP.chatOpen = () => chOpen || (prevOpen ? prevOpen() : false);
    $('btn-chat').addEventListener('click', () => setChat(!chOpen));
    $('chx').addEventListener('click', () => setChat(false));
    $('chform').addEventListener('submit', (e) => {
      e.preventDefault(); const inp = $('chin'), v = inp.value.trim(), n = NET(); if (!v) return;
      if (!n || n.status !== 'online') { toast('Online belum aktif', 'warn'); return; }
      if (Date.now() < chLock) { toast('Chat dalam ' + Math.ceil((chLock - Date.now()) / 1000) + ' dtk', 'warn'); return; }
      const r = n.say(v, S().loc);
      if (r === true) { inp.value = ''; try { PA.MP.noteSay(n.uid, v); } catch (x) { /* abaikan */ } chLock = Date.now() + 3000; play('click'); } else if (r === 'cepat') toast('Pelan-pelan, tunggu sebentar', 'warn');
    });
    if (NET()) { NET().on('chat', () => renderChat(false)); NET().on('status', () => renderChat(true)); }
  }
  function stepChat() {
    const inp = $('chin'), left = Math.ceil((chLock - Date.now()) / 1000), ph = left > 0 ? 'Chat dalam ' + left + ' dtk' : 'Ketik pesan…';
    if (inp.placeholder !== ph) inp.placeholder = ph;
    renderChat(false);
  }

  /* ============================================================
     KABAR IKAN (banner tangkapan)
     ============================================================ */
  Hd.feed = function (o) {
    const box = $('feed'), f = D.FI[o.f]; if (!f) return;
    const ri = f.ri, rar = D.RAR[ri], cv = h('canvas', { width: 22, height: 20 });
    try { cv.getContext('2d').drawImage(PA.charPortrait(o.ch || 'cewek', PA.Cosm && o.cs ? PA.Cosm.parse(o.cs) : null), 0, 0); } catch (e) { /* abaikan */ }
    const col = rar.prism ? '#ffd36a' : rar.color, mut = o.m && D.MI[o.m] ? D.MI[o.m].name + ' ' : '';
    const el = h('div', { class: 'fb' + (o.sample ? ' sample' : ''), style: o.sample ? 'animation:none' : '' }, cv,
      h('div', { class: 'ft' }, h('small', null, h('b', null, o.n), ' berhasil mendapatkan'), h('div', { class: 'fn', style: 'color:' + col }, h('b', null, mut + f.name))),
      h('div', { class: 'fr' }, h('i', { style: 'color:' + col }, rar.name), o.odds ? '1 in ' + PA.fmtFull(o.odds) : '', o.odds ? h('br') : null, o.w ? wt(o.w) : ''),
      h('button', { class: 'x', 'aria-label': 'Tutup', onclick: () => el.remove() }, '✕'));
    box.appendChild(el);
    while (box.querySelectorAll('.fb:not(.sample)').length > 3) { const x = box.querySelector('.fb:not(.sample)'); if (x) x.remove(); else break; }
    if (!o.sample) setTimeout(() => el.remove(), 4900);
  };
  function bindFeed() {
    G.on('catch', (results) => results.forEach((r) => {
      const it = r.item, f = it && D.FI[it.id]; if (!f || f.ri < 8 || it.dev) return; // kabar hanya untuk Eternal ke atas
      Hd.feed({ n: S().name, ch: S().char, f: f.id, m: it.mut || it.size, w: it.kg, odds: it.odds ? Math.max(1, Math.round(1 / it.odds)) : 0 });
    }));
    const n = NET();
    if (n) n.on('feedLive', (e) => {
      if (e.u === n.uid || !D.FI[e.f] || D.FI[e.f].ri < 8) return;
      const pl = n.players.find((p) => p.uid === e.u);
      Hd.feed({ n: e.n, ch: pl && pl.ch, f: e.f, m: e.m, w: e.w });
    });
  }

  /* ============================================================
     STRIP STATISTIK: Luck / XP / Mutasi / Harga + peluang ADMIN & GREATEST
     ============================================================ */
  const pcs = (v) => (v >= 0 ? '+' : '') + Math.round(v * 100) + '%';
  const pctP = (p) => { const x = p * 100, d = x >= 10 ? 1 : x >= 1 ? 2 : x >= 0.01 ? 3 : 6; return String(+x.toFixed(d)).replace('.', ',') + '%'; };
  const mutP = (m) => { const x = m * 100; return (x < 10 ? x.toFixed(1) : String(Math.round(x))).replace('.', ',') + '%'; };
  function statPop(c) {
    const p = $('spop'); c = c || G.calc();
    p.className = 'px'; p.innerHTML = '';
    const row = (k, ic, n, d, v, sub) => h('div', { class: 'sr', 'data-k': k }, h('i', { class: 'si' }, ic ? h('img', { src: icon(ic), alt: '' }) : h('span', null, 'XP')), h('div', { class: 'tx' }, h('b', null, n), h('small', null, d)), h('div', { class: 'v' }, v, sub ? h('small', null, sub) : null));
    const rod = G.rodOf();
    p.append(h('div', { class: 'sh' }, h('h5', null, 'STATISTIK PANCINGMU'), h('button', { class: 'btn sm more', onclick: () => { pops(); U.open('stat'); } }, 'Tabel lengkap ›')),
      row('pow', 'bolt', rod.name + ' ⚡×' + rod.p, 'Tahan ikan s/d ' + D.RAR[D.rodCapRi(rod.p)].name + ' (lebih langka = senar putus)', '⚡×' + rod.p),
      row('luck', 'clover', 'Luck', 'Memperbesar peluang ikan langka', pcs(c.luck - 1)),
      row('xp', null, 'EXP', 'Tambahan XP tiap tangkapan', pcs(c.xp - 1)),
      row('mut', 'dna', 'Peluang mutasi', 'Per tangkapan, dasar 3%', mutP(c.mut)),
      row('val', 'coin', 'Harga jual', 'Pengali koin saat menjual', pcs(c.val - 1)),
      row('spd', 'bolt', 'Kecepatan gigit', 'Ikan lebih cepat menyambar', pcs(c.speed - 1)),
      row('adm', 'crown', 'Peluang ADMIN', 'Per lemparan, makin kecil makin sering', '1 : ' + PA.fmtFull(c.adminOdds), pctP(1 / c.adminOdds)),
      row('gr', 'star', 'Peluang GREATEST', 'Per lemparan, paling langka', '1 : ' + PA.fmtFull(c.greatOdds), pctP(1 / c.greatOdds)));
    cache.spsig = rod.id + '|' + JSON.stringify({ luck: pcs(c.luck - 1), xp: pcs(c.xp - 1), mut: mutP(c.mut), val: pcs(c.val - 1), adm: '1:' + fmt(c.adminOdds), gr: '1:' + fmt(c.greatOdds) }) + c.speed.toFixed(3);
  }
  Hd.statPop = statPop;

  /* ============================================================
     UPDATE HUD (dipanggil ~11x/detik)
     ============================================================ */
  const cache = {};
  const setT = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } };
  const setS = (el, k, v) => { if (cache[k] !== v) { cache[k] = v; el.src = v; } };
  let spKey = '', spTot = 0;
  Hd.update = function () {
    const s = S(), rod = G.rodOf(), bait = G.baitOf(), n = s.bag.length, cap = G.bagCap();
    stepEmo(); updateHot(); stepChat();
    setT('bagn', n + '/' + cap);
    const bb = $('bagbtn').querySelector('em'), full = n >= cap ? '!' : '';
    if (bb.textContent !== full) bb.textContent = full;
    $('bagbtn').dataset.n = n;
    setT('pname', s.name);
    // umpan & rod cepat
    setS($('qbait').querySelector('img'), 'qbi', bait ? PA.baitURL(bait.id) : icon('worm'));
    const qe = $('qbait').querySelector('em'), qt = bait ? '×' + s.baits[bait.id] : '0'; if (qe.textContent !== qt) qe.textContent = qt;
    $('qbait').classList.toggle('off', !bait);
    setS($('qrod').querySelector('img'), 'qri', PA.rodURL(rod));
    const re = $('qrod').querySelector('em'), rt = '⚡' + rod.p; if (re.textContent !== rt) re.textContent = rt;
    // buff
    const c = G.calc();
    const bp = $('bf-pow'); setS(bp.querySelector('img'), 'bfp', icon('bolt')); const pw = '×' + rod.p; if (cache.pw !== pw) { cache.pw = pw; bp.querySelector('b').textContent = pw; }
    // strip statistik
    const sv = { luck: pcs(c.luck - 1), xp: pcs(c.xp - 1), mut: mutP(c.mut), val: pcs(c.val - 1), adm: '1:' + fmt(c.adminOdds), gr: '1:' + fmt(c.greatOdds) };
    for (const k in sv) if (cache['sv' + k] !== sv[k]) { cache['sv' + k] = sv[k]; $('st-' + k).querySelector('b').textContent = sv[k]; }
    if (!$('spop').hidden) { const sg = rod.id + '|' + JSON.stringify(sv) + c.speed.toFixed(3); if (cache.spsig !== sg) statPop(c); }
    const au = $('auto'); const hasAuto = G.skill('auto') > 0 && PA.Play.mode === 'world';
    if (au.style.display !== (hasAuto || Hd.editing ? '' : 'none')) au.style.display = hasAuto || Hd.editing ? '' : 'none';
    au.classList.toggle('on', !!G.fs.auto);
    // tujuan level
    const need = D.xpNeed(s.lvl), pct = s.lvl >= D.MAX_LV ? 100 : Math.min(100, (s.xp / need) * 100);
    setT('goaltxt', s.lvl >= D.MAX_LV ? 'Level MAX' : 'Capai Lv ' + (s.lvl + 1));
    setT('goalsub', s.lvl >= D.MAX_LV ? 'Legenda!' : '+' + ((s.lvl + 1) % 5 === 0 ? 2 : 1) + ' poin skill');
    const gb = $('goalbar'), gw = pct.toFixed(0) + '%'; if (cache.gw !== gw) { cache.gw = gw; gb.style.width = gw; }
    // tombol sosial & menu
    const un = PA.MP && PA.MP.unread ? PA.MP.unread() : 0, bd = $('btn-chat').querySelector('.bd2'); bd.classList.toggle('on', un > 0 && !chOpen);
    const mb = (s.sp > 0 ? 1 : 0) + (U.claimable() > 0 ? 1 : 0) + (G.aqPending() > 0 ? 1 : 0); $('btn-menu').querySelector('.bd2').classList.toggle('on', mb > 0);
    // area & incaran
    const loc = s.loc, li = D.LI[loc];
    const sk = loc + '|' + Object.keys(s.dex).length;
    if (spKey !== sk) { spKey = sk; const pool = D.FISH.filter((f) => f.rar !== 'trash' && f.locs.includes(loc)); spTot = pool.length; cache.spf = pool.filter((f) => s.dex[f.id]).length; }
    setT('tgarea', li ? li.name : '');
    setT('tgsp', cache.spf + '/' + spTot + ' spesies');
    const tg = G.dailyTarget(loc), tt = $('tgtxt');
    if (tg) {
      const done = s.daily.day === tg.day && s.daily.got > 0;
      const k = tg.fish.id + done; if (cache.tg !== k) { cache.tg = k; tt.textContent = ''; tt.append(h('img', { class: 'tgi', src: PA.fishURL(tg.fish, null), alt: '' }), 'Incaran hari ini: XP +' + tg.xp + '% ' + tg.fish.name + (done ? ' ✓' : '')); }
      tt.style.display = '';
    } else { tt.style.display = 'none'; cache.tg = ''; }
  };

  /* ============================================================
     EDITOR HUD
     ============================================================ */
  let work = null, orig = null, pick = null, drag = null;
  const hudEls = () => Array.from(document.querySelectorAll('#hud .hu'));
  function applyOne(el, c) {
    if (!c || (!c.x && !c.y && (!c.s || c.s === 1))) { el.style.translate = ''; el.style.scale = ''; return; }
    const W = window.innerWidth, H = window.innerHeight;
    el.style.translate = (c.x * W).toFixed(1) + 'px ' + (c.y * H).toFixed(1) + 'px';
    el.style.scale = c.s && c.s !== 1 ? String(c.s) : '';
  }
  Hd.applyAll = function (cfg) { cfg = cfg || S().hud || {}; hudEls().forEach((el) => applyOne(el, cfg[el.id])); };
  const cfgOf = (id) => (work[id] = work[id] || { x: 0, y: 0, s: 1 });
  function clampEl(el, c) {
    const W = window.innerWidth, H = window.innerHeight; applyOne(el, c);
    const r = el.getBoundingClientRect(); let dx = 0, dy = 0;
    if (r.left < 2) dx = 2 - r.left; else if (r.right > W - 2) dx = W - 2 - r.right;
    if (r.top < 2) dy = 2 - r.top; else if (r.bottom > H - 2) dy = H - 2 - r.bottom;
    if (dx || dy) { c.x += dx / W; c.y += dy / H; applyOne(el, c); }
  }
  function panel() {
    const p = $('hed'); p.innerHTML = '';
    const el = pick, c = el && work[el.id] ? work[el.id] : { x: 0, y: 0, s: 1 };
    const pct = Math.round((c.s || 1) * 100);
    const sl = h('input', { type: 'range', min: 50, max: 170, step: 5, value: pct, disabled: !el, 'aria-label': 'Ukuran', oninput: (e) => { if (!pick) return; const cc = cfgOf(pick.id); cc.s = e.target.value / 100; clampEl(pick, cc); nm.textContent = pick.dataset.hl + ' ' + e.target.value + '%'; } });
    const nm = h('div', { class: 'hn' }, el ? el.dataset.hl + ' ' + pct + '%' : 'Atur HUD');
    p.append(nm, h('div', { class: 'hs' }, h('span', null, 'Ukuran'), sl),
      h('div', { class: 'hb2' },
        h('button', { class: 'btn sm', onclick: () => { if (pick) { delete work[pick.id]; applyOne(pick, null); panel(); play('click'); } } }, 'Reset'),
        h('button', { class: 'btn sm', onclick: () => { work = {}; Hd.applyAll(work); panel(); play('click'); } }, 'Reset semua'),
        h('button', { class: 'btn sm bad', onclick: () => Hd.edit(false, true) }, 'Batal'),
        h('button', { class: 'btn sm ok', onclick: () => Hd.edit(false, false) }, 'Simpan')),
      h('small', null, el ? 'Geser elemen untuk memindahkan, atur ukuran dengan slider.' : 'Ketuk elemen HUD yang bergaris putus-putus, lalu geser.'));
  }
  function selectEl(el) { hudEls().forEach((x) => x.classList.toggle('pick', x === el)); pick = el; panel(); }
  function onDown(e) {
    if (!Hd.editing) return;
    if (e.target.closest && e.target.closest('#hed')) return;
    e.preventDefault(); e.stopPropagation();
    const el = e.target.closest && e.target.closest('.hu'); if (!el) return;
    selectEl(el); const c = cfgOf(el.id);
    drag = { el, c, sx: e.clientX, sy: e.clientY, x0: c.x, y0: c.y };
    try { document.documentElement.setPointerCapture(e.pointerId); } catch (x) { /* abaikan */ }
  }
  function onMove(e) {
    if (!Hd.editing || !drag) return; e.preventDefault();
    const W = window.innerWidth, H = window.innerHeight;
    drag.c.x = drag.x0 + (e.clientX - drag.sx) / W; drag.c.y = drag.y0 + (e.clientY - drag.sy) / H; clampEl(drag.el, drag.c);
  }
  function onUp() { drag = null; }
  function stopClick(e) { if (Hd.editing && !(e.target.closest && e.target.closest('#hed'))) { e.stopPropagation(); e.preventDefault(); } }
  Hd.edit = function (on, cancel) {
    const body = document.body;
    if (on) {
      if (Hd.editing) return;
      if (U.isOpen()) U.close(); pops();
      Hd.editing = true; body.classList.add('hudedit');
      orig = JSON.parse(JSON.stringify(S().hud || {})); work = JSON.parse(JSON.stringify(orig)); pick = null;
      $('hed').hidden = false; panel();
      $('chat').hidden = false; renderChat(true);
      Hd.feed({ n: S().name, ch: S().char, f: (D.FISH.find((f) => f.ri === 3) || D.FISH[0]).id, w: 1.25, sample: true });
      const st = $('status'); st.textContent = 'Contoh petunjuk'; st.style.display = '';
      const ib = $('inter'); ib.hidden = false; ib.querySelector('span').textContent = 'Masuk Toko';
      $('power').style.display = 'block';
      play('tab'); return;
    }
    if (!Hd.editing) return;
    Hd.editing = false; body.classList.remove('hudedit'); $('hed').hidden = true; pick = null; drag = null;
    hudEls().forEach((x) => x.classList.remove('pick'));
    document.querySelectorAll('#feed .fb.sample').forEach((x) => x.remove());
    if (cancel) { Hd.applyAll(orig); toast('Perubahan dibatalkan', ''); }
    else {
      const out = {}; for (const id in work) { const c = work[id]; if (c && (Math.abs(c.x) > 0.0005 || Math.abs(c.y) > 0.0005 || (c.s && c.s !== 1))) out[id] = { x: +c.x.toFixed(4), y: +c.y.toFixed(4), s: c.s || 1 }; }
      S().hud = out; G.save(); Hd.applyAll(out); toast('Tata letak HUD disimpan', 'good'); play('unlock');
    }
    work = orig = null; PA.UI.hud && PA.UI.hud(true);
  };
  Hd.resetLayout = function () { S().hud = {}; G.save(); Hd.applyAll({}); toast('Tata letak HUD dikembalikan', 'good'); };

  /* ============================================================
     INIT
     ============================================================ */
  Hd.init = function () {
    $('btn-chat').firstChild.src = icon('chat'); $('btn-emo').firstChild.src = icon('smile'); $('btn-shop').firstChild.src = icon('store'); $('btn-menu').firstChild.src = icon('grid');
    $('bagbtn').querySelector('img').src = icon('bag');
    [['luck', 'clover'], ['mut', 'dna'], ['val', 'coin'], ['adm', 'crown'], ['gr', 'star']].forEach(([k, n]) => { $('st-' + k).querySelector('img').src = icon(n); });
    $('stats').addEventListener('click', () => { const p = $('spop'), open = p.hidden; pops(); if (open) { statPop(); p.hidden = false; play('tab'); } });
    buildHot(); buildEmo(); bindChat(); bindFeed();
    $('bagbtn').addEventListener('click', () => { pops(); Hd.assign = null; U.open('tas'); });
    $('btn-shop').addEventListener('click', () => { pops(); U.open('toko'); });
    $('btn-menu').addEventListener('click', toggleMenu);
    $('btn-emo').addEventListener('click', () => { const p = $('epan'), o = p.hidden; pops(); if (o) { p.hidden = false; play('tab'); } });
    $('qbait').addEventListener('click', () => openQuick('bait'));
    $('qrod').addEventListener('click', () => openQuick('rod'));
    $('goal').addEventListener('click', () => { pops(); U.open(S().sp > 0 ? 'skill' : 'misi'); });
    document.addEventListener('pointerdown', (e) => {
      if (Hd.editing) return;
      if (!e.target.closest('#mpop, #btn-menu')) $('mpop').hidden = true;
      if (!e.target.closest('#qpop, #qbait, #qrod')) $('qpop').hidden = true;
      if (!e.target.closest('#epan, #btn-emo')) $('epan').hidden = true;
      if (!e.target.closest('#spop, #stats')) $('spop').hidden = true;
    });
    const hud = $('hud');
    ['pointerdown'].forEach((ev) => hud.addEventListener(ev, onDown, true));
    ['click', 'pointerup', 'touchstart'].forEach((ev) => hud.addEventListener(ev, (e) => { if (ev === 'pointerup') onUp(); stopClick(e); }, true));
    window.addEventListener('pointermove', onMove, { passive: false }); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', () => { Hd.applyAll(Hd.editing ? work : null); });
    window.addEventListener('keydown', (e) => {
      if (Hd.editing || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^Digit[1-9]$/.test(e.code) && !U.isOpen() && !(PA.VoiceUI && PA.VoiceUI.isOpen()) && $('splash') == null) Hd.pick(+e.code.slice(5) - 1);
    });
    $('chat').classList.toggle('open', false);
    document.body.classList.toggle('nochat', S().set.chatShow === false);
    Hd.applyAll(); Hd.update();
  };
  Hd.applySettings = function () { document.body.classList.toggle('nochat', S().set.chatShow === false); };
  Hd.reset = function () { held = false; emo = null; };
})();
