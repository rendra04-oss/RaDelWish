'use strict';
/* ============================================================
   RADELWISH MANIA — mesin sprite: Grid, shading volume, outline,
   animasi frame, dan mutasi visual.
   ============================================================ */
(function () {
  const { clamp, hex2rgb, makeRamp, rgb2hsl, hsl2rgb, mix } = PA;

  /* ---------------------------------------------------------
     GRID: kanvas data (part id per sel) + primitif gambar
     --------------------------------------------------------- */
  class Grid {
    /* k = faktor super-sampling: builder tetap menggambar dalam koordinat "logis" (w×h),
       tetapi data disimpan k× lebih rapat sehingga bentuk/kontur k× lebih halus. */
    constructor(w, h, k) {
      k = k || Grid.K || 1;
      this.k = k; this.w = w; this.h = h; this.sw = w * k; this.sh = h * k;
      const n = this.sw * this.sh;
      this.p = new Uint8Array(n);   // part id
      this.a = new Uint8Array(n);   // aksen 0/1/2
      this.tov = new Uint8Array(n); // override tone (tone+1), 0 = otomatis
      this.parts = [null];
      this.acc = [null, null, null];    // part semu untuk aksen (ramp)
      this.meta = { anim: { type: 'none' } };
    }
    part(name, ramp, kind, opt) {
      const id = this.parts.length;
      this.parts.push(Object.assign({ id, name, ramp, kind: kind || 'vol', belly: null, top: 'dark' }, opt || {}));
      return id;
    }
    flat(name, hex, opt) { return this.part(name, null, 'flat', Object.assign({ color: hex2rgb(hex) }, opt || {})); }
    glow(name, hex, opt) { return this.part(name, null, 'glow', Object.assign({ color: hex2rgb(hex) }, opt || {})); }
    setAcc(i, hex) { this.acc[i] = { name: 'acc' + i, kind: 'vol', ramp: makeRamp(hex) }; }
    in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
    get(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
      const k = this.k; return k === 1 ? this.p[y * this.w + x] : this.p[(y * k + (k >> 1)) * this.sw + x * k + (k >> 1)];
    }
    at(x, y) { return x < 0 || y < 0 || x >= this.sw || y >= this.sh ? 0 : this.p[y * this.sw + x]; } // akses mentah (sub-piksel)
    px(x, y, id, tone) {
      x = Math.round(x); y = Math.round(y);
      if (!this.in(x, y)) return;
      const k = this.k, tv = tone == null ? 0 : tone + 1;
      if (k === 1) { const i = y * this.w + x; this.p[i] = id; this.a[i] = 0; this.tov[i] = tv; return; }
      for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) { const i = (y * k + dy) * this.sw + x * k + dx; this.p[i] = id; this.a[i] = 0; this.tov[i] = tv; }
    }
    fillBox(id, test, toneFn, bx0, by0, bx1, by1) {
      const k = this.k, sw = this.sw, ik = 1 / k;
      const x0 = Math.max(0, Math.floor(bx0 * k)), y0 = Math.max(0, Math.floor(by0 * k)), x1 = Math.min(this.sw, Math.ceil(bx1 * k)), y1 = Math.min(this.sh, Math.ceil(by1 * k));
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const fx = (x + 0.5) * ik, fy = (y + 0.5) * ik;
          if (test(fx, fy)) {
            const i = y * sw + x;
            this.p[i] = id; this.a[i] = 0;
            const t = toneFn ? toneFn(fx, fy) : null;
            this.tov[i] = t == null ? 0 : t + 1;
          }
        }
    }
    fill(id, test, toneFn) { this.fillBox(id, test, toneFn, 0, 0, this.w, this.h); }
    ellipse(cx, cy, rx, ry, id, toneFn) {
      this.fillBox(id, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, toneFn, cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1);
    }
    rect(x0, y0, w, h, id, tone) {
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.px(x, y, id, tone);
    }
    poly(pts, id, toneFn) {
      const n = pts.length; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      for (const q of pts) { if (q[0] < bx0) bx0 = q[0]; if (q[0] > bx1) bx1 = q[0]; if (q[1] < by0) by0 = q[1]; if (q[1] > by1) by1 = q[1]; }
      this.fillBox(id, (x, y) => {
        let inside = false;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
      }, toneFn, bx0 - 1, by0 - 1, bx1 + 1, by1 + 1);
    }
    line(x0, y0, x1, y1, id, th, tone) {
      th = th || 1;
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
      if (this.k > 1) { // garis mulus: cap bulat sub-piksel
        const r = th / 2, tv = tone == null ? 0 : tone + 1, m = Math.max(1, Math.ceil(n * this.k / 2));
        for (let i = 0; i <= m; i++) {
          const t = i / m, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
          this.fillBox(id, (fx, fy) => (fx - x - 0.5) ** 2 + (fy - y - 0.5) ** 2 <= r * r, tv ? () => tone : null, x - r, y - r, x + r + 1, y + r + 1);
        }
        return;
      }
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        if (th <= 1) this.px(x, y, id, tone);
        else for (let dy = 0; dy < th; dy++) for (let dx = 0; dx < th; dx++) this.px(x - th / 2 + dx + 0.5, y - th / 2 + dy + 0.5, id, tone);
      }
    }
    /* kuas bulat sepanjang titik (untuk ular/kuda laut/tentakel) */
    brush(path, id, toneFn) {
      for (let k = 0; k < path.length - 1; k++) {
        const a = path[k], b = path[k + 1];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const steps = Math.max(2, Math.ceil(d * 2 * (this.k > 1 ? 1.5 : 1)));
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, r = a[2] + (b[2] - a[2]) * t;
          const tf = toneFn ? (px, py) => toneFn(px, py, x, y, r, t + k) : null;
          this.ellipse(x, y, Math.max(r, 0.6), Math.max(r, 0.6), id, tf);
        }
      }
    }
    mapAcc(fn) {
      const k = this.k, sw = this.sw;
      for (let y = 0; y < this.sh; y++)
        for (let x = 0; x < sw; x++) {
          const i = y * sw + x;
          if (this.p[i]) {
            const r = fn(k === 1 ? x : (x / k) | 0, k === 1 ? y : (y / k) | 0, this.parts[this.p[i]], i);
            if (r != null) this.a[i] = r;
          }
        }
    }
  }
  Grid.K = 1;
  PA.Grid = Grid;

  /* ---------------------------------------------------------
     RENDER: shading volume + outline  → RGBA (dengan 1px padding)
     --------------------------------------------------------- */
  const ACC_TONE = [0, 1, 2, 3, 4, 3, 2];

  function toneOf(g, x, y, part) {
    const w = g.sw, kk = g.k, i = y * w + x, id = g.p[i];
    const ov = g.tov[i];
    if (ov) return ov - 1;
    let up = 0, dn = 0;
    while (g.at(x, y - up - 1) === id) up++;
    while (g.at(x, y + dn + 1) === id) dn++;
    const span = up + dn + 1, spl = span / kk;
    const l = g.at(x - 1, y) === id, r = g.at(x + 1, y) === id;
    if (part.kind === 'fin') {
      let t = 2;
      if (part.rayFrom) {
        const a = Math.atan2((y + 0.5) / kk - part.rayFrom[1], (x + 0.5) / kk - part.rayFrom[0]);
        t = Math.floor((a + 6.2832) * (part.rayN || 5)) & 1 ? 3 : 2;
      } else if (part.ray === 'x') t = x % 2 === 0 ? 3 : 2;
      else if (part.ray === 'y') t = y % 2 === 0 ? 3 : 2;
      if (part.sep) {
        const n4 = [g.at(x - 1, y), g.at(x + 1, y), g.at(x, y - 1), g.at(x, y + 1)];
        for (const n of n4) if (n && n !== id && g.parts[n].kind === 'vol') return 1;
      }
      if (part.top === 'light' && up === 0) t = 3;
      return t;
    }
    if (spl <= 2) return up === 0 && span >= 2 ? (part.top === 'light' ? 3 : 1) : 2;
    const v = up / (span - 1);
    if (part.top === 'light') {
      // objek bulat: cahaya dari kiri-atas
      let t = v < 0.2 ? 3 : v < 0.62 ? 2 : v < 0.88 ? 1 : 0;
      if (up === 0) t = 3;
      if (!r && t > 1) t -= 1;
      if (!l && t < 3 && v < 0.5) t += 1;
      if (v < 0.3 && x % 2 === 0 && up === 1 && !l === false && spl > 6) t = Math.min(4, t + 1);
      return clamp(t, 0, 4);
    }
    const belly = !!part.belly;
    if (spl <= 4) return up === 0 ? 1 : dn === 0 ? (belly ? 6 : 1) : 2;
    let t;
    if (up === 0 || v < 0.15) t = 1;
    else if (v < 0.27) t = (x + y) & 1 ? 1 : 2;
    else if (v < 0.56) t = 2;
    else if (v < 0.66) t = belly ? ((x + y) & 1 ? 5 : 2) : 2;
    else if (v < 0.88) t = belly ? 5 : (x + y) & 1 ? 2 : 3;
    else t = belly ? 6 : 1;
    if (dn === 0) t = belly ? 6 : 1;
    // kilap punggung
    if (part.sheen && spl >= 7 && v >= 0.2 && v < 0.34 && x / kk >= part.sheen[0] && x / kk <= part.sheen[1]) {
      t = 3;
      if (v < 0.27 && x % 3 === 0) t = 4;
    }
    return t;
  }

  function colorOf(part, tone, accPart) {
    if (part.kind === 'flat' || part.kind === 'glow') return part.color;
    if (accPart) return accPart.ramp[ACC_TONE[tone]];
    if (tone <= 4) return part.ramp[tone];
    if (part.belly) return tone === 5 ? part.belly[2] : part.belly[1];
    return tone === 5 ? part.ramp[3] : part.ramp[1];
  }

  function olColor(part) {
    if (part.ol) return part.ol;
    if (!part.ramp) return part.color.map((v) => v * 0.45);
    const [h, s, l] = rgb2hsl(part.ramp[0]);
    return (part.ol = hsl2rgb(h, s * 0.85, l * 0.62));
  }

  PA.renderGrid = function (g, opt) {
    opt = opt || {};
    const w = g.sw, h = g.sh, ow = opt.ow || (g.k > 1 ? 2 : 1), W = w + ow * 2, H = h + ow * 2;
    const rgba = new Uint8ClampedArray(W * H * 4);
    const pp = new Uint8Array(W * H), tt = new Uint8Array(W * H);
    const rc = opt.recolor;
    const parts = g.parts.map((p) => {
      if (!p) return null;
      const o = rc ? rc(p, g) : null;
      return o ? Object.assign({}, p, o) : p;
    });
    const accs = g.acc.map((p) => {
      if (!p) return null;
      const o = rc ? rc(p, g) : null;
      return o ? Object.assign({}, p, o) : p;
    });
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x, id = g.p[i];
        if (!id) continue;
        const part = parts[id];
        const tone = part.kind === 'flat' || part.kind === 'glow' ? 2 : toneOf(g, x, y, part);
        const ac = g.a[i] && part.kind !== 'flat' && part.kind !== 'glow' ? accs[g.a[i]] : null;
        const c = colorOf(part, tone, ac);
        const o = ((y + ow) * W + x + ow);
        rgba[o * 4] = c[0]; rgba[o * 4 + 1] = c[1]; rgba[o * 4 + 2] = c[2];
        rgba[o * 4 + 3] = Math.round(255 * (part.alpha == null ? 1 : part.alpha));
        pp[o] = id; tt[o] = tone;
      }
    // outline (tebal = ow sub-piksel; cincin demi cincin)
    if (opt.outline !== false) {
      let cur = pp.slice();
      for (let ring = 0; ring < ow; ring++) {
        const nxt = cur.slice();
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const o = y * W + x;
            if (cur[o]) continue;
            let nid = 0;
            if (y > 0 && cur[o - W]) nid = cur[o - W];
            else if (x > 0 && cur[o - 1]) nid = cur[o - 1];
            else if (y < H - 1 && cur[o + W]) nid = cur[o + W];
            else if (x < W - 1 && cur[o + 1]) nid = cur[o + 1];
            if (!nid) continue;
            const part = parts[nid];
            if (part.noOl) continue;
            nxt[o] = nid;
            const c = opt.olColor || olColor(part);
            rgba[o * 4] = c[0]; rgba[o * 4 + 1] = c[1]; rgba[o * 4 + 2] = c[2];
            rgba[o * 4 + 3] = Math.round(255 * (part.alpha == null ? 1 : part.alpha) * (opt.olAlpha == null ? 1 : opt.olAlpha));
            tt[o] = 9; // tanda outline
          }
        cur = nxt;
      }
    }
    return { w: W, h: H, ow, rgba, pp, tt, parts, g };
  };

  /* ---------------------------------------------------------
     FRAME ANIMASI: ekor goyang / kepakan / denyut / gelombang
     --------------------------------------------------------- */
  const MARGIN = 3;
  PA.MARGIN = MARGIN;

  function shearFrame(src, W, H, anim, k, n, MARGIN, kk) {
    kk = kk || 1;
    const dst = new Uint8ClampedArray(src.length);
    const ph = (Math.PI * 2 * k) / n;
    const type = anim.type || 'none';
    const amp = anim.amp == null ? 1 : anim.amp;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let dx = 0, dy = 0;
        if (type === 'tail') {
          const tx = anim.tailX + MARGIN;
          if (x < tx) dy = (Math.sin(ph) * amp * Math.pow(Math.min(1, (tx - x) / (anim.tailSpan || tx)), 1.1));
        } else if (type === 'flap') {
          const cx = W / 2;
          dy = -(Math.sin(ph) * amp * Math.pow(Math.abs(x - cx) / cx, 1.4) * 1.6);
        } else if (type === 'wave') {
          const wy = anim.waveY + MARGIN;
          if (y > wy) dx = (Math.sin(ph + y * 0.55 / kk) * amp * Math.min(1, (y - wy) / (5 * kk)));
        } else if (type === 'pulse') {
          const wy = anim.waveY + MARGIN;
          if (y > wy) dx = (Math.sin(ph + y * 0.5 / kk) * amp * Math.min(1, (y - wy) / (4 * kk)));
          dy = (Math.sin(ph) * 0.0);
        } else if (type === 'bob') {
          dy = (Math.sin(ph) * amp);
        } else if (type === 'curl') {
          // kuda laut: ekor menggulung sedikit
          const wy = anim.waveY + MARGIN;
          if (y > wy) dx = (Math.sin(ph) * amp * ((y - wy) / (H - wy)));
        }
        const fx0 = x - dx, fy0 = y - dy; if (fx0 <= -1 || fy0 <= -1 || fx0 >= W || fy0 >= H) continue;
        const d = (y * W + x) * 4;
        if (dx === 0 && dy === 0) { const s = d; dst[d] = src[s]; dst[d + 1] = src[s + 1]; dst[d + 2] = src[s + 2]; dst[d + 3] = src[s + 3]; continue; }
        // sampel bilinear (sub-piksel) supaya gerak ekor/sirip mulus, bukan loncat per piksel
        const ix = Math.floor(fx0), iy = Math.floor(fy0), tx = fx0 - ix, ty = fy0 - iy; let A = 0, R = 0, Gc = 0, Bc = 0;
        for (let q = 0; q < 4; q++) {
          const qx = ix + (q & 1), qy = iy + (q >> 1); if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
          const w = ((q & 1) ? tx : 1 - tx) * ((q >> 1) ? ty : 1 - ty), s = (qy * W + qx) * 4, al = src[s + 3] * w;
          A += al; R += src[s] * al; Gc += src[s + 1] * al; Bc += src[s + 2] * al;
        }
        if (A > 0.5) { dst[d] = R / A; dst[d + 1] = Gc / A; dst[d + 2] = Bc / A; dst[d + 3] = A; }
      }
    return dst;
  }

  function addMargin(res, m) {
    const W = res.w + m * 2, H = res.h + m * 2;
    const out = new Uint8ClampedArray(W * H * 4);
    const pp = new Uint8Array(W * H), tt = new Uint8Array(W * H);
    for (let y = 0; y < res.h; y++)
      for (let x = 0; x < res.w; x++) {
        const s = y * res.w + x, d = (y + m) * W + x + m;
        out.set(res.rgba.subarray(s * 4, s * 4 + 4), d * 4);
        pp[d] = res.pp[s]; tt[d] = res.tt[s];
      }
    return Object.assign({}, res, { w: W, h: H, rgba: out, pp, tt });
  }

  /* Utilitas post-proses */
  function helpers(res) {
    const { w: W, h: H, rgba, pp, tt } = res;
    const alphaAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : rgba[(y * W + x) * 4 + 3]);
    return {
      W, H, rgba, pp, tt, alphaAt,
      solid: (x, y) => alphaAt(x, y) > 0 && tt[y * W + x] !== 9,
      body: (x, y) => x >= 0 && y >= 0 && x < W && y < H && pp[y * W + x] > 0 && tt[y * W + x] !== 9 && res.parts[pp[y * W + x]].kind !== 'glow' && res.parts[pp[y * W + x]].kind !== 'flat',
      set(x, y, c, a) {
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        const i = (y * W + x) * 4;
        rgba[i] = c[0]; rgba[i + 1] = c[1]; rgba[i + 2] = c[2]; rgba[i + 3] = a == null ? 255 : a;
      },
      setIfEmpty(x, y, c, a) {
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        const i = (y * W + x) * 4;
        if (rgba[i + 3] > 0) return;
        rgba[i] = c[0]; rgba[i + 1] = c[1]; rgba[i + 2] = c[2]; rgba[i + 3] = a == null ? 255 : a;
      },
      get(x, y) { const i = (y * W + x) * 4; return [rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]]; },
      glow(c, a, r) {
        const add = [];
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            if (alphaAt(x, y) > 0) continue;
            let near = false;
            for (let dy = -r; dy <= r && !near; dy++)
              for (let dx = -r; dx <= r; dx++) if ((dx || dy) && Math.abs(dx) + Math.abs(dy) <= r && alphaAt(x + dx, y + dy) > 40) { near = true; break; }
            if (near) add.push([x, y]);
          }
        add.forEach(([x, y]) => this.set(x, y, c, a));
      },
    };
  }

  const rgb = hex2rgb;
  const GOLD = ['#4a2606', '#9a5a14', '#e2a32c', '#ffd566', '#fff2b0'].map(rgb);
  const CHILI = ['#3a0806', '#7a1410', '#c2281a', '#ee4a28', '#ff8a4a'].map(rgb);
  const CHILI_F = ['#2e0604', '#661008', '#a81e12', '#d4381c', '#f87438'].map(rgb);
  const CHILI_B = ['#5a100a', '#a02012', '#d83a1e', '#f86a34', '#ffb070'].map(rgb);
  const GOLD_B = ['#5a3208', '#b8721f', '#f4c24a', '#ffe38a', '#fff8cc'].map(rgb);

  /* mutasi → fungsi visual. recolor(part)→override | post(res,rnd,H) | frame(buf,res,k,n) */
  const fin = (p) => p.name.indexOf('fin') === 0 || p.name === 'tail' || p.name === 'dorsal' || p.name === 'anal' || p.name === 'pect';
  const volish = (p) => p.kind === 'vol' || p.kind === 'fin';
  const tint = (ramp, h, sMul, lMul, lAdd) => PA.mapRamp(ramp, (hh, s, l) => [h == null ? hh : h, s * sMul, clamp(l * (lMul == null ? 1 : lMul) + (lAdd || 0), 0, 0.97)]);

  const MUTFX = {
    albino: {
      recolor: (p) => {
        if (p.name === 'eyeP') return { color: rgb('#b8203c') };
        if (!volish(p)) return null;
        const r = fin(p) ? makeRamp('#ffd9e4') : makeRamp('#f3e3e9');
        return { ramp: r, belly: makeRamp('#ffffff') };
      },
    },
    melanistic: {
      recolor: (p) => {
        if (!volish(p)) return null;
        const r = makeRamp(fin(p) ? '#262336' : '#33304a');
        return { ramp: r, belly: makeRamp('#413d5c') };
      },
    },
    golden: {
      recolor: (p) => (volish(p) ? { ramp: fin(p) ? GOLD_B : GOLD, belly: GOLD_B } : null),
      post(res, rnd) {
        const h = helpers(res);
        for (let n = 0; n < 5; n++) {
          const x = Math.floor(rnd() * h.W), y = Math.floor(rnd() * h.H);
          if (h.body(x, y)) h.set(x, y, rgb('#fffbe0'));
        }
      },
    },
    neon: {
      recolor: (p) => {
        if (!volish(p)) return null;
        return { ramp: PA.mapRamp(p.ramp, (h, s, l, i) => [h, 1, [0.14, 0.3, 0.5, 0.66, 0.82][i]]), belly: p.belly ? PA.mapRamp(p.belly, (h, s, l, i) => [h, 0.95, [0.3, 0.48, 0.66, 0.8, 0.9][i]]) : null };
      },
      post(res) {
        const h = helpers(res);
        // halo neon: warna dominan tubuh
        let sr = 0, sg = 0, sb = 0, n = 0;
        for (let i = 0; i < h.W * h.H; i++) if (h.rgba[i * 4 + 3] > 200 && h.tt[i] === 2) { sr += h.rgba[i * 4]; sg += h.rgba[i * 4 + 1]; sb += h.rgba[i * 4 + 2]; n++; }
        if (n) h.glow([sr / n, sg / n, sb / n], 70, 2);
      },
    },
    frozen: {
      recolor: (p) => (volish(p) ? { ramp: tint(p.ramp, 198, 0.7, 1.05, 0.06), belly: p.belly ? tint(p.belly, 198, 0.5, 1.05, 0.1) : null } : null),
      post(res, rnd) {
        const h = helpers(res);
        const ice = [rgb('#eefaff'), rgb('#bfe9ff')];
        for (let y = 1; y < h.H - 1; y++)
          for (let x = 0; x < h.W; x++) {
            if (!h.body(x, y)) continue;
            if (!h.solid(x, y - 1) && rnd() < 0.75) h.set(x, y, ice[rnd() < 0.5 ? 0 : 1]);
            else if (!h.solid(x, y + 1) && x % 4 === 1) {
              h.set(x, y + 1, rgb('#cdeeff'));
              if (rnd() < 0.6) h.set(x, y + 2, rgb('#eefaff'));
            }
          }
        for (let n = 0; n < 4; n++) {
          const x = Math.floor(rnd() * h.W), y = Math.floor(rnd() * h.H);
          if (h.body(x, y)) h.set(x, y, rgb('#ffffff'));
        }
      },
    },
    magma: {
      recolor: (p) => (volish(p) ? { ramp: PA.rampFromList(['#0f0b0b', '#221716', '#352421', '#4d3128', '#6e4532']), belly: PA.rampFromList(['#150f0e', '#2a1c1a', '#40291f', '#5b382a', '#7a4c36']) } : null),
      post(res) {
        const h = helpers(res);
        const nz = PA.noise2('magma' + h.W);
        for (let y = 0; y < h.H; y++)
          for (let x = 0; x < h.W; x++) {
            if (!h.body(x, y)) continue;
            const v = Math.abs(nz(x * 0.3, y * 0.3) - 0.5);
            if (v < 0.03) h.set(x, y, rgb('#ffd24a'));
            else if (v < 0.065) h.set(x, y, rgb('#ff7a1f'));
            else if (v < 0.085 && (x + y) % 2 === 0) h.set(x, y, rgb('#b8431a'));
          }
        h.glow(rgb('#ff6a1a'), 60, 1);
      },
    },
    electric: {
      recolor: (p) => (volish(p) ? { ramp: tint(p.ramp, 52, 1.1, 1.18, 0.05), belly: p.belly ? tint(p.belly, 52, 0.9, 1.1, 0.1) : null } : null),
      post(res) { helpers(res).glow(rgb('#fff27a'), 55, 1); },
      frame(buf, res, k, n) {
        // busur listrik lembut (maks ~2.5 Hz)
        const h = helpers(Object.assign({}, res, { rgba: buf }));
        const rnd = PA.rng('arc' + k + res.w);
        const cols = [rgb('#fffbd0'), rgb('#ffe14a')];
        for (let a = 0; a < 2; a++) {
          let x = Math.floor(rnd() * (h.W - 6)) + 3, y = 2;
          // cari tepi atas
          while (y < h.H - 2 && !h.solid(x, y)) y++;
          if (y >= h.H - 2) continue;
          y -= 1;
          for (let s = 0; s < 4; s++) {
            h.setIfEmpty(x, y, cols[s % 2]);
            x += rnd() < 0.5 ? -1 : 1; y -= 1;
            h.setIfEmpty(x, y, cols[(s + 1) % 2]);
          }
        }
      },
    },
    crystal: {
      recolor: (p) => (volish(p) ? { ramp: PA.rampFromList(['#2a4f8c', '#4c86d0', '#8cd0f0', '#c8f2ff', '#ffffff']), belly: PA.rampFromList(['#3a60a0', '#6aa4e0', '#b0e6ff', '#dcf8ff', '#ffffff']), alpha: 0.9 } : null),
      post(res, rnd) {
        const h = helpers(res);
        for (let y = 0; y < h.H; y++)
          for (let x = 0; x < h.W; x++) {
            if (!h.body(x, y)) continue;
            const a = (x * 2 + y) % 9, b = (x - y * 2 + 90) % 11;
            if (a === 0) h.set(x, y, rgb('#e8fbff'), 235);
            else if (b === 0) h.set(x, y, rgb('#5a8fe0'), 235);
          }
        for (let n = 0; n < 3; n++) {
          const x = Math.floor(rnd() * h.W), y = Math.floor(rnd() * h.H);
          if (h.body(x, y)) { h.set(x, y, rgb('#ffffff')); h.set(x + 1, y, rgb('#d6f6ff')); h.set(x - 1, y, rgb('#d6f6ff')); h.set(x, y - 1, rgb('#d6f6ff')); h.set(x, y + 1, rgb('#d6f6ff')); }
        }
      },
    },
    shadow: {
      recolor: (p) => {
        if (p.name === 'eyeP') return { color: rgb('#ff5fd0') };
        if (p.name === 'eyeW') return { color: rgb('#3b2a66') };
        return volish(p) ? { ramp: PA.rampFromList(['#07040d', '#130a24', '#22123f', '#35205f', '#53388f']), belly: PA.rampFromList(['#0d0718', '#1a0f33', '#2a1a4d', '#3e2a70', '#5c449e']) } : null;
      },
      post(res, rnd) {
        const h = helpers(res);
        const add = [];
        for (let y = 0; y < h.H; y++) for (let x = 0; x < h.W; x++) if (!h.solid(x, y) && h.alphaAt(x, y) === 0) {
          const near = h.solid(x - 1, y) || h.solid(x + 1, y) || h.solid(x, y - 1) || h.solid(x, y + 1);
          if (near && rnd() < 0.55) add.push([x, y, 150]);
          else if (!near && (h.alphaAt(x, y + 1) === 0) && rnd() < 0.05 && (h.solid(x, y + 2) || h.solid(x - 2, y) || h.solid(x + 2, y))) add.push([x, y, 90]);
        }
        add.forEach(([x, y, a]) => h.set(x, y, rgb('#5a3aa8'), a));
      },
    },
    rainbow: {
      post(res) { MUTFX.rainbow.frame(res.rgba, res, 0, 4); },
      frame(buf, res, k, n) {
        const W = res.w;
        for (let i = 0; i < buf.length / 4; i++) {
          if (buf[i * 4 + 3] === 0 || res.tt[i] === 9) continue;
          const part = res.parts[res.pp[i]];
          if (part && (part.kind === 'flat' || part.kind === 'glow')) continue;
          const x = i % W, y = (i / W) | 0;
          const [, s, l] = rgb2hsl([buf[i * 4], buf[i * 4 + 1], buf[i * 4 + 2]]);
          const c = hsl2rgb((x * 7 + y * 3 + k * (360 / n)) % 360, Math.max(0.55, s) * 0.92, clamp(l * 0.98 + 0.03, 0.2, 0.86));
          buf[i * 4] = c[0]; buf[i * 4 + 1] = c[1]; buf[i * 4 + 2] = c[2];
        }
      },
    },
    cosmic: {
      recolor: (p) => (volish(p) ? { ramp: PA.rampFromList(['#080720', '#14104a', '#2a2182', '#4c3cc0', '#8a78ee']), belly: PA.rampFromList(['#0f0c38', '#201868', '#3a2ca0', '#6552d8', '#a898ff']) } : null),
      post(res, rnd) {
        const h = helpers(res);
        const nz = PA.noise2('cosmos' + h.W);
        for (let y = 0; y < h.H; y++)
          for (let x = 0; x < h.W; x++) {
            if (!h.body(x, y)) continue;
            const v = nz(x * 0.2, y * 0.26);
            if (v > 0.64) { const c = h.get(x, y); const m = mix(c, rgb('#ff6fd0'), 0.5); h.set(x, y, m); }
            else if (v < 0.28) { const c = h.get(x, y); const m = mix(c, rgb('#3fd2ff'), 0.4); h.set(x, y, m); }
            const r = rnd();
            if (r < 0.06) h.set(x, y, rgb('#ffffff'));
            else if (r < 0.09) h.set(x, y, rgb('#ffe9a0'));
          }
        h.glow(rgb('#7a5cff'), 60, 1);
      },
      frame(buf, res, k) {
        const h = helpers(Object.assign({}, res, { rgba: buf }));
        const rnd = PA.rng('tw' + Math.floor(k / 3));
        for (let n = 0; n < 4; n++) {
          const x = Math.floor(rnd() * h.W), y = Math.floor(rnd() * h.H);
          if (h.body(x, y)) h.set(x, y, rgb('#ffffff'));
        }
      },
    },
    sakura: {
      recolor: (p) => (volish(p) ? { ramp: PA.rampFromList(['#7a3358', '#c25a84', '#f4a6c2', '#ffd3e2', '#fff2f7']), belly: PA.rampFromList(['#a24a70', '#e07ca0', '#ffc2d6', '#ffe0ea', '#ffffff']) } : null),
      post(res, rnd) {
        const h = helpers(res);
        const col = [rgb('#ffc0d6'), rgb('#ff93b9')];
        for (let n = 0; n < 4; n++) {
          const x = 2 + Math.floor(rnd() * (h.W - 4)), y = 2 + Math.floor(rnd() * (h.H - 4));
          if (!h.solid(x, y) && !h.solid(x + 1, y) && !h.solid(x, y + 1)) { h.set(x, y, col[0]); h.set(x + 1, y, col[1]); h.set(x, y + 1, col[1]); }
        }
      },
    },
    radioactive: {
      recolor: (p) => (volish(p) ? { ramp: PA.rampFromList(['#0f3010', '#24701c', '#6ccc2e', '#bcf060', '#f0ffa8']), belly: PA.rampFromList(['#17481a', '#369a28', '#8ee046', '#d2f880', '#f8ffc0']) } : null),
      post(res, rnd) {
        const h = helpers(res);
        for (let y = 0; y < h.H; y++) for (let x = 0; x < h.W; x++) if (h.body(x, y) && rnd() < 0.05) h.set(x, y, rgb('#f4ff7a'));
        h.glow(rgb('#9aff3a'), 70, 2);
      },
    },
    ghost: {
      recolor: (p) => {
        if (p.name === 'eyeP') return { color: rgb('#3a4a7a') };
        return volish(p) ? { ramp: PA.rampFromList(['#7f93b8', '#a9bede', '#d4e2f4', '#eaf3ff', '#ffffff']), belly: PA.rampFromList(['#9fb2d4', '#c4d6ee', '#e4eefa', '#f6fbff', '#ffffff']), alpha: 0.7, ol: rgb('#6f84aa') } : null;
      },
      post(res) {
        const h = helpers(res);
        for (let y = 0; y < h.H; y++) for (let x = 0; x < h.W; x++) { const i = (y * h.W + x) * 4; if (h.rgba[i + 3]) h.rgba[i + 3] = Math.round(h.rgba[i + 3] * (0.45 + 0.55 * (x / h.W))); }
      },
    },
    glitch: {
      post(res, rnd) { MUTFX.glitch.frame(res.rgba, res, 0, 4); },
      frame(buf, res, k, n) {
        const W = res.w, H = res.h;
        const rnd = PA.rng('gl' + (k % 2) + W);
        const copy = buf.slice();
        const bands = 3;
        for (let b = 0; b < bands; b++) {
          const y0 = 2 + Math.floor(rnd() * (H - 6)), hh = 1 + Math.floor(rnd() * 3), dx = (rnd() < 0.5 ? -1 : 1) * (2 + Math.floor(rnd() * 2));
          for (let y = y0; y < Math.min(H, y0 + hh); y++)
            for (let x = 0; x < W; x++) {
              const sx = x - dx, d = (y * W + x) * 4;
              if (sx < 0 || sx >= W) { buf[d + 3] = 0; continue; }
              const s = (y * W + sx) * 4;
              buf[d] = copy[s]; buf[d + 1] = copy[s + 1]; buf[d + 2] = copy[s + 2]; buf[d + 3] = copy[s + 3];
            }
        }
        const src = buf.slice();
        for (let y = 0; y < H; y++)
          for (let x = 1; x < W - 1; x++) {
            const i = (y * W + x) * 4;
            if (src[i + 3] > 0 && src[i - 4 + 3] === 0 && (y + k) % 3 === 0) { const j = i - 4; buf[j] = 61; buf[j + 1] = 245; buf[j + 2] = 255; buf[j + 3] = 170; }
            if (src[i + 3] > 0 && src[i + 4 + 3] === 0 && (y + k) % 3 === 1) { const j = i + 4; buf[j] = 255; buf[j + 1] = 61; buf[j + 2] = 240; buf[j + 3] = 170; }
          }
      },
    },
    ancient: {
      recolor: (p) => (volish(p) ? { ramp: PA.rampFromList(['#2a2a27', '#4a4a43', '#76766a', '#9a9a88', '#c8c8b0']), belly: PA.rampFromList(['#32322e', '#58584e', '#85857a', '#aaaa98', '#d4d4bc']) } : null),
      post(res) {
        const h = helpers(res);
        const nz = PA.noise2('anc' + h.W), nz2 = PA.noise2('moss' + h.H);
        for (let y = 0; y < h.H; y++)
          for (let x = 0; x < h.W; x++) {
            if (!h.body(x, y)) continue;
            if (Math.abs(nz(x * 0.35, y * 0.35) - 0.5) < 0.03) h.set(x, y, rgb('#25251f'));
            else if (nz2(x * 0.3, y * 0.3) > 0.66 && !h.solid(x, y - 1) === false && y < h.H * 0.6) h.set(x, y, rgb((x + y) % 2 ? '#5a8a3c' : '#7aa850'));
          }
      },
    },
    lumi: {
      recolor: (p) => (volish(p) ? { ramp: tint(p.ramp, null, 0.9, 0.78, -0.02), belly: p.belly ? tint(p.belly, null, 0.9, 0.78) : null } : null),
      post(res) {
        const h = helpers(res);
        const rows = {};
        for (let y = 0; y < h.H; y++) for (let x = 0; x < h.W; x++) if (h.body(x, y) && res.tt[y * h.W + x] === 2) rows[y] = (rows[y] || 0) + 1;
        let best = 0, by = 0; for (const y in rows) if (rows[y] > best) { best = rows[y]; by = +y; }
        for (let x = 0; x < h.W; x++) if (h.body(x, by) && x % 3 === 0) { h.set(x, by, rgb('#c8ffff')); h.setIfEmpty(x, by - 1, rgb('#4de0f0'), 120); h.setIfEmpty(x, by + 1, rgb('#4de0f0'), 120); }
        h.glow(rgb('#44d8ee'), 50, 2);
      },
    },
    sambel: {
      recolor: (p) => {
        if (!volish(p)) return null;
        return { ramp: fin(p) ? CHILI_F : CHILI, belly: CHILI_B };
      },
      post(res, rnd) {
        const h = helpers(res);
        const seed = rgb('#ffe9a0'), dark = rgb('#3a0a08'), gloss = rgb('#ffa070'), dr = [rgb('#a81a12'), rgb('#d62a1a'), rgb('#ff5a30')];
        for (let y = 0; y < h.H; y++)
          for (let x = 0; x < h.W; x++) {
            if (!h.body(x, y)) continue;
            const r = rnd();
            if (r < 0.045) h.set(x, y, seed);
            else if (r < 0.075) h.set(x, y, dark);
            else if (!h.solid(x, y - 1) && x % 5 === 1) h.set(x, y, gloss);
          }
        for (let x = 0; x < h.W; x++)
          for (let y = 0; y < h.H - 4; y++) {
            if (h.body(x, y) && !h.solid(x, y + 1) && x % 3 === 0 && rnd() < 0.45) {
              const len = 1 + Math.floor(rnd() * 3);
              for (let j = 1; j <= len; j++) h.setIfEmpty(x, y + j, dr[Math.min(j - 1, 1)]);
              h.setIfEmpty(x, y + len + 1, dr[2]);
            }
          }
      },
      frame(buf, res, k) {
        const h = helpers(Object.assign({}, res, { rgba: buf }));
        const rnd = PA.rng('sbl' + k + res.w);
        for (let n = 0; n < 3; n++) {
          const x = Math.floor(rnd() * h.W), y = Math.floor(rnd() * h.H);
          if (h.body(x, y)) h.set(x, y, rgb('#ffd0a8'));
        }
      },
    },
    giant: {}, tiny: {},
  };
  PA.MUTFX = MUTFX;

  /* ---------------------------------------------------------
     CACHE & API
     --------------------------------------------------------- */
  const gridCache = new Map();
  const spriteCache = new Map();
  const urlCache = new Map();

  /* ikan umum dibangun di grid 2× (resolusi dasar dobel) — ukuran logis tetap, detail 2× lebih halus */
  const HK = 3; // faktor resolusi dasar ikan (3× per sumbu = 9× jumlah piksel)
  function hd2(sp) {
    const o = Object.assign({}, sp), m = (k) => { if (typeof o[k] === 'number') o[k] = Math.round(o[k] * HK); };
    ['L', 'H', 'tl', 'up', 'dn', 'rp', 'yo'].forEach(m);
    o._hd = HK; o.amp = (sp.amp || (sp.L > 44 ? 2 : 1)) * HK;
    const e0 = sp.eye || (sp.L >= 34 ? 3 : sp.L >= 18 ? 2 : 1); o.eye = Math.max(2, Math.round(e0 * HK * 0.75));
    return o;
  }
  const SUPER = { jelly: 1, octo: 1, ray: 1, serpent: 1, horse: 1, turtle: 1, crab: 1, star: 1, shrimp: 1, item: 1 }; // builder yang hanya memakai primitif Grid → aman di-super-sample
  function gridFor(id, spec) {
    let e = gridCache.get(id);
    if (!e) {
      const hd = !spec.b || spec.b === 'fish', sup = !hd && SUPER[spec.b] && !PA.superOff;
      if (sup) Grid.K = HK;
      try { e = PA.builders[spec.b || 'fish'](hd ? hd2(spec) : spec, id); } finally { Grid.K = 1; }
      e.kk = e.g.k > 1 ? e.g.k : hd ? HK : 1; e.k2 = e.kk > 1;
      if (e.g.k > 1) { // animasi dalam koordinat logis → skala ke sub-piksel
        const an = Object.assign({}, e.g.meta.anim); ['tailX', 'tailSpan', 'waveY', 'amp'].forEach((q) => { if (typeof an[q] === 'number') an[q] *= e.g.k; });
        e.g.meta.anim = an;
      }
      gridCache.set(id, e);
    }
    return e;
  }

  function toCanvas(rgba, W, H) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), W, H), 0, 0);
    return c;
  }

  /* ---------- sprite dari gambar (js/imgart.js): mutasi & animasi sama seperti sprite prosedural ---------- */
  const imgCache = new Map();
  function imgDecode(name) {
    let a = imgCache.get(name);
    if (!a) {
      const s = PA.IMGART[name], bin = atob(s.d), idx = new Uint8Array(s.w * s.h * s.n);
      for (let i = 0, o = 0; i < bin.length; i += 2) { const n = bin.charCodeAt(i), v = bin.charCodeAt(i + 1); if (v) idx.fill(v, o, o + n); o += n; }
      const pal = [null]; for (let i = 0; i < s.p.length; i += 6) pal.push(hex2rgb('#' + s.p.substr(i, 6)));
      a = { w: s.w, h: s.h, n: s.n, idx, pal };
      imgCache.set(name, a);
    }
    return a;
  }
  PA.imgDecode = imgDecode;
  /* varian warna satu gambar untuk spesies lain (garis tepi gelap dibiarkan) */
  function tintPal(pal, v) {
    if (!v) return pal;
    return pal.map((c) => {
      if (!c) return null;
      const [h, s, l] = rgb2hsl(c);
      if (l < 0.17) return c;
      let o = hsl2rgb((h + (v.h || 0) + 360) % 360, clamp(s * (v.s || 1), 0, 1), clamp(l * (v.l || 1), 0, 0.97));
      if (v.m) o = [clamp(o[0] * v.m[0], 0, 255), clamp(o[1] * v.m[1], 0, 255), clamp(o[2] * v.m[2], 0, 255)];
      return o;
    });
  }
  const rampAt = (ramp, t) => { const v = clamp(t, 0, 1) * (ramp.length - 1), i = Math.min(ramp.length - 2, v | 0), f = v - i, a = ramp[i], b = ramp[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  function buildImg(key, spec, mutId, cnt) {
    const sp = spec.img, art = imgDecode(sp.a), fx = mutId && MUTFX[mutId] ? MUTFX[mutId] : null;
    const pal = tintPal(art.pal, sp.v), aw = art.w, ah = art.h, idx = art.idx;
    const k = aw / sp.lw, mg = Math.max(3, Math.round(4 * k)), W = aw + mg * 2, H = ah + mg * 2; // margin 4 px logis, sama seperti sprite prosedural
    const lum = pal.map((c) => (c ? (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 : 0));
    // rentang terang-gelap badan + 5 warna wakil (dipakai mutasi yang mewarnai ulang)
    const ls = [];
    for (let i = 0; i < aw * ah; i++) if (idx[i] && lum[idx[i]] >= 0.14) ls.push(lum[idx[i]]);
    ls.sort((a, b) => a - b);
    const lo = ls[Math.floor(ls.length * 0.04)] || 0, hi = Math.max(lo + 0.1, ls[Math.floor(ls.length * 0.96)] || 1);
    const sum = [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0]);
    for (let i = 0; i < aw * ah; i++) { const v = idx[i]; if (!v || lum[v] < 0.14) continue; const b = sum[Math.round(clamp((lum[v] - lo) / (hi - lo), 0, 1) * 4)], c = pal[v]; b[0] += c[0]; b[1] += c[1]; b[2] += c[2]; b[3]++; }
    const have = sum.map((b) => (b[3] ? [b[0] / b[3], b[1] / b[3], b[2] / b[3]] : null));
    const ramp = have.map((c, i) => { if (c) return c.map(Math.round); for (let d = 1; d < 5; d++) { const n = have[i - d] || have[i + d]; if (n) return n.map(Math.round); } return [128, 128, 128]; });
    // ikan keabu-abuan tetap berubah warna jelas saat bermutasi: saturasi minimum pada warna wakil
    const part = { name: 'body', kind: 'vol', ramp: PA.mapRamp(ramp, (h, sa, l) => [h, Math.max(0.42, sa), l]) };
    const rc = fx && fx.recolor ? fx.recolor(part, null) : null;
    const alpha = Math.round(255 * (rc && rc.alpha != null ? rc.alpha : 1)), olc = rc && rc.ol ? rc.ol : null;
    const mkRes = (f) => {
      const rgba = new Uint8ClampedArray(W * H * 4), pp = new Uint8Array(W * H), tt = new Uint8Array(W * H), off = f * aw * ah;
      for (let y = 0; y < ah; y++)
        for (let x = 0; x < aw; x++) {
          const q = off + y * aw + x, v = idx[q];
          if (!v) continue;
          const o = (y + mg) * W + x + mg;
          let c = pal[v];
          if (lum[v] < 0.2 && (x === 0 || y === 0 || x === aw - 1 || y === ah - 1 || !idx[q - 1] || !idx[q + 1] || !idx[q - aw] || !idx[q + aw])) { tt[o] = 9; if (olc) c = olc; }
          else { const t = clamp((lum[v] - lo) / (hi - lo), 0, 1); tt[o] = Math.round(t * 4); if (rc && rc.ramp) c = rampAt(rc.ramp, t); }
          pp[o] = 1;
          rgba[o * 4] = c[0]; rgba[o * 4 + 1] = c[1]; rgba[o * 4 + 2] = c[2]; rgba[o * 4 + 3] = alpha;
        }
      const res = { w: W, h: H, ow: 1, rgba, pp, tt, parts: [null, part], g: { meta: {} } };
      if (fx && fx.post) fx.post(res, PA.rng(key + mutId), res.g);
      return res;
    };
    const type = art.n > 1 ? 'none' : sp.anim || 'tail';
    const anim = type === 'tail' ? { type, tailX: Math.round(aw * 0.45), tailSpan: Math.round(aw * 0.45), amp: (sp.amp || 1.5) * k } : type === 'none' ? { type } : { type, amp: (sp.amp || 0.6) * k };
    const n = 12, frames = [], still = art.n > 1 ? null : mkRes(0);
    for (let f = 0; f < cnt; f++) {
      const res = still || mkRes(f % art.n);
      let buf = still ? res.rgba.slice() : res.rgba;
      if (fx && fx.frame) fx.frame(buf, res, f, n);
      if (anim.type !== 'none') buf = shearFrame(buf, W, H, anim, f, n, mg, k);
      const c = toCanvas(buf, W, H); c.k2 = k; c.img = true; frames.push(c);
    }
    return { frames, w: W / k, h: H / k, pw: W, ph: H, k, key, mut: mutId || null, anchor: null };
  }

  /* Bangun sprite (semua frame) untuk spesies + mutasi visual */
  /* cnt = jumlah bingkai; ikon diam cukup 1 (tidak disimpan di spriteCache, hanya URL-nya) */
  PA.buildSprite = function (key, spec, mutId, cnt) {
    cnt = cnt || 12;
    const ck = key + '|' + (mutId || '');
    let s = spriteCache.get(ck);
    if (s) return s;
    if (spec.img) { s = buildImg(key, spec, mutId, cnt); if (cnt === 12) spriteCache.set(ck, s); return s; }
    const e = gridFor(key, spec);
    const fx = mutId && MUTFX[mutId] ? MUTFX[mutId] : null;
    let res = PA.renderGrid(e.g, { ow: e.k2 ? 2 : 1, recolor: fx && fx.recolor ? fx.recolor : null, olColor: fx && fx.recolor && mutId === 'ghost' ? rgb('#6f84aa') : null });
    const kk = e.kk || 1, mg = e.k2 ? 4 * kk - res.ow : MARGIN; // margin+outline = 4 px logis (sama seperti sprite 1×)
    res = addMargin(res, mg);
    const bgRes = e.bg ? addMargin(PA.renderGrid(e.bg, {}), MARGIN) : null;
    if (fx && fx.post) fx.post(res, PA.rng(key + mutId), e.g);
    const n = 12, frames = [];
    const anim = e.g.meta.anim || { type: 'none' };
    for (let k = 0; k < cnt; k++) {
      let buf = res.rgba.slice();
      if (fx && fx.frame) fx.frame(buf, res, k, n);
      if (anim.type !== 'none') buf = shearFrame(buf, res.w, res.h, anim, k, n, mg, kk);
      if (bgRes) {
        const base = bgRes.rgba.slice();
        if (e.bgFrame) e.bgFrame(base, bgRes, k, n);
        for (let i = 0; i < buf.length; i += 4) {
          const a = buf[i + 3] / 255;
          if (a <= 0) continue;
          if (a >= 1) { base[i] = buf[i]; base[i + 1] = buf[i + 1]; base[i + 2] = buf[i + 2]; base[i + 3] = 255; continue; }
          const da = base[i + 3] / 255, oa = a + da * (1 - a);
          for (let c = 0; c < 3; c++) base[i + c] = (buf[i + c] * a + base[i + c] * da * (1 - a)) / oa;
          base[i + 3] = oa * 255;
        }
        buf = base;
      }
      frames.push(toCanvas(buf, res.w, res.h));
    }
    if (kk > 1) frames.forEach((f) => { f.k2 = kk; });
    s = { frames, w: res.w / kk, h: res.h / kk, pw: res.w, ph: res.h, k: kk, key, mut: mutId || null, anchor: e.g.meta.anchor || null };
    if (cnt === 12) spriteCache.set(ck, s);
    return s;
  };

  /* helper berbasis data: sprite ikan + mutasi (fx bawaan spesies bila tak bermutasi) */
  PA.fishSprite = function (fish, mutId) {
    const m = mutId && PA.MUTFX[mutId] ? mutId : fish.sp.fx || null;
    return PA.buildSprite(fish.id, fish.sp, m);
  };
  PA.fishURL = function (fish, mutId) {
    const m = mutId && PA.MUTFX[mutId] ? mutId : fish.sp.fx || null;
    return PA.spriteURL(fish.id, fish.sp, m);
  };
  PA.spriteURL = function (key, spec, mutId) {
    const ck = key + '|' + (mutId || '');
    let u = urlCache.get(ck);
    if (!u) {
      u = PA.buildSprite(key, spec, mutId, 1).frames[0].toDataURL();
      urlCache.set(ck, u);
    }
    return u;
  };
  PA.clearSpriteCache = () => { spriteCache.clear(); urlCache.clear(); };
  PA.toCanvas = toCanvas;
})();
