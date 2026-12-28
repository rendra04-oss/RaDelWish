/* RaDelWish MANIA — bot musik room voice.
   Antrean lagu disimpan bersama di Firebase (vbot/<room>), jadi semua anggota mendengar lagu yang sama
   di posisi yang sama. Tiap HP memutar musiknya sendiri (tidak lewat sambungan suara), sehingga
   volumenya mengikuti volume MEDIA HP, terpisah dari volume panggilan.
   Lagu dari YouTube (jenis 'y') dicari dan diputar lewat js/yt.js. */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const NET = () => PA.Net, VC = () => PA.Voice, Y = () => PA.YT;
  const DJ = (PA.DJ = {});
  const ev = {};
  DJ.on = (e, f) => ((ev[e] = ev[e] || []).push(f), f);
  const emit = (e, d) => (ev[e] || []).forEach((f) => { try { f(d); } catch (x) { console.error(x); } });

  const SV = { '.sv': 'timestamp' }, LS_VOL = 'radelwish.voice.music2', MAX_Q = 30, MINE_MAX = 3, LOOK = 1.3;
  const CHAT_MAX = 60, CHAT_KEEP = 45, BOT = 'RaDel Bot';
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan */ } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const cut = (s, n) => { let o = ''; for (const ch of String(s)) { if (o.length + ch.length > n) break; o += ch; } return o; };
  const myName = () => (PA.G && PA.G.state && PA.G.state.name) || 'Pemancing';

  /* ---------------- daftar lagu & radio ---------------- */
  const FORM_A = [['i', 4], ['A', 16], ['B', 16], ['A', 8], ['o', 4]];
  const FORM_B = [['i', 4], ['A', 16], ['B', 16], ['A', 16], ['B', 16], ['o', 4]];
  const FORM_C = [['i', 4], ['A', 16], ['B', 16], ['o', 4]];
  const TRACKS = [
    { id: 'santai', n: 'Kail Santai', mood: 'Lo-fi santai', st: 'lofi', bpm: 76, key: 57, form: FORM_A },
    { id: 'hujan', n: 'Hujan di Dermaga', mood: 'Lo-fi hujan', st: 'lofi', bpm: 70, key: 53, form: FORM_A },
    { id: 'pagi', n: 'Pagi di Pulau', mood: 'Pop ceria', st: 'pop', bpm: 108, key: 60, form: FORM_B },
    { id: 'sakura', n: 'Taman Sakura', mood: 'Jepang tenang', st: 'sakura', bpm: 86, key: 62, form: FORM_A },
    { id: 'ombak', n: 'Ombak Malam', mood: 'Ambient laut', st: 'ocean', bpm: 60, key: 55, form: FORM_C },
    { id: 'kopi', n: 'Warung Kopi', mood: 'Jazz swing', st: 'jazz', bpm: 104, key: 58, form: FORM_B },
    { id: 'piksel', n: 'Petualangan Piksel', mood: 'Chiptune', st: 'chip', bpm: 132, key: 60, form: FORM_B },
    { id: 'balap', n: 'Balap Kapal', mood: 'Chiptune cepat', st: 'chip', bpm: 152, key: 57, form: FORM_B }
  ];
  const RADIOS = [
    { id: 'groove', n: 'SomaFM Groove Salad', u: 'https://ice1.somafm.com/groovesalad-128-mp3' },
    { id: 'lush', n: 'SomaFM Lush', u: 'https://ice1.somafm.com/lush-128-mp3' },
    { id: 'indie', n: 'SomaFM Indie Pop Rocks', u: 'https://ice1.somafm.com/indiepop-128-mp3' },
    { id: 'poptron', n: 'SomaFM PopTron', u: 'https://ice1.somafm.com/poptron-128-mp3' },
    { id: 'drone', n: 'SomaFM Drone Zone', u: 'https://ice1.somafm.com/dronezone-128-mp3' },
    { id: 'paradise', n: 'Radio Paradise', u: 'https://stream.radioparadise.com/mp3-128' },
    { id: 'plaza', n: 'Nightwave Plaza', u: 'https://radio.plaza.one/mp3' }
  ];
  DJ.tracks = TRACKS.map((t) => ({ id: t.id, n: t.n, mood: t.mood }));
  DJ.radios = RADIOS.map((r) => ({ id: r.id, n: r.n }));
  const URL_RE = /^https:\/\/[^\s"'<>]{4,290}$/i, BLOCKED_RE = /^https?:\/\/([^/]*\.)?(youtube\.com|youtu\.be|spotify\.com)(\/|$)/i;

  /* ---------------- komposer: lagu dibuat dari rumus, sama persis di semua HP ---------------- */
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], PMAJ = [0, 2, 4, 7, 9], HIRA = [0, 2, 3, 7, 8];
  const deg = (sc, root, d) => { const o = Math.floor(d / sc.length); return root + 12 * o + sc[d - o * sc.length]; };
  const STYLES = {
    lofi: { sc: MAJ, mel: PMAJ, prog: [3, 2, 5, 1], s7: true, sw: 0.62, pad: 'ep', lead: 'bell', bass: 'sub', drum: 'lofi', dens: 0.5 },
    chip: { sc: MAJ, mel: MAJ, prog: [0, 4, 5, 3], s7: false, sw: 0.5, pad: null, lead: 'square', bass: 'oct', drum: 'rock', dens: 0.8, arp: true },
    sakura: { sc: MIN, mel: HIRA, prog: [0, 5, 3, 4], s7: false, sw: 0.5, pad: 'pad', lead: 'pluck', bass: 'long', drum: 'light', dens: 0.6 },
    ocean: { sc: MAJ, mel: PMAJ, prog: [0, 3, 5, 4], s7: true, sw: 0.5, pad: 'pad', lead: 'bell', bass: 'long', drum: 'none', dens: 0.3, two: true },
    jazz: { sc: MAJ, mel: MAJ, prog: [1, 4, 0, 5], s7: true, sw: 0.66, pad: 'ep', lead: 'vibes', bass: 'walk', drum: 'jazz', dens: 0.65 },
    pop: { sc: MAJ, mel: PMAJ, prog: [0, 4, 5, 3], s7: false, sw: 0.5, pad: 'pad', lead: 'tri', bass: 'pop', drum: 'pop', dens: 0.65, arp: true }
  };
  const CACHE = {};
  function compose(t) {
    if (CACHE[t.id]) return CACHE[t.id];
    const S = STYLES[t.st], r = rng(hash(t.id)), root = t.key, spb = 60 / t.bpm, out = [];
    const add = (s, d, m, i, v) => out.push({ s, d, m, i, v });
    const pick = (a) => a[Math.floor(r() * a.length)];
    const ml = S.mel.length;
    const motif = (dens) => {
      const m = []; let pos = ml + Math.floor(r() * 3), b = 0;
      while (b < 8) {
        const len = pick(dens > 0.7 ? [0.5, 0.5, 1, 1] : dens > 0.4 ? [0.5, 1, 1, 1.5, 2] : [1, 2, 2, 3]);
        if (b === 0 || r() < dens) { pos = clamp(pos + pick([-2, -1, -1, 0, 1, 1, 2]), ml - 2, ml * 2); m.push({ b, d: Math.min(len, 8 - b) * 0.92, p: pos }); }
        b += len;
      }
      return m;
    };
    const motifs = { A: [motif(S.dens), motif(S.dens)], B: [motif(Math.min(0.92, S.dens + 0.2)), motif(S.dens)] };
    const cb = S.two ? 2 : 1;
    let bar = 0;
    t.form.forEach(([sec, len]) => {
      for (let k = 0; k < len; k++, bar++) {
        const b0 = bar * 4;
        const ci = Math.floor(bar / cb) + (sec === 'B' ? 2 : 0), cd = S.prog[ci % S.prog.length], nd = S.prog[(ci + 1) % S.prog.length];
        const tones = [0, 2, 4].concat(S.s7 ? [6] : []).map((x) => { let m = deg(S.sc, root, cd + x); while (m > root + 14) m -= 12; return m; });
        const br = deg(S.sc, root - 12, cd), nbr = deg(S.sc, root - 12, nd);
        /* akor */
        if (S.pad === 'pad' && bar % cb === 0) tones.forEach((m) => add(b0, 4 * cb - 0.15, m, 'pad', 0.034));
        if (S.pad === 'ep') { tones.forEach((m) => add(b0, 1.7, m, 'ep', 0.055)); if (sec !== 'i' && sec !== 'o') tones.forEach((m) => add(b0 + 2 + S.sw, 1.1, m, 'ep', 0.04)); }
        if (S.arp && sec !== 'i') for (let e = 0; e < 8; e++) add(b0 + e * 0.5, 0.42, tones[(e + bar) % tones.length] + 12, 'sq', S.pad ? 0.012 : 0.022);
        else if (!S.pad && sec === 'i') tones.forEach((m) => add(b0, 3.6, m, 'sq', 0.012));
        /* bass */
        if (!(sec === 'i' && k < 2)) {
          if (sec === 'o' || S.bass === 'long') add(b0, 3.7, br, 'bass', 0.2);
          else if (S.bass === 'sub') { add(b0, 1.5, br, 'bass', 0.22); add(b0 + 2 + S.sw - 0.12, 1.1, br, 'bass', 0.17); }
          else if (S.bass === 'oct') for (let e = 0; e < 8; e++) add(b0 + e * 0.5, 0.4, e % 2 ? br + 12 : br, 'bass', 0.13);
          else if (S.bass === 'walk') [br, deg(S.sc, root - 12, cd + 2), deg(S.sc, root - 12, cd + 4), nbr - 1].forEach((m, q) => add(b0 + q, 0.9, m, 'bass', 0.18));
          else { add(b0, 0.95, br, 'bass', 0.2); add(b0 + 1.5, 0.45, br, 'bass', 0.14); add(b0 + 2, 0.95, br + 12, 'bass', 0.12); add(b0 + 3.5, 0.45, deg(S.sc, root - 12, cd + 4), 'bass', 0.13); }
        }
        /* drum */
        if (S.drum !== 'none' && sec !== 'o') {
          const intro = sec === 'i';
          if (intro && k < 2) { /* hening */ } else if (S.drum === 'lofi') {
            if (!intro) { add(b0, 0.3, 36, 'kick', 0.34); add(b0 + 2 + S.sw - 0.5, 0.3, 36, 'kick', 0.26); add(b0 + 1, 0.2, 38, 'snare', 0.12); add(b0 + 3, 0.2, 38, 'snare', 0.12); }
            for (let e = 0; e < 4; e++) { add(b0 + e, 0.05, 42, 'hat', 0.035); add(b0 + e + S.sw, 0.05, 42, 'hat', 0.022); }
          } else if (S.drum === 'rock') {
            if (!intro) { add(b0, 0.3, 36, 'kick', 0.36); add(b0 + 2, 0.3, 36, 'kick', 0.32); if (bar % 4 === 3) add(b0 + 2.5, 0.3, 36, 'kick', 0.24); add(b0 + 1, 0.2, 38, 'snare', 0.14); add(b0 + 3, 0.2, 38, 'snare', 0.14); }
            for (let e = 0; e < 8; e++) add(b0 + e * 0.5, 0.04, 42, 'hat', e % 2 ? 0.026 : 0.04);
          } else if (S.drum === 'jazz') {
            [0, 1, 1 + S.sw, 2, 3, 3 + S.sw].forEach((p) => add(b0 + p, 0.18, 51, 'ride', 0.028)); if (!intro) { add(b0, 0.25, 36, 'kick', 0.16); add(b0 + 1, 0.12, 37, 'snare', 0.05); add(b0 + 3, 0.12, 37, 'snare', 0.05); }
          } else if (S.drum === 'pop') {
            if (!intro) { add(b0, 0.3, 36, 'kick', 0.34); add(b0 + 2, 0.3, 36, 'kick', 0.3); add(b0 + 2.5, 0.3, 36, 'kick', 0.2); add(b0 + 1, 0.2, 38, 'snare', 0.13); add(b0 + 3, 0.2, 38, 'snare', 0.13); }
            for (let e = 0; e < 8; e++) add(b0 + e * 0.5, 0.04, 42, 'hat', e % 2 ? 0.02 : 0.034);
          } else if (!intro) { add(b0, 0.3, 36, 'kick', 0.18); add(b0 + 2, 0.12, 37, 'snare', 0.06); add(b0 + 1, 0.05, 42, 'hat', 0.02); add(b0 + 3, 0.05, 42, 'hat', 0.02); }
        }
        /* melodi: motif 2 bar diulang (m1 m2 m1 m2), jatuh ke nada akor di ketukan kuat */
        if ((sec === 'A' || sec === 'B' || (sec === 'o' && k < 2)) && k % 2 === 0) {
          const mo = motifs[sec === 'B' ? 'B' : 'A'][(k / 2) % 2];
          mo.forEach((n, j) => {
            const at = b0 + n.b, ch = S.prog[(Math.floor((bar + Math.floor(n.b / 4)) / cb) + (sec === 'B' ? 2 : 0)) % S.prog.length];
            let m = deg(S.mel, root, n.p);
            if (n.b % 2 === 0 || (k % 8 === 6 && j === mo.length - 1)) {
              const pcs = [0, 2, 4].map((x) => ((deg(S.sc, root, ch + x) % 12) + 12) % 12);
              let best = m, bd = 99;
              for (let c = m - 4; c <= m + 4; c++) if (pcs.includes(((c % 12) + 12) % 12) && Math.abs(c - m) < bd) { best = c; bd = Math.abs(c - m); }
              m = best;
            }
            const v = { square: 0.04, tri: 0.11, bell: 0.085, vibes: 0.09, pluck: 0.13 }[S.lead];
            add(at, n.d, S.lead === 'bell' || S.lead === 'vibes' ? m + 12 : m, S.lead, sec === 'o' ? v * 0.6 : v);
          });
        }
      }
    });
    out.sort((a, b) => a.s - b.s);
    return (CACHE[t.id] = { ev: out, spb, dur: bar * 4 * spb + 1.5 });
  }

  /* ---------------- alat musik (WebAudio) ---------------- */
  const DRUM = { kick: 1, snare: 1, hat: 1, ride: 1 };
  const NOISE = new WeakMap();
  function noise(a) {
    let b = NOISE.get(a);
    if (!b) { b = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = b.getChannelData(0), r = rng(12345); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; NOISE.set(a, b); }
    return b;
  }
  const osc = (a, to, type, f, t, end, det) => { const o = a.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; };
  const gainTo = (a, to, v) => { const g = a.createGain(); if (v != null) g.gain.value = v; g.connect(to); return g; };
  /* naik ke puncak (atk), tahan sampai `hold`, lalu padam dalam `rel` detik */
  function env(p, t, atk, hold, peak, rel) { const h = Math.max(atk, hold); p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(peak, t + atk); p.setValueAtTime(peak, t + h); p.exponentialRampToValueAtTime(0.0001, t + h + rel); }
  function playNote(a, bus, e, t, d) {
    const f = 440 * Math.pow(2, (e.m - 69) / 12), g = gainTo(a, bus);
    let first = null;
    const o = (to, type, fr, len, det) => { const x = osc(a, to, type, fr, t, t + len, det); if (!first) first = x; return x; };
    const hit = (dur, hp, type, fr, q) => { const s = a.createBufferSource(), fl = a.createBiquadFilter(); s.buffer = noise(a); fl.type = type || 'highpass'; fl.frequency.value = fr || hp; if (q) fl.Q.value = q; s.connect(fl); fl.connect(g); s.start(t, 0.1, dur); s.stop(t + dur); first = s; };
    switch (e.i) {
      case 'pad': { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.connect(g); env(g.gain, t, Math.min(0.6, d * 0.35), d * 0.8, e.v, 0.6); o(lp, 'sawtooth', f, d + 0.7, -6); o(lp, 'sawtooth', f, d + 0.7, 7); break; }
      case 'ep': { env(g.gain, t, 0.008, 0.01, e.v, d + 0.25); o(g, 'sine', f, d + 0.35); const h = gainTo(a, g, 0.22); o(h, 'sine', f * 2.001, d + 0.35); break; }
      case 'sq': { env(g.gain, t, 0.004, d * 0.5, e.v, Math.max(0.05, d * 0.5)); o(g, 'square', f, d + 0.08); break; }
      case 'square': { env(g.gain, t, 0.006, d * 0.75, e.v, 0.07); o(g, 'square', f, d + 0.1); break; }
      case 'tri': { env(g.gain, t, 0.02, d * 0.7, e.v, 0.15); o(g, 'triangle', f, d + 0.2); break; }
      case 'bell': { env(g.gain, t, 0.006, 0.01, e.v, d + 0.9); o(g, 'sine', f, d + 1); const h = gainTo(a, g, 0.16); o(h, 'sine', f * 2.76, d + 1); break; }
      case 'vibes': { env(g.gain, t, 0.006, 0.02, e.v, d + 0.5); o(g, 'sine', f, d + 0.6); const h = gainTo(a, g, 0.1); o(h, 'sine', f * 4, d + 0.6); break; }
      case 'pluck': { env(g.gain, t, 0.004, 0.006, e.v, Math.min(1, d + 0.2)); o(g, 'triangle', f, Math.min(1.1, d + 0.3)); break; }
      case 'bass': { env(g.gain, t, 0.012, d * 0.7, e.v, Math.max(0.05, d * 0.3)); o(g, 'triangle', f, d + 0.1); const h = gainTo(a, g, 0.6); o(h, 'sine', f * 2, d + 0.1); break; }
      case 'kick': { env(g.gain, t, 0.002, 0.02, e.v, 0.18); const x = o(g, 'sine', 140, 0.24); x.frequency.setValueAtTime(140, t); x.frequency.exponentialRampToValueAtTime(45, t + 0.13); break; }
      case 'snare': { env(g.gain, t, 0.002, 0.01, e.v, 0.14); hit(0.18, 0, 'bandpass', 1900, 0.8); break; }
      case 'hat': { env(g.gain, t, 0.001, 0.005, e.v, 0.04); hit(0.06, 7500); break; }
      case 'ride': { env(g.gain, t, 0.001, 0.01, e.v, 0.22); hit(0.25, 5200); break; }
      default: break;
    }
    if (first) first.onended = () => { try { g.disconnect(); } catch (x) { /* abaikan */ } };
  }
  function crackle(a, bus) {
    const b = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), d = b.getChannelData(0), r = rng(7);
    for (let i = 0; i < d.length; i++) d[i] = r() < 0.00035 ? (r() * 2 - 1) * 0.6 : (r() * 2 - 1) * 0.012;
    const s = a.createBufferSource(); s.buffer = b; s.loop = true; const g = gainTo(a, bus, 0.09); s.connect(g); s.start(); return s;
  }

  /* ---------------- keluaran audio (volume MEDIA) ---------------- */
  let ac = null, out = null, corsEl = null, corsNode = null, rawEl = null, suspT = 0;
  /* bawaan lama 0,7 terlalu keras dibanding suara orang: diturunkan sekali, pilihan sendiri tetap dipakai */
  const oldVol = +lsGet('radelwish.voice.music', 0.35);
  let vol = clamp(+lsGet(LS_VOL, Math.abs(oldVol - 0.7) < 0.001 ? 0.35 : oldVol), 0, 1), needUnlock = false, lastErr = '';
  if (!isFinite(vol)) vol = 0.35;
  const DUCK = 0.25;
  let duckOn = lsGet('radelwish.voice.duck', true) !== false, ducked = false, duckT = 0, duckUntil = 0;
  const level = () => vol * (ducked ? DUCK : 1);
  const deaf = () => !!(VC() && VC().deaf && VC().deaf());
  function applyVol() {
    if (out) out.gain.setTargetAtTime(deaf() ? 0 : Math.pow(vol, 1.6) * (ducked ? DUCK : 1), ac.currentTime, ducked ? 0.05 : 0.25);
    if (rawEl) { rawEl.volume = level(); rawEl.muted = deaf(); }
    if (Y()) Y().setVolume(level(), deaf());
  }
  /* ada yang bicara -> musik dikecilkan, kembali pelan-pelan 0,9 detik setelah hening */
  function duckTick() {
    const v = VC(); let talk = false;
    if (duckOn && v && v.room && v.room()) {
      talk = v.peers().some((p) => p.speaking) || (v.speakingSelf() && v.level() > 0.14); /* ambang sendiri lebih tinggi: musik dari speaker ikut tertangkap mik */
    }
    const t = Date.now(); if (talk) duckUntil = t + 900;
    const want = duckOn && t < duckUntil;
    if (want !== ducked) { ducked = want; applyVol(); }
  }
  DJ.ducking = () => duckOn;
  DJ.ducked = () => ducked;
  DJ.setDucking = (on) => { duckOn = !!on; lsSet('radelwish.voice.duck', duckOn); duckTick(); emit('state'); };
  function ensureCtx() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ac = new AC({ latencyHint: 'playback' }); } catch (e) { try { ac = new AC(); } catch (x) { return null; } }
    out = ac.createGain(); out.connect(ac.destination); applyVol();
    /* suara nyaris sunyi terus diputar supaya jalur media tidak dilepas browser */
    const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = i & 1 ? 1e-5 : -1e-5;
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(ac.destination); s.start();
    return ac;
  }
  function setUnlock(v) { if (needUnlock === v) return; needUnlock = v; emit('state'); }
  /* dipanggil SEBELUM mikrofon dibuka agar jalur ini tercipta sebagai "media", bukan "panggilan" */
  DJ.prime = async function () {
    const a = ensureCtx(); if (!a) return;
    clearTimeout(suspT);
    if (a.state !== 'running') { try { await Promise.race([a.resume(), sleep(500)]); } catch (e) { /* abaikan */ } }
    if (a.state !== 'running') setUnlock(true);
  };

  /* ---------------- pemutar ---------------- */
  let rid = '', botS = null, data = {}, cur = null, watchT = 0, advSig = '';
  const YT_ID = /^[\w-]{11}$/;
  const valid = (e) => !!e && typeof e === 'object' && typeof e.i === 'string' && (e.k === 'b' || e.k === 'r' || e.k === 'u' || (e.k === 'y' && YT_ID.test(e.i)));
  function queue() {
    const q = (data && data.q) || {};
    return Object.keys(q).sort().filter((k) => valid(q[k])).map((k) => ({ qid: k, k: q[k].k, i: q[k].i, n: String(q[k].n || 'Lagu').slice(0, 60), by: String(q[k].by || '').slice(0, 16), u: String(q[k].u || ''), d: Math.max(0, +q[k].d || 0) }));
  }
  const loopMode = () => clamp((data && +data.lp) | 0, 0, 2);
  const posOf = (c) => (c.paused ? c.ps / 1000 : Math.max(0, (NET().now() - c.st) / 1000));
  function fade(bus) { try { bus.gain.setTargetAtTime(0, ac.currentTime, 0.04); } catch (e) { /* abaikan */ } setTimeout(() => { try { bus.disconnect(); } catch (e) { /* abaikan */ } }, 350); }
  function dropSynth(c) { if (c.noise) { try { c.noise.stop(ac.currentTime + 0.3); } catch (e) { /* abaikan */ } c.noise = null; } if (c.bus) { fade(c.bus); c.bus = null; } }
  function stop() {
    const c = cur; cur = null; if (!c) return;
    clearInterval(c.timer);
    if (c.kind === 'y') { if (Y()) Y().stop(); return; }
    dropSynth(c);
    if (c.el) { const el = c.el; el.onerror = el.onended = el.onloadedmetadata = el.onplaying = null; try { el.pause(); el.removeAttribute('src'); el.load(); } catch (e) { /* abaikan */ } }
  }
  function newBus(c) {
    dropSynth(c);
    c.bus = ac.createGain(); c.bus.gain.value = 0.8; c.bus.connect(out);
    if (c.track.st === 'lofi') c.noise = crackle(ac, c.bus);
  }
  function pump() {
    const c = cur; if (!c || c.paused || !c.ev || !ac || ac.state !== 'running') return;
    const want = posOf(c);
    if (!c.bus || Math.abs(want - (ac.currentTime - c.t0)) > 1.2) { newBus(c); c.t0 = ac.currentTime - want; c.i = 0; }
    const horizon = ac.currentTime - c.t0 + LOOK;
    while (c.i < c.ev.length && c.ev[c.i].s * c.spb < horizon) {
      const e = c.ev[c.i++];
      let at = c.t0 + e.s * c.spb, d = e.d * c.spb;
      if (at + d < ac.currentTime) continue;
      if (at < ac.currentTime) { if (DRUM[e.i]) continue; d -= ac.currentTime - at; at = ac.currentTime; if (d < 0.12) continue; }
      playNote(ac, c.bus, e, at, d);
    }
  }
  const urlOf = (c) => { if (c.kind === 'r') { const r = RADIOS.find((x) => x.id === c.id); return r ? r.u : ''; } return c.kind === 'u' && URL_RE.test(c.id) && !BLOCKED_RE.test(c.id) ? c.id : ''; };
  function raw() { if (!rawEl) { rawEl = new Audio(); rawEl.preload = 'auto'; } rawEl.volume = level(); rawEl.muted = deaf(); return rawEl; }
  function playEl(c, el, url) {
    c.el = el; c.loading = true;
    el.onerror = () => {
      if (cur !== c || c.el !== el) return;
      if (el === corsEl) { el.onerror = el.onloadedmetadata = el.onplaying = el.onended = null; c.nocors = true; playEl(c, raw(), url); return; } // server tanpa izin CORS: putar langsung
      c.loading = false; c.err = 'putar'; emit('state');
    };
    el.onloadedmetadata = () => {
      if (cur !== c || c.kind !== 'u' || !isFinite(el.duration)) return;
      c.dur = el.duration; const p = posOf(c);
      if (p > 0.8 && p < el.duration - 0.3) { try { el.currentTime = p; } catch (e) { /* abaikan */ } }
    };
    el.onplaying = () => { if (cur !== c) return; c.loading = false; c.err = ''; setUnlock(false); emit('state'); };
    el.onended = () => { if (cur === c && host()) advance(c); };
    el.src = url;
    const pr = el.play(); if (pr && pr.catch) pr.catch((x) => { if (cur === c && c.el === el && x && x.name === 'NotAllowedError') setUnlock(true); });
    emit('state');
  }
  function start(c) {
    const a = ensureCtx(); if (!a) return;
    if (a.state !== 'running') a.resume().catch(() => {});
    if (c.kind === 'b') {
      if (!c.track) return;
      const s = compose(c.track); c.ev = s.ev; c.spb = s.spb; c.i = 0; c.t0 = 0; c.bus = null;
      pump(); c.timer = setInterval(pump, 200);
      return;
    }
    const url = urlOf(c); if (!url) { c.err = 'link'; return; }
    if (!corsEl) { corsEl = new Audio(); corsEl.crossOrigin = 'anonymous'; corsEl.preload = 'auto'; try { corsNode = a.createMediaElementSource(corsEl); corsNode.connect(out); } catch (e) { corsNode = null; } }
    playEl(c, corsNode ? corsEl : raw(), url);
  }
  /* video YouTube dipegang yt.js; di sini hanya jadwalnya */
  function startYT(c) {
    const y = Y(); if (!y) { c.err = 'yt'; return; }
    c.loading = !c.paused;
    y.setVolume(level(), deaf());
    y.load({ vid: c.id, title: c.name, paused: c.paused, pos: () => posOf(c), on: (type, v) => ytEvent(c, type, v) });
  }
  function ytEvent(c, type, v) {
    if (cur !== c) return;
    if (type === 'playing') { c.loading = false; c.err = ''; emit('state'); }
    else if (type === 'ended') { if (host() && !c.paused) advance(c); }
    else if (type === 'error') {
      c.loading = false; c.err = v === 'api' ? 'api' : 'yt'; emit('state');
      /* video dihapus/dilarang diputar di luar YouTube: host melewatinya */
      if (v === 2 || v === 100 || v === 101 || v === 150) setTimeout(() => { if (cur === c && host()) skipBroken(c); }, 2500);
    }
  }
  async function skipBroken(c) {
    if (advSig === c.sig) return; advSig = c.sig;
    const nx = nextOf(c.qid, true), r = rid;
    const ok = await setNow(nx && nx.qid !== c.qid ? nx.qid : null);
    if (ok && rid === r) { write('DELETE', 'vbot/' + r + '/q/' + c.qid); announce('Video tidak bisa diputar di sini, dilewati: ' + c.name); }
  }
  function sync() {
    if (!rid) return;
    const np = data && data.np, e = np && typeof np.k === 'string' && data.q ? data.q[np.k] : null;
    if (!np || !valid(e)) { stop(); return; }
    const paused = typeof np.ps === 'number';
    const sig = np.k + '|' + (paused ? 'p' + np.ps : 's' + np.st);
    if (cur && cur.sig === sig) { cur.name = String(e.n || 'Lagu').slice(0, 60); return; }
    const same = !!cur && cur.qid === np.k;
    stop();
    cur = { sig, qid: np.k, kind: e.k, id: e.i, name: String(e.n || 'Lagu').slice(0, 60), by: String(e.by || '').slice(0, 16), paused, st: +np.st || 0, ps: +np.ps || 0, dur: 0, err: '' };
    if (e.k === 'b') { const t = TRACKS.find((x) => x.id === e.i); if (t) { cur.track = t; cur.dur = compose(t).dur; } else cur.err = 'lagu'; }
    if (e.k === 'u') cur.dur = Math.max(0, +e.d || 0);
    if (e.k === 'y') { cur.dur = Math.max(0, +e.d || 0); startYT(cur); } else if (!paused) start(cur);
    if (!same) { emit('now', cur); localMsg((paused ? '\u266a Sedang dijeda: ' : '\u266a Memutar: ') + cur.name + (cur.by ? ' \u00b7 req ' + cur.by : '')); }
  }

  /* host = pembuat room kalau sedang di dalam, kalau tidak anggota dengan id terkecil; dialah yang memajukan antrean */
  const host = () => { const v = VC(); return !!(v && v.isHost && v.isHost()); };
  const reqOn = () => !(data && data.rq === 0);
  /* lagu berikutnya: urutan antrean; mode 'semua' berputar, mode lain ambil yang paling lama menunggu */
  function nextOf(qid, manual) {
    const q = queue(), lp = loopMode(), i = q.findIndex((x) => x.qid === qid);
    if (!manual && lp === 1 && i >= 0) return q[i];
    if (lp === 2) return q.length ? q[(i + 1) % q.length] : null;
    return q.find((x) => x.qid !== qid) || null;
  }
  async function advance(c) {
    if (advSig === c.sig) return; advSig = c.sig;
    const lp = loopMode(), nx = nextOf(c.qid, false), r = rid;
    const ok = await setNow(nx ? nx.qid : null);
    if (ok && lp === 0 && rid === r) write('DELETE', 'vbot/' + r + '/q/' + c.qid); // selesai diputar: keluar dari antrean
  }
  function watch() {
    const c = cur; if (!c || !rid) return;
    if (!c.paused) {
      if (c.kind === 'y') {
        if (Y()) Y().tick();
        if (c.dur && posOf(c) > c.dur + (host() ? 3 : 8)) advance(c);
      } else if (c.dur) {
        const p = posOf(c);
        if (p > c.dur + (host() ? 0.4 : 6)) advance(c);
        else if (c.kind === 'u' && c.el && !c.el.paused && p < c.dur - 1 && Math.abs(c.el.currentTime - p) > 10 && Date.now() - (c.seekAt || 0) > 30000) { c.seekAt = Date.now(); try { c.el.currentTime = p; } catch (e) { /* abaikan */ } }
      } else if (c.err && c.kind !== 'r' && host() && posOf(c) > 15 && queue().length > 1) advance(c);
    }
    emit('progress');
  }

  /* ---------------- sambungan data bot & chat room ---------------- */
  let chatList = [], chatSig = '', locals = [], localSeq = 0, adding = 0;
  function readChat() {
    const c = (data && data.c) || {};
    const arr = Object.keys(c).sort().map((k) => {
      const m = c[k];
      return m && typeof m === 'object' && typeof m.x === 'string' ? { id: k, u: String(m.u || ''), n: String(m.n || 'Pemain').slice(0, 16), x: m.x.slice(0, 200), t: +m.t || 0, b: m.b === 1 } : null;
    }).filter(Boolean);
    const sig = arr.length ? arr.length + ':' + arr[0].id + ':' + arr[arr.length - 1].id : '';
    if (sig !== chatSig) { chatSig = sig; chatList = arr; locals.forEach(anchor); emit('chat'); }
  }
  /* balasan perintah harus tampil di bawah perintahnya, walau jam HP agak meleset dari jam server */
  function anchor(m) {
    if (!m.after) return;
    const a = chatList.find((c) => c.id === m.after);
    if (a && m.t <= a.t) m.t = a.t + 0.5;
  }
  /* pesan yang hanya dilihat diri sendiri (bantuan, daftar lagu, "Memutar ...") */
  function localMsg(x, after) {
    const n = NET();
    const newest = chatList.reduce((v, c) => Math.max(v, c.t), 0); /* pesan lokal selalu lebih baru dari yang sudah diterima */
    const m = { id: '~' + (++localSeq), u: '', n: BOT, x: String(x), t: Math.max(n ? n.now() : Date.now(), newest + 0.5), b: true, local: true, after: after || '' };
    anchor(m);
    locals.push(m);
    if (locals.length > 25) locals.shift();
    emit('chat');
    return m;
  }
  DJ.chat = () => chatList.concat(locals).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  DJ.showHelp = () => localMsg(HELP);
  function onBot(tree) { data = tree && typeof tree === 'object' ? tree : {}; readChat(); sync(); emit('state'); }
  function openStream() { const n = NET(); if (!n || n.status !== 'online' || !rid) return; botS = n.stream('vbot/' + rid, null, onBot); }
  function closeStream() { if (botS) { botS.close(); botS = null; } }
  function resetChat() { chatList = []; chatSig = ''; locals = []; adding = 0; }
  DJ.enter = function (r) {
    if (rid === r && botS && !botS.closed) return;
    closeStream(); stop(); data = {}; rid = r; lastErr = ''; advSig = ''; resetChat();
    ensureCtx(); clearTimeout(suspT); applyVol(); openStream();
    lastList = null; if (Y()) { Y().reset(); Y().key(); }
    clearInterval(watchT); watchT = setInterval(watch, 500); clearInterval(duckT); duckT = setInterval(duckTick, 150); emit('state'); emit('chat');
  };
  DJ.exit = function () {
    clearInterval(watchT); clearInterval(duckT); ducked = false; duckUntil = 0; closeStream(); stop(); rid = ''; data = {}; lastErr = ''; needUnlock = false; resetChat(); lastList = null;
    if (Y()) Y().reset();
    clearTimeout(suspT); suspT = setTimeout(() => { if (!rid && ac && ac.state === 'running') ac.suspend().catch(() => {}); }, 4000);
    emit('state'); emit('chat');
  };
  DJ.reconnect = function () { if (!rid) return; closeStream(); openStream(); };

  /* ---------------- perintah ---------------- */
  async function write(method, path, body) {
    const n = NET(); if (!n || n.status !== 'online' || !rid) return false;
    try { const r = await n.api(method, path, body); lastErr = ''; return r || true; } catch (e) { lastErr = e && (e.status === 401 || e.status === 403) ? 'aturan' : 'jaringan'; emit('state'); return false; }
  }
  const myLabel = () => { const n = NET(); return n ? n.cleanName(myName()) : myName(); };
  /* pesan ke chat room: milik pemain, atau kabar dari bot (terlihat semua anggota) */
  async function post(x, bot) {
    const n = NET(); if (!n || !rid) return false;
    const body = { u: n.uid, n: bot ? BOT : myLabel(), x: String(x).slice(0, 200), t: SV };
    if (bot) body.b = 1;
    const r = await write('POST', 'vbot/' + rid + '/c', body);
    if (r && chatList.length > CHAT_MAX) { const drop = {}; chatList.slice(0, chatList.length - CHAT_KEEP).forEach((m) => (drop[m.id] = null)); write('PATCH', 'vbot/' + rid + '/c', drop); }
    return r ? r.name || true : false; /* kunci pesan, dipakai untuk menaruh balasan tepat di bawahnya */
  }
  const announce = (x) => { post(x, true); };
  /* nama lagu di kartu room (daftar room) */
  function setSong(name) {
    const n = NET(); if (!n || n.status !== 'online' || !rid) return;
    n.api(name ? 'PUT' : 'DELETE', 'vrooms/' + rid + '/m', name ? String(name).slice(0, 60) : undefined).catch(() => {});
  }
  function setNow(qid, name) {
    const n = NET(); if (!rid || !n) return Promise.resolve(false);
    if (!qid) { setSong(''); return write('DELETE', 'vbot/' + rid + '/np'); }
    const it = data.q && data.q[qid];
    setSong(name || (it && it.n) || 'Musik');
    return write('PUT', 'vbot/' + rid + '/np', { k: qid, st: Math.round(n.now()), by: myLabel(), t: SV });
  }
  const fileName = (u) => { try { const x = new URL(u); const p = decodeURIComponent(x.pathname.split('/').filter(Boolean).pop() || '').replace(/\.(mp3|ogg|wav|m4a|aac|flac|webm|opus)$/i, ''); return (p || x.hostname).replace(/[\u0000-\u001f<>]/g, '').slice(0, 60); } catch (e) { return 'Lagu dari link'; } };
  function makeItem(kind, id, name, dur) {
    if (kind === 'y') { const t = cut(String(name || 'Video YouTube').trim(), 60).trim() || 'Video YouTube'; return YT_ID.test(id) ? Object.assign({ k: 'y', i: id, n: t }, dur > 0 ? { d: Math.round(dur) } : {}) : null; }
    if (kind === 'b') { const t = TRACKS.find((x) => x.id === id); return t ? { k: 'b', i: t.id, n: t.n } : null; }
    if (kind === 'r') { const r = RADIOS.find((x) => x.id === id); return r ? { k: 'r', i: r.id, n: r.n } : null; }
    const u = String(id || '').trim();
    return URL_RE.test(u) && !BLOCKED_RE.test(u) ? Object.assign({ k: 'u', i: u, n: cut(String(name || fileName(u)), 60).trim() || 'Lagu' }, dur > 0 ? { d: Math.round(dur) } : {}) : null;
  }
  const mine = () => { const n = NET(); return (n ? queue().filter((x) => x.u === n.uid).length : 0) + adding; };
  /* host boleh selalu; anggota lain hanya saat request dibuka, paling banyak MINE_MAX lagu di antrean */
  function gate() {
    const n = NET(); if (!rid || !n || n.status !== 'online') return 'offline';
    if (queue().length + adding >= MAX_Q) return 'penuh';
    if (!host()) { if (!reqOn()) return 'request'; if (mine() >= MINE_MAX) return 'jatah'; }
    return '';
  }
  async function addLink(url) {
    const g = gate(); if (g) return { ok: false, err: g };
    const vid = Y().videoId(url); if (!vid) return { ok: false, err: 'playlist' };
    const r = rid, inf = await Y().info(vid);
    if (rid !== r) return { ok: false, err: 'offline' };
    if (inf.gone || inf.blocked) return { ok: false, err: 'video' };
    return DJ.add('y', vid, inf.n, inf.d);
  }
  DJ.add = async function (kind, id, name, dur) {
    if (kind === 'u' && Y() && Y().isLink(id)) return addLink(String(id).trim());
    if (kind === 'u' && BLOCKED_RE.test(String(id).trim())) return { ok: false, err: 'spotify' };
    const item = makeItem(kind, id, name, dur); if (!item) return { ok: false, err: 'link' };
    const g = gate(); if (g) return { ok: false, err: g };
    const n = NET();
    const by = myLabel();
    adding++;
    let r; try { r = await write('POST', 'vbot/' + rid + '/q', Object.assign(item, { by, u: n.uid, t: SV })); } finally { adding--; }
    if (!r || !r.name) return { ok: false, err: lastErr || 'jaringan' };
    const np = data && data.np;
    if (!np || !np.k || !(data.q && data.q[np.k])) { await setNow(r.name, item.n); return { ok: true, n: item.n, started: true }; }
    announce('Masuk antrean: ' + item.n + ' \u00b7 req ' + by);
    return { ok: true, n: item.n, started: false };
  };
  DJ.playNow = (qid) => (host() ? setNow(qid) : Promise.resolve(false));
  DJ.remove = async function (qid) {
    const n = NET(), it = queue().find((x) => x.qid === qid);
    if (!rid || !n || !it || !(host() || it.u === n.uid)) return false;
    const np = data && data.np;
    if (np && np.k === qid) { const nx = nextOf(qid, true); await setNow(nx && nx.qid !== qid ? nx.qid : null); }
    return write('DELETE', 'vbot/' + rid + '/q/' + qid);
  };
  DJ.skip = async function () {
    if (!host()) return false;
    if (!cur) { const q = queue(); return q.length ? setNow(q[0].qid) : false; }
    const prev = cur.qid, name = cur.name, lp = loopMode(), nx = nextOf(prev, true), r = rid;
    const ok = await setNow(nx ? nx.qid : null);
    if (ok && rid === r) {
      if (lp !== 2 && !(nx && nx.qid === prev)) await write('DELETE', 'vbot/' + r + '/q/' + prev);
      announce(myLabel() + ' melewati: ' + name);
    }
    return ok;
  };
  DJ.pause = function () {
    if (!host() || !cur || cur.paused) return Promise.resolve(false);
    return write('PATCH', 'vbot/' + rid + '/np', { ps: Math.round(posOf(cur) * 1000), t: SV });
  };
  DJ.resume = function () {
    const n = NET();
    if (!host()) return Promise.resolve(false);
    if (!cur) { const q = queue(); return q.length ? setNow(q[0].qid) : Promise.resolve(false); }
    if (!cur.paused || !n) return Promise.resolve(false);
    setSong(cur.name);
    return write('PUT', 'vbot/' + rid + '/np', { k: cur.qid, st: Math.round(n.now() - cur.ps), by: myLabel(), t: SV });
  };
  DJ.toggle = () => (cur && !cur.paused ? DJ.pause() : DJ.resume());
  /* berhenti = hentikan lagu dan kosongkan antrean (chat tetap ada) */
  DJ.stop = async function () {
    if (!host()) return false;
    const had = !!(cur || queue().length);
    const ok = await write('PATCH', 'vbot/' + rid, { np: null, q: null, lp: null });
    setSong('');
    if (ok && had) announce(myLabel() + ' menghentikan musik.');
    return ok;
  };
  DJ.clear = DJ.stop;
  const LOOPS = ['mati', 'satu lagu', 'semua'];
  DJ.setLoop = async function (v) {
    if (!host()) return false;
    v = clamp(v | 0, 0, 2);
    const ok = await write('PUT', 'vbot/' + rid + '/lp', v);
    if (ok) announce('Ulang lagu: ' + LOOPS[v] + '.');
    return ok;
  };
  DJ.cycleLoop = () => DJ.setLoop((loopMode() + 1) % 3);
  DJ.setRequest = async function (on) {
    if (!host()) return false;
    const ok = await write('PUT', 'vbot/' + rid + '/rq', on ? 1 : 0);
    if (ok) announce(on ? 'Request lagu dibuka oleh host.' : 'Request lagu ditutup oleh host.');
    return ok;
  };

  const ERR = { offline: 'Belum tersambung.', link: 'Link harus https: link video YouTube, atau langsung ke file audio/radio.', spotify: 'Spotify tidak bisa. Tulis judulnya saja, nanti dicari di YouTube.',
    penuh: 'Antrean penuh (maks. ' + MAX_Q + ').', jatah: 'Jatahmu penuh: maksimal ' + MINE_MAX + ' lagu di antrean.', request: 'Request sedang ditutup host.', host: 'Perintah ini khusus host.',
    nokey: 'Pencarian YouTube belum aktif: admin belum memasang API key.', kunci: 'API key YouTube ditolak. Admin perlu cek key-nya.', kuota: 'Jatah cari YouTube hari ini habis (reset sekitar jam 3 sore WIB). Link YouTube masih bisa.',
    video: 'Video itu tidak bisa diputar di luar YouTube.', playlist: 'Link playlist belum bisa. Kirim link satu video, atau tulis judulnya.',
    aturan: 'Ditolak database. Rules Firebase terbaru belum di-Publish.', jaringan: 'Gagal mengirim. Cek koneksi.', audius: 'Pencarian musik tanpa video sedang tidak bisa dihubungi. Coba lagi.' };
  DJ.errText = (e) => ERR[e] || ERR.jaringan;
  const catalog = () => TRACKS.map((t) => ({ k: 'b', i: t.id, n: t.n, mood: t.mood })).concat(RADIOS.map((r) => ({ k: 'r', i: r.id, n: r.n, mood: 'Radio online' })));
  function find(q) {
    const all = catalog(), a = q.toLowerCase();
    return all.find((x) => x.i === a || x.n.toLowerCase() === a) || all.find((x) => x.n.toLowerCase().includes(a)) || all.find((x) => x.mood.toLowerCase().includes(a)) || null;
  }
  const HELP = ['Perintah musik:', '!songs <judul>  cari lagu di YouTube', '!play <judul>  cari lalu langsung putar', '!audio <judul>  musik saja tanpa video (Audius)', '!play <nomor>  putar dari daftar !songs', '!play <link YouTube>  putar video itu',
    '(anggota: request, maks. ' + MINE_MAX + ' lagu)', '!request on/off  buka atau tutup request (host)', '!skip  lewati (host)', '!pause  !resume  jeda / lanjut (host)', '!stop  hentikan + kosongkan antrean (host)',
    '!loop off/one/queue  ulang lagu (host)', '!np  lagu sekarang', '!queue  antrean', '!help'].join('\n');
  const fmtT = (s) => (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  /* daftar terakhir yang dilihat pemain ini, untuk !play <nomor> */
  let lastList = null;
  const hasKey = async () => !!(Y() && (await Y().key()));
  /* cari di YouTube; dipakai perintah chat dan tab YouTube */
  DJ.search = async function (q) {
    if (!Y()) return { ok: false, err: 'nokey' };
    try { return { ok: true, list: await Y().search(q) }; } catch (e) { return { ok: false, err: e && ERR[e.code] ? e.code : 'jaringan' }; }
  };
  /* ---------- musik tanpa video: Audius (layanan musik terbuka, tanpa kunci API) ---------- */
  const AUDIUS = 'https://api.audius.co/v1/tracks/', APP = 'app_name=RaDelWishMANIA', AUDIUS_ID = /^[A-Za-z0-9]{3,20}$/;
  DJ.audioUrl = (id) => AUDIUS + id + '/stream?' + APP;
  DJ.searchAudio = async function (q) {
    q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!q) return { ok: true, list: [] };
    const ab = new AbortController(), to = setTimeout(() => ab.abort(), 10000);
    try {
      const r = await fetch(AUDIUS + 'search?query=' + encodeURIComponent(q) + '&' + APP, { signal: ab.signal });
      if (!r.ok) return { ok: false, err: 'audius' };
      const j = await r.json();
      const list = ((j && j.data) || []).filter((x) => x && AUDIUS_ID.test(String(x.id || '')) && x.is_streamable !== false && !x.is_stream_gated)
        .slice(0, 8).map((x) => ({ i: DJ.audioUrl(x.id), n: cut(String(x.title || 'Lagu').replace(/\s+/g, ' ').trim(), 60).trim() || 'Lagu', c: cut(String((x.user && x.user.name) || ''), 40), d: Math.max(0, Math.round(+x.duration || 0)) }));
      return { ok: true, list };
    } catch (e) { return { ok: false, err: 'audius' }; } finally { clearTimeout(to); }
  };
  const short = (q) => (q.length > 40 ? cut(q, 39) + '\u2026' : q);
  DJ.isCommand = (text) => /^\s*[!/][a-z]/i.test(String(text || ''));
  /* jalankan perintah; msg = balasan untuk pengetik saja (kosong kalau kabarnya sudah masuk chat) */
  DJ.command = async function (text) {
    text = String(text || '').trim();
    const ok = (msg) => ({ ok: true, msg: msg || '' }), no = (msg) => ({ ok: false, msg });
    const m = /^[!/](\S+)\s*([\s\S]*)$/.exec(text);
    if (!m) return no('Ketik !help untuk melihat perintah.');
    const cmd = m[1].toLowerCase(), arg = m[2].trim();
    const hostOnly = async (run) => { if (!host()) return no(ERR.host); const r = await run(); return r === false ? no(lastErr ? DJ.errText(lastErr) : 'Tidak ada lagu.') : ok(); };
    if (cmd === 'help' || cmd === 'h') return ok(HELP);
    if (cmd === 'songs' || cmd === 'list' || cmd === 'lagu' || cmd === 'cari' || cmd === 'search') {
      const builtin = (filter) => {
        const all = catalog(), lines = all.map((x, i) => (i + 1) + '. ' + x.n + ' (' + x.mood + ')');
        const found = filter ? lines.filter((l) => l.toLowerCase().includes(filter)) : lines;
        if (found.length) lastList = all;
        return found.length ? found.join('\n') + '\nPutar dengan !play <nomor>' : '';
      };
      const a = arg.toLowerCase();
      if (a === 'bawaan') return ok(builtin(''));
      if (!(await hasKey())) { const t = builtin(a); return t ? ok(a ? t : ERR.nokey + '\n' + t) : no(ERR.nokey); }
      if (!a) return ok('Tulis judul yang mau dicari, contoh: !songs sholawat\nLagu bawaan game: !songs bawaan');
      const r = await DJ.search(arg);
      if (!r.ok) return no(DJ.errText(r.err));
      if (!r.list.length) return no('Tidak ada hasil untuk "' + short(arg) + '".');
      lastList = r.list.map((x) => ({ k: 'y', i: x.v, n: x.n, d: x.d }));
      return ok('Hasil YouTube "' + short(arg) + '":\n' + r.list.map((x, i) => (i + 1) + '. ' + x.n + (x.d ? ' (' + fmtT(x.d) + ')' : x.live ? ' (LIVE)' : '')).join('\n') + '\nPutar dengan !play <nomor>');
    }
    if (cmd === 'audio' || cmd === 'a') {
      if (!arg) return ok('Tulis judulnya, contoh: !audio dj santai');
      const g = gate(); if (g) return no(DJ.errText(g));
      const r = await DJ.searchAudio(arg);
      if (!r.ok) return no(DJ.errText(r.err));
      const f = r.list[0]; if (!f) return no('Tidak ada hasil tanpa video untuk "' + short(arg) + '". Coba !play ' + short(arg));
      const a = await DJ.add('u', f.i, f.n, f.d);
      return a.ok ? ok() : no(DJ.errText(a.err));
    }
    if (cmd === 'play' || cmd === 'p' || cmd === 'putar') {
      if (!arg) return host() ? hostOnly(() => DJ.resume()) : ok(HELP);
      const done = (r) => (r.ok ? ok() : no(DJ.errText(r.err)));
      if (/^\d{1,2}$/.test(arg)) {
        const f = (lastList || catalog())[+arg - 1];
        return f ? done(await DJ.add(f.k, f.i, f.n, f.d)) : no('Nomor itu tidak ada di daftar. Ketik !songs <judul> dulu.');
      }
      if (/^https?:\/\//i.test(arg) || (Y() && Y().isLink(arg))) return done(await DJ.add('u', arg));
      if (!(await hasKey())) { const f = find(arg); return f ? done(await DJ.add(f.k, f.i, f.n)) : no(ERR.nokey); }
      const g = gate(); if (g) return no(DJ.errText(g)); /* jangan buang jatah cari kalau memang tidak boleh */
      const r = await DJ.search(arg);
      if (!r.ok) return no(DJ.errText(r.err));
      const f = r.list[0];
      return f ? done(await DJ.add('y', f.v, f.n, f.d)) : no('Tidak ada hasil untuk "' + short(arg) + '".');
    }
    if (cmd === 'skip' || cmd === 's' || cmd === 'next') return hostOnly(() => DJ.skip());
    if (cmd === 'pause' || cmd === 'jeda') return hostOnly(() => DJ.pause());
    if (cmd === 'resume' || cmd === 'lanjut') return hostOnly(() => DJ.resume());
    if (cmd === 'stop' || cmd === 'clear') return hostOnly(() => DJ.stop());
    if (cmd === 'loop') {
      const map = { off: 0, mati: 0, one: 1, satu: 1, queue: 2, all: 2, semua: 2 };
      if (arg && map[arg.toLowerCase()] == null) return no('Pakai: !loop off, !loop one, atau !loop queue');
      return hostOnly(() => DJ.setLoop(arg ? map[arg.toLowerCase()] : (loopMode() + 1) % 3));
    }
    if (cmd === 'request' || cmd === 'req') {
      const a = arg.toLowerCase();
      if (a && a !== 'on' && a !== 'off') return no('Pakai: !request on atau !request off');
      return hostOnly(() => DJ.setRequest(a ? a === 'on' : !reqOn()));
    }
    if (cmd === 'np') return ok(cur ? (cur.paused ? 'Dijeda: ' : 'Sekarang: ') + cur.name + (cur.by ? ' \u00b7 req ' + cur.by : '') + (cur.dur ? ' (' + fmtT(Math.min(posOf(cur), cur.dur)) + ' / ' + fmtT(cur.dur) + ')' : '') : 'Belum ada lagu.');
    if (cmd === 'queue' || cmd === 'q' || cmd === 'antrean') { const q = queue(); return ok(q.length ? q.map((x, i) => (i + 1) + '. ' + x.n + (x.by ? ' \u00b7 ' + x.by : '') + (cur && cur.qid === x.qid ? '  \u25b6' : '')).join('\n') : 'Antrean kosong.'); }
    return no('Perintah tidak dikenal. Ketik !help.');
  };
  /* kirim pesan chat; kalau diawali ! atau / ikut dijalankan sebagai perintah */
  DJ.say = async function (text) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!text || !rid) return { ok: false, msg: '' };
    const key = await post(text, false);
    if (!key) return { ok: false, sent: false, msg: DJ.errText(lastErr) };
    if (!DJ.isCommand(text)) return { ok: true, msg: '' };
    const after = typeof key === 'string' ? key : '';
    const wait = /^\s*[!/](play|p|putar|songs|list|lagu|cari|search)\s+(?!\d{1,2}$|bawaan$)\S/i.test(text) ? localMsg('Mencari\u2026', after) : null;
    let r;
    try { r = await DJ.command(text); } finally { if (wait) { const i = locals.indexOf(wait); if (i >= 0) { locals.splice(i, 1); emit('chat'); } } }
    if (r.msg) localMsg(r.msg, after);
    return r;
  };

  /* ---------------- status untuk UI ---------------- */
  DJ.volume = () => vol;
  DJ.setVolume = function (v) { vol = clamp(+v || 0, 0, 1); lsSet(LS_VOL, vol); applyVol(); emit('state'); };
  DJ.needUnlock = () => needUnlock;
  DJ.progress = () => (cur ? { pos: cur.dur ? Math.min(posOf(cur), cur.dur) : posOf(cur), dur: cur.dur || 0, paused: cur.paused, live: cur.kind === 'r' } : null);
  DJ.state = () => ({ rid, queue: queue(), loop: loopMode(), volume: vol, needUnlock, err: lastErr, isHost: host(), requestOn: reqOn(), mine: mine(), mineMax: MINE_MAX,
    current: cur ? { qid: cur.qid, kind: cur.kind, name: cur.name, by: cur.by, paused: cur.paused, pos: posOf(cur), dur: cur.dur || 0, live: cur.kind === 'r', err: cur.err, loading: !!cur.loading, nocors: !!cur.nocors, yt: cur.kind === 'y', hidden: !!(cur.kind === 'y' && Y() && Y().isHidden()) } : null });

  function unlock() {
    if (!rid) return;
    if (ac && ac.state !== 'running') ac.resume().then(() => { if (ac.state === 'running') setUnlock(false); }).catch(() => {});
    if (cur && cur.el && cur.el.paused && !cur.paused && cur.el.src) { const p = cur.el.play(); if (p && p.then) p.then(() => setUnlock(false)).catch(() => {}); }
  }
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && rid) { unlock(); pump(); } });
  if (VC() && VC().on) VC().on('state', applyVol);
  if (Y()) Y().onChange = () => emit('state');

  DJ._render = async function (id, secs) {
    const t = TRACKS.find((x) => x.id === id), s = compose(t), rate = 22050;
    const oc = new OfflineAudioContext(1, Math.ceil(secs * rate), rate), bus = gainTo(oc, oc.destination, 0.8);
    for (const e of s.ev) { const at = e.s * s.spb; if (at >= secs) break; playNote(oc, bus, e, at, e.d * s.spb); }
    const d = (await oc.startRendering()).getChannelData(0); let pk = 0, sum = 0, bad = 0;
    for (let i = 0; i < d.length; i++) { const v = d[i]; if (v !== v) bad++; const av = Math.abs(v); if (av > pk) pk = av; sum += v * v; }
    return { peak: pk, rms: Math.sqrt(sum / d.length), events: s.ev.length, dur: s.dur, bad };
  };
  DJ._debug = { data: () => data, cur: () => cur, ctx: () => ac, queue, compose: (id) => compose(TRACKS.find((x) => x.id === id)), isHost: host, els: () => ({ corsEl, rawEl }) };
})();
