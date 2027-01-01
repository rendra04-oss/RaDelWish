'use strict';
/* ============================================================
   RADELWISH MANIA — simpanan cloud untuk akun Google
   Progres disimpan di Firebase (saves/<uid>) setiap beberapa menit dan saat
   tab ditutup/disembunyikan, lalu dimuat otomatis di perangkat lain.
   Aturan keamanan data (jangan sampai progres hilang):
   - Tidak pernah menimpa diam-diam bila cloud dan perangkat sama-sama berubah:
     pemain diminta memilih.
   - Sebelum progres lokal diganti, salinannya disimpan di localStorage
     ("radelwish.backup"). Sebelum cloud ditimpa, salinannya disimpan di saves_bak/<uid>.
   - Pengaturan suara/tampilan tetap milik perangkat, tidak ikut tertimpa.
   ============================================================ */
PA.Cloud = (function () {
  const C = {}, G = PA.G, N = PA.Net;
  const ev = {};
  C.on = (e, f) => ((ev[e] = ev[e] || []).push(f), f);
  const emit = (e, d) => (ev[e] || []).forEach((f) => { try { f(d); } catch (x) { console.error(x); } });
  const BK = 'radelwish.backup.v2';
  const UP_GAP = 60000, TICK = 15000, MAX_LEN = 3000000;
  const S = () => G.state;
  const U = () => PA.UI;
  const toast = (m, k) => { try { U().toast(m, k); } catch (e) { /* UI belum siap */ } };

  C.status = 'off';   // off | offline | ok | pending | busy | conflict | stale | error
  C.error = '';
  C.lastOk = 0;       // waktu lokal sinkron terakhir yang berhasil
  C.cloudInfo = null; // ringkasan simpanan cloud terakhir yang diketahui
  let busy = false, queued = '', paused = false, dialogOpen = false, lastCheck = 0;

  function setStatus(s, err) {
    if (C.status === s && C.error === (err || '')) return;
    C.status = s; C.error = err || ''; emit('status', s);
  }

  /* ---------- ringkasan & tanda tangan state ---------- */
  const dexN = (s) => Object.keys(s.dex || {}).length;
  const skillsN = (s) => { let n = 0; for (const k in s.skills || {}) n += s.skills[k] | 0; return n; };
  C.info = function (s) {
    s = s || S();
    return { lv: s.lvl | 0, c: Math.round(+s.coins || 0), tc: (s.stats && s.stats.catches) | 0, dx: dexN(s), st: s.stars | 0 };
  };
  // Berubah bila ada kemajuan yang berarti. Dipakai untuk memutuskan perlu unggah atau tidak.
  function sig(s) {
    s = s || S();
    return [s.lvl, s.xp | 0, s.stars | 0, s.stats.catches | 0, dexN(s), Math.round(s.coins || 0), (s.bag || []).length, (s.aq || []).length, (s.rods || []).length, (s.locs || []).length, skillsN(s), s.rod, s.loc, s.name].join(':');
  }
  C.sig = sig;
  function isFresh(s) {
    s = s || S();
    return !(s.stats && s.stats.catches) && s.lvl === 1 && !(s.xp | 0) && !dexN(s) && (s.rods || []).length <= 1 && !(s.stars | 0);
  }
  const meta = () => { const m = S().cloud; return m && m.uid === N.uid && typeof m.t === 'number' ? m : null; };

  /* ---------- cadangan lokal ---------- */
  function backup(why) {
    try { localStorage.setItem(BK, JSON.stringify({ at: Date.now(), why, info: C.info(), state: S() })); return true; } catch (e) { return false; }
  }
  C.backupInfo = function () {
    try { const b = JSON.parse(localStorage.getItem(BK)); return b && b.state ? { at: b.at, why: b.why, info: b.info } : null; } catch (e) { return null; }
  };
  C.restoreBackup = function () {
    try {
      const b = JSON.parse(localStorage.getItem(BK));
      if (!b || !b.state) return false;
      const cur = S().set;
      const cl = S().cloud;
      if (!G.importState(b.state)) return false;
      Object.assign(S().set, cur);
      if (cl) S().cloud = cl;
      G.save(); afterApply();
      return true;
    } catch (e) { return false; }
  };
  function afterApply() { try { U().afterReset(); } catch (e) { /* UI belum siap */ } }

  /* ---------- teks ---------- */
  const ago = (t) => { const s = Math.max(0, Math.round((N.now() - t) / 1000)); return s < 60 ? 'baru saja' : s < 5400 ? Math.round(s / 60) + ' menit lalu' : s < 172800 ? Math.round(s / 3600) + ' jam lalu' : Math.round(s / 86400) + ' hari lalu'; };
  const line = (i) => `Lv ${i.lv || 1} · ${PA.fmt(i.tc || 0)} ikan · ${i.dx || 0} koleksi · ${PA.fmt(i.c || 0)} koin`;
  C.line = line;
  C.agoText = ago;

  function ask(node, yes, no, opt) {
    return new Promise((res) => {
      dialogOpen = true;
      U().ask(node, () => { dialogOpen = false; res(true); }, Object.assign({ no, onNo: () => { dialogOpen = false; res(false); }, yes }, opt || {}));
    });
  }
  const span = (...a) => PA.UI.h('span', null, ...a);

  /* ---------- operasi ---------- */
  async function upload(replacing) {
    const s = S(), sg = sig(s);
    const copy = Object.assign({}, s); delete copy.cloud;
    const data = JSON.stringify(copy);
    if (data.length > MAX_LEN) throw new Error('Simpanan terlalu besar untuk cloud');
    if (replacing) {
      try { const old = await N.cloudGet(); if (old) await N.api('PUT', 'saves_bak/' + N.uid, { t: old.t, i: old.i || {}, n: old.n || '', d: old.d, at: { '.sv': 'timestamp' } }); } catch (e) { /* cadangan gagal tidak menghentikan unggah */ }
    }
    const t = await N.cloudPut(C.info(s), s.name, data);
    S().cloud = { uid: N.uid, t, sig: sg };
    C.cloudInfo = { t, i: C.info(s) };
    G.save();
    return t;
  }
  async function download() {
    const j = await N.cloudGet();
    if (!j) throw new Error('Simpanan cloud kosong');
    let obj; try { obj = JSON.parse(j.d); } catch (e) { throw new Error('Data cloud rusak'); }
    if (!obj || obj.v !== 1 || !obj.rods) throw new Error('Data cloud tidak valid');
    backup('sebelum memuat dari cloud');
    const oldSet = S().set;
    if (!G.importState(obj)) throw new Error('Data cloud tidak valid');
    Object.assign(S().set, oldSet);
    S().seenTut = true;
    S().cloud = { uid: N.uid, t: j.t, sig: sig(S()) };
    C.cloudInfo = { t: j.t, i: j.i || C.info() };
    G.save(); afterApply();
    return j.t;
  }

  async function run(reason) {
    const m = await N.cloudMeta();
    lastCheck = Date.now();
    const s = S(), cm = meta(), fresh = isFresh(s), mySig = sig(s);
    C.cloudInfo = m ? { t: m.t, i: m.i } : null;
    if (!m) {
      if (fresh) { setStatus('ok'); return 'kosong'; }
      await upload(false); return 'unggah';
    }
    if (fresh) { await download(); toast('Progres dimuat dari akun Google', 'good'); return 'unduh'; }
    if (cm && cm.t === m.t) {
      if (mySig !== cm.sig) { await upload(false); return 'unggah'; }
      return 'sama';
    }
    // cloud berbeda dari sinkron terakhir perangkat ini
    if (cm && mySig === cm.sig) {
      if (reason === 'visible' || reason === 'tick' || reason === 'hide') {
        if (dialogOpen) return 'dialog';
        const ok = await ask(span('Ada progres lebih baru dari perangkat lain.', PA.UI.h('br'), '☁ ' + line(m.i) + ' · ' + ago(m.t), PA.UI.h('br'), 'Muat sekarang?'), 'Muat', 'Nanti');
        if (!ok) { paused = true; setStatus('stale'); return 'tunda'; }
      }
      await download(); toast('Progres terbaru dimuat dari cloud', 'good'); return 'unduh';
    }
    // dua sisi berubah (atau perangkat ini belum pernah sinkron dengan akun ini)
    if (dialogOpen) return 'dialog';
    setStatus('conflict');
    const useCloud = await ask(
      span('Progres di akun Google berbeda dengan di perangkat ini.', PA.UI.h('br'), PA.UI.h('br'),
        '☁ Cloud: ' + line(m.i), PA.UI.h('br'), '  disimpan ' + ago(m.t), PA.UI.h('br'),
        '📱 Perangkat ini: ' + line(C.info(s)), PA.UI.h('br'), PA.UI.h('br'),
        'Pilih yang dipakai. Yang tidak dipilih akan tertimpa (salinannya disimpan otomatis).'),
      'Pakai cloud', 'Pakai perangkat ini', { noCancel: false });
    if (useCloud) { await download(); toast('Progres dari cloud dipakai', 'good'); return 'unduh'; }
    await upload(true); toast('Progres perangkat ini disimpan ke cloud', 'good'); return 'unggah';
  }

  C.sync = async function (reason) {
    reason = reason || 'manual';
    if (!N.isGoogle()) { setStatus('off'); return false; }
    if (N.status !== 'online') { setStatus('offline'); return false; }
    if (busy) { queued = queued || reason; return false; }
    if (paused && reason !== 'manual' && reason !== 'login') return false;
    if (reason === 'manual' || reason === 'login') paused = false;
    busy = true; setStatus('busy');
    let res = false;
    try {
      const r = await run(reason);
      res = r;
      C.lastOk = Date.now();
      if (C.status === 'busy' || C.status === 'conflict') setStatus(paused ? 'stale' : 'ok');
    } catch (e) {
      const m = e && e.status === 401 || e && e.status === 403 ? 'Aturan database menolak simpanan cloud. Tempel firebase-rules.json terbaru (README).' : (e && e.message) || 'gagal';
      setStatus('error', /^HTTP|Abort/i.test(m) ? 'Tidak bisa menjangkau server. Akan dicoba lagi.' : m);
    } finally {
      busy = false;
      if (queued) { const q = queued; queued = ''; setTimeout(() => C.sync(q), 400); }
    }
    return res;
  };

  /* ---------- pemicu otomatis ---------- */
  function tick() {
    if (!N.isGoogle()) { if (C.status !== 'off') setStatus('off'); return; }
    if (N.status !== 'online') { if (!busy) setStatus('offline'); return; }
    if (dialogOpen && document.getElementById('dlg') && document.getElementById('dlg').hidden) dialogOpen = false; // dialog tergantikan
    if (busy || paused || dialogOpen) return;
    const cm = meta();
    if (!cm) { if (C.status === 'off' || C.status === 'offline' || (!isFresh() && Date.now() - (C.lastOk || 0) > UP_GAP)) C.sync('start'); return; }
    const dirty = sig(S()) !== cm.sig;
    if (dirty && C.status === 'ok') setStatus('pending');
    if (dirty && Date.now() - (C.lastOk || 0) > UP_GAP) C.sync('tick');
    else if (!dirty && Date.now() - lastCheck > 180000) C.sync('visible'); // cek perubahan dari perangkat lain
  }

  C.init = function () {
    N.on('status', (s) => {
      if (s === 'online' && N.isGoogle()) C.sync('start');
      else if (s !== 'online') setStatus(N.isGoogle() ? 'offline' : 'off');
    });
    N.on('account', () => {
      if (!N.isGoogle()) { setStatus('off'); paused = false; } else if (N.status === 'online') C.sync('login');
      emit('account', N.account());
    });
    N.on('sessionLost', () => toast('Sesi Google berakhir. Masuk lagi di menu Online > Akun.', 'warn'));
    setInterval(tick, TICK);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (N.isGoogle() && N.status === 'online' && sig(S()) !== (meta() || {}).sig) { try { G.save(); } catch (e) { /* abaikan */ } C.sync('hide'); } }
      else if (N.isGoogle() && N.status === 'online' && Date.now() - lastCheck > 20000) C.sync('visible');
    });
    setStatus(N.isGoogle() ? 'offline' : 'off');
  };
  C.logout = async function () {
    if (N.isGoogle() && N.status === 'online' && !busy && meta() && sig(S()) !== meta().sig) { try { await upload(false); } catch (e) { /* tetap keluar */ } }
    await N.logout();
    delete S().cloud; G.save();
    setStatus('off'); paused = false; C.cloudInfo = null;
  };
  C.statusText = function () {
    switch (C.status) {
      case 'ok': return 'Tersimpan di cloud' + (C.lastOk ? ' · dicek ' + ago(C.lastOk + (N.now() - Date.now())) : '');
      case 'pending': return 'Ada perubahan, akan disimpan otomatis';
      case 'busy': return 'Menyinkronkan…';
      case 'conflict': return 'Menunggu pilihanmu';
      case 'stale': return 'Cloud punya progres lebih baru. Tekan Sinkron untuk memuat.';
      case 'offline': return 'Menunggu koneksi online';
      case 'error': return C.error || 'Gagal sinkron';
      default: return 'Belum masuk';
    }
  };
  return C;
})();
