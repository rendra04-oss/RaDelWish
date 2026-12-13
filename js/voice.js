/* RaDelWish MANIA Voice Room — LiveKit SFU client. */
(() => {
  const DEFAULT_CHANNELS = [
    { id: 'lobi-utama', name: 'Lobi Utama' },
    { id: 'danau-mabar-1', name: 'Spot Mabar 1' },
    { id: 'danau-mabar-2', name: 'Spot Mabar 2' },
    { id: 'lomba-10-menit', name: 'Arena Lomba' }
  ];
  let sdkPromise, room = null, currentChannel = '', nickname = 'Pemancing';
  let muted = false, deafened = false, audioUnlocked = false, refreshTimer = null;
  const $ = id => document.getElementById(id);
  const api = path => {
    const base = String(window.PA_VOICE_API_BASE || '').trim().replace(/\/$/, '');
    const native = !!(window.Capacitor && ((typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) || (typeof window.Capacitor.getPlatform === 'function' && window.Capacitor.getPlatform() !== 'web')));
    const origin = !native && /^https?:$/.test(location.protocol) ? location.origin : '';
    const host = base || origin;
    if (!host) throw new Error('Alamat server Voice belum diatur untuk APK. Isi PA_VOICE_API_BASE dengan URL website Netlify.');
    return `${host}/.netlify/functions/${path}`;
  };
  const botAudio = document.createElement('audio');
  botAudio.id = 'dc-bot-music-player'; botAudio.crossOrigin = 'anonymous'; botAudio.playsInline = true; botAudio.volume = .4;
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(botAudio));

  function loadSdk() {
    if (!sdkPromise) sdkPromise = import('https://esm.sh/livekit-client@2.15.6').catch(() => { throw new Error('Library Voice gagal dimuat. Periksa koneksi internet.'); });
    return sdkPromise;
  }
  function status(message, color = '#a9c7d8') { const el = $('dc-conn-status'); if (el) { el.textContent = message; el.style.color = color; } }
  function safeText(value) { return String(value || '').replace(/[<>]/g, '').slice(0, 24); }
  function unlockAudio() {
    audioUnlocked = true;
    document.querySelectorAll('audio[data-rw-remote]').forEach(a => a.play().catch(() => {}));
    if (botAudio.src && !deafened) botAudio.play().catch(() => {});
    const b = $('dc-btn-unlock-audio'); if (b) b.hidden = true;
  }

  function init() {
    const bar = $('tr'); if (!bar || $('btn-voice-px')) return;
    const button = document.createElement('button'); button.id = 'btn-voice-px'; button.className = 'btn sq'; button.type = 'button'; button.title = 'Voice Room'; button.textContent = '🎧'; bar.insertBefore(button, $('btn-sound') || null);
    const overlay = document.createElement('div'); overlay.id = 'voice-px-backdrop';
    overlay.innerHTML = `<section class="rw-voice-panel" role="dialog" aria-modal="true" aria-label="Voice Room">
      <header class="rw-voice-head"><div><small>RADELWISH MANIA</small><h2>🎧 VOICE ROOM</h2></div><button id="dc-close-modal" class="btn sq" aria-label="Tutup">✕</button></header>
      <div class="rw-voice-content"><div class="rw-voice-status" id="dc-conn-status">Pilih room untuk mulai ngobrol</div>
      <div class="rw-voice-room-title">ROOM TERSEDIA <button id="dc-add-channel" class="btn sm">＋ Buat Room</button></div><div id="dc-channel-list" class="rw-voice-list">Memuat room…</div>
      <div id="dc-user-dock" class="rw-voice-dock" hidden><div><small>TERHUBUNG KE</small><b id="dc-active-room-name">-</b><div id="dc-participant-count" class="rw-voice-count">0 anggota</div></div><div class="rw-voice-controls"><button id="dc-btn-mute" class="btn sq" title="Mute mikrofon">🎙️</button><button id="dc-btn-deafen" class="btn sq" title="Matikan suara masuk">🎧</button><button id="dc-btn-leave" class="btn sq bad" title="Keluar">📞</button></div></div>
      <button id="dc-btn-unlock-audio" class="btn rw-voice-unlock" hidden>🔊 Aktifkan Suara</button>
      <p class="rw-voice-note">Gunakan headset untuk mengurangi gema. Kualitas dan kapasitas mengikuti server Voice.</p></div></section>`;
    document.body.appendChild(overlay);
    button.onclick = () => { unlockAudio(); overlay.classList.add('open'); refreshRooms(); };
    $('dc-close-modal').onclick = () => overlay.classList.remove('open');
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.classList.remove('open'); unlockAudio(); });
    $('dc-add-channel').onclick = async () => { const name = prompt('Nama Voice Room:'); if (!name?.trim()) return; await join(name.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 48), name.trim()); };
    $('dc-btn-mute').onclick = toggleMute; $('dc-btn-deafen').onclick = toggleDeafen; $('dc-btn-leave').onclick = leave;
    $('dc-btn-unlock-audio').onclick = unlockAudio;
    document.addEventListener('visibilitychange', () => { if (!document.hidden && room) renderParticipants(); });
    window.addEventListener('beforeunload', () => { if (room) room.disconnect(); });
    refreshTimer = setInterval(() => { if (overlay.classList.contains('open')) refreshRooms(); }, 10000);
    refreshRooms();
  }

  async function refreshRooms() {
    const list = $('dc-channel-list'); if (!list) return;
    const map = new Map(DEFAULT_CHANNELS.map(r => [r.id, { ...r, participants: 0 }]));
    try {
      const response = await fetch(api('voice-rooms'), { cache: 'no-store', headers: { accept: 'application/json' } });
      let data = {};
      try { data = await response.json(); } catch { throw new Error(`Server Voice mengirim respons tidak valid (HTTP ${response.status}).`); }
      if (!response.ok) throw new Error(data.error || `Server Voice gagal (HTTP ${response.status}).`);
      (data.rooms || []).forEach(r => map.set(r.id, { ...r, participants: r.participants || 0 }));
      status('Daftar room berhasil dimuat.', '#74e3a3');
    } catch (error) {
      status(error && error.message || 'Tidak dapat menghubungi server Voice.', '#ff8585');
    }
    if (currentChannel && !map.has(currentChannel)) map.set(currentChannel, { id: currentChannel, name: currentChannel, participants: 1 });
    list.replaceChildren();
    for (const r of map.values()) {
      const card = document.createElement('button'); card.type = 'button'; card.className = 'rw-voice-room' + (r.id === currentChannel ? ' active' : '');
      const name = document.createElement('b'); name.textContent = '🔊 ' + r.name;
      const count = document.createElement('span'); count.textContent = `${r.participants || 0} anggota`;
      card.append(name, count); card.onclick = () => join(r.id, r.name); list.appendChild(card);
    }
    if (map.size === 0) {
      const note = document.createElement('div'); note.className = 'rw-voice-empty'; note.textContent = 'Belum ada room yang tersedia.'; list.appendChild(note);
    }
  }

  async function join(id, label) {
    if (currentChannel === id && room) return;
    if (room) await leave();
    unlockAudio(); status('Meminta izin mikrofon…', '#f5c96b');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Mikrofon hanya tersedia melalui HTTPS atau aplikasi yang mengizinkan audio.');
      const stored = localStorage.getItem('pa_nick') || localStorage.getItem('nickname') || 'Pemancing';
      nickname = safeText(stored) || 'Pemancing';
      const response = await fetch(api('voice-token'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room: id, nickname }) });
      let payload = {};
      try { payload = await response.json(); } catch { throw new Error(`Server Voice mengirim respons tidak valid (HTTP ${response.status}).`); }
      if (!response.ok) throw new Error(payload.error || `Server Voice menolak koneksi (HTTP ${response.status}).`);
      if (!payload.url || !payload.token) throw new Error('Server Voice tidak mengirim alamat dan token media.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      stream.getTracks().forEach(t => t.stop());
      const { Room, RoomEvent, createLocalAudioTrack } = await loadSdk();
      const liveRoom = new Room({ adaptiveStream: true, dynacast: true, audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, publishDefaults: { audioBitrate: 32000 } });
      liveRoom.on(RoomEvent.TrackSubscribed, (track, publication, participant) => attachTrack(track, participant));
      liveRoom.on(RoomEvent.TrackUnsubscribed, track => detachTrack(track));
      liveRoom.on(RoomEvent.ParticipantConnected, renderParticipants);
      liveRoom.on(RoomEvent.ParticipantDisconnected, renderParticipants);
      liveRoom.on(RoomEvent.Disconnected, () => { if (room === liveRoom) resetUi(); });
      status('Menghubungkan ke server media…', '#f5c96b');
      await liveRoom.connect(payload.url, payload.token, { autoSubscribe: true });
      const mic = await createLocalAudioTrack({ echoCancellation: true, noiseSuppression: true, autoGainControl: true });
      await liveRoom.localParticipant.publishTrack(mic);
      room = liveRoom; currentChannel = id; muted = false; deafened = false;
      $('dc-user-dock').hidden = false; $('dc-active-room-name').textContent = label;
      $('dc-btn-mute').textContent = '🎙️'; $('dc-btn-deafen').textContent = '🎧'; $('dc-btn-unlock-audio').hidden = false;
      const dot = $('voice-dot'); if (dot) dot.style.display = 'inline-block';
      status('Terhubung! Suara anggota room akan masuk otomatis.', '#74e3a3'); renderParticipants(); refreshRooms();
    } catch (error) {
      status(error.message || 'Gagal masuk Voice Room.', '#ff8585');
      document.querySelectorAll('audio[data-rw-remote]').forEach(a => a.remove());
    }
  }

  function attachTrack(track, participant) {
    if (track.kind !== 'audio') return;
    const element = track.attach(); element.dataset.rwRemote = participant.identity; element.autoplay = true; element.playsInline = true; element.muted = deafened; element.volume = 1;
    document.body.appendChild(element);
    if (audioUnlocked && !deafened) element.play().catch(() => { $('dc-btn-unlock-audio').hidden = false; });
    renderParticipants();
  }
  function detachTrack(track) { track.detach().forEach(el => el.remove()); renderParticipants(); }
  function renderParticipants() {
    if (!room) return;
    const count = room.numParticipants + 1; const el = $('dc-participant-count'); if (el) el.textContent = `${count} anggota terhubung`;
    refreshRooms();
  }
  async function toggleMute() {
    if (!room) return;
    muted = !muted; await room.localParticipant.setMicrophoneEnabled(!muted);
    $('dc-btn-mute').textContent = muted ? '🔇' : '🎙️'; $('dc-btn-mute').classList.toggle('on', muted);
  }
  function toggleDeafen() {
    deafened = !deafened;
    document.querySelectorAll('audio[data-rw-remote]').forEach(a => { a.muted = deafened; });
    $('dc-btn-deafen').textContent = deafened ? '🔕' : '🎧'; $('dc-btn-deafen').classList.toggle('on', deafened);
  }
  async function leave() {
    const old = room; room = null; if (old) await old.disconnect();
    document.querySelectorAll('audio[data-rw-remote]').forEach(a => a.remove()); resetUi(); refreshRooms();
  }
  function resetUi() {
    currentChannel = ''; $('dc-user-dock').hidden = true; $('dc-btn-unlock-audio').hidden = true;
    const dot = $('voice-dot'); if (dot) dot.style.display = 'none'; status('Pilih room untuk mulai ngobrol');
  }
  document.addEventListener('DOMContentLoaded', init);
})();
