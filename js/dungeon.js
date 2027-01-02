'use strict';
/* Dungeon: labirin acak, joran jadi pedang, pet ikut bertarung, 4 boss. Layar & loop sendiri, dunia mancing dijeda.
   RDW Gems hanya didapat di sini (monster, boss, dan menjual relik boss). */
(function () {
  const D = PA.D, G = PA.G, U = PA.UI, h = U.h;
  const S = () => G.state;
  const T = 16, CW = 10, CH = 8, CELL = 5;
  const $ = (id) => document.getElementById(id);
  const snd = (n) => { try { PA.Audio.play(n); } catch (e) { /* abaikan */ } };

  const TIERS = [
    { n: 'Gua Lumut', lvl: 1, keys: 0, mobs: ['slime', 'dire_bat'], boss: 'owlbear', bn: 'Beruang Hantu Rimba', col: '#7ad858', hp: 30, dmg: 6, bhp: 420, gem: 1, bgem: 40, coin: 500, relic: 'Cakar Rimba', rgem: 60, tint: 'rgba(30,90,40,.22)' },
    { n: 'Sarang Bayangan', lvl: 10, keys: 1, mobs: ['giant_spider', 'dire_bat', 'slime'], boss: 'griffin', bn: 'Griffin Badai', col: '#ffd050', hp: 95, dmg: 13, bhp: 1600, gem: 2, bgem: 90, coin: 3000, relic: 'Bulu Badai', rgem: 150, tint: 'rgba(60,40,110,.25)' },
    { n: 'Kripta Api', lvl: 25, keys: 2, mobs: ['hellhound', 'wisp'], boss: 'phoenix', bn: 'Phoenix Kripta', col: '#ff7a30', hp: 240, dmg: 24, bhp: 4600, gem: 3, bgem: 180, coin: 15000, relic: 'Bara Abadi', rgem: 300, tint: 'rgba(140,40,10,.22)' },
    { n: 'Takhta Wyrm', lvl: 40, keys: 3, mobs: ['basilisk', 'wisp', 'hellhound'], boss: 'wyrm', bn: 'Wyrm Purba', col: '#b070ff', hp: 520, dmg: 40, bhp: 12000, gem: 5, bgem: 350, coin: 60000, relic: 'Sisik Wyrm', rgem: 700, tint: 'rgba(20,20,90,.3)' },
  ];
  const MOB = { slime: [1, 26], dire_bat: [0.7, 46], giant_spider: [1.2, 36], wisp: [0.8, 34], hellhound: [1.3, 44], basilisk: [1.8, 26] };
  const MOB_NAME = {
    slime: 'Slime Lumut',
    dire_bat: 'Kelelawar Gua',
    giant_spider: 'Laba-laba Bayangan',
    wisp: 'Roh Bara',
    hellhound: 'Anjing Neraka',
    basilisk: 'Basilisk Purba'
  };
  const SKILLS = [
    { id: 'atk', n: 'Kekuatan', d: 'Serangan +12% per tingkat' },
    { id: 'hp', n: 'Ketahanan', d: 'Nyawa +12% per tingkat' },
    { id: 'cd', n: 'Fokus Jurus', d: 'Jeda jurus −8% per tingkat', need: 'atk' },
    { id: 'pet', n: 'Ikatan Pet', d: 'Serangan pet +25% per tingkat', need: 'hp' },
  ];
  const ROD_SKILL = ['Tebasan Putar', 'Gelombang Bilah', 'Ledakan Kejut', 'Tebasan Penyembuh'];

  const dsk = () => { const s = S(); if (!s.dsk) s.dsk = {}; return s.dsk; };
  const lv = (id) => dsk()[id] | 0;
  const rodNow = () => D.RODS.find((r) => r.id === S().rod) || D.RODS[0];
  const skillName = () => ROD_SKILL[D.RODS.indexOf(rodNow()) % 4];
  const roleNow = () => {
    const rid = S().role || 'knight';
    return (PA.GUILD_ROLES && PA.GUILD_ROLES[rid]) || { name: 'Knight', hp: 1, atk: 1, spd: 1, cd: 0.38, reach: 30, ranged: false, col: '#7ad8ff' };
  };
  const heroStats = () => {
    const s = S(), r = rodNow(), rl = roleNow();
    return {
      hp: Math.round((100 + s.lvl * 8 + r.p * 15) * (1 + 0.12 * lv('hp')) * (rl.hp || 1)),
      atk: Math.round((10 + r.p * 7 + s.lvl) * (1 + 0.12 * lv('atk')) * (rl.atk || 1)),
      spd: Math.round(78 * (rl.spd || 1))
    };
  };
  const learn = (id) => {
    const s = S(), k = SKILLS.find((x) => x.id === id);
    if (!k || (s.dpts | 0) < 1 || lv(id) >= 5 || (k.need && lv(k.need) < 2)) return false;
    dsk()[id] = lv(id) + 1; s.dpts--; G.save(); return true;
  };

  /* ---------- gambar ---------- */
  const imgs = {};
  const img = (u) => imgs[u] || (imgs[u] = Object.assign(new Image(), { src: u }));
  const preload = () => { Object.values(PA.DGART.m).forEach((m) => img(m.u)); img(PA.DGART.tiles); if (PA.DgSfx) PA.DgSfx.preload(); if (PA.GUILD_ROLES) Object.values(PA.GUILD_ROLES).forEach((r) => { img(r.idle.u); img(r.walk.u); img(r.attack.u); }); else if (PA.DGHERO) { img(PA.DGHERO.idle.u); img(PA.DGHERO.walk.u); img(PA.DGHERO.attack.u); } };

  /* ---------- peta ---------- */
  function makeMaze() {
    const w = CW * CELL + 1, hh = CH * CELL + 1, g = new Uint8Array(w * hh).fill(1);
    const open = (x, y, dx, dy) => { for (let j = 0; j < dy; j++) for (let i = 0; i < dx; i++) g[(y + j) * w + x + i] = 0; };
    const seen = new Set([0]), stack = [[0, 0]];
    const join = (a, b) => {
      const x = Math.min(a[0], b[0]) * CELL + 1, y = Math.min(a[1], b[1]) * CELL + 1;
      if (a[0] !== b[0]) open(x + CELL - 1, y + 1, 1, 2); else open(x + 1, y + CELL - 1, 2, 1);
    };
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) open(x * CELL + 1, y * CELL + 1, CELL - 1, CELL - 1);
    const near = (c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map((d) => [c[0] + d[0], c[1] + d[1]]).filter((n) => n[0] >= 0 && n[1] >= 0 && n[0] < CW && n[1] < CH);
    while (stack.length) {
      const c = stack[stack.length - 1], next = near(c).filter((n) => !seen.has(n[1] * CW + n[0]));
      if (!next.length) { stack.pop(); continue; }
      const n = next[Math.floor(Math.random() * next.length)];
      seen.add(n[1] * CW + n[0]); join(c, n); stack.push(n);
    }
    for (let i = 0; i < 6; i++) { const c = [Math.floor(Math.random() * CW), Math.floor(Math.random() * CH)], n = near(c); join(c, n[Math.floor(Math.random() * n.length)]); }
    return { w, h: hh, g };
  }
  function makeArena() {
    const w = 21, hh = 15, g = new Uint8Array(w * hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) g[y * w + x] = (x === 0 || y === 0 || x === w - 1 || y === hh - 1 || ((x === 5 || x === 15) && (y === 4 || y === 10))) ? 1 : 0;
    return { w, h: hh, g };
  }
  const solid = (m, x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return tx < 0 || ty < 0 || tx >= m.w || ty >= m.h || m.g[ty * m.w + tx] === 1; };
  const free = (m, x, y, r) => !solid(m, x - r, y - r) && !solid(m, x + r, y - r) && !solid(m, x - r, y + r) && !solid(m, x + r, y + r);
  function move(m, e, dx, dy, r) { if (free(m, e.x + dx, e.y, r)) e.x += dx; if (free(m, e.x, e.y + dy, r)) e.y += dy; }
  /* jarak (petak) dari pemain ke semua petak lantai: monster mengikutinya, jadi tidak nyangkut di tembok */
  function flow(m, tx, ty) {
    const f = new Int16Array(m.w * m.h).fill(999), q = [ty * m.w + tx];
    f[q[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], v = f[c] + 1;
      for (const n of [c - 1, c + 1, c - m.w, c + m.w]) if (n >= 0 && n < f.length && !m.g[n] && f[n] > v) { f[n] = v; q.push(n); }
    }
    return f;
  }

  /* ---------- satu petualangan ---------- */
  let R = null, root = null, cv = null, ctx = null, mini = null, raf = 0, last = 0;
  const key = {}, stick = { x: 0, y: 0 };
  let holding = false;

  const cellPos = (cx, cy) => ({ x: (cx * CELL + 3) * T, y: (cy * CELL + 3) * T });
  function mob(type, x, y, t, bonusLv) {
    const [m, spd] = MOB[type];
    const mlv = Math.max(1, t.lvl + (bonusLv | 0));
    const scale = 1 + (mlv - t.lvl) * 0.14;
    const maxHp = Math.round(t.hp * m * scale);
    const dmg = Math.max(1, Math.round(t.dmg * (1 + (mlv - t.lvl) * 0.1)));
    return {
      type, name: MOB_NAME[type] || type, lvl: mlv,
      x, y, hp: maxHp, max: maxHp, dmg, spd,
      cd: 1, wind: 0, atkAnim: 0, atkAng: 0, hurt: 0, stun: 0,
      face: 1, t: Math.random() * 9, r: 5
    };
  }
  function newRun(i) {
    const t = TIERS[i], map = makeMaze(), hs = heroStats();
    const allCells = [];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) allCells.push([x, y]);
    // Acak posisi spawn setiap kali masuk dungeon
    const start = allCells[Math.floor(Math.random() * allCells.length)];
    const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    const cells = allCells.filter((c) => dist(c, start) >= 2).sort(() => Math.random() - 0.5);
    const door = cells.reduce((a, c) => (dist(c, start) > dist(a, start) ? c : a), cells[0]);
    const mobs = [];
    const totalMobs = 16 + i * 4;
    for (let k = 0; k < totalMobs; k++) {
      const c = cells[k % cells.length], p = cellPos(c[0], c[1]);
      const dBonus = Math.floor(dist(c, start) * 0.65) + Math.floor(Math.random() * 4);
      mobs.push(mob(t.mobs[k % t.mobs.length], p.x + (Math.random() * 20 - 10), p.y + (Math.random() * 20 - 10), t, dBonus));
    }
    const kind = Math.floor(Math.random() * 3), need = kind === 0 ? mobs.length : kind === 1 ? Math.ceil(mobs.length * 0.6) : 3;
    const gems = kind === 2 ? cells.filter((c) => c !== door).slice(0, 3).map((c) => cellPos(c[0], c[1])) : [];
    const p = cellPos(start[0], start[1]);
    return { tier: i, t, map, phase: 'maze', mobs, shots: [], zones: [], texts: [], crystals: gems, door: cellPos(door[0], door[1]),
      cond: { kind, need, got: 0 }, earned: 0, seen: new Uint8Array(map.w * map.h), flow: null, flowT: 0, time: 0, boss: null, end: null,
      p: { x: p.x, y: p.y, hp: hs.hp, max: hs.hp, atk: hs.atk, fx: 1, fy: 0, cd: 0, skill: 0, inv: 0, swing: 0, walk: 0 },
      pet: S().pet && D.PI[S().pet] ? { id: S().pet, x: p.x - 14, y: p.y + 4, cd: 1, face: 1, hop: 0, lunge: null } : null };
  }
  const condText = () => {
    const c = R.cond;
    return c.got >= c.need ? 'Pintu boss terbuka! Cari pintunya' : (c.kind === 2 ? 'Ambil kristal segel ' : 'Kalahkan monster ') + c.got + '/' + c.need;
  };
  const say = (x, y, text, col) => R.texts.push({ x, y, text, col, t: 0.8 });
  function gain(n) { const s = S(); s.gems = (s.gems | 0) + n; R.earned += n; }

  function hit(e, dmg) { if (PA.DgSfx) PA.DgSfx.play(e.hp - dmg <= 0 ? 'death' : 'hit', 0.45);
    if (e.hp <= 0) return;
    const d = PA.Rust ? PA.Rust.dungeonDmg(dmg, 1, 0) : Math.max(1, Math.round(dmg));
    e.hp -= d; e.hurt = 0.15; say(e.x, e.y - 14, String(d), '#fff');
    if (e.hp > 0) return;
    if (e === R.boss) { win(); return; }
    R.mobs.splice(R.mobs.indexOf(e), 1);
    gain(R.t.gem); say(e.x, e.y - 24, '+' + R.t.gem + ' gems', '#d0a0ff');
    if (R.phase === 'maze' && R.cond.kind !== 2) R.cond.got = Math.min(R.cond.need, R.cond.got + 1);
  }
  function hurt(dmg) {
    const p = R.p;
    if (p.inv > 0 || R.end) return;
    p.hp -= dmg; p.inv = 0.6; say(p.x, p.y - 22, '-' + Math.round(dmg), '#ff7060');
    if (p.hp <= 0) { p.hp = 0; finish(false, 'Kamu tumbang', R.earned ? 'Gems dari monster tetap jadi milikmu: +' + R.earned : 'Naikkan level, joran, atau skill dungeon lalu coba lagi.'); }
  }
  const targets = () => (R.boss ? R.mobs.concat(R.boss) : R.mobs);
  const inArc = (e, reach, all) => {
    const p = R.p, dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) - (e.r - 5);
    return d <= reach && (all || d < 10 || (dx * p.fx + dy * p.fy) / (Math.hypot(dx, dy) || 1) > 0.2);
  };
  function aim() { // hadapkan pedang ke musuh terdekat dalam jangkauan
    const p = R.p; let best = null, bd = 60;
    for (const e of targets()) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
    if (best) { const d = bd || 1; p.fx = (best.x - p.x) / d; p.fy = (best.y - p.y) / d; }
  }
  function attack() {
    const p = R.p, rl = roleNow();
    if (!R || R.end || p.cd > 0) return;
    aim(); p.cd = rl.cd || 0.38; p.swing = 0.18; if (PA.DgSfx) PA.DgSfx.play(rl.ranged ? 'magic' : 'slash', rl.ranged ? 0.42 : 0.52); else snd('click');
    if (rl.ranged) {
      const spd = rl.proj === 'arrow' ? 210 : 155;
      const rad = rl.proj === 'arrow' ? 3.5 : 5.5;
      R.shots.push({ x: p.x + p.fx * 6, y: p.y - 6 + p.fy * 6, vx: p.fx * spd, vy: p.fy * spd, dmg: p.atk, mine: true, col: rl.col || '#b88aff', r: rad, t: 1.1, done: new Set() });
    } else {
      targets().filter((e) => inArc(e, rl.reach || 30)).forEach((e) => hit(e, p.atk));
    }
  }
  function skill() {
    const p = R.p;
    if (!R || R.end || p.skill > 0) return;
    aim(); p.skill = 7 * (1 - 0.08 * lv('cd')); p.swing = 0.25; if (PA.DgSfx) PA.DgSfx.play(D.RODS.indexOf(rodNow()) % 4 === 3 ? 'heal' : 'magic', 0.6); else snd('unlock');
    const k = D.RODS.indexOf(rodNow()) % 4, col = rodNow().skin.acc;
    if (k === 1) { R.shots.push({ x: p.x, y: p.y - 6, vx: p.fx * 150, vy: p.fy * 150, dmg: p.atk * 2.5, mine: true, col, r: 10, t: 1.2, done: new Set() }); return; }
    const reach = [44, 0, 70, 40][k], mult = [2.2, 0, 1.8, 1.5][k];
    R.zones.push({ x: p.x, y: p.y, r: reach, t: 0.25, warn: 0, col, mine: true });
    targets().filter((e) => inArc(e, reach, true)).forEach((e) => { if (k === 2) e.stun = 1; hit(e, p.atk * mult); });
    if (k === 3) { const n = Math.round(p.max * 0.25); p.hp = Math.min(p.max, p.hp + n); say(p.x, p.y - 22, '+' + n, '#70ff90'); }
  }

  /* jurus boss: semuanya diberi tanda dulu supaya bisa dihindari */
  const zone = (x, y, r, warn, dmg) => R.zones.push({ x, y, r, warn, max: warn, t: 0.2, dmg, col: '#ff4030' });
  const bolt = (x, y, a, spd, dmg, col) => R.shots.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, dmg, col, r: 5, t: 3 });
  function bossSkill(b) {
    const p = R.p, a = Math.atan2(p.y - b.y, p.x - b.x), dmg = b.dmg * 1.8;
    b.n = (b.n | 0) + 1;
    if (R.tier === 0) zone(b.x, b.y, 54, 0.9, dmg);
    else if (R.tier === 1) {
      if (b.n % 2) { b.dash = { warn: 0.7, t: 0.5, a, dmg }; for (let i = 1; i <= 5; i++) zone(b.x + Math.cos(a) * i * 22, b.y + Math.sin(a) * i * 22, 12, 0.7, 0); } else zone(p.x, p.y, 34, 0.9, dmg);
    } else if (R.tier === 2) {
      if (b.n % 2) for (let i = 0; i < 12; i++) bolt(b.x, b.y - 8, (i / 12) * 6.283 + b.n * 0.2, 70, b.dmg, '#ff8a30');
      else for (let i = 0; i < 4; i++) zone(p.x + (i ? Math.random() * 100 - 50 : 0), p.y + (i ? Math.random() * 80 - 40 : 0), 24, 1, dmg);
    } else {
      const m = b.n % 3;
      if (m === 0 && R.mobs.length < 4) [-40, 40].forEach((d) => { if (free(R.map, b.x + d, b.y, 5)) R.mobs.push(mob('wisp', b.x + d, b.y, R.t)); });
      else if (m === 1) for (let i = -2; i <= 2; i++) bolt(b.x, b.y - 8, a + i * 0.22, 95, b.dmg, '#c080ff');
      else for (let i = 0; i < 5; i++) zone(p.x + (i ? Math.random() * 140 - 70 : 0), p.y + (i ? Math.random() * 100 - 50 : 0), 28, 1.1, dmg);
    }
  }
  function toArena() {
    const t = R.t;
    R.phase = 'boss'; R.map = makeArena(); R.mobs = []; R.shots = []; R.zones = []; R.texts = []; R.crystals = [];
    R.seen = new Uint8Array(R.map.w * R.map.h).fill(1); R.flow = null;
    R.p.x = 3 * T; R.p.y = 7.5 * T;
    if (R.pet) { R.pet.x = R.p.x - 12; R.pet.y = R.p.y; }
    R.boss = { type: t.boss, x: 16 * T, y: 7.5 * T, hp: t.bhp, max: t.bhp, dmg: t.dmg * 1.4, spd: 30 + R.tier * 4, cd: 1, wind: 0, hurt: 0, stun: 0, face: -1, t: 0, r: 14, skill: 2.5 };
    snd('unlock');
  }
  function win() {
    const s = S(), t = R.t;
    R.boss.hp = 0;
    gain(t.bgem); G.addCoins(t.coin); s.dpts = (s.dpts | 0) + 1;
    let msg = '+' + t.bgem + ' RDW Gems, +' + PA.fmtFull(t.coin) + ' koin, +1 poin skill dungeon';
    if (Math.random() < 0.25) { if (!s.relics) s.relics = {}; s.relics[t.boss] = (s.relics[t.boss] | 0) + 1; msg += '. Drop langka: ' + t.relic + '!'; }
    finish(true, t.bn + ' dikalahkan!', msg);
  }
  function finish(ok, title, msg) {
    if (R.end) return;
    R.end = { ok }; holding = false; snd(ok ? 'unlock' : 'error'); G.save();
    root.querySelector('.dg-end').replaceChildren(h('div', { class: 'px dg-box' }, h('h3', null, title), h('p', null, msg), h('button', { class: 'btn cta', onclick: exit }, 'Kembali')));
    root.querySelector('.dg-end').hidden = false;
  }

  function enemy(e, dt) {
    const p = R.p;
    e.t += dt; e.hurt -= dt; e.cd -= dt;
    if (e.stun > 0) { e.stun -= dt; return; }
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
    if (e.dash) {
      if (e.dash.warn > 0) { e.dash.warn -= dt; return; }
      e.dash.t -= dt; move(R.map, e, Math.cos(e.dash.a) * 240 * dt, Math.sin(e.dash.a) * 240 * dt, 6);
      if (d < 20) hurt(e.dash.dmg);
      if (e.dash.t <= 0) e.dash = null;
      return;
    }
    if (e === R.boss) { e.skill -= dt; if (e.skill <= 0) { e.skill = 3.2 - R.tier * 0.25; bossSkill(e); } }
    if (e.atkAnim > 0) e.atkAnim -= dt;
    if (e.wind > 0) {
      e.wind -= dt;
      e.atkAng = Math.atan2(dy, dx);
      e.face = dx < 0 ? -1 : 1;
      if (e.wind <= 0) {
        e.atkAnim = 0.24;
        move(R.map, e, Math.cos(e.atkAng) * 7, Math.sin(e.atkAng) * 7, 4);
        if (PA.DgSfx) PA.DgSfx.play('claw', 0.45); if (d < e.r + 20) hurt(e.dmg);
      }
      return;
    }
    if (d < e.r + 13) { if (e.cd <= 0) { e.wind = 0.42; e.atkAng = Math.atan2(dy, dx); e.cd = 1.35; } return; }
    if (d > 150 && e !== R.boss) return;
    let ax = dx / d, ay = dy / d;
    if (R.flow) { // ikuti petak yang lebih dekat ke pemain
      const m = R.map, tx = Math.floor(e.x / T), ty = Math.floor(e.y / T);
      let best = R.flow[ty * m.w + tx], bx = -1, by = -1;
      if (best > 1) {
        for (const [i, j] of [[tx - 1, ty], [tx + 1, ty], [tx, ty - 1], [tx, ty + 1]]) if (i >= 0 && j >= 0 && i < m.w && j < m.h && R.flow[j * m.w + i] < best) { best = R.flow[j * m.w + i]; bx = i; by = j; }
        if (bx >= 0) { const gx = (bx + 0.5) * T - e.x, gy = (by + 0.5) * T - e.y, g = Math.hypot(gx, gy) || 1; ax = gx / g; ay = gy / g; }
      }
    }
    if (ax) e.face = ax < 0 ? -1 : 1;
    move(R.map, e, ax * e.spd * dt, ay * e.spd * dt, 4);
  }

  function step(dt) {
    if (!R || R.end) return;
    const p = R.p;
    R.time += dt; p.cd -= dt; p.skill -= dt; p.inv -= dt; p.swing -= dt;
    let mx = stick.x + (key.right ? 1 : 0) - (key.left ? 1 : 0), my = stick.y + (key.down ? 1 : 0) - (key.up ? 1 : 0);
    const len = Math.hypot(mx, my);
    if (len > 0.15) {
      const n = Math.max(1, len); mx /= n; my /= n;
      p.fx = mx / (len / n); p.fy = my / (len / n); p.walk += dt;
      move(R.map, p, mx * (heroStats().spd || 78) * dt, my * (heroStats().spd || 78) * dt, 5);
    } else p.walk = 0;
    if (holding || key.atk) attack();
    const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T), m = R.map;
    const rad = R.phase === 'arena' ? 25 : 4;
    for (let j = Math.max(0, ty - rad); j <= Math.min(m.h - 1, ty + rad); j++) {
      for (let i = Math.max(0, tx - rad); i <= Math.min(m.w - 1, tx + rad); i++) {
        if ((i - tx) * (i - tx) + (j - ty) * (j - ty) <= rad * rad + 2) R.seen[j * m.w + i] = 1;
      }
    }
    R.flowT -= dt;
    if (R.flowT <= 0 || !R.flow) { R.flowT = 0.3; R.flow = flow(m, tx, ty); }
    targets().forEach((e) => { if (!R.end) enemy(e, dt); });

    const pet = R.pet;
    if (pet) {
      pet.cd -= dt;
      if (pet.lunge) {
        const lg = pet.lunge, e = lg.target;
        lg.t += dt;
        const speed = 175 * dt;
        if (lg.phase === 'go') {
          if (!e || e.hp <= 0 || lg.t > 0.65) { lg.phase = 'back'; }
          else {
            const dx = e.x - pet.x, dy = e.y - pet.y, dist = Math.hypot(dx, dy) || 1;
            pet.face = dx < 0 ? -1 : 1;
            pet.hop += dt * 16;
            if (dist <= 11) {
              hit(e, p.atk * 0.28 * (1 + 0.25 * lv('pet')));
              say(e.x, e.y - 12, '🐾', '#ffe082');
              lg.phase = 'back';
            } else {
              pet.x += (dx / dist) * Math.min(speed, dist);
              pet.y += (dy / dist) * Math.min(speed, dist);
            }
          }
        } else {
          const txp = p.x - p.fx * 15, typ = p.y - p.fy * 10;
          const dx = txp - pet.x, dy = typ - pet.y, dist = Math.hypot(dx, dy) || 1;
          pet.face = dx < 0 ? -1 : 1;
          pet.hop += dt * 12;
          if (dist <= 6 || lg.t > 1.4) pet.lunge = null;
          else {
            pet.x += (dx / dist) * Math.min(speed * 0.85, dist);
            pet.y += (dy / dist) * Math.min(speed * 0.85, dist);
          }
        }
      } else {
        const gx = p.x - p.fx * 15 - pet.x, gy = p.y - p.fy * 10 - pet.y;
        const gd = Math.hypot(gx, gy);
        if (gd > 1.5) { pet.face = gx < 0 ? -1 : 1; pet.hop += dt * 10; }
        pet.x += gx * Math.min(1, dt * 6.5);
        pet.y += gy * Math.min(1, dt * 6.5);
        if (pet.cd <= 0) {
          const e = targets().find((o) => o.hp > 0 && Math.hypot(o.x - p.x, o.y - p.y) < 76);
          if (e) { pet.cd = 1.25; pet.lunge = { target: e, phase: 'go', t: 0 }; }
        }
      }
    }
    R.shots = R.shots.filter((s) => {
      s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt;
      if (s.t <= 0 || solid(R.map, s.x, s.y + 6)) return false;
      if (s.mine) { targets().forEach((e) => { if (!R.end && !s.done.has(e) && Math.hypot(e.x - s.x, e.y - 6 - s.y) < e.r + s.r) { s.done.add(e); hit(e, s.dmg); } }); return true; }
      if (Math.hypot(p.x - s.x, p.y - 6 - s.y) < s.r + 5) { hurt(s.dmg); return false; }
      return true;
    });
    R.zones = R.zones.filter((z) => {
      if (z.warn > 0) { z.warn -= dt; if (z.warn <= 0 && z.dmg && Math.hypot(p.x - z.x, p.y - z.y) < z.r) hurt(z.dmg); return true; }
      z.t -= dt; return z.t > 0;
    });
    R.texts = R.texts.filter((t) => { t.t -= dt; t.y -= 18 * dt; return t.t > 0; });
    if (R.phase !== 'maze' || R.end) return;
    R.crystals = R.crystals.filter((c) => { if (Math.hypot(p.x - c.x, p.y - c.y) > 12) return true; R.cond.got++; snd('unlock'); return false; });
    if (R.cond.got >= R.cond.need && Math.hypot(p.x - R.door.x, p.y - R.door.y) < 16) toArena();
  }

  /* ---------- gambar layar ---------- */
  function draw() {
    const m = R.map, p = R.p, W = cv.width, H = cv.height, tiles = img(PA.DGART.tiles);
    const camx = Math.round(m.w * T <= W ? (m.w * T - W) / 2 : Math.max(0, Math.min(m.w * T - W, p.x - W / 2)));
    const camy = Math.round(m.h * T <= H ? (m.h * T - H) / 2 : Math.max(0, Math.min(m.h * T - H, p.y - H / 2)));
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0a0a12'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-camx, -camy);
    for (let y = Math.max(0, Math.floor(camy / T)); y < Math.min(m.h, Math.ceil((camy + H) / T)); y++) {
      for (let x = Math.max(0, Math.floor(camx / T)); x < Math.min(m.w, Math.ceil((camx + W) / T)); x++) {
        const wall = m.g[y * m.w + x], face = wall && y + 1 < m.h && !m.g[(y + 1) * m.w + x];
        ctx.drawImage(tiles, (wall ? (face ? 2 : 3) : (x * 7 + y * 13) % 5 ? 0 : 1) * T, 0, T, T, x * T, y * T, T, T);
      }
    }
    ctx.fillStyle = R.t.tint; ctx.fillRect(camx, camy, W, H);
    if (R.phase === 'maze') {
      const d = R.door;
      ctx.drawImage(tiles, 64, 0, 32, 32, d.x - 16, d.y - 22, 32, 32);
      if (R.cond.got < R.cond.need) { ctx.fillStyle = 'rgba(255,60,60,.4)'; ctx.fillRect(d.x - 10, d.y - 14, 20, 22); }
      R.crystals.forEach((c) => { const b = Math.sin(R.time * 4) * 2; ctx.fillStyle = '#7ae8ff'; ctx.beginPath(); ctx.moveTo(c.x, c.y - 10 + b); ctx.lineTo(c.x + 5, c.y - 3 + b); ctx.lineTo(c.x, c.y + 4 + b); ctx.lineTo(c.x - 5, c.y - 3 + b); ctx.fill(); });
    }
    R.zones.forEach((z) => {
      ctx.globalAlpha = z.warn > 0 ? 0.25 + 0.35 * (1 - z.warn / z.max) : 0.6;
      ctx.fillStyle = z.col; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = z.col; ctx.lineWidth = 1; ctx.stroke();
    });
    const isTileVis = (wx, wy) => {
      if (R.phase === 'arena') return true;
      const txi = Math.floor(wx / T), tyi = Math.floor(wy / T);
      if (txi < 0 || tyi < 0 || txi >= m.w || tyi >= m.h) return false;
      return !!R.seen[tyi * m.w + txi];
    };
    const list = targets().filter((e) => e === R.boss || isTileVis(e.x, e.y)).map((e) => ({ y: e.y, f: () => drawEnemy(e) }));
    list.push({ y: p.y, f: drawHero });
    if (R.pet) list.push({ y: R.pet.y, f: () => {
      const sh = PA.petSheet(R.pet.id);
      const bounce = R.pet.lunge ? Math.abs(Math.sin(R.pet.hop)) * 4 : Math.abs(Math.sin(R.pet.hop)) * 1.4;
      const dirArr = R.pet.face < 0 ? sh.left : sh.right;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(Math.round(R.pet.x), Math.round(R.pet.y + 1), 5, 2.5, 0, 0, 6.2832); ctx.fill();
      ctx.drawImage(dirArr[Math.floor(R.time * (R.pet.lunge ? 12 : 6)) % 4], Math.round(R.pet.x - sh.w / 2), Math.round(R.pet.y - sh.h + 2 - bounce));
    } });
    list.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    R.shots.forEach((s) => { ctx.fillStyle = s.col; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r / 2, 0, 6.2832); ctx.fill(); });
    // Blindness / Fog-of-War: hitam pekat untuk area belum dieksplor, redup untuk area yang sudah dilewati tapi jauh
    if (R.phase === 'maze') {
      const ptx = p.x / T, pty = p.y / T;
      for (let y = Math.max(0, Math.floor(camy / T)); y < Math.min(m.h, Math.ceil((camy + H) / T)); y++) {
        for (let x = Math.max(0, Math.floor(camx / T)); x < Math.min(m.w, Math.ceil((camx + W) / T)); x++) {
          const seen = R.seen[y * m.w + x];
          const d = Math.hypot(x + 0.5 - ptx, y + 0.5 - pty);
          if (!seen) {
            ctx.fillStyle = '#05050b';
            ctx.fillRect(x * T, y * T, T, T);
          } else if (d > 4.2) {
            const al = Math.min(0.62, (d - 4.2) * 0.24);
            ctx.fillStyle = 'rgba(5,6,14,' + al.toFixed(2) + ')';
            ctx.fillRect(x * T, y * T, T, T);
          }
        }
      }
      // Cahaya obor hangat di sekitar player
      ctx.save();
      const rg = ctx.createRadialGradient(p.x, p.y - 4, 8, p.x, p.y - 4, 72);
      rg.addColorStop(0, 'rgba(255,215,130,0.14)');
      rg.addColorStop(1, 'rgba(255,215,130,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(p.x, p.y - 4, 72, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    ctx.font = '900 8px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 2; ctx.strokeStyle = '#000';
    R.texts.forEach((t) => { ctx.strokeText(t.text, t.x, t.y); ctx.fillStyle = t.col; ctx.fillText(t.text, t.x, t.y); });
    ctx.restore();
    hudDraw();
  }
  function drawEnemy(e) {
    const a = PA.DGART.m[e.type], sheet = img(a.u);
    const striking = e.wind > 0 || e.atkAnim > 0 || (e.dash && e.dash.warn <= 0);
    const fr = striking ? Math.min(5, Math.floor((1 - Math.max(0, e.wind) / 0.42) * 5)) : Math.floor(e.t * 8) % 6;
    const lungeX = e.atkAnim > 0 ? Math.cos(e.atkAng || 0) * Math.sin((e.atkAnim / 0.24) * Math.PI) * 5 : (e.wind > 0 ? -Math.cos(e.atkAng || 0) * 2.5 : 0);
    const lungeY = e.atkAnim > 0 ? Math.sin(e.atkAng || 0) * Math.sin((e.atkAnim / 0.24) * Math.PI) * 5 : (e.wind > 0 ? -Math.sin(e.atkAng || 0) * 2 : 0);
    ctx.save(); ctx.translate(Math.round(e.x + lungeX), Math.round(e.y + lungeY));
    // Telegraph merah saat monster ancang-ancang menyerang
    if (e.wind > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,70,50,0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 1, e.r + 7, 5.5, 0, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 1, e.r + 3, 4, 0, 0, 6.2832); ctx.fill();
    ctx.save(); if (e.face < 0) ctx.scale(-1, 1);
    if (e.hurt > 0) ctx.globalAlpha = 0.55;
    ctx.drawImage(sheet, fr * a.w, striking ? a.h : 0, a.w, a.h, -a.px, -a.py, a.w, a.h);
    ctx.restore(); ctx.globalAlpha = 1;
    // Efek tebasan / cakaran monster saat menyerang
    if (e.atkAnim > 0) {
      ctx.save();
      ctx.strokeStyle = '#ff6a4a';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = Math.min(1, e.atkAnim / 0.24);
      const ang = e.atkAng || 0;
      ctx.beginPath(); ctx.arc(Math.cos(ang) * 4, -5 + Math.sin(ang) * 4, e.r + 10, ang - 0.9, ang + 0.9); ctx.stroke();
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(Math.cos(ang) * 4, -5 + Math.sin(ang) * 4, e.r + 9, ang - 0.65, ang + 0.65); ctx.stroke();
      ctx.restore();
    }
    if (e !== R.boss) {
      const topY = -a.py - 2;
      if (e.name) {
        ctx.font = '900 5.5px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 1.6; ctx.strokeStyle = '#000';
        const lbl = e.name + ' Lv' + (e.lvl || 1);
        ctx.strokeText(lbl, 0, topY - 1);
        ctx.fillStyle = (e.lvl || 1) >= R.t.lvl + 5 ? '#ffb060' : '#ffe8a0';
        ctx.fillText(lbl, 0, topY - 1);
      }
      ctx.fillStyle = '#300'; ctx.fillRect(-10, topY + 1, 20, 2.5);
      ctx.fillStyle = '#ff5040'; ctx.fillRect(-10, topY + 1, Math.max(0, 20 * e.hp / e.max), 2.5);
    }
    ctx.restore();
  }
  function drawHero() {
    const p = R.p, s = S(), sh = R.sheet, rod = rodNow();
    const dir = Math.abs(p.fx) > Math.abs(p.fy) ? (p.fx < 0 ? 'left' : 'right') : p.fy < 0 ? 'up' : 'down';
    const x = Math.round(p.x), y = Math.round(p.y);
    const rl = roleNow(), H = (PA.GUILD_ROLES && rl.idle) ? { fw: 40, fh: 40, idle: rl.idle, walk: rl.walk, attack: rl.attack } : PA.DGHERO;
    ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 8, 3.5, 0, 0, 6.2832); ctx.fill();
    const base = Math.atan2(p.fy, p.fx);
    const drawSlash = () => {
      if (p.swing > 0) {
        ctx.save();
        ctx.strokeStyle = rod.skin.tip || '#a8f0ff';
        ctx.globalAlpha = Math.min(1, p.swing * 4.5);
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(x, y - 9, 23, base - 1.3, base + 1.3); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(x, y - 9, 22, base - 0.95, base + 0.95); ctx.stroke();
        ctx.restore();
      }
    };
    const blink = p.inv > 0 && Math.floor(R.time * 12) % 2;
    if (H) {
      const row = { down: 0, left: 1, right: 2, up: 3 }[dir] || 0;
      const anim = p.swing > 0 ? H.attack : (p.walk ? H.walk : H.idle);
      const fr = p.swing > 0
        ? Math.min(anim.n - 1, Math.floor((1 - Math.max(0, p.swing) / 0.18) * anim.n))
        : Math.floor((p.walk ? p.walk * 10 : R.time * 5)) % anim.n;
      const sheet = img(anim.u);
      const dw = 40, dh = 40; // crisp RPG Knight scaled neatly to dungeon tiles
      if (!blink && sheet.complete && sheet.naturalWidth) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(sheet, fr * H.fw, row * H.fh, H.fw, H.fh, x - dw / 2, y - dh + 10, dw, dh);
        ctx.imageSmoothingEnabled = false;
        ctx.restore();
      }
      drawSlash();
      ctx.fillStyle = '#fff'; ctx.font = '900 6px sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 1.6; ctx.strokeStyle = '#000';
      ctx.strokeText(s.name, x, y - 28); ctx.fillText(s.name, x, y - 28);
      return;
    }
    const sword = () => {
      const a = p.swing > 0 ? base - 1.4 + (1 - p.swing / 0.18) * 2.8 : base + 0.9;
      ctx.save(); ctx.translate(x + Math.cos(base) * 5, y - 9 + Math.sin(base) * 3); ctx.rotate(a);
      ctx.fillStyle = rod.skin.reel; ctx.fillRect(0, -1, 4, 2); ctx.fillRect(3, -4, 2, 8);
      ctx.fillStyle = rod.skin.acc; ctx.fillRect(5, -2, 13, 4); ctx.fillStyle = rod.skin.tip; ctx.fillRect(5, -1, 14, 1);
      ctx.restore();
      drawSlash();
    };
    if (dir === 'up') sword();
    if (!blink) ctx.drawImage(sh[dir][p.walk ? Math.floor(p.walk * 8) % 4 : 0], x - Math.round(sh.w / 2), y - sh.feetY);
    if (dir !== 'up') sword();
    ctx.fillStyle = '#fff'; ctx.font = '900 6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s.name, x, y - sh.feetY - 1);
  }
  const setText = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  function hudDraw() {
    const p = R.p, q = (c) => root.querySelector(c);
    q('.dg-hp i').style.width = (p.hp / p.max) * 100 + '%';
    setText(q('.dg-hp span'), Math.ceil(p.hp) + ' / ' + p.max);
    setText(q('.dg-goal'), R.boss ? 'Kalahkan ' + R.t.bn : condText());
    setText(q('.dg-gems'), '+' + R.earned + ' gems');
    const bb = q('.dg-boss');
    bb.hidden = !R.boss;
    if (R.boss) { bb.querySelector('i').style.width = Math.max(0, R.boss.hp / R.boss.max) * 100 + '%'; bb.style.setProperty('--bc', R.t.col); setText(bb.querySelector('b'), R.t.bn); }
    setText(q('.dg-skill small'), p.skill > 0 ? Math.ceil(p.skill) + 's' : skillName());
    q('.dg-skill').classList.toggle('off', p.skill > 0);
    const m = R.map, g = mini.getContext('2d');
    if (mini.width !== m.w * 3) { mini.width = m.w * 3; mini.height = m.h * 3; }
    g.clearRect(0, 0, mini.width, mini.height);
    for (let i = 0; i < m.g.length; i++) if (R.seen[i] && !m.g[i]) { g.fillStyle = '#6a7a9a'; g.fillRect((i % m.w) * 3, Math.floor(i / m.w) * 3, 3, 3); }
    const dot = (e, c, s) => { g.fillStyle = c; g.fillRect((e.x / T) * 3 - s / 2, (e.y / T) * 3 - s / 2, s, s); };
    if (R.phase === 'maze') { dot(R.door, R.cond.got >= R.cond.need ? '#7aff8a' : '#ff5a5a', 7); R.crystals.forEach((c) => dot(c, '#7ae8ff', 5)); }
    targets().forEach((e) => { if (R.seen[Math.floor(e.y / T) * m.w + Math.floor(e.x / T)]) dot(e, e === R.boss ? '#ff3030' : '#ffa040', e === R.boss ? 8 : 4); });
    dot(p, '#fff', 5);
  }

  /* ---------- layar & kontrol ---------- */
  const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyJ: 'atk', Space: 'atk' };
  function onKey(e) {
    if (!R || !$('dlg').hidden) return;
    const down = e.type === 'keydown';
    if (KEYS[e.code]) key[KEYS[e.code]] = down;
    else if (down && e.code === 'KeyK') skill();
    else if (down && e.code === 'Escape') leave();
    e.preventDefault(); e.stopImmediatePropagation();
  }
  const release = () => { holding = false; stick.x = stick.y = 0; Object.keys(key).forEach((k) => (key[k] = false)); const n = root && root.querySelector('.dg-joy i'); if (n) n.style.transform = ''; };
  const resize = () => { if (!cv) return; const k = Math.max(1.5, Math.min(innerWidth, innerHeight) / 190); cv.width = Math.ceil(innerWidth / k); cv.height = Math.ceil(innerHeight / k); };
  function leave() { if (R && !R.end) U.ask('Keluar dari dungeon? Kunci tidak dikembalikan.', exit, { yes: 'Keluar', cls: 'bad' }); }
  function build() {
    cv = h('canvas', { class: 'dg-cv' }); ctx = cv.getContext('2d'); mini = h('canvas', { class: 'dg-mini' });
    const joy = h('div', { class: 'dg-joy' }, h('i'));
    const drag = (e) => {
      const b = joy.getBoundingClientRect(), half = b.width / 2;
      let x = (e.clientX - b.left - half) / half, y = (e.clientY - b.top - half) / half; const n = Math.max(1, Math.hypot(x, y)); x /= n; y /= n;
      stick.x = x; stick.y = y; joy.firstChild.style.transform = `translate(${x * half * 0.6}px,${y * half * 0.6}px)`;
    };
    const stop = () => { stick.x = stick.y = 0; joy.firstChild.style.transform = ''; };
    joy.addEventListener('pointerdown', (e) => { try { joy.setPointerCapture(e.pointerId); } catch (x) { /* abaikan */ } drag(e); e.preventDefault(); });
    joy.addEventListener('pointermove', (e) => { if (joy.hasPointerCapture(e.pointerId)) drag(e); });
    joy.addEventListener('pointerup', stop); joy.addEventListener('pointercancel', stop);
    const atk = h('button', { class: 'dg-atk', onpointerdown: (e) => { e.preventDefault(); holding = true; attack(); }, onpointerup: () => (holding = false), onpointercancel: () => (holding = false), onpointerleave: () => (holding = false) }, 'SERANG');
    root = h('div', { id: 'dungeon' }, cv,
      h('div', { class: 'dg-top' }, h('div', { class: 'dg-hp' }, h('i'), h('span')), h('div', { class: 'dg-goal' }), h('div', { class: 'dg-gems' })),
      h('div', { class: 'dg-boss', hidden: true }, h('b'), h('div', null, h('i'))),
      mini, h('button', { class: 'btn sm bad dg-out', onclick: leave }, 'Keluar'), joy, atk,
      h('button', { class: 'dg-skill', onpointerdown: (e) => { e.preventDefault(); skill(); } }, 'JURUS', h('small')),
      h('div', { class: 'dg-end', hidden: true }));
    document.body.appendChild(root);
  }
  function loop(t) {
    if (!R) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t;
    if (document.hidden || !$('dlg').hidden) return;
    try { step(dt); draw(); } catch (e) { console.error(e); exit(); }
  }
  function start(i) {
    const s = S(), t = TIERS[i];
    if (R || !t) return 'busy';
    if (s.lvl < t.lvl) return 'lvl';
    if ((s.dkeys | 0) < t.keys) return 'key';
    s.dkeys = (s.dkeys | 0) - t.keys;
    G.cancelFishing(); G.save(); U.close(); preload();
    R = newRun(i);
    let cs = null; try { cs = PA.Cosm && PA.Cosm.self ? PA.Cosm.self() : null; } catch (e) { cs = null; }
    R.sheet = PA.charSheet(s.char, cs);
    build(); resize(); release();
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
    window.addEventListener('resize', resize); window.addEventListener('blur', release);
    last = performance.now(); raf = requestAnimationFrame(loop);
    return 'ok';
  }
  function exit() {
    if (!R) return;
    cancelAnimationFrame(raf); release(); R = null;
    window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true);
    window.removeEventListener('resize', resize); window.removeEventListener('blur', release);
    root.remove(); root = cv = ctx = mini = null;
    G.save(); G.emit('cos'); U.hud && U.hud(true);
  }

  function sellRelic(i) {
    const s = S(), t = TIERS[i];
    if (!s.relics || !(s.relics[t.boss] > 0)) return false;
    s.relics[t.boss]--; s.gems = (s.gems | 0) + t.rgem; G.save(); return true;
  }

  /* ---------- menu ---------- */
  function tab(b) {
    const s = S(), hs = heroStats();
    preload();
    b.appendChild(h('p', { class: 'small' }, 'Kunci: ' + (s.dkeys | 0) + ' · Nyawa ' + hs.hp + ' · Serangan ' + hs.atk + ' · Jurus: ' + skillName() + '. Kunci didapat dari Peti Kunci di Gacha.'));
    const list = h('div', { class: 'list rgrid' }); b.appendChild(list);
    TIERS.forEach((t, i) => {
      const a = PA.DGART.m[t.boss], face = h('canvas', { width: a.w, height: a.h, class: 'dg-face' });
      const paint = () => face.getContext('2d').drawImage(img(a.u), 0, 0, a.w, a.h, 0, 0, a.w, a.h);
      if (img(a.u).complete) paint(); else img(a.u).addEventListener('load', paint);
      const lock = s.lvl < t.lvl, noKey = (s.dkeys | 0) < t.keys;
      list.appendChild(h('div', { class: 'item rodc' }, h('h4', null, t.n), face,
        h('p', { class: 'small' }, 'Boss: ' + t.bn), h('p', { class: 'small' }, 'Hadiah: ' + t.gem + ' gems per monster, ' + t.bgem + ' gems dari boss'),
        h('button', { class: 'btn sm cta', disabled: lock || noKey, onclick: () => start(i) }, lock ? 'Butuh Lv ' + t.lvl : t.keys ? 'Masuk (' + t.keys + ' kunci)' : 'Masuk (gratis)'),
        s.relics && s.relics[t.boss] > 0 ? h('button', { class: 'btn sm', onclick: () => { if (sellRelic(i)) snd('sell'); U.refresh(); } }, 'Jual ' + t.relic + ' ×' + s.relics[t.boss] + ' (+' + t.rgem + ' gems)') : null));
    });
    b.appendChild(h('div', { class: 'sect' }, 'Skill dungeon · ' + (s.dpts | 0) + ' poin (1 poin tiap boss kalah)'));
    const tree = h('div', { class: 'list rgrid' }); b.appendChild(tree);
    SKILLS.forEach((k) => {
      const lock = k.need && lv(k.need) < 2;
      tree.appendChild(h('div', { class: 'item' }, h('div', { class: 'grow' }, h('h4', null, k.n + ' ' + lv(k.id) + '/5'), h('p', null, lock ? 'Butuh ' + SKILLS.find((x) => x.id === k.need).n + ' tingkat 2' : k.d)),
        h('button', { class: 'btn sm on', disabled: lock || lv(k.id) >= 5 || (s.dpts | 0) < 1, onclick: () => { if (learn(k.id)) snd('unlock'); U.refresh(); } }, '+')));
    });
  }
  U.registerTab({ id: 'dungeon', n: 'Dungeon', i: 'target', fn: tab }, 'gacha');

  PA.Dungeon = { TIERS, SKILLS, start, exit, attack, skill, learn, sellRelic, heroStats, makeMaze, flow, get run() { return R; }, get active() { return !!R; }, step, hit };
})();
