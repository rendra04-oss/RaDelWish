# RaDelWish MANIA

Game memancing pixel art yang berjalan di browser (HTML5 Canvas, tanpa framework). Bisa dimainkan sendiri, dimainkan bareng lewat internet (multiplayer), dan progresnya bisa tersimpan di akun Google supaya tidak perlu backup manual. Bisa dipasang sebagai aplikasi (PWA) atau dibungkus jadi APK Android.

- **Dunia terbuka tampilan atas (top-down), landscape**: pulau 1536×1024 px yang bisa dijelajahi: desa, hutan, pantai, gunung salju, vulkan, rawa, pulau awan, dan hampa
- 109 ikan, 11 tingkat rarity: Trash, Common, Uncommon, Rare, Epic, Legendary, Divine, Secret, Eternal, **ADMIN**, **GREATEST**
- 2 ikan GREATEST: **IWAK PECEL** dan **MIE AYAM** (sprite 128×128, paling detail di game)
- **Ukuran ikan**: Mini, **Giant**, **Ultra Giant**, **Kolosal**, **Gigantic** (kartu hasil tangkapan bergetar untuk ukuran besar)
- 15 lokasi memancing termasuk kolam, rawa, laut, dan 3 **spot tersembunyi** (Gua Kristal, Danau Bintang, Palung Naga) berisi ikan jauh di atas Eternal
- 10 joran (⚡ ×1 sampai ⚡ ×10) dengan efek tebal dan menyala, 10 umpan, 18 mutasi (termasuk **Sambel**), 14 skill, misi harian, pencapaian
- **12 karakter anime** (6 lucu, 6 kece) dan **14 pet** pendamping dengan bonus pasif
- **Rumah Akuarium** yang bisa dimasuki: 12 tangki berisi ikan hasil tangkapanmu, 12 tema ruangan (bonus koin pasif sampai +90%)
- Kontrol analog: stik gerak dan stik bidik di layar sentuh, WASD/panah + mouse di PC; tombol **Bantuan** menjelaskan nama tiap tombol
- **Multiplayer**: pemain lain terlihat berjalan dan memancing di dunia yang sama, obrolan, tangkapan langka diumumkan, peringkat, lomba 10 menit dengan hadiah koin
- **Login Google + simpanan cloud**: lanjut main di HP atau PC lain tanpa salin kode

## Cara main

| Aksi | Kontrol |
| --- | --- |
| Berjalan | Stik kiri di layar (**Gerak**), atau WASD / tombol panah. |
| Membidik | Stik kanan (**Bidik**), atau arahkan mouse ke air. |
| Zoom kamera | **Cubit 2 jari** di layar (jauh/dekat, seperti Roblox). Di PC: scroll mouse atau cubit trackpad. Ukuran zoom tersimpan; Pengaturan → Zoom kamera → Reset. |
| Hotbar & Tas | Slot 1 = joran, 2–9 = ikan di tas (tombol 1–9 di PC). Pilih slot ikan → **PEGANG**. Tekan lama slot kosong untuk memasang. Tombol **Tas** ada di samping hotbar. |
| Atur HUD | Menu → Atur HUD: geser & ubah ukuran semua elemen, tersimpan. |
| Emote & chat | Tombol 😀 (emoji, Joget, Muter, Lompat, Rebahan); dock chat Pulau/Global. |
| Lempar kail | Tahan tombol **LEMPAR** (atau Spasi / Enter / tahan klik pada air), lepas saat garis ada di zona emas untuk Perfect Cast. Makin lama ditahan, makin jauh lemparannya. |
| Angkat saat ikan menggigit | Tekan **ANGKAT!** begitu pelampung bergoyang dan muncul tanda seru. |
| Tarik ikan | Tahan untuk menaikkan zona hijau, lepas untuk menurunkannya. Jaga ikan di dalam zona sampai bar penuh. |
| Berinteraksi | Tombol **E / F** atau tombol interaksi di kanan bawah (masuk Toko, Rumah Akuarium, Salon Karakter, dll). |
| Mode otomatis | Tombol **AUTO** (terbuka setelah skill **Auto Mancing**). |
| Pintasan | T toko, B tas, I indeks, K skill, M peta, Q misi, U akuarium, C karakter, O online, P statistik, H bantuan, Esc tutup. |
| Spot tersembunyi | Jelajahi ujung peta: pegunungan utara, puncak timur laut, dan sudut tenggara. Spot baru terbuka saat kamu mendekatinya. |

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

## Admin Panel (web, gratis di Vercel)

Mode dev di dalam game sudah dihapus. Semua kendali game kini lewat **Admin Panel** di folder `admin-web/`:
dashboard, daftar pemain (ID unik `RD-XXXX-XXXX`), kirim koin/XP/ikan/pesan, paksa ikan, ban/bisu/kick,
pengganda global (luck, XP, harga jual, mutasi, peluang ADMIN/GREATEST), event berwaktu, pengumuman, moderasi chat, daftar admin, log.

Langkah pasang (sekali saja):
1. **Rules**: Firebase Console → Realtime Database → Rules → tempel isi `firebase-rules.json` → Publish.
2. **Deploy**: vercel.com → Add New Project → pilih repo ini → *Root Directory* = `admin-web` → Deploy (tanpa build command).
3. **Izinkan domain**: Firebase Console → Authentication → Settings → Authorized domains → tambahkan domain `*.vercel.app`-mu.
4. **Jadikan dirimu admin**: buka panel, masuk dengan Google. Panel menampilkan UID-mu. Tambahkan di Realtime Database → Data node `admins` → child `UID-mu` bernilai `true` (boolean). Muat ulang panel.
5. Admin berikutnya bisa ditambah dari menu **Admin** cukup dengan ID Akun pemain.

Pemain menerima pengaturan dan perintah admin otomatis (±25 detik) selama online.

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

- Tombol Google hanya jalan lewat alamat web HTTPS (Netlify atau PWA). Di aplikasi APK (WebView) dan file lokal, login Google tidak tersedia, tetapi game dan multiplayer anonim tetap jalan.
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

Setelah mengubah game: `npm run android:sync`. Aplikasi dikunci ke layar landscape (`orientation` di manifest; untuk APK Capacitor tambahkan `android:screenOrientation="sensorLandscape"` pada `<activity>` di `AndroidManifest.xml`). Alternatif tanpa Android Studio: unggah alamat HTTPS game ke **pwabuilder.com** dan unduh paket Android-nya. ID paket diatur di `capacitor.config.json` (`com.radelwish.mania`).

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
js/fish2.js           22 ikan tambahan (spot tersembunyi, ukuran besar)
js/chars.js           12 karakter anime dan 14 pet (sprite prosedural)
js/world.js           peta dunia 192x128 petak, zona air, area, spot tersembunyi, tabrakan
js/worldart.js        sprite pohon, batu, bangunan, dekorasi dunia
js/play.js            gerak pemain, bidikan, lemparan ke air, interaksi, pindah ke akuarium
js/aqua.js            Rumah Akuarium: ruangan, 12 tangki, 12 tema
js/render.js          adegan top-down (tanah, air, objek, karakter, pet, pemain lain, efek joran)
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

- Login Google tidak jalan di dalam APK (WebView memblokir popup Google). Pakai versi web/PWA untuk login, atau pakai ekspor/impor di APK.
- Multiplayer dan login Google sudah diuji terhadap server Firebase tiruan lokal (`dev/mockfb.js`), belum terhadap proyek Firebase milikmu. Ikuti langkah di bagian multiplayer, lalu cek lewat tab Online > Server.
- Paket gratis Firebase (Spark) cukup untuk sekitar 25 pemain bersamaan; posisi pemain dikirim sekitar 1 kali per detik saat bergerak.

## Catatan

Font **Pixelify Sans** dimuat dari Google Fonts. Tanpa internet, game memakai font monospace bawaan dan tetap bisa dimainkan.


## Pembaruan 3.8.0
- Cuaca & musim: salju, panas, sakura, badai angin (bonus berbeda tiap cuaca, bisa dipaksa dari Admin Panel).
- Grafis Otomatis/Rendah/Sedang/Tinggi: game menurunkan kualitas sendiri bila berat (Rendah ±5× lebih ringan).
- Avatar cowok & cewek yang bisa dikustomisasi (kulit, rambut, mata) + baju, celana/rok, sepatu terpisah.
- Sayap tebal HD (termasuk Sayap Kristal & Semesta), topi baru, 4 pet super kuat, air lebih halus, zoom-out lebih dekat.

## Pembaruan 3.9.0
- Peta baru: Taman Sakura (pulau di utara, Danau Sakura, 7 ikan khas termasuk ADMIN Dewi Musim Semi, kelopak berjatuhan).
- Aksesoris lebih tebal & HD (kontur, cahaya, highlight).
- Voice: perbaikan suara tidak keluar saat izin mikrofon lambat; indikator bicara (cincin hijau) di nama pemain.

## 3.9.2
- Air: kedalaman lebih gelap, variasi warna lembut, tepi dangkal kehijauan, kilau bergerak melayang.
- Tangan: dua tangan menggenggam joran (bergetar saat menarik); lengan terangkat saat memegang ikan.
- Ikan: sprite dipoles (tepi halus, kilau & bayangan), gerak berbeda per spesies (santai ↔ gesit, meluncur ↔ mengibas).

## 4.0.0
- Dunia dipecah jadi 8 pulau, masing-masing peta sendiri berukuran sama (192×128): Pemula, Teluk, Rawa, Salju, Api, Awan, Hampa, Sakura.
- Tiap pulau punya banyak area pancing bernama (danau/kolam/laut tiap arah mata angin), dermaga, dan spot rahasia di balik tebing (Gua Kristal, Danau Bintang, Palung Naga + spot bonus di pulau lain: ikan jauh lebih besar).
- Pindah pulau lewat Peta (tombol "Ke sana"); multiplayer hanya menampilkan pemain di pulau yang sama.
- Ukuran Giant/Ultra/Kolosal/Gigantic jauh lebih langka.
- Ikan: sprite dipoles lagi + gerak lebih bervariasi.

## 4.0.1
- Tiap pulau punya bentuk & tata letak sendiri (teluk bulan sabit, gugusan rawa berjembatan, punggung gunung salju, gunung api berkaldera, pulau awan simetris, dua dataran hampa dipisah jurang, cincin taman sakura).
- Perbaikan lag: animasi kilau air digeser dihapus (memberatkan GPU/CPU).
- Tangan memegang joran lebih rapi (satu lengan), lengan terangkat saat memegang ikan.
- Bobot ikan acak di seluruh rentang; ADMIN & GREATEST tak lagi ringan. Ukuran visual ikan Giant+ dikecilkan.

## 4.0.2
- Ikan lebih HD: EPX 4× + penghalusan dither/noise, siluet tetap tajam, kilau & bayangan. Dipakai di dunia, kolam raksasa, animasi tangkapan, kartu ikan & dex.

## 4.1.0
- Bangunan khas tiap pulau (dekat plaza): Mercusuar (Teluk → Indeks), Gubuk Dukun (Rawa → Skill), Igloo (Salju → Gaya), Pandai Besi (Api → Toko), Menara Langit (Awan → Misi), Altar (Hampa → Skill), Paviliun Teh (Sakura → Gaya).

## 4.2.0
- NPC di tiap pulau (Kapten Laut, Mbah Rawa, Nenek Salju, Pak Bara, Peri Awan, Penjaga Hampa, Nona Hanami) menjual umpan khas pulau — hanya bisa dibeli di pulau itu. Umpan memberi bonus luck tambahan di perairan pulaunya (Mutiara, Lumut Rawa, Kristal Es, Bara Gunung, Bulu Awan, Serpih Hampa, Kelopak Hanami).
- Tombol interaksi di bangunan pulau memakai nama bangunannya.

## 4.3.0 — Ikan HD sungguhan
- Resolusi dasar gambar ikan umum dinaikkan 2× (grid sprite dibangun 2× lebih detail: sirip, sisik, pola, mata), ukuran logis di dunia tetap sama.
- Pola kulit (garis/bintik) tetap proporsional; tepi dihaluskan dengan EPX 1× + blur ringan pada sprite 2×.
- Badan ikan kini meliuk lebih panjang (bukan hanya ekor); gerak tiap spesies tetap berbeda (meluncur ↔ mengibas).

## 4.3.1 — Detail ikan ~9×
- Grid dasar ikan umum naik ke 3× per sumbu (9× jumlah piksel), mata bulat dengan pupil, pola kulit tetap proporsional, tepi lebih halus.

## 4.3.2 — Air & ikan dipegang
- Ikan yang dipegang kini solid 100% (tidak transparan) dan cahaya sekelilingnya tidak lagi memucatkan warna.
- Air: kaustik (jaring cahaya) di perairan dangkal dan pusaran gelap di perairan dalam, di-bake per chunk (tanpa biaya FPS).

## 4.4.0 — Air bergelombang
- Air kini punya gelombang swell panjang + riak halus yang berjalan terus (periodik, 8 fase di-bake per chunk, crossfade), di seluruh dunia — bukan hanya di sekitar pemain.
- FPS tidak turun (diukur dengan throttle CPU).

## 4.5.0 — Pantai tergerus ombak & tanah 2× lebih halus
- Ombak menyapu pantai bergantian maju-mundur: garis buih, pasir basah menggelap, tepi sapuan berbuih (8 fase periodik, di-bake).
- Resolusi dasar tanah/air 2× (4× piksel): piksel tunggal 'death pixel' dan tangga diagonal dihaluskan, kontras sedikit dipertajam.

## 4.6.0 — Grafis Hemat/Sedang/HD, makhluk laut HD, ombak ikut cuaca, daratan halus, aura tebal, gua beragam
- Pengaturan > Grafis: Otomatis / Hemat (resolusi lama, paling ringan) / Sedang (tanah & air 2× lebih halus) / HD (hingga 3×, menyesuaikan kerapatan piksel layar agar tidak membuang CPU). Mode Otomatis di HP mulai dari Sedang/Hemat dan turun sendiri bila tersendat.
- Makhluk laut non-ikan (ubur-ubur, gurita, pari, ular laut, kuda laut, penyu, kepiting, bintang laut, udang, item) digambar super-sampling 3×: ukuran logis sama, tepi jauh lebih halus.
- Ombak ikut cuaca: hujan/badai mempercepat dan meninggikan ombak, sapuan pantai lebih jauh; opsi "animasi air" kini benar-benar berfungsi.
- Daratan: warna kontinu (bukan 3 tingkat) + bercak padang + helai rumput searah; bayangan lembut mengikuti arah matahari (pagi/sore memanjang, malam samar).
- Pohon & bangunan di-super-sampling 2× (di Hemat tetap 1×).
- Aura lebih tebal (pita cahaya, partikel besar); ransel & jubah diperbesar.
- Gua tersembunyi tiap pulau punya bentuk berbeda (sabit, dumbbell, silang, cincin, segitiga, bunga).
- Performa diukur dengan throttle CPU 6×: setara 4.5.0 di setiap tingkat grafis.

## 4.7.0 — Pancing ala "kotak misteri": syarat joran, tantangan tarik, strip statistik
- **Syarat joran per ikan**: tiap rarity butuh kekuatan joran (⚡) minimum — Common/Uncommon ⚡1, Rare ⚡2, Epic ⚡3, Legendary ⚡5, Divine ⚡6, Secret ⚡8, Eternal ⚡9, ADMIN/Greatest ⚡10. Joran yang terlalu lemah membuat **senar tegang lalu putus** (ikan & umpan hilang).
- **Ikan misteri**: siluet ikan, getaran, dan bar waktu di dunia dihapus. Satu-satunya petunjuk adalah **kekuatan tarikan** (Ringan → MONSTER) yang naik mengikuti tier ikan.
- **Tantangan minigame acak** (makin langka makin banyak, tersembunyi sampai terjadi): Arus Kuat, Bar Goyang, Beranak (ikan kecil pengecoh), Sentakan (lepas tahan atau senar putus), Menghilang, Zona Menyempit, Arus Balik (kontrol terbalik). Selalu ada peringatan sebelum kejutan.
- **Bar tarikan tetap**: dipindah ke layar (overlay), selalu di samping karakter dengan ukuran tetap — zoom in/out tidak lagi membuat menarik lebih mudah.
- **Indeks**: lencana ⚡ di tiap ikan dan baris "Membutuhkan joran ⚡×N" (juga untuk ikan yang belum ditemukan), plus peringatan bila jorannmu terlalu lemah.
- **12 joran baru (total 22)** dan **11 umpan baru (total 28)** dengan ikon sendiri; membeli joran gaya yang lebih lemah tidak lagi menggantikan joran utama.
- **Toko lebih simpel**: bagian Milikmu / Bisa dibeli / Terkunci (terkunci jadi satu baris), kartu ringkas dengan "Tahan ikan s/d …", ketuk untuk rincian. Pilihan cepat joran diurutkan menurut kekuatan.
- **Strip statistik di HUD** (saran player): Luck %, EXP %, peluang Mutasi %, Harga jual %, plus peluang **ADMIN** dan **GREATEST** (1:N). Ketuk untuk rincian dengan persentase, kekuatan & batas joran, dan tombol ke tabel peluang lengkap. Bisa digeser lewat Atur HUD.
- Kesulitan tiap tier dikalibrasi dengan bot berlatensi 0,2 dtk: menang ±99% (Common) turun bertahap ke ±25% (Greatest) dengan joran yang pas.
- Tes: `dev/v41_reel.py`, `dev/v41_shots.py` (ukuran overlay tetap di zoom 0.5/1/2), `dev/v41_water.py`, `dev/v41_soak.py` (500 siklus tanpa macet).

## 4.8.0 — Dunia lebih besar, Pelabuhan, kapal & 9 pulau rahasia di tengah laut
- **Dunia 320×224 petak**: tiap pulau kini berada di tengah laut luas (posisi simpanan lama digeser otomatis, aman untuk save lama).
- **Pelabuhan** di setiap pulau: jalan beraspal ke dermaga kayu panjang + papan "Pelabuhan Kapal" + kapal tertambat. Tekan AKSI "Naik Kapal" untuk membuka menu **Pelabuhan** (tab Berlayar & Kapal). Menu ini juga bisa dibuka dari kartu "Pelabuhan Kapal" di Peta.
- **9 pulau rahasia di tengah laut** (hanya bisa dicapai dengan kapal, tidak bisa dijalani dari pulau utama, tersembunyi di peta sampai ditemukan): Kolam Keramat, Laguna Mutiara, Kolam Hanami, Gua Kristal, Kawah Rahasia, Danau Bintang, Mata Air Pelangi, Palung Naga, Inti Kehampaan. Tiap pulau punya bentuk, danau, dermaga, dan petunjuk sendiri (muncul di Peta sebelum ditemukan). Menggantikan spot rahasia lama di dalam pulau.
- **10 kapal** (Tier 1–10, makin mahal makin cepat): Rakit Bambu ×1.0, Bebek Karet Raksasa ×1.3 (lucu), Perahu Layar Putih ×1.6, Kapal Semangka ×1.9 (lucu), Kapal Nelayan Gagah ×2.3, Speedboat Kilat ×2.9 (kece), Kapal Neko ×3.4 (imut), Kapal Pesiar Elegan ×4.0, Galleon Emas ×4.8 (megah), Kapal Naga Langit ×6.0 (legendaris). Harga Rp 1.500 sampai Rp 90.000.000, level 8 sampai 75.
- **Syarat berlayar**: level pemain, kapal dengan **Tier** cukup untuk jarak pulau, dan **tiket koin**. Memancing di pulau rahasia juga butuh level yang cukup (di bawah level: lemparan ditolak). Waktu perjalanan 3–30 detik menurut kecepatan kapal.
- **Animasi naik kapal**: avatar (lengkap dengan kosmetiknya) berlari di dermaga, melompat ke dek, tali tambat dilepas, kapal berlayar (ombak berlapis, jejak busa, percikan, awan & cakrawala, warna langit/laut berubah dari zona asal ke zona tujuan, siluet pulau tujuan mendekat), merapat, lalu turun di dermaga pulau. Tombol **Lewati** muncul di tengah pelayaran. Pulang dari pulau rahasia **gratis** lewat "Dermaga Pulang".
- Pelayaran aman: posisi tersimpan sebelum animasi, jaga-jaga jika aplikasi ditutup di tengah jalan.
- Peta mini: pulau rahasia yang belum ditemukan tampak seperti laut biasa.
- Render: cache chunk dunia dibatasi (LRU) agar dunia besar tetap ringan.
- 4 pencapaian baru: Pelaut Baru (kapal pertama), Penjelajah Laut (3 pulau rahasia), Legenda Samudra (9 pulau rahasia), Kapten Langit (punya Kapal Naga Langit).
- Tes: `dev/v42_world.py` (dunia & dermaga & pulau di 8 peta), `dev/v42_sail.py` (beli kapal, syarat, naik, tiba, pulang, migrasi save), `dev/v42_boats_sail.py` (10 kapal di animasi), `dev/hidden_test.py` (9 pulau ditemukan lewat pelayaran).

## 4.9.0 — Avatar cowok/cewek, Lemari, 63 item imut & profil baru
- **Avatar anime dihapus**: tersisa dua avatar, **Cowok** dan **Cewek**. Penampilan diatur sendiri di Lemari: 8 warna kulit, 20 warna rambut, 12 warna mata, 12 gaya rambut (Pendek, Runcing, Acak, Kuncir, Panjang, Bob, Kuncir Dua, Cepol, Cepol Dua, Kepang, Keriting, Cepak), dan gaya mata Tajam/Imut.
- **Save lama aman**: pemain yang memakai avatar anime otomatis dipindah ke cowok/cewek dengan kulit, rambut, mata, dan gaya rambut yang mirip, plus hadiah 4 item imut (Pita Besar, Kaos Stroberi, Rok Polkadot, Sepatu Pita) dan satu pemberitahuan. Pemain lain yang masih membawa avatar lama tetap tampil normal.
- **Lemari** (tab baru, menggantikan tab "Gaya"; dibuka dari Salon, Igloo Penjahit, Paviliun Teh, tombol C, atau tombol di profil): pratinjau avatar beranimasi yang bisa diputar, lalu sub-tab **Avatar · Pakaian · Aksesori · Outfit · Skin Joran · Title**.
  - **Coba dulu, baru beli**: ketuk item yang belum dimiliki untuk memakainya di pratinjau saja; beli lewat tombol harga. Item yang sudah dimiliki langsung dipakai dengan sekali ketuk. Urutan: dimiliki, terjangkau, lalu terkunci.
  - **6 slot Outfit**: simpan avatar beserta semua pakaian & aksesori, pakai lagi kapan saja. Bila ada item yang tidak dimiliki lagi, sisanya tetap dipakai.
  - Tombol **Acak** dan **Lepas semua**; sayap besar otomatis di-zoom keluar di pratinjau.
- **63 item imut baru** (total 119 item gaya): telinga kucing/kelinci/beruang, pita besar, mahkota bunga, topi stroberi/jamur/bebek/koki/tidur, baret; pipi merona, kumis kucing, kacamata bulat, plester, bintang pipi; ransel beruang/kelinci, sayap mungil, balon hati, ekor kucing; 5 aura (cinta, gelembung, bunga, bintang kecil, kupu-kupu); kaos stroberi/garis/kucing/hati, daster, sweater, piyama bintang, overall denim, batik, baju koko, jas hujan, jaket ojol, maid, lolita, kebaya; **8 kigurumi** (beruang, kucing, kelinci, bebek, panda, katak, dino, hiu) dengan tudung yang menutup kepala; rok tutu/polkadot/kotak/panjang, celana piyama, celana pendek mint, jeans pink, celana batik; sepatu pita, boots hujan, sandal bunga, sepatu mint/lavender, boots bulu.
- **Profil pemain baru**: banner dengan avatar beranimasi (ketuk atau tombol panah untuk memutar), nama + level, title beranimasi, ID akun dengan tombol Salin, empat kartu statistik (Tangkapan, Spesies, Ikan terbaik berwarna sesuai rarity, Waktu main), chip Lokasi/Joran/Pet, dan 7 slot gaya berikon. Tombol Temui & Akuarium untuk pemain lain, Buka Lemari untuk profil sendiri. Di layar landscape pendek tampil dua kolom.
- Tab **Karakter** berganti nama menjadi **Pet** (isinya hanya pet).
- **Prestise** sekarang mempertahankan penampilan, kosmetik yang dimiliki, dan outfit tersimpan.
- Ringan: pratinjau digambar ±20 fps dan berhenti total saat jendela ditutup; satu bingkai pratinjau lengkap dengan 7 aksesori memakan <3 ms.
- Teknis: `js/lemari.js` (Lemari & profil), `js/cosm2.js` (item imut), `js/chars.js` (gaya rambut, pakaian & pola baru, migrasi), hook `C.ext`/`C.int` di `js/cosm.js`. Tes: `dev/v43_lemari.py` (87 pengecekan: migrasi save lama termasuk reload, kode penampilan, semua gaya rambut × arah, semua kosmetik & ikon, coba/beli/pakai, outfit, profil, tata letak HP landscape & portrait).

## 4.10.0 — Voice room ala Discord, RaDel Bot & lagu dari YouTube
- **Voice room buatan pemain**: tombol **Buat Room** (nama, isi 4/6/8, request bebas atau host saja), daftar room berisi host, jumlah orang, lagu yang sedang diputar, dan umur room (menit → jam → hari → bulan). Maksimal 3 room per pemain; "Lobi Umum" selalu ada.
- **Layar ala Discord**: kotak anggota dengan cincin hijau saat bicara, tombol bawah Mik · Chat · Musik · Speaker · Keluar, volume per orang, sambung ulang, dan pil kecil saat diminimalkan supaya bisa sambil memancing.
- **Dua volume**: penggeser **Musik** (volume media HP) terpisah dari **Suara orang** (volume panggilan). Pembagian ini tergantung perangkat.
- **RaDel Bot** (ketik di chat room): `!songs <judul>` menampilkan daftar hasil YouTube, `!play <judul>` langsung memutar, `!play <nomor>`, `!play <link YouTube>`, `!skip`, `!pause`, `!resume`, `!stop`, `!loop`, `!queue`, `!np`, `!request on/off`, `!help`. Semua anggota mendengar lagu yang sama di posisi yang sama.
- **Video selalu tampil**: aturan YouTube mewajibkan pemutar terlihat (minimal 200×200) dan tidak boleh jalan di latar belakang. Saat bermain videonya jadi kotak kecil yang bisa digeser; kalau ditutup, suaranya berhenti di HP itu saja. Iklan YouTube bisa muncul.
- **Tanpa YouTube**: 8 lagu bawaan, 7 radio online, dan link file audio tetap tersedia.

### Menyalakan pencarian YouTube (sekali saja, oleh admin)
1. Buka console.cloud.google.com, pilih project Firebase-mu.
2. **APIs & Services → Library**, cari **YouTube Data API v3**, klik **Enable**.
3. **APIs & Services → Credentials → Create credentials → API key**. Di pengaturan key, bagian **API restrictions**, pilih hanya **YouTube Data API v3**. Biarkan Application restrictions = None.
4. Buka panel admin → **Voice & Musik**, tempel key, tekan **Tes key**, lalu **Simpan**. (Atau isi langsung di Firebase: `config/voice/yt`.)

Key ini terbaca oleh pemain yang sudah masuk (game mencari lagu langsung dari HP), jadi wajib dibatasi ke YouTube Data API v3. Jatah gratis **100 pencarian per hari** dipakai bersama semua pemain (reset sekitar jam 15.00 WIB); pencarian yang sama disimpan 24 jam di HP, dan memutar lewat link tidak memakai jatah pencarian.

### Wajib setelah memperbarui
- Publikasikan ulang **`firebase-rules.json`** (Firebase Console → Realtime Database → Rules → Publish). Tanpa ini room dan bot ditolak database.
- Agar suara tembus di data seluler, isi server TURN di panel admin → Voice & Musik (mis. akun gratis metered.ca).
- Teknis: `js/voice.js`, `js/voiceui.js`, `js/dj.js`, `js/yt.js`.
