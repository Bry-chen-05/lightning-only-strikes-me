/* Plays the fight without a screen, with three kinds of hands, to tune the difficulty.
 *   JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
 *   $JSC tools/bots.js -- [runs per hand] [first seed] [borrow 0/1] [hand] [hero] ['{"pay":[1,1,1]}' to try other numbers, {"level":0-2} for how much warning]
 */
/* global load, print, arguments */
var argv = typeof arguments !== 'undefined' ? arguments : [];
load('js/core.js'); load('tools/hand.js');
(function () {
  const N = globalThis.NLP, RUNS = +(argv[0] || 40), SEED = +(argv[1] || 1), LOAN = argv[2] === '1', ONLY = argv[3], HERO = argv[4] || 'sword', SH = N.SHAPES; if (argv[5]) { const o = JSON.parse(argv[5]); if (o.hero) Object.keys(o.hero).forEach((k) => Object.assign(N.HERO[k], o.hero[k])); delete o.hero; globalThis.LEVEL = o.level; delete o.level; Object.assign(N.CFG, o); }
  function life(name, seed, meta) {
    const H = HANDS[name], r = N.rng(seed); N.setRandom(N.rng(seed + 9999)); const S = N.newGame(meta || { known: ['ring'], hero: HERO, level: globalThis.LEVEL }), dt = 1 / 60, inp = { x: 1, z: 0, dash: false, k: false }, L = { cast: 0, extra: 0, sip: 0, called: 0, n: 0, dodge: 0, chains: [], hurt: {}, gate: [], up: [], seals: 0, chiefs: 0, tried: {}, got: {}, many: [0, 0, 0, 0, 0], born: new Map(), wait: [], src: {}, lv: 0, by: {}, fine: 0, mid: {} }; SH.forEach((k) => { L.tried[k] = L.got[k] = 0; });
    let cur = null; const hand = HAND(name, r, (p) => { L.tried[p.k]++; if (p.got) L.got[p.k]++; });
    for (let i = 0; i < 60 * 1100; i++) {
      if (S.phase === 'choose') { const o = S.offer.slice(); L.lv++; N.choose(S, H.pick ? o.sort((a, b) => (S.up[b] || 0) - (S.up[a] || 0) + (r() - 0.5) * 0.5)[0] : o[Math.floor(r() * o.length)]); continue; }
      if (S.phase === 'last') { if (LOAN && N.canBorrow(S)) { N.borrow(S); continue; } break; } if (S.phase === 'won') break;
      hand(S, inp, dt); N.step(S, dt, inp);
      for (const e of S.ev) {
        if (e.t === 'blade' || e.t === 'swap' || e.t === 'dome' || e.t === 'drink' || e.t === 'beckon') { if (e.pass > 1) L.extra++; else L.cast++; if (e.t === 'drink') L.sip += e.y / N.CFG.mul[S.realm]; }
        if (e.t === 'strike') { L.n++; if (e.called) L.called++; if (e.dodged) L.dodge++; L.by[e.by] = (L.by[e.by] || 0) + 1; if (e.perfect) L.fine++; L.many[e.kinds.length]++; } else if (e.t === 'burn') { hand.last = e; L.lastBurn = [e.k, S.n]; } else if (e.t === 'chief') { L.chiefs++; L.born.set(e.f.id, S.t); }
        else if (e.t === 'kill') { if (e.how === 'seal') { L.seals++; if (e.f.k === 5) L.wait.push(S.t - (L.born.get(e.f.id) || S.t)); } L.src[e.how] = (L.src[e.how] || 0) + 1; } else if (e.t === 'tally') L.chains.push(e.n); else if (e.t === 'hurt') L.hurt[e.why] = (L.hurt[e.why] || 0) + e.v / N.CFG.mul[S.realm]; else if (e.t === 'trib') L.gate.push(+S.t.toFixed(0)); else if (e.t === 'realm') L.up.push(+S.t.toFixed(0));
      } S.ev.length = 0; if (S.phase === 'play' && S.rt > 35 && L.mid[S.realm] === undefined) L.mid[S.realm] = S.years / S.cap;
    }
    L.S = S; L.t = S.t; return L;
  }
  globalThis.BOTS = { life };
  if (globalThis.NORUN) return;
  const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; }, pct = (n, d) => Math.round((n / Math.max(1, d === undefined ? RUNS : d)) * 100) + '%', sum = (R, f) => R.reduce((a, l) => a + f(l), 0);
  Object.keys(HANDS).filter((k) => !ONLY || k === ONLY).forEach((k) => {
    const R = []; for (let i = 0; i < RUNS; i++) R.push(life(k, SEED + i * 17)); const reach = (q) => R.filter((l) => l.S.realm >= q || l.S.phase === 'won').length, all = [].concat(...R.map((l) => l.chains)).sort((a, b) => a - b), H = {}, B = {}, n = sum(R, (l) => l.n); R.forEach((l) => { Object.keys(l.hurt).forEach((w) => { H[w] = (H[w] || 0) + l.hurt[w] / l.t; }); Object.keys(l.src).forEach((w) => { B[w] = (B[w] || 0) + l.src[w]; }); }); const kills = sum(R, (l) => l.S.kills);
    const won = R.filter((l) => l.S.phase === 'won'), LAST = N.LAST, each = (f) => Array.from({ length: LAST + 1 }, (_, q) => f(q)).join('/'), start = (l, q) => (q ? l.up[q - 1] : 0);
    print(HERO.padEnd(6) + k.padEnd(8) + ' life ' + med(R.map((l) => l.t)).toFixed(0) + 's (' + Math.min(...R.map((l) => l.t)).toFixed(0) + '-' + Math.max(...R.map((l) => l.t)).toFixed(0) + ')  r2 ' + pct(reach(1)) + '  r3 ' + pct(reach(2)) + '  r4 ' + pct(reach(3)) + '  r5 ' + pct(reach(4)) + '  won ' + pct(won.length) + (won.length ? ' in ' + (med(won.map((l) => l.t)) / 60).toFixed(1) + ' min' : '') + '  dodge ' + pct(sum(R, (l) => l.dodge), n));
    print('         chain med ' + med(all) + ' p90 ' + all[Math.floor(all.length * 0.9)] + ' best ' + med(R.map((l) => l.S.best)) + '  picks ' + med(R.map((l) => l.lv)) + '; captains ' + (sum(R, (l) => l.chiefs) / RUNS).toFixed(1) + ' a life, sealed after ' + med([].concat(...R.map((l) => l.wait))).toFixed(1) + 's; shapes in a bolt 0/1/2/3/4: ' + [0, 1, 2, 3, 4].map((i) => pct(sum(R, (l) => l.many[i]), n)).join(' ') + '; kills by ' + Object.keys(B).sort((a, b) => B[b] - B[a]).map((w) => w + ' ' + pct(B[w], kills)).join(' '));
    print('         K every ' + (sum(R, (l) => l.t) / Math.max(1, sum(R, (l) => l.cast))).toFixed(1) + 's' + (HERO === 'sword' ? ', caught ' + (sum(R, (l) => l.extra) / Math.max(1, sum(R, (l) => l.cast))).toFixed(2) + ' times' : HERO === 'bloom' ? ', ' + (sum(R, (l) => l.sip) / Math.max(1, sum(R, (l) => l.cast))).toFixed(1) + ' years each' : HERO === 'storm' ? ', extra bolts ' + pct(sum(R, (l) => l.called), n) : '') + '; out by J ' + pct(sum(R, (l) => ['shade', 'bell', 'mist', 'dash'].reduce((a, w) => a + (l.by[w] || 0), 0)), n) + ', flying ' + pct(sum(R, (l) => l.by.out || 0), n) + ', close ones ' + pct(sum(R, (l) => l.fine), n));
    print('         hurt/s ' + Object.keys(H).map((w) => w + ' ' + (H[w] / RUNS).toFixed(2)).join(' ') + '  seconds in each realm ' + each((q) => med(R.filter((l) => l.gate[q]).map((l) => l.gate[q] - start(l, q)))) + ', in its storm ' + each((q) => med(R.filter((l) => (q === LAST ? l.S.phase === 'won' : l.up[q])).map((l) => Math.round((q === LAST ? l.t : l.up[q]) - l.gate[q])))) + '; died in ' + each((q) => R.filter((l) => l.S.phase !== 'won' && l.S.realm === q && l.gate.length <= q).length + '+' + R.filter((l) => l.S.phase !== 'won' && l.S.realm === q && l.gate.length > q).length) + '; years, share of the cap, mid-realm ' + each((q) => { const a = R.filter((l) => l.mid[q] !== undefined).map((l) => Math.round(l.mid[q] * 100)); return a.length ? med(a) : '-'; }));
  });
})();
