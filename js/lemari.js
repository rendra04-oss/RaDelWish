/* RaDelWish MANIA — Lemari: atur avatar (cowok/cewek), baju, aksesori, outfit tersimpan, skin joran & title, plus tampilan profil pemain yang baru.
   Dipasang setelah cosm.js dan cosm2.js. Pratinjau memakai kanvas kecil beranimasi (±20 fps) yang berhenti sendiri saat tab ditutup. */
(function () {
  'use strict';
  const PA = window.PA, D = PA && PA.D, G = PA && PA.G, C = PA && PA.Cosm;
  if (!D || !G || !C || !C.int || !PA.UI) return;
  const U = () => PA.UI, h = (...a) => PA.UI.h(...a), S = () => G.state;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (n) => Math.floor(Math.random() * n);
  const SLOTS = C.int.SLOTS4, OUT_N = 6;
  const own = (id) => (S().cosOwn || []).indexOf(id) >= 0;

  /* ---------- logika ---------- */
  function curCos() { // kosmetik yang sedang dipakai (hanya yang dimiliki)
    const s = S(), o = {};
    SLOTS.forEach((k) => { const id = s.cos && s.cos[k]; o[k] = id && D.COI[id] && D.COI[id].slot === k && own(id) ? id : ''; });
    return o;
  }
  const lookOk = (l) => { const L = D.LOOK; l = l || {}; return { skin: clamp(l.skin | 0, 0, L.skin.length - 1), style: clamp(l.style | 0, 0, L.style.length - 1), hair: clamp(l.hair | 0, 0, L.hair.length - 1), eye: clamp(l.eye | 0, 0, L.eye.length - 1), es: l.es | 0 ? 1 : 0 }; };
  G.cosClear = function () { const s = S(); if (!s.cos) s.cos = {}; SLOTS.forEach((k) => (s.cos[k] = '')); G.save(); G.emit('cos'); };
  G.cosRandom = function () {
    const s = S(); if (!s.cos) s.cos = {};
    const chance = { top: 1, pants: 1, shoes: 1, hat: 0.7, face: 0.4, back: 0.5, aura: 0.45 };
    SLOTS.forEach((k) => { const pool = D.COSM.filter((c) => c.slot === k && own(c.id)); s.cos[k] = pool.length && Math.random() < chance[k] ? pool[rnd(pool.length)].id : ''; });
    G.save(); G.emit('cos');
  };
  G.lookSet = function (patch) { const s = S(); s.look = lookOk(Object.assign({}, s.look || PA.baseLook(s.char), patch)); G.save(); G.emit('cos'); };
  G.lookRandom = function () { const L = D.LOOK; S().look = { skin: rnd(L.skin.length), style: rnd(L.style.length), hair: rnd(L.hair.length), eye: rnd(L.eye.length), es: rnd(2) }; G.save(); G.emit('cos'); };
  const outList = () => { const s = S(); if (!Array.isArray(s.outfits)) s.outfits = []; while (s.outfits.length < OUT_N) s.outfits.push(null); return s.outfits; };
  G.outfitSave = function (i) {
    i |= 0; if (i < 0 || i >= OUT_N) return false;
    const s = S(), L = outList();
    L[i] = { n: (L[i] && L[i].n) || 'Outfit ' + (i + 1), cos: curCos(), look: lookOk(s.look || PA.baseLook(s.char)), char: PA.charId(s.char) }; // tampilan disimpan utuh, termasuk bawaan gender
    G.save(); return true;
  };
  G.outfitWear = function (i) { // 'ok' | 'miss' (sebagian item tak dimiliki) | 'none'
    const s = S(), o = outList()[i | 0]; if (!o) return 'none';
    if (!s.cos) s.cos = {};
    let miss = 0;
    SLOTS.forEach((k) => { const id = (o.cos && o.cos[k]) || ''; if (id && D.COI[id] && D.COI[id].slot === k && own(id)) s.cos[k] = id; else { s.cos[k] = ''; if (id) miss++; } });
    if (o.char && D.CI[o.char]) s.char = PA.charId(o.char);
    if (o.look && typeof o.look === 'object') s.look = lookOk(o.look);
    G.save(); G.emit('cos'); return miss ? 'miss' : 'ok';
  };
  G.outfitDel = function (i) { const L = outList(); i |= 0; if (i < 0 || i >= OUT_N) return false; L[i] = null; G.save(); return true; };

  /* ---------- pratinjau avatar beranimasi ---------- */
  const DIRS = [0, 3, 1, 2], DN = ['down', 'up', 'left', 'right'], VW = 54, VH = 56, KB = 3; // area logis 54x56 piksel, kanvas digambar 3x
  function specOf(src) {
    const cos = src.cos || {}, id = PA.charId(src.char), cs = { top: cos.top || '', pants: cos.pants || '', shoes: cos.shoes || '' };
    if (src.look) cs.look = src.look;
    return { id, cs, eff: { hat: cos.hat || '', face: cos.face || '', back: cos.back || '', aura: cos.aura || '', top: cos.top || '', pants: cos.pants || '', shoes: cos.shoes || '' } };
  }
  function drawAvatar(g, src, dir, t, ox, oy) {
    const sp = specOf(src), sh = PA.charSheet(sp.id, sp.cs);
    C.draw(g, sp.eff, ox, oy, sh, dir, t, 0);
    g.drawImage(sh[DN[dir]][0], ox, oy);
    C.draw(g, sp.eff, ox, oy, sh, dir, t, 1);
  }
  function drawStatic(g, src, ox, oy) { // satu bingkai menghadap depan (hemat memori), untuk kartu outfit
    const sp = specOf(src), fr = PA.charFrame(sp.id, sp.cs, 'down'), sh = { w: fr.width, h: fr.height, feetY: 31, down: [fr] };
    C.draw(g, sp.eff, ox, oy, sh, 0, 0.6, 0); g.drawImage(fr, ox, oy); C.draw(g, sp.eff, ox, oy, sh, 0, 0.6, 1);
  }
  const wideBack = (src) => !!(src && src.cos && src.cos.back && C.int.WINGS && C.int.WINGS[src.cos.back]); // sayap lebar: zoom keluar supaya tidak terpotong
  function mountView(cv, getSrc, getDir, noZoom) {
    const g = cv.getContext('2d');
    const t0 = performance.now(); let last = 0, bad = false;
    const draw = (now) => {
      const t = (now - t0) / 1000, src = getSrc(), k = !noZoom && wideBack(src) ? 2 : KB, lw = cv.width / k, lh = cv.height / k;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
      const ox = Math.round((lw - 28) / 2), oy = Math.round(lh - 42);
      g.fillStyle = 'rgba(20,40,90,.2)'; g.beginPath(); g.ellipse(lw / 2, oy + 32, 10, 3, 0, 0, 6.2832); g.fill();
      try { drawAvatar(g, src, getDir(), t, ox, oy + (Math.sin(t * 3) > 0.7 ? -1 : 0)); } catch (e) { if (!bad) { bad = true; console.error('pratinjau avatar', e); } }
    };
    const loop = (now) => {
      if (!cv.isConnected) return; // diganti render baru: berhenti
      if (!cv.getClientRects().length) { setTimeout(() => requestAnimationFrame(loop), 500); return; } // jendela disembunyikan: jangan menggambar
      requestAnimationFrame(loop);
      if (document.hidden || now - last < 48) return;
      last = now; draw(now);
    };
    draw(performance.now()); requestAnimationFrame(loop);
    return { redraw: () => draw(performance.now()) };
  }

  /* ---------- tab Lemari ---------- */
  const SUBS = [['avatar', 'Avatar'], ['pakaian', 'Pakaian'], ['aksesori', 'Aksesori'], ['outfit', 'Outfit'], ['title', 'Title'], ['notif', 'Notif']];
  const GROUPS = { pakaian: [['top', 'Atasan'], ['pants', 'Bawahan'], ['shoes', 'Sepatu']], aksesori: [['hat', 'Topi'], ['face', 'Wajah'], ['back', 'Punggung'], ['aura', 'Aura']] };
  let sub = 'avatar', slotP = 'top', slotA = 'hat', sel = '', tryOn = {}, viewDir = 0, delArm = -1;
  const previewSrc = () => { const s = S(), cos = curCos(); Object.keys(tryOn).forEach((k) => { cos[k] = tryOn[k]; }); return { char: s.char, look: s.look, cos }; };

  function previewCard() {
    const s = S(), cb = G.cosBonus(), nz = Object.entries(cb).filter(([, v]) => v);
    const cv = h('canvas', { class: 'lmcv', width: VW * KB, height: VH * KB });
    const view = mountView(cv, previewSrc, () => viewDir);
    const turn = (k) => { viewDir = DIRS[(DIRS.indexOf(viewDir) + k + 4) % 4]; view.redraw(); PA.Audio.play('click'); };
    cv.onclick = () => turn(1);
    const tiEl = h('div', { class: 'lmtitle' }, C.titleEl(D.STI[s.title] ? s.title : 'pemula', true));
    return h('div', { class: 'lmv' },
      h('div', { class: 'lmstage' }, tiEl, cv,
        h('button', { class: 'lmturn l', 'aria-label': 'Putar ke kiri', onclick: () => turn(-1) }, '‹'),
        h('button', { class: 'lmturn r', 'aria-label': 'Putar ke kanan', onclick: () => turn(1) }, '›')),
      h('div', { class: 'lminfo' },
        h('div', { class: 'lmnm' }, h('b', null, s.name || 'Pemancing'), ' ', h('span', { class: 'tag' }, 'Lv ' + s.lvl)),
        h('p', { class: 'lmbonus' }, nz.length ? C.bonusText(Object.fromEntries(nz)) : 'Belum ada bonus gaya')),
      h('div', { class: 'lmbtns' },
        h('button', { class: 'btn sm', onclick: () => { tryOn = {}; G.cosRandom(); PA.Audio.play('unlock'); U().refresh(); } }, 'Acak'),
        h('button', { class: 'btn sm', onclick: () => { tryOn = {}; G.cosClear(); PA.Audio.play('click'); U().refresh(); } }, 'Lepas semua')));
  }

  function miniHead(i) { // potret kecil gaya rambut ke-i pada avatar saat ini
    const s = S(), lk = Object.assign({}, s.look || PA.baseLook(s.char), { style: i }), src = PA.charFrame(PA.charId(s.char), { look: lk }, 'down');
    const cv = document.createElement('canvas'); cv.width = 24; cv.height = 22; cv.className = 'lmhd';
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 2, 0, 24, 22, 0, 0, 24, 22);
    return cv;
  }
  function paneAvatar() {
    const s = S(), L = D.LOOK, lk = s.look || PA.baseLook(s.char), wrap = h('div', null);
    wrap.appendChild(h('p', { class: 'small dim lmhint' }, 'Pilih cowok atau cewek, lalu atur kulit, rambut, dan mata. Pakaian dipilih di tab Pakaian supaya bisa dipadukan bebas.'));
    const gr = h('div', { class: 'lmgender' });
    ['cowok', 'cewek'].forEach((id) => {
      const on = PA.charId(s.char) === id, c = D.CI[id];
      gr.appendChild(h('button', { class: 'lmgc' + (on ? ' on' : ''), onclick: () => { if (!on) { G.charUse(id); PA.Audio.play('unlock'); } U().refresh(); } },
        h('img', { src: PA.portraitURL(id, s.look ? { look: s.look } : null), alt: c.n }), h('b', null, c.n), h('em', null, on ? 'Dipakai' : 'Pilih')));
    });
    wrap.appendChild(gr);
    wrap.appendChild(h('div', { class: 'lmrowh' }, h('div', { class: 'sect', style: 'margin:.2rem 0' }, 'Penampilan'),
      h('button', { class: 'btn sm', onclick: () => { G.lookRandom(); PA.Audio.play('unlock'); U().refresh(); } }, 'Acak penampilan')));
    const sw = (title, key, arr) => {
      wrap.appendChild(h('div', { class: 'sect', style: 'margin:.5rem 0 .25rem' }, title));
      const w = h('div', { class: 'lookrow' }); wrap.appendChild(w);
      arr.forEach((v, i) => w.appendChild(h('button', { class: 'lk' + ((lk[key] | 0) === i ? ' on' : ''), style: 'background:' + v, 'aria-label': title + ' ' + (i + 1), onclick: () => { G.lookSet({ [key]: i }); PA.Audio.play('click'); U().refresh(); } })));
    };
    sw('Warna kulit', 'skin', L.skin);
    wrap.appendChild(h('div', { class: 'sect', style: 'margin:.5rem 0 .25rem' }, 'Gaya rambut'));
    const hs = h('div', { class: 'lmhsg' }); wrap.appendChild(hs);
    L.style.forEach((st, i) => hs.appendChild(h('button', { class: 'lmhs' + ((lk.style | 0) === i ? ' on' : ''), onclick: () => { G.lookSet({ style: i }); PA.Audio.play('click'); U().refresh(); } }, miniHead(i), h('span', null, L.styleN[i]))));
    sw('Warna rambut', 'hair', L.hair); sw('Warna mata', 'eye', L.eye);
    wrap.appendChild(h('div', { class: 'sect', style: 'margin:.5rem 0 .25rem' }, 'Gaya mata'));
    const er = h('div', { class: 'lookrow' }); wrap.appendChild(er);
    L.eyeN.forEach((n, i) => er.appendChild(h('button', { class: 'lk tx' + ((lk.es | 0) === i ? ' on' : ''), onclick: () => { G.lookSet({ es: i }); PA.Audio.play('click'); U().refresh(); } }, n)));
    return wrap;
  }

  function detailBar(slot) {
    const s = S(), u = U(), eq = curCos()[slot];
    const c = (sel && D.COI[sel] && D.COI[sel].slot === slot ? D.COI[sel] : null) || (eq ? D.COI[eq] : null);
    if (!c) return h('p', { class: 'small dim lmhint' }, 'Ketuk item untuk memakai (yang sudah kamu miliki) atau mencobanya dulu (yang belum dibeli).');
    const has = own(c.id), on = eq === c.id, trying = tryOn[slot] === c.id;
    let btn;
    if (has) btn = on ? h('button', { class: 'btn sm', onclick: () => { G.cosUse(c.id); PA.Audio.play('click'); u.refresh(); } }, 'Lepas')
      : h('button', { class: 'btn sm ok', onclick: () => { delete tryOn[slot]; G.cosUse(c.id); PA.Audio.play('unlock'); u.refresh(); } }, 'Pakai');
    else btn = h('button', { class: 'btn sm cta', onclick: () => { PA.Audio.play('click'); PA.Gacha.show('gaya'); } }, 'Buka Gacha');
    return h('div', { class: 'item lmd' },
      h('div', { class: 'ic' }, h('img', { src: C.iconURL(c.id), alt: c.n })),
      h('div', { class: 'grow' }, h('h4', null, c.n, trying ? h('span', { class: 'tag', style: 'margin-left:.3rem' }, 'dicoba') : null), h('p', null, c.d), h('p', { class: 'gold' }, C.bonusText(c.b))),
      h('div', { class: 'act' }, btn, trying ? h('button', { class: 'btn sm', onclick: () => { delete tryOn[slot]; sel = ''; u.refresh(); } }, 'Batal coba') : null));
  }
  function pick(c) {
    const s = S();
    sel = c.id;
    if (own(c.id)) { delete tryOn[c.slot]; if (s.cos[c.slot] !== c.id) { G.cosUse(c.id); PA.Audio.play('unlock'); } else PA.Audio.play('click'); }
    else { tryOn[c.slot] = c.id; PA.Audio.play('click'); }
    U().refresh();
  }
  function slotGrid(slot) {
    const s = S(), u = U(), grid = h('div', { class: 'lmg' });
    const rank = (c) => (own(c.id) ? 0 : 1);
    const items = D.COSM.filter((c) => c.slot === slot).sort((a, b) => rank(a) - rank(b) || a.price - b.price || a.lvl - b.lvl);
    const eq = curCos()[slot];
    grid.appendChild(h('button', { class: 'lmc none' + (!eq && !tryOn[slot] ? ' on' : ''), title: 'Kosong', onclick: () => { delete tryOn[slot]; sel = ''; if (eq) G.cosUse(eq); PA.Audio.play('click'); u.refresh(); } }, h('span', { class: 'x' }, '✕'), h('span', { class: 'nm' }, 'Kosong'), h('em', { class: 'st' }, eq || tryOn[slot] ? 'Lepas' : 'Terpilih')));
    items.forEach((c) => {
      const has = own(c.id), on = has && eq === c.id, tr = tryOn[slot] === c.id;
      grid.appendChild(h('button', { class: 'lmc' + (on ? ' on' : '') + (tr ? ' try' : '') + (sel === c.id ? ' sel' : '') + (has ? '' : ' un'), title: c.n, onclick: () => pick(c) },
        h('img', { src: C.iconURL(c.id), alt: c.n }), h('span', { class: 'nm' }, c.n),
        has ? h('em', { class: 'st' + (on ? ' on' : '') }, on ? 'Dipakai' : 'Milikmu') : h('em', { class: 'st pr' }, 'Gacha')));
    });
    return grid;
  }
  function paneItems(grp) {
    const u = U(), cur = grp === 'pakaian' ? slotP : slotA, wrap = h('div', null);
    wrap.appendChild(h('div', { class: 'lmchips' }, GROUPS[grp].map(([k, n]) => {
      const all = D.COSM.filter((c) => c.slot === k), mine = all.filter((c) => own(c.id)).length;
      return h('button', { class: 'btn sm' + (cur === k ? ' on' : ''), onclick: () => { if (grp === 'pakaian') slotP = k; else slotA = k; sel = ''; PA.Audio.play('tab'); u.refresh(); } }, n + ' ' + mine + '/' + all.length);
    })));
    wrap.appendChild(detailBar(cur)); wrap.appendChild(slotGrid(cur));
    return wrap;
  }

  function paneOutfit() {
    const s = S(), u = U(), L = outList(), wrap = h('div', null);
    wrap.appendChild(h('p', { class: 'small dim lmhint' }, 'Simpan gaya favoritmu (avatar beserta semua pakaian & aksesori) di salah satu dari ' + OUT_N + ' slot, lalu pakai lagi kapan saja dengan sekali ketuk.'));
    const grid = h('div', { class: 'lmo' }); wrap.appendChild(grid);
    for (let i = 0; i < OUT_N; i++) {
      const o = L[i], cv = h('canvas', { class: 'lmocv', width: VW, height: VH });
      let n = 0;
      if (o) {
        const cos = {}; SLOTS.forEach((k) => { const id = o.cos && o.cos[k]; if (id && D.COI[id] && own(id)) { cos[k] = id; n++; } });
        const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
        try { drawStatic(g, { char: o.char || s.char, look: o.look, cos }, 13, 14); } catch (e) { console.error('outfit', e); }
      }
      grid.appendChild(h('div', { class: 'lmoc' + (o ? ' has' : '') },
        h('div', { class: 'lmoh' }, h('b', null, o ? o.n : 'Slot ' + (i + 1)), h('small', null, o ? n + ' item' : 'Kosong')), cv,
        h('div', { class: 'lmob' },
          o ? h('button', { class: 'btn sm ok', onclick: () => { tryOn = {}; const r = G.outfitWear(i); PA.Audio.play(r === 'none' ? 'error' : 'unlock'); if (r === 'miss') u.toast('Sebagian item tidak dimiliki lagi', 'warn'); u.refresh(); } }, 'Pakai') : null,
          h('button', { class: 'btn sm' + (o ? '' : ' cta'), onclick: () => { G.outfitSave(i); PA.Audio.play('unlock'); u.toast('Gaya disimpan di slot ' + (i + 1), 'good'); u.refresh(); } }, o ? 'Simpan ulang' : 'Simpan gaya ini'),
          o ? h('button', { class: 'btn sm bad', onclick: () => { if (delArm === i) { G.outfitDel(i); delArm = -1; PA.Audio.play('back'); } else { delArm = i; PA.Audio.play('click'); } u.refresh(); } }, delArm === i ? 'Yakin hapus?' : 'Hapus') : null)));
    }
    return wrap;
  }

  const NOTIF_IDX = { auto: 0, naga: 1, lampion: 2, kapten: 3, sapphire: 4, inferno: 5, neon: 6, prism: 7, royal: 8 };
  function paneNotif() {
    const s = S(), u = U(), wrap = h('div', { class: 'list' });
    if (!s.set) s.set = {};
    const own = s.notifOwn || [];
    const curIdx = s.set.notifStyle | 0;
    wrap.appendChild(h('p', { class: 'small dim lmhint' }, 'Pilih bingkai animasi Notif Global milikmu. Buka lebih banyak di Toko → Gacha → Peti Notif.'));
    const equip = (id) => {
      s.set.notifStyle = NOTIF_IDX[id] || 0;
      s.notifEquip = id;
      G.save();
      PA.Audio.play('unlock');
      u.refresh();
    };
    const test = (id) => {
      const sample = D.FISH.find((x) => x.ri >= 10) || D.FISH[D.FISH.length - 1];
      if (PA.UI && PA.UI.showFishBanner) PA.UI.showFishBanner(s.name || 'Pemancing', sample, 16.9, id === 'auto' ? 'royal' : id);
      PA.Audio.play('unlock');
    };
    // Otomatis (selalu terbuka)
    wrap.appendChild(h('div', { class: 'item ncard' + (curIdx === 0 ? ' eq' : '') },
      h('div', { class: 'grow' },
        h('h4', null, '✨ Otomatis (Sesuai Langka)'),
        h('p', { class: 'small dim' }, 'Model berubah otomatis mengikuti rarity ikan.')),
      h('div', { class: 'act' },
        h('button', { class: 'btn sm', onclick: () => test('auto') }, 'Tes'),
        curIdx === 0 ? h('button', { class: 'btn sm', disabled: true }, 'Dipakai')
          : h('button', { class: 'btn sm ok', onclick: () => equip('auto') }, 'Pakai'))));
    (PA.NOTIF_ITEMS || []).forEach((it) => {
      const ok = own.includes(it.id), on = curIdx === NOTIF_IDX[it.id];
      wrap.appendChild(h('div', { class: 'item ncard' + (on ? ' eq' : ok ? '' : ' lock') },
        h('div', { class: 'nprev fbm-' + it.id }, h('span', null, it.orn), h('b', null, it.n)),
        h('div', { class: 'grow' },
          h('h4', null, it.orn + ' ' + it.n),
          h('p', { class: 'small dim' }, ok ? 'Terbuka · Siap dipakai' : 'Terkunci · Peti Notif (Gacha)')),
        h('div', { class: 'act' },
          h('button', { class: 'btn sm', onclick: () => test(it.id) }, 'Tes'),
          on ? h('button', { class: 'btn sm', disabled: true }, 'Dipakai')
            : h('button', { class: 'btn sm ' + (ok ? 'ok' : ''), disabled: !ok, onclick: () => equip(it.id) }, ok ? 'Pakai' : 'Terkunci'))));
    });
    return wrap;
  }
  function paneTitle() {
    const s = S(), u = U(), wrap = h('div', null);
    wrap.appendChild(h('p', { class: 'small dim lmhint' }, 'Title tampil di atas namamu dan terlihat semua pemain. Buka dengan mencapai syaratnya.'));
    const list = h('div', { class: 'list' }); wrap.appendChild(list);
    D.STITLES.forEach((t) => {
      const ok = t.test(s), on = s.title === t.id;
      list.appendChild(h('div', { class: 'item' + (on ? ' eq' : '') + (ok ? '' : ' lock') },
        h('div', { class: 'grow' }, h('h4', null, C.titleEl(t.id, true)), h('p', null, h('b', { class: 'gold' }, '[' + (t.tier || '?') + '] '), ok ? 'Terbuka · ' + t.need : 'Tugas: ' + t.need), ok || t.g <= 1 ? null : h('div', { class: 'tbar' }, h('i', { style: 'width:' + Math.min(100, (t.p(s) / t.g) * 100).toFixed(1) + '%' }), h('span', null, PA.fmt(Math.floor(Math.min(t.p(s), t.g))) + ' / ' + PA.fmt(t.g)))),
        h('div', { class: 'act' }, on ? h('button', { class: 'btn sm', disabled: true }, 'Dipakai') : h('button', { class: 'btn sm ' + (ok ? 'ok' : ''), disabled: !ok, onclick: () => { G.titleUse(t.id); PA.Audio.play('unlock'); u.refresh(); } }, ok ? 'Pakai' : 'Terkunci'))));
    });
    return wrap;
  }

  function tabLemari(b) {
    const s = S(), u = U();
    if (!Array.isArray(s.cosOwn)) s.cosOwn = [];
    if (!s.cos) s.cos = {};
    setTimeout(() => { if (!document.querySelector('.lm')) { tryOn = {}; sel = ''; delArm = -1; } }, 500); // keluar dari tab = sesi coba berakhir
    const wrap = h('div', { class: 'lm' }), main = h('div', { class: 'lmm' });
    wrap.appendChild(previewCard());
    main.appendChild(h('div', { class: 'sub' }, SUBS.map(([id, n]) => h('button', { class: 'btn sm' + (sub === id ? ' on' : ''), onclick: () => { if (sub !== id) { sub = id; sel = ''; tryOn = {}; delArm = -1; PA.Audio.play('tab'); u.refresh(); } } }, n))));
    main.appendChild(sub === 'avatar' ? paneAvatar() : sub === 'pakaian' || sub === 'aksesori' ? paneItems(sub) : sub === 'outfit' ? paneOutfit() : sub === 'notif' ? paneNotif() : paneTitle());
    wrap.appendChild(main); b.appendChild(wrap);
  }
  const prevClose = U().onClose;
  U().onClose = () => { try { prevClose && prevClose(); } catch (e) { /* abaikan */ } tryOn = {}; sel = ''; delArm = -1; }; // menutup jendela = sesi coba berakhir
  C.lemari = { open: (k) => { if (k && SUBS.some(([id]) => id === k)) sub = k; U().open('gaya'); } };
  if (!U().TABS.find((t) => t.id === 'gaya')) U().registerTab({ id: 'gaya', n: 'Lemari', i: 'sakura', fn: tabLemari }, 'karakter');

  /* ---------- profil pemain ---------- */
  let ov = null;
  const playTime = (m) => (m >= 60 ? Math.floor(m / 60) + ' jam' + (m % 60 ? ' ' + (m % 60) + ' mnt' : '') : m + ' mnt');
  const close = () => { if (ov) { ov.remove(); ov = null; } };
  const SLOTL = { hat: 'Topi', face: 'Wajah', back: 'Punggung', aura: 'Aura', top: 'Atasan', pants: 'Bawahan', shoes: 'Sepatu' };
  C.openProfile = function (uid) {
    const N = PA.Net, s = S(), u = U(), me = !uid || uid === 'me' || (N && uid === N.uid);
    let p;
    if (me) p = { n: s.name, lv: s.lvl, ch: s.char, ti: s.title, pf: C.pf(), loc: s.loc, rod: s.rod, pt: s.pet };
    else { p = N && N.players && N.players.find((x) => x.uid === uid); if (!p) { u.toast('Pemain sudah tidak online', 'warn'); return; } }
    close();
    const pf = String(p.pf || '').split('|').map((x) => +x || 0), cs = me ? null : C.parse(p.cs);
    const src = me ? { char: s.char, look: s.look, cos: curCos() } : { char: p.ch, look: cs && cs.look, cos: cs || {} };
    let dir = 0;
    const cv = h('canvas', { class: 'pcv', width: 90 * KB, height: VH * KB }), view = mountView(cv, () => src, () => dir, true); // kanvas lebar: sayap besar muat tanpa zoom keluar
    const turn = (k) => { dir = DIRS[(DIRS.indexOf(dir) + k + 4) % 4]; view.redraw(); };
    cv.onclick = () => turn(1);
    const L = D.LI && D.LI[p.loc], R = D.ROI && D.ROI[p.rod], P = D.PI && D.PI[p.pt], rar = pf[0] > 0 ? D.RAR[clamp(pf[2] || 0, 0, D.RAR.length - 1)] : null;
    const tile = (k, v, col) => h('div', { class: 'pfc' }, h('b', col ? { style: 'color:' + col } : null, v), h('small', null, k));
    const chip = (k, v) => (v ? h('span', { class: 'pchip' }, h('small', null, k), v) : null);
    const pid = me ? (PA.Ctl && PA.Ctl.pid) : p.pi;
    const gear = h('div', { class: 'pgear' });
    SLOTS.forEach((k) => { const id = src.cos && src.cos[k], c = id && D.COI[id]; gear.appendChild(h('div', { class: 'pslot' + (c ? ' on' : ''), title: c ? c.n : SLOTL[k] }, c ? h('img', { src: C.iconURL(id), alt: c.n }) : h('span', { class: 'pe' }, '·'), h('small', null, c ? c.n : SLOTL[k]))); });
    ov = h('div', { id: 'prof', onclick: (e) => { if (e.target === ov) close(); } },
      h('div', { class: 'pcard pc2' },
        h('div', { class: 'pbn' }, cv,
          h('button', { class: 'lmturn l', 'aria-label': 'Putar ke kiri', onclick: () => turn(-1) }, '‹'), h('button', { class: 'lmturn r', 'aria-label': 'Putar ke kanan', onclick: () => turn(1) }, '›'),
          h('button', { class: 'pclose', 'aria-label': 'Tutup', onclick: close }, '✕')),
        h('div', { class: 'pmain' },
          h('h3', null, p.n || 'Pemain', ' ', h('span', { class: 'tag' }, 'Lv ' + p.lv)),
          C.titleEl(p.ti && D.STI[p.ti] ? p.ti : 'pemula', true),
          pid ? h('div', { class: 'pidr' }, h('small', null, 'ID'), h('b', null, pid), h('button', { class: 'btn sm', onclick: () => { try { navigator.clipboard.writeText(String(pid)).then(() => u.toast('ID disalin', 'good'), () => u.toast('ID: ' + pid)); } catch (e) { u.toast('ID: ' + pid); } } }, 'Salin')) : null),
        h('div', { class: 'pgrid' }, tile('Tangkapan', (pf[0] || 0).toLocaleString('id-ID')), tile('Spesies', pf[1] || 0), tile('Ikan terbaik', rar ? rar.name : '-', rar && rar.color), tile('Waktu main', playTime(pf[3] || 0))),
        h('div', { class: 'pchips' }, chip('Lokasi', L && L.name), chip('Joran', R && R.name), chip('Pet', P && P.n)),
        h('div', { class: 'sect', style: 'margin:.2rem 0 .3rem' }, 'Gaya'), gear,
        h('div', { class: 'pbtn' },
          !me && PA.MP && PA.MP.goTo ? h('button', { class: 'btn sm ok', onclick: () => { const r = PA.MP.goTo(p.uid); close(); if (r === 'ok') { u.close(); u.toast('Menuju ' + p.n, 'good'); } else u.toast(r === 'aq' ? 'Keluar dari akuarium dulu' : r === 'busy' ? 'Selesaikan memancing dulu' : 'Tidak bisa menemui sekarang', 'warn'); } }, 'Temui') : null,
          !me ? h('button', { class: 'btn sm cta', onclick: () => { close(); C.visitAq(p.uid, p.n); } }, 'Akuarium') : null,
          me ? h('button', { class: 'btn sm cta', onclick: () => { close(); u.open('gaya'); } }, 'Buka Lemari') : null,
          h('button', { class: 'btn sm', onclick: close }, 'Tutup'))));
    document.body.appendChild(ov);
  };
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ov) close(); });
})();
