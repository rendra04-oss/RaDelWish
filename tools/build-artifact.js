// Versi untuk Artifact claude.ai: tanpa doctype/head/body (dibungkus otomatis), tanpa PWA/service worker.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const src = read('index.html');
const css = read('style.css');
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'icons/logo.png')).toString('base64');
const body = src.slice(src.indexOf('<body>') + 6, src.indexOf('<script src=')).replace('src="icons/logo.png"', () => 'src="' + logo + '"');
const scripts = [...src.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
const js = scripts.map((s) => '/* ' + s + ' */\n' + read(s)).join('\n;\n').replace(/<\/script/gi, '<\\/script');
const desc = 'Game memancing pixel art RaDelWish MANIA dengan 87 ikan dari Sampah sampai GREATEST (IWAK PECEL dan MIE AYAM), 10 joran ⚡ ×1 sampai ×10, 10 umpan, 20 mutasi, skill, akuarium, dan peta. Mode online (mabar, login Google) aktif di versi yang di-deploy sendiri, bukan di pratinjau ini. Tahan untuk melempar, angkat saat ikan menggigit, lalu tarik di minigame zona hijau. Tampilan sisi-samping seperti Stardew atau Fishing Planet versi kecil, bernuansa teal tenang. Mirip game Wibu Fish, Fishing Clash, dan idle fishing.';
const out = [
  '<title>RaDelWish MANIA</title>',
  '<meta name="claude:search" content="' + desc.replace(/"/g, '&quot;') + '">',
  '<link rel="preconnect" href="https://fonts.googleapis.com">',
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
  '<link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;600;700&display=swap" rel="stylesheet">',
  '<style>\n:root { color-scheme: dark; }\n' + css + '\n</style>',
  body.trim(),
  '<script>window.PA_NO_SW = true;</script>',
  '<script>\n' + js + '\n</script>',
].join('\n');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/radelwish-mania-artifact.html'), out);
console.log('dist/radelwish-mania-artifact.html', (out.length / 1024).toFixed(0) + ' KB', 'desc', desc.length);
