/* ============================================================
   RaDelWish MANIA — Ctl: ID akun unik + kendali jarak jauh dari Admin Panel web
   - ID unik tiap akun (RD-XXXX-XXXX), disimpan di users/<uid> dan pidx/<ID>
   - config/game  : pengaturan global (pengganda, event, pengumuman, pemeliharaan, dll.)
   - bans/<uid>, mutes/<uid> : moderasi
   - cmd/<uid>/<id> : perintah satu kali dari admin (koin, ikan, pesan, dll.)
   Semua lewat Firebase RTDB yang sama dengan multiplayer. Tanpa server tambahan.
   ============================================================ */
(function () {
  'use strict';
  const PA = window.PA, N = PA.Net, G = PA.G, D = PA.D;
  const Ctl = (PA.Ctl = {});
  const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0 O 1 I
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const lget = (k) => { try { return LS && LS.getItem(k); } catch (e) { return null; } };
  const lset = (k, v) => { try { LS && LS.setItem(k, v); } catch (e) { /* abaikan */ } };
  const ev = {}; Ctl.on = (e, f) => ((ev[e] = ev[e] || []).push(f), f);
  const emit = (e, d) => (ev[e] || []).forEach((f) => { try { f(d); } catch (x) { console.error(x); } });

  /* ---------- ID unik ---------- */
  function hash32(s, seed) { let h = 2166136261 ^ seed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0; }
  Ctl.pidFor = function (uid, salt) {
    const a = hash32(String(uid) + '|' + (salt | 0), 0x9e37), b = hash32(String(uid) + '#' + (salt | 0), 0x85eb);
    let out = '', x = a, y = b;
    for (let i = 0; i < 8; i++) { const v = i < 4 ? x : y; out += AL[v & 31]; if (i < 4) x >>>= 5; else y >>>= 5; }
    return 'RD-' + out.slice(0, 4) + '-' + out.slice(4);
  };
  Ctl.pid = lget('pa_pid') || '';
  Ctl.pidOk = (p) => /^RD-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(String(p || ''));
  Ctl.platform = () => (window.Capacitor ? 'apk' : /^https?:$/.test(location.protocol) ? 'web' : 'file');

  async function claimPid() {
    const uid = N.uid; if (!uid) return;
    const cur = await N.api('GET', 'users/' + uid + '/pid').catch(() => null);
    if (Ctl.pidOk(cur)) { Ctl.pid = cur; lset('pa_pid', cur); return; }
    for (let salt = 0; salt < 8; salt++) {
      const p = Ctl.pidFor(uid, salt);
      const owner = await N.api('GET', 'pidx/' + p).catch(() => undefined);
      if (owner === undefined) throw new Error('pidx');
      if (owner && owner !== uid) continue;
      if (!owner) { try { await N.api('PUT', 'pidx/' + p, uid); } catch (e) { continue; } }
      Ctl.pid = p; lset('pa_pid', p); return;
    }
  }
  async function pushUser() {
    const uid = N.uid; if (!uid || !Ctl.pid) return;
    const s = G.state, acc = N.account();
    const b = { pid: Ctl.pid, n: N.cleanName(s.name), lv: Math.max(1, Math.min(9999, s.lvl | 0)), co: Math.max(0, Math.min(9e15, Math.round(s.coins || 0))), g: acc.signedIn ? 1 : 0, b: window.PA_BUILD | 0, pl: Ctl.platform(), t: { '.sv': 'timestamp' } };
    const has = await N.api('GET', 'users/' + uid + '/c').catch(() => null);
    if (!has) b.c = { '.sv': 'timestamp' };
    await N.api('PATCH', 'users/' + uid, b);
  }
  Ctl.registerNow = async function () {
    if (N.status !== 'online' || !N.uid) return false;
    try { await claimPid(); await pushUser(); emit('pid', Ctl.pid); return true; } catch (e) { return false; }
  };

  /* ---------- pengaturan global ---------- */
  const DEF = { luck: 1, speed: 1, xp: 1, coin: 1, mut: 1, adm: 1, great: 1 };
  Ctl.cfg = {};
  function evActive() { const e = Ctl.cfg.ev; return e && e.until > Date.now() ? e : null; }
  const clampM = (v) => Math.max(0.05, Math.min(1000, +v || 1));
  G.rcm = function (k) {
    const c = Ctl.cfg, e = evActive();
    let v = c && c[k] != null ? clampM(c[k]) : 1; if (e && e[k] != null) v *= clampM(e[k]);
    return v;
  };
  Ctl.mults = () => { const o = {}; Object.keys(DEF).forEach((k) => (o[k] = G.rcm(k))); return o; };
  G.forcedWeather = () => (Ctl.cfg.weather && G.WEATHER[Ctl.cfg.weather] ? Ctl.cfg.weather : '');
  Ctl.chatOn = () => Ctl.cfg.chat !== false;
  Ctl.voiceOn = () => Ctl.cfg.voice !== false;
  Ctl.muted = false; Ctl.banned = null;

  /* lewat OTA.restart supaya halaman hasil pembaruan (blob:) tidak jadi halaman error */
  const restart = () => { if (PA.OTA && PA.OTA.restart) PA.OTA.restart(); else location.reload(); };

  /* ---------- lapisan blokir (pemeliharaan / banned / versi) ---------- */
  function block(kind, title, msg, canRetry) {
    let el = document.getElementById('ctl-block');
    if (!el) {
      el = document.createElement('div'); el.id = 'ctl-block'; el.className = 'ctlb';
      el.innerHTML = '<div class="ctlbox px"><h3></h3><p></p><div class="btns"></div></div>';
      document.body.appendChild(el);
    }
    el.dataset.kind = kind; el.hidden = false;
    el.querySelector('h3').textContent = title; el.querySelector('p').textContent = msg;
    const bt = el.querySelector('.btns'); bt.textContent = '';
    if (canRetry) { const b = document.createElement('button'); b.className = 'btn cta'; b.textContent = kind === 'ver' ? 'Muat ulang' : 'Coba lagi'; b.onclick = () => { if (kind === 'ver') { try { PA.OTA && PA.OTA.apply ? PA.OTA.apply() : restart(); } catch (e) { restart(); } } else if (N.status === 'off' || N.status === 'error') N.connect(); else pull(true); }; /* ban memutus sambungan, jadi sambungkan lagi */ bt.appendChild(b); }
  }
  function unblock(kind) { const el = document.getElementById('ctl-block'); if (el && !el.hidden && (!kind || el.dataset.kind === kind)) { el.hidden = true; } }
  Ctl.isBlocked = () => { const el = document.getElementById('ctl-block'); return !!(el && !el.hidden); };

  function toast(m, k) { try { PA.UI.toast(m, k); } catch (e) { /* abaikan */ } }
  function modal(title, text) {
    try { PA.UI.ask(title + '\n\n' + text, null, { noCancel: true, yes: 'OK' }); } catch (e) { toast(text); }
  }

  function applyCfg(c) {
    Ctl.cfg = c && typeof c === 'object' ? c : {};
    const m = Ctl.cfg.maint;
    const boss = !!(PA.Dev && PA.Dev.role() === 'admin'); /* admin tidak ikut terblokir, supaya bisa mematikan pemeliharaan dari dalam game */
    if (m && m.on && !boss) block('maint', 'Sedang pemeliharaan', String(m.msg || 'Game sedang dirapikan admin. Kembali sebentar lagi ya.').slice(0, 300), true);
    else unblock('maint');
    const mb = +Ctl.cfg.minBuild || 0;
    if (mb > (window.PA_BUILD | 0) && !boss) block('ver', 'Perlu pembaruan', 'Versi game ini sudah terlalu lama. Muat ulang untuk memperbarui otomatis.', true);
    else unblock('ver');
    const a = Ctl.cfg.ann;
    if (a && a.id && a.text && (!a.until || a.until > Date.now()) && lget('pa_ann') !== String(a.id)) {
      lset('pa_ann', String(a.id)); modal(String(a.title || 'Pengumuman'), String(a.text).slice(0, 400));
    }
    emit('cfg', Ctl.cfg);
  }

  /* ---------- perintah admin ---------- */
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, +v || 0));
  function applyCmd(c) {
    const s = G.state, a = c.a;
    switch (c.k) {
      case 'coin': { const n = Math.round(num(a, -1e13, 1e13)); if (n >= 0) G.addCoins(n); else s.coins = Math.max(0, s.coins + n); toast('Admin ' + (n >= 0 ? 'memberi ' : 'mengambil ') + PA.fmt(Math.abs(n)) + ' koin', 'good'); return true; }
      case 'sp': { const n = Math.round(num(a, -9999, 9999)); s.sp = Math.max(0, s.sp + n); toast('Admin ' + (n >= 0 ? 'memberi ' : 'mengambil ') + Math.abs(n) + ' poin skill', 'good'); return true; }
      case 'xp': { const n = Math.round(num(a, 0, 1e12)); G.addXp(n); toast('Admin memberi ' + PA.fmt(n) + ' XP', 'good'); return true; }
      case 'msg': { modal('Pesan dari Admin', String(a || '').slice(0, 300)); return true; }
      case 'fish': {
        const f = a && D.FI[a.id]; if (!f) return false;
        const it = G.makeItem(f, a.mut && D.MI && D.MI[a.mut] ? a.mut : null, null);
        if (+a.kg > 0) it.kg = Math.min(1e9, +a.kg);
        const kept = G.keep(it); toast('Admin memberi ikan: ' + f.name + (kept ? '' : ' (tas penuh, dijual)'), 'good'); return true;
      }
      case 'force': { const f = a && D.FI[a.id]; if (!f) return false; G.devForce = { id: f.id, mut: a.mut || null }; toast('Admin: lemparan berikutnya ' + f.name, 'warn'); return true; }
      case 'rod': { if (!D.RI[a] && !(D.RODS || []).some((r) => r.id === a)) return false; if (!s.rods.includes(a)) s.rods.push(a); toast('Admin membuka joran', 'good'); return true; }
      case 'loc': { if (!D.LI[a]) return false; if (!s.locs.includes(a)) s.locs.push(a); toast('Admin membuka lokasi', 'good'); return true; }
      case 'bait': { const id = a && a.id; if (!D.BI[id]) return false; s.baits[id] = (s.baits[id] || 0) + Math.round(num(a.n, 1, 9999)); toast('Admin memberi umpan', 'good'); return true; }
      case 'name': { s.name = N.cleanName(a); return true; }
      case 'role': if (PA.Dev) PA.Dev.refresh(); return true; /* hak developer/admin akun ini berubah */
      case 'kick': if (!(c.t && N.now() - c.t > 120000)) setTimeout(restart, 600); return true; /* perintah basi diabaikan */
      default: return false;
    }
  }
  let pulling = false;
  async function pullCmds() {
    if (!N.uid || N.status !== 'online') return;
    const j = await N.api('GET', 'cmd/' + N.uid).catch(() => null);
    if (!j || typeof j !== 'object') return;
    const ids = Object.keys(j).sort((x, y) => (j[x].t || 0) - (j[y].t || 0));
    let did = false;
    for (const id of ids) {
      const c = j[id];
      let ok = false; try { ok = c && typeof c === 'object' && applyCmd(c); } catch (e) { console.error(e); }
      if (ok) did = true;
      await N.api('DELETE', 'cmd/' + N.uid + '/' + id).catch(() => {});
    }
    if (did) { try { G.save(); PA.UI.refresh && PA.UI.refresh(); } catch (e) { /* abaikan */ } }
  }

  /* ---------- tarik pengaturan, ban, bisu, perintah ---------- */
  async function pull(force) {
    if (pulling && !force) return; pulling = true;
    try {
      if (N.status !== 'online' || !N.uid) return;
      const [cfg, ban, mute] = await Promise.all([
        N.api('GET', 'config/game').catch(() => undefined),
        N.api('GET', 'bans/' + N.uid).catch(() => undefined),
        N.api('GET', 'mutes/' + N.uid).catch(() => undefined)]);
      if (cfg !== undefined) applyCfg(cfg);
      if (ban !== undefined) {
        if (ban && (!ban.until || ban.until > Date.now())) {
          Ctl.banned = ban;
          block('ban', 'Akun dibatasi', 'Akun kamu dibatasi oleh admin' + (ban.r ? ': ' + String(ban.r).slice(0, 160) : '.') + (ban.until ? ' Sampai ' + new Date(ban.until).toLocaleString('id-ID') + '.' : '') + ' ID akun: ' + (Ctl.pid || '-'), true);
          try { N.disconnect(); } catch (e) { /* abaikan */ }
        } else { if (Ctl.banned) unblock('ban'); Ctl.banned = null; }
      }
      if (mute !== undefined) Ctl.muted = !!(mute && (!mute.until || mute.until > Date.now()));
      await pullCmds();
    } finally { pulling = false; }
  }
  Ctl.pull = pull;
  Ctl.reapply = () => applyCfg(Ctl.cfg);

  /* chat dibatasi bila admin menutup chat atau akun dibisukan */
  const say0 = N.say;
  N.say = function (text, loc) {
    if (Ctl.muted) { toast('Kamu sedang dibisukan oleh admin', 'bad'); return 'bisu'; }
    if (!Ctl.chatOn()) { toast('Obrolan sedang ditutup admin', 'warn'); return 'tutup'; }
    return say0.call(N, text, loc);
  };

  /* ---------- Google native untuk APK ---------- */
  Ctl.nativeGoogle = () => { try { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.FirebaseAuthentication || null; } catch (e) { return null; } };
  N.loginNativeGoogle = async function () {
    const P = Ctl.nativeGoogle(); if (!P) throw new Error('Plugin login Google tidak ada di aplikasi ini.');
    let r;
    try { r = await P.signInWithGoogle(); } catch (e) { const m = String((e && (e.message || e.code)) || e); if (/cancel|dismiss|12501|no credential/i.test(m)) { const x = new Error('Login dibatalkan.'); x.cancel = true; throw x; } throw new Error(m); }
    const idt = r && r.credential && r.credential.idToken;
    if (!idt) throw new Error('Google tidak mengembalikan token. Cek SHA-1 keystore & google-services.json di Firebase.');
    return N.loginGoogle(idt);
  };

  /* ---------- siklus ---------- */
  let timer = 0;
  function start() {
    if (timer) return;
    Ctl.registerNow().then(() => pull(true));
    timer = setInterval(() => { pull(); }, 25000);
    setInterval(() => { if (N.status === 'online' && Ctl.pid) pushUser().catch(() => {}); }, 120000);
  }
  function stop() { clearInterval(timer); timer = 0; }
  N.on('status', (s) => { if (s === 'online') start(); else stop(); });
  N.on('account', () => { if (N.status === 'online') Ctl.registerNow(); });
  if (N.status === 'online') start();
})();
