/* Jembatan JS <-> Rust/WASM (radelwish_core, ABI v4 — Tahap 1)
 * Otomatis memakai core.wasm saat tersedia; fallback aman ke JS bila WASM belum termuat. */
(function () {
  'use strict';
  window.PA = window.PA || {};
  const roundJs = (x) => Math.floor(x + 0.5);
  const dupRate = (t) => (t === 0 ? 0.25 : t === 1 ? 0.30 : t === 2 ? 0.35 : 0.40);
  const R = PA.Rust = {
    ready: false,
    source: '',
    abi: 0,
    core: null,
    err: '',
    _promise: null,
    status() {
      return { ready: R.ready, source: R.source, abi: R.abi, err: R.err, mode: R.ready ? 'wasm' : 'js-fallback' };
    },
    _fn(name) {
      return (R.ready && R.core && typeof R.core[name] === 'function') ? R.core[name] : null;
    },
    hashText(str) {
      const fn = R._fn('rw_hash_fnv');
      const alloc = R._fn('rw_alloc');
      if (!fn || !alloc) {
        let h = 0x811c9dc5;
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
        return h >>> 0;
      }
      const enc = new TextEncoder().encode(String(str || ''));
      const ptr = alloc(enc.length);
      if (!ptr) return 0;
      new Uint8Array(R.core.memory.buffer, ptr, enc.length).set(enc);
      return fn(ptr, enc.length) >>> 0;
    },
    saveChecksum(str) {
      const fn = R._fn('rw_save_checksum');
      const alloc = R._fn('rw_alloc');
      const s = String(str || '');
      if (!fn || !alloc) {
        let h = (0x811c9dc5 ^ 0x52574d34) >>> 0;
        for (let i = 0; i < s.length; i++) {
          h ^= s.charCodeAt(i);
          h = Math.imul(h, 0x01000193) >>> 0;
          h = ((h << 5) | (h >>> 27)) >>> 0;
        }
        h ^= h >>> 16;
        h = Math.imul(h, 0x85ebca6b) >>> 0;
        h ^= h >>> 13;
        return h >>> 0;
      }
      const enc = new TextEncoder().encode(s);
      const ptr = alloc(enc.length);
      if (!ptr) return 0;
      new Uint8Array(R.core.memory.buffer, ptr, enc.length).set(enc);
      return fn(ptr, enc.length) >>> 0;
    },
    calcVipLuck(luck, isVip) {
      const fn = R._fn('rw_calc_vip_luck');
      return fn ? fn(+luck || 0, isVip ? 1 : 0) : (isVip ? (+luck || 0) * 1.20 : (+luck || 0));
    },
    calcVipVal(val, isVip) {
      const fn = R._fn('rw_calc_vip_val');
      return fn ? fn(+val || 0, isVip ? 1 : 0) : (isVip ? (+val || 0) * 1.30 : (+val || 0));
    },
    calcXp(base, isVip) {
      const fn = R._fn('rw_calc_xp');
      if (fn) return fn(+base || 0, isVip ? 1 : 0) | 0;
      const v = roundJs((+base || 0) * (isVip ? 1.25 : 1.0));
      return v < 0 ? 0 : v;
    },
    bagCap(bagUp, isVip) {
      const fn = R._fn('rw_bag_cap');
      const up = (bagUp | 0) < 0 ? 0 : (bagUp | 0);
      return fn ? (fn(up, isVip ? 1 : 0) | 0) : (30 + up * 10 + (isVip ? 10 : 0));
    },
    gachaCost(unit, isMulti) {
      const fn = R._fn('rw_gacha_cost');
      const u = (unit | 0) < 0 ? 0 : (unit | 0);
      return fn ? (fn(u, isMulti ? 1 : 0) | 0) : (u * (isMulti ? 8 : 1));
    },
    gachaRefund(cost, tier) {
      const fn = R._fn('rw_gacha_refund');
      const c = cost | 0, t = (tier | 0) >>> 0;
      if (fn) return fn(c, t) | 0;
      return Math.max(1, roundJs(c * dupRate(t)));
    },
    gachaPityNext(cur, tier, maxPity) {
      const fn = R._fn('rw_gacha_pity_next');
      const c = cur | 0, t = (tier | 0) >>> 0, m = maxPity | 0;
      if (fn) return fn(c, t, m) | 0;
      if (t >= 2) return 0;
      const next = (c < 0 ? 0 : c) + 1;
      return (m > 0 && next >= m) ? m : next;
    },
    dungeonDmg(atk, mult, defVal) {
      const fn = R._fn('rw_dungeon_dmg');
      const a = +atk || 0, m = mult == null ? 1 : +mult, d = +defVal || 0;
      if (fn) return fn(a, m, d) | 0;
      return Math.max(1, roundJs(a * m - d));
    },
    calcOddsMult(base, admin, minOdds) {
      const fn = R._fn('rw_calc_odds_mult');
      const b = +base || 0, a = +admin || 0, lo = +minOdds || 0;
      if (fn) return fn(b, a, lo);
      const v = b / Math.max(0.0001, a);
      return Math.max(lo, Math.min(b, v));
    },
    load() {
      if (R._promise) return R._promise;
      R._promise = (async () => {
        if (typeof WebAssembly !== 'object') { R.err = 'WebAssembly tidak didukung'; return false; }
        const urls = ['rust/core.wasm', 'rust/web/core.wasm'];
        for (const url of urls) {
          try {
            const res = await fetch(url, { cache: 'no-cache' });
            if (!res.ok) continue;
            const bytes = await res.arrayBuffer();
            const { instance } = await WebAssembly.instantiate(bytes, {});
            const ex = instance.exports;
            R.core = ex;
            R.ready = true;
            R.source = url;
            R.abi = typeof ex.rw_abi_version === 'function' ? (ex.rw_abi_version() >>> 0) : 1;
            R.err = '';
            try { window.dispatchEvent(new CustomEvent('pa:rust-ready', { detail: R.status() })); } catch {}
            return true;
          } catch (e) {
            R.err = (e && e.message) ? e.message : String(e);
          }
        }
        return false;
      })();
      return R._promise;
    }
  };
  R.load();
})();
