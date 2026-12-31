'use strict';
/* ============================================================
   RADELWISH MANIA — tab "Online": pemain, lomba, peringkat, obrolan, server
   Semua teks pemain lain dimasukkan lewat textContent (helper h), bukan innerHTML.
   ============================================================ */
(function () {
  const G = PA.G, D = PA.D, N = PA.Net, MP = PA.MP, U = PA.UI, h = U.h, fmt = PA.fmt;
  const S = () => G.state;
  let sub = null, lbCache = null, lbAt = 0, lbBusy = false, lbErr = false, cat = 'lv', cdTimer = 0, lastRef = 0, rt = 0;
  const SUBS = [['pemain', 'Pemain'], ['lomba', 'Lomba'], ['top', 'Peringkat'], ['chat', 'Obrolan'], ['akun', 'Akun'], ['server', 'Server']];
  const curSub = () => sub || (N.configured() ? 'pemain' : 'server');
  const root = () => document.getElementById('ol-root');
  const live = () => !!root() && !document.getElementById('modal').hidden;
  const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const ago = (t) => { const s = Math.max(0, Math.round((N.now() - t) / 1000)); return s < 20 ? 'baru saja' : s < 90 ? s + ' dtk lalu' : s < 5400 ? Math.round(s / 60) + ' mnt lalu' : Math.round(s / 3600) + ' jam lalu'; };
  const ST = { idle: 'bersiap', wait: 'menunggu gigitan', bite: 'ikan menggigit!', reel: 'menarik ikan' };
  const locName = (id) => (D.LI[id] ? D.LI[id].name : '?');
  const rodName = (id) => (D.ROI[id] ? D.ROI[id].name : '?');
  const mutOf = (m) => (m && D.MI[m] && !D.MI[m].size ? m : null);

  function note(text, cls) { return h('p', { class: 'small ' + (cls || 'dim'), style: 'line-height:1.4' }, text); }
  function offline(r) {
    if (N.status === 'online') return false;
    r.appendChild(note(N.status === 'connecting' ? 'Menyambung ke server…' : N.status === 'error' ? 'Belum terhubung: ' + N.error : N.configured() ? 'Online dimatikan. Nyalakan di tab Server.' : 'Server online belum diatur. Buka tab Server untuk langkah singkatnya.', N.status === 'error' ? 'bad' : 'dim'));
    return true;
  }

  /* ---------- kerangka tab ---------- */
  function tab(b) {
    clearInterval(cdTimer);
    const k = curSub(), r = h('div', { id: 'ol-root', 'data-sub': k });
    if (k === 'chat' && N.status === 'online') MP.readChat();
    b.appendChild(r);
    r.appendChild(h('div', { class: 'sub' }, SUBS.map(([id, n]) => h('button', { class: 'btn sm' + (k === id ? ' on' : ''), onclick: () => { sub = id; PA.Audio.play('tab'); U.refresh(); } }, n, id === 'chat' && MP.unread() ? h('em', { class: 'bd' }, MP.unread()) : null))));
    r.appendChild(h('div', { class: 'olstat', 'data-st': N.status }, h('i', { class: 'dot' }), N.status === 'online' ? `Online · ${N.players.length + 1} pemain · ${MP.sameRoom() + 1} di dekatmu` : N.status === 'connecting' ? 'Menyambung…' : N.status === 'error' ? 'Gagal terhubung' : N.configured() ? 'Online mati' : 'Belum diatur'));
    ({ pemain, lomba, top, chat, akun, server })[k](r);
  }

  /* ---------- pemain ---------- */
  function pemain(r) {
    if (offline(r)) return;
    r.appendChild(h('div', { class: 'sect' }, 'Pemain online'));
    const list = h('div', { class: 'list' }); r.appendChild(list);
    const goBtn = (p) => h('button', { class: 'btn sm ok', onclick: () => {
      const r = MP.goTo(p.uid);
      if (r === 'ok') { U.close(); U.toast('Menuju ' + p.n, 'good'); }
      else U.toast(r === 'aq' ? 'Keluar dari Rumah Akuarium dulu' : r === 'theirAq' ? p.n + ' sedang di Rumah Akuarium' : r === 'busy' ? 'Selesaikan memancing dulu' : 'Pemain tidak ditemukan', 'warn');
    } }, 'Temui');
    const row = (n, lv, loc, rod, st, me, p) => h('div', { class: 'item' + (me ? ' me' : '') },
      h('div', { class: 'ic' }, U.ico('users')),
      h('div', { class: 'grow' }, h('h4', null, n + (me ? ' (kamu)' : ''), ' ', h('span', { class: 'tag' }, 'Lv ' + lv)),
        h('p', null, `${locName(loc)} · ${rodName(rod)}${st ? ' · ' + ST[st] : ''}${p && p.md === 'a' ? ' · di Rumah Akuarium' : ''}`),
        p && MP.isLegacy(p) ? h('p', { style: 'color:#ffb040' }, 'Memakai game versi lama: minta muat ulang halaman 2×. Posisinya diperkirakan di tepi ' + locName(loc) + '.') : null),
      p ? h('div', { class: 'act' }, h('button', { class: 'btn sm', onclick: () => PA.Cosm && PA.Cosm.openProfile(p.uid) }, 'Profil'), h('button', { class: 'btn sm', onclick: () => PA.Cosm && PA.Cosm.visitAq(p.uid, p.n) }, 'Akuarium'), goBtn(p)) : null);
    list.appendChild(row(N.cleanName(S().name), S().lvl, S().loc, S().rod, null, true));
    N.players.forEach((p) => list.appendChild(row(p.n, p.lv, p.loc, p.rod, p.st, false, p)));
    if (!N.players.length) r.appendChild(note('Belum ada pemain lain. Ajak teman membuka alamat game yang sama, nama kamu bisa diganti di menu Pengaturan.'));
    r.appendChild(h('div', { class: 'sect' }, 'Tangkapan langka terbaru'));
    const fl = h('div', { class: 'list' }); r.appendChild(fl);
    const items = N.feed.slice().reverse().slice(0, 12);
    if (!items.length) fl.appendChild(note('Belum ada. Tangkapan Epic ke atas dari semua pemain muncul di sini.'));
    items.forEach((e) => {
      const f = D.FI[e.f]; if (!f) return;
      const mut = mutOf(e.m);
      fl.appendChild(h('div', { class: 'item' },
        h('div', { class: 'ic' }, U.fishImg(f, mut, 'fico')),
        h('div', { class: 'grow' }, h('h4', null, f.name, ' ', U.rarBadge(f.ri)), h('p', null, `${e.n} · ${PA.fmtKg(e.w)}${e.m && D.MI[e.m] ? ' · ' + D.MI[e.m].name : ''} · ${ago(e.t)}`))));
    });
  }

  /* ---------- lomba ---------- */
  function lomba(r) {
    if (offline(r)) return;
    const c = N.contest, th = MP.themeOf(c.cid), mine = MP.myScore(), base = MP.rewardBase();
    r.appendChild(h('div', { class: 'item' },
      h('div', { class: 'grow' }, h('h4', null, 'Lomba 10 menit: ' + th.n), h('p', null, th.d)),
      h('div', { class: 'act' }, h('div', { class: 'cd', id: 'ol-cd' }, mmss(N.contestLeft())))));
    r.appendChild(note(`Skormu sekarang: ${th.show(mine.s)}. Juara 1, 2, 3 dapat ${fmt(base * MP.RMULT[0])}, ${fmt(base * MP.RMULT[1])}, ${fmt(base * MP.RMULT[2])} koin (dihitung dari levelmu). Peserta lain dapat ${fmt(base * MP.PART)} koin. Hadiah masuk otomatis saat kamu online setelah lomba selesai.`));
    if (MP.lastResult) r.appendChild(note(`Lomba terakhir: peringkat ${MP.lastResult.rank} dari ${MP.lastResult.of}, +${fmt(MP.lastResult.coins)} koin.`, 'ok'));
    r.appendChild(h('div', { class: 'sect' }, 'Peringkat sementara'));
    const list = h('div', { class: 'list' }); r.appendChild(list);
    if (!c.entries.length) list.appendChild(note('Belum ada yang mencetak skor di lomba ini. Ayo mancing!'));
    c.entries.slice(0, 10).forEach((e, i) => list.appendChild(h('div', { class: 'item' + (e.u === N.uid ? ' me' : '') },
      h('div', { class: 'ic rk' }, '#' + (i + 1)),
      h('div', { class: 'grow' }, h('h4', null, e.n + (e.u === N.uid ? ' (kamu)' : '')), h('p', null, th.show(e.s))),
      i < 3 ? h('div', { class: 'act' }, U.coin(base * MP.RMULT[i])) : null)));
    cdTimer = setInterval(() => {
      const el = document.getElementById('ol-cd');
      if (!el) { clearInterval(cdTimer); return; }
      el.textContent = mmss(N.contestLeft());
    }, 1000);
  }

  /* ---------- peringkat ---------- */
  const CATS = [
    ['lv', 'Level', (e) => e.lv * 1e6 + e.tc, (e) => 'Lv ' + e.lv, (e) => fmt(e.tc) + ' ikan'],
    ['tc', 'Total ikan', (e) => e.tc, (e) => PA.fmtFull(e.tc) + ' ikan', (e) => 'Lv ' + e.lv],
    ['dx', 'Koleksi', (e) => e.dx, (e) => e.dx + ' / ' + D.FISH.length, (e) => 'Lv ' + e.lv],
    ['bw', 'Terberat', (e) => e.bw, (e) => (e.bw ? PA.fmtKg(e.bw) : '-'), (e) => (D.FI[e.bf] ? D.FI[e.bf].name : '')],
    ['tr', 'Langka', (e) => e.tr * 1e12 + e.gr * 1e6 + e.ad, (e) => D.RAR[e.tr].name, (e) => `ADMIN ×${e.ad} · GREATEST ×${e.gr}`],
    ['er', 'Total koin', (e) => e.er, (e) => fmt(e.er), (e) => 'Lv ' + e.lv],
  ];
  function fetchLB() {
    if (lbBusy) return; lbBusy = true; lbErr = false;
    N.getLB().then((a) => { lbCache = a; }).catch(() => { lbErr = true; }).then(() => { lbBusy = false; lbAt = Date.now(); if (live() && curSub() === 'top') U.refresh(); });
  }
  function top(r) {
    if (offline(r)) return;
    if (!lbBusy && Date.now() - lbAt > 20000) fetchLB();
    r.appendChild(h('div', { class: 'sub' }, CATS.map(([id, n]) => h('button', { class: 'btn sm' + (cat === id ? ' on' : ''), onclick: () => { cat = id; PA.Audio.play('tab'); U.refresh(); } }, n))));
    if (!lbCache) { r.appendChild(note(lbErr ? 'Gagal memuat peringkat. Coba lagi sebentar lagi.' : 'Memuat peringkat…', lbErr ? 'bad' : 'dim')); return; }
    const C = CATS.find((x) => x[0] === cat), list = h('div', { class: 'list' });
    const rows = lbCache.slice().sort((a, b) => C[2](b) - C[2](a));
    rows.slice(0, 20).forEach((e, i) => list.appendChild(h('div', { class: 'item' + (e.u === N.uid ? ' me' : '') },
      h('div', { class: 'ic rk' }, '#' + (i + 1)),
      h('div', { class: 'grow' }, h('h4', null, e.n + (e.u === N.uid ? ' (kamu)' : '')), h('p', null, C[4](e))),
      h('div', { class: 'act' }, h('b', { class: 'gold' }, C[3](e))))));
    if (!rows.length) list.appendChild(note('Belum ada data. Tangkap ikan dan datamu akan muncul di sini.'));
    r.appendChild(list);
    const my = rows.findIndex((e) => e.u === N.uid);
    r.appendChild(note(my >= 0 ? `Peringkatmu: #${my + 1} dari ${rows.length} pemain. Data diperbarui otomatis tiap beberapa detik setelah kamu menangkap ikan.` : 'Datamu akan muncul setelah menangkap ikan pertama di sesi online.'));
  }

  /* ---------- obrolan ---------- */
  function chatLine(l) {
    return h('div', { class: 'cl' + (l.u === N.uid ? ' me' : ''), 'data-k': l.k }, h('b', null, l.n), ' ', h('span', null, l.m));
  }
  function chat(r) {
    MP.chatOpen = () => live() && curSub() === 'chat';
    if (offline(r)) return;
    const box = h('div', { class: 'chatbox', id: 'ol-chat' });
    N.chat.forEach((l) => box.appendChild(chatLine(l)));
    if (!N.chat.length) box.appendChild(note('Belum ada obrolan. Sapa pemain lain!'));
    const inp = h('input', { type: 'text', id: 'ol-say', maxlength: '120', placeholder: 'Tulis pesan…', autocomplete: 'off', style: 'flex:1;min-width:0' });
    const send = () => {
      const res = N.say(inp.value);
      if (res === true) inp.value = ''; else if (res === 'cepat') U.toast('Pelan-pelan, tunggu sebentar', 'warn');
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    r.appendChild(box);
    r.appendChild(h('div', { class: 'chatrow' }, inp, h('button', { class: 'btn cta', onclick: send }, 'Kirim')));
    r.appendChild(note('Obrolan terlihat oleh semua pemain dan dihapus otomatis setelah beberapa waktu. Jaga sopan santun.'));
    MP.readChat();
    setTimeout(() => { box.scrollTop = box.scrollHeight; }, 0);
  }
  N.on('chat', (arr) => {
    if (!live() || curSub() !== 'chat') return;
    const box = document.getElementById('ol-chat'); if (!box) return;
    const near = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    const have = new Set([...box.querySelectorAll('[data-k]')].map((e) => e.getAttribute('data-k')));
    if (!have.size) box.textContent = '';
    arr.forEach((l) => { if (!have.has(l.k)) box.appendChild(chatLine(l)); });
    while (box.children.length > 60) box.removeChild(box.firstChild);
    if (near) box.scrollTop = box.scrollHeight;
    MP.readChat();
  });

  /* ---------- akun Google & simpanan cloud ---------- */
  function akun(r) {
    const C = PA.Cloud, acc = N.account();
    r.appendChild(h('div', { class: 'sect' }, 'Akun Google · simpanan cloud'));
    if (PA.Ctl && PA.Ctl.pid) r.appendChild(h('div', { class: 'pidbox' }, h('small', null, 'ID Akun'), h('b', { id: 'pid-val' }, PA.Ctl.pid), h('button', { class: 'btn sm', onclick: () => { try { navigator.clipboard.writeText(PA.Ctl.pid).then(() => U.toast('ID disalin', 'good'), () => U.toast('Salin manual: ' + PA.Ctl.pid)); } catch (e) { U.toast('ID: ' + PA.Ctl.pid); } } }, 'Salin')));
    if (!N.configured()) { r.appendChild(note('Server online belum diatur. Atur dulu di tab Server, lalu kamu bisa masuk dengan Google.')); return; }
    if (N.status === 'error') r.appendChild(note(N.error, 'bad'));
    if (acc.signedIn) {
      const nm = acc.name || acc.email || 'Pemain';
      r.appendChild(h('div', { class: 'item me' },
        h('div', { class: 'ic rk' }, (nm.trim()[0] || '?').toUpperCase()),
        h('div', { class: 'grow' }, h('h4', null, nm), h('p', null, acc.email || 'Akun Google')),
        h('div', { class: 'act' }, h('span', { class: 'tag', style: 'color:#6fd1a2' }, 'masuk'))));
      const cls = C.status === 'error' ? 'bad' : C.status === 'ok' ? 'ok' : C.status === 'stale' || C.status === 'conflict' ? 'warn' : 'dim';
      r.appendChild(note(C.statusText(), cls));
      if (C.cloudInfo && C.cloudInfo.i) r.appendChild(note('☁ ' + C.line(C.cloudInfo.i) + ' · disimpan ' + C.agoText(C.cloudInfo.t)));
      r.appendChild(h('div', { class: 'sub' },
        h('button', { class: 'btn sm cta', disabled: N.status !== 'online' || C.status === 'busy', onclick: () => { PA.Audio.play('click'); C.sync('manual').then((x) => { if (x === 'sama' || x === 'kosong') U.toast('Sudah sinkron', 'good'); else if (x === 'unggah') U.toast('Tersimpan ke cloud', 'good'); U.refresh(); }); U.refresh(); } }, 'Sinkron sekarang'),
        h('button', { class: 'btn sm bad', onclick: () => U.ask('Keluar dari akun Google? Progres di perangkat ini tetap ada, tetapi tidak lagi tersinkron sampai kamu masuk lagi.', () => { C.logout().then(() => { U.toast('Sudah keluar', 'warn'); U.refresh(); }); }, { yes: 'Keluar', cls: 'bad' }) }, 'Keluar')));
      r.appendChild(note('Progres disimpan otomatis ke akunmu tiap ±1 menit saat ada perubahan dan saat tab ditutup. Di HP atau PC lain, buka game ini dan masuk dengan akun yang sama, progres dimuat otomatis. Tidak perlu salin kode manual.'));
      const bk = C.backupInfo();
      if (bk) {
        r.appendChild(h('div', { class: 'sect' }, 'Cadangan di perangkat ini'));
        r.appendChild(h('div', { class: 'item' },
          h('div', { class: 'grow' }, h('h4', null, C.line(bk.info)), h('p', null, (bk.why || 'cadangan') + ' · ' + new Date(bk.at).toLocaleString('id-ID')) ),
          h('div', { class: 'act' }, h('button', { class: 'btn sm', onclick: () => U.ask('Kembalikan progres dari cadangan ini? Progres sekarang akan diganti.', () => { if (C.restoreBackup()) { U.toast('Cadangan dipulihkan', 'good'); U.refresh(); } else U.toast('Cadangan tidak bisa dibaca', 'bad'); }, { yes: 'Pulihkan' }) }, 'Pulihkan'))));
        r.appendChild(note('Cadangan dibuat otomatis tepat sebelum progres perangkat ini diganti dengan data cloud.'));
      }
      return;
    }
    r.appendChild(note('Masuk dengan Google supaya progresmu tersimpan di cloud dan bisa dilanjutkan di perangkat lain tanpa backup manual. Yang disimpan: progres game dan nama. Email hanya dipakai untuk login.'));
    const wv = !/^https?:$/.test(location.protocol) || !!window.Capacitor;
    if (wv && PA.Ctl && PA.Ctl.nativeGoogle()) {
      if (N.status !== 'online') { r.appendChild(note(N.status === 'connecting' ? 'Menyambung ke server…' : 'Belum online. Nyalakan online di tab Server dulu.', 'dim')); return; }
      const msg = h('p', { class: 'small bad', id: 'g-err', style: 'line-height:1.4' });
      r.appendChild(h('div', { class: 'sub' }, h('button', { class: 'btn cta', id: 'g-native', onclick: () => { msg.textContent = ''; N.loginNativeGoogle().then((res) => { U.toast('Masuk sebagai ' + (res.email || 'akun Google'), 'good'); PA.Audio.play('unlock'); U.refresh(); }, (e) => { if (!e.cancel) { PA.Audio.play('error'); msg.textContent = N.describeGoogle(e); } }); } }, 'Masuk dengan Google')));
      r.appendChild(msg); return;
    }
    if (wv) { r.appendChild(note('Login Google tidak bisa dipakai di aplikasi APK atau file lokal. Buka game lewat alamat webnya atau pasang sebagai PWA.', 'warn')); return; }
    if (!N.googleEnabled()) {
      r.appendChild(note(N.cfgInfo().authMode !== 'anon' ? 'Login Google butuh mode login anonim (isi apiKey Firebase di tab Server).' : 'Login Google belum diatur di game ini. Isi "Web client ID" Google di bawah (lihat README bagian Login Google).', 'warn'));
      if (N.cfgInfo().authMode === 'anon' && !N.fromDeploy()) {
        const inp = h('input', { type: 'text', id: 'ol-gcid', placeholder: '1234567890-abc.apps.googleusercontent.com', style: 'flex:1;min-width:0;font-size:.8rem', autocomplete: 'off', value: N.cfgInfo().googleClientId || '' });
        r.appendChild(h('div', { class: 'chatrow' }, inp, h('button', { class: 'btn sm cta', onclick: () => { if (N.setGoogleClientId(inp.value)) { U.toast('Client ID disimpan', 'good'); U.refresh(); } else { PA.Audio.play('error'); U.toast('Format Client ID tidak cocok', 'bad'); } } }, 'Simpan')));
      }
      return;
    }
    if (N.status !== 'online') { r.appendChild(note(N.status === 'connecting' ? 'Menyambung ke server…' : 'Belum online. Nyalakan online di tab Server dulu.', 'dim')); return; }
    const gbox = h('div', { id: 'g-btn', style: 'min-height:44px;display:flex;justify-content:center;margin:.4rem 0' });
    const msg = h('p', { class: 'small bad', id: 'g-err', style: 'line-height:1.4' });
    r.appendChild(gbox); r.appendChild(msg);
    N.renderGoogleButton(gbox, (res) => { U.toast('Masuk sebagai ' + (res.email || 'akun Google'), 'good'); PA.Audio.play('unlock'); U.refresh(); },
      (e) => { PA.Audio.play('error'); msg.textContent = N.describeGoogle(e); }).catch((e) => { msg.textContent = N.describeGoogle(e); });
  }

  /* ---------- server ---------- */
  function server(r) {
    const mp = MP.state(), info = N.cfgInfo();
    const sw = (label, desc, on, fn) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, desc && h('small', null, desc)), h('button', { class: 'switch' + (on ? ' on' : ''), 'aria-label': label, onclick: fn }));
    r.appendChild(h('div', { class: 'sect' }, 'Koneksi'));
    if (N.status === 'error') r.appendChild(note(N.error, 'bad'));
    else if (N.status === 'online') r.appendChild(note('Terhubung. Pemain yang membuka game ini dengan server yang sama akan terlihat.', 'ok'));
    else if (!N.configured()) r.appendChild(note('Game ini belum punya server online. Multiplayer memakai Firebase Realtime Database (gratis, tanpa kartu kredit). Ikuti README bagian "Aktifkan multiplayer", lalu tempel kodenya di bawah atau isi js/config.js sebelum deploy.'));
    if (N.configured()) {
      r.appendChild(sw('Online aktif', 'Matikan untuk bermain sendiri tanpa terhubung.', mp.on !== false, () => { if (mp.on !== false) MP.disconnect(); else MP.connect(); U.refresh(); }));
      r.appendChild(sw('Notifikasi tangkapan pemain lain', 'Epic ke atas. ADMIN dan GREATEST selalu diumumkan besar.', mp.toasts !== false, () => { mp.toasts = mp.toasts === false; U.refresh(); }));
      r.appendChild(h('div', { class: 'sub' }, h('button', { class: 'btn sm', onclick: () => { MP.connect(); U.toast('Menyambung ulang…'); } }, 'Sambungkan ulang')));
      r.appendChild(note(`Server: ${info.databaseURL} · login ${info.authMode === 'anon' ? 'anonim' : 'tanpa login'}`));
    }
    if (!N.fromDeploy()) {
      r.appendChild(h('div', { class: 'sect' }, N.configured() ? 'Ganti server' : 'Tempel konfigurasi Firebase'));
      const ta = h('textarea', { id: 'ol-cfg', rows: '5', placeholder: 'const firebaseConfig = {\n  apiKey: "AIza...",\n  databaseURL: "https://nama-default-rtdb.firebasedatabase.app", ...\n};\n\natau cukup alamat databaseURL saja', style: 'width:100%;font-size:.8rem' });
      r.appendChild(ta);
      r.appendChild(h('div', { class: 'sub' },
        h('button', { class: 'btn sm cta', onclick: () => {
          const c = N.parseConfigText(ta.value);
          if (!c) { U.toast('Teks tidak dikenali. Tempel firebaseConfig atau alamat databaseURL.', 'bad'); PA.Audio.play('error'); return; }
          N.saveConfig(c); MP.connect().then(() => U.refresh()); U.toast('Menyambung…'); U.refresh();
        } }, 'Simpan & sambungkan'),
        N.configured() ? h('button', { class: 'btn sm bad', onclick: () => { N.clearConfig(); U.toast('Konfigurasi dihapus', 'warn'); U.refresh(); } }, 'Hapus') : null));
    } else r.appendChild(note('Server diatur oleh pemilik game lewat js/config.js.'));
    r.appendChild(h('div', { class: 'sect' }, 'Privasi'));
    r.appendChild(note('Yang dikirim ke server: nama panggilan, level, lokasi, joran, status memancing, tangkapan langka, data peringkat, dan pesan obrolan. Tidak ada email atau data pribadi. Ganti nama di menu Pengaturan.'));
  }

  function softRefresh(subs) {
    if (!live() || subs.indexOf(curSub()) < 0) return;
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT')) return;
    if (Date.now() - lastRef < 1200) { clearTimeout(rt); rt = setTimeout(() => softRefresh(subs), 1300); return; }
    lastRef = Date.now(); U.refresh();
  }
  N.on('presence', () => softRefresh(['pemain']));
  N.on('feed', () => softRefresh(['pemain']));
  N.on('contest', () => softRefresh(['lomba']));
  N.on('status', () => softRefresh(['pemain', 'lomba', 'top', 'chat', 'akun', 'server']));
  N.on('account', () => softRefresh(['akun']));
  PA.Cloud.on('status', () => softRefresh(['akun']));

  U.registerTab({ id: 'online', n: 'Online', i: 'users', fn: tab, badge: () => MP.unread() }, 'stat');
  U.setSub = (id) => { sub = id; };
})();
