/* RaDelWish MANIA — pembaruan otomatis (OTA) untuk APK.
   Mengunduh bundel terbaru dari GitHub; dipakai pada peluncuran berikutnya (atau langsung lewat tombol). Tanpa uninstall. */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const BASE = 'https://raw.githubusercontent.com/rendra04-oss/RaDelWish/main/';
  const LS = () => { try { return window.localStorage; } catch (e) { return null; } };
  const isApp = () => { if (window.Capacitor) return true; const l = LS(); return !!(l && l.getItem('pa_app')); };
  const O = (PA.OTA = { state: 'idle', remote: null });
  const stored = () => { const l = LS(); return l ? +l.getItem('pa_ota_b') || 0 : 0; };
  O.isApp = isApp;
  O.build = () => Math.max(window.PA_BUILD || 0, stored());
  O.version = () => window.PA_VERSION || '';
  /* muat ulang yang aman: halaman hasil pembaruan beralamat blob: dan tidak bisa di-reload (jadi halaman error),
     jadi kembali ke alamat asli supaya pemuat di index.html menjalankan bundel terbaru */
  const restart = (O.restart = () => { if (location.protocol === 'blob:' && /^https?:/.test(location.origin)) location.replace(location.origin + '/'); else location.reload(); });
  const toast = (m, k) => { try { PA.UI.toast(m, k); } catch (e) { /* abaikan */ } };
  /* periksa & unduh; apply = langsung muat ulang bila ada pembaruan */
  O.check = async function (manual, apply) {
    if (O.state === 'busy') return 'busy';
    const l = LS();
    if (!l) { if (manual) toast('Penyimpanan tidak tersedia', 'warn'); return 'nostore'; }
    O.state = 'busy';
    try {
      const r = await fetch(BASE + 'version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('v' + r.status);
      const j = await r.json(); O.remote = j;
      if (j && !(j.build > O.build()) && apply && stored() > (window.PA_BUILD || 0) && l.getItem('pa_ota_h')) { O.state = 'idle'; restart(); return 'applied'; }
      if (!j || !(j.build > O.build())) { O.state = 'idle'; if (manual) toast('Game sudah versi terbaru (v' + O.version() + ')', 'good'); return 'latest'; }
      if (manual) toast('Mengunduh pembaruan v' + (j.name || j.build) + '…', '');
      const rb = await fetch(BASE + (j.file || 'dist/radelwish-mania.html') + '?t=' + Date.now(), { cache: 'no-store' });
      if (!rb.ok) throw new Error('b' + rb.status);
      const html = await rb.text(), m = html.match(/var BUILD=(\d+);window\.PA_BUILD/);
      if (html.length < 300000 || !m || +m[1] !== j.build || html.indexOf('RaDelWish') < 0 || html.slice(-20).indexOf('</html>') < 0) throw new Error('bundel tidak valid');
      l.setItem('pa_ota_h', html); l.setItem('pa_ota_b', String(j.build)); l.removeItem('pa_ota_try');
      O.state = 'ready';
      if (apply) { restart(); return 'applied'; }
      toast('Pembaruan v' + (j.name || j.build) + ' siap. Buka ulang game untuk memakainya.', 'good');
      return 'ready';
    } catch (e) {
      O.state = 'idle'; try { l.removeItem('pa_ota_try'); } catch (e2) { /* abaikan */ }
      if (manual) toast('Gagal memeriksa pembaruan. Cek koneksi internet.', 'warn');
      return 'error';
    }
  };
  O.apply = () => { if (O.state === 'ready' || stored() > (window.PA_BUILD || 0)) restart(); else return O.check(true, true); };
  /* peluncuran berhasil → hapus penanda percobaan; lalu cek otomatis di APK */
  window.addEventListener('load', () => {
    setTimeout(() => { const l = LS(); if (l) l.removeItem('pa_ota_try'); }, 6000);
    if (isApp()) setTimeout(() => O.check(false, false), 5000);
  });
})();
