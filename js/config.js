/* ============================================================
   RADELWISH MANIA — konfigurasi online (multiplayer)
   Isi dua baris di bawah dengan data dari Firebase kamu
   (langkah lengkap ada di README.md, bagian "Aktifkan multiplayer").
   Biarkan kosong = game tetap jalan, hanya tanpa fitur online.
   ============================================================ */
window.PA_NET = {
  // Alamat Realtime Database, contoh: 'https://radelwish-default-rtdb.asia-southeast1.firebasedatabase.app'
  databaseURL: '',
  // Web API Key dari Firebase (Project settings > General), contoh: 'AIzaSy...'
  apiKey: '',
  // 'anon' = login anonim (disarankan, aturan database lebih aman)
  // 'none' = tanpa login (pakai firebase-rules-open.json, paling gampang)
  // Kosongkan agar otomatis: ada apiKey = 'anon', tidak ada = 'none'
  authMode: '',
  // Client ID Google untuk tombol "Masuk dengan Google" (simpanan cloud antar perangkat).
  // Contoh: '1234567890-abcdef.apps.googleusercontent.com' (lihat README, bagian Login Google)
  googleClientId: ''
};
