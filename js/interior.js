'use strict';
/* ============================================================
   RADELWISH MANIA — INTERIOR BANGUNAN HD (320x192, Crisp Pixel + Real NPC Sprites)
   ============================================================ */
PA.Interior = (function () {
  const RW = 320, RH = 192, WALLH = 54;
  let cur = 'toko';

  const ROOMS = {
    toko: {
      id: 'toko', name: 'Toko Pancing', doorAct: 'toko',
      fl: ['#a07244', '#92663a', '#724d29'], wl: ['#f2e4ca', '#dfcaa4'], trim: '#59391f',
      rug: ['#a83434', '#e8be5a'], accent: '#ffd36b', glow: '#ffcf66',
      counter: { x: 102, y: 78, w: 116, h: 20, top: '#c2864b', front: '#7e5028', edge: '#e4b272' },
      npc: { name: 'Bu Warung', char: 'cewek', greet: 'Pilih joran & umpan!', x: 160, y: 74 },
      station: { id: 'int_toko', label: 'Toko & Umpan', act: 'toko', x: 160, y: 112, r: 17 },
      exit: { id: 'int_exit', label: 'Keluar', act: 'int_exit', x: 160, y: 176, r: 15 },
      props: [
        { k: 'crate', x: 26, y: 80, w: 22, h: 18, c: '#a66e38' },
        { k: 'crate', x: 26, y: 102, w: 20, h: 16, c: '#8f5d2d' },
        { k: 'rack', x: 262, y: 58, w: 34, h: 34, c: '#5c3d22' },
        { k: 'plant', x: 270, y: 146, w: 18, h: 20, c: '#4ba352' },
        { k: 'barrel', x: 30, y: 144, w: 18, h: 22, c: '#7a4f2b' },
      ],
    },
    gaya: {
      id: 'gaya', name: 'Salon & Lemari Gaya', doorAct: 'gaya',
      fl: ['#ecdce9', '#decadd', '#c2a7c4'], wl: ['#fbf0f6', '#efd5e6'], trim: '#925887',
      rug: ['#a24689', '#f9b9e3'], accent: '#ff9be2', glow: '#ffaee8',
      counter: { x: 106, y: 78, w: 108, h: 18, top: '#fae0f0', front: '#b4729d', edge: '#ffffff' },
      npc: { name: 'Penata Gaya', char: 'cewek', greet: 'Mau ganti outfit?', x: 160, y: 74 },
      station: { id: 'int_gaya', label: 'Lemari & Gaya', act: 'gaya', x: 160, y: 112, r: 17 },
      exit: { id: 'int_exit', label: 'Keluar', act: 'int_exit', x: 160, y: 176, r: 15 },
      props: [
        { k: 'mirror', x: 36, y: 20, w: 34, h: 28, c: '#a2ecff' },
        { k: 'mirror', x: 250, y: 20, w: 34, h: 28, c: '#a2ecff' },
        { k: 'wardrobe', x: 24, y: 70, w: 28, h: 32, c: '#8f4d78' },
        { k: 'wardrobe', x: 268, y: 70, w: 28, h: 32, c: '#8f4d78' },
        { k: 'plant', x: 28, y: 146, w: 18, h: 20, c: '#54b878' },
        { k: 'plant', x: 274, y: 146, w: 18, h: 20, c: '#54b878' },
      ],
    },
    skill: {
      id: 'skill', name: 'Kuil Skill', doorAct: 'skill',
      fl: ['#4e586e', '#414a5e', '#313847'], wl: ['#63708c', '#4e5872'], trim: '#d4af5a',
      rug: ['#7e3044', '#f2cf72'], accent: '#7ce8ff', glow: '#6de3ff',
      counter: { x: 122, y: 78, w: 76, h: 18, top: '#707f9e', front: '#41495c', edge: '#f2cf72' },
      npc: { name: 'Tetua Kuil', char: 'cowok', greet: 'Asah skill-mu!', x: 160, y: 74 },
      station: { id: 'int_skill', label: 'Altar Skill', act: 'skill', x: 160, y: 112, r: 17 },
      exit: { id: 'int_exit', label: 'Keluar', act: 'int_exit', x: 160, y: 176, r: 15 },
      props: [
        { k: 'pillar', x: 34, y: 48, w: 18, h: 42, c: '#7a86a3' },
        { k: 'pillar', x: 268, y: 48, w: 18, h: 42, c: '#7a86a3' },
        { k: 'brazier', x: 84, y: 76, w: 14, h: 18, c: '#ff9a3c' },
        { k: 'brazier', x: 222, y: 76, w: 14, h: 18, c: '#ff9a3c' },
        { k: 'pillar', x: 34, y: 132, w: 18, h: 36, c: '#6f7b96' },
        { k: 'pillar', x: 268, y: 132, w: 18, h: 36, c: '#6f7b96' },
      ],
    },
  };

  const room = () => ROOMS[cur] || ROOMS.toko;
  const bounds = { w: RW, h: RH };

  function setRoom(id) { if (!ROOMS[id]) return false; cur = id; return true; }
  function current() { return room(); }
  function has(id) { return !!ROOMS[id]; }
  function spawn() { return { x: 160, y: 148 }; }

  function blocked(x, y) {
    const r = room();
    if (x < 20 || x > RW - 20 || y < WALLH + 14 || y > RH - 8) return true;
    const c = r.counter;
    if (x > c.x - 6 && x < c.x + c.w + 6 && y > c.y - 4 && y < c.y + c.h + 6) return true;
    for (let i = 0; i < r.props.length; i++) {
      const p = r.props[i];
      if (p.k === 'mirror') continue;
      if (x > p.x - 4 && x < p.x + p.w + 4 && y > p.y + p.h - 14 && y < p.y + p.h + 4) return true;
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
    if (Math.hypot(x - r.exit.x, y - r.exit.y) <= r.exit.r + 4) return r.exit;
    if (Math.hypot(x - r.station.x, y - r.station.y) <= r.station.r + 5) return r.station;
    return null;
  }

  function drawRing(ctx, x, y, rad, col, t, label) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.5);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.globalAlpha = 0.18 + pulse * 0.14;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, rad + 2, (rad + 2) * 0.55, 0, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = col; ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]); ctx.lineDashOffset = -t * 14;
    ctx.beginPath(); ctx.ellipse(0, 0, rad - 1, (rad - 1) * 0.52, 0, 0, 6.2832); ctx.stroke();
    ctx.setLineDash([]);
    if (label) {
      ctx.globalAlpha = 0.95;
      ctx.font = 'bold 6px monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#0d1520'; ctx.fillText(label, 0.8, -rad * 0.72 + 0.8);
      ctx.fillStyle = '#ffffff'; ctx.fillText(label, 0, -rad * 0.72);
    }
    ctx.restore();
  }

  function drawRealNpc(ctx, sx, sy, charId, name, greet, near, t, tagCol) {
    const sh = PA.charSheet ? PA.charSheet(charId || 'cewek', null) : null;
    const bob = Math.sin(t * 2.8) * 0.5;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(Math.round(sx), Math.round(sy) - 1, 7, 2.8, 0, 0, 6.2832); ctx.fill();
    if (sh && sh.hi && sh.hi.down && sh.hi.down[0]) {
      const hc = sh.hi.down[0];
      ctx.drawImage(hc, Math.round(sx - hc.width / 4), Math.round(sy - sh.feetY + bob), hc.width / 2, hc.height / 2);
    } else if (sh && sh.down && sh.down[0]) {
      ctx.drawImage(sh.down[0], Math.round(sx - sh.w / 2), Math.round(sy - sh.feetY + bob));
    }
    ctx.font = 'bold 6px monospace'; ctx.textAlign = 'center';
    const ty = Math.round(sy - 34 + bob);
    ctx.fillStyle = '#0d1520'; ctx.fillText(name, Math.round(sx) + 0.8, ty + 0.8);
    ctx.fillStyle = tagCol || '#ffe58a'; ctx.fillText(name, Math.round(sx), ty);
    if (near && greet) {
      ctx.font = 'bold 5.5px monospace';
      const bw = ctx.measureText(greet).width + 10;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillRect(Math.round(sx - bw / 2), ty - 14, Math.round(bw), 11);
      ctx.fillStyle = '#182436';
      ctx.fillText(greet, Math.round(sx), ty - 6);
    }
    ctx.restore();
  }

  function drawBack(ctx, cam, TT, W, H) {
    const r = room();
    ctx.save();
    ctx.fillStyle = '#0d1420'; ctx.fillRect(0, 0, W, H);
    ctx.translate(-cam.x, -cam.y);

    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-4, -4, RW + 8, RH + 10);
    // Wall
    ctx.fillStyle = r.wl[0]; ctx.fillRect(0, 0, RW, WALLH);
    ctx.fillStyle = r.wl[1]; ctx.fillRect(0, WALLH - 18, RW, 18);
    for (let x = 0; x < RW; x += 32) {
      ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fillRect(x, 0, 2, WALLH - 18);
      ctx.fillRect(x + 3, WALLH - 15, 26, 11);
    }
    ctx.fillStyle = r.trim; ctx.fillRect(0, 0, RW, 6); ctx.fillRect(0, WALLH - 3, RW, 3);

    // Windows & warm diagonal shafts
    [94, 204].forEach((wx) => {
      ctx.fillStyle = r.trim; ctx.fillRect(wx - 2, 12, 24, 22);
      ctx.fillStyle = r.id === 'skill' ? '#70cfff' : '#fff0c8'; ctx.fillRect(wx, 14, 20, 18);
      ctx.fillStyle = r.trim; ctx.fillRect(wx + 9, 14, 2, 18); ctx.fillRect(wx, 22, 20, 2);
      ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = r.glow;
      ctx.beginPath(); ctx.moveTo(wx, 32); ctx.lineTo(wx + 20, 32); ctx.lineTo(wx + 42, WALLH + 40); ctx.lineTo(wx + 4, WALLH + 40); ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    // Floor planks / tiles (crisp 16px grid with bevel shading)
    const ts = 16;
    for (let y = WALLH; y < RH; y += ts) {
      for (let x = 0; x < RW; x += ts) {
        const alt = ((x / ts) + (y / ts)) & 1;
        ctx.fillStyle = r.fl[alt]; ctx.fillRect(x, y, ts, ts);
        ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x, y, ts, 1);
        ctx.fillStyle = r.fl[2]; ctx.fillRect(x, y + ts - 1, ts, 1);
        if (r.id === 'toko') ctx.fillRect(x, y + 7, ts, 1);
      }
    }

    // Walls frame
    ctx.fillStyle = r.trim;
    ctx.fillRect(0, 0, 10, RH); ctx.fillRect(RW - 10, 0, 10, RH); ctx.fillRect(0, RH - 6, RW, 6);
    ctx.fillStyle = '#182436'; ctx.fillRect(r.exit.x - 18, RH - 6, 36, 6);

    // Plush carpet runner
    ctx.fillStyle = r.rug[0]; ctx.fillRect(r.exit.x - 22, r.station.y - 6, 44, RH - 6 - (r.station.y - 6));
    ctx.fillStyle = r.rug[1];
    ctx.fillRect(r.exit.x - 19, r.station.y - 3, 2, RH - 9 - (r.station.y - 3));
    ctx.fillRect(r.exit.x + 17, r.station.y - 3, 2, RH - 9 - (r.station.y - 3));

    // Guide line
    ctx.save(); ctx.strokeStyle = r.accent; ctx.globalAlpha = 0.48; ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]); ctx.lineDashOffset = TT * 18;
    ctx.beginPath(); ctx.moveTo(r.exit.x, r.exit.y - 10); ctx.lineTo(r.station.x, r.station.y + 10); ctx.stroke();
    ctx.restore();

    drawRing(ctx, r.station.x, r.station.y, r.station.r, r.accent, TT, r.station.label);
    drawRing(ctx, r.exit.x, r.exit.y, r.exit.r, '#7affb2', TT, 'Keluar');

    r.props.filter((p) => p.k === 'mirror').forEach((p) => {
      ctx.fillStyle = '#d4a65e'; ctx.fillRect(p.x - 2, p.y - 2, p.w + 4, p.h + 4);
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(p.x + 4, p.y + 2, 5, p.h - 4);
    });

    // Title sign
    ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
    const tw = ctx.measureText(r.name).width + 16;
    ctx.fillStyle = 'rgba(10,16,26,0.78)'; ctx.fillRect(RW / 2 - tw / 2, 8, tw, 14);
    ctx.fillStyle = r.accent; ctx.fillText(r.name, RW / 2, 18);
    ctx.restore();
  }

  function drawVoxelProp(ctx, p, TT) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(p.x + 1, p.y + p.h - 3, p.w, 5);
    if (p.k === 'crate' || p.k === 'barrel') {
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(p.x, p.y, p.w, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4); ctx.fillRect(p.x + 2, p.y + 7, p.w - 4, 2);
    } else if (p.k === 'rack' || p.k === 'wardrobe') {
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, 5);
      ctx.fillStyle = p.k === 'rack' ? '#ffd36b' : '#ffb8ea';
      ctx.fillRect(p.x + 6, p.y + 11, 3, p.h - 15); ctx.fillRect(p.x + p.w - 9, p.y + 11, 3, p.h - 15);
    } else if (p.k === 'plant') {
      ctx.fillStyle = '#a85a32'; ctx.fillRect(p.x + 3, p.y + p.h - 8, p.w - 6, 8);
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y + 2, p.w, 9); ctx.fillRect(p.x + 3, p.y - 2, p.w - 6, 6);
    } else if (p.k === 'pillar') {
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#9aa8c4'; ctx.fillRect(p.x - 1, p.y, p.w + 2, 5); ctx.fillRect(p.x - 1, p.y + p.h - 5, p.w + 2, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(p.x + 3, p.y + 5, 3, p.h - 10);
    } else if (p.k === 'brazier') {
      const flk = Math.sin(TT * 11 + p.x) * 1.5;
      ctx.fillStyle = '#333b4d'; ctx.fillRect(p.x, p.y + 7, p.w, p.h - 7);
      ctx.fillStyle = '#ff7b24'; ctx.fillRect(p.x + 2, p.y + 1 + flk * 0.4, p.w - 4, 8);
      ctx.fillStyle = '#ffe56b'; ctx.fillRect(p.x + 4, p.y + 3 + flk * 0.5, p.w - 8, 5);
    }
  }

  function items(ctx, cam, TT, ents) {
    const r = room(), ox = -cam.x, oy = -cam.y;
    const P = PA.Play && PA.Play.P;
    const near = P && Math.hypot(P.x - r.station.x, P.y - r.station.y) < 42;
    ents.push({ y: r.npc.y, f: () => drawRealNpc(ctx, ox + r.npc.x, oy + r.npc.y, r.npc.char, r.npc.name, r.npc.greet, near, TT, r.accent) });
    const c = r.counter;
    ents.push({
      y: c.y + c.h,
      f: () => {
        ctx.save(); ctx.translate(ox, oy);
        ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fillRect(c.x + 2, c.y + c.h - 2, c.w, 6);
        ctx.fillStyle = c.top; ctx.fillRect(c.x, c.y, c.w, 9);
        ctx.fillStyle = c.edge; ctx.fillRect(c.x, c.y + 8, c.w, 2);
        ctx.fillStyle = c.front; ctx.fillRect(c.x, c.y + 10, c.w, c.h - 8);
        ctx.restore();
      }
    });
    r.props.filter((p) => p.k !== 'mirror').forEach((p) => {
      ents.push({ y: p.y + p.h, f: () => { ctx.save(); ctx.translate(ox, oy); drawVoxelProp(ctx, p, TT); ctx.restore(); } });
    });
  }

  return { ROOMS, bounds, setRoom, current, has, spawn, move, nearest, drawBack, items, drawRing, drawRealNpc };
})();
