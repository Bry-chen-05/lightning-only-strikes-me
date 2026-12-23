/* 天雷只劈我 / Lightning Only Strikes Me — the fight.
 * Pure simulation: no drawing, no sound. N.step(S, dt, input) moves the world
 * and pushes everything worth showing onto S.ev. It also runs headless, which
 * is how the difficulty gets tuned (tools/bots.js).
 *
 * The one idea: lightning only ever strikes you, and it reads the line you
 * flew since the last bolt as a spell. Close a ring and it cages, turn hard and
 * it forks, run straight and it overshoots, fly an eight and it blows up where
 * you crossed. One beat ahead it picks its spot: where you're heading. Be
 * somewhere else when it lands and all of that lands on them.
 *
 * Everybody gets out from under it by flying. The two keys are what you do
 * besides: J is a dash, a shadow, a bell, petals or two dashes, K is what you
 * do to your own line, and both are different for everyone you can be born as.
 *
 * Four worlds, twenty-one realms. A few dozen ghosts and you're through to the
 * next, and every realm gives everybody one new thing with no key of its own.
 * Six times on the way heaven sends for you: a tribulation is you and the
 * lightning and nobody else. It draws one of the four shapes at you; draw the
 * same one back and the bolt goes home.
 * From the second world on you also have to find what heaven and earth have
 * grown for you, and now and then somebody's old manual turns up. Some of those
 * were written by the other side.
 */
/* The shapes, by name: ring, fork, lance, eight. A ghost captain wears the one
 * that undoes it; seal the captain and its whole band goes with it.
 */
(function (root) {
  'use strict';
  const N = (root.NLP = root.NLP || {});
  const TAU = Math.PI * 2, hyp = Math.hypot, exp = Math.exp;
  let rnd = Math.random;
  N.setRandom = (f) => { rnd = f || Math.random; };
  const rr = (a, b) => a + rnd() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* The way up. Mortal, spirit, immortal, divine: twenty-one realms in four worlds, and years enough for each of them. */
  const CAP = [100, 200, 500, 1000, 2000, 5000, 1e4, 3e4, 1e5, 3e5, 1e6, 3e6, 1e7, 3e7, 1e8, 3e8, 1e9, 3e9, 1e10, 3e10, 1e11], TOP = CAP.length;
  /** A number for every realm, straight lines between the points you give. */
  const along = (...P) => CAP.map((_, r) => { let i = 0; while (i < P.length - 2 && r > P[i + 1][0]) i++; const a = P[i], b = P[i + 1]; return a[1] + (b[1] - a[1]) * clamp((r - a[0]) / (b[0] - a[0]), 0, 1); });
  const WORLD = (N.WORLD = [0, 5, 9, 17]);     // the first realm of each world
  N.world = (r) => (r >= 17 ? 3 : r >= 9 ? 2 : r >= 5 ? 1 : 0);
  /** The realms heaven stops you on the way out of, and how many folds of thunder it takes. */
  const FOLDS = (N.FOLDS = { 2: 3, 4: 6, 8: 9, 11: 9, 16: 12, 20: 18 }), TIER = { 2: 0, 4: 1, 8: 2, 11: 3, 16: 4, 20: 5 };
  /** What each realm gives you, in order. The first one is what you're born with. */
  const GIFTS = (N.GIFTS = ['', 'eight', 'pearl', 'soul', 'field', 'rift', 'titan', 'phoenix', 'awe', 'seal', 'tree', 'dragon', 'taiji', 'three', 'trio', 'ground', 'echo', 'armor', 'giant', 'judge', 'tame']);
  /** Has it come to that yet? */
  const has = (N.has = (S, k) => S.realm >= GIFTS.indexOf(k));
  /** What heaven and earth grow, one or two or three to a realm from the second world on. */
  const GEMS = (N.GEMS = ['lingzhi', 'peach', 'lotus', 'ginseng', 'feather', 'star']);
  const gemsFor = (r) => (r < 5 ? 0 : r === 16 || r === 20 ? 3 : FOLDS[r] ? 2 : 1);
  /** The manuals. Rank 0 to 14: five steps, three grades to a step. The last four are the other side's. */
  const BOOKS = (N.BOOKS = ['body', 'devour', 'step', 'swords', 'thunder', 'frost', 'long', 'insight', 'quake']), DARK = (N.DARK = ['blood', 'banner', 'bone', 'defy']);

  /* Every number that decides how the game feels lives here. */
  const CFG = (N.CFG = {
    arena: 50,
    grip: 11, ramp: 0.07,                         // how hard you bite into a turn; how long a key takes to count in full, so letting go of two at once doesn't kink the line
    dashInv: 0.26, buffer: 0.16, catch: 0.24,     // a key pressed this little too early still counts
    bpm: along([0, 92], [4, 100], [8, 104], [16, 111], [20, 116]), beats: 4,   // one bolt every bar
    spot: 2.4, ahead: 0.8, shave: 0.7,            // where it's going to land: a circle this big, most of the way to where you're heading. Get out by less than `shave` and it counts as close
    late: 0.12, perfect: 0.17,                    // seconds around the beat: `late` is spent frozen, with the bolt touching you, and there's still time for J
    trail: 64, step: 0.42, markR: 1.25,           // the line is everything since the last bolt
    loopNear: 1.9, loopPath: 13, loopMin: 10,     // how forgiving closing a ring is
    round: 0.56,                                  // 1 is a perfect circle
    loop2: 9, gap2: 8,                            // the second half of an eight may be sketchier
    gap: 7.2,                                     // a gap up to one dash long, lightning closes by itself
    bend: 1.02, forkR: 8, forkN: 2,               // a corner is this sharp (radians); from each one it jumps this far, to this many
    run: 11, lance: 27, lanceW: 1.7,              // this long a straight run, and the bolt shoots this far past you
    blast: 8,                                     // where an eight crosses itself
    dmg: { line: 1, bolt: 1, fork: 2, ring: 3, lance: 3, eight: 5 },
    mult: [1, 1, 1.5, 2.2, 3],                    // years, by how many different shapes one stroke lands
    start: 84, cap: CAP, mul: CAP.map((v) => v / 100), hit: along([0, 1], [4, 1.4], [9, 1.8], [20, 2.5]), pay: along([0, 1.25], [4, 0.46], [9, 0.26], [20, 0.135]), soft: along([0, 1], [4, 0.6], [20, 0.42]), chief: 5,   // hit, pay and soft are shares of a life, so they mean the same whatever a life is worth
    burn: along([0, 0.8], [4, 1], [20, 1.6]), touch: 3.1, struck: 13, column: 5, kill: 0.42, kill2: 0.009, live: 0.9,
    slowmo: 0.36,
    heat: [0, 0.35, 0.65, 0.9, 1.15, 1.1, 1.35, 1.6, 1.8, 1.75, 1.9, 2.05, 2.2, 2.35, 2.5, 2.65, 2.8, 2.7, 2.85, 3, 3.15],   // how hard each realm leans on you. Everything that grows with the realm grows with this; a new world starts a little easier than the last one ended
    cd: along([0, 1], [4, 0.86], [10, 0.72], [20, 0.56]),   // the less warning there is, the sooner J and K come back
    bar: along([0, 45], [2, 74], [5, 98], [12, 116], [20, 128]), head: 0.35, each: 1.3,   // how much a realm takes: a few dozen ghosts, all the way up. `each`: what a ghost is worth, on average
    signs: along([0, 0], [4, 0.6], [10, 1.1], [20, 1.7]),    // extra signs on a captain, on average
    fold: { dodge: 1, close: 2, answer: 3, burn: 0.4 },      // folds of thunder broken by getting out of the way, by only just getting out, and by drawing heaven's own shape back at it; how fast years go meanwhile
    gem: { r: 1.9, heal: 0.06 }, book: { r: 2, wait: [22, 32], first: 12, stay: 24, dark: 0.3 },
    rift: { r: 9, t: 1.05, dmg: 3 }, titan: { every: 3, r: 8.5, dmg: 3 },
    pearl: { need: 2, r: 8.5, dmg: 3, col: 4.2 },                           // dodges to fill it; how wide it goes off; the bolt that follows a beat later
    soul: { trail: 0.42, reach: 15, dmg: 2, w: 1.7, over: 3.5 },            // its line, next to yours; how far it lunges after a close dodge, how hard, how wide, how far past
    field: { r: 8, t: 4, max: 2, slow: 0.55, tick: 0.45, run: 1.12 },       // your ground: how big, how long, how many; what it does to them, and to you
    snip: 4,                                      // seconds before anything can cut your line again
    loan: 25, debtYears: 15, debtFloor: 45, maxLoans: 3
  });

  /* How much warning you get, realm by realm: it shrinks to next to nothing by the last one. `lock`: beats between the bolt picking its spot and landing on it. `warn`: seconds the circle flashes red. `touch`: how much ghosts hurt. */
  const LEVEL = (N.LEVEL = [
    { id: 'easy', lock: along([0, 1], [4, 0.94], [20, 0.80]), warn: along([0, 0.5], [4, 0.4], [20, 0.1]), show: true, touch: 0.8, heal: 0.5, twin: 6, fast: 1, more: 0 },
    { id: 'mid', lock: along([0, 0.9], [4, 0.86], [20, 0.71]), warn: along([0, 0.2], [20, 0.04]), show: true, touch: 0.9, heal: 0.4, twin: 6, fast: 1, more: 0 },
    { id: 'hard', lock: along([0, 0.7], [20, 0.56]), warn: along([0, 0], [20, 0]), show: false, touch: 1.1, heal: 0.3, twin: 5, fast: 1.03, more: 0.1 },   // nothing on the ground at all: you go by the beat
    { id: 'defy', lock: along([0, 0.62], [20, 0.51]), warn: along([0, 0], [20, 0]), show: false, touch: 1.25, heal: 0.2, twin: 3, fast: 1.08, more: 0.35 },   // and every third bar the bolt comes twice
    { id: 'doom', lock: along([0, 0.55], [20, 0.46]), warn: along([0, 0], [20, 0]), show: false, touch: 1.45, heal: 0.1, twin: 2, fast: 1.14, more: 0.7, stern: true }   // every other bar, shears from the first realm on, and nobody lends you a year
  ]);
  N.level = function (S, i) { S.level = LEVEL[i] ? i : 0; const L = LEVEL[S.tut ? 0 : S.level]; S.D = Object.assign({}, L, { lock: L.lock[S.realm], warn: L.warn[S.realm] }); }; // the first lessons are always the easy way

  /* Who you can be born as: how fast, how many years more or less to start with, how soon J and K come back, and the numbers behind them. */
  const HERO = (N.HERO = {
    sword: { speed: 15, years: 8, jcd: 1.4, kcd: 3.4, len: 7.2, time: 0.13, passes: 3, toll: 1.3 },   // J a dash; K a sword that rides your line home, again and again if you catch it
    shade: { speed: 15.3, years: 3, jcd: 1.75, kcd: 2.3, len: 6.6, lure: 2, toll: 1 },               // J steps out of your shadow; K steps back into it, and the line snaps shut behind you
    bell: { speed: 14.5, years: 6, jcd: 1.3, kcd: 9.5, parry: 0.36, gong: 4.4, dome: 2.8, toll: 3.2 },   // J takes the bolt on a bell; K is a bigger bell
    bloom: { speed: 15, years: 0, jcd: 1.8, kcd: 6.2, mist: 0.55, sip: 1 },               // J comes apart in petals; K drinks whoever is on the line, and the line stays drawn for the bolt
    storm: { speed: 15.3, years: 4, jcd: 1.5, kcd: 0, len: 5.4, time: 0.11, cost: 0.9, bolt: 3.8, call: 1.7 },   // J twice in a row; K pays for one more bolt, right now, and that one gives back half as much again
    fiend: { speed: 17.2, years: 4, jcd: 1.35, kcd: 6.5, len: 8.6, time: 0.15, thirst: 2.3, feast: 1.15, river: 2.8, toll: 1 }   // the other side. Faster than anyone, and it runs out faster too. J cuts through whoever is in the way and drinks; K turns the line into a river of blood, and later on what drowns in it gets up again on your side
  });
  N.HEROES = Object.keys(HERO);

  const KIND = (N.KIND = [
    { id: 'imp', hp: 1, r: 0.5, v: [5.2, 6.8], w: 1, hit: 1 },
    { id: 'lancer', hp: 1, r: 0.55, v: [6.2, 7], w: 2, hit: 1.5 },
    { id: 'brute', hp: 3, r: 1.05, v: [3.9, 4.4], w: 5, hit: 2 },
    { id: 'lamp', hp: 1, r: 0.55, v: [6, 6.6], w: 2, hit: 1 },
    { id: 'core', hp: 99, r: 1.5, v: [2, 2], w: 0, hit: 2 },   // these two only come apart for the right shape
    { id: 'chief', hp: 99, r: 1.05, v: [3.7, 4.1], w: 6, hit: 2 }
  ]);
  const UP = (N.UP = { net: 2, after: 2, crush: 1, branch: 2, coil: 1, seed: 1, pierce: 2, tri: 2, back: 1, tide: 1, bloom: 2, combo: 2, wind: 2, live: 2, eat: 2, ward: 1, cut: 1, relay: 2, decoy: 1, quick: 2, gong: 2, shell: 2, drift: 2, nectar: 2, third: 1, cheap: 2, fang: 2, legion: 2, pearl: 2, soul: 2, field: 2, rift: 2, titan: 2 });
  /** Which shape each one belongs to. The rest are yours whatever you fly. */
  N.UPOF = { net: 'ring', after: 'ring', crush: 'ring', branch: 'fork', coil: 'fork', seed: 'fork', pierce: 'lance', tri: 'lance', back: 'lance', tide: 'eight', bloom: 'eight' };
  /** And these only mean something to one of the five: the first is about J, the second about K. */
  N.HEROUP = { sword: ['cut', 'relay'], shade: ['decoy', 'quick'], bell: ['gong', 'shell'], bloom: ['drift', 'nectar'], storm: ['third', 'cheap'], fiend: ['fang', 'legion'] };
  /** The gifts you can make more of, and the realm they come with. Nobody can pick these before they have the gift. */
  const GIFT = (N.GIFT = { pearl: 2, soul: 3, field: 4, rift: 5, titan: 6 });
  const OWN = {}; N.HEROES.forEach((h) => N.HEROUP[h].forEach((k) => { OWN[k] = h; })); N.ownerOf = (k) => OWN[k];
  const SHAPES = (N.SHAPES = ['ring', 'fork', 'lance', 'eight']);
  /** Which shapes are about: three to begin with, the eight once you're worth it, and any you found by yourself. */
  N.open = (S) => SHAPES.filter((k) => k !== 'eight' || S.realm > 0 || S.known.includes(k));

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  N.rng = rng;

  /** Peaks poking through the clouds: scenery you have to fly around. */
  N.peaks = function (seed) {
    const r = rng(seed * 977 + 5), out = []; let tries = 0;
    while (out.length < 10 && tries++ < 500) {
      const a = r() * TAU, d = 13 + r() * 33, q = { x: Math.cos(a) * d, z: Math.sin(a) * d, r: 1.7 + r() * 1.7, h: 3.4 + r() * 5.5, s: r() * 9, v: Math.floor(r() * 3) };
      if (out.every((o) => hyp(o.x - q.x, o.z - q.z) > o.r + q.r + 9)) out.push(q);
    }
    return out;
  };

  function ev(S, t, o) { S.ev.push(Object.assign({}, o, { t })); } // always a copy, so an event can carry a live object

  function recalc(S) {
    const u = (k) => S.up[k] || 0, h = HERO[S.hero], bk = (k) => (S.arts[k] === undefined ? -1 : S.arts[k] / 14), by = (k, a, b) => (S.arts[k] === undefined ? 0 : a + (b - a) * bk(k)), cd = CFG.cd[S.realm] * (1 - by('step', 0.08, 0.3));   // by: what a manual does at its lowest rank and at its highest
    S.stat = {
      jcd: h.jcd * cd, kcd: (h.kcd * Math.pow(0.7, u('quick')) * Math.pow(0.85, u('nectar')) - 0.8 * u('relay')) * cd, dashes: (S.hero === 'storm' ? 2 : 1) + u('third'), cut: u('cut'), passes: (h.passes || 0) + u('relay'), lure: (h.lure || 0) + u('decoy'), decoy: u('decoy'),
      gongR: (h.gong || 0) + 1.6 * u('gong'), gongD: 1 + u('gong'), dome: (h.dome || 0) + 1.1 * u('shell'), mist: (h.mist || 0) + 0.22 * u('drift'), drift: u('drift'), sip: (h.sip || 0) * (1 + 0.25 * u('nectar')), cost: (h.cost || 0) * Math.pow(0.6, u('cheap')) * cd,
      speed: h.speed * (1 + 0.12 * u('wind') + by('step', 0.04, 0.14)), trail: CFG.trail, net: u('net'), after: u('after'), crush: u('crush'),
      fork: CFG.forkN + 2 * u('branch'), coil: u('coil'), seed: u('seed'), lance: CFG.lance * (1 + 0.5 * u('pierce')), lanceW: CFG.lanceW + 0.5 * u('pierce'), beams: 1 + 2 * u('tri'), back: u('back'),
      blast: CFG.blast + 2.5 * u('tide'), tide: u('tide'), bloom: u('bloom'), combo: u('combo'),
      live: CFG.live + 0.8 * u('live'), fang: 1 + u('fang'), river: (h.river || 0) + 0.7 * u('legion'), kin: S.hero === 'fiend' && S.realm >= 4 ? 2 + Math.floor((S.realm - 4) / 4) + 2 * u('legion') : 0, eat: (h.feast || 1) * (1 + 0.25 * u('eat') + by('devour', 0.15, 0.7) + by('blood', 0.35, 1.1)) * (S.dark ? 1.25 : 1), ward: u('ward'), bolt: (h.bolt || 3) + 0.9 * u('cheap'),
      pearlR: CFG.pearl.r + 1.8 * u('pearl'), pearlD: CFG.pearl.dmg + u('pearl'), pearlN: 1 + u('pearl'), soulT: CFG.trail * (CFG.soul.trail + 0.22 * u('soul')), soulD: CFG.soul.dmg + u('soul'), soulB: u('soul'), fieldR: CFG.field.r + 1.6 * u('field'), fieldT: CFG.field.t + 1.2 * u('field'), fieldY: 0.25 * u('field'),
      riftR: CFG.rift.r + 2 * u('rift'), riftD: CFG.rift.dmg + u('rift'), titanR: CFG.titan.r + 1.6 * u('titan'), titanN: has(S, 'giant') ? 1 : Math.max(1, CFG.titan.every - u('titan')),
      armour: 1 - by('body', 0.12, 0.5), xp: 1 + by('insight', 0.1, 0.45), age: (1 - by('long', 0.15, 0.55)) * (1 + by('blood', 0.2, 0.35)), swords: Math.round(by('swords', 1, 6)), swordT: 2.6 - 1.3 * Math.max(0, bk('swords')), swordD: 1 + Math.round(by('swords', 0, 2)), after5: Math.round(by('thunder', 1, 6)),
      frost: by('frost', 5, 9.5), cold: 1 - by('frost', 0.35, 0.65), quakeR: by('quake', 4, 7.5), quakeT: 5 - 2 * Math.max(0, bk('quake')), wraiths: Math.round(by('banner', 3, 12)), bone: by('bone', 0.18, 0.55), boneR: 2.2 + by('bone', 0, 1.8), harsh: S.arts.defy === undefined ? 0 : 1 + Math.floor(S.arts.defy / 7)
    };
  }
  function bpm(S) { return CFG.bpm[S.realm] + S.hot * 6; }
  const heat = (S) => CFG.heat[S.realm], LAST = CFG.cap.length - 1; N.LAST = LAST;

  /** A clean stroke. */
  function pen() { return { corners: [], cand: null, told: {} }; }
  function wipe(S) { S.trail = []; S.fresh = 0; if (S.soul) S.soul.trail = []; S.loops = []; S.pen = pen(); S.read = null; }

  N.newGame = function (meta) {
    meta = meta || {};
    const S = {
      meta, hero: HERO[meta.hero] ? meta.hero : 'sword', ev: [], phase: 'play', t: 0, real: 0, beat: 0, bps: CFG.bpm[0] / 60, fk: 0, slow: 0, mag: 0, hold: 0, ease: 0, dis: null, tut: null,
      realm: 0, rt: 0, arts: {}, dark: 0, gems: null, book: null, bookT: CFG.book.first, folds: null, verse: null, rifts: [], titan: null, titanN: 0, dragon: null, reborn: -1, river: null, kin: [], kinT: 0, zapB: 0, swordT: 1, quakeT: 2, wrT: 0, pops: [], shaken: 0, years: Math.max(CFG.start - CFG.debtFloor, CFG.start + HERO[HERO[meta.hero] ? meta.hero : 'sword'].years - CFG.debtYears * (meta.debt || 0)), cap: CFG.cap[0], bank: 0, bankT: 0, bankV: 0,
      loans: 0, hot: Math.min(2, meta.debt || 0), up: Object.assign({}, meta.up), stat: null, lv: 0, notch: 0, pending: 0, chooseT: 0, offer: null,
      kills: 0, best: 0, flow: 0, bestFlow: 0, n: 0, bar: 0, barNeed: CFG.bar[0], full: false, riseT: 0,
      p: { x: 0, z: 0, vx: 0, vz: 0, ax: 0, az: -1, hx: 0, hz: -1, turn: 0, buf: 0, dt: 0, dx: 0, dz: -1, ch: 1, cdT: 0, kbuf: 0, kT: 0, parry: 0, dome: 0, mist: 0, thread: 0, inv: 0, live: 0, stun: 0, wardT: 0, last: { b: -99, x: 0, z: 0, s: 0 } },
      shade: null, join: null, blade: null,
      trail: [], ts: 0, fresh: 0, loops: [], pen: pen(), read: null, seeds: [], known: (meta.known || []).slice(), guide: null, foes: [], orbs: [], cols: [], peaks: N.peaks(1), strike: null, uid: 1,
      spawn: { acc: 0, wait: 1.4, brute: 42, ring: 60, chief: 5 }, rec: [], recT: 0, ghost: null, land: 1, pearl: { c: 0, on: false }, soul: null, fields: [], cutT: 0, debut: null
    };
    if (meta.ghost && meta.ghost.length > 60) S.ghost = { path: meta.ghost, ox: 0, oz: 0, t: 0, x: meta.ghost[0] / 10, z: meta.ghost[1] / 10, trail: [], ts: 0, on: true, hero: meta.ghostHero || 'sword' };
    if (meta.from) { // straight into a world you've already seen: a card for every one you'd have had on the way
      S.realm = WORLD[meta.from] || 0; S.cap = CAP[S.realm]; S.barNeed = CFG.bar[S.realm]; S.years = S.cap * CFG.start / 100; S.known = SHAPES.slice(); S.peaks = N.peaks(meta.from + 1); S.reborn = S.realm >= 7 ? meta.from : -1;
      for (let i = 0; i < [0, 9, 16, 26][meta.from]; i++) { const o = roll(S); if (!o.length) break; const k = o[Math.floor(rnd() * o.length)]; S.up[k] = (S.up[k] || 0) + 1; S.lv++; } const L = BOOKS.slice(), m = Math.round((S.realm / LAST) * 13); for (let i = 0; i < [0, 2, 4, 6][meta.from]; i++) S.arts[L.splice(Math.floor(rnd() * L.length), 1)[0]] = Math.max(0, m - 1 - i); if (S.realm >= 5) grow(S); S.from = S.realm; // and a few manuals
    }
    if (S.hero === 'fiend') S.dark = 1; // born to it
    recalc(S); S.p.ch = S.stat.dashes; N.level(S, meta.level);
    S.strike = { from: 0, at: 6, led: false };
    return S;
  };

  /* --------------------------------- you ---------------------------- */
  /** Four keys to a direction. Eight ways to point, eased a hair so the line bends instead of snapping. */
  N.wasd = function (q, x, z, dt, out) {
    const r = dt / CFG.ramp, go = (v, to) => { if (v * to < 0) v = 0; return v + clamp(to - v, -r, r); }; q.x = go(q.x, x); q.z = go(q.z, z);
    const h = hyp(q.x, q.z), m = h > 0.001 ? Math.min(1, h * 2.5) / h : 0; out.x = q.x * m; out.z = q.z * m; return out;
  };
  const yawOf = (p) => Math.atan2(p.hx, p.hz);
  /** Put yourself somewhere else at once, but never inside a mountain or off the edge. */
  function land(S, x, z) {
    const p = S.p, d = hyp(x, z), e = CFG.arena - 0.5; if (d > e) { x *= e / d; z *= e / d; }
    if (S.land > 0) S.peaks.forEach((q) => { const dx = x - q.x, dz = z - q.z, L = hyp(dx, dz) || 1, m = (q.r + 0.9) * S.land; if (L < m) { x = q.x + (dx / L) * m; z = q.z + (dz / L) * m; } });
    p.x = x; p.z = z; p.thread = 1; p.inv = Math.max(p.inv, 0.3);
  }
  /** J. Two of them dash, one leaves a shadow, one holds up a bell, one comes apart. */
  function launch(S) {
    const p = S.p, h = HERO[S.hero], st = S.stat; p.buf = 0; p.ch--; if (p.ch === st.dashes - 1) p.cdT = st.jcd; p.dx = p.ax; p.dz = p.az;
    p.last = { b: S.beat, x: p.x, z: p.z, s: S.ts, n: S.n }; ev(S, 'dash', { who: S.hero, x: p.x, z: p.z, dx: p.dx, dz: p.dz });
    if (S.hero === 'shade') { gone(S); S.shade = { x: p.x, z: p.z, yaw: yawOf(p), t: 0, lure: st.lure }; land(S, p.x + p.ax * h.len, p.z + p.az * h.len); p.hx = p.ax; p.hz = p.az; p.vx = p.ax * st.speed; p.vz = p.az * st.speed; }
    else if (S.hero === 'bell') { p.parry = h.parry; p.inv = Math.max(p.inv, h.parry); }
    else if (S.hero === 'bloom') { p.mist = st.mist; p.inv = Math.max(p.inv, st.mist); }
    else { p.dt = h.time; p.inv = Math.max(p.inv, CFG.dashInv); }
  }

  /* K. What each of them can do to the line, or because of it. */
  /** Can K do anything? 'go': yes. 'catch': the sword is all but in your hand. 'busy': it's still out. 'cool': not back yet. 'no': nothing to use it on. */
  N.k = function (S) {
    const p = S.p; if ((S.phase !== 'play' && S.phase !== 'trib') || S.tut) return 'no';
    if (S.blade) { const b = S.blade; return b.pass >= S.stat.passes || b.miss || b.again ? 'busy' : b.home > 0 || eta(S) < CFG.catch ? 'catch' : 'busy'; }
    if (p.kT > 0 || p.dome > 0) return 'cool';
    if (S.hero === 'sword') return S.trail.length > 12 ? 'go' : 'no';
    if (S.hero === 'shade') return S.shade ? 'go' : 'no';
    if (S.hero === 'bloom') return S.marked > 0 || (S.phase === 'trib' && S.trail.length > 20) ? 'go' : 'no'; // nobody to drink from in a tribulation, so it drinks the thunder
    if (S.hero === 'storm') return callAt(S) ? 'go' : 'no';
    if (S.hero === 'fiend') return S.trail.length > 12 ? 'go' : 'no';
    return 'go';
  };
  function ask(S) { // the key went down
    const p = S.p, k = N.k(S); if (k === 'busy') { if (S.blade && !S.blade.again && S.blade.pass < S.stat.passes && !S.blade.miss) { S.blade.miss = true; ev(S, 'fumble', { x: p.x, z: p.z }); } return; }
    if (k === 'no' || (k === 'cool' && (p.kT > 0.2 || p.dome > 0))) { ev(S, 'dud'); return; } p.kbuf = 0.2;
  }
  function second(S, dt) {
    const p = S.p; if (S.blade) ride(S, dt); if (S.shade) { S.shade.t += dt; S.shade.lure -= dt; if (S.shade.t > 8) { gone(S); S.shade = null; } }
    if (p.kbuf <= 0 || S.hold > 0) return; const k = N.k(S); if (k === 'go' || k === 'catch') { p.kbuf = 0; CAST[S.hero](S); } else p.kbuf -= dt;
  }
  const CAST = {
    sword(S) { const b = S.blade; if (b) { b.again = true; gain(S); ev(S, 'catch', { pass: b.pass + 1, x: S.p.x, z: S.p.z }); if (b.home > 0) send(S, b.pass + 1); } else send(S, 1); },
    shade(S) { const p = S.p, q = S.shade, x = p.x, z = p.z; ev(S, 'swap', { x, z, x1: q.x, z1: q.z }); p.last = { b: S.beat, x, z, s: S.ts, n: S.n }; S.shade = { x, z, yaw: yawOf(p), t: 0, lure: S.stat.lure }; land(S, q.x, q.z); p.kT = S.stat.kcd; S.slow = 0.22; },
    bell(S) { const p = S.p; p.dome = S.stat.dome; ev(S, 'dome', { x: p.x, z: p.z }); shock(S, p.x, p.z, 4.5, 1, 'gong'); },
    bloom(S) {
      let y = 0, n = 0; S.foes.forEach((f) => { if (f.dead || !(f.mark || f.loop)) return; const k = (f.sigs ? 5 : f.k === 2 ? 3 : 1) * (f.loop ? 1.5 : 1); y += k; n++; if (!f.sigs) f.dry = 3.2; ev(S, 'sip', { f, k }); });
      y = Math.pow(y, 0.72) * S.stat.sip * CFG.soft[S.realm] * CFG.mul[S.realm] * S.stat.eat; if (S.phase === 'trib') { y = S.cap * 0.035 * S.stat.sip; n = 1; hush(S, S.p.x, S.p.z, 8); } pay(S, y); ev(S, 'drink', { n, y, x: S.p.x, z: S.p.z, trail: S.trail }); S.p.kT = S.stat.kcd;
    },
    fiend(S) { S.river = { P: S.trail.filter((_, i) => i % 2 === 0).map((q) => [q.x, q.z]), t: 0, T: S.stat.river, tick: 0 }; S.p.kT = S.stat.kcd; ev(S, 'river', S.river); if (S.phase === 'trib' && S.stat.kin && S.kin.length < S.stat.kin) spawnKin(S, S.p.x, S.p.z); },
    storm(S) {
      const at = callAt(S), was = S.strike; S.years -= S.stat.cost * CFG.mul[S.realm];
      if (was.at - at < 1.2) { was.from = was.at; was.at += CFG.beats; } // the one that was coming anyway would land right behind it, so it waits a bar
      S.strike = { from: S.beat, at, led: false, called: true, next: was }; ev(S, 'beckon', { x: S.p.x, z: S.p.z, at });
    }
  };
  /** When would a bolt land if you called for one now? On the half beat, with time enough to pick its spot, unless one is nearly on you already. */
  function callAt(S) { const st = S.strike; if (!st || st.called || S.dis || S.years < S.stat.cost * CFG.mul[S.realm] + 1) return 0; const at = Math.ceil((S.beat + S.D.lock + 0.1) * 2) / 2; return st.at - at >= 0.49 ? at : 0; }
  N.callAt = callAt;

  /** The flying sword starts at the far end of your line and comes home along it. */
  function send(S, pass) { const T = S.trail; if (T.length < 2) { S.blade = null; return; } S.blade = { pass, P: T.map((q) => ({ x: q.x, z: q.z, s: q.s })), i: 0, s: T[0].s, x: T[0].x, z: T[0].z, dx: 0, dz: 1, v: 92 + pass * 14, w: 1.15 + pass * 0.45, hit: new Set(), home: 0, again: false, miss: false, n: 0 }; ev(S, 'blade', { pass, x: T[0].x, z: T[0].z }); }
  function eta(S) { const b = S.blade; return Math.max(0, b.P[b.P.length - 1].s - b.s) / (b.v - 15); }
  function ride(S, dt) {
    const b = S.blade, P = b.P, p = S.p;
    if (b.home > 0) { b.x = p.x; b.z = p.z; b.home -= dt; if (b.home <= 0) { p.kT = S.stat.kcd; S.blade = null; ev(S, 'sheathe'); } return; }
    if (dt <= 0) return; { const end = P[P.length - 1].s, T = S.trail, add = []; for (let i = T.length - 1; i >= 0 && T[i].s > end + 0.01; i--) add.push({ x: T[i].x, z: T[i].z, s: T[i].s }); while (add.length) P.push(add.pop()); } // your end of the line keeps moving
    b.s += b.v * dt; let k = 0; const hurts = b.pass > 2 ? 2 : 1;
    while (b.i < P.length && P[b.i].s <= b.s) {
      const q = P[b.i++]; if (b.i > 1) { const a = P[b.i - 2], l = hyp(q.x - a.x, q.z - a.z); if (l > 0.01) { b.dx = (q.x - a.x) / l; b.dz = (q.z - a.z) / l; } } b.x = q.x; b.z = q.z;
      for (const f of S.foes) { if (f.dead || b.hit.has(f) || hyp(f.x - q.x, f.z - q.z) > b.w + f.r * 0.6) continue; b.hit.add(f); if (f.sigs) ev(S, 'block', { f }); else if (hurt(S, f, hurts, 'blade')) { k++; b.n++; } }
    }
    if (S.phase === 'trib') hush(S, b.x, b.z, b.w + 1); reap(S, k * (1.5 + b.pass * 0.5)); if (b.i < P.length) return; b.x = p.x; b.z = p.z;
    if (b.again) { send(S, b.pass + 1); return; }
    if (b.pass >= S.stat.passes && b.pass > 1) { shock(S, p.x, p.z, 5.6, 2, 'blade'); p.kT = S.stat.kcd; S.blade = null; ev(S, 'flourish', { x: p.x, z: p.z }); if (S.phase === 'trib') fold(S, 1, null, p.x, p.z); return; }
    b.home = b.miss ? 0.001 : 0.17; ev(S, 'home', { pass: b.pass });
  }
  /** Shove everything back, and hurt what can be hurt. */
  function shock(S, x, z, r, dmg, how) {
    let k = 0; S.foes.forEach((f) => { const dx = f.x - x, dz = f.z - z, d = hyp(dx, dz) || 1; if (f.dead || f.sigs || d > r + f.r) return; const v = 17 * (1 - 0.5 * d / r) * (f.k === 2 ? 0.45 : 1); f.kx += (dx / d) * v; f.kz += (dz / d) * v; if (hurt(S, f, dmg, how)) k++; });
    if (S.phase === 'trib') hush(S, x, z, r); ev(S, 'shock', { x, z, r, how, n: k }); reap(S, k); return k;
  }
  /** In a tribulation there's nobody to hit, so whatever you let off knocks heaven's lightning out of the air instead. */
  function hush(S, x, z, r) { S.cols = S.cols.filter((c) => { if (c.mine || hyp(c.x - x, c.z - z) > r + c.r * 0.5) return true; ev(S, 'fizzle', { x: c.x, z: c.z }); return false; }); }
  const worthy = (S) => CFG.pay[S.realm] * CFG.mul[S.realm];
  /** One of theirs, now one of yours. */
  function spawnKin(S, x, z) { S.kin.push({ x, z, vx: 0, vz: 0, t: 0, cd: 0, yaw: 0, i: S.uid++ }); ev(S, 'kin', { x, z }); }
  /** Years for the ones that just came apart without a bolt. */
  function reap(S, k) { if (!k) return; pay(S, k * CFG.kill * S.stat.eat * worthy(S)); S.foes = S.foes.filter((f) => !f.dead); }
  /** Something ran into the bell while it was up. */
  function clang(S, bolt) { const p = S.p, r = S.stat.gongR + (bolt ? 1 : 0); p.parry = 0; p.ch = S.stat.dashes; p.inv = Math.max(p.inv, 0.4); ev(S, 'clang', { x: p.x, z: p.z, r, bolt: !!bolt }); if (bolt) shove(S, r, 13); else { if (S.hold < 0.055) S.hold = 0.055; shock(S, p.x, p.z, r, S.stat.gongD, 'gong'); } }
  /** The shadow you left has had enough. */
  function gone(S) { const q = S.shade; if (!q) return; ev(S, 'gone', { x: q.x, z: q.z, boom: S.stat.decoy }); if (S.stat.decoy) shock(S, q.x, q.z, 4.6, 2, 'gong'); }
  /** If you stepped back into your shadow now, would the line close, and round how many? */
  function joined(S) {
    const q = S.shade, T = S.trail, p = S.p, n = T.length; if (!q || n < 20) return null; let i = S.fresh; const from = Math.min(n - 1, i + 40); let b = -1, bd = 2.4; for (; i < from; i++) { const d = hyp(T[i].x - q.x, T[i].z - q.z); if (d < bd) { bd = d; b = i; } }
    if (b < 0) return null; const P = T.slice(b).map((o) => [o.x, o.z]); P.push([p.x, p.z]); let A = 0, per = 0; for (let j = 0; j < P.length; j++) { const a = P[j], c = P[(j + 1) % P.length]; A += a[0] * c[1] - c[0] * a[1]; per += hyp(c[0] - a[0], c[1] - a[1]); } A = Math.abs(A / 2);
    if (A < CFG.loopMin || (4 * Math.PI * A) / (per * per) < CFG.round * 0.7) return null; let k = 0, c = 0; S.foes.forEach((f) => { if (!f.dead && !f.loop && inside(P, f.x, f.z)) { k++; if (f.sigs && f.sigs.includes('ring')) c++; } }); return { P, n: k, c };
  }
  /** Is this a good moment for K? The game uses it to point the key out, the test hands to decide. */
  N.worth = function (S) {
    const k = N.k(S), p = S.p; if (k === 'catch') return 9; if (k !== 'go') return 0;
    if (S.phase === 'trib' && S.hero !== 'storm' && S.hero !== 'shade') return S.hero === 'fiend' ? +(S.kin.length < S.stat.kin || S.cols.length > 6) : S.hero === 'bloom' ? +(S.years + S.bank < S.cap * 0.9) : S.hero === 'sword' ? +(S.trail.length > 40) : +S.cols.some((c) => !c.mine && c.at - S.beat < 0.8 && hyp(c.x - p.x, c.z - p.z) < c.r + 0.5);
    if (S.hero === 'sword') return S.foes.reduce((n, f) => n + (f.mark && !f.sigs && !f.dead ? 1 : 0), 0) / 4;
    if (S.hero === 'shade') { const q = S.shade, dx = q.x - p.x, dz = q.z - p.z, L = hyp(dx, dz); let n = S.join ? S.join.c * 9 + S.join.n : 0; if (L > 7) S.foes.forEach((f) => { if (f.dead || f.mark || f.sigs) return; const u = ((f.x - p.x) * dx + (f.z - p.z) * dz) / (L * L); if (u > 0 && u < 1 && hyp(p.x + dx * u - f.x, p.z + dz * u - f.z) < 1.5) n++; }); return n / 5; }
    if (S.hero === 'fiend') return S.marked / 5;
    if (S.hero === 'bell') return S.foes.reduce((n, f) => n + (!f.dead && !f.loop && hyp(f.x - p.x, f.z - p.z) < 5 ? 1 : 0), 0) / 5;
    if (S.hero === 'bloom') return S.years + S.bank < S.cap * 0.9 ? S.marked / 5 : 0;
    const R = S.read; if (!R) return 0; let n = S.marked; if (R.loop) n += R.loop.n * 1.2; if (R.lance) S.foes.forEach((f) => { if (inBeam(R.lance, f) >= 0) n++; }); if (R.eight) n += 3; S.foes.forEach((f) => { if (f.met && f.met.length) n += 7; }); if (S.verse && R.kinds.includes(S.verse.k)) n += 9; return n / 5;
  };
  function fly(S, dt, dp, inp) {
    const p = S.p, st = S.stat;
    let mx = inp.x || 0, mz = inp.z || 0, mag = hyp(mx, mz);
    if (mag > 0.01) { p.ax = mx / mag; p.az = mz / mag; mag = Math.min(1, mag); } S.mag = mag;
    if (p.stun > 0) { p.stun -= dp; mag *= 0.35; }
    if (p.ch < st.dashes) { p.cdT -= dp; if (p.cdT <= 0) { p.ch++; p.cdT = st.jcd; ev(S, 'ready'); } }
    if (p.kT > 0) { p.kT -= dp; if (p.kT <= 0) { p.kT = 0; ev(S, 'kready'); } }
    p.inv = Math.max(0, p.inv - dp); p.wardT = Math.max(0, p.wardT - dp); p.parry = Math.max(0, p.parry - dp); p.mist = Math.max(0, p.mist - dp);
    if (p.dome > 0) { p.dome -= dp; p.inv = Math.max(p.inv, 0.12); if (p.dome <= 0) { p.dome = 0; p.kT = st.kcd; ev(S, 'domeEnd', { x: p.x, z: p.z }); shock(S, p.x, p.z, 7, 2, 'gong'); } }
    if (p.live > 0) { p.live = Math.max(0, p.live - dp); if (!p.live) ev(S, 'liveEnd'); }
    if (p.buf > 0 && p.dt <= 0 && p.ch > 0 && S.hold <= 0) launch(S);
    if (p.buf > 0) p.buf -= dt;
    if (p.boost > 0) p.boost -= dp; const sp = st.speed * (p.live > 0 ? 1.2 : 1) * (p.boost > 0 ? 1.35 : 1) * (p.mist > 0 ? 1.6 : 1) * (p.parry > 0 ? 0.22 : 1) * (owned(S, p.x, p.z) ? CFG.field.run : 1);
    if (p.dt > 0) {
      const k = Math.min(dp, p.dt), v = HERO[S.hero].len / HERO[S.hero].time;
      p.x += p.dx * v * k; p.z += p.dz * v * k; p.dt -= dp; p.hx = p.dx; p.hz = p.dz; p.turn *= 0.8;
      if (st.cut || S.hero === 'fiend') { const fang = S.hero === 'fiend' ? st.fang : 0; let n = 0; S.foes.forEach((f) => { if (!f.dead && !f.sigs && f.cutBy !== p.last.b && hyp(f.x - p.x, f.z - p.z) < 1.7 + f.r + fang * 0.25) { f.cutBy = p.last.b; if (hurt(S, f, Math.max(1, fang), fang ? 'fang' : 'blade')) n++; } }); reap(S, n * (1 + fang)); if (fang && n) p.cdT -= 0.1 * n; }
      if (p.dt <= 0) { p.dt = 0; p.vx = p.dx * sp * 1.35; p.vz = p.dz * sp * 1.35; }
    } else {
      const k = 1 - exp(-CFG.grip * dp); p.vx += (p.ax * sp * mag - p.vx) * k; p.vz += (p.az * sp * mag - p.vz) * k;
      p.x += p.vx * dp; p.z += p.vz * dp;
      // the blade swings round ahead of the motion, which is what makes a turn feel carved
      if (dp > 0) { const c = p.hx * p.az - p.hz * p.ax, d = p.hx * p.ax + p.hz * p.az, a = Math.atan2(c, d), q = a * (1 - exp(-13 * dp)), cs = Math.cos(q), sn = Math.sin(q), hx = p.hx * cs - p.hz * sn; p.hz = p.hx * sn + p.hz * cs; p.hx = hx; p.turn += (clamp(a * 1.1, -1, 1) * mag - p.turn) * (1 - exp(-9 * dp)); }
    }
    const d = hyp(p.x, p.z);
    if (d > CFG.arena) { const nx = p.x / d, nz = p.z / d, out = p.vx * nx + p.vz * nz; p.x = nx * CFG.arena; p.z = nz * CFG.arena; if (out > 0) { p.vx -= nx * out; p.vz -= nz * out; } }
    if (p.dt <= 0 && S.land > 0) S.peaks.forEach((q) => { const dx = p.x - q.x, dz = p.z - q.z, L = hyp(dx, dz) || 1, m = (q.r + 0.7) * S.land; if (L < m) { p.x = q.x + (dx / L) * m; p.z = q.z + (dz / L) * m; const into = (p.vx * dx + p.vz * dz) / L; if (into < 0) { p.vx -= (dx / L) * into; p.vz -= (dz / L) * into; if (into < -6) ev(S, 'scrape', { x: p.x, z: p.z }); } } });
  }

  /** Lay the line behind you, one short step at a time, and notice when it meets itself. */
  function lay(S, T, x, z, dash, max, mine) {
    let a = T[T.length - 1];
    if (!a) { T.push({ x, z, s: mine ? S.ts : 0, d: 0, c: 0 }); return; }
    let dx = x - a.x, dz = z - a.z, L = hyp(dx, dz);
    if (L > 30 && dash !== 2) { T.length = 0; T.push({ x, z, s: a.s, d: 0, c: 0 }); return; }
    while (L >= CFG.step) {
      const k = CFG.step / L, x1 = a.x + dx * k, z1 = a.z + dz * k; a = { x: x1, z: z1, s: a.s + CFG.step, d: +dash, c: (a.c || 0) + a.x * z1 - x1 * a.z }; T.push(a);
      if (mine) { S.ts = a.s; close(S); bend(S); }
      dx = x - a.x; dz = z - a.z; L = hyp(dx, dz);
    }
    while (T.length > 2 && a.s - T[0].s > max) { T.shift(); if (mine && S.fresh > 0) S.fresh--; }
  }
  function inside(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  /** The ring your line makes if point j joined up with an older bit of it within reach. It has to be round: a U-turn isn't a ring. */
  function shape(S, j, reach) {
    const T = S.trail, h = T[j]; if (!h || h.c === undefined) return null; const again = S.loops.length > 0, path = again ? CFG.loop2 : CFG.loopPath, snap = reach >= CFG.gap, min = CFG.loopMin * (again ? 0.7 : 1), round = snap ? CFG.round : CFG.round * 0.7; if (again && snap) reach = CFG.gap2;
    let hit = -1, best = 0, turn = 1;
    for (let i = S.fresh; i < j; i++) {
      const q = T[i], way = h.s - q.s; if (way < path) break; const g = hyp(h.x - q.x, h.z - q.z); if (g >= reach || q.c === undefined) continue;
      const a = (h.c - q.c + h.x * q.z - q.x * h.z) / 2, A = Math.abs(a), per = way + g; if (A < min || (4 * Math.PI * A) / (per * per) < round || A <= best) continue;
      best = A; hit = i; turn = a > 0 ? 1 : -1; if (!snap) break;
    }
    if (hit < 0) return null; const P = T.slice(hit, j + 1).map((q) => [q.x, q.z]); let cx = 0, cz = 0; P.forEach((a) => { cx += a[0]; cz += a[1]; });
    return { P, A: best, turn, x: cx / P.length, z: cz / P.length, t: 0, s: h.s, n: 0, j };
  }
  function grab(S, L, snap) {
    L.id = S.uid++; S.fresh = L.j; S.loops.push(L); const reach = S.stat.net * 2.2;
    S.foes.forEach((f) => { if (f.dead || f.loop) return; if (inside(L.P, f.x, f.z) || (reach && !f.sigs && L.P.some((q) => hyp(q[0] - f.x, q[1] - f.z) < reach))) { f.loop = L; f.mark = f.mark || 1; f.ms = L.s; L.n++; } });
    ev(S, 'ring', { L, snap: !!snap });
    if (S.stat.crush && !snap) { let k = 0; S.foes.forEach((f) => { if (f.loop === L && !f.dead && !f.sigs && hurt(S, f, 1, 'sword')) k++; }); reap(S, k); }
  }
  function close(S) { const L = shape(S, S.trail.length - 1, S.tut ? 3 : CFG.loopNear); if (L) grab(S, L); }

  /** Did you just turn hard? A corner is a lot of turning in very little room; a circle spreads it out. */
  function bend(S) {
    const T = S.trail, K = 6, i = T.length - 1 - K, q = S.pen; if (i < K) return;
    const ang = (a, b, c) => { const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z; return Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)); };
    const t = ang(T[i - K], T[i], T[i + K]), pre = i >= 2 * K ? ang(T[i - 2 * K], T[i - K], T[i]) : 0, c = q.cand;
    if (t > CFG.bend && pre < 0.62 * t && (!c || t > c.t)) { q.cand = { t, x: T[i].x, z: T[i].z, s: T[i].s }; return; }
    if (!c || (t > 0.8 * c.t && T[i].s - c.s < 1.3)) return;
    q.cand = null; const l = q.corners[q.corners.length - 1]; if (l && c.s - l.s < 2.7) return;
    q.corners.push({ x: c.x, z: c.z, s: c.s }); ev(S, 'corner', { x: c.x, z: c.z, n: q.corners.length }); if (S.stat.seed) { S.seeds.push({ x: c.x, z: c.z, t: 0 }); if (S.seeds.length > 9) S.seeds.shift(); } if (S.stat.coil) { S.p.boost = 0.42; S.p.inv = Math.max(S.p.inv, 0.24); }
  }
  /** How far have you been flying dead straight, and what does that point at? */
  function runUp(S, j) {
    const T = S.trail, h = T[j]; if (!h || j < 14) return null; const a = T[j - 10]; let dx = h.x - a.x, dz = h.z - a.z, L = hyp(dx, dz); if (L < 3.7) return null; dx /= L; dz /= L;
    let i = j, run = 0; while (i > 0 && T[i].d !== 2) { const q = T[i - 1], al = (h.x - q.x) * dx + (h.z - q.z) * dz, la = Math.abs((h.x - q.x) * dz - (h.z - q.z) * dx); if (la > 0.4 + al * 0.07 || al < run - 0.2) break; run = al; i--; }
    if (run < CFG.run) return null; const q = T[i]; dx = h.x - q.x; dz = h.z - q.z; L = hyp(dx, dz); dx /= L; dz /= L;
    // a little help with the aim: lean up to six degrees towards whatever you meant
    let best = 0, bs = 0; S.foes.forEach((f) => { if (f.dead) return; const rx = f.x - h.x, rz = f.z - h.z, d = hyp(rx, rz); if (d < 3 || d > S.stat.lance) return; const o = Math.atan2(dx * rz - dz * rx, dx * rx + dz * rz); if (Math.abs(o) > 0.105) return; const v = (f.sigs && f.sigs.includes('lance') ? 40 : 1) / (4 + Math.abs(o) * 40); if (v > bs) { bs = v; best = o; } });
    if (bs > 1) { const c = Math.cos(best), s = Math.sin(best), t = dx * c - dz * s; dz = dx * s + dz * c; dx = t; }
    const B = []; for (let k = 0; k < S.stat.beams; k++) { const o = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.27, c = Math.cos(o), s = Math.sin(o); B.push({ x: h.x, z: h.z, dx: dx * c - dz * s, dz: dx * s + dz * c }); }
    if (S.stat.back) B.push({ x: q.x, z: q.z, dx: -dx, dz: -dz });
    return { x: h.x, z: h.z, x0: q.x, z0: q.z, dx, dz, run, len: S.stat.lance, w: S.stat.lanceW, B };
  }
  function inBeam(L, f) { for (const b of L.B) { const rx = f.x - b.x, rz = f.z - b.z, al = rx * b.dx + rz * b.dz; if (al > -1 && al < L.len && Math.abs(rx * b.dz - rz * b.dx) < L.w + f.r * 0.7) return al; } return -1; }
  /** From every corner it jumps to whoever is nearest, captains who fear it first. */
  function forks(S, C, n) {
    const used = new Set();
    return C.map((c) => { const near = []; S.foes.forEach((f) => { if (f.dead || used.has(f)) return; const d = hyp(f.x - c.x, f.z - c.z) - f.r; const it = f.sigs && f.sigs.includes('fork'); if (f.sigs && !it) return; if (d < CFG.forkR + (it ? 2 : 0)) near.push({ f, d: d + (f.mark ? 3 : 0) - (it ? 9 : 0) }); }); near.sort((a, b) => a.d - b.d); const to = near.slice(0, n).map((o) => o.f); to.forEach((f) => used.add(f)); return { x: c.x, z: c.z, s: c.s, to }; });
  }
  /** Two rings turned opposite ways make an eight, and it goes off where they cross. */
  function eight(S, O) { let E = null; for (let i = 1; i < O.length; i++) if (O[i].turn !== O[i - 1].turn) { const a = O[i - 1], b = O[i], q = b.P[0]; E = { x: q[0], z: q[1], r: S.stat.blast, a, b, s: b.s }; } return E; }
  function inEight(E, f) { return hyp(f.x - E.x, f.z - E.z) < E.r + f.r * 0.5 || inside(E.a.P, f.x, f.z) || inside(E.b.P, f.x, f.z); }
  /** What would the bolt make of your line if it came down at point j? Shown while you fly, and used when it lands. */
  function read(S, j) {
    const h = S.trail[j], R = { forks: [], lance: null, loop: null, eight: null, kinds: [] }; if (!h) return R;
    const C = S.pen.corners.filter((c) => c.s <= h.s + 0.01); if (C.length > 1) R.forks = forks(S, C, S.stat.fork);
    R.lance = runUp(S, j); R.loop = shape(S, j, CFG.gap); const O = R.loop ? S.loops.concat(R.loop) : S.loops; R.eight = eight(S, O);
    if (O.length) R.kinds.push('ring'); if (R.forks.length) R.kinds.push('fork'); if (R.lance) R.kinds.push('lance'); if (R.eight) R.kinds.push('eight');
    return R;
  }
  /** Which of its signs does this stroke answer? */
  function answers(R, f) {
    return f.sigs.filter((k) => k === 'ring' ? !!f.loop || !!(R.loop && inside(R.loop.P, f.x, f.z)) : k === 'fork' ? R.forks.some((q) => q.to.includes(f)) : k === 'lance' ? !!R.lance && inBeam(R.lance, f) >= 0 : !!R.eight && inEight(R.eight, f));
  }
  /** Keep the reading fresh as you fly, so you can aim the shape and see who it has. */
  function preview(S) {
    S.guide = null; for (const f of S.foes) { f.near = false; if (f.k === 5 && !f.dead && !S.guide && f.sigs.some((k) => !S.known.includes(k))) S.guide = f; }
    if (S.dis || S.phase === 'rise' || S.tut === 'fly' || S.tut === 'dodge') { S.read = null; S.foes.forEach((f) => { f.met = null; }); return; }
    const R = (S.read = read(S, S.trail.length - 1)), q = S.pen; if (S.strike && S.strike.spot && !R.lance && (R.lance = runUp(S, upTo(S, S.strike.s)))) R.kinds.push('lance'); // the run you had when it locked is still yours, however you swerve
    if (R.loop) S.foes.forEach((f) => { if (!f.dead && !f.loop && inside(R.loop.P, f.x, f.z)) { f.near = true; R.loop.n++; } });
    S.join = S.shade && N.k(S) === 'go' ? joined(S) : null;
    R.kinds.forEach((k) => { if (!q.told[k]) { q.told[k] = true; ev(S, 'form', { k, n: Object.keys(q.told).length }); } });
    S.foes.forEach((f) => { if (!f.sigs) return; const m = answers(R, f), had = f.met ? f.met.length : 0; f.met = m; if (m.length > had) ev(S, 'met', { f, k: m[m.length - 1] }); });
    if (R.eight && S.stat.tide) S.foes.forEach((f) => { if (f.sigs || f.dead) return; const dx = R.eight.x - f.x, dz = R.eight.z - f.z, d = hyp(dx, dz); if (d > 1.2 && d < R.eight.r + 5) { f.x += (dx / d) * 5.5 * S.dw; f.z += (dz / d) * 5.5 * S.dw; } });
  }
  /** Thunder left in the ground at your corners, for whoever treads on it. */
  function seeds(S, dt) {
    if (!S.seeds.length) return;
    S.seeds = S.seeds.filter((q) => { q.t += dt; if (q.t > 0.3 && S.foes.some((f) => !f.dead && !f.sigs && hyp(f.x - q.x, f.z - q.z) < 1.4 + f.r)) { S.cols.push({ x: q.x, z: q.z, r: 3, from: S.beat - 0.01, at: S.beat, mine: true }); return false; } return q.t < 14; });
  }

  /* ------------------------------- them ----------------------------- */
  function add(S, k, x, z, o) {
    const K = KIND[k], f = Object.assign({ id: S.uid++, k, x, z, vx: 0, vz: 0, kx: 0, kz: 0, hp: K.hp + (k === 2 ? Math.min(4, Math.ceil(S.realm / 3)) : 0), r: K.r, v: rr(K.v[0], K.v[1]) + heat(S) * 0.3, t: 0, st: 0, sT: rr(0.2, 1.6), lead: rr(0, 0.5), ph: rnd() * TAU, yaw: 0, mark: 0, ms: 0, loop: null, fl: 0, dead: false }, k === 1 && (S.realm >= 3 || S.D.stern) && rnd() < 0.55 ? { keen: true } : null, o); // from the fourth realm some of the lancers carry shears
    S.foes.push(f); return f;
  }
  N.add = add;
  /** Whatever dies counts, and however it died, towards the next realm. */
  function count(S, f) { const w = KIND[f.k].w; f.dead = true; S.kills++; if (!S.tut) S.bar = Math.min(S.barNeed * (1 + CFG.head), S.bar + w * S.stat.xp); return w; }
  function kill(S, f, how) { const w = count(S, f); ev(S, 'kill', { f, how, w }); if (S.stat.bone && how !== 'bone' && S.pops.length < 8 && rnd() < S.stat.bone) S.pops.push({ x: f.x, z: f.z }); }
  /** The sky clears the board. They count too. */
  function sweep(S) { S.foes.forEach((f) => { if (!f.dead) { const w = count(S, f); ev(S, 'sweep', { f, w }); } }); S.foes = []; }
  function hurt(S, f, dmg, how) {
    f.fl = 1; if (f.sigs) return false; f.hp -= dmg;
    if (f.hp > 0) { ev(S, 'hit', { f, how }); return false; }
    kill(S, f, how); return true;
  }
  /** Where each of the band stands: they walk the very shape their captain fears. */
  const WALK = {
    ring: (u, t) => { const a = (u + t * 0.10) * TAU; return [Math.cos(a) * 3.2, Math.sin(a) * 3.2]; },
    eight: (u, t) => { const a = (u + t * 0.09) * TAU; return [Math.sin(a) * 4.6, Math.sin(a * 2) * 2.0]; },
    fork: (u, t) => { const q = ((u + t * 0.05) % 1) * 3, i = Math.floor(q), k = q - i, x = (i === 1 ? 1 - 2 * k : 2 * k - 1) * 3.5; return [x, i === 0 ? -2.7 : i === 2 ? 2.7 : 5.4 * k - 2.7]; },
    lance: (u) => [0, 1.9 + u * 10]
  };
  function chief(S, sigs, x, z, n, o) {
    const p = S.p, c = add(S, 5, x, z, Object.assign({ sigs, max: sigs.length, walk: sigs[0], turn: Math.atan2(z - p.z, x - p.x) - Math.PI / 2, call: Math.ceil(S.beat) + 8, size: n }, o));
    for (let i = 0; i < n; i++) { const w = WALK[c.walk](i / n, 0); add(S, 0, x + w[0], z + w[1], { chief: c, u: i / n, slow: (o && o.slow) || 0 }); }
    ev(S, 'chief', { f: c, k: sigs[0], first: !S.known.includes(sigs[0]) }); return c;
  }
  N.chief = chief;
  /** One captain's turn: hang back, keep facing you, send a few over every bar. */
  function command(S, f, dt, dx, dz, d, v) {
    const far = f.walk === 'lance' ? 18 : 10, k = 1 - exp(-3 * dt), go = v * clamp((d - far) / 4, -0.5, 1), side = v * 0.35 * (f.id % 2 ? 1 : -1);
    f.vx += ((dx / d) * go - (dz / d) * side - f.vx) * k; f.vz += ((dz / d) * go + (dx / d) * side - f.vz) * k; f.x += f.vx * dt; f.z += f.vz * dt;
    S.peaks.forEach((q) => { const ax = f.x - q.x, az = f.z - q.z, L = hyp(ax, az) || 1, m = (q.r + 6) * S.land; if (L < m) { const g = Math.min(m - L, 7 * dt); f.x += (ax / L) * g; f.z += (az / L) * g; } }); // room to fly round him
    const R = hyp(f.x, f.z), e = CFG.arena - 7; if (R > e) { const g = Math.min(R - e, 9 * dt); f.x -= (f.x / R) * g; f.z -= (f.z / R) * g; }
    let a = f.walk === 'lance' ? Math.atan2(-dz, -dx) - Math.PI / 2 - f.turn : 0.16; a -= Math.round(a / TAU) * TAU; f.turn += f.walk === 'lance' ? clamp(a, -0.8 * dt, 0.8 * dt) : a * dt;
    a = Math.atan2(dx, dz) - f.yaw; a -= Math.round(a / TAU) * TAU; f.yaw += a * (1 - exp(-6 * dt));
    if (S.beat < f.call || S.tut) return; f.call += 4; const B = S.foes.filter((q) => q.chief === f && !q.loose && !q.dead && !q.loop); ev(S, 'call', { f });
    for (let i = 0; i < 2 + Math.round(heat(S)) && B.length > 4; i++) B.splice(Math.floor(rnd() * B.length), 1)[0].loose = true;
    if (S.foes.reduce((n, q) => n + (q.chief === f ? 1 : 0), 0) < f.size + 6) for (let i = 0; i < 2; i++) add(S, 0, f.x + rr(-1, 1), f.z + rr(-1, 1), { chief: f, u: rnd() });
  }
  const grid = new Map();
  function mob(S, dt) {
    const p = S.p, F = S.foes; if (dt <= 0) return;
    const frost = S.stat.frost, quick = (1 + heat(S) * 0.075 + Math.min(0.26, S.rt * 0.0018)) * S.D.fast, ground = S.fields.length > 0, lure = S.shade && S.shade.lure > 0 ? S.shade : null;
    grid.clear();
    for (const f of F) { const k = (Math.floor(f.x / 2) + 512) * 1024 + Math.floor(f.z / 2) + 512; f.g = k; const c = grid.get(k); if (c) c.push(f); else grid.set(k, [f]); }
    for (const f of F) {
      f.t += dt; f.fl = Math.max(0, f.fl - dt * 5); if (f.dry > 0) f.dry -= dt;
      if (f.kx || f.kz) { f.x += f.kx * dt; f.z += f.kz * dt; const q = exp(-7 * dt); f.kx *= q; f.kz *= q; if (Math.abs(f.kx) + Math.abs(f.kz) < 0.2) f.kx = f.kz = 0; }
      if (f.awe > 0) { f.awe -= dt; f.vx = f.vz = 0; continue; } // on its knees
      if (f.loop) { // held: the ring won't let go until the bolt comes
        if (S.stat.net) { const dx = f.loop.x - f.x, dz = f.loop.z - f.z, L = hyp(dx, dz); if (L > 1.4) { f.x += (dx / L) * 4 * dt; f.z += (dz / L) * 4 * dt; } }
        f.vx = f.vz = 0; continue;
      }
      const fooled = lure && f.k < 4 && hyp(f.x - lure.x, f.z - lure.z) < 9, to = fooled ? lure : p, pvx = fooled ? 0 : p.vx, pvz = fooled ? 0 : p.vz; // it can't tell you from the shadow you left
      let dx = to.x - f.x, dz = to.z - f.z, d = hyp(dx, dz) || 1, v = f.v * quick * (f.slow || 1) * (f.dry > 0 ? 0.35 : 1) * (frost && !f.sigs && d < frost ? S.stat.cold : 1) * (ground && !f.sigs && owned(S, f.x, f.z) ? CFG.field.slow : 1), wx, wz;
      if (f.k === 1 && f.t > 0.6) {
        f.sT -= dt;
        if (f.st === 0 && d < 13 && f.sT <= 0) { f.st = 1; f.sT = 0.62; ev(S, 'aim', { f }); }
        if (f.st === 1) { const q = 1 - exp(-6 * dt); f.lx = (f.lx || dx / d) + (dx / d - (f.lx || dx / d)) * q; f.lz = (f.lz || dz / d) + (dz / d - (f.lz || dz / d)) * q; v = 0; if (f.sT <= 0) { f.st = 2; f.sT = 0.46; const l = hyp(f.lx, f.lz) || 1; f.lx /= l; f.lz /= l; ev(S, 'lunge', { f }); } }
        else if (f.st === 2) { f.x += f.lx * 29 * dt; f.z += f.lz * 29 * dt; if (f.keen) snip(S, f); f.vx = f.lx * 29; f.vz = f.lz * 29; if (f.sT <= 0) { f.st = 3; f.sT = 0.8; } bound(S, f); f.yaw = Math.atan2(f.lx, f.lz); continue; }
        else if (f.st === 3) { v *= 0.15; if (f.sT <= 0) { f.st = 0; f.sT = rr(0.9, 2.2); f.lx = f.lz = 0; } }
      }
      if (f.k === 5) { command(S, f, dt, dx, dz, d, v); continue; }
      if (f.chief && !f.loose && !f.chief.dead) {
        const c = f.chief, w = WALK[c.walk](f.u, c.t), cs = Math.cos(c.turn), sn = Math.sin(c.turn), ax = c.x + w[0] * cs - w[1] * sn - f.x, az = c.z + w[0] * sn + w[1] * cs - f.z, L = hyp(ax, az) || 1, g = Math.min(10, L * 5), k = 1 - exp(-9 * dt);
        f.vx += ((ax / L) * g - f.vx) * k; f.vz += ((az / L) * g - f.vz) * k; f.x += f.vx * dt; f.z += f.vz * dt; const yaw = c.walk === 'lance' || L < 0.3 ? Math.atan2(dx, dz) : Math.atan2(f.vx, f.vz); let dy = yaw - f.yaw; dy -= Math.round(dy / TAU) * TAU; f.yaw += dy * (1 - exp(-8 * dt)); continue;
      }
      wx = dx + pvx * f.lead; wz = dz + pvz * f.lead; let L = hyp(wx, wz) || 1; wx /= L; wz /= L;
      if (f.k === 3) {
        if (d < 10) { wx = -wx; wz = -wz; } else if (d < 14) { const q = f.ph > Math.PI ? 1 : -1, t = wx; wx = -wz * q; wz = t * q; v *= 0.6; }
        f.sT -= dt; if (f.sT <= 0 && d < 24 && f.t > 1) { f.sT = rr(2.6, 3.6); const T = d / 9, ax = dx + pvx * T * 0.55, az = dz + pvz * T * 0.55, l = hyp(ax, az) || 1; S.orbs.push({ x: f.x, z: f.z, vx: (ax / l) * 9, vz: (az / l) * 9, t: 0 }); ev(S, 'spit', { f }); }
      }
      const wob = Math.sin(f.t * 2.3 + f.ph) * 0.38, ox = wx, k = 1 - exp(-5 * dt); wx -= wz * wob; wz += ox * wob;
      f.vx += (wx * v - f.vx) * k; f.vz += (wz * v - f.vz) * k;
      // elbow room, so a crowd stays a crowd and not a dot
      const gx = Math.floor(f.x / 2), gz = Math.floor(f.z / 2); let sx = 0, sz = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = grid.get((gx + i + 512) * 1024 + gz + j + 512); if (!c) continue; for (const o of c) { if (o === f) continue; const ax = f.x - o.x, az = f.z - o.z, m = (f.r + o.r) * 1.12, q = ax * ax + az * az; if (q < m * m) { const l = Math.sqrt(q) || 0.01, u = (m - l) / l; sx += ax * u; sz += az * u; } } }
      f.x += f.vx * dt + sx * Math.min(0.5, dt * 9); f.z += f.vz * dt + sz * Math.min(0.5, dt * 9);
      bound(S, f);
      const yaw = Math.atan2(dx, dz); let dy = yaw - f.yaw; dy -= Math.round(dy / TAU) * TAU; f.yaw += dy * (1 - exp(-8 * dt));
    }
  }
  function bound(S, f) { if (S.land > 0) S.peaks.forEach((q) => { const dx = f.x - q.x, dz = f.z - q.z, L = hyp(dx, dz) || 1, m = (q.r + f.r) * S.land; if (L < m) { f.x = q.x + (dx / L) * m; f.z = q.z + (dz / L) * m; } }); }

  function markAll(S) {
    const T = S.trail, G = S.ghost && S.ghost.trail, O = S.soul && S.soul.trail, r = CFG.markR; let n = 0;
    for (const f of S.foes) {
      if (f.dead) continue;
      if (!f.mark) {
        const R = r + f.r * 0.5, R2 = R * R;
        for (let i = 0; i < T.length; i++) { const dx = T[i].x - f.x, dz = T[i].z - f.z; if (dx * dx + dz * dz < R2) { f.mark = 1; f.ms = T[i].s; break; } }
        if (!f.mark && G) for (let i = 0; i < G.length; i++) { const dx = G[i].x - f.x, dz = G[i].z - f.z; if (dx * dx + dz * dz < R2) { f.mark = 2; f.ms = G[i].s; break; } }
        if (!f.mark && O) for (let i = 0; i < O.length; i++) { const dx = O[i].x - f.x, dz = O[i].z - f.z; if (dx * dx + dz * dz < R2) { f.mark = 3; f.ms = O[i].s; break; } }
        if (f.mark) ev(S, 'mark', { f, n: S.marked + 1 });
      }
      if (!f.loop) for (const L of S.loops) if (inside(L.P, f.x, f.z)) { f.loop = L; f.mark = f.mark || 1; L.n++; break; }
      if (f.mark) n++;
    }
    S.marked = n;
  }

  /* ------------------------------ the bolt -------------------------- */
  function dashOff(S, st) { return (S.p.last.b - st.at) / S.bps; } // seconds between your dash and the beat
  /** The last realm of all, until heaven sends for you: the lightning goes where you tell it. */
  const tamed = (S) => S.realm === LAST && S.phase === 'play' && !S.tut; N.tamed = tamed;
  /** The middle of the thickest crowd within R. */
  function crowd(S, x, z, R) { const F = S.foes.filter((f) => !f.dead && hyp(f.x - x, f.z - z) < R), step = Math.max(1, Math.floor(F.length / 24)); let b = null, m = 0; for (let i = 0; i < F.length; i += step) { let n = 0; for (const g of F) if (Math.abs(g.x - F[i].x) < 5 && Math.abs(g.z - F[i].z) < 5) n += g.sigs ? 3 : 1; if (n > m) { m = n; b = F[i]; } } return b && { x: b.x, z: b.z, n: m }; }
  /** You're in the circle and it's coming down. Does anything you did stop it? Only the shadow draws it away from wherever you are. */
  function guard(S, st) {
    if (tamed(S)) return 'tame'; const p = S.p, inn = caught(S, st); if (S.hero === 'shade' && S.shade && p.last.b >= st.lockB - 0.12) return 'shade'; if (!inn) return 'out'; if (p.parry > 0) return 'bell'; if (p.mist > 0) return 'mist'; if (p.dt > 0 || ((S.hero === 'sword' || S.hero === 'storm' || S.hero === 'fiend') && dashOff(S, st) > -CFG.dashInv)) return 'dash'; return p.dome > 0 ? 'dome' : S.kin.length && S.t > S.kinT ? 'kin' : ''; // or one of your own steps into it, now and then
  }
  /** Would J do any good right now? A dash or a shadow helps from the moment it locks, petals for as long as they last, a bell only at the very end. */
  N.jay = function (S) { const st = S.strike, h = S.stat; if (S.pend > 0) return true; if (!st || !st.spot || S.dis || S.p.dome > 0 || N.clear(S)) return false; const sec = (st.at - S.beat) / S.bps; return sec < (S.hero === 'bell' ? HERO.bell.parry - 0.04 : S.hero === 'bloom' ? h.mist - 0.04 : 9); };
  /** The last bit of line no further along than s. */
  function upTo(S, s) { let j = S.trail.length - 1; while (j > 0 && S.trail[j].s > s + 0.01) j--; return j; }
  /** Where will you be in t seconds if you leave your hands as they are? */
  N.heading = function (S, t) {
    const p = S.p, h = HERO[S.hero], g = CFG.grip, mag = Math.min(1, S.mag), sp = S.stat.speed * (p.live > 0 ? 1.2 : 1), wx = p.ax * sp * mag, wz = p.az * sp * mag; let x = p.x, z = p.z; if (p.dt > 0) { x += p.dx * (h.len / h.time) * p.dt; z += p.dz * (h.len / h.time) * p.dt; t = Math.max(0, t - p.dt); }
    const k = (1 - exp(-g * t)) / g; return { x: x + wx * t + (p.vx - wx) * k, z: z + wz * t + (p.vz - wz) * k };
  };
  /** How steadily have you been turning, in radians a step of the way? Nothing, unless it's been the same way round for a while: spinning on the spot is no hiding place, but a zigzag is hard to read. */
  function curve(S) {
    const T = S.trail, n = T.length - 1, K = 11; if (n < K * 2 + 4) return 0; const way = (i) => Math.atan2(T[i].z - T[i - 4].z, T[i].x - T[i - 4].x), d = (a, b) => { const q = b - a; return q - Math.round(q / TAU) * TAU; };
    const a = d(way(n - K * 2), way(n - K)), b = d(way(n - K), way(n)); return a * b <= 0 ? 0 : (Math.sign(a) * Math.min(Math.abs(a), Math.abs(b), 1.6)) / (K * CFG.step);
  }
  /** And if you go on turning the way you have been? */
  N.round = function (S, t) { const c = curve(S), p = S.p, v = hyp(p.vx, p.vz), L = v * t; if (Math.abs(c) < 0.07 || p.dt > 0) return null; const a = Math.atan2(p.vz, p.vx); return { x: p.x + (Math.sin(a + c * L) - Math.sin(a)) / c, z: p.z - (Math.cos(a + c * L) - Math.cos(a)) / c }; };
  /** Are you clear of it, if you leave your hands as they are? */
  N.clear = function (S) { const st = S.strike; if (!st || !st.spot || tamed(S)) return true; const t = Math.max(0, (st.at - S.beat) / S.bps), off = (q) => !q || hyp(q.x - st.spot.x, q.z - st.spot.z) > CFG.spot; return off(N.heading(S, t)) && off(N.round(S, t)); };
  const caught = (S, st) => hyp(S.p.x - st.spot.x, S.p.z - st.spot.z) <= CFG.spot;
  /** Where would it land if it picked its spot now, t seconds ahead? */
  N.aim = function (S, t) {
    if (tamed(S)) { const c = crowd(S, S.p.x, S.p.z, 26); if (c) return { x: c.x, z: c.z }; }
    const p = S.p, r = S.tut ? null : N.round(S, t * CFG.ahead), q = N.heading(S, t); let x = r ? r.x : p.x + (q.x - p.x) * CFG.ahead, z = r ? r.z : p.z + (q.z - p.z) * CFG.ahead; const d = hyp(x, z); if (d > CFG.arena) { x *= CFG.arena / d; z *= CFG.arena / d; }
    return { x, z };
  };
  function lock(S, st) { const t = Math.max(0.05, (st.at - S.beat) / S.bps); st.spot = N.aim(S, t); st.s = S.ts; st.lockB = S.beat; ev(S, 'lock', { x: st.spot.x, z: st.spot.z, sec: t, called: !!st.called, show: S.D.show });
  }
  function sky(S) {
    const st = S.strike, p = S.p; if (!st) return;
    const sec = (S.beat - st.at) / S.bps;
    if (S.tut === 'dodge' && !st.spot && st.at - S.beat <= S.D.lock) {
      const by = S.foes.filter((f) => !f.dead && hyp(f.x - p.x, f.z - p.z) < 11).length; if (by < 4 && (S.late0 = (S.late0 || 0) + 1) < 3) { st.at += 4; st.from = st.at - 4; return; } // nobody near enough to show it on yet
      const near = S.foes.filter((f) => !f.dead).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z)); near.slice(0, 8).forEach((f) => { if (!f.mark) { f.mark = 1; f.ms = S.ts; } });
    }
    if (!st.spot && st.at - S.beat <= S.D.lock) { if (st.at - S.beat < S.D.lock * 0.8) { st.at += 1; return; } lock(S, st); } // if the last one is still ringing it waits a beat: you always get the whole warning
    if (S.tut === 'dodge' && sec > -0.06 && !guard(S, st)) { st.at = S.beat + 0.06 * S.bps; return; } // the first one hangs there until you're out
    if (!st.warned && S.D.warn && sec >= -S.D.warn) { st.warned = true; ev(S, 'warn', { x: st.spot.x, z: st.spot.z, sec: S.D.warn, safe: N.clear(S) }); }
    if (sec < 0) return;
    if (guard(S, st)) { strike(S, st); return; }
    // it has reached you: time stops for a blink, and J inside that blink still counts
    if (!st.led) { st.led = true; S.pend = CFG.late; ev(S, 'lead', { x: p.x, z: p.z }); }
  }
  /** The blink. Runs instead of everything else. */
  function blink(S, dt) {
    const p = S.p, st = S.strike; S.pend -= dt; if (!st || !st.spot) { S.pend = 0; return; }
    if (p.buf > 0 && p.ch > 0) { S.pend = 0; launch(S); p.last.b = st.at; strike(S, st); return; }
    if (p.kbuf > 0 && (S.hero === 'shade' || S.hero === 'bell') && N.k(S) === 'go') { p.kbuf = 0; S.pend = 0; CAST[S.hero](S); p.last.b = st.at; strike(S, st); return; } // these two can save you as well
    if (S.pend <= 0) { S.pend = 0; strike(S, st); }
  }
  const PAT = [[4], [4, 4, 2], [4, 4, 2], [4, 4, 2, 4, 2], [4, 2, 4, 4, 2], [4, 2, 4, 2, 4, 4, 2, 2]]; // beats between bolts, for each of the six tribulations
  function strike(S, st) {
    const p = S.p, by = guard(S, st), dodged = !!by, key = dodged && p.last.b >= st.lockB, far = hyp(p.x - st.spot.x, p.z - st.spot.z) - CFG.spot, near = by === 'out' && far < CFG.shave, perfect = by !== 'dome' && (near || (key && dashOff(S, st) >= -CFG.perfect && hyp(p.last.x - st.spot.x, p.last.z - st.spot.z) < CFG.spot)), D = CFG.dmg, plus = perfect ? 1 : 0;
    const kin = by === 'kin', at = by === 'shade' && S.shade ? S.shade : by === 'bell' || by === 'dome' || kin || !dodged ? p : st.spot, x = at.x, z = at.z, s = key ? p.last.s : S.ts, M = new Map(), kinds = new Set(), rung = by === 'bell' || by === 'dome'; let R = null; // it lands where it said it would, unless you hold up a bell or leave it a shadow
    if (dodged) { // it takes the line as it stood when it locked, when you jumped or right now, whichever makes more of it
      const e = S.trail.length - 1, A = read(S, upTo(S, s)), B = read(S, e), C = read(S, upTo(S, st.s)), L = A.loop || B.loop || C.loop; if (L) grab(S, L, true); R = { forks: B.forks, lance: A.lance || B.lance || C.lance, loop: null, eight: eight(S, S.loops) };
    }
    const hit = (f, dmg, at, how) => { if (f.dead) return; if (D[how] > 1) kinds.add(how); const h = M.get(f); if (!h) M.set(f, { f, d: dmg, at, how, sign: null }); else if (dmg > h.d) { h.d = dmg; h.how = how; h.at = Math.min(h.at, at); } };
    for (const f of S.foes) {
      if (f.dead) continue; const q = hyp(f.x - x, f.z - z);
      if (f.mark) hit(f, D.line + plus, f.mark > 1 ? 4 + q * 0.4 : Math.abs(f.ms - s), 'line'); if (q < S.stat.bolt + f.r) hit(f, D.bolt + plus, q * 0.3, 'bolt'); else if (rung && q < S.stat.gongR + 1 + f.r) hit(f, S.stat.gongD + plus, q * 0.3, 'gong');
      if (!R) continue; if (f.loop) hit(f, D.ring + plus, 3 + q * 0.5, 'ring');
      if (R.lance) { const a = inBeam(R.lance, f); if (a >= 0) hit(f, D.lance + plus, a * 0.35, 'lance'); }
      if (R.eight && inEight(R.eight, f)) hit(f, D.eight + plus, 6 + hyp(f.x - R.eight.x, f.z - R.eight.z) * 0.8, 'eight');
    }
    if (R) R.forks.forEach((c) => c.to.forEach((f, i) => hit(f, D.fork + plus, Math.abs(c.s - s) + 2 + i, 'fork')));
    const sprout = []; if (R && has(S, 'tree')) R.forks.forEach((c) => c.to.forEach((f) => { const near = S.foes.filter((q) => !q.dead && !q.sigs && !M.has(q) && hyp(q.x - f.x, q.z - f.z) < 7).sort((a, b) => hyp(a.x - f.x, a.z - f.z) - hyp(b.x - f.x, b.z - f.z)).slice(0, 3); near.forEach((q, i) => { hit(q, D.fork, Math.abs(c.s - s) + 5 + i, 'fork'); sprout.push([f, q]); }); })); // and every branch puts out branches of its own
    let seals = 0; M.forEach((h, f) => { if (!f.sigs) return; h.sign = R ? answers(R, f) : []; if (h.sign.length) { h.how = h.sign[0]; seals++; } h.all = h.sign.length >= f.sigs.length; });
    if (seals) S.foes.forEach((f) => { const h = f.chief && M.get(f.chief); if (h && h.all && !f.dead) { M.delete(f); hit(f, 99, h.at + 2 + hyp(f.x - f.chief.x, f.z - f.chief.z) * 0.6, 'band'); } }); // without him they can't hold together
    const hits = [...M.values()].sort((a, b) => a.at - b.at), n = hits.length, dur = n ? clamp(0.09 + n * 0.0115, 0.12, 0.5) + (seals ? 0.12 : 0) : 0.05, last = n ? Math.max(1, hits[n - 1].at) : 1, K = SHAPES.filter((k) => kinds.has(k));
    hits.forEach((h, i) => { h.at = (0.35 * (h.at / last) + 0.65 * (i / Math.max(1, n - 1 || 1))) * dur; });
    ev(S, 'strike', { x, z, s, by, dodged, perfect, sprout, called: !!st.called, n, seals, kinds: K, R, trail: S.trail, loops: dodged ? S.loops : [], ghost: S.ghost ? S.ghost.trail : null, soul: S.soul ? S.soul.trail : null, dur });
    S.dis = { t: 0, dur, by, pays: st.called ? HERO.storm.call : 1, i: 0, hits, k: 0, seals: 0, kinds: K, perfect, dodged, x, z, mine: owned(S, x, z), R, loops: dodged ? S.loops : [], made: dodged && R ? [R.forks.length ? 'fork' : '', R.lance ? 'lance' : '', R.eight ? 'eight' : '', S.loops.length ? 'ring' : ''].filter(Boolean) : [], L: dodged ? S.loops[S.loops.length - 1] : null }; S.hold = n || !dodged ? 0.075 + (perfect ? 0.025 : 0) + Math.min(0.05, n * 0.002) + (seals ? 0.045 : 0) : 0.03;
    if (S.stat.after && dodged) S.loops.forEach((L) => { for (let i = 1; i <= S.stat.after; i++) S.cols.push({ x: L.x, z: L.z, r: Math.min(7, Math.sqrt(L.A / Math.PI) + 1), from: S.beat, at: S.beat + i, mine: true }); });
    if (S.stat.bloom && R && R.eight) { const E = R.eight, near = S.foes.filter((f) => !f.dead && !f.sigs && !M.has(f)).sort((a, b) => hyp(a.x - E.x, a.z - E.z) - hyp(b.x - E.x, b.z - E.z)).slice(0, 4 * S.stat.bloom); near.forEach((f, i) => S.cols.push({ x: f.x, z: f.z, r: 2.6, from: S.beat, at: S.beat + 0.6 + i * 0.2, mine: true })); }
    wipe(S); if (S.ghost) S.ghost.trail = [];
    if (S.hero === 'shade' && dodged && S.shade && S.shade.t < 1.2) { S.trail.push({ x: S.shade.x, z: S.shade.z, s: S.ts, d: 2, c: 0 }); p.thread = 1; } // the new line starts at the feet of the one who took the bolt
    if (rung) clang(S, true); if (by === 'bell' || by === 'shade') gain(S); // a bolt that rings the bell, or falls for the shadow, leaves some years behind
    if (kin) { const q = S.kin.shift(); S.flow = 0; S.kinT = S.t + 11; ev(S, 'martyr', { x: q.x, z: q.z }); }
    else if (dodged) { S.flow++; S.bestFlow = Math.max(S.bestFlow, S.flow); if (perfect) { p.live = S.stat.live; ev(S, 'live'); } }
    else { S.flow = 0; harm(S, CFG.struck, 'struck'); p.stun = 0.22; }
    if (st.called) { S.strike = st.next; return; } // one you asked for: the next one still comes when it was always going to
    S.n++;
    const pat = S.phase === 'trib' ? PAT[TIER[S.realm]] : S.realm && S.n % S.D.twin === S.D.twin - 1 ? [2] : [CFG.beats];
    const gap = S.tut ? 6 : pat[S.n % pat.length]; S.strike = { from: st.at, at: st.at + gap, led: false };
  }
  /** A right answer burns its sign. True when that was the last one. */
  function burn(S, f, got) {
    got.forEach((k) => { f.sigs = f.sigs.filter((q) => q !== k); if (!S.known.includes(k)) { S.known.push(k); ev(S, 'learn', { k }); } ev(S, 'burn', { f, k, left: f.sigs.length }); });
    f.met = null; f.wear = 0; if (f.sigs.length) { f.walk = f.sigs[0]; f.fl = 1; return false; } return true;
  }
  function discharge(S, dt) {
    const D = S.dis; if (S.hold > 0) return; D.t += dt;
    while (D.i < D.hits.length && D.hits[D.i].at <= D.t) {
      const h = D.hits[D.i++], f = h.f; if (f.dead) continue;
      if (!f.sigs) { if (hurt(S, f, h.d, h.how)) D.k++; continue; }
      if (!h.sign.length) { f.fl = 0.6; ev(S, 'block', { f }); continue; }
      if (burn(S, f, h.sign)) { kill(S, f, 'seal'); D.k++; D.seals++; }
    }
    if (D.i < D.hits.length || D.t < D.dur) return;
    S.foes.forEach((f) => { f.mark = 0; f.loop = null; }); S.foes = S.foes.filter((f) => !f.dead); S.dis = null;
    const n = D.k, many = D.kinds.length, mult = (CFG.mult[many] + (many > 1 ? 0.5 * S.stat.combo + (S.realm ? 0.2 : 0) : 0)) * (D.mine ? 1 + S.stat.fieldY : 1) * D.pays, y = ((CFG.kill * n + CFG.kill2 * n * n) * mult + CFG.chief * D.seals) * S.stat.eat * worthy(S); S.best = Math.max(S.best, n); S.most = Math.max(S.most || 0, many);
    if (n) pay(S, y); ev(S, 'tally', { n, y, kinds: D.kinds, mult, seals: D.seals, perfect: D.perfect, dodged: D.dodged, x: D.x, z: D.z });
    if (S.tut) lesson(S, n); else if (D.dodged) gifts(S, D); if (S.phase === 'trib') verdict(S, D);
  }

  /* ------------------------------- gifts ---------------------------- *
   * What the realms give you, one each. None of it has a key: it all comes
   * of getting out of the way, and of what you drew before you did.
   */
  const live = (S) => S.phase === 'play' || S.phase === 'trib';
  /** Is this spot on ground that's yours just now? */
  function owned(S, x, z) { return S.fields.some((f) => hyp(f.x - x, f.z - z) < f.r); }
  N.owned = owned;
  function gifts(S, D) {
    if (!live(S)) return;
    const made = D.made.length, T = S.phase === 'trib', col = (x, z, r, wait, dmg) => S.cols.push({ x, z, r, from: S.beat, at: S.beat + wait, mine: true, dmg });
    if (has(S, 'pearl')) { // the pearl: full, it goes off where this bolt came down; otherwise it takes a little of it in. A whole shape fills it at once
      const q = S.pearl; if (q.on) { q.on = false; q.c = 0; ev(S, 'pearl', { x: D.x, z: D.z, r: S.stat.pearlR }); shock(S, D.x, D.z, S.stat.pearlR, S.stat.pearlD, 'pearl');
        if (has(S, 'three')) for (let i = 0; i < 2; i++) { const c = crowd(S, D.x, D.z, 24), a = rnd() * TAU, x = c ? c.x : D.x + Math.cos(a) * 9, z = c ? c.z : D.z + Math.sin(a) * 9; ev(S, 'pearl', { x, z, r: S.stat.pearlR * 0.75 }); shock(S, x, z, S.stat.pearlR * 0.75, S.stat.pearlD, 'pearl'); } // three flowers, three pearls: the other two find their own crowd
        for (let i = 0; i < S.stat.pearlN; i++) { const a = rnd() * TAU, d = i ? 3.4 : 0; S.cols.push({ x: D.x + Math.cos(a) * d, z: D.z + Math.sin(a) * d, r: CFG.pearl.col, from: S.beat, at: S.beat + 1 + i * 0.5, mine: true, dmg: 3 }); } }
      else { q.c += made || has(S, 'three') ? CFG.pearl.need : 1; if (q.c >= CFG.pearl.need) { q.on = true; ev(S, 'pearlOn'); } }
    }
    if (S.soul && D.perfect) lunge(S);
    if (has(S, 'field') && (made || has(S, 'ground'))) {
      const L = D.L, x = L ? L.x : D.x, z = L ? L.z : D.z; S.fields.push({ x, z, r: S.stat.fieldR, t: 0, T: S.stat.fieldT, tick: 0 }); while (S.fields.filter((f) => !f.tai).length > CFG.field.max) S.fields.splice(S.fields.findIndex((f) => !f.tai), 1); ev(S, 'field', { x, z, r: S.stat.fieldR });
      if (made > 1) answer(S);
    }
    if (has(S, 'rift') && made && !T) { S.rifts.push({ x: D.x, z: D.z, t: 0, T: CFG.rift.t }); ev(S, 'rift', { x: D.x, z: D.z, r: S.stat.riftR }); } // the sky doesn't quite close behind it
    if (has(S, 'titan') && made && ++S.titanN >= S.stat.titanN && !S.titan) { S.titanN = 0; const c = T ? null : crowd(S, D.x, D.z, 24); S.titan = { x: c ? c.x : D.x, z: c ? c.z : D.z, t: 0, T: 0.62, r: S.stat.titanR }; ev(S, 'titan', S.titan); }
    if (has(S, 'awe') && S.flow % 5 === 0) awe(S);
    if (has(S, 'seal')) D.loops.forEach((L) => { const r = Math.min(8.5, Math.sqrt(L.A / Math.PI) + 2); ev(S, 'seal', { x: L.x, z: L.z, r }); col(L.x, L.z, r, 1.5, 3); });
    if (has(S, 'dragon') && D.R && D.R.lance) { const b = D.R.lance.B[0]; S.dragon = { x: b.x, z: b.z, dx: b.dx, dz: b.dz, t: 0, n: 0, hit: new Set(), P: [] }; ev(S, 'dragon', S.dragon); }
    if (has(S, 'taiji') && D.R && D.R.eight) { const E = D.R.eight; S.fields.push({ x: E.x, z: E.z, r: E.r * 0.95, t: 0, T: 3.4, tick: 0, tai: true }); ev(S, 'taiji', { x: E.x, z: E.z, r: E.r }); }
    if (has(S, 'echo') && made > 1) { const F = S.foes.filter((f) => !f.dead && !f.sigs).sort((a, b) => hyp(a.x - D.x, a.z - D.z) - hyp(b.x - D.x, b.z - D.z)).filter((_, i) => i % 3 === 0).slice(0, 10); ev(S, 'echo', { x: D.x, z: D.z }); F.forEach((f, i) => col(f.x, f.z, 2.8, 1 + i * 0.08, 3)); } // the same bolt, once more
    if (has(S, 'judge')) answer(S);
    if (S.stat.after5) { const F = S.foes.filter((f) => !f.dead && !f.sigs); for (let i = 0; i < S.stat.after5 && F.length; i++) { const f = F.splice(Math.floor(rnd() * F.length), 1)[0]; col(f.x, f.z, 2.3, 0.4 + i * 0.16, 2); } }
  }
  /** Five bolts in a row have missed you, and everyone who saw it goes down on their knees. */
  function awe(S) {
    ev(S, 'awe', { x: S.p.x, z: S.p.z }); let k = 0; S.foes.forEach((f) => { if (f.dead) return; f.awe = f.sigs ? 1.2 : 2.6; if (f.sigs && f.sigs.length && burn(S, f, [f.sigs[0]])) { fell(S, f); k++; } }); if (k) { pay(S, CFG.chief * worthy(S) * S.stat.eat * k); S.foes = S.foes.filter((f) => !f.dead); } if (S.phase === 'trib') fold(S, 1, null, S.p.x, S.p.z);
  }
  /** The captain goes, and his band with him. */
  function fell(S, t) { kill(S, t, 'seal'); if (t.k === 5) S.foes.forEach((f) => { if (f.chief === t && !f.dead) kill(S, f, 'band'); }); }
  /** The spirit cuts through whoever is nearest, and through whoever is behind them. */
  function lunge(S) {
    const T0 = S.soul; [T0].concat(T0.more || []).forEach((q) => pounce(S, q)); if (T0.more) S.foes = S.foes.filter((f) => !f.dead);
  }
  function pounce(S, q) {
    const C = CFG.soul; let t = null, d = C.reach; S.foes.forEach((f) => { if (f.dead || f.sigs) return; const l = hyp(f.x - q.x, f.z - q.z); if (l < d) { d = l; t = f; } }); if (!t) return;
    const dx = (t.x - q.x) / (d || 1), dz = (t.z - q.z) / (d || 1), len = d + C.over, x0 = q.x, z0 = q.z; let k = 0;
    S.foes.forEach((f) => { if (f.dead || f.sigs) return; const rx = f.x - x0, rz = f.z - z0, al = rx * dx + rz * dz; if (al > -1 && al < len + 1 && Math.abs(rx * dz - rz * dx) < C.w + 0.4 * S.stat.soulB + f.r * 0.6 && hurt(S, f, S.stat.soulD, 'soul')) k++; });
    q.x = x0 + dx * len; q.z = z0 + dz * len; q.out = 0.28; ev(S, 'lungeSoul', { x: x0, z: z0, x1: q.x, z1: q.z, n: k }); reap(S, k);
  }
  /** Two shapes in one stroke on your own ground, and the storm turns on its own: the strongest captain takes one he can't shrug off. */
  function answer(S) {
    const p = S.p; let t = null, b = -1; S.foes.forEach((f) => { if (f.dead || !f.sigs) return; const v = f.sigs.length * 20 - hyp(f.x - p.x, f.z - p.z); if (v > b || !t) { b = v; t = f; } }); if (!t) return;
    ev(S, 'answer', { x: t.x, z: t.z }); t.fl = 1; t.wear = (t.wear || 0) + 2; if (t.wear >= 3 && burn(S, t, [t.sigs[0]])) { fell(S, t); pay(S, CFG.chief * worthy(S) * S.stat.eat); S.foes = S.foes.filter((f) => !f.dead); }
  }
  /** Every step: the spirit keeps up, swinging wide on the turns, and your ground bites and fades. */
  function tend(S, dt) {
    const p = S.p; S.cutT = Math.max(0, S.cutT - dt);
    if (has(S, 'soul') && live(S)) {
      const q = S.soul || (S.soul = { x: p.x - p.hx * 3, z: p.z - p.hz * 3, side: 1, out: 0, trail: [], yaw: 0 }); if (dt > 0) {
        if (Math.abs(p.turn) > 0.25) q.want = p.turn > 0 ? 1 : -1; q.side += ((q.want || 1) - q.side) * (1 - exp(-2.2 * dt)); q.out = Math.max(0, q.out - dt);
        const tx = p.x - p.hx * 1.4 + p.hz * q.side * 3.3, tz = p.z - p.hz * 1.4 - p.hx * q.side * 3.3, k = 1 - exp(-(q.out > 0 ? 1.5 : 7.5) * dt), x = q.x + (tx - q.x) * k, z = q.z + (tz - q.z) * k; if (hyp(x - q.x, z - q.z) > 0.01) q.yaw = Math.atan2(x - q.x, z - q.z); q.x = x; q.z = z;
      }
      lay(S, q.trail, q.x, q.z, 0, S.stat.soulT, false);
      if (has(S, 'trio')) { const M = q.more || (q.more = [0, 1].map(() => ({ x: q.x, z: q.z, out: 0, yaw: 0 }))); if (dt > 0) M.forEach((m, i) => { m.out = Math.max(0, m.out - dt); const s = i ? 1 : -1, tx = p.x - p.hx * (i ? 4.2 : 2.6) + p.hz * s * (i ? 1.2 : -3.6) * q.side, tz = p.z - p.hz * (i ? 4.2 : 2.6) - p.hx * s * (i ? 1.2 : -3.6) * q.side, k = 1 - exp(-(m.out > 0 ? 1.5 : 6) * dt), x = m.x + (tx - m.x) * k, z = m.z + (tz - m.z) * k; if (hyp(x - m.x, z - m.z) > 0.01) m.yaw = Math.atan2(x - m.x, z - m.z); m.x = x; m.z = z; }); }
    } else if (S.soul) S.soul = null;
    if (dt <= 0) return; powers(S, dt); if (!S.fields.length) return; let k = 0;
    S.fields = S.fields.filter((f) => {
      f.t += dt; f.tick -= dt; if (f.tai) S.foes.forEach((q) => { if (q.dead || q.sigs) return; const dx = f.x - q.x, dz = f.z - q.z, d = hyp(dx, dz); if (d < f.r + 3 && d > 1) { q.x += ((dx / d) * 4 - (dz / d) * 7) * dt; q.z += ((dz / d) * 4 + (dx / d) * 7) * dt; } }); // black and white, and whoever's in it goes round
      if (f.tick <= 0 && !S.dis) { f.tick = f.tai ? 0.16 : CFG.field.tick; const A = S.foes.filter((q) => !q.dead && !q.sigs && hyp(q.x - f.x, q.z - f.z) < f.r); if (A.length) { const q = A[Math.floor(rnd() * A.length)]; ev(S, 'sear', { x: f.x, z: f.z, f: q }); if (hurt(S, q, 1, 'field')) k++; } }
      return f.t < f.T;
    }); reap(S, k);
  }
  /** Everything that works by itself once you have it: rifts, the giant, the dragon, the armour, and whatever the manuals do. */
  function powers(S, dt) {
    const p = S.p, st = S.stat; let k = 0; const each = (x, z, r, f) => S.foes.forEach((q) => { if (!q.dead && hyp(q.x - x, q.z - z) < r + q.r * 0.6) f(q); });
    S.rifts = S.rifts.filter((q) => { q.t += dt; const u = q.t / q.T; S.foes.forEach((f) => { if (f.dead || f.sigs) return; const dx = q.x - f.x, dz = q.z - f.z, d = hyp(dx, dz); if (d < st.riftR && d > 0.4) { const v = (6 + 12 * u) * (1.15 - d / st.riftR) * dt; f.x += (dx / d) * Math.min(d, v) - (dz / d) * v * 0.6; f.z += (dz / d) * Math.min(d, v) + (dx / d) * v * 0.6; } }); if (q.t < q.T) return true; ev(S, 'crush', { x: q.x, z: q.z, r: 4.4 }); each(q.x, q.z, 4.4, (f) => { if (hurt(S, f, st.riftD, 'rift')) k++; }); return false; });
    if (S.titan) { const T = S.titan; T.t += dt; if (!T.hit && T.t >= T.T) { T.hit = true; ev(S, 'slam', { x: T.x, z: T.z, r: T.r }); let c = null; each(T.x, T.z, T.r, (f) => { if (f.sigs) c = f; }); shock(S, T.x, T.z, T.r, CFG.titan.dmg, 'titan'); if (c && !c.dead) { c.fl = 1; if (burn(S, c, [c.sigs[0]])) { fell(S, c); pay(S, CFG.chief * worthy(S) * st.eat); } } if (S.phase === 'trib') fold(S, 1, null, T.x, T.z); } if (T.t > T.T + 0.7) S.titan = null; }
    if (S.dragon) { // it goes for whoever is nearest, and then for whoever is nearest to that
      const D = S.dragon, v = 46; D.t += dt; let t = null, d = 15; S.foes.forEach((f) => { if (f.dead || f.sigs || D.hit.has(f)) return; const l = hyp(f.x - D.x, f.z - D.z); if (l < d) { d = l; t = f; } }); if (t && D.t > 0.12) { const a = Math.atan2(t.z - D.z, t.x - D.x), b = Math.atan2(D.dz, D.dx); let q = a - b; q -= Math.round(q / TAU) * TAU; const c = b + clamp(q, -15 * dt, 15 * dt); D.dx = Math.cos(c); D.dz = Math.sin(c); }
      D.x += D.dx * v * dt; D.z += D.dz * v * dt; D.P.push(D.x, D.z); if (D.P.length > 90) D.P.splice(0, 2); each(D.x, D.z, 1.5, (f) => { if (f.sigs || D.hit.has(f)) return; D.hit.add(f); if (hurt(S, f, 3, 'dragon')) k++; }); if (D.t > 1.5) S.dragon = null;
    }
    if (S.river) { // whoever's in it can't get out, and what it takes from them it gives to you
      const Q = S.river; Q.t += dt; Q.tick -= dt; if (Q.tick <= 0) { Q.tick = 0.24; let n = 0; if (S.phase === 'trib') { S.cols = S.cols.filter((c) => { if (c.mine || !Q.P.some((q) => hyp(q[0] - c.x, q[1] - c.z) < c.r)) return true; ev(S, 'fizzle', { x: c.x, z: c.z }); return false; }); } S.foes.forEach((f) => { if (f.dead || f.sigs || !Q.P.some((q) => hyp(q[0] - f.x, q[1] - f.z) < 1.5 + f.r * 0.5)) return; f.dry = Math.max(f.dry || 0, 0.5); f.bleed = (f.bleed || 0) + 1; if (f.bleed % 2 === 0 && hurt(S, f, 1, 'river')) { n++; if (S.kin.length < st.kin && rnd() < 0.4) spawnKin(S, f.x, f.z); } }); if (n) { reap(S, n * 1.6); } } if (Q.t >= Q.T) S.river = null;
    }
    if (S.kin.length) S.kin = S.kin.filter((q, i) => { // they go for whoever is near you, and come back when there's nobody
      q.t += dt; q.cd -= dt; while (S.kin.length > 12) return false; let t = null, d = 13; if (S.phase === 'play') S.foes.forEach((f) => { if (f.dead || f.sigs || hyp(f.x - p.x, f.z - p.z) > 17) return; const l = hyp(f.x - q.x, f.z - q.z) + ((f.id + q.i) % 5) * 0.8; if (l < d) { d = l; t = f; } }); const a = (i / S.kin.length) * TAU + S.t * 0.6, tx = t ? t.x : p.x + Math.cos(a) * 3.2, tz = t ? t.z : p.z + Math.sin(a) * 3.2, dx = tx - q.x, dz = tz - q.z, l = hyp(dx, dz) || 1, v = t ? 17 : Math.min(20, l * 5), g = 1 - exp(-8 * dt); q.vx += ((dx / l) * v - q.vx) * g; q.vz += ((dz / l) * v - q.vz) * g; q.x += q.vx * dt; q.z += q.vz * dt; if (l > 0.2) q.yaw = Math.atan2(dx, dz);
      if (t && q.cd <= 0 && hyp(t.x - q.x, t.z - q.z) < 1.3 + t.r) { q.cd = 0.42; ev(S, 'claw', { x: t.x, z: t.z }); if (hurt(S, t, 1 + (S.realm > 11 ? 1 : 0), 'kin')) k++; } return q.t < 16 || S.phase === 'trib';
    });
    const near = (n, r) => S.foes.filter((f) => !f.dead && !f.sigs && hyp(f.x - p.x, f.z - p.z) < r).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z)).slice(0, n);
    if (has(S, 'armor') && Math.floor(S.beat) !== S.zapB && S.phase === 'play') { S.zapB = Math.floor(S.beat); near(3, 8.5).forEach((f) => { ev(S, 'zap', { f }); if (hurt(S, f, 2, 'zap')) k++; }); }
    if (S.phase === 'play' && !S.dis) {
      if (st.swords && (S.swordT -= dt) <= 0) { S.swordT = st.swordT; const F = near(st.swords, 19); if (F.length) ev(S, 'volley', { F: F.map((f) => [f.x, f.z]) }); F.forEach((f) => { if (hurt(S, f, st.swordD, 'swords')) k++; }); }
      if (st.quakeR && (S.quakeT -= dt) <= 0) { const c = crowd(S, p.x, p.z, 20); S.quakeT = c ? st.quakeT : 0.5; if (c) { ev(S, 'quake', { x: c.x, z: c.z, r: st.quakeR }); each(c.x, c.z, st.quakeR, (f) => { if (hurt(S, f, 3, 'quake')) k++; }); } }
      if (st.wraiths && (S.wrT -= dt) <= 0) { S.wrT = 0.3; let n = Math.ceil(st.wraiths / 2.5); each(p.x, p.z, 4, (f) => { if (n > 0 && !f.sigs) { n--; ev(S, 'bite', { f }); if (hurt(S, f, 1, 'wraith')) k++; } }); }
    }
    if (S.pops.length) { const L = S.pops; S.pops = []; L.forEach((q) => { ev(S, 'pyre', { x: q.x, z: q.z, r: st.boneR }); each(q.x, q.z, st.boneR, (f) => { if (!f.sigs && hurt(S, f, 1, 'bone')) k++; }); }); }
    reap(S, k);
  }
  /** Something with a blade went through the old part of your line. What's behind the cut is gone; a ring you've closed is not. */
  function snip(S, f) {
    const T = S.trail; if (S.cutT > 0 || S.dis || S.pend > 0 || T.length < 34) return; const old = T.length - 16; let c = -1; for (let i = Math.max(6, S.fresh); i < old; i++) { const dx = T[i].x - f.x, dz = T[i].z - f.z; if (dx * dx + dz * dz < 0.8) { c = i; break; } } if (c < 0) return;
    const s = T[c].s; ev(S, 'snip', { x: T[c].x, z: T[c].z, trail: T.slice(0, c + 1) }); S.trail = T.slice(c + 1); S.fresh = Math.max(0, S.fresh - c - 1); S.pen.corners = S.pen.corners.filter((q) => q.s > s); S.cutT = CFG.snip;
  }
  /** What your own trick gives back when it comes off: a bell that rings, a shadow that takes the bolt, a sword you catch. */
  function gain(S) { pay(S, HERO[S.hero].toll * CFG.soft[S.realm] * CFG.mul[S.realm]); }
  function pay(S, y) { S.bank += y; S.bankT = 0.32; S.bankV = Math.max(S.bankV, S.bank / 0.55); }

  function harm(S, v, why) {
    const p = S.p; if (p.dome > 0) return; if (S.tut) v *= 0.25; v *= CFG.hit[S.realm] * CFG.mul[S.realm] * S.stat.armour;
    if (S.stat.ward && p.wardT <= 0) { p.wardT = 12; p.inv = 0.8; ev(S, 'ward'); shove(S, 6, 16); return; }
    S.years -= v; p.inv = 0.95; if (S.hold < 0.06) S.hold = 0.06; shove(S, 5, 15); ev(S, 'hurt', { v, why });
  }
  function shove(S, R, f) { const p = S.p; S.foes.forEach((q) => { const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1; if (d < R && !q.sigs) { const k = (f * (1 - d / R) + 6) * (q.k === 2 ? 0.4 : 1); q.kx += (dx / d) * k; q.kz += (dz / d) * k; } }); }

  function touch(S) {
    const p = S.p; let gain = 0;
    for (const f of S.foes) {
      if (f.dead || f.t < 0.3) continue; const d = hyp(f.x - p.x, f.z - p.z);
      if (d > f.r + 0.62) continue;
      if (p.parry > 0 && !f.loop) { clang(S); break; }
      if (p.mist > 0 && S.stat.drift && !f.sigs) f.dry = 2.6;
      if (p.live > 0 || p.dome > 0) { if (f.sigs || (f.ram && f.t - f.ram < 0.35)) continue; f.ram = f.t; const dx = f.x - p.x, dz = f.z - p.z, l = d || 1; f.kx += (dx / l) * 12; f.kz += (dz / l) * 12; if (hurt(S, f, 1, 'ram')) gain++; continue; }
      if (f.loop || f.dry > 0 || p.inv > 0 || p.dt > 0) continue;
      harm(S, CFG.touch * S.D.touch * KIND[f.k].hit, 'touch'); break;
    }
    reap(S, gain);
  }
  function orbs(S, dt) {
    const p = S.p, T = S.trail;
    S.orbs = S.orbs.filter((o) => {
      o.t += dt; o.x += o.vx * dt; o.z += o.vz * dt; if (o.t > 5.5) return false; if (S.fields.length && owned(S, o.x, o.z)) { ev(S, 'fizzle', { x: o.x, z: o.z }); return false; }
      if (o.t > 0.12) for (let i = 0; i < T.length - 3; i++) { const dx = T[i].x - o.x, dz = T[i].z - o.z; if (dx * dx + dz * dz < 0.36) { ev(S, 'fizzle', { x: o.x, z: o.z }); return false; } } // your line stops shots too
      if (hyp(o.x - p.x, o.z - p.z) < 0.85) { if (p.parry > 0) clang(S); if (p.live > 0 || p.dome > 0 || p.mist > 0) { ev(S, 'fizzle', { x: o.x, z: o.z }); return false; } if (p.inv <= 0 && p.dt <= 0) { harm(S, CFG.touch * S.D.touch, 'orb'); return false; } }
      return true;
    });
  }
  function columns(S) {
    const p = S.p;
    S.cols = S.cols.filter((c) => {
      if (!c.mine && S.fields.length && owned(S, c.x, c.z)) { ev(S, 'fizzle', { x: c.x, z: c.z }); return false; } // not here
      if (S.beat < c.at) return true; let k = 0; ev(S, 'col', c);
      S.foes.forEach((f) => { if (!f.dead && !f.sigs && hyp(f.x - c.x, f.z - c.z) < c.r + f.r * 0.6 && hurt(S, f, c.dmg || 2, 'col')) k++; });
      reap(S, k); if (!c.mine && p.parry > 0 && hyp(p.x - c.x, p.z - c.z) < c.r) clang(S);
      if (!c.mine && p.inv <= 0 && p.dt <= 0 && hyp(p.x - c.x, p.z - c.z) < c.r) harm(S, CFG.column, 'col');
      return false;
    });
  }

  /* ------------------------------ director -------------------------- */
  function spot(S, a, d) { // somewhere off screen but still in the valley
    const p = S.p; for (let i = 0; i < 14; i++) { const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (hyp(x, z) < CFG.arena + 5) return [x, z, a]; a += TAU / 7 + rr(-0.2, 0.2); }
    return [p.x * 0.2, p.z * 0.2, a];
  }
  function kindFor(S) {
    const t = S.rt, r = heat(S), u = rnd();
    if (r === 0) return t > 22 && u < 0.1 ? 1 : 0;
    if (u < 0.10 + r * 0.05 + Math.min(0.06, t * 0.0006)) return 1; if (u < 0.17 + r * 0.09 + Math.min(0.08, t * 0.0008)) return 3; return u > 0.965 - r * 0.014 ? 2 : 0;
  }
  /** Send in a captain. New shapes first, one at a time; after that, whatever you didn't just do. */
  function muster(S) {
    const all = N.open(S), fresh = all.filter((k) => !S.known.includes(k) && !(k === 'eight' && S.realm === 0)), ORDER = ['ring', 'lance', 'fork', 'eight']; fresh.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
    const pool = all.filter((k) => k !== S.lastSig && !S.foes.some((f) => f.k === 5 && f.sigs[0] === k)), k0 = fresh[0] || pool[Math.floor(rnd() * pool.length)] || all[0], sigs = [k0]; S.lastSig = k0;
    if (!fresh.length) { let e = CFG.signs[S.realm] + S.D.more; while (rnd() < e && sigs.length < 3) { const q = all.filter((k) => !sigs.includes(k)); sigs.push(q[Math.floor(rnd() * q.length)]); e -= 1; } }
    const s = spot(S, Math.atan2(S.p.vz, S.p.vx) + rr(-1.2, 1.2), 23); chief(S, sigs, s[0], s[1], Math.min(15, 10 + Math.round(heat(S) * 2)));
  }
  function director(S, dt) {
    const q = S.spawn, r = heat(S), t = S.rt, room = Math.min(150, 32 + r * 38 + t * (0.8 + r * 0.5)) - S.foes.length;
    q.acc += dt * (2.6 + r * 3.1 + t * (0.036 + r * 0.03)); q.wait -= dt; q.brute -= dt; q.ring -= dt; q.chief -= dt;
    if (q.chief <= 0) { const n = S.foes.reduce((a, f) => a + (f.k === 5 ? 1 : 0), 0); if (n < Math.min(4, 1 + Math.round(r) + (t > 45 ? 1 : 0)) && (n < 1 || !S.guide)) { muster(S); q.chief = Math.max(6.5, 12 - r * 2 - t * 0.03); } else q.chief = 1.5; }
    if (q.brute <= 0) { q.brute = Math.max(7, 17 - r * 4); const s = spot(S, rnd() * TAU, 27); add(S, 2, s[0], s[1]); }
    if (q.ring <= 0 && room > 10) { q.ring = Math.max(24, 46 - r * 9); const n = Math.round(18 + r * 6); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = S.p.x + Math.cos(a) * 21, z = S.p.z + Math.sin(a) * 21; add(S, 0, x, z, { v: 5 + r * 0.4, lead: 0 }); } ev(S, 'ringed'); }
    if (r > 0 && S.strike && S.n % 3 === 1 && S.colN !== S.n) { S.colN = S.n; const a = rnd() * TAU, d = rr(0, 6); for (let i = 0; i < 1 + Math.round(r); i++) S.cols.push({ x: S.p.x + S.p.vx * 0.5 + Math.cos(a + i * 2.1) * (d + i * 3), z: S.p.z + S.p.vz * 0.5 + Math.sin(a + i * 2.1) * (d + i * 3), r: 2.6, from: S.beat, at: S.beat + 2 }); }
    if (q.wait > 0 || room <= 0) return;
    const n = clamp(Math.round(Math.min(q.acc, room)), 0, Math.round(26 + r * 6)); if (n < 3) return; q.acc -= n; q.wait = rr(0.9, 2);
    const p = S.p, face = Math.atan2(p.vz, p.vx), s = spot(S, face + rr(-1.9, 1.9), rr(26, 29)), a = s[2], shape = rnd();
    for (let i = 0; i < n; i++) {
      let x = s[0], z = s[1];
      if (shape < 0.45) { const b = rnd() * TAU, d = Math.sqrt(rnd()) * (1 + n * 0.16); x += Math.cos(b) * d; z += Math.sin(b) * d; } // pack
      else if (shape < 0.75) { const o = (i - n / 2) * 1.35; x += -Math.sin(a) * o; z += Math.cos(a) * o; } // wall
      else { x += Math.cos(a) * i * 1.25; z += Math.sin(a) * i * 1.25; } // queue
      add(S, kindFor(S), x, z);
    }
  }

  /* ------------------------------ tribulation ----------------------- *
   * You and the lightning, and nobody else. Heaven draws one of the four
   * shapes at you, in columns of thunder, while the bolts keep coming for
   * you as they always have. The way through its shape is that shape: fly
   * it, and the next bolt goes back up where it came from.
   */
  function startTrib(S) {
    const p = S.p, t = TIER[S.realm], n = FOLDS[S.realm] + (S.dark ? 3 : 0), b = Math.ceil(S.beat); S.phase = 'trib'; S.full = false; S.cols = []; S.orbs = []; S.blade = null; S.shade = null; p.kT = 0; S.fields = []; S.rifts = []; S.dragon = S.titan = S.book = S.gems = S.river = null;
    S.folds = { n, left: n, t: 0, x: p.x, z: p.z, tier: t }; S.verse = null; ev(S, 'trib', { n, tier: t }); sweep(S); S.seeds = []; wipe(S); S.eye = t > 3 ? { x: p.x * 0.5, z: p.z * 0.5, nx: b + 17, w: 0 } : null;
    S.strike = { from: S.beat, at: b + 9, led: false }; S.n = 0; S.grace = 2.8; p.inv = 2.8; // time to look around
  }
  /** Some folds of it are gone. The last one opens the sky. */
  function fold(S, n, k, x, z) { const F = S.folds; if (!F || F.left <= 0) return; n = Math.min(n, F.left); F.left -= n; ev(S, 'fold', { n, k, x, z, left: F.left }); }
  function verdict(S, D) {
    const V = S.verse, C = CFG.fold, by = V && D.made.includes(V.k); if (!D.dodged || D.by === 'kin') { S.verse = null; return; }
    fold(S, (by ? C.answer + S.stat.harsh : D.perfect ? C.close : C.dodge), by ? V.k : null, D.x, D.z); if (by) { pay(S, S.cap * 0.03); if (!S.known.includes(V.k)) { S.known.push(V.k); ev(S, 'learn', { k: V.k }); } } if (V && (by || --V.n <= 0)) S.verse = null;
  }
  /** What heaven writes, in steps along the way you're going and to the side of it: where the thunder comes down and when, and the way through. */
  const VERSE = {
    ring: () => { const C = [], P = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; C.push([Math.cos(a) * 8.7, Math.sin(a) * 8.7, 2, 1.5 + (i / 14) * 1.3]); } for (let i = 0; i <= 32; i++) { const a = -Math.PI / 2 + (i / 32) * TAU; P.push([Math.cos(a) * 3.9, Math.sin(a) * 3.9 + 3.9]); } return { C: C.map((c) => [c[0], c[1] + 3.9, c[2], c[3]]), P }; },
    lance: () => { const C = [[-6, 0, 2, 1]], P = []; for (let i = 0; i < 7; i++) [-1, 1].forEach((s) => C.push([-3 + i * 4.3, s * 4.3, 1.9, 1.3 + i * 0.22])); for (let i = 0; i <= 26; i++) P.push([i * 0.95, 0]); return { C, P }; },
    fork: () => { const Q = [[0, 0], [2.2, 6.2], [5.4, -3.4], [8.2, 5.4]], C = [[-3.4, 4.2], [-3, -3.6], [3.6, -7.6], [6.6, 9.6], [9.4, -4], [12.2, 3]], P = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 11; j++) P.push([Q[i][0] + (Q[i + 1][0] - Q[i][0]) * (j / 11), Q[i][1] + (Q[i + 1][1] - Q[i][1]) * (j / 11)]); P.push(Q[3]); return { C: C.map((c, i) => [c[0], c[1], 2.3, 1.5 + i * 0.25]), P }; },
    eight: () => { const r = 2.9, C = [[0, r, 1.1, 1.6], [0, -r, 1.1, 2.1], [7.4, 0, 1.9, 1.5], [-7.4, 0, 1.9, 1.8], [5.8, 8, 1.9, 2], [-5.8, 8, 1.9, 2.2], [5.8, -8, 1.9, 2.4], [-5.8, -8, 1.9, 2.6]], P = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU * 2, one = a < TAU, q = one ? a : a - TAU; P.push([Math.sin(q) * r, one ? (1 - Math.cos(q)) * r : -(1 - Math.cos(q)) * r]); } return { C, P }; }
  };
  function recite(S) {
    const p = S.p, F = S.folds, t = F.tier, all = N.open(S).filter((k) => S.known.includes(k) || k !== 'eight'), pool = all.filter((k) => k !== S.lastSig), k = S.verse ? S.verse.k : pool[Math.floor(rnd() * pool.length)] || all[0]; S.lastSig = k;
    let x = p.x + p.vx * 0.22, z = p.z + p.vz * 0.22, a = hyp(p.vx, p.vz) > 2 ? Math.atan2(p.vz, p.vx) : Math.atan2(p.hz, p.hx); const far = k === 'lance' ? 26 : 9; if (hyp(x + Math.cos(a) * far, z + Math.sin(a) * far) > CFG.arena - 4) a = Math.atan2(-z, -x); // never off the edge
    const R = hyp(x, z), e = CFG.arena - 12; if (R > e && k !== 'lance') { x *= e / R; z *= e / R; }
    const u = Math.cos(a), w = Math.sin(a), at = (al, la) => [x + u * al - w * la, z + w * al + u * la], Q = VERSE[k](), b = S.beat; Q.C.forEach((c) => { const q = at(c[0], c[1]); S.cols.push({ x: q[0], z: q[1], r: c[2], from: b, at: b + c[3] + 0.6, sky: k }); });
    for (let i = 0; i < [0, 0, 1, 1, 2, 3][t] + (S.level > 2 ? 1 : 0); i++) { const h = 0.5 + i * 0.5, o = rnd() * TAU; S.cols.push({ x: p.x + p.vx * h + Math.cos(o) * 2, z: p.z + p.vz * h + Math.sin(o) * 2, r: 2.3, from: b, at: b + 2 + i * 0.6 }); } // and a few that are only meant for you
    const old = S.verse; S.verse = { k, n: old ? old.n : 2, P: Q.P.map((c) => at(c[0], c[1])), x, z, t: 0, first: !old, st: S.strike }; ev(S, 'verse', { k, x, z, first: !old });
  }
  /** Late in the climb the storm has an eye, and it opens: rings of lightning walking outwards, then a wheel of ball lightning. Your line stops the balls, your ground stops both. */
  function open(S) {
    const e = S.eye; e.x += (S.folds.x - e.x) * 0.004; e.z += (S.folds.z - e.z) * 0.004; if (S.beat < e.nx) return; const at = Math.ceil(S.beat) + 2, a = rnd() * TAU; ev(S, 'eye', { x: e.x, z: e.z, w: e.w });
    if (e.w % 2 === 0) for (let j = 0; j < 3; j++) { const R = 4.5 + j * 5.2, n = 5 + j * 4; for (let i = 0; i < n; i++) { const q = a + j * 0.4 + (i / n) * TAU; S.cols.push({ x: e.x + Math.cos(q) * R, z: e.z + Math.sin(q) * R, r: 1.9, from: S.beat, at: at + j }); } }
    else for (let i = 0; i < 14; i++) { const q = a + (i / 14) * TAU, v = i % 2 ? 7.5 : 5.5; S.orbs.push({ x: e.x + Math.cos(q) * 1.5, z: e.z + Math.sin(q) * 1.5, vx: Math.cos(q) * v, vz: Math.sin(q) * v, t: 0, ball: true }); }
    e.w++; e.nx = S.beat + (S.folds.tier > 4 ? 11 : 15);
  }
  function trib(S, dt) {
    const F = S.folds, p = S.p, st = S.strike; F.t += dt; F.x += (p.x - F.x) * dt * 0.5; F.z += (p.z - F.z) * dt * 0.5; S.land = Math.max(0, S.land - dt / 1.4); if (S.eye) open(S); if (S.verse) S.verse.t += dt;
    if (F.left <= 0) { if (!S.dis) over(S); return; }
    if (st && !st.called && !S.dis && !st.spot && F.t > 2.2 && st.at - S.beat > 2.9 && (!S.verse || S.verse.st !== st)) recite(S);
  }
  /** It's over. Some of your years come back, and then the next realm, or the next world, or whatever comes after the last one. */
  function over(S) {
    const last = S.realm === LAST, w = !last && N.world(S.realm + 1) !== N.world(S.realm), y = Math.max(0, Math.min(S.cap - S.years, S.cap * S.D.heal)); S.phase = 'rise'; S.riseT = S.riseN = last ? 4.2 : w ? 4.4 : 2.7; S.heal = y; S.folds.left = 0; S.verse = null; S.fields = []; S.strike = null; S.cols = []; S.orbs = []; S.eye = null; S.blade = null; S.titan = null;
    ev(S, 'rise', { realm: S.realm + 1, world: w, last, heal: y });
  }
  function rise(S, dt) {
    S.p.inv = 1; S.riseT -= dt; S.years = Math.min(S.cap, S.years + (S.heal * dt) / (S.riseN * 0.8)); if (S.riseT > 0) return;
    if (S.realm === LAST) { S.phase = 'won'; ev(S, 'won', { dark: S.dark > 0 }); return; }
    S.phase = 'play'; S.folds = null; S.pending++; S.lv++; S.chooseT = 1.6; S.spawn = { acc: 8, wait: 0.8, brute: 12, ring: 30, chief: 3 }; S.seeds = []; S.shade = null; wipe(S); const b = Math.ceil(S.beat); S.strike = { from: b, at: b + 6, led: false }; S.n = 0; S.bookT = Math.min(S.bookT, 9); up(S, false);
  }
  /** One realm further. You keep the share of a life you had. */
  function up(S, small) {
    const a = S.realm, r = a + 1, k = CAP[r] / CAP[a], was = N.world(a); S.realm = r; S.cap = CAP[r]; S.years *= k; S.bank *= k; S.bankV *= k; if (small) S.years = Math.min(S.cap, S.years + S.cap * S.D.heal * 0.2); S.rt = 0; S.bar = clamp(S.bar - S.barNeed, 0, CFG.bar[r] * CFG.head); S.barNeed = CFG.bar[r]; S.notch = 0; S.full = false; recalc(S); N.level(S, S.level);
    const w = N.world(r) !== was, g = GIFTS[r]; if (GIFT[g]) S.debut = g; if (w) { S.peaks = N.peaks(N.world(r) + 1); S.land = 0; } if (r >= 5) grow(S); ev(S, 'realm', { realm: r, gift: g, small: !!small, world: w });
    if (small) { S.p.inv = Math.max(S.p.inv, 1.1); S.slow = 0.5; const p = S.p; S.orbs = []; shock(S, p.x, p.z, 11, 2, 'up'); shove(S, 20, 22); }
  }

  /* -------------------------- found on the way ---------------------- */
  /** Somewhere you have to fly to, clear of the peaks. */
  function scatter(S, from, to, L) { const p = S.p; let b = null; for (let i = 0; i < 40; i++) { const a = rnd() * TAU, d = rr(from, to), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (hyp(x, z) > CFG.arena - 6) continue; b = [x, z]; if (S.peaks.every((q) => hyp(q.x - x, q.z - z) > q.r + 3) && L.every((q) => hyp(q.x - x, q.z - z) > 14)) return b; } return b || [-p.x * 0.6, -p.z * 0.6]; }
  /** Heaven and earth have grown something with your name on it. */
  function grow(S) { const n = gemsFor(S.realm), G = GEMS.slice(); S.gems = n ? { need: n, got: 0, L: [], all: [] } : null; for (let i = 0; i < n; i++) { const k = G.splice(Math.floor(rnd() * G.length), 1)[0], q = scatter(S, 18, 34, S.gems.L); S.gems.all.push(k); S.gems.L.push({ k, x: q[0], z: q[1], x0: q[0], z0: q[1], a: rnd() * TAU, t: 0, legs: 2.4, nx: 0, yaw: 0 }); } if (n) ev(S, 'grown', { n }); }
  function gems(S, dt) {
    const p = S.p, G = S.gems; if (!G || dt <= 0) return;
    G.L = G.L.filter((g) => {
      g.t += dt; const dx = g.x - p.x, dz = g.z - p.z, d = hyp(dx, dz) || 1;
      if (g.k === 'feather') { g.a += dt * 0.55; g.x = g.x0 + Math.cos(g.a) * 8; g.z = g.z0 + Math.sin(g.a) * 8; } // on the wind
      else if (g.k === 'ginseng') { // it has legs, and it has seen you
        const run = d < 12 && g.legs > 0; g.legs = run ? g.legs - dt : Math.min(2.4, g.legs + dt * (g.legs <= 0 ? 0.8 : 0.5)); if (g.legs <= 0) g.legs = -0.9; if (run) { let ux = dx / d, uz = dz / d; const R = hyp(g.x, g.z); if (R > 34) { ux -= (g.x / R) * 1.3; uz -= (g.z / R) * 1.3; } const s = Math.sin(g.t * 5) * 0.5, l = hyp(ux, uz) || 1, vx = (ux / l) - (uz / l) * s, vz = (uz / l) + (ux / l) * s; g.x += vx * 12 * dt; g.z += vz * 12 * dt; g.yaw = Math.atan2(vx, vz); g.run = 1; } else { g.run = 0; g.yaw = Math.atan2(-dx, -dz); } if (S.land > 0) S.peaks.forEach((q) => { const ax = g.x - q.x, az = g.z - q.z, L = hyp(ax, az) || 1, m = q.r + 1.4; if (L < m) { g.x = q.x + (ax / L) * m; g.z = q.z + (az / L) * m; } });
      } else if (g.k === 'star' && S.beat > g.nx && d < 30) { g.nx = Math.ceil(S.beat) + 4; const a = rnd() * TAU; for (let i = 0; i < 5; i++) S.cols.push({ x: g.x + Math.cos(a + (i / 5) * TAU) * 4.4, z: g.z + Math.sin(a + (i / 5) * TAU) * 4.4, r: 1.7, from: S.beat, at: g.nx - 2 + i * 0.12 }); } // it fell out of a storm, and brought some of it along
      if (d > CFG.gem.r || g.t < 0.6) return true; G.got++; S.years = Math.min(S.cap, S.years + S.cap * CFG.gem.heal); p.inv = Math.max(p.inv, 0.5); ev(S, 'gem', { k: g.k, x: g.x, z: g.z, got: G.got, need: G.need }); shock(S, g.x, g.z, 6.5, 2, 'gem'); return false;
    });
  }
  N.lacks = (S) => (S.gems ? S.gems.need - S.gems.got : 0);
  /** Every so often somebody's old manual turns up, better ones the higher you go. */
  function library(S, dt) {
    const B = S.book, C = CFG.book, p = S.p; if (dt <= 0) return;
    if (!B) { if ((S.bookT -= dt) > 0) return; S.bookT = rr(C.wait[0], C.wait[1]); const dark = S.hero === 'fiend' ? rnd() < 0.5 : S.realm > 0 && rnd() < (S.dark ? 0.55 : C.dark), L = (dark ? DARK : BOOKS).filter((k) => S.arts[k] === undefined || S.arts[k] < 14); if (!L.length) return;
      const id = L[Math.floor(rnd() * L.length)], q = scatter(S, 13, 24, S.gems ? S.gems.L : []); let rank = clamp(Math.round((S.realm / LAST) * 13 + rr(-1.4, 1.9)), 0, 14); if (S.arts[id] !== undefined) rank = Math.min(14, Math.max(rank, S.arts[id] + 1)); S.book = { id, rank, dark, x: q[0], z: q[1], t: 0 }; ev(S, 'book', S.book); return; }
    B.t += dt; if (B.t > C.stay) { ev(S, 'bookGone', B); S.book = null; return; }
    if (B.t > 0.6 && hyp(B.x - p.x, B.z - p.z) < C.r && !S.dis && !(S.strike && S.strike.spot) && S.hold <= 0) { S.found = B; S.book = null; S.resume = S.phase; S.phase = 'book'; ev(S, 'found', B); }
  }
  /** You've read the first page. Do you go on? */
  N.study = function (S, yes) {
    const B = S.found; S.found = null; S.phase = S.resume || 'play'; S.ease = 0.5; S.p.inv = Math.max(S.p.inv, 0.8); if (!B || !yes) { ev(S, 'left', B); return; }
    const first = B.dark && !S.dark; S.arts[B.id] = B.rank; if (B.dark) S.dark++; recalc(S); S.p.ch = S.stat.dashes; ev(S, 'learnt', { id: B.id, rank: B.rank, dark: B.dark, first }); if (first) { shock(S, S.p.x, S.p.z, 12, 3, 'fall'); shove(S, 20, 20); }
  };

  /* ------------------------------ first steps ----------------------- */
  /** The first lessons happen over open cloud: the peaks stay under until you know what you're doing. */
  N.tutorial = function (S) { S.tut = 'fly'; S.strike = null; S.went = 0; S.land = 0; N.level(S, S.level); };
  function lesson(S) {
    if (S.tut === 'dodge') { // now a captain: he wears a ring, his band walks a ring, and heaven waits while you fly one
      S.tut = 'ring'; S.wait = 0; S.foes = []; const p = S.p, a0 = hyp(p.x, p.z) > 30 ? Math.atan2(-p.z, -p.x) : Math.atan2(p.hz, p.hx), room = (a) => { const x = p.x + Math.cos(a) * 17, z = p.z + Math.sin(a) * 17; return Math.min(9, CFG.arena - 8 - hyp(x, z)); }; let d = a0; for (let i = 1; i < 24 && room(d) < 7.5; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26; if (room(a) > room(d)) d = a; }
      chief(S, ['ring'], p.x + Math.cos(d) * 17, p.z + Math.sin(d) * 17, 12, { slow: 0.35 }); ev(S, 'lesson', { k: 'ring' });
    } else if (S.tut === 'ring') {
      if (!S.foes.some((f) => f.k === 5) || S.wait >= 34) { S.tut = null; N.level(S, S.level); S.chooseT = 4.6; S.foes.forEach((f) => { f.slow = 1; }); S.years = Math.max(S.years, 84); S.rt = 0; S.bar = 0; if (!S.known.includes('ring')) S.known.push('ring'); ev(S, 'lesson', { k: 'go' }); }
      else if (S.ringed) { S.ringed = false; ev(S, 'lesson', { k: 'ring' }); } // hit, and the ring fell apart: once more
    }
  }
  function teach(S) {
    const p = S.p;
    if (S.tut === 'fly') { S.went += hyp(p.vx, p.vz) * S.dw; if (S.went > 26) { S.tut = 'dodge'; const a = Math.atan2(p.hz, p.hx); for (let i = 0; i < 12; i++) { const b = a + (i / 11 - 0.5) * 1.5; add(S, 0, p.x + Math.cos(b) * 17, p.z + Math.sin(b) * 17, { slow: 1.15, lead: 0.2 }); } const b = Math.ceil(S.beat); S.strike = { from: b, at: b + 5, led: false }; ev(S, 'lesson', { k: 'dodge' }); } }
    if (S.tut === 'ring' && !S.ringed) { // heaven waits while you learn to draw
      const st = S.strike; S.wait = (S.wait || 0) + S.dw; if (S.loops.length && !S.dis) S.loops = S.loops.filter((L) => L.t < 2.5 || S.foes.some((f) => f.sigs && f.loop === L));
      if (S.foes.some((f) => f.sigs && f.loop)) { S.ringed = true; const b = Math.ceil(S.beat); S.strike = { from: b, at: b + 4, led: false }; ev(S, 'lesson', { k: 'held' }); }
      else if (S.wait < 34 && st && st.at - S.beat < 4.6) { st.at += 1; st.from = st.at - 4; }
    }
  }

  /* ------------------------------ past self ------------------------- */
  const P0 = (path, i, z) => path[i * 2 + (z || 0)];
  function past(S, dt) {
    const g = S.ghost; if (!g || dt <= 0) return; g.t += dt; const n = g.path.length / 2, k = g.t * 10, i = Math.floor(k);
    if (i >= n - 1) { ev(S, 'pastEnd', { x: g.x, z: g.z }); S.cols.push({ x: g.x, z: g.z, r: 8, from: S.beat, at: S.beat + 0.01, mine: true }); g.t = 0; g.ox += (P0(g.path, n - 1) - g.path[0]) / 10; g.oz += (P0(g.path, n - 1, 1) - g.path[1]) / 10; g.trail = []; return; } // where you died, it still comes down
    const f = k - i, P = g.path; g.px = g.x; g.pz = g.z; let x = (P[i * 2] * (1 - f) + P[i * 2 + 2] * f) / 10 + g.ox, z = (P[i * 2 + 1] * (1 - f) + P[i * 2 + 3] * f) / 10 + g.oz;
    const dx = S.p.x - x, dz = S.p.z - z, L = hyp(dx, dz); if (L > 9) { const k = Math.min(L - 9, (6 + (L - 9) * 0.9) * dt) / L; g.ox += dx * k; g.oz += dz * k; x += dx * k; z += dz * k; } // the same strokes, but it keeps you company
    g.x = x; g.z = z;
    lay(S, g.trail, g.x, g.z, false, CFG.trail * 0.7, false);
  }

  /* -------------------------------- step ---------------------------- */
  N.step = function (S, dt, inp) {
    const p = S.p; S.real += dt; S.dw = 0;
    if (inp.dash) p.buf = CFG.buffer;
    if (S.phase === 'choose' || S.phase === 'book' || S.phase === 'last' || S.phase === 'dead' || S.phase === 'won') { p.buf = 0; return; }
    if (inp.k) ask(S);
    if (S.pend > 0) { blink(S, dt); return; }
    if (S.slow > 0) S.slow -= dt; S.fk += ((S.slow > 0 ? 1 : 0) - S.fk) * (1 - exp(-dt * 16)); if (S.fk < 0.002) S.fk = 0; // a breath to find yourself after you've swapped places
    if (S.ease > 0) { S.ease = Math.max(0, S.ease - dt); }
    const soft = 1 - 0.8 * (S.ease / 0.5), fw = (1 + (CFG.slowmo - 1) * S.fk) * soft, fp = (1 - 0.34 * S.fk) * soft;
    S.bps = bpm(S) / 60; S.beat += dt * fw * S.bps;
    let w = fw, m = fp;
    if (S.hold > 0) { S.hold -= dt; w = 0; m = 0; } else if (S.dis) { w *= 0.07; m *= 0.42; }
    const dw = dt * w; S.dw = dw; S.t += dw;
    fly(S, dt, dt * m, inp); second(S, dt * m);
    lay(S, S.trail, p.x, p.z, p.thread ? 2 : p.dt > 0 || p.mist > 0 ? 1 : 0, S.stat.trail, true); p.thread = 0;
    past(S, dw); tend(S, dw); mob(S, dw); markAll(S); preview(S); seeds(S, dw); S.loops.forEach((L) => { L.t += dw; });
    if (S.dis) discharge(S, dt); else sky(S);
    columns(S); orbs(S, dw);
    if (S.phase === 'rise') { rise(S, dt); return; }
    if (!S.dis && S.hold <= 0) touch(S);
    if (!S.tut && S.land < 1 && S.phase === 'play') S.land = Math.min(1, S.land + dw / 1.8);
    if (S.tut) teach(S);
    else {
      if (S.phase === 'play') { S.rt += dw; director(S, dw); gems(S, dw); library(S, dw); climb(S); if (S.phase === 'book') return; }
      else if (S.phase === 'trib') trib(S, dw);
      if (S.grace > 0) S.grace -= dw; else if (S.phase !== 'rise') S.years -= CFG.burn[S.realm] * CFG.mul[S.realm] * (1 + Math.max(0, S.rt - 40) / 160) * S.stat.age * (HERO[S.hero].thirst || 1) * (S.phase === 'trib' ? CFG.fold.burn : 1) * dw;
    }
    if (S.bank > 0) { if (S.bankT > 0) S.bankT -= dt; else { const g = Math.min(S.bank, S.bankV * dt); S.bank -= g; S.years = Math.min(S.cap, S.years + g); if (S.bank <= 0.001) { S.bank = 0; S.bankV = 0; } } }
    S.recT -= dw; if (S.recT <= 0 && S.rec.length < 16000) { S.recT += 0.1; S.rec.push(Math.round(p.x * 10), Math.round(p.z * 10)); }
    if (S.years <= 0 && !S.dis) { if (S.bank > 0) { S.years += S.bank; S.bank = 0; } if (S.years <= 0 && has(S, 'phoenix') && S.reborn < N.world(S.realm)) { S.reborn = N.world(S.realm); S.years = S.cap * 0.5; p.inv = 2; S.slow = 0.6; shock(S, p.x, p.z, 14, 5, 'phoenix'); ev(S, 'phoenix', { x: p.x, z: p.z }); } if (S.years <= 0) { S.years = 0; S.phase = 'last'; ev(S, 'last'); return; } }
    if (S.pending && !S.dis && !S.tut) { S.chooseT -= dt; if (S.chooseT <= 0) { S.offer = roll(S); if (!S.offer.length) S.pending = 0; else { S.resume = S.phase; S.phase = 'choose'; ev(S, 'choose'); } } }
  };
  /** One bar for everything: some of the way along it you learn something, and at the end of it you're through to the next realm, if you've found what you need, and if heaven has nothing to say about it. */
  const notches = (N.notches = (r) => (r ? [0.5] : [0.36, 0.7]));
  function climb(S) {
    const L = notches(S.realm); while (S.notch < L.length && S.bar >= L[S.notch] * S.barNeed) { S.notch++; S.lv++; S.pending++; S.chooseT = Math.max(0.45, S.chooseT); ev(S, 'level'); }
    if (S.bar < S.barNeed || S.dis || S.hold > 0 || S.pending || S.p.dt > 0 || (S.strike && (S.strike.spot || S.strike.called))) return; if (N.lacks(S) > 0) { if (!S.full) { S.full = true; ev(S, 'full', { lacks: N.lacks(S) }); } return; }
    if (FOLDS[S.realm]) startTrib(S); else up(S, true);
  }
  /** How many more ghosts, more or less? */
  N.left = (S) => Math.max(0, Math.ceil((S.barNeed - S.bar) / (CFG.each * S.stat.xp)));
  /** Two for two different shapes, one for you: usually for one of your own two keys, and always the first time. */
  function roll(S) {
    const all = N.open(S), can = Object.keys(UP).filter((k) => (S.up[k] || 0) < UP[k] && !(S.realm < GIFT[k])), take = (a) => a.splice(Math.floor(rnd() * a.length), 1)[0], own = can.filter((k) => OWN[k] === S.hero), any = can.filter((k) => !N.UPOF[k] && !OWN[k] && (k !== 'combo' || S.known.length > 1)), me = own.length && (S.lv < 2 || !any.length || rnd() < 0.55) ? own : any, out = []; let sh = can.filter((k) => all.includes(N.UPOF[k]));
    while (out.length < 2 && sh.length) { const k = take(sh); out.push(k); const rest = sh.filter((q) => N.UPOF[q] !== N.UPOF[k]); if (rest.length) sh = rest; }
    if (S.debut && can.includes(S.debut)) { out.push(S.debut); S.debut = null; }
    while (out.length < 3 && (me.length || sh.length)) { const k = take(me.length ? me : sh); if (!out.includes(k)) out.push(k); } return out;
  }
  N.choose = function (S, id) { S.up[id] = (S.up[id] || 0) + 1; recalc(S); S.p.ch = S.stat.dashes; S.pending--; S.offer = null; S.phase = S.resume || 'play'; S.chooseT = 0.2; S.ease = 0.5; };
  N.canBorrow = (S) => S.loans < CFG.maxLoans && !S.D.stern;
  /** Out of years: borrow from whoever you'll be next. Heaven leans in a little harder. */
  N.borrow = function (S) { S.loans++; S.hot++; S.years = CFG.loan * CFG.mul[S.realm]; S.owed = (S.owed || 0) + S.years; S.phase = S.folds ? 'trib' : 'play'; S.p.inv = 1.6; S.ease = 0.5; shove(S, 14, 34); ev(S, 'borrow'); };
  N.die = function (S) { S.phase = 'dead'; ev(S, 'dead'); };

  if (typeof module !== 'undefined' && module.exports) module.exports = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
