/* Jembatan JS <-> Rust/WASM (radelwish_core) — otomatis aktif bila core.wasm tersedia, fallback aman ke JS bila tidak. */
(function () {
  'use strict';
  window.PA = window.PA || {};
  const R = PA.Rust = {
    ready: false,
    source: '',
    abi: 0,
    core: null,
    err: '',
    _promise: null,
    status() {
      return { ready: R.ready, source: R.source, abi: R.abi, err: R.err };
    },
    hashText(str) {
      if (!R.ready || !R.core || typeof R.core.rw_hash_fnv !== 'function') {
        // Fallback FNV-1a 32-bit JS jika core.wasm belum berisi rw_hash_fnv
        let h = 0x811c9dc5;
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
        return h >>> 0;
      }
      const enc = new TextEncoder().encode(String(str || ''));
      const alloc = R.core.rw_alloc;
      if (typeof alloc !== 'function') return 0;
      const ptr = alloc(enc.length);
      new Uint8Array(R.core.memory.buffer, ptr, enc.length).set(enc);
      return R.core.rw_hash_fnv(ptr, enc.length) >>> 0;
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
