// Menggabungkan semuanya menjadi SATU file HTML (dist/pixel-angler.html): CSS, JS, ikon di-inline.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let html = read('index.html');
const css = read('style.css');
html = html.replace(/<link rel="stylesheet" href="style.css">/, () => '<style>\n' + css + '\n</style>');
const scripts = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
const js = scripts.map((s) => '/* ' + s + ' */\n' + read(s)).join('\n;\n');
html = html.replace(/<script src="js\/[^"]+"><\/script>\s*/g, '');
html = html.replace('</body>', () => '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>\n</body>');
const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'icons/favicon-32.png')).toString('base64');
html = html.replace(/<link rel="icon"[^>]*>/, () => '<link rel="icon" type="image/png" href="' + icon + '">');
html = html.replace(/<link rel="apple-touch-icon"[^>]*>\s*/, '').replace(/<link rel="manifest"[^>]*>\s*/, '');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/pixel-angler.html'), html);
console.log('dist/pixel-angler.html', (html.length / 1024).toFixed(0) + ' KB');
