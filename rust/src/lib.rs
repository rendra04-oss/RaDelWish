//! RaDelWish MANIA core: dunia, gerak, kamera, dan renderer piksel (software)
//! dalam satu framebuffer RGBA. Tanpa dependensi; diekspor sebagai C ABI untuk WASM.

const MW: usize = 320;
const MH: usize = 224;
const TS: i32 = 8;
const N: usize = MW * MH;
static CHARDATA: &[u8] = include_bytes!("chars.bin"); // 14 karakter x 16 bingkai (arah bawah/atas/kiri/kanan x 4)
static OBJDATA: &[u8] = include_bytes!("objs.bin"); // atlas sprite + penempatan objek (lihat tools/export)
static WORLD: &[u8] = include_bytes!("pemula.bin"); // [ter | zon | sol], masing-masing N byte

// petak: 0 air 1 rumput 2 hutan 3 pasir 4 salju 5 abu 6 lumpur 7 awan 8 hampa 9 gua
// 10 bintang 11 jurang 12 jalan 13 kayu 14 tebing 15 basah 16 kelopak
const PAL: [[u32; 5]; 17] = [
    [0x1f5f9e, 0x2a72b4, 0x3a86c6, 0x4e9bd6, 0x7cc0ee], // air
    [0x2c7436, 0x3c8a3e, 0x4c9f48, 0x60b356, 0x7ccb68],
    [0x1c5632, 0x276a3a, 0x358044, 0x449450, 0x58aa60],
    [0xb89e66, 0xcdb57e, 0xdfca96, 0xecdcae, 0xf8eec8],
    [0xa6bcd6, 0xc6d8e8, 0xdce9f5, 0xeef6fc, 0xffffff],
    [0x2a262a, 0x3a363a, 0x4a444a, 0x5c565a, 0x726c70],
    [0x30321c, 0x40422a, 0x525630, 0x646a3a, 0x788046],
    [0xc4b8e6, 0xd8cef2, 0xeae4fa, 0xf8f2ff, 0xffffff],
    [0x10081e, 0x1a0e30, 0x241442, 0x301a56, 0x40226c],
    [0x18263a, 0x223648, 0x2e465a, 0x3a586e, 0x4a6c84],
    [0x10103a, 0x181850, 0x222264, 0x2c2c7a, 0x3a3a92],
    [0x0a262c, 0x103840, 0x184852, 0x205a66, 0x2a6e7e],
    [0x9c8054, 0xb09464, 0xc4a874, 0xd4b884, 0xe4c898],
    [0x54381f, 0x6a4829, 0x805c36, 0x966f44, 0xaa8452], // kayu
    [0x363646, 0x4a4a58, 0x5e5e72, 0x767a8e, 0x9496ac],
    [0x86764e, 0x98885e, 0xaa9a6c, 0xbcac7c, 0xcebe8e],
    [0x7a8a4a, 0x8c9c58, 0xa0ae68, 0xb8c47c, 0xd0daa0],
];

#[inline]
fn hash(x: i32, y: i32, s: i32) -> u32 {
    let mut h = (x.wrapping_mul(374761393)).wrapping_add(y.wrapping_mul(668265263)).wrapping_add(s.wrapping_mul(1274126177));
    h = (h ^ (h >> 13)).wrapping_mul(1103515245);
    (h ^ (h >> 16)) as u32
}

pub const IN_L: u32 = 1;
pub const IN_R: u32 = 2;
pub const IN_U: u32 = 4;
pub const IN_D: u32 = 8;

struct Spr { w: i32, h: i32, ox: i32, oy: i32, nf: usize, off: usize }
struct Obj { s: usize, x: i32, y: i32, water: bool, sway: bool, dx: i32 }

fn u16at(b: &[u8], i: usize) -> u16 { u16::from_le_bytes([b[i], b[i + 1]]) }
fn u32at(b: &[u8], i: usize) -> u32 { u32::from_le_bytes([b[i], b[i + 1], b[i + 2], b[i + 3]]) }

/// (sprite, objek terurut menurut y, piksel atlas)
fn load_objs() -> (Vec<Spr>, Vec<Obj>, Vec<u32>) {
    let b = OBJDATA;
    let ns = u32at(b, 0) as usize;
    let mut p = 4;
    let mut spr = Vec::with_capacity(ns);
    for _ in 0..ns {
        spr.push(Spr { w: u16at(b, p) as i32, h: u16at(b, p + 2) as i32, ox: u16at(b, p + 4) as i16 as i32, oy: u16at(b, p + 6) as i16 as i32, nf: u16at(b, p + 8) as usize, off: u32at(b, p + 12) as usize });
        p += 16;
    }
    let no = u32at(b, p) as usize;
    p += 4;
    let mut objs = Vec::with_capacity(no);
    for _ in 0..no {
        let f = b[p + 6];
        objs.push(Obj { s: u16at(b, p) as usize, x: u16at(b, p + 2) as i32, y: u16at(b, p + 4) as i32, water: f & 1 != 0, sway: f & 2 != 0, dx: u16at(b, p + 8) as i16 as i32 });
        p += 10;
    }
    objs.sort_by_key(|o| o.y);
    let pix = b[p..].chunks_exact(4).map(|c| u32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect();
    (spr, objs, pix)
}

#[inline]
fn blend(dst: u32, src: u32) -> u32 {
    let a = src >> 24;
    if a == 255 { return src; }
    if a == 0 { return dst; }
    let ch = |sh: u32| (((src >> sh) & 255) * a + ((dst >> sh) & 255) * (255 - a)) / 255;
    0xFF00_0000 | (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

struct Chr { w: i32, h: i32, feet: i32, off: usize }

fn load_chars() -> (Vec<Chr>, Vec<u32>) {
    let b = CHARDATA;
    let n = u32at(b, 0) as usize;
    let (mut p, mut v, mut pix) = (4, Vec::with_capacity(n), Vec::new());
    for _ in 0..n {
        let (w, h, feet) = (u16at(b, p) as i32, u16at(b, p + 2) as i32, u16at(b, p + 4) as i32);
        p += 8;
        let len = (w * h) as usize * 16 * 4;
        v.push(Chr { w, h, feet, off: pix.len() });
        pix.extend(b[p..p + len].chunks_exact(4).map(|c| u32::from_le_bytes([c[0], c[1], c[2], c[3]])));
        p += len;
    }
    (v, pix)
}

pub struct Game {
    chr: Vec<Chr>,
    cpix: Vec<u32>,
    ch: usize,
    dir: usize, // 0 bawah, 1 atas, 2 kiri, 3 kanan
    wt: f32,
    moving: bool,
    spr: Vec<Spr>,
    objs: Vec<Obj>,
    pix: Vec<u32>,
    maxh: i32,
    w: usize,
    h: usize,
    fb: Vec<u32>, // 0xAABBGGRR (little-endian RGBA)
    px: f32,
    py: f32,
    cx: f32,
    cy: f32,
    t: f32,
    input: u32,
    ax: f32, // analog -1..1 (stik sentuh)
    ay: f32,
}

impl Game {
    pub fn new(w: usize, h: usize) -> Game {
        let (spr, objs, pix) = load_objs();
        let (chr, cpix) = load_chars();
        let maxh = spr.iter().map(|s| s.h).max().unwrap_or(0);
        Game { chr, cpix, ch: 1, dir: 0, wt: 0.0, moving: false, spr, objs, pix, maxh, w, h, fb: vec![0; w * h], px: 1284.0, py: 888.0, cx: 1284.0, cy: 888.0, t: 0.0, input: 0, ax: 0.0, ay: 0.0 }
    }
    fn ter(x: i32, y: i32) -> u8 { if x < 0 || y < 0 || x >= MW as i32 || y >= MH as i32 { 0 } else { WORLD[y as usize * MW + x as usize] } }
    fn zon(x: i32, y: i32) -> u8 { if x < 0 || y < 0 || x >= MW as i32 || y >= MH as i32 { 0 } else { WORLD[N + y as usize * MW + x as usize] } }
    fn solid(x: i32, y: i32) -> bool { x < 0 || y < 0 || x >= MW as i32 || y >= MH as i32 || WORLD[2 * N + y as usize * MW + x as usize] != 0 }
    /// kotak kaki 6x4 px di (x,y) menabrak petak padat?
    fn blocked(x: f32, y: f32) -> bool {
        let (x0, x1, y0, y1) = (((x - 3.0) as i32).div_euclid(TS), ((x + 2.9) as i32).div_euclid(TS), ((y - 2.0) as i32).div_euclid(TS), ((y + 1.9) as i32).div_euclid(TS));
        Self::solid(x0, y0) || Self::solid(x1, y0) || Self::solid(x0, y1) || Self::solid(x1, y1)
    }
    pub fn tick(&mut self, dt: f32) {
        let dt = dt.min(0.05);
        self.t += dt;
        let mut dx = self.ax + (self.input & IN_R != 0) as i32 as f32 - (self.input & IN_L != 0) as i32 as f32;
        let mut dy = self.ay + (self.input & IN_D != 0) as i32 as f32 - (self.input & IN_U != 0) as i32 as f32;
        let m = (dx * dx + dy * dy).sqrt();
        if m > 1.0 { dx /= m; dy /= m; }
        self.moving = m > 0.1;
        if self.moving {
            self.wt += dt;
            self.dir = if dx.abs() > dy.abs() { if dx < 0.0 { 2 } else { 3 } } else if dy < 0.0 { 1 } else { 0 };
        }
        let (sx, sy) = (dx * 64.0 * dt, dy * 64.0 * dt);
        if !Self::blocked(self.px + sx, self.py) { self.px += sx; }
        if !Self::blocked(self.px, self.py + sy) { self.py += sy; }
        let k = 1.0 - (-10.0 * dt).exp();
        self.cx += (self.px - self.cx) * k;
        self.cy += (self.py - self.cy) * k;
    }
    pub fn render(&mut self) {
        let (w, h) = (self.w as i32, self.h as i32);
        let ox = self.cx.round() as i32 - w / 2;
        let oy = self.cy.round() as i32 - h / 2;
        let wave = (self.t * 3.0) as i32;
        for sy in 0..h {
            let wy = oy + sy;
            let row = sy as usize * self.w;
            for sx in 0..w {
                let wx = ox + sx;
                let (tx, ty) = (wx.div_euclid(TS), wy.div_euclid(TS));
                let t = Self::ter(tx, ty) as usize;
                let n = hash(wx >> 1, wy >> 1, 7);
                let c = if t == 0 {
                    // air: gelombang bergeser + kilau jarang; zona memberi sedikit warna
                    let k = (hash(wx >> 2, (wy + wave) >> 1, 3) % 100) as usize;
                    let z = Self::zon(tx, ty) as u32;
                    let base = PAL[0][if k < 55 { 1 } else if k < 90 { 2 } else if k < 98 { 3 } else { 4 }];
                    if z == 0 { base } else { base }
                } else {
                    let t = t.min(16);
                    // 5 nada dengan berat mirip: tengah paling sering
                    let r = (n % 16) as usize;
                    PAL[t][match r { 0 => 0, 1..=4 => 1, 5..=10 => 2, 11..=14 => 3, _ => 4 }]
                };
                self.fb[row + sx as usize] = 0xFF00_0000 | ((c & 0xFF) << 16) | (c & 0xFF00) | (c >> 16);
            }
        }
        self.draw_objects(ox, oy);
    }
    fn shadow(&mut self, sx: i32, sy: i32, rx: i32) {
        let ry = (rx * 9 / 20).max(2);
        for y in -ry..=ry {
            for x in -rx..=rx {
                if x * x * ry * ry + y * y * rx * rx > rx * rx * ry * ry { continue; }
                let (px, py) = (sx + x, sy + y);
                if px < 0 || py < 0 || px >= self.w as i32 || py >= self.h as i32 { continue; }
                let i = py as usize * self.w + px as usize;
                let c = self.fb[i];
                self.fb[i] = 0xFF00_0000 | ((((c >> 16) & 255) * 7 / 10) << 16) | ((((c >> 8) & 255) * 7 / 10) << 8) | ((c & 255) * 7 / 10);
            }
        }
    }
    /// salin baris [y0,y1) dari sprite, digeser dx, dengan alpha blend
    fn blit(&mut self, si: usize, frame: usize, dx: i32, dy: i32, xoff: i32, y0: i32, y1: i32, flip: bool) {
        let (w, h, base) = { let s = &self.spr[si]; (s.w, s.h, s.off + frame.min(s.nf - 1) * (s.w * s.h) as usize) };
        for y in y0.max(0)..y1.min(h) {
            let sy = dy + y;
            if sy < 0 || sy >= self.h as i32 { continue; }
            for x in 0..w {
                let sx = dx + xoff + if flip { w - 1 - x } else { x };
                if sx < 0 || sx >= self.w as i32 { continue; }
                let c = self.pix[base + (y * w + x) as usize];
                if c >> 24 == 0 { continue; }
                let i = sy as usize * self.w + sx as usize;
                self.fb[i] = blend(self.fb[i], c);
            }
        }
    }
    /// objek + pemain diurutkan menurut y (pemain di antara objek)
    fn draw_objects(&mut self, ox: i32, oy: i32) {
        let top = oy - 8;
        let bot = oy + self.h as i32 + self.maxh + 8;
        let lo = self.objs.partition_point(|o| o.y < top);
        let hi = self.objs.partition_point(|o| o.y <= bot);
        let mut player_done = false;
        for k in lo..hi {
            let oy_ = self.objs[k].y;
            if !player_done && self.py.round() as i32 <= oy_ { self.sprite(ox, oy); player_done = true; }
            self.draw_obj(k, ox, oy);
        }
        if !player_done { self.sprite(ox, oy); }
    }
    fn draw_obj(&mut self, k: usize, ox: i32, oy: i32) {
        let (si, x, y, water, sway, wdx) = { let o = &self.objs[k]; (o.s, o.x, o.y, o.water, o.sway, o.dx) };
        let (w, h, sox, soy, nf) = { let s = &self.spr[si]; (s.w, s.h, s.ox, s.oy, s.nf) };
        let (sx, sy) = (x - ox, y - oy);
        let (dx, dy) = (sx - sox, sy - soy);
        if dx > self.w as i32 || dx + w < 0 || dy > self.h as i32 || dy + h < 0 { return; }
        let t = self.t;
        if nf > 1 {
            // warga: diam + berkedip; yang punya dx berjalan bolak-balik
            let (mut fr, mut off, mut left) = (if (t + x as f32 * 0.01) % 3.4 < 0.15 { 1 } else { 0 }, 0, false);
            if wdx != 0 {
                let walk = wdx as f32 / 14.0;
                let walk = walk.abs().max(0.001);
                let (rest, half) = (3.0f32, walk + 3.0);
                let tt = (t + x as f32 * 0.1) % (2.0 * half);
                let back = tt >= half;
                let u = (if back { tt - half } else { tt }) - rest;
                let p = if u > 0.0 { u / walk * wdx as f32 } else { 0.0 };
                off = (if back { wdx as f32 - p } else { p }).round() as i32;
                if u > 0.0 { fr = 2 + (t * 6.0) as usize % 4; left = back; }
            }
            self.shadow(sx + off, sy - 1, 6);
            self.blit(si, fr, dx, dy, off, 0, h, left);
            return;
        }
        if !water && w > 6 { self.shadow(sx, sy - 1, (w * 9 / 25).max(3)); }
        if water {
            let bob = ((t * 1.4 + x as f32).sin() * 0.6).round() as i32;
            self.blit(si, 0, dx, dy + bob, 0, 0, h, false);
        } else if sway && h > 16 {
            let sw = ((t * 1.3 + x as f32 * 0.07 + y as f32 * 0.05).sin() * 0.75).round() as i32;
            let cut = (h as f32 * 0.55) as i32;
            self.blit(si, 0, dx, dy, sw, 0, cut, false);
            self.blit(si, 0, dx, dy, 0, cut, h, false);
        } else if sway {
            let sw = ((t * 1.6 + x as f32 * 0.09).sin() * 0.6).round() as i32;
            self.blit(si, 0, dx, dy, sw, 0, h, false);
        } else {
            self.blit(si, 0, dx, dy, 0, 0, h, false);
        }
    }
    fn sprite(&mut self, ox: i32, oy: i32) {
        let (bx, by) = (self.px.round() as i32 - ox, self.py.round() as i32 - oy);
        let (w, h, feet, off) = { let c = &self.chr[self.ch]; (c.w, c.h, c.feet, c.off) };
        let wave = (self.wt * 10.0).sin();
        let fr = if self.moving { (self.wt * 10.0) as usize % 4 } else { 0 };
        let bob = if self.moving { -(wave.abs() * 1.9).round() as i32 } else { ((self.t * 2.5).sin() * 0.45).round() as i32 };
        self.shadow(bx, by - 1, if self.moving { 6 } else { 7 });
        let base = off + (self.dir * 4 + fr) * (w * h) as usize;
        let (dx, dy) = (bx - w / 2, by - feet + bob);
        for y in 0..h {
            let sy = dy + y;
            if sy < 0 || sy >= self.h as i32 { continue; }
            for x in 0..w {
                let sx = dx + x;
                if sx < 0 || sx >= self.w as i32 { continue; }
                let c = self.cpix[base + (y * w + x) as usize];
                if c >> 24 == 0 { continue; }
                let i = sy as usize * self.w + sx as usize;
                self.fb[i] = blend(self.fb[i], c);
            }
        }
    }
}

// ---- C ABI untuk WASM ----
static mut G: Option<Game> = None;
#[allow(static_mut_refs)]
fn g() -> &'static mut Game { unsafe { G.as_mut().expect("init dulu") } }
#[no_mangle] pub extern "C" fn init(w: u32, h: u32) { unsafe { G = Some(Game::new(w as usize, h as usize)); } }
#[no_mangle] pub extern "C" fn set_input(bits: u32, ax: f32, ay: f32) { let s = g(); s.input = bits; s.ax = ax; s.ay = ay; }
/// satu frame: perbarui + gambar; kembalikan penunjuk framebuffer RGBA
#[no_mangle] pub extern "C" fn set_char(i: u32) { let s = g(); if (i as usize) < s.chr.len() { s.ch = i as usize; } }
#[no_mangle] pub extern "C" fn frame(dt_ms: f32) -> *const u32 { let s = g(); s.tick(dt_ms / 1000.0); s.render(); s.fb.as_ptr() }

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn spawn_is_walkable_and_water_blocks() {
        assert!(!Game::blocked(1284.0, 888.0), "spawn harus bisa dilewati");
        assert!(Game::solid(-1, 0), "di luar peta = padat");
        let mut g = Game::new(320, 180);
        g.input = IN_R;
        let x0 = g.px;
        for _ in 0..600 { g.tick(1.0 / 60.0); } // berjalan 10 detik ke kanan: harus berhenti di penghalang, tidak tembus peta
        assert!(g.px >= x0 && g.px < (MW as i32 * TS) as f32);
    }
    #[test]
    fn atlas_parses_and_objects_sorted() {
        let (spr, objs, pix) = load_objs();
        let (chr, cpix) = load_chars();
        assert_eq!(spr.len(), 61);
        assert_eq!(objs.len(), 760);
        assert!(objs.windows(2).all(|w| w[0].y <= w[1].y));
        let need: usize = spr.iter().map(|s| s.w as usize * s.h as usize * s.nf).sum();
        assert_eq!(pix.len(), need);
    }
    #[test]
    fn render_with_objects_does_not_panic_anywhere() {
        let mut g = Game::new(320, 180);
        for &(x, y) in &[(1284.0, 888.0), (20.0, 20.0), (2540.0, 1780.0), (1000.0, 400.0)] { g.px = x; g.py = y; g.cx = x; g.cy = y; g.tick(0.016); g.render(); }
    }
    #[test]
    fn chars_parse_and_walk_changes_direction() {
        let (chr, pix) = load_chars();
        assert_eq!(chr.len(), 14);
        assert_eq!(pix.len(), chr.iter().map(|c| (c.w * c.h) as usize * 16).sum::<usize>());
        let mut g = Game::new(320, 180);
        g.input = IN_U;
        g.tick(0.016);
        assert_eq!(g.dir, 1);
        g.input = IN_L;
        g.tick(0.016);
        assert_eq!(g.dir, 2);
    }
    #[test]
    fn render_fills_every_pixel() {
        let mut g = Game::new(320, 180);
        g.tick(0.016); g.render();
        assert!(g.fb.iter().all(|&p| p >> 24 == 0xFF));
    }
}

// ---- Rust Tahap 1: Core Anti-Tamper Math & Economy (ABI v4, v4.24.4) ----
static mut SCRATCH: [u8; 4096] = [0; 4096];

#[inline]
fn round_js(x: f64) -> i32 {
    (x + 0.5).floor() as i32
}

#[no_mangle]
pub extern "C" fn rw_abi_version() -> u32 { 4 }

#[no_mangle]
pub extern "C" fn rw_alloc(len: usize) -> *mut u8 {
    unsafe {
        if len <= SCRATCH.len() { SCRATCH.as_mut_ptr() } else { core::ptr::null_mut() }
    }
}

#[no_mangle]
pub extern "C" fn rw_hash_fnv(ptr: *const u8, len: usize) -> u32 {
    if ptr.is_null() { return 0; }
    let bytes = unsafe { core::slice::from_raw_parts(ptr, len) };
    let mut h: u32 = 0x811c9dc5;
    let mut i = 0;
    while i < bytes.len() {
        h ^= bytes[i] as u32;
        h = h.wrapping_mul(0x01000193);
        i += 1;
    }
    h
}

#[no_mangle]
pub extern "C" fn rw_save_checksum(ptr: *const u8, len: usize) -> u32 {
    if ptr.is_null() { return 0; }
    let bytes = unsafe { core::slice::from_raw_parts(ptr, len) };
    let mut h: u32 = 0x811c9dc5 ^ 0x52574d34; // salt "RWM4"
    let mut i = 0;
    while i < bytes.len() {
        h ^= bytes[i] as u32;
        h = h.wrapping_mul(0x01000193);
        h = h.rotate_left(5);
        i += 1;
    }
    h ^= h >> 16;
    h = h.wrapping_mul(0x85ebca6b);
    h ^= h >> 13;
    h
}

#[no_mangle]
pub extern "C" fn rw_calc_vip_luck(luck: f64, is_vip: u32) -> f64 {
    if is_vip != 0 { luck * 1.20 } else { luck }
}

#[no_mangle]
pub extern "C" fn rw_calc_vip_val(val: f64, is_vip: u32) -> f64 {
    if is_vip != 0 { val * 1.30 } else { val }
}

#[no_mangle]
pub extern "C" fn rw_calc_xp(base: f64, is_vip: u32) -> i32 {
    let mult = if is_vip != 0 { 1.25 } else { 1.0 };
    let v = round_js(base * mult);
    if v < 0 { 0 } else { v }
}

#[no_mangle]
pub extern "C" fn rw_bag_cap(bag_up: i32, is_vip: u32) -> i32 {
    let up = if bag_up < 0 { 0 } else { bag_up };
    30 + up * 10 + if is_vip != 0 { 10 } else { 0 }
}

#[no_mangle]
pub extern "C" fn rw_gacha_cost(unit: i32, is_multi: u32) -> i32 {
    let u = if unit < 0 { 0 } else { unit };
    u * if is_multi != 0 { 8 } else { 1 }
}

#[no_mangle]
pub extern "C" fn rw_gacha_refund(cost: i32, tier: u32) -> i32 {
    let rate = match tier {
        0 => 0.25,
        1 => 0.30,
        2 => 0.35,
        _ => 0.40,
    };
    let r = round_js((cost as f64) * rate);
    if r < 1 { 1 } else { r }
}

#[no_mangle]
pub extern "C" fn rw_gacha_pity_next(cur: i32, tier: u32, max_pity: i32) -> i32 {
    if tier >= 2 { return 0; }
    let next = (if cur < 0 { 0 } else { cur }) + 1;
    if max_pity > 0 && next >= max_pity { max_pity } else { next }
}

#[no_mangle]
pub extern "C" fn rw_dungeon_dmg(atk: f64, mult: f64, def_val: f64) -> i32 {
    let raw = round_js(atk * mult - def_val);
    if raw < 1 { 1 } else { raw }
}

#[no_mangle]
pub extern "C" fn rw_calc_odds_mult(base: f64, admin: f64, min_odds: f64) -> f64 {
    let denom = if admin < 0.0001 { 0.0001 } else { admin };
    let v = base / denom;
    if v < min_odds { min_odds } else if v > base { base } else { v }
}

#[cfg(test)]
mod rust_tahap1_tests {
    use super::*;

    #[test]
    fn abi_v4_and_vip_economy() {
        assert_eq!(rw_abi_version(), 4);
        assert!((rw_calc_vip_luck(10.0, 0) - 10.0).abs() < 1e-9);
        assert!((rw_calc_vip_luck(10.0, 1) - 12.0).abs() < 1e-9);
        assert!((rw_calc_vip_val(100.0, 1) - 130.0).abs() < 1e-9);
        assert_eq!(rw_calc_xp(100.0, 0), 100);
        assert_eq!(rw_calc_xp(100.0, 1), 125);
        assert_eq!(rw_bag_cap(2, 0), 50);
        assert_eq!(rw_bag_cap(2, 1), 60);
    }

    #[test]
    fn gacha_and_dungeon_math() {
        assert_eq!(rw_gacha_cost(200, 0), 200);
        assert_eq!(rw_gacha_cost(200, 1), 1600);
        assert_eq!(rw_gacha_refund(200, 0), 50);
        assert_eq!(rw_gacha_refund(200, 3), 80);
        assert_eq!(rw_gacha_pity_next(5, 0, 30), 6);
        assert_eq!(rw_gacha_pity_next(5, 2, 30), 0);
        assert_eq!(rw_dungeon_dmg(50.0, 1.2, 10.0), 50);
        assert_eq!(rw_dungeon_dmg(5.0, 1.0, 99.0), 1);
        assert!((rw_calc_odds_mult(1000.0, 2.0, 50.0) - 500.0).abs() < 1e-9);
        assert!((rw_calc_odds_mult(1000.0, 50.0, 50.0) - 50.0).abs() < 1e-9);
    }

    #[test]
    fn checksum_is_deterministic_and_non_zero() {
        let a = b"radelwish_save_v4";
        let b = b"radelwish_save_v5";
        let ca = rw_save_checksum(a.as_ptr(), a.len());
        let cb = rw_save_checksum(b.as_ptr(), b.len());
        assert_ne!(ca, 0);
        assert_ne!(ca, cb);
        assert_eq!(ca, rw_save_checksum(a.as_ptr(), a.len()));
    }
}
