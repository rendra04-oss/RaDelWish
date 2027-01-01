'use strict';
/* RADELWISH MANIA v3 — Tas baru (filter, urut, jual cepat, pasang ke hotbar) & Pengaturan baru */
(function () {
  const G = PA.G, D = PA.D, U = PA.UI, h = U.h, ico = U.ico, toast = U.toast, fmt = PA.fmt;
  const S = () => G.state;
  const play = (n) => { try { PA.Audio.play(n); } catch (e) { /* abaikan */ } };
  const wt = (kg) => PA.Hud.wt(kg);

  /* ============================================================
     TAS
     ============================================================ */
  const st = { sel: null, f: 'all', sort: 'rar' };
  const FILT = [['all', 'Semua'], ['rare', 'Langka'], ['mut', 'Mutasi'], ['fav', 'Favorit']];
  const SORTS = [['rar', 'Rarity'], ['kg', 'Berat'], ['val', 'Nilai'], ['new', 'Terbaru']];
  const isMut = (it) => !!(it.mut || (it.size && D.MI[it.size] && D.MI[it.size].tier > 1));
  const pass = (it) => { const f = D.FI[it.id]; return st.f === 'all' || (st.f === 'rare' && f.ri >= 3) || (st.f === 'mut' && isMut(it)) || (st.f === 'fav' && it.fav); };
  const sorter = () => ({
    rar: (a, c) => D.FI[c.id].ri - D.FI[a.id].ri || G.valueOf(c) - G.valueOf(a),
    kg: (a, c) => c.kg - a.kg, val: (a, c) => G.valueOf(c) - G.valueOf(a), new: (a, c) => (c.t || 0) - (a.t || 0),
  }[st.sort]);

  function tabBag(b) {
    const s = S(), cap = G.bagCap(), n = s.bag.length; G.hotClean();
    const Hd = PA.Hud;
    if (Hd.assign != null) {
      b.appendChild(h('div', { class: 'assbar' }, h('span', { class: 'grow' }, 'Pilih ikan untuk dipasang ke slot ' + (Hd.assign + 2)), h('button', { class: 'btn sm', onclick: () => { Hd.assign = null; U.refresh(); } }, 'Batal')));
    }
    const cost = G.bagCost();
    b.appendChild(h('div', { class: 'bagtop' }, ico('bag'), h('b', null, `Tas ${n}/${cap}`),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.min(100, (n / cap) * 100)}%;${n >= cap ? 'background:var(--bad)' : ''}` })),
      h('button', { class: 'btn sm cta', title: 'Perluas tas +10', onclick: () => U.ask(`Perluas tas +10 slot seharga ${fmt(cost)} koin?`, () => { if (G.buyBag()) { play('unlock'); toast('Tas diperluas', 'good'); G.save(); U.refresh(); } else { play('error'); toast('Koin kurang', 'bad'); } }) }, '+ ' + fmt(cost))));
    const chips = h('div', { class: 'fchips' });
    FILT.forEach(([k, nm]) => chips.appendChild(h('button', { class: 'btn sm' + (st.f === k ? ' on' : ''), onclick: () => { st.f = k; play('tab'); U.refresh(); } }, nm)));
    chips.appendChild(h('button', { class: 'btn sm', onclick: () => { const i = SORTS.findIndex((x) => x[0] === st.sort); st.sort = SORTS[(i + 1) % SORTS.length][0]; play('tab'); U.refresh(); } }, 'Urut: ' + SORTS.find((x) => x[0] === st.sort)[1]));
    const quick = (it) => !it.fav && !isMut(it) && D.FI[it.id].ri <= 1 && G.hotOf(it.uid) < 0;
    const qn = s.bag.filter(quick), qv = qn.reduce((a, it) => a + G.valueOf(it), 0);
    chips.appendChild(h('button', { class: 'btn sm bad', disabled: !qn.length, onclick: () => U.ask(`Jual ${qn.length} ikan biasa seharga ${fmt(qv)} koin? (Favorit, bermutasi & hotbar aman)`, () => { const r = G.sellBag(quick); if (r.n) { play('sell'); toast(`Terjual ${r.n} ikan: +${fmt(r.tot)}`, 'good'); } G.save(); U.refresh(); }) }, 'Jual cepat'));
    const allq = (it) => !it.fav && G.hotOf(it.uid) < 0, an = s.bag.filter(allq), av = an.reduce((x, it) => x + G.valueOf(it), 0);
    chips.appendChild(h('button', { class: 'btn sm bad', disabled: !an.length, onclick: () => U.ask(`Jual SEMUA ${an.length} ikan seharga ${fmt(av)} koin? (Hanya favorit ★ dan ikan di hotbar yang aman)`, () => { const r = G.sellBag(allq); G.hotClean(); if (r.n) { play('sell'); toast(`Terjual ${r.n} ikan: +${fmt(r.tot)}`, 'good'); } else play('error'); st.sel = null; G.save(); U.refresh(); }) }, 'Jual semua'));
    b.appendChild(chips);
    if (!n) { b.appendChild(h('div', { class: 'empty' }, 'Tasmu kosong. Ayo mancing!')); return; }
    const items = s.bag.filter(pass).sort(sorter());
    if (!items.length) b.appendChild(h('div', { class: 'empty' }, 'Tidak ada ikan untuk filter ini.'));
    const grid = h('div', { class: 'grid' }); b.appendChild(grid);
    items.forEach((it) => {
      const f = D.FI[it.id], hs = G.hotOf(it.uid), mu = it.mut && D.MI[it.mut];
      grid.appendChild(h('button', { class: 'cell fc' + (st.sel === it.uid ? ' sel' : ''), style: `--rc:${D.RAR[f.ri].color}`, onclick: () => onItem(it) },
        h('div', { class: 'im' }, U.fishImg(f, it.mut), hs >= 0 && h('i', { class: 'hk' }, String(hs + 2)), it.fav && h('i', { class: 'fv' }, '★'), mu && h('i', { class: 'md', style: 'background:' + mu.col })),
        h('div', { class: 'nm' }, f.name), h('span', { class: 'wt' }, wt(it.kg))));
    });
    // footer: detail + hotbar
    const sel = s.bag.find((x) => x.uid === st.sel), foot = h('div', { class: 'bagfoot' });
    if (sel) {
      const f = D.FI[sel.id], hs = G.hotOf(sel.uid);
      foot.appendChild(h('div', { class: 'bagdet', style: `--rc:${D.RAR[f.ri].color}` },
        h('div', { class: 'ic' }, U.fishImg(f, sel.mut)),
        h('div', { class: 'tx' }, h('h4', null, f.name), h('div', null, U.rarName(f.ri), ' · ', wt(sel.kg), ' · ', G.lenCm(sel.kg) + ' cm'), h('div', null, U.mutTags(sel), ' ', U.coin(G.valueOf(sel)))),
        h('div', { class: 'btns' },
          h('button', { class: 'btn sm cta', onclick: () => { if (G.hotOf(sel.uid) >= 0) G.state.hot[G.hotOf(sel.uid)] = null; U.sellOne(sel); st.sel = null; G.save(); U.refresh(); } }, 'Jual'),
          h('button', { class: 'btn sm' + (sel.fav ? ' on' : ''), onclick: () => { sel.fav = !sel.fav; play('click'); G.save(); U.refresh(); } }, '★'),
          h('button', { class: 'btn sm', onclick: () => { const r = G.aqPut(sel.uid); play(r === 'ok' ? 'unlock' : 'error'); toast(r === 'ok' ? 'Masuk akuarium' : r === 'full' ? 'Akuarium penuh' : 'Tidak bisa', r === 'ok' ? 'good' : 'warn'); G.save(); U.refresh(); } }, 'Pajang'),
          h('button', { class: 'btn sm ok', onclick: () => { let i = hs >= 0 ? hs : S().hot.indexOf(null); if (i < 0) i = 7; G.hotSet(i, sel.uid); G.save(); U.close(); PA.Hud.pick(i + 1); } }, 'Pegang'))));
    } else foot.appendChild(h('div', { class: 'small muted' }, 'Ketuk ikan untuk detail, lalu pasang ke hotbar.'));
    const hm = h('div', { class: 'hotmini' }, h('b', null, 'HOTBAR'));
    for (let i = 0; i < G.HOTN; i++) {
      const it = G.hotItem(i), f = it && D.FI[it.id];
      hm.appendChild(h('button', { class: 'hm' + (Hd.assign === i ? ' tgt' : ''), style: f ? `--rc:${D.RAR[f.ri].color}` : '', 'aria-label': 'Slot ' + (i + 2), onclick: () => {
        if (st.sel && (!it || it.uid !== st.sel)) { G.hotSet(i, st.sel); play('unlock'); } else if (it && st.sel === it.uid) { G.hotSet(i, null); play('back'); } else if (it) st.sel = it.uid; else if (!st.sel) { toast('Pilih ikan dulu', 'warn'); return; }
        G.save(); U.refresh();
      } }, h('i', null, String(i + 2)), f && h('img', { src: PA.fishURL(f, it.mut), alt: '' })));
    }
    foot.appendChild(hm); b.appendChild(foot);
  }
  function onItem(it) {
    const Hd = PA.Hud;
    if (Hd.assign != null) { G.hotSet(Hd.assign, it.uid); play('unlock'); toast('Dipasang ke slot ' + (Hd.assign + 2), 'good'); Hd.assign = null; st.sel = it.uid; G.save(); U.refresh(); return; }
    st.sel = st.sel === it.uid ? null : it.uid; play('click'); U.refresh();
  }

  /* ============================================================
     PENGATURAN
     ============================================================ */
  let cat = 'tampil';
  const CATS = [['tampil', 'Tampilan'], ['suara', 'Suara'], ['main', 'Permainan'], ['akun', 'Akun & data'], ['bantu', 'Bantuan']];
  function tabSet(b) {
    const { s, set, sw, slider, sel } = U.setHelpers();
    b.appendChild(h('div', { class: 'sub' }, CATS.map(([k, n]) => h('button', { class: 'btn sm' + (cat === k ? ' on' : ''), onclick: () => { cat = k; play('tab'); U.refresh(); } }, n))));
    const seg = (key, label, opts, desc, on) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, desc && h('small', null, desc)),
      h('div', { class: 'seg' }, opts.map(([v, n]) => h('button', { class: (set[key] === v ? 'on' : ''), onclick: () => { set[key] = v; G.save(); play('tab'); on && on(); U.refresh(); } }, n))));
    const tg = (key, label, desc, on) => h('div', { class: 'setrow' }, h('div', { class: 'lab' }, label, desc && h('small', null, desc)),
      h('button', { class: 'switch' + (set[key] !== false && set[key] ? ' on' : ''), 'aria-label': label, onclick: () => { set[key] = !(set[key] !== false && set[key]); G.save(); play('click'); on && on(); U.refresh(); } }));
    const apply = () => { document.body.dataset.gfx = set.gfx || 'med'; PA.Hud.applySettings(); document.body.classList.toggle('comfort', !!set.comfort); };
    if (cat === 'tampil') {
      b.appendChild(seg('gfx', 'Grafis', [['auto', 'Otomatis'], ['low', 'Hemat'], ['med', 'Sedang'], ['high', 'HD']], 'Otomatis menurunkan kualitas sendiri bila game terasa berat. Hemat = resolusi dunia lama, paling ringan dan irit baterai. Sedang = tanah & air 2× lebih halus. HD = hingga 3× lebih halus (menyesuaikan layar).', () => { apply(); PA.Perf && PA.Perf.setMode(set.gfx); }));
      b.appendChild(seg('fps', 'Frame rate', [[30, '30'], [60, '60'], [90, '90'], [120, '120']], 'Dibatasi oleh refresh rate layar.'));
      b.appendChild(tg('parts', 'Partikel', 'Kilau joran, umpan, dan percikan.', () => { set.reduceFx = !set.parts; }));
      b.appendChild(tg('wanim', 'Animasi air', 'Kilau & gelombang air bergerak.'));
      b.appendChild(tg('comfort', 'Mode nyaman mata', 'Warna lebih lembut dan sedikit lebih redup.', apply));
      b.appendChild(tg('chatShow', 'Tampilkan chat di layar', 'Dock chat Pulau/Global di kiri bawah.', apply));
      b.appendChild(sel('scale', 'Ukuran pixel', [[0, 'Otomatis'], [2, '2×'], [3, '3×'], [4, '4×'], [5, '5×'], [6, '6×']], 'Perbesar jika layar terlalu kecil.', () => PA.Render.resize()));
      {
        const curFov = Math.max(50, Math.min(110, Math.round(set.fov || 70)));
        const fTag = h('b', { style: 'min-width:34px;text-align:right;font-variant-numeric:tabular-nums' }, curFov >= 110 ? 'Pro' : String(curFov));
        const fInp = h('input', { type: 'range', min: 50, max: 110, step: 5, value: curFov, style: 'flex:1;max-width:140px',
          oninput: (e) => { const v = +e.target.value; fTag.textContent = v >= 110 ? 'Pro' : String(v); set.fov = v; PA.Render.setFov(v); },
          onchange: (e) => { const v = +e.target.value; set.fov = v; PA.Render.setFov(v); G.save(); }
        });
        b.appendChild(h('div', { class: 'setrow' },
          h('div', { class: 'lab' }, 'FOV (Bidang Pandang)', h('small', null, 'Stabil tanpa zoom in/out. 70 = Normal, 110 = Quake Pro.')),
          h('div', { class: 'row', style: 'align-items:center;gap:6px;flex:1;justify-content:flex-end' }, fInp, fTag,
            h('button', { class: 'btn sm', onclick: () => { set.fov = 70; fInp.value = 70; fTag.textContent = '70'; PA.Render.setFov(70); G.save(); toast('FOV: 70 (Normal)', 'good'); } }, 'Reset'))));
      }
      b.appendChild(h('div', { class: 'sect' }, 'Tata letak HUD'));
      b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Atur HUD', h('small', null, 'Geser & ubah ukuran hotbar, tas, joystick, tombol aksi, chat, dan lainnya.')), h('button', { class: 'btn sm cta', onclick: () => PA.Hud.edit(true) }, 'Atur')));
      b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Kembalikan tata letak'), h('button', { class: 'btn sm', onclick: () => { PA.Hud.resetLayout(); U.refresh(); } }, 'Reset')));
    } else if (cat === 'suara') {
      b.appendChild(slider('music', 'Musik', () => PA.Audio.setMusic(set.music)));
      b.appendChild(slider('sfx', 'Efek suara', () => PA.Audio.setSfx(set.sfx)));
      b.appendChild(tg('vibrate', 'Getar', 'Getar saat ikan menggigit (perangkat mobile).'));
    } else if (cat === 'main') {
      b.appendChild(sel('autoSell', 'Jual otomatis', [[-1, 'Tidak'], [0, 'Sampah'], [1, '≤ Common'], [2, '≤ Uncommon'], [3, '≤ Rare']], 'Ikan biasa langsung dijual (ikan baru & bermutasi tetap disimpan).'));
      b.appendChild(tg('skipCard', 'Lewati kartu ikan biasa', 'Kartu hanya muncul untuk Rare ke atas, ikan baru, atau mutasi.'));
      b.appendChild(tg('autoHot', 'Ikan baru ke hotbar', 'Ikan yang disimpan otomatis masuk slot hotbar kosong.'));
    } else if (cat === 'akun') {
      U.settingsData(b);
    } else {
      b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Panduan bermain', h('small', null, 'Kontrol, hotbar, emote, dan tips.')), h('button', { class: 'btn sm cta', onclick: () => { U.close(); U.help(); } }, 'Buka')));
      b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Lihat tutorial lagi'), h('button', { class: 'btn sm', onclick: () => { U.close(); PA.UI.tutorial && PA.UI.tutorial(); } }, 'Tampilkan')));
      b.appendChild(h('div', { class: 'setrow' }, h('div', { class: 'lab' }, 'Pembaruan game', h('small', null, 'Versi ' + (PA.OTA ? PA.OTA.version() : '') + (PA.OTA && PA.OTA.isApp() ? ' · diperbarui otomatis tanpa hapus APK.' : ' · versi web selalu terbaru.'))), h('button', { class: 'btn sm cta', onclick: () => { if (PA.OTA && PA.OTA.isApp()) PA.OTA.check(true, true); else if (PA.OTA && PA.OTA.restart) PA.OTA.restart(); else location.reload(); } }, PA.OTA && PA.OTA.isApp() ? 'Cek & pasang' : 'Muat ulang')));
      b.appendChild(h('p', { class: 'small muted' }, 'RaDelWish MANIA v' + (window.PA_VERSION || '') + ' · Hotbar, pegang ikan & joran HD, editor HUD, emote, chat, dan pembaruan otomatis.'));
    }
  }

  const swap = (id, fn) => { const t = U.TABS.find((x) => x.id === id); if (t) t.fn = fn; };
  swap('tas', tabBag); swap('atur', tabSet);
})();
