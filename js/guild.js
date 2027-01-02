/* RaDelWish MANIA — Guild Petualang (Daftar Role RPG Dungeon) */
(function () {
  'use strict';
  const PA = (window.PA = window.PA || {});
  const G = PA.G;
  const Guild = (PA.Guild = {});
  let overlay = null, raf = 0;

  const S = () => (G && G.state) || {};
  const roleId = () => {
    const r = S().role || 'knight';
    return PA.GUILD_ROLES && PA.GUILD_ROLES[r] ? r : 'knight';
  };
  Guild.roleId = roleId;
  Guild.role = () => (PA.GUILD_ROLES && PA.GUILD_ROLES[roleId()]) || null;

  function ensureCss() {
    if (document.getElementById('guild-css')) return;
    const st = document.createElement('style');
    st.id = 'guild-css';
    st.textContent = `
#guild-ov { position:fixed; inset:0; z-index:85; background:rgba(8,14,28,.72); display:flex; align-items:center; justify-content:center; padding:12px; backdrop-filter:blur(3px); }
#guild-ov .gcard { width:min(720px,100%); max-height:92vh; display:flex; flex-direction:column; background:linear-gradient(#fffdf5,#e8f1ff); border:3px solid #2b3f66; border-radius:18px; box-shadow:0 12px 32px rgba(0,0,0,.45); overflow:hidden; color:#1f2e4d; font-family:inherit; }
#guild-ov .ghead { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 14px; background:linear-gradient(#2d4878,#1f3358); color:#fff; }
#guild-ov .ghead h3 { margin:0; font-size:1rem; letter-spacing:.02em; }
#guild-ov .ghead small { opacity:.85; font-size:.72rem; display:block; }
#guild-ov .gx { border:2px solid rgba(255,255,255,.5); background:#c93d4b; color:#fff; border-radius:10px; width:30px; height:30px; font-weight:900; cursor:pointer; }
#guild-ov .ggrid { padding:10px 12px 14px; display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:8px; overflow-y:auto; }
#guild-ov .grc { display:flex; flex-direction:column; align-items:center; gap:4px; padding:8px; border-radius:14px; background:#fff; border:2px solid #c2d2ee; text-align:center; box-shadow:0 2px 0 rgba(30,50,90,.12); }
#guild-ov .grc.on { border-color:#29a354; background:linear-gradient(#f2fff6,#e1f9ea); box-shadow:0 0 0 2px rgba(41,163,84,.25); }
#guild-ov .grc canvas { width:64px; height:64px; background:radial-gradient(ellipse at 50% 78%,#dbe9ff,#f6f9ff 65%); border-radius:12px; border:1px solid #d4e0f4; }
#guild-ov .grc b { font-size:.86rem; line-height:1.1; }
#guild-ov .grc .gtag { font-size:.64rem; font-weight:900; padding:2px 7px; border-radius:999px; color:#18243d; background:#e5eeff; }
#guild-ov .grc .gstats { font-size:.64rem; font-weight:800; color:#334a78; line-height:1.25; }
#guild-ov .grc p { margin:0; font-size:.63rem; color:#4f6288; line-height:1.25; min-height:2.5em; }
#guild-ov .grc button { margin-top:auto; width:100%; border:none; border-radius:10px; padding:6px 8px; font-weight:900; font-size:.72rem; cursor:pointer; background:#2f6ce5; color:#fff; box-shadow:0 2px 0 #1f49a0; }
#guild-ov .grc.on button { background:#29a354; box-shadow:0 2px 0 #1c723a; }
`;
    document.head.appendChild(st);
  }

  function close() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (overlay) { overlay.remove(); overlay = null; }
  }
  Guild.close = close;

  Guild.open = function () {
    const ROLES = PA.GUILD_ROLES;
    if (!ROLES) { if (PA.UI && PA.UI.toast) PA.UI.toast('Data Guild belum dimuat', 'bad'); return; }
    ensureCss();
    close();
    const cur = roleId();
    overlay = document.createElement('div');
    overlay.id = 'guild-ov';
    overlay.onclick = (e) => { if (e.target === overlay) close(); };

    const card = document.createElement('div');
    card.className = 'gcard';
    const head = document.createElement('div');
    head.className = 'ghead';
    const ttl = document.createElement('div');
    ttl.innerHTML = '<h3>Guild Petualang</h3><small>Pilih role hero untuk bertarung di Dungeon</small>';
    const xbtn = document.createElement('button');
    xbtn.className = 'gx'; xbtn.textContent = '✕'; xbtn.onclick = close;
    head.append(ttl, xbtn);

    const grid = document.createElement('div');
    grid.className = 'ggrid';
    const previews = [];

    const fmtPct = (v) => {
      const p = Math.round((v - 1) * 100);
      return p === 0 ? 'Normal' : (p > 0 ? '+' : '') + p + '%';
    };

    Object.keys(ROLES).forEach((id) => {
      const r = ROLES[id];
      const box = document.createElement('div');
      box.className = 'grc' + (id === cur ? ' on' : '');
      const cv = document.createElement('canvas');
      cv.width = 64; cv.height = 64;
      const im = new Image(); im.src = r.idle.u;
      previews.push({ cv, im, n: r.idle.n });

      const nm = document.createElement('b'); nm.textContent = r.name;
      const tg = document.createElement('span'); tg.className = 'gtag'; tg.style.background = r.col + '55'; tg.textContent = r.tag + (r.ranged ? ' · Jauh' : ' · Dekat');
      const st = document.createElement('div'); st.className = 'gstats';
      st.textContent = 'HP ' + fmtPct(r.hp) + ' · ATK ' + fmtPct(r.atk) + ' · SPD ' + fmtPct(r.spd);
      const ds = document.createElement('p'); ds.textContent = r.desc;
      const btn = document.createElement('button');
      btn.textContent = id === cur ? 'Role Aktif ✓' : 'Daftar Role';
      btn.onclick = () => {
        S().role = id;
        if (G.save) G.save();
        try { if (PA.DgSfx) PA.DgSfx.play('equip', 0.55); else PA.Audio.play('unlock'); } catch (e) {}
        if (PA.UI && PA.UI.toast) PA.UI.toast('Role aktif: ' + r.name + ' (' + r.tag + ')!', 'good');
        Guild.open();
      };
      box.append(cv, nm, tg, st, ds, btn);
      grid.appendChild(box);
    });

    card.append(head, grid);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    const t0 = performance.now();
    const tick = (now) => {
      if (!overlay) return;
      const t = (now - t0) / 1000;
      previews.forEach(({ cv, im, n }) => {
        if (!im.complete || !im.naturalWidth) return;
        const g = cv.getContext('2d');
        g.clearRect(0, 0, 64, 64);
        const fr = Math.floor(t * 4) % n;
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(im, fr * 40, 0, 40, 40, 4, 4, 56, 56);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
})();
