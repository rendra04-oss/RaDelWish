'use strict';
/* ============================================================
   RADELWISH MANIA — logika game: state, peluang, memancing, ekonomi
   ============================================================ */
(function () {
  const D = PA.D;
  const { clamp } = PA;
  const G = (PA.G = {});
  const SAVE_KEY = 'radelwish.save.v2', OLD_SAVE_KEY = '';
  const DAY_LEN = 3600; // detik per hari-game

  /* ---------- event kecil ---------- */
  const L = {};
  G.on = (e, f) => ((L[e] = L[e] || []).push(f), f);
  G.emit = (e, d) => (L[e] || []).forEach((f) => { try { f(d); } catch (err) { console.error(err); } });

  /* ---------- state ---------- */
  function newState() {
    return {
      v: 1, name: 'PlayerNew', coins: 100, lvl: 1, xp: 0, sp: 0, stars: 0, gems: 0,
      skills: {}, rods: ['bambu'], rod: 'bambu', baits: { roti: 12 }, bait: 'roti',
      loc: 'danau', locs: ['danau'], bag: [], hot: [null, null, null, null, null, null, null, null], hsel: 0, bagUp: 0, uid: 1, dex: {}, ach: {},
      stats: { casts: 0, catches: 0, muts: 0, earned: 0, byRar: {}, perfect: 0, sinceAdmin: 0, escapes: 0, play: 0, best: 0, bestFish: null },
      quests: { day: '', list: [] },
      aq: [], aqSlots: 4, aqLast: Date.now(), aqTheme: 'klasik', aqThemes: ['klasik'],
      char: 'cowok', look: null, outfits: [], pet: 'oren', pets: ['oren'], found: {}, pos: null, boats: [], boat: '', wv: 0, sailed: 0,
      set: { music: 0.5, sfx: 0.8, comfort: false, reduceFx: false, vibrate: true, autoSell: -1, skipCard: false, scale: 0, zoom: 1, fov: 70, autoHot: true, gfx: 'auto', fps: 60, parts: true, wanim: true, chatShow: true },
      hud: {}, daily: { day: '', got: 0 }, cos: { hat: '', back: '', aura: '' }, cosOwn: [], title: 'pemula',
      seenTut: false,
    };
  }
  G.state = newState();

  /* v4.15: pohon skill, rebirth & skin joran dihapus. Simpanan lama dikembalikan nilainya, sekali saja. */
  G.migrate = function (s) {
    if (s.mig2) return;
    const OLD = { dbl: 3, auto: 5 }; let sp = 0;
    for (const id in s.skills || {}) {
      const sd = D.SI[id];
      for (let i = 0; i < (s.skills[id] | 0); i++) sp += sd ? (Array.isArray(sd.cost) ? sd.cost[i] || 0 : sd.cost) : OLD[id] || 0;
    }
    s.skills = {}; s.sp = (s.sp | 0) + sp;
    const gems = (s.stars | 0) * 150; s.gems = (s.gems | 0) + gems; s.stars = 0;
    let coins = 0; (s.rodSkins || []).forEach((id) => { if (D.ROI[id]) coins += Math.max(50, Math.round(D.ROI[id].price * 0.25)); });
    s.coins += coins; delete s.rodSkins; delete s.rodSkin;
    if (s.set) delete s.set.assist;
    if (s.hud) { delete s.hud.stats; delete s.hud.aimj; delete s.hud.buffs; }
    if (D.STI && !D.STI[s.title]) s.title = 'pemula';
    s.mig2 = { sp, gems, coins, seen: !(sp || gems || coins) };
  };
  G.load = function () {
    try {
      const raw = localStorage.getItem(SAVE_KEY) || (OLD_SAVE_KEY ? localStorage.getItem(OLD_SAVE_KEY) : null);
      if (raw) G.state = merge(newState(), JSON.parse(raw));
      if (PA.fixAvatar) PA.fixAvatar(G.state); /* avatar anime lama -> cowok/cewek + hadiah item imut */
      G.migrate(G.state);
      if (G.state.set) { delete G.state.set.dev; if (!G.state.set.gfxMig) { G.state.set.gfxMig = 1; if (G.state.set.gfx === 'med') G.state.set.gfx = 'auto'; } }
    } catch (e) { console.warn('save rusak', e); }
    return G.state;
  };
  function merge(base, src) {
    for (const k in src) {
      if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], src[k]);
      else base[k] = src[k];
    }
    return base;
  }
  G.save = function () {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.state)); return true; } catch (e) { return false; }
  };
  G.exportSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(G.state))));
  G.importState = function (obj) {
    if (!obj || typeof obj !== 'object' || obj.v !== 1 || !Array.isArray(obj.rods)) return false;
    G.state = merge(newState(), obj); if (PA.fixAvatar) PA.fixAvatar(G.state); G.migrate(G.state); G.save(); return true;
  };
  G.importSave = function (str) {
    try { return G.importState(JSON.parse(decodeURIComponent(escape(atob(str.trim()))))); } catch (e) { return false; }
  };
  G.reset = function () { G.state = newState(); G.state.mig2 = { seen: true }; G.save(); G.emit('reset'); };

  /* ---------- lingkungan: waktu & cuaca ---------- */
  G.env = { t: 0.18, weather: 'clear', wTimer: 120, wAmt: 0, wk: 'rain' };
  /* cuaca & musim: bonus gameplay (luck, speed, mut, ctrl, val, xp) dan teks */
  G.WEATHER = {
    clear: { n: 'Cerah' },
    rain: { n: 'Hujan', w: 30, t: [50, 110], luck: 0.05, speed: 0.1, msg: 'Hujan turun… Luck +5%, gigitan +10%' },
    snow: { n: 'Musim Salju', w: 18, t: [60, 120], luck: 0.08, mut: 0.02, speed: -0.04, msg: 'Salju turun! Luck +8%, mutasi +2%, gerak melambat' },
    heat: { n: 'Musim Panas', w: 18, t: [60, 120], speed: 0.15, val: 0.1, luck: -0.02, msg: 'Terik matahari! Gigitan +15%, harga jual +10%' },
    sakura: { n: 'Musim Sakura', w: 22, t: [60, 130], luck: 0.1, xp: 0.1, msg: 'Kelopak sakura berguguran! Luck +10%, XP +10%' },
    storm: { n: 'Badai Angin', w: 12, t: [40, 80], luck: 0.25, speed: 0.2, ctrl: -0.08, msg: 'Badai angin! Luck +25%, gigitan +20%, tapi tarikan lebih berat' },
  };
  G.wx = () => G.WEATHER[G.env.weather] || G.WEATHER.clear;
  G.forcedWeather = () => '';
  G.hour = () => (G.env.t * 24 + 6) % 24;
  G.isNight = () => { const h = G.hour(); return h >= 19.5 || h < 5; };
  G.daylight = function () {
    const h = G.hour();
    if (h >= 7 && h <= 17) return 1;
    if (h > 17 && h < 20) return 1 - (h - 17) / 3;
    if (h >= 5 && h < 7) return (h - 5) / 2;
    return 0;
  };
  G.fmtClock = () => { const h = G.hour(); return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); };

  /* ---------- statistik turunan ---------- */
  const sk = (id) => G.state.skills[id] || 0;
  G.skill = sk;
  G.rodOf = () => D.ROI[G.state.rod] || D.RODS[0];
  G.locOf = () => D.LI[G.state.loc] || D.LOCS[0];
  G.baitOf = () => { const s = G.state; return s.bait && s.baits[s.bait] > 0 ? D.BI[s.bait] : null; };

  G.calc = function (perfect) {
    const s = G.state, rod = G.rodOf(), loc = G.locOf(), bait = G.baitOf();
    const rc = G.rcm || ((k) => 1);
    const secB = !!(PA.World && PA.World.secretAt && PA.Play && PA.Play.P && PA.Play.mode === 'world' && PA.World.secretAt((G.fs && G.fs.cast ? G.fs.cast.x : PA.Play.P.x), (G.fs && G.fs.cast ? G.fs.cast.y : PA.Play.P.y)));
    let luck = (secB ? 0.12 : 0) + 1 + rod.luck + sk('luck') * 0.04 + Math.min(s.lvl, 100) * 0.004 + Math.max(0, s.lvl - 100) * 0.0005 + loc.luck + (perfect ? 0.1 : 0) + (G.wx().luck || 0);
    let speed = 1 + rod.speed + sk('speed') * 0.05 + (G.wx().speed || 0);
    let mut = 0.03 + rod.mut + sk('mut') * 0.006 + (G.wx().mut || 0);
    let val = 1 + rod.val + sk('merch') * 0.05 + (G.wx().val || 0);
    let trash = 1 - sk('hunter') * 0.08;
    let admin = rod.admin * Math.pow(1.25, sk('admin')) * (loc.id === 'hampa' ? 1.5 : 1);
    if (bait) {
      luck += bait.luck; speed += bait.speed; mut += bait.mut || 0; val += bait.val || 0;
      trash *= 1 - bait.trash; admin *= bait.admin || 1;
      if (bait.water && bait.water === loc.water) luck += bait.wluck || 0;
      if (bait.zones && bait.zones.includes(loc.id)) luck += bait.zl || 0;
    }
    const pk = G.petPerk ? G.petPerk() : {};
    luck += pk.luck || 0; speed += pk.speed || 0; mut += pk.mut || 0; val += pk.val || 0; trash *= 1 - (pk.trash || 0); admin *= 1 + (pk.admin || 0);
    const cb = G.cosBonus ? G.cosBonus() : {};
    luck += cb.luck || 0; speed += cb.speed || 0; mut += cb.mut || 0; val += cb.val || 0;
    luck *= rc('luck'); speed *= rc('speed'); mut *= rc('mut'); val *= rc('coin'); admin *= rc('adm');
    if (PA.Rust) { luck = PA.Rust.calcVipLuck(luck, s.vip); val = PA.Rust.calcVipVal(val, s.vip); } else if (s.vip) { luck *= 1.20; val *= 1.30; }
    const strength = 1 + sk('str') * 0.04;
    const ctrl = rod.ctrl + (G.wx().ctrl || 0) + sk('ctrl') * 0.03 + 0.14 /* bantuan tarik tetap: Sedang */ + (pk.ctrl || 0);
    const aB = loc.aBase || D.ADMIN_BASE_ODDS, aM = loc.aMin || D.ADMIN_MIN_ODDS;
    const odds = PA.Rust ? PA.Rust.calcOddsMult(aB, admin, aM) : clamp(aB / admin, aM, aB);
    const godds = clamp(D.GREAT_BASE_ODDS / (admin * rc('great')), D.GREAT_MIN_ODDS, D.GREAT_BASE_ODDS);
    return {
      luck, speed, mut: Math.min(mut, 0.6), val, trash: Math.max(0.05, trash), admin, adminOdds: odds, greatOdds: godds,
      strength, ctrl, xp: (1 + sk('xp') * 0.06) * (1 + (pk.xp || 0)) * (1 + (cb.xp || 0)) * (1 + (G.wx().xp || 0)) * rc('xp'), hook: 1.1 + sk('hook') * 0.4, dbl: rod.dbl || 0, lelang: sk('lelang') * 0.04, senar: sk('senar') * 0.06, kilat: sk('kilat') * 0.02,
      hunter: sk('hunter'), power: rod.p, save: sk('bait') * 0.06, szb: secB ? Math.max((loc.szb || 1) * 2.5, 3) : (loc.szb || 1), pet: G.petPerk ? G.petPerk() : {},
    };
  };

  /* bobot rarity (tanpa ADMIN) → array 0..8 */
  G.rarityWeights = function (c) {
    return D.RAR.slice(0, 9).map((r, i) => {
      let w;
      if (r.k < 0) w = (r.w * c.trash) / (1 + (c.luck - 1) * -r.k);
      else w = r.w * (1 + (c.luck - 1) * r.k);
      if (i >= 3) w *= 1 + c.hunter * 0.04;
      return w;
    });
  };
  /* tabel peluang tampilan: [ {rar, p} ] */
  G.oddsTable = function (c) {
    c = c || G.calc();
    const w = G.rarityWeights(c), sum = w.reduce((a, b) => a + b, 0), pa = 1 / c.adminOdds, pg = 1 / c.greatOdds;
    const out = w.map((x, i) => ({ i, p: (x / sum) * (1 - pa - pg) }));
    out.push({ i: 9, p: pa });
    out.push({ i: 10, p: pg });
    return out;
  };

  /* ---------- pemilihan ikan ---------- */
  function pickWeighted(arr, wf) {
    let sum = 0; const ws = arr.map((a) => { const w = wf(a); sum += w; return w; });
    let r = Math.random() * sum;
    for (let i = 0; i < arr.length; i++) { r -= ws[i]; if (r <= 0) return { item: arr[i], p: ws[i] / sum }; }
    return { item: arr[arr.length - 1], p: ws[ws.length - 1] / sum };
  }
  G.pickSpecies = function (ri, locId) {
    const night = G.isNight();
    const rar = D.RAR[ri].id;
    let pool = D.byRarity[rar].filter((f) => f.locs.includes(locId));
    if (!pool.length) pool = D.byRarity[rar].filter((f) => !f.excl);
    if (!pool.length) pool = D.byRarity.common;
    // spot tersembunyi: ikan eksklusifnya jauh lebih sering muncul daripada ikan ADMIN umum
    const hid = D.LI[locId] && D.LI[locId].hidden;
    return pickWeighted(pool, (f) => (f.night ? (night ? 3 : 0.3) : 1) * (hid && f.excl ? 6 : 1));
  };
  G.rollMut = function (c, force) {
    const rod = G.rodOf();
    if (!force && Math.random() > c.mut) return { mut: null, size: null };
    const mb = rod.mb || {};
    return { mut: pickWeighted(D.MUTS, (m) => m.w * (mb[m.id] || 1)).item.id };
  };
  /* tingkat ukuran: tiny / giant / ultra / kolosal / gigantic (terpisah dari mutasi) */
  G.rollSize = function (c, force) {
    if (force) return force;
    const rp = (G.rodOf && G.rodOf().p) || 1;
    // joran pemula (p=1..2) sangat jarang menarik ukuran Giant ke atas agar ekonomi seimbang
    const rodMul = rp <= 1 ? 0.08 : rp === 2 ? 0.25 : rp === 3 ? 0.45 : rp === 4 ? 0.65 : Math.min(1.2, 0.75 + (rp - 5) * 0.09);
    const hb = c.szb || 1, k = rodMul * (1 + G.skill('giant') * 0.15) * (1 + Math.max(0, c.luck - 1) * 0.12);
    let r = Math.random();
    for (let i = D.SIZES.length - 1; i >= 0; i--) {
      const z = D.SIZES[i];
      const tierPenalty = z.tier >= 3 && rp <= 2 ? 0.15 : z.tier >= 2 && rp <= 1 ? 0.2 : 1;
      const p = z.p * (z.tier > 0 ? k * tierPenalty * (1 + (hb - 1) * z.hb) : 1);
      if (r < p) return z.id;
      r -= p;
    }
    return null;
  };
  G.makeItem = function (fish, mut, size) {
    let lo = fish.kg[0], hi = fish.kg[1];
    if (fish.ri >= 9) { lo = Math.max(lo, 25); hi = Math.max(hi, lo * 30); } // ADMIN & GREATEST: bobot besar & acak, tidak ringan
    const kgR = [lo, hi]; lo *= 0.6; hi *= 1.6;
    let kg = lo * Math.pow(hi / lo, Math.pow(Math.random(), 1.25)); // bobot acak (skala log) di seluruh rentang
    if (size) kg *= D.MI[size].size;
    const avg = (kgR[0] + kgR[1]) / 2 || 1;
    const sizeF = clamp(Math.pow(kg / avg, 0.5), 0.4, 3);
    let m = 1;
    if (mut) m *= D.MI[mut].m;
    if (size) m *= D.MI[size].m;
    return { uid: G.state.uid++, id: fish.id, kg, mut: mut || null, size: size || null, base: Math.round(fish.price * sizeF * m), t: Date.now(), fav: false };
  };
  G.valueOf = (it, c) => { c = c || G.calc(); return Math.max(1, Math.round(it.base * c.val * (it.mut ? 1 + (c.lelang || 0) : 1))); };

  /* simulasi satu tangkapan (dipakai game & uji statistik) */
  G.rollCatch = function (c, opts) {
    opts = opts || {};
    c = c || G.calc();
    const loc = opts.loc || G.state.loc;
    let ri, pr;
    const pAdmin = 1 / c.adminOdds, pGreat = 1 / c.greatOdds;
    const _cx = G.fs && G.fs.cast ? G.fs.cast.x : (PA.Play && PA.Play.P ? PA.Play.P.x : -9999);
    const _cy = G.fs && G.fs.cast ? G.fs.cast.y : (PA.Play && PA.Play.P ? PA.Play.P.y : -9999);
    const inPuddle = !!(PA.World && PA.World.isSecretPuddle && PA.World.isSecretPuddle(_cx, _cy));
    if (inPuddle) { ri = 7; pr = 1; }
    else if (!opts.noAdmin && Math.random() < pGreat) { ri = 10; pr = pGreat; }
    else if (!opts.noAdmin && Math.random() < pAdmin) { ri = 9; pr = pAdmin; }
    else {
      const w = G.rarityWeights(c);
      const pk = pickWeighted(w.map((x, i) => ({ x, i })), (o) => o.x);
      ri = pk.item.i; pr = pk.p * (1 - pAdmin - pGreat);
    }
    const sp = G.pickSpecies(ri, loc);
    const mz = ri === 0 ? { mut: null } : G.rollMut(c, opts.forceMut);
    const item = G.makeItem(sp.item, mz.mut, ri === 0 ? null : G.rollSize(c, opts.forceSize));
    item.odds = pr * sp.p; item.rodds = pr;
    return item;
  };

  /* ---------- XP / level ---------- */
  G.spGain = (lv) => (lv <= 200 ? 1 : 0) + (lv % 5 === 0 ? 1 : 0); // poin skill saat mencapai level lv
  G.addXp = function (n) {
    const s = G.state;
    if (s.lvl >= D.MAX_LV) return;
    s.xp += PA.Rust ? PA.Rust.calcXp(n, s.vip) : Math.round(n * (s.vip ? 1.25 : 1));
    let up = 0;
    while (s.lvl < D.MAX_LV && s.xp >= D.xpNeed(s.lvl)) {
      s.xp -= D.xpNeed(s.lvl); s.lvl++; up++;
      s.sp += G.spGain(s.lvl);
    }
    if (up) { G.emit('level', s.lvl); }
  };
  G.addGems = function (n, why) { const s = G.state; s.gems = Math.max(0, (s.gems | 0) + Math.round(n)); if (n > 0) G.emit('gems', { n, why }); };
  G.addCoins = function (n) { G.state.coins += Math.round(n); G.state.stats.earned += Math.max(0, Math.round(n)); };

  /* ---------- tangkapan selesai ---------- */
  G.registerCatch = function (item) {
    const s = G.state, f = D.FI[item.id], c = G.calc();
    const ri = f.ri;
    s.stats.catches++; s.stats.byRar[ri] = (s.stats.byRar[ri] || 0) + 1;
    if (item.dev) { s.stats.devN = (s.stats.devN || 0) + 1; s.stats.devRar = s.stats.devRar || {}; s.stats.devRar[ri] = (s.stats.devRar[ri] || 0) + 1; }
    if (item.mut || item.size) s.stats.muts++;
    s.stats.sinceAdmin = ri >= 9 ? 0 : s.stats.sinceAdmin;
    let d = s.dex[item.id];
    const isNew = !d;
    if (!d) d = s.dex[item.id] = { n: 0, best: 0, muts: {}, first: Date.now() };
    d.n++;
    const rec = item.kg > d.best;
    if (rec) d.best = item.kg;
    const newMut = [item.mut, item.size].filter((m) => m && !d.muts[m]);
    [item.mut, item.size].forEach((m) => { if (m) d.muts[m] = (d.muts[m] || 0) + 1; });
    if (item.kg > s.stats.best && ri > 0 && !item.dev) { s.stats.best = item.kg; s.stats.bestFish = item.id; }
    let xp = D.RAR[ri].xp * (1 + (item.mut ? 0.4 : 0) + (item.size ? 0.15 : 0)) * c.xp;
    if (isNew) xp *= 1.5;
    // "Incaran hari ini": satu spesies per perairan memberi XP +100%
    let target = false;
    try { const tg = G.dailyTarget(s.loc); if (tg && tg.fish.id === item.id && !item.dev) { target = true; xp *= 2; if (s.daily.day !== tg.day) { s.daily.day = tg.day; s.daily.got = 0; } s.daily.got++; } } catch (e) { /* abaikan */ }
    G.addXp(xp);
    // quest & achievement
    G.qEvent('catch', 1);
    if (ri >= 2) G.qEvent('catchU', 1);
    if (ri >= 3) G.qEvent('catchR', 1);
    if (item.mut || item.size) G.qEvent('mut', 1);
    if (ri === 0) G.qEvent('trash', 1);
    if (ri > 0 && Math.random() < sk('permata') * 0.005) G.addGems(5, 'skill');
    G.checkAch();
    return { isNew, rec, newMut, xp: Math.round(xp), target };
  };

  /* panjang ikan (cm) dari berat: tampilan saja */
  G.lenCm = (kg) => Math.max(1, Math.round(Math.cbrt(Math.max(0.001, kg)) * 460) / 10);
  G.bagCap = () => (PA.Rust ? PA.Rust.bagCap(G.state.bagUp, G.state.vip) : (30 + G.state.bagUp * 10 + (G.state.vip ? 10 : 0)));
  G.bagCost = () => Math.round(400 * Math.pow(1.9, G.state.bagUp));

  G.keep = function (item) {
    const s = G.state;
    if (s.bag.length >= G.bagCap()) { G.sell(item, true); return false; }
    s.bag.push(item); G.hotAuto(item); return true;
  };
  /* ---------- hotbar: 8 slot ikan (slot rod selalu ada di depan) ---------- */
  G.HOTN = 8;
  G.hotClean = function () {
    const s = G.state; if (!Array.isArray(s.hot)) s.hot = [];
    while (s.hot.length < G.HOTN) s.hot.push(null); s.hot.length = G.HOTN;
    const ids = new Set(s.bag.map((b) => b.uid)), seen = new Set();
    for (let i = 0; i < G.HOTN; i++) { const u = s.hot[i]; if (u == null) continue; if (!ids.has(u) || seen.has(u)) s.hot[i] = null; else seen.add(u); }
    if (!(s.hsel >= 0 && s.hsel <= G.HOTN)) s.hsel = 0;
    if (s.hsel > 0 && !s.hot[s.hsel - 1]) s.hsel = 0;
  };
  G.hotItem = function (i) { const u = G.state.hot[i]; return u == null ? null : G.state.bag.find((b) => b.uid === u) || null; };
  G.hotSet = function (i, uid) {
    const s = G.state; G.hotClean();
    if (uid != null) for (let k = 0; k < G.HOTN; k++) if (s.hot[k] === uid) s.hot[k] = null;
    s.hot[i] = uid == null ? null : uid; if (uid == null && s.hsel === i + 1) s.hsel = 0;
  };
  G.hotAuto = function (item) {
    const s = G.state; if (s.set.autoHot === false || !item) return false;
    G.hotClean(); const i = s.hot.indexOf(null); if (i < 0) return false;
    s.hot[i] = item.uid; return true;
  };
  G.hotOf = (uid) => G.state.hot.indexOf(uid);
  /* "Incaran hari ini": satu spesies per hari & perairan memberi bonus XP */
  G.dailyTarget = function (loc) {
    loc = loc || G.state.loc;
    const li = D.LI[loc]; if (!li) return null;
    const day = new Date().toISOString().slice(0, 10);
    const pool = D.FISH.filter((f) => f.ri >= 1 && f.ri <= 5 && !f.excl && !f.night && f.locs.includes(loc));
    if (!pool.length) return null;
    let h = 2166136261; const key = day + '|' + loc; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return { fish: pool[(h >>> 0) % pool.length], xp: 100, day };
  };
  G.sell = function (item, noToast) {
    const v = G.valueOf(item);
    G.addCoins(v);
    G.qEvent('earn', v);
    if (!noToast) G.emit('sold', v);
    return v;
  };
  G.sellBag = function (pred) {
    const s = G.state; let tot = 0, n = 0;
    s.bag = s.bag.filter((it) => {
      if (it.fav || !pred(it)) return true;
      tot += G.valueOf(it); n++; return false;
    });
    if (tot) { G.addCoins(tot); G.qEvent('earn', tot); }
    G.checkAch();
    return { tot, n };
  };

  /* ---------- toko & progres ---------- */
  G.buyRod = function (id) {
    const s = G.state, r = D.ROI[id];
    if (s.rods.includes(id)) return 'own';
    if (s.lvl < r.lvl) return 'lvl';
    if (s.coins < r.price) return 'coin';
    s.coins -= r.price; s.rods.push(id); if (r.p >= G.rodOf().p) s.rod = id; G.checkAch(); return 'ok'; // joran gaya yang lebih lemah tidak menggantikan joran utama
  };
  G.equipRod = (id) => { if (G.state.rods.includes(id)) { G.state.rod = id; return true; } return false; };
  G.buyBait = function (id, n) {
    const s = G.state, b = D.BI[id];
    if (b.gems) { if ((s.gems | 0) < b.gems * n) return 'gems'; s.gems -= b.gems * n; }
    else { if (s.coins < b.price * n) return 'coin'; s.coins -= b.price * n; }
    s.baits[id] = (s.baits[id] || 0) + n;
    if (!s.bait || !s.baits[s.bait]) s.bait = id;
    return 'ok';
  };
  G.equipBait = (id) => { const s = G.state; if (id === null || s.baits[id] > 0) { s.bait = id; return true; } return false; };
  G.unlockLoc = function (id) {
    const s = G.state, l = D.LI[id];
    if (s.locs.includes(id)) return 'own';
    if ((l.hidden || (D.IL && D.IL[id])) && s.lvl < l.lvl) return 'lvl';
    if (s.coins < l.cost) return 'coin';
    s.coins -= l.cost; s.locs.push(id); s.loc = id; return 'ok';
  };
  G.setLoc = (id) => { if (G.state.locs.includes(id)) { G.state.loc = id; G.emit('loc', id); return true; } return false; };
  G.buyBag = function () {
    const s = G.state, c = G.bagCost();
    if (s.coins < c) return false;
    s.coins -= c; s.bagUp++; return true;
  };
  G.skillCost = (sd, lv) => (Array.isArray(sd.cost) ? sd.cost[lv] : sd.cost);
  G.skillOpen = (sd) => !sd.req || sk(sd.req) >= D.SI[sd.req].max;
  G.upSkill = function (id) {
    const s = G.state, sd = D.SI[id], lv = sk(id);
    if (lv >= sd.max) return 'max';
    if (!G.skillOpen(sd)) return 'lock';
    const c = G.skillCost(sd, lv);
    if (s.sp < c) return 'sp';
    s.sp -= c; s.skills[id] = lv + 1; return 'ok';
  };
  G.respec = function () {
    const s = G.state; let back = 0;
    D.SKILLS.forEach((sd) => { for (let i = 0; i < sk(sd.id); i++) back += G.skillCost(sd, i); });
    s.skills = {}; s.sp += back;
    return back;
  };
  /* ---------- quest harian ---------- */
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  G.ensureQuests = function () {
    const s = G.state;
    if (s.quests.day === dayKey() && s.quests.list.length) return;
    const r = PA.rng('q' + dayKey() + s.lvl);
    const tier = s.lvl < 10 ? 0 : s.lvl < 30 ? 1 : 2;
    const pool = D.QUESTS.slice(); const list = [];
    while (list.length < 3) {
      const q = pool.splice(Math.floor(r() * pool.length), 1)[0];
      list.push({ tid: q.id, n: q.n[tier], prog: 0, claimed: false });
    }
    s.quests = { day: dayKey(), list };
  };
  G.qEvent = function (ev, n) {
    const s = G.state;
    s.quests.list.forEach((q) => {
      const t = D.QUESTS.find((x) => x.id === q.tid);
      if (t && t.ev === ev && q.prog < q.n) q.prog = Math.min(q.n, q.prog + n);
    });
  };
  G.claimQuest = function (i) {
    const q = G.state.quests.list[i]; if (!q || q.claimed || q.prog < q.n) return false;
    const t = D.QUESTS.find((x) => x.id === q.tid), r = t.r(q.n);
    q.claimed = true; G.addCoins(r.coin); G.addXp(r.xp); G.state.stats.quests = (G.state.stats.quests || 0) + 1; return r;
  };
  G.checkAch = function () {
    const s = G.state;
    D.ACH.forEach((a) => {
      if (s.ach[a.id]) return;
      let ok = false; try { ok = a.ck(s); } catch (e) { ok = false; }
      if (!ok) return;
      s.ach[a.id] = Date.now();
      if (a.r.coin) G.addCoins(a.r.coin);
      if (a.r.sp) s.sp += a.r.sp;
      G.emit('ach', a);
    });
  };

  /* ---------- akuarium (pendapatan pasif) ---------- */
  G.aqRate = () => G.state.aq.reduce((a, it) => a + G.valueOf(it) * 0.0006, 0) * (G.aqBonus ? G.aqBonus() : 1); // koin / menit (× bonus tema)
  G.aqPending = function () {
    const s = G.state, mins = Math.min((Date.now() - s.aqLast) / 60000, 480);
    return Math.floor(mins * G.aqRate());
  };
  G.aqCollect = function () {
    const n = G.aqPending(); G.state.aqLast = Date.now();
    if (n > 0) { G.addCoins(n); G.qEvent('earn', n); }
    return n;
  };
  G.aqPut = function (uid) {
    const s = G.state;
    if (s.aq.length >= s.aqSlots) return 'full';
    const i = s.bag.findIndex((b) => b.uid === uid); if (i < 0) return 'none';
    G.aqCollect(); s.aq.push(s.bag.splice(i, 1)[0]); return 'ok';
  };
  G.aqTake = function (uid) {
    const s = G.state;
    if (s.bag.length >= G.bagCap()) return 'bag';
    const i = s.aq.findIndex((b) => b.uid === uid); if (i < 0) return 'none';
    G.aqCollect(); s.bag.push(s.aq.splice(i, 1)[0]); return 'ok';
  };
  G.aqSlotCost = () => (G.state.aqSlots < 12 ? Math.round(3000 * Math.pow(2.6, G.state.aqSlots - 4)) : Math.round(3000 * Math.pow(2.6, 8) * Math.pow(1.55, G.state.aqSlots - 12)));
  G.aqBuySlot = function () {
    const s = G.state, c = G.aqSlotCost();
    if (s.aqSlots >= 24 || s.coins < c) return false;
    s.coins -= c; s.aqSlots++; return true;
  };

  /* ============================================================
     MESIN MEMANCING
     idle → charge → cast → wait → bite → reel → (result)
     ============================================================ */
  const fs = (G.fs = { st: 'idle', t: 0, power: 0, pdir: 1, perfect: false });
  G.setState = function (st) { fs.st = st; fs.t = 0; G.emit('state', st); };

  G.canCast = () => fs.st === 'idle';
  G.beginCharge = function () {
    if (fs.st !== 'idle') return false;
    fs.power = 0; fs.pdir = 1; G.setState('charge'); return true;
  };
  G.PERFECT = [0.8, 0.95];
  G.releaseCast = function () {
    if (fs.st !== 'charge') return;
    const s = G.state;
    fs.perfect = fs.power >= G.PERFECT[0] && fs.power <= G.PERFECT[1];
    fs.distF = 0.3 + fs.power * 0.7; fs.depthF = 0.25 + fs.power * 0.75;
    s.stats.casts++; s.stats.sinceAdmin++;
    if (fs.perfect) { s.stats.perfect++; G.qEvent('perfect', 1); }
    // pakai umpan
    const bait = G.baitOf();
    fs.usedBait = bait ? bait.id : null;
    if (bait) {
      const save = Math.random() < G.calc().save;
      if (!save) { s.baits[bait.id]--; if (s.baits[bait.id] <= 0) { s.baits[bait.id] = 0; G.emit('baitOut', bait); s.bait = null; } }
    }
    const c = G.calc(fs.perfect);
    fs.calc = c;
    if (G.devForce) {
      const f = D.FI[G.devForce.id], ot = G.oddsTable(c)[f.ri].p;
      fs.item = G.makeItem(f, G.devForce.mut || null, G.devForce.size || null);
      fs.item.rodds = ot; fs.item.odds = ot / Math.max(1, D.byRarity[f.rar].length); fs.item.dev = true; G.devForce = null;
    } else fs.item = G.rollCatch(c);
    if (G.devActive && G.devActive()) fs.item.dev = true; /* hasil alat developer: tidak diumumkan & tidak masuk rekor */
    // menunggu lebih lama; makin langka ikannya makin lama gigitannya datang
    fs.biteIn = Math.max(3.2, (6 + Math.random() * 10) * (1 + D.FI[fs.item.id].ri * 0.1) / c.speed) * (fs.perfect ? 0.85 : 1);
    if (G.devFast && G.devFast()) fs.biteIn = 0.7;
    G.setState('cast');
  };
  /* ---------- syarat joran, tarikan, dan tantangan minigame ---------- */
  G.needP = (f) => (f && f.np) || 1; // kekuatan joran (⚡) minimum agar senar tidak putus
  G.TWISTS = { arus: 'Arus Kuat', goyang: 'Bar Goyang', anak: 'Beranak', sentak: 'Sentakan', hilang: 'Menghilang', sempit: 'Zona Menyempit', balik: 'Arus Balik', kilat: 'Lompatan Kilat', gelombang: 'Gelombang Arus', pindah: 'Bar Pindah' };
  const TW_IDS = Object.keys(G.TWISTS);
  /* makin tinggi tier ikan, makin banyak tantangan yang menyertai tarikannya (tersembunyi sampai terjadi) */
  G.pickTwists = function (ri, szT) {
    let n = ri <= 1 ? 0 : ri === 2 ? (Math.random() < 0.35 ? 1 : 0) : ri === 3 ? 2 : ri === 4 ? 2 + (Math.random() < 0.5 ? 1 : 0) : ri <= 6 ? 3 + (Math.random() < 0.5 ? 1 : 0) : 4 + (ri >= 9 ? 1 : 0);
    if (szT >= 2) n++;
    n = Math.min(5, n);
    const pool = TW_IDS.slice(), out = [];
    while (n-- > 0 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  };
  /* kekuatan tarikan yang terasa (0..5): satu-satunya petunjuk tier ikan, dengan sedikit noise */
  G.pullOf = function (ri) {
    const base = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5][Math.max(0, Math.min(10, ri | 0))];
    return clamp(base + (Math.random() < 0.28 ? (Math.random() < 0.5 ? -1 : 1) : 0), 0, 5);
  };
  G.ZM = [1, 1, 1.15, 1.28, 1.1, 1.3, 1.04, 1.03, 1.02, 0.86, 0.92]; // pengali tinggi zona hijau per tier (hasil kalibrasi tingkat kesulitan)
  G.PULLN = ['Ringan', 'Sedang', 'Kuat', 'Sangat kuat', 'Dahsyat', 'MONSTER'];
  G.hook = function () {
    if (fs.st !== 'bite') return;
    const f = D.FI[fs.item.id];
    const c = fs.calc;
    const diff = f.diff;
    const mv = f.mv || 'smooth';
    // jumlah ronde: makin langka (dan makin besar) ikannya, makin banyak ronde & makin sulit
    const it = fs.item, szT = it.size && D.MI[it.size] ? D.MI[it.size].tier || 0 : 0, ri = f.ri;
    const rounds = Math.min(9, [1, 1, 1, 2, 3, 4, 4, 5, 6, 7, 8][ri] + (szT >= 1 ? 1 : 0) + (szT >= 3 ? 1 : 0));
    const hard = (1 + ri * 0.012) * (1 + ri * 0.022);
    const np = G.needP(f), def = it.dev ? 0 : Math.max(0, np - G.rodOf().p); // joran terlalu lemah → senar putus
    const tw = G.pickTwists(ri, szT);
    fs.reel = {
      z: 0.2, vz: 0, f: 0.5, ft: 0.5, tt: 0, prog: 0.3 + (c.kilat || 0), time: 0, diff, mv, round: 1, rounds, hard,
      zoneH: clamp(0.275 + c.ctrl - 0.012 * diff, 0.14, 0.66) * (1 - ri * 0.008) * (G.ZM[ri] || 1),
      fill: (0.2 + 0.025 * c.power) * c.strength, drain: Math.max(0.06, 0.1 + 0.022 * diff - 0.004 * c.power),
      speed: (0.2 + 0.05 * diff) * hard, hold: false, inside: false, shake: 0, flash: 0,
      np, def, pull: G.pullOf(ri), tw, line: 1, snapRate: def > 0 ? (0.42 + 0.22 * Math.min(3, def)) * (1 - (c.senar || 0)) : 0, tough: 1 - (c.senar || 0),
      cur: 0, curT: 0.5, kickT: 1.6 + Math.random(), swayK: 0, kids: null, kidIn: false, jPh: 0, jT: 2 + Math.random() * 1.5, fadeT: Math.random() * 2, revPh: 0, revT: 3 + Math.random() * 2, rev: false, flashT: 1.8 + Math.random() * 1.4, shiftT: 2.2 + Math.random() * 1.5, laneOff: 0, laneTgt: 0, tauntT: 2.4 + Math.random() * 2, msg: '', msgT: 0, zh: 0,
    };
    const r = fs.reel;
    r.zh = r.zoneH; r.z = r.zoneH / 2;
    if (tw.includes('anak')) { r.kids = []; for (let i = 0; i < (ri >= 8 ? 3 : 2); i++) r.kids.push({ f: 0.1 + Math.random() * 0.8, ft: 0.5, tt: Math.random() * 0.8 }); }
    G.setState('reel');
    PA.Audio.play('hook'); PA.Audio.play('reel', D.FI[fs.item.id].ri);
  };
  G.setHold = (h) => { if (fs.reel) fs.reel.hold = h; };
  G.cancelFishing = function () { fs.item = null; fs.reel = null; G.setState('idle'); };

  G.update = function (dt) {
    const s = G.state;
    s.stats.play += dt;
    // waktu & cuaca
    const e = G.env;
    e.t = (e.t + dt / DAY_LEN) % 1;
    e.wTimer -= dt;
    const forced = G.forcedWeather();
    if (forced && G.WEATHER[forced]) { if (e.weather !== forced) { e.weather = forced; e.wTimer = 600; if (forced !== 'clear') e.wk = forced; G.emit('weather', e.weather); } }
    else if (e.wTimer <= 0 || (!forced && e.wTimer > 400)) {
      let nw = 'clear';
      if (e.weather === 'clear' && Math.random() < 0.6) { const ks = Object.keys(G.WEATHER).filter((k) => G.WEATHER[k].w); let tot = 0; ks.forEach((k) => (tot += G.WEATHER[k].w)); let r = Math.random() * tot; for (const k of ks) { r -= G.WEATHER[k].w; if (r <= 0) { nw = k; break; } } }
      e.weather = nw; const t = (G.WEATHER[nw].t) || [90, 240]; e.wTimer = nw === 'clear' ? 90 + Math.random() * 150 : t[0] + Math.random() * (t[1] - t[0]);
      if (nw !== 'clear') e.wk = nw; G.emit('weather', e.weather);
    }
    e.wAmt += ((e.weather !== 'clear' ? 1 : 0) - e.wAmt) * Math.min(1, dt * 0.4);

    fs.t += dt;
    switch (fs.st) {
      case 'charge':
        fs.power += fs.pdir * dt * 0.95;
        if (fs.power >= 1) { fs.power = 1; fs.pdir = -1; }
        if (fs.power <= 0) { fs.power = 0; fs.pdir = 1; }
        break;
      case 'cast':
        if (fs.t > 0.75) { G.setState('wait'); G.emit('splash'); }
        break;
      case 'wait':
        if (fs.t >= fs.biteIn) { G.setState('bite'); fs.biteWin = fs.calc.hook; G.emit('bite'); }
        break;
      case 'bite':
        if (fs.t > fs.biteWin) { s.stats.escapes++; G.emit('escape', 'late'); fs.item = null; G.setState('idle'); }
        break;
      case 'reel': updateReel(dt); break;
      default: break;
    }
  };

  function updateReel(dt) {
    const r = fs.reel; if (!r) return;
    r.time += dt; if (r.msgT > 0) r.msgT -= dt;
    if (G.devEasy && G.devEasy() && r.time > 0.5) return finishCatch();
    const has = (k) => r.tw.indexOf(k) >= 0;
    // zona menyempit-melebar
    r.zh = has('sempit') ? r.zoneH * (1 - 0.36 * (0.5 + 0.5 * Math.sin(r.time * 1.9))) : r.zoneH;
    // arus: menyeret zona naik/turun
    let cur = 0;
    if (has('arus')) { r.curT -= dt; if (r.curT <= 0) { let v = Math.random() * 2 - 1; if (Math.abs(v) < 0.4) v = v < 0 ? -0.4 : 0.4; r.cur = v; r.curT = 1.1 + Math.random() * 1.4; } cur = r.cur * 1.5; }
    // gelombang: arus naik-turun ritmis seperti ombak
    if (has('gelombang')) cur += Math.sin(r.time * 2.4) * 1.35;
    // kilat: ikan melompat mendadak ke posisi baru
    if (has('kilat')) {
      r.flashT -= dt;
      if (r.flashT <= 0.45 && r.flashT > 0.35 && r.msgT <= 0) { r.msg = 'KILAT!'; r.msgT = 0.45; }
      if (r.flashT <= 0) { r.ft = 0.08 + Math.random() * 0.84; r.f = clamp(r.f + (Math.random() < 0.5 ? -1 : 1) * (0.18 + Math.random() * 0.16), 0.05, 0.95); r.tt = 0.5; r.flashT = 2.0 + Math.random() * 1.6; }
    }
    // pindah: seluruh bar bergeser / melompat ke atas-bawah (seperti 'Pindah!' di video)
    if (has('pindah')) {
      r.shiftT -= dt;
      if (r.shiftT <= 0) {
        const opts = [-34, 0, 34].filter((v) => v !== r.laneTgt);
        r.laneTgt = opts[Math.floor(Math.random() * opts.length)];
        r.shiftT = 2.4 + Math.random() * 1.8;
        r.msg = 'PINDAH!'; r.msgT = 0.7;
      }
      r.laneOff += (r.laneTgt - r.laneOff) * Math.min(1, dt * 8);
    } else if (r.laneOff) {
      r.laneOff *= Math.max(0, 1 - dt * 8);
    }
    // ocehan/tantangan singkat khusus ikan Epic ke atas (ri >= 3)
    if (D.FI[fs.item.id].ri >= 3 && r.msgT <= 0) {
      r.tauntT -= dt;
      if (r.tauntT <= 0) {
        const T = r.prog > 0.75 ? ['Dikit lagi!', 'Awas lepas!', 'Hampir!'] : ['Awas loncat!', 'Tahan kuat!', 'Ikan menyelam!', 'Zona dihentak!'];
        r.msg = T[Math.floor(Math.random() * T.length)]; r.msgT = 0.95;
        r.tauntT = 3.2 + Math.random() * 2.5;
      }
    }
    // goyang: zona terlonjak tiba-tiba, bar bergoyang
    if (has('goyang')) {
      r.kickT -= dt;
      if (r.kickT <= 0) { r.vz += (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.7); r.kickT = 1.3 + Math.random() * 1.7; r.swayK = 1; r.msg = 'GOYANG!'; r.msgT = 0.5; }
      if (r.swayK > 0) r.swayK = Math.max(0, r.swayK - dt * 1.3);
    }
    // balik: kontrol terbalik sesaat (ada peringatan dulu)
    let rev = false;
    if (has('balik')) {
      r.revT -= dt;
      if (r.revPh === 0 && r.revT <= 0) { r.revPh = 1; r.revT = 0.75; r.msg = 'KONTROL TERBALIK!'; r.msgT = 0.75; }
      else if (r.revPh === 1 && r.revT <= 0) { r.revPh = 2; r.revT = 1.3; r.msg = 'TERBALIK!'; r.msgT = 1.3; }
      else if (r.revPh === 2 && r.revT <= 0) { r.revPh = 0; r.revT = 3.2 + Math.random() * 2.6; }
      rev = r.revPh === 2;
    }
    r.rev = rev;
    // sentakan: ikan menyentak keras, jangan menarik saat itu atau senar putus
    let jerk = false;
    if (has('sentak')) {
      r.jT -= dt;
      if (r.jPh === 0 && r.jT <= 0) { r.jPh = 1; r.jT = 0.6; r.msg = 'AWAS! LEPAS TARIKAN'; r.msgT = 0.6; }
      else if (r.jPh === 1 && r.jT <= 0) { r.jPh = 2; r.jT = 0.95; r.msg = 'SENTAKAN!'; r.msgT = 0.95; r.ft = clamp(r.f + (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.25), 0.06, 0.94); r.tt = 0.9; }
      else if (r.jPh === 2 && r.jT <= 0) { r.jPh = 0; r.jT = 2.1 + Math.random() * 2.2; }
      jerk = r.jPh === 2;
      if (jerk && r.hold) r.line -= dt * 0.62 * r.tough; else if (!(r.def > 0)) r.line = Math.min(1, r.line + dt * 0.1);
    }
    // joran terlalu lemah: senar menegang terus sampai putus (tidak bisa menang)
    if (r.def > 0) { r.line -= dt * r.snapRate; r.prog = Math.min(r.prog, 0.9); }
    if (r.line <= 0) return failCatch('snap');
    // zona pemain
    const acc = ((r.hold !== rev) ? 3.1 : -2.6) + cur;
    r.vz = clamp(r.vz + acc * dt, -1.3, 1.5);
    r.z += r.vz * dt;
    const lo = r.zh / 2, hi = 1 - r.zh / 2;
    if (r.z < lo) { r.z = lo; r.vz = Math.abs(r.vz) * 0.25; }
    if (r.z > hi) { r.z = hi; r.vz = -Math.abs(r.vz) * 0.2; }
    // gerak ikan
    r.tt -= dt;
    if (r.tt <= 0) {
      r.ft = 0.08 + Math.random() * 0.84;
      r.tt = r.mv === 'dart' ? 0.35 + Math.random() * 0.55 : r.mv === 'float' ? 1.2 + Math.random() * 1.2 : 0.7 + Math.random() * 1.0;
      if (r.mv === 'dart' && Math.random() < 0.4) r.ft = clamp(r.f + (Math.random() - 0.5) * 0.7, 0.06, 0.94);
    }
    const sp = r.speed * (r.mv === 'dart' ? 2.4 : r.mv === 'float' ? 0.7 : 1) * (jerk ? 1.8 : 1);
    const d = r.ft - r.f;
    r.f += clamp(d, -sp * dt, sp * dt);
    r.f = clamp(r.f, 0.04, 0.96);
    // anak ikan (pengecoh)
    let kidIn = false;
    if (r.kids) r.kids.forEach((k) => {
      k.tt -= dt; if (k.tt <= 0) { k.ft = 0.08 + Math.random() * 0.84; k.tt = 0.5 + Math.random() * 0.9; }
      const ks = r.speed * 1.3; k.f += clamp(k.ft - k.f, -ks * dt, ks * dt);
      if (Math.abs(k.f - r.z) <= r.zh / 2 + 0.01) kidIn = true;
    });
    r.kidIn = kidIn;
    if (has('hilang')) r.fadeT += dt;
    const inside = Math.abs(r.f - r.z) <= r.zh / 2 + 0.01;
    r.inside = inside;
    r.prog += (inside ? r.fill : -r.drain * (kidIn ? 1.35 : 1)) * dt;
    r.shake = inside ? 0.4 : 1;
    if (r.flash > 0) r.flash -= dt;
    if (r.prog >= 1) {
      if (r.round < r.rounds) { // ronde berikutnya: lebih cepat, zona lebih sempit, pola gerak makin liar
        r.round++; r.prog = 0.5; r.flash = 1.1; r.speed *= 1.07; r.zoneH = Math.max(0.11, r.zoneH * 0.96); r.drain *= 1.03;
        const mvs = ['smooth', 'dart', 'float']; r.mv = mvs[(mvs.indexOf(r.mv) + 1) % mvs.length];
        if (r.tw.length < 5 && D.FI[fs.item.id].ri >= 3) {
          const extra = TW_IDS.filter((k) => r.tw.indexOf(k) < 0);
          if (extra.length && Math.random() < 0.65) r.tw.push(extra[Math.floor(Math.random() * extra.length)]);
        }
        r.tt = 0; G.emit('round', r.round); PA.Audio.play('unlock');
      } else finishCatch();
    }
    else if (r.prog <= 0) failCatch();
    else if (Math.random() < dt * 14) G.emit('tick');
  }

  function failCatch(why) {
    const st = G.state.stats; st.escapes++; if (why === 'snap') st.snaps = (st.snaps || 0) + 1;
    G.emit('escape', why || 'lost');
    fs.item = null; fs.reel = null; G.setState('idle');
  }
  function finishCatch() {
    const items = [fs.item];
    // tangkapan ganda
    if (Math.random() < fs.calc.dbl) items.push(G.rollCatch(fs.calc, { noAdmin: true }));
    const results = items.map((it) => ({ item: it, info: G.registerCatch(it) }));
    fs.item = null; fs.reel = null;
    G.setState('result');
    G.emit('catch', results);
  }
  G.doneResult = function () { G.setState('idle'); };

  /* ---------- alat uji: simulasi tanpa UI ---------- */
  G.simulate = function (n, c, loc) {
    c = c || G.calc();
    const cnt = new Array(11).fill(0); const muts = {};
    for (let i = 0; i < n; i++) {
      const it = G.rollCatch(c, { loc });
      const f = D.FI[it.id]; cnt[f.ri]++;
      if (it.mut) muts[it.mut] = (muts[it.mut] || 0) + 1;
    }
    return { cnt, muts };
  };
})();
