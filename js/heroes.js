/* The six of you, and what you ride. Everyone flies towards +z with the wind in their face,
 * so all that is loose (sleeves, hems, hair) streams out behind.
 */
(function (root) {
  'use strict';
  const N = (root.NLP = root.NLP || {}), G = N.G, K = N.K, M = G.MAT, TAU = Math.PI * 2, X = (N.models = N.models || {});
  const { lerp, ss, curve, pleat, cross, add, sub } = Object.assign({ cross: G.cross }, K), norm = G.norm, sin = Math.sin, cos = Math.cos, pow = Math.pow, abs = Math.abs, max = Math.max, min = Math.min;
  const HAIR = 0x191722, SHINE = 0x6f86c8, SKIN = 0xf6c9a8, GOLD = 0xe2ad4c, RUST = 0x5a3412, STEEL = 0x8aa2bb;
  const TW = -0.62, WIND = (t) => [sin(t), 0, -cos(t)]; // which way the wind goes for a body turned by t

  /* ------------------------------ tailoring ------------------------- */
  /** Cloth hung from a ring: a0 to a1 is how far round it goes (0 is the front, then towards the left hand). */
  function skirt(m, o) {
    const W = o.W || [0, 0, -1], A0 = o.a0 === undefined ? 0 : o.a0, A1 = o.a1 === undefined ? TAU : o.a1, wrap = A1 - A0 > TAU - 0.01, sd = o.seed || 0;
    return m.cloth((u, v) => {
      const a = lerp(A0, A1, u), k = pow(v, o.flare || 1.15), sx = sin(a), cz = cos(a), lee = 0.5 + 0.5 * (sx * W[0] + cz * W[2]), f = pleat(a * o.folds + sin(a * 2 + sd) * 0.9 + sd, o.crisp) - 0.55, r = 1 + (o.amp || 0.2) * f * ss(0.02, 0.9, v), L = o.cut ? o.cut(u) : 1;
      const g = (o.wind || 0) * pow(v, 1.7) * (0.30 + 0.85 * lee) + 0.05 * v * sin(v * 5 + a * 3 + sd), x = sx * lerp(o.r0[0], o.r1[0], k) * r, z = cz * lerp(o.r0[1], o.r1[1], k) * r;
      return [x + W[0] * g, o.y0 + (o.y1 - o.y0) * v * L + (o.lift || 0) * v * v * lee, z + W[2] * g];
    }, o.mat === undefined ? M.silk : o.mat, Object.assign({ nu: 60, nv: 12, wrap, hem: 1, sides: wrap ? 0 : 1, fx: 0.5 }, o));
  }
  /** A sleeve along shoulder, elbow, wrist. drop is how low the cuff hangs, blow how far the wind has it. */
  function sleeve(m, P, o) {
    const W = o.W || [0, 0, -1], C = curve(P, 40), at = (v) => { const t = min(39.999, v * 40), i = Math.floor(t); return K.mix(C[i], C[i + 1], t - i); }, r0 = o.r0 || 0.085, r1 = o.r1 || 0.13, sd = o.seed || 0;
    return m.cloth((u, v) => {
      const p = at(v), T = norm(sub(at(min(1, v + 0.03)), at(max(0, v - 0.03)))); let D = add([0, -1, 0], W, 0.35); D = norm(add(D, T, -K.dot(D, T))); const S = cross(T, D), a = u * TAU, c = cos(a), s = sin(a), q = max(0, s), r = lerp(r0, r1, v), dr = (o.drop || 0) * pow(ss(0.15, 1, v), 1.25);
      const f = (o.fold === undefined ? 0.035 : o.fold) * v * sin(q * 8.5 + v * 4 + sd) * q, wd = c * r * (1 - 0.35 * v * q) * (1 + 0.09 * sin(a * 3 + v * 9 + sd)) + f, dn = s > 0 ? s * (r + dr) : s * r, b = (o.blow || 0) * v * v * q, ex = (o.point || 0) * v * v * q;
      return [0, 1, 2].map((i) => p[i] + S[i] * wd + D[i] * dn + W[i] * b + T[i] * ex);
    }, M.silk, Object.assign({ nu: 42, nv: 15, wrap: 1, hem: 1, fx: (u, v) => 0.55 * v * v * max(0, sin(u * TAU)) }, o));
  }
  /** A flat band with a fine gold edge. */
  function band(m, P, w, c, edge, o) { o = o || {}; if (edge !== undefined) m.ink(edge, RUST).lock(P, w + 0.007, (o.t || 0.012) * 0.55, M.metal, Object.assign({ seg: 14, side: 6 }, o)); return m.ink(c, c, 0, o.fx).lock(P, w, o.t || 0.012, M.silk, Object.assign({ seg: 14, side: 6 }, o)); }
  const out = (c) => (u, p) => norm(sub(p, c)); // facing away from a middle
  /** The crossed collar: left over right, as the living wear it. */
  function collar(m, c, edge, inner, o) {
    o = Object.assign({ y: 1.46, w: 0.036, x: 0.085, z: 0.128, low: 1.04, end: 0.105 }, o); const L = (q, g, dz) => [[q * 0.02, o.y + 0.015, -0.095 - g], [q * (o.x - 0.005), o.y - 0.005, -0.04], [q * (o.x + 0.005 - g), o.y - 0.07, o.z * 0.55 + dz], [q * 0.034, lerp(o.y, o.low, 0.46), o.z + dz + 0.012], [q * -0.040, lerp(o.y, o.low, 0.76), o.z + dz + 0.010], [q * -o.end, o.low, o.z * 0.86 + dz]];
    if (inner !== undefined) [-1, 1].forEach((q) => m.ink(inner).lock(L(q, 0.026, -0.004 + q * 0.002).map((p) => [p[0] * 0.80, p[1] + 0.026, p[2]]), o.w * 0.8, 0.010, M.silk, { seg: 14, side: 6, n: out([0, o.low + 0.12, -0.04]) }));
    [-1, 1].forEach((q) => band(m, L(q, 0, q > 0 ? 0.012 : 0), o.w, c, edge, { n: out([0, o.low + 0.12, -0.04]) }));
  }
  /** A sash, wound a few times and tied. */
  function sash(m, c, d, y, rx, rz, h, pt) { m.ink(c, d === undefined ? c : d, pt || 0); m.cloth((u, v) => { const a = u * TAU, r = 1 + 0.075 * sin(v * Math.PI) + 0.022 * sin(v * 17 + sin(a) * 2.2); return [sin(a) * rx * r, y + h * (0.5 - v) + 0.012 * sin(a * 2), cos(a) * rz * r]; }, M.silk, { nu: 40, nv: 9, wrap: 1, hem: 0, th: 0.03, fx: () => 0 }); }
  /** Torso and shoulders. */
  function trunk(m, c, o) { o = o || {}; const w = o.w || 1, s = new G.Clay().ink(c).melt(0.09); s.ball(0, 1.21, 0.005, 0.180 * w, 0.18, 0.130 * (o.d || 1)).ball(0, 1.00, 0, 0.145 * w, 0.14, 0.108).cap([-0.165 * w, 1.345, -0.012], [0.165 * w, 1.345, -0.012], 0.078).cap([0, 1.33, -0.02], [0, 1.45, -0.015], 0.074, 0.062); if (o.bust) s.melt(0.05).ball(-0.068, 1.215, 0.092, 0.064, 0.062, 0.05).ball(0.068, 1.215, 0.092, 0.064, 0.062, 0.05); m.ink(c).clay(s, 0.034, M.silk, { uv: () => [9, 9] }); }
  /** A hand at o, fingers towards Z, knuckles towards Y. One unit is ten centimetres. */
  function hand(m, o, Z, Y, kind, k, c, flip) {
    Z = norm(Z); Y = norm(add(Y, Z, -K.dot(Y, Z))); const A = cross(Y, Z), q = flip ? -1 : 1, s = new G.Clay().ink(c || SKIN).melt(0.12); m.push(o, A, Y, Z, 0.1 * (k || 1)); s.cap([0, 0, -0.75], [0, 0, 0.05], 0.24, 0.23).ball(0, 0, 0.42, 0.40, 0.19, 0.46); s.melt(0.06); const F = [-0.30, -0.10, 0.11, 0.30], fin = (i, ext) => { const x = F[i] * q, L = [0.50, 0.66, 0.72, 0.62][i]; if (ext) s.cap([x, 0.02, 0.72], [x * 1.08, 0.02 - ext * 0.10, 0.76 + L], 0.105, 0.072); else s.limb([[x, 0.04, 0.72], [x, -0.06, 1.02], [x * 0.96, -0.34, 0.86]], [0.115, 0.11, 0.09]); };
    if (kind === 'point') { fin(0, 0); fin(1, 0); fin(2, 0.3); fin(3, 0.3); s.limb([[0.32 * q, -0.10, 0.25], [0.20 * q, -0.34, 0.62], [-0.06 * q, -0.40, 0.80]], [0.13, 0.11, 0.085]); }
    else if (kind === 'fist') { [0, 1, 2, 3].forEach((i) => fin(i, 0)); s.limb([[0.34 * q, -0.08, 0.30], [0.36 * q, -0.30, 0.72], [0.10 * q, -0.44, 0.90]], [0.13, 0.115, 0.09]); }
    else { [0, 1, 2, 3].forEach((i) => fin(i, kind === 'palm' ? 0.05 : 0.9 + i * 0.5)); s.limb([[0.34 * q, -0.06, 0.22], [0.54 * q, -0.10, 0.55], [(kind === 'palm' ? 0.44 : 0.60) * q, -0.14, 0.86]], [0.13, 0.105, 0.075]); }
    m.ink(c || SKIN, 0, 0).clay(s, 0.095, M.skin, { uv: () => [0, 99] }); m.pop();
  }
  /** A head at o, and a frame to put hair in: one unit is about half its width. Pop when the hair is done. */
  function head(m, o, sc, yaw, pit, rol, kind, iris, c) {
    const s = new G.Clay().ink(c || SKIN).melt(0.32), fat = kind === 2, girl = kind === 3; m.push(o, pit || 0, yaw || 0, rol || 0, sc);
    s.ball(0, 0.22, -0.12, 0.92, 0.92, 0.98).ball(0, -0.26, 0.20, fat ? 0.88 : girl ? 0.74 : 0.66, fat ? 0.76 : 0.76, 0.66).ball(0, girl ? -0.74 : -0.80, 0.42, fat ? 0.34 : girl ? 0.13 : 0.15, 0.17, 0.18); [-1, 1].forEach((q) => s.ball(q * (fat ? 0.52 : girl ? 0.40 : 0.34), -0.32, 0.34, fat ? 0.42 : girl ? 0.32 : 0.29, 0.32, 0.33)); if (fat) s.ball(0, -0.86, 0.20, 0.62, 0.24, 0.52);
    s.melt(0.16).cap([0, -0.55, -0.16], [0, -1.55, -0.24], fat ? 0.46 : girl ? 0.29 : 0.35, fat ? 0.55 : girl ? 0.30 : 0.37); s.melt(0.10); [-1, 1].forEach((q) => { s.ball(q * 0.93, -0.10, -0.06, 0.09, 0.25, 0.17, [0, q * 0.35, q * -0.12]); if (fat) s.ball(q * 0.96, -0.48, 0.0, 0.10, 0.26, 0.12); });
    s.melt(0.14).cap([0, -0.06, 0.83], [0, girl ? -0.25 : -0.28, girl ? 0.92 : 0.96], 0.035, girl ? 0.05 : fat ? 0.12 : 0.072); s.melt(0.22); [-1, 1].forEach((q) => s.cut(q * 0.40, 0.02, 1.10, 0.27, 0.16, 0.20));
    m.ink(c || SKIN, iris).clay(s, 0.082, M.skin, { soft: [0, -0.10, -0.35, 0.72], uv: (x, y, z) => { const b = ss(0.42, -0.05, z), f = (v, k) => max(-4.6, min(4.6, v + (v < 0 ? -1 : 1) * b * k)); return [kind * 10 + f(x, 3), f(y, 4)]; } });
  }
  /** Hair against the skull. */
  function cap(m, c, d, o) { o = o || {}; const s = new G.Clay().ink(c).melt(0.16); s.ball(0, 0.27, -0.15, 1.02, 1.0, 1.05).ball(0, -0.28, -0.46, 0.80, 0.74, 0.64); s.melt(0.10).cut(0, o.low || -0.44, 1.02, 0.80, o.high || 1.02, 0.92); m.ink(c, d).clay(s, 0.10, M.hair, { uv: (x, y, z) => [Math.atan2(x, z + 0.2) * 1.3, 0.5 - y * 0.3] }); }
  const SK = [0, 0.12, -0.12];
  /** One lock of hair. The flat of it faces away from the skull (or wherever n says). */
  const tress = (m, P, w, t, o) => m.lock(P, w, t || (typeof w === 'number' ? w * 0.4 : w.map((v) => v * 0.42)), M.hair, Object.assign({ seg: 12, side: 7, n: out(SK), ridge: 0.25 }, o));

  /* -------------------------------- metal --------------------------- */
  /** A blade along +z with a ridge down the middle, every face flat. */
  function blade(m, z0, z1, w, t, tip) {
    const P = [[z0, w * 0.94], [lerp(z0, z1, 0.45), w * 0.90], [z1 - tip, w], [z1 - tip * 0.42, w * 0.62], [z1, 0.001]]; [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { const n = norm([a * t, b * w, 0.02]), s = m.n; P.forEach(([z, x], i) => { const h = t * (i < 3 ? 1 : i < 4 ? 0.8 : 0.1); m.vert(a * x, 0, z, n[0], n[1], n[2], M.steel, 0, i / 4); m.vert(0, b * h, z, n[0], n[1], n[2], M.steel, 0.5, i / 4); }); for (let i = 0; i < P.length - 1; i++) { const p = s + i * 2; m.i.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); } });
  }
  /** A straight sword along +z, its guard at 0. */
  function jian(m, L, w, G2, tail) {
    m.ink(STEEL, 0x3f6f9a, 1); blade(m, 0.02, L, w, w * 0.24, w * 3.4);
    m.ink(GOLD, RUST); [-1, 1].forEach((q) => { m.lock([[0, 0, w * 0.05], [q * w * 0.95, 0, w * 0.02], [q * w * 1.65, 0, w * 0.32], [q * w * 2.05, 0, w * 1.00], [q * w * 1.86, 0, w * 1.62]], [w * 0.46, w * 0.42, w * 0.36, w * 0.24, 0.001], [w * 0.40, w * 0.32, w * 0.26, w * 0.18, 0.001], M.metal, { seg: 14, side: 8, n: [0, 1, 0], ridge: 0.3 }); m.lock([[q * w * 0.90, 0, 0], [q * w * 1.50, 0, -w * 0.22], [q * w * 1.80, 0, -w * 0.62], [q * w * 1.55, 0, -w * 0.86]], [w * 0.22, w * 0.20, w * 0.15, 0.001], [w * 0.20, w * 0.18, w * 0.13, 0.001], M.metal, { seg: 10, side: 7, n: [0, 1, 0] }); });
    m.at(0, 0, w * 0.10).ball(w * 0.62, w * 0.46, w * 0.72, 12, 8, M.metal); m.lock([[0, 0, w * 0.5], [0, 0, w * 1.1], [0, 0, w * 1.75]], [w * 0.42, w * 0.30, 0.001], [w * 0.36, w * 0.30, 0.001], M.metal, { seg: 5, side: 8, n: [0, 1, 0], ridge: 0.3 }); m.ink(0x59c0a0).at(0, w * 0.36, w * 0.12).ball(w * 0.30, w * 0.18, w * 0.36, 10, 6, M.wood); m.at();
    m.ink(0x23202c, 0x8f2a22, 2); m.at(0, 0, -w * 0.4, -Math.PI / 2).lathe([[w * 0.36, 0], [w * 0.40, G2 * 0.25], [w * 0.33, G2 * 0.55], [w * 0.38, G2]], 10, M.matte); m.ink(GOLD, RUST); m.at(0, 0, -w * 0.4 - G2, -Math.PI / 2).lathe([[w * 0.40, -0.01], [w * 0.62, w * 0.18], [w * 0.55, w * 0.55], [w * 0.20, w * 0.80], [0, w * 0.82]], 12, M.metal); m.at(0, 0, -w * 1.4 - G2, 0, 0, Math.PI / 2).torus(w * 0.34, w * 0.09, 14, 6, M.metal); m.at();
    if (tail) { const z = -w * 1.7 - G2; for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.045; m.ink(0xc22a20, 0xff8a70, 0, 0.7).lock([[0, 0, z], [a * 0.4, -0.04, z - 0.14], [a, -0.02 - abs(a) * 0.4, z - 0.32], [a * 1.8, 0.03, z - 0.56]], [0.022, 0.030, 0.028, 0.004], [0.014, 0.018, 0.016, 0.003], M.hair, { seg: 8, side: 5, n: [0, 1, 0] }); } m.ink(GOLD, RUST).at(0, -0.01, z - 0.03).ball(0.034, 0.034, 0.045, 8, 6, M.metal); m.at(); }
  }

  /* ================================ SWORD =========================== */
  X.h_sword = function () {
    const m = new G.Mesh(), W = WIND(TW), WHITE = 0xf4f2ea, BLUE = 0x3a6a92, PALE = 0xb9d6e6, RED = 0xb8281e;
    m.push([0, 0.0, -1.02]); jian(m, 3.25, 0.175, 0.50, 1); m.pop();
    m.push([0, 0.02, 0], 0, TW, 0);
    [[0.13, 0.10], [-0.15, -0.02]].forEach(([x, z]) => { const s = new G.Clay().ink(0x24304a).melt(0.06); s.ball(x, 0.075, z + 0.05, 0.068, 0.055, 0.135).cap([x, 0.09, z - 0.02], [x * 0.9, 0.34, z - 0.04], 0.062, 0.074).ink(WHITE).ball(x, 0.030, z + 0.05, 0.074, 0.022, 0.145); m.ink(0x24304a).clay(s, 0.032, M.wood); });
    m.ink(PALE, BLUE, 1); skirt(m, { W, y0: 1.0, y1: 0.13, r0: [0.165, 0.125], r1: [0.36, 0.31], folds: 10, amp: 0.26, wind: 0.26, seed: 1, to: 0x6fa3c8, lining: 0x3f6d94, nu: 84, nv: 11 });
    m.ink(WHITE, BLUE, 2); skirt(m, { W, y0: 1.03, y1: 0.16, a0: 0.62, a1: 3.32, r0: [0.182, 0.142], r1: [0.52, 0.47], folds: 6, amp: 0.24, wind: 0.62, lift: 0.10, seed: 2.2, lining: 0x9dbfd6, nu: 56, nv: 14, to: 0xdde9ee, cut: (u) => 0.92 + 0.12 * sin(u * 3.1) });
    m.ink(WHITE, BLUE, 2); skirt(m, { W, y0: 1.03, y1: 0.20, a0: 3.10, a1: 5.72, r0: [0.186, 0.146], r1: [0.54, 0.50], folds: 6, amp: 0.24, wind: 0.74, lift: 0.20, seed: 4.6, lining: 0x9dbfd6, nu: 56, nv: 14, to: 0xdde9ee, cut: (u) => 0.88 + 0.16 * sin(u * 3.1) });
    trunk(m, WHITE); collar(m, BLUE, GOLD, 0xffffff); sash(m, RED, 0xe9b252, 1.005, 0.176, 0.137, 0.125);
    m.ink(GOLD, RUST).at(0.02, 1.0, 0.145).ball(0.036, 0.042, 0.018, 10, 6, M.metal); m.ink(0x8fd6b4).at(0.02, 1.0, 0.160).ball(0.020, 0.025, 0.012, 9, 6, M.wood); m.at();
    [[0.05, 0.06], [-0.01, 0.0]].forEach(([x, d], i) => band(m, [[x, 0.97, 0.150], [x + 0.03, 0.80, 0.215], [x + 0.01 + d * 0.3, 0.60, 0.245], [x + 0.05 - d, 0.42 - i * 0.06, 0.225]], 0.028, RED, undefined, { fx: 0.8, t: 0.008 }));
    // cloud collar over the shoulders
    m.ink(BLUE, 0xe6c272, 3); m.cloth((u, v) => { const a = lerp(0.46, TAU - 0.46, u), lobe = 0.72 + 0.28 * pow(abs(cos(a * 2)), 0.6), r = lerp(0.082, 0.300 * lobe, v), x = sin(a) * r, z = cos(a) * r * 0.78; return [x, 1.462 - 0.030 * v - 1.9 * z * z - 0.55 * x * x, z - 0.018]; }, M.silk, { nu: 72, nv: 8, hem: 1, sides: 1, lining: 0x17395c, fx: () => 0 });
    // the right hand says where; the left is tucked behind
    const R = [[-0.17, 1.35, 0], [-0.40, 1.27, 0.12], [-0.62, 1.36, 0.36]], L = [[0.17, 1.35, 0], [0.38, 1.14, -0.06], [0.30, 0.93, -0.32]];
    m.pop(); m.push([0, 0.02, 0], 0, TW, 0); m.ink(WHITE, BLUE, 2); const F = [[0.18, 1.34, 0.02], [0.42, 1.25, 0.24], [0.52, 1.34, 0.56]]; sleeve(m, F, { W, r1: 0.125, drop: 0.38, blow: 0.26, seed: 1, lining: 0x7fa9c8, to: 0xdde9ee }); void R; hand(m, [0.545, 1.352, 0.62], [0.34, 0.16, 0.93], [0.3, 1, 0], 'point', 0.94);
    const B = [[-0.18, 1.34, -0.01], [-0.42, 1.16, -0.08], [-0.50, 0.99, -0.34]]; m.ink(WHITE, BLUE, 2); sleeve(m, B, { W, r1: 0.13, drop: 0.36, blow: 0.42, seed: 3, lining: 0x7fa9c8, to: 0xdde9ee }); void L; hand(m, [-0.515, 0.97, -0.39], [-0.2, -0.45, -0.85], [-0.8, 0.5, 0], 'fist', 0.9);
    m.pop();
    // head
    head(m, [0, 1.665, 0.02], 0.196, 0, 0.04, 0, 0, 0x3f86c8); cap(m, HAIR, SHINE); m.ink(HAIR, SHINE);
    [-1, 1].forEach((q) => { tress(m, [[q * 0.02, 1.20, 0.52], [q * 0.40, 1.02, 0.86], [q * 0.78, 0.48, 0.74], [q * 0.88, -0.10, 0.60], [q * 0.80, -0.62, 0.58]], [0.12, 0.24, 0.22, 0.16, 0.01]); tress(m, [[q * 0.05, 1.18, 0.55], [q * 0.26, 1.00, 0.98], [q * 0.46, 0.62, 1.02], [q * 0.60, 0.26, 0.96]], [0.08, 0.17, 0.13, 0.01]); m.ink(HAIR, SHINE, 0, 0.35); tress(m, [[q * 0.86, 0.30, 0.42], [q * 1.00, -0.40, 0.52], [q * 0.84, -1.15, 0.82], [q * 0.80, -1.85, 0.98], [q * 0.94, -2.45, 0.90]], [0.13, 0.17, 0.14, 0.09, 0.005]); m.ink(HAIR, SHINE); });
    tress(m, [[-0.10, 1.20, 0.50], [-0.16, 1.02, 1.02], [-0.06, 0.66, 1.10], [0.02, 0.40, 1.05]], [0.06, 0.11, 0.08, 0.005]);
    m.at(0, 1.30, -0.32, -0.35).ball(0.34, 0.36, 0.34, 14, 10, M.hair); m.at(0, 1.30, -0.32, -0.35); m.ink(0x9fb0c2, 0x39465a).lathe([[0.35, -0.18], [0.39, -0.12], [0.36, 0.00], [0.37, 0.10], [0.41, 0.20], [0.34, 0.15], [0.34, -0.10]], 18, M.metal); m.at(0, 1.62, 0.0, -0.35).ink(GOLD, RUST).ball(0.10, 0.16, 0.06, 8, 6, M.metal); m.at(-0.95, 1.30, -0.32, 0, 0, -Math.PI / 2).ink(0x9fb0c2, 0x39465a).cone(0.035, 0.030, 1.9, 7, M.metal, 1); m.at(-0.98, 1.30, -0.32).ink(0x59c0a0).ball(0.085, 0.085, 0.085, 9, 6, M.wood); m.at(); m.pop();
    // and the long hair, out behind
    mane(m, HAIR, SHINE, [0, 1.70, -0.16], [0, 0.30, -1.0], 1.15, 9, 0.62, 5);
    m.crease(0.055, 1.2); return m;
  };
  /** Hair let down: n locks from a root, off along a direction, with a droop to them. */
  function mane(m, c, d, o, dir, L, n, spread, seed, tip, w) {
    const r = N.rng(seed || 1); dir = norm(dir); w = w || 0.075;
    for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) - 0.5 : 0, a = t * spread, l = L * (0.74 + 0.30 * r()) * (1 - 0.35 * abs(t)), dy = (r() - 0.5) * 0.18, x = t * 0.24, y = o[1] - abs(t) * 0.16 - (i % 2) * 0.05; m.ink(c, d, 0, 0.75).lock([[o[0] + x * 0.8, y, o[2] + 0.05], [o[0] + x * 1.25, y - 0.09, o[2] - 0.10], [o[0] + x + a * l * 0.42, y - 0.24 + dir[1] * l * 0.2 + dy * 0.4, o[2] - l * 0.42], [o[0] + x + a * l * 0.78 + 0.05 * sin(i * 2.1), y - 0.30 + dir[1] * l * 0.55 + dy, o[2] - l * 0.80], [o[0] + x + a * l + 0.09 * sin(i * 2.1), y - 0.26 + dir[1] * l + dy * 1.5, o[2] - l * 1.08]], [w * 0.7, w, w * 0.95, w * 0.62, 0.002], [w * 0.4, w * 0.42, w * 0.34, w * 0.2, 0.002], M.hair, { seg: 14, side: 7, n: [t * 1.6, 1, 0.1], ridge: 0.25, tip, from: 0.5 }); }
  }

  /* ================================ SHADE =========================== */
  X.h_shade = function () {
    const m = new G.Mesh(), W = WIND(TW), DEEP = 0x47296e, NIGHT = 0x211a30, LILAC = 0x9468c8, SILVER = 0xb9aed0, PALE = 0xd0c8e4;
    // the last sliver of the moon, laid flat, its horns swept back
    { const P = []; for (let i = 0; i <= 16; i++) { const a = (i / 16 - 0.5) * 4.5, q = 1 - cos(a); P.push([sin(a) * 1.02, -0.09 + 0.10 * q * q, -0.90 + cos(a) * 1.02]); } m.ink(0xe9e2ff, 0x9a80ff).lock(P, (u) => 0.40 * pow(max(0, sin(u * Math.PI)), 1.15) + 0.001, (u) => 0.105 * pow(max(0, sin(u * Math.PI)), 0.7) + 0.001, M.moon, { seg: 48, side: 12, n: [0, 1, 0] }); }
    m.push([0, 0.0, 0], 0, TW, 0);
    [[0.12, 0.10], [-0.14, -0.04]].forEach(([x, z]) => { const s = new G.Clay().ink(NIGHT).melt(0.06); s.ball(x, 0.075, z + 0.05, 0.064, 0.055, 0.14).cap([x, 0.09, z - 0.02], [x * 0.9, 0.42, z - 0.04], 0.060, 0.075); m.ink(NIGHT).clay(s, 0.034, M.wood); });
    m.ink(NIGHT, SILVER, 3); skirt(m, { W, y0: 1.0, y1: 0.22, a0: 0.30, a1: TAU + 0.10, r0: [0.166, 0.126], r1: [0.36, 0.32], folds: 9, amp: 0.26, wind: 0.36, seed: 1, to: 0x3d2a72, lining: 0x5b3fb0, nu: 80, nv: 11, cut: (u) => 0.86 + 0.16 * abs(sin(u * 6.3)) });
    m.ink(DEEP, SILVER, 1); skirt(m, { W, y0: 1.03, y1: 0.52, a0: 0.75, a1: TAU - 0.75, r0: [0.182, 0.142], r1: [0.40, 0.37], folds: 8, amp: 0.24, wind: 0.36, seed: 3, lining: LILAC, nu: 66, nv: 8, cut: (u) => 0.80 + 0.30 * abs(sin(u * 9.4)) });
    trunk(m, NIGHT); collar(m, 0x5a3cb4, SILVER, 0x120c22); sash(m, 0xb9a8ee, undefined, 1.005, 0.178, 0.138, 0.10); m.ink(0xa79fc0, 0x4a4068); m.at(0, 1.0, 0.150, Math.PI / 2, 0, 0).torus(0.040, 0.010, 18, 6, M.metal); m.at();
    const F = [[0.18, 1.34, 0.02], [0.44, 1.22, 0.18], [0.60, 1.30, 0.46]], B = [[-0.18, 1.34, -0.01], [-0.46, 1.24, 0.0], [-0.70, 1.33, 0.10]];
    m.ink(DEEP, SILVER, 3); sleeve(m, F, { W, r1: 0.115, drop: 0.30, blow: 0.24, seed: 1, lining: LILAC }); m.ink(DEEP, SILVER, 3); sleeve(m, B, { W, r1: 0.115, drop: 0.32, blow: 0.34, seed: 2, lining: LILAC }); hand(m, [0.62, 1.325, 0.53], [0.42, 0.42, 0.80], [-0.1, 1, -0.4], 'open', 0.92, 0xf3dcd6); hand(m, [-0.765, 1.36, 0.125], [-0.86, 0.42, 0.22], [0.3, 1, 0], 'open', 0.92, 0xf3dcd6, 1);
    m.pop();
    // the cloak, in rags at the end
    { const rx = K.prof([0.10, 0.27, 0.35, 0.47, 0.60, 0.70]), rz = K.prof([0.10, 0.19, 0.24, 0.30, 0.34, 0.36]), yy = K.prof([1.485, 1.42, 1.24, 1.03, 0.86, 0.74]); m.ink(DEEP, SILVER, 1).cloth((u, v) => { const a = lerp(1.05, TAU - 1.05, u), t = v * (0.80 + 0.24 * pow(abs(sin(u * Math.PI * 3.5)), 0.8)), f = 1 + 0.20 * (pleat(a * 8 + sin(a * 3)) - 0.5) * ss(0.12, 0.8, t), sx = sin(a), cz = cos(a), g = pow(max(0, t - 0.12), 1.55) * (0.55 + 0.45 * (0.5 - 0.5 * cz)) * 1.45; return [sx * rx(t) * f, yy(t) + 0.10 * t * sin(t * 6 + a * 2), cz * rz(t) * f - g - 0.015]; }, M.silk, { nu: 84, nv: 18, hem: 1, sides: 1, lining: LILAC, to: 0x2a1a48, fx: (u, v) => 0.9 * v * v }); }
    // the hood
    head(m, [0, 1.665, 0.02], 0.190, 0, 0.05, 0, 1, 0x9a5cff, 0xf3dcd6); cap(m, PALE, 0xffffff); m.ink(PALE, 0xffffff);
    tress(m, [[0.16, 1.16, 0.50], [0.10, 0.98, 1.02], [-0.28, 0.42, 1.10], [-0.52, -0.05, 0.98], [-0.62, -0.42, 0.86]], [0.10, 0.22, 0.24, 0.15, 0.005]); tress(m, [[0.10, 1.16, 0.50], [0.30, 0.96, 1.00], [0.58, 0.50, 0.96], [0.76, 0.02, 0.74]], [0.10, 0.20, 0.17, 0.01]); tress(m, [[0.02, 1.16, 0.55], [-0.06, 0.92, 1.08], [0.02, 0.56, 1.10], [0.14, 0.30, 1.04]], [0.07, 0.15, 0.10, 0.005]);
    [-1, 1].forEach((q) => { m.ink(PALE, 0xffffff, 0, 0.55); tress(m, [[q * 0.72, 0.42, 0.62], [q * 0.92, -0.35, 0.70], [q * 0.74, -1.15, 0.86], [q * 0.86, -2.0, 0.80], [q * 1.10, -2.75, 0.36], [q * 1.22, -3.3, -0.35]], [0.13, 0.22, 0.24, 0.20, 0.12, 0.005]); m.ink(PALE, 0xffffff, 0, 0.4); tress(m, [[q * 0.70, 0.50, 0.60], [q * 0.84, -0.10, 0.84], [q * 0.70, -0.72, 0.92], [q * 0.62, -1.30, 0.94]], [0.10, 0.13, 0.10, 0.004]); });
    { const rx = K.prof([0.02, 0.50, 0.98, 1.24, 1.27, 1.12]), ry = K.prof([0.02, 0.50, 1.02, 1.36, 1.46, 1.30]), C = curve([[0.95, -2.05], [0.62, -1.62], [0.30, -1.02], [0.14, -0.35], [0.06, 0.28], [0.02, 0.86]], 40); m.ink(DEEP, SILVER, 1).cloth((u, v) => { const A = lerp(3.14, 2.32, ss(0.52, 0.90, v)), a = lerp(-A, A, u), c = C[Math.round(v * 40)], w = 1 + 0.035 * sin(a * 5 + v * 7) * (1 - v), peak = 0.24 * max(0, cos(a)) * ss(0.7, 1, v), lo = ss(1.5, 2.3, abs(a)); return [sin(a) * rx(v) * w * (1 - 0.10 * lo), c[0] + cos(a) * ry(v) * w, c[1] + peak - 0.30 * lo * v]; }, M.silk, { nu: 48, nv: 20, hem: 1, sides: 0, lining: 0x160e2c, th: 0.07, fx: () => 0 }); }
    m.pop(); [-1, 1].forEach((q) => { m.at(q * 0.205, 1.395, 0.085, 1.2, q * 0.4, 0).ink(0xa79fc0, 0x4a4068).torus(0.040, 0.012, 16, 6, M.metal); }); m.at().ink(0xa79fc0, 0x4a4068).lock([[-0.19, 1.385, 0.105], [-0.08, 1.325, 0.155], [0.08, 1.325, 0.155], [0.19, 1.385, 0.105]], 0.008, 0.008, M.metal, { seg: 12, side: 5 });
    m.crease(0.055, 1.2); return m;
  };

  /* ================================ BELL ============================ */
  /** A temple bell, two units tall, its lip at 0. */
  function bell(m, seg, fine) {
    const B = 0xa8742e, D = 0x2f4a3c; m.ink(B, D); m.lathe([[0.80, 0.12], [0.92, 0.02], [0.98, 0.0], [1.0, 0.05], [0.96, 0.16], [0.89, 0.34], [0.83, 0.62], [0.80, 1.0], [0.77, 1.36], [0.71, 1.62], [0.58, 1.84], [0.38, 1.98], [0.16, 2.04], [0, 2.05]], seg, M.metal, { wave: 0.035, waves: 8 });
    [[0.915, 0.27, 0.028], [0.875, 0.44, 0.020], [0.805, 1.02, 0.024], [0.735, 1.56, 0.026]].forEach(([r, y, t]) => m.at(0, y, 0).torus(r, t, seg + 4, 6, M.metal)); m.at();
    if (fine) for (let q = 0; q < 4; q++) { const a = (q / 4) * TAU + 0.4; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const b = a + (i - 1) * 0.26, y = 1.12 + j * 0.15, r = 0.815 - j * 0.018; m.at(sin(b) * r, y, cos(b) * r).ball(0.045, 0.045, 0.045, 7, 5, M.metal); } m.at(sin(a + 0.785) * 0.84, 0.74, cos(a + 0.785) * 0.84, Math.PI / 2, 0, 0); m.push([sin(a + 0.785) * 0.835, 0.73, cos(a + 0.785) * 0.835], 0, a + 0.785, 0).at(0, 0, 0, Math.PI / 2).torus(0.15, 0.018, 18, 5, M.metal); m.at(0, 0, 0).ball(0.075, 0.075, 0.03, 10, 6, M.metal); m.pop(); m.lock([[sin(a + 0.55) * 0.86, 0.50, cos(a + 0.55) * 0.86], [sin(a + 0.55) * 0.81, 1.0, cos(a + 0.55) * 0.81], [sin(a + 0.55) * 0.745, 1.52, cos(a + 0.55) * 0.745]], 0.016, 0.016, M.metal, { seg: 5, side: 5 }); m.lock([[sin(a + 1.02) * 0.86, 0.50, cos(a + 1.02) * 0.86], [sin(a + 1.02) * 0.81, 1.0, cos(a + 1.02) * 0.81], [sin(a + 1.02) * 0.745, 1.52, cos(a + 1.02) * 0.745]], 0.016, 0.016, M.metal, { seg: 5, side: 5 }); }
    const s = new G.Clay().ink(B).melt(0.06); s.limb([[-0.30, 1.98, 0], [-0.27, 2.22, 0], [-0.10, 2.38, 0], [0.10, 2.38, 0], [0.27, 2.22, 0], [0.30, 1.98, 0]], [0.12, 0.09, 0.085, 0.085, 0.09, 0.12]); [-1, 1].forEach((q) => s.ball(q * 0.34, 2.06, 0.02, 0.13, 0.12, 0.12).cap([q * 0.24, 2.28, 0], [q * 0.42, 2.40, 0], 0.05, 0.015)); s.ball(0, 2.46, 0, 0.09); m.ink(B, D).clay(s, 0.055, M.metal); return m;
  }
  X.bell = function () { const m = new G.Mesh(); bell(m, 40, 1); return m.crease(0.12, 1.0); };
  X.h_bell = function () {
    const m = new G.Mesh(), RED = 0xa83222, SAF = 0xdd8a28, LAC = 0x94301f, TAN = 0xe0a273;
    // the wooden fish
    { const s = new G.Clay().ink(LAC).melt(0.16); s.ball(0, -0.37, -0.08, 0.80, 0.42, 0.96).ball(0, -0.34, 0.52, 0.74, 0.43, 0.52).limb([[0, -0.30, -0.86], [0, -0.14, -1.14], [0, 0.10, -1.26]], [0.26, 0.17, 0.11]); s.melt(0.08); [-1, 1].forEach((q) => s.ball(q * 0.50, -0.10, 0.70, 0.21, 0.20, 0.20)); m.ink(LAC, 0xd9882e, 2).clay(s, 0.058, M.wood, { uv: (x, y, z) => [Math.atan2(x, y + 0.62) * 0.62 + 5, z + 5] }); }
    [-1, 1].forEach((q) => { m.at(q * 0.545, -0.065, 0.80, 0, 0, 0).ink(0xf7f0dc).ball(0.150, 0.150, 0.130, 14, 10, M.wood); m.at(q * 0.580, -0.040, 0.875).ink(0x191014).ball(0.082, 0.086, 0.066, 12, 8, M.wood); m.at(q * 0.615, 0.005, 0.925).ink(0xffffff).ball(0.022, 0.022, 0.016, 6, 5, M.matte); m.push([q * 0.52, -0.075, 0.755], 1.25, q * 0.55, 0).ink(GOLD, RUST).at().torus(0.168, 0.024, 22, 6, M.metal); m.pop(); });
    { const on = (a, y, e) => { const c = Math.sqrt(max(0, 1 - pow((y + 0.34) / 0.43, 2))); return [(0.74 + e) * sin(a) * c, y, 0.52 + (0.52 + e) * cos(a) * c]; }, lip = (a, q) => { const k = a / 1.18; return -0.485 + 0.13 * k * k + q * 0.085 * pow(1 - k * k, 0.8); }; // a mouth that has just been hit
      m.ink(0x2a0a08).cloth((u, v) => { const a = lerp(1.18, -1.18, u); return on(a, lerp(lip(a, 1), lip(a, -1), v), 0.030); }, M.matte, { nu: 24, nv: 4, th: 0.01, fx: () => 0, lining: 0x2a0a08, tilt: 0 }); m.ink(GOLD, RUST); [1, -1].forEach((q) => { const P = []; for (let i = 0; i <= 12; i++) { const a = lerp(-1.18, 1.18, i / 12); P.push(on(a, lip(a, q), 0.040)); } m.lock(P, 0.030, 0.030, M.metal, { seg: 30, side: 7, n: [0, 1, 0] }); }); }
    [-1, 1].forEach((q) => { [0, 1, 2].forEach((i) => m.ink(0xd9882e, 0xf2c867, 0, 0.12).lock([[q * 0.66, -0.36 - i * 0.05, 0.20 - i * 0.12], [q * 0.96, -0.24 - i * 0.09, 0.02 - i * 0.12], [q * (1.22 - i * 0.10), -0.20 - i * 0.12, -0.34 - i * 0.10]], [0.05, 0.12, 0.005], [0.03, 0.028, 0.004], M.wood, { seg: 8, side: 8, n: [0, 1, 0.2] })); [0, 1, 2].forEach((i) => m.ink(0xd9882e, 0xf2c867, 0, 0.14).lock([[q * 0.02, 0.06, -1.25], [q * (0.16 + i * 0.12), 0.30 - i * 0.06, -1.34 - i * 0.05], [q * (0.22 + i * 0.24), 0.62 - i * 0.20, -1.52 - i * 0.12]], [0.06, 0.12, 0.004], [0.04, 0.03, 0.004], M.wood, { seg: 8, side: 8, n: [0, 0.4, 1] })); });
    m.at(0, 0.04, 0.02, 0, 0, 0, [1, 1, 1.06]).ink(0xc79a56, 0x7a5426, 1).lathe([[0, 0.05], [0.52, 0.05], [0.64, 0.02], [0.66, -0.04], [0.60, -0.10]], 30, M.matte); m.at();
    m.push([0, 0.10, 0.02], 0, -0.16, 0);
    // legs folded under the robe
    { const s = new G.Clay().ink(SAF).melt(0.13); [-1, 1].forEach((q) => s.limb([[q * 0.18, 0.18, 0.0], [q * 0.58, 0.13, 0.26], [q * -0.06, 0.08, 0.50]], [0.21, 0.165, 0.115])); s.ball(0, 0.30, 0.0, 0.42, 0.28, 0.36).ball(0, 0.02, 0.12, 0.60, 0.10, 0.52); s.bump = (x, y, z) => 0.016 * (pleat(Math.atan2(x, z - 0.1) * 13 + Math.hypot(x, z) * 9, 0.6) - 0.6) * ss(0.10, 0.34, Math.hypot(x, z)); m.ink(SAF, RED).clay(s, 0.036, M.silk, { uv: () => [9, 9] }); const f = new G.Clay().ink(TAN).melt(0.05); f.ball(-0.20, 0.17, 0.60, 0.115, 0.055, 0.070, [0, 0.3, 0.2]); m.ink(TAN).clay(f, 0.036, M.skin, { uv: () => [0, 99] }); }
    const body = (s, d) => s.ball(0, 0.56, 0.08, 0.405 + d, 0.40 + d, 0.355 + d).ball(0, 0.96, -0.01, 0.385 + d, 0.29 + d, 0.275 + d);
    { const s = new G.Clay().ink(TAN).melt(0.14); body(s, -0.012).cap([-0.12, 1.16, -0.02], [-0.33, 1.10, -0.01], 0.145).cap([0, 1.15, 0.0], [0, 1.34, 0.02], 0.15, 0.13); s.melt(0.07).limb([[-0.36, 1.09, 0.0], [-0.56, 0.80, 0.14], [-0.22, 0.86, 0.44]], [0.145, 0.115, 0.080]); s.melt(0.06).ball(-0.17, 1.00, 0.22, 0.14, 0.10, 0.07); m.ink(TAN).clay(s, 0.048, M.skin, { uv: () => [0, 99] }); }
    { const s = new G.Clay().ink(RED).melt(0.12); body(s, 0.012).cap([0.10, 1.17, -0.02], [0.35, 1.09, -0.01], 0.158); s.bump = (x, y, z) => 0.012 * sin((x * 0.75 + y * 0.66) * 26 + z * 4) * ss(-0.5, 0.2, x); s.melt(0.012).add((x, y) => 0.742 - (-0.755 * x + 0.656 * y), 0, 0, 0, 0, 1); m.ink(RED, 0xf0bf5a, 4).clay(s, 0.044, M.silk, { uv: (x, y, z) => [y + 0.02, 5 + Math.atan2(x, z) * 0.42] }); }
    m.ink(0xf0bf5a, RUST).lock([[0.13, 1.300, -0.10], [0.10, 1.262, 0.12], [-0.02, 1.13, 0.268], [-0.17, 0.95, 0.335], [-0.31, 0.775, 0.345], [-0.42, 0.65, 0.22], [-0.44, 0.62, 0.05]], 0.034, 0.016, M.metal, { seg: 26, side: 6, n: out([0, 0.8, 0]) });
    m.ink(SAF, RED, 1); sleeve(m, [[0.31, 1.10, 0.0], [0.60, 0.86, 0.12], [0.60, 0.80, 0.44]], { W: [0, 0, -1], r0: 0.155, r1: 0.165, drop: 0.24, blow: 0.12, seed: 2, lining: 0x8f4a16, fold: 0.05 }); hand(m, [0.60, 0.80, 0.52], [0.0, 0.1, 1], [1, 0.4, 0], 'fist', 1.15, TAN); hand(m, [-0.115, 0.97, 0.47], [0.10, 1, 0.12], [-1, 0.1, 0.5], 'palm', 1.2, TAN);
    m.ink(0x7a4a22, 0x4a2a12).tube([[0.60, 0.70, 0.34], [0.615, 0.80, 0.60], [0.64, 0.93, 0.98]], [0.024, 0.026, 0.022], 7, M.wood); m.at(0.645, 0.96, 1.07).ink(LAC).ball(0.115, 0.125, 0.115, 14, 10, M.wood); m.at();
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, z = cos(a), x = sin(a), f = max(0, z); m.at(x * 0.30, 1.275 - f * f * 0.30, 0.03 + z * (0.24 + 0.06 * f)).ink(0x6b2a16).ball(0.047, 0.047, 0.047, 9, 7, M.wood); } m.at(0, 0.90, 0.385).ink(GOLD, RUST).ball(0.050, 0.060, 0.045, 9, 7, M.metal); m.at();
    head(m, [0, 1.565, 0.08], 0.232, 0.10, 0.02, 0, 2, 0x3a2010, TAN); [-1, 1].forEach((q) => [0, 1, 2].forEach((k) => m.at(q * 0.20, 1.10 + (k === 0 ? 0.02 : k === 1 ? 0.045 : 0.01), 0.42 - k * 0.32).ink(0xa8694a).ball(0.055, 0.052, 0.055, 7, 4, M.matte))); m.at(); m.pop();
    m.push([0, 0.34, -0.66], 0.16, 0, 0, 0.47); bell(m, 26, 1); m.pop(); [-1, 1].forEach((q) => m.ink(0x6b3a1c).lock([[q * 0.30, 0.62, -0.30], [q * 0.36, 1.05, -0.22], [q * 0.26, 1.26, -0.04]], 0.030, 0.012, M.silk, { seg: 8, side: 5, n: [q, 0.2, 0.3] }));
    m.pop(); m.crease(0.07, 1.15); return m;
  };

  /* ================================ BLOOM =========================== */
  /** One petal: from r0 out to r0 + L, w wide, climbing by up, its rim gone ragged. */
  function petal(m, a, r0, L, w, up, y, o) { o = o || {}; const sd = o.seed || a * 7, ca = cos(a), sa = sin(a); return m.cloth((u, v) => { const k = (u - 0.5) * 2, rim = 1 - 0.16 * k * k - (o.notch === undefined ? 0.055 : o.notch) * (0.5 + 0.5 * cos(k * 7.5 + sd)), r = r0 + L * v * lerp(1, rim, v), wd = w * pow(max(0, sin(Math.PI * (0.10 + (o.point ? 0.90 : 0.66) * v))), 0.62), s = k * wd, h = y + up * pow(v, o.curl || 1.7) + (o.cup === undefined ? 0.12 : o.cup) * k * k * (0.3 + v) + (o.point ? 0 : 0.034) * v * v * sin(k * 6 + sd) - (o.fall || 0) * pow(v, 4); return [sa * r + ca * s, h, ca * r - sa * s]; }, o.mat === undefined ? M.petal : o.mat, Object.assign({ nu: 16, nv: 9, th: 0.012, hem: 1, lining: 'same' }, o)); }
  /** A small flower facing +y. */
  /** A small flower, face up: two rings of plump petals, paler towards the middle. */
  function posy(m, r, c, to, n) {
    n = n || 5; const fine = r > 0.15; for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { const a = ((i + q * 0.5) / n) * TAU, d = r * (q ? 0.36 : 0.60); m.ink(c); if (q) m.c = K.mix(K.lin(c), K.lin(to), 0.6); m.at(sin(a) * d, r * (q ? 0.20 : 0.08), cos(a) * d, q ? -0.75 : -0.35, a, 0).ball(r * (q ? 0.28 : 0.38), r * 0.10, r * (q ? 0.32 : 0.43), fine ? 12 : 8, fine ? 7 : 5, M.petal); }
    m.at(0, r * 0.26, 0).ink(0xf4c44e, 0xb86a18).ball(r * 0.20, r * 0.16, r * 0.20, 8, 5, M.matte); m.at();
  }
  X.h_bloom = function () {
    const m = new G.Mesh(), W = WIND(TW), ROSE = 0xd8436a, BLUSH = 0xffd9d8, LEAF = 0x3f9a74, PLUM = 0x43202c, GLOSS = 0xe58aa2;
    for (let i = 0; i < 5; i++) { m.ink(0x2f7a55); petal(m, (i / 5) * TAU + 0.5, 0.30, 1.16, 0.24, 0.02, -0.22, { point: 1, to: 0x7cc48a, notch: 0, cup: 0.05, mat: M.petal, nu: 12, nv: 12, fx: (u, v) => 0.12 * v }); }
    for (let i = 0; i < 8; i++) { m.ink(0xe8567e); petal(m, (i / 8) * TAU, 0.14, 1.12, 0.46, 0.20, -0.18, { to: 0xffd6da, dye: (u, v) => ss(0.10, 0.95, v), fx: (u, v) => 0.10 * v * v, fall: 0.06, nu: 22, nv: 11 }); }
    for (let i = 0; i < 7; i++) { m.ink(0xe04a76); petal(m, ((i + 0.5) / 7) * TAU, 0.10, 0.86, 0.40, 0.34, -0.12, { to: 0xffc3cd, dye: (u, v) => ss(0.15, 1, v), fx: (u, v) => 0.08 * v * v, nu: 20, nv: 10 }); }
    for (let i = 0; i < 6; i++) { m.ink(0xd63c6a); petal(m, (i / 6) * TAU + 0.2, 0.10, 0.54, 0.32, 0.40, -0.06, { to: 0xffb0c0, dye: (u, v) => ss(0.2, 1, v), curl: 1.35, fx: (u, v) => 0.06 * v * v, nu: 18, nv: 9 }); }
    for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.10 + 0.012 * i; m.at(cos(a) * r, 0.05 + (i % 3) * 0.02, sin(a) * r).ink(0xf7cf55, 0xb86a18).ball(0.026, 0.026, 0.026, 6, 4, M.matte); } m.at();
    m.push([0, 0.03, 0], 0, TW, 0);
    [[0.10, 0.10], [-0.11, 0.0]].forEach(([x, z]) => { const s = new G.Clay().ink(ROSE).melt(0.05); s.ball(x, 0.06, z + 0.05, 0.050, 0.045, 0.115); m.ink(ROSE).clay(s, 0.030, M.wood); });
    m.ink(0xfff3ee, 0xe9b65a, 3); skirt(m, { W, y0: 1.13, y1: 0.09, r0: [0.150, 0.122], r1: [0.44, 0.40], folds: 13, amp: 0.26, wind: 0.34, seed: 2, to: LEAF, dye: (u, v) => ss(0.30, 1, v), lining: 0x2b6d52, nu: 104, nv: 13, crisp: 0.8 });
    for (let q = 0; q < 2; q++) for (let i = 0; i < 6; i++) { const a = ((i + q * 0.5) / 6) * TAU + 0.26, L = q ? 0.40 : 0.60, w = q ? 0.17 : 0.20, sa = sin(a), ca = cos(a), lee = 0.5 + 0.5 * (sa * W[0] + ca * W[2]); m.ink(q ? 0xf0668a : 0xe84a76); m.cloth((u, v) => { const k = (u - 0.5) * 2, wd = w * pow(max(0, sin(Math.PI * (0.20 + 0.72 * v))), 0.7), r = 0.150 + (q ? 0.035 : 0.015) + 0.22 * pow(v, 1.3) - 0.030 * k * k, g = 0.22 * v * v * lee, s = k * wd; return [sa * r + ca * s + W[0] * g, 1.10 - L * v * (1 - 0.14 * k * k) + 0.05 * v * v, (ca * r - sa * s) * 0.90 + W[2] * g]; }, M.petal, { nu: 8, nv: 7, hem: 1, to: 0xffd9dc, dye: (u, v) => ss(0.25, 1, v), lining: 0xc23a62, fx: (u, v) => 0.30 * v * v }); }
    trunk(m, 0xfff3ee, { w: 0.90, bust: 1 }); collar(m, 0xf59ab0, 0xe9b65a, 0xffffff, { w: 0.030, low: 1.12, end: 0.085, z: 0.150 }); sash(m, ROSE, 0xe9b65a, 1.115, 0.160, 0.132, 0.085);
    [[0.03, 0.05], [-0.03, 0.0]].forEach(([x, d], i) => band(m, [[x, 1.09, 0.150], [x + 0.03, 0.92, 0.230], [x + 0.01 + d * 0.3, 0.70, 0.290], [x + 0.05 - d, 0.50 - i * 0.07, 0.310]], 0.022, ROSE, undefined, { fx: 0.8, t: 0.008 })); m.at(0, 1.10, 0.150); m.push([0, 1.10, 0.155], Math.PI / 2, 0, 0); posy(m, 0.075, ROSE, 0xffc3cd); m.pop();
    m.ink(0xfff3ee, 0xee6f90, 1); sleeve(m, [[0.155, 1.335, 0], [0.42, 1.17, 0.14], [0.66, 1.22, 0.36]], { W, r0: 0.075, r1: 0.115, drop: 0.38, blow: 0.26, seed: 1, lining: 0xf6a8ba, to: 0xffc9d0 }); hand(m, [0.70, 1.245, 0.42], [0.55, 0.42, 0.72], [-0.3, 1, -0.3], 'open', 0.82);
    m.ink(0xfff3ee, 0xee6f90, 1); sleeve(m, [[-0.155, 1.335, 0], [-0.38, 1.15, 0.06], [-0.55, 1.16, 0.28]], { W, r0: 0.075, r1: 0.115, drop: 0.36, blow: 0.36, seed: 2, lining: 0xf6a8ba, to: 0xffc9d0 }); hand(m, [-0.585, 1.17, 0.335], [-0.45, 0.1, 0.85], [-0.2, 1, 0], 'fist', 0.80, SKIN, 1);
    // the basket on that arm
    m.push([-0.60, 0.80, 0.36], 0, 0.3, 0); m.ink(0xc89a5a, 0x7a5426, 1).lathe([[0.01, 0], [0.13, 0.0], [0.17, 0.10], [0.19, 0.21], [0.205, 0.22], [0.19, 0.24], [0.16, 0.20], [0.02, 0.19]], 18, M.matte); m.ink(0x9a6a34).lock([[-0.185, 0.21, 0], [-0.15, 0.40, 0], [0, 0.47, 0], [0.15, 0.40, 0], [0.185, 0.21, 0]], 0.014, 0.010, M.matte, { seg: 14, side: 5, n: [0, 0, 1] }); [[0, 0.24, 0, ROSE], [0.10, 0.22, 0.05, 0xf7b8c4], [-0.09, 0.22, 0.07, 0xffffff], [0.02, 0.22, -0.11, 0xf59ab0], [-0.10, 0.21, -0.06, ROSE], [0.03, 0.22, 0.13, 0xf59ab0]].forEach(([x, y, z, c], i) => { m.push([x, y, z], z * 3, i, -x * 3); posy(m, 0.085, c, 0xffe9ea, 5); m.pop(); }); m.pop();
    m.pop();
    // a long scarf, looped behind
    m.ink(0x8fdcb8, 0xe9b65a, 0, 0); const PB = [[0.46, 1.20, 0.34], [0.56, 0.98, 0.06], [0.46, 0.96, -0.48], [0.12, 1.22, -0.78], [-0.34, 1.30, -0.70], [-0.68, 1.06, -0.24], [-0.82, 0.88, 0.02], [-0.88, 0.70, -0.20], [-0.86, 0.60, -0.50]]; m.lock(PB, 0.066, 0.006, M.silk, { seg: 48, side: 6, n: [0, 0.8, 0.6] }); m.lock([[0.46, 1.20, 0.34], [0.66, 0.92, 0.22], [0.74, 0.74, -0.10], [0.72, 0.70, -0.48]], [0.055, 0.066, 0.066, 0.066], 0.006, M.silk, { seg: 22, side: 6, n: [0, 0.8, 0.6] });
    head(m, [0, 1.625, 0.025], 0.196, 0.05, 0.05, -0.05, 3, 0xb8506a, 0xfbd5bb); cap(m, PLUM, GLOSS, { low: -0.36, high: 0.92 }); m.ink(PLUM, GLOSS);
    [-0.62, -0.32, 0, 0.32, 0.62].forEach((x, i) => tress(m, [[x * 0.35, 1.16, 0.55], [x * 0.75, 0.98, 0.98 - abs(x) * 0.15], [x * 0.98, 0.62, 1.09 - abs(x) * 0.34], [x * 1.02, 0.30 + (i % 2) * 0.06, 1.03 - abs(x) * 0.36]], [0.12, 0.20, 0.19, 0.03]));
    [-1, 1].forEach((q) => { tress(m, [[q * 0.40, 1.02, 0.55], [q * 0.84, 0.55, 0.62], [q * 0.95, -0.10, 0.54], [q * 0.86, -0.72, 0.56], [q * 0.74, -1.05, 0.62]], [0.10, 0.20, 0.18, 0.12, 0.005]);
      m.at(q * 0.62, 1.02, -0.18).ball(0.30, 0.28, 0.30, 14, 10, M.hair); m.at(); const L = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * TAU; L.push([q * (0.80 + 0.34 * sin(a * 1) * 0.9 + 0.24), 1.50 + 0.46 * -cos(a), -0.18 - 0.10 * sin(a)]); } m.lock(L, 0.125, 0.115, M.hair, { seg: 30, side: 8, n: [0, 0, 1] });
      m.ink(ROSE).at(q * 0.66, 1.16, -0.18, 0.1, 0, q * -0.75).torus(0.27, 0.055, 18, 6, M.silk); m.at(); m.ink(ROSE, ROSE, 0, 0.5); [0, 1].forEach((i) => m.lock([[q * 0.86, 1.00, -0.22], [q * (1.16 + i * 0.1), 0.62, -0.42], [q * (1.22 + i * 0.16), 0.05, -0.62 - i * 0.2], [q * (1.36 + i * 0.1), -0.40, -1.10 - i * 0.3]], [0.05, 0.10, 0.10, 0.07], 0.022, M.silk, { seg: 14, side: 6, n: [q, 0.3, 0.4] })); m.ink(PLUM, GLOSS); });
    m.push([0.86, 0.72, 0.42], 0.6, 0.5, -1.0); posy(m, 0.34, ROSE, 0xffd6da, 6); m.pop(); m.push([0.98, 0.30, 0.30], 0.8, 0.4, -1.2); posy(m, 0.19, 0xffffff, 0xffe9ea); m.pop(); m.pop();
    mane(m, PLUM, GLOSS, [0, 1.60, -0.14], [0, 0.10, -1.0], 0.86, 7, 0.50, 11, 0x8a3f55, 0.066);
    m.crease(0.055, 1.15); return m;
  };

  /* ================================ STORM =========================== */
  X.h_storm = function () {
    const m = new G.Mesh(), TS = -0.88, W = WIND(TS), IND = 0x33508c, DARK = 0x1d2338, YEL = 0xf0b63a, CREAM = 0xeadfc4, TAN = 0xe8ab7e;
    // the kite: a swallow, wings bowed by the wind
    const wing = (x) => 0.02 + 0.20 * pow(abs(x) / 1.4, 1.7);
    m.ink(0xc93420, 0x1c2a66, 2).cloth((u, v) => { const x = (u - 0.5) * 2.8, a = abs(x) / 1.4, zf = 1.58 - 1.46 * pow(a, 1.35), zb = -0.78 + 0.74 * pow(a, 0.72); return [-x, wing(x) - 0.03 * sin(v * Math.PI) - 0.02, lerp(zf, zb, v)]; }, M.silk, { nu: 40, nv: 12, hem: 1, sides: 0, th: 0.022, to: 0xf0a41e, dye: (u) => ss(0.34, 0.92, abs(u - 0.5) * 2), lining: 0xe8b04a, fx: (u, v) => 0.10 * v * pow(abs(u - 0.5) * 2, 2) });
    [-1, 1].forEach((q) => { m.ink(0x1c2a66, 0, 0, 0.25).lock([[q * 0.08, 0.0, -0.58], [q * 0.24, 0.02, -1.08], [q * 0.46, 0.07, -1.52], [q * 0.74, 0.14, -2.0]], [0.10, 0.17, 0.13, 0.004], 0.012, M.silk, { seg: 14, side: 6, n: [0, 1, 0] }); m.ink(YEL, 0, 0, 0.25).lock([[q * 0.10, 0.016, -0.70], [q * 0.24, 0.034, -1.08], [q * 0.44, 0.080, -1.46]], [0.02, 0.06, 0.004], 0.012, M.silk, { seg: 10, side: 6, n: [0, 1, 0] });
      const ex = q * 0.42, ez = 0.66, y = wing(ex) + 0.002; [[0.215, YEL], [0.175, 0xf7f0dc], [0.120, 0x1c2a66], [0.050, 0xf7f0dc]].forEach(([r, c], i) => m.at(ex + (i === 3 ? 0.03 : 0), y + i * 0.007, ez + (i === 3 ? 0.03 : i === 2 ? 0.02 : 0), 0, 0, q * 0.06, [1, 1, 1.12]).ink(c).lathe([[r, -0.02], [r, 0.004], [r * 0.9, 0.008], [0, 0.009]], 20, M.matte)); m.at(); });
    { const Z = [[-0.02, -0.02], [0.16, -0.02], [0.05, -0.22], [0.17, -0.22], [-0.08, -0.62], [-0.01, -0.34], [-0.13, -0.34]]; const y = 0.012, b = m.n; m.ink(YEL); Z.forEach(([x, z]) => m.vert(x, y, z, 0, 1, 0, M.matte)); [[0, 1, 2], [0, 2, 6], [6, 2, 5], [5, 2, 3], [5, 3, 4]].forEach(([p, q, r]) => m.i.push(b + p, b + q, b + r)); }
    m.ink(0xcaa564, 0x7a5426, 2); m.tube([[0, -0.045, 1.66], [0, -0.075, 0.4], [0, -0.07, -0.84]], [0.022, 0.028, 0.022], 7, M.matte); m.tube([[-1.42, 0.17, 0.08], [-0.70, 0.005, 0.45], [0, -0.075, 0.62], [0.70, 0.005, 0.45], [1.42, 0.17, 0.08]], [0.016, 0.022, 0.026, 0.022, 0.016], 7, M.matte); m.at(0, 0.0, 1.62).ink(YEL, RUST).ball(0.055, 0.045, 0.085, 10, 7, M.metal); m.at();
    m.push([0, 0.0, 0], 0, TS, 0);
    // legs braced fore and aft
    const legs = [[[0.085, 0.94, 0.0], [0.31, 0.60, 0.26], [0.30, 0.17, 0.235]], [[-0.085, 0.94, 0.0], [-0.30, 0.58, -0.02], [-0.34, 0.17, -0.26]]];
    { const s = new G.Clay().ink(DARK).melt(0.07); s.ball(0, 0.96, 0, 0.165, 0.12, 0.125); legs.forEach(([a, b, c]) => s.limb([a, b, K.mix(b, c, 0.55)], [0.125, 0.125, 0.098])); s.bump = (x, y, z) => 0.007 * sin(y * 46 + x * 9 + z * 7); m.ink(DARK).clay(s, 0.040, M.silk, { uv: () => [9, 9] }); }
    legs.forEach(([, b, c], i) => { const a = K.mix(b, c, 0.52); m.ink(CREAM, 0x9a8a6a, 2).lock([a, K.mix(a, c, 0.5), c], [0.076, 0.066, 0.052], [0.076, 0.066, 0.052], M.matte, { seg: 6, side: 10 }); const s = new G.Clay().ink(DARK).melt(0.05); s.ball(c[0] + 0.04, 0.085, c[2] + 0.05, 0.066, 0.060, 0.125, [0, 0.6, 0]).cap([c[0], 0.10, c[2]], [c[0], 0.20, c[2]], 0.058, 0.060).ink(YEL).ball(c[0] + 0.04, 0.036, c[2] + 0.05, 0.074, 0.022, 0.135, [0, 0.6, 0]); m.ink(DARK).clay(s, 0.032, M.wood); void i; });
    trunk(m, TAN, { w: 1.02 }); m.each(0, (p) => { if (p[6] === M.silk && p[7] === 9 && abs(p[9] - K.lin(TAN)[0]) < 1e-6) { p[6] = M.skin; p[7] = 0; p[8] = 99; } });
    m.ink(CREAM, 0xb8a884, 0).cloth((u, v) => { const a = u * TAU, r = 1 + 0.02 * sin(v * 22 + a); return [sin(a) * 0.190 * r, 1.235 - 0.15 * v + 0.014 * sin(a + 1), cos(a) * 0.146 * r + 0.004]; }, M.silk, { nu: 32, nv: 9, wrap: 1, th: 0.012, fx: () => 0 });
    { const rx = K.prof([0.085, 0.250, 0.262, 0.225, 0.270, 0.380]), rz = K.prof([0.080, 0.145, 0.190, 0.165, 0.210, 0.330]), yy = K.prof([1.480, 1.425, 1.24, 1.04, 0.90, 0.70]); m.ink(IND, YEL, 2).cloth((u, v) => { const a = lerp(0.52, TAU - 0.52, u), t = v, f = 1 + 0.16 * (pleat(a * 7 + 1) - 0.5) * ss(0.55, 1, t), lee = 0.5 + 0.5 * (sin(a) * W[0] + cos(a) * W[2]), g = 0.34 * pow(max(0, t - 0.5) * 2, 1.6) * lee; return [sin(a) * rx(t) * f + W[0] * g, yy(t) + 0.10 * lee * ss(0.6, 1, t), cos(a) * rz(t) * f - 0.012 + W[2] * g]; }, M.silk, { nu: 64, nv: 16, hem: 1, sides: 1, lining: 0xc9871c, fx: (u, v) => 0.5 * pow(max(0, v - 0.5) * 2, 2) }); }
    sash(m, YEL, undefined, 0.985, 0.186, 0.150, 0.085); [[0.04, 0.05], [-0.02, 0.0]].forEach(([x, d], i) => band(m, [[x, 0.97, 0.160], [x + 0.04, 0.82, 0.235], [x + d, 0.64, 0.26], [x + 0.06 - d, 0.50 - i * 0.05, 0.22]], 0.026, YEL, undefined, { fx: 0.9, t: 0.008 }));
    const up = [[-0.205, 1.355, 0], [-0.385, 1.52, 0.10], [-0.415, 1.80, 0.215]], dn = [[0.205, 1.355, 0], [0.44, 1.18, 0.03], [0.54, 1.27, 0.29]];
    [up, dn].forEach((P, i) => { const s = new G.Clay().ink(TAN).melt(0.05); s.limb(P, [0.068, 0.058, 0.044]).ball(P[0][0] * 1.06, 1.36, 0, 0.082); m.ink(TAN).clay(s, 0.032, M.skin, { uv: () => [0, 99] }); m.ink(CREAM, 0x9a8a6a, 2).lock([K.mix(P[1], P[2], 0.30), K.mix(P[1], P[2], 0.62), K.mix(P[1], P[2], 0.95)], [0.064, 0.058, 0.050], [0.064, 0.058, 0.050], M.matte, { seg: 6, side: 9 }); m.ink(IND, YEL, 1); sleeve(m, [P[0], K.mix(P[0], P[1], 0.45), K.mix(P[0], P[1], 0.80)], { W, r0: 0.092, r1: 0.110, drop: 0.05, blow: 0.04, seed: i, lining: 0xc9871c, nv: 6, nu: 22 }); });
    hand(m, [-0.420, 1.86, 0.235], [-0.03, 1, 0.12], [-0.9, 0, 0.4], 'fist', 0.95, TAN, 1); hand(m, [0.555, 1.305, 0.345], [0.1, 0.35, 0.95], [0.4, 0.9, -0.2], 'fist', 0.95, TAN);
    // the rod
    const A = [-0.375, 1.18, 0.10], Z = [-0.515, 3.02, 0.46], on = (k) => K.mix(A, Z, k); m.ink(0xb8722c, 0x3d5a48); m.tube([A, on(0.5), Z], [0.020, 0.024, 0.016], 8, M.metal); m.ink(0x8f2a22, 0x4a1512, 2).tube([on(0.30), on(0.40), on(0.50)], [0.030, 0.031, 0.030], 8, M.matte); m.ink(YEL, RUST); [0.24, 0.56, 0.80].forEach((k) => m.at(...on(k)).ball(0.040, 0.026, 0.040, 10, 6, M.metal)); m.at(); const D = norm(sub(Z, A)), S0 = norm(cross(D, [0, 0, 1])); [-1, 1].forEach((q) => m.lock([on(0.90), add(on(0.94), S0, q * 0.10), add(on(1.03), S0, q * 0.12), add(on(1.12), S0, q * 0.055)], [0.022, 0.024, 0.018, 0.002], [0.016, 0.016, 0.014, 0.002], M.metal, { seg: 12, side: 6, n: [0, 0, 1] })); m.lock([Z, add(Z, D, 0.12), add(Z, D, 0.26)], [0.020, 0.022, 0.001], [0.020, 0.022, 0.001], M.metal, { seg: 5, side: 6 }); m.at(...add(Z, D, 0.03)).ink(0xffffff).ball(0.070, 0.070, 0.070, 12, 8, M.glow); m.at();
    [0, 1].forEach((i) => m.ink(YEL, 0, 0, 0.9).lock([on(0.86), add(add(on(0.84), [0, 0, 1], 0), W, 0.16), add(on(0.78 - i * 0.05), W, 0.36), add(on(0.80 - i * 0.07), W, 0.60)], [0.02, 0.034, 0.032, 0.006], 0.006, M.silk, { seg: 12, side: 5, n: [0, 1, 0.3] }));
    m.pop();
    // scarf
    m.ink(YEL, 0xc9871c); m.cloth((u, v) => { const a = u * TAU, r = 0.118 + 0.040 * sin(v * Math.PI) + 0.010 * sin(a * 3 + v * 6); return [sin(a) * r * 1.12, 1.525 - 0.125 * v + 0.014 * sin(a * 2 + 1) - 0.03 * max(0, cos(a)), cos(a) * r - 0.012]; }, M.silk, { nu: 28, nv: 8, wrap: 1, th: 0.03, fx: () => 0 }); [0, 1].forEach((i) => m.ink(YEL, 0, 0, 1.0).lock([[0.05 - i * 0.10, 1.45, -0.10], [0.12 - i * 0.22, 1.46, -0.40], [0.10 - i * 0.24, 1.36 + i * 0.12, -0.80], [0.20 - i * 0.44, 1.46 + i * 0.05, -1.22]], [0.05, 0.085, 0.080, 0.020], 0.012, M.silk, { seg: 18, side: 6, n: [0.2, 1, 0.2] }));
    head(m, [0, 1.69, 0.02], 0.194, 0.10, 0.05, 0.05, 4, 0xf0a018, TAN); const H = 0x1c2140, HT = 0x6fd4ff; cap(m, H, 0x7fb4ff); m.ink(H, 0x7fb4ff);
    [[0, 1.10, 0.55, 0.0, 1.85, 0.95, 0.26], [0.36, 1.02, 0.45, 0.72, 1.70, 0.80, 0.24], [-0.36, 1.02, 0.45, -0.70, 1.78, 0.72, 0.24], [0.62, 0.86, 0.10, 1.42, 1.45, 0.05, 0.27], [-0.62, 0.86, 0.10, -1.38, 1.55, 0.0, 0.27], [0.15, 1.18, 0.05, 0.42, 2.25, 0.10, 0.30], [-0.24, 1.16, -0.05, -0.55, 2.10, -0.35, 0.30], [0.52, 0.80, -0.40, 1.25, 1.50, -1.05, 0.30], [-0.52, 0.80, -0.40, -1.20, 1.42, -1.10, 0.30], [0.0, 1.05, -0.42, 0.10, 1.95, -1.15, 0.32], [0.30, 0.62, -0.78, 0.62, 1.10, -1.85, 0.30], [-0.30, 0.62, -0.78, -0.58, 1.02, -1.80, 0.30], [0.0, 0.40, -0.92, -0.05, 0.62, -2.05, 0.30], [0.70, 0.35, -0.40, 1.42, 0.55, -1.10, 0.24], [-0.70, 0.35, -0.40, -1.40, 0.62, -1.05, 0.24], [0.25, 0.05, -0.80, 0.52, -0.25, -1.60, 0.24], [-0.25, 0.05, -0.80, -0.50, -0.25, -1.60, 0.24]].forEach(([a, b, c, x, y, z, w]) => m.lock([[a * 0.7, b * 0.7, c * 0.7], [a * 1.05, b * 1.08, c * 1.05], [lerp(a, x, 0.55), lerp(b, y, 0.50) + 0.10, lerp(c, z, 0.52)], [x, y, z]], [w, w * 1.05, w * 0.62, 0.003], [w * 0.7, w * 0.7, w * 0.40, 0.003], M.hair, { seg: 9, side: 6, n: out(SK), ridge: 0.45, tip: HT, from: 0.62 }));
    [-0.55, -0.15, 0.25, 0.62].forEach((x, i) => m.lock([[x * 0.45, 1.10, 0.62], [x * 0.85, 1.02, 0.98], [x * 1.1 + 0.05, 0.70, 1.08 - abs(x) * 0.28], [x * 1.25 + 0.12, 0.44 - (i % 2) * 0.12, 1.0 - abs(x) * 0.32]], [0.10, 0.17, 0.12, 0.003], [0.05, 0.07, 0.05, 0.002], M.hair, { seg: 9, side: 6, n: out(SK), ridge: 0.3 })); [-1, 1].forEach((q) => tress(m, [[q * 0.80, 0.55, 0.42], [q * 0.98, 0.05, 0.42], [q * 0.90, -0.42, 0.50]], [0.13, 0.15, 0.005]));
    m.ink(0xb8281e); m.cloth((u, v) => { const a = u * TAU, r = 1.055; return [sin(a) * r, 0.62 + 0.16 * (0.5 - v) - 0.10 * cos(a), cos(a) * r * 1.02 - 0.10]; }, M.silk, { nu: 36, nv: 3, wrap: 1, th: 0.05, fx: () => 0 }); m.at(0, 0.53, 0.985, -0.08).ink(YEL, RUST).box(0.52, 0.22, 0.05, M.metal); m.at(); [-1, 1].forEach((q) => m.ink(0xb8281e, 0, 0, 0.8).lock([[q * 0.05, 0.74, -1.14], [q * 0.35, 0.60, -1.75], [q * 0.28, 0.80, -2.5], [q * 0.62, 0.66, -3.3]], [0.06, 0.12, 0.12, 0.03], 0.025, M.silk, { seg: 14, side: 6, n: [0.2 * q, 1, 0] })); m.pop();
    m.crease(0.055, 1.15); return m;
  };
  /* ================================ FIEND =========================== */
  /** Black robes, red underneath, white hair to the waist, and a pair of horns nobody mentions. Rides its own scythe. */
  X.h_fiend = function () {
    const m = new G.Mesh(), W = WIND(TW), BLACK = 0x17131a, COAL = 0x2a1a22, RED = 0xb3121e, EMBER = 0xff5a2a, BONE = 0xf0dcc4, ASH = 0xd9d3dc, PALE = 0xf0ddd6;
    // the scythe: a haft like a spine, a blade like a new moon
    m.push([0, -0.02, -0.55]); m.ink(0x2a2026, RED, 2).tube([[0, 0, -1.55], [0.03, 0.02, -0.4], [-0.03, 0, 0.9], [0, 0.03, 1.95]], [0.060, 0.070, 0.066, 0.075], 9, M.wood, { sub: 4 }); for (let i = 0; i < 9; i++) m.ink(BONE, 0x7a5a48).at(0, 0.03, -1.25 + i * 0.36, Math.PI / 2).torus(0.082, 0.028, 12, 5, M.wood); m.at();
    { const P = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 2.25; P.push([-1.30 * sin(a) * (1 - 0.05 * i / 14), 0.02, 1.98 + 0.34 - 0.34 * cos(a) - 1.55 * pow(i / 14, 2.1)]); } m.ink(0xff4a34, 0x7a0a14, 1).lock(P, (u) => 0.30 * pow(max(0, 1 - u), 0.62) + 0.001, (u) => 0.045 * (1 - u) + 0.001, M.moon, { seg: 34, side: 8, n: [0, 1, 0] }); m.ink(0x3a2a30, 0x120a0e).lock(P.map((p, i) => [p[0], p[1], p[2] + 0.15 * pow(1 - i / 14, 0.6)]), (u) => 0.10 * (1 - u) + 0.001, (u) => 0.062 * (1 - u) + 0.001, M.metal, { seg: 34, side: 7, n: [0, 1, 0] }); m.ink(BONE, 0x7a5a48).at(0, 0.03, 1.98).ball(0.15, 0.13, 0.17, 12, 8, M.wood); [-1, 1].forEach((q) => m.ink(EMBER).at(q * 0.055, 0.11, 2.08).ball(0.030, 0.022, 0.030, 7, 5, M.lamp)); m.at(); m.ink(BONE).lock([[0.10, 0.03, 2.0], [0.42, 0.05, 2.06], [0.62, 0.05, 1.86]], [0.06, 0.05, 0.002], [0.05, 0.04, 0.002], M.wood, { seg: 8, side: 7 }); }
    m.pop(); m.push([0, 0.02, 0], 0, TW, 0);
    [[0.15, 0.12], [-0.16, -0.06]].forEach(([x, z]) => { const s = new G.Clay().ink(0x120e14).melt(0.06); s.ball(x, 0.075, z + 0.05, 0.068, 0.055, 0.145).cap([x, 0.09, z - 0.02], [x * 0.9, 0.42, z - 0.04], 0.064, 0.080); m.ink(0x120e14).clay(s, 0.034, M.wood); });
    m.ink(RED, EMBER, 1); skirt(m, { W, y0: 1.0, y1: 0.18, r0: [0.168, 0.128], r1: [0.38, 0.33], folds: 10, amp: 0.28, wind: 0.34, seed: 1, to: 0x5a0812, lining: 0x7a0a14, nu: 80, nv: 11, cut: (u) => 0.88 + 0.14 * abs(sin(u * 8)) });
    m.ink(BLACK, RED, 3); skirt(m, { W, y0: 1.03, y1: 0.10, a0: 0.55, a1: 3.05, r0: [0.186, 0.146], r1: [0.56, 0.50], folds: 6, amp: 0.26, wind: 0.80, lift: 0.18, seed: 2, lining: RED, nu: 56, nv: 14, to: COAL, cut: (u) => 0.80 + 0.26 * abs(sin(u * 9.4)) }); m.ink(BLACK, RED, 3); skirt(m, { W, y0: 1.03, y1: 0.14, a0: 3.20, a1: 5.75, r0: [0.186, 0.146], r1: [0.58, 0.52], folds: 6, amp: 0.26, wind: 0.95, lift: 0.26, seed: 5, lining: RED, nu: 56, nv: 14, to: COAL, cut: (u) => 0.78 + 0.28 * abs(sin(u * 8.1)) });
    trunk(m, BLACK); collar(m, RED, GOLD, 0x120a0e, { low: 1.02 }); sash(m, RED, GOLD, 1.005, 0.180, 0.140, 0.13); m.ink(BONE, 0x7a5a48).at(0, 1.0, 0.155).ball(0.058, 0.062, 0.040, 11, 7, M.wood); m.ink(EMBER); [-1, 1].forEach((q) => m.at(q * 0.022, 1.008, 0.193).ball(0.012, 0.013, 0.008, 6, 4, M.lamp)); m.at();
    // spiked shoulders
    [-1, 1].forEach((q) => { m.push([q * 0.215, 1.40, -0.01], 0, 0, q * -0.50); [[0.150, 0], [0.165, -0.06], [0.172, -0.12]].forEach(([r, y], i) => m.ink(i % 2 ? RED : 0x3a2c34, i % 2 ? 0x5a0812 : GOLD).at(0, y, 0).lathe([[r, -0.035], [r * 1.03, 0], [r * 0.7, 0.07], [0, 0.10]], 18, M.metal)); m.at(); [0.0, 0.8, -0.8].forEach((a, i) => m.ink(BONE, 0x7a5a48).lock([[sin(a) * 0.05, 0.06, cos(a) * 0.02 - a * 0.06], [sin(a) * 0.09, 0.22, -a * 0.12 - 0.02], [sin(a) * 0.05 - q * 0.04, 0.38 - abs(a) * 0.12, -a * 0.16 - 0.10]], [0.042, 0.034, 0.002], [0.042, 0.034, 0.002], M.wood, { seg: 8, side: 7 })); m.pop(); });
    const F = [[0.18, 1.34, 0.02], [0.46, 1.16, 0.20], [0.58, 1.02, 0.52]], B = [[-0.18, 1.34, -0.01], [-0.48, 1.20, -0.06], [-0.72, 1.10, -0.28]]; [F, B].forEach((P, i) => { m.ink(BLACK, RED, 3); sleeve(m, P, { W, r1: 0.120, drop: 0.40, blow: i ? 0.46 : 0.30, seed: i + 1, lining: RED, to: COAL }); }); hand(m, [0.60, 1.00, 0.59], [0.25, -0.20, 0.94], [0.2, 1, 0.2], 'open', 0.96, PALE); hand(m, [-0.76, 1.09, -0.34], [-0.66, -0.2, -0.70], [-0.3, 1, 0], 'open', 0.96, PALE, 1);
    [[0.63, 0.98, 0.70, 1], [-0.84, 1.06, -0.43, -1]].forEach(([x, y, z, q]) => { for (let i = 0; i < 3; i++) m.ink(EMBER, 0xffe0a0, 0, 0.5).lock([[x + (i - 1) * 0.04, y, z], [x + (i - 1) * 0.09, y + 0.10, z + q * 0.06], [x + (i - 1) * 0.05, y + 0.26 + 0.06 * (i % 2), z - 0.02]], [0.02, 0.045, 0.001], 0.018, M.lamp, { seg: 6, side: 5 }); });
    m.pop();
    // head
    head(m, [0, 1.665, 0.02], 0.194, 0, 0.05, 0, 0, 0xff2a1a, PALE); cap(m, ASH, 0xffffff); m.ink(ASH, 0xffffff);
    [-1, 1].forEach((q) => { tress(m, [[q * 0.04, 1.20, 0.50], [q * 0.46, 1.02, 0.84], [q * 0.86, 0.42, 0.72], [q * 0.92, -0.30, 0.62], [q * 0.80, -1.05, 0.60]], [0.12, 0.24, 0.22, 0.16, 0.01]); tress(m, [[q * 0.03, 1.18, 0.55], [q * 0.20, 0.98, 1.00], [q * 0.44, 0.52, 1.06], [q * 0.70, 0.06, 0.92]], [0.08, 0.17, 0.13, 0.01]); });
    tress(m, [[-0.04, 1.18, 0.56], [0.10, 0.96, 1.08], [0.02, 0.50, 1.14], [-0.16, 0.14, 1.06]], [0.07, 0.13, 0.10, 0.005]);
    [-1, 1].forEach((q) => { m.ink(0x2a1a20, RED, 0).lock([[q * 0.52, 0.82, 0.30], [q * 0.98, 1.34, 0.34], [q * 1.30, 2.05, -0.02], [q * 1.06, 2.74, -0.62], [q * 0.70, 3.10, -0.92]], [0.21, 0.19, 0.145, 0.08, 0.004], [0.21, 0.19, 0.145, 0.08, 0.004], M.wood, { seg: 26, side: 10, tip: RED, from: 0.45 }); for (let i = 0; i < 5; i++) { const u = 0.10 + i * 0.13, c = curve([[q * 0.52, 0.82, 0.30], [q * 0.98, 1.34, 0.34], [q * 1.30, 2.05, -0.02], [q * 1.06, 2.74, -0.62], [q * 0.70, 3.10, -0.92]], 40)[Math.round(u * 40)]; m.ink(GOLD, RUST).at(c[0], c[1], c[2], 0.35 - u, 0, q * (-0.75 + u * 1.3)).torus(0.205 - i * 0.022, 0.018, 16, 5, M.metal); } m.at(); });
    m.ink(RED, GOLD).at(0, 0.62, 0.90, -0.2).ball(0.07, 0.12, 0.03, 9, 6, M.lamp); m.at(); // the mark between the brows
    m.pop();
    mane(m, ASH, 0xffffff, [0, 1.72, -0.16], [0, 0.16, -1.0], 1.75, 13, 0.80, 8, RED, 0.088);
    m.crease(0.055, 1.2); return m;
  };
  X._ = { bell, petal, posy, skirt, sleeve, band, out, collar, sash, trunk, hand, head, cap, tress, mane, blade, jian, WIND, TW, HAIR, SHINE, SKIN, GOLD, RUST, STEEL };
})(typeof globalThis !== 'undefined' ? globalThis : this);
