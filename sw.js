/* Service worker RaDelWish MANIA: cache-first agar bisa dimainkan offline. */
const VERSION = 'radelwish-mania-v4.25.4-profile';
const CORE = [
  './', './index.html', './style.css', './manifest.webmanifest',
  './js/core.js', './js/sprites.js', './js/imgart.js', './js/avatarnpc.js', './js/bldart.js', './js/builders.js', './js/builders2.js', './js/data.js', './js/fish2.js', './js/imgfish.js', './js/art.js', './js/audio.js', './js/config.js', './js/net.js', './js/game.js', './js/chars.js', './js/petsart.js', './js/world.js', './js/worldart.js', './js/play.js', './js/aqua.js', './js/interior.js', './js/rodhd.js', './js/render.js', './js/menus.js', './js/mp.js', './js/cloud.js', './js/online_ui.js', './js/menus2.js', './js/cosm.js', './js/cosm2.js', './js/lemari.js', './js/gacha.js', './js/dgart.js', './js/dungeon.js', './js/sail.js', './js/vrelay.js', './js/devui.js', './js/voice.js', './js/yt.js', './js/dj.js', './js/voiceui.js', './js/ctl.js', './js/perf.js', './js/hud2.js', './js/ota.js', './js/ui.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-192.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon-32.png', './icons/logo.png',
  './audio/bite.mp3', './audio/cast.ogg', './audio/catch_splash.ogg', './audio/chest.mp3', './audio/click.ogg', './audio/escape.ogg', './audio/flop.ogg', './audio/level.ogg', './audio/oar.ogg', './audio/perfect.ogg', './audio/rare.ogg', './audio/reel.ogg', './audio/sparkle.ogg', './audio/splash.ogg', './audio/wave.mp3'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) {
        // perbarui diam-diam di latar belakang
        fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) caches.open(VERSION).then((c) => c.put(req, r)); }).catch(() => {});
        return hit;
      }
      return fetch(req).then((r) => {
        if (r && (r.ok || r.type === 'opaque')) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return r;
      }).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
    })
  );
});
