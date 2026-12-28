/* RaDelWish MANIA — YouTube untuk bot musik.
   Cari lagu lewat YouTube Data API (kuncinya dibaca dari database: config/voice/yt).
   Putar lewat pemutar resmi YouTube di kotak video kecil yang selalu terlihat (aturan YouTube:
   pemutar minimal 200x200, tidak boleh ditutupi, tidak boleh jalan di latar belakang). */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const YT = (PA.YT = {});
  const API = 'https://www.googleapis.com/youtube/v3/';
  const LS_CACHE = 'radelwish.yt.cache2', LS_POS = 'radelwish.yt.pos';
  const TTL = 24 * 3600e3, CACHE_MAX = 40, ID = /^[\w-]{11}$/;
  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan */ } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fail = (code) => Object.assign(new Error(code), { code });
  const safe = (fn) => { try { return fn(); } catch (e) { return undefined; } };

  /* ---------------- teks ---------------- */
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  const decode = (s) => String(s || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] !== '#') return ENT[e.toLowerCase()] || m;
    const c = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1);
    return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : m;
  });
  /* potong tanpa membelah emoji; panjang dihitung sama seperti di rules database */
  const cut = (s, n) => { let o = ''; for (const ch of String(s)) { if (o.length + ch.length > n) break; o += ch; } return o; };
  const title = (s) => cut(decode(s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim(), 60).trim() || 'Video YouTube';
  const secs = (iso) => { const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso || ''); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0; };

  /* ---------------- link ---------------- */
  YT.isLink = (s) => /^\s*(https?:\/\/)?([\w-]+\.)*(youtube\.com|youtu\.be|youtube-nocookie\.com)(\/|$)/i.test(String(s || ''));
  YT.videoId = function (s) {
    if (!YT.isLink(s)) return '';
    let u; try { const t = String(s).trim(); u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t); } catch (e) { return ''; }
    let id = '';
    if (/(^|\.)youtu\.be$/i.test(u.hostname)) id = u.pathname.split('/')[1] || '';
    else if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
    else { const m = /^\/(shorts|embed|live|v)\/([\w-]{11})(\/|$)/.exec(u.pathname); if (m) id = m[2]; }
    return ID.test(id) ? id : '';
  };

  /* ---------------- kunci API ---------------- */
  let key = '', keyAt = 0, keyP = null;
  YT.key = function (force) {
    if (!force && keyAt && Date.now() - keyAt < (key ? 600000 : 15000)) return Promise.resolve(key);
    if (keyP) return keyP;
    const n = PA.Net;
    if (!n || n.status !== 'online') return Promise.resolve(key);
    keyP = n.api('GET', 'config/voice/yt')
      .then((v) => { key = typeof v === 'string' && /^[\w-]{20,100}$/.test(v.trim()) ? v.trim() : ''; keyAt = Date.now(); })
      .catch(() => {})
      .then(() => { keyP = null; return key; });
    return keyP;
  };
  YT.hasKey = () => !!key;

  async function get(path, params) {
    const k = await YT.key();
    if (!k) throw fail('nokey');
    const url = API + path + '?' + new URLSearchParams(Object.assign({}, params, { key: k }));
    const ab = new AbortController(), to = setTimeout(() => ab.abort(), 10000);
    let res, body = null;
    try { res = await fetch(url, { signal: ab.signal }); body = await res.json().catch(() => null); } catch (e) { throw fail('jaringan'); } finally { clearTimeout(to); }
    if (res.ok && body) return body;
    const why = JSON.stringify((body && body.error) || '');
    if (/quota|rateLimit|dailyLimit/i.test(why)) throw fail('kuota');
    if (res.status === 401 || res.status === 403 || (res.status === 400 && /API key|keyInvalid|API_KEY/i.test(why))) { keyAt = 0; throw fail('kunci'); }
    throw fail('jaringan');
  }

  /* ---------------- cari (hasil disimpan 24 jam supaya jatah harian hemat) ---------------- */
  const readCache = () => { const c = lsGet(LS_CACHE); return c && typeof c === 'object' ? c : {}; };
  function writeCache(c) {
    const o = {};
    Object.keys(c).sort((a, b) => c[b].t - c[a].t).slice(0, CACHE_MAX).forEach((k) => (o[k] = c[k]));
    lsSet(LS_CACHE, o);
  }
  YT.search = async function (query) {
    const q = String(query || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!q) return [];
    const at = '?' + q.toLowerCase(), hit = readCache()[at];
    if (hit && Array.isArray(hit.r) && hit.r.length && Date.now() - hit.t < TTL) return hit.r;
    const s = await get('search', { part: 'snippet', type: 'video', videoEmbeddable: 'true', videoSyndicated: 'true', maxResults: '8', regionCode: 'ID', q });
    const list = (s.items || [])
      .filter((x) => x && x.id && ID.test(x.id.videoId || '') && x.snippet && x.snippet.liveBroadcastContent !== 'upcoming')
      .map((x) => ({ v: x.id.videoId, n: title(x.snippet.title), c: cut(decode(x.snippet.channelTitle), 40), d: 0, live: x.snippet.liveBroadcastContent === 'live' }));
    if (!list.length) return list;
    try {
      const v = await get('videos', { part: 'contentDetails', id: list.map((x) => x.v).join(',') });
      const d = {};
      (v.items || []).forEach((x) => (d[x.id] = secs(x.contentDetails && x.contentDetails.duration)));
      list.forEach((x) => (x.d = d[x.v] || 0));
    } catch (e) { /* durasi boleh kosong */ }
    const c = readCache(); c[at] = { t: Date.now(), r: list }; writeCache(c);
    return list;
  };
  /* keterangan satu video (untuk link yang ditempel) */
  YT.info = async function (vid) {
    try {
      const v = await get('videos', { part: 'snippet,contentDetails,status', id: vid });
      const x = (v.items || [])[0];
      if (!x) return { gone: true };
      if (x.status && x.status.embeddable === false) return { blocked: true };
      return { v: vid, n: title(x.snippet && x.snippet.title), d: secs(x.contentDetails && x.contentDetails.duration) };
    } catch (e) { return { v: vid, n: 'Video YouTube', d: 0 }; } // tanpa kunci pun link tetap bisa diputar
  };

  /* ---------------- pemutar ---------------- */
  let box = null, els = {}, player = null, ready = false, apiP = null, want = null, loaded = '';
  let hidden = false, vol = 1, muted = false, stopT = 0, hintT = 0, lastSeek = 0, aligned = '', floatPos = lsGet(LS_POS);
  YT.onChange = null;
  const changed = () => { if (YT.onChange) safe(YT.onChange); };

  /* Setelah update di dalam aplikasi, alamat halaman game berawalan blob: dan permintaan ke YouTube dari
     halaman seperti itu tidak membawa Referer (video ditolak, Error 153). Di situ pemutar dipasang di dalam
     bingkai beralamat asli (style.css, selalu ada di APK). Selain itu pemutar hidup di halaman ini. */
  let win = window, hostP = null;
  function host() {
    if (hostP) return hostP;
    if (location.protocol !== 'blob:' || !/^https?:/.test(location.origin)) return (hostP = Promise.resolve(window));
    hostP = new Promise((res, rej) => {
      const f = document.createElement('iframe');
      f.title = 'Video YouTube'; f.setAttribute('allow', 'autoplay; encrypted-media');
      const bad = () => { clearTimeout(to); hostP = null; f.remove(); rej(fail('jaringan')); };
      const to = setTimeout(bad, 10000);
      f.onload = () => {
        const d = safe(() => f.contentDocument);
        if (!d || !d.body) return bad();
        clearTimeout(to);
        d.body.textContent = '';
        d.documentElement.style.cssText = 'height:100%;background:#000';
        d.body.style.cssText = 'margin:0;height:100%;overflow:hidden;background:#000';
        res(f.contentWindow);
      };
      f.src = location.origin + '/style.css';
      els.frame.textContent = ''; els.frame.appendChild(f);
    });
    return hostP;
  }

  function loadApi() {
    if (win.YT && win.YT.Player) return Promise.resolve();
    if (apiP) return apiP;
    apiP = new Promise((res, rej) => {
      const w = win, prev = w.onYouTubeIframeAPIReady;
      const s = w.document.createElement('script');
      const bad = () => { if (w.YT && w.YT.Player) return; apiP = null; s.remove(); rej(fail('jaringan')); };
      w.onYouTubeIframeAPIReady = () => { if (prev) safe(prev); res(); };
      s.src = 'https://www.youtube.com/iframe_api'; s.onerror = bad;
      w.document.head.appendChild(s);
      setTimeout(bad, 15000);
    });
    return apiP;
  }

  const SVGNS = 'http://www.w3.org/2000/svg';
  function icon(d) {
    const s = document.createElementNS(SVGNS, 'svg'), p = document.createElementNS(SVGNS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    p.setAttribute('d', d); s.appendChild(p); return s;
  }
  function build() {
    if (box) return;
    const h = PA.UI.h;
    els.name = h('b', null, 'YouTube');
    els.hint = h('small', { hidden: true }, '');
    els.open = h('button', { type: 'button', class: 'yt-b yt-open', 'aria-label': 'Buka voice room', title: 'Buka voice room', onclick: () => PA.VoiceUI && PA.VoiceUI.open() }, icon('M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7'));
    els.hide = h('button', { type: 'button', class: 'yt-b', 'aria-label': 'Sembunyikan video (musik di HP ini berhenti)', title: 'Sembunyikan video', onclick: () => YT.setHidden(true) }, icon('M6 6l12 12M18 6L6 18'));
    els.bar = h('div', { class: 'yt-bar' }, h('span', { class: 'yt-name' }, els.name, els.hint), els.open, els.hide);
    els.frame = h('div', { class: 'yt-frame' });
    box = h('div', { id: 'yt-box', hidden: true, role: 'region', 'aria-label': 'Video YouTube' }, els.bar, els.frame);
    document.body.appendChild(box);
    drag(els.bar);
  }
  /* geser kotak video saat bermain */
  function drag(bar) {
    let d = null;
    bar.addEventListener('pointerdown', (e) => {
      if (box.classList.contains('docked') || e.target.closest('button')) return;
      const r = box.getBoundingClientRect();
      d = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
      safe(() => bar.setPointerCapture(e.pointerId)); e.preventDefault();
    });
    bar.addEventListener('pointermove', (e) => { if (!d || e.pointerId !== d.id) return; floatPos = { x: e.clientX - d.dx, y: e.clientY - d.dy }; YT.place(); });
    const end = () => { if (d) { d = null; lsSet(LS_POS, floatPos); } };
    bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
  }

  /* di layar voice: menempel di tempat yang disediakan; di luar: kotak melayang */
  YT.place = function () {
    if (!box || box.hidden) return;
    const r = PA.VoiceUI && PA.VoiceUI.videoRect ? PA.VoiceUI.videoRect() : null;
    box.classList.toggle('docked', !!r);
    const W = window.innerWidth, H = window.innerHeight;
    let x, y, w, h;
    if (r) { x = r.x; y = r.y; w = r.w; h = r.h; } else {
      w = 204; h = 236;
      /* bawaan: kanan, jangan sampai menutup tombol pancing di bawah */
      const p = floatPos && isFinite(floatPos.x) && isFinite(floatPos.y) ? floatPos : { x: W - w - 8, y: Math.max(46, Math.min(Math.round(H * 0.22), H - h - 58)) };
      x = p.x; y = p.y;
    }
    x = Math.round(clamp(x, 0, Math.max(0, W - w))); y = Math.round(clamp(y, 0, Math.max(0, H - h)));
    const s = box.style; s.left = x + 'px'; s.top = y + 'px'; s.width = w + 'px'; s.height = h + 'px';
  };
  function show() {
    if (box) { box.hidden = !want || hidden; YT.place(); }
  }
  function setHint(t) { if (!els.hint) return; els.hint.textContent = t; els.hint.hidden = !t; }
  function armHint() {
    clearTimeout(hintT);
    if (!want || want.paused) { setHint(''); return; }
    hintT = setTimeout(() => {
      if (!want || want.paused || hidden || document.hidden) return;
      const st = ready ? safe(() => player.getPlayerState()) : -1;
      if (st !== 1 && st !== 3) setHint('Ketuk videonya untuk memutar');
    }, 4500);
  }
  function applyVol() {
    if (!player || !ready) return;
    safe(() => { player.setVolume(Math.round(vol * 100)); if (muted) player.mute(); else player.unMute(); });
  }

  function makePlayer() {
    const d = win.document, at = win === window ? els.frame : d.body;
    const f = d.createElement('iframe');
    f.id = 'yt-if'; f.title = 'Pemutar YouTube'; f.style.cssText = 'display:block;width:100%;height:100%;border:0';
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    f.setAttribute('allow', 'autoplay; encrypted-media');
    const origin = /^https?:$/.test(win.location.protocol) ? '&origin=' + encodeURIComponent(win.location.origin) : '';
    loaded = want.vid; ready = false;
    f.src = 'https://www.youtube.com/embed/' + want.vid + '?enablejsapi=1&playsinline=1&rel=0&fs=0&autoplay=' + (want.paused ? 0 : 1) + '&start=' + Math.floor(Math.max(0, want.pos())) + origin;
    at.textContent = ''; at.appendChild(f);
    player = new win.YT.Player(f, { events: { onReady, onStateChange, onError } });
  }
  function onReady() { ready = true; applyVol(); apply(); }
  function onStateChange(e) {
    const st = e.data;
    if (!want) { if (st === 1) safe(() => player.pauseVideo()); return; }
    if (st === 1) {
      if (want.paused || hidden || document.hidden) { safe(() => player.pauseVideo()); return; }
      clearTimeout(hintT); setHint(''); applyVol();
      const d = safe(() => player.getDuration()) || 0;
      want.on('playing', d);
      drift();
    } else if (st === 0) {
      const v = safe(() => player.getVideoData()) || {};
      if (!v.video_id || v.video_id === want.vid) want.on('ended');
    }
  }
  function onError(e) { clearTimeout(hintT); if (want) want.on('error', e && e.data); }

  /* samakan keadaan pemutar dengan keadaan room */
  function apply() {
    if (!want) return;
    show();
    if (hidden || document.hidden) { if (ready) safe(() => player.pauseVideo()); return; }
    if (!player) {
      const w = want;
      host().then((h) => { win = h; return loadApi(); }).then(() => { if (want && !player && !hidden && !document.hidden) makePlayer(); armHint(); }).catch(() => { if (want === w) w.on('error', 'api'); });
      return;
    }
    if (!ready) return; // onReady memanggil apply() lagi
    const pos = Math.max(0, want.pos());
    safe(() => {
      const st = player.getPlayerState();
      if (loaded !== want.vid) {
        loaded = want.vid; lastSeek = 0;
        const a = { videoId: want.vid, startSeconds: Math.floor(pos) };
        if (want.paused) player.cueVideoById(a); else player.loadVideoById(a);
      } else if (want.paused) {
        if (st === 1 || st === 2 || st === 3) { player.pauseVideo(); player.seekTo(pos, true); } else player.cueVideoById({ videoId: want.vid, startSeconds: Math.floor(pos) });
      } else {
        if (Math.abs((player.getCurrentTime() || 0) - pos) > 5 || st === 0) player.seekTo(pos, true);
        player.playVideo();
      }
    });
    applyVol(); armHint();
  }
  /* Sekali diselaraskan saat mulai terdengar; setelah itu hanya kalau melenceng jauh (buffering/iklan),
     paling sering 45 detik sekali. Terlalu rajin menggeser membuat lagu tersendat di jaringan lambat. */
  function drift() {
    if (!want || want.paused || !ready || hidden || document.hidden) return;
    if (safe(() => player.getPlayerState()) !== 1) return;
    const first = aligned !== want.vid;
    if (!first && Date.now() - lastSeek < 45000) return;
    aligned = want.vid;
    const t = safe(() => player.getCurrentTime()) || 0, p = want.pos(), d = safe(() => player.getDuration()) || 0;
    if (Math.abs(t - p) > (first ? 4 : 12) && (!d || p < d - 2)) { lastSeek = Date.now(); safe(() => player.seekTo(p, true)); }
  }

  /* w = { vid, title, paused, pos(), on(jenis, nilai) } */
  YT.load = function (w) {
    clearTimeout(stopT); build();
    if (!want || want.vid !== w.vid) { lastSeek = 0; aligned = ''; setHint(''); }
    want = w;
    els.name.textContent = w.title; box.setAttribute('aria-label', 'Video YouTube: ' + w.title);
    apply(); changed();
  };
  /* ditunda sebentar: jeda/lanjut memanggil stop lalu load berurutan */
  YT.stop = function () {
    clearTimeout(stopT);
    stopT = setTimeout(() => {
      want = null; loaded = ''; clearTimeout(hintT); setHint('');
      if (player && ready) safe(() => player.stopVideo());
      show(); changed();
    }, 60);
  };
  YT.tick = drift;
  YT.setHidden = function (v) {
    hidden = !!v;
    if (hidden && player && ready) safe(() => player.pauseVideo());
    show(); if (!hidden) apply();
    changed();
  };
  YT.reset = function () { hidden = false; YT.stop(); };
  YT.isHidden = () => hidden;
  YT.active = () => !!want;
  YT.visible = () => !!want && !hidden;
  YT.setVolume = function (v, m) { vol = clamp(+v || 0, 0, 1); muted = !!m; applyVol(); };
  YT._debug = () => ({ want, loaded, ready, player, box, hidden });

  document.addEventListener('visibilitychange', () => {
    if (!want) return;
    if (document.hidden) { if (player && ready) safe(() => player.pauseVideo()); } else apply();
  });
  window.addEventListener('resize', () => setTimeout(() => YT.place(), 80));
})();
