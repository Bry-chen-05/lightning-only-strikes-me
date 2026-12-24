/* A pair of hands. Reads the signs, picks a shape, flies it, presses J on the
 * beat and K when it's worth it, with a chosen amount of clumsiness. They hold
 * four keys and nothing finer, like most people will. The headless tuner and
 * the in-browser tests both play with these.
 */
(function (root) {
  'use strict';
  const HANDS = (root.HANDS = {
    // sd: timing error; miss: chance of losing the beat; lag: seconds between looks; wob: how shaky the line is; see: how early it swerves; read: chance of going for the sign; pick: chooses upgrades with a plan; use: chance of thinking of K in any fifth of a second it would help; grab: chance of trying to catch the sword; tap: how often a finger can change its mind; eye: seconds to see that the circle has locked and do something about it; j: how often J is what they do; ear: with no circle to see, how often they already know when it will lock
    novice: { sd: 0.11, miss: 0.18, lag: 0.26, wob: 0.40, see: 2.0, read: 0.55, slip: 0.25, pick: 0, use: 0.14, grab: 0.25, tap: 0.12, eye: 0.42, j: 0.5, ear: 0.1 },
    average: { sd: 0.065, miss: 0.06, lag: 0.15, wob: 0.20, see: 2.2, read: 0.8, slip: 0.08, pick: 1, use: 0.4, grab: 0.6, tap: 0.085, eye: 0.32, j: 0.55, ear: 0.3 },
    good: { sd: 0.035, miss: 0.012, lag: 0.09, wob: 0.09, see: 2.2, read: 0.95, slip: 0.02, pick: 2, use: 0.75, grab: 0.92, tap: 0.06, eye: 0.25, j: 0.7, ear: 0.55 },
    // flies about, gets out of the way, and never draws a thing: this one is not supposed to get far
    idle: { sd: 0.065, miss: 0.06, lag: 0.15, wob: 0.20, see: 2.2, read: 0, slip: 0, pick: 1, use: 0.4, grab: 0.6, tap: 0.085, eye: 0.32, j: 0.55, ear: 0.3, never: true }
  });
  const hyp = Math.hypot, TAU = Math.PI * 2;
  /** keys: false steers like a stick or a mouse, anything else through WASD. */
  root.HAND = function (name, r, log, keys) {
    const H = HANDS[name], g = () => (r() + r() + r() - 1.5) * 1.15, wheel = { x: 0, z: 0 }, out = { x: 0, z: 0 }; let kx = 0, kz = 0, kt = 0, ut = 0, pass = 0, go = 9; let plan = null, st0 = null, when = 9, look = 0, tx = 1, tz = 0, wx = 0, wt = 0, ox = 0, oz = 0, spot = null, eye = 0, dodge = null;
    function choose(S) { // what to draw this time, and round whom
      if (S.phase === 'trib') { // heaven asks for a shape; there's nobody to draw it round, so pick a spot
        const p = S.p, V = S.verse, k = V && r() < H.read ? (r() < H.slip ? N().SHAPES[Math.floor(r() * 4)] : V.k) : 'roam', dir = p.x * -p.hz + p.z * p.hx > 0 ? -1 : 1; if (k === 'roam') return { k, dir, v: V }; const c = k === 'lance' ? 30 : k === 'ring' ? 4.4 : 6, side = k === 'ring' ? 1 : 0, ux = side ? -p.hz * dir : p.hx, uz = side ? p.hx * dir : p.hz; let x = p.x + ux * c, z = p.z + uz * c; if (hyp(x, z) > 42) { x = p.x - p.x / (hyp(p.x, p.z) || 1) * c; z = p.z - p.z / (hyp(p.x, p.z) || 1) * c; }
        const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz) || 1; return { k, t: { x, z, k: 9 }, ux: dx / d, uz: dz / d, dir: side ? (p.hx * dz - p.hz * dx > 0 ? 1 : -1) : dir, i: 0, sign: !!V, v: V, air: true };
      }
      const p = S.p, F = S.foes.filter((f) => !f.dead), signed = F.filter((f) => f.sigs).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z)); let t = null, k = null;
      if (signed.length && r() < H.read) { t = signed[0]; k = r() < H.slip ? N().SHAPES[Math.floor(r() * 4)] : t.sigs[Math.floor(r() * t.sigs.length)]; }
      if (!t) { let bs = -1e9; F.forEach((f, i) => { if (F.length > 60 && i % 2) return; let n = 0; F.forEach((q) => { if (Math.abs(q.x - f.x) < 5 && Math.abs(q.z - f.z) < 5) n++; }); const s = n * 2 - hyp(f.x - p.x, f.z - p.z) * 0.55; if (s > bs) { bs = s; t = f; } }); k = H.never ? 'sweep' : r() < 0.5 ? 'ring' : r() < 0.6 ? 'lance' : 'sweep'; }
      if (!t) return { k: 'roam', dir: r() < 0.5 ? 1 : -1 };
      const dx = t.x - p.x, dz = t.z - p.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d, dir = p.hx * uz - p.hz * ux > 0 ? 1 : -1; return { k, t, ux, uz, dir, i: 0, got: false, sign: !!(t.sigs && t.sigs.includes(k)) };
    }
    function N() { return root.NLP; }
    function aim(S, left) { // where to steer right now, in world units from here
      const p = S.p, q = plan, t = q.t, G = S.phase === 'play' && S.gems ? S.gems.L : [], hurry = S.bar / S.barNeed; if (G.length && !S.tut) { let b = null, m = 1e9; G.forEach((g) => { const d = hyp(g.x - p.x, g.z - p.z); if (d < m) { m = d; b = g; } }); if (hurry > 0.55 || m < 13) return [b.x - p.x, b.z - p.z]; }
      if (S.book && S.phase === 'play' && hyp(S.book.x - p.x, S.book.z - p.z) < 22) return [S.book.x - p.x, S.book.z - p.z]; if (!t || t.dead) { const a = S.real * 0.7; return [Math.cos(a) * 6 - p.x * 0.15, Math.sin(a) * 6 - p.z * 0.15]; }
      const dx = p.x - t.x, dz = p.z - t.z, d = hyp(dx, dz) || 1, vx = -q.uz, vz = q.ux, R = t.k === 4 ? 3.8 : t.k === 5 && t.walk === 'eight' ? 6.2 : t.k === 5 ? 5.0 : 4.4;
      if (q.k === 'ring') { if (d > R + 7) return [-dx, -dz]; const a = Math.atan2(dz, dx) + 0.75 * q.dir; return [t.x + Math.cos(a) * R - p.x, t.z + Math.sin(a) * R - p.z]; }
      if (q.k === 'lance' && q.air) return hyp(p.x, p.z) > 40 && p.x * q.ux + p.z * q.uz > 0 ? [-p.x, -p.z] : [q.ux, q.uz];
      if (q.k === 'lance') { if (left > 1.1 && d < 17) return [dx + vx * 3 * q.dir, dz + vz * 3 * q.dir]; return [-dx, -dz]; }
      if (q.k === 'fork') { const P = q.P || (q.P = [[-5.5, 3.6], [-4.6, -3.6]]), o = P[q.i % 2], x = t.x + q.ux * o[0] + vx * o[1] - p.x, z = t.z + q.uz * o[0] + vz * o[1] - p.z; if (hyp(x, z) < 1.9) q.i++; return [x, z]; }
      if (q.k === 'eight') { if (!q.P) { if (d > 11.5 && !q.air) return [-dx, -dz]; q.x = p.x + p.hx * 1.2; q.z = p.z + p.hz * 1.2; q.ux = p.hx; q.uz = p.hz; q.P = []; for (let i = 0; i <= 26; i++) { const a = (i / 26) * TAU * 2, one = a < TAU, b = one ? a : a - TAU, c = 2.9; q.P.push(one ? [Math.sin(b) * c, (1 - Math.cos(b)) * c] : [Math.sin(b) * c, -(1 - Math.cos(b)) * c]); } } const o = q.P[Math.min(q.i, 26)], ex = -q.uz * q.dir, ez = q.ux * q.dir, x = q.x + q.ux * o[0] + ex * o[1] - p.x, z = q.z + q.uz * o[0] + ez * o[1] - p.z; if (hyp(x, z) < 1.7 && q.i < 26) q.i++; return q.i >= 26 ? [p.hx, p.hz] : [x, z]; }
      return d < 7 ? [dx / d - (dz / d) * 0.8 * q.dir, dz / d + (dx / d) * 0.8 * q.dir] : [-dx, -dz];
    }
    function hand(S, inp, dt) {
      const p = S.p, st = S.strike, held = (now) => { if (keys === false) return; if ((kt -= dt) <= 0 || now) { kt = H.tap; kx = inp.x > 0.38 ? 1 : inp.x < -0.38 ? -1 : 0; kz = inp.z > 0.38 ? 1 : inp.z < -0.38 ? -1 : 0; } hand.kx = kx; hand.kz = kz; N().wasd(wheel, kx, kz, dt, out); inp.x = out.x; inp.z = out.z; };
      inp.dash = inp.k = false; if (S.tut === 'fly') { inp.x = Math.cos(S.real * 0.8); inp.z = Math.sin(S.real * 0.8); held(); return; }
      const sec = st ? (S.beat - st.at) / S.bps : -9;
      if (st0 !== st || !plan || (S.phase === 'trib' && S.verse && plan.v !== S.verse)) { st0 = st; if (log && plan && plan.sign) log(plan); if (!plan || !(st && st.called)) plan = choose(S); when = r() < H.miss || r() > H.j ? 9 : -0.05 + g() * H.sd * 1.6; }
      if (S.tut === 'ring' && !(plan.t && plan.t.sigs && plan.k === 'ring')) { const t = S.foes.find((f) => f.sigs); if (t) plan = { k: 'ring', t, ux: 1, uz: 0, dir: r() < 0.5 ? 1 : -1, i: 0, sign: false }; } // heaven is waiting, so there's no new bolt to plan for
      if ((wt -= dt) <= 0) { wt = 0.3 + r() * 0.3; wx = g() * H.wob; }
      if ((look -= dt) <= 0) {
        look = H.lag * (0.7 + r() * 0.6); let vx = 0, vz = 0; const calm = plan.k === 'lance' && -sec < 1.2 ? 0.45 : plan.k === 'eight' && plan.P ? 0.5 : 1;
        S.foes.forEach((f) => { if (f.loop || p.live > 0.2 || f === plan.t) return; const dx = p.x - f.x, dz = p.z - f.z, d = hyp(dx, dz) || 1, R = (f.sigs ? 1.5 : H.see) + f.r; if (d < R) { const k = ((R - d) / R) * 1.2 * calm; vx += (dx / d) * k; vz += (dz / d) * k; } });
        S.cols.forEach((c) => { if (c.mine) return; const dx = p.x - c.x, dz = p.z - c.z, d = hyp(dx, dz) || 1; if (d < c.r + 1.5) { vx += (dx / d) * 1.8; vz += (dz / d) * 1.8; } }); S.orbs.forEach((o) => { const dx = p.x - o.x, dz = p.z - o.z, d = hyp(dx, dz) || 1; if (d < H.see + 1) { vx += (dx / d) * 0.9; vz += (dz / d) * 0.9; } });
        const R = hyp(p.x, p.z); if (R > 44) { vx -= (p.x / R) * 1.4; vz -= (p.z / R) * 1.4; } ox = vx; oz = vz;
      }
      { // the stroke itself is one motion of the wrist; only what gets in its way has to be noticed first
        const a = aim(S, -sec); let l = hyp(a[0], a[1]) || 1; const vx = a[0] / l + ox, vz = a[1] / l + oz, w = wx * (plan.k === 'lance' ? 0.35 : 1), c = Math.cos(w), s = Math.sin(w); tx = vx * c - vz * s; tz = vx * s + vz * c; l = hyp(tx, tz) || 1; tx /= l; tz /= l;
      }
      if ((st && st.spot) !== spot) { spot = st && st.spot; let by = S.D.show ? H.eye * (0.8 + r() * 0.5) : 0; if (!S.D.show) { const early = r() < H.ear ? 0.07 + g() * H.sd * 1.8 : -1; by = early > 0 ? early : H.eye * (0.75 + r() * 0.5); } eye = by * (r() < H.miss * (S.D.show ? 0.7 : 1.4) ? 9 : 1); dodge = null; } // with nothing to see they know when it locks and turn on that knock; go too soon and it follows them, so they have to hear it lock and turn again
      if (spot && (eye -= dt) <= 0 && (when > 5 || p.ch < 1) && !dodge && !S.D.show) { const a = Math.atan2(p.hz, p.hx) + (r() < 0.5 ? 1 : -1) * (1.3 + r() * 1.1); dodge = [Math.cos(a), Math.sin(a)]; } // blind: any way but this one
      if (spot && eye <= 0 && (when > 5 || p.ch < 1) && !dodge && S.D.show && !N().clear(S)) { // about to be under it: whichever way gets furthest from the middle
        const t = Math.max(0, -sec), k = (1 - Math.exp(-11 * t)) / 11, v = S.stat.speed, from = Math.floor(r() * 8); let best = -1; for (let i = 0; i < 8; i++) { const a = ((i + from) % 8) * TAU / 8, x = Math.cos(a), z = Math.sin(a), d = hyp(p.x + x * v * t + (p.vx - x * v) * k - spot.x, p.z + z * v * t + (p.vz - z * v) * k - spot.z) + (x * p.hx + z * p.hz) * 1.2; if (d > best) { best = d; dodge = [x, z]; } }
      }
      if (dodge && spot) { tx = dodge[0]; tz = dodge[1]; }
      inp.x = tx; inp.z = tz;
      if (S.blade && S.blade.pass !== pass) { pass = S.blade.pass; go = r() < H.grab ? g() * H.sd * 1.4 : 9; } if (!S.blade) pass = 0; // when to put your hand out for it
      if (S.blade) { const b = S.blade, left = b.home > 0 ? b.home - 0.17 : (b.P[b.P.length - 1].s - b.s) / (b.v - 15); if (go < 5 && pass < S.stat.passes && left <= go) { inp.k = true; go = 9; } }
      else if ((ut -= dt) <= 0) { ut = 0.2; if (N().worth(S) >= 1 && r() < H.use) inp.k = true; }
      if (st && when < 5 && sec + (S.pend > 0 ? N().CFG.late - S.pend : 0) >= when) { inp.dash = !N().clear(S) || S.pend > 0 || plan.k === 'lance'; when = 9; if (plan.k === 'lance') { inp.x = -tz * plan.dir; inp.z = tx * plan.dir; } }
      held(inp.dash);
    }
    return hand;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
