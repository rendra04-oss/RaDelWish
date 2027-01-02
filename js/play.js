'use strict';
/* ============================================================
   RADELWISH MANIA — PLAY: pemain di dunia terbuka (gerak, arah bidik,
   lempar ke air, interaksi, penemuan spot rahasia, animal pendamping)
   ============================================================ */
PA.Play = (function () {
  const G = PA.G, D = PA.D, Wd = PA.World, TS = Wd.TS;
  const S = () => G.state;
  const U = () => PA.UI;
  const P = { x: 0, y: 0, dir: 0, aim: Math.PI / 2, moving: false, wt: 0, step: 0, area: null, aimShow: 0 };
  const pet = { x: 0, y: 0, dir: 3, wt: 0, moving: false, hop: 0 };
  const inp = { mx: 0, my: 0, aimOn: false, ax: 0, ay: 0 };
  const Play = { P, pet, inp, mode: 'world', near: null, fade: null, sail: null, inited: false, speed: 54 };
  let areaT = 0, hidT = 0, saveT = 0, trail = [], doorCd = 0, doorLatch = null;
  const sceneOf = () => (Play.mode === 'aq' && PA.Aqua ? PA.Aqua : (Play.mode === 'int' && PA.Interior ? PA.Interior : Wd));

  /* arah 4 dari sudut */
  const dirOf = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(s) >= Math.abs(c) ? (s > 0 ? 0 : 1) : (c > 0 ? 3 : 2); };
  Play.dirOf = dirOf;

  Play.init = function () {
    const s = S();
    /* dunia diperluas (pulau kini di tengah laut 320×224): geser posisi simpanan lama sekali saja */
    if ((s.wv | 0) < 2) { if (s.pos && typeof s.pos.x === 'number' && typeof s.pos.y === 'number') s.pos = { x: s.pos.x + Wd.OX * TS, y: s.pos.y + Wd.OY * TS }; s.wv = 2; }
    Play.sail = null;
    Wd.load(s.map || 'pemula'); if (PA.Render && PA.Render.reloadWorld) PA.Render.reloadWorld();
    let px = Wd.spawn.x, py = Wd.spawn.y;
    if (s.pos && typeof s.pos.x === 'number' && typeof s.pos.y === 'number' && !Wd.boxBlocked(s.pos.x, s.pos.y)) { px = s.pos.x; py = s.pos.y; }
    P.x = px; P.y = py; P.dir = 0; P.aim = Math.PI / 2;
    pet.x = px - 18; pet.y = py - 4; trail = [];
    Play.mode = 'world'; Play.inited = true;
    const a = Wd.areaAt(P.x, P.y); P.area = a; G.area = a;
    PA.Audio.setLoc(Math.max(0, D.LOCS.indexOf(D.LI[a.loc] || D.LOCS[0])));
  };
  /* dipanggil setelah reset / impor save */
  Play.resetPos = function () { S().pos = null; Play.init(); };

  /* ---------- sudut bidik ---------- */
  Play.setAim = function (ang) { P.aim = ang; P.aimShow = 2.5; };
  Play.facingDir = () => dirOf(P.aim);

  /* ---------- gerak ---------- */
  function moveEnt(e, dx, dy) { return Play.mode === 'aq' && PA.Aqua ? PA.Aqua.move(e, dx, dy) : (Play.mode === 'int' && PA.Interior ? PA.Interior.move(e, dx, dy) : Wd.move(e, dx, dy, e.fly)); }
  Play.hasWings = () => { const s = S(), id = s.cos && s.cos.back; return !!(id && PA.Cosm && PA.Cosm.int.WINGS[id]); };
  const land = () => { P.fly = false; if (Wd.blockedAt(P.x, P.y) && P.gx != null) { P.x = P.gx; P.y = P.gy; } };
  Play.toggleFly = function () {
    if (P.fly) { if (Wd.blockedAt(P.x, P.y)) return 'blocked'; P.fly = false; return 'land'; }
    if (!Play.hasWings() || Play.mode !== 'world' || G.fs.st !== 'idle' || Play.fade || Play.sail) return 'no';
    PA.Audio.play('fly'); P.gx = P.x; P.gy = P.y; P.fly = true; Play.near = null; return 'fly';
  };
  Play.update = function (dt, canMove) {
    if (!Play.inited) return;
    const fs = G.fs;
    // fade layar (masuk / keluar ruangan, teleport)
    if (Play.fade) {
      const f = Play.fade; f.a += f.dir * dt * 3.6;
      if (f.dir > 0 && f.a >= 1) { f.a = 1; f.dir = -1; try { f.cb && f.cb(); } catch (e) { console.error(e); } }
      else if (f.dir < 0 && f.a <= 0) Play.fade = null;
    }
    let mx = inp.mx, my = inp.my, mag = Math.hypot(mx, my);
    if (P.fly && (!Play.hasWings() || Play.mode !== 'world' || Play.sail)) land();
    const free = canMove && fs.st === 'idle' && !Play.fade && !Play.sail;
    P.moving = false;
    if (free && mag > 0.02) {
      if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
      const sp = Play.speed * (P.fly ? 1.55 : 1) * (1 + Math.min(10, G.skill('lari')) * 0.12) * Math.min(1, 0.1 + mag * 1.05) * ({ rain: 0.95, snow: 0.94, storm: 0.9, heat: 0.97 }[G.env.weather] || 1);
      const dx = mx * sp * dt, dy = my * sp * dt * 0.92;
      if (moveEnt(P, dx, dy)) {
        P.moving = true; P.wt += dt;
        if (!inp.aimOn) { P.aim = Math.atan2(my, mx); }
        P.dir = Math.abs(my) > Math.abs(mx) * 0.9 ? (my > 0 ? 0 : 1) : (mx > 0 ? 3 : 2);
        P.step += Math.hypot(dx, dy);
      }
    }
    if (inp.aimOn && free) { P.aim = Math.atan2(inp.ay, inp.ax); P.aimShow = 2.5; }
    if (inp.aimOn || fs.st !== 'idle') P.dir = dirOf(P.aim); // bidik: badan selalu menghadap bidikan, boleh sambil berjalan (strafe)
    P.aimShow = Math.max(0, P.aimShow - dt);
    updatePet(dt);
    // interaksi real-time tiap frame agar tombol langsung hilang saat menjauh dari NPC
    if (doorCd > 0) doorCd = Math.max(0, doorCd - dt);
    if (Play.mode === 'world') {
      Play.near = P.fly ? null : Wd.nearestInter(P.x, P.y);
    } else if (Play.mode === 'int') {
      Play.near = PA.Interior ? PA.Interior.nearest(P.x, P.y) : null;
    } else {
      Play.near = PA.Aqua ? PA.Aqua.nearest(P.x, P.y) : null;
    }
    // Auto-masuk / auto-keluar lingkaran pintu tanpa mencet tombol
    if (!Play.near) doorLatch = null;
    else if (doorCd <= 0 && !Play.fade && !Play.sail && G.fs.st === 'idle' && !P.fly && doorLatch !== Play.near.id) {
      const n = Play.near, a = n.act;
      const isDoor = a === 'akuarium_room' || a === 'aq_exit' || a === 'int_exit' || a === 'guild' || (PA.Interior && PA.Interior.has(a));
      if (isDoor && Math.hypot(P.x - n.x, P.y - n.y) <= Math.max(11, (n.r || 16) - 2)) {
        doorLatch = n.id; doorCd = 0.9;
        Play.interact();
      }
    }
    // area + penemuan
    areaT += dt; hidT += dt; saveT += dt;
    if (areaT > 0.2) {
      areaT = 0;
      if (Play.mode === 'world') {
        const a = Wd.areaAt(P.x, P.y);
        if (!P.area || P.area.id !== a.id) { P.area = a; G.area = a; PA.Audio.setLoc(Math.max(0, D.LOCS.indexOf(D.LI[a.loc] || D.LOCS[0]))); G.emit('area', a); }
      } else if (Play.mode === 'int' && PA.Interior) {
        const cr = PA.Interior.current();
        if (!P.area || P.area.id !== 'int_' + cr.id) { P.area = G.area = { id: 'int_' + cr.id, name: cr.name, loc: 'danau' }; G.emit('area', P.area); }
      } else if (!P.area || P.area.id !== 'aq') {
        P.area = G.area = { id: 'aq', name: 'Rumah Akuarium', loc: 'danau' }; G.emit('area', P.area);
      }
    }
    if (hidT > 0.3 && Play.mode === 'world' && !Play.sail) { hidT = 0; checkHidden(); }
    if (saveT > 4 && Play.mode === 'world' && fs.st === 'idle' && !Play.sail) { saveT = 0; S().pos = { x: Math.round(P.fly ? P.gx : P.x), y: Math.round(P.fly ? P.gy : P.y) }; }
  };
  function updatePet(dt) {
    const sh = PA.petSheet && PA.petSheet(S().pet);
    const floats = sh && sh.floats;
    const bx = { 0: -20, 1: 20, 2: 21, 3: -21 }[P.dir], by = { 0: -9, 1: 7, 2: 2, 3: 2 }[P.dir]; /* cukup jauh supaya pet tidak menutupi badan */
    let tx = P.x + bx, ty = P.y + by + 3;
    const dx = tx - pet.x, dy = ty - pet.y, d = Math.hypot(dx, dy);
    pet.moving = false;
    if (d > 90) { pet.x = P.x + bx; pet.y = P.y + by; return; }
    if (d > 4) {
      const sp = Math.min(d * 4.2, 70) * dt, vx = dx / d * sp, vy = dy / d * sp;
      let mv = false;
      if (floats) { pet.x += vx; pet.y += vy; mv = true; }
      else {
        const o = { x: pet.x, y: pet.y };
        if (moveEnt(o, vx, 0)) { pet.x = o.x; mv = true; }
        const o2 = { x: pet.x, y: pet.y };
        if (moveEnt(o2, 0, vy)) { pet.y = o2.y; mv = true; }
      }
      pet.moving = mv;
      if (Math.abs(dx) > 0.4) pet.dir = dx > 0 ? 3 : 2;
      pet.wt += dt;
    } else pet.wt += dt * 0.25;
  }
  function checkHidden() {
    const h = Wd.checkHidden(P.x, P.y), s = S();
    if (!h || s.found[h.id]) return;
    s.found[h.id] = Date.now();
    if (D.LI[h.id] && !s.locs.includes(h.id)) s.locs.push(h.id);
    G.emit('found', h);
    G.save();
  }
  Play.scanHidden = checkHidden;
  /* pulau rahasia: butuh level yang cukup untuk memancing di perairannya (juga bila level turun karena Bangkit) */
  const isleGate = (x, y) => { const it = Wd.isleAt ? Wd.isleAt(x, y) : null; return it && S().lvl < it.lvl ? it : null; };

  /* ---------- melempar ke air ---------- */
  const reach = (power) => 20 + power * 78;
  Play.reach = reach;
  /* titik pendaratan untuk kekuatan tertentu; ok=false bila tak ada air di arah itu */
  Play.target = function (power) {
    if (Play.mode !== 'world') return { ok: false, msg: 'Tidak bisa memancing di dalam ruangan.' };
    const ct = Wd.castTarget(P.x, P.y - 1, P.aim, reach(power));
    let pt = null;
    if (ct.end.z) pt = ct.end; else if (ct.last) pt = ct.last;
    if (!pt) return { ok: false, msg: 'Tidak ada air ke arah itu. Putar bidikan ke air.', ex: ct.end };
    return { ok: true, x: pt.x, y: pt.y, zone: pt.z, ex: ct.end };
  };
  Play.canFishZone = function (z) {
    const s = S(), li = D.LI[z];
    if (!li) return { ok: false, msg: 'Perairan tidak dikenal.' };
    if (li.hidden && !s.found[z]) return { ok: false, msg: 'Perairan ini belum kamu temukan.' };
    if (!s.locs.includes(z)) return { ok: false, locked: true, li };
    if (s.lvl < li.lvl && li.hidden) return { ok: false, msg: 'Butuh Lv ' + li.lvl + ' untuk memancing di ' + li.name + '.' };
    return { ok: true, li };
  };
  /* tombol lepas: validasi lalu lempar. true bila benar-benar melempar */
  Play.releaseCast = function (silent) {
    const fs = G.fs; if (fs.st !== 'charge') return false;
    const tg = Play.target(fs.power);
    const fail = (m, kind) => { G.setState('idle'); if (!silent && m) U().toast(m, kind || 'bad'); return false; };
    if (!tg.ok) return fail(tg.msg);
    const ig = isleGate(tg.x, tg.y); if (ig) return fail('Butuh Lv ' + ig.lvl + ' untuk memancing di ' + ig.name + '.', 'warn');
    const cz = Play.canFishZone(tg.zone);
    if (!cz.ok) {
      if (cz.locked) {
        const li = cz.li, s = S();
        G.setState('idle');
        if (silent) return false;
        if ((li.hidden || (D.IL && D.IL[li.id])) && s.lvl < li.lvl) { U().toast(li.name + ' butuh Lv ' + li.lvl + '.', 'warn'); return false; }
        U().ask(`${li.name} masih terkunci.\nBuka sekarang seharga ${PA.fmtFull(li.cost)} koin?`, () => {
          const r = G.unlockLoc(li.id);
          if (r === 'ok') { PA.Audio.play('unlock'); U().toast(li.name + ' terbuka!', 'good'); G.save(); U().hud && U().hud(true); }
          else if (r === 'coin') U().toast('Koin belum cukup.', 'bad');
        }, { yes: 'Buka' });
        return false;
      }
      return fail(cz.msg, 'warn');
    }
    const s = S();
    if (s.loc !== tg.zone) { s.loc = tg.zone; G.emit('loc', tg.zone); }
    fs.cast = { x: tg.x, y: tg.y, zone: tg.zone, ang: P.aim, ox: P.x, oy: P.y };
    G.releaseCast();
    return true;
  };
  /* ---------- interaksi ---------- */
  Play.interact = function () {
    const n = Play.near; if (!n || Play.fade || Play.sail || G.fs.st !== 'idle') return false;
    const act = n.act;
    if (act === 'akuarium_room') { Play.enterAq(); return true; }
    if (act === 'aq_exit') { Play.exitAq(); return true; }
    if (act === 'int_exit') { Play.exitRoom(); return true; }
    if (Play.mode === 'world' && PA.Interior && PA.Interior.has(act)) { Play.enterRoom(act); return true; }
    if (act === 'pulang') { if (PA.Sail) PA.Sail.askReturn(); return true; }
    const vz = PA.Aqua && PA.Aqua.visiting();
    if (act === 'aq_tank') { if (vz) U().toast(PA.Aqua.labelFor(n.slot), ''); else U().open('akuarium', { sub: 'tank' }); return true; }
    if (act === 'aq_deco') { if (vz) U().toast('Konsol milik ' + vz.n, ''); else U().open('akuarium', { sub: 'tema' }); return true; }
    if (act === 'aq_npc') { U().toast('Penjaga Akuarium: "Rawat ikanmu di kolam & ganti tema lewat Konsol!"', 'good'); return true; }
    if (act === 'npctut') { U().guide(); return true; }
    if (act === 'guild') { if (PA.Guild && PA.Guild.open) PA.Guild.open(); return true; }
    if (act === 'npcshop') { U().toast('Bu Warung: "Umpan dan joran murah di sini! Ikan hasil tangkapanmu juga kubeli."', 'good'); U().open('toko'); return true; }
    if (act === 'npcbait') {
      const M = Wd.mapInfo(Wd.cur), bt = D.BAITS.find((b) => b.isle === Wd.cur);
      U().toast((n.npc || 'Pedagang') + ': "Selamat datang di ' + M.name + '! ' + (bt ? 'Coba ' + bt.name + ' dariku, hanya ada di sini.' : 'Semoga ikanmu besar-besar!') + '"', 'good');
      U().open('toko', { sub: 'umpan' }); return true;
    }
    U().open(act);
    return true;
  };
  Play.startFade = function (cb) { Play.fade = { a: 0, dir: 1, cb }; };
  Play.enterAq = function (visit) {
    if (!PA.Aqua) return;
    PA.Aqua.setVisit(visit || null);
    Play.startFade(() => {
      if (Play.mode !== 'aq') S().pos = { x: Math.round(P.fly ? P.gx : P.x), y: Math.round(P.fly ? P.gy : P.y) };
      Play.mode = 'aq'; P.fly = false;
      const sp = PA.Aqua.spawn(); P.x = sp.x; P.y = sp.y; P.dir = 1; P.aim = -Math.PI / 2;
      pet.x = P.x - 16; pet.y = P.y - 4; Play.near = null; areaT = 1;
      G.emit('aqenter');
    });
    PA.Audio.play('click');
  };
  Play.enterRoom = function (kind) {
    if (!PA.Interior || !PA.Interior.has(kind)) return;
    Play.startFade(() => {
      if (Play.mode === 'world') S().pos = { x: Math.round(P.fly ? P.gx : P.x), y: Math.round(P.fly ? P.gy : P.y) };
      PA.Interior.setRoom(kind);
      Play.mode = 'int'; P.fly = false;
      const sp = PA.Interior.spawn(); P.x = sp.x; P.y = sp.y; P.dir = 1; P.aim = -Math.PI / 2;
      pet.x = P.x - 14; pet.y = P.y + 4; Play.near = null; doorCd = 0.6; doorLatch = 'int_exit'; areaT = 1;
      G.emit('intenter', kind);
    });
    PA.Audio.play('click');
  };
  Play.exitRoom = function () {
    const curR = PA.Interior ? PA.Interior.current() : null;
    const dAct = curR ? curR.doorAct : 'toko';
    Play.startFade(() => {
      Play.mode = 'world';
      const door = Wd.inter.find((i) => i.act === dAct);
      P.x = door ? door.x : Wd.spawn.x; P.y = door ? door.y + 18 : Wd.spawn.y; P.dir = 0; P.aim = Math.PI / 2;
      if (Wd.boxBlocked(P.x, P.y)) { P.x = Wd.spawn.x; P.y = Wd.spawn.y; }
      pet.x = P.x - 14; pet.y = P.y - 4; Play.near = null; doorCd = 0.9; doorLatch = dAct; areaT = 1; P.area = null;
      G.emit('intexit', dAct);
    });
    PA.Audio.play('back');
  };
  Play.exitAq = function () {
    Play.startFade(() => {
      Play.mode = 'world'; if (PA.Aqua) PA.Aqua.setVisit(null);
      const p = S().pos; const door = Wd.inter.find((i) => i.act === 'akuarium_room');
      P.x = door ? door.x : Wd.spawn.x; P.y = door ? door.y + 14 : Wd.spawn.y; P.dir = 0; P.aim = Math.PI / 2;
      if (p && Wd.boxBlocked(P.x, P.y)) { P.x = Wd.spawn.x; P.y = Wd.spawn.y; }
      pet.x = P.x - 16; pet.y = P.y - 4; Play.near = null; doorCd = 0.9; doorLatch = 'akuarium_room'; areaT = 1; P.area = null;
      G.emit('aqexit');
    });
    PA.Audio.play('back');
  };
  /* teleport dari Peta: berdiri di tepi perairan */
  /* pindah ke peta (pulau) lain; dipanggil di dalam fade layar */
  Play.setMap = function (mid) { P.fly = false;
    if (Wd.cur === mid) return;
    Wd.load(mid); S().map = mid; if (PA.Render && PA.Render.reloadWorld) PA.Render.reloadWorld();
    P.area = null; trail = []; G.emit('mapchange', mid);
  };
  Play.teleportTo = function (loc) {
    if (G.fs.st !== 'idle' || Play.sail) return false;
    if (D.IL && D.IL[loc]) { if (PA.Sail) PA.Sail.openFor(loc); return true; } /* pulau rahasia di laut: hanya lewat kapal */
    PA.Audio.play('tp');
    const mid = Wd.mapOfLoc(loc);
    const go = () => {
      if (Wd.cur !== mid) Play.setMap(mid);
      const sp = Wd.shoreSpot(loc);
      Play.mode = 'world'; P.fly = false; P.x = sp.x; P.y = sp.y; P.dir = 0; pet.x = P.x - 16; pet.y = P.y - 4; Play.near = null;
      // hadapkan ke air terdekat
      let best = 0, bd = 1e9;
      for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2, ct = Wd.castTarget(P.x, P.y, an, 70); const d = ct.first ? ct.first.d : 999; if (d < bd) { bd = d; best = an; } }
      P.aim = best; P.dir = dirOf(best); P.aimShow = 3; areaT = 1; hidT = 1;
      S().pos = { x: Math.round(P.fly ? P.gx : P.x), y: Math.round(P.fly ? P.gy : P.y) };
    };
    if (Play.mode === 'aq') { Play.mode = 'world'; go(); return true; }
    Play.startFade(go);
    return true;
  };
  Play.teleportMapXY = function (mid, x, y) { PA.Audio.play('tp'); const go = () => { if (Wd.cur !== mid) Play.setMap(mid); Play.teleportXY(x, y); S().pos = { x: Math.round(x), y: Math.round(y) }; }; if (Play.mode === 'aq') { Play.mode = 'world'; go(); return; } Play.startFade(go); };
  Play.teleportXY = function (x, y) { P.fly = false; P.x = x; P.y = y; pet.x = x - 16; pet.y = y - 4; Play.near = null; };
  /* tempatkan pemain (dipakai kapal): posisi + hadap + label area + cek tempat rahasia + simpan posisi */
  Play.placeAt = function (x, y, dir) {
    const AIMS = [Math.PI / 2, -Math.PI / 2, Math.PI, 0];
    Play.mode = 'world'; Play.teleportXY(x, y);
    P.dir = AIMS[dir] != null ? dir : 0; P.aim = AIMS[P.dir]; P.aimShow = 2;
    P.area = null; areaT = 1; hidT = 1; trail = [];
    S().pos = { x: Math.round(x), y: Math.round(y) };
  };

  return Play;
})();
