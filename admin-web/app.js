/* RaDelWish MANIA · Admin Panel (statis, siap Vercel). Login Google (Firebase Auth) + Firebase Realtime Database lewat REST. */
(function () {
  'use strict';
  const CFG = window.PA_FIREBASE_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const SV = { '.sv': 'timestamp' };
  let user = null, tokenCache = { t: '', exp: 0 }, CAT = { fish: [], rods: [], baits: [], locs: [], muts: [] };

  /* ---------- util ---------- */
  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else if (k === 'value') el.value = v; else el.setAttribute(k, v === true ? '' : v);
    }
    for (let i = 2; i < arguments.length; i++) { const c = arguments[i]; if (c == null || c === false) continue; el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); }
    return el;
  }
  const fmt = (n) => (n == null ? '–' : Number(n).toLocaleString('id-ID'));
  const ago = (t) => { if (!t) return '–'; const d = (Date.now() - t) / 1000; if (d < 90) return 'baru saja'; if (d < 5400) return Math.round(d / 60) + ' mnt lalu'; if (d < 129600) return Math.round(d / 3600) + ' jam lalu'; return Math.round(d / 86400) + ' hari lalu'; };
  const when = (t) => (t ? new Date(t).toLocaleString('id-ID') : '–');
  let toastT = 0;
  function toast(m, bad) { const t = $('toast'); t.textContent = m; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3200); }

  /* ---------- Firebase ---------- */
  async function token() {
    if (!user) throw new Error('Belum masuk');
    if (tokenCache.t && tokenCache.exp > Date.now() + 60000) return tokenCache.t;
    const t = await user.getIdToken(true); tokenCache = { t, exp: Date.now() + 3300000 }; return t;
  }
  async function db(method, path, body, q) {
    const p = new URLSearchParams(Object.assign({}, q || {}, { auth: await token() }));
    const r = await fetch(CFG.databaseURL + '/' + path + '.json?' + p.toString(), { method, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!r.ok) { let m = ''; try { m = (await r.text()).slice(0, 160); } catch (e) { /* kosong */ } const e = new Error(r.status === 401 || r.status === 403 ? 'Ditolak server (bukan admin atau rules belum dipasang)' : 'HTTP ' + r.status + ' ' + m); e.status = r.status; throw e; }
    return r.json();
  }
  const get = (p, q) => db('GET', p, undefined, q);
  const put = (p, v) => db('PUT', p, v);
  const patch = (p, v) => db('PATCH', p, v);
  const post = (p, v) => db('POST', p, v);
  const del = (p) => db('DELETE', p);
  const lastN = (p, n, key) => get(p, { orderBy: JSON.stringify(key || 't'), limitToLast: n });
  const logA = (a, tg) => post('alog', { by: String(user.email || user.uid).slice(0, 60), a: String(a).slice(0, 160), tg: tg ? String(tg).slice(0, 60) : null, t: SV }).catch(() => {});
  async function run(fn, okMsg) { try { const r = await fn(); if (okMsg) toast(okMsg); return r; } catch (e) { toast(e.message || String(e), true); return undefined; } }

  /* ---------- login ---------- */
  function boot() {
    if (!window.firebase || !CFG.apiKey) { $('login').hidden = false; $('login-msg').textContent = 'Firebase belum termuat atau config.js kosong.'; return; }
    firebase.initializeApp(CFG);
    firebase.auth().onAuthStateChanged(async (u) => {
      user = u; tokenCache = { t: '', exp: 0 };
      if (!u) { show('login'); return; }
      try {
        const isAdmin = await get('admins/' + u.uid).catch(() => null);
        if (isAdmin === true) { $('me-mail').textContent = u.email || u.uid; show('app'); loadCatalog(); go(curPage || 'dash'); }
        else { $('na-mail').textContent = u.email || '(tanpa email)'; $('na-uid').textContent = u.uid; show('noadmin'); }
      } catch (e) { $('na-mail').textContent = u.email || ''; $('na-uid').textContent = u.uid; show('noadmin'); }
    });
    $('btn-login').onclick = async () => {
      $('login-msg').textContent = '';
      try { await firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()); }
      catch (e) { $('login-msg').textContent = /unauthorized-domain/.test(e.code || '') ? 'Domain ini belum diizinkan. Firebase Console → Authentication → Settings → Authorized domains → tambahkan domain Vercel-mu.' : (e.code === 'auth/popup-closed-by-user' ? '' : (e.message || 'Login gagal')); }
    };
    const out = () => firebase.auth().signOut();
    $('btn-out').onclick = out; $('na-out').onclick = out; $('na-retry').onclick = () => location.reload();
    $('na-copy').onclick = () => { try { navigator.clipboard.writeText($('na-uid').textContent); toast('UID disalin'); } catch (e) { toast('Salin manual', true); } };
  }
  function show(w) { ['login', 'noadmin', 'app'].forEach((k) => ($(k).hidden = k !== w)); }
  async function loadCatalog() { try { const r = await fetch('catalog.json', { cache: 'no-cache' }); if (r.ok) CAT = Object.assign(CAT, await r.json()); } catch (e) { /* katalog opsional */ } }

  /* ---------- navigasi ---------- */
  const TITLES = { dash: 'Dashboard', players: 'Pemain', config: 'Pengaturan Game', voice: 'Voice & Musik', event: 'Event', ann: 'Pengumuman', mod: 'Moderasi', admins: 'Admin', log: 'Log aktivitas' };
  let curPage = '';
  const PAGES = {};
  function go(p) {
    curPage = p; $('title').textContent = TITLES[p];
    document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.p === p));
    document.querySelectorAll('.page').forEach((s) => (s.hidden = s.id !== 'p-' + p));
    const el = $('p-' + p); el.textContent = ''; PAGES[p](el);
  }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#nav button'); if (b) go(b.dataset.p); });
  const dlgOpen = (nodes) => { const f = $('dlg-body'); f.textContent = ''; nodes.forEach((n) => f.appendChild(n)); const d = $('dlg'); if (!d.open) d.showModal(); };
  const dlgClose = () => { const d = $('dlg'); if (d.open) d.close(); };
  const setNet = (ok) => { const n = $('net'); n.textContent = ok ? '● terhubung' : '● gagal'; n.className = 'pill' + (ok ? ' on' : ''); };

  /* ---------- form bantu ---------- */
  function field(label, input) { return h('div', null, h('label', { text: label }), input); }
  function numIn(v, step, id) { return h('input', { type: 'number', step: step || 'any', value: v == null ? '' : v, id }); }
  function sw(label, on, id) { const i = h('input', { type: 'checkbox', id }); i.checked = !!on; return h('label', { class: 'sw' }, i, label); }
  function dl(id, arr) { return h('datalist', { id }, ...arr.map((x) => h('option', { value: x.id, label: x.n }))); }

  /* ================= DASHBOARD ================= */
  PAGES.dash = async function (el) {
    el.appendChild(h('p', { class: 'muted', text: 'Memuat…' }));
    try {
      const [users, pres, bans, mutes, cfg, logs, newest] = await Promise.all([
        get('users', { shallow: 'true' }), get('presence'), get('bans', { shallow: 'true' }), get('mutes', { shallow: 'true' }),
        get('config/game'), lastN('alog', 8), lastN('users', 8)]);
      setNet(true); el.textContent = '';
      const now = Date.now(); const on = Object.values(pres || {}).filter((p) => p && p.t && now - p.t < 90000);
      const c = cfg || {}; const ev = c.ev && c.ev.until > now ? c.ev : null;
      el.appendChild(h('div', { class: 'grid' },
        h('div', { class: 'card' }, h('div', { class: 'stat' }, fmt(Object.keys(users || {}).length), h('small', { text: 'Total akun terdaftar (punya ID)' }))),
        h('div', { class: 'card' }, h('div', { class: 'stat' }, fmt(on.length), h('small', { text: 'Pemain online sekarang' }))),
        h('div', { class: 'card' }, h('div', { class: 'stat' }, fmt(Object.keys(bans || {}).length), h('small', { text: 'Akun dibatasi (ban)' }))),
        h('div', { class: 'card' }, h('div', { class: 'stat' }, fmt(Object.keys(mutes || {}).length), h('small', { text: 'Akun dibisukan' })))));
      el.appendChild(h('div', { class: 'grid', style: 'margin-top:.8rem' },
        h('div', { class: 'card' }, h('h3', { text: 'Status game' }),
          h('div', { class: 'kv' }, h('span', { text: 'Pemeliharaan' }), h('span', null, c.maint && c.maint.on ? h('b', { class: 'tag bad', text: 'AKTIF' }) : h('span', { class: 'tag ok', text: 'mati' })),
            h('span', { text: 'Event' }), h('span', { text: ev ? ev.name + ' · sampai ' + when(ev.until) : 'tidak ada' }),
            h('span', { text: 'Obrolan' }), h('span', { text: c.chat === false ? 'ditutup' : 'terbuka' }),
            h('span', { text: 'Voice room' }), h('span', { text: c.voice === false ? 'ditutup' : 'terbuka' }),
            h('span', { text: 'Pengganda' }), h('span', { text: ['luck', 'speed', 'xp', 'coin', 'mut', 'adm', 'great'].map((k) => k + ' ×' + (c[k] == null ? 1 : c[k])).join(' · ') }))),
        h('div', { class: 'card' }, h('h3', { text: 'Akun terbaru aktif' }),
          ...Object.values(newest || {}).sort((a, b) => b.t - a.t).map((u) => h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', null, h('b', { text: u.n || '?' }), ' ', h('span', { class: 'muted mono', text: u.pid })), h('span', { class: 'muted', text: 'Lv ' + u.lv + ' · ' + ago(u.t) })))),
        h('div', { class: 'card' }, h('h3', { text: 'Aktivitas admin terakhir' }),
          ...Object.values(logs || {}).sort((a, b) => b.t - a.t).map((l) => h('div', { class: 'muted' }, ago(l.t) + ' · ' + String(l.by || '').split('@')[0] + ': ' + l.a)))));
    } catch (e) { setNet(false); el.textContent = ''; el.appendChild(h('p', { class: 'msg', text: e.message })); }
  };

  /* ================= PEMAIN ================= */
  let PL = [];
  PAGES.players = async function (el) {
    const q = h('input', { id: 'pl-q', placeholder: 'Cari ID akun (RD-XXXX-XXXX), UID, atau nama…', autocomplete: 'off' });
    const box = h('div', { class: 'tblw' });
    el.appendChild(h('div', { class: 'row' }, h('div', { style: 'flex:1;min-width:14rem' }, q), h('button', { class: 'btn', id: 'pl-reload', onclick: load }, 'Muat ulang')));
    el.appendChild(h('div', { class: 'card', style: 'margin-top:.8rem' }, box));
    let bans = {};
    async function load() {
      box.textContent = 'Memuat…';
      try {
        const [u, b, m, pres] = await Promise.all([lastN('users', 300), get('bans', { shallow: 'true' }), get('mutes', { shallow: 'true' }), get('presence')]);
        bans = Object.assign({}, b); PL = Object.entries(u || {}).map(([uid, v]) => Object.assign({ uid }, v)).sort((a, b2) => b2.t - a.t);
        PL.forEach((p) => { p._ban = !!(b && b[p.uid]); p._mute = !!(m && m[p.uid]); p._on = !!(pres && pres[p.uid] && Date.now() - pres[p.uid].t < 90000); });
        setNet(true); draw();
      } catch (e) { setNet(false); box.textContent = ''; box.appendChild(h('p', { class: 'msg', text: e.message })); }
    }
    function draw() {
      const s = q.value.trim(), sl = s.toLowerCase();
      const rows = PL.filter((p) => !s || (p.pid || '').toLowerCase().includes(sl) || (p.uid || '').toLowerCase() === sl || (p.n || '').toLowerCase().includes(sl));
      box.textContent = '';
      const t = h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ...['ID Akun', 'Nama', 'Lv', 'Koin', 'Platform', 'Status', 'Terakhir'].map((x) => h('th', { text: x })))));
      const tb = h('tbody');
      rows.slice(0, 200).forEach((p) => tb.appendChild(h('tr', { class: 'click', onclick: () => openPlayer(p.uid) },
        h('td', { class: 'mono', text: p.pid }), h('td', { text: p.n }), h('td', { text: p.lv }), h('td', { text: fmt(p.co) }), h('td', { text: (p.pl || '') + (p.g ? ' · Google' : ' · tamu') }),
        h('td', null, p._on ? h('span', { class: 'tag ok', text: 'online' }) : '', ' ', p._ban ? h('span', { class: 'tag bad', text: 'ban' }) : '', ' ', p._mute ? h('span', { class: 'tag warn', text: 'bisu' }) : ''),
        h('td', { class: 'muted', text: ago(p.t) }))));
      t.appendChild(tb); box.appendChild(t);
      if (!rows.length) box.appendChild(h('p', { class: 'muted', text: s ? 'Tidak ada di daftar 300 akun terakhir aktif. Mencari ID persis…' : 'Belum ada akun.' }));
      if (!rows.length && /^RD-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(s)) exact(s.toUpperCase());
    }
    async function exact(pid) { const uid = await get('pidx/' + pid).catch(() => null); if (uid) openPlayer(uid); else toast('ID tidak ditemukan', true); }
    q.addEventListener('input', draw);
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && /^RD-/i.test(q.value.trim())) exact(q.value.trim().toUpperCase()); });
    await load();
  };

  async function openPlayer(uid) {
    dlgOpen([h('p', { class: 'muted', text: 'Memuat…' })]);
    let u, lb, ban, mute, save;
    try { const sf = (x) => x.catch(() => null); [u, lb, ban, mute, save] = await Promise.all([get('users/' + uid), sf(get('lb/' + uid)), sf(get('bans/' + uid)), sf(get('mutes/' + uid)), sf(get('saves/' + uid + '/i'))]); } catch (e) { dlgOpen([h('p', { class: 'msg', text: e.message }), h('button', { class: 'btn', onclick: dlgClose }, 'Tutup')]); return; }
    u = u || {}; lb = lb || {};
    const send = async (k, a, label) => { await run(async () => { await post('cmd/' + uid, { k, a, t: SV, by: String(user.email || '').slice(0, 40) }); await logA(label, u.pid || uid); }, 'Perintah terkirim (diterima saat pemain online)'); };
    const nIn = (ph) => h('input', { type: 'number', placeholder: ph });
    const coinIn = nIn('jumlah koin (− untuk ambil)'), spIn = nIn('poin skill'), xpIn = nIn('XP');
    const msgIn = h('textarea', { placeholder: 'Pesan yang muncul di layar pemain' });
    const fishIn = h('input', { placeholder: 'id ikan', list: 'cat-fish' }), mutIn = h('input', { placeholder: 'mutasi (opsional)', list: 'cat-mut' }), kgIn = nIn('berat kg (opsional)');
    const itemIn = h('input', { placeholder: 'id joran / lokasi / umpan', list: 'cat-all' });
    const banR = h('input', { placeholder: 'alasan' }), banD = h('select', null, ...[['1 jam', 3600e3], ['1 hari', 864e5], ['7 hari', 6048e5], ['30 hari', 2592e6], ['Permanen', 0]].map(([l, v]) => h('option', { value: v, text: l })));
    const muteD = h('select', null, ...[['10 menit', 6e5], ['1 jam', 3600e3], ['1 hari', 864e5], ['7 hari', 6048e5], ['Permanen', 0]].map(([l, v]) => h('option', { value: v, text: l })));
    const sec = (t, ...c) => h('div', { class: 'card' }, h('b', { text: t }), ...c.map((x) => h('div', { style: 'margin-top:.4rem' }, x)));
    const kind = (id) => (CAT.rods.some((r) => r.id === id) ? 'rod' : CAT.locs.some((r) => r.id === id) ? 'loc' : CAT.baits.some((r) => r.id === id) ? 'bait' : '');
    dlgOpen([
      h('h3', { text: (u.n || lb.n || 'Pemain') + (ban ? ' · DIBATASI' : '') }),
      h('div', { class: 'kv' }, h('span', { text: 'ID Akun' }), h('span', { class: 'mono', text: u.pid || '(belum ada)' }), h('span', { text: 'UID' }), h('span', { class: 'mono', style: 'word-break:break-all', text: uid }),
        h('span', { text: 'Level / Koin' }), h('span', { text: (u.lv || lb.lv || '?') + ' / ' + fmt(u.co) }), h('span', { text: 'Platform' }), h('span', { text: (u.pl || '?') + (u.g ? ' · akun Google' : ' · tamu') + ' · build ' + (u.b || '?') }),
        h('span', { text: 'Dibuat' }), h('span', { text: when(u.c) }), h('span', { text: 'Terakhir' }), h('span', { text: when(u.t) + ' (' + ago(u.t) + ')' }),
        h('span', { text: 'Cloud save' }), h('span', { text: save ? (save.lv != null ? 'Lv ' + save.lv + ' · ' : '') + (save.co != null ? fmt(save.co) + ' koin · ' : '') + (save.f != null ? save.f + ' ikan' : 'ada') : 'tidak ada' }),
        h('span', { text: 'Ban' }), h('span', { text: ban ? 'Ya' + (ban.r ? ' – ' + ban.r : '') + (ban.until ? ' sampai ' + when(ban.until) : ' (permanen)') : 'tidak' }), h('span', { text: 'Bisu' }), h('span', { text: mute ? 'Ya' + (mute.until ? ' sampai ' + when(mute.until) : ' (permanen)') : 'tidak' })),
      dl('cat-fish', CAT.fish), dl('cat-mut', CAT.muts), dl('cat-all', [].concat(CAT.rods, CAT.locs, CAT.baits)),
      h('div', { class: 'acts' },
        sec('Koin', coinIn, h('button', { class: 'btn sm pri', type: 'button', onclick: () => coinIn.value && send('coin', +coinIn.value, 'koin ' + coinIn.value) }, 'Kirim')),
        sec('Poin skill', spIn, h('button', { class: 'btn sm pri', type: 'button', onclick: () => spIn.value && send('sp', +spIn.value, 'skill ' + spIn.value) }, 'Kirim')),
        sec('XP', xpIn, h('button', { class: 'btn sm pri', type: 'button', onclick: () => xpIn.value && send('xp', +xpIn.value, 'xp ' + xpIn.value) }, 'Kirim')),
        sec('Pesan ke pemain', msgIn, h('button', { class: 'btn sm pri', type: 'button', onclick: () => msgIn.value.trim() && send('msg', msgIn.value.trim().slice(0, 300), 'pesan') }, 'Kirim')),
        sec('Beri ikan / paksa ikan', fishIn, mutIn, kgIn, h('div', { class: 'row' },
          h('button', { class: 'btn sm pri', type: 'button', onclick: () => fishIn.value && send('fish', { id: fishIn.value.trim(), mut: mutIn.value.trim() || null, kg: +kgIn.value || 0 }, 'ikan ' + fishIn.value) }, 'Beri ke tas'),
          h('button', { class: 'btn sm', type: 'button', onclick: () => fishIn.value && send('force', { id: fishIn.value.trim(), mut: mutIn.value.trim() || null }, 'paksa ikan ' + fishIn.value) }, 'Paksa lemparan'))),
        sec('Buka joran / lokasi / umpan', itemIn, h('button', { class: 'btn sm pri', type: 'button', onclick: () => { const id = itemIn.value.trim(); const k = kind(id); if (!k) return toast('ID tidak dikenal di katalog', true); send(k, k === 'bait' ? { id, n: 50 } : id, 'beri ' + k + ' ' + id); } }, 'Beri')),
        sec('Bisukan chat', muteD, h('div', { class: 'row' },
          h('button', { class: 'btn sm', type: 'button', onclick: async () => { const d = +muteD.value; await run(async () => { await put('mutes/' + uid, { until: d ? Date.now() + d : 0, t: SV }); await logA('bisukan', u.pid || uid); }, 'Dibisukan'); openPlayer(uid); } }, 'Bisukan'),
          h('button', { class: 'btn sm ok', type: 'button', onclick: async () => { await run(async () => { await del('mutes/' + uid); await logA('buka bisu', u.pid || uid); }, 'Bisu dicabut'); openPlayer(uid); } }, 'Cabut'))),
        sec('Ban akun', banR, banD, h('div', { class: 'row' },
          h('button', { class: 'btn sm bad', type: 'button', onclick: async () => { const d = +banD.value; await run(async () => { await put('bans/' + uid, { r: banR.value.slice(0, 160), until: d ? Date.now() + d : 0, t: SV }); await logA('ban: ' + banR.value, u.pid || uid); }, 'Akun dibatasi'); openPlayer(uid); } }, 'Ban'),
          h('button', { class: 'btn sm ok', type: 'button', onclick: async () => { await run(async () => { await del('bans/' + uid); await logA('unban', u.pid || uid); }, 'Ban dicabut'); openPlayer(uid); } }, 'Cabut'))),
        sec('Lainnya', h('button', { class: 'btn sm', type: 'button', onclick: () => send('kick', 1, 'kick') }, 'Muat ulang paksa game pemain'),
          h('button', { class: 'btn sm', type: 'button', onclick: async () => { const n = prompt('Nama baru (maks 16)', u.n || ''); if (n) { await send('name', n.slice(0, 16), 'ganti nama ' + n); } } }, 'Ganti nama'))),
      h('div', { class: 'row', style: 'margin-top:.8rem;justify-content:flex-end' }, h('button', { class: 'btn', type: 'button', onclick: dlgClose }, 'Tutup'))]);
  }

  /* ================= PENGATURAN ================= */
  const MULTS = [['luck', 'Luck (peluang ikan langka)'], ['speed', 'Kecepatan gigitan'], ['xp', 'XP'], ['coin', 'Harga jual ikan'], ['mut', 'Peluang mutasi'], ['adm', 'Peluang ikan ADMIN'], ['great', 'Peluang GREATEST']];
  PAGES.config = async function (el) {
    el.appendChild(h('p', { class: 'muted', text: 'Memuat…' }));
    const c = (await run(() => get('config/game'))) || {}; el.textContent = '';
    const ins = {}; MULTS.forEach(([k]) => (ins[k] = numIn(c[k] == null ? 1 : c[k], '0.05', 'cf-' + k)));
    const maint = sw('Mode pemeliharaan (blokir semua pemain)', c.maint && c.maint.on, 'cf-maint'), maintMsg = h('textarea', { id: 'cf-maintmsg', value: (c.maint && c.maint.msg) || '' });
    const chat = sw('Obrolan global terbuka', c.chat !== false, 'cf-chat'), voice = sw('Voice room terbuka', c.voice !== false, 'cf-voice');
    const minB = numIn(c.minBuild || 0, '1', 'cf-minbuild');
    const wxSel = h('select', { id: 'cf-weather' }, ...[['', 'Otomatis (acak)'], ['clear', 'Cerah'], ['rain', 'Hujan'], ['snow', 'Musim Salju'], ['heat', 'Musim Panas'], ['sakura', 'Musim Sakura'], ['storm', 'Badai Angin']].map(([v, l]) => h('option', { value: v, text: l }))); wxSel.value = c.weather || '';
    el.appendChild(h('div', { class: 'card' }, h('h3', { text: 'Pengganda global' }), h('p', { class: 'muted', text: '1 = normal. Berlaku untuk semua pemain, diperbarui otomatis ±25 detik. Batas 0,05–1000.' }),
      h('div', { class: 'grid' }, ...MULTS.map(([k, l]) => field(l, ins[k])))));
    el.appendChild(h('div', { class: 'card', style: 'margin-top:.8rem' }, h('h3', { text: 'Kontrol akses' }), h('div', { class: 'row' }, chat, voice, maint), field('Cuaca / musim (paksa untuk semua pemain)', wxSel),
      field('Pesan pemeliharaan', maintMsg), field('Versi minimum (build). Pemain di bawah ini diminta memperbarui. 0 = mati.', minB)));
    el.appendChild(h('div', { class: 'row', style: 'margin-top:.8rem' },
      h('button', { class: 'btn pri', id: 'cf-save', onclick: async () => {
        const o = {}; for (const [k] of MULTS) { const v = parseFloat(ins[k].value); o[k] = isFinite(v) ? Math.max(0.05, Math.min(1000, v)) : 1; }
        o.chat = $('cf-chat').checked; o.voice = $('cf-voice').checked; o.maint = { on: $('cf-maint').checked, msg: $('cf-maintmsg').value.slice(0, 300) }; o.minBuild = Math.max(0, parseInt($('cf-minbuild').value, 10) || 0); o.weather = $('cf-weather').value;
        await run(async () => { await patch('config/game', o); await logA('simpan pengaturan: ' + JSON.stringify(o).slice(0, 120)); }, 'Pengaturan disimpan');
      } }, 'Simpan pengaturan'),
      h('button', { class: 'btn', onclick: () => { MULTS.forEach(([k]) => (ins[k].value = 1)); toast('Pengganda direset di form, tekan Simpan'); } }, 'Reset pengganda ke 1')));
  };

  /* ================= VOICE & MUSIK ================= */
  /* disimpan di config/voice: hanya admin yang bisa menulis, pemain yang sudah masuk bisa membaca */
  const YT_KEY = /^[\w-]{20,100}$/;
  async function testKey(k) {
    const r = await fetch('https://www.googleapis.com/youtube/v3/videos?part=id&chart=mostPopular&maxResults=1&regionCode=ID&key=' + encodeURIComponent(k));
    if (r.ok) return 'Key aktif, YouTube Data API v3 bisa dipakai.';
    let why = ''; try { const j = await r.json(); why = (j.error && j.error.message) || ''; } catch (e) { /* kosong */ }
    throw new Error('Key ditolak: ' + (why || 'HTTP ' + r.status).replace(/<[^>]*>/g, '').slice(0, 160));
  }
  PAGES.voice = async function (el) {
    el.appendChild(h('p', { class: 'muted', text: 'Memuat…' }));
    let c; try { c = (await get('config/voice')) || {}; setNet(true); } catch (e) { el.textContent = ''; el.appendChild(h('p', { class: 'muted', text: e.message || 'Gagal memuat' })); return; }
    el.textContent = '';
    const yt = h('input', { id: 'vo-yt', type: 'text', value: c.yt || '', placeholder: 'AIza…', autocomplete: 'off', spellcheck: 'false' });
    el.appendChild(h('div', { class: 'card' }, h('h3', { text: 'Pencarian lagu YouTube' }),
      h('p', { class: 'muted', text: 'Dipakai perintah !songs dan !play. Buat di Google Cloud Console: aktifkan “YouTube Data API v3”, lalu Credentials → Create credentials → API key, dan batasi key itu hanya untuk YouTube Data API v3. Jatah gratis: 100 pencarian per hari untuk semua pemain.' }),
      field('API key YouTube', yt),
      h('div', { class: 'row', style: 'margin-top:.6rem' }, h('button', { class: 'btn', id: 'vo-test', onclick: async () => {
        const k = yt.value.trim(); if (!YT_KEY.test(k)) return toast('Isi API key dulu', true);
        await run(async () => toast(await testKey(k)));
      } }, 'Tes key'))));
    const mk = h('input', { id: 'vo-mk', type: 'text', value: c.mk || '', placeholder: 'https://nama.metered.live/api/v1/turn/credentials?apiKey=…', autocomplete: 'off', spellcheck: 'false' });
    const ice = h('textarea', { id: 'vo-ice', value: c.ice || '', placeholder: '[{"urls":"turn:server:3478","username":"…","credential":"…"}]', spellcheck: 'false' });
    el.appendChild(h('div', { class: 'card', style: 'margin-top:.8rem' }, h('h3', { text: 'Server TURN (suara lewat data seluler)' }),
      h('p', { class: 'muted', text: 'Tanpa TURN, sebagian HP di data seluler tidak bisa saling dengar. Daftar gratis di metered.ca, lalu tempel URL credentials atau API key-nya. Boleh dikosongkan.' }),
      field('Metered: URL credentials atau API key', mk), field('Atau daftar server ICE (JSON, untuk TURN sendiri)', ice)));
    el.appendChild(h('div', { class: 'row', style: 'margin-top:.8rem' }, h('button', { class: 'btn pri', id: 'vo-save', onclick: async () => {
      const k = yt.value.trim(), m = mk.value.trim(), j = ice.value.trim();
      if (k && !YT_KEY.test(k)) return toast('API key YouTube tidak sesuai bentuknya', true);
      if (m.length > 200) return toast('Isian Metered terlalu panjang (maks 200)', true);
      if (j) { let a; try { a = JSON.parse(j); } catch (e) { return toast('JSON server ICE tidak valid', true); } if (!Array.isArray(a) || !a.length || !a.every((x) => x && x.urls)) return toast('Server ICE harus daftar berisi "urls"', true); if (j.length > 3000) return toast('JSON server ICE terlalu panjang', true); }
      await run(async () => { await patch('config/voice', { yt: k || null, mk: m || null, ice: j || null }); await logA('simpan voice & musik (yt:' + (k ? 'ada' : 'kosong') + ', turn:' + (m || j ? 'ada' : 'kosong') + ')'); }, 'Tersimpan. Berlaku di game dalam ±10 menit, atau setelah game dibuka ulang.');
    } }, 'Simpan')));
  };

  /* ================= EVENT ================= */
  const PRESETS = [['Double XP', { xp: 2 }], ['Hujan Luck', { luck: 2 }], ['Jackpot ADMIN ×5', { adm: 5, luck: 1.5 }], ['Pasar Emas (jual ×2)', { coin: 2 }], ['Gigitan Kilat', { speed: 2 }]];
  PAGES.event = async function (el) {
    const c = (await run(() => get('config/game'))) || {}; const ev = c.ev && c.ev.until > Date.now() ? c.ev : null;
    el.appendChild(h('div', { class: 'card' }, h('h3', { text: 'Event aktif' }), ev
      ? h('div', null, h('p', null, h('b', { text: ev.name }), ' · sampai ', when(ev.until), ' · ', MULTS.filter(([k]) => ev[k] != null).map(([k]) => k + ' ×' + ev[k]).join(', ')),
        h('button', { class: 'btn bad', onclick: async () => { await run(async () => { await del('config/game/ev'); await logA('hentikan event'); }, 'Event dihentikan'); go('event'); } }, 'Hentikan sekarang'))
      : h('p', { class: 'muted', text: 'Tidak ada event berjalan.' })));
    const name = h('input', { id: 'ev-name', placeholder: 'Nama event', value: 'Event Spesial' }), mins = numIn(60, '1', 'ev-min'); const ins = {};
    MULTS.forEach(([k]) => (ins[k] = numIn(1, '0.05', 'ev-' + k)));
    el.appendChild(h('div', { class: 'card', style: 'margin-top:.8rem' }, h('h3', { text: 'Mulai event baru' }),
      h('div', { class: 'row' }, ...PRESETS.map(([l, v]) => h('button', { class: 'btn sm', onclick: () => { name.value = l; MULTS.forEach(([k]) => (ins[k].value = v[k] || 1)); } }, l))),
      h('div', { class: 'grid' }, field('Nama', name), field('Durasi (menit)', mins), ...MULTS.map(([k, l]) => field(l + ' ×', ins[k]))),
      h('div', { class: 'row', style: 'margin-top:.6rem' }, h('button', { class: 'btn pri', onclick: async () => {
        const o = { name: name.value.slice(0, 40) || 'Event', until: Date.now() + Math.max(1, +mins.value || 1) * 60000, t: Date.now() };
        MULTS.forEach(([k]) => { const v = parseFloat(ins[k].value); if (isFinite(v) && v !== 1) o[k] = Math.max(0.05, Math.min(1000, v)); });
        await run(async () => { await put('config/game/ev', o); await logA('mulai event ' + o.name); }, 'Event dimulai'); go('event');
      } }, 'Mulai event'))));
  };

  /* ================= PENGUMUMAN ================= */
  PAGES.ann = async function (el) {
    const c = (await run(() => get('config/game'))) || {}; const a = c.ann;
    const title = h('input', { id: 'an-title', placeholder: 'Judul', value: 'Pengumuman' }), text = h('textarea', { id: 'an-text', placeholder: 'Isi pengumuman (muncul sekali di layar tiap pemain)' }), hrs = numIn(24, '1', 'an-h');
    el.appendChild(h('div', { class: 'card' }, h('h3', { text: 'Pengumuman pop-up' }),
      a ? h('p', { class: 'muted', text: 'Aktif: “' + (a.title || '') + '” – ' + (a.text || '').slice(0, 80) + (a.until ? ' (sampai ' + when(a.until) + ')' : '') }) : h('p', { class: 'muted', text: 'Belum ada.' }),
      field('Judul', title), field('Isi', text), field('Berlaku (jam)', hrs),
      h('div', { class: 'row', style: 'margin-top:.6rem' },
        h('button', { class: 'btn pri', onclick: async () => { if (!text.value.trim()) return toast('Isi pengumuman kosong', true); await run(async () => { await put('config/game/ann', { id: Date.now(), title: title.value.slice(0, 40), text: text.value.slice(0, 400), until: Date.now() + (+hrs.value || 24) * 3600e3 }); await logA('pengumuman: ' + title.value); }, 'Pengumuman terbit'); go('ann'); } }, 'Terbitkan'),
        h('button', { class: 'btn', onclick: async () => { await run(async () => { await del('config/game/ann'); await logA('hapus pengumuman'); }, 'Dihapus'); go('ann'); } }, 'Hapus pengumuman'))));
    const chatT = h('input', { id: 'bc-text', placeholder: 'Pesan siaran ke chat global (maks 120)', maxlength: 120 });
    el.appendChild(h('div', { class: 'card', style: 'margin-top:.8rem' }, h('h3', { text: 'Siaran ke obrolan global' }), chatT,
      h('div', { class: 'row', style: 'margin-top:.6rem' }, h('button', { class: 'btn pri', onclick: async () => { if (!chatT.value.trim()) return; await run(async () => { await post('chat', { u: user.uid, n: 'ADMIN', m: chatT.value.trim().slice(0, 120), t: SV }); await logA('siaran chat: ' + chatT.value.slice(0, 60)); }, 'Terkirim ke chat'); chatT.value = ''; } }, 'Siarkan'))));
  };

  /* ================= MODERASI ================= */
  PAGES.mod = async function (el) {
    const box = h('div', { class: 'chat' }), blist = h('div');
    el.appendChild(h('div', { class: 'card' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('h3', { text: 'Obrolan global (100 terakhir)' }),
      h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => go('mod') }, 'Muat ulang'), h('button', { class: 'btn sm bad', onclick: async () => { if (!confirm('Hapus SEMUA chat?')) return; await run(async () => { const all = (await get('chat', { shallow: 'true' })) || {}; const o = {}; Object.keys(all).forEach((id) => (o[id] = null)); if (Object.keys(o).length) await patch('chat', o); /* aturan hanya mengizinkan hapus per pesan */ await logA('hapus semua chat'); }, 'Chat dibersihkan'); go('mod'); } }, 'Bersihkan semua'))), box));
    el.appendChild(h('div', { class: 'card', style: 'margin-top:.8rem' }, h('h3', { text: 'Akun dibatasi / dibisukan' }), blist));
    const chat = await run(() => lastN('chat', 100)); box.textContent = '';
    Object.entries(chat || {}).sort((a, b) => a[1].t - b[1].t).forEach(([id, m]) => box.appendChild(h('div', { class: 'l' }, h('span', { class: 't', text: new Date(m.t).toLocaleTimeString('id-ID') }), h('b', { text: m.n }), h('span', { class: 'm', text: m.m }),
      h('button', { class: 'btn sm', onclick: async () => { await run(async () => { await del('chat/' + id); await logA('hapus chat', m.n); }, 'Pesan dihapus'); go('mod'); } }, 'Hapus'),
      h('button', { class: 'btn sm', onclick: () => openPlayer(m.u) }, 'Profil'))));
    if (!Object.keys(chat || {}).length) box.appendChild(h('p', { class: 'muted', text: 'Chat kosong.' }));
    const [bans, mutes] = await Promise.all([run(() => get('bans')), run(() => get('mutes'))]);
    const rows = [].concat(Object.entries(bans || {}).map(([u, v]) => ['ban', u, v]), Object.entries(mutes || {}).map(([u, v]) => ['bisu', u, v]));
    blist.textContent = ''; if (!rows.length) blist.appendChild(h('p', { class: 'muted', text: 'Tidak ada.' }));
    rows.forEach(([k, u, v]) => blist.appendChild(h('div', { class: 'row', style: 'padding:.25rem 0' }, h('span', { class: 'tag ' + (k === 'ban' ? 'bad' : 'warn'), text: k }), h('span', { class: 'mono', text: u }), h('span', { class: 'muted', text: (v.r || '') + (v.until ? ' · sampai ' + when(v.until) : ' · permanen') }), h('button', { class: 'btn sm', onclick: () => openPlayer(u) }, 'Buka'))));
  };

  /* ================= ADMIN ================= */
  PAGES.admins = async function (el) {
    const list = h('div'), pidIn = h('input', { id: 'ad-pid', placeholder: 'ID Akun pemain, mis. RD-AB12-CD34' });
    const roleIn = h('select', { id: 'ad-role' }, h('option', { value: 'dev' }, 'Developer'), h('option', { value: 'admin' }, 'Admin'));
    const tell = (uid) => post('cmd/' + uid, { k: 'role', a: 1, t: SV, by: user.email || user.uid }).catch(() => {}); // game pemain langsung memeriksa haknya
    el.appendChild(h('div', { class: 'card' }, h('h3', { text: 'Admin & developer' }), list));
    el.appendChild(h('div', { class: 'card', style: 'margin-top:.8rem' }, h('h3', { text: 'Beri akses' }), h('p', { class: 'muted', text: 'Developer: alat untuk game miliknya sendiri. Admin: bisa mengatur semua pemain, dan harus sudah masuk dengan Google di game. Masukkan ID Akun-nya.' }), pidIn, roleIn,
      h('div', { class: 'row', style: 'margin-top:.6rem' }, h('button', { class: 'btn pri', onclick: async () => {
        const pid = pidIn.value.trim().toUpperCase(); const uid = await run(() => get('pidx/' + pid)); if (!uid) return toast('ID tidak ditemukan', true);
        if (uid === user.uid) return toast('Itu akunmu sendiri', true);
        const adm = roleIn.value === 'admin';
        await run(async () => { await put('admins/' + uid, adm ? true : 'dev'); await tell(uid); await logA('tambah ' + (adm ? 'admin' : 'developer'), pid); }, 'Akses diberikan'); go('admins');
      } }, 'Beri akses'))));
    const ad = (await run(() => get('admins'))) || {}; list.textContent = '';
    for (const uid of Object.keys(ad)) {
      const u = await get('users/' + uid).catch(() => null);
      list.appendChild(h('div', { class: 'row', style: 'padding:.3rem 0;border-bottom:1px solid #1a3258' }, h('b', { text: u && u.n ? u.n : '(tanpa profil)' }), h('span', { class: 'tag' + (ad[uid] === true ? ' ok' : ' warn'), text: ad[uid] === true ? 'admin' : 'developer' }), h('span', { class: 'mono muted', text: (u && u.pid) || uid }), uid === user.uid ? h('span', { class: 'tag ok', text: 'kamu' }) : h('button', { class: 'btn sm bad', onclick: async () => { if (!confirm('Cabut akses akun ini?')) return; await run(async () => { await del('admins/' + uid); await tell(uid); await logA('cabut ' + (ad[uid] === true ? 'admin' : 'developer'), (u && u.pid) || uid); }, 'Dicabut'); go('admins'); } }, 'Cabut')));
    }
  };

  /* ================= LOG ================= */
  PAGES.log = async function (el) {
    const j = (await run(() => lastN('alog', 150))) || {};
    const t = h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ...['Waktu', 'Admin', 'Aksi', 'Target'].map((x) => h('th', { text: x })))));
    const tb = h('tbody'); Object.values(j).sort((a, b) => b.t - a.t).forEach((l) => tb.appendChild(h('tr', null, h('td', { class: 'muted', text: when(l.t) }), h('td', { text: String(l.by || '').split('@')[0] }), h('td', { text: l.a }), h('td', { class: 'mono', text: l.tg || '' }))));
    t.appendChild(tb); el.appendChild(h('div', { class: 'card tblw' }, t));
  };

  window.__ADMIN = { go, openPlayer };
  boot();
})();
