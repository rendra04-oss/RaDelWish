/* RaDelWish MANIA — jalur suara cadangan.
   Kalau sambungan langsung antar HP gagal (mis. data seluler ke WiFi), suara dikirim dalam potongan kecil
   lewat database game (kotak surat vsig). Tidak butuh server TURN, akun, atau pengaturan apa pun.
   Kodek: Opus (WebCodecs) bila tersedia, kalau tidak IMA ADPCM 8 kHz. */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const R = (PA.VRelay = {});
  const CHUNK = 0.3, PREROLL = 0.2, HANG = 0.6, VAD = 0.03, AHEAD = 0.25, MAXLAG = 1.4;
  R.stats = { sent: 0, got: 0, played: 0, peak: 0, codec: '' };

  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 4096) s += String.fromCharCode.apply(null, u8.subarray(i, i + 4096)); return btoa(s); };
  const unb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

  /* ---------- kemampuan Opus ---------- */
  let encOk = false, decOk = false, probed = null;
  R.probe = function () {
    if (probed) return probed;
    probed = (async () => {
      if (window.PA_VOICE_NOOPUS) return;
      try { if (window.AudioDecoder && window.EncodedAudioChunk) decOk = !!(await AudioDecoder.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 1 })).supported; } catch (e) { decOk = false; }
      try { if (window.AudioEncoder && window.AudioData) encOk = !!(await AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 1, bitrate: 20000 })).supported; } catch (e) { encOk = false; }
    })();
    return probed;
  };
  R.canDecodeOpus = () => decOk;

  /* ---------- IMA ADPCM ---------- */
  const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
  const IDX = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8];
  function stepOnce(st, code) {
    const step = STEP[st.i];
    let diff = step >> 3;
    if (code & 4) diff += step;
    if (code & 2) diff += step >> 1;
    if (code & 1) diff += step >> 2;
    st.p = Math.max(-32768, Math.min(32767, st.p + (code & 8 ? -diff : diff)));
    st.i = Math.max(0, Math.min(88, st.i + IDX[code]));
  }
  /* kepala 4 byte: prediktor (int16), indeks, sisa (0/1 = jumlah sampel ganjil) */
  R.adpcmEncode = function (pcm, st) {
    const out = new Uint8Array(4 + Math.ceil(pcm.length / 2));
    out[0] = st.p & 255; out[1] = (st.p >> 8) & 255; out[2] = st.i; out[3] = pcm.length & 1;
    for (let n = 0; n < pcm.length; n++) {
      const s = Math.max(-32768, Math.min(32767, Math.round(pcm[n] * 32767)));
      let d = s - st.p, code = 0;
      if (d < 0) { code = 8; d = -d; }
      let step = STEP[st.i];
      if (d >= step) { code |= 4; d -= step; }
      step >>= 1; if (d >= step) { code |= 2; d -= step; }
      step >>= 1; if (d >= step) code |= 1;
      stepOnce(st, code);
      out[4 + (n >> 1)] |= n & 1 ? code << 4 : code;
    }
    return out;
  };
  R.adpcmDecode = function (u8) {
    if (!u8 || u8.length < 5) return new Float32Array(0);
    const st = { p: (u8[0] | (u8[1] << 8)) << 16 >> 16, i: Math.min(88, u8[2]) };
    const len = (u8.length - 4) * 2 - (u8[3] & 1), out = new Float32Array(len);
    for (let n = 0; n < len; n++) { const b = u8[4 + (n >> 1)]; stepOnce(st, n & 1 ? b >> 4 : b & 15); out[n] = st.p / 32768; }
    return out;
  };
  /* turunkan laju sampel dengan rata-rata jendela (cukup untuk suara bicara) */
  function downsample(x, from, to) {
    const ratio = from / to, n = Math.floor(x.length / ratio), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.floor(i * ratio), b = Math.max(a + 1, Math.min(x.length, Math.floor((i + 1) * ratio)));
      let s = 0; for (let j = a; j < b; j++) s += x[j];
      out[i] = s / (b - a);
    }
    return out;
  }
  const join = (list, len) => { const o = new Float32Array(len); let at = 0; for (const a of list) { o.set(a, at); at += a.length; } return o; };

  /* ---------- perekam: memotong suara jadi paket, hanya saat bicara ----------
     opt: { useOpus(): boolean, gate(): boolean, onChunk(paket) }
     gate() true = suara orang lain sedang diputar; ambang dinaikkan supaya gemanya tidak ikut terkirim balik */
  R.capture = function (ac, stream, opt) {
    let src, node, sink, closed = false;
    let buf = [], bufLen = 0, pre = [], preLen = 0, voicedUntil = 0, talking = false, clock = 0;
    let enc = null, out = [], chain = Promise.resolve(), ts = 0;
    const ad = { p: 0, i: 0 };
    const rate = ac.sampleRate;
    function opusEncoder() {
      if (enc && enc.state === 'configured') return enc;
      enc = new AudioEncoder({
        output: (c) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); out.push(b64(u)); },
        error: (e) => { console.warn('relay opus', e && e.message); encOk = false; }
      });
      enc.configure({ codec: 'opus', sampleRate: rate, numberOfChannels: 1, bitrate: 20000 });
      return enc;
    }
    function emit(pcm) {
      if (closed) return;
      chain = chain.then(async () => {
        if (closed) return;
        if (encOk && opt.useOpus()) {
          try {
            const e = opusEncoder(); out = [];
            const data = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: pcm.length, numberOfChannels: 1, timestamp: ts, data: pcm });
            ts += Math.round((pcm.length / rate) * 1e6);
            e.encode(data); data.close();
            await e.flush();
            if (out.length && !closed) { R.stats.codec = 'opus'; R.stats.sent++; opt.onChunk({ c: 'o', s: +(pcm.length / rate).toFixed(3), p: out }); }
            return;
          } catch (x) { console.warn('relay opus', x && x.message); encOk = false; }
        }
        const low = downsample(pcm, rate, 8000);
        R.stats.codec = 'adpcm'; R.stats.sent++;
        opt.onChunk({ c: 'a', s: +(low.length / 8000).toFixed(3), d: b64(R.adpcmEncode(low, ad)) });
      }).catch(() => {});
    }
    function flush() { if (!bufLen) return; const pcm = join(buf, bufLen); buf = []; bufLen = 0; emit(pcm); }
    function feed(x) {
      clock += x.length / rate;
      let mx = 0; for (let i = 0; i < x.length; i++) { const v = x[i] < 0 ? -x[i] : x[i]; if (v > mx) mx = v; }
      if (mx > (opt.gate && opt.gate() ? VAD * 3 : VAD)) voicedUntil = clock + HANG;
      const on = clock < voicedUntil;
      const copy = new Float32Array(x);
      if (on) {
        if (!talking) { talking = true; buf = pre; bufLen = preLen; pre = []; preLen = 0; }
        buf.push(copy); bufLen += copy.length;
        if (bufLen >= rate * CHUNK) flush();
      } else {
        if (talking) { talking = false; flush(); }
        pre.push(copy); preLen += copy.length;
        while (pre.length && preLen - pre[0].length >= rate * PREROLL) preLen -= pre.shift().length;
      }
    }
    try {
      src = ac.createMediaStreamSource(stream);
      node = ac.createScriptProcessor(2048, 1, 1);
      sink = ac.createGain(); sink.gain.value = 0;
      node.onaudioprocess = (e) => { if (!closed) feed(e.inputBuffer.getChannelData(0)); };
      src.connect(node); node.connect(sink); sink.connect(ac.destination);
    } catch (e) { console.warn('relay rekam', e && e.message); return null; }
    return {
      close() {
        closed = true;
        try { node.onaudioprocess = null; src.disconnect(); node.disconnect(); sink.disconnect(); } catch (e) { /* abaikan */ }
        try { if (enc && enc.state !== 'closed') enc.close(); } catch (e) { /* abaikan */ }
      }
    };
  };

  /* ---------- pemutar per orang, dengan penyangga anti putus-putus ---------- */
  R.player = function (ac) {
    const gain = ac.createGain(); gain.connect(ac.destination);
    let next = 0, closed = false, dec = null, frames = [], frameLen = 0, frameRate = 48000, chain = Promise.resolve(), ts = 0;
    function play(pcm, rate) {
      if (closed || !pcm.length) return;
      const now = ac.currentTime;
      if (next < now + 0.02) next = now + AHEAD; // baru mulai atau kehabisan: isi penyangga dulu
      else if (next > now + MAXLAG) return;        // terlalu tertinggal: buang supaya tidak makin telat
      const b = ac.createBuffer(1, pcm.length, rate); b.getChannelData(0).set(pcm);
      const s = ac.createBufferSource(); s.buffer = b; s.connect(gain); s.start(next);
      next += b.duration; R.stats.played++;
      let mx = 0; for (let i = 0; i < pcm.length; i += 7) { const v = pcm[i] < 0 ? -pcm[i] : pcm[i]; if (v > mx) mx = v; }
      if (mx > R.stats.peak) R.stats.peak = mx;
    }
    function decoder() {
      if (dec && dec.state === 'configured') return dec;
      dec = new AudioDecoder({
        output: (a) => {
          try {
            const o = { planeIndex: 0, format: 'f32-planar' }, f = new Float32Array(a.numberOfFrames);
            a.copyTo(f, o); frameRate = a.sampleRate; frames.push(f); frameLen += f.length;
          } catch (e) { console.warn('relay dekode', e && e.message); } finally { a.close(); }
        },
        error: (e) => console.warn('relay dekode', e && e.message)
      });
      dec.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 1 });
      return dec;
    }
    return {
      push(list) {
        if (closed || !Array.isArray(list)) return;
        R.stats.got++;
        chain = chain.then(async () => {
          for (const m of list) {
            if (closed || !m || typeof m !== 'object') continue;
            if (m.c === 'a' && typeof m.d === 'string' && m.d.length < 8000) play(R.adpcmDecode(unb64(m.d)), 8000);
            else if (m.c === 'o' && decOk && Array.isArray(m.p)) {
              const d = decoder(); frames = []; frameLen = 0;
              for (const p of m.p.slice(0, 40)) if (typeof p === 'string') { d.decode(new EncodedAudioChunk({ type: 'key', timestamp: ts, data: unb64(p) })); ts += 20000; }
              await d.flush();
              if (frameLen) play(join(frames, frameLen), frameRate);
            }
          }
        }).catch((e) => console.warn('relay putar', e && e.message));
      },
      /* berapa milidetik lagi suara orang ini masih terdengar */
      busyMs() { return closed ? 0 : Math.max(0, (next - ac.currentTime) * 1000); },
      setVolume(v) { gain.gain.value = Math.max(0, Math.min(1, v)); },
      close() {
        closed = true;
        try { gain.disconnect(); } catch (e) { /* abaikan */ }
        try { if (dec && dec.state !== 'closed') dec.close(); } catch (e) { /* abaikan */ }
      }
    };
  };
  R.probe();
})();
