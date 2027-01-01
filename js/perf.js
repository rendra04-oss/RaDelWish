/* ============================================================
   RaDelWish MANIA — Perf: kualitas grafis otomatis agar ringan di HP
   Tingkat 0 Hemat · 1 Sedang · 2 HD (gu = faktor resolusi dasar tanah/air). Mode "Otomatis" menurunkan tingkat
   sendiri bila frame rate terus tersendat, dan mengingatnya untuk peluncuran berikutnya.
   ============================================================ */
(function () {
  'use strict';
  const PA = window.PA, G = PA.G;
  const P = (PA.Perf = {});
  const LV = [
    { n: 'Hemat', cap: 240000, qMax: 1, hd: false, hdDpr: 0.65, epx: 0, parts: 0.25, cosFps: 2, fps: 60, fx: false, gu: 1, sm: '' },
    { n: 'Sedang', cap: 380000, qMax: 1, hd: true, hdDpr: 0.75, epx: 0, parts: 0.45, cosFps: 4, fps: 60, fx: true, gu: 1, sm: '' },
    { n: 'HD', cap: 1400000, qMax: 2, hd: true, hdDpr: 1.25, epx: 1, parts: 0.85, cosFps: 8, fps: 60, fx: true, gu: 2, sm: 'low' },
  ];
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const lget = (k) => { try { return LS && LS.getItem(k); } catch (e) { return null; } };
  const lset = (k, v) => { try { LS && LS.setItem(k, String(v)); } catch (e) { /* abaikan */ } };
  const mode = () => (G.state && G.state.set && G.state.set.gfx) || 'auto';
  let auto = lget('pa_gfxlvl') != null ? Math.max(0, Math.min(2, +lget('pa_gfxlvl'))) : null;
  if (auto == null) { // tebakan awal dari perangkat
    const dpr = window.devicePixelRatio || 1, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || !!window.Capacitor;
    auto = mobile ? (mem >= 6 && cores >= 8 && dpr <= 2.5 ? 1 : 0) : 2;
  }
  P.floor = 0; // selalu boleh turun ke Hemat agar HP RAM 2GB & Android lama tetap stabil 60 FPS
  if (auto < P.floor) auto = P.floor;
  P.level = () => { const m = mode(); return m === 'low' ? 0 : m === 'med' ? 1 : m === 'high' ? 2 : auto; };
  P.lv = () => LV[P.level()];
  P.LV = LV;
  P.cosFps = () => P.lv().cosFps;
  P.partScale = () => P.lv().parts;
  P.fpsCap = () => { const s = (G.state && G.state.set && G.state.set.fps) || 60; return Math.min(s, P.lv().fps); };

  /* pemantau frame: rata-rata dt jendela 50 frame */
  let win = [], cool = 8, lastLv = P.level(), bad = 0;
  P.feed = function (ms) {
    if (ms > 120 || ms <= 0) { win.length = 0; return; } // tab disembunyikan / jeda panjang: abaikan
    win.push(ms); if (win.length < 50) return;
    const avg = win.reduce((a, b) => a + b, 0) / win.length; win = [];
    const target = 1000 / Math.max(20, Math.min(60, P.fpsCap()));
    P.avg = avg;
    if (mode() !== 'auto' || cool > 0) return;
    bad = avg > target * 1.45 ? bad + 1 : Math.max(0, bad - 1); // harus lambat terus-menerus (±3 detik), bukan sekali tersendat
    if (bad >= 3 && auto > P.floor) { auto--; bad = 0; lset('pa_gfxlvl', auto); cool = 20; P.changed(); }
  };
  P.tick = (dt) => { if (cool > 0) cool -= dt; };
  P.changed = function () {
    const lv = P.level(); if (lv === lastLv) return; lastLv = lv;
    try { PA.Render.applyQuality(); } catch (e) { /* abaikan */ }
    try { document.body.dataset.fxl = String(lv); PA.UI.toast('Grafis otomatis: ' + LV[lv].n + ' (agar lebih lancar)', ''); } catch (e) { /* abaikan */ }
  };
  P.setMode = function (m) { G.state.set.gfx = m; G.save(); lastLv = -1; P.changed(); document.body.dataset.fxl = String(P.level()); };
  document.addEventListener('DOMContentLoaded', () => { document.body.dataset.fxl = String(P.level()); });
  if (document.body) document.body.dataset.fxl = String(P.level());
})();
