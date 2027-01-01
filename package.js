{
  "name": "radelwish-mania",
  "version": "4.18.1",
  "private": true,
  "description": "RaDelWish MANIA: game memancing pixel art dunia terbuka online (HTML5 Canvas, PWA).",
  "scripts": {
    "start": "npx serve .",
    "prepare:www": "node tools/prepare-www.js",
    "build:single": "node tools/build-single.js",
    "android:init": "npm i @capacitor/core @capacitor/cli @capacitor/android && npx cap init \"RaDelWish MANIA\" com.radelwish.mania --web-dir=www",
    "android:add": "npm run prepare:www && npx cap add android",
    "android:sync": "npm run prepare:www && npx cap sync android",
    "android:open": "npx cap open android"
  }
}
