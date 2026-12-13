(function() {
  const script = document.createElement("script");
  script.src = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
  script.onload = initDiscordVoice;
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
  const activeCalls = {};

  const botAudio = document.createElement("audio");
  botAudio.id = "dc-bot-music-player";
  botAudio.crossOrigin = "anonymous";
  botAudio.volume = 0.45;
  document.body.appendChild(botAudio);

  const PRESET_SONGS = [
    { title: "🎧 Lofi Chill Mancing", url: "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3" },
    { title: "🌧️ Suasana Hujan Santai", url: "https://cdn.pixabay.com/download/audio/2022/03/10/audio_c8c8a73467.mp3" },
    { title: "🎸 Akustik Sore Hari", url: "https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3" }
  ];

  const DEFAULT_CHANNELS = [
    { id: "lobi-utama", name: "🔊 Lobi Utama" },
    { id: "danau-mabar-1", name: "🎣 Spot Mabar 1" },
    { id: "danau-mabar-2", name: "🚤 Spot Mabar 2" },
    { id: "lomba-10-menit", name: "🏆 Arena Lomba" }
  ];

  function getDbBase() {
    const dbUrl = window.PA_NET && window.PA_NET.databaseURL;
    return dbUrl ? dbUrl.replace(/\/$/, "") + "/discord_voice" : null;
  }

  function initDiscordVoice() {
    const toggleBtn = document.createElement("button");
    toggleBtn.id = "dc-voice-toggle";
    toggleBtn.innerHTML = "🎧 Voice";
    toggleBtn.style.cssText = `
      position: fixed; top: 54px; left: 14px; z-index: 99990;
      padding: 8px 14px; border-radius: 10px; border: 1px solid #3f4147;
      background: #2b2d31; color: #f2f3f5; font-family: sans-serif;
      font-size: 12px; font-weight: bold; cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.4);
    `;
    document.body.appendChild(toggleBtn);

    const panel = document.createElement("div");
    panel.id = "dc-voice-panel";
    panel.style.cssText = `
      position: fixed; top: 96px; left: 14px; width: 265px; max-height: 75vh;
      z-index: 99991; background: #2b2d31; border: 1px solid #1e1f22;
      border-radius: 12px; color: #dbdee1; font-family: sans-serif;
      display: none; flex-direction: column; overflow: hidden;
      box-shadow: 0 8px 24px rgba(0,0,0,0.6);
    `;

    panel.innerHTML = `
      <div style="padding: 12px 14px; background: #1e1f22; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-weight: bold; font-size: 13px; color: #fff;">VOICE & MUSIC BOT</span>
        <button id="dc-add-channel" style="background: #5865f2; color: #fff; border: none; border-radius: 6px; padding: 3px 8px; font-size: 11px; font-weight: bold; cursor: pointer;">+ Buat</button>
      </div>

      <div id="dc-channel-list" style="padding: 8px; overflow-y: auto; flex: 1; font-size: 13px;">
        <div style="color: #949ba4; text-align: center; padding: 12px;">Memuat channel...</div>
      </div>

      <div id="dc-music-box" style="padding: 10px; background: #1e1f22; border-top: 1px solid #2b2d31; display: none; flex-direction: column; gap: 6px;">
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <span style="font-size: 11px; font-weight: bold; color: #a78bfa;">🤖 RaDelWish DJ</span>
          <span id="dc-music-status" style="font-size: 10px; color: #949ba4;">Idle</span>
        </div>
        <div id="dc-music-title" style="font-size: 11px; color: #f2f3f5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
          Belum ada lagu diputar
        </div>
        <div style="display: flex; gap: 6px;">
          <button id="dc-btn-play-preset" style="flex: 1; background: #5865f2; border: none; border-radius: 6px; padding: 5px; color: #fff; font-size: 11px; font-weight: bold; cursor: pointer;">🎵 Playlist</button>
          <button id="dc-btn-play-url" style="flex: 1; background: #35373c; border: none; border-radius: 6px; padding: 5px; color: #fff; font-size: 11px; cursor: pointer;">🔗 Link MP3</button>
          <button id="dc-btn-stop-music" style="background: #da373c; border: none; border-radius: 6px; padding: 5px 8px; color: #fff; font-size: 11px; cursor: pointer;">⏹️</button>
        </div>
      </div>

      <div id="dc-user-dock" style="padding: 10px; background: #232428; border-top: 1px solid #1e1f22; display: none; align-items: center; justify-content: space-between;">
        <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 115px;">
          <div style="font-size: 11px; color: #23a55a; font-weight: bold;">Voice Connected</div>
          <div id="dc-active-room-name" style="font-size: 11px; color: #b5bac1;">-</div>
        </div>
        <div style="display: flex; gap: 6px;">
          <button id="dc-btn-mute" title="Mute" style="background: #35373c; border: none; border-radius: 6px; padding: 6px 8px; color: #fff; cursor: pointer;">🎙️</button>
          <button id="dc-btn-deafen" title="Deafen" style="background: #35373c; border: none; border-radius: 6px; padding: 6px 8px; color: #fff; cursor: pointer;">🎧</button>
          <button id="dc-btn-leave" title="Disconnect" style="background: #da373c; border: none; border-radius: 6px; padding: 6px 8px; color: #fff; cursor: pointer;">📞</button>
        </div>
      </div>
    `;
    document.body.appendChild(panel);

    toggleBtn.onclick = () => {
      const isOpen = panel.style.display === "flex";
      panel.style.display = isOpen ? "none" : "flex";
      if (!isOpen) refreshChannels();
    };

    document.getElementById("dc-add-channel").onclick = async () => {
      const name = prompt("Nama Voice Channel baru (contoh: Mabar Santai):");
      if (!name || !name.trim()) return;
      const slug = "custom-" + name.trim().toLowerCase().replace(/[^a-z0-9]/g, "-") + "-" + Math.floor(Math.random() * 99);
      await joinChannel(slug, "🔊 " + name.trim());
    };

    document.getElementById("dc-btn-play-preset").onclick = () => {
      const choice = prompt(
        "Pilih nomor lagu untuk diputar bersama di channel ini:\n" +
        "1. 🎧 Lofi Chill Mancing\n" +
        "2. 🌧️ Suasana Hujan Santai\n" +
        "3. 🎸 Akustik Sore Hari",
        "1"
      );
      const idx = parseInt(choice, 10) - 1;
      if (PRESET_SONGS[idx]) {
        setChannelMusic(PRESET_SONGS[idx].title, PRESET_SONGS[idx].url);
      }
    };

    document.getElementById("dc-btn-play-url").onclick = () => {
      const url = prompt("Tempel link langsung file audio (.mp3 / .ogg):");
      if (!url || !url.trim().startsWith("http")) return;
      const title = prompt("Judul lagu ini:", "Musik Request (" + myNickname + ")") || "Musik Request";
      setChannelMusic(title, url.trim());
    };

    document.getElementById("dc-btn-stop-music").onclick = () => {
      setChannelMusic("", "");
    };

    document.getElementById("dc-btn-mute").onclick = toggleMute;
    document.getElementById("dc-btn-deafen").onclick = toggleDeafen;
    document.getElementById("dc-btn-leave").onclick = leaveChannel;

    window.addEventListener("beforeunload", leaveChannel);
    syncTimer = setInterval(() => {
      if (panel.style.display === "flex" || currentChannel) refreshChannels();
    }, 3500);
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
      if (statusEl) statusEl.textContent = "Idle";
      if (titleEl) titleEl.textContent = "Belum ada lagu diputar";
      return;
    }

    if (statusEl) statusEl.textContent = "LIVE";
    if (titleEl) titleEl.textContent = musicData.title + " • req: " + (musicData.requestedBy || "DJ");

    if (currentTrackUrl !== musicData.url) {
      currentTrackUrl = musicData.url;
      botAudio.src = musicData.url;
      botAudio.loop = true;
      botAudio.muted = isDeafened;
      botAudio.onloadedmetadata = () => {
        const elapsedSec = Math.max(0, (Date.now() - (musicData.startedAt || Date.now())) / 1000);
        if (botAudio.duration && elapsedSec < botAudio.duration) {
          botAudio.currentTime = elapsedSec;
        }
        botAudio.play().catch(() => {});
      };
    } else if (botAudio.paused && !isDeafened) {
      botAudio.play().catch(() => {});
    }
  }

  async function joinChannel(channelId, channelLabel) {
    if (currentChannel === channelId) return;
    if (currentChannel) await leaveChannel();

    try {
      const savedName = localStorage.getItem("pa_nick") || localStorage.getItem("nickname");
      if (savedName) {
        myNickname = savedName;
      } else {
        const inputName = prompt("Masukkan nama panggilanmu untuk Voice:", myNickname);
        if (inputName && inputName.trim()) {
          myNickname = inputName.trim();
          localStorage.setItem("pa_nick", myNickname);
        }
      }

      localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false
      });

      const rand = Math.floor(Math.random() * 9000) + 1000;
      myPeerId = "rdw-" + channelId + "-" + rand;
      peer = new Peer(myPeerId);

      peer.on("open", async () => {
        currentChannel = channelId;
        isMuted = false;
        isDeafened = false;

        document.getElementById("dc-user-dock").style.display = "flex";
        document.getElementById("dc-music-box").style.display = "flex";
        document.getElementById("dc-active-room-name").textContent = channelLabel;

        const toggleBtn = document.getElementById("dc-voice-toggle");
        toggleBtn.innerHTML = "🟢 " + channelLabel;
        toggleBtn.style.borderColor = "#23a55a";

        setupSpeakingDetector(localStream, myPeerId);
        await syncPresence(channelId, channelLabel);
        heartbeatTimer = setInterval(() => syncPresence(channelId, channelLabel), 8000);
        refreshChannels();
      });

      peer.on("call", (call) => {
        call.answer(localStream);
        handleRemoteCall(call);
      });
    } catch (e) {
      alert("Gagal mengakses mikrofon! Pastikan izin Mikrofon sudah diaktifkan di pengaturan HP.");
    }
  }

  async function syncPresence(channelId, channelLabel) {
    const base = getDbBase();
    if (!base || !myPeerId) return;

    await fetch(`${base}/channels/${channelId}/meta.json`, {
      method: "PUT",
      body: JSON.stringify({ name: channelLabel })
    });

    await fetch(`${base}/channels/${channelId}/members/${myPeerId}.json`, {
      method: "PUT",
      body: JSON.stringify({
        nick: myNickname,
        muted: isMuted,
        lastSeen: Date.now()
      })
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
        if (peerId !== myPeerId && !activeCalls[peerId] && peer) {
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
        document.body.appendChild(audio);
      }
      audio.srcObject = remoteStream;
      audio.muted = isDeafened;
      setupSpeakingDetector(remoteStream, call.peer);
    });

    call.on("close", () => {
      delete activeCalls[call.peer];
      const el = document.getElementById("dc-audio-" + call.peer);
      if (el) el.remove();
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
    DEFAULT_CHANNELS.forEach(c => {
      allChannels[c.id] = { name: c.name, members: {}, bot: null };
    });

    Object.entries(remoteChannels).forEach(([id, data]) => {
      if (!allChannels[id]) {
        allChannels[id] = { name: (data.meta && data.meta.name) || id, members: {}, bot: null };
      }
      if (data.bot_music && data.bot_music.playing) {
        allChannels[id].bot = data.bot_music;
      }
      if (data.members) {
        const now = Date.now();
        Object.entries(data.members).forEach(([pid, m]) => {
          if (now - m.lastSeen <= 20000) {
            allChannels[id].members[pid] = m;
          }
        });
      }
    });

    listEl.innerHTML = "";
    Object.entries(allChannels).forEach(([id, ch]) => {
      const isCurrent = currentChannel === id;
      const item = document.createElement("div");
      item.style.marginBottom = "8px";

      const header = document.createElement("div");
      header.textContent = ch.name;
      header.style.cssText = `
        padding: 7px 10px; border-radius: 6px; cursor: pointer; font-weight: 600;
        background: ${isCurrent ? "#404249" : "transparent"};
        color: ${isCurrent ? "#ffffff" : "#949ba4"};
      `;
      header.onclick = () => joinChannel(id, ch.name);
      item.appendChild(header);

      const memberEntries = Object.entries(ch.members);
      if (memberEntries.length > 0 || ch.bot) {
        const memberBox = document.createElement("div");
        memberBox.style.cssText = "padding-left: 18px; margin-top: 4px; display: flex; flex-direction: column; gap: 4px;";

        if (ch.bot) {
          const botRow = document.createElement("div");
          botRow.style.cssText = "display: flex; align-items: center; gap: 8px; font-size: 12px; color: #c4b5fd;";
          botRow.innerHTML = `
            <span style="width: 18px; height: 18px; border-radius: 50%; background: #7c3aed; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; border: 2px solid #23a55a;">🤖</span>
            <span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">RaDelWish DJ</span>
            <span style="background: #5865f2; color: #fff; font-size: 9px; padding: 1px 4px; border-radius: 4px;">BOT</span>
          `;
          memberBox.appendChild(botRow);
        }

        memberEntries.forEach(([pid, m]) => {
          const row = document.createElement("div");
          row.style.cssText = "display: flex; align-items: center; gap: 8px; font-size: 12px; color: #dbdee1;";
          row.innerHTML = `
            <span id="dc-ring-${pid}" style="width: 18px; height: 18px; border-radius: 50%; background: #5865f2; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: bold; border: 2px solid transparent;">
              ${(m.nick || "P")[0].toUpperCase()}
            </span>
            <span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${m.nick || "Pemancing"}</span>
            <span>${m.muted ? "🔇" : ""}</span>
          `;
          memberBox.appendChild(row);
        });
        item.appendChild(memberBox);
      }

      listEl.appendChild(item);
    });
  }

  function setupSpeakingDetector(stream, peerId) {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkVolume = () => {
        if (!currentChannel) return;
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length;

        const ring = document.getElementById("dc-ring-" + peerId);
        if (ring) {
          ring.style.borderColor = avg > 18 && !(peerId === myPeerId && isMuted) ? "#23a55a" : "transparent";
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
    btn.innerHTML = isMuted ? "🔇" : "🎙️";
    btn.style.background = isMuted ? "#da373c" : "#35373c";
    if (currentChannel) syncPresence(currentChannel, document.getElementById("dc-active-room-name").textContent);
  }

  function toggleDeafen() {
    isDeafened = !isDeafened;
    document.querySelectorAll("audio[id^='dc-audio-']").forEach(a => (a.muted = isDeafened));
    botAudio.muted = isDeafened;
    const btn = document.getElementById("dc-btn-deafen");
    btn.innerHTML = isDeafened ? "🔕" : "🎧";
    btn.style.background = isDeafened ? "#da373c" : "#35373c";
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
    const toggleBtn = document.getElementById("dc-voice-toggle");
    toggleBtn.innerHTML = "🎧 Voice";
    toggleBtn.style.borderColor = "#3f4147";
    refreshChannels();
  }
})();
