/* RaDelWish MANIA — layar voice room.
   Daftar room, buat room, isi room (anggota + RaDel Bot), chat room, musik, dan pil kecil saat diminimalkan.
   Mesin suara di voice.js, bot musik & chat di dj.js. Semua teks dari pemain ditulis lewat textContent. */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const V = () => PA.Voice, DJ = () => PA.DJ, NET = () => PA.Net, U = () => PA.UI, G = () => PA.G;
  const UI = (PA.VoiceUI = {});
  const h = PA.UI.h;
  const $ = (id) => document.getElementById(id);
  const online = () => !!NET() && NET().status === 'online';
  const setText = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const clock = (t) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const mmss = (s) => (s >= 3600 ? Math.floor(s / 3600) + ':' + pad(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60));

  if (PA.ICONS) {
    PA.ICONS.headset = { pal: { a: '#c9d6ea', p: '#58b8f0', s: '#2a78b8' }, map: ['..aaaaa..', '.a.....a.', 'a.......a', 'pp.....pp', 'ppp...ppp', 'pps...spp', '.s.....s.', '.....aaa.', '....aa...'] };
  }

  /* ---------------- ikon garis ---------------- */
  const PHONES = 'M4 16v-4a8 8 0 0 1 16 0v4M4 16a2 2 0 0 0 2 2h1.5v-6H6a2 2 0 0 0-2 2zM20 16a2 2 0 0 1-2 2h-1.5v-6H18a2 2 0 0 1 2 2z';
  const PATHS = {
    down: 'M6 9l6 6 6-6', back: 'M15 18l-6-6 6-6', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14',
    mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3M8 21h8',
    micoff: 'M9 9v2a3 3 0 0 0 5.1 2.1M15 10V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11.2 5.6M19 11a7 7 0 0 1-.6 2.8M12 18v3M8 21h8M4 3l16 18',
    chat: 'M5 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4V5a1 1 0 0 1 1-1zM8 9h8M8 12h5',
    note: 'M9 18V6l11-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    phones: PHONES, phonesoff: PHONES + 'M3 3l18 18',
    hang: 'M3 14c5-5 13-5 18 0l-2.5 2.6-3.1-1.6v-2.6c-2.2-.7-4.6-.7-6.8 0V15l-3.1 1.6z',
    users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.6a6 6 0 0 1 3 5.4',
    refresh: 'M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5',
    speaker: 'M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11',
    send: 'M4 12l16-8-6 16-3-6zM11 14l9-10',
    lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', unlock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.9-.9',
    play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14', skip: 'M5 5l10 7-10 7zM19 5v14', stop: 'M7 7h10v10H7z',
    loop: 'M4 11a7 7 0 0 1 12-4.9L19 9M19 4v5h-5M20 13a7 7 0 0 1-12 4.9L5 15M5 20v-5h5',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', video: 'M4 6h11v12H4zM15 10l5-3v10l-5-3', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5', volume: 'M5 9h3l4-3v12l-4-3H5zM16 9.5a3.5 3.5 0 0 1 0 5'
  };
  const SVGNS = 'http://www.w3.org/2000/svg';
  function icon(name, cls) {
    const s = document.createElementNS(SVGNS, 'svg'), p = document.createElementNS(SVGNS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'vx-i' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    p.setAttribute('d', PATHS[name]); s.appendChild(p); s.dataset.n = name;
    return s;
  }
  function setIcon(svg, name) { if (svg.dataset.n !== name) { svg.dataset.n = name; svg.firstChild.setAttribute('d', PATHS[name]); } }
  /* tombol ikon; `label` dibaca pembaca layar */
  const ib = (name, label, fn, cls) => h('button', { type: 'button', class: 'vx-ib' + (cls ? ' ' + cls : ''), 'aria-label': label, title: label, onclick: fn }, icon(name));

  /* ---------------- avatar ---------------- */
  /* src: {me} | {ch, cs: tag kosmetik} | {tag: 'karakter~kosmetik'} | {sys} | {bot} */
  function face(cv, src) {
    let ch = '', tag = '', me = false;
    if (src.tag != null) { const i = String(src.tag).indexOf('~'); ch = i < 0 ? String(src.tag) : src.tag.slice(0, i); tag = i < 0 ? '' : src.tag.slice(i + 1); } else { ch = src.ch || ''; tag = src.cs || ''; me = !!src.me; }
    const key = src.sys ? 'sys' : src.bot ? 'bot' : me ? 'me|' + (PA.Cosm ? PA.Cosm.tag() : '') : ch + '|' + tag;
    if (cv.dataset.k === key) return;
    cv.dataset.k = key;
    const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    try {
      if (src.sys || src.bot) { const ic = PA.iconCanvas(src.sys ? 'fish' : 'robot'); const k = Math.min(Math.floor(cv.width / ic.width), Math.floor(cv.height / ic.height)) || 1; g.drawImage(ic, ((cv.width - ic.width * k) / 2) | 0, ((cv.height - ic.height * k) / 2) | 0, ic.width * k, ic.height * k); return; }
      const cos = me ? (PA.Cosm ? PA.Cosm.self() : null) : tag && PA.Cosm ? PA.Cosm.parse(tag) : null;
      const id = me ? G().state.char : ch;
      g.drawImage(PA.charPortrait(PA.charId ? PA.charId(id) : id, cos), 0, 0);
    } catch (e) { /* karakter tak dikenal: biarkan kosong */ }
  }
  const newFace = () => h('canvas', { class: 'vx-face', width: 22, height: 20, 'aria-hidden': 'true' });
  const hue = (s) => { let x = 7; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return Math.abs(x) % 360; };

  /* ---------------- keadaan ---------------- */
  let root = null, els = {}, opened = false, view = 'list', sheet = '', tab = 'all', tickT = 0, watching = false, entering = false;
  let lastSeen = 0, unread = 0, sheetApi = null, ytLast = null;
  let auLast = null;
  const cards = new Map(), tiles = new Map();

  UI.isOpen = () => opened;

  function notify(t, kind) { try { U().toast(t, kind || ''); } catch (e) { /* abaikan */ } }
  UI.notify = notify;

  /* ---------------- kerangka ---------------- */
  function build() {
    if (root) return;
    /* daftar */
    els.sub = h('small', null, '');
    els.live = h('span', { class: 'vx-live' }, h('i'), h('b', null, 'Offline'));
    els.tabAll = h('button', { type: 'button', class: 'vx-tab', onclick: () => setTab('all') }, 'Semua');
    els.tabMine = h('button', { type: 'button', class: 'vx-tab', onclick: () => setTab('mine') }, 'Room-ku');
    els.cards = h('div', { class: 'vx-cards' });
    els.empty = h('div', { class: 'vx-empty', hidden: true });
    els.busy = h('div', { class: 'vx-busy', hidden: true, role: 'status' }, h('i'), els.busyT = h('b', null, ''));
    els.fab = h('button', { type: 'button', class: 'vx-fab', onclick: openCreate }, icon('plus'), h('span', null, 'Buat Room'));
    els.list = h('section', { class: 'vx-view vx-list' },
      h('header', { class: 'vx-head' },
        ib('back', 'Tutup', () => UI.close()),
        h('div', { class: 'vx-title' }, h('h2', null, 'Voice Room'), els.sub),
        h('div', { class: 'vx-tabs', role: 'group', 'aria-label': 'Saring room' }, els.tabAll, els.tabMine),
        els.live,
        ib('refresh', 'Muat ulang daftar', () => { if (online()) { V().refresh(); renderList(); } else notify('Belum tersambung.', 'bad'); })),
      h('div', { class: 'vx-scroll' }, els.empty, els.cards),
      els.fab);

    /* dalam room */
    els.rname = h('b', null, '');
    els.rtime = h('span', { class: 'vx-time' }, '');
    els.rcountN = h('b', null, '');
    els.badge = h('em', { hidden: true }, '');
    els.badge2 = h('em', { hidden: true }, '');
    els.banner = h('div', { class: 'vx-banner', hidden: true, role: 'status' });
    els.stage = h('div', { class: 'vx-stage' });
    els.vslot = h('div', { class: 'vx-vslot', 'aria-hidden': 'true' });
    const chatBtn = ib('chat', 'Chat room', () => openSheet('chat'), 'vx-hchat'); chatBtn.appendChild(els.badge);
    els.dMic = dockBtn('mic', 'Mik', () => { if (V().listenOnly()) notify('Mik tidak aktif. Izinkan mikrofon di pengaturan HP, lalu masuk lagi.', 'bad'); else V().toggleMute(); });
    els.dChat = dockBtn('chat', 'Chat', () => openSheet('chat')); els.dChat.appendChild(els.badge2);
    els.dMusic = dockBtn('note', 'Musik', () => openSheet('music'), 'amber');
    els.dDeaf = dockBtn('phones', 'Speaker', () => V().toggleDeaf());
    const dLeave = dockBtn('hang', 'Keluar', leave, 'red');
    els.room = h('section', { class: 'vx-view vx-room', hidden: true },
      h('header', { class: 'vx-rhead' },
        ib('down', 'Kecilkan', () => UI.close()),
        h('div', { class: 'vx-pill' }, icon('speaker'), els.rname, els.rtime),
        h('span', { class: 'vx-cnt', title: 'Jumlah orang' }, icon('users'), els.rcountN),
        h('span', { class: 'vx-sp' }),
        chatBtn,
        ib('x', 'Keluar dari room', askLeave, 'red')),
      els.banner,
      h('div', { class: 'vx-mid' }, els.stage, els.vslot),
      h('footer', { class: 'vx-dock' }, els.dMic, els.dChat, els.dMusic, els.dDeaf, dLeave));

    els.scrim = h('div', { class: 'vx-scrim', hidden: true, onclick: () => closeSheet() });
    els.sheet = h('aside', { class: 'vx-sheet', hidden: true, role: 'dialog', tabindex: '-1' });
    root = h('div', { id: 'vx', hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Voice room', tabindex: '-1' }, els.list, els.room, els.scrim, els.sheet, els.busy);
    document.body.appendChild(root);
  }
  function dockBtn(name, label, fn, cls) {
    const ic = icon(name), lb = h('small', null, label);
    const b = h('button', { type: 'button', class: 'vx-dbtn' + (cls ? ' ' + cls : ''), onclick: fn }, h('span', { class: 'vx-dc' }, ic), lb);
    b._ic = ic; b._lb = lb;
    return b;
  }

  /* ---------------- tempat video YouTube ---------------- */
  const VID_H = 236; /* bingkai 4 + judul 32 + pemutar 200 */
  const vidW = () => 204; /* ukuran terkecil yang diizinkan YouTube: pemutar 200x200 + bingkai */
  /* posisi kotak video selama layar voice terbuka; null = melayang di atas game */
  UI.videoRect = function () {
    if (!opened || !root || view !== 'room') return null;
    const all = root.getBoundingClientRect(), w = vidW(), h2 = VID_H;
    if (sheet) {
      if (all.width <= window.innerHeight) return { x: all.left + (all.width - w) / 2, y: all.top + (parseFloat(getComputedStyle(els.room).paddingTop) || 0) + 4, w, h: h2 };
      const s = els.sheet.getBoundingClientRect();
      return { x: Math.max(4, (s.left - w) / 2), y: all.top + (all.height - h2) / 2, w, h: h2 };
    }
    const r = els.vslot.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: r.left + (r.width - w) / 2, y: r.top + (r.height - h2) / 2, w, h: h2 };
  };
  UI.layout = function () {
    if (root) {
      root.classList.toggle('has-video', !!(PA.YT && PA.YT.visible()));
      els.vslot.style.width = window.innerWidth > window.innerHeight ? vidW() + 'px' : '';
    }
    if (PA.YT) PA.YT.place();
  };

  /* ---------------- buka / tutup ---------------- */
  function moveToasts(up) {
    const t = $('toasts'); if (!t) return;
    if (up) { document.body.appendChild(t); t.classList.add('vx-top'); } else { t.classList.remove('vx-top'); const hud = $('hud'); if (hud) hud.appendChild(t); }
  }
  UI.open = function () {
    build();
    if (opened) return;
    opened = true; root.hidden = false; document.body.classList.add('vx-open');
    ['spop', 'mpop', 'qpop', 'epan'].forEach((id) => { const e = $(id); if (e) e.hidden = true; });
    moveToasts(true);
    if (!watching) { watching = true; V().watch(true); }
    setView(V().room() ? 'room' : 'list');
    focusOn(root);
    clearInterval(tickT); tickT = setInterval(tick, 1000);
    fit(); renderMini(); UI.layout();
    if (online() && V().supported()) V().loadIce().catch(() => {}); /* siapkan server suara lebih awal */
  };
  UI.close = function () {
    if (!opened) return;
    closeSheet();
    opened = false; root.hidden = true; document.body.classList.remove('vx-open');
    moveToasts(false);
    if (watching) { watching = false; V().watch(false); }
    clearInterval(tickT); tickT = 0;
    renderMini(); UI.layout();
  };
  UI.back = function () { if (sheet) closeSheet(); else UI.close(); };
  function setView(v) {
    view = v;
    els.list.hidden = v !== 'list'; els.room.hidden = v !== 'room';
    if (v === 'list') { renderList(); } else { lastSeen = lastSeen || 0; renderRoom(); renderDock(); renderBanner(); updateUnread(); }
    UI.layout();
  }
  function tick() {
    if (!opened) return;
    if (view === 'list') cards.forEach((c) => setText(c.age, V().ageText(c.t)));
    else { const r = V().roomInfo(); if (r) setText(els.rtime, V().ageText(r.t)); }
  }

  /* ---------------- daftar room ---------------- */
  function setTab(t) { tab = t; renderList(); }
  function makeCard(id) {
    const c = { t: 0 };
    c.av = newFace();
    c.ring = h('span', { class: 'vx-ring' }, c.av);
    c.title = h('b', { class: 'vx-ct' });
    c.host = h('span', { class: 'vx-hn' });
    c.age = h('span', { class: 'vx-age' });
    c.songT = h('span');
    c.song = h('span', { class: 'vx-song', hidden: true }, icon('note'), c.songT);
    c.n = h('b');
    c.join = h('button', { type: 'button', class: 'vx-cmain', onclick: () => joinRoom(id) },
      c.ring,
      h('span', { class: 'vx-cb' }, c.title,
        h('span', { class: 'vx-cm' }, h('span', { class: 'vx-tag' }, 'Host'), c.host, h('span', { class: 'vx-agew' }, h('i'), c.age)),
        c.song),
      h('span', { class: 'vx-cn' }, icon('users'), c.n));
    c.del = ib('trash', 'Hapus room', () => delRoom(id), 'vx-del');
    c.el = h('article', { class: 'vx-card' }, c.join, c.del);
    return c;
  }
  function updateCard(c, r) {
    c.t = r.t;
    setText(c.title, r.n);
    const hm = r.members.find((m) => m.uid === r.o);
    setText(c.host, r.sys ? 'RaDelWish' : hm ? hm.n : r.on || 'Pemancing');
    setText(c.age, V().ageText(r.t));
    setText(c.n, r.full ? r.count + '/' + r.c : String(r.count));
    c.song.hidden = !(r.count && r.m); setText(c.songT, r.m || '');
    c.ring.classList.toggle('on', r.count > 0); c.ring.classList.toggle('music', !!(r.count && r.m));
    c.el.classList.toggle('in', V().room() === r.id); c.el.classList.toggle('full', r.full && V().room() !== r.id);
    c.del.hidden = !V().canDelete(r);
    face(c.av, r.sys ? { sys: true } : hm ? (hm.me ? { me: true } : { ch: hm.ch, cs: hm.cs }) : { tag: r.a || '' });
    c.join.setAttribute('aria-label', (V().room() === r.id ? 'Kembali ke ' : 'Masuk ') + r.n + ', ' + r.count + ' orang' + (r.full ? ', penuh' : ''));
  }
  function renderList() {
    if (!opened || view !== 'list') return;
    const on = online(), ready = on && V().ready(), err = on ? V().listError() : '', locked = err === 'aturan';
    els.live.classList.toggle('on', on); setText(els.live.lastChild, on ? 'Live' : 'Offline');
    const all = on ? V().list() : [];
    setText(els.sub, !on ? 'Tidak tersambung' : locked ? 'Belum aktif' : !ready ? (err ? 'Gagal memuat' : 'Memuat…') : all.filter((r) => r.count > 0).length + ' room aktif');
    els.tabAll.classList.toggle('on', tab === 'all'); els.tabAll.setAttribute('aria-pressed', String(tab === 'all'));
    els.tabMine.classList.toggle('on', tab === 'mine'); els.tabMine.setAttribute('aria-pressed', String(tab === 'mine'));
    const list = tab === 'mine' ? all.filter((r) => r.mine) : all;
    const keep = new Set();
    list.forEach((r, i) => {
      let c = cards.get(r.id);
      if (!c) { c = makeCard(r.id); cards.set(r.id, c); }
      updateCard(c, r); keep.add(r.id);
      const at = els.cards.children[i];
      if (at !== c.el) els.cards.insertBefore(c.el, at || null);
    });
    cards.forEach((c, id) => { if (!keep.has(id)) { c.el.remove(); cards.delete(id); } });
    let msg = null;
    if (!V().supported()) msg = ['Perangkat ini belum mendukung voice.', null];
    else if (!on) msg = ['Voice butuh koneksi online. Aktifkan di tab Online.', ['Buka Online', () => { UI.close(); U().open('online'); }]];
    else if (locked) msg = ['Voice room belum diaktifkan. Pemilik game perlu menempel isi firebase-rules.json terbaru di Firebase Console, bagian Realtime Database > Rules, lalu tekan Publish.', ['Coba lagi', () => V().refresh()]];
    else if (!ready && err) msg = ['Daftar room gagal dimuat. Cek koneksi internetmu.', ['Coba lagi', () => V().refresh()]];
    else if (!ready) msg = ['Memuat daftar room…', null];
    else if (tab === 'mine' && !list.length) msg = ['Kamu belum punya room. Buat room pertamamu.', ['Buat Room', openCreate]];
    const sig = msg ? msg[0] : '';
    if (els.empty.dataset.s !== sig) {
      els.empty.dataset.s = sig; els.empty.textContent = '';
      if (msg) { els.empty.appendChild(h('p', null, msg[0])); if (msg[1]) els.empty.appendChild(h('button', { type: 'button', class: 'vx-btn amber', onclick: msg[1][1] }, msg[1][0])); }
    }
    els.empty.hidden = !msg;
    els.fab.hidden = !on || !V().supported() || locked;
  }
  function setBusy(t) { els.busy.hidden = !t; setText(els.busyT, t || ''); }
  async function joinRoom(id) {
    if (V().room() === id) { setView('room'); return; }
    if (V().joining() || entering) return;
    const r = V().get(id);
    if (r && r.full) { notify('Room penuh (' + r.c + ' orang).', 'bad'); return; }
    entering = true; if (opened) setBusy('Masuk room…');
    let ok = false;
    try { ok = await V().join(id); } finally { entering = false; if (root) setBusy(''); }
    if (ok && opened) { lastSeen = NET() ? NET().now() : Date.now(); unread = 0; setView('room'); }
  }
  function leave() { closeSheet(); V().leave(); if (opened) setView('list'); }
  function askLeave() { U().ask('Keluar dari voice room?', leave, { yes: 'Keluar', cls: 'bad' }); }
  const ERR = { offline: 'Belum tersambung.', nama: 'Isi nama room dulu.', batas: 'Maksimal 3 room per pemain. Hapus salah satu dulu.', aturan: 'Ditolak database. Rules Firebase terbaru belum di-Publish.', jaringan: 'Gagal mengirim. Cek koneksi.', izin: 'Room ini bukan milikmu.' };
  function delRoom(id) {
    const r = V().get(id); if (!r) return;
    U().ask('Hapus room "' + r.n + '"? Semua yang di dalam akan keluar.', async () => {
      const res = await V().remove(id);
      if (res.ok) notify('Room dihapus', 'good'); else notify(ERR[res.err] || ERR.jaringan, 'bad');
      renderList();
    }, { yes: 'Hapus room', cls: 'bad' });
  }

  /* ---------------- isi room ---------------- */
  function makeTile(key) {
    const t = { key };
    t.av = newFace();
    t.ring = h('span', { class: 'vx-av' }, h('i'), h('i'), t.av);
    t.mo = icon('micoff', 'vx-mo'); t.name = h('b');
    t.tag = h('span', { class: 'vx-tag', hidden: true }, 'Host');
    t.st = h('span', { class: 'vx-st', hidden: true });
    t.sub = h('small', { class: 'vx-tsub', hidden: true });
    t.el = h('button', { type: 'button', class: 'vx-tile', onclick: () => tileTap(key) }, t.tag, t.st, t.ring, h('span', { class: 'vx-nc' }, t.mo, t.name), t.sub);
    return t;
  }
  function tileTap(key) {
    if (key === 'bot') { openSheet('music'); return; }
    if (NET() && key === NET().uid) { PA.Cosm && PA.Cosm.openProfile('me'); return; }
    openSheet('member', key);
  }
  const stateText = { menyambung: 'Menyambung…', terputus: 'Terputus', gagal: 'Gagal, ketuk' };
  function renderRoom() {
    if (!opened || view !== 'room') return;
    const rid = V().room();
    if (!rid) { setView('list'); return; }
    const r = V().roomInfo(), mem = V().members(rid), host = V().hostUid(rid), peers = new Map(V().peers().map((p) => [p.uid, p]));
    setText(els.rname, r ? r.n : 'Room');
    setText(els.rtime, r ? V().ageText(r.t) : '');
    setText(els.rcountN, String(mem.length));
    const ds = DJ().state(), np = ds.current;
    const list = mem.map((m) => m.uid);
    if (np || ds.queue.length) list.push('bot');
    const keep = new Set(list);
    list.forEach((key, i) => {
      let t = tiles.get(key);
      if (!t) { t = makeTile(key); tiles.set(key, t); }
      if (key === 'bot') {
        setText(t.name, 'RaDel Bot'); t.mo.style.display = 'none'; t.tag.hidden = true;
        face(t.av, { bot: true });
        t.el.classList.add('bot'); t.el.classList.toggle('talk', !!(np && !np.paused && !np.err));
        t.sub.hidden = false; setText(t.sub, np ? (np.err ? 'Gagal diputar' : np.hidden ? 'Video disembunyikan' : np.paused ? 'Dijeda: ' + np.name : np.name) : 'Antrean ' + ds.queue.length + ' lagu');
        t.st.hidden = !(np && np.loading); setText(t.st, 'Memuat…');
        t.el.setAttribute('aria-label', 'RaDel Bot, ' + t.sub.textContent + '. Buka musik');
      } else {
        const m = mem.find((x) => x.uid === key), p = peers.get(key);
        setText(t.name, m.me ? m.n + ' (kamu)' : m.n);
        const muted = !!(m.vm || m.vd);
        t.mo.style.display = muted ? '' : 'none'; setIcon(t.mo, m.vd ? 'phonesoff' : 'micoff');
        t.tag.hidden = key !== host;
        face(t.av, m.me ? { me: true } : { ch: m.ch, cs: m.cs });
        const via = !m.me && p && p.relay && p.state !== 'terhubung';
        const s = via ? 'Jalur cadangan' : !m.me && p && p.state !== 'terhubung' ? stateText[p.state] : !m.me && !p ? stateText.menyambung : '';
        t.st.hidden = !s; setText(t.st, s || ''); t.el.classList.toggle('wait', !!s && !via);
        t.el.classList.toggle('talk', V().isSpeaking(key));
        t.el.setAttribute('aria-label', m.n + (key === host ? ', host' : '') + (muted ? ', mik mati' : '') + (s ? ', ' + s : '') + (m.me ? '. Buka profil' : '. Atur suara'));
      }
      const at = els.stage.children[i];
      if (at !== t.el) els.stage.insertBefore(t.el, at || null);
    });
    tiles.forEach((t, key) => { if (!keep.has(key)) { t.el.remove(); tiles.delete(key); } });
    els.stage.dataset.n = String(list.length > 8 ? 9 : list.length);
    renderBanner();
    UI.layout();
  }
  function renderSpeaking() {
    if (opened && view === 'room') tiles.forEach((t, key) => { if (key !== 'bot') t.el.classList.toggle('talk', V().isSpeaking(key)); });
    if (els.mini && !els.mini.hidden) els.mini.classList.toggle('talk', [...V().peers()].some((p) => p.speaking) || V().speakingSelf());
  }
  function setDock(b, name, label, off) { setIcon(b._ic, name); setText(b._lb, label); b.classList.toggle('off', !!off); b.setAttribute('aria-pressed', String(!!off)); }
  function renderDock() {
    if (!opened || view !== 'room') return;
    const lo = V().listenOnly(), deaf = V().deaf(), muted = lo || V().muted() || deaf;
    setDock(els.dMic, muted ? 'micoff' : 'mic', lo ? 'Tanpa mik' : muted ? 'Mik mati' : 'Mik', muted);
    setDock(els.dDeaf, deaf ? 'phonesoff' : 'phones', deaf ? 'Senyap' : 'Speaker', deaf);
  }
  function renderBanner() {
    if (!opened || view !== 'room') return;
    const d = DJ(), st = d.state(), failed = V().peers().some((p) => p.state === 'gagal' && !p.relay);
    let msg = '';
    if (!online()) msg = 'Koneksi terputus. Menyambung lagi…';
    else if (d.needUnlock() || V().needUnlock()) msg = 'Ketuk di mana saja untuk menyalakan suara.';
    else if (V().listenOnly()) msg = 'Mik tidak aktif, kamu hanya mendengar. Izinkan mikrofon lalu masuk lagi.';
    else if (failed) msg = 'Sebagian suara belum tersambung. Minta temanmu memperbarui game, lalu ketuk kotaknya dan Sambung ulang.';
    else if (st.err === 'aturan') msg = 'Musik ditolak database. Rules Firebase terbaru belum di-Publish.';
    els.banner.hidden = !msg; setText(els.banner, msg);
  }

  /* ---------------- lembar bawah / samping ---------------- */
  function openSheet(kind, arg) {
    closeSheet();
    sheet = kind; sheetApi = null;
    els.sheet.textContent = ''; els.sheet.className = 'vx-sheet vx-s-' + kind;
    if (kind === 'chat') sheetApi = chatSheet();
    else if (kind === 'music') sheetApi = musicSheet();
    else if (kind === 'create') sheetApi = createSheet();
    else if (kind === 'member') sheetApi = memberSheet(arg);
    if (!sheetApi) { sheet = ''; return; }
    els.sheet.hidden = false; els.scrim.hidden = false;
    focusOn(els.sheet);
    if (sheetApi.shown) sheetApi.shown();
    UI.layout();
  }
  function focusOn(e) { try { e.focus({ preventScroll: true }); } catch (err) { /* abaikan */ } }
  function closeSheet() {
    if (!sheet) return;
    sheet = ''; sheetApi = null;
    if (els.sheet) { els.sheet.hidden = true; els.sheet.textContent = ''; }
    if (els.scrim) els.scrim.hidden = true;
    if (document.activeElement && els.sheet && els.sheet.contains(document.activeElement)) document.activeElement.blur();
    UI.layout();
  }
  const sheetHead = (title, ...extra) => { els.sheet.setAttribute('aria-label', title); return h('header', { class: 'vx-shead' }, h('i', { class: 'vx-grip' }), h('h3', null, title), ...extra, ib('x', 'Tutup', () => closeSheet())); };

  /* --- chat room --- */
  function reqChip() {
    const ic = icon('unlock'), tx = h('span');
    const b = h('button', { type: 'button', class: 'vx-chip', onclick: async () => { const s = DJ().state(); if (!s.isHost) { notify('Hanya host yang bisa membuka atau menutup request.', ''); return; } const ok = await DJ().setRequest(!s.requestOn); if (!ok) notify(DJ().errText(s.err), 'bad'); } }, ic, tx);
    b._update = () => { const s = DJ().state(); setIcon(ic, s.requestOn ? 'unlock' : 'lock'); setText(tx, s.requestOn ? 'Request ON' : 'Request OFF'); b.classList.toggle('on', s.requestOn); b.setAttribute('aria-pressed', String(s.requestOn)); b.title = s.isHost ? 'Ketuk untuk membuka atau menutup request lagu' : 'Request lagu diatur host'; };
    b._update();
    return b;
  }
  function dayLabel(t) {
    const d = new Date(t), now = new Date(NET() ? NET().now() : Date.now()), y = new Date(now.getTime() - 86400000);
    if (d.toDateString() === now.toDateString()) return 'Hari ini';
    if (d.toDateString() === y.toDateString()) return 'Kemarin';
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function msgEl(m) {
    const mine = !m.b && NET() && m.u === NET().uid;
    const who = m.b ? 'RaDel Bot' : mine ? 'Kamu' : m.n;
    return h('div', { class: 'vx-m' + (m.b ? ' bot' : mine ? ' mine' : '') },
      h('span', { class: 'vx-mh' }, h('b', m.b || mine ? null : { style: 'color:hsl(' + hue(m.u || m.n) + ',80%,76%)' }, who), h('time', null, clock(m.t))),
      h('span', { class: 'vx-mx' }, m.x));
  }
  function chatSheet() {
    const chip = reqChip();
    const help = h('button', { type: 'button', class: 'vx-chip', onclick: () => DJ().showHelp() }, icon('note'), h('span', null, '!help'));
    const box = h('div', { class: 'vx-msgs', role: 'log', 'aria-live': 'polite' });
    const input = h('input', { type: 'text', class: 'vx-in', maxlength: '200', placeholder: 'Kirim pesan…', 'aria-label': 'Pesan', enterkeyhint: 'send', autocomplete: 'off' });
    const send = h('button', { type: 'submit', class: 'vx-send', 'aria-label': 'Kirim' }, icon('send'));
    let busy = false;
    const form = h('form', { class: 'vx-form', onsubmit: async (e) => {
      e.preventDefault();
      const text = input.value.trim(); if (!text || busy) return;
      busy = true; input.value = '';
      const r = await DJ().say(text);
      busy = false;
      if (r && r.sent === false) { input.value = text; notify(r.msg, 'bad'); }
    } }, input, send);
    els.sheet.appendChild(sheetHead('Chat Room'));
    els.sheet.appendChild(h('div', { class: 'vx-chips' }, chip, help));
    els.sheet.appendChild(box); els.sheet.appendChild(form);
    let ids = [];
    function render() {
      const list = DJ().chat(), near = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
      const same = ids.length > 0 && ids.length <= list.length && ids.every((id, i) => list[i].id === id);
      if (!same) { box.textContent = ''; ids = []; }
      let prevDay = ids.length ? dayLabel(list[ids.length - 1].t) : '';
      for (let i = ids.length; i < list.length; i++) {
        const m = list[i], d = dayLabel(m.t);
        if (d !== prevDay) { box.appendChild(h('div', { class: 'vx-day' }, d)); prevDay = d; }
        box.appendChild(msgEl(m)); ids.push(m.id);
      }
      if (!list.length && !box.firstChild) box.appendChild(h('div', { class: 'vx-none' }, h('b', null, 'Belum ada obrolan'), h('p', null, 'Sapa yang lain, atau ketik !play <judul> untuk memutar lagu dari YouTube.')));
      else if (list.length) { const n = box.querySelector('.vx-none'); if (n) n.remove(); }
      const last = list[list.length - 1];
      if (near || !same || (last && !last.b && NET() && last.u === NET().uid)) box.scrollTop = box.scrollHeight;
      markSeen();
    }
    return { render, update: () => chip._update(), shown: () => { render(); box.scrollTop = box.scrollHeight; } };
  }
  function markSeen() { lastSeen = NET() ? NET().now() : Date.now(); unread = 0; paintBadge(); }
  function updateUnread() {
    if (sheet === 'chat') { markSeen(); return; }
    const me = NET() && NET().uid;
    unread = DJ().chat().filter((m) => !m.local && m.u !== me && m.t > lastSeen).length;
    paintBadge();
  }
  function paintBadge() {
    const t = unread > 99 ? '99+' : String(unread);
    [els.badge, els.badge2, els.miniBadge].forEach((b) => { if (b) { b.hidden = !unread; setText(b, t); } });
  }

  /* --- musik --- */
  function slider(label, value, fn) {
    const inp = h('input', { type: 'range', min: '0', max: '100', step: '1', 'aria-label': label });
    inp.value = String(Math.round(value * 100));
    const out = h('output', null, inp.value + '%');
    inp.addEventListener('input', () => { out.textContent = inp.value + '%'; fn(+inp.value / 100); });
    return h('label', { class: 'vx-slider' }, h('span', null, label), inp, out);
  }
  function musicSheet() {
    let lib = 'y', qSig = null, libSig = null, searching = false, ytErr = '';
    const chip = reqChip();
    const npName = h('b'), npBy = h('small'), bar = h('i'), tPos = h('span'), tDur = h('span');
    const npBox = h('div', { class: 'vx-np' }, h('span', { class: 'vx-npi' }, icon('note')), h('div', { class: 'vx-npt' }, npName, npBy, h('div', { class: 'vx-prog' }, bar), h('div', { class: 'vx-times' }, tPos, tDur)));
    const ctl = async (fn) => { const ok = await fn(); if (ok === false) notify(DJ().state().isHost ? DJ().errText(DJ().state().err) : DJ().errText('host'), 'bad'); };
    const bPlay = ib('pause', 'Jeda', () => ctl(() => DJ().toggle()), 'vx-ctl main');
    const playT = h('small'); bPlay.appendChild(playT);
    const bSkip = ib('skip', 'Lewati', () => ctl(() => DJ().skip()), 'vx-ctl');
    const bStop = ib('stop', 'Hentikan dan kosongkan antrean', () => U().ask('Hentikan musik dan kosongkan antrean?', () => ctl(() => DJ().stop()), { yes: 'Hentikan', cls: 'bad' }), 'vx-ctl');
    bSkip.appendChild(h('small', null, 'Lewati')); bStop.appendChild(h('small', null, 'Stop'));
    const loopT = h('small');
    const bLoop = ib('loop', 'Ulang lagu', () => ctl(() => DJ().cycleLoop()), 'vx-ctl vx-loop'); bLoop.appendChild(loopT);
    const ctlRow = h('div', { class: 'vx-ctls' }, bPlay, bSkip, bStop, bLoop);
    const note = h('p', { class: 'vx-note' });
    const unlockBtn = h('button', { type: 'button', class: 'vx-btn amber wide', hidden: true }, 'Ketuk untuk menyalakan suara');
    const vols = h('div', { class: 'vx-vols' },
      slider('Volume musik', DJ().volume(), (v) => DJ().setVolume(v)),
      slider('Volume suara orang', V().voiceVol(), (v) => V().setVoiceVol(v)));
    const duckBtn = h('button', { type: 'button', class: 'vx-sw', onclick: () => { DJ().setDucking(!DJ().ducking()); update(); } }, h('span', null, 'Kecilkan musik saat ada yang bicara'), h('i', { 'aria-hidden': 'true' }));
    vols.appendChild(duckBtn);
    const headBtn = h('button', { type: 'button', class: 'vx-sw', onclick: () => { V().setMediaMode(!V().mediaMode()); update(); } }, h('span', null, 'Mode headset (volume media)'), h('i', { 'aria-hidden': 'true' }));
    vols.appendChild(headBtn);
    vols.appendChild(h('p', { class: 'vx-note' }, 'Musik dan suara teman ikut volume media, bukan volume panggilan. Pakai headset, tanpa itu suaramu bisa bergema.'));
    const qBox = h('div', { class: 'vx-queue' });
    const addBox = h('div', { class: 'vx-add' });
    const tabs = h('div', { class: 'vx-tabs small', role: 'group', 'aria-label': 'Sumber lagu' });
    const TABS = [['y', 'YouTube'], ['a', 'Tanpa video'], ['b', 'Bawaan'], ['r', 'Radio'], ['u', 'Link']];
    const tabBtns = TABS.map(([k, n]) => { const b = h('button', { type: 'button', class: 'vx-tab', onclick: () => { lib = k; libSig = null; update(); } }, n); tabs.appendChild(b); return [k, b]; });
    const added = (r) => { if (!r.ok) notify(DJ().errText(r.err), 'bad'); else notify(r.started ? 'Memutar: ' + r.n : 'Masuk antrean: ' + r.n, 'good'); };
    const addKind = async (kind, id, btn, name, dur) => {
      btn.disabled = true;
      const r = await DJ().add(kind, id, name, dur);
      btn.disabled = false;
      added(r);
    };
    /* cari di YouTube */
    const findIn = h('input', { type: 'search', class: 'vx-in', placeholder: 'Judul lagu, mis. sholawat', 'aria-label': 'Cari di YouTube', autocomplete: 'off', enterkeyhint: 'search', maxlength: '200' });
    findIn.value = ytLast ? ytLast.q : '';
    const findBtn = h('button', { type: 'submit', class: 'vx-btn amber' }, 'Cari');
    const findForm = h('form', { class: 'vx-form', onsubmit: async (e) => {
      e.preventDefault();
      const q = findIn.value.trim(); if (!q || searching) return;
      if (/^https?:\/\//i.test(q) || (PA.YT && PA.YT.isLink(q))) { findBtn.disabled = true; const r = await DJ().add('u', q); findBtn.disabled = false; if (r.ok) findIn.value = ''; added(r); return; }
      searching = true; ytErr = ''; ytLast = null; libSig = null; findIn.blur(); update();
      const r = await DJ().search(q);
      searching = false; libSig = null;
      if (r.ok) ytLast = { q, list: r.list }; else ytErr = DJ().errText(r.err);
      update();
      /* geser supaya hasilnya langsung kelihatan */
      const body = findForm.closest('.vx-sbody');
      if (body) body.scrollTop += tabs.getBoundingClientRect().top - body.getBoundingClientRect().top - 2;
    } }, findIn, findBtn);
    const vidBtn = h('button', { type: 'button', class: 'vx-btn wide vx-vidbtn', hidden: true, onclick: () => { if (PA.YT) PA.YT.setHidden(!PA.YT.isHidden()); } });
    function ytPanel(blocked) {
      addBox.appendChild(findForm);
      const note = (t) => addBox.appendChild(h('p', { class: 'vx-note', role: 'status' }, t));
      if (searching) note('Mencari\u2026');
      else if (ytErr) note(ytErr);
      else if (PA.YT && !PA.YT.hasKey()) note('Pencarian belum aktif: admin belum memasang API key YouTube. Link YouTube tetap bisa ditempel di sini.');
      else if (!ytLast) note('Tulis judulnya lalu ketuk Cari, atau ketik !play <judul> di chat.');
      else if (!ytLast.list.length) note('Tidak ada hasil.');
      else ytLast.list.forEach((x) => {
        const b = ib('plus', 'Tambah ' + x.n, () => addKind('y', x.v, b, x.n, x.d), 'sm add'); b.disabled = blocked;
        addBox.appendChild(h('div', { class: 'vx-song-row' }, h('span', { class: 'vx-qt' }, h('b', null, x.n), h('small', null, (x.d ? mmss(x.d) + ' \u00b7 ' : x.live ? 'LIVE \u00b7 ' : '') + x.c)), b));
      });
    }
    /* musik tanpa video (Audius) */
    let aSearching = false, aErr = '';
    const aIn = h('input', { type: 'search', class: 'vx-in', placeholder: 'Judul lagu, mis. dj santai', 'aria-label': 'Cari musik tanpa video', autocomplete: 'off', enterkeyhint: 'search', maxlength: '80' });
    aIn.value = auLast ? auLast.q : '';
    const aBtn = h('button', { type: 'submit', class: 'vx-btn amber' }, 'Cari');
    const aForm = h('form', { class: 'vx-form', onsubmit: async (e) => {
      e.preventDefault();
      const q = aIn.value.trim(); if (!q || aSearching) return;
      aSearching = true; aErr = ''; auLast = null; libSig = null; aIn.blur(); update();
      const r = await DJ().searchAudio(q);
      aSearching = false; libSig = null;
      if (r.ok) auLast = { q, list: r.list }; else aErr = DJ().errText(r.err);
      update();
    } }, aIn, aBtn);
    function audioPanel(blocked) {
      addBox.appendChild(aForm);
      const note = (t) => addBox.appendChild(h('p', { class: 'vx-note', role: 'status' }, t));
      if (aSearching) note('Mencari\u2026');
      else if (aErr) note(aErr);
      else if (!auLast) note('Musik saja, tanpa kotak video. Sumbernya Audius, jadi pilihan lagunya tidak selengkap YouTube.');
      else if (!auLast.list.length) note('Tidak ada hasil. Coba kata lain, atau cari di tab YouTube.');
      else auLast.list.forEach((x) => {
        const b = ib('plus', 'Tambah ' + x.n, () => addKind('u', x.i, b, x.n, x.d), 'sm add'); b.disabled = blocked;
        addBox.appendChild(h('div', { class: 'vx-song-row' }, h('span', { class: 'vx-qt' }, h('b', null, x.n), h('small', null, (x.d ? mmss(x.d) + ' \u00b7 ' : '') + x.c)), b));
      });
    }
    const linkIn = h('input', { type: 'url', class: 'vx-in', placeholder: 'https://… (YouTube, audio, radio)', 'aria-label': 'Link lagu', autocomplete: 'off' });
    const linkForm = h('form', { class: 'vx-form', onsubmit: async (e) => { e.preventDefault(); const v = linkIn.value.trim(); if (!v) return; const r = await DJ().add('u', v); if (!r.ok) notify(DJ().errText(r.err), 'bad'); else { linkIn.value = ''; notify(r.started ? 'Memutar: ' + r.n : 'Masuk antrean: ' + r.n, 'good'); } } }, linkIn, h('button', { type: 'submit', class: 'vx-btn amber' }, 'Tambah'));

    els.sheet.appendChild(sheetHead('Musik', chip));
    els.sheet.appendChild(h('div', { class: 'vx-sbody' }, unlockBtn, npBox, vidBtn, ctlRow, note, vols,
      h('h4', null, 'Antrean'), qBox, h('h4', null, 'Tambah lagu'), tabs, addBox));

    function progress() {
      const p = DJ().progress();
      if (!p) { bar.style.width = '0%'; setText(tPos, ''); setText(tDur, ''); return; }
      if (p.live) { bar.style.width = '100%'; setText(tPos, p.paused ? 'Dijeda' : 'Siaran langsung'); setText(tDur, 'LIVE'); return; }
      bar.style.width = p.dur ? Math.min(100, (p.pos / p.dur) * 100) + '%' : '0%';
      setText(tPos, mmss(p.pos)); setText(tDur, p.dur ? mmss(p.dur) : '');
    }
    function update() {
      const s = DJ().state(), c = s.current;
      chip._update();
      unlockBtn.hidden = !(DJ().needUnlock() || V().needUnlock());
      setText(npName, c ? c.name : 'Belum ada lagu');
      const ERRT = { putar: 'Gagal diputar. Cek link-nya.', yt: 'Video ini tidak bisa diputar di sini.', api: 'Pemutar YouTube gagal dimuat. Cek koneksi.', link: 'Link tidak bisa dipakai.' };
      setText(npBy, !c ? 'Cari lagu di bawah, atau ketik !play <judul> di chat.' : c.err ? ERRT[c.err] || 'Lagu tidak dikenal.' : c.hidden ? 'Video disembunyikan, suara di HP ini berhenti.' : c.loading ? 'Memuat…' : c.by ? 'Diminta ' + c.by : '');
      vidBtn.hidden = !(c && c.yt);
      duckBtn.setAttribute('aria-pressed', String(DJ().ducking()));
      headBtn.setAttribute('aria-pressed', String(V().mediaMode()));
      if (c && c.yt) setText(vidBtn, c.hidden ? 'Tampilkan video' : 'Sembunyikan video');
      npBox.classList.toggle('playing', !!(c && !c.paused && !c.err));
      setIcon(bPlay.firstChild, c && !c.paused ? 'pause' : 'play'); bPlay.setAttribute('aria-label', c && !c.paused ? 'Jeda' : 'Putar'); bPlay.title = bPlay.getAttribute('aria-label');
      const L = ['Mati', 'Satu', 'Semua'];
      setText(playT, c && !c.paused ? 'Jeda' : 'Putar');
      setText(loopT, ['Ulang', 'Ulang 1', 'Ulang semua'][s.loop]); bLoop.classList.toggle('on', s.loop > 0); bLoop.setAttribute('aria-label', 'Ulang lagu: ' + L[s.loop]);
      ctlRow.hidden = !s.isHost || (!c && !s.queue.length);
      setText(note, s.isHost ? '' : s.requestOn ? 'Kamu boleh minta lagu (' + s.mine + '/' + s.mineMax + ' di antrean). Kontrol putar milik host.' : 'Request sedang ditutup host.');
      note.hidden = s.isHost;
      /* antrean */
      const sig = s.isHost + '|' + (c ? c.qid : '') + '|' + s.queue.map((q) => q.qid + q.u).join(',');
      if (sig !== qSig) {
        qSig = sig; qBox.textContent = '';
        if (!s.queue.length) qBox.appendChild(h('p', { class: 'vx-note' }, 'Antrean kosong.'));
        const me = NET() && NET().uid;
        s.queue.forEach((q, i) => {
          const playing = c && c.qid === q.qid;
          const row = h('div', { class: 'vx-qi' + (playing ? ' cur' : '') }, h('span', { class: 'vx-qn' }, String(i + 1)), h('span', { class: 'vx-qt' }, h('b', null, q.n), h('small', null, (q.by ? 'req ' + q.by : '') + (playing ? (q.by ? ', ' : '') + 'sedang diputar' : ''))));
          if (s.isHost && !playing) row.appendChild(ib('play', 'Putar ' + q.n + ' sekarang', () => ctl(() => DJ().playNow(q.qid)), 'sm'));
          if (s.isHost || q.u === me) row.appendChild(ib('x', 'Hapus ' + q.n + ' dari antrean', () => ctl(() => DJ().remove(q.qid)), 'sm'));
          qBox.appendChild(row);
        });
      }
      /* pustaka */
      const blocked = !s.isHost && (!s.requestOn || s.mine >= s.mineMax);
      const lsig = lib + '|' + blocked + '|' + (PA.YT && PA.YT.hasKey());
      tabBtns.forEach(([k, b]) => { b.classList.toggle('on', k === lib); b.setAttribute('aria-pressed', String(k === lib)); });
      if (lsig !== libSig) {
        libSig = lsig; addBox.textContent = '';
        if (lib === 'y') { ytPanel(blocked); }
        else if (lib === 'a') { audioPanel(blocked); }
        else if (lib === 'u') { addBox.appendChild(linkForm); linkIn.disabled = blocked; addBox.appendChild(h('p', { class: 'vx-note' }, 'Link video YouTube, atau link https langsung ke file audio atau radio. Spotify tidak bisa.')); }
        else (lib === 'b' ? DJ().tracks : DJ().radios).forEach((t) => {
          const b = ib('plus', 'Tambah ' + t.n, () => addKind(lib, t.id, b), 'sm add'); b.disabled = blocked;
          addBox.appendChild(h('div', { class: 'vx-song-row' }, h('span', { class: 'vx-qt' }, h('b', null, t.n), h('small', null, t.mood || 'Radio online')), b));
        });
      }
      progress();
    }
    return { update, progress, shown: () => { update(); if (PA.YT) PA.YT.key().then(() => { if (sheet === 'music') update(); }); } };
  }

  /* --- buat room --- */
  function createSheet() {
    let open = true, cap = 8;
    const opt = (val, title, desc) => h('button', { type: 'button', class: 'vx-opt', onclick: () => { open = val; paint(); } }, h('b', null, title), h('small', null, desc));
    const oOpen = opt(true, 'Request bebas', 'Semua anggota bisa minta lagu'), oHost = opt(false, 'Host saja', 'Hanya kamu yang memutar lagu');
    const caps = [4, 6, 8].map((n) => h('button', { type: 'button', class: 'vx-cap', onclick: () => { cap = n; paint(); } }, String(n) + ' orang'));
    const input = h('input', { type: 'text', class: 'vx-in', maxlength: '40', placeholder: 'Nama room (maks. 40 huruf)', 'aria-label': 'Nama room', autocomplete: 'off', enterkeyhint: 'done' });
    const make = h('button', { type: 'submit', class: 'vx-btn amber' }, 'Buat');
    const sync = () => { make.disabled = !V().cleanRoomName(input.value); };
    function paint() {
      [[oOpen, open], [oHost, !open]].forEach(([b, on]) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      caps.forEach((b, i) => { const on = [4, 6, 8][i] === cap; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    }
    input.addEventListener('input', sync);
    const form = h('form', { class: 'vx-create', onsubmit: async (e) => {
      e.preventDefault();
      if (make.disabled) return;
      make.disabled = true; setText(make, 'Membuat…');
      const r = await V().create(input.value, cap, { requestOn: open });
      if (!r.ok) { setText(make, 'Buat'); sync(); notify(ERR[r.err] || ERR.jaringan, 'bad'); return; }
      closeSheet(); notify('Room dibuat', 'good'); joinRoom(r.id);
    } },
      h('p', { class: 'vx-note' }, 'Pilih siapa yang bisa minta lagu, lalu beri nama room.'),
      h('div', { class: 'vx-opts', role: 'group', 'aria-label': 'Request lagu' }, oOpen, oHost),
      h('div', { class: 'vx-caps', role: 'group', 'aria-label': 'Isi maksimal' }, h('span', null, 'Isi maksimal'), ...caps),
      input,
      h('div', { class: 'vx-row' }, h('button', { type: 'button', class: 'vx-btn', onclick: () => closeSheet() }, 'Batal'), make));
    els.sheet.appendChild(sheetHead('Buat Voice Room'));
    els.sheet.appendChild(form);
    paint(); sync();
    return { shown: () => setTimeout(() => { if (sheet === 'create') input.focus(); }, 60) };
  }
  function openCreate() {
    if (!online()) { notify('Voice butuh koneksi online.', 'bad'); return; }
    if (V().ownCount() >= V().maxOwn) { notify(ERR.batas, 'bad'); setTab('mine'); return; }
    openSheet('create');
  }

  /* --- anggota --- */
  function memberSheet(uid) {
    const rid = V().room(), m = rid && V().members(rid).find((x) => x.uid === uid);
    if (!m) return null;
    const cv = newFace(); face(cv, { ch: m.ch, cs: m.cs });
    const state = h('p', { class: 'vx-note' });
    const vol = slider('Volume suaranya', V().getVol(uid), (v) => V().setVol(uid, v));
    els.sheet.appendChild(sheetHead(m.n));
    els.sheet.appendChild(h('div', { class: 'vx-mem' },
      h('span', { class: 'vx-av big' }, cv),
      h('div', null, h('b', null, 'Lv ' + (m.lv || 1)), V().hostUid(rid) === uid ? h('span', { class: 'vx-tag' }, 'Host') : null, state)));
    els.sheet.appendChild(vol);
    els.sheet.appendChild(h('div', { class: 'vx-row' },
      h('button', { type: 'button', class: 'vx-btn', onclick: () => { PA.Cosm && PA.Cosm.openProfile(uid); } }, 'Lihat profil'),
      h('button', { type: 'button', class: 'vx-btn amber', onclick: () => { V().reconnect(uid); notify('Menyambung ulang…', ''); } }, 'Sambung ulang')));
    const update = () => {
      if (!V().members(V().room() || '').some((x) => x.uid === uid)) { closeSheet(); return; }
      const p = V().peers().find((x) => x.uid === uid);
      setText(state, !p ? 'Menyambung…' : p.state === 'terhubung' ? 'Suara tersambung langsung' : p.relay ? 'Suara lewat jalur cadangan' : stateText[p.state] || '');
    };
    return { update, shown: update };
  }

  /* ---------------- pil kecil saat diminimalkan ---------------- */
  function buildMini() {
    els.miniName = h('b', null, ''); els.miniN = h('small', null, ''); els.miniBadge = h('em', { hidden: true });
    els.miniMic = ib('mic', 'Matikan mik', () => { if (V().listenOnly()) notify('Mik tidak aktif.', 'bad'); else V().toggleMute(); });
    const open = h('button', { type: 'button', class: 'vx-mm', onclick: () => UI.open(), 'aria-label': 'Buka voice room' }, icon('speaker'), h('span', null, els.miniName, els.miniN), els.miniBadge);
    els.miniVid = ib('video', 'Tampilkan video', () => { if (PA.YT) PA.YT.setHidden(false); });
    els.mini = h('div', { id: 'vx-mini', hidden: true }, open, els.miniVid, els.miniMic, ib('hang', 'Keluar dari voice room', () => V().leave(), 'red'));
    document.body.appendChild(els.mini);
  }
  function renderMini() {
    const rid = V() && V().room();
    const b = $('btn-voice'); if (b) b.classList.toggle('vx-in-room', !!rid);
    if (!rid) { if (els.mini) els.mini.hidden = true; return; }
    if (!els.mini) buildMini();
    els.mini.hidden = opened || !!$('splash');
    if (els.mini.hidden) return;
    const r = V().roomInfo(), n = V().members(rid).length;
    setText(els.miniName, r ? r.n : 'Voice');
    const np = DJ().state().current;
    els.miniVid.hidden = !(np && np.hidden);
    setText(els.miniN, n + ' orang' + (np && !np.paused ? ', ' + np.name : ''));
    const muted = V().listenOnly() || V().muted() || V().deaf();
    setIcon(els.miniMic.firstChild, muted ? 'micoff' : 'mic'); els.miniMic.classList.toggle('off', muted);
    els.miniMic.setAttribute('aria-label', muted ? 'Nyalakan mik' : 'Matikan mik');
    paintBadge();
  }

  /* ---------------- keyboard HP ---------------- */
  function fit() {
    const vv = window.visualViewport;
    if (!vv || !root) return;
    const kb = opened && window.innerHeight - vv.height > 90;
    root.style.height = kb ? vv.height + 'px' : ''; root.style.top = kb ? vv.offsetTop + 'px' : '';
    root.classList.toggle('kb', kb);
    UI.layout();
  }

  /* ---------------- kait ---------------- */
  let lastRoom = '';
  function onState() {
    const rid = V().room();
    if (rid !== lastRoom) {
      lastRoom = rid; tiles.forEach((t) => t.el.remove()); tiles.clear();
      if (sheet === 'chat' || sheet === 'music' || sheet === 'member') closeSheet();
      lastSeen = rid && NET() ? NET().now() : 0; unread = 0; paintBadge();
      if (opened) setView(rid ? 'room' : 'list');
    }
    if (opened) { if (view === 'room') { renderRoom(); renderDock(); } else renderList(); }
    if (sheetApi && sheetApi.update) sheetApi.update();
    renderMini();
  }
  function init() {
    const v = V(), d = DJ();
    if (!v || !d) return;
    v.on('state', onState);
    v.on('rooms', () => { renderList(); });
    v.on('peers', () => { renderRoom(); if (sheetApi && sheet === 'member') sheetApi.update(); renderMini(); });
    v.on('speaking', renderSpeaking);
    d.on('state', () => { if (opened && view === 'room') { renderRoom(); } if (sheetApi && sheetApi.update) sheetApi.update(); renderMini(); UI.layout(); });
    d.on('chat', () => { if (sheet === 'chat' && sheetApi) sheetApi.render(); else updateUnread(); });
    d.on('progress', () => { if (sheetApi && sheetApi.progress) sheetApi.progress(); });
    if (NET()) NET().on('status', () => { if (opened) { if (view === 'list') renderList(); else renderBanner(); } });
    window.addEventListener('resize', () => setTimeout(UI.layout, 60));
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
    document.addEventListener('keydown', (e) => { if (opened && e.key === 'Escape' && $('dlg').hidden && !document.getElementById('prof')) { e.preventDefault(); e.stopPropagation(); UI.back(); } }, true);
    const b = $('btn-voice');
    if (b) { b.firstChild.src = PA.iconURL('headset'); b.addEventListener('click', () => { PA.Audio && PA.Audio.init(); UI.open(); }); }
    if (PA.UI.registerTab && !PA.UI.TABS.find((t) => t.id === 'suara')) PA.UI.registerTab({ id: 'suara', n: 'Voice', i: 'headset', fn: () => setTimeout(() => { U().close(); UI.open(); }, 0) }, 'stat');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
