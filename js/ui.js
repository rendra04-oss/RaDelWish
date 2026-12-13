'use strict';
/* ============================================================
   RADELWISH MANIA — HUD, input, kartu tangkapan, tutorial, loop utama
   ============================================================ */
(function () {
  const G = PA.G, D = PA.D, U = PA.UI, h = U.h, $ = U.$, fmt = PA.fmt;
  const S = () => G.state;
  let down = false, cardOpen = false, cardQueue = [], autoT = 0, tickT = 0, hudT = 0, saveT = 0, castCount = 0;

  /* ---------- HUD ---------- */
  const cache = {};
  const setText = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } };
  const setSrc = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).src = v; } };

  function buildDock() {
    const dock = $('dock'); dock.innerHTML = '';
    U.TABS.filter((t) => t.id !== 'atur').forEach((t) => {
      const b = h('button', { class: 'btn dk', 'data-t': t.id, 'aria-label': t.n, title: t.n, onclick: () => { U.open(t.id); } }, h('img', { src: PA.iconURL(t.i), alt: '' }), h('em', { style: 'display:none' }));
      dock.appendChild(b);
    });
  }

  function hud(force) {
    const s = S(), fs = G.fs, rod = G.rodOf(), loc = G.locOf(), bait = G.baitOf();
    if (force) for (const k in cache) delete cache[k];
    setText('lv', String(s.lvl));
    setText('title', s.name + ' · ' + D.titleOf(s.lvl));
    const need = D.xpNeed(s.lvl);
    const pct = s.lvl >= D.MAX_LV ? 100 : Math.min(100, (s.xp / need) * 100);
    const fill = $('xpfill'); const w = pct.toFixed(1) + '%'; if (cache.xpw !== w) { cache.xpw = w; fill.style.width = w; }
    setText('xptxt', s.lvl >= D.MAX_LV ? 'MAX' : fmt(s.xp) + '/' + fmt(need));
    setText('coinn', PA.fmtFull(s.coins));
    setText('locname', loc.name);
    setText('clock', G.fmtClock());
    setSrc('wicon', PA.iconURL(G.env.weather === 'rain' ? 'rain' : G.isNight() ? 'moon' : 'sun'));
    // chip joran & umpan
    const rc = $('rodchip');
    setSrc('rodimg', (cache.rodimg = PA.rodURL(rod)));
    rc.querySelector('img').src = PA.rodURL(rod);
    setChip(rc, rod.name, '⚡ ×' + rod.p + ' · ' + rod.eff);
    const bc = $('baitchip');
    bc.querySelector('img').src = bait ? PA.baitURL(bait.id) : PA.iconURL('worm');
    setChip(bc, bait ? bait.name : 'Tanpa umpan', bait ? '×' + s.baits[bait.id] : 'Beli di Toko');
    // badge dock
    const badges = { tas: s.bag.length >= G.bagCap() ? '!' : 0, skill: s.sp, misi: U.claimable(), akuarium: G.aqPending() > 0 ? '$' : 0 };
    document.querySelectorAll('#dock .dk').forEach((b) => {
      const v = badges[b.dataset.t], em = b.querySelector('em'), t = v ? String(v > 99 ? '99+' : v) : '';
      if (em.textContent !== t) { em.textContent = t; em.style.display = t ? '' : 'none'; }
    });
    // tombol aksi + status
    const st = fs.st;
    const labels = { idle: ['LEMPAR', 'tahan & lepas'], charge: ['LEPAS!', 'zona emas'], cast: ['…', ''], wait: ['TUNGGU', 'sabar ya'], bite: ['ANGKAT!', 'sekarang!'], reel: ['TARIK', 'tahan'], result: ['…', ''] };
    const lb = labels[st] || labels.idle;
    const act = $('act');
    if (act.dataset.s !== st) { act.dataset.s = st; document.body.dataset.s = st; }
    const key = lb[0] + lb[1] + (fs.auto ? 'A' : '');
    if (cache.act !== key) { cache.act = key; act.innerHTML = ''; act.append(fs.auto && st === 'idle' ? 'AUTO' : lb[0], lb[1] && h('small', null, fs.auto ? 'aktif' : lb[1])); }
    let msg = '';
    if (fs.auto && st !== 'bite') msg = st === 'reel' ? 'Auto menarik…' : st === 'wait' ? 'Auto menunggu gigitan…' : 'Auto memancing aktif';
    else msg = { idle: castCount < 3 ? 'Tahan LEMPAR, lepas di zona emas' : 'Siap memancing', charge: 'Lepas di zona emas!', cast: '', wait: 'Menunggu gigitan…', bite: 'ANGKAT!!', reel: 'Tahan untuk menaikkan zona hijau', result: '' }[st] || '';
    if (st === 'idle' && !bait && !fs.auto) msg += ' (tanpa umpan)';
    setText('status', msg);
    const stat = $('status');
    stat.style.display = msg ? '' : 'none';
    stat.classList.toggle('alert', st === 'bite');
    const pw = $('power'); const showP = st === 'charge';
    pw.style.display = showP ? 'block' : 'none';
    if (showP) { pw.querySelector('.fill').style.width = (fs.power * 100).toFixed(1) + '%'; pw.querySelector('.mark').style.left = `calc(${(fs.power * 100).toFixed(1)}% - 2px)`; }
    // tombol auto
    const au = $('auto'); const has = G.skill('auto') > 0;
    au.style.display = has ? '' : 'none'; au.classList.toggle('on', !!fs.auto);
  }
  function setChip(el, name, sub) {
    const b = el.querySelector('b'), sp = el.querySelector('.t span');
    if (b.textContent !== name) b.textContent = name;
    if (sp.textContent !== sub) sp.textContent = sub;
  }
  U.hud = hud;

  /* ---------- aksi memancing ---------- */
  function press() {
    PA.Audio.init(); PA.Audio.resume(); startMusicOnce();
    if (U.isOpen() || cardOpen || !$('dlg').hidden || !$('tut').hidden || $('splash')) return;
    down = true;
    const fs = G.fs;
    if (fs.auto) return;
    if (fs.st === 'idle') { if (G.beginCharge()) PA.Audio.play('charge'); }
    else if (fs.st === 'bite') G.hook();
  }
  function release() {
    if (!down) return; down = false;
    const fs = G.fs;
    if (fs.st === 'charge') { const p = fs.power; G.releaseCast(); castCount++; PA.Audio.play('cast'); if (fs.perfect) { PA.Audio.play('perfect'); U.toast('PERFECT CAST!  Luck +10%', 'good'); } else if (p < 0.2) U.toast('Lemparan pendek', ''); }
  }
  let musicOn = false;
  function startMusicOnce() { if (musicOn) return; musicOn = true; applyAudio(); PA.Audio.startMusic(); }
  function applyAudio() { const set = S().set; PA.Audio.setMusic(set.mute ? 0 : set.music); PA.Audio.setSfx(set.mute ? 0 : set.sfx); }

  function bindInput() {
    const act = $('act'), sc = $('scene');
    const on = (el, ev, fn) => el.addEventListener(ev, fn, { passive: false });
    on(act, 'pointerdown', (e) => { e.preventDefault(); act.classList.add('held'); try { act.setPointerCapture(e.pointerId); } catch (x) { /* abaikan */ } press(); });
    ['pointerup', 'pointercancel'].forEach((ev) => on(act, ev, (e) => { act.classList.remove('held'); release(); }));
    on(sc, 'pointerdown', (e) => { e.preventDefault(); press(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => on(sc, ev, () => release()));
    window.addEventListener('blur', () => { down = false; });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (!$('dlg').hidden) { $('dlg').hidden = true; return; } if (U.isOpen()) U.close(); return; }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (e.target && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName) && e.target.id !== 'act') return;
        e.preventDefault(); if (!e.repeat) { $('act').classList.add('held'); press(); }
      }
      if (!U.isOpen() && !cardOpen) {
        const map = { KeyT: 'toko', KeyB: 'tas', KeyI: 'indeks', KeyK: 'skill', KeyM: 'peta', KeyQ: 'misi', KeyA: 'akuarium', KeyO: 'online' };
        if (map[e.code] && !e.ctrlKey && !e.metaKey) U.open(map[e.code]);
      }
    });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') { $('act').classList.remove('held'); release(); } });
    $('auto').addEventListener('click', () => {
      if (!G.skill('auto')) return;
      G.fs.auto = !G.fs.auto; PA.Audio.play('click'); U.toast(G.fs.auto ? 'Auto mancing: AKTIF' : 'Auto mancing: mati', G.fs.auto ? 'good' : '');
      if (!G.fs.auto) G.fs.autoWait = 0;
      hud(true);
    });
    $('btn-net').addEventListener('click', () => { PA.Audio.init(); U.open('online'); });
    $('rodchip').addEventListener('click', () => U.open('toko', { sub: 'joran' }));
    $('baitchip').addEventListener('click', () => U.open('toko', { sub: 'umpan' }));
    $('locchip').addEventListener('click', () => U.open('peta'));
    $('btn-set').addEventListener('click', () => U.open('atur'));
    $('btn-sound').addEventListener('click', () => { const set = S().set; set.mute = !set.mute; applyAudio(); soundIcon(); PA.Audio.play('click'); G.save(); });
    $('mclose').addEventListener('click', () => U.close());
    $('modal').addEventListener('pointerdown', (e) => { if (e.target === $('modal')) U.close(); });
  }
  function soundIcon() { $('btn-sound').firstChild.src = PA.iconURL(S().set.mute ? 'eyeoff' : 'sound'); }

  /* ---------- peristiwa game ---------- */
  function vib(ms) { if (S().set.vibrate && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* abaikan */ } }
  G.on('bite', () => { PA.Audio.play('bite'); vib([60, 40, 60]); });
  G.on('escape', (why) => { PA.Audio.play('escape'); U.toast(why === 'late' ? 'Terlambat! Ikan kabur.' : 'Ikan lepas…', 'bad'); });
  G.on('tick', () => { const t = performance.now(); if (t - tickT > 130) { tickT = t; PA.Audio.play('tick'); } });
  G.on('level', (lv) => { PA.Audio.play('level'); U.toast(`LEVEL NAIK! Lv ${lv} · +poin skill`, 'good'); });
  G.on('ach', (a) => { PA.Audio.play('unlock'); U.toast('Pencapaian: ' + a.n, 'warn'); });
  G.on('baitOut', (b) => U.toast(b.name + ' habis!', 'warn'));
  G.on('weather', (w) => U.toast(w === 'rain' ? 'Hujan turun… Luck +5%, gigitan +10%' : 'Hujan reda', ''));
  G.on('loc', (id) => { PA.Audio.setLoc(D.LOCS.indexOf(D.LI[id])); U.toast('Tiba di ' + D.LI[id].name, ''); hud(true); });
  G.on('baitOut', () => hud(true));

  G.on('catch', (results) => {
    PA.Render.startCatch(results[0].item);
    const queue = [];
    results.forEach((r) => {
      const { item, info } = r, f = D.FI[item.id], ri = f.ri, set = S().set;
      const mutated = !!(item.mut || item.size);
      const forceCard = ri >= 5 || (ri >= 3 && (mutated || info.isNew));
      const autoMode = G.fs.auto;
      if (!forceCard && (autoMode || (set.skipCard && ri < 3 && !info.isNew && !mutated))) { autoHandle(item, info); return; }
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
    const avail = Math.max(110, Math.min(210, window.innerHeight * 0.32));
    const sc = Math.max(1, Math.min(6, Math.floor(Math.min(270 / spr.w, avail / spr.h))));
    const cv = h('canvas', { width: spr.w, height: spr.h, style: `width:${spr.w * sc}px;height:${spr.h * sc}px;${item.size === 'giant' ? 'transform:scale(1.15)' : item.size === 'tiny' ? 'transform:scale(.72)' : ''}` });
    const cx = cv.getContext('2d'); let fi = 0;
    const draw = () => { cx.clearRect(0, 0, spr.w, spr.h); cx.drawImage(spr.frames[fi++ % spr.frames.length], 0, 0); };
    draw(); clearInterval(cardTimer); cardTimer = setInterval(draw, 150);
    const prism = !!rar.prism, big = ri >= 6;
    const mutEl = [item.mut && D.MI[item.mut], item.size && D.MI[item.size]].filter(Boolean);
    const odds = ri > 0 && item.odds ? 'Peluang  ' + U.oddsText(item.odds) : '';
    const badges = h('div', { class: 'badges' },
      info.isNew && h('span', { class: 'badge' }, 'BARU!'),
      info.rec && !info.isNew && h('span', { class: 'badge r' }, 'REKOR BERAT'),
      mutEl.map((m) => h('span', { class: 'badge m' }, m.name.toUpperCase())),
      info.newMut && info.newMut.length && !info.isNew ? h('span', { class: 'badge' }, 'MUTASI BARU') : null);
    const keepBtn = h('button', { class: 'btn ok', onclick: () => { const ok = G.keep(item); if (!ok) U.toast('Tas penuh, ikan dijual', 'warn'); PA.Audio.play(ok ? 'click' : 'sell'); nextCard(); hud(true); } }, 'Simpan');
    const sellBtn = h('button', { class: 'btn cta', onclick: () => { const v = G.sell(item, true); G.checkAch(); PA.Audio.play('sell'); U.toast('+' + fmt(v) + ' koin', 'good'); nextCard(); hud(true); } }, 'Jual ', U.coin(val));
    const stageH = Math.max(Math.min(152, window.innerHeight * 0.3), spr.h * sc + 24);
    const card = h('div', { class: 'cc px' + (prism ? ' prismc' : big ? ' big-rar' : ''), style: `--rc:${rar.color}` },
      h('div', { class: 'banner' + (prism ? ' prism' : ''), style: prism ? '' : `background:${rar.color}` }, rar.name.toUpperCase() + (ri === 10 ? ' ★★★' : ri === 9 ? ' ★★' : '')),
      h('div', { class: 'odds' }, odds),
      h('div', { class: 'stage', style: `height:${stageH}px` }, cv),
      h('h3', { class: prism ? 'txt-prism' : '', style: prism ? '' : `color:${rar.color}` }, f.name),
      badges,
      h('div', { class: 'stats' },
        h('div', null, h('span', null, 'Berat'), PA.fmtKg(item.kg)),
        h('div', null, h('span', null, 'Nilai'), U.coin(val)),
        h('div', null, h('span', null, 'XP'), '+' + fmt(info.xp)),
        h('div', null, h('span', null, 'Lokasi'), G.locOf().name)),
      mutEl.length ? h('div', { class: 'desc' }, mutEl.map((m) => m.name + ': ' + m.d).join(' ')) : (ri >= 3 ? h('div', { class: 'desc' }, f.desc) : null),
      h('div', { class: 'btns' }, sellBtn, keepBtn));
    const box = $('card'); box.innerHTML = ''; box.hidden = false; box.appendChild(card);
    PA.Render.burst(ri, ...Object.values(PA.Render.catchPoint()));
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
    ['Selamat datang di RaDelWish MANIA!', 'Tahan tombol LEMPAR (atau layar), lalu lepas ketika garis putih berada di zona emas untuk Perfect Cast.'],
    ['Tunggu & angkat', 'Saat pelampung bergoyang dan muncul tanda seru, tekan ANGKAT! secepatnya sebelum ikan kabur.'],
    ['Tarik ikannya', 'Tahan layar agar zona hijau naik, lepas agar turun. Jaga ikan tetap di dalam zona hingga bar kemajuan penuh.'],
    ['Jual, beli, dan berkembang', 'Jual ikan di Tas, beli joran & umpan di Toko, kuasai skill, dan kejar ikan langka. Ada rarity di atas Eternal… ADMIN, dan yang paling langka: GREATEST.'],
  ];
  function tutorial(step) {
    step = step || 0;
    const t = $('tut'); t.innerHTML = ''; t.hidden = false;
    if (step >= TUT.length) { t.hidden = true; S().seenTut = true; G.save(); return; }
    t.appendChild(h('div', { class: 'dlgbox px' }, h('h3', { style: 'margin:.1rem 0 .4rem' }, TUT[step][0]), h('p', null, TUT[step][1]),
      h('div', { class: 'btns' }, step ? h('button', { class: 'btn', onclick: () => tutorial(step - 1) }, 'Kembali') : h('button', { class: 'btn', onclick: () => tutorial(99) }, 'Lewati'), h('button', { class: 'btn cta', onclick: () => { PA.Audio.play('click'); tutorial(step + 1); } }, step === TUT.length - 1 ? 'Mulai!' : 'Lanjut'))));
  }
  U.tutorial = () => tutorial(0);

  /* ---------- reset / muat ulang ---------- */
  U.afterReset = function () {
    G.fs.auto = false; G.fs.item = null; G.fs.reel = null; G.setState('idle');
    G.ensureQuests(); applySettings(); PA.Render.reset(); hud(true);
  };
  function applySettings() {
    const set = S().set;
    document.body.classList.toggle('comfort', !!set.comfort);
    applyAudio(); soundIcon();
  }
  G.on('reset', () => { applySettings(); });

  /* ---------- loop ---------- */
  function step(dt) {
    const modal = U.isOpen();
    if (!modal) {
      const fs = G.fs;
      if (fs.st === 'reel') G.setHold(down && !fs.auto);
      if (fs.auto && fs.st === 'idle' && !cardOpen) {
        autoT += dt;
        if (autoT > 0.8) { autoT = 0; if (G.beginCharge()) { fs.power = 0.82 + Math.random() * 0.11; G.releaseCast(); castCount++; PA.Audio.play('cast'); } }
      }
      G.update(dt);
    }
    PA.Render.frame(dt);
    hudT += dt; saveT += dt;
    if (hudT > 0.09) { hudT = 0; hud(false); }
    if (saveT > 10) { saveT = 0; G.save(); }
  }

  function startGame() {
    const sp = $('splash'); if (!sp || sp.classList.contains('out')) return;
    PA.Audio.init(); PA.Audio.resume(); startMusicOnce();
    sp.classList.add('out'); setTimeout(() => { if (sp.parentNode) sp.remove(); }, 450);
    if (!S().seenTut) setTimeout(() => tutorial(0), 500);
  }
  function boot() {
    G.load(); G.ensureQuests();
    const set = S().set;
    PA.Render.init($('scene'));
    $('coinimg').src = PA.iconURL('coin');
    $('btn-set').firstChild.src = PA.iconURL('gear');
    $('btn-net').firstChild.src = PA.iconURL('users');
    buildDock(); bindInput(); applySettings();
    PA.Cloud.init();
    PA.MP.init();
    hud(true);
    const pend = G.aqPending();
    if (pend > 0) setTimeout(() => U.toast(`Akuarium menghasilkan ${fmt(pend)} koin. Ambil di menu Akuarium.`, 'warn'), 800);
    const sp = $('splash');
    if (sp && !/nosplash/.test(location.search)) {
      $('splash-go').addEventListener('click', startGame);
      window.addEventListener('keydown', (e) => { if ($('splash') && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); startGame(); } });
    } else { if (sp) sp.remove(); if (!S().seenTut) setTimeout(() => tutorial(0), 600); }
    document.addEventListener('visibilitychange', () => { if (document.hidden) { G.save(); down = false; } });
    window.addEventListener('pagehide', () => G.save());
    let last = performance.now();
    function loop(t) { const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; try { step(dt); } catch (e) { console.error(e); } requestAnimationFrame(loop); }
    requestAnimationFrame(loop);
    if (!window.PA_NO_SW) { try { if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* tanpa service worker */ } }
    window.PAGAME = { G, D, U };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
