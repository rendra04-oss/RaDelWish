# RaDelWish MANIA

Game memancing pixel art yang berjalan di browser (HTML5 Canvas, tanpa framework). Bisa dimainkan sendiri, dimainkan bareng lewat internet (multiplayer), dan progresnya bisa tersimpan di akun Google supaya tidak perlu backup manual. Bisa dipasang sebagai aplikasi (PWA) atau dibungkus jadi APK Android.

- 87 ikan, 11 tingkat rarity: Trash, Common, Uncommon, Rare, Epic, Legendary, Divine, Secret, Eternal, **ADMIN**, **GREATEST**
- 2 ikan GREATEST: **IWAK PECEL** dan **MIE AYAM** (sprite 128×128, paling detail di game)
- 10 joran (⚡ ×1 sampai ⚡ ×10), masing-masing punya skin dan efek
- 10 umpan untuk menaikkan peluang ikan langka, 20 mutasi (termasuk **Sambel**), 9 lokasi, 13 skill, misi harian, pencapaian
- Akuarium (pendapatan pasif), Kebangkitan (prestige), Indeks ikan
- **Multiplayer**: lihat pemain lain di danau yang sama, obrolan, tangkapan langka diumumkan, peringkat, lomba 10 menit dengan hadiah koin
- **Login Google + simpanan cloud**: lanjut main di HP atau PC lain tanpa salin kode

## Cara main

| Aksi | Kontrol |
| --- | --- |
| Lempar kail | Tahan tombol **LEMPAR** (atau Spasi / Enter, atau tahan layar), lepas saat garis putih ada di zona emas untuk Perfect Cast. |
| Angkat saat ikan menggigit | Tekan **ANGKAT!** begitu pelampung bergoyang dan muncul tanda seru, sebelum ikan kabur. |
| Tarik ikan | Tahan untuk menaikkan zona hijau, lepas untuk menurunkannya. Jaga ikan tetap di dalam zona sampai bar kemajuan penuh. |
| Mode otomatis | Tombol **AUTO** di kanan bawah. Terbuka setelah skill **Auto Mancing** dibeli. |
| Pintasan | T toko, B tas, I indeks, K skill, M peta, Q misi, A akuarium, O online, Esc tutup. |

Daftar panjang (misalnya Tas dengan ratusan ikan) bisa digulir dengan roda mouse atau jari.

## Rarity dan peluang

Peluang dasar per lemparan (sebelum bonus):

| Rarity | Peluang dasar |
| --- | --- |
| ADMIN | 1 : 10.000.000 |
| GREATEST | 1 : 100.000.000 |

Peluang keduanya diperkecil oleh pengali yang sama, jadi bisa dinaikkan lewat:

- Skill **Berkah Admin** (x1,25 per level, sampai level 5)
- Joran Celestial dan Joran Penguasa Hampa, umpan Sisik Naga dan Esens Hampa
- Lokasi **Rongga Hampa** (x1,5)
- Bintang dari Kebangkitan (prestige)

Dengan semua bonus maksimal, ADMIN sekitar 1 : 265 ribu dan GREATEST sekitar 1 : 2,6 juta per lemparan. Ada batas bawah (ADMIN 1 : 100 ribu, GREATEST 1 : 1 juta) supaya tidak pernah jadi pasti. Saat GREATEST keluar, peluangnya dibagi rata ke IWAK PECEL dan MIE AYAM. Tabel peluang lengkap dengan angka kamu sendiri ada di menu **Statistik**.

## Akses pengembang dan admin

Pintasan mode pengembang tersembunyi telah dihapus dari versi ini. Pengelolaan admin dilakukan melalui website `/admin/`, dengan verifikasi email admin di server.

## Menjalankan di komputer

Tidak perlu build. Semua file statis.

```bash
npx serve .
# lalu buka alamat yang ditampilkan
```

Membuka `index.html` langsung dari folder juga bisa, tetapi service worker (pasang sebagai aplikasi) dan login Google hanya aktif lewat `http://localhost` atau HTTPS.

Untuk satu file saja:

```bash
node tools/build-single.js
# hasil: dist/radelwish-mania.html (semua CSS, JS, ikon di dalam satu file)
```

## Deploy ke Netlify

**Paling cepat (tanpa akun Git)**
1. Buka app.netlify.com/drop.
2. Seret folder game ini (atau unggah zip-nya setelah diekstrak) ke halamannya.
3. Kamu langsung dapat alamat HTTPS seperti `https://nama-acak.netlify.app`. Nama bisa diganti di Site configuration, Change site name.

**Lewat Git (otomatis deploy tiap perubahan)**
1. Unggah isi folder ke repo GitHub.
2. Di Netlify: Add new site, Import an existing project, pilih repo. Build command kosong, publish directory `.` (sudah diatur di `netlify.toml`).

Netlify hanya menyajikan file statis. Multiplayer dan simpanan cloud memakai layanan terpisah (Firebase, gratis), langkahnya di bawah.

## Aktifkan multiplayer (Firebase Realtime Database)

Tanpa langkah ini game tetap jalan untuk satu pemain. Dengan langkah ini, pemain yang membuka alamat game yang sama saling melihat.

1. Buka console.firebase.google.com, **Create a project** (Google Analytics boleh dimatikan).
2. **Build, Realtime Database, Create Database**. Pilih lokasi terdekat (Singapore `asia-southeast1`), mulai dengan **locked mode**.
3. Tab **Rules**: hapus isinya, tempel seluruh isi file **`firebase-rules.json`**, klik **Publish**.
4. **Build, Authentication, Get started, Sign-in method, Anonymous, Enable**. Ini membuat setiap pemain punya identitas tanpa daftar.
5. **Project settings (ikon roda gigi), General, Your apps**, klik ikon web `</>`, beri nama, **Register app**. Salin `apiKey` dan alamat database (`databaseURL`, bentuknya `https://nama-default-rtdb.asia-southeast1.firebasedatabase.app`).
6. Buka `js/config.js`, isi:

```js
window.PA_NET = {
  databaseURL: 'https://nama-default-rtdb.asia-southeast1.firebasedatabase.app',
  apiKey: 'AIza...',
  authMode: '',
  googleClientId: ''   // diisi di langkah Login Google di bawah
};
```

7. Deploy ulang ke Netlify. Di game, tombol **Online** (kanan atas) akan menyala hijau.

Cara lain tanpa edit file: di game buka **Online, Server**, tempel kode `firebaseConfig` dari langkah 5 lalu **Simpan dan sambungkan**. Cara ini tersimpan hanya di browser pemain itu.

Mode paling sederhana tanpa login anonim: kosongkan `apiKey`, tempel isi **`firebase-rules-open.json`** di Rules. Siapa pun yang tahu alamat databasenya bisa menulis di sana, jadi pakai hanya untuk uji coba. Simpanan cloud tidak tersedia di mode ini.

### Batas paket gratis (Spark)

Realtime Database paket gratis mengizinkan 100 koneksi bersamaan. Setiap pemain memakai sekitar 4 koneksi (pemain, tangkapan, obrolan, lomba), jadi sekitar **25 pemain online bersamaan**. Penyimpanan 1 GB dan unduhan 10 GB per bulan cukup untuk komunitas kecil. Bila ramai, naikkan ke paket Blaze (bayar sesuai pemakaian, ada batas anggaran yang bisa kamu atur).

## Login Google dan simpanan cloud

Pemain yang masuk dengan Google punya progres yang tersimpan di database (`saves/<uid>`), hanya bisa dibaca dan ditulis oleh akun itu sendiri. Di perangkat lain, cukup buka game dan masuk dengan akun yang sama.

Pengaturan sekali di Firebase dan Google Cloud:

1. **Authentication, Sign-in method, Google, Enable**, isi email dukungan, Save.
2. Buka lagi penyedia Google tadi, bagian **Web SDK configuration**, salin **Web client ID** (berakhiran `.apps.googleusercontent.com`) ke `googleClientId` di `js/config.js` (atau ke kolom di game: **Online, Akun**).
3. **Authentication, Settings, Authorized domains**: tambahkan alamat Netlify kamu (misalnya `radelwish.netlify.app`).
4. Google Cloud Console (console.cloud.google.com, pilih project yang sama), **APIs & Services, Credentials**, buka **Web client (auto created by Google Service)**, bagian **Authorized JavaScript origins**: tambahkan `https://radelwish.netlify.app` (alamatmu sendiri, tanpa garis miring di akhir), Save. Perubahan ini kadang butuh beberapa menit.
5. Bila akun Google lain ditolak ("access blocked"), buka **OAuth consent screen** dan ubah status publikasi ke **In production**.
6. Pastikan rules terbaru dari `firebase-rules.json` sudah dipublikasikan (rules lama tidak punya bagian `saves`).

Cara kerja sinkronisasi:

- Progres diunggah otomatis sekitar tiap 1 menit bila ada perubahan, dan saat tab disembunyikan atau ditutup.
- Saat masuk atau membuka game di perangkat lain, progres cloud dimuat otomatis bila perangkat itu masih baru atau tidak berubah sejak sinkron terakhir.
- Bila **dua sisi sama-sama berubah**, game menampilkan perbandingan dan kamu memilih yang dipakai. Tidak pernah menimpa diam-diam.
- Sebelum progres perangkat diganti data cloud, salinannya disimpan di perangkat (tombol **Pulihkan** di Online, Akun). Sebelum cloud ditimpa, salinan cloud lama disimpan di `saves_bak/<uid>` (bisa dipulihkan lewat Firebase Console).
- Pengaturan suara dan tampilan tetap milik masing-masing perangkat.

Yang perlu diketahui:

- Di website/PWA, login Google memakai Google Identity Services.
- Di APK Capacitor Android, login Google memakai native Firebase Authentication + Credential Manager. Daftarkan aplikasi Android `com.radelwish.mania` di Firebase, tambahkan SHA-1 signing certificate, aktifkan Google provider, lalu sediakan `google-services.json` untuk build APK.
- Untuk web/PWA, isi `googleClientId` pada `js/config.js` dengan Web Client ID Google. Untuk APK, native plugin membaca konfigurasi Android dari `google-services.json`.
- Yang tersimpan di server: progres game, nama panggilan, dan email hanya dipegang Firebase Authentication untuk login. Game tidak membaca atau menampilkan email pemain lain.
- Kode multiplayer dan login diuji lengkap terhadap server tiruan lokal (`dev/mockfb.js`, `dev/cloud_test.py`, `dev/mp_test.py`). Layanan Firebase dan Google yang asli belum bisa diuji dari lingkungan pembuat, jadi pengujian pertama di project kamu sendiri tetap perlu. Bila muncul pesan galat, tab **Online, Akun** dan **Server** menjelaskan penyebab umum dengan bahasa Indonesia.

## Pasang sebagai aplikasi (PWA)

Setelah game dibuka lewat HTTPS:

- **Android (Chrome)**: menu titik tiga, "Instal aplikasi" atau "Tambahkan ke layar utama".
- **iPhone (Safari)**: tombol bagikan, "Tambah ke Layar Utama".
- **Desktop (Chrome/Edge)**: ikon pasang di kanan address bar.

Setelah terpasang, game jalan layar penuh. Bila kamu mengubah file game, naikkan nomor versi `radelwish-mania-v...` di `sw.js` supaya cache lama diganti.

## Jadi APK Android

Butuh Node.js 18+ dan Android Studio di komputermu.

```bash
npm run android:init     # pasang Capacitor dan membuat konfigurasi
npm run android:add      # salin game ke www/ dan buat proyek android/
npm run android:open     # buka di Android Studio, lalu Build, Build APK(s)
```

Untuk APK dengan login Google:
1. Daftarkan aplikasi Android di Firebase dengan package name `com.radelwish.mania`.
2. Tambahkan SHA-1 dari signing key APK ke Firebase Project Settings → Your apps → Android app.
3. Aktifkan Google di Authentication → Sign-in method.
4. Unduh `google-services.json`. Letakkan di root repository atau simpan sebagai GitHub Actions secret `FIREBASE_GOOGLE_SERVICES_JSON` (isi seluruh konten file). Workflow akan menyalinnya ke `android/app/` dan mengaktifkan plugin Google.
5. Build ulang APK. Jika nanti APK ditandatangani dengan key lain atau dirilis lewat Play App Signing, daftarkan SHA-1 dari sertifikat tersebut juga.

Plugin native Google Sign-In menggunakan Credential Manager dan memerlukan SHA-1 yang cocok dengan APK terpasang. Jika membangun manual, jalankan `npm install @capacitor-firebase/authentication@^9`, tambahkan `ext { rgcfaIncludeGoogle = true }` ke `android/variables.gradle`, lalu `npx cap update` dan `npx cap sync android`. Lihat panduan resmi [Capacitor Firebase Authentication](https://github.com/capawesome-team/capacitor-firebase/blob/main/packages/authentication/docs/setup-google.md).Setelah mengubah game: `npm run android:sync`. Alternatif tanpa Android Studio: unggah alamat HTTPS game ke **pwabuilder.com** dan unduh paket Android-nya. ID paket diatur di `capacitor.config.json` (`com.radelwish.mania`).

## Struktur proyek

```
index.html            halaman utama (HUD dan lapisan menu)
style.css             tampilan
js/core.js            utilitas, RNG
js/sprites.js         mesin pixel art (ramp warna, bagian ikan, mutasi, animasi)
js/builders.js        pembuat bentuk ikan dan Iwak Pecel
js/builders2.js       pembuat MIE AYAM (128x128) dan hiasan jengger/ekor mie
js/data.js            ikan, joran, umpan, mutasi, lokasi, skill, misi
js/art.js             gambar joran, umpan, ikon
js/audio.js           suara dan musik sintetis (tanpa file audio)
js/config.js          alamat Firebase dan Client ID Google (isi sebelum deploy)
js/net.js             klien online (REST + SSE), login anonim dan Google
js/game.js            logika memancing, peluang, ekonomi, simpan/muat
js/render.js          adegan kanvas (langit, air, pemancing, partikel, pemain lain)
js/menus.js           semua menu
js/mp.js              presence, lomba, peringkat, pengumuman
js/cloud.js           sinkronisasi simpanan cloud (akun Google)
js/online_ui.js       tab Online: Pemain, Lomba, Peringkat, Obrolan, Akun, Server
js/ui.js              HUD, input, alur memancing, kartu hasil tangkapan
firebase-rules.json   aturan keamanan database (tempel di Firebase)
firebase-rules-open.json  aturan terbuka untuk uji coba tanpa login
netlify.toml          pengaturan deploy Netlify
manifest.webmanifest, sw.js, icons/   PWA
capacitor.config.json, tools/         pembuat APK dan build satu file
dev/                  alat uji dan server Firebase tiruan (tidak perlu untuk deploy)
```

## Menambah konten

- **Ikan baru**: tambahkan baris `F(...)` di `js/data.js`, lalu buat bentuknya di `js/builders.js` (atau pakai profil yang sudah ada). Ikan tambahan dari file lain boleh memanggil `PA.D.F(...)` lalu `PA.D.finalize()`.
- **Mutasi baru**: tambahkan di daftar mutasi `js/data.js` dan efek warnanya di `MUTFX` pada `js/sprites.js`.
- **Rarity baru**: tambahkan di `RAR` pada `js/data.js`, lalu nada tangkapan di `js/audio.js`.
- **Pratinjau sprite**: buka `dev/mieayam.html?s=5&f=4&m=sambel,golden` lewat server lokal (parameter `s` skala, `f` jumlah frame, `m` daftar mutasi).

## Simpan data

Progres disimpan otomatis di browser (localStorage, kunci `radelwish.save.v1`) setiap 10 detik. Di **Atur** ada Ekspor dan Impor untuk memindahkan progres secara manual, dan Login Google membuat itu tidak perlu lagi. Menghapus data situs di browser menghapus progres lokal, jadi masuk dengan Google dulu bila progres itu berharga.

## Belum ada

- Tampilan atas (top-down) dengan pulau dunia terbuka, joystick analog, area baru (kolam, laut, rawa, spot tersembunyi), ukuran ikan raksasa, pilihan karakter anime, pet, dan akuarium ruangan. Ini rencana pengembangan berikutnya.
- Layar potret masih didukung, belum dipaksa landscape.

## Catatan

Font **Pixelify Sans** dimuat dari Google Fonts. Tanpa internet, game memakai font monospace bawaan dan tetap bisa dimainkan.

## Voice Room grup (SFU / LiveKit)

Voice Room memakai SFU LiveKit, bukan koneksi P2P antarpemain. Dengan demikian setiap pemain mengirim audio ke server media dan server meneruskan audio ke anggota room. Kode tidak menetapkan batas anggota tetap; kapasitas nyata tetap bergantung pada paket, CPU, jaringan, dan konfigurasi server.

### Konfigurasi backend Netlify

1. Buat project/instance LiveKit (Cloud atau server LiveKit sendiri) dan siapkan URL server, API Key, serta API Secret.
2. Deploy folder proyek ini ke Netlify melalui Git. Jangan mengunggah API Secret ke `js/config.js` atau repositori.
3. Di Netlify buka **Site configuration → Environment variables**, tambahkan:
   - `LIVEKIT_URL` = URL server LiveKit (contoh format `wss://...`).
   - `LIVEKIT_API_KEY` = API Key.
   - `LIVEKIT_API_SECRET` = API Secret.
4. Trigger deploy ulang agar dua Netlify Functions aktif: `voice-token` dan `voice-rooms`.
5. Buka situs melalui HTTPS, masuk Voice Room, izinkan mikrofon, lalu tes dengan minimal dua perangkat dan jaringan berbeda.

### Untuk APK Android

APK yang berjalan dari `localhost` tidak dapat memanggil Netlify Functions dengan URL relatif. Isi `window.PA_VOICE_API_BASE` di `js/config.js` dengan domain Netlify backend, misalnya `https://nama-situs.netlify.app` (tanpa `/` di akhir), sebelum build APK. Setelah mengubah file, jalankan ulang proses build APK.

### Catatan pengujian dan kapasitas

- Browser Android meminta izin mikrofon dan dapat meminta ketukan **Aktifkan Suara** jika autoplay diblokir.
- Uji mute, deafen, keluar/masuk ulang, Wi-Fi ke data seluler, serta pemulihan setelah koneksi putus.
- Tidak ada sistem voice yang bisa menjamin jumlah anggota tak terbatas. Naikkan kapasitas berdasarkan metrik penggunaan dan lakukan load test sebelum membuka room besar.
- Endpoint token saat ini memberi akses join/publish/subscribe berdasarkan nama panggilan. Sebelum dipakai publik berskala besar, tambahkan autentikasi pemain, rate limit, moderasi, dan pembatasan pembuatan room agar tidak disalahgunakan.
- Panel DJ lama belum diintegrasikan ke jalur audio SFU ini; musik yang diputar lokal tidak otomatis terdengar oleh anggota lain.


## Update 1.5 — login, cloud save, Voice Room, dan Admin Console

### Login Google dan simpan otomatis

Game sudah memakai Firebase Authentication + Google Identity Services. Aktifkan **Authentication → Sign-in method → Google** dan **Anonymous** di Firebase. Isi `googleClientId` pada `js/config.js` dengan Web Client ID dari Firebase Authentication → Google. Tambahkan domain website ke Firebase Authorized domains dan Google OAuth Authorized JavaScript origins.

Setelah pemain masuk dengan Google, progres disinkronkan otomatis ke `saves/<uid>` di Firebase Realtime Database. Akun Google yang sama dapat memulihkan progres di perangkat lain. Rules `firebase-rules.json` membatasi akses simpanan ke UID pemilik akun. Jangan memakai `firebase-rules-open.json` untuk server produksi.

### Perbaikan Voice Room

Pada website, Voice Room memakai fungsi Netlify di domain yang sama. Untuk APK Capacitor, isi URL website Netlify pada `PA_VOICE_API_BASE` di `js/config.js`, misalnya:

```js
window.PA_VOICE_API_BASE = 'https://nama-situsmu.netlify.app';
```

Pastikan tiga environment variable LiveKit sudah tersedia di Netlify:

- `LIVEKIT_URL` — alamat server LiveKit, format `wss://...`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`

Tanpa URL backend di APK atau tanpa kredensial LiveKit di Netlify, pemain tetap akan melihat daftar room bawaan, tetapi tidak dapat tersambung ke media server.

### Admin Console (website saja)

Buka `https://domain-game-kamu/admin/`. Tidak ada panel admin di dalam game/APK. Akses diverifikasi ulang oleh fungsi server berdasarkan Firebase ID token dan daftar email yang diizinkan.

Atur environment variables berikut di **Netlify → Site configuration → Environment variables**:

- `ADMIN_EMAILS` — email Google admin, pisahkan beberapa email dengan koma.
- `FIREBASE_SERVICE_ACCOUNT_JSON` — seluruh JSON service account Firebase (simpan hanya di environment variables Netlify; jangan pernah dimasukkan ke file game atau GitHub).
- `FIREBASE_DATABASE_URL` — URL Realtime Database project (opsional jika memakai URL bawaan project).
- `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` — kredensial server Voice yang sama dengan fungsi Voice Room.

Buat service account dari Firebase/Google Cloud Console dan beri izin minimum yang dibutuhkan untuk memverifikasi Firebase ID token. Batasi `ADMIN_EMAILS` hanya ke email yang benar-benar dipercaya. Setelah mengubah environment variables, trigger deploy ulang.

Fitur Admin Console saat ini:
- Login Google dan verifikasi role admin di server.
- Melihat jumlah Voice Room dan pemain yang sedang terhubung.
- Menutup Voice Room yang bermasalah.

Daftar admin dikelola melalui `ADMIN_EMAILS` di Netlify, bukan dari klien game. Mengubah atau menyembunyikan tombol di APK tidak pernah memberikan hak admin; semua tindakan sensitif wajib melewati pemeriksaan server.

### Catatan pengujian

Kode klien dan fungsi telah diperbarui, tetapi login Google, sinkronisasi ke project Firebase asli, serta audio dua perangkat harus diuji setelah konfigurasi Firebase, Netlify, dan LiveKit milik pemilik game tersedia. Kapasitas Voice Room bergantung pada paket dan sumber daya server LiveKit, bukan tak terbatas.
