'use strict';
/* ============================================================
   RADELWISH MANIA — klien online ringan
   Firebase Realtime Database lewat REST + Server-Sent Events (tanpa library).
   Data: presence (siapa online), feed (tangkapan langka), chat, lb (peringkat),
   contest (lomba 10 menit). Semua teks dari pemain lain hanya disisipkan
   lewat textContent, tidak pernah innerHTML.
   ============================================================ */
PA.Net = (function () {
  const N = {};
  const ev = {};
  N.on = (e, f) => ((ev[e] = ev[e] || []).push(f), f);
  const emit = (e, d) => (ev[e] || []).forEach((f) => { try { f(d); } catch (x) { console.error(x); } });

  const LS_CFG = 'radelwish.net.cfg', LS_AUTH = 'radelwish.net.auth', LS_UID = 'radelwish.net.uid';
  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan */ } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } };
  const SV = { '.sv': 'timestamp' };
  const HEARTBEAT = 12000, STALE = 45000, JUNK = 300000;
  N.CONTEST_MS = 600000;

  N.status = 'off'; // off | connecting | online | error
  N.error = '';
  N.uid = null;
  N.players = [];   // pemain lain yang online (segar)
  N.feed = [];      // tangkapan terbaru (lama ke baru)
  N.chat = [];      // chat terbaru (lama ke baru)
  N.unread = 0;
  N.contest = { cid: 0, entries: [] };

  let cfg = readCfg(), auth = null, skew = 0, want = false, retryT = 0, retryN = 0;
  const streams = new Set();
  const timers = [];
  let me = { n: 'Pemancing', lv: 1, loc: 'danau', rod: 'bambu', st: 'idle' };
  let startTs = 0;

  /* ---------- konfigurasi ---------- */
  function readCfg() {
    const fallback = {
      databaseURL: 'https://radelwish-mania-default-rtdb.asia-southeast1.firebasedatabase.app',
      apiKey: 'AIzaSyDge1Y5_XTiTcoOfHqMrf6ME3AlU4YlLvI',
      authMode: 'anon',
      googleClientId: '514086265223-b1227b63767336110858.apps.googleusercontent.com'
    };
    const d = Object.assign({}, fallback, window.PA_NET || {}), o = lsGet(LS_CFG) || {};
    const c = { databaseURL: String(d.databaseURL || '').trim(), apiKey: String(d.apiKey || '').trim(), authMode: d.authMode || '', googleClientId: String(d.googleClientId || '').trim(),
      authURL: d.authURL || 'https://identitytoolkit.googleapis.com', tokenURL: d.tokenURL || 'https://securetoken.googleapis.com' };
    if (!c.databaseURL && o.databaseURL) { c.databaseURL = o.databaseURL; c.apiKey = o.apiKey || ''; c.authMode = o.authMode || ''; c.googleClientId = o.googleClientId || ''; }
    if (!c.googleClientId && o.googleClientId) c.googleClientId = o.googleClientId;
    c.databaseURL = c.databaseURL.replace(/\/+$/, '');
    if (!c.authMode) c.authMode = c.apiKey ? 'anon' : 'none';
    return c;
  }
  N.configured = () => /^https?:\/\/[^\s/]+$/.test(cfg.databaseURL) && (cfg.authMode === 'none' || !!cfg.apiKey);
  N.fromDeploy = () => !!(cfg.databaseURL && cfg.apiKey);
  N.cfgInfo = () => ({ databaseURL: cfg.databaseURL, authMode: cfg.authMode, hasKey: !!cfg.apiKey, googleClientId: cfg.googleClientId });

  // Terima teks tempelan dari konsol Firebase (kode firebaseConfig atau hanya alamat database).
  N.parseConfigText = function (text) {
    text = String(text || '');
    const pick = (k) => { const m = text.match(new RegExp('["\']?' + k + '["\']?\\s*[:=]\\s*["\']([^"\']+)["\']')); return m ? m[1].trim() : ''; };
    let databaseURL = pick('databaseURL'), apiKey = pick('apiKey');
    if (!databaseURL) { const m = text.match(/https?:\/\/[^\s"'<>]+/); if (m) databaseURL = m[0]; }
    databaseURL = databaseURL.replace(/\/+$/, '');
    const mm = databaseURL.match(/^(https?:\/\/[^\s/?#]+)/); databaseURL = mm ? mm[1] : '';
    if (!databaseURL) return null;
    const gm = text.match(/[0-9]{6,}-[a-z0-9]+\.apps\.googleusercontent\.com/i);
    return { databaseURL, apiKey, authMode: apiKey ? 'anon' : 'none', googleClientId: pick('googleClientId') || (gm ? gm[0] : '') };
  };
  N.saveConfig = function (c) {
    if (!c) return false;
    lsSet(LS_CFG, c); lsDel(LS_AUTH); cfg = readCfg(); return true;
  };
  N.clearConfig = function () { lsDel(LS_CFG); lsDel(LS_AUTH); N.disconnect(); cfg = readCfg(); setStatus('off'); };

  /* ---------- util ---------- */
  const randId = (n) => { let s = ''; const a = 'abcdefghijklmnopqrstuvwxyz0123456789'; for (let i = 0; i < n; i++) s += a[(Math.random() * a.length) | 0]; return s; };
  const qs = (o) => Object.keys(o).filter((k) => o[k] != null).map((k) => k + '=' + encodeURIComponent(o[k])).join('&');
  N.now = () => Date.now() + skew;
  N.cleanName = (s) => { s = String(s == null ? '' : s).replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16); return s || 'Pemancing'; };
  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const num = (v, lo, hi) => { v = +v; return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };
  function setStatus(s, err) {
    if (N.status === s && N.error === (err || '')) return;
    N.status = s; N.error = err || ''; emit('status', s);
  }

  /* ---------- auth ---------- */
  async function post(urlStr, body, form) {
    const r = await fetch(urlStr, { method: 'POST', headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' }, body });
    let j = {}; try { j = await r.json(); } catch (e) { /* kosong */ }
    if (!r.ok) { const e = new Error((j.error && (j.error.message || j.error)) || 'HTTP ' + r.status); e.status = r.status; e.auth = true; throw e; }
    return j;
  }
  async function signUpAnon() {
    const j = await post(cfg.authURL + '/v1/accounts:signUp?key=' + encodeURIComponent(cfg.apiKey), JSON.stringify({ returnSecureToken: true }));
    auth = { key: cfg.apiKey, uid: j.localId, idToken: j.idToken, refreshToken: j.refreshToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000 };
    lsSet(LS_AUTH, auth);
  }
  async function refreshAuth() {
    try {
      const j = await post(cfg.tokenURL + '/v1/token?key=' + encodeURIComponent(cfg.apiKey), 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(auth.refreshToken), true);
      auth = { key: cfg.apiKey, uid: j.user_id || auth.uid, idToken: j.id_token, refreshToken: j.refresh_token || auth.refreshToken, exp: Date.now() + (+j.expires_in || 3600) * 1000, google: auth.google };
      lsSet(LS_AUTH, auth);
    } catch (e) {
      if (!e.status || e.status >= 500) throw e;
      const was = auth && auth.google; lsDel(LS_AUTH); await signUpAnon();
      if (was) { emit('account', N.account()); emit('sessionLost', true); }
    }
  }
  async function signIn() {
    if (cfg.authMode === 'none') {
      let u = lsGet(LS_UID); if (typeof u !== 'string' || u.length < 12) { u = randId(20); lsSet(LS_UID, u); }
      auth = { uid: u, idToken: null, exp: Infinity }; N.uid = u; return;
    }
    const saved = lsGet(LS_AUTH);
    if (saved && saved.key === cfg.apiKey && saved.refreshToken && saved.uid) { auth = saved; if (auth.exp - Date.now() < 120000) await refreshAuth(); }
    else await signUpAnon();
    N.uid = auth.uid;
  }

  /* ---------- akun Google (Firebase Auth lewat REST + Google Identity Services) ---------- */
  N.googleEnabled = () => cfg.authMode === 'anon' && !!cfg.googleClientId && !!cfg.apiKey;
  N.account = () => { const a = auth || lsGet(LS_AUTH); return a && a.google && a.key === cfg.apiKey ? { signedIn: true, email: a.google.email || '', name: a.google.name || '', uid: a.uid } : { signedIn: false, uid: a ? a.uid : null }; };
  N.loginGoogle = async function (idToken) {
    if (cfg.authMode !== 'anon' || !cfg.apiKey) throw new Error('Login Google butuh apiKey Firebase.');
    if (!auth || !auth.refreshToken) await signIn();
    const origin = /^https?:/.test(location.origin) ? location.origin : 'http://localhost';
    const req = (link) => post(cfg.authURL + '/v1/accounts:signInWithIdp?key=' + encodeURIComponent(cfg.apiKey),
      JSON.stringify(Object.assign({ postBody: 'id_token=' + encodeURIComponent(idToken) + '&providerId=google.com', requestUri: origin, returnIdpCredential: true, returnSecureToken: true }, link && auth && auth.idToken ? { idToken: auth.idToken } : {})));
    let j, linked = true;
    try { j = await req(true); } catch (e) {
      if (/FEDERATED_USER_ID_ALREADY_LINKED|CREDENTIAL_ALREADY_IN_USE|EMAIL_EXISTS/.test(e.message)) { linked = false; j = await req(false); } else throw e;
    }
    const wasOn = want || N.status === 'online';
    if (wasOn) N.disconnect();
    auth = { key: cfg.apiKey, uid: j.localId, idToken: j.idToken, refreshToken: j.refreshToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000, google: { email: String(j.email || '').slice(0, 80), name: String(j.displayName || '').slice(0, 40) } };
    lsSet(LS_AUTH, auth); N.uid = auth.uid;
    emit('account', N.account());
    if (wasOn) await N.connect();
    return { uid: auth.uid, linked, email: auth.google.email };
  };
  N.logout = async function () {
    const wasOn = want || N.status === 'online';
    if (wasOn) N.disconnect();
    try { if (window.google && window.google.accounts) google.accounts.id.disableAutoSelect(); } catch (e) { /* abaikan */ }
    lsDel(LS_AUTH); auth = null; N.uid = null;
    emit('account', N.account());
    if (wasOn) await N.connect();
  };
  N.describeGoogle = function (e) {
    const m = String((e && e.message) || e);
    if (/OPERATION_NOT_ALLOWED/.test(m)) return 'Login Google belum diaktifkan. Firebase Console > Authentication > Sign-in method > Google > Enable.';
    if (/INVALID_IDP_RESPONSE|audience|INVALID_CREDENTIAL/i.test(m)) return 'Client ID Google tidak cocok dengan project Firebase. Pakai "Web client ID" dari Authentication > Google.';
    if (/TOKEN_EXPIRED|expired/i.test(m)) return 'Login kedaluwarsa. Coba lagi.';
    if (/timeout|Tidak bisa memuat/i.test(m)) return 'Tidak bisa memuat Google Sign-In. Cek koneksi atau pemblokir iklan.';
    if (/API_KEY|API key/i.test(m)) return 'API key Firebase tidak valid.';
    return 'Login Google gagal: ' + m.slice(0, 80);
  };

  /* ---------- simpanan cloud (saves/<uid>, hanya akun Google) ---------- */
  N.isGoogle = () => !!N.account().signedIn;
  N.setGoogleClientId = function (id) {
    id = String(id || '').trim();
    if (id && !/^[0-9]{6,}-[a-z0-9]+\.apps\.googleusercontent\.com$/i.test(id)) return false;
    const o = lsGet(LS_CFG) || {}; o.googleClientId = id; lsSet(LS_CFG, o); cfg = readCfg(); emit('account', N.account()); return true;
  };
  N.cloudMeta = async function () {
    const [t, i] = await Promise.all([api('GET', 'saves/' + N.uid + '/t'), api('GET', 'saves/' + N.uid + '/i')]);
    return typeof t === 'number' ? { t, i: i && typeof i === 'object' ? i : {} } : null;
  };
  N.cloudGet = async function () {
    const j = await api('GET', 'saves/' + N.uid);
    return j && typeof j === 'object' && typeof j.d === 'string' && typeof j.t === 'number' ? j : null;
  };
  N.cloudPut = async function (info, name, data) {
    const body = { t: SV, i: info, n: String(name || '').slice(0, 16), d: data };
    const j = await api('PUT', 'saves/' + N.uid, body, undefined, { keepalive: data.length < 56000 });
    if (j && typeof j.t === 'number') return j.t;
    const t = await api('GET', 'saves/' + N.uid + '/t');
    return typeof t === 'number' ? t : N.now();
  };
  N.reconnect = function () { N.disconnect(); return N.connect(); };
  let gisP = null;
  N.loadGIS = function () {
    if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve();
    if (gisP) return gisP;
    gisP = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
      const to = setTimeout(() => { gisP = null; rej(new Error('timeout')); }, 10000);
      s.onload = () => { clearTimeout(to); res(); };
      s.onerror = () => { clearTimeout(to); gisP = null; rej(new Error('Tidak bisa memuat Google Sign-In.')); };
      document.head.appendChild(s);
    });
    return gisP;
  };
  let gisCb = null, gisInitFor = '';
  function nativeGooglePlugin() {
    try {
      const C = window.Capacitor;
      if (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.FirebaseAuthentication) {
        return C.Plugins.FirebaseAuthentication;
      }
    } catch (e) { /* abaikan */ }
    return null;
  }
  N.renderGoogleButton = async function (box, onDone, onError) {
    const nat = nativeGooglePlugin();
    if (nat) {
      // Di APK Capacitor Android: pakai plugin native FirebaseAuthentication (bukan popup web GIS yang diblokir WebView)
      box.innerHTML = '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn cta';
      btn.style.cssText = 'width:100%;max-width:260px;justify-content:center;gap:.5rem;padding:.55rem 1rem;font-weight:900;display:inline-flex;align-items:center;';
      btn.textContent = 'Login dengan Google';
      btn.onclick = async () => {
        btn.disabled = true;
        const old = btn.textContent;
        btn.textContent = 'Membuka Google…';
        try {
          const res = await nat.signInWithGoogle({ useCredentialManager: false });
          const tok = res && res.credential && res.credential.idToken;
          if (!tok) throw new Error('Token Google kosong (cek SHA-1 keystore & google-services.json).');
          const out = await N.loginGoogle(tok);
          onDone && onDone(out);
        } catch (e) {
          onError && onError(e);
        } finally {
          btn.disabled = false;
          btn.textContent = old;
        }
      };
      box.appendChild(btn);
      return;
    }
    await N.loadGIS();
    gisCb = (resp) => { N.loginGoogle(resp.credential).then(onDone, (e) => onError && onError(e)); };
    if (gisInitFor !== cfg.googleClientId) {
      google.accounts.id.initialize({ client_id: cfg.googleClientId, auto_select: false, cancel_on_tap_outside: true, ux_mode: 'popup', callback: (resp) => gisCb && gisCb(resp) });
      gisInitFor = cfg.googleClientId;
    }
    google.accounts.id.renderButton(box, { type: 'standard', theme: 'filled_black', size: 'large', text: 'signin_with', shape: 'rectangular', logo_alignment: 'left', width: Math.min(280, Math.max(200, box.clientWidth || 260)) });
  };

  /* ---------- REST ---------- */
  function url(path, q) {
    q = Object.assign({}, q); if (auth && auth.idToken) q.auth = auth.idToken;
    const s = qs(q);
    return cfg.databaseURL + '/' + path + '.json' + (s ? '?' + s : '');
  }
  async function api(method, path, body, q, opt) {
    opt = opt || {};
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(url(path, q), { method, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal, keepalive: !!opt.keepalive });
      if (r.status === 401 && !opt.retry && cfg.authMode === 'anon') { await refreshAuth(); return api(method, path, body, q, Object.assign({}, opt, { retry: true })); }
      if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; try { e.body = (await r.text()).slice(0, 200); } catch (x) { /* kosong */ } throw e; }
      return await r.json();
    } finally { clearTimeout(tm); }
  }
  N.api = api;

  /* ---------- sambungan hemat ----------
     Browser hanya membolehkan ±6 sambungan bersamaan ke satu server (HTTP/1.1). Kalau semuanya
     dipakai stream "dengarkan terus", kiriman data lain (presence, sinyal voice) antre selamanya.
     Saat voice room aktif, stream yang tidak mendesak (feed, lomba) diganti ambil berkala. */
  let lite = false;
  const soft = new Set();
  function softStream(path, q, onTree, every) {
    const s = { inner: null, timer: 0, busy: false, closed: false };
    const halt = () => { clearInterval(s.timer); s.timer = 0; if (s.inner) { s.inner.close(); s.inner = null; } };
    const pull = () => {
      if (s.busy || s.closed || !lite) return;
      s.busy = true;
      api('GET', path, undefined, q).then((t) => { if (!s.closed && lite) onTree(t); }).catch(() => {}).then(() => { s.busy = false; });
    };
    s.apply = () => {
      if (s.closed) return;
      halt();
      if (lite) { s.timer = setInterval(pull, every); pull(); } else s.inner = stream(path, q, onTree);
    };
    s.close = () => { s.closed = true; halt(); soft.delete(s); };
    soft.add(s); s.apply();
    return s;
  }
  N.lite = function (on) { on = !!on; if (on === lite) return; lite = on; soft.forEach((s) => s.apply()); };
  N.isLite = () => lite;

  /* ---------- pohon data dari stream ---------- */
  function setAt(root, path, val) {
    const parts = String(path).split('/').filter(Boolean);
    if (!parts.length) return val;
    if (!root || typeof root !== 'object') root = {};
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) { const k = parts[i]; if (!cur[k] || typeof cur[k] !== 'object') cur[k] = {}; cur = cur[k]; }
    const last = parts[parts.length - 1];
    if (val === null || val === undefined) delete cur[last]; else cur[last] = val;
    return root;
  }
  N._setAt = setAt;

  function stream(path, q, onTree) {
    const s = { tree: null, es: null, closed: false, fails: 0, last: 0, timer: 0 };
    s.open = function () {
      if (s.closed) return;
      try { if (s.es) s.es.close(); } catch (e) { /* abaikan */ }
      clearTimeout(s.timer);
      let es;
      try { es = new EventSource(url(path, q)); } catch (e) { s.timer = setTimeout(s.open, 5000); return; }
      s.es = es; s.last = Date.now();
      const on = (t, fn) => es.addEventListener(t, (e) => { s.last = Date.now(); try { fn(e); } catch (x) { console.error(x); } });
      on('put', (e) => { const d = JSON.parse(e.data); s.tree = setAt(s.tree, d.path, d.data); s.fails = 0; onTree(s.tree); });
      on('patch', (e) => { const d = JSON.parse(e.data); const base = String(d.path || '/').replace(/\/$/, ''); for (const k in d.data) s.tree = setAt(s.tree, base + '/' + k, d.data[k]); s.fails = 0; onTree(s.tree); });
      on('keep-alive', () => {});
      on('cancel', () => { s.closed = true; try { es.close(); } catch (x) { /* abaikan */ } setStatus('error', 'Aturan database menolak akses (Permission denied). Cek firebase-rules di README.'); });
      on('auth_revoked', () => { refreshAuth().then(s.open).catch(() => { s.timer = setTimeout(s.open, 8000); }); });
      es.onerror = () => {
        if (es.readyState === 2 && !s.closed) { s.fails++; s.timer = setTimeout(s.open, Math.min(30000, 1500 * Math.pow(2, Math.min(s.fails, 5)))); }
      };
    };
    s.close = () => { s.closed = true; clearTimeout(s.timer); try { if (s.es) s.es.close(); } catch (e) { /* abaikan */ } streams.delete(s); };
    streams.add(s); s.open();
    return s;
  }
  N.stream = stream;

  /* ---------- koneksi ---------- */
  N.connect = async function () {
    cfg = readCfg();
    if (!N.configured()) { setStatus('off'); return false; }
    want = true; clearTimeout(retryT);
    setStatus('connecting');
    try {
      await signIn();
      startTs = N.now();
      await putPresence(true);
      await syncClock();
      startTs = N.now();
      startServices();
      retryN = 0;
      setStatus('online');
      return true;
    } catch (e) {
      teardown();
      const m = describe(e);
      setStatus('error', m);
      if (want && !e.fatal) { retryN++; retryT = setTimeout(() => { if (want) N.connect(); }, Math.min(60000, 5000 * retryN)); }
      return false;
    }
  };
  function describe(e) {
    const m = String((e && e.message) || e);
    if (e && e.auth) {
      if (/OPERATION_NOT_ALLOWED|ADMIN_ONLY|CONFIGURATION_NOT_FOUND/.test(m)) { e.fatal = true; return 'Login anonim belum aktif. Firebase Console > Authentication > Sign-in method > Anonymous > Enable.'; }
      if (/API_KEY|API key/i.test(m)) { e.fatal = true; return 'API key Firebase tidak valid.'; }
      return 'Gagal login anonim: ' + m;
    }
    if (e && e.status === 401 || e && e.status === 403) return 'Aturan database menolak akses (Permission denied). Tempel ulang rules dari README.';
    if (e && e.status === 404) return 'Alamat database tidak ditemukan. Cek databaseURL.';
    if (e && e.name === 'AbortError') return 'Server tidak menjawab. Coba lagi nanti.';
    return 'Tidak bisa terhubung ke server online.';
  }
  function teardown() {
    soft.forEach((s) => s.close()); soft.clear();
    streams.forEach((s) => s.close()); streams.clear();
    timers.splice(0).forEach((t) => clearInterval(t));
    clearTimeout(pendPut);
  }
  N.disconnect = function () {
    want = false; clearTimeout(retryT);
    if (N.status === 'online' && N.uid) { try { api('DELETE', 'presence/' + N.uid, undefined, undefined, { keepalive: true }).catch(() => {}); } catch (e) { /* abaikan */ } }
    teardown(); N.players = []; lastSig = ''; setStatus('off'); emit('presence', N.players);
  };
  N.leave = function () { if (N.status === 'online' && N.uid) { try { api('DELETE', 'presence/' + N.uid, undefined, undefined, { keepalive: true }).catch(() => {}); } catch (e) { /* abaikan */ } } };
  async function syncClock() {
    try { const t = await api('GET', 'presence/' + N.uid + '/t'); if (typeof t === 'number') skew = t - Date.now(); } catch (e) { /* pakai jam lokal */ }
  }

  /* ---------- presence ---------- */
  let pendPut = 0, lastPut = 0;
  async function putPresence(first) {
    lastPut = Date.now();
    const body = { n: N.cleanName(me.n), lv: num(me.lv, 1, 9999) | 0, loc: str(me.loc, 20), rod: str(me.rod, 20), st: ['idle', 'wait', 'bite', 'reel'].includes(me.st) ? me.st : 'idle', t: SV,
      x: num(me.x, 0, 4000) | 0, y: num(me.y, 0, 4000) | 0, d: num(me.d, 0, 3) | 0, md: me.md === 'a' ? 'a' : 'w', ch: str(me.ch, 12), pt: str(me.pt, 12), aim: Math.round(num(me.aim, -7, 7) * 100) };
    if (me.bx != null && me.st !== 'idle') { body.bx = num(me.bx, 0, 4000) | 0; body.by = num(me.by, 0, 4000) | 0; }
    if (me.mp && me.mp !== 'pemula') body.mp = str(me.mp, 10);
    if (me.rs) body.rs = str(me.rs, 20);
    if (me.hd) body.hd = str(me.hd, 48);
    if (me.em) body.em = str(me.em, 16);
    if (me.cs && !/^\|*$/.test(me.cs)) body.cs = str(me.cs, 160);
    if (me.ti && me.ti !== 'pemula') body.ti = str(me.ti, 16);
    if (me.pf) body.pf = str(me.pf, 40);
    if (me.pi && /^RD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(me.pi)) body.pi = me.pi;
    if (me.vr) { body.vr = str(me.vr, 12); if (me.vm) body.vm = 1; if (me.vd) body.vd = 1; }
    if (me.md === 'a' && me.ao) body.ao = str(me.ao, 40);
    if (first) return api('PUT', 'presence/' + N.uid, body);
    return api('PUT', 'presence/' + N.uid, body).catch(() => {});
  }
  N.setMe = function (o) {
    Object.assign(me, o);
    if (N.status !== 'online') return;
    clearTimeout(pendPut);
    pendPut = setTimeout(() => putPresence(), Math.max(0, 1200 - (Date.now() - lastPut)));
  };
  /* jalur cepat: hanya posisi (PATCH kecil ±8x/detik) supaya gerakan pemain lain mulus */
  let posBusy = false, lastPos = 0;
  N.setPos = function (o) {
    Object.assign(me, o);
    if (N.status !== 'online' || posBusy || Date.now() - lastPos < 110) return false;
    posBusy = true; lastPos = Date.now();
    const b = { x: num(me.x, 0, 4000) | 0, y: num(me.y, 0, 4000) | 0, d: num(me.d, 0, 3) | 0, aim: Math.round(num(me.aim, -7, 7) * 100), t: SV };
    api('PATCH', 'presence/' + N.uid, b).catch(() => {}).then(() => { posBusy = false; });
    return true;
  };
  function refreshPlayers(tree) {
    const out = [], now = N.now(), junk = [];
    N.ptree = tree || {}; emit('ptree', N.ptree); // pensinyalan suara membaca pohon mentah
    if (tree) for (const k in tree) {
      const p = tree[k]; if (!p || typeof p !== 'object') continue;
      const age = now - (+p.t || 0);
      if (age > JUNK && junk.length < 3) junk.push(k);
      if (k === N.uid || age > STALE) continue;
      out.push({ uid: k, n: N.cleanName(p.n), lv: num(p.lv, 1, 9999) | 0, loc: str(p.loc, 20), rod: str(p.rod, 20), st: ['idle', 'wait', 'bite', 'reel'].includes(p.st) ? p.st : 'idle', t: +p.t || 0,
        mp: str(p.mp, 10) || 'pemula', x: num(p.x, 0, 4000), y: num(p.y, 0, 4000), d: num(p.d, 0, 3) | 0, md: p.md === 'a' ? 'a' : 'w', ch: str(p.ch, 12), pt: str(p.pt, 12), aim: num(p.aim, -700, 700) / 100,
        bx: typeof p.bx === 'number' ? num(p.bx, 0, 4000) : null, by: typeof p.by === 'number' ? num(p.by, 0, 4000) : null, rs: str(p.rs, 20), hd: str(p.hd, 48), em: str(p.em, 16), cs: str(p.cs, 160), ti: str(p.ti, 16), pf: str(p.pf, 40), pi: /^RD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(p.pi || '') ? p.pi : '', ao: str(p.ao, 40), vr: str(p.vr, 12), vm: p.vm ? 1 : 0, vd: p.vd ? 1 : 0 });
    }
    out.sort((a, b) => (a.uid < b.uid ? -1 : 1));
    const sig = out.map((p) => p.uid + p.n + p.lv + p.loc + p.mp + p.rod + p.st + p.vr + p.vm + p.vd).join('|');
    N.players = out; if (sig !== lastSig) { lastSig = sig; emit('presence', out); }
    junk.forEach((k) => api('DELETE', 'presence/' + k).catch(() => {}));
  }

  /* ---------- feed & chat ---------- */
  function listStream(path, limit, clean, sink, liveEvt, listEvt, liteEvery) {
    const seen = new Set(); let ready = false;
    const open = liteEvery ? (p, q, cb) => softStream(p, q, cb, liteEvery) : stream;
    return open(path, { orderBy: '"$key"', limitToLast: limit }, (tree) => {
      const keys = tree ? Object.keys(tree).sort() : [], fresh = [];
      keys.forEach((k) => {
        if (seen.has(k)) return; seen.add(k);
        const e = clean(tree[k]); if (!e) return; e.k = k;
        sink.push(e);
        if (ready && e.u !== N.uid) fresh.push(e);
      });
      ready = true;
      sink.sort((a, b) => (a.k < b.k ? -1 : 1));
      if (sink.length > limit) sink.splice(0, sink.length - limit);
      emit(listEvt, sink);
      fresh.forEach((e) => emit(liveEvt, e));
    });
  }
  const cleanFeed = (e) => (e && typeof e === 'object' && typeof e.f === 'string' ? { u: str(e.u, 40), n: N.cleanName(e.n), f: str(e.f, 24), r: num(e.r, 0, 10) | 0, m: str(e.m, 16) || null, w: num(e.w, 0, 1e9), t: +e.t || 0 } : null);
  const cleanChat = (e) => (e && typeof e === 'object' && typeof e.m === 'string' && e.m.trim() ? { u: str(e.u, 40), n: N.cleanName(e.n), m: e.m.replace(/[\u0000-\u001f]/g, ' ').slice(0, 120), l: str(e.l, 20), t: +e.t || 0 } : null);
  N.postFeed = function (o) {
    if (N.status !== 'online') return Promise.resolve(false);
    return api('POST', 'feed', { u: N.uid, n: N.cleanName(me.n), f: String(o.f).slice(0, 24), r: o.r | 0, m: o.m ? String(o.m).slice(0, 16) : null, w: +o.w || 0, t: SV }).then(() => true).catch(() => false);
  };
  let lastSay = 0;
  N.say = function (text, loc) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!text || N.status !== 'online') return false;
    if (Date.now() - lastSay < 1500) return 'cepat';
    lastSay = Date.now();
    api('POST', 'chat', Object.assign({ u: N.uid, n: N.cleanName(me.n), m: text, t: SV }, loc ? { l: str(loc, 20) } : {})).catch(() => {});
    return true;
  };

  /* ---------- peringkat ---------- */
  N.putLB = function (o) {
    if (N.status !== 'online') return Promise.resolve(false);
    const b = { n: N.cleanName(me.n), lv: num(o.lv, 1, 9999) | 0, tc: num(o.tc, 0, 1e9) | 0, dx: num(o.dx, 0, 999) | 0, bf: str(o.bf, 24), bw: num(o.bw, 0, 1e9), tr: num(o.tr, 0, 10) | 0, ad: num(o.ad, 0, 1e6) | 0, gr: num(o.gr, 0, 1e6) | 0, er: num(o.er, 0, 1e15), st: num(o.st, 0, 99) | 0, t: SV };
    return api('PATCH', 'lb/' + N.uid, b).then(() => true).catch(() => false);
  };
  /* akuarium publik (disimpan di lb/uid supaya tak perlu mengubah aturan database) */
  N.putAq = function (o) {
    if (N.status !== 'online') return Promise.resolve(false);
    return api('PATCH', 'lb/' + N.uid, { n: N.cleanName(me.n), lv: num(me.lv, 1, 9999) | 0, aq: str(o.aq, 1200), th: str(o.th, 16), sl: num(o.sl, 0, 24) | 0, t: SV }).then(() => true).catch(() => false);
  };
  N.getAq = async function (uid) {
    const j = await api('GET', 'lb/' + encodeURIComponent(uid));
    if (!j || typeof j !== 'object' || typeof j.aq !== 'string') return null;
    return { uid, n: N.cleanName(j.n), th: str(j.th, 16), sl: num(j.sl, 0, 24) | 0, aq: j.aq };
  };
  N.getLB = async function () {
    const j = await api('GET', 'lb');
    const out = [];
    if (j && typeof j === 'object') for (const k in j) { const e = j[k]; if (e && typeof e === 'object') out.push({ u: k, n: N.cleanName(e.n), lv: num(e.lv, 1, 9999), tc: num(e.tc, 0, 1e9), dx: num(e.dx, 0, 999), bf: str(e.bf, 24), bw: num(e.bw, 0, 1e9), tr: num(e.tr, 0, 10), ad: num(e.ad, 0, 1e6), gr: num(e.gr, 0, 1e6), er: num(e.er, 0, 1e15), st: num(e.st, 0, 99), t: +e.t || 0 }); }
    return out;
  };

  /* ---------- lomba ---------- */
  N.cid = () => Math.floor(N.now() / N.CONTEST_MS);
  N.contestLeft = () => N.CONTEST_MS - (N.now() % N.CONTEST_MS);
  const cleanContest = (tree) => {
    const out = [];
    if (tree && typeof tree === 'object') for (const k in tree) { const e = tree[k]; if (e && typeof e === 'object') out.push({ u: k, n: N.cleanName(e.n), s: num(e.s, 0, 1e9), c: num(e.c, 0, 1e6) | 0, t: +e.t || 0 }); }
    out.sort((a, b) => (b.s - a.s) || (a.t - b.t) || (a.u < b.u ? -1 : 1));
    return out;
  };
  N.putContest = function (cid, o) {
    if (N.status !== 'online') return Promise.resolve(false);
    return api('PUT', 'contest/' + cid + '/' + N.uid, { n: N.cleanName(me.n), s: Math.round(num(o.s, 0, 1e9) * 10) / 10, c: num(o.c, 0, 1e6) | 0, t: SV }).then(() => true).catch(() => false);
  };
  N.getContest = async function (cid) { return cleanContest(await api('GET', 'contest/' + cid)); };
  let contestS = null, contestCid = 0, presS = null, lastSig = '';
  function watchContest() {
    const cid = N.cid();
    if (cid === contestCid) return;
    const prev = contestCid; contestCid = cid;
    if (contestS) contestS.close();
    N.contest = { cid, entries: [] }; emit('contest', N.contest);
    contestS = softStream('contest/' + cid, null, (tree) => { if (contestCid === cid) { N.contest = { cid, entries: cleanContest(tree) }; emit('contest', N.contest); } }, 8000);
    if (prev) emit('contestEnd', prev);
  }
  async function cleanupOld() {
    try {
      const old = await api('GET', 'feed', undefined, { orderBy: '"t"', endAt: Math.round(N.now() - 3600000), limitToFirst: 40 });
      if (old && typeof old === 'object') { const patch = {}; Object.keys(old).forEach((k) => (patch[k] = null)); if (Object.keys(patch).length) await api('PATCH', 'feed', patch); }
    } catch (e) { /* butuh .indexOn t; abaikan bila gagal */ }
    try {
      const old = await api('GET', 'chat', undefined, { orderBy: '"t"', endAt: Math.round(N.now() - 3600000), limitToFirst: 40 });
      if (old && typeof old === 'object') { const patch = {}; Object.keys(old).forEach((k) => (patch[k] = null)); if (Object.keys(patch).length) await api('PATCH', 'chat', patch); }
    } catch (e) { /* abaikan */ }
    try {
      const keys = await api('GET', 'contest', undefined, { shallow: 'true' });
      const cur = N.cid();
      if (keys && typeof keys === 'object') for (const k of Object.keys(keys)) if (+k < cur - 4) api('DELETE', 'contest/' + k + '/' + N.uid).catch(() => {});
    } catch (e) { /* abaikan */ }
  }

  /* ---------- layanan ---------- */
  function startServices() {
    presS = stream('presence', null, refreshPlayers);
    listStream('feed', 30, cleanFeed, N.feed, 'feedLive', 'feed', 5000);
    listStream('chat', 50, cleanChat, N.chat, 'chatLive', 'chat');
    contestCid = 0; watchContest();
    timers.push(setInterval(() => putPresence(), HEARTBEAT));
    timers.push(setInterval(() => { watchContest(); refreshPlayers(presS && presS.tree); }, 2000));
    timers.push(setInterval(() => {
      if (auth && auth.idToken && auth.exp - Date.now() < 600000) refreshAuth().then(() => streams.forEach((s) => s.open())).catch(() => {});
      streams.forEach((s) => { if (Date.now() - s.last > 80000 && !s.closed) s.open(); });
    }, 20000));
    setTimeout(cleanupOld, 4000);
    timers.push(setInterval(syncClock, 300000));
  }

  window.addEventListener('pagehide', () => N.leave());
  return N;
})();
