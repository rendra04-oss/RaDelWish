/* RaDelWish MANIA — Voice room (WebRTC mesh, sinyal lewat presence Firebase) + pemutar musik YouTube/Spotify
   dengan "pulau dinamis" di tengah atas layar. */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const NET = () => PA.Net, U = () => PA.UI, G = () => PA.G;
  const V = (PA.Voice = {}), M = (PA.Music = {});
  const $ = (id) => document.getElementById(id);
  const h = (tag, attrs, ...kids) => { const e = document.createElement(tag); if (attrs) for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } kids.flat().forEach((c) => c != null && e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c)); return e; };
  const toast = (t) => { try { U().toast(t); } catch (e) { /* abaikan */ } };
  const play = (n) => { try { PA.Audio.play(n); } catch (e) { /* abaikan */ } };

  /* ======================================================================
     VOICE ROOM
     ====================================================================== */
  V.ROOMS = [
    { id: 'lobi', n: 'Lobi Umum', d: 'Ngobrol bebas dengan siapa saja.' },
    { id: 'santai', n: 'Ngobrol Santai', d: 'Santai sambil mancing.' },
    { id: 'mancing', n: 'Tim Mancing', d: 'Koordinasi berburu ikan langka.' },
    { id: 'musik', n: 'Ruang Musik', d: 'Dengarkan lagu bareng sambil ngobrol.' },
  ];
  const MAXP = 6;
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }] };
  let joining = false, room = '', local = null, muted = false, deaf = false, listenOnly = false, actx = null;
  const peers = new Map(); // uid -> {pc, id, init, el, an, lvl, speaking, vol, state, since, name, wasUp}
  let out = {}; // sinyal keluar: {uid:{o|a, i}}
  let tick = 0, pend = 0, myAn = null, mySpeaking = false;
  const uidOf = () => NET() && NET().uid;
  V.supported = () => !!(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  V.room = () => room;
  V.isSpeaking = (uid) => { if (!room) return false; if (uid === uidOf()) return mySpeaking && !muted; const p = peers.get(uid); return !!(p && p.speaking); };
  V.muted = () => muted;
  V.deaf = () => deaf;
  V.listenOnly = () => listenOnly;
  V.speakingSelf = () => mySpeaking && !muted;
  V.peers = () => [...peers.entries()].map(([uid, p]) => ({ uid, name: p.name, state: p.state, speaking: p.speaking, vol: p.vol }));
  V.members = (rid) => { const n = NET(), arr = []; if (!n) return arr; (n.players || []).forEach((p) => { if (p.vr === rid) arr.push(p); }); if (room === rid) arr.push({ uid: n.uid, n: (G() && G().state.name) || 'Aku', vm: muted ? 1 : 0, me: 1 }); return arr; };
  function audioCtx() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } } if (actx && actx.state === 'suspended') actx.resume().catch(() => {}); return actx; }
  function level(an, buf) { an.getByteTimeDomainData(buf); let m = 0; for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i] - 128); if (v > m) m = v; } return m / 128; }
  function pushState() { const n = NET(); if (n) n.setMe({ vr: room, vm: muted ? 1 : 0, vx: JSON.stringify(out) }); render(); }
  function publish() { clearTimeout(pend); pend = setTimeout(pushState, 60); }

  V.join = async function (rid) {
    const n = NET(); if (!n || n.status !== 'online') { toast('Online belum aktif — voice butuh server.'); return false; }
    if (!V.supported()) { toast('Perangkat ini belum mendukung voice.'); return false; }
    if (!V.ROOMS.find((r) => r.id === rid)) return false;
    if (room) V.leave(true);
    const cnt = V.members(rid).length; if (cnt >= MAXP) { toast('Ruangan penuh (maks ' + MAXP + ').'); return false; }
    room = rid; muted = false; listenOnly = false; out = {}; joining = true;
    try { local = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
    catch (e) { local = null; listenOnly = true; toast('Mikrofon tidak diizinkan — masuk sebagai pendengar.'); }
    joining = false;
    if (room !== rid) return false;
    const ac = audioCtx();
    if (local && ac) { try { myAn = ac.createAnalyser(); myAn.fftSize = 512; ac.createMediaStreamSource(local).connect(myAn); } catch (e) { myAn = null; } }
    pushState(); startLoop(); play('unlock'); toast('Masuk voice: ' + V.ROOMS.find((r) => r.id === rid).n); ui();
    return true;
  };
  V.leave = function (silent) {
    if (!room) return;
    peers.forEach((p, uid) => closePeer(uid)); peers.clear(); out = {};
    if (local) { local.getTracks().forEach((t) => t.stop()); local = null; }
    myAn = null; room = ''; muted = false; listenOnly = false; mySpeaking = false;
    clearInterval(tick); tick = 0; clearTimeout(pend); joining = false;
    const n = NET(); if (n) n.setMe({ vr: '', vm: 0, vx: '' });
    if (!silent) { play('tab'); toast('Keluar dari voice.'); } render(); ui();
  };
  const MIC = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  let micBusy = false;
  function setSenders(track) { peers.forEach((p) => { p.pc.getSenders().forEach((sn) => { if (!sn.track || sn.track.kind === 'audio' || !track) { try { sn.replaceTrack(track); } catch (e) { /* abaikan */ } } }); }); }
  V.toggleMute = async function () {
    if (!room || listenOnly || micBusy) return;
    micBusy = true;
    try {
      if (!muted) { muted = true; mySpeaking = false; setSenders(null); if (local) { local.getTracks().forEach((t) => t.stop()); local = null; myAn = null; } }
      else {
        try { local = await navigator.mediaDevices.getUserMedia({ audio: MIC, video: false }); muted = false; setSenders(local.getAudioTracks()[0]);
          const ac = audioCtx(); if (ac) { try { myAn = ac.createAnalyser(); myAn.fftSize = 512; ac.createMediaStreamSource(local).connect(myAn); } catch (e) { myAn = null; } } }
        catch (e) { toast('Mikrofon tidak bisa dinyalakan.'); }
      }
    } finally { micBusy = false; }
    pushState(); play('tab'); ui();
  };
  V.toggleDeaf = function () { if (!room) return; deaf = !deaf; peers.forEach((p) => { if (p.el) p.el.muted = deaf; }); if (deaf && !muted && !listenOnly) V.toggleMute(); play('tab'); ui(); };
  V.setVol = (uid, v) => { const p = peers.get(uid); if (p) { p.vol = v; if (p.el) p.el.volume = Math.max(0, Math.min(1, v)); } };

  function closePeer(uid) {
    const p = peers.get(uid); if (!p) return;
    try { p.pc.onconnectionstatechange = null; p.pc.ontrack = null; p.pc.close(); } catch (e) { /* abaikan */ }
    if (p.el) { p.el.srcObject = null; p.el.remove(); }
    delete out[uid]; peers.delete(uid);
  }
  function gathered(pc) {
    return new Promise((res) => {
      if (pc.iceGatheringState === 'complete') return res();
      const done = () => { pc.removeEventListener('icegatheringstatechange', chk); clearTimeout(t); res(); };
      const chk = () => { if (pc.iceGatheringState === 'complete') done(); };
      const t = setTimeout(done, 3500);
      pc.addEventListener('icegatheringstatechange', chk);
    });
  }
  function mkPeer(uid, init, name) {
    const pc = new RTCPeerConnection(ICE), p = { pc, id: '', init, el: null, an: null, lvl: 0, speaking: false, vol: 1, state: 'menyambung', since: Date.now(), name: name || 'Pemain', wasUp: false };
    peers.set(uid, p);
    if (local) local.getTracks().forEach((t) => pc.addTrack(t, local));
    else if (init || !listenOnly) pc.addTransceiver('audio', { direction: listenOnly ? 'recvonly' : 'sendrecv' });
    pc.ontrack = (ev) => {
      if (p.el) return;
      const st = ev.streams[0] || new MediaStream([ev.track]);
      const el = document.createElement('audio'); el.autoplay = true; el.playsInline = true; el.muted = deaf; el.volume = p.vol; el.srcObject = st; el.style.display = 'none'; document.body.appendChild(el); p.el = el; audioCtx();
      const kick = () => { if (p.el === el && el.paused) el.play().catch(() => {}); };
      el.play().catch(() => {}); setTimeout(kick, 400); setTimeout(kick, 1500);
      const ac = audioCtx(); if (ac) { try { p.an = ac.createAnalyser(); p.an.fftSize = 512; ac.createMediaStreamSource(st).connect(p.an); } catch (e) { p.an = null; } }
    };
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      p.state = s === 'connected' ? 'terhubung' : s === 'failed' || s === 'closed' ? 'gagal' : s === 'disconnected' ? 'terputus' : 'menyambung';
      if (s === 'connected') p.wasUp = true;
      render();
    };
    return p;
  }
  async function dial(uid, name) { // penelepon (uid lebih kecil)
    const p = mkPeer(uid, true, name), pc = p.pc;
    p.id = Math.random().toString(36).slice(2, 8);
    try {
      await pc.setLocalDescription(await pc.createOffer({ offerToReceiveAudio: true })); await gathered(pc);
      if (peers.get(uid) !== p) return;
      out[uid] = { o: pc.localDescription.sdp, i: p.id }; publish();
    } catch (e) { p.state = 'gagal'; }
  }
  async function answer(uid, name, offer) { // penerima
    const p = mkPeer(uid, false, name), pc = p.pc; p.id = offer.i;
    try {
      await pc.setRemoteDescription({ type: 'offer', sdp: offer.o });
      await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
      if (peers.get(uid) !== p) return;
      out[uid] = { a: pc.localDescription.sdp, i: p.id }; publish();
    } catch (e) { p.state = 'gagal'; }
  }
  function sig(tree, from, to) { const p = tree && tree[from]; if (!p || !p.vx) return null; try { const o = JSON.parse(p.vx); return o && o[to] || null; } catch (e) { return null; } }
  function sync() { // dipanggil tiap pohon presence berubah & tiap 2 dtk
    const n = NET(); if (!room || joining || !n || n.status !== 'online') return;
    const tree = n.ptree || {}, me = n.uid, now = n.now(); let changed = false;
    const here = new Set();
    for (const uid in tree) {
      const q = tree[uid]; if (uid === me || !q || q.vr !== room || now - (+q.t || 0) > 45000) continue;
      here.add(uid);
      const name = n.cleanName ? n.cleanName(q.n) : q.n, cur = peers.get(uid);
      if (cur) cur.name = name;
      const init = me < uid;
      if (init) {
        if (!cur) { if (here.size < MAXP) dial(uid, name); continue; }
        const a = sig(tree, uid, me);
        if (a && a.a && a.i === cur.id && cur.pc.signalingState === 'have-local-offer') cur.pc.setRemoteDescription({ type: 'answer', sdp: a.a }).catch(() => { cur.state = 'gagal'; });
      } else {
        const o = sig(tree, uid, me);
        if (o && o.o && (!cur || cur.id !== o.i)) { if (cur) { closePeer(uid); changed = true; } if (here.size < MAXP) answer(uid, name, o); }
      }
      // sambungan gagal terlalu lama → ulangi (penelepon membuat tawaran baru)
      if (cur && init && (cur.state === 'gagal' || (cur.state !== 'terhubung' && Date.now() - cur.since > 20000))) { closePeer(uid); dial(uid, name); }
    }
    peers.forEach((p, uid) => { if (!here.has(uid)) { closePeer(uid); changed = true; } });
    if (changed) { publish(); }
  }
  function startLoop() {
    if (tick) return;
    let n10 = 0;
    tick = setInterval(() => {
      sync(); n10++;
      let dirty = false;
      const buf = new Uint8Array(256);
      if (myAn) { const sp = level(myAn, buf) > 0.06; if (sp !== mySpeaking) { mySpeaking = sp; dirty = true; } }
      peers.forEach((p) => { if (p.an) { const sp = level(p.an, buf) > 0.05; if (sp !== p.speaking) { p.speaking = sp; dirty = true; } } });
      if (dirty || n10 % 10 === 0) render();
    }, 200);
  }
  const wake = () => { if (!room) return; audioCtx(); peers.forEach((p) => { if (p.el && p.el.paused) p.el.play().catch(() => {}); }); };
  ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  window.addEventListener('pagehide', () => { if (room) V.leave(true); });

  /* ======================================================================
     MUSIK (YouTube / Spotify) + pulau dinamis
     ====================================================================== */
  const LSK = 'pa_mq';
  let Q = [], qi = -1, playing = false, mvol = 80, ready = false, cur = { t: 0, d: 0 }, island = null, frame = null, open = false, titleEl, eq, playB, panelQ, tbar, volR;
  try { const o = JSON.parse(localStorage.getItem(LSK) || '{}'); Q = Array.isArray(o.q) ? o.q.filter((x) => x && x.k && x.id).slice(0, 40) : []; qi = Q.length ? Math.min(o.i | 0, Q.length - 1) : -1; mvol = o.v >= 0 && o.v <= 100 ? o.v : 80; } catch (e) { /* abaikan */ }
  const saveQ = () => { try { localStorage.setItem(LSK, JSON.stringify({ q: Q, i: qi, v: mvol })); } catch (e) { /* abaikan */ } };
  M.parse = function (txt) {
    txt = String(txt || '').trim(); if (!txt) return null;
    let u; try { u = new URL(/^https?:\/\//i.test(txt) ? txt : 'https://' + txt); } catch (e) { return null; }
    const host = u.hostname.replace(/^www\./, '').replace(/^m\./, ''), path = u.pathname;
    const idOk = (s) => /^[\w-]{6,64}$/.test(s || '');
    if (host === 'youtu.be') { const id = path.slice(1).split('/')[0]; return idOk(id) ? { k: 'yt', id } : null; }
    if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v'), l = u.searchParams.get('list');
      if (v && idOk(v) && v.length === 11) return { k: 'yt', id: v, list: l && idOk(l) ? l : '' };
      const m = path.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/); if (m) return { k: 'yt', id: m[1] };
      if (l && idOk(l)) return { k: 'ytp', id: l };
      return null;
    }
    if (host === 'open.spotify.com' || host === 'spotify.link') {
      const m = path.match(/\/(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]{10,32})/); if (m) return { k: 'sp', id: m[2], type: m[1] };
      return null;
    }
    return null;
  };
  const srcOf = (it) => it.k === 'sp' ? 'https://open.spotify.com/embed/' + it.type + '/' + it.id + '?utm_source=generator&theme=0'
    : it.k === 'ytp' ? 'https://www.youtube.com/embed/videoseries?list=' + it.id + '&enablejsapi=1&autoplay=1&playsinline=1&rel=0'
    : 'https://www.youtube.com/embed/' + it.id + '?enablejsapi=1&autoplay=1&playsinline=1&rel=0' + (it.list ? '&list=' + it.list : '');
  const isYT = (it) => it && (it.k === 'yt' || it.k === 'ytp');
  const cmd = (func, args) => { if (frame && frame.contentWindow) try { frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*'); } catch (e) { /* abaikan */ } };
  M.queue = () => Q.slice(); M.index = () => qi; M.playing = () => playing; M.volume = () => mvol;
  M.add = function (txt) {
    const it = M.parse(txt); if (!it) { toast('Tautan tidak dikenali. Pakai link YouTube atau Spotify.'); return false; }
    if (Q.length >= 40) { toast('Antrean penuh (40).'); return false; }
    it.t = it.k === 'sp' ? 'Spotify ' + ({ track: 'lagu', album: 'album', playlist: 'playlist', episode: 'episode', show: 'podcast', artist: 'artis' })[it.type] : it.k === 'ytp' ? 'Playlist YouTube' : 'Video YouTube';
    Q.push(it); saveQ(); fetchTitle(it);
    if (qi < 0) { qi = 0; saveQ(); }
    showIsland(); renderIsland(); fire(); if (!frame) M.play(qi); return true;
  };
  function fetchTitle(it) {
    const url = it.k === 'sp' ? 'https://open.spotify.com/' + it.type + '/' + it.id : it.k === 'ytp' ? 'https://www.youtube.com/playlist?list=' + it.id : 'https://www.youtube.com/watch?v=' + it.id;
    const ep = it.k === 'sp' ? 'https://open.spotify.com/oembed?url=' : 'https://www.youtube.com/oembed?format=json&url=';
    try { fetch(ep + encodeURIComponent(url)).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.title) { it.t = String(j.title).slice(0, 80); saveQ(); renderIsland(); fire(); } }).catch(() => {}); } catch (e) { /* abaikan */ }
  }
  M.remove = function (i) { if (i < 0 || i >= Q.length) return; Q.splice(i, 1); if (i < qi) qi--; else if (i === qi) { qi = Q.length ? Math.min(qi, Q.length - 1) : -1; loadCur(false); } saveQ(); renderIsland(); fire(); };
  function loadCur(auto) {
    ready = false; cur = { t: 0, d: 0 }; playing = false;
    if (frame) { frame.src = 'about:blank'; frame.remove(); frame = null; }
    const it = Q[qi]; const holder = $('isl-player'); if (!it || !holder) { renderIsland(); return; }
    frame = h('iframe', { allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: false, title: 'Pemutar', referrerpolicy: 'strict-origin-when-cross-origin', loading: 'eager' });
    frame.className = 'isl-fr' + (it.k === 'sp' ? ' sp' : '');
    frame.addEventListener('load', () => { if (isYT(it)) { try { frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) { /* abaikan */ } cmd('setVolume', [mvol]); } });
    frame.src = srcOf(it); holder.appendChild(frame); playing = !!auto && isYT(it); renderIsland();
  }
  M.play = function (i) { if (i != null && i >= 0 && i < Q.length) { qi = i; saveQ(); loadCur(true); return; } if (qi < 0) { toast('Antrean kosong. Tambahkan link YouTube/Spotify.'); return; } if (!frame) { loadCur(true); return; } const it = Q[qi]; if (isYT(it)) { cmd('playVideo'); playing = true; } renderIsland(); fire(); };
  M.pause = function () { const it = Q[qi]; if (isYT(it)) { cmd('pauseVideo'); playing = false; } renderIsland(); fire(); };
  M.toggle = function () { if (playing) M.pause(); else M.play(); };
  M.next = function () { if (!Q.length) return; qi = (qi + 1) % Q.length; saveQ(); loadCur(true); fire(); };
  M.prev = function () { if (!Q.length) return; qi = (qi - 1 + Q.length) % Q.length; saveQ(); loadCur(true); fire(); };
  M.setVolume = function (v) { mvol = Math.max(0, Math.min(100, v | 0)); cmd('setVolume', [mvol]); saveQ(); };
  M.stop = function () { if (frame) { frame.src = 'about:blank'; frame.remove(); frame = null; } playing = false; renderIsland(); fire(); };
  const subs = []; M.onChange = (f) => subs.push(f); const fire = () => subs.forEach((f) => { try { f(); } catch (e) { /* abaikan */ } });
  window.addEventListener('message', (ev) => {
    if (!frame || ev.source !== frame.contentWindow || typeof ev.data !== 'string') return;
    let d; try { d = JSON.parse(ev.data); } catch (e) { return; }
    if (!d) return;
    if (d.event === 'onReady') { ready = true; cmd('setVolume', [mvol]); }
    else if (d.event === 'onStateChange') { const s = d.info; if (s === 1) playing = true; else if (s === 2) playing = false; else if (s === 0) { if (Q[qi] && Q[qi].k === 'yt' && !Q[qi].list) { M.next(); return; } playing = false; } renderIsland(); fire(); }
    else if (d.event === 'infoDelivery' && d.info) {
      if (typeof d.info.currentTime === 'number') cur.t = d.info.currentTime; if (typeof d.info.duration === 'number' && d.info.duration > 0) cur.d = d.info.duration;
      if (typeof d.info.playerState === 'number') { const pl = d.info.playerState === 1; if (pl !== playing) { playing = pl; renderIsland(); fire(); } }
      const vd = d.info.videoData; if (vd && vd.title && Q[qi] && Q[qi].t !== vd.title && isYT(Q[qi])) { Q[qi].t = String(vd.title).slice(0, 80); saveQ(); renderIsland(); fire(); }
      updBar();
    }
  });
  const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function buildIsland() {
    if (island) return; if (!$('hud')) return;
    titleEl = h('span', { class: 'isl-t' }, 'Musik');
    eq = h('span', { class: 'isl-eq' }, h('i'), h('i'), h('i'), h('i'));
    const mkb = (cls, label, fn, txt) => h('button', { class: 'isl-b ' + cls, 'aria-label': label, onclick: (e) => { e.stopPropagation(); fn(); } }, txt);
    playB = mkb('pl', 'Putar/jeda', () => M.toggle(), '▶');
    const micB = mkb('mic', 'Mikrofon', () => V.toggleMute(), '🎙'); micB.id = 'isl-mic';
    const vB = h('span', { class: 'isl-v', id: 'isl-v' });
    tbar = h('div', { class: 'isl-bar' }, h('i'));
    volR = h('input', { type: 'range', min: 0, max: 100, value: mvol, 'aria-label': 'Volume musik', oninput: (e) => M.setVolume(+e.target.value) });
    panelQ = h('div', { class: 'isl-q' });
    const inp = h('input', { type: 'text', placeholder: 'Tempel link YouTube / Spotify', id: 'isl-in', autocomplete: 'off' });
    const addB = h('button', { class: 'btn sm cta', onclick: () => { if (M.add(inp.value)) inp.value = ''; } }, 'Tambah');
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') addB.click(); e.stopPropagation(); });
    inp.addEventListener('keyup', (e) => e.stopPropagation());
    island = h('div', { id: 'isl', class: 'isl', hidden: true },
      h('div', { class: 'isl-pill', onclick: () => toggleIsland() }, eq, titleEl, vB, mkb('pv', 'Sebelumnya', () => M.prev(), '⏮'), playB, mkb('nx', 'Berikutnya', () => M.next(), '⏭'), micB),
      h('div', { class: 'isl-panel' },
        h('div', { id: 'isl-player', class: 'isl-player' }),
        h('div', { class: 'isl-ctl' }, mkb('pv', 'Sebelumnya', () => M.prev(), '⏮'), mkb('pl big', 'Putar/jeda', () => M.toggle(), '⏯'), mkb('nx', 'Berikutnya', () => M.next(), '⏭'), mkb('x', 'Tutup pemutar', () => { M.stop(); Q.length || hideIsland(); toggleIsland(false); }, '⏹'), h('label', { class: 'isl-vol' }, '🔊', volR)),
        tbar, h('div', { class: 'isl-add' }, inp, addB), panelQ));
    $('hud').appendChild(island);
  }
  function toggleIsland(v) { if (!island) return; open = v == null ? !open : v; island.classList.toggle('open', open); renderIsland(); }
  function showIsland() { buildIsland(); if (island) { island.hidden = false; if (!frame && qi >= 0 && Q[qi]) loadHolder(); } }
  function hideIsland() { if (island && !Q.length && !room) island.hidden = true; }
  function loadHolder() { /* iframe dimuat saat pertama kali diputar, bukan saat tampil */ }
  function updBar() { if (tbar && tbar.firstChild) tbar.firstChild.style.width = (cur.d ? Math.min(100, (cur.t / cur.d) * 100) : 0) + '%'; }
  function renderIsland() {
    if (!island || !playB) return;
    const it = Q[qi];
    titleEl.textContent = it ? it.t || 'Musik' : room ? 'Voice: ' + (V.ROOMS.find((r) => r.id === room) || {}).n : 'Musik';
    island.classList.toggle('on', playing); island.classList.toggle('empty', !it);
    playB.textContent = playing ? '⏸' : '▶'; playB.disabled = !it || (it && it.k === 'sp');
    island.classList.toggle('sp', !!it && it.k === 'sp');
    island.classList.toggle('vc', !!room);
    const mic = $('isl-mic'); if (mic) { mic.hidden = !room || listenOnly; mic.classList.toggle('off', muted); mic.textContent = muted ? '🔇' : '🎙'; mic.classList.toggle('sp2', mySpeaking && !muted); }
    const v = $('isl-v'); if (v) v.textContent = room ? '· ' + V.members(room).length + ' orang' : '';
    if (panelQ) {
      panelQ.innerHTML = '';
      Q.forEach((q, i) => panelQ.appendChild(h('div', { class: 'qi' + (i === qi ? ' cur' : '') }, h('button', { class: 'qn', onclick: () => M.play(i) }, (i === qi && playing ? '♪ ' : '') + (q.t || q.k)), h('button', { class: 'qx', 'aria-label': 'Hapus', onclick: () => M.remove(i) }, '✕'))));
      if (!Q.length) panelQ.appendChild(h('div', { class: 'qe' }, 'Antrean kosong.'));
    }
    if (volR && +volR.value !== mvol) volR.value = mvol;
    if (island.hidden && (Q.length || room)) island.hidden = false;
    if (!Q.length && !room && !open) island.hidden = true;
  }
  M.showIsland = () => { showIsland(); toggleIsland(true); };

  /* ======================================================================
     TAB "Suara" (voice + musik)
     ====================================================================== */
  let mode = 'voice', timer = 0, bodyEl = null;
  const showing = () => !!(bodyEl && bodyEl.isConnected && bodyEl.dataset.tab === 'suara' && $('modal') && !$('modal').hidden);
  function render() { renderIsland(); if (showing()) tabBody(bodyEl); }
  function ui() { render(); }
  function chip(name, sp, mu, me) { return h('span', { class: 'vchip' + (sp ? ' sp' : '') + (me ? ' me' : '') }, (mu ? '🔇 ' : sp ? '🔊 ' : '') + name); }
  function tabBody(b) {
    const keep = b.querySelector('input[type=range]:active'); if (keep) return; // jangan bangun ulang saat menggeser slider
    const ae = document.activeElement; if (ae && b.contains(ae) && ae.tagName === 'INPUT' && ae.type === 'text') return;
    b.innerHTML = '';
    b.appendChild(h('div', { class: 'sub' }, [['voice', 'Voice Room'], ['musik', 'Musik']].map(([id, n]) => h('button', { class: 'btn sm' + (mode === id ? ' on' : ''), onclick: () => { mode = id; play('tab'); tabBody(b); } }, n))));
    if (mode === 'musik') return tabMusic(b);
    const n = NET(), online = n && n.status === 'online';
    if (!online) b.appendChild(h('p', { class: 'small dim' }, 'Voice room butuh koneksi online. Masuk dulu lewat tombol Online.'));
    if (!V.supported()) b.appendChild(h('p', { class: 'small dim' }, 'Perangkat ini belum mendukung voice.'));
    if (room) {
      const r = V.ROOMS.find((x) => x.id === room);
      const ctl = h('div', { class: 'vctl' },
        h('button', { class: 'btn sm ' + (muted ? 'bad' : 'ok'), disabled: listenOnly, onclick: () => V.toggleMute() }, listenOnly ? 'Hanya dengar' : muted ? '🔇 Mik mati' : '🎙 Mik nyala'),
        h('button', { class: 'btn sm ' + (deaf ? 'bad' : ''), onclick: () => V.toggleDeaf() }, deaf ? '🔇 Suara dimatikan' : '🔊 Suara nyala'),
        h('button', { class: 'btn sm bad', onclick: () => V.leave() }, 'Keluar'));
      b.appendChild(h('div', { class: 'vnow' }, h('h4', null, '🎧 ' + r.n), ctl));
      const ps = V.peers();
      const list = h('div', { class: 'vmem' }, chip((G().state.name || 'Aku') + ' (kamu)', V.speakingSelf(), muted, true));
      V.members(room).filter((m) => !m.me).forEach((m) => {
        const pe = ps.find((x) => x.uid === m.uid);
        list.appendChild(h('div', { class: 'vrow' }, chip(m.n, pe && pe.speaking, m.vm, false), h('small', { class: 'dim' }, pe ? pe.state : 'menunggu…'),
          pe ? h('input', { type: 'range', min: 0, max: 100, value: Math.round(pe.vol * 100), 'aria-label': 'Volume ' + m.n, oninput: (e) => V.setVol(m.uid, e.target.value / 100) }) : null));
      });
      b.appendChild(list);
      if (V.members(room).length < 2) b.appendChild(h('p', { class: 'small', style: 'color:#e8a020;font-weight:800' }, 'Baru kamu sendiri di ruangan ini. Suara baru terdengar kalau ada pemain lain yang masuk ke ruangan yang sama.'));
      b.appendChild(h('p', { class: 'small dim' }, 'Suara langsung antar pemain (peer-to-peer). Jika ada yang tidak terdengar, coba keluar lalu masuk lagi.'));
    }
    const rl = h('div', { class: 'list' }); b.appendChild(rl);
    V.ROOMS.forEach((r) => {
      const mem = V.members(r.id), on = room === r.id;
      rl.appendChild(h('div', { class: 'item' + (on ? ' eq' : '') }, h('div', { class: 'ic' }, h('img', { src: PA.iconURL('users'), alt: '', style: 'image-rendering:pixelated' })),
        h('div', { class: 'grow' }, h('h4', null, r.n + ' · ' + mem.length + '/' + MAXP), h('p', null, r.d), mem.length ? h('p', { class: 'dim' }, mem.map((m) => m.n).join(', ')) : null),
        h('div', { class: 'act' }, h('button', { class: 'btn sm ' + (on ? 'bad' : 'cta'), disabled: !online || (!on && mem.length >= MAXP), onclick: () => (on ? V.leave() : V.join(r.id).then(() => tabBody(b))) }, on ? 'Keluar' : 'Gabung'))));
    });
  }
  function tabMusic(b) {
    b.appendChild(h('p', { class: 'small dim', style: 'margin:.3rem 0' }, 'Tempel link YouTube (video/playlist) atau Spotify (lagu/album/playlist). Pemutar muncul sebagai pulau dinamis di atas layar — ketuk untuk membuka kontrol.'));
    const inp = h('input', { type: 'text', placeholder: 'https://youtu.be/…  atau  https://open.spotify.com/…', autocomplete: 'off', class: 'minp' });
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') add.click(); }); inp.addEventListener('keyup', (e) => e.stopPropagation());
    const add = h('button', { class: 'btn sm cta', onclick: () => { if (M.add(inp.value)) { inp.value = ''; tabBody(b); } } }, 'Tambah');
    b.appendChild(h('div', { class: 'madd' }, inp, add));
    b.appendChild(h('div', { class: 'vctl' }, h('button', { class: 'btn sm ok', onclick: () => { showIsland(); toggleIsland(true); if (qi >= 0 && !frame) M.play(qi); else if (qi < 0) toast('Tambahkan lagu dulu.'); } }, '▶ Buka pemutar'), h('button', { class: 'btn sm', onclick: () => { M.stop(); } }, '⏹ Hentikan')));
    const list = h('div', { class: 'list' }); b.appendChild(list);
    if (!Q.length) list.appendChild(h('p', { class: 'small dim' }, 'Antrean masih kosong.'));
    Q.forEach((q, i) => list.appendChild(h('div', { class: 'item' + (i === qi ? ' eq' : '') }, h('div', { class: 'ic' }, h('img', { src: PA.iconURL('music'), alt: '', style: 'image-rendering:pixelated' })),
      h('div', { class: 'grow' }, h('h4', null, q.t || q.k), h('p', null, q.k === 'sp' ? 'Spotify' : 'YouTube')),
      h('div', { class: 'act' }, h('button', { class: 'btn sm ok', onclick: () => { showIsland(); M.play(i); tabBody(b); } }, i === qi && playing ? '♪' : 'Putar'), h('button', { class: 'btn sm bad', onclick: () => { M.remove(i); tabBody(b); } }, 'Hapus')))));
  }
  function tabSuara(b) {
    bodyEl = b; b.dataset.tab = 'suara'; tabBody(b); clearInterval(timer);
    timer = setInterval(() => { if (!showing() || bodyEl !== b) { clearInterval(timer); if (bodyEl === b) bodyEl = null; return; } tabBody(b); }, 1500);
  }
  function init() {
    buildIsland(); renderIsland();
    const n = NET(); if (n) { n.on('ptree', () => { if (room) sync(); }); n.on('presence', () => { if (room) render(); }); }
    if (Q.length) { showIsland(); }
  }
  if (U() && !U().TABS.find((t) => t.id === 'suara')) U().registerTab({ id: 'suara', n: 'Suara', i: 'music', fn: tabSuara }, 'stat');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
  V._debug = { peers, sync };
})();
