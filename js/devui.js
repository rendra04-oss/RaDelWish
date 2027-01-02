/* ============================================================
   RaDelWish MANIA — Kontrol di dalam game
   - Developer (disetujui admin): alat untuk game sendiri (koin, level, cuaca, ikan, dll.)
   - Admin: panel lengkap untuk semua pemain (tanpa membuka web admin)
   Peran dibaca dari admins/<uid>: true = admin, 'dev' = developer.
   Admin memberikannya lewat ID akun. Pemain biasa tidak melihat apa pun dari berkas ini.
   Server tetap memeriksa hak setiap perubahan.
   ============================================================ */
(function () {
  'use strict';
  const PA = window.PA, N = PA.Net, G = PA.G, D = PA.D, U = PA.UI, Ctl = PA.Ctl;
  if (!N || !U || !Ctl) return;
  const h = U.h, fmt = (n) => PA.fmt(+n || 0);
  const Dev = (PA.Dev = {});
  const SV = { '.sv': 'timestamp' };
  const LS_POW = 'pa_devpow', LS_ROLE = 'pa_role';
  const MULTS = [['luck', 'Luck'], ['speed', 'Gigit cepat'], ['xp', 'XP'], ['coin', 'Harga jual'], ['mut', 'Mutasi'], ['adm', 'Ikan ADMIN'], ['great', 'GREATEST']];
  const WX = [['', 'Otomatis'], ['clear', 'Cerah'], ['rain', 'Hujan'], ['storm', 'Badai'], ['snow', 'Salju'], ['heat', 'Panas'], ['sakura', 'Sakura']];

  let role = '', roleUid = '', checking = false;
  Dev.role = () => role;
  const has = () => role === 'admin' || role === 'dev';
  const now = () => (N.now ? N.now() : Date.now());
  const sfx = (k) => { try { PA.Audio.play(k); } catch (e) { /* abaikan */ } };

  /* ---------- kekuatan developer (hanya berlaku di HP ini, hanya selama punya akses) ---------- */
  const noPow = () => ({ m: {}, wx: '', easy: false, fast: false });
  let pow = noPow();
  try { const j = JSON.parse(localStorage.getItem(LS_POW) || 'null'); if (j && typeof j === 'object') pow = Object.assign(noPow(), j, { m: Object.assign({}, j.m) }); } catch (e) { /* abaikan */ }
  const savePow = () => { try { localStorage.setItem(LS_POW, JSON.stringify(pow)); } catch (e) { /* abaikan */ } };
  const resetPow = () => { pow = noPow(); savePow(); G.devForce = null; G.env.wTimer = 0; };
  const mulOf = (k) => (has() && +pow.m[k] > 1 ? Math.min(1000, +pow.m[k]) : 1);
  const rcm0 = G.rcm; G.rcm = (k) => (rcm0 ? rcm0(k) : 1) * mulOf(k);
  const wx0 = G.forcedWeather; G.forcedWeather = () => (has() && pow.wx && G.WEATHER[pow.wx] ? pow.wx : wx0 ? wx0() : '');
  G.devEasy = () => has() && !!pow.easy;
  G.devFast = () => has() && !!pow.fast;
  G.devActive = () => has() && (!!pow.easy || !!pow.fast || MULTS.some(([k]) => +pow.m[k] > 1));

  /* ---------- peran ---------- */
  function apply(r) {
    if (r === role) return;
    role = r; tab.hid = !r;
    if (!r) { CACHE = {}; sel = ''; sec = 'saya'; if (curTab() === 'kontrol') U.close(); }
    chip();
    if (Ctl.reapply) Ctl.reapply();
    redraw();
  }
  /* pemberitahuan hanya saat hak akunnya benar-benar berubah, bukan tiap membuka game */
  function announce(r) {
    let seen = ''; try { seen = localStorage.getItem(LS_ROLE) || ''; } catch (e) { /* abaikan */ }
    if (r === seen) return;
    try { localStorage.setItem(LS_ROLE, r); } catch (e) { /* abaikan */ }
    if (r) U.toast((r === 'admin' ? 'Kamu admin.' : 'Kamu developer.') + ' Ketuk tombol mahkota untuk membuka Kontrol.', 'good');
    else { resetPow(); U.toast('Akses developer/admin sudah dicabut', 'warn'); }
  }
  async function refreshRole() {
    if (checking || N.status !== 'online' || !N.uid) return;
    checking = true;
    const uid = N.uid;
    try {
      const v = await N.api('GET', 'admins/' + uid);
      if (uid !== N.uid) return;
      roleUid = uid;
      const r = v === true ? 'admin' : v === 'dev' ? 'dev' : '';
      announce(r); apply(r);
    } catch (e) { /* pakai peran terakhir */ }
    finally { checking = false; }
  }
  Dev.refresh = refreshRole;
  function accountChanged() { if (N.uid && roleUid && N.uid !== roleUid) apply(''); refreshRole(); }

  /* hanya menggambar ulang menu Kontrol, dan tidak saat sedang mengetik */
  function curTab() { const m = document.getElementById('modal'), b = document.getElementById('mbody'); return m && !m.hidden && b ? b.dataset.tab : ''; }
  function redraw() {
    if (curTab() !== 'kontrol') return;
    const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    U.refresh();
  }

  /* ---------- tombol di HUD ---------- */
  function chip() {
    const box = document.getElementById('social'); if (!box) return;
    let b = document.getElementById('btn-ctl');
    if (!has()) { if (b) b.remove(); return; }
    if (!b) {
      b = h('button', { id: 'btn-ctl', class: 'rb', 'aria-label': 'Kontrol developer dan admin', onclick: () => { sfx('click'); U.open('kontrol'); } }, h('img', { src: PA.iconURL('crown'), alt: '' }));
      box.appendChild(b);
    }
  }

  /* ---------- bantuan tampilan ---------- */
  const F = {}; // isian form tetap ada saat halaman digambar ulang
  const inp = (key, ph, type, def) => {
    if (F[key] === undefined && def !== undefined) F[key] = String(def);
    const e = h('input', { type: 'text', placeholder: ph || '', 'data-k': key, autocomplete: 'off', inputmode: type === 'number' ? 'decimal' : null });
    e.value = F[key] || ''; e.addEventListener('input', () => (F[key] = e.value)); return e;
  };
  const area = (key, ph, max) => { const t = h('textarea', { placeholder: ph, 'data-k': key, maxlength: max }); t.value = F[key] || ''; t.addEventListener('input', () => (F[key] = t.value)); return t; };
  const pick = (key, opts, def, on) => {
    if (F[key] === undefined) F[key] = String(def !== undefined ? def : opts.length ? opts[0][0] : '');
    const s = h('select', { 'data-k': key }, opts.map(([v, l]) => h('option', { value: v }, l)));
    s.value = F[key]; if (s.selectedIndex < 0 && opts.length) { s.selectedIndex = 0; F[key] = s.value; }
    s.addEventListener('change', () => { F[key] = s.value; on && on(); }); return s;
  };
  const btn = (label, fn, cls, id) => h('button', { class: 'btn sm ' + (cls || ''), id, onclick: fn }, label);
  const card = (title, ...kids) => h('div', { class: 'kncard' }, title ? h('h4', null, title) : null, kids);
  const row = (...kids) => h('div', { class: 'knrow' }, kids);
  const field = (label, el) => h('label', { class: 'knf' }, h('span', null, label), el);
  const note = (t, cls) => h('p', { class: 'small ' + (cls || 'muted') }, t);
  const toggle = (label, desc, on, fn, id) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, desc && h('small', null, desc)), h('button', { class: 'switch' + (on ? ' on' : ''), id, 'aria-label': label, 'aria-pressed': on ? 'true' : 'false', onclick: fn }));
  const toNum = (v) => { const n = Number(v); return v !== '' && isFinite(n) ? n : null; };
  const numOf = (key) => toNum(String(F[key] || '').replace(/[.,\s]/g, '')); // bilangan bulat, boleh ditulis 1.000.000
  const dec = (key) => toNum(String(F[key] || '').trim().replace(',', '.')); // pecahan, mis. 1,5
  const badNum = () => { sfx('error'); U.toast('Isi angkanya dulu', 'bad'); };
  const when = (t) => (t ? new Date(t).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '-');
  const ago = (t) => { if (!t) return '-'; const d = (now() - t) / 1000; return d < 90 ? 'baru saja' : d < 5400 ? Math.round(d / 60) + ' mnt lalu' : d < 129600 ? Math.round(d / 3600) + ' jam lalu' : Math.round(d / 86400) + ' hari lalu'; };
  const DUR_BAN = [['3600000', '1 jam'], ['86400000', '1 hari'], ['604800000', '7 hari'], ['2592000000', '30 hari'], ['0', 'Permanen']];
  const DUR_MUTE = [['600000', '10 menit'], ['3600000', '1 jam'], ['86400000', '1 hari'], ['604800000', '7 hari'], ['0', 'Permanen']];
  const mutOpts = () => [['', 'Tanpa mutasi']].concat(D.MUTS.map((m) => [m.id, m.name]));
  const sizeOpts = () => [['', 'Ukuran biasa']].concat(D.SIZES.map((m) => [m.id, m.name]));
  const rarName = (f) => D.RAR[f.ri].name;

  /* ============================================================
     ALAT SAYA (developer & admin)
     ============================================================ */
  function done(msg) { G.save(); sfx('unlock'); U.toast(msg, 'good'); U.refresh(); }
  function setLevel(n) {
    const s = G.state; n = Math.max(1, Math.min(D.MAX_LV, Math.round(n)));
    const up = n > s.lvl;
    while (s.lvl < n) { s.lvl++; s.sp += G.spGain(s.lvl); }
    s.lvl = n; s.xp = 0;
    if (up) G.emit('level', s.lvl);
  }
  const addAll = (list, ids) => ids.forEach((id) => { if (list.indexOf(id) < 0) list.push(id); });
  const UNLOCK = {
    joran: () => addAll(G.state.rods, D.RODS.map((r) => r.id)),
    umpan: () => D.BAITS.forEach((x) => (G.state.baits[x.id] = (G.state.baits[x.id] || 0) + 100)),
    peta: () => { const s = G.state; addAll(s.locs, D.LOCS.map((l) => l.id)); D.LOCS.forEach((l) => { if (l.hidden) s.found[l.id] = 1; }); (D.ISLES || []).forEach((i) => (s.found[i.id] = 1)); },
    kapal: () => { const s = G.state; if (!Array.isArray(s.boats)) s.boats = []; addAll(s.boats, D.BOATS.map((b) => b.id)); if (!s.boat) s.boat = D.BOATS[D.BOATS.length - 1].id; },
    pet: () => addAll(G.state.pets, D.PETS.map((p) => p.id)),
    pakaian: () => { const s = G.state; if (!Array.isArray(s.cosOwn)) s.cosOwn = []; addAll(s.cosOwn, D.COSM.map((c) => c.id)); },
    title: () => { const s = G.state; if (!Array.isArray(s.titles)) s.titles = []; addAll(s.titles, (D.STITLES || []).map((t) => t.id)); },
    tema: () => { const s = G.state; if (!Array.isArray(s.aqThemes)) s.aqThemes = []; addAll(s.aqThemes, (D.AQT || []).map((t) => t.id)); },
    prestasi: () => { const s = G.state; s.ach = s.ach || {}; (D.ACH || []).forEach((a) => (s.ach[a.id] = 1)); },
    dex: () => { const s = G.state; s.dex = s.dex || {}; (D.FISH || []).forEach((f) => { if (f.rar !== 'trash' && !s.dex[f.id]) s.dex[f.id] = { n: 1, best: f.w ? f.w[1] : 1, first: Date.now() }; }); }
  };
  function setWeather(v) {
    pow.wx = v; savePow();
    if (v && G.WEATHER[v]) { G.env.weather = v; G.env.wTimer = 600; if (v !== 'clear') G.env.wk = v; G.emit('weather', v); }
    else G.env.wTimer = 0;
    sfx('click'); U.refresh();
  }
  function fishList(box) {
    box.textContent = '';
    const q = String(F.fq || '').trim().toLowerCase();
    const all = D.FISH.filter((f) => f.rar !== 'trash' && (!q || f.name.toLowerCase().includes(q))).sort((a, b) => b.ri - a.ri || a.name.localeCompare(b.name));
    all.slice(0, 12).forEach((f) => {
      const mut = () => F.fmut || null, size = () => F.fsize || null;
      box.appendChild(h('div', { class: 'item mini' },
        h('div', { class: 'ic' }, U.lazyFish(f)),
        h('div', { class: 'grow' }, h('h4', null, f.name), h('p', { class: 'small', style: 'margin:0' }, rarName(f))),
        h('div', { class: 'act knrow' },
          btn('Pancing', () => { G.devForce = { id: f.id, mut: mut(), size: size() }; sfx('unlock'); U.toast('Lemparan berikutnya: ' + f.name, 'warn'); U.close(); }, 'cta'),
          btn('Ke tas', () => { const it = G.makeItem(f, mut(), size()); it.dev = true; const kept = G.keep(it); done(kept ? f.name + ' masuk tas' : 'Tas penuh, ' + f.name + ' langsung dijual'); }))));
    });
    if (!all.length) box.appendChild(note('Tidak ada ikan dengan nama itu.'));
    else if (all.length > 12) box.appendChild(note('Menampilkan 12 dari ' + all.length + '. Ketik nama untuk mencari.'));
  }
  function secMine(b) {
    const s = G.state;
    b.appendChild(note('Berlaku hanya untuk game di HP ini. Ikan hasil alat ini tidak diumumkan ke pemain lain.'));
    b.appendChild(card('Koin, level, skill',
      note(fmt(s.coins) + ' koin, level ' + s.lvl + ', ' + s.sp + ' poin skill'),
      row(btn('+1 juta koin', () => { G.addCoins(1e6); done('+1 juta koin'); }, '', 'dv-c1'),
        btn('+1 miliar koin', () => { G.addCoins(1e9); done('+1 miliar koin'); }),
        btn('+10 level', () => { setLevel(s.lvl + 10); done('Level ' + s.lvl); }),
        btn('+10 poin skill', () => { s.sp += 10; done('+10 poin skill'); })),
      row(inp('mycoin', 'Jumlah koin', 'number'), btn('Set koin', () => { const n = numOf('mycoin'); if (n == null) return badNum(); s.coins = Math.max(0, Math.min(9e15, Math.round(n))); done('Koin diatur'); })),
      row(inp('mylvl', 'Level 1–' + D.MAX_LV, 'number'), btn('Set level', () => { const n = numOf('mylvl'); if (n == null) return badNum(); setLevel(n); done('Level ' + s.lvl); }))));
    const un = (label, k) => btn(label, () => { UNLOCK[k](); done(label + ' terbuka'); }, '', 'dv-un-' + k);
    b.appendChild(card('Buka semua',
      row(un('Joran', 'joran'), un('Umpan +100', 'umpan'), un('Peta', 'peta'), un('Kapal', 'kapal'), un('Pet', 'pet'), un('Pakaian', 'pakaian'),
        btn('Semuanya', () => { Object.keys(UNLOCK).forEach((k) => UNLOCK[k]()); done('Semua terbuka'); }, 'cta', 'dv-un-all'))));
    b.appendChild(card('Cuaca dan waktu',
      row(WX.map(([v, l]) => btn(l, () => setWeather(v), pow.wx === v ? 'on' : '', 'dv-wx-' + (v || 'auto')))),
      row([['Pagi', 0.04], ['Siang', 0.25], ['Sore', 0.46], ['Malam', 0.62]].map(([l, t]) => btn(l, () => { G.env.t = t; sfx('click'); U.toast('Waktu: ' + l, 'good'); })))));
    b.appendChild(card('Pengganda pribadi',
      h('div', { class: 'kngrid' }, MULTS.map(([k, l]) => {
        F['my_' + k] = String(pow.m[k] || 1);
        return field(l, pick('my_' + k, [1, 2, 5, 10, 100, 1000].map((v) => [String(v), '×' + v]), 1, () => { pow.m[k] = +F['my_' + k]; savePow(); }));
      }))));
    b.appendChild(card('Memancing',
      toggle('Gigitan instan', 'Ikan langsung menggigit setelah lempar.', pow.fast, () => { pow.fast = !pow.fast; savePow(); sfx('click'); U.refresh(); }, 'dv-fast'),
      toggle('Tarikan selalu berhasil', 'Ikan tidak bisa lepas dan senar tidak putus.', pow.easy, () => { pow.easy = !pow.easy; savePow(); sfx('click'); U.refresh(); }, 'dv-easy')));
    const list = h('div', { class: 'list' });
    const search = inp('fq', 'Cari nama ikan'); search.addEventListener('input', () => fishList(list));
    b.appendChild(card('Ikan apa saja', search, row(pick('fmut', mutOpts()), pick('fsize', sizeOpts())), list));
    fishList(list);
    b.appendChild(card('Pindah tempat',
      row(pick('tp', D.LOCS.map((l) => [l.id, l.name])), btn('Pergi', () => {
        const id = F.tp; if (G.fs.st !== 'idle') return U.toast('Selesaikan memancing dulu', 'warn');
        if (!G.state.locs.includes(id)) G.state.locs.push(id);
        U.close(); PA.Play.teleportTo(id);
      }, 'cta')),
      row(btn('Pulang ke Desa', () => { U.close(); if (PA.Play && PA.Play.teleportTo) PA.Play.teleportTo('pemula'); }, ''))));
    b.appendChild(card('Gems, Bintang & Tas Super',
      note(fmt(s.gems || 0) + ' Gems · ' + fmt(s.stars || 0) + ' Bintang · Tas ' + (s.bag ? s.bag.length : 0) + '/' + (G.bagCap ? G.bagCap() : 0)),
      row(
        btn('+1.000 Gems', () => { s.gems = Math.max(0, Math.round((s.gems || 0) + 1000)); done('+1.000 Gems'); }, 'cta'),
        btn('+50.000 Gems', () => { s.gems = Math.max(0, Math.round((s.gems || 0) + 50000)); done('+50.000 Gems'); }),
        btn('+10 Bintang', () => { s.stars = (s.stars || 0) + 10; done('+10 Bintang'); }),
        btn('+50 Poin Skill', () => { s.sp = (s.sp || 0) + 50; done('+50 Poin Skill'); })),
      row(
        inp('mygem', 'Jumlah Gems', 'number'),
        btn('Set Gems', () => { const n = numOf('mygem'); if (n == null) return badNum(); s.gems = Math.max(0, Math.min(9e12, Math.round(n))); done('Gems diatur'); }),
        btn('Toggle VIP', () => { S().vip = !S().vip; G.save(); toast(S().vip ? '👑 VIP AKTIF' : 'VIP Nonaktif', S().vip ? 'good' : 'warn'); if (PA.UI && PA.UI.hud) PA.UI.hud(true); refresh(); }),
        btn('Max Level', () => { setLevel(D.MAX_LV); done('Level MAX (' + D.MAX_LV + ')'); }),
        btn('Reset Koin = 0', () => { s.coins = 0; done('Koin direset ke 0'); }))));
    b.appendChild(card('Buka Lengkap & Misi',
      row(
        un('Semua Title', 'title'),
        un('Tema Akuarium', 'tema'),
        un('Semua Prestasi', 'prestasi'),
        un('Lengkapi Indeks Ikan', 'dex')),
      row(
        btn('Selesaikan Misi Harian', () => { if (s.quests && Array.isArray(s.quests.list)) s.quests.list.forEach((q) => (q.prog = q.n)); done('Semua misi harian siap diklaim!'); }, 'cta'),
        btn('Perluas Tas +100', () => { s.bagLv = (s.bagLv || 0) + 10; done('Kapasitas tas +100 slot!'); }),
        btn('Buka Semua Skill Max', () => { s.sp = (s.sp || 0) + 200; done('+200 poin skill untuk max skill!'); }))));
    b.appendChild(card('Dungeon, Banner & Visual',
      row(
        btn('Tes Banner Greatest', () => { const f = D.FISH.find((x) => x.ri >= 10) || D.FISH[D.FISH.length - 1]; U.showFishBanner && U.showFishBanner(s.name || 'Dev', f, 25.4, 'royal'); }, 'cta'),
        btn('Tes Naga Giok', () => { const f = D.FISH.find((x) => x.ri >= 8) || D.FISH[D.FISH.length - 1]; U.showFishBanner && U.showFishBanner(s.name || 'Dev', f, 12.4, 'naga'); }),
        btn('Tes Koi Lampion', () => { const f = D.FISH.find((x) => x.ri >= 9) || D.FISH[D.FISH.length - 1]; U.showFishBanner && U.showFishBanner(s.name || 'Dev', f, 12.4, 'lampion'); })),
      row(
        btn('FOV 70 (Normal)', () => { s.set.fov = 70; PA.Render && PA.Render.setFov && PA.Render.setFov(70); done('FOV 70'); }),
        btn('FOV 95', () => { s.set.fov = 95; PA.Render && PA.Render.setFov && PA.Render.setFov(95); done('FOV 95'); }),
        btn('FOV 110 (Pro)', () => { s.set.fov = 110; PA.Render && PA.Render.setFov && PA.Render.setFov(110); done('FOV 110 Pro'); }))));
    {
      const rst = PA.Rust ? PA.Rust.status() : { ready: false };
      const sum = PA.Rust && PA.Rust.hashText ? ('0x' + PA.Rust.hashText(JSON.stringify({ l: s.lvl, c: s.coins, g: s.gems })).toString(16).toUpperCase()) : '-';
      b.appendChild(card('Diagnostik & Engine Inti',
        note('Engine: ' + (rst.ready ? ('RUST/WASM Aktif (ABI v' + rst.abi + ' · ' + rst.source + ')') : 'JavaScript Fallback')),
        note('Save Checksum: ' + sum + ' · Build: ' + (window.PA_BUILD || '?') + ' (v' + (window.PA_VERSION || '?') + ')'),
        row(
          btn('Salin Kode Save', () => { try { navigator.clipboard.writeText(G.exportSave()); U.toast('Save disalin!', 'good'); } catch { U.toast('Gagal menyalin otomatis', 'warn'); } }, 'cta'),
          btn('Reset Pengaturan Dev', () => { resetPow(); done('Semua pengganda & paksa cuaca direset'); }),
          btn('Bersihkan Rekor Lokal', () => { try { localStorage.removeItem('pa_global_recs'); } catch {} done('Rekor global lokal dibersihkan'); }))));
    }
  }

  /* ============================================================
     PANEL ADMIN
     ============================================================ */
  let CACHE = {}, sec = 'saya', sel = '';
  const SECS = [['saya', 'Alat saya'], ['pemain', 'Pemain'], ['server', 'Server'], ['event', 'Event'], ['pesan', 'Pesan'], ['mod', 'Moderasi'], ['voice', 'Voice'], ['admin', 'Admin'], ['log', 'Log']];
  const errText = (e) => (e && e.msg ? e.msg : e && (e.status === 401 || e.status === 403) ? 'Ditolak server. Masuk dengan Google memakai akun admin.' : 'Gagal: cek koneksi lalu coba lagi.');
  const get = (p, q) => N.api('GET', p, undefined, q);
  const lastN = (p, n) => get(p, { orderBy: '"t"', limitToLast: n });
  const me = () => (N.account().email || N.uid || '').slice(0, 40);
  const logA = (a, tg) => N.api('POST', 'alog', { by: me(), a: String(a).slice(0, 160), tg: tg ? String(tg).slice(0, 60) : null, t: SV }).catch(() => {});
  const sendCmd = (uid, k, a) => N.api('POST', 'cmd/' + uid, { k, a, t: SV, by: me() });
  async function act(fn, ok) {
    try { await fn(); sfx('unlock'); if (ok) U.toast(ok, 'good'); return true; }
    catch (e) { sfx('error'); U.toast(errText(e), 'bad'); return false; }
  }
  /* val: true = admin, 'dev' = developer, null = cabut */
  async function setAccess(uid, val) {
    if (val === null) await N.api('DELETE', 'admins/' + uid); else await N.api('PUT', 'admins/' + uid, val);
    await sendCmd(uid, 'role', 1).catch(() => {});
  }
  const sure = (text, yes, fn) => U.ask(text, fn, { yes, cls: 'bad' });
  const reload = (...keys) => { keys.forEach((k) => delete CACHE[k]); U.refresh(); };

  /* ambil data sekali lalu simpan; gambar ulang tanpa mengambil lagi sampai dimuat ulang */
  function need(box, key, fetcher, draw) {
    const show = () => { box.textContent = ''; draw(CACHE[key]); };
    if (CACHE[key] !== undefined) return show();
    box.textContent = ''; box.appendChild(note('Memuat…'));
    fetcher().then((v) => { CACHE[key] = v; if (box.isConnected) show(); }).catch((e) => {
      if (!box.isConnected) return;
      box.textContent = ''; box.appendChild(note(errText(e), 'bad')); box.appendChild(row(btn('Coba lagi', () => reload(key))));
    });
  }
  const fetchUsers = async () => {
    const [u, bans, mutes] = await Promise.all([lastN('users', 400), get('bans', { shallow: 'true' }), get('mutes', { shallow: 'true' })]);
    const list = Object.entries(u || {}).filter(([, v]) => v && v.pid).map(([uid, v]) => Object.assign({ uid }, v)).sort((a, b) => (b.t || 0) - (a.t || 0));
    list.forEach((p) => { p.ban = !!(bans && bans[p.uid]); p.mute = !!(mutes && mutes[p.uid]); });
    return list;
  };
  function secPlayers(b) {
    if (sel) return playerDetail(b, sel);
    const search = inp('plq', 'Cari nama atau ID akun (RD-XXXX-XXXX)');
    b.appendChild(row(search, btn('Muat ulang', () => reload('users'))));
    const box = h('div', { class: 'list' }); b.appendChild(box);
    const draw = (all) => {
      box.textContent = '';
      const q = String(F.plq || '').trim().toLowerCase();
      const hit = all.filter((p) => !q || (p.n || '').toLowerCase().includes(q) || (p.pid || '').toLowerCase().includes(q) || p.uid.toLowerCase() === q);
      hit.slice(0, 40).forEach((p) => box.appendChild(h('button', { class: 'item mini knpl', 'data-pid': p.pid, onclick: () => { sel = p.uid; sfx('click'); U.refresh(); } },
        h('span', { class: 'grow' }, h('b', null, p.n || '?'), h('small', null, p.pid + ' · Lv ' + p.lv + ' · ' + fmt(p.co) + ' koin · ' + ago(p.t))),
        p.ban ? h('span', { class: 'tag', style: 'color:#c0271b' }, 'BAN') : null, p.mute ? h('span', { class: 'tag', style: 'color:#a86a00' }, 'BISU') : null)));
      if (hit.length > 40) box.appendChild(note('Menampilkan 40 dari ' + hit.length + '. Persempit pencarian.'));
      if (!hit.length) {
        box.appendChild(note('Tidak ada di ' + all.length + ' pemain terakhir aktif.'));
        if (/^rd-[a-z0-9]{4}-[a-z0-9]{4}$/.test(q)) box.appendChild(row(btn('Cari ID ini di semua akun', () => act(async () => { const uid = await get('pidx/' + q.toUpperCase()); if (!uid) return U.toast('ID tidak ditemukan', 'bad'); sel = uid; U.refresh(); }))));
      }
    };
    need(box, 'users', fetchUsers, draw);
    search.addEventListener('input', () => { if (CACHE.users) draw(CACHE.users); });
  }

  function playerDetail(b, uid) {
    b.appendChild(row(btn('← Daftar pemain', () => { sel = ''; sfx('back'); U.refresh(); }), btn('Muat ulang', () => reload('p:' + uid))));
    const box = h('div', { class: 'kns' }); b.appendChild(box);
    need(box, 'p:' + uid, async () => {
      const soft = (x) => x.catch(() => null);
      const [u, ban, mute, rl] = await Promise.all([get('users/' + uid), soft(get('bans/' + uid)), soft(get('mutes/' + uid)), soft(get('admins/' + uid))]);
      return { u: u || {}, ban, mute, rl };
    }, ({ u, ban, mute, rl }) => {
      const who = u.pid || uid;
      const info = h('table', { class: 't' }, [['ID akun', u.pid || '-'], ['Level', u.lv || '-'], ['Koin', fmt(u.co)], ['Perangkat', (u.pl || '?') + (u.g ? ', akun Google' : ', tamu') + ', build ' + (u.b || '?')], ['Terakhir', ago(u.t)],
        ['Peran', rl === true ? 'Admin' : rl === 'dev' ? 'Developer' : 'Pemain'], ['Ban', ban ? (ban.until ? 'sampai ' + when(ban.until) : 'permanen') + (ban.r ? ' (' + ban.r + ')' : '') : 'tidak'], ['Bisu', mute ? (mute.until ? 'sampai ' + when(mute.until) : 'permanen') : 'tidak']]
        .map(([a, v]) => h('tr', null, h('td', null, a), h('td', null, String(v)))));
      box.appendChild(card(u.n || 'Pemain', info));
      const send = (k, a, label) => act(async () => { await sendCmd(uid, k, a); await logA(label, who); }, 'Terkirim. Berlaku saat pemain online.');
      const sendNum = (key, k, label) => { const n = numOf(key); if (n == null) return badNum(); send(k, Math.round(n), label + ' ' + Math.round(n)); };
      box.appendChild(card('Kirim hadiah',
        row(inp('p_coin', 'Koin (minus untuk ambil)', 'number'), btn('Kirim koin', () => sendNum('p_coin', 'coin', 'koin'), '', 'dv-p-coin')),
        row(inp('p_sp', 'Poin skill', 'number'), btn('Kirim skill', () => sendNum('p_sp', 'sp', 'skill'))),
        row(inp('p_xp', 'XP', 'number'), btn('Kirim XP', () => sendNum('p_xp', 'xp', 'xp')))));
      const fishOpts = D.FISH.filter((f) => f.rar !== 'trash').sort((a, c) => c.ri - a.ri || a.name.localeCompare(c.name)).map((f) => [f.id, f.name + ' (' + rarName(f) + ')']);
      box.appendChild(card('Ikan',
        pick('p_fish', fishOpts), row(pick('p_mut', mutOpts()), inp('p_kg', 'Berat kg (opsional)', 'number')),
        row(btn('Beri ke tas', () => send('fish', { id: F.p_fish, mut: F.p_mut || null, kg: dec('p_kg') || 0 }, 'ikan ' + F.p_fish), 'cta'),
          btn('Paksa lemparan berikutnya', () => send('force', { id: F.p_fish, mut: F.p_mut || null }, 'paksa ikan ' + F.p_fish)))));
      const items = D.RODS.map((r) => ['rod:' + r.id, 'Joran: ' + r.name]).concat(D.LOCS.map((l) => ['loc:' + l.id, 'Peta: ' + l.name]), D.BAITS.map((x) => ['bait:' + x.id, 'Umpan ×50: ' + x.name]));
      box.appendChild(card('Buka atau beri barang', row(pick('p_item', items), btn('Beri', () => { const [k, id] = String(F.p_item).split(':'); send(k, k === 'bait' ? { id, n: 50 } : id, 'beri ' + id); }))));
      box.appendChild(card('Pesan ke pemain', area('p_msg', 'Muncul di layar pemain', 300), row(btn('Kirim pesan', () => { const m = String(F.p_msg || '').trim(); if (!m) return U.toast('Pesannya masih kosong', 'bad'); send('msg', m.slice(0, 300), 'pesan'); }))));
      const refresh = () => reload('p:' + uid, 'users', 'mod');
      box.appendChild(card('Bisukan chat', row(pick('p_md', DUR_MUTE), btn('Bisukan', () => act(async () => { const d = +F.p_md; await N.api('PUT', 'mutes/' + uid, { until: d ? now() + d : 0, t: SV }); await logA('bisukan', who); }, 'Dibisukan').then(refresh)),
        mute ? btn('Cabut bisu', () => act(async () => { await N.api('DELETE', 'mutes/' + uid); await logA('buka bisu', who); }, 'Bisu dicabut').then(refresh), 'ok') : null)));
      const self = uid === N.uid;
      box.appendChild(card('Ban akun', self ? note('Ini akunmu sendiri.') : [inp('p_why', 'Alasan (dilihat pemain)'),
        row(pick('p_bd', DUR_BAN), btn('Ban', () => sure('Ban ' + (u.n || who) + '? Ia tidak bisa bermain online.', 'Ban', () => act(async () => { const d = +F.p_bd; await N.api('PUT', 'bans/' + uid, { r: String(F.p_why || '').slice(0, 160), until: d ? now() + d : 0, t: SV }); await logA('ban', who); }, 'Akun di-ban').then(refresh)), 'bad'),
          ban ? btn('Cabut ban', () => act(async () => { await N.api('DELETE', 'bans/' + uid); await logA('unban', who); }, 'Ban dicabut').then(refresh), 'ok') : null)]));
      box.appendChild(card('Lainnya',
        row(inp('p_name', 'Nama baru (maks 16)'), btn('Ganti nama', () => { const n = String(F.p_name || '').trim().slice(0, 16); if (!n) return U.toast('Isi namanya dulu', 'bad'); send('name', n, 'ganti nama ' + n); })),
        row(btn('Muat ulang paksa game pemain', () => send('kick', 1, 'kick')))));
      const setR = (val, label) => sure(label + ' untuk ' + (u.n || who) + '?', 'Ya', () => act(async () => { await setAccess(uid, val); await logA(label, who); }, label + ' berhasil').then(() => reload('p:' + uid, 'admins', 'users')));
      box.appendChild(card('Peran', self ? note('Peran akunmu sendiri tidak bisa diubah dari sini.') : [
        note('Developer: alat untuk game miliknya sendiri. Admin: bisa mengatur semua pemain (harus masuk dengan Google).'),
        row(rl !== 'dev' && rl !== true ? btn('Jadikan developer', () => setR('dev', 'Jadikan developer'), 'cta') : null,
          rl !== true ? btn('Jadikan admin', () => setR(true, 'Jadikan admin')) : null,
          rl ? btn(rl === true ? 'Cabut admin' : 'Cabut developer', () => setR(null, rl === true ? 'Cabut admin' : 'Cabut developer'), 'bad') : null)]));
    });
  }

  const clampM = (v) => Math.max(0.05, Math.min(1000, v));
  const fetchCfg = async () => {
    const c = (await get('config/game')) || {};
    MULTS.forEach(([k]) => (F['cf_' + k] = String(c[k] == null ? 1 : c[k])));
    F.cf_min = String(c.minBuild || 0); F.cf_wx = c.weather || ''; F.cf_msg = (c.maint && c.maint.msg) || '';
    CACHE.sw = { chat: c.chat !== false, voice: c.voice !== false, maint: !!(c.maint && c.maint.on) };
    return c;
  };
  const applied = () => { if (Ctl.pull) Ctl.pull(true).catch(() => {}); };
  function secServer(b) {
    b.appendChild(row(btn('Muat ulang', () => reload('cfg'))));
    const box = h('div', { class: 'kns' }); b.appendChild(box);
    need(box, 'cfg', fetchCfg, () => {
      const sw = CACHE.sw;
      const flip = (k) => () => { sw[k] = !sw[k]; sfx('click'); U.refresh(); };
      box.appendChild(card('Pengganda untuk semua pemain', note('1 = normal. Batas 0,05 sampai 1000. Sampai ke pemain dalam sekitar 25 detik.'),
        h('div', { class: 'kngrid' }, MULTS.map(([k, l]) => field(l, inp('cf_' + k, '1', 'number'))))));
      box.appendChild(card('Akses dan cuaca',
        toggle('Obrolan global terbuka', null, sw.chat, flip('chat'), 'dv-sw-chat'),
        toggle('Voice room terbuka', null, sw.voice, flip('voice'), 'dv-sw-voice'),
        toggle('Mode pemeliharaan', 'Memblokir semua pemain kecuali admin.', sw.maint, flip('maint'), 'dv-sw-maint'),
        area('cf_msg', 'Pesan pemeliharaan', 300),
        field('Cuaca untuk semua pemain', pick('cf_wx', [['', 'Otomatis (acak)']].concat(WX.slice(1)))),
        field('Versi minimum (build), 0 = mati', inp('cf_min', '0', 'number'))));
      const save = () => act(async () => {
        const o = {};
        MULTS.forEach(([k]) => { const n = dec('cf_' + k); o[k] = n == null || n <= 0 ? 1 : clampM(n); });
        o.chat = sw.chat; o.voice = sw.voice; o.maint = { on: sw.maint, msg: String(F.cf_msg || '').slice(0, 300) };
        o.minBuild = Math.max(0, Math.round(numOf('cf_min') || 0)); o.weather = F.cf_wx || '';
        await N.api('PATCH', 'config/game', o); await logA('simpan pengaturan: ' + JSON.stringify(o).slice(0, 120)); applied();
      }, 'Pengaturan disimpan').then((ok) => ok && reload('cfg'));
      box.appendChild(row(btn('Simpan pengaturan', () => {
        const mb = Math.round(numOf('cf_min') || 0);
        if (mb > (window.PA_BUILD | 0)) return sure('Build ' + mb + ' lebih baru dari game ini (build ' + (window.PA_BUILD | 0) + '). Semua pemain akan diblokir sampai ada versi itu. Lanjutkan?', 'Simpan', save);
        if (sw.maint) return sure('Mode pemeliharaan akan memblokir semua pemain. Lanjutkan?', 'Simpan', save);
        save();
      }, 'cta', 'dv-save'), btn('Semua pengganda ke 1', () => { MULTS.forEach(([k]) => (F['cf_' + k] = '1')); U.refresh(); })));
    });
  }

  const PRESETS = [['Double XP', { xp: 2 }], ['Hujan Luck', { luck: 2 }], ['ADMIN ×5', { adm: 5, luck: 1.5 }], ['Jual ×2', { coin: 2 }], ['Gigit kilat', { speed: 2 }]];
  function secEvent(b) {
    b.appendChild(row(btn('Muat ulang', () => reload('cfg'))));
    const box = h('div', { class: 'kns' }); b.appendChild(box);
    need(box, 'cfg', fetchCfg, (c) => {
      const ev = c.ev && c.ev.until > now() ? c.ev : null;
      box.appendChild(card('Event sekarang', ev ? [note(ev.name + ', sampai ' + when(ev.until) + ': ' + MULTS.filter(([k]) => ev[k] != null).map(([k, l]) => l + ' ×' + ev[k]).join(', '), ''),
        row(btn('Hentikan', () => sure('Hentikan event "' + ev.name + '"?', 'Hentikan', () => act(async () => { await N.api('DELETE', 'config/game/ev'); await logA('hentikan event'); applied(); }, 'Event dihentikan').then(() => reload('cfg'))), 'bad'))] : note('Tidak ada event berjalan.')));
      box.appendChild(card('Mulai event',
        row(PRESETS.map(([l, v]) => btn(l, () => { F.ev_name = l; MULTS.forEach(([k]) => (F['ev_' + k] = String(v[k] || 1))); sfx('click'); U.refresh(); }))),
        row(field('Nama', inp('ev_name', 'Nama event', 'text', 'Event Spesial')), field('Menit', inp('ev_min', '60', 'number', 60))),
        h('div', { class: 'kngrid' }, MULTS.map(([k, l]) => field(l + ' ×', inp('ev_' + k, '1', 'number', 1)))),
        row(btn('Mulai event', () => act(async () => {
          const name = String(F.ev_name || '').trim().slice(0, 40) || 'Event';
          const o = { name, until: now() + Math.max(1, dec('ev_min') || 60) * 60000, t: now() };
          MULTS.forEach(([k]) => { const v = dec('ev_' + k); if (v != null && v > 0 && v !== 1) o[k] = clampM(v); });
          await N.api('PUT', 'config/game/ev', o); await logA('mulai event ' + name); applied();
        }, 'Event dimulai').then((ok) => ok && reload('cfg')), 'cta', 'dv-ev'))));
    });
  }

  function secNews(b) {
    b.appendChild(row(btn('Muat ulang', () => reload('cfg'))));
    const box = h('div', { class: 'kns' }); b.appendChild(box);
    need(box, 'cfg', fetchCfg, (c) => {
      const a = c.ann;
      box.appendChild(card('Pengumuman pop-up',
        note(a ? 'Aktif: ' + (a.title || '') + ' — ' + String(a.text || '').slice(0, 80) : 'Belum ada pengumuman.'),
        inp('an_title', 'Judul', 'text', 'Pengumuman'), area('an_text', 'Isi pengumuman, muncul sekali di layar tiap pemain', 400),
        field('Berlaku (jam)', inp('an_h', '24', 'number', 24)),
        row(btn('Kirim pengumuman', () => { const text = String(F.an_text || '').trim(); if (!text) return U.toast('Isinya masih kosong', 'bad'); act(async () => { await N.api('PUT', 'config/game/ann', { id: now(), title: String(F.an_title || 'Pengumuman').slice(0, 40), text: text.slice(0, 400), until: now() + Math.max(0.1, dec('an_h') || 24) * 3600e3 }); await logA('pengumuman'); applied(); }, 'Pengumuman dikirim').then((ok) => ok && reload('cfg')); }, 'cta'),
          a ? btn('Hapus', () => act(async () => { await N.api('DELETE', 'config/game/ann'); await logA('hapus pengumuman'); }, 'Dihapus').then(() => reload('cfg')), 'bad') : null)));
      const chat = inp('bc', 'Pesan ke obrolan global (maks 120)'); chat.maxLength = 120;
      box.appendChild(card('Siaran ke obrolan global', chat, row(btn('Siarkan', () => { const m = String(F.bc || '').trim(); if (!m) return U.toast('Pesannya masih kosong', 'bad'); act(async () => { await N.api('POST', 'chat', { u: N.uid, n: 'ADMIN', m: m.slice(0, 120), t: SV }); await logA('siaran'); F.bc = ''; }, 'Terkirim').then(() => U.refresh()); }))));
    });
  }

  function secMod(b) {
    b.appendChild(row(btn('Muat ulang', () => reload('mod'))));
    const box = h('div', { class: 'kns' }); b.appendChild(box);
    need(box, 'mod', async () => { const [chat, bans, mutes] = await Promise.all([lastN('chat', 60), get('bans'), get('mutes')]); return { chat: chat || {}, bans: bans || {}, mutes: mutes || {} }; }, ({ chat, bans, mutes }) => {
      const msgs = Object.entries(chat).sort((a, c) => c[1].t - a[1].t);
      box.appendChild(card('Obrolan global terbaru', msgs.length ? msgs.map(([id, m]) => h('div', { class: 'knmsg' }, h('span', { class: 'grow' }, h('b', null, String(m.n || '?')), ' ' + String(m.m || ''), h('small', null, ago(m.t))),
        btn('Hapus', () => act(async () => { await N.api('DELETE', 'chat/' + id); await logA('hapus chat', m.n); }, 'Pesan dihapus').then(() => reload('mod'))),
        btn('Profil', () => { sel = String(m.u || ''); sec = 'pemain'; U.refresh(); }))) : note('Obrolan kosong.'),
      msgs.length ? row(btn('Hapus semua di daftar ini', () => sure('Hapus ' + msgs.length + ' pesan terbaru?', 'Hapus', () => act(async () => { const o = {}; msgs.forEach(([id]) => (o[id] = null)); await N.api('PATCH', 'chat', o); await logA('hapus banyak chat'); }, 'Dihapus').then(() => reload('mod'))), 'bad')) : null));
      const rows = Object.entries(bans).map(([u, v]) => ['bans', u, v]).concat(Object.entries(mutes).map(([u, v]) => ['mutes', u, v]));
      box.appendChild(card('Akun di-ban atau dibisukan', rows.length ? rows.map(([k, u, v]) => h('div', { class: 'knmsg' },
        h('span', { class: 'grow' }, h('b', null, k === 'bans' ? 'Ban' : 'Bisu'), ' ' + u.slice(0, 12) + '…', h('small', null, (v.r ? v.r + ' · ' : '') + (v.until ? 'sampai ' + when(v.until) : 'permanen'))),
        btn('Cabut', () => act(async () => { await N.api('DELETE', k + '/' + u); await logA(k === 'bans' ? 'unban' : 'buka bisu', u); }, 'Dicabut').then(() => reload('mod', 'users'))),
        btn('Profil', () => { sel = u; sec = 'pemain'; U.refresh(); }))) : note('Tidak ada.')));
    });
  }

  const YT_KEY = /^[\w-]{20,100}$/;
  function secVoice(b) {
    b.appendChild(row(btn('Muat ulang', () => reload('voice'))));
    const box = h('div', { class: 'kns' }); b.appendChild(box);
    need(box, 'voice', async () => { const c = (await get('config/voice')) || {}; F.vo_yt = c.yt || ''; F.vo_mk = c.mk || ''; F.vo_ice = c.ice || ''; return c; }, () => {
      box.appendChild(card('Pencarian lagu YouTube', note('API key dari Google Cloud Console (YouTube Data API v3). Dipakai perintah !songs dan !play.'), inp('vo_yt', 'AIza…')));
      box.appendChild(card('Server TURN (boleh kosong)', note('Kalau kosong, suara yang tidak bisa tersambung langsung otomatis lewat jalur cadangan.'), inp('vo_mk', 'URL atau API key metered.ca'), area('vo_ice', 'Atau daftar server ICE dalam JSON', 3000)));
      box.appendChild(row(btn('Simpan', () => {
        const k = String(F.vo_yt || '').trim(), m = String(F.vo_mk || '').trim(), j = String(F.vo_ice || '').trim();
        if (k && !YT_KEY.test(k)) return U.toast('API key YouTube tidak sesuai bentuknya', 'bad');
        if (m.length > 200) return U.toast('Isian metered terlalu panjang', 'bad');
        if (j) { let a; try { a = JSON.parse(j); } catch (e) { return U.toast('JSON server ICE tidak valid', 'bad'); } if (!Array.isArray(a) || !a.length || !a.every((x) => x && x.urls) || j.length > 3000) return U.toast('Server ICE harus daftar berisi "urls" (maks 3000 huruf)', 'bad'); }
        act(async () => { await N.api('PATCH', 'config/voice', { yt: k || null, mk: m || null, ice: j || null }); await logA('simpan voice & musik'); }, 'Tersimpan. Berlaku saat masuk room berikutnya.').then((ok) => ok && reload('voice'));
      }, 'cta')));
    });
  }

  function secAdmins(b) {
    b.appendChild(row(btn('Muat ulang', () => reload('admins'))));
    b.appendChild(card('Tambah lewat ID akun', row(inp('ad_id', 'RD-XXXX-XXXX'), pick('ad_role', [['dev', 'Developer'], ['admin', 'Admin']]), btn('Tambah', () => {
      const pid = String(F.ad_id || '').trim().toUpperCase(); if (!/^RD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(pid)) return U.toast('Format ID: RD-XXXX-XXXX', 'bad');
      act(async () => {
        const uid = await get('pidx/' + pid); if (!uid) throw Object.assign(new Error('x'), { msg: 'ID tidak ditemukan' });
        if (uid === N.uid) throw Object.assign(new Error('x'), { msg: 'Itu akunmu sendiri' });
        await setAccess(uid, F.ad_role === 'admin' ? true : 'dev'); await logA('tambah ' + F.ad_role, pid); F.ad_id = '';
      }, 'Ditambahkan').then((ok) => ok && reload('admins', 'users'));
    }, 'cta')), note('Admin harus sudah masuk dengan Google di game supaya server menerima perubahannya.')));
    const box = h('div', { class: 'list' }); b.appendChild(box);
    need(box, 'admins', async () => {
      const a = (await get('admins')) || {};
      return Promise.all(Object.entries(a).map(async ([uid, v]) => ({ uid, v, u: await get('users/' + uid).catch(() => null) })));
    }, (list) => {
      list.sort((x, y) => (y.v === true) - (x.v === true)).forEach((a) => box.appendChild(h('div', { class: 'item mini' },
        h('div', { class: 'grow' }, h('h4', null, (a.u && a.u.n) || '(tanpa profil)'), h('p', { class: 'small', style: 'margin:0' }, (a.v === true ? 'Admin' : 'Developer') + ' · ' + ((a.u && a.u.pid) || a.uid.slice(0, 12) + '…'))),
        h('div', { class: 'act' }, a.uid === N.uid ? h('span', { class: 'tag' }, 'kamu') : btn('Cabut', () => sure('Cabut akses ' + ((a.u && a.u.n) || 'akun ini') + '?', 'Cabut', () => act(async () => { await setAccess(a.uid, null); await logA('cabut ' + (a.v === true ? 'admin' : 'developer'), (a.u && a.u.pid) || a.uid); }, 'Akses dicabut').then(() => reload('admins'))), 'bad')))));
    });
  }

  function secLog(b) {
    b.appendChild(row(btn('Muat ulang', () => reload('log'))));
    const box = h('div', { class: 'kns' }); b.appendChild(box);
    need(box, 'log', async () => Object.values((await lastN('alog', 60)) || {}).sort((a, c) => c.t - a.t), (list) => {
      box.appendChild(card('Aktivitas admin', list.length ? list.map((l) => h('div', { class: 'knmsg' }, h('span', { class: 'grow' }, String(l.a || '') + (l.tg ? ' → ' + l.tg : ''), h('small', null, String(l.by || '').split('@')[0] + ' · ' + ago(l.t))))) : note('Belum ada.')));
    });
  }

  const VIEWS = { saya: secMine, pemain: secPlayers, server: secServer, event: secEvent, pesan: secNews, mod: secMod, voice: secVoice, admin: secAdmins, log: secLog };
  function tabControl(b) {
    if (!has()) { b.appendChild(h('p', { class: 'empty' }, 'Menu ini hanya untuk developer dan admin.')); return; }
    const root = h('div', { class: 'kn' }); b.appendChild(root);
    if (role === 'dev') return secMine(root);
    root.appendChild(h('div', { class: 'sub knsub' }, SECS.map(([k, n]) => h('button', { class: 'btn sm' + (sec === k ? ' on' : ''), 'data-sec': k, onclick: () => { sec = k; sel = ''; sfx('tab'); U.refresh(); } }, n))));
    if (sec !== 'saya' && !N.account().signedIn) root.appendChild(h('div', { class: 'kncard warn' }, note('Masuk dengan Google (menu Online, bagian Akun) memakai akun admin. Tanpa itu server menolak perubahan.', ''), row(btn('Buka menu Online', () => U.open('online')))));
    const box = h('div', { class: 'kns' }); root.appendChild(box);
    (VIEWS[sec] || secMine)(box);
  }

  const tab = { id: 'kontrol', n: 'Kontrol', i: 'crown', fn: tabControl, hid: true };
  U.registerTab(tab, 'atur');

  /* ---------- siklus ---------- */
  N.on('status', (s) => { if (s === 'online') setTimeout(refreshRole, 600); });
  N.on('account', () => setTimeout(accountChanged, 600));
  setInterval(() => { if (N.status === 'online') refreshRole(); }, 45000);
  if (N.status === 'online') refreshRole();
})();
