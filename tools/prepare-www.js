// Menyalin file game ke folder www/ (dipakai Capacitor untuk membuat APK).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
const items = ['index.html', 'style.css', 'manifest.webmanifest', 'sw.js', 'js', 'icons', 'audio'];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
items.forEach((i) => { const s = path.join(root, i); if (fs.existsSync(s)) fs.cpSync(s, path.join(out, i), { recursive: true }); });
const ws = path.join(root, 'rust', 'web', 'core.wasm'); if (fs.existsSync(ws)) { fs.mkdirSync(path.join(out, 'rust'), { recursive: true }); fs.copyFileSync(ws, path.join(out, 'rust', 'core.wasm')); }
console.log('www/ siap:', fs.readdirSync(out).join(', '));
