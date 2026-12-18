'use strict';
/* ============================================================
   RADELWISH MANIA — penghubung multiplayer ke game
   Presence (perahu pemain lain), pengumuman tangkapan, peringkat, lomba 10 menit.
   Semua opsional: tanpa konfigurasi Firebase, game tetap berjalan seperti biasa.
   ============================================================ */
PA.MP = (function () {
  const G = PA.G, D = PA.D, N = PA.Net, S = () => G.state;
  const M = {};

  /* ---------- tema lomba (berganti tiap 10 menit, sama untuk semua pemain) ---------- */
  const RPTS = [0, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512];
  M.THEMES = [
    { id: 'count', n: 'Terbanyak', d: 'Tangkap ikan sebanyak mungkin. Sampah tidak dihitung.', unit: 'ikan', agg: 'sum', pts: (it, f) => (f.ri > 0 ? 1 : 0), show: (v) => PA.fmtFull(v) + ' ikan' },
    { id: 'ratio', n: 'Si Raksasa', d: 'Ikan paling besar dibanding rekor spesiesnya. Mutasi Giant membantu.', unit: '%', agg: 'max', pts: (it, f) => (f.ri > 0 ? (it.kg / (f.kg[1] || 1)) * 100 : 0), show: (v) => v.toFixed(1) + '% rekor' },
    { id: 'rarity', n: 'Buru Langka', d: 'Poin rarity: Common 1, Uncommon 2, Rare 4, Epic 8, dan seterusnya dua kali lipat.', unit: 'poin', agg: 'sum', pts: (it, f) => RPTS[f.ri] || 0, show: (v) => PA.fmtFull(v) + ' poin' },
  ];
  M.themeOf = (cid) => M.THEMES[((cid % M.THEMES.length) + M.THEMES.length) % M.THEMES.length];
  M.rewardBase = () => Math.round(400 + 150 * S().lvl * Math.sqrt(S().lvl));
  M.RMULT = [1, 0.6, 0.35];
  M.PART = 0.1;

  /* ---------- state kecil di save ---------- */
  function mpState() { const s = S(); if (!s.mp || typeof s.mp !== 'object') s.mp = { claimed: {}, toasts: true, on: true }; if (!s.mp.claimed) s.mp.claimed = {}; return s.mp; }
  M.state = mpState;
  const U = () => PA.UI;
  const toast = (m, k) => { try { U().toast(m, k); } catch (e) { /* UI belum siap */ } };

  /* ---------- presence ---------- */
  let lastMe = '', lastPosK = '';
  const stOf = () => { const s = G.fs.st; return s === 'cast' || s === 'wait' ? 'wait' : s === 'bite' ? 'bite' : s === 'reel' ? 'reel' : 'idle'; };
  function syncMe() {
    const s = S(), Pl = PA.Play, P = Pl && Pl.P, st = stOf();
    const cur = { n: N.cleanName(s.name), lv: s.lvl, loc: s.loc, rod: s.rod, rs: G.skinOf().id === s.rod ? '' : G.skinOf().id, st, ch: s.char || 'mimi', pt: s.pet || '', md: Pl && Pl.mode === 'aq' ? 'a' : 'w', mp: PA.World ? PA.World.cur : 'pemula' };
    if (cur.md === 'a') cur.ao = PA.Aqua && PA.Aqua.visiting() ? PA.Aqua.visiting().uid : N.uid;
    if (P) {
      cur.x = Math.round(P.x); cur.y = Math.round(P.y); cur.d = P.dir | 0; cur.aim = Math.round((P.aim || 0) * 100) / 100;
      const c = G.fs && G.fs.cast; if (st !== 'idle' && c && c.x != null) { cur.bx = Math.round(c.x); cur.by = Math.round(c.y); } else { cur.bx = null; cur.by = null; }
    }
    if (PA.Hud) { cur.hd = PA.Hud.heldTag(); cur.em = PA.Hud.emoTag(); }
    if (PA.Cosm) { cur.cs = PA.Cosm.tag(); cur.ti = s.title || 'pemula'; cur.pf = PA.Cosm.pf(); cur.pi = (PA.Ctl && PA.Ctl.pid) || ''; }
    const slow = Object.assign({}, cur); delete slow.x; delete slow.y; delete slow.d; delete slow.aim;
    const key = JSON.stringify(slow);
    if (key !== lastMe) { lastMe = key; lastPosK = ''; N.setMe(cur); return; }
    const pk = cur.x + ',' + cur.y + ',' + cur.d + ',' + cur.aim;
    if (pk !== lastPosK && cur.x != null) { if (N.setPos({ x: cur.x, y: cur.y, d: cur.d, aim: cur.aim })) lastPosK = pk; }
  }

  /* ---------- pemain lain di dunia terbuka (posisi dihaluskan) ---------- */
  const vis = {}; let visT = 0;
  /* pemain dari game versi lama (tanpa posisi) ditaruh di tepi danau tempat ia memancing */
  const isLegacy = (p) => !p.x && !p.y;
  M.isLegacy = isLegacy;
  function legacyPos(p) {
    const Wd = PA.World; if (!Wd || !Wd.shoreSpot) return null;
    const sp = Wd.shoreSpot(p.loc || 'danau'), h = hash(p.uid);
    for (let k = 0; k < 30; k++) {
      const a = (h % 360) * 0.01745 + k * 0.9, r = 12 + (k % 6) * 5 + (h % 7), x = sp.x + Math.cos(a) * r, y = sp.y + Math.sin(a) * r;
      if (!Wd.boxBlocked(x, y)) return { x, y };
    }
    return { x: sp.x, y: sp.y };
  }
  const posFor = (p) => { if (!isLegacy(p)) return { x: p.x, y: p.y }; const k = 'L' + p.uid + p.loc; return (legacyCache[k] = legacyCache[k] || legacyPos(p)); };
  const legacyCache = {};
  /* posisi semua pemain di dunia (untuk peta & tombol "Temui") */
  const sameMap = (p) => (p.mp || 'pemula') === (PA.World ? PA.World.cur : 'pemula');
  M.positions = () => N.players.filter((p) => p.md !== 'a' && sameMap(p)).map((p) => Object.assign({ n: p.n, uid: p.uid, legacy: isLegacy(p) }, posFor(p) || { x: 0, y: 0 }));
  M.goTo = function (uid) {
    const p = N.players.find((q) => q.uid === uid), Pl = PA.Play; if (!p || !Pl) return 'none';
    if (Pl.mode === 'aq') return 'aq';
    if (G.fs.st !== 'idle') return 'busy';
    const v = vis[uid], pos = v ? { x: v.x, y: v.y } : posFor(p); if (!pos) return 'none';
    if (!sameMap(p)) { Pl.teleportMapXY(p.mp || 'pemula', pos.x, pos.y + 14); return 'ok'; }
    Pl.teleportXY(pos.x, pos.y + 14); return 'ok';
  };
  const roomKey = () => (PA.Aqua && PA.Aqua.visiting() ? PA.Aqua.visiting().uid : N.uid);
  M.others = function (mode, x0, y0, x1, y1) {
    if (N.status !== 'online') return [];
    const now = performance.now(), dt = Math.min(0.1, (now - (visT || now)) / 1000); visT = now;
    const want = mode === 'aq' ? 'a' : 'w', out = [], k = 1 - Math.exp(-dt * 5);
    const seen = {};
    N.players.slice(0, 40).forEach((p) => {
      const leg = isLegacy(p);
      if (leg ? want !== 'w' : p.md !== want) return;
      if (want === 'w' && !sameMap(p)) return;
      if (want === 'a' && (p.ao || '') !== roomKey()) return;
      const tp = posFor(p); if (!tp) return;
      seen[p.uid] = 1;
      let v = vis[p.uid];
      if (!v) v = vis[p.uid] = { x: tp.x, y: tp.y, dir: p.d, mv: false, seed: hash(p.uid) % 100 / 10 };
      if (v.lx !== tp.x || v.ly !== tp.y) { // paket posisi baru: taksir kecepatan lalu perkirakan ke depan
        const nt = performance.now(), gap = Math.min(1, Math.max(0.05, (nt - (v.ut || nt - 150)) / 1000));
        const nvx = (tp.x - (v.lx == null ? tp.x : v.lx)) / gap, nvy = (tp.y - (v.ly == null ? tp.y : v.ly)) / gap;
        v.vx = Math.hypot(nvx, nvy) > 140 ? 0 : (v.vx || 0) * 0.4 + nvx * 0.6; v.vy = Math.hypot(nvx, nvy) > 140 ? 0 : (v.vy || 0) * 0.4 + nvy * 0.6;
        v.lx = tp.x; v.ly = tp.y; v.ut = nt;
      }
      const ahead = Math.min(0.22, (now - (v.ut || now)) / 1000 + 0.1), still = now - (v.ut || now) > 700;
      const gx = tp.x + (still ? 0 : (v.vx || 0) * ahead), gy = tp.y + (still ? 0 : (v.vy || 0) * ahead);
      const dx = gx - v.x, dy = gy - v.y, dist = Math.hypot(dx, dy), kk = 1 - Math.exp(-dt * 10);
      if (dist > 220) { v.x = tp.x; v.y = tp.y; v.vx = v.vy = 0; } else { v.x += dx * kk; v.y += dy * kk; }
      v.mv = dist > 1.2 && !still;
      if (v.mv) v.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : (dy > 0 ? 0 : 1); else v.dir = leg ? 0 : p.d;
      if (v.x < x0 || v.x > x1 || v.y < y0 || v.y > y1) return;
      const ch = p.ch || ((D.CHARS.filter((c) => !c.custom))[hash(p.uid) % (D.CHARS.length - 2)] || { id: 'mimi' }).id;
      out.push({ uid: p.uid, n: p.n, lv: p.lv, x: v.x, y: v.y, dir: v.dir, ch, mv: v.mv, st: leg ? 'idle' : p.st, aim: p.aim, rod: p.rod, bx: p.bx, by: p.by, seed: v.seed, rs: p.rs || '', hd: p.hd || '', em: p.em || '', cs: p.cs || '', ti: p.ti || '', pt: p.pt || '' });
    });
    for (const u in vis) if (!seen[u]) delete vis[u];
    return out;
  };
  M.sync = syncMe;
  /* bagikan akuarium sendiri bila berubah (dan saat baru online) */
  let lastPk = '';
  setInterval(() => {
    if (N.status !== 'online' || !PA.Aqua) return;
    const s = S(), pk = PA.Aqua.pack() + '|' + s.aqTheme + '|' + s.aqSlots;
    if (pk === lastPk) return; lastPk = pk;
    N.putAq({ aq: PA.Aqua.pack(), th: s.aqTheme, sl: s.aqSlots }).then((ok) => { if (!ok) lastPk = ''; });
  }, 5000);
  N.on && N.on('status', () => { lastPk = ''; });
  /* kunjungi akuarium pemain lain */
  M.visitAq = async function (uid) {
    const Pl = PA.Play; if (!Pl || N.status !== 'online') return 'off';
    if (Pl.mode === 'aq') return 'aq';
    if (G.fs.st !== 'idle') return 'busy';
    let d = null; try { d = await N.getAq(uid); } catch (e) { return 'err'; }
    if (!d) return 'none';
    d.aq = PA.Aqua.unpack(d.aq); d.th = D.AQTI[d.th] ? d.th : 'klasik'; d.sl = Math.max(4, Math.min(24, d.sl || 4));
    if (G.fs.st !== 'idle' || Pl.mode === 'aq') return 'busy';
    Pl.enterAq(d); return 'ok';
  };
  M.noteSay = (uid, m) => { said[uid] = { m, t: Date.now() }; };
  M.saidOf = (uid) => { const x = said[uid]; return x && Date.now() - x.t < 6500 ? x.m : ''; };
  M.posOf = (uid) => (vis[uid] ? { x: vis[uid].x, y: vis[uid].y } : null);

  /* ---------- pemain lain di danau yang sama ---------- */
  const said = {};
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  M.ghosts = function (max) {
    if (N.status !== 'online' || !max) return [];
    const loc = S().loc, pl = N.players.filter((p) => p.loc === loc).slice(0, 14);
    const taken = new Array(max).fill(false), out = [], now = Date.now();
    pl.forEach((p) => {
      let sl = hash(p.uid) % max, k = 0;
      while (taken[sl] && k < max) { sl = (sl + 1) % max; k++; }
      if (taken[sl]) return;
      taken[sl] = true;
      const sy = said[p.uid];
      out.push(Object.assign({ slot: sl, say: sy && now - sy.t < 7000 ? sy.m : '' }, p));
    });
    return out;
  };
  M.sameRoom = () => {
    const Pl = PA.Play, P = Pl && Pl.P, md = Pl && Pl.mode === 'aq' ? 'a' : 'w';
    return N.players.filter((p) => p.md === md && (md === 'a' || sameMap(p)) && (md === 'a' ? (p.ao || '') === roomKey() : (!P || Math.hypot(p.x - P.x, p.y - P.y) < 500))).length;
  };

  /* ---------- peringkat ---------- */
  function lbPayload() {
    const s = S(), st = s.stats, dr = st.devRar || {};
    let tr = 0; for (let i = 10; i >= 0; i--) if ((st.byRar[i] || 0) - (dr[i] || 0) > 0) { tr = i; break; }
    return { lv: s.lvl, tc: Math.max(0, st.catches - (st.devN || 0)), dx: Object.keys(s.dex).length, bf: st.bestFish || '', bw: st.best || 0, tr,
      ad: Math.max(0, (st.byRar[9] || 0) - (dr[9] || 0)), gr: Math.max(0, (st.byRar[10] || 0) - (dr[10] || 0)), er: st.earned || 0, st: s.stars || 0 };
  }
  let lbDirty = true, lbT = 0, lbLast = 0;
  function lbPush(force) {
    if (N.status !== 'online') return;
    if (!lbDirty && !force) return;
    const wait = 8000 - (Date.now() - lbLast);
    if (wait > 0 && !force) { if (!lbT) lbT = setTimeout(() => { lbT = 0; lbPush(); }, wait); return; }
    lbLast = Date.now(); lbDirty = false; N.putLB(lbPayload());
  }
  M.markLB = () => { lbDirty = true; };

  /* ---------- lomba ---------- */
  let mc = { cid: 0, s: 0, c: 0 }, cT = 0;
  function contestSync() {
    const cid = N.cid();
    if (mc.cid !== cid) mc = { cid, s: 0, c: 0 };
    return M.themeOf(cid);
  }
  function contestAdd(it, f) {
    const th = contestSync(), p = th.pts(it, f);
    if (p <= 0) return;
    mc.s = th.agg === 'sum' ? mc.s + p : Math.max(mc.s, p); mc.c++;
    if (!cT) cT = setTimeout(() => { cT = 0; N.putContest(mc.cid, { s: mc.s, c: mc.c }); }, 2500);
  }
  M.myScore = () => { contestSync(); return mc; };
  N.on('contest', (c) => {
    // setelah muat ulang halaman, lanjutkan dari skor yang sudah tersimpan di server
    contestSync();
    const mine = c.entries.find((e) => e.u === N.uid);
    if (mine && c.cid === mc.cid && mine.s > mc.s) { mc.s = mine.s; mc.c = Math.max(mc.c, mine.c); }
  });
  async function claim() {
    if (N.status !== 'online') return;
    const cur = N.cid(), cl = mpState().claimed;
    for (let c = cur - 1; c >= cur - 3; c--) {
      if (cl[c] !== undefined) continue;
      let entries; try { entries = await N.getContest(c); } catch (e) { continue; }
      cl[c] = 0;
      const i = entries.findIndex((e) => e.u === N.uid);
      if (i < 0 || entries[i].s <= 0) continue;
      const coins = Math.round(M.rewardBase() * (i < 3 ? M.RMULT[i] : M.PART));
      G.addCoins(coins); cl[c] = coins; G.save();
      PA.Audio.play(i < 3 ? 'unlock' : 'sell');
      toast(i < 3 ? `Lomba ${M.themeOf(c).n}: juara ${i + 1}! +${PA.fmt(coins)} koin` : `Lomba ${M.themeOf(c).n}: ikut serta +${PA.fmt(coins)} koin`, 'good');
      M.lastResult = { cid: c, rank: i + 1, coins, of: entries.length };
    }
    Object.keys(cl).map(Number).filter((k) => k < cur - 30).forEach((k) => delete cl[k]);
  }
  N.on('contestEnd', () => { setTimeout(claim, 1500); });
  M.claim = claim;

  /* ---------- pengumuman ---------- */
  let annT = 0;
  function announce(e, f) {
    const el = document.getElementById('announce'); if (!el) return;
    el.textContent = '';
    const r = D.RAR[f.ri];
    const b = document.createElement('div'); b.className = 'annbox' + (r.prism ? ' prism' : '');
    b.style.setProperty('--rc', r.color);
    b.textContent = `★ ${e.n} menangkap ${f.name.toUpperCase()}! (${r.name}) ★`;
    el.appendChild(b);
    clearTimeout(annT); annT = setTimeout(() => { el.textContent = ''; }, 5200);
  }
  N.on('feedLive', (e) => {
    const f = D.FI[e.f]; if (!f) return;
    PA.Render.ghostPop(e.u, f.name, D.RAR[f.ri].color, f.ri);
    if (mpState().toasts === false) return;
    const mut = e.m && D.MI[e.m] ? ' ' + D.MI[e.m].name : '';
    if (f.ri >= 9) { announce(e, f); PA.Audio.play('unlock'); }
    else if (f.ri >= 8) toast(`${e.n} dapat ${f.name}${mut} (${D.RAR[f.ri].name})`, 'warn');
  });
  let unread = 0;
  M.unread = () => unread;
  M.readChat = () => { unread = 0; setNet(); };
  N.on('chatLive', (e) => { said[e.u] = { m: e.m, t: Date.now() }; if (!M.chatOpen || !M.chatOpen()) { unread++; setNet(); } });

  /* ---------- tangkapan sendiri ---------- */
  G.on('catch', (results) => {
    results.forEach((r) => {
      const it = r.item; if (!it || it.dev) return;
      const f = D.FI[it.id]; if (!f) return;
      lbDirty = true;
      if (N.status !== 'online') return;
      contestAdd(it, f);
      if (f.ri >= 8) N.postFeed({ f: f.id, r: f.ri, m: it.mut || it.size || null, w: it.kg });
    });
    lbPush(results.some((r) => r.item && D.FI[r.item.id] && D.FI[r.item.id].ri >= 3));
  });
  G.on('level', () => { lbDirty = true; });

  /* ---------- HUD & status ---------- */
  function setNet() {
    const b = document.getElementById('btn-net'); if (!b) return;
    const st = N.status;
    b.dataset.st = st;
    b.querySelector('em').textContent = unread ? String(Math.min(unread, 9)) + (unread > 9 ? '+' : '') : st === 'online' ? String(N.players.length + 1) : '';
    b.title = st === 'online' ? 'Online: ' + (N.players.length + 1) + ' pemain' : st === 'connecting' ? 'Menyambung…' : st === 'error' ? N.error : 'Online belum aktif';
    const sp = document.getElementById('splash-net');
    if (sp) sp.textContent = st === 'online' ? 'Online · ' + (N.players.length + 1) + ' pemain di server' : st === 'connecting' ? 'Menyambung ke server…' : st === 'error' ? 'Server online belum terhubung (game tetap bisa dimainkan)' : 'Pancing · Koleksi · Mabar';
  }
  N.on('status', setNet); N.on('presence', setNet);

  M.connect = function () { N.disconnect(); mpState().on = true; return N.connect(); };
  M.disconnect = function () { mpState().on = false; N.disconnect(); };

  M.init = function () {
    mpState();
    syncMe();
    setInterval(syncMe, 120);
    setInterval(() => { lbPush(); }, 60000);
    setInterval(() => { if (N.status === 'online') { contestSync(); } }, 5000);
    setNet();
    if (N.configured() && mpState().on !== false) N.connect();
    N.on('status', (s) => { if (s === 'online') { lbDirty = true; lbPush(true); setTimeout(claim, 2500); } });
  };
  return M;
})();
