'use strict';
/* ============================================================
   RADELWISH MANIA — core helpers (warna, RNG, noise)
   ============================================================ */
const PA = (window.PA = window.PA || {});

PA.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
PA.lerp = (a, b, t) => a + (b - a) * t;

PA.hash = function (str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
};
PA.rng = function (seed) {
  let a = typeof seed === 'string' ? PA.hash(seed) : seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
// Value noise deterministik (0..1)
PA.noise2 = function (seed) {
  const s = typeof seed === 'string' ? PA.hash(seed) : seed;
  const h2 = (x, y) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + s) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = sm(x - xi), yf = sm(y - yi);
    const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
};

/* ---------- warna ---------- */
PA.hex2rgb = function (h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
PA.rgb2hex = (c) => '#' + c.map((v) => PA.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
PA.rgb2hsl = function ([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
};
PA.hsl2rgb = function (h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = PA.clamp(s, 0, 1); l = PA.clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
};
PA.shiftHue = function (h, target, amt) {
  const d = ((target - h + 540) % 360) - 180;
  return (h + PA.clamp(d, -amt, amt) + 360) % 360;
};
PA.mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* Ramp 5 nada: [deep, shade, base, light, hi] dengan pergeseran hue (gaya pixel-art profesional) */
PA.makeRamp = function (base) {
  const c = typeof base === 'string' ? PA.hex2rgb(base) : base;
  const [h, s, l] = PA.rgb2hsl(c);
  const dark = l < 0.2;
  return [
    PA.hsl2rgb(PA.shiftHue(h, 250, 26), s * 0.95, dark ? l * 0.45 : l * 0.46),
    PA.hsl2rgb(PA.shiftHue(h, 240, 14), s * 1.04, dark ? l * 0.72 : l * 0.73),
    c.slice(),
    PA.hsl2rgb(PA.shiftHue(h, 55, 12), s * 0.96, l + (1 - l) * (dark ? 0.2 : 0.3)),
    PA.hsl2rgb(PA.shiftHue(h, 60, 18), s * 0.7, l + (1 - l) * (dark ? 0.45 : 0.62)),
  ];
};
PA.mapRamp = (ramp, fn) =>
  ramp.map((c, i) => {
    const [h, s, l] = PA.rgb2hsl(c);
    const r = fn(h, s, l, i);
    return PA.hsl2rgb(r[0], r[1], r[2]);
  });
PA.rampFromList = (list) => list.map((h) => PA.hex2rgb(h));

/* skala kecil untuk tampilan: format hex "#rrggbb" ke "rgba()" */
PA.rgba = (hex, a) => {
  const c = PA.hex2rgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
};
PA.fmt = function (n) {
  n = Math.floor(n);
  if (n >= 1e12) return (n / 1e12).toFixed(2).replace(/\.?0+$/, '') + 'T';
  if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'M';
  if (n >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'jt';
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'rb';
  return n.toLocaleString('id-ID');
};
PA.fmtFull = (n) => Math.floor(n).toLocaleString('id-ID');
PA.fmtKg = function (kg) {
  if (kg >= 1000) return (kg / 1000).toFixed(2).replace(/\.?0+$/, '') + ' ton';
  if (kg >= 1) return kg.toFixed(kg >= 100 ? 0 : kg >= 10 ? 1 : 2) + ' kg';
  return Math.max(1, Math.round(kg * 1000)) + ' gr';
};
PA.fmtTime = function (sec) {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h > 0 ? `${h}j ${m}m` : m > 0 ? `${m}m ${s}d` : `${s}d`;
};
  PA.fmtShort = function (n) {
    n = +n || 0;
    const neg = n < 0 ? '-' : '';
    const a = Math.abs(n);
    if (a >= 1e15) return neg + (a / 1e15).toFixed(a >= 1e16 ? 1 : 2).replace(/\.0+$/, '') + 'Q';
    if (a >= 1e12) return neg + (a / 1e12).toFixed(a >= 1e13 ? 1 : 2).replace(/\.0+$/, '') + 'T';
    if (a >= 1e9)  return neg + (a / 1e9).toFixed(a >= 1e10 ? 1 : 2).replace(/\.0+$/, '') + 'B';
    if (a >= 1e6)  return neg + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.0+$/, '') + 'M';
    if (a >= 1e3)  return neg + (a / 1e3).toFixed(a >= 1e4 ? 1 : 2).replace(/\.0+$/, '') + 'K';
    return neg + Math.round(a);
  };

