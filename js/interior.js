'use strict';
/* ============================================================
   RADELWISH MANIA — INTERIOR BANGUNAN (2.5D Voxel-Shaded Ringan)
   Ruangan walkable untuk Toko, Salon & Lemari Gaya, dan Kuil Skill.
   Terinspirasi palet hangat voxel room: dinding bervolume, cahaya jendela,
   karpet pandu ke konter, serta lingkaran interaksi otomatis masuk/keluar.
   ============================================================ */
PA.Interior = (function () {
  const RW = 224, RH = 152, WALLH = 44;
  let cur = 'toko';

  const ROOMS = {
    toko: {
      id: 'toko', name: 'Toko Pancing', doorAct: 'toko',
      fl: ['#9b6d3f', '#8a5f34', '#6d4824'], wl: ['#f0dfc2', '#dbc39b'], trim: '#5c3c22',
      rug: ['#b83b3b', '#e2b857'], accent: '#ffd36b', glow: '#ffcf66',
      counter: { x: 64, y: 58, w: 96, h: 18, top: '#b87d44', front: '#7c4f26', edge: '#d9a466' },
      npc: { name: 'Bu Warung', role: 'toko', greet: 'Pilih joran & umpan!', x: 112, y: 54, col: '#e85d75', acc: '#fff3d6', hair: '#3b2416', skin: '#f5c7a3' },
      station: { id: 'int_toko', label: 'Toko & Umpan', act: 'toko', x: 112, y: 84, r: 16 },
      exit: { id: 'int_exit', label: 'Keluar', act: 'int_exit', x: 112, y: 138, r: 14 },
      props: [
        { k: 'crate', x: 20, y: 62, w: 18, h: 16, c: '#a66e38' },
        { k: 'crate', x: 20, y: 80, w: 16, h: 14, c: '#8f5d2d' },
        { k: 'rack', x: 180, y: 48, w: 28, h: 28, c: '#5c3d22' },
        { k: 'plant', x: 188, y: 114, w: 14, h: 16, c: '#4ba352' },
        { k: 'barrel', x: 22, y: 114, w: 16, h: 18, c: '#7a4f2b' },
      ],
    },
    gaya: {
      id: 'gaya', name: 'Salon & Lemari Gaya', doorAct: 'gaya',
      fl: ['#e8d8e6', '#d8c4d9', '#bfa6c4'], wl: ['#f9ecf4', '#ebd2e4'], trim: '#945c8a',
      rug: ['#a84f91', '#f7b2de'], accent: '#ff9be2', glow: '#ffaee8',
      counter: { x: 68, y: 58, w: 88, h: 16, top: '#f7d6eb', front: '#b876a1', edge: '#ffffff' },
      npc: { name: 'Penata Gaya', role: 'gaya', greet: 'Mau ganti outfit?', x: 112, y: 54, col: '#b868ff', acc: '#ff9be2', hair: '#2a1638', skin: '#f6cab2' },
      station: { id: 'int_gaya', label: 'Lemari & Gaya', act: 'gaya', x: 112, y: 84, r: 16 },
      exit: { id: 'int_exit', label: 'Keluar', act: 'int_exit', x: 112, y: 138, r: 14 },
      props: [
        { k: 'mirror', x: 26, y: 20, w: 26, h: 24, c: '#9fe8ff' },
        { k: 'mirror', x: 172, y: 20, w: 26, h: 24, c: '#9fe8ff' },
        { k: 'wardrobe', x: 18, y: 56, w: 22, h: 26, c: '#8f4d78' },
        { k: 'wardrobe', x: 184, y: 56, w: 22, h: 26, c: '#8f4d78' },
        { k: 'plant', x: 20, y: 114, w: 14, h: 16, c: '#54b878' },
        { k: 'plant', x: 190, y: 114, w: 14, h: 16, c: '#54b878' },
      ],
    },
    skill: {
      id: 'skill', name: 'Kuil Skill', doorAct: 'skill',
      fl: ['#4a5368', '#3e4659', '#313847'], wl: ['#5f6b85', '#4c566e'], trim: '#d4af5a',
      rug: ['#7e3044', '#f2cf72'], accent: '#7ce8ff', glow: '#6de3ff',
      counter: { x: 82, y: 58, w: 60, h: 16, top: '#6d7a96', front: '#41495c', edge: '#f2cf72' },
      npc: { name: 'Tetua Kuil', role: 'skill', greet: 'Asah skill-mu!', x: 112, y: 54, col: '#4a8fd9', acc: '#ffd966', hair: '#e8edf7', skin: '#f0c5a0' },
      station: { id: 'int_skill', label: 'Altar Skill', act: 'skill', x: 112, y: 84, r: 16 },
      exit: { id: 'int_exit', label: 'Keluar', act: 'int_exit', x: 112, y: 138, r: 14 },
      props: [
        { k: 'pillar', x: 24, y: 40, w: 14, h: 36, c: '#7a86a3' },
        { k: 'pillar', x: 186, y: 40, w: 14, h: 36, c: '#7a86a3' },
        { k: 'brazier', x: 56, y: 58, w: 12, h: 16, c: '#ff9a3c' },
        { k: 'brazier', x: 156, y: 58, w: 12, h: 16, c: '#ff9a3c' },
        { k: 'pillar', x: 24, y: 108, w: 14, h: 28, c: '#6f7b96' },
        { k: 'pillar', x: 186, y: 108, w: 14, h: 28, c: '#6f7b96' },
      ],
    },
  };

  const room = () => ROOMS[cur] || ROOMS.toko;
  const bounds = { w: RW, h: RH };

  function setRoom(id) {
    if (!ROOMS[id]) return false;
    cur = id;
    return true;
  }
  function current() { return room(); }
  function has(id) { return !!ROOMS[id]; }
  function spawn() { return { x: 112, y: 116 }; }

  function blocked(x, y) {
    const r = room();
    if (x < 18 || x > RW - 18 || y < WALLH + 14 || y > RH - 8) return true;
    const c = r.counter;
    if (x > c.x - 5 && x < c.x + c.w + 5 && y > c.y - 4 && y < c.y + c.h + 5) return true;
    for (let i = 0; i < r.props.length; i++) {
      const p = r.props[i];
      if (p.k === 'mirror') continue;
      if (x > p.x - 3 && x < p.x + p.w + 3 && y > p.y + p.h - 14 && y < p.y + p.h + 3) return true;
    }
    return false;
  }

  function move(e, dx, dy) {
    const nx = e.x + dx, ny = e.y + dy;
    if (!blocked(nx, e.y)) e.x = nx;
    if (!blocked(e.x, ny)) e.y = ny;
  }

  function nearest(x, y) {
    const r = room();
    const dExit = Math.hypot(x - r.exit.x, y - r.exit.y);
    const dSt = Math.hypot(x - r.station.x, y - r.station.y);
    if (dExit <= r.exit.r + 3) return r.exit;
    if (dSt <= r.station.r + 4) return r.station;
    return null;
  }

  function drawRing(ctx, x, y, rad, col, t, label) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    // outer soft halo
    ctx.globalAlpha = 0.22 + pulse * 0.18;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, rad + 2, (rad + 2) * 0.58, 0, 0, Math.PI * 2); ctx.fill();
    // crisp dashed ring
    ctx.globalAlpha = 0.85 + pulse * 0.15;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.lineDashOffset = -t * 14;
    ctx.beginPath(); ctx.ellipse(0, 0, rad - 1, (rad - 1) * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // inner dot
    ctx.globalAlpha = 0.5 + pulse * 0.4;
    ctx.beginPath(); ctx.ellipse(0, 0, 3, 1.8, 0, 0, Math.PI * 2); ctx.fill();
    // subtle label
    if (label) {
      ctx.globalAlpha = 0.92;
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0d1520';
      ctx.fillText(label, 1, -rad * 0.72 + 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, 0, -rad * 0.72);
    }
    ctx.restore();
  }

  function drawBack(ctx, cam, TT, W, H) {
    const r = room();
    const ox = -cam.x, oy = -cam.y;
    ctx.save();
    ctx.fillStyle = '#0e1520';
    ctx.fillRect(0, 0, W, H);
    ctx.translate(ox, oy);

    // Outer frame shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-4, -4, RW + 8, RH + 10);

    // Back wall (2.5D voxel volume)
    ctx.fillStyle = r.wl[0];
    ctx.fillRect(0, 0, RW, WALLH);
    // Wall panels / lower wainscoting
    ctx.fillStyle = r.wl[1];
    ctx.fillRect(0, WALLH - 16, RW, 16);
    for (let x = 0; x < RW; x += 28) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, 0, 2, WALLH - 16);
      ctx.fillRect(x + 2, WALLH - 14, 24, 10);
    }
    // Trim bar
    ctx.fillStyle = r.trim;
    ctx.fillRect(0, 0, RW, 5);
    ctx.fillRect(0, WALLH - 3, RW, 3);

    // Windows with warm diagonal light shafts
    const wins = r.id === 'skill' ? [70, 142] : [60, 148];
    wins.forEach((wx) => {
      ctx.fillStyle = r.trim;
      ctx.fillRect(wx - 2, 10, 20, 20);
      ctx.fillStyle = r.id === 'skill' ? '#70cfff' : '#ffeec4';
      ctx.fillRect(wx, 12, 16, 16);
      ctx.fillStyle = r.trim;
      ctx.fillRect(wx + 7, 12, 2, 16);
      ctx.fillRect(wx, 19, 16, 2);
      // Light shaft
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = r.glow;
      ctx.beginPath();
      ctx.moveTo(wx, 28); ctx.lineTo(wx + 16, 28);
      ctx.lineTo(wx + 34, WALLH + 34); ctx.lineTo(wx + 4, WALLH + 34);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    // Floor tiles (voxel shaded)
    const ts = 16;
    for (let y = WALLH; y < RH; y += ts) {
      for (let x = 0; x < RW; x += ts) {
        const alt = ((x / ts) + (y / ts)) & 1;
        ctx.fillStyle = r.fl[alt];
        ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = r.fl[2];
        ctx.fillRect(x, y + ts - 1, ts, 1);
        if (r.id === 'toko') ctx.fillRect(x, y, ts, 1);
      }
    }

    // Side walls (2.5D bevel)
    ctx.fillStyle = r.trim;
    ctx.fillRect(0, 0, 8, RH);
    ctx.fillRect(RW - 8, 0, 8, RH);
    ctx.fillRect(0, RH - 6, RW, 6);
    // Open doorway cutout at bottom center
    ctx.fillStyle = '#1b2638';
    ctx.fillRect(r.exit.x - 16, RH - 6, 32, 6);

    // Carpet runner guiding from exit straight to counter/altar
    ctx.fillStyle = r.rug[0];
    ctx.fillRect(r.exit.x - 18, r.station.y - 4, 36, RH - 6 - (r.station.y - 4));
    ctx.fillStyle = r.rug[1];
    ctx.fillRect(r.exit.x - 16, r.station.y - 2, 2, RH - 8 - (r.station.y - 2));
    ctx.fillRect(r.exit.x + 14, r.station.y - 2, 2, RH - 8 - (r.station.y - 2));

    // Guide line (dashed arrows from exit ring to station ring)
    ctx.save();
    ctx.strokeStyle = r.accent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = TT * 18;
    ctx.beginPath();
    ctx.moveTo(r.exit.x, r.exit.y - r.exit.r * 0.6);
    ctx.lineTo(r.station.x, r.station.y + r.station.r * 0.6);
    ctx.stroke();
    ctx.restore();

    // Auto-enter station ring + auto-exit door ring
    drawRing(ctx, r.station.x, r.station.y, r.station.r, r.accent, TT, r.station.label);
    drawRing(ctx, r.exit.x, r.exit.y, r.exit.r, '#7affb2', TT, 'Keluar');

    // Mirror prop (drawn on wall)
    r.props.filter((p) => p.k === 'mirror').forEach((p) => {
      ctx.fillStyle = '#d4a65e';
      ctx.fillRect(p.x - 2, p.y - 2, p.w + 4, p.h + 4);
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(p.x + 3, p.y + 2, 4, p.h - 4);
    });

    // Room title badge on top wall
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,16,26,0.72)';
    const tw = ctx.measureText(r.name).width + 12;
    ctx.fillRect(RW / 2 - tw / 2, 7, tw, 12);
    ctx.fillStyle = r.accent;
    ctx.fillText(r.name, RW / 2, 16);

    ctx.restore();
  }

  function drawVoxelProp(ctx, p, TT) {
    // Ground contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(p.x + 1, p.y + p.h - 3, p.w, 5);
    if (p.k === 'crate' || p.k === 'barrel') {
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(p.x, p.y, p.w, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);
      ctx.fillRect(p.x + 2, p.y + 6, p.w - 4, 2);
    } else if (p.k === 'rack' || p.k === 'wardrobe') {
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, 5);
      ctx.fillStyle = p.k === 'rack' ? '#ffd36b' : '#ffb8ea';
      ctx.fillRect(p.x + 5, p.y + 10, 3, p.h - 14);
      ctx.fillRect(p.x + p.w - 8, p.y + 10, 3, p.h - 14);
    } else if (p.k === 'plant') {
      ctx.fillStyle = '#a85a32';
      ctx.fillRect(p.x + 2, p.y + p.h - 7, p.w - 4, 7);
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y + 2, p.w, 8);
      ctx.fillRect(p.x + 2, p.y - 2, p.w - 4, 6);
    } else if (p.k === 'pillar') {
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#9aa8c4';
      ctx.fillRect(p.x - 1, p.y, p.w + 2, 5);
      ctx.fillRect(p.x - 1, p.y + p.h - 5, p.w + 2, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(p.x + 2, p.y + 5, 3, p.h - 10);
    } else if (p.k === 'brazier') {
      const flk = Math.sin(TT * 11 + p.x) * 1.5;
      ctx.fillStyle = '#333b4d';
      ctx.fillRect(p.x, p.y + 6, p.w, p.h - 6);
      ctx.fillStyle = '#ff7b24';
      ctx.fillRect(p.x + 2, p.y + 1 + flk * 0.4, p.w - 4, 7);
      ctx.fillStyle = '#ffe56b';
      ctx.fillRect(p.x + 4, p.y + 3 + flk * 0.5, p.w - 8, 4);
    }
  }

  function items(ctx, cam, TT, ents) {
    const r = room();
    const ox = -cam.x, oy = -cam.y;
    // NPC unik di tiap bangunan (dengan aksesori peran & balon sapaan)
    ents.push({
      y: r.npc.y,
      f: () => {
        const n = r.npc;
        ctx.save(); ctx.translate(ox + n.x, oy + n.y);
        const bob = Math.round(Math.sin(TT * 3.5) * 0.7);
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-6, 5, 12, 3);
        // Body & role outfit
        ctx.fillStyle = n.col; ctx.fillRect(-5, -6 + bob, 10, 12);
        if (n.role === 'toko') {
          // Celemek Bu Warung
          ctx.fillStyle = n.acc; ctx.fillRect(-3, -2 + bob, 6, 8);
        } else if (n.role === 'gaya') {
          // Syal & pita salon
          ctx.fillStyle = n.acc; ctx.fillRect(-5, -5 + bob, 10, 2);
          ctx.fillRect(2, -17 + bob, 3, 2);
        } else if (n.role === 'skill') {
          // Jubah emas & tongkat kristal Tetua Kuil
          ctx.fillStyle = n.acc; ctx.fillRect(-1, -6 + bob, 2, 12);
          ctx.fillStyle = '#6d4c2a'; ctx.fillRect(7, -12 + bob, 2, 18);
          ctx.fillStyle = '#7ce8ff'; ctx.fillRect(6, -15 + bob, 4, 4);
        }
        // Head & Hair
        ctx.fillStyle = n.skin; ctx.fillRect(-4, -14 + bob, 8, 8);
        ctx.fillStyle = n.hair; ctx.fillRect(-5, -16 + bob, 10, 4);
        if (n.role === 'skill') { ctx.fillRect(-3, -7 + bob, 6, 3); } // janggut putih Tetua
        // Eyes
        ctx.fillStyle = '#181818'; ctx.fillRect(-2, -10 + bob, 1.5, 1.5); ctx.fillRect(1, -10 + bob, 1.5, 1.5);
        // Name tag
        ctx.font = 'bold 5.5px monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#0d1520'; ctx.fillText(n.name, 0.7, -19.3 + bob);
        ctx.fillStyle = '#ffe58a'; ctx.fillText(n.name, 0, -20 + bob);
        // Greeting bubble saat pemain dekat
        const P = PA.Play && PA.Play.P;
        if (P && Math.hypot(P.x - r.station.x, P.y - r.station.y) < 34 && n.greet) {
          ctx.font = 'bold 5px monospace';
          const bw = ctx.measureText(n.greet).width + 8;
          ctx.fillStyle = 'rgba(255,255,255,0.94)';
          ctx.fillRect(-bw / 2, -33 + bob, bw, 10);
          ctx.fillStyle = '#182436';
          ctx.fillText(n.greet, 0, -26 + bob);
        }
        ctx.restore();
      }
    });
    // Voxel counter / altar
    const c = r.counter;
    ents.push({
      y: c.y + c.h,
      f: () => {
        ctx.save(); ctx.translate(ox, oy);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(c.x + 2, c.y + c.h - 2, c.w, 6);
        ctx.fillStyle = c.top; ctx.fillRect(c.x, c.y, c.w, 9);
        ctx.fillStyle = c.edge; ctx.fillRect(c.x, c.y + 8, c.w, 2);
        ctx.fillStyle = c.front; ctx.fillRect(c.x, c.y + 10, c.w, c.h - 8);
        ctx.restore();
      }
    });
    // Depth-sorted props
    r.props.filter((p) => p.k !== 'mirror').forEach((p) => {
      ents.push({
        y: p.y + p.h,
        f: () => { ctx.save(); ctx.translate(ox, oy); drawVoxelProp(ctx, p, TT); ctx.restore(); }
      });
    });
  }

  return { ROOMS, bounds, setRoom, current, has, spawn, move, nearest, drawBack, items, drawRing };
})();
