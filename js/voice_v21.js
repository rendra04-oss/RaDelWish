/* RaDelWish MANIA v2.1 - Modern Voice Room & Google Cloud HUD */
(function () {
  if (window.__RW_VOICE_V21_LOADED) return;
  window.__RW_VOICE_V21_LOADED = true;

  const API_BASE = (window.PA_VOICE_API_BASE || 'https://radelwish.netlify.app').replace(/\/$/, '');
  const state = {
    open: false,
    rooms: [],
    loadingRooms: false,
    currentRoom: null,
    lkRoom: null,
    micEnabled: true,
    connecting: false,
    participants: [],
    error: ''
  };

  function getPlayerName() {
    try {
      const user = window.firebase?.auth?.()?.currentUser;
      if (user && user.displayName) return user.displayName;
      const saved = JSON.parse(localStorage.getItem('rw_save') || localStorage.getItem('pa_save') || '{}');
      return saved.name || saved.playerName || ('Pemancing-' + Math.floor(100 + Math.random() * 900));
    } catch {
      return 'Pemancing-' + Math.floor(100 + Math.random() * 900);
    }
  }

  function injectStyles() {
    if (document.getElementById('rw-v21-voice-style')) return;
    const style = document.createElement('style');
    style.id = 'rw-v21-voice-style';
    style.textContent = `
      #rw-v21-hud {
        position: fixed;
        top: max(12px, env(safe-area-inset-top));
        right: max(12px, env(safe-area-inset-right));
        z-index: 99999;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        display: flex;
        align-items: center;
        gap: 8px;
        user-select: none;
      }
      .rw-v21-pill {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 8px 14px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(15, 23, 42, 0.82);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        color: #f8fafc;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
        transition: transform 0.15s ease, background 0.2s ease, border-color 0.2s ease;
      }
      .rw-v21-pill:active { transform: scale(0.95); }
      .rw-v21-pill.live {
        background: linear-gradient(135deg, rgba(16, 185, 129, 0.9), rgba(5, 150, 105, 0.92));
        border-color: rgba(167, 243, 208, 0.6);
      }
      .rw-v21-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #94a3b8;
      }
      .rw-v21-pill.live .rw-v21-dot {
        background: #ffffff;
        box-shadow: 0 0 8px #fff;
        animation: rwPulse 1.4s infinite;
      }
      @keyframes rwPulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(1.35); }
      }
      .rw-v21-mic-quick {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(15, 23, 42, 0.85);
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 15px;
        box-shadow: 0 6px 18px rgba(0,0,0,0.3);
      }
      .rw-v21-mic-quick.muted {
        background: rgba(239, 68, 68, 0.9);
        border-color: rgba(254, 202, 202, 0.6);
      }
      #rw-v21-panel {
        position: fixed;
        top: calc(max(12px, env(safe-area-inset-top)) + 46px);
        right: max(12px, env(safe-area-inset-right));
        width: min(340px, calc(100vw - 24px));
        max-height: calc(100vh - 76px);
        overflow-y: auto;
        z-index: 99999;
        border-radius: 18px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(15, 23, 42, 0.92);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        color: #f1f5f9;
        padding: 14px;
        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.55);
        display: none;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      #rw-v21-panel.open { display: block; animation: rwFadeIn 0.18s ease; }
      @keyframes rwFadeIn {
        from { opacity: 0; transform: translateY(-6px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .rw-v21-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        margin-bottom: 12px;
      }
      .rw-v21-title {
        font-size: 15px;
        font-weight: 800;
        letter-spacing: 0.2px;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .rw-v21-badge {
        font-size: 10px;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(56, 189, 248, 0.2);
        color: #7dd3fc;
        border: 1px solid rgba(56, 189, 248, 0.35);
      }
      .rw-v21-close {
        background: rgba(255,255,255,0.08);
        border: none;
        color: #cbd5e1;
        width: 28px;
        height: 28px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
      }
      .rw-v21-row {
        display: flex;
        gap: 8px;
        margin-bottom: 10px;
      }
      .rw-v21-input {
        flex: 1;
        background: rgba(30, 41, 59, 0.9);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 10px;
        padding: 9px 11px;
        color: #fff;
        font-size: 13px;
        outline: none;
      }
      .rw-v21-input:focus { border-color: #38bdf8; }
      .rw-v21-btn {
        background: linear-gradient(135deg, #0284c7, #2563eb);
        border: none;
        color: #fff;
        font-weight: 700;
        font-size: 12.5px;
        padding: 9px 13px;
        border-radius: 10px;
        cursor: pointer;
        white-space: nowrap;
      }
      .rw-v21-btn.secondary {
        background: rgba(255,255,255,0.1);
        color: #e2e8f0;
      }
      .rw-v21-btn.danger {
        background: linear-gradient(135deg, #dc2626, #b91c1c);
      }
      .rw-v21-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      .rw-v21-list {
        display: flex;
        flex-direction: column;
        gap: 7px;
        margin-top: 8px;
      }
      .rw-v21-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 9px 11px;
        border-radius: 12px;
        background: rgba(30, 41, 59, 0.75);
        border: 1px solid rgba(255, 255, 255, 0.08);
      }
      .rw-v21-card-info {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .rw-v21-card-name {
        font-size: 13px;
        font-weight: 700;
        color: #f8fafc;
      }
      .rw-v21-card-sub {
        font-size: 11px;
        color: #94a3b8;
      }
      .rw-v21-speaker {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 10px;
        border-radius: 10px;
        background: rgba(30, 41, 59, 0.65);
        border: 1px solid transparent;
        font-size: 13px;
      }
      .rw-v21-speaker.speaking {
        border-color: #34d399;
        background: rgba(16, 185, 129, 0.16);
      }
      .rw-v21-err {
        background: rgba(239, 68, 68, 0.18);
        border: 1px solid rgba(248, 113, 113, 0.4);
        color: #fecaca;
        font-size: 12px;
        padding: 8px 10px;
        border-radius: 10px;
        margin-bottom: 10px;
      }
      .rw-v21-empty {
        text-align: center;
        color: #94a3b8;
        font-size: 12.5px;
        padding: 16px 8px;
      }
    `;
    document.head.appendChild(style);
  }

  function buildDOM() {
    if (document.getElementById('rw-v21-hud')) return;
    const hud = document.createElement('div');
    hud.id = 'rw-v21-hud';
    hud.innerHTML = `
      <button id="rw-v21-mic-btn" class="rw-v21-mic-quick" style="display:none" title="Mute / Unmute Mic">🎙️</button>
      <button id="rw-v21-toggle" class="rw-v21-pill">
        <span class="rw-v21-dot"></span>
        <span id="rw-v21-pill-label">Voice</span>
      </button>
    `;

    const panel = document.createElement('div');
    panel.id = 'rw-v21-panel';

    document.body.appendChild(hud);
    document.body.appendChild(panel);

    document.getElementById('rw-v21-toggle').addEventListener('click', () => {
      state.open = !state.open;
      panel.classList.toggle('open', state.open);
      if (state.open && !state.currentRoom) fetchRooms();
      renderPanel();
    });

    document.getElementById('rw-v21-mic-btn').addEventListener('click', toggleMic);
  }

  async function fetchRooms() {
    state.loadingRooms = true;
    state.error = '';
    renderPanel();
    try {
      const res = await fetch(`${API_BASE}/.netlify/functions/voice-rooms`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar room');
      state.rooms = Array.isArray(data.rooms) ? data.rooms : [];
    } catch (err) {
      state.error = err.message || 'Gagal terhubung ke server Voice.';
    } finally {
      state.loadingRooms = false;
      renderPanel();
    }
  }

  async function joinRoom(roomName) {
    const cleanRoom = String(roomName || '').trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48);
    if (!cleanRoom) {
      state.error = 'Masukkan nama room terlebih dahulu.';
      renderPanel();
      return;
    }
    if (!window.LivekitClient) {
      state.error = 'SDK LiveKit belum siap. Coba muat ulang halaman.';
      renderPanel();
      return;
    }

    state.connecting = true;
    state.error = '';
    renderPanel();

    try {
      if (state.lkRoom) await leaveRoom(true);
      const playerName = getPlayerName();
      const res = await fetch(`${API_BASE}/.netlify/functions/voice-token`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ room: cleanRoom, name: playerName })
      });
      const data = await res.json();
      if (!res.ok || !data.token || !data.url) {
        throw new Error(data.error || 'Gagal mendapatkan token Voice.');
      }

      const room = new window.LivekitClient.Room({
        adaptiveStream: true,
        dynacast: true
      });

      const syncParticipants = () => {
        const list = [];
        if (room.localParticipant) {
          list.push({
            id: room.localParticipant.identity,
            name: (room.localParticipant.name || playerName) + ' (Kamu)',
            speaking: room.localParticipant.isSpeaking,
            muted: !state.micEnabled
          });
        }
        room.remoteParticipants.forEach((p) => {
          list.push({
            id: p.identity,
            name: p.name || p.identity,
            speaking: p.isSpeaking,
            muted: false
          });
        });
        state.participants = list;
        renderPanel();
      };

      room.on('participantConnected', syncParticipants);
      room.on('participantDisconnected', syncParticipants);
      room.on('activeSpeakersChanged', syncParticipants);
      room.on('trackSubscribed', (track) => {
        if (track.kind === 'audio') {
          const el = track.attach();
          el.style.display = 'none';
          document.body.appendChild(el);
        }
      });
      room.on('disconnected', () => {
        state.lkRoom = null;
        state.currentRoom = null;
        state.participants = [];
        updateHUD();
        renderPanel();
      });

      await room.connect(data.url, data.token);
      await room.localParticipant.setMicrophoneEnabled(true);

      state.lkRoom = room;
      state.currentRoom = cleanRoom;
      state.micEnabled = true;
      syncParticipants();
      updateHUD();
    } catch (err) {
      state.error = err.message || 'Gagal masuk ke Voice Room.';
    } finally {
      state.connecting = false;
      renderPanel();
    }
  }

  async function leaveRoom(silent) {
    if (state.lkRoom) {
      try { await state.lkRoom.disconnect(); } catch {}
    }
    state.lkRoom = null;
    state.currentRoom = null;
    state.participants = [];
    if (!silent) {
      updateHUD();
      renderPanel();
      fetchRooms();
    }
  }

  async function toggleMic() {
    if (!state.lkRoom) return;
    state.micEnabled = !state.micEnabled;
    try {
      await state.lkRoom.localParticipant.setMicrophoneEnabled(state.micEnabled);
    } catch {}
    updateHUD();
    renderPanel();
  }

  function updateHUD() {
    const pill = document.getElementById('rw-v21-toggle');
    const label = document.getElementById('rw-v21-pill-label');
    const micBtn = document.getElementById('rw-v21-mic-btn');
    if (!pill || !label || !micBtn) return;

    if (state.currentRoom) {
      pill.classList.add('live');
      label.textContent = `${state.currentRoom} (${state.participants.length || 1})`;
      micBtn.style.display = 'flex';
      micBtn.textContent = state.micEnabled ? '🎙️' : '🔇';
      micBtn.classList.toggle('muted', !state.micEnabled);
    } else {
      pill.classList.remove('live');
      label.textContent = 'Voice';
      micBtn.style.display = 'none';
    }
  }

  function renderPanel() {
    const panel = document.getElementById('rw-v21-panel');
    if (!panel) return;

    const errHtml = state.error ? `<div class="rw-v21-err">${state.error}</div>` : '';

    if (state.currentRoom) {
      const membersHtml = state.participants.map(p => `
        <div class="rw-v21-speaker ${p.speaking ? 'speaking' : ''}">
          <span>${p.speaking ? '🔊' : '🎧'} ${p.name}</span>
          <span style="font-size:11px;color:${p.speaking ? '#34d399' : '#94a3b8'}">${p.speaking ? 'Bicara...' : 'Aktif'}</span>
        </div>
      `).join('');

      panel.innerHTML = `
        <div class="rw-v21-header">
          <div class="rw-v21-title">🎙️ ${state.currentRoom} <span class="rw-v21-badge">V2.1 LIVE</span></div>
          <button class="rw-v21-close" id="rw-v21-close-btn">✕</button>
        </div>
        ${errHtml}
        <div class="rw-v21-list" style="margin-bottom:12px;">${membersHtml || '<div class="rw-v21-empty">Menunggu pemain lain...</div>'}</div>
        <div class="rw-v21-row" style="margin-bottom:0;">
          <button class="rw-v21-btn secondary" id="rw-v21-panel-mic" style="flex:1;">${state.micEnabled ? '🎙️ Matikan Mic' : '🔇 Nyalakan Mic'}</button>
          <button class="rw-v21-btn danger" id="rw-v21-leave-btn">Keluar</button>
        </div>
      `;
      document.getElementById('rw-v21-close-btn').onclick = () => { state.open = false; panel.classList.remove('open'); };
      document.getElementById('rw-v21-panel-mic').onclick = toggleMic;
      document.getElementById('rw-v21-leave-btn').onclick = () => leaveRoom(false);
      return;
    }

    const roomsHtml = state.loadingRooms
      ? '<div class="rw-v21-empty">Memuat daftar room aktif...</div>'
      : state.rooms.length
        ? state.rooms.map(r => `
            <div class="rw-v21-card">
              <div class="rw-v21-card-info">
                <span class="rw-v21-card-name">${r.id || r.name}</span>
                <span class="rw-v21-card-sub">👥 ${r.participants ?? r.numParticipants ?? 0} pemain online</span>
              </div>
              <button class="rw-v21-btn" data-join-room="${r.id || r.name}" ${state.connecting ? 'disabled' : ''}>Gabung</button>
            </div>
          `).join('')
        : '<div class="rw-v21-empty">Belum ada Voice Room aktif.<br>Buat room baru di atas untuk mulai ngobrol!</div>';

    panel.innerHTML = `
      <div class="rw-v21-header">
        <div class="rw-v21-title">🎙️ Voice Room <span class="rw-v21-badge">V2.1</span></div>
        <button class="rw-v21-close" id="rw-v21-close-btn">✕</button>
      </div>
      ${errHtml}
      <div class="rw-v21-row">
        <input id="rw-v21-room-input" class="rw-v21-input" type="text" maxlength="32" placeholder="Nama room (mis. kolam-1)" />
        <button id="rw-v21-create-btn" class="rw-v21-btn" ${state.connecting ? 'disabled' : ''}>${state.connecting ? '...' : 'Buat'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;">
        <span style="font-size:11.5px;font-weight:700;color:#94a3b8;">ROOM AKTIF</span>
        <button id="rw-v21-refresh-btn" class="rw-v21-btn secondary" style="padding:4px 9px;font-size:11px;">↻ Segarkan</button>
      </div>
      <div class="rw-v21-list">${roomsHtml}</div>
    `;

    document.getElementById('rw-v21-close-btn').onclick = () => { state.open = false; panel.classList.remove('open'); };
    document.getElementById('rw-v21-refresh-btn').onclick = fetchRooms;
    document.getElementById('rw-v21-create-btn').onclick = () => {
      const val = document.getElementById('rw-v21-room-input').value;
      joinRoom(val || 'kolam-utama');
    };
    panel.querySelectorAll('[data-join-room]').forEach(btn => {
      btn.onclick = () => joinRoom(btn.getAttribute('data-join-room'));
    });
  }

  function init() {
    injectStyles();
    buildDOM();
    renderPanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
