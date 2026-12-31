'use strict';
/* ============================================================
   RADELWISH MANIA — audio hybrid (sample OGG/MP3 ringan + fallback sintetis).
   Total aset ±336 KB, lazy-load tanpa bikin berat RAM 2 GB / Android 7.
   ============================================================ */
PA.Audio = (function () {
  let ctx = null, master, sfxG, musG, verb, verbG, noiseBuf;
  let sfxVol = 0.8, musVol = 0.5, musicOn = false, locIdx = 0, nextBar = 0, timer = null, bar = 0;

  /* ---------- sample loader (non-blocking, auto fallback ke synth) ---------- */
  const CLIPS = {
    click: 'audio/click.ogg',
    cast: 'audio/cast.ogg',
    splash: 'audio/splash.ogg',
    catchSplash: 'audio/catch_splash.ogg',
    flop: 'audio/flop.ogg',
    reel: 'audio/reel.ogg',
    oar: 'audio/oar.ogg',
    perfect: 'audio/perfect.ogg',
    level: 'audio/level.ogg',
    escape: 'audio/escape.ogg',
    sparkle: 'audio/sparkle.ogg',
    rare: 'audio/rare.ogg',
    bite: 'audio/bite.mp3',
    wave: 'audio/wave.mp3',
    chest: 'audio/chest.mp3',
  };
  const AUDIO_BASE = (typeof location !== 'undefined' && location.protocol === 'blob:' && /^https?:/.test(location.origin))
    ? (location.origin + '/')
    : '';
  const rawBufs = Object.create(null);
  const bufs = Object.create(null);
  const fetching = Object.create(null);
  const decoding = Object.create(null);

  function decodeOne(k, ab) {
    if (!ctx || !ab || bufs[k] || decoding[k]) return;
    decoding[k] = true;
    const copy = ab.slice ? ab.slice(0) : ab;
    try {
      const done = (b) => { decoding[k] = false; if (b) bufs[k] = b; };
      const res = ctx.decodeAudioData(copy, done, () => { decoding[k] = false; });
      if (res && typeof res.then === 'function') res.then(done, () => { decoding[k] = false; });
    } catch (e) { decoding[k] = false; }
  }

  function prefetchRaw() {
    if (typeof fetch !== 'function' || (typeof location !== 'undefined' && location.protocol === 'file:')) return;
    Object.keys(CLIPS).forEach((k) => {
      if (bufs[k] || rawBufs[k] || fetching[k]) return;
      fetching[k] = true;
      fetch(AUDIO_BASE + CLIPS[k], { cache: 'force-cache' })
        .then((r) => (r && r.ok ? r.arrayBuffer() : null))
        .then((ab) => {
          fetching[k] = false;
          if (!ab) return;
          rawBufs[k] = ab;
          if (ctx) decodeOne(k, ab);
        })
        .catch(() => { fetching[k] = false; });
    });
  }

  function loadClips() {
    prefetchRaw();
    if (!ctx) return;
    Object.keys(rawBufs).forEach((k) => {
      if (!bufs[k] && rawBufs[k]) decodeOne(k, rawBufs[k]);
    });
  }

  // Mulai prefetch file suara ringan di belakang layar (tanpa AudioContext)
  if (typeof window !== 'undefined') setTimeout(prefetchRaw, 600);

  function playClip(key, vol, rate, opt) {
    const b = bufs[key];
    if (!ctx || !b) return false;
    opt = opt || {};
    const t0 = ctx.currentTime + (opt.delay || 0);
    const s = ctx.createBufferSource();
    s.buffer = b;
    if (rate && rate !== 1) s.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = vol == null ? 0.7 : vol;
    s.connect(g);
    g.connect(opt.bus || sfxG);
    if (opt.wet && verb) {
      const w = ctx.createGain();
      w.gain.value = opt.wet;
      g.connect(w);
      w.connect(verb);
    }
    try { s.start(t0); } catch (e) { return false; }
    return true;
  }

  const SCALES = [
    [0, 2, 4, 7, 9],      // danau  (C mayor pentatonik)
    [0, 2, 5, 7, 9],      // sungai
    [0, 2, 4, 7, 9],      // teluk
    [0, 4, 5, 7, 11],     // karang
    [0, 3, 5, 7, 10],     // dalam (minor pentatonik)
    [0, 2, 4, 6, 9],      // beku (lydian)
    [0, 3, 5, 6, 10],     // magma (blues)
    [0, 2, 4, 7, 11],     // langit
    [0, 1, 5, 7, 8],      // hampa
  ];
  const ROOTS = [48, 50, 45, 52, 43, 53, 41, 55, 40];
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function init() {
    if (ctx) { loadClips(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxG = ctx.createGain(); sfxG.gain.value = sfxVol; sfxG.connect(master);
      musG = ctx.createGain(); musG.gain.value = musVol * 0.5; musG.connect(master);
      // reverb ringan (durasi lebih hemat di HP RAM kecil)
      const lowMem = (navigator.deviceMemory || 4) <= 3;
      verb = ctx.createConvolver();
      const len = Math.floor(ctx.sampleRate * (lowMem ? 0.9 : 1.4)), buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
      verb.buffer = buf; verbG = ctx.createGain(); verbG.gain.value = 0.32; verb.connect(verbG); verbG.connect(master);
      const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate), nd = nb.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      noiseBuf = nb;
      loadClips();
    } catch (e) { ctx = null; return false; }
    return true;
  }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); if (ctx) loadClips(); }

  function tone(f, dur, type, vol, opt) {
    if (!ctx) return;
    opt = opt || {};
    const t0 = ctx.currentTime + (opt.delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t0);
    if (opt.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.slide), t0 + dur);
    const a = opt.attack == null ? 0.008 : opt.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    let out = g;
    if (opt.lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = opt.lp; g.connect(f2); out = f2; }
    out.connect(opt.bus || sfxG);
    if (opt.wet) { const s = ctx.createGain(); s.gain.value = opt.wet; out.connect(s); s.connect(verb); }
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, freq, opt) {
    if (!ctx) return;
    opt = opt || {};
    const t0 = ctx.currentTime + (opt.delay || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = opt.type || 'lowpass';
    f.frequency.setValueAtTime(freq, t0);
    if (opt.sweep) f.frequency.exponentialRampToValueAtTime(opt.sweep, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + (opt.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(opt.bus || sfxG);
    if (opt.wet) { const w = ctx.createGain(); w.gain.value = opt.wet; g.connect(w); w.connect(verb); }
    s.start(t0); s.stop(t0 + dur + 0.05);
  }

  const sfx = {
    click() {
      if (!playClip('click', 0.42, 0.96 + Math.random() * 0.08)) tone(660, 0.05, 'square', 0.04, { lp: 2400 });
    },
    tab() {
      if (!playClip('click', 0.36, 1.18)) { tone(520, 0.05, 'triangle', 0.06); tone(780, 0.06, 'triangle', 0.05, { delay: 0.04 }); }
    },
    back() {
      if (!playClip('click', 0.34, 0.78)) tone(440, 0.07, 'triangle', 0.06, { slide: 300 });
    },
    error() { tone(180, 0.14, 'square', 0.05, { lp: 900 }); tone(140, 0.16, 'square', 0.05, { lp: 900, delay: 0.1 }); },
    charge(p) { tone(220 + p * 500, 0.05, 'triangle', 0.025, { lp: 2000 }); },
    cast() {
      if (!playClip('cast', 0.78, 0.94 + Math.random() * 0.12)) {
        noise(0.35, 0.09, 1800, { sweep: 300, type: 'bandpass' });
        tone(500, 0.2, 'sine', 0.04, { slide: 220 });
      }
    },
    perfect() {
      if (playClip('perfect', 0.65, 1.0, { wet: 0.25 })) {
        tone(880, 0.12, 'sine', 0.035, { wet: 0.3 });
      } else {
        tone(880, 0.12, 'sine', 0.06, { wet: 0.4 });
        tone(1320, 0.18, 'sine', 0.05, { delay: 0.07, wet: 0.4 });
      }
    },
    splash() {
      if (!playClip('splash', 0.85, 0.95 + Math.random() * 0.12)) {
        noise(0.28, 0.13, 900, { sweep: 200, wet: 0.2 });
        tone(300, 0.1, 'sine', 0.05, { slide: 120 });
      }
    },
    bite() {
      const ok = playClip('bite', 0.72, 1.0);
      tone(740, 0.1, 'triangle', ok ? 0.06 : 0.1, { wet: 0.2 });
      tone(990, 0.14, 'triangle', ok ? 0.06 : 0.1, { delay: 0.09, wet: 0.2 });
      if (!ok) noise(0.1, 0.05, 1200);
    },
    hook() {
      if (!playClip('catchSplash', 0.68, 1.05)) {
        tone(300, 0.08, 'square', 0.05, { lp: 1500, slide: 600 });
        noise(0.12, 0.05, 2400, { type: 'highpass' });
      }
    },
    reel() {
      if (!playClip('reel', 0.36, 0.95 + Math.random() * 0.1)) tone(960, 0.025, 'square', 0.014, { lp: 2600 });
    },
    oar() {
      if (!playClip('oar', 0.65, 0.95 + Math.random() * 0.1)) noise(0.35, 0.06, 650, { sweep: 260 });
    },
    wave() {
      if (!playClip('wave', 0.52, 0.95 + Math.random() * 0.08)) noise(0.7, 0.05, 500, { sweep: 180 });
    },
    tp() { if (!playClip('sparkle', 0.55, 0.8, { wet: 0.3 })) tone(520, 0.3, 'sine', 0.06, { slide: 1200, wet: 0.4 }); },
    fly() { if (!playClip('wave', 0.4, 1.7)) noise(0.35, 0.07, 900, { sweep: 2200, type: 'bandpass' }); },
    tick() { tone(1200, 0.02, 'square', 0.012, { lp: 3000 }); },
    escape() {
      if (!playClip('escape', 0.65, 1.0)) tone(330, 0.3, 'triangle', 0.07, { slide: 110, wet: 0.3 });
    },
    snap() { noise(0.12, 0.12, 3200, { type: 'highpass' }); tone(900, 0.08, 'square', 0.06, { slide: 140, lp: 2600 }); tone(240, 0.4, 'triangle', 0.07, { delay: 0.08, slide: 70, wet: 0.35 }); },
    sell() {
      if (!playClip('sparkle', 0.55, 1.05)) { tone(988, 0.06, 'square', 0.04, { lp: 3000 }); tone(1319, 0.14, 'square', 0.04, { delay: 0.06, lp: 3000 }); }
    },
    buy() {
      if (!playClip('sparkle', 0.6, 0.92)) { tone(523, 0.07, 'triangle', 0.07); tone(659, 0.07, 'triangle', 0.07, { delay: 0.07 }); tone(784, 0.14, 'triangle', 0.07, { delay: 0.14 }); }
    },
    level() {
      playClip('level', 0.72, 1.0, { wet: 0.25 });
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.065, { delay: i * 0.09, wet: 0.35 }));
    },
    thunder() { tone(46, 1.4, 'sawtooth', 0.05, { attack: 0.02, wet: 0.7 }); tone(70, 0.9, 'triangle', 0.05, { delay: 0.08, wet: 0.6 }); tone(33, 1.8, 'sine', 0.08, { delay: 0.15, wet: 0.8 }); },
    unlock() {
      if (playClip('chest', 0.68, 1.0, { wet: 0.2 })) {
        [523, 784, 1047].forEach((f, i) => tone(f, 0.2, 'sine', 0.04, { delay: i * 0.08, wet: 0.4 }));
      } else {
        [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'sine', 0.07, { delay: i * 0.07, wet: 0.5 }));
      }
    },
    trash() { tone(160, 0.25, 'triangle', 0.08, { slide: 90, lp: 700 }); noise(0.15, 0.04, 500); },
    /* jingle tangkapan berdasarkan rarity (0..10) + layer sample */
    catch(r) {
      if (r === 0) return sfx.trash();
      playClip('flop', 0.48, 0.95 + Math.random() * 0.1);
      if (r >= 2) playClip('catchSplash', 0.42, 0.92 + Math.min(0.25, r * 0.02));
      if (r >= 4 && r <= 6) playClip('rare', 0.52, 0.96 + (r - 4) * 0.05, { wet: 0.25 });
      if (r >= 7) { playClip('chest', 0.65, 1.0, { wet: 0.25 }); playClip('rare', 0.58, 1.08, { delay: 0.12, wet: 0.3 }); }

      const base = [0, 523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319][r];
      const sc = [0, 2, 4, 7, 9, 12, 14, 16];
      if (r <= 2) { for (let i = 0; i < r; i++) tone(midiHz(base, sc[i]), 0.14, 'triangle', 0.09, { delay: i * 0.08, wet: 0.2 }); return; }
      if (r === 3) { [0, 4, 7].forEach((s, i) => tone(midiHz(base, s), 0.2, 'triangle', 0.09, { delay: i * 0.08, wet: 0.35 })); return; }
      if (r === 4) { [0, 4, 7, 12].forEach((s, i) => tone(midiHz(base, s), 0.25, 'triangle', 0.09, { delay: i * 0.08, wet: 0.4 })); tone(base * 2, 0.6, 'sine', 0.04, { delay: 0.3, wet: 0.6 }); return; }
      if (r === 5) { [0, 4, 7, 12, 16].forEach((s, i) => tone(midiHz(base, s), 0.3, 'triangle', 0.09, { delay: i * 0.08, wet: 0.5 })); [0, 7, 12].forEach((s) => tone(midiHz(base, s) / 2, 1.1, 'sine', 0.05, { delay: 0.4, attack: 0.1, wet: 0.5 })); return; }
      if (r === 6) { [0, 4, 7, 11, 14, 19].forEach((s, i) => tone(midiHz(base, s), 0.6, 'sine', 0.07, { delay: i * 0.1, attack: 0.03, wet: 0.7 })); [0, 4, 7, 12].forEach((s) => tone(midiHz(base, s) / 2, 1.8, 'sine', 0.045, { delay: 0.5, attack: 0.25, wet: 0.7 })); return; }
      if (r === 7) { [0, 2, 4, 6, 8, 10, 12].forEach((s, i) => tone(midiHz(base, s), 0.4, 'triangle', 0.07, { delay: i * 0.07, wet: 0.7 })); tone(base / 2, 1.8, 'sine', 0.05, { delay: 0.5, attack: 0.3, wet: 0.7, slide: base / 2.2 }); return; }
      if (r === 8) { [0, 7, 12, 16, 19, 24].forEach((s, i) => { tone(midiHz(base, s), 1.2, 'sine', 0.06, { delay: i * 0.12, attack: 0.02, wet: 0.85 }); tone(midiHz(base, s) * 2.01, 0.8, 'sine', 0.02, { delay: i * 0.12, wet: 0.85 }); }); return; }
      if (r === 10) { // GREATEST: gamelan berkilau + akord panjang
        const slendro = [0, 2, 5, 7, 9, 12, 14, 17, 19, 21, 24, 26];
        slendro.forEach((s, i) => { tone(midiHz(base / 2, s), 1.8, 'sine', 0.06, { delay: i * 0.09, attack: 0.004, wet: 0.9 }); tone(midiHz(base / 2, s) * 2.76, 0.9, 'sine', 0.02, { delay: i * 0.09, wet: 0.9 }); tone(midiHz(base / 2, s) * 5.4, 0.4, 'sine', 0.01, { delay: i * 0.09, wet: 0.9 }); });
        [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => { tone(midiHz(base, s), 3.4, 'triangle', 0.05, { delay: 1.1 + i * 0.05, attack: 0.15, wet: 1 }); tone(midiHz(base, s) * 1.004, 3.4, 'sine', 0.035, { delay: 1.1 + i * 0.05, attack: 0.2, wet: 1 }); });
        [0, 7, 12].forEach((s) => tone(midiHz(base, s) / 4, 4.2, 'sine', 0.07, { delay: 1.1, attack: 0.5, wet: 0.9 }));
        return;
      }
      // ADMIN: fanfare megah tapi lembut
      [0, 4, 7, 12, 16, 19, 24, 28].forEach((s, i) => { tone(midiHz(base, s), 1.6, 'triangle', 0.07, { delay: i * 0.13, attack: 0.02, wet: 0.9 }); tone(midiHz(base, s) * 1.005, 1.6, 'sine', 0.04, { delay: i * 0.13, wet: 0.9 }); });
      [0, 7, 12, 16].forEach((s) => tone(midiHz(base, s) / 2, 3.2, 'sine', 0.06, { delay: 1.1, attack: 0.6, wet: 0.9 }));
    },
  };
  function midiHz(base, semis) { return base * Math.pow(2, semis / 12); }

  /* ---------- musik generatif ---------- */
  function schedule() {
    if (!ctx || !musicOn) return;
    const barLen = 4.8;
    while (nextBar < ctx.currentTime + 1.2) {
      const t0 = Math.max(nextBar, ctx.currentTime + 0.05) - ctx.currentTime;
      const scale = SCALES[locIdx % SCALES.length], root = ROOTS[locIdx % ROOTS.length];
      const chordDeg = [0, 2, 3, 1][bar % 4];
      // pad
      [0, 2, 4].forEach((k) => {
        const deg = chordDeg + k, oct = Math.floor(deg / 5);
        const n = root + scale[deg % 5] + oct * 12;
        tone(midi(n), barLen * 1.05, 'sine', 0.05, { delay: t0, attack: 1.2, lp: 900, bus: musG, wet: 0.6 });
      });
      tone(midi(root + scale[chordDeg % 5] - 12), barLen, 'triangle', 0.05, { delay: t0, attack: 0.8, lp: 500, bus: musG });
      // petikan acak lembut
      let t = t0 + 0.2;
      for (let i = 0; i < 5; i++) {
        if (Math.random() < 0.7) {
          const deg = Math.floor(Math.random() * 10), n = root + 12 + scale[deg % 5] + Math.floor(deg / 5) * 12;
          tone(midi(n), 1.6, 'triangle', 0.045, { delay: t, attack: 0.01, lp: 2200, bus: musG, wet: 0.8 });
        }
        t += 0.55 + Math.random() * 0.45;
      }
      nextBar += barLen; bar++;
    }
  }
  function startMusic() {
    if (!init()) return;
    resume();
    if (musicOn) return;
    musicOn = true; nextBar = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 400); schedule();
  }
  function stopMusic() { musicOn = false; if (timer) clearInterval(timer); timer = null; }

  return {
    init, resume, sfx,
    play(name, a) { if (!ctx || sfxVol <= 0) return; try { sfx[name] && sfx[name](a); } catch (e) { /* abaikan */ } },
    setSfx(v) { sfxVol = v; if (sfxG) sfxG.gain.value = v; },
    setMusic(v) { musVol = v; if (musG) musG.gain.value = v * 0.5; if (v > 0) { if (ctx) startMusic(); } else stopMusic(); },
    startMusic, stopMusic,
    setLoc(i) { locIdx = i; },
    get ready() { return !!ctx; },
    get loadedCount() { return Object.keys(bufs).length; },
  };
})();
