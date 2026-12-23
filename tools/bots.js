/* Plays the fight without a screen, with three kinds of hands, to tune the difficulty.
 *   JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
 *   $JSC tools/bots.js -- [runs per hand] [first seed] [borrow 0/1] [hands, commas] [hero] ['{"burn":1}' to try other numbers, "along":{"hit":[[0,1],[20,2]]} for one that grows with the realm, "level":0-4 for how much warning]
 */
/* global load, print, arguments */
var argv = typeof arguments !== 'undefined' ? arguments : [];
load('js/core.js'); load('tools/hand.js');
(function () {
  const N = globalThis.NLP, RUNS = +(argv[0] || 40), SEED = +(argv[1] || 1), LOAN = argv[2] === '1', ONLY = argv[3], HERO = argv[4] || 'sword', SH = N.SHAPES; if (argv[5]) { const o = JSON.parse(argv[5]); if (o.along) { Object.keys(o.along).forEach((k) => { const P = o.along[k]; N.CFG[k] = N.CFG.mul.map((_, r) => { let i = 0; while (i < P.length - 2 && r > P[i + 1][0]) i++; const a = P[i], b = P[i + 1]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (r - a[0]) / (b[0] - a[0]))); }); }); delete o.along; } if (o.hero) Object.keys(o.hero).forEach((k) => Object.assign(N.HERO[k], o.hero[k])); delete o.hero; globalThis.LEVEL = o.level; delete o.level; Object.assign(N.CFG, o); }
  function life(name, seed, meta) {
    const H = HANDS[name], r = N.rng(seed); N.setRandom(N.rng(seed + 9999)); const S = N.newGame(meta || { known: ['ring'], hero: HERO, level: globalThis.LEVEL }), dt = 1 / 60, inp = { x: 1, z: 0, dash: false, k: false }, L = { cast: 0, extra: 0, sip: 0, called: 0, n: 0, dodge: 0, chains: [], hurt: {}, gate: [], up: [], seals: 0, chiefs: 0, tried: {}, got: {}, many: [0, 0, 0, 0, 0], born: new Map(), wait: [], src: {}, lv: 0, by: {}, fine: 0, mid: {}, trib: {}, tend: {}, tb: {}, ans: {}, tin: {}, tout: {}, ks: {}, cr: {}, books: 0, gems: 0 }; SH.forEach((k) => { L.tried[k] = L.got[k] = 0; });
    let cur = null; const hand = HAND(name, r, (p) => { L.tried[p.k]++; if (p.got) L.got[p.k]++; });
    for (let i = 0; i < 60 * 1100; i++) {
      if (S.phase === 'choose') { const o = S.offer.slice(); L.lv++; N.choose(S, H.pick ? o.sort((a, b) => (S.up[b] || 0) - (S.up[a] || 0) + (r() - 0.5) * 0.5)[0] : o[Math.floor(r() * o.length)]); continue; }
      if (S.phase === 'book') { L.books++; N.study(S, true); continue; }
      if (S.phase === 'last') { if (LOAN && N.canBorrow(S)) { N.borrow(S); continue; } break; } if (S.phase === 'won') break;
      hand(S, inp, dt); N.step(S, dt, inp); if (S.phase === 'play' && i % 15 === 0) { const c = L.cr[S.realm] || (L.cr[S.realm] = [0, 0]); c[0] += S.foes.length; c[1]++; }
      for (const e of S.ev) {
        if (e.t === 'blade' || e.t === 'swap' || e.t === 'dome' || e.t === 'drink' || e.t === 'beckon') { if (e.pass > 1) L.extra++; else L.cast++; if (e.t === 'drink') L.sip += e.y / N.CFG.mul[S.realm]; }
        if (e.t === 'strike') { L.n++; if (e.called) L.called++; if (e.dodged) L.dodge++; L.by[e.by] = (L.by[e.by] || 0) + 1; if (e.perfect) L.fine++; L.many[e.kinds.length]++; } else if (e.t === 'burn') { hand.last = e; L.lastBurn = [e.k, S.n]; } else if (e.t === 'chief') { L.chiefs++; L.born.set(e.f.id, S.t); }
        else if (e.t === 'kill') { if (e.how === 'seal') { L.seals++; if (e.f.k === 5) L.wait.push(S.t - (L.born.get(e.f.id) || S.t)); } L.src[e.how] = (L.src[e.how] || 0) + 1; } else if (e.t === 'tally') L.chains.push(e.n); else if (e.t === 'hurt') L.hurt[e.why] = (L.hurt[e.why] || 0) + e.v / N.CFG.mul[S.realm]; else if (e.t === 'trib') { L.trib[S.realm] = S.real; L.tb[S.realm] = 0; L.tin[S.realm] = S.years / S.cap; } else if (e.t === 'rise') { const q = e.realm - 1; L.tend[q] = S.real; L.tout[q] = S.years / S.cap; } else if (e.t === 'realm') L.up[S.realm - 1] = S.real; else if (e.t === 'gem') L.gems++; else if (e.t === 'fold' && e.k) L.ans[S.realm] = (L.ans[S.realm] || 0) + 1;
        if (e.t === 'kill' || e.t === 'sweep') L.ks[S.realm] = (L.ks[S.realm] || 0) + 1; if (e.t === 'strike' && S.phase === 'trib') L.tb[S.realm]++;
      } S.ev.length = 0; if (S.phase === 'play' && S.bar > S.barNeed * 0.5 && L.mid[S.realm] === undefined) L.mid[S.realm] = S.years / S.cap;
    }
    L.S = S; L.t = S.real; return L;
  }
  globalThis.BOTS = { life };
  if (globalThis.NORUN) return;
  const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; }, pct = (n, d) => Math.round((n / Math.max(1, d === undefined ? RUNS : d)) * 100) + '%', sum = (R, f) => R.reduce((a, l) => a + f(l), 0);
  Object.keys(HANDS).filter((k) => !ONLY || ONLY.split(',').includes(k)).forEach((k) => {
    const R = []; for (let i = 0; i < RUNS; i++) R.push(life(k, SEED + i * 17)); const reach = (q) => R.filter((l) => l.S.realm >= q || l.S.phase === 'won').length, all = [].concat(...R.map((l) => l.chains)).sort((a, b) => a - b), H = {}, B = {}, n = sum(R, (l) => l.n); R.forEach((l) => { Object.keys(l.hurt).forEach((w) => { H[w] = (H[w] || 0) + l.hurt[w] / l.t; }); Object.keys(l.src).forEach((w) => { B[w] = (B[w] || 0) + l.src[w]; }); }); const kills = sum(R, (l) => l.S.kills);
    const won = R.filter((l) => l.S.phase === 'won'), LAST = N.LAST, each = (f) => Array.from({ length: LAST + 1 }, (_, q) => (N.WORLD.includes(q) && q ? '| ' : '') + f(q)).join(' '), F = Object.keys(N.FOLDS).map(Number), at = (l, q) => (q ? l.up[q - 1] : 0);
    print(HERO.padEnd(6) + k.padEnd(8) + ' life ' + med(R.map((l) => l.t)).toFixed(0) + 's (' + Math.min(...R.map((l) => l.t)).toFixed(0) + '-' + Math.max(...R.map((l) => l.t)).toFixed(0) + ')  worlds ' + [5, 9, 17].map((q) => pct(reach(q))).join(' ') + '  won ' + pct(won.length) + (won.length ? ' in ' + (med(won.map((l) => l.t)) / 60).toFixed(1) + ' min' : '') + '  dodge ' + pct(sum(R, (l) => l.dodge), n) + '  chain med ' + med(all) + ' p90 ' + all[Math.floor(all.length * 0.9)] + ' best ' + med(R.map((l) => l.S.best)) + '  picks ' + med(R.map((l) => l.lv)) + ' books ' + (sum(R, (l) => l.books) / RUNS).toFixed(1) + ' gems ' + (sum(R, (l) => l.gems) / RUNS).toFixed(1));
    print('    s per realm   ' + each((q) => { const a = R.filter((l) => l.up[q] !== undefined || l.trib[q]).map((l) => (l.trib[q] || l.up[q]) - at(l, q)); return a.length ? med(a).toFixed(0) : '-'; }));
    print('    ghosts        ' + each((q) => { const a = R.filter((l) => l.up[q] !== undefined).map((l) => l.ks[q] || 0); return a.length ? med(a) : '-'; }));
    print('    in the field  ' + each((q) => { const a = R.filter((l) => l.cr[q]).map((l) => l.cr[q][0] / l.cr[q][1]); return a.length ? med(a).toFixed(0) : '-'; }));
    print('    years mid %   ' + each((q) => { const a = R.filter((l) => l.mid[q] !== undefined).map((l) => Math.round(l.mid[q] * 100)); return a.length ? med(a) : '-'; }));
    print('    died in       ' + each((q) => R.filter((l) => l.S.phase !== 'won' && l.S.realm === q && !l.S.folds).length + (F.includes(q) ? '+' + R.filter((l) => l.S.phase !== 'won' && l.S.realm === q && l.S.folds).length : '')));
    print('    tribulations  ' + F.map((q) => { const a = R.filter((l) => l.trib[q] && l.tend[q]); return q + ': ' + (a.length ? med(a.map((l) => l.tend[q] - l.trib[q])).toFixed(0) + 's, bolts ' + med(a.map((l) => l.tb[q])) + ', answered ' + med(a.map((l) => l.ans[q] || 0)) + ', lost ' + med(a.map((l) => Math.round((l.tin[q] - l.tout[q]) * 100))) + '%' : '-'); }).join('; '));
    print('    hurt/s ' + Object.keys(H).map((w) => w + ' ' + (H[w] / RUNS).toFixed(2)).join(' ') + '; K every ' + (sum(R, (l) => l.t) / Math.max(1, sum(R, (l) => l.cast))).toFixed(1) + 's; close ' + pct(sum(R, (l) => l.fine), n) + '; shapes 0-4 ' + [0, 1, 2, 3, 4].map((i) => pct(sum(R, (l) => l.many[i]), n)).join(' ') + '; kills by ' + Object.keys(B).sort((a, b) => B[b] - B[a]).slice(0, 14).map((w) => w + ' ' + pct(B[w], kills)).join(' '));
  });
})();
