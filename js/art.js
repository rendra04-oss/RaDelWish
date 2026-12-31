'use strict';
/* ============================================================
   RADELWISH MANIA — seni pendukung: ikon, karakter, joran, umpan
   ============================================================ */
(function () {
  const { hex2rgb, makeRamp, clamp } = PA;

  /* ---------- IKON PIXEL (peta ASCII, outline otomatis) ---------- */
  const I = (pal, map) => ({ pal, map });
  const ICONS = {
    coin: I({ y: '#f2c24a', h: '#fff0a8', s: '#c08a22' }, ['..yyy..', '.yhhyy.', 'yhyyyys', 'yhyyyys', 'yyyyyss', '.yyyss.', '..sss..']),
    gem: I({ b: '#58b8f0', h: '#d8f4ff', s: '#2a78b8' }, ['.hbbbh.', 'hbbhbbs', 'bbhbbbs', '.bbbbs.', '..bbs..', '...s...']),
    bag: I({ a: '#6a4a2a', c: '#c8a068', d: '#9a7444', h: '#e8c890' }, ['...aaa...', '..a...a..', '.ccccccc.', 'chhccccdc', 'cchcccddc', 'cddddddcc', 'cccccccdc', 'cccccccdc', '.ddddddd.']),
    store: I({ r: '#d85a4a', w: '#f4ecd8', b: '#8a6a44', d: '#5a4028', g: '#8ad0e8' }, ['rwrwrwrwrw', 'rwrwrwrwrw', '.rwrwrwrw.', '.bbbbbbbb.', '.bggbddbb.', '.bggbddbb.', '.bbbbddbb.', '.bbbbddbb.']),
    rod: I({ a: '#c8a860', b: '#7a5a30', r: '#e85a4a', t: '#f4f0d0' }, ['.......tt', '......a..', '.....a...', '....a....', '...a.....', '..bab....', '.bbrb....', 'bb.......']),
    worm: I({ p: '#e8908a', s: '#b8605a', h: '#ffc8c0' }, ['..ppp....', '.phhpp...', 'ps..sp...', 'p...ps...', '....sp...', '...pp..pp', '..pp..psp', '.psp.pps.', '..ppps...']),
    book: I({ c: '#4a7ab0', p: '#f4ecd8', d: '#2a4a78', y: '#f2c24a' }, ['.ccccccc.', 'cdpppppdc', 'cdpyyppdc', 'cdpppppdc', 'cdpyyppdc', 'cdpppppdc', 'cdddddddc', '.ccccccc.']),
    star: I({ y: '#f2c24a', h: '#fff0a8', s: '#c08a22' }, ['....y....', '....y....', '...yhy...', 'yyyyhyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.yy...yy.', 'ys.....sy']),
    map: I({ g: '#6ab06a', r: '#e85a4a', p: '#f4ecd8', d: '#9a7a4a', b: '#6ab8d8' }, ['.....rr..', '....rrrr.', '....rpr..', 'dddd.rr.d', 'dgggdbbdd', 'dgggbbbgd', 'dgggbbggd', 'dddddddd.']),
    scroll: I({ p: '#f4ecd8', s: '#c8b890', d: '#9a7a4a', k: '#7a5a3a' }, ['.dppppppd.', 'dppppppppd', '.pkkkkkpp.', '.ppppppps.', '.pkkkkpps.', '.ppppppps.', '.pkkkkkps.', 'dsssssssd.']),
    tank: I({ g: '#8ad0e8', b: '#4a9ac8', f: '#f2a040', d: '#5a4a3a', s: '#e8d8a0', w: '#bfe6f4' }, ['dddddddddd', 'dwggggggwd', 'dgggggfggd', 'dggfggggbd', 'dgggggggbd', 'dgbggggbbd', 'dssssssssd', 'dddddddddd']),
    gear: I({ a: '#9aa8b8', h: '#d4dde8', s: '#6a7888', d: '#2a3442' }, ['...aaa...', '.a.aaa.a.', '.aaaaaaa.', 'aaahhhaaa', 'aaahddhaa', 'aaahhhsaa', '.aaaaaaa.', '.a.aaa.a.', '...aaa...']),
    fish: I({ b: '#f2a040', h: '#ffd890', s: '#c06a20', e: '#1a1a22' }, ['....bbb.....', '..bbhhbbb.b.', '.bhhbbbbbbb.', 'bbbbbbbebbbb', '.bsssbbbbbb.', '..ssbbbbb.b.', '....sss.....']),
    clover: I({ g: '#58c868', h: '#a8f0a8', s: '#2a8a44' }, ['.gg.gg.', 'ghhgghg', 'ghggggs', '.gggggs', 'ghggggs', 'gsgggsg', '.gg.sg.', '...s...']),
    bolt: I({ y: '#f2d84a', h: '#fff8b0', s: '#c0a020' }, ['...yyy.', '..yyhy.', '.yyhy..', 'yyyyyy.', '..yyy..', '.yys...', '.ys....']),
    target: I({ r: '#e05a4a', w: '#f4ecd8', d: '#a03a30' }, ['..rrrrr..', '.rwwwwwr.', 'rwwrrrwwr', 'rwrrwrrwr', 'rwrwwwrwr', 'rwrrwrrwr', 'rwwrrrwwr', '.rwwwwwr.', '..rrrrr..']),
    fist: I({ s: '#e8b48a', d: '#b8805a', h: '#f8d4b0' }, ['.ssss.', 'shsshs', 'ssssss', 'shsshs', 'ssssss', '.sssds', '..ssd.']),
    dna: I({ a: '#58d8c8', b: '#e86ab8', c: '#f4ecd8' }, ['a.....b', '.a...b.', '..acb..', '...c...', '..bca..', '.b...a.', 'b.....a', '.b...a.', '..bca..']),
    eye: I({ w: '#f4ecd8', b: '#4a7ab0', k: '#1a1a22', d: '#9ab0c8' }, ['..wwwww..', '.wwbbbww.', 'wwbbkbbww', '.wwbbbww.', '..ddddd..']),
    hook: I({ a: '#c8d0d8', s: '#8a96a4' }, ['..aa.', '..a..', '..a..', '..a..', 'a.a..', 'aaas.', '.aa..']),
    twin: I({ a: '#f2a040', b: '#58b8f0', h: '#fff0c8' }, ['aa...bb', 'aha.bhb', 'aaa.bbb', '.a...b.', 'aa...bb']),
    robot: I({ g: '#9aa8b8', d: '#5a6878', e: '#58f0b8', y: '#f2c24a' }, ['...y...', '...g...', '.ggggg.', 'gggggg.', 'gegdege', 'gggggg.', '.gdddg.', '.ggggg.']),
    users: I({ s: '#f0c8a0', a: '#58b8f0', b: '#f2a040' }, ['.ss...ss.', '.ss...ss.', 'aaaa.bbbb', 'aaaa.bbbb']),
    crown: I({ y: '#f2c24a', h: '#fff0a8', s: '#c08a22', r: '#e85a6a' }, ['y..y..y', 'yy.yy.yy', 'yyyyyyy', 'yyryryy', 'yyyyyyy', 'sssssss']),
    lock: I({ g: '#b8b8c8', d: '#6a6a80', y: '#f2c24a' }, ['..ggg..', '.g...g.', '.g...g.', 'yyyyyyy', 'yyydyyy', 'yyydyyy', 'yyyyyyy']),
    heart: I({ r: '#e85a6a', h: '#ffb0b8', s: '#a83a4a' }, ['.rr.rr.', 'rhrrrrr', 'rrrrrrs', '.rrrrs.', '..rrs..', '...s...']),
    check: I({ g: '#58c868', h: '#a8f0a8' }, ['......gg', '.....ghg', 'g...ghg.', 'gg.ghg..', '.ghgg...', '..gg....']),
    cross: I({ r: '#e85a6a' }, ['rr...rr', '.rr.rr.', '..rrr..', '.rr.rr.', 'rr...rr']),
    sun: I({ y: '#f8d860', h: '#fff4b0', o: '#f0a840' }, ['..o.o.o..', '...yyy...', 'o.yhyyy.o', '..yyyyy..', 'o.yyyyy.o', '...yyy...', '..o.o.o..']),
    moon: I({ y: '#f0ecc8', s: '#b8b490' }, ['..yyy...', '.yyy....', 'yyyy....', 'yyyy....', 'yyyys...', '.yyyyss.', '..yyyy..']),
    snow: I({ w: '#f4fcff', b: '#8cc8f0' }, ['b..w..b.', '.b.w.b..', '..bwb...', 'wwwwwww.', '..bwb...', '.b.w.b..', 'b..w..b.']),
    heat: I({ y: '#ffd24a', o: '#ff8a30', r: '#ff5a3a', h: '#fff4b0' }, ['r.o.o.r.', '.o.yyy.o', 'o.yhyyy.', '..yyyyy.', 'o.yyyyy.', '.o.yyy.o', 'r.o.o.r.']),
    sakura: I({ p: '#ffb0cc', d: '#e878a0', y: '#ffe890' }, ['..pp.pp.', '.pppppp.', 'pppyppp.', '.pppppp.', '.dpp.pd.', '..d..d..']),
    storm: I({ g: '#7a8aa8', d: '#4a5878', y: '#ffe060' }, ['..ggg...', '.ggggg..', 'gggggdg.', '..dyy...', '.dyy....', '..yy....', '...y....']),
    rain: I({ b: '#7ab8e8', g: '#a8b8c8' }, ['..ggg...', '.ggggg..', 'ggggggg.', '.b.b.b..', 'b.b.b.b.', '.b.b.b..']),
    cart: I({ g: '#9aa8b8', d: '#5a6878', y: '#f2c24a' }, ['.......y', 'd.....d.', '.dggggg.', '..ggggg.', '..ggggg.', '...g.g..']),
    arrowR: I({ a: '#f4ecd8' }, ['..a..', '..aa.', 'aaaaa', '..aa.', '..a..']),
    sound: I({ a: '#f4ecd8', b: '#9ab0c8' }, ['...a...', '..aa.b.', 'aaaa..b', 'aaaa..b', '..aa.b.', '...a...']),
    music: I({ a: '#f4ecd8' }, ['...aaa', '...a.a', '...a.a', '...a.a', 'aa.a.a', 'aa.aa.', '.a.a..']),
    eyeoff: I({ a: '#9ab0c8', k: '#f4ecd8' }, ['..aaaa..', '.a.kk.a.', 'a..kk..a', '.a.kk.a.', '..aaaa..']),
    save: I({ b: '#4a7ab0', w: '#f4ecd8', d: '#2a4a78' }, ['bbbbbbb', 'bwwwwwb', 'bwwwwwb', 'bbbbbbb', 'bddddbb', 'bdbbdbb', 'bdddddb']),
    pearl: I({ w: '#f4ecf8', p: '#c8a8e8', h: '#ffffff' }, ['.www.', 'whwwp', 'wwwwp', 'wwwpp', '.ppp.']),
    boat: I({ w: '#f4f6fa', h: '#8a5a30', b: '#3a78c8', s: '#6aa0e0', r: '#e8483a' }, ['....hr...', '....hww..', '....hwww.', '....hwwww', '....hwwww', 'bbbbbbbbb', '.bsbbbbb.', '..bbbbb..']),
  };
  PA.ICONS = ICONS;

  /* ---------- UMPAN (ikon) ---------- */
  const BAIT_ICON = {
    roti: I({ b: '#d8a05a', h: '#f0c88a', s: '#a8703a' }, ['..bbbbb..', '.bhhhbbb.', 'bhbbbbbbb', 'bbbbbbbbs', 'bbbbbbbss', '.sssssss.']),
    cacing: ICONS.worm,
    udang: I({ p: '#f0a070', h: '#ffd0b0', s: '#c85a30', e: '#1a1a22' }, ['...ppp...', '..phhpp..', '.ppppppe.', 'pps..pp..', 'ps....ps.', 'p.....ss.', 'ss.......']),
    jangkrik: I({ g: '#7aa83a', h: '#b8d868', s: '#4a7020', k: '#2a3a14' }, ['k.......k', '.k.....k.', '..gggggk.', '.ghhgggs.', 'ggggggs..', '.s.s.s.s.', 's.s...s.s']),
    cumi: I({ p: '#f0d0e0', s: '#c88aa8', e: '#1a1a22', h: '#ffffff' }, ['..ppp....', '.phhpp...', 'ppppppep.', 'pppppp...', '.ps.ps.ps', 'ps.ps.ps.']),
    glow: I({ r: '#e85a4a', y: '#f2c24a', w: '#f4ecd8', g: '#9aa8b8' }, ['..rrr..', '..rrr..', '.yyyyy.', '.yyyyy.', '.wwwww.', '..ggg..', '.g.g.g.']),
    emas: I({ y: '#f2c24a', h: '#fff0a8', s: '#c08a22' }, ['...y...', '..yhy..', '.yhyyy.', 'yhyyyys', '.yyyys.', '..yys..', '...s...']),
    mutagen: I({ g: '#a8f040', d: '#4a8a20', w: '#d8f0e8', b: '#f4ecd8' }, ['..bbb..', '..bwb..', '.bwwwb.', 'bwgggwb', 'bwgggwb', 'bwggdwb', '.bwwwb.']),
    naga: I({ r: '#e85a3a', h: '#ffb090', s: '#a03a20', y: '#f2c24a' }, ['...r...', '..rhr..', '.rhrrr.', 'rhrrrrs', '.rrrrs.', '..rys..', '...s...']),
    hampa: I({ p: '#a070ff', h: '#e0c8ff', s: '#6a40c8', k: '#1a1030' }, ['..ppp..', '.phhpp.', 'phpkkps', 'ppkkkps', 'ppkkkps', '.ppsss.', '..sss..']),
  };
  const GEM = (c, h, s) => I({ c, h, s, k: '#1a1a22' }, ['..kkk..', '.khcck.', 'khcccsk', 'kcccssk', '.kcssk.', '..kkk..']);
  Object.assign(BAIT_ICON, { mutiara: GEM('#e8f4ff', '#ffffff', '#a8c0e0'), lumut: GEM('#7aa040', '#b8d868', '#4a6a20'), kristales: GEM('#a8e0ff', '#ffffff', '#5aa0d8'), bara: GEM('#ff7a2a', '#ffd070', '#b03a10'), buluawan: GEM('#f4f8ff', '#ffffff', '#b8c8e8'), serpih: GEM('#8a50e8', '#d0b0ff', '#4a2a98'), kelopak: GEM('#ff9ac0', '#ffd8e8', '#d05a88') });
  Object.assign(BAIT_ICON, {
    nasi: I({ w: '#f8f8f0', s: '#c8c8b8', k: '#2a3a30' }, ['....w....', '...www...', '..wwwww..', '.wwwwwws.', 'wwwkkkwws', 'wwwkkkwss', '.sssssss.']),
    keju: I({ y: '#f6d44a', h: '#fff0a0', s: '#c8962a', o: '#b07a1a' }, ['......yy.', '....yyyhy', '..yyhyyys', 'yyyyyyoys', 'yyoyyyyys', 'yyyyyoyys', 'sssssssss']),
    teri: I({ b: '#c4d6e6', h: '#f4fbff', s: '#7a9ab8', e: '#1a1a22' }, ['..bbbb...b', '.bhhbbb.bb', 'bbbebbbbb.', '.bsssbb.bb', '..ssss...b']),
    kunang: I({ g: '#3a4a28', y: '#e8f860', h: '#ffffe0', k: '#1a2210' }, ['.k.....k.', '..k...k..', '...ggg...', '..gyyyg..', '.gyhhyyg.', '..gyyyg..', '.k..g..k.']),
    madu: I({ y: '#f0b030', h: '#ffe080', s: '#b87a10', w: '#f4ecd8', k: '#6a4a18' }, ['..kkkk..', '.kwwwwk.', '.kyyyyk.', 'kyhhyyys', 'kyhyyyys', 'kyyyyyys', '.ssssss.']),
    boba: I({ b: '#5a3a30', h: '#9a6a58', k: '#2a1a18', p: '#f0d8e8' }, ['..kkkk..', '.kbhbbk.', 'kbhbbbbk', 'kbbbbbbk', 'kbbbbbbk', '.kbbbbk.', '..kkkk..']),
    permen: I({ r: '#ff6a9a', b: '#58b8f0', p: '#ffd0e8', h: '#ffffff', w: '#f4ecd8' }, ['rr.....bb', '.rrwwwwb.', 'rrwhhwwbb', 'rrwwwwwbb', '.rrwwwwb.', 'rr.....bb']),
    telur: I({ y: '#f2c24a', h: '#fff0a8', s: '#c08a22' }, ['..yyyy..', '.yhhyyy.', 'yhhyyyys', 'yyyyyyys', 'yyyyyyss', '.yyyyss.', '..ssss..']),
    jamur: I({ p: '#58f0c8', h: '#c8fff0', d: '#20a888', w: '#f4ecd8', s: '#c8b890' }, ['..pppp..', '.pwpppp.', 'phpppwpd', 'pppppppd', '.dddddd.', '...ws...', '...ws...', '...ws...']),
    ceri: I({ r: '#e8304a', h: '#ff9aa8', s: '#a01a30', g: '#4a9a3a', y: '#f2c24a' }, ['....gg..y', '...g.g.y.', '..g..g...', '.rr..gr..', 'rhrr.rhr.', 'rrrs.rrs.', '.ss...ss.']),
    phoenix: I({ o: '#ff8a2a', r: '#e8341a', y: '#ffe060', h: '#fff6b0', s: '#8a1a10' }, ['...o...', '..oro..', '.orryo.', 'orryhro', 'orryyro', '.orrro.', '..sss..']),
    pelet: I({ b: '#b07040', h: '#e0a870', s: '#704020' }, ['.hb...', 'bbbs..', '.ss.hb', '...bbbs', '.hb.ss.', 'bbbs...', '.ss....']),
    kerang: I({ c: '#e8d0b0', h: '#fff4e0', s: '#b89878' }, ['..ccc..', '.chchc.', 'chchchc', 'cscscsc', '.cscsc.', '..sss..', '..hch..']),
    belalang: I({ g: '#8ac050', h: '#c8f090', s: '#4a7a28' }, ['s......', '.s..hg.', '..ghhgs', '.gggggg', 'sgsssg.', 's.s..s.', '..s...s']),
    tahu: I({ y: '#e8b850', h: '#ffe090', s: '#a87820' }, ['.......', '.hhhhs.', 'hyyyyss', 'hyyhyss', 'hyyyyss', 'sssssss', '.......']),
    tempe: I({ t: '#c89040', h: '#f4e8c0', s: '#805820' }, ['.......', 'sssssss', 'thtthts', 'httthtt', 'tthtths', 'sssssss', '.......']),
    cilok: I({ r: '#e86040', h: '#ffc0a0', s: '#a02818', w: '#d8b878' }, ['....hr.', '...rrrs', '..hrss.', '.rrrs..', 'hrrs...', '.ws....', 'w......']),
    rendang: I({ b: '#8a4a20', h: '#c88048', s: '#4a2008', r: '#e04828' }, ['.......', '..hbr..', '.bbbbh.', 'hbsbbbs', 'bbbrbss', '.sssss.', '.......']),
    plankton: I({ b: '#40c8ff', h: '#e0faff', s: '#1878c0' }, ['h....b.', '..bh...', '.bbbs.h', '..sb...', 'b...hb.', '...bbbs', '.h..ss.']),
    esensi: I({ p: '#ff70c0', y: '#ffe060', c: '#60e0ff', g: '#e8f4ff', s: '#8a5a30' }, ['..sss..', '..g.g..', '.g...g.', 'gpppppg', 'gyyyyyg', 'gcccccg', '.ggggg.']),
    mata: I({ g: '#20e0a0', w: '#f4fff8', k: '#08201a', s: '#107858' }, ['..ggg..', '.gwwwg.', 'gwwkwwg', 'gwkkkwg', 'gwwkwws', '.gwwws.', '..sss..']),
    jantung: I({ r: '#ff3040', h: '#ff98a0', s: '#901020', y: '#ffd040' }, ['.rr.rr.', 'rhrrrrs', 'rhryrrs', 'rrryyrs', '.rrrrs.', '..rrs..', '...s...']),
    bintang_jatuh: I({ y: '#fff080', h: '#ffffff', s: '#d8a020', c: '#80d0ff' }, ['c...y..', '.c.yhy.', '..yyhyy', '.syyyys', '..syys.', '..ys.ys', '.......']),
  });
  PA.BAIT_ICON = BAIT_ICON;

  const iconCache = {};
  function renderMap(def, scaleKey) {
    const rows = def.map, w = Math.max(...rows.map((r) => r.length)), h = rows.length;
    const g = new PA.Grid(w, h);
    const parts = {};
    for (const ch in def.pal) parts[ch] = g.flat('k' + ch, def.pal[ch]);
    rows.forEach((r, y) => r.split('').forEach((ch, x) => { if (parts[ch]) g.px(x, y, parts[ch]); }));
    const res = PA.renderGrid(g, {});
    return PA.toCanvas(res.rgba, res.w, res.h);
  }
  PA.iconCanvas = function (name) {
    const k = 'i:' + name;
    if (!iconCache[k]) iconCache[k] = renderMap(ICONS[name] || BAIT_ICON[name]);
    return iconCache[k];
  };
  PA.iconURL = function (name) {
    const k = 'u:' + name;
    if (!iconCache[k]) iconCache[k] = PA.iconCanvas(name).toDataURL();
    return iconCache[k];
  };
  PA.baitURL = function (id) {
    const k = 'b:' + id;
    if (!iconCache[k]) iconCache[k] = renderMap(BAIT_ICON[id]).toDataURL();
    return iconCache[k];
  };
  PA.baitCanvas = function (id) {
    const k = 'bc:' + id;
    if (!iconCache[k]) iconCache[k] = renderMap(BAIT_ICON[id]);
    return iconCache[k];
  };

  /* ---------- KARAKTER PEMANCING ---------- */
  function buildAngler(pose) {
    const W = 24, H = 34;
    const g = new PA.Grid(W, H);
    const skin = g.part('skin', makeRamp('#e8b48a'), 'vol', { top: 'light' });
    const hat = g.part('hat', makeRamp('#e8c868'), 'vol', { top: 'light' });
    const band = g.part('band', makeRamp('#d85a4a'), 'vol', { top: 'light' });
    const shirt = g.part('shirt', makeRamp('#3a9aa8'), 'vol', { top: 'light' });
    const short = g.part('short', makeRamp('#4a5a8a'), 'vol', { top: 'light' });
    const boot = g.part('boot', makeRamp('#6a4a34'), 'vol', { top: 'light' });
    const hair = g.part('hair', makeRamp('#3a2a22'), 'vol', { top: 'light' });
    const eye = g.flat('eye', '#1a1a22');
    const cx = 10;
    // kaki + sepatu
    const stand = pose === 'cast' ? 1 : 0;
    g.rect(cx - 3, 24, 3, 6, skin); g.rect(cx + 1, 24, 3, 6, skin);
    g.rect(cx - 4, 29, 4, 3, boot); g.rect(cx + 1, 29, 5, 3, boot);
    // celana
    g.rect(cx - 4, 20, 9, 5, short);
    // badan
    g.poly([[cx - 4, 12], [cx + 5, 12], [cx + 5.5, 21], [cx - 4.5, 21]], shirt);
    // kepala
    g.ellipse(cx + 0.5, 8, 4.2, 4.4, skin);
    g.rect(cx - 3, 6, 3, 2, hair);
    g.px(cx + 3, 8, 0); g.px(cx + 3, 8, eye); g.px(cx + 3, 9, eye);
    // topi jerami
    g.ellipse(cx, 5, 8, 2.1, hat);
    g.ellipse(cx, 3.4, 4.6, 3.2, hat);
    g.rect(cx - 4, 4, 9, 1, band);
    // lengan
    let hand;
    if (pose === 'idle') { g.line(cx + 3, 14, cx + 7, 17, skin, 2); g.line(cx + 7, 17, cx + 9, 17, skin, 2); hand = [cx + 9, 17]; }
    else if (pose === 'cast') { g.line(cx + 3, 13, cx + 5, 8, skin, 2); g.line(cx + 5, 8, cx + 8, 6, skin, 2); hand = [cx + 8, 6]; }
    else { g.line(cx + 3, 14, cx + 6, 16, skin, 2); g.line(cx + 6, 16, cx + 9, 15, skin, 2); hand = [cx + 9, 15]; }
    g.line(cx - 4, 14, cx - 5, 18, skin, 2);
    g.meta.hand = hand;
    return g;
  }
  const anglerCache = {};
  PA.angler = function (pose) {
    if (!anglerCache[pose]) {
      const g = buildAngler(pose);
      const res = PA.renderGrid(g, {});
      anglerCache[pose] = { canvas: PA.toCanvas(res.rgba, res.w, res.h), hand: [g.meta.hand[0] + 1, g.meta.hand[1] + 1], w: res.w, h: res.h };
    }
    return anglerCache[pose];
  };

  /* ---------- JORAN: digambar prosedural, skin unik per rod ---------- */
  function rgbS(c) { return c; }
  const rodC = {};
  function rodColors(rod) {
    if (!rodC[rod.id]) {
      const s = rod.skin;
      rodC[rod.id] = { shaft: s.shaft, acc: s.acc, tip: s.tip, reel: s.reel, dark: PA.rgb2hex(makeRamp(s.shaft)[1]), deep: PA.rgb2hex(makeRamp(s.shaft)[0]), hi: PA.rgb2hex(makeRamp(s.shaft)[3]) };
    }
    return rodC[rod.id];
  }
  /* Menggambar joran (tebal, per-skin); mengembalikan titik ujung. o.icon = tanpa halo */
  PA.drawRod = function (ctx, rod, hx, hy, ang, bend, t, len, o) {
    const c = rodColors(rod); o = o || {};
    len = len || 34;
    const pts = [];
    let x = hx, y = hy, a = ang;
    for (let i = 0; i <= len; i++) {
      pts.push([x, y]);
      const k = i / len;
      a = ang + bend * k * k * 1.4;
      x += Math.cos(a); y += Math.sin(a);
    }
    if (o.noDraw) return { x: pts[len][0], y: pts[len][1], pts };
    const P = rod.p, thAt = (k) => (k < 0.35 && P >= 8 ? 3 : k < 0.62 ? 2 : (P >= 6 && k < 0.8 ? 2 : 1)), th = 2;
    const R = (X, Y, col, w, h) => { ctx.fillStyle = col; ctx.fillRect(Math.round(X), Math.round(Y), w || 1, h || 1); };
    // halo berpendar untuk joran kuat
    if (P >= 4 && !o.icon) {
      ctx.globalAlpha = 0.2 + 0.02 * Math.min(6, P - 4) + 0.05 * Math.sin(t * 4);
      pts.forEach(([X, Y], i) => { if (i > len * 0.15) R(X - 1, Y - 1, c.acc, thAt(i / len) + 2, thAt(i / len) + 2); });
      ctx.globalAlpha = 1;
    }
    // garis luar gelap
    pts.forEach(([X, Y], i) => { const w = thAt(i / len); R(X - 1, Y - 1, '#10141c', w + 2, w + 2); });
    pts.forEach(([X, Y], i) => {
      const k = i / len, w = thAt(k);
      let col = k < 0.2 ? c.reel : c.shaft;
      if (k >= 0.2 && i % 6 === 0) col = c.acc;
      R(X, Y, col, w, w);
      if (k >= 0.2 && k < 0.8 && w > 1) R(X, Y, c.hi, w, 1);
      if (w > 1) R(X, Y + w - 1, k < 0.2 ? c.deep : c.dark, w, 1);
    });
    // roda reel
    const r0 = pts[Math.min(len, 5)];
    R(r0[0] - 1, r0[1] + th, '#10141c', 6, 6); R(r0[0], r0[1] + th + 1, c.reel, 4, 4); R(r0[0] + 1, r0[1] + th + 2, c.tip, 2, 2); R(r0[0] + 3, r0[1] + th + 1, c.acc, 1, 1);
    // ujung joran
    const tip = pts[len];
    R(tip[0] - 1, tip[1] - 1, '#10141c', 4, 4); R(tip[0], tip[1], c.tip, 2, 2); R(tip[0], tip[1], '#ffffff', 1, 1);
    // dekor khas per rod (lebih tebal)
    const fx = rod.fx, q = (k) => pts[Math.floor(len * k)];
    if (fx === 'petal') { [0.35, 0.5, 0.65, 0.8].forEach((k, n) => { const p = q(k); R(p[0] - 1, p[1] - 2, '#ffe0ec', 3, 2); R(p[0], p[1] - 3, '#ff9ec0', 2, 2); if (n % 2) R(p[0] - 2, p[1] - 4, '#ffc8dc', 2, 1); }); }
    else if (fx === 'snow') { [0.35, 0.5, 0.65, 0.8, 0.92].forEach((k) => { const p = q(k); R(p[0], p[1] + th + 1, '#e8faff', 2, 3); R(p[0], p[1] + th + 4, '#a8e0f8', 2, 2); }); }
    else if (fx === 'arc') { for (let i = 7; i < len - 1; i += 2) { const p = pts[i], z = (i / 2) % 2 === 0 ? -2 : 2; R(p[0] + z, p[1] - 2, '#fff27a', 2, 2); R(p[0], p[1], '#fffbd0', 1, 1); } }
    else if (fx === 'ember') { [0.4, 0.52, 0.65, 0.78, 0.9].forEach((k, n) => { const p = q(k); R(p[0], p[1] - 2 - ((t * 6 + n) % 3 | 0), n % 2 ? '#ffb040' : '#ff6a2a', 2, 2); }); }
    else if (fx === 'star') { [0.3, 0.45, 0.6, 0.75, 0.9].forEach((k, n) => { const p = q(k); if (Math.sin(t * 3 + n * 2) > -0.2) { R(p[0], p[1] - 3, '#fff6c0', 2, 2); R(p[0] - 2, p[1] - 2, '#c8b8ff', 2, 1); R(p[0] + 2, p[1] - 2, '#c8b8ff', 2, 1); } }); }
    else if (fx === 'void') { for (let i = 5; i < len; i += 3) { const p = pts[i]; R(p[0] - 1, p[1] - 1, ((i + Math.floor(t * 4)) % 8 < 4) ? '#ff3b4e' : '#7a4ad8', 2, 2); } }
    else if (fx === 'bubble') { [0.4, 0.6, 0.8].forEach((k, n) => { const p = q(k); R(p[0] + 1, p[1] - 3 - (((t * 3) + n) % 3 | 0), '#d8f4ff', 2, 2); }); }
    else if (fx === 'foam') { [0.5, 0.7, 0.9].forEach((k) => { const p = q(k); R(p[0], p[1] + th + 1, '#f4fbff', 2, 2); }); }
    else if (fx === 'glint') { const k = ((t * 0.6) % 1); const p = pts[Math.floor(len * (0.2 + k * 0.7))]; R(p[0] - 1, p[1] - 1, '#ffffff', 3, 1); R(p[0], p[1] - 2, '#ffffff', 1, 3); }
    return { x: tip[0], y: tip[1], pts };
  };
  /* ikon rod untuk UI */
  PA.rodIcon = function (rod, size) {
    size = size || 44;
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    PA.drawRod(ctx, rod, 4, size - 7, -0.95, -0.22, 0, size - 8, { icon: true });
    return c;
  };
  const rodURLs = {};
  PA.rodURL = (rod) => rodURLs[rod.id] || (rodURLs[rod.id] = PA.rodIcon(rod).toDataURL());

  /* ikon-ikan kecil berwarna (reel minigame) */
  PA.fishIconCanvas = function (hex) {
    const g = new PA.Grid(12, 7);
    const p = g.part('b', makeRamp(hex), 'vol', { top: 'dark' });
    g.ellipse(7, 3.5, 4.6, 2.9, p);
    g.poly([[3, 3.5], [0.2, 0.5], [0.2, 6.5]], p);
    const e = g.flat('e', '#101018'); g.px(9, 2, e);
    const res = PA.renderGrid(g, {});
    return PA.toCanvas(res.rgba, res.w, res.h);
  };
})();

/* ---------- pelampung: tiap joran punya model sendiri ----------
   'M' = setengah kiri (5 kolom, dicerminkan), selain itu 9 kolom penuh.
   s/a/t/r = warna joran (shaft, aksen, ujung, reel); w putih, k gelap, o garis; R Y G B P pelangi */
(function () {
  const M = (rows) => rows.map((r) => r + r.slice(0, 4).split('').reverse().join(''));
  const B = (PA.BOBBERS = {
    bambu: M(['....t', '...ot', '...os', '...oa', '...os', '...oa', '..oss', '..oss', '...oo', '....r']),
    kayu: ['......a..', '.....a...', '....a....', '..ooooo..', '.ossssso.', '.oaaaaao.', '.ossssso.', '.ossssso.', '..ooooo..', '....r....'],
    besi: M(['...oo', '...o.', '...oo', '..ott', '.otws', '.oaaa', '.osss', '..orr', '...oo', '....r']),
    karang: ['.a..a..a.', '.a..a..a.', '.aa.a.aa.', '..aaaaa..', '...oao...', '..osssso.', '..osttso.', '..osssso.', '...osso..', '....oo...'],
    sakura: M(['..ss.', '.stts', '.sttt', '..sta', '.sttt', '.stts', '..ss.', '....r', '....r']),
    frost: M(['....w', '...ot', '..otw', '.otta', 'otaas', '.otas', '..ota', '...os', '....o', '....r']),
    petir: ['......oo.', '.....oao.', '....oao..', '...oaaao.', '.....oao.', '....oao..', '...ossso.', '..ossssso', '...ooooo.', '.....r...'],
    inferno: M(['....a', '....a', '...aa', '..aat', '.aatt', '.atww', '.sttt', '..sss', '....r', '....r']),
    celestial: M(['....w', '...oa', '...oa', 'oooaa', '.oaat', '..oaa', '..oaa', '.oao.', '.oo..', '....r']),
    hampa: M(['..rrr', '.r...', '..ooo', '.osss', 'oosat', '.osss', '..ooo', '.r...', '..rrr', '....r']),
    wortel: ['.a..a..a.', '..a.a.a..', '...aaa...', '..ooooo..', '..ossso..', '..ottso..', '...oso...', '...oso...', '....o....', '....r....'],
    lidi: M(['.oo..', 'ottot', 'osstt', '.ossc', '..oss', '...os', '....o', '....a', '....a', '....r']).map((r) => r.replace(/c/g, 's')),
    permen: M(['a....', 'aa.oo', 'aaoss', '.aosw', 'aaoss', 'aa.oo', 'a....', '....r', '....r']),
    kucing: M(['s....', 'ss...', 'sasss', 'sssss', 'sskss', 'ssswt', '.swww', '..sss', '....r']),
    kelapa: ['..aaaaa..', '.a..a..a.', 'a...a...a', '..ooooo..', '.ossssso.', '.oskskso.', '.ossssso.', '.ossssso.', '..ooooo..', '....r....'],
    mutiara: M(['...oo', '..oww', '..owt', '...oo', 'a....', 'aaa..', '.asas', '..sss', '....r']),
    lumut: M(['...tt', '..tta', '...tt', '....s', '..ooo', '.oaaa', 'oasaa', '.oooo', '....r']),
    aurora: M(['....w', '....t', '...ot', '..ota', '.otaa', '.oasa', '.osrs', '..orr', '...oo', '....r']),
    jade: M(['a....', '.a...', '..ooo', '.osss', 'oskss', 'ossss', '.ottt', '..oto', '....o', '....r']),
    pelangi: M(['....o', '...oR', '..oRY', '.oRYG', '.oYGB', '.oGBP', '..oBP', '...oo', '....r', '....r']),
    galaksi: ['...ooo...', '..ossso..', '..oswso..', 'a.ossso.a', 'aaaaaaaaa', '..ossso..', '..otsto..', '...ooo...', '....r....', '....r....'],
    raja: M(['....a', 'a...a', 'aa.aa', 'aaaaa', 'aaraa', 'aaaaa', '.ossw', '..ooo', '....r']),
  });
  const FIX = { o: '#10203a', w: '#ffffff', k: '#141a2a', R: '#ff5a5a', Y: '#ffd24a', G: '#5ae07a', B: '#4ab0ff', P: '#b46aff' };
  const cache = {};
  PA.bobberImg = function (rod) {
    let c = cache[rod.id]; if (c) return c;
    const rows = B[rod.id] || B.bambu, sk = rod.skin, pal = Object.assign({ s: sk.shaft, a: sk.acc, t: sk.tip, r: sk.reel }, FIX);
    c = cache[rod.id] = document.createElement('canvas'); c.width = 9; c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((row, y) => { for (let x = 0; x < 9; x++) { const col = pal[row[x]]; if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } } });
    return c;
  };
})();
