/* RaDelWish MANIA — Voice room v2.
   Room dibuat pemain (disimpan di Firebase: vrooms), suara WebRTC antar pemain (mesh, maks. 8 orang) dengan
   negosiasi sempurna + trickle ICE, pensinyalan lewat kotak surat Firebase (vsig, SSE) dan sambung ulang otomatis.
   Volume suara voice diatur terpisah dari musik bot (lihat dj.js). */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const NET = () => PA.Net, G = () => PA.G, U = () => PA.UI;
  const V = (PA.Voice = {});
  const ev = {};
  V.on = (e, f) => ((ev[e] = ev[e] || []).push(f), f);
  const emit = (e, d) => (ev[e] || []).forEach((f) => { try { f(d); } catch (x) { console.error(x); } });
  const toast = (t, k) => { try { U().toast(t, k); } catch (e) { /* abaikan */ } };

  const LOBBY = 'lobi', DEFCAP = 8, MAX_OWN = 3, SV = { '.sv': 'timestamp' };
  const LS_VOL = 'radelwish.voice.vol', LS_PV = 'radelwish.voice.pv', LS_MEDIA = 'radelwish.voice.media';
  const STUN = ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'];
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan */ } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (n) => { let s = ''; const a = 'abcdefghijklmnopqrstuvwxyz0123456789'; for (let i = 0; i < n; i++) s += a[(Math.random() * a.length) | 0]; return s; };
  const myUid = () => NET() && NET().uid;
  const myName = () => (G() && G().state && G().state.name) || 'Pemancing';
  const nowMs = () => (NET() ? NET().now() : Date.now());

  let room = '', info = null, joining = false, local = null, muted = false, deaf = false, listenOnly = false;
  let voiceVol = clamp(+lsGet(LS_VOL, 1), 0, 1), pvols = lsGet(LS_PV, {}) || {};
  /* mode headset: HP hanya masuk mode telepon (volume panggilan) kalau mikrofonnya diolah, jadi di mode ini semua olahan dimatikan */
  let mediaMode = lsGet(LS_MEDIA, false) === true, micJob = Promise.resolve();
  let actx = null, myAn = null, myBuf = null, mySrc = null, myLevel = 0, mySpeaking = false, mySpeakT = 0;
  let sigS = null, roomsT = 0, roomsOn = false, roomsBusy = false, roomsVer = 0, roomsWant = 0, roomsReady = false, roomsErr = '', lobbyTried = false, tickT = 0, needUnlock = false, lastErr = '';
  let iceList = null, iceAt = 0, iceInfo = { turn: false, src: '' };
  const peers = new Map(), rooms = new Map(), seen = new Set(), stash = new Map(), leftAt = new Map();
  let cap = null, delQ = [], delT = 0;
  const RL = () => PA.VRelay;
  const myCaps = (q) => ({ o: RL() && RL().canDecodeOpus() ? 1 : 0, q });

  V.supported = () => !!(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  V.room = () => room;
  V.roomInfo = () => info;
  V.muted = () => muted;
  V.deaf = () => deaf;
  V.listenOnly = () => listenOnly;
  V.joining = () => joining;
  V.error = () => lastErr;
  V.needUnlock = () => needUnlock;
  V.level = () => myLevel;
  V.speakingSelf = () => mySpeaking && micOn();
  V.isSpeaking = (uid) => { if (!room) return false; if (uid === myUid()) return mySpeaking && micOn(); const p = peers.get(uid); return !!(p && p.speaking); };
  V.voiceVol = () => voiceVol;
  V.diag = () => ({ turn: iceInfo.turn, src: iceInfo.src, peers: [...peers.values()].map((p) => ({ uid: p.uid, state: p.state, tries: p.tries, relay: p.relay })) });
  const micOn = () => !muted && !deaf && !listenOnly;

  /* ---------------- umur room: menit:detik -> jam -> hari -> bulan ---------------- */
  const p2 = (x) => (x < 10 ? '0' : '') + x;
  V.ageText = function (t) {
    if (!t) return '';
    const s = Math.max(0, Math.floor((nowMs() - t) / 1000)), h = Math.floor(s / 3600), d = Math.floor(s / 86400);
    if (h < 1) return p2(Math.floor(s / 60)) + ':' + p2(s % 60);
    if (d < 1) return h + ':' + p2(Math.floor(s / 60) % 60) + ':' + p2(s % 60);
    if (d < 30) return d + ' hari' + (h % 24 ? ' ' + (h % 24) + ' jam' : '');
    return Math.floor(d / 30) + ' bulan' + (d % 30 ? ' ' + (d % 30) + ' hari' : '');
  };

  /* ---------------- daftar room ---------------- */
  const cleanRoomName = (s) => String(s == null ? '' : s).replace(/[^\p{L}\p{N} _.\-!?&']/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40).trim();
  V.cleanRoomName = cleanRoomName;
  const normRoom = (id, r) => ({ id, n: cleanRoomName(r.n) || 'Room', o: str(r.o, 40), on: str(r.on, 16), t: +r.t || 0, c: clamp(Math.round(+r.c || DEFCAP), 2, 8), a: str(r.a, 200), m: str(r.m, 60) });
  /* avatar pemilik (karakter~kosmetik) supaya kartu room tetap bergambar walau pemiliknya sedang tidak di dalam */
  const myAvatar = () => (((G() && G().state && G().state.char) || '') + '~' + (PA.Cosm && PA.Cosm.tag ? PA.Cosm.tag() : '')).slice(0, 200);
  function onRooms(tree) {
    rooms.clear();
    if (tree) for (const k in tree) { const r = tree[k]; if (r && typeof r === 'object' && typeof r.n === 'string') rooms.set(k, normRoom(k, r)); }
    roomsReady = true;
    if (!rooms.has(LOBBY) && !lobbyTried && online()) { lobbyTried = true; V.createRaw(LOBBY, 'Lobi Umum', DEFCAP).catch(() => {}); }
    if (room && !rooms.has(room)) checkDeleted(room);
    emit('rooms', V.list());
  }
  async function checkDeleted(rid) {
    try { const x = await NET().api('GET', 'vrooms/' + rid + '/n'); if (x == null && room === rid) { leaveNow('dihapus'); toast('Room ini dihapus pemiliknya.', 'bad'); } } catch (e) { /* jaringan: abaikan */ }
  }
  const online = () => !!NET() && NET().status === 'online';
  /* daftar room diambil berkala (bukan stream) supaya sambungan browser tidak habis */
  async function pullRooms() {
    if (roomsBusy || !online()) return;
    roomsBusy = true; const ver = roomsVer;
    try { const t = await NET().api('GET', 'vrooms', undefined, { orderBy: '"$key"', limitToLast: 100 }); if (roomsOn && ver === roomsVer) { roomsErr = ''; onRooms(t); } } catch (e) {
      const why = e && (e.status === 401 || e.status === 403) ? 'aturan' : 'jaringan';
      if (roomsOn && ver === roomsVer && why !== roomsErr) { roomsErr = why; emit('rooms', V.list()); }
    }
    roomsBusy = false;
  }
  function roomsLoop() {
    clearTimeout(roomsT); if (!roomsOn) return;
    roomsT = setTimeout(() => { pullRooms(); roomsLoop(); }, roomsWant > 0 ? 3000 : 8000);
  }
  function startRooms() {
    if (!online()) return;
    if (roomsOn) return;
    roomsOn = true; pullRooms(); roomsLoop();
  }
  function stopRooms() { roomsOn = false; clearTimeout(roomsT); }
  V.watch = function (on) {
    roomsWant = Math.max(0, roomsWant + (on ? 1 : -1));
    if (roomsWant > 0 || room) { startRooms(); if (on) { pullRooms(); roomsLoop(); } } else stopRooms();
  };
  V.members = function (rid) {
    const n = NET(), arr = [];
    if (!n) return arr;
    (n.players || []).forEach((p) => { if (p.vr === rid) arr.push({ uid: p.uid, n: p.n, vm: p.vm ? 1 : 0, vd: p.vd ? 1 : 0, ch: p.ch, cs: p.cs, lv: p.lv }); });
    if (room === rid && n.uid) arr.push({ uid: n.uid, n: myName(), vm: (muted || deaf || listenOnly) ? 1 : 0, vd: deaf ? 1 : 0, me: 1, ch: G() && G().state.char, cs: PA.Cosm && PA.Cosm.tag ? PA.Cosm.tag() : '', lv: G() && G().state.lvl });
    arr.sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0) || (a.n < b.n ? -1 : 1));
    return arr;
  };
  /* host = pembuat room kalau sedang di dalam, kalau tidak anggota dengan id terkecil */
  V.hostUid = function (rid) {
    const mem = V.members(rid), r = rooms.get(rid) || (rid === room ? info : null);
    if (r && mem.some((m) => m.uid === r.o)) return r.o;
    return mem.map((m) => m.uid).sort()[0] || '';
  };
  V.isHost = () => !!room && V.hostUid(room) === myUid();
  V.ready = () => roomsReady;
  V.listError = () => roomsErr;
  V.refresh = () => { startRooms(); return pullRooms(); };
  V.list = function () {
    const arr = [...rooms.values()].map((r) => { const mem = V.members(r.id); return Object.assign({}, r, { members: mem, count: mem.length, age: V.ageText(r.t), full: mem.filter((m) => !m.me).length >= r.c, mine: r.o === myUid(), sys: r.id === LOBBY }); });
    arr.sort((a, b) => (b.sys ? 1 : 0) - (a.sys ? 1 : 0) || b.count - a.count || b.t - a.t);
    return arr;
  };
  V.get = (rid) => { const r = rooms.get(rid); return r ? V.list().find((x) => x.id === rid) : null; };
  V.canDelete = (r) => !!r && r.o === myUid() && r.id !== LOBBY;
  V.ownCount = () => [...rooms.values()].filter((r) => r.o === myUid()).length;
  V.maxOwn = MAX_OWN;

  V.createRaw = async function (id, name, cap, rq) {
    const n = NET(), a = id === LOBBY ? '' : myAvatar();
    await n.api('PUT', 'vrooms/' + id, Object.assign({ n: name, o: n.uid, on: n.cleanName(myName()), t: SV, c: cap }, a ? { a } : {}));
    if (rq === 0) await n.api('PUT', 'vbot/' + id + '/rq', 0).catch(() => {}); // request ditutup sejak awal
    roomsVer++;
    rooms.set(id, { id, n: name, o: n.uid, on: n.cleanName(myName()), t: nowMs(), c: cap, a, m: '' });
    emit('rooms', V.list());
  };
  V.create = async function (name, cap, opt) {
    const n = NET();
    if (!n || n.status !== 'online') return { ok: false, err: 'offline' };
    name = cleanRoomName(name);
    if (!name) return { ok: false, err: 'nama' };
    if (V.ownCount() >= MAX_OWN) return { ok: false, err: 'batas' };
    cap = clamp(Math.round(+cap || DEFCAP), 2, 8);
    const id = rand(8);
    try { await V.createRaw(id, name, cap, opt && opt.requestOn === false ? 0 : 1); } catch (e) { return { ok: false, err: e && (e.status === 401 || e.status === 403) ? 'aturan' : 'jaringan' }; }
    return { ok: true, id };
  };
  V.remove = async function (rid) {
    const r = rooms.get(rid), n = NET();
    if (!r || !n || r.o !== n.uid || rid === LOBBY) return { ok: false, err: 'izin' };
    if (room === rid) leaveNow('hapus');
    try { await n.api('DELETE', 'vbot/' + rid).catch(() => {}); await n.api('DELETE', 'vrooms/' + rid); } catch (e) { return { ok: false, err: e && (e.status === 401 || e.status === 403) ? 'aturan' : 'jaringan' }; }
    roomsVer++; rooms.delete(rid); emit('rooms', V.list());
    return { ok: true };
  };

  /* ---------------- ICE / TURN ---------------- */
  const fetchT = (url, ms) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return fetch(url, { signal: c.signal }).finally(() => clearTimeout(t)); };
  async function loadIce() {
    if (iceList && Date.now() - iceAt < 600000) return iceList;
    const servers = [{ urls: STUN.slice() }];
    let src = '';
    try {
      const c = await NET().api('GET', 'config/voice');
      if (c && typeof c === 'object') {
        if (typeof c.ice === 'string' && c.ice) { try { const a = JSON.parse(c.ice); if (Array.isArray(a)) a.forEach((s) => { if (s && s.urls) { servers.push(s); src = 'admin'; } }); } catch (e) { /* JSON salah: abaikan */ } }
        if (typeof c.mk === 'string' && c.mk) {
          const url = /^https:\/\/[a-z0-9.-]+\.(metered\.live|metered\.ca)\/api\/v1\/turn\/credentials\?apiKey=[A-Za-z0-9]+$/.test(c.mk) ? c.mk : /^[A-Za-z0-9]{8,80}$/.test(c.mk) ? 'https://openrelayproject.metered.ca/api/v1/turn/credentials?apiKey=' + c.mk : '';
          if (url) { try { const r = await fetchT(url, 4500); const a = await r.json(); if (Array.isArray(a)) a.forEach((s) => { if (s && s.urls) { servers.push(s); src = 'metered'; } }); } catch (e) { /* tak terjangkau: lanjut */ } }
        }
      }
    } catch (e) { /* config tidak terbaca: pakai bawaan */ }
    iceList = servers; iceAt = Date.now(); iceInfo = { turn: !!src, src };
    return servers;
  }
  V.loadIce = loadIce;

  /* ---------------- audio lokal ---------------- */
  function audioCtx() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }
  async function openMic(media) {
    const audio = { echoCancellation: !media, noiseSuppression: !media, autoGainControl: !media, channelCount: 1 };
    try { return await navigator.mediaDevices.getUserMedia({ audio, video: false }); } catch (e) { lastErr = e && e.name === 'NotAllowedError' ? 'mik-ditolak' : 'mik-tidak-ada'; return null; }
  }
  /* tanpa penguat otomatis suara mik jadi kecil: dikuatkan sedikit di sini, dengan pembatas supaya tidak pecah */
  async function boost(raw) {
    const ac = audioCtx(); if (!ac) return raw;
    if (ac.state !== 'running') { try { await Promise.race([ac.resume(), sleep(400)]); } catch (e) { /* abaikan */ } }
    if (ac.state !== 'running') return raw;
    try {
      const src = ac.createMediaStreamSource(raw), g = ac.createGain(), lim = ac.createDynamicsCompressor(), dst = ac.createMediaStreamDestination();
      g.gain.value = 1.6; lim.threshold.value = -8; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.15;
      src.connect(g); g.connect(lim); lim.connect(dst);
      const out = dst.stream; out.paRaw = raw; out.paNodes = [src, g, lim]; return out;
    } catch (e) { return raw; }
  }
  async function getMic() {
    const media = mediaMode;
    let s = await openMic(media), got = media;
    if (media && !s && lastErr !== 'mik-ditolak') {
      s = await openMic(false); got = false;
      if (s) { mediaMode = false; lsSet(LS_MEDIA, false); toast('HP ini tidak mendukung mode headset, dipakai mode biasa.', 'bad'); }
    }
    if (s && got) s = await boost(s);
    if (s) s.paMedia = got;
    return s;
  }
  function closeMic(s) {
    if (!s) return;
    s.getTracks().forEach((t) => t.stop());
    if (s.paRaw) s.paRaw.getTracks().forEach((t) => t.stop());
    (s.paNodes || []).forEach((n) => { try { n.disconnect(); } catch (e) { /* abaikan */ } });
  }
  V.mediaMode = () => mediaMode;
  V.setMediaMode = function (on) {
    mediaMode = !!on; lsSet(LS_MEDIA, mediaMode); emit('state');
    micJob = micJob.then(swapMic).catch((e) => console.warn('voice mik', e));
    return micJob;
  };
  /* ganti mikrofon tanpa keluar room: yang lama dilepas dulu supaya HP keluar dari mode telepon */
  async function swapMic() {
    const r = room, old = local;
    if (!r || !old || listenOnly || old.paMedia === mediaMode) return;
    stopCapture(); stopMeter(); closeMic(old);
    await sleep(250);
    if (room !== r || local !== old) return; // sudah keluar atau pindah room
    const s = await getMic();
    if (room !== r || local !== old) { closeMic(s); return; }
    if (!s) { local = null; listenOnly = true; pushState(); toast('Mikrofon tidak bisa dibuka lagi. Keluar lalu masuk room lagi.', 'bad'); return; }
    local = s; stopCapture();
    const track = s.getAudioTracks()[0];
    peers.forEach((p) => { if (p.pc) p.pc.getSenders().forEach((x) => { if (x.track && x.track.kind === 'audio') x.replaceTrack(track).catch((e) => console.warn('voice ganti mik', e)); }); });
    applyMute(); setupMeter(); emit('state');
  }
  function setupMeter() {
    stopMeter();
    const ac = audioCtx();
    if (!ac || !local) return;
    try { mySrc = ac.createMediaStreamSource(local); myAn = ac.createAnalyser(); myAn.fftSize = 512; myBuf = new Uint8Array(myAn.fftSize); mySrc.connect(myAn); } catch (e) { myAn = null; }
  }
  function stopMeter() { try { if (mySrc) mySrc.disconnect(); } catch (e) { /* abaikan */ } mySrc = null; myAn = null; }
  function applyMute() { if (local) local.getAudioTracks().forEach((t) => { t.enabled = micOn(); }); peers.forEach(applyVol); }
  function applyVol(p) { if (p.el) { p.el.volume = clamp(p.vol * voiceVol, 0, 1); p.el.muted = deaf; } if (p.rl) p.rl.setVolume(deaf ? 0 : p.vol * voiceVol); }
  function pushState() { const n = NET(); if (n && room) n.setMe({ vr: room, vm: (muted || deaf || listenOnly) ? 1 : 0, vd: deaf ? 1 : 0 }); emit('state'); }
  V.toggleMute = function () { if (!room || listenOnly) return; if (deaf) { deaf = false; muted = false; } else muted = !muted; applyMute(); pushState(); };
  V.toggleDeaf = function () { if (!room) return; deaf = !deaf; applyMute(); pushState(); };
  V.setVoiceVol = function (v) { voiceVol = clamp(+v || 0, 0, 1); lsSet(LS_VOL, voiceVol); peers.forEach(applyVol); emit('state'); };
  V.setVol = function (uid, v) { const p = peers.get(uid); v = clamp(+v || 0, 0, 1); pvols[uid] = v; lsSet(LS_PV, pvols); if (p) { p.vol = v; applyVol(p); } emit('peers'); };
  V.getVol = (uid) => { const p = peers.get(uid); return p ? p.vol : pvols[uid] != null ? clamp(+pvols[uid], 0, 1) : 1; };

  /* ---------------- pensinyalan (kotak surat vsig/<uid>) ---------------- */
  function post(n, uid, body) {
    return (async () => {
      for (let i = 0; i < 3; i++) {
        try { await n.api('POST', 'vsig/' + uid, body); return true; } catch (e) {
          if (e && (e.status === 401 || e.status === 403)) { lastErr = 'aturan'; emit('state'); return false; }
          await sleep(350 * (i + 1));
        }
      }
      return false;
    })();
  }
  function send(p, k, data, extra) {
    const n = NET(); if (!n || n.status !== 'online' || !room) return;
    const body = Object.assign({ f: n.uid, r: room, k, d: JSON.stringify(data), s: p.sid, t: SV }, extra || {});
    p.q = p.q.then(() => post(n, p.uid, body)).catch(() => {});
  }
  function startSignal() {
    stopSignal();
    const n = NET(); if (!n || n.status !== 'online') return;
    sigS = n.stream('vsig/' + n.uid, null, onMailbox);
  }
  function stopSignal() { if (sigS) { sigS.close(); sigS = null; } }
  function onMailbox(tree) {
    if (!tree) return;
    const n = NET(), t = nowMs();
    Object.keys(tree).sort().forEach((k) => {
      if (seen.has(k)) return; seen.add(k);
      const m = tree[k];
      if (m && m.k === 'a') dropLater(k); else n.api('DELETE', 'vsig/' + n.uid + '/' + k).catch(() => {});
      if (!m || typeof m !== 'object' || typeof m.f !== 'string' || typeof m.d !== 'string') return;
      if (t - (+m.t || 0) > 60000) return; // basi
      route(m);
    });
    if (seen.size > 600) { const a = [...seen]; a.slice(0, 300).forEach((x) => seen.delete(x)); }
  }
  function dropLater(k) {
    delQ.push(k);
    if (delT) return;
    delT = setTimeout(() => {
      delT = 0; const n = NET(), keys = delQ; delQ = [];
      if (!n || n.status !== 'online' || !keys.length) return;
      const body = {}; keys.forEach((x) => (body[x] = null));
      n.api('PATCH', 'vsig/' + n.uid, body).catch(() => {});
    }, 900);
  }
  function isMember(uid) {
    const n = NET(), p = n && n.ptree && n.ptree[uid];
    return !!(p && p.vr === room && nowMs() - (+p.t || 0) < 45000);
  }
  function route(m) {
    if (!room || m.r !== room || m.f === myUid()) return;
    let p = peers.get(m.f);
    if (m.k === 'a') { if (p) relayIn(p, m); return; }
    if (!p) {
      if (m.k === 'b') return;
      if (!isMember(m.f)) { const a = stash.get(m.f) || []; a.push(Object.assign({ _at: Date.now() }, m)); stash.set(m.f, a.slice(-40)); return; }
      p = addPeer(m.f, nameOf(m.f));
    }
    handle(p, m);
  }
  const nameOf = (uid) => { const n = NET(), p = n && n.ptree && n.ptree[uid]; return n && p ? n.cleanName(p.n) : 'Pemain'; };
  function handle(p, m) { p.rq = p.rq.then(() => processMsg(p, m)).catch((e) => console.warn('voice sinyal', e)); }

  /* ---------------- jalur cadangan lewat database (vrelay.js) ---------------- */
  function relayIn(p, m) {
    if (p.state === 'terhubung' || !RL() || nowMs() - (+m.t || 0) > 8000) return;
    let list; try { list = JSON.parse(m.d); } catch (e) { return; }
    const ac = audioCtx(); if (!ac) return;
    if (ac.state !== 'running' && !needUnlock) { needUnlock = true; emit('state'); }
    if (!p.rl) { p.rl = RL().player(ac); applyVol(p); }
    p.heardAt = Date.now(); p.rl.push(list);
  }
  function relaySend(chunk) { peers.forEach((p) => { if (p.relay) { p.rlQ.push(chunk); while (p.rlQ.length > 6) p.rlQ.shift(); pumpRelay(p); } }); }
  /* satu kiriman berjalan per orang: di jaringan lambat potongan digabung, tidak menumpuk */
  function pumpRelay(p) {
    if (p.rlBusy || !p.rlQ.length) return;
    const n = NET(); if (!n || n.status !== 'online' || !room || peers.get(p.uid) !== p) { p.rlQ.length = 0; return; }
    const list = p.rlQ.splice(0); let body = JSON.stringify(list);
    while (body.length > 7800 && list.length) { list.shift(); body = JSON.stringify(list); }
    if (!list.length) return;
    p.rlBusy = true;
    n.api('POST', 'vsig/' + p.uid, { f: n.uid, r: room, k: 'a', d: body, s: p.sid, t: SV })
      .catch((e) => { if (e && (e.status === 401 || e.status === 403)) lastErr = 'aturan'; })
      .then(() => { p.rlBusy = false; pumpRelay(p); });
  }
  function relayTick(t) {
    let need = false;
    peers.forEach((p) => {
      const want = !!p.relayCap && p.state !== 'terhubung' && !!p.downAt && t - p.downAt > (p.wasUp ? 3500 : 6000);
      if (want !== p.relay) { p.relay = want; if (!want) p.rlQ.length = 0; emit('peers'); }
      if (want) need = true;
    });
    if (need && local && !listenOnly && RL()) {
      const ac = audioCtx();
      if (!cap && ac) cap = RL().capture(ac, local, { useOpus: () => [...peers.values()].every((p) => !p.relay || (p.relayCap && p.relayCap.o)), gate: () => [...peers.values()].some((p) => p.rl && p.rl.busyMs() > 0), onChunk: relaySend });
    } else stopCapture();
  }
  function stopCapture() { if (cap) { cap.close(); cap = null; } }
  function dropPlayer(p) { if (p.rl) { p.rl.close(); p.rl = null; } p.relay = false; p.rlQ.length = 0; }
  /* suara lebih tahan jaringan goyang: penyangga sedikit lebih panjang, bitrate hemat */
  function tuneSenders(pc) {
    try {
      pc.getSenders().forEach((s) => {
        if (!s.track) return;
        const pr = s.getParameters(); if (!pr.encodings || !pr.encodings.length) return;
        pr.encodings[0].maxBitrate = 32000; pr.encodings[0].priority = 'high'; pr.encodings[0].networkPriority = 'high';
        s.setParameters(pr).catch(() => {});
      });
    } catch (e) { /* browser lama: biarkan */ }
  }

  /* ---------------- peer ---------------- */
  function iceCfg() { return { iceServers: iceList || [{ urls: STUN }], bundlePolicy: 'max-bundle', iceCandidatePoolSize: 1 }; }
  function addPeer(uid, name) {
    let p = peers.get(uid); if (p) return p;
    const pv = pvols[uid];
    p = { uid, name: name || 'Pemain', polite: String(myUid()) > String(uid), pc: null, sid: '', rsid: '', makingOffer: false, ignoreOffer: false, answering: false, remoteSet: false, gotOffer: false, politeStarted: false, early: {}, candBuf: [], candT: 0, q: Promise.resolve(), rq: Promise.resolve(), state: 'menyambung', since: Date.now(), el: null, recv: null, vol: pv != null ? clamp(+pv, 0, 1) : 1, level: 0, speaking: false, speakT: 0, tries: 0, wd: 0, dc: 0, waitT: 0, wasUp: false, relayCap: null, relay: false, rl: null, rlQ: [], rlBusy: false, heardAt: 0, downAt: Date.now() };
    peers.set(uid, p);
    mkPC(p, '');
    send(p, 'rc', myCaps(1));
    const pend = stash.get(uid); stash.delete(uid);
    if (pend) pend.forEach((m) => { if (Date.now() - m._at < 20000) handle(p, m); });
    emit('peers');
    return p;
  }
  function closePC(p) {
    clearTimeout(p.candT); clearTimeout(p.wd); clearTimeout(p.dc); clearTimeout(p.waitT);
    const pc = p.pc; p.pc = null;
    if (pc) { try { pc.ontrack = pc.onicecandidate = pc.onnegotiationneeded = pc.oniceconnectionstatechange = null; pc.close(); } catch (e) { /* abaikan */ } }
    p.recv = null; p.candBuf = [];
    if (p.el) { try { p.el.pause(); p.el.srcObject = null; } catch (e) { /* abaikan */ } }
  }
  function mkPC(p, adoptSid) {
    closePC(p);
    const pc = new RTCPeerConnection(iceCfg());
    p.pc = pc; p.sid = rand(8); p.rsid = adoptSid || ''; p.makingOffer = false; p.ignoreOffer = false; p.answering = false; p.remoteSet = false;
    p.gotOffer = !!adoptSid; p.politeStarted = !!adoptSid; p.early = {}; p.startedAt = Date.now();
    if (local && !listenOnly) local.getAudioTracks().forEach((t) => pc.addTrack(t, local)); else pc.addTransceiver('audio', { direction: 'recvonly' });
    pc.ontrack = (e) => { if (p.pc === pc) attachRemote(p, e); };
    pc.onicecandidate = (e) => { if (p.pc !== pc) return; if (e.candidate) queueCand(p, e.candidate); else flushCands(p); };
    pc.onnegotiationneeded = () => { if (p.pc === pc) onNeg(p, pc); };
    pc.oniceconnectionstatechange = () => { if (p.pc === pc) onIce(p, pc); };
    armWD(p);
    return pc;
  }
  function armWD(p) { clearTimeout(p.wd); p.wd = setTimeout(() => { if (peers.get(p.uid) === p && p.state !== 'terhubung') retry(p); }, p.relay ? 45000 : 13000 + Math.min(p.tries, 4) * 2500); }
  function retry(p) {
    if (peers.get(p.uid) !== p) return;
    p.tries++;
    if (p.tries > 6) { setState(p, 'gagal'); clearTimeout(p.wd); p.wd = setTimeout(() => { p.tries = 4; retry(p); }, 30000); return; }
    setState(p, 'menyambung'); rebuild(p);
  }
  function rebuild(p, adoptSid) {
    mkPC(p, adoptSid || '');
    if (!adoptSid && p.polite) send(p, 'h', {});
  }
  V.reconnect = function (uid) { const p = peers.get(uid); if (p) { p.tries = 0; setState(p, 'menyambung'); rebuild(p); } };
  function setState(p, s) { if (p.state === s) return; p.state = s; if (s === 'terhubung') { p.wasUp = true; p.tries = 0; p.downAt = 0; p.relay = false; p.rlQ.length = 0; } else if (!p.downAt) p.downAt = Date.now(); emit('peers'); }
  function onNeg(p, pc) {
    if (p.answering) return;
    if (p.polite && !p.gotOffer && !p.politeStarted) {
      p.politeStarted = true; clearTimeout(p.waitT);
      p.waitT = setTimeout(() => { if (p.pc === pc && !p.gotOffer && !p.rsid) negotiate(p, pc); }, 5000);
      return;
    }
    negotiate(p, pc);
  }
  async function negotiate(p, pc) {
    try {
      p.makingOffer = true;
      const offer = await pc.createOffer();
      if (p.pc !== pc || pc.signalingState !== 'stable') return;
      await pc.setLocalDescription(offer);
      send(p, 'd', { type: 'offer', sdp: pc.localDescription.sdp });
    } catch (e) { if (p.pc === pc) console.warn('voice negosiasi', e && e.message); } finally { p.makingOffer = false; }
  }
  function onIce(p, pc) {
    const s = pc.iceConnectionState;
    if (s === 'connected' || s === 'completed') { clearTimeout(p.dc); setState(p, 'terhubung'); tuneSenders(pc); }
    else if (s === 'disconnected') {
      if (p.state === 'terhubung') setState(p, 'terputus');
      clearTimeout(p.dc); p.dc = setTimeout(() => { if (p.pc === pc && pc.iceConnectionState === 'disconnected') iceRestart(p, pc); }, 4000);
    } else if (s === 'failed') { clearTimeout(p.dc); setState(p, 'terputus'); iceRestart(p, pc); }
  }
  function iceRestart(p, pc) {
    try { if (pc.restartIce) pc.restartIce(); } catch (e) { /* abaikan */ }
    clearTimeout(p.wd); p.wd = setTimeout(() => { if (peers.get(p.uid) === p && p.state !== 'terhubung') retry(p); }, p.relay ? 45000 : 8000);
  }
  function attachRemote(p, e) {
    const stream = e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]);
    if (!p.el) { const el = document.createElement('audio'); el.autoplay = true; el.setAttribute('playsinline', ''); el.style.display = 'none'; document.body.appendChild(el); p.el = el; }
    p.recv = e.receiver;
    try { if ('jitterBufferTarget' in e.receiver) e.receiver.jitterBufferTarget = 200; if ('playoutDelayHint' in e.receiver) e.receiver.playoutDelayHint = 0.2; } catch (x) { /* abaikan */ }
    p.el.srcObject = stream; applyVol(p);
    const pr = p.el.play(); if (pr && pr.catch) pr.catch(() => { needUnlock = true; emit('state'); });
  }
  function queueCand(p, c) {
    p.candBuf.push({ c: c.candidate, m: c.sdpMid, i: c.sdpMLineIndex, u: c.usernameFragment || '' });
    clearTimeout(p.candT); p.candT = setTimeout(() => flushCands(p), 70);
  }
  function flushCands(p) { clearTimeout(p.candT); if (!p.candBuf.length) return; const a = p.candBuf; p.candBuf = []; send(p, 'c', a); }
  async function addCands(p, arr) {
    const pc = p.pc; if (!pc || !Array.isArray(arr)) return;
    for (const c of arr) { try { await pc.addIceCandidate({ candidate: c.c, sdpMid: c.m, sdpMLineIndex: c.i, usernameFragment: c.u || undefined }); } catch (e) { if (!p.ignoreOffer) console.warn('voice kandidat', e && e.message); } }
  }
  function drainCands(p) {
    const list = p.early[p.rsid]; p.early = {};
    if (list) list.forEach((a) => addCands(p, a));
  }
  async function processMsg(p, m) {
    if (peers.get(p.uid) !== p) return;
    let d; try { d = JSON.parse(m.d); } catch (e) { return; }
    if (m.k === 'b') { if (!p.rsid || m.s === p.rsid) { clearTimeout(p.wd); setState(p, 'terputus'); leftAt.set(p.uid, Date.now()); closePeer(p.uid); } return; }
    if (m.k === 'rc') { if (d) { p.relayCap = { o: !!d.o }; if (d.q) send(p, 'rc', myCaps(0)); } return; }
    if (m.k === 'h') { if (m.s !== p.rsid) { p.rsid = m.s; if (!p.polite) rebuild(p, ''); } return; }
    if (m.k === 'c') {
      if (m.s === p.rsid && p.remoteSet) await addCands(p, d);
      else { (p.early[m.s] = p.early[m.s] || []).push(d); }
      return;
    }
    if (m.k !== 'd' || !d) return;
    if (d.type === 'offer') await onOffer(p, m, d); else if (d.type === 'answer') await onAnswer(p, m, d);
  }
  async function onOffer(p, m, d) {
    const collision = p.makingOffer || (p.pc && p.pc.signalingState !== 'stable');
    const keep = p.early;
    if (m.s !== p.rsid) {
      if (collision && !p.polite) return; // impolite: abaikan, pihak polite akan mengalah
      mkPC(p, m.s); p.early = keep;
    } else {
      p.ignoreOffer = !p.polite && collision;
      if (p.ignoreOffer) return;
    }
    p.gotOffer = true; clearTimeout(p.waitT); p.answering = true;
    const pc = p.pc;
    try {
      await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
      if (p.pc !== pc) return;
      p.remoteSet = true; drainCands(p);
      const ans = await pc.createAnswer();
      if (p.pc !== pc) return;
      await pc.setLocalDescription(ans);
      send(p, 'd', { type: 'answer', sdp: pc.localDescription.sdp }, { a: m.s });
      flushCands(p);
    } finally { p.answering = false; }
  }
  async function onAnswer(p, m, d) {
    const pc = p.pc;
    if (!pc || m.a !== p.sid || pc.signalingState !== 'have-local-offer') return;
    p.rsid = m.s;
    await pc.setRemoteDescription({ type: 'answer', sdp: d.sdp });
    p.remoteSet = true; drainCands(p);
  }
  function closePeer(uid) {
    const p = peers.get(uid); if (!p) return;
    closePC(p); dropPlayer(p); if (p.el) { p.el.remove(); p.el = null; }
    peers.delete(uid); emit('peers');
  }

  /* ---------------- sinkron anggota (dari presence) ---------------- */
  function sync() {
    if (!room) return;
    const n = NET(); if (!n) return;
    const tree = n.ptree || {}, t = nowMs(), want = new Set();
    for (const uid in tree) {
      const p = tree[uid]; if (uid === n.uid || !p || p.vr !== room) continue;
      const tt = +p.t || 0, old = peers.get(uid), alive = !!old && (old.state === 'terhubung' || Date.now() - old.heardAt < 20000);
      if (t - tt > (alive ? 120000 : 45000)) continue;
      const la = leftAt.get(uid); if (la && tt < la - 1000) continue; // presence lama dari orang yang baru pamit
      want.add(uid);
    }
    want.forEach((uid) => { if (!peers.has(uid)) addPeer(uid, nameOf(uid)); else { const p = peers.get(uid), nm = nameOf(uid); if (p.name !== nm) { p.name = nm; emit('peers'); } } });
    peers.forEach((p, uid) => { if (!want.has(uid)) closePeer(uid); });
    stash.forEach((a, uid) => { if (!a.length || Date.now() - a[a.length - 1]._at > 20000) stash.delete(uid); });
    if (n.status === 'online' && !sigS) startSignal();
    emit('peers');
  }
  V.sync = sync;

  /* ---------------- tingkat suara / indikator bicara ---------------- */
  function tick() {
    const t = Date.now(), pn = (window.performance && performance.now()) || 0;
    if (local && local.paRaw && actx && actx.state !== 'running') actx.resume().catch(() => {}); // mik yang dikuatkan lewat AudioContext ikut diam kalau ini tertidur
    if (myAn && local && micOn()) {
      myAn.getByteTimeDomainData(myBuf);
      let mx = 0; for (let i = 0; i < myBuf.length; i++) { const v = Math.abs(myBuf[i] - 128); if (v > mx) mx = v; }
      myLevel = mx / 128;
    } else myLevel = 0;
    if (myLevel > 0.06) mySpeakT = t;
    const nsp = t - mySpeakT < 320;
    if (nsp !== mySpeaking) { mySpeaking = nsp; emit('speaking'); }
    relayTick(t);
    peers.forEach((p) => {
      if (p.pc && (p.pc.signalingState === 'closed' || p.pc.connectionState === 'closed') && !p.deadT) { p.deadT = 1; setTimeout(() => { p.deadT = 0; if (peers.get(p.uid) === p && p.pc && (p.pc.signalingState === 'closed' || p.pc.connectionState === 'closed')) retry(p); }, 400); }
      let lvl = 0;
      try { const ss = p.recv && p.recv.getSynchronizationSources ? p.recv.getSynchronizationSources() : null; if (ss && ss.length && pn - ss[0].timestamp < 700) lvl = ss[0].audioLevel || 0; } catch (e) { lvl = 0; }
      p.level = lvl;
      if (lvl > 0.015 && p.state === 'terhubung') p.speakT = t;
      if (p.state !== 'terhubung' && p.rl && p.rl.busyMs() > 250) p.speakT = t;
      const sp = t - p.speakT < 350;
      if (sp !== p.speaking) { p.speaking = sp; emit('speaking'); }
    });
  }
  V.peers = () => [...peers.values()].map((p) => ({ uid: p.uid, name: p.name, state: p.state, relay: p.relay || (p.state !== 'terhubung' && Date.now() - p.heardAt < 8000), speaking: p.speaking, vol: p.vol, level: p.level, tries: p.tries, polite: p.polite }));

  /* ---------------- masuk / keluar ---------------- */
  V.join = async function (rid) {
    if (joining) return false;
    if (room === rid) return true;
    const n = NET();
    if (!n || n.status !== 'online') { toast('Voice butuh koneksi online.', 'bad'); return false; }
    if (!V.supported()) { toast('Perangkat ini belum mendukung voice.', 'bad'); return false; }
    let r = rooms.get(rid);
    if (!r) { try { const x = await n.api('GET', 'vrooms/' + rid); if (x && typeof x.n === 'string') r = normRoom(rid, x); } catch (e) { /* abaikan */ } }
    if (!r) { toast('Room tidak ditemukan.', 'bad'); return false; }
    if (V.members(rid).filter((m) => !m.me).length >= r.c) { toast('Room penuh (' + r.c + ' orang).', 'bad'); return false; }
    joining = true; lastErr = ''; emit('state');
    try {
      if (room) leaveNow('pindah');
      // urutan penting di Android: jalur musik (volume media) dibuat DULU, baru mikrofon (mode panggilan)
      if (PA.DJ && PA.DJ.prime) { try { await PA.DJ.prime(); } catch (e) { /* abaikan */ } }
      const iceP = loadIce();
      local = await getMic();
      listenOnly = !local;
      if (listenOnly) toast('Mikrofon tidak aktif, kamu masuk sebagai pendengar. Izinkan mikrofon di pengaturan HP lalu masuk lagi.', 'bad');
      await iceP;
      room = rid; info = r; muted = false; deaf = false; needUnlock = false; leftAt.clear();
      applyMute(); setupMeter();
      if (n.lite) n.lite(true); // hemat sambungan selama di voice
      n.setMe({ vr: rid, vm: listenOnly ? 1 : 0, vd: 0 });
      startSignal(); startRooms();
      if (PA.DJ && PA.DJ.enter) PA.DJ.enter(rid);
      sync();
      clearInterval(tickT); tickT = setInterval(tick, 150);
      emit('state'); emit('rooms', V.list());
      return true;
    } catch (e) {
      console.error('voice join', e);
      leaveNow('gagal'); if (!room && n.lite) n.lite(false); toast('Gagal masuk voice. Coba lagi.', 'bad');
      return false;
    } finally { joining = false; emit('state'); }
  };
  function leaveNow(why) {
    const rid = room; if (!rid) return;
    peers.forEach((p) => { try { send(p, 'b', {}); } catch (e) { /* abaikan */ } });
    stopCapture();
    peers.forEach((p) => { closePC(p); dropPlayer(p); if (p.el) { p.el.remove(); p.el = null; } });
    peers.clear(); stash.clear();
    clearInterval(tickT); tickT = 0; stopMeter(); stopSignal();
    if (local) { closeMic(local); local = null; }
    if (PA.DJ && PA.DJ.exit) PA.DJ.exit();
    room = ''; info = null; muted = false; deaf = false; listenOnly = false; mySpeaking = false; myLevel = 0;
    const n = NET(); if (n && n.status === 'online') n.setMe({ vr: '', vm: 0, vd: 0 });
    if (why !== 'pindah' && n && n.lite) n.lite(false);
    if (!roomsWant) stopRooms();
    emit('state'); emit('peers');
  }
  V.leave = function () { leaveNow(); };

  /* ---------------- kait ke sistem ---------------- */
  function unlockAll() {
    if (!room) return;
    let any = false;
    peers.forEach((p) => { if (p.el && p.el.srcObject && p.el.paused) { any = true; const pr = p.el.play(); if (pr && pr.then) pr.then(() => { needUnlock = false; emit('state'); }).catch(() => {}); } });
    if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
    if (needUnlock && !any) { needUnlock = false; emit('state'); }
  }
  function wake() {
    if (!room) return;
    unlockAll(); sync();
    peers.forEach((p) => { if (p.state !== 'terhubung' && p.pc) { const s = p.pc.iceConnectionState; if (s === 'disconnected' || s === 'failed') iceRestart(p, p.pc); } });
  }
  function init() {
    const n = NET();
    document.addEventListener('pointerdown', unlockAll, true);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    window.addEventListener('online', wake);
    window.addEventListener('pagehide', () => { if (room) { const nn = NET(); peers.forEach((p) => { try { const body = { f: nn.uid, r: room, k: 'b', d: '{}', s: p.sid, t: SV }; nn.api('POST', 'vsig/' + p.uid, body, undefined, { keepalive: true }).catch(() => {}); } catch (e) { /* abaikan */ } }); } });
    if (n) {
      n.on('ptree', () => { if (room) sync(); });
      n.on('presence', () => { if (room) emit('peers'); emit('rooms', V.list()); });
      n.on('status', (s) => {
        if (s === 'online') { if (room) { startSignal(); startRooms(); if (PA.DJ && PA.DJ.reconnect) PA.DJ.reconnect(); n.setMe({ vr: room, vm: (muted || deaf || listenOnly) ? 1 : 0, vd: deaf ? 1 : 0 }); } else if (roomsWant > 0) startRooms(); }
        else { roomsReady = false; roomsErr = ''; lobbyTried = false; stopRooms(); sigS = null; emit('state'); }
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
  V._debug = { peers, rooms, sync, loadIce, state: () => ({ room, joining, muted, deaf, listenOnly, needUnlock, lastErr, hasLocal: !!local }), local: () => local };
})();
