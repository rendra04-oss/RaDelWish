(function() {
  const script = document.createElement("script");
  script.src = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
  script.onload = initPixelVoice;
  document.head.appendChild(script);

  let peer = null;
  let localStream = null;
  let currentChannel = null;
  let myPeerId = null;
  let myNickname = "Pemancing";
  let isMuted = false;
  let isDeafened = false;
  let heartbeatTimer = null;
  let syncTimer = null;
  let currentTrackUrl = "";
  let sharedAudioCtx = null;
  const activeCalls = {};

  const botAudio = document.createElement("audio");
  botAudio.id = "dc-bot-music-player";
  botAudio.crossOrigin = "anonymous";
  botAudio.setAttribute("playsinline", "");
  botAudio.volume = 0.45;
  document.body.appendChild(botAudio);

  const PRESET_SONGS = [
    { title: "Lofi Chill Mancing", url: "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3" },
    { title: "Suasana Hujan Santai", url: "https://cdn.pixabay.com/download/audio/2022/03/10/audio_c8c8a73467.mp3" },
    { title: "Akustik Sore Hari", url: "https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3" }
  ];

  const DEFAULT_CHANNELS = [
    { id: "lobi-utama", name: "Lobi Utama" },
    { id: "danau-mabar-1", name: "Spot Mabar 1" },
    { id: "danau-mabar-2", name: "Spot Mabar 2" },
    { id: "lomba-10-menit", name: "Arena Lomba" }
  ];

  // Server STUN/TURN agar suara tembus antar jaringan 4G/5G & Wi-Fi berbeda
  const PEER_CONFIG = {
    debug: 1,
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
        { urls: "stun:stun3.l.google.com:19302" },
        { urls: "stun:global.stun.twilio.com:3478" }
      ]
    }
  };

  function unlockAudioEngine() {
    try {
      if (!sharedAudioCtx) {
        sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (sharedAudioCtx.state === "suspended") {
        sharedAudioCtx.resume();
      }
    } catch (e) {}

    // Paksa semua elemen audio yang ada untuk mulai berputar setelah sentuhan layar
    document.querySelectorAll("audio[id^='dc-audio-']").forEach(a => {
      if (a.paused && !isDeafened) a.play().catch(() => {});
    });
  }

  function getDbBase() {
    const dbUrl = window.PA_NET && window.PA_NET.databaseURL;
    return dbUrl ? dbUrl.replace(/\/$/, "") + "/discord_voice" : null;
  }

  function initPixelVoice() {
    const topRightBar = document.getElementById("tr");
    const voiceBtn = document.createElement("button");
    voiceBtn.id = "btn-voice-px";
    voiceBtn.className = "btn sq";
    voiceBtn.type = "button";
    voiceBtn.setAttribute("aria-label", "Voice Room");
    voiceBtn.innerHTML = `<span style="font-size:14px;line-height:1;pointer-events:none;">🎧</span><i class="dot" id="voice-dot" style="display:none;background:#22c55e;"></i>`;

    if (topRightBar) {
      const btnSound = document.getElementById("btn-sound");
      if (btnSound) {
        topRightBar.insertBefore(voiceBtn, btnSound);
      } else {
        topRightBar.appendChild(voiceBtn);
      }
    }

    const backdrop = document.createElement("div");
    backdrop.id = "voice-px-backdrop";
    backdrop.style.cssText = `
      position: fixed; inset: 0; z-index: 99999;
      background: rgba(5, 10, 20, 0.72);
      display: none; align-items: center; justify-content: center;
      padding: 12px;
    `;

    backdrop.innerHTML = `
      <div class="win px" style="position:relative; display:flex; flex-direction:column; width:100%; max-width:360px; max-height:85vh; margin:0; transform:none; inset:auto;">
        <header style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;">
          <h2 style="margin:0;font-size:14px;">VOICE & DJ BOT</h2>
          <div style="display:flex;gap:6px;">
            <button id="dc-add-channel" type="button" class="btn" style="padding:4px 8px;font-size:11px;">+ Room</button>
            <button id="dc-close-modal" type="button" class="btn sq" aria-label="Tutup">✕</button>
          </div>
        </header>
        <div class="body" style="overflow-y:auto; padding:10px; font-size:12px;">
          <div id="dc-conn-status" style="font-size:10px; color:#94a3b8; margin-bottom:6px;">Pilih channel untuk mulai ngobrol</div>
          <div id="dc-channel-list">Memuat saluran suara...</div>

          <!-- Panel Bot Musik DJ -->
          <div id="dc-music-box" style="display:none; margin-top:10px; padding:8px; border:2px solid rgba(255,255,255,0.2); background:rgba(0,0,0,0.35);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <b style="color:#fbbf24;">🤖 RaDelWish DJ</b>
              <span id="dc-music-status" style="font-size:10px;opacity:0.85;">IDLE</span>
            </div>
            <div id="dc-music-title" style="margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Belum ada lagu</div>
            <div style="display:flex;gap:6px;">
              <button id="dc-btn-play-preset" type="button" class="btn" style="flex:1;padding:6px;font-size:11px;">🎵 Playlist</button>
              <button id="dc-btn-play-url" type="button" class="btn" style="flex:1;padding:6px;font-size:11px;">🔗 MP3</button>
              <button id="dc-btn-stop-music" type="button" class="btn" style="padding:6px 10px;font-size:11px;background:#991b1b;">⏹️</button>
            </div>
          </div>

          <!-- Kontrol Mic & Keluar -->
          <div id="dc-user-dock" style="display:none; margin-top:10px; padding-top:8px; border-top:2px solid rgba(255,255,255,0.18); align-items:center; justify-content:space-between;">
            <div>
              <div style="color:#4ade80;font-weight:bold;font-size:11px;">TERHUBUNG:</div>
              <div id="dc-active-room-name" style="font-size:11px;">-</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button id="dc-btn-mute" type="button" class="btn sq" title="Mute">🎙️</button>
              <button id="dc-btn-deafen" type="button" class="btn sq" title="Deafen">🎧</button>
              <button id="dc-btn-leave" type="button" class="btn sq" title="Keluar" style="background:#991b1b;">📞</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    function openModal() {
      unlockAudioEngine();
      backdrop.style.display = "flex";
      refreshChannels();
    }

    function closeModal() {
      backdrop.style.display = "none";
    }

    voiceBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (backdrop.style.display === "flex") closeModal();
      else openModal();
    });

    backdrop.addEventListener("click", (e) => {
      unlockAudioEngine();
      if (e.target === backdrop) closeModal();
    });

    document.getElementById("dc-close-modal").onclick = closeModal;

    document.getElementById("dc-add-channel").onclick = async () => {
      unlockAudioEngine();
      const name = prompt("Nama Voice Room baru:");
      if (!name || !name.trim()) return;
      const slug = "custom-" + name.trim().toLowerCase().replace(/[^a-z0-9]/g, "-") + "-" + Math.floor(Math.random() * 99);
      await joinChannel(slug, name.trim());
    };

    document.getElementById("dc-btn-play-preset").onclick = () => {
      unlockAudioEngine();
      const choice = prompt(
        "Pilih nomor lagu:\n1. Lofi Chill Mancing\n2. Suasana Hujan Santai\n3. Akustik Sore Hari",
        "1"
      );
      const idx = parseInt(choice, 10) - 1;
      if (PRESET_SONGS[idx]) setChannelMusic(PRESET_SONGS[idx].title, PRESET_SONGS[idx].url);
    };

    document.getElementById("dc-btn-play-url").onclick = () => {
      unlockAudioEngine();
      const url = prompt("Tempel link file .mp3:");
      if (!url || !url.trim().startsWith("http")) return;
      const title = prompt("Judul lagu:", "Request " + myNickname) || "Musik DJ";
      setChannelMusic(title, url.trim());
    };

    document.getElementById("dc-btn-stop-music").onclick = () => setChannelMusic("", "");
    document.getElementById("dc-btn-mute").onclick = toggleMute;
    document.getElementById("dc-btn-deafen").onclick = toggleDeafen;
    document.getElementById("dc-btn-leave").onclick = leaveChannel;

    window.addEventListener("beforeunload", leaveChannel);
    syncTimer = setInterval(() => {
      if (backdrop.style.display === "flex" || currentChannel) {
        refreshChannels();
        if (currentChannel) syncPresence(currentChannel, document.getElementById("dc-active-room-name").textContent);
      }
    }, 3000);
  }

  function setStatus(text, color) {
    const el = document.getElementById("dc-conn-status");
    if (el) {
      el.textContent = text;
      el.style.color = color || "#94a3b8";
    }
  }

  async function setChannelMusic(title, url) {
    const base = getDbBase();
    if (!base || !currentChannel) return;
    await fetch(`${base}/channels/${currentChannel}/bot_music.json`, {
      method: "PUT",
      body: JSON.stringify({
        playing: Boolean(url),
        title: title,
        url: url,
        startedAt: Date.now(),
        requestedBy: myNickname
      })
    });
    refreshChannels();
  }

  function syncBotAudio(musicData) {
    const statusEl = document.getElementById("dc-music-status");
    const titleEl = document.getElementById("dc-music-title");

    if (!musicData || !musicData.playing || !musicData.url) {
      if (!botAudio.paused) {
        botAudio.pause();
        botAudio.src = "";
      }
      currentTrackUrl = "";
      if (statusEl) statusEl.textContent = "IDLE";
      if (titleEl) titleEl.textContent = "Belum ada lagu";
      return;
    }

    if (statusEl) statusEl.textContent = "LIVE";
    if (titleEl) titleEl.textContent = musicData.title + " (" + (musicData.requestedBy || "DJ") + ")";

    if (currentTrackUrl !== musicData.url) {
      currentTrackUrl = musicData.url;
      botAudio.src = musicData.url;
      botAudio.loop = true;
      botAudio.muted = isDeafened;
      botAudio.onloadedmetadata = () => {
        const elapsedSec = Math.max(0, (Date.now() - (musicData.startedAt || Date.now())) / 1000);
        if (botAudio.duration && elapsedSec < botAudio.duration) botAudio.currentTime = elapsedSec;
        botAudio.play().catch(() => {});
      };
    } else if (botAudio.paused && !isDeafened) {
      botAudio.play().catch(() => {});
    }
  }

  async function joinChannel(channelId, channelLabel) {
    unlockAudioEngine();
    if (currentChannel === channelId) return;
    if (currentChannel) await leaveChannel();

    setStatus("Meminta akses mikrofon...", "#fbbf24");

    try {
      const savedName = localStorage.getItem("pa_nick") || localStorage.getItem("nickname");
      if (savedName) {
        myNickname = savedName;
      } else {
        const inputName = prompt("Nama panggilanmu di Voice:", myNickname);
        if (inputName && inputName.trim()) {
          myNickname = inputName.trim();
          localStorage.setItem("pa_nick", myNickname);
        }
      }

      localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });

      // Pastikan track audio aktif
      localStream.getAudioTracks().forEach(t => (t.enabled = true));

      setStatus("Menghubungkan server suara...", "#fbbf24");
      const rand = Math.floor(Math.random() * 90000) + 10000;
      myPeerId = "rdw-" + channelId + "-" + rand;
      peer = new Peer(myPeerId, PEER_CONFIG);

      peer.on("open", async () => {
        currentChannel = channelId;
        isMuted = false;
        isDeafened = false;

        document.getElementById("dc-user-dock").style.display = "flex";
        document.getElementById("dc-music-box").style.display = "block";
        document.getElementById("dc-active-room-name").textContent = channelLabel;
        const dot = document.getElementById("voice-dot");
        if (dot) dot.style.display = "inline-block";

        setStatus("Terhubung! Cek indikator hijau saat bicara.", "#4ade80");
        setupSpeakingDetector(localStream, myPeerId);
        await syncPresence(channelId, channelLabel);
        heartbeatTimer = setInterval(() => syncPresence(channelId, channelLabel), 6000);
        refreshChannels();
      });

      peer.on("call", (call) => {
        call.answer(localStream);
        handleRemoteCall(call);
      });

      peer.on("error", (err) => {
        setStatus("Koneksi suara terganggu: " + err.type, "#f87171");
      });
    } catch (e) {
      setStatus("Gagal akses mikrofon: " + (e.message || "Izin ditolak"), "#f87171");
      alert("Mikrofon gagal aktif! Pastikan izin Mikrofon diizinkan di Pengaturan HP > Aplikasi > RaDelWish MANIA.");
    }
  }

  async function syncPresence(channelId, channelLabel) {
    const base = getDbBase();
    if (!base || !myPeerId || !peer || peer.disconnected) return;

    await fetch(`${base}/channels/${channelId}/meta.json`, {
      method: "PUT",
      body: JSON.stringify({ name: channelLabel })
    });

    await fetch(`${base}/channels/${channelId}/members/${myPeerId}.json`, {
      method: "PUT",
      body: JSON.stringify({ nick: myNickname, muted: isMuted, lastSeen: Date.now() })
    });

    const res = await fetch(`${base}/channels/${channelId}/members.json`);
    const members = await res.json();
    if (members) {
      const now = Date.now();
      for (const [peerId, info] of Object.entries(members)) {
        if (now - info.lastSeen > 20000) {
          fetch(`${base}/channels/${channelId}/members/${peerId}.json`, { method: "DELETE" });
          continue;
        }
        // Panggil teman yang belum tersambung suaranya
        if (peerId !== myPeerId && !activeCalls[peerId] && peer && localStream) {
          const call = peer.call(peerId, localStream);
          if (call) handleRemoteCall(call);
        }
      }
    }
  }

  function handleRemoteCall(call) {
    if (activeCalls[call.peer]) return;
    activeCalls[call.peer] = call;

    call.on("stream", (remoteStream) => {
      let audio = document.getElementById("dc-audio-" + call.peer);
      if (!audio) {
        audio = document.createElement("audio");
        audio.id = "dc-audio-" + call.peer;
        audio.autoplay = true;
        audio.setAttribute("playsinline", "");
        audio.volume = 1.0;
        document.body.appendChild(audio);
      }
      audio.srcObject = remoteStream;
      audio.muted = isDeafened;

      // Wajib panggil play() secara eksplisit agar Android WebView tidak membisukan stream
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          setStatus("Ketuk layar sekali untuk memutar suara teman!", "#fbbf24");
        });
      }

      // Jalur cadangan via Web Audio API agar suara pasti keluar lewat speaker media/panggilan
      try {
        unlockAudioEngine();
        if (sharedAudioCtx) {
          const srcNode = sharedAudioCtx.createMediaStreamSource(remoteStream);
          srcNode.connect(sharedAudioCtx.destination);
        }
      } catch (e) {}

      setupSpeakingDetector(remoteStream, call.peer);
    });

    call.on("close", () => {
      delete activeCalls[call.peer];
      const el = document.getElementById("dc-audio-" + call.peer);
      if (el) el.remove();
    });

    call.on("error", () => {
      delete activeCalls[call.peer];
    });
  }

  async function refreshChannels() {
    const base = getDbBase();
    const listEl = document.getElementById("dc-channel-list");
    if (!base || !listEl) return;

    let remoteChannels = {};
    try {
      const res = await fetch(`${base}/channels.json`);
      remoteChannels = (await res.json()) || {};
    } catch (e) {}

    if (currentChannel && remoteChannels[currentChannel]) {
      syncBotAudio(remoteChannels[currentChannel].bot_music);
    }

    const allChannels = {};
    DEFAULT_CHANNELS.forEach(c => { allChannels[c.id] = { name: c.name, members: {}, bot: null }; });

    Object.entries(remoteChannels).forEach(([id, data]) => {
      if (!allChannels[id]) allChannels[id] = { name: (data.meta && data.meta.name) || id, members: {}, bot: null };
      if (data.bot_music && data.bot_music.playing) allChannels[id].bot = data.bot_music;
      if (data.members) {
        const now = Date.now();
        Object.entries(data.members).forEach(([pid, m]) => {
          if (now - m.lastSeen <= 20000) allChannels[id].members[pid] = m;
        });
      }
    });

    listEl.innerHTML = "";
    Object.entries(allChannels).forEach(([id, ch]) => {
      const isCurrent = currentChannel === id;
      const box = document.createElement("div");
      box.style.cssText = `margin-bottom:6px; padding:8px; border:2px solid ${isCurrent ? "#4ade80" : "rgba(255,255,255,0.2)"}; background:rgba(0,0,0,0.28); cursor:pointer;`;
      box.onclick = () => joinChannel(id, ch.name);

      const title = document.createElement("div");
      title.style.cssText = `font-weight:bold; color:${isCurrent ? "#4ade80" : "#fff"};`;
      title.textContent = "🔊 " + ch.name;
      box.appendChild(title);

      const memberEntries = Object.entries(ch.members);
      if (memberEntries.length > 0 || ch.bot) {
        const sub = document.createElement("div");
        sub.style.cssText = "margin-top:4px; padding-left:10px; display:flex; flex-direction:column; gap:3px;";

        if (ch.bot) {
          const botLine = document.createElement("div");
          botLine.style.color = "#fbbf24";
          botLine.textContent = "🤖 RaDelWish DJ [BOT]";
          sub.appendChild(botLine);
        }

        memberEntries.forEach(([pid, m]) => {
          const line = document.createElement("div");
          line.style.cssText = "display:flex;align-items:center;gap:6px;";
          line.innerHTML = `<span id="dc-ring-${pid}" style="display:inline-block;width:9px;height:9px;border:2px solid transparent;background:#64748b;"></span><span>${m.nick || "Pemancing"} ${m.muted ? "🔇" : ""}</span>`;
          sub.appendChild(line);
        });
        box.appendChild(sub);
      }

      listEl.appendChild(box);
    });
  }

  function setupSpeakingDetector(stream, peerId) {
    try {
      unlockAudioEngine();
      const ctx = sharedAudioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkVolume = () => {
        if (!currentChannel) return;
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const ring = document.getElementById("dc-ring-" + peerId);
        if (ring) {
          const speaking = (sum / dataArray.length) > 12 && !(peerId === myPeerId && isMuted);
          ring.style.background = speaking ? "#22c55e" : "#64748b";
          ring.style.borderColor = speaking ? "#bbf7d0" : "transparent";
        }
        requestAnimationFrame(checkVolume);
      };
      checkVolume();
    } catch (e) {}
  }

  function toggleMute() {
    if (!localStream) return;
    isMuted = !isMuted;
    localStream.getAudioTracks().forEach(t => (t.enabled = !isMuted));
    const btn = document.getElementById("dc-btn-mute");
    btn.textContent = isMuted ? "🔇" : "🎙️";
    if (currentChannel) syncPresence(currentChannel, document.getElementById("dc-active-room-name").textContent);
  }

  function toggleDeafen() {
    isDeafened = !isDeafened;
    document.querySelectorAll("audio[id^='dc-audio-']").forEach(a => (a.muted = isDeafened));
    botAudio.muted = isDeafened;
    document.getElementById("dc-btn-deafen").textContent = isDeafened ? "🔕" : "🎧";
  }

  async function leaveChannel() {
    const base = getDbBase();
    if (base && currentChannel && myPeerId) {
      await fetch(`${base}/channels/${currentChannel}/members/${myPeerId}.json`, { method: "DELETE" });
    }
    clearInterval(heartbeatTimer);
    Object.values(activeCalls).forEach(c => c.close());
    for (const k in activeCalls) delete activeCalls[k];
    if (localStream) localStream.getTracks().forEach(t => t.stop());
    if (peer) peer.destroy();

    botAudio.pause();
    botAudio.src = "";
    currentTrackUrl = "";
    currentChannel = null;
    myPeerId = null;
    localStream = null;
    peer = null;

    document.getElementById("dc-user-dock").style.display = "none";
    document.getElementById("dc-music-box").style.display = "none";
    const dot = document.getElementById("voice-dot");
    if (dot) dot.style.display = "none";
    setStatus("Pilih channel untuk mulai ngobrol", "#94a3b8");
    refreshChannels();
  }
})();
