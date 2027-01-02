'use strict';
/* ============================================================
   RADELWISH MANIA — HUD, input (analog + keyboard), kartu tangkapan,
   tutorial, bantuan, loop utama
   ============================================================ */
(function () {
  const G = PA.G, D = PA.D, U = PA.UI, h = U.h, $ = U.$, fmt = PA.fmt, Play = PA.Play;
  const S = () => G.state;
  let down = false, cardOpen = false, cardQueue = [], tickT = 0, hudT = 0, saveT = 0, castCount = 0, lastCharId = '', mouseT = -1e9, mouseXY = null;
  const keys = {};

  /* ---------- HUD ---------- */
  const cache = {};
  const setText = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } };
  const setSrc = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).src = v; } };

  const closeMenu = () => PA.Hud.closePops();

  const NEAR_VERB = { toko: 'Masuk Toko', akuarium_room: 'Masuk Akuarium', gaya: 'Buka Lemari', karakter: 'Rumah Pet', skill: 'Kuil Skill', misi: 'Papan Misi', peta: 'Peta Dunia', tas: 'Statistik & Tas', aq_exit: 'Keluar', aq_tank: 'Atur Ikan Pajangan', aq_deco: 'Ganti Tema', npctut: 'Bicara: Pemandu', npcshop: 'Bicara: Bu Warung', pelabuhan: 'Naik Kapal', pulang: 'Pulang Naik Kapal' };
  function hud(force) {
    const s = S(), fs = G.fs, rod = G.rodOf(), bait = G.baitOf();
    if (force) for (const k in cache) delete cache[k];
    setText('lv', String(s.lvl));
    const pn = $('pname');
    if (pn && cache.vip !== !!s.vip) {
      cache.vip = !!s.vip;
      let vb = pn.parentNode && pn.parentNode.querySelector('.nvip');
      if (s.vip) {
        if (!vb && pn.parentNode) { vb = h('span', { class: 'nvip vip-tag' }, '👑 VIP'); pn.parentNode.insertBefore(vb, pn.nextSibling); }
      } else if (vb) { vb.remove(); }
    }
    if (PA.Cosm && cache.ttl !== s.title) { cache.ttl = s.title; $('title').replaceChildren(PA.Cosm.titleEl(s.title)); }
    const need = D.xpNeed(s.lvl);
    const pct = s.lvl >= D.MAX_LV ? 100 : Math.min(100, (s.xp / need) * 100);
    const fill = $('xpfill'); const w = pct.toFixed(1) + '%'; if (cache.xpw !== w) { cache.xpw = w; fill.style.width = w; }
    setText('xptxt', s.lvl >= D.MAX_LV ? 'MAX' : fmt(s.xp) + '/' + fmt(need));
    setText('coinn', PA.fmtShort(s.coins));
    if ($('gems').hidden !== !s.gems) $('gems').hidden = !s.gems;
    setText('gemn', PA.fmtShort(s.gems));
    setText('locname', G.area ? G.area.name : '');
    setText('clock', G.fmtClock());
    setSrc('wicon', PA.iconURL({ rain: 'rain', snow: 'snow', storm: 'storm', sakura: 'sakura', heat: 'heat' }[G.env.weather] || (G.isNight() ? 'moon' : 'sun')));
    const pfEl = $('pface'), pfKey = (s.pfp ? 'pfp:' + s.pfp.slice(-18) : '') + '|' + PA.charKey(s.char, PA.Cosm && PA.Cosm.self());
    if (lastCharId !== pfKey && pfEl) {
      lastCharId = pfKey;
      const cv = pfEl.querySelector('canvas');
      let im = pfEl.querySelector('img.pfp-img');
      if (s.pfp) {
        if (!im) { im = h('img', { class: 'pfp-img', alt: 'foto' }); pfEl.appendChild(im); }
        im.src = s.pfp; im.style.display = 'block';
        if (cv) cv.style.display = 'none';
      } else {
        if (im) im.style.display = 'none';
        if (cv) { cv.style.display = ''; const x = cv.getContext('2d'); x.clearRect(0, 0, 22, 20); try { x.drawImage(PA.charPortrait(s.char, PA.Cosm && PA.Cosm.self()), 0, 0); } catch (e) { /* abaikan */ } }
      }
    }
    PA.Hud.update();
    // tombol aksi + status
    const st = fs.st, inRoom = Play.mode === 'aq', Hd = PA.Hud, sel = !inRoom && Hd.fishSel();
    const labels = { idle: ['MANCING', S().bag.length + '/' + G.bagCap()], charge: ['LEPAS!', 'zona emas'], cast: ['…', ''], wait: ['TUNGGU', 'sabar ya'], bite: ['ANGKAT!', 'sekarang!'], reel: ['TARIK', 'tahan biar naik'], result: ['…', ''] };
    let lb = inRoom ? ['—', 'di dalam ruangan'] : (labels[st] || labels.idle), ds = st;
    if (sel) { ds = 'hold'; const f = D.FI[sel.id]; lb = Hd.isHeld() ? ['LEPAS', 'simpan ikan'] : ['PEGANG', f.name.length > 13 ? f.name.slice(0, 12) + '…' : f.name]; }
    const act = $('act');
    if (act.dataset.s !== ds) { act.dataset.s = ds; }
    if (document.body.dataset.s !== st) document.body.dataset.s = st;
    const key = lb[0] + lb[1];
    if (cache.act !== key) { cache.act = key; act.innerHTML = ''; act.append(lb[0], lb[1] && h('small', null, lb[1])); }
    $('actx').hidden = !canCancel();
    let msg = '';
    if (Hd.editing) msg = 'Contoh petunjuk';
    else if (inRoom) msg = Play.near ? '' : 'Jelajahi kolam raksasa lewat jembatan kaca. Atur ikan di Panel Ikan, tema di Konsol.';
    else if (sel) msg = Hd.isHeld() ? 'Memegang ' + D.FI[sel.id].name + ' · tekan LEPAS' : 'Pratinjau ikan · tekan PEGANG';
    else msg = { idle: castCount < 3 ? 'Tahan MANCING lalu geser ke arah air' : '', charge: 'Geser = bidik · lepas di zona emas', cast: '', wait: 'Menunggu gigitan…', bite: 'ANGKAT!!', reel: 'Tahan: zona naik · Lepas: turun. Jaga ikan di zona hijau!', result: '' }[st] || '';
    if (st === 'idle' && !bait && !inRoom && !sel && castCount >= 3) msg = 'Tanpa umpan: ketuk ikon umpan';
    setText('status', msg);
    const stat = $('status'); if (!Hd.editing) stat.style.display = msg ? '' : 'none'; stat.classList.toggle('alert', st === 'bite');
    const pw = $('power'); const showP = st === 'charge';
    if (!Hd.editing) pw.style.display = showP ? 'block' : 'none';
    if (showP) {
      const pct = Math.round(fs.power * 100);
      const tier = pct >= 96 ? ['PERFECT!', '#ffe066', 'linear-gradient(to top,#ffe066,#38d9a9)']
        : pct > 70 ? ['ULTRA STRONG', '#69db7c', 'linear-gradient(to top,#2f9e44,#69db7c)']
        : pct > 50 ? ['STRONG', '#ffd43b', 'linear-gradient(to top,#f08c00,#ffd43b)']
        : pct > 30 ? ['WEAK', '#ffa94d', 'linear-gradient(to top,#e8590c,#ffa94d)']
        : ['ULTRA WEAK', '#ff6b6b', 'linear-gradient(to top,#e03131,#ff8787)'];
      const pf = pw.querySelector('.fill'), cap = pw.querySelector('.cap');
      pf.style.height = pct + '%';
      pf.style.background = tier[2];
      pw.querySelector('.mark').style.bottom = `calc(${pct}% - 2px)`;
      if (cap) { cap.textContent = pct + '% · ' + tier[0]; cap.style.color = tier[1]; }
      if (PA.Render && PA.Render.toScreen && Play && Play.P) {
        const sp = PA.Render.toScreen(Play.P.x, Play.P.y - 14);
        const side = (fs.cast && fs.cast.x > Play.P.x) ? -1 : 1;
        const barW = 28, barH = Math.min(window.innerHeight * 0.36, 224);
        const off = 44;
        let lx = sp.x + side * off - (side < 0 ? barW : 0);
        if (lx + barW > window.innerWidth - 10) lx = sp.x - off - barW;
        if (lx < 10) lx = sp.x + off;
        lx = Math.max(10, Math.min(window.innerWidth - barW - 10, lx));
        const ty = Math.max(barH / 2 + 46, Math.min(window.innerHeight - barH / 2 - 110, sp.y));
        pw.style.right = 'auto';
        pw.style.left = Math.round(lx) + 'px';
        pw.style.top = Math.round(ty) + 'px';
        pw.style.bottom = 'auto';
        pw.style.transform = 'translateY(-50%)';
      }
    }
    // tombol interaksi
    const n = Play.near, ib = $('inter'), show = !!n && st === 'idle' && !Play.fade && !Play.sail;
    if (!Hd.editing) ib.hidden = !show;
    if (show) { const t = (n.isl && n.label) || NEAR_VERB[n.act] || n.label; if (cache.inter !== t) { cache.inter = t; ib.querySelector('span').textContent = t; } } else { cache.inter = ''; }
    $('actcap').textContent = inRoom ? '' : sel ? (Hd.isHeld() ? 'LEPAS IKAN' : 'PEGANG IKAN') : st === 'idle' ? 'TAHAN + GESER' : st === 'reel' ? 'TARIK IKAN' : st === 'bite' ? 'ANGKAT!' : 'TOMBOL PANCING';
  }
  U.hud = hud;

  /* ---------- aksi memancing ---------- */
  const voiceOpen = () => !!(PA.VoiceUI && PA.VoiceUI.isOpen());
  const blocked = () => PA.Hud.editing || U.isOpen() || voiceOpen() || cardOpen || !$('dlg').hidden || !$('tut').hidden || !$('help').hidden || $('splash') || Play.fade || Play.sail;
  function press() {
    PA.Audio.init(); PA.Audio.resume(); startMusicOnce();
    if (blocked()) return;
    if (PA.Hud.onAct()) { down = false; return; }
    down = true;
    const fs = G.fs;
    if (Play.mode !== 'world') return;
    // sekarang bisa memancing langsung saat sedang terbang!
    if (fs.st === 'idle') { if (G.beginCharge()) PA.Audio.play('charge'); }
    else if (fs.st === 'bite') G.hook();
  }
  function release() {
    if (!down) return; down = false;
    const fs = G.fs;
    if (fs.st === 'charge') {
      const p = fs.power;
      if (Play.releaseCast()) { castCount++; PA.Audio.play('cast'); if (PA.Audio.rodFx) { const rf = G.rodOf && G.rodOf(); if (rf) PA.Audio.rodFx(rf.fx || (rf.anim && rf.anim.circle) || 'none', 'cast'); } if (fs.perfect) { PA.Audio.play('perfect'); U.toast('PERFECT CAST!  Luck +10%', 'good'); } else if (p < 0.2) U.toast('Lemparan pendek', ''); }
      else PA.Audio.play('error');
    }
  }
  /* batal: saat mengisi tenaga, melempar, atau menunggu (umpan yang sudah terlempar tetap terpakai) */
  const canCancel = () => ['charge', 'cast', 'wait'].includes(G.fs.st);
  function cancelFish() {
    if (!canCancel()) return false;
    down = false; G.cancelFishing(); PA.Audio.play('back'); U.toast('Pancingan ditarik', ''); $('actx').hidden = true; return true;
  }
  let musicOn = false;
  function startMusicOnce() { if (musicOn) return; musicOn = true; applyAudio(); PA.Audio.startMusic(); tryLandscape(); }
  function applyAudio() { const set = S().set; PA.Audio.setMusic(set.mute ? 0 : set.music); PA.Audio.setSfx(set.mute ? 0 : set.sfx); }
  function enterFullscreenLandscape() {
    try {
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      const lock = () => { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
      if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
        const res = req.call(el, { navigationUI: 'hide' });
        if (res && typeof res.then === 'function') res.then(lock).catch(lock);
        else lock();
      } else {
        lock();
      }
    } catch (e) { /* abaikan */ }
  }
  PA.enterFullscreenLandscape = enterFullscreenLandscape;
  function tryLandscape() { enterFullscreenLandscape(); }

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t && (t.closest('#splash button') || t.id === 'btn-play' || t.id === 'rot-btn')) {
      enterFullscreenLandscape();
    }
  }, true);


  /* ---------- analog ---------- */
  function makeStick(el, cb) {
    const knob = el.querySelector('.knob'); let pid = null, cx = 0, cy = 0, R = 1;
    const set = (dx, dy) => { const m = Math.hypot(dx, dy), k = m > R ? R / m : 1; dx *= k; dy *= k; knob.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`; cb(dx / R, dy / R, true); };
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; knob.style.transform = ''; cb(0, 0, false); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); PA.Audio.init(); PA.Audio.resume(); startMusicOnce(); if (pid !== null) return; pid = e.pointerId; try { el.setPointerCapture(pid); } catch (x) { /* abaikan */ } const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width * 0.34; set(e.clientX - cx, e.clientY - cy); }, { passive: false });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === pid) { e.preventDefault(); set(e.clientX - cx, e.clientY - cy); } }, { passive: false });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => el.addEventListener(ev, end));
  }
  const stickState = { mx: 0, my: 0 };
  function updateInput() {
    const inp = Play.inp;
    let kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (kx && ky) { kx *= 0.7071; ky *= 0.7071; }
    const sm = Math.hypot(stickState.mx, stickState.my);
    inp.mx = sm > 0.015 ? stickState.mx : kx; inp.my = sm > 0.015 ? stickState.my : ky;
    if (mouseXY && performance.now() - mouseT < 1400) {
      const sp = PA.Render.toScreen(Play.P.x, Play.P.y - 10); const dx = mouseXY.x - sp.x, dy = mouseXY.y - sp.y;
      if (Math.hypot(dx, dy) > 6) { inp.aimOn = true; inp.ax = dx; inp.ay = dy; } else inp.aimOn = false;
    } else inp.aimOn = false;
  }

  function bindInput() {
    const act = $('act'), sc = $('scene');
    const on = (el, ev, fn) => el.addEventListener(ev, fn, { passive: false });
    /* tombol mancing: tahan = isi tenaga, geser = bidik, geser ke ✕ lalu lepas = batal */
    $('fly').addEventListener('click', () => { PA.Audio.init(); const r = Play.toggleFly(); if (r === 'blocked') U.toast('Tidak bisa mendarat di sini'); else if (r === 'no') U.toast('Belum bisa terbang sekarang'); flyHud(); });
    const actx = $('actx'); let tid = null, tx = 0, ty = 0, aim0 = 0;
    const overX = (e) => { if (actx.hidden) return false; const r = actx.getBoundingClientRect(); return e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; };
    on(act, 'pointerdown', (e) => { e.preventDefault(); tid = e.pointerId; tx = e.clientX; ty = e.clientY; aim0 = Play.P.aim; act.classList.add('held'); try { act.setPointerCapture(e.pointerId); } catch (x) { /* abaikan */ } press(); });
    on(act, 'pointermove', (e) => {
      if (e.pointerId !== tid || G.fs.st !== 'charge') return;
      const hot = overX(e), dx = e.clientX - tx, dy = e.clientY - ty; actx.classList.toggle('hot', hot);
      if (!hot && Math.hypot(dx, dy) > 14) Play.setAim(Math.atan2(dy, dx));
    });
    ['pointerup', 'pointercancel'].forEach((ev) => on(act, ev, (e) => { if (e.pointerId !== tid) return; tid = null; act.classList.remove('held'); actx.classList.remove('hot'); if (G.fs.st === 'charge' && overX(e)) { cancelFish(); Play.setAim(aim0); } else release(); /* geser ke ✕ tidak mengubah arah bidik */ }));
    on(actx, 'pointerdown', (e) => { e.preventDefault(); cancelFish(); });
    on(actx, 'click', cancelFish);
    makeStick($('joy'), (x, y, a) => { stickState.mx = a ? x : 0; stickState.my = a ? y : 0; });
    // mouse: bidik ke kursor, klik tahan = lempar
    on(sc, 'pointermove', (e) => { if (e.pointerType === 'mouse') { mouseXY = { x: e.clientX, y: e.clientY }; mouseT = performance.now(); } });
    on(sc, 'pointerdown', (e) => { if (e.pointerType !== 'mouse') return; e.preventDefault(); mouseXY = { x: e.clientX, y: e.clientY }; mouseT = performance.now(); updateInput(); if (Play.inp.aimOn) Play.setAim(Math.atan2(Play.inp.ay, Play.inp.ax)); press(); });
    ['pointerup', 'pointercancel'].forEach((ev) => on(sc, ev, (e) => { if (e.pointerType === 'mouse') release(); }));
    // zoom cubit / scroll dinonaktifkan — gunakan slider FOV di Pengaturan agar kamera stabil
    window.addEventListener('blur', () => { down = false; for (const k in keys) keys[k] = false; });
    window.addEventListener('keydown', (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'Escape') { if (!$('help').hidden) { closeHelp(); return; } if (!$('dlg').hidden) { $('dlg').hidden = true; return; } if (PA.Hud.editing) { PA.Hud.edit(false, true); return; } if (U.isOpen()) U.close(); else if (!cancelFish()) closeMenu(); return; }
      if (blocked()) return;
      if (/^(KeyW|KeyA|KeyS|KeyD|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(e.code)) { keys[e.code] = true; e.preventDefault(); return; }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (e.target && /^(BUTTON)$/.test(e.target.tagName) && e.target.id !== 'act') return;
        e.preventDefault(); if (!e.repeat) { $('act').classList.add('held'); press(); } return;
      }
      if ((e.code === 'KeyE' || e.code === 'KeyF') && !e.repeat) { if (Play.interact()) PA.Audio.play('click'); return; }
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const map = { KeyT: 'toko', KeyB: 'tas', KeyI: 'indeks', KeyK: 'skill', KeyM: 'peta', KeyQ: 'misi', KeyU: 'akuarium', KeyO: 'online', KeyC: 'gaya', KeyP: 'stat' };
        if (map[e.code] && !e.repeat) { if (U.TABS.some((t) => t.id === map[e.code])) U.open(map[e.code]); return; }
        if (e.key === '?' || e.code === 'KeyH') openHelp();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (keys[e.code]) keys[e.code] = false;
      if (e.code === 'Space' || e.code === 'Enter') { $('act').classList.remove('held'); release(); }
    });
    $('inter').addEventListener('click', () => { if (Play.interact()) PA.Audio.play('click'); });
    $('btn-net').addEventListener('click', () => { PA.Audio.init(); U.open('online'); });
    $('btn-help').addEventListener('click', () => openHelp());
    $('locchip').addEventListener('click', () => U.open('peta'));
    $('pface').addEventListener('click', () => (PA.Cosm ? PA.Cosm.openProfile('me') : U.open('karakter')));
    $('btn-set').addEventListener('click', () => U.open('atur'));
    $('btn-sound').addEventListener('click', () => { const set = S().set; set.mute = !set.mute; applyAudio(); soundIcon(); PA.Audio.play('click'); G.save(); });
    $('mclose').addEventListener('click', () => U.close());
    $('modal').addEventListener('pointerdown', (e) => { if (e.target === $('modal')) U.close(); });
    // putar layar
    const rot = $('rot'); let stay = false;
    const chk = () => { const portrait = window.innerHeight > window.innerWidth * 1.08; rot.hidden = !(portrait && !stay && !$('splash')); };
    $('rot-stay').addEventListener('click', () => { stay = true; chk(); });
    window.addEventListener('resize', chk); window.addEventListener('orientationchange', () => setTimeout(chk, 200)); setInterval(chk, 1500);
  }
  function soundIcon() { $('btn-sound').firstChild.src = PA.iconURL(S().set.mute ? 'eyeoff' : 'sound'); }

  /* ---------- bantuan ---------- */
  function openHelp() {
    const box = $('help'); box.innerHTML = ''; box.hidden = false;
    const row = (k, t, ic) => h('div', { class: 'hrow' }, ic ? h('img', { src: PA.iconURL(ic), alt: '' }) : h('span', { class: 'hk' }, k), h('div', null, t));
    box.appendChild(h('div', { class: 'helpbox px' },
      h('header', null, h('h2', null, 'Bantuan & Nama Tombol'), h('button', { class: 'btn sq', 'aria-label': 'Tutup', onclick: closeHelp }, h('img', { src: PA.iconURL('cross'), alt: '' }))),
      h('div', { class: 'hbody' },
        h('div', { class: 'sect' }, 'Kontrol'),
        h('div', { class: 'hgrid' },
          row('GERAK', 'Analog kiri (atau W A S D / panah) untuk berjalan di pulau.'),
          row('HOTBAR', 'Slot 1 = joran, slot 2–9 = ikan. Ketuk slot ikan lalu PEGANG untuk mengangkatnya di atas kepala. Tekan lama slot kosong untuk memasang ikan dari Tas. Di PC: tombol 1–9.'),
          row('HUD', 'Menu → Atur HUD: geser dan ubah ukuran hotbar, tas, joystick, tombol aksi, chat, dll sesukamu.'),
          row('EMOTE', 'Tombol 😀 di kiri atas: emoji, Joget, Muter, Lompat, Rebahan. Pemain lain ikut melihat.'),
          row('LEMARI', 'Ketuk wajahmu di kiri atas untuk Profil. Di Lemari (PC: tombol C) kamu bisa ganti avatar cowok/cewek, rambut, baju, aksesori, dan menyimpan outfit. Item bisa dicoba dulu sebelum dibeli.'),
          row('FOV', 'Atur luas pandang kamera di Pengaturan, bagian FOV.'),
          row('BIDIK', 'Tahan tombol MANCING lalu geser jarimu ke arah air. Di PC: arahkan mouse.'),
          row('BATAL', 'Tombol ✕ di samping tombol mancing menarik kembali pancingan (umpan yang sudah dilempar tetap terpakai).'),
          row('LEMPAR', 'Tahan lalu lepas di zona emas. Jarak lempar mengikuti kekuatan. (PC: Spasi atau klik tahan)'),
          row('AKSI', 'Tombol kuning muncul saat dekat bangunan atau papan. (PC: E)'),
          row('TARIK', 'Saat ikan menggigit tekan ANGKAT!, lalu tahan untuk menaikkan zona hijau. Bar tarikan selalu ada di samping karaktermu, ukurannya tetap walau di-zoom.'),
          row('MISTERI', 'Ikan yang menggigit tidak kelihatan. Satu-satunya petunjuk adalah kekuatan tarikan: makin kuat, makin langka. Awas tantangan acak: Arus, Goyang, Beranak, Sentakan, Menghilang, Zona Menyempit, Arus Balik.'),
          row('JORAN ⚡', 'Ikan langka butuh joran lebih kuat. Joran terlalu lemah: senar tegang lalu PUTUS. Lihat syarat tiap ikan di Indeks. Angka ⚡ di tombol joran (kanan bawah) = kekuatan jorannmu; ketuk strip statistik untuk melihat batasnya.'),
          row('STATISTIK', 'Deretan di atas hotbar: Luck, EXP, peluang Mutasi, Harga jual, plus peluang ADMIN dan GREATEST per lemparan. Ketuk untuk rincian.')),
        h('div', { class: 'sect' }, 'Tombol di layar'),
        h('div', { class: 'hgrid' },
          row('', 'Tas: ikan hasil tangkapan, jual atau simpan.', 'bag'),
          row('', 'Toko: beli joran, umpan, dan perluasan tas.', 'store'),
          row('', 'Peta: buka perairan baru dan pindah antar pulau.', 'map'),
          row('', 'Misi: tugas harian dengan hadiah koin dan XP.', 'scroll'),
          row('', 'Menu: Toko, Tas, Indeks ikan, Skill, Peta, Misi, Akuarium, Lemari (ganti avatar & baju), Pet, Statistik, Atur.', 'book'),
          row('', 'Online: mabar, chat, dan papan peringkat.', 'users'),
          row('', 'Voice room: ngobrol suara, chat room, dan putar musik bareng (!play). Bisa dikecilkan sambil tetap mancing.', 'headset'),
          row('', 'Suara: nyalakan atau matikan musik dan efek.', 'sound'),
          row('', 'Atur: pengaturan game, simpan, dan akun.', 'gear'),
          row('JORAN', 'Joran aktif dan kekuatannya ⚡. Ketuk untuk ganti di Toko.'),
          row('UMPAN', 'Umpan aktif dan sisanya. Ketuk untuk ganti.'),
          row('LOKASI', 'Nama area tempatmu berdiri dan waktu permainan.'),
          row('KOIN', 'Uang dari menjual ikan.', 'coin')),
        h('div', { class: 'sect' }, 'Tempat di pulau'),
        h('div', { class: 'hgrid' },
          row('', 'Toko, Rumah Akuarium, Salon & Lemari, Kuil Skill, Papan Misi: berjalan ke depan bangunan lalu tekan AKSI.'),
          row('', 'Perairan baru terkunci sampai kamu membukanya (level + koin). Arahkan lemparan ke air untuk membukanya.'),
          row('KAPAL', 'Di Pelabuhan (dermaga kayu) tiap pulau kamu bisa membeli kapal dan berlayar ke pulau rahasia di tengah laut. Kapal lebih mahal = lebih cepat sampai. Syarat: level, Tier kapal, dan tiket koin. Pulang gratis lewat Dermaga Pulang.'),
          row('', 'Ada 9 pulau rahasia dengan ikan di atas Eternal. Petunjuknya ada di Peta (kartu Pelabuhan Kapal). Memancing di sana butuh level yang cukup.'),
          row('', 'Ikan bisa Mungil, Giant, Ultra Giant, Kolosal, atau Gigantic. Makin besar makin mahal.'))),
      h('div', { class: 'btns', style: 'padding:.5rem' }, h('button', { class: 'btn cta', style: 'flex:1', onclick: closeHelp }, 'Mengerti'))));
    PA.Audio.play('tab');
  }
  function closeHelp() { $('help').hidden = true; $('help').innerHTML = ''; PA.Audio.play('back'); }
  U.help = openHelp;

  /* ---------- banner area & peristiwa ---------- */
  let areaFirst = true;
  function areaBanner(a) {
    if (areaFirst) { areaFirst = false; return; }
    const bn = $('areabn'); bn.querySelector('b').textContent = a.name;
    const li = a.loc && D.LI[a.loc];
    bn.querySelector('small').textContent = a.water ? 'Perairan' : a.id === 'aq' ? 'Pamerkan hasil tangkapanmu' : li ? 'Perairan terdekat: ' + li.name : '';
    bn.classList.remove('show'); void bn.offsetWidth; bn.classList.add('show');
    hud(true);
  }
  let _fbT = 0;
  const NOTIF_STYLES = ['auto', 'naga', 'lampion', 'kapten', 'sapphire', 'inferno', 'neon', 'prism', 'royal'];
  const NOTIF_SVG = {
    naga: [
      '<svg viewBox="0 0 36 36" width="34" height="34"><circle cx="18" cy="18" r="16" fill="#063d35" stroke="#ffd85a" stroke-width="2.5"/><path d="M9 22c2-7 8-12 16-10-3 2-4 5-2 7 3 1 5-1 6-3-1 7-6 12-13 11-3 0-5-2-7-5z" fill="#32e6a8"/><circle cx="21" cy="15" r="2" fill="#ffe27a"/><path d="M10 12l4 2M13 8l2 5" stroke="#ffd85a" stroke-width="2" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="13" fill="none" stroke="#ffd85a" stroke-width="2" stroke-dasharray="4 3"/><circle cx="18" cy="18" r="8" fill="#ffe89e"/><circle cx="18" cy="18" r="4" fill="#fff"/></svg>'
    ],
    lampion: [
      '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="16" fill="#4a0912" stroke="#ffcc5c" stroke-width="2.5"/><path d="M8 19c4-6 11-6 16-1l5-4v10l-5-4c-5 5-12 5-16-1z" fill="#ff7a3b"/><circle cx="13" cy="18" r="1.6" fill="#fff"/></svg>',
      '<svg viewBox="0 0 36 36" width="32" height="32"><rect x="10" y="9" width="16" height="18" rx="8" fill="#e6302a" stroke="#ffd85a" stroke-width="2.2"/><path d="M14 6h8M14 30h8M18 30v4" stroke="#ffd85a" stroke-width="2" stroke-linecap="round"/><path d="M18 9v18" stroke="#ffb74d" stroke-width="1.5" opacity=".7"/></svg>'
    ],
    kapten: [
      '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="16" fill="#2e1806" stroke="#f7c948" stroke-width="2.5"/><path d="M8 16l10-6 10 6-2 3H10z" fill="#1e2430" stroke="#f7c948" stroke-width="1.4"/><circle cx="18" cy="21" r="6" fill="#fff4df"/><circle cx="15.5" cy="21" r="1.4" fill="#222"/><circle cx="20.5" cy="21" r="1.4" fill="#222"/></svg>',
      '<svg viewBox="0 0 36 36" width="32" height="32"><rect x="6" y="13" width="24" height="15" rx="3" fill="#7c4714" stroke="#ffd24a" stroke-width="2"/><path d="M6 19h24" stroke="#ffd24a" stroke-width="2"/><rect x="15" y="16" width="6" height="6" rx="1.5" fill="#ffe27a"/></svg>'
    ],
    sapphire: [
      '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="16" fill="#0b2a66" stroke="#80e5ff" stroke-width="2.5"/><path d="M18 6v24M6 18h24M10 10l16 16M26 10L10 26" stroke="#b3f0ff" stroke-width="2" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 36 36" width="32" height="32"><polygon points="18,5 30,15 18,31 6,15" fill="#46b5ff" stroke="#d8f6ff" stroke-width="2"/><polygon points="18,5 24,15 18,31 12,15" fill="#9ee5ff" opacity=".55"/></svg>'
    ],
    inferno: [
      '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="16" fill="#470c04" stroke="#ffb74d" stroke-width="2.5"/><path d="M19 6c3 5 8 7 8 13a9 9 0 11-18 0c0-4 3-7 5-9 0 3 2 4 3 4-1-3 0-6 2-8z" fill="#ff6a1a"/><path d="M18 15c2 3 4 4 4 7a4 4 0 11-8 0c0-2 2-4 4-7z" fill="#ffe066"/></svg>',
      '<svg viewBox="0 0 36 36" width="32" height="32"><polygon points="20,4 9,20 17,20 15,32 27,15 19,15" fill="#ffe066" stroke="#ff7a1a" stroke-width="1.6"/></svg>'
    ],
    neon: [
      '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="16" fill="#0d1536" stroke="#4ef2ff" stroke-width="2.5"/><polygon points="20,6 10,20 18,20 16,30 26,15 18,15" fill="#4ef2ff"/></svg>',
      '<svg viewBox="0 0 36 36" width="32" height="32"><polygon points="18,4 30,18 18,32 6,18" fill="none" stroke="#e040fb" stroke-width="2.5"/><circle cx="18" cy="18" r="5" fill="#4ef2ff"/></svg>'
    ],
    prism: [
      '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="16" fill="#1b1246" stroke="#c084fc" stroke-width="2.5"/><path d="M18 6l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#a6f6ff"/></svg>',
      '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="7" fill="#c084fc"/><ellipse cx="18" cy="18" rx="14" ry="5" fill="none" stroke="#7ef6ff" stroke-width="2" transform="rotate(-18 18 18)"/></svg>'
    ],
    royal: [
      '<svg viewBox="0 0 36 36" width="34" height="34"><circle cx="18" cy="18" r="16" fill="#2a1647" stroke="#ffe27a" stroke-width="2.5"/><path d="M7 24l2-11 6 5 3-7 3 7 6-5 2 11z" fill="#ffd84d" stroke="#fff4b8" stroke-width="1.3"/><rect x="8" y="25" width="20" height="3.5" rx="1.5" fill="#e6a800"/></svg>',
      '<svg viewBox="0 0 36 36" width="32" height="32"><path d="M18 5l3.5 9.5L31 18l-9.5 3.5L18 31l-3.5-9.5L5 18l9.5-3.5z" fill="#ffe27a" stroke="#fff" stroke-width="1.2"/></svg>'
    ],
  };
  U.showFishBanner = function (who, f, kg, forceStyle) {
    const an = $('announce'); if (!an || !f) return;
    const st = (S().set || {});
    if (!forceStyle && st.notifGlobal === false) return;
    const r = D.RAR[f.ri] || D.RAR[8];
    const whoName = who || 'Pemancing';
    if (!forceStyle && f.ri >= 8) {
      try {
        const recs = JSON.parse(localStorage.getItem('pa_global_recs') || '[]');
        recs.unshift({ w: whoName, f: f.name, ri: f.ri, kg: +(kg || 0).toFixed(2), t: Date.now() });
        localStorage.setItem('pa_global_recs', JSON.stringify(recs.slice(0, 30)));
      } catch (e) { /* abaikan */ }
    }
    let pick = forceStyle || NOTIF_STYLES[st.notifStyle || 0] || 'auto';
    if (pick === 'auto') pick = f.ri >= 10 ? 'royal' : f.ri >= 9 ? 'prism' : f.ri >= 8 ? 'naga' : 'lampion';
    if (!NOTIF_SVG[pick]) pick = 'naga';
    const [svgL, svgR] = NOTIF_SVG[pick];
    const init = String(whoName).trim().charAt(0).toUpperCase() || 'P';
    const odds = f.ri >= 10 ? '1 in 1M+' : f.ri >= 9 ? '1 in 100K' : f.ri >= 8 ? '1 in 19.8K' : 'GLOBAL';
    const isSelfVip = whoName === (S().name || 'Pemancing') && S().vip;
    an.textContent = '';
    const box = h('div', { class: 'annbox fishban fbm fbm-' + pick, style: `--rc:${r.color}` });
    const ol = document.createElement('span'); ol.className = 'fb-orn fb-ol'; ol.setAttribute('aria-hidden', 'true'); ol.innerHTML = svgL;
    box.appendChild(ol);
    const inner = h('div', { class: 'fb-inner' });
    inner.appendChild(h('span', { class: 'fb-av' }, init));
    const whoEl = h('span', { class: 'fb-who' }, isSelfVip ? h('b', { class: 'vip-tag' }, 'VIP') : null, h('strong', null, whoName));
    inner.appendChild(whoEl);
    try {
      const fUrl = PA.fishURL ? PA.fishURL(f.id) : (PA.fishIcon ? PA.fishIcon(f.id) : '');
      if (fUrl) inner.appendChild(h('span', { class: 'fb-fwrap' }, h('img', { class: 'fb-fish', src: fUrl, alt: '' })));
    } catch (e) { /* abaikan */ }
    const meta = h('div', { class: 'fb-meta' },
      h('b', { class: 'fb-fname' }, f.name || 'Ikan'),
      h('div', { class: 'fb-sub' },
        h('span', { class: 'fb-rar', style: 'color:' + r.color }, r.name || 'Rare'),
        h('span', { class: 'fb-odds' }, odds),
        kg ? h('span', { class: 'fb-kg' }, PA.fmtKg ? PA.fmtKg(kg) : Number(kg).toFixed(1) + ' kg') : null));
    inner.appendChild(meta);
    box.appendChild(inner);
    const or = document.createElement('span'); or.className = 'fb-orn fb-or'; or.setAttribute('aria-hidden', 'true'); or.innerHTML = svgR;
    box.appendChild(or);
    an.appendChild(box);
    an.hidden = false;
    clearTimeout(_fbT);
    _fbT = setTimeout(() => { an.hidden = true; an.textContent = ''; }, 5000);
  };
  G.on('area', areaBanner);
  G.on('found', (hd) => {
    PA.Audio.play('unlock'); vib([80, 60, 80, 60, 200]);
    U.toast(hd.msg, 'good');
    PA.Render.burst(8, Play.P.x, Play.P.y - 10); PA.Render.ring(Play.P.x, Play.P.y, 40, 1.2, '#ffe28a');
    /* banner #announce dikhususkan untuk pendapatan ikan Eternal ke atas */
  });

  /* ---------- peristiwa game ---------- */
  function vib(ms) { if (S().set.vibrate && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* abaikan */ } }
  G.on('bite', () => { PA.Audio.play('bite'); vib([60, 40, 60]); });
  G.on('escape', (why) => {
    PA.Audio.play(why === 'snap' ? 'snap' : 'escape'); if (why === 'snap') vib([120, 60, 160]);
    U.toast(why === 'late' ? 'Terlambat! Ikan kabur.' : why === 'snap' ? 'Senar putus! Tarikannya terlalu kuat untuk jorannya.' : 'Ikan lepas…', 'bad');
  });
  G.on('tick', () => { const t = performance.now(); if (t - tickT > 380) { tickT = t; PA.Audio.play('reel'); } });
  G.on('level', (lv) => { PA.Audio.play('level'); U.toast(`LEVEL NAIK! Lv ${lv}${G.spGain(lv) ? ' · +poin skill' : ''}`, 'good'); });
  G.on('ach', (a) => { PA.Audio.play('unlock'); U.toast('Pencapaian: ' + a.n, 'warn'); });
  G.on('baitOut', (b) => U.toast(b.name + ' habis!', 'warn'));
  G.on('weather', (w) => U.toast((G.WEATHER[w] && G.WEATHER[w].msg) || 'Cuaca cerah kembali', ''));
  G.on('gems', (e) => { PA.Audio.play('unlock'); U.toast('+' + e.n + ' RDW Gems', 'good'); });
  G.on('loc', (id) => { U.toast('Memancing di ' + D.LI[id].name, ''); hud(true); });
  G.on('baitOut', () => hud(true));

  G.on('catch', (results) => {
    PA.Render.startCatch(results[0].item);
    const queue = [];
    results.forEach((r) => {
      const { item, info } = r, f = D.FI[item.id], ri = f.ri, set = S().set;
      const mutated = !!(item.mut || item.size);
      const bigSize = item.size && D.MI[item.size].tier >= 2;
      const forceCard = ri >= 5 || bigSize || (ri >= 3 && (mutated || info.isNew));
      if (!forceCard && set.skipCard && ri < 3 && !info.isNew && !mutated) { autoHandle(item, info); return; }
      queue.push(r);
    });
    if (!queue.length) { setTimeout(() => { if (G.fs.st === 'result') G.doneResult(); }, 450); return; }
    cardQueue = queue.slice();
    setTimeout(nextCard, 650);
  });
  function autoHandle(item, info) {
    const f = D.FI[item.id], ri = f.ri, set = S().set, mutated = !!(item.mut || item.size);
    const sellIt = ri === 0 || (set.autoSell >= ri && !mutated && !info.isNew);
    if (sellIt) { const v = G.sell(item, true); G.checkAch(); PA.Audio.play(ri === 0 ? 'trash' : 'sell'); U.toast(`${f.name} +${fmt(v)}`, ri === 0 ? '' : 'good'); }
    else { const ok = G.keep(item); PA.Audio.play('catch', ri); U.toast(`${ok ? 'Simpan' : 'Tas penuh, dijual'}: ${f.name}`, ok ? 'good' : 'warn'); }
  }

  /* ---------- kartu tangkapan ---------- */
  function nextCard() {
    const r = cardQueue.shift();
    if (!r) { cardOpen = false; $('card').hidden = true; $('card').innerHTML = ''; clearInterval(cardTimer); if (G.fs.st === 'result') G.doneResult(); hud(true); return; }
    showCard(r, cardQueue.length > 0);
  }
  let cardTimer = 0;
  function showCard(r, more) {
    const { item, info } = r, f = D.FI[item.id], ri = f.ri, rar = D.RAR[ri];
    const s = S(), c = G.calc(), val = G.valueOf(item, c);
    cardOpen = true; down = false;
    PA.Audio.play('catch', ri);
    const spr = PA.fishSprite(f, item.mut);
    const zi = item.size ? D.MI[item.size] : null, tier = zi ? zi.tier : -1;
    const avail = Math.max(110, Math.min(210, window.innerHeight * 0.32));
    const sc = Math.max(1, Math.min(6, Math.floor(Math.min(270 / spr.w, avail / spr.h))));
    const vis = zi ? (zi.sc < 1 ? 0.72 : Math.min(1.18, 1 + (zi.sc - 1) * 0.28)) : 1;
    const cv = h('canvas', { width: spr.w * 4, height: spr.h * 4, style: `width:${spr.w * sc}px;height:${spr.h * sc}px;${vis !== 1 ? `transform:scale(${vis})` : ''}` });
    const cx = cv.getContext('2d'); let fi = 0;
    const draw = () => { cx.clearRect(0, 0, spr.w * 4, spr.h * 4); const fr = spr.frames[fi++ % spr.frames.length]; cx.imageSmoothingEnabled = !fr.img; cx.drawImage(PA.hdSprite ? PA.hdSprite(fr) : fr, 0, 0, spr.w * 4, spr.h * 4); };
    draw(); clearInterval(cardTimer); cardTimer = setInterval(draw, 150);
    const prism = !!rar.prism, big = ri >= 6;
    const mutEl = [item.mut && D.MI[item.mut], item.size && D.MI[item.size]].filter(Boolean);
    const odds = ri > 0 && item.odds ? 'Peluang  ' + U.oddsText(item.odds) : '';
    const badges = h('div', { class: 'badges' },
      info.isNew && h('span', { class: 'badge' }, 'BARU!'),
      info.rec && !info.isNew && h('span', { class: 'badge r' }, 'REKOR BERAT'),
      info.target && h('span', { class: 'badge t' }, 'INCARAN +100% XP'),
      mutEl.map((m) => h('span', { class: 'badge m', style: m.tier != null ? `background:${m.col}` : '' }, m.name.toUpperCase())),
      info.newMut && info.newMut.length && !info.isNew ? h('span', { class: 'badge' }, 'MUTASI BARU') : null);
    const keepBtn = h('button', { class: 'btn ok', onclick: () => { const ok = G.keep(item); if (!ok) U.toast('Tas penuh, ikan dijual', 'warn'); PA.Audio.play(ok ? 'click' : 'sell'); nextCard(); hud(true); } }, 'Simpan');
    const sellBtn = h('button', { class: 'btn cta', onclick: () => { const v = G.sell(item, true); G.checkAch(); PA.Audio.play('sell'); U.toast('+' + fmt(v) + ' koin', 'good'); nextCard(); hud(true); } }, 'Jual ', U.coin(val));
    const stageH = Math.max(Math.min(152, window.innerHeight * 0.3), spr.h * sc * Math.min(vis, 1.1) + 24);
    const card = h('div', { class: 'cc px' + (prism ? ' prismc' : big ? ' big-rar' : ''), style: `--rc:${rar.color}` },
      h('div', { class: 'banner' + (prism ? ' prism' : ''), style: prism ? '' : `background:${rar.color}` }, rar.name.toUpperCase() + (ri === 10 ? ' ★★★' : ri === 9 ? ' ★★' : '')),
      h('div', { class: 'odds' }, odds),
      h('div', { class: 'stage', style: `height:${stageH}px` }, cv),
      h('h3', { class: prism ? 'txt-prism' : '', style: prism ? '' : `color:${rar.color}` }, f.name),
      badges,
      h('div', { class: 'stats' },
        h('div', null, h('span', null, 'Berat & panjang'), PA.fmtKg(item.kg) + ' (' + String(G.lenCm(item.kg)).replace('.', ',') + ' cm)'),
        h('div', null, h('span', null, 'Nilai'), U.coin(val)),
        h('div', null, h('span', null, 'XP'), '+' + fmt(info.xp)),
        h('div', null, h('span', null, 'Lokasi'), G.locOf().name)),
      mutEl.length ? h('div', { class: 'desc' }, mutEl.map((m) => m.name + ': ' + m.d).join(' ')) : (ri >= 3 ? h('div', { class: 'desc' }, f.desc) : null),
      h('div', { class: 'xprow' }, h('span', null, 'Lv ' + s.lvl + ' · '), h('b', null, '+' + fmt(info.xp) + ' xp' + (info.target ? ' (+100%)' : '')), h('div', { class: 'xpbar' }, h('i', { style: 'width:' + (s.lvl >= D.MAX_LV ? 100 : Math.min(100, (s.xp / D.xpNeed(s.lvl)) * 100)).toFixed(0) + '%' }))),
      h('div', { class: 'btns' }, sellBtn, keepBtn, h('button', { class: 'btn', 'aria-label': 'Bagikan', onclick: () => { const t = `Aku dapat ${item.mut && D.MI[item.mut] ? D.MI[item.mut].name + ' ' : ''}${f.name} (${rar.name}) ${PA.fmtKg(item.kg)} di RaDelWish MANIA!`; if (navigator.share) navigator.share({ text: t }).catch(() => {}); else { try { navigator.clipboard.writeText(t); U.toast('Teks disalin', 'good'); } catch (e) { U.toast(t, ''); } } } }, 'Bagikan')),
      h('div', { class: 'small dim', style: 'text-align:center;margin-top:.35rem;font-size:.68rem' }, 'Tap di mana saja untuk simpan & tutup'));
    const box = $('card'); box.innerHTML = ''; box.hidden = false; box.appendChild(card);
    let closedByTap = false; const shownAt = Date.now();
    box.onclick = (e) => {
      if (closedByTap || !cardOpen || Date.now() - shownAt < 700) return;
      if (e.target && e.target.closest('button')) return;
      closedByTap = true;
      const ok = G.keep(item);
      if (!ok) U.toast('Tas penuh, ikan dijual', 'warn');
      PA.Audio.play(ok ? 'click' : 'sell');
      box.onclick = null;
      nextCard(); hud(true);
    };
    PA.Render.burst(ri, ...Object.values(PA.Render.catchPoint()));
    // notif GIANT / ULTRA GIANT / KOLOSAL / GIGANTIC dihapus — hanya tampil notif pendapatan ikan Eternal ke atas
    if (ri >= 8 && U.showFishBanner) {
      U.showFishBanner(S().name || 'Pemancing', f, item.kg);
    }
    if (ri >= 9) {
      const fl = $('flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
      document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 1600);
      const tx = h('div', { class: 'legend-txt' + (prism ? ' pr' : ''), style: prism ? '' : 'color:' + rar.color }, ri === 10 ? f.name + '!!!' : 'ADMIN!!');
      document.body.appendChild(tx); setTimeout(() => tx.remove(), 2700);
      vib([200, 80, 200, 80, 400]);
    } else if (ri >= 6) vib([120, 60, 120]);
  }

  /* ---------- tutorial ---------- */
  const TUT = [
    ['Selamat datang di RaDelWish MANIA!', 'Pulau ini bisa kamu jelajahi bebas. Gerakkan analog kiri (atau W A S D) untuk berjalan.'],
    ['Bidik & lempar', 'Tahan tombol MANCING, geser jarimu ke arah air, lalu lepas saat garis putih di zona emas. Makin kuat, makin jauh. Ketuk ✕ untuk batal.'],
    ['Tunggu & angkat', 'Saat pelampung bergoyang dan muncul tanda seru, tekan ANGKAT! lalu tahan untuk menarik ikan.'],
    ['Bangunan & rahasia', 'Dekati Toko, Rumah Akuarium, Salon & Lemari, dan Kuil Skill lalu tekan tombol AKSI. Ada 3 spot rahasia untuk ikan di atas Eternal.'],
    ['Nama setiap tombol', 'Tekan tombol ? kapan saja untuk melihat fungsi semua tombol. Selamat memancing!'],
  ];
  function tutorial(step) {
    step = step || 0;
    const t = $('tut'); t.innerHTML = ''; t.hidden = false;
    if (step >= TUT.length) { t.hidden = true; S().seenTut = true; G.save(); return; }
    t.appendChild(h('div', { class: 'dlgbox px' }, h('h3', { style: 'margin:.1rem 0 .4rem' }, TUT[step][0]), h('p', null, TUT[step][1]),
      h('div', { class: 'btns' }, step ? h('button', { class: 'btn', onclick: () => tutorial(step - 1) }, 'Kembali') : h('button', { class: 'btn', onclick: () => tutorial(99) }, 'Lewati'), h('button', { class: 'btn cta', onclick: () => { PA.Audio.play('click'); tutorial(step + 1); } }, step === TUT.length - 1 ? 'Mulai!' : 'Lanjut'))));
  }
  U.tutorial = () => tutorial(0);
  /* NPC Pemandu: daftar langkah pemula, centangnya dihitung dari progres asli pemain */
  U.guide = function () {
    const st = S().stats || {}, dex = Object.keys(S().dex || {}).length;
    const L = [['Lempar kail pertamamu', st.casts >= 1, 'Tahan tombol MANCING, geser ke arah air, lalu lepas.'],
      ['Tangkap seekor ikan', st.catches >= 1, 'Saat tanda seru muncul, tekan ANGKAT! dan tahan untuk menarik.'],
      ['Jual ikan di Toko', st.earned > 0, 'Dekati Toko, tekan AKSI, lalu jual ikan dari tas.'],
      ['Tangkap 5 jenis ikan', dex >= 5, 'Coba umpan dan spot berbeda supaya jenisnya beragam.'],
      ['Beli joran yang lebih bagus', (S().rods || []).length > 1, 'Joran kuat lebih cepat menarik ikan besar.']];
    const nx = L.find((r) => !r[1]), t = $('tut'); t.innerHTML = ''; t.hidden = false;
    t.appendChild(h('div', { class: 'dlgbox px' }, h('h3', { style: 'margin:.1rem 0 .4rem' }, 'Pemandu: langkah pemula'),
      ...L.map((r) => h('p', { style: 'margin:.15rem 0' }, (r[1] ? '✔ ' : '◻ ') + r[0])),
      h('p', { style: 'margin:.5rem 0 .2rem;opacity:.85' }, nx ? 'Selanjutnya: ' + nx[2] : 'Semua langkah selesai. Coba Dungeon dari Peta Dunia!'),
      h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => tutorial(0) }, 'Ulangi panduan'), h('button', { class: 'btn cta', onclick: () => { t.hidden = true; } }, 'Tutup'))));
  };

  /* ---------- reset / muat ulang ---------- */
  U.afterReset = function () {
    G.fs.item = null; G.fs.reel = null; G.setState('idle');
    G.ensureQuests(); applySettings(); Play.resetPos(); PA.Render.reset(); lastCharId = ''; PA.Hud.reset(); PA.Hud.applyAll(); hud(true);
  };
  function applySettings() {
    const set = S().set;
    document.body.classList.toggle('comfort', !!set.comfort);
    document.body.dataset.gfx = set.gfx || 'med';
    PA.Hud.applySettings(); applyAudio(); soundIcon();
  }
  G.on('reset', () => { applySettings(); });

  /* ---------- loop ---------- */
  function step(dt) {
    if (PA.Dungeon && PA.Dungeon.active) return; /* dungeon punya layar & loop sendiri */
    /* layar voice room menutup dunia dan menjeda game seperti membuka menu */
    const modal = U.isOpen() || voiceOpen();
    if (!modal) {
      if (G.fs.st === 'reel') G.setHold(down);
      G.update(dt);
    }
    updateInput();
    Play.update(dt, !blocked() && !modal);
    if (!(Play.sail && Play.sail.cover) && !voiceOpen()) PA.Render.frame(dt); /* layar penuh animasi kapal / voice menutup dunia: hemat tenaga */
    hudT += dt; saveT += dt;
    if (hudT > 0.09) { hudT = 0; hud(false); }
    if (saveT > 10) { saveT = 0; savePos(); G.save(); }
    flyHud();
  }
  function flyHud() {
    const b = $('fly'), show = Play.mode === 'world' && G.fs.st === 'idle' && !Play.sail && (Play.P.fly || Play.hasWings()), t = Play.P.fly ? 'DARAT' : 'TERBANG';
    if (b.hidden === show) b.hidden = !show;
    if (b.textContent !== t) b.textContent = t;
  }
  function savePos() { if (Play.mode !== 'world') return; const q = Play.P, f = q.fly; S().pos = { x: Math.round(f ? q.gx : q.x), y: Math.round(f ? q.gy : q.y) }; }

  function startGame() {
    const sp = $('splash'); if (!sp || sp.classList.contains('out')) return;
    PA.Audio.init(); PA.Audio.resume(); startMusicOnce();
    sp.classList.add('out'); setTimeout(() => { if (sp.parentNode) sp.remove(); }, 450);
    if (!S().seenTut) setTimeout(() => tutorial(0), 500);
    avMigNote(); skillMigNote();
  }
  function avMigNote() { // sekali saja, setelah save lama (avatar anime) dipindah ke avatar cowok/cewek
    if (!S().avMig) return;
    S().avMig = 0; G.save();
    setTimeout(() => U.toast('Avatar anime diganti avatar cowok/cewek. Kamu dapat 4 item imut di Lemari!', 'good'), 1200);
  }
  function skillMigNote() { // sekali saja untuk simpanan lama: kabari apa yang dikembalikan
    const m = S().mig2; if (!m || m.seen) return;
    const got = [m.sp && m.sp + ' poin skill', m.gems && m.gems + ' RDW Gems (dari bintang)', m.coins && PA.fmtFull(m.coins) + ' koin (dari skin joran)'].filter(Boolean);
    setTimeout(() => { m.seen = true; G.save(); U.ask('Update besar: skill sekarang berbentuk pohon; auto-mancing, rebirth, dan skin joran dihapus.\nDikembalikan: ' + got.join(', ') + '.', null, { yes: 'Oke', noCancel: true }); }, 1500);
  }
  function boot() {
    G.load(); G.ensureQuests();
    Play.init();
    PA.Render.init($('scene'));
    $('coinimg').src = PA.iconURL('coin'); $('gemimg').src = PA.iconURL('gem');
    $('btn-set').firstChild.src = PA.iconURL('gear');
    $('btn-net').firstChild.src = PA.iconURL('users');
    PA.Hud.init(); bindInput(); applySettings();
    PA.Cloud.init();
    PA.MP.init();
    hud(true);
    const pend = G.aqPending();
    if (pend > 0) setTimeout(() => U.toast(`Akuarium menghasilkan ${fmt(pend)} koin. Ambil di menu Akuarium.`, 'warn'), 800);
    const sp = $('splash');
    if (sp && !/nosplash/.test(location.search)) {
      $('splash-go').addEventListener('click', startGame);
      window.addEventListener('keydown', (e) => { if ($('splash') && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); startGame(); } });
    } else { if (sp) sp.remove(); if (!S().seenTut) setTimeout(() => tutorial(0), 600); avMigNote(); skillMigNote(); }
    document.addEventListener('visibilitychange', () => { if (document.hidden) { savePos(); G.save(); down = false; } });
    window.addEventListener('pagehide', () => { savePos(); G.save(); });
    let last = performance.now();
    function loop(t) {
      if (document.hidden) { last = t; requestAnimationFrame(loop); return; }
      let cap = PA.Perf ? PA.Perf.fpsCap() : (S().set.fps || 60);
      if (PA.Voice && PA.Voice.room() && cap > 45) cap = 45; /* sisakan tenaga HP untuk suara supaya tidak patah-patah */
      if (cap < 90 && t - last < 1000 / cap - 3) { requestAnimationFrame(loop); return; }
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); if (PA.Perf) { PA.Perf.feed(t - last); PA.Perf.tick(dt); } last = t; try { step(dt); } catch (e) { console.error(e); } requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    if (!window.PA_NO_SW) { try { if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) { const had = !!navigator.serviceWorker.controller; let done = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || done) return; done = true; try { G.save(); U.toast('Versi baru terpasang. Memuat ulang…', 'good'); } catch (e) { /* abaikan */ } setTimeout(() => location.reload(), 1800); }); navigator.serviceWorker.register('sw.js').catch(() => {}); } } catch (e) { /* tanpa service worker */ } }
    window.PAGAME = { G, D, U, Play, Render: PA.Render, World: PA.World };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  /* ---------- Setup Profil & Avatar Awal + Upload Foto Profil (96x96 WebP/JPEG kecil) ---------- */
  U.openProfileSetup = function () {
    const s = S();
    if ($('ppsetup')) return;
    let pickChar = (s.char === 'cowok' || s.char === 'cewek') ? s.char : 'cewek';
    let pickPfp = s.pfp || '';
    const nameIn = h('input', { class: 'pp-in', type: 'text', maxlength: 18, value: s.name || 'Pemancing', placeholder: 'Nama pemain…' });
    const bioIn = h('input', { class: 'pp-in', type: 'text', maxlength: 60, value: s.bio || '', placeholder: 'Bio singkat (opsional)…' });
    const pfpPrev = h('img', { class: 'pp-prev', src: pickPfp || PA.portraitURL(pickChar), alt: 'preview' });
    const avPrev = h('canvas', { width: 48, height: 48, class: 'pp-avcv' });
    const drawAv = () => {
      const cx = avPrev.getContext('2d'); cx.clearRect(0, 0, 48, 48);
      cx.imageSmoothingEnabled = false;
      try { cx.drawImage(PA.charPortrait(pickChar), 0, 0, 22, 20, 4, 4, 40, 38); } catch (e) { /* abaikan */ }
      if (!pickPfp) pfpPrev.src = PA.portraitURL(pickChar);
    };
    drawAv();
    const fileIn = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        const im = new Image();
        im.onload = () => {
          const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96;
          const cx = cv.getContext('2d');
          const m = Math.min(im.width, im.height);
          cx.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 96, 96);
          pickPfp = cv.toDataURL('image/jpeg', 0.72);
          pfpPrev.src = pickPfp;
          U.toast('Foto profil siap dipakai!', 'good');
        };
        im.src = rd.result;
      };
      rd.readAsDataURL(f);
    } });
    const btnF = h('button', { class: 'btn' + (pickChar === 'cewek' ? ' on' : ''), onclick: () => { pickChar = 'cewek'; btnF.classList.add('on'); btnM.classList.remove('on'); drawAv(); } }, 'Cewek (Biru)');
    const btnM = h('button', { class: 'btn' + (pickChar === 'cowok' ? ' on' : ''), onclick: () => { pickChar = 'cowok'; btnM.classList.add('on'); btnF.classList.remove('on'); drawAv(); } }, 'Cowok');
    const save = () => {
      s.name = (nameIn.value || 'Pemancing').trim().slice(0, 18) || 'Pemancing';
      s.bio = (bioIn.value || '').trim().slice(0, 60);
      s.char = pickChar;
      s.pfp = pickPfp;
      s.onboarded = 1;
      lastCharId = '';
      G.save();
      if ($('pname')) $('pname').textContent = s.name;
      hud(true);
      const ov = $('ppsetup'); if (ov) ov.remove();
      PA.Audio.play('unlock');
      U.toast('Profil tersimpan!', 'good');
    };
    const box = h('div', { id: 'ppsetup', class: 'pp-ov' },
      h('div', { class: 'pp-card px' },
        h('h3', null, 'Buat Profil & Avatar'),
        h('div', { class: 'pp-top' },
          h('div', { class: 'pp-pfpwrap' }, pfpPrev, h('button', { class: 'btn sm', onclick: () => fileIn.click() }, 'Upload Foto'), h('button', { class: 'btn sm', onclick: () => { pickPfp = ''; fileIn.value = ''; drawAv(); } }, 'Hapus foto'), fileIn),
          h('div', { class: 'pp-avwrap' }, avPrev, h('div', { class: 'pp-avbtns' }, btnF, btnM))),
        h('label', { class: 'pp-lbl' }, 'Nama Pemain', nameIn),
        h('label', { class: 'pp-lbl' }, 'Bio Singkat', bioIn),
        h('div', { class: 'pp-foot' },
          s.onboarded ? h('button', { class: 'btn', onclick: () => $('ppsetup').remove() }, 'Batal') : null,
          h('button', { class: 'btn cta', onclick: save }, s.onboarded ? 'Simpan Profil' : 'Mulai Main!'))));
    document.body.appendChild(box);
  };
  window.addEventListener('load', () => {
    const t = setInterval(() => { try { if ($('splash') || !S()) return; clearInterval(t); if (!S().onboarded) U.openProfileSetup(); } catch (e) { clearInterval(t); } }, 1400); // tunggu layar judul ditutup
  });
})();