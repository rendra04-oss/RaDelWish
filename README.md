# Pixel Angler

Game memancing pixel art yang berjalan di browser (HTML5 Canvas, tanpa framework, tanpa server). Bisa dimainkan langsung, dipasang sebagai aplikasi (PWA), atau dibungkus jadi APK Android.

- 86 ikan, 11 tingkat rarity: Trash, Common, Uncommon, Rare, Epic, Legendary, Divine, Secret, Eternal, **ADMIN**, **GREATEST**
- 10 joran (power 1 sampai 10), masing-masing punya skin dan efek
- 10 umpan untuk menaikkan peluang ikan langka
- 20 mutasi (termasuk **Sambel**), 9 lokasi, 13 skill, misi harian, 18 pencapaian
- Akuarium (pendapatan pasif), Kebangkitan (prestige), Indeks ikan, penyimpanan otomatis

## Cara main

| Aksi | Kontrol |
| --- | --- |
| Lempar kail | Tahan tombol **LEMPAR** (atau Spasi / Enter, atau tahan layar), lepas saat garis putih ada di zona emas untuk Perfect Cast. |
| Angkat saat ikan menggigit | Tekan **ANGKAT!** begitu pelampung bergoyang dan muncul tanda seru, sebelum ikan kabur. |
| Tarik ikan | Tahan untuk menaikkan zona hijau, lepas untuk menurunkannya. Jaga ikan tetap di dalam zona sampai bar kemajuan penuh. |
| Mode otomatis | Tombol **AUTO** di kanan bawah. Terbuka setelah skill **Auto Mancing** dibeli. |
| Pintasan | T toko, B tas, I indeks, K skill, M peta, Q misi, A akuarium, Esc tutup. |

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

Dengan semua bonus maksimal, ADMIN sekitar 1 : 265 ribu dan GREATEST sekitar 1 : 2,6 juta per lemparan. Ada batas bawah (ADMIN 1 : 100 ribu, GREATEST 1 : 1 juta) supaya tidak pernah jadi pasti. Tabel peluang lengkap dengan angka kamu sendiri ada di menu **Statistik**.

Ikan paling langka adalah **IWAK PECEL** (rarity GREATEST), ikan dengan desain paling rumit di game ini.

## Mode dev: melihat ikan ADMIN dan GREATEST tanpa menunggu

1. Buka **Atur**.
2. Ketuk tulisan "Pixel Angler v1.1 ..." di bagian bawah 5 kali sampai muncul "Mode pengembang AKTIF".
3. Buka **Indeks**, pilih ikan apa saja.
4. Tekan **DEV: pancing ikan ini di lemparan berikutnya** (kamu bisa memilih mutasi pratinjau dulu), lalu lempar kail. Lemparan itu pasti mendapat ikan tersebut.

Mode ini hanya untuk melihat desain. Progres normal tetap jalan.

## Menjalankan di komputer

Tidak perlu build. Semua file statis.

```bash
npx serve .
# lalu buka alamat yang ditampilkan
```

Membuka `index.html` langsung dari folder juga bisa, tetapi fitur pasang-sebagai-aplikasi (service worker) hanya aktif lewat `http://localhost` atau HTTPS.

Untuk satu file saja:

```bash
node tools/build-single.js
# hasil: dist/pixel-angler.html (semua CSS, JS, ikon di dalam satu file)
```

File `dist/pixel-angler.html` bisa dibuka dengan klik dua kali, dikirim lewat chat, atau diunggah ke hosting apa pun.

## Deploy ke web (pilih satu)

**Netlify Drop** (paling cepat, tanpa akun untuk coba)
1. Buka app.netlify.com/drop.
2. Seret folder `pixel-angler` ini ke halamannya.
3. Kamu langsung dapat alamat HTTPS.

**GitHub Pages**
1. Buat repo baru, unggah seluruh isi folder (file `.nojekyll` sudah ada).
2. Settings, Pages, Source: branch `main`, folder `/ (root)`.
3. Tunggu satu sampai dua menit, game ada di `https://namakamu.github.io/nama-repo/`.

**Vercel / Cloudflare Pages**
1. Impor repo atau unggah folder.
2. Framework: None. Build command: kosong. Output directory: `.`.

## Pasang sebagai aplikasi (PWA)

Setelah game dibuka lewat HTTPS:

- **Android (Chrome)**: menu titik tiga, "Instal aplikasi" atau "Tambahkan ke layar utama".
- **iPhone (Safari)**: tombol bagikan, "Tambah ke Layar Utama".
- **Desktop (Chrome/Edge)**: ikon pasang di kanan address bar.

Setelah terpasang, game jalan layar penuh dan bisa dimainkan tanpa internet. Kalau kamu mengubah file game, naikkan nomor versi `pixel-angler-v1.1.0` di `sw.js` supaya cache lama diganti.

## Jadi APK Android

Butuh Node.js 18+ dan Android Studio di komputermu.

```bash
npm run android:init     # pasang Capacitor dan membuat konfigurasi
npm run android:add      # salin game ke www/ dan buat proyek android/
npm run android:open     # buka di Android Studio, lalu Build, Build APK(s)
```

Setelah mengubah game:

```bash
npm run android:sync
```

Alternatif tanpa Android Studio: unggah alamat HTTPS game ke **pwabuilder.com** dan unduh paket Android-nya.

Ubah nama aplikasi atau ID paket di `capacitor.config.json` (`appId`: `com.pixelangler.game`) sebelum `android:add` bila kamu mau merilis ke Play Store.

## Struktur proyek

```
index.html            halaman utama (HUD dan lapisan menu)
style.css             tampilan
js/core.js            utilitas, RNG, penyimpanan
js/sprites.js         mesin pixel art (ramp warna, bagian ikan, mutasi, animasi)
js/builders.js        pembuat bentuk ikan dan Iwak Pecel
js/data.js            ikan, joran, umpan, mutasi, lokasi, skill, misi
js/art.js             gambar joran, umpan, ikon
js/audio.js           suara dan musik sintetis (tanpa file audio)
js/game.js            logika memancing, peluang, ekonomi, simpan/muat
js/render.js          adegan kanvas (langit, air, pemancing, partikel)
js/menus.js           semua menu
js/ui.js              HUD, input, alur memancing, kartu hasil tangkapan
manifest.webmanifest, sw.js, icons/   PWA
capacitor.config.json, tools/         pembuat APK dan build satu file
dev/                  alat uji (tidak perlu untuk deploy)
```

## Menambah konten

- **Ikan baru**: tambahkan baris `F(...)` di `js/data.js`, lalu buat bentuknya di `js/builders.js` (atau pakai profil yang sudah ada).
- **Mutasi baru**: tambahkan di daftar mutasi `js/data.js` dan efek warnanya di `MUTFX` pada `js/sprites.js`.
- **Rarity baru**: tambahkan di `RAR` pada `js/data.js`, lalu nada tangkapan di `js/audio.js`.

## Simpan data

Progres disimpan otomatis di browser (localStorage, kunci `pixelangler.save.v1`) setiap 10 detik. Di **Atur** ada Ekspor dan Impor untuk memindahkan progres antar perangkat. Menghapus data situs di browser akan menghapus progres, jadi ekspor dulu bila perlu.

## Catatan

Font **Pixelify Sans** dimuat dari Google Fonts. Tanpa internet, game memakai font monospace bawaan dan tetap bisa dimainkan.
