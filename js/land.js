/* The peaks that stand up out of the cloud: split rock, bent pines, and one lit pagoda per valley.
 * Every realm grows its own trees.
 */
(function (root) {
  'use strict';
  const N = (root.NLP = root.NLP || {}), G = N.G, K = N.K, M = G.MAT, TAU = Math.PI * 2, X = N.models, { lerp, ss, add, mix } = K, norm = G.norm, sin = Math.sin, cos = Math.cos, pow = Math.pow, abs = Math.abs, max = Math.max;
  // rock, rock in the light, moss, leaf in the shade, leaf in the light: pine, maple, blue pine, blossom, ginkgo
  const SCAPE = [[0x59626c, 0x8c9192, 0x4a6450, 0x1c3a38, 0x55795e], [0x6a5a5a, 0xa08a7c, 0x7a5a34, 0x7a1f18, 0xe06a2e], [0x525c78, 0x8a94ac, 0x3f6472, 0x173a4c, 0x4f8f98], [0x5c5480, 0x9a8fc0, 0x6a5a98, 0x7a3a78, 0xf0a0c4], [0x54483c, 0x9a8262, 0x7a6030, 0x8a5a14, 0xf2c23e]];

  /** A block of rock with flat faces: planes round the sides, one or two across the top, corners knocked off. */
  function crag(s, x, z, R, top, r) {
    const F = [], k = 5 + Math.floor(r() * 3), a0 = r() * TAU, put = (nx, ny, nz, px, py, pz) => { const n = norm([nx, ny, nz]); F.push(n[0], n[1], n[2], n[0] * px + n[1] * py + n[2] * pz); };
    for (let i = 0; i < k; i++) { const a = a0 + ((i + (r() - 0.5) * 0.55) / k) * TAU, c = cos(a), q = sin(a), w = R * (0.88 + 0.24 * r()); put(c, 0.03 + 0.13 * r(), q, x + c * w, 0, z + q * w); if (r() < 0.75) put(c, 0.55 + r() * 0.9, q, x + c * w * 0.66, top * (0.80 + 0.14 * r()), z + q * w * 0.66); }
    const t = r() * TAU, l = 0.10 + 0.25 * r(); put(cos(t) * l, 1, sin(t) * l, x, top, z); F.push(0, -1, 0, 7.4);
    s.L.push({ d: (p, y, q) => { let d = -99; for (let i = 0; i < F.length; i += 4) { const e = F[i] * p + F[i + 1] * y + F[i + 2] * q - F[i + 3]; if (e > d) d = e; } return d; }, x, y: 0, z, r: 0, k: s.k, c: s.c, cut: 0 });
  }
  const tri = (v) => 0.5 + 0.5 * cos(v * TAU);

  /** Foliage in flat clouds, the way it is painted: a few soft puffs pressed together, lit on top and dark beneath. */
  function pad(m, x, y, z, w, h, sc, r) {
    const a0 = m.n, lo = K.lin(sc[3]), hi = K.lin(sc[4]), n = w > 0.42 ? 6 : 5, f = r() * TAU, sq = 0.80 + 0.25 * r(); m.ink(0xffffff);
    m.at(x, y + h * 0.35, z).ball(w * 0.62, h * 1.15, w * 0.58, 10, 6, M.pine);
    for (let i = 0; i < n; i++) { const a = f + ((i + (r() - 0.5) * 0.4) / n) * TAU, d = w * (0.52 + 0.12 * r()), k = w * (0.36 + 0.12 * r()); m.at(x + cos(a) * d, y + (r() - 0.5) * 0.25 * h, z + sin(a) * d * sq).ball(k, h * (0.72 + 0.25 * r()), k, 8, 5, M.pine); }
    m.at(); m.each(a0, (p) => { const dx = (p[0] - x) / w, dy = (p[1] - y) / h, dz = (p[2] - z) / w; if (dy < 0) p[1] = y + (p[1] - y) * 0.5; const N1 = norm([p[3] * 0.6 + dx * 0.5, p[4] * 0.7 + 0.35 * dy + 0.12, p[5] * 0.6 + dz * 0.5]); p[3] = N1[0]; p[4] = N1[1]; p[5] = N1[2]; const c = mix(lo, hi, ss(-0.35, 0.95, p[4] + 0.15 * dy)); p[9] = c[0]; p[10] = c[1]; p[11] = c[2]; });
  }
  /** A pine leaning out from p along d. */
  function pine(m, p, d, s, sc, r) {
    const side = [-d[2], 0, d[0]], b = (r() - 0.5) * 0.5, P = [add(p, d, -0.25 * s), add(add(p, d, 0.22 * s), [0, 1, 0], 0.30 * s), add(add(add(p, d, 0.62 * s), side, b * 0.4 * s), [0, 1, 0], 0.72 * s), add(add(add(p, d, 0.80 * s), side, b * s), [0, 1, 0], 1.32 * s)]; m.ink(0x4a3428, 0x2a1c14).tube(P, [0.12 * s, 0.095 * s, 0.065 * s, 0.03 * s], 7, M.wood, { sub: 2 });
    const T = P[3], J = P[2]; pad(m, T[0], T[1] + 0.05 * s, T[2], 0.62 * s, 0.22 * s, sc, r); [[1, 0.62, 0.78], [-1, 0.46, 0.60]].forEach(([q, l, h]) => { const e = add(add(add(p, d, (0.62 + 0.18 * r()) * s), side, q * l * s), [0, 1, 0], h * s); m.ink(0x4a3428, 0x2a1c14).tube([J, mix(J, e, 0.5), e], [0.05 * s, 0.035 * s, 0.02 * s], 5, M.wood, { sub: 1 }); pad(m, e[0], e[1] + 0.05 * s, e[2], (0.40 + 0.14 * r()) * s, 0.16 * s, sc, r); }); { const e = add(add(p, d, 1.30 * s), [0, 1, 0], 0.86 * s); m.ink(0x4a3428, 0x2a1c14).tube([J, e], [0.05 * s, 0.02 * s], 5, M.wood, { sub: 1 }); pad(m, e[0], e[1] + 0.03 * s, e[2], 0.46 * s, 0.16 * s, sc, r); }
  }
  /** A hipped roof with its corners turned up. */
  function roof(m, x, y, z, w, h, lift, turn, c, rim) {
    m.push([x, y, z], 0, turn, 0); const at = (u, v) => { const t = u * 4, k = Math.floor(t) % 4, s = (t - Math.floor(t)) * 2 - 1, q = abs(s), g = lerp(w * 0.16, w, pow(v, 0.80)) * (1 + 0.07 * pow(q, 6) * v), a = [s * g, g], R = [[a[0], a[1]], [a[1], -a[0]], [-a[0], -a[1]], [-a[1], a[0]]][k]; return [R[0], h * pow(1 - v, 1.55) + lift * pow(q, 4) * v * v, R[1]]; };
    const a0 = m.n; m.ink(c, rim).cloth(at, M.matte, { nu: 48, nv: 7, wrap: 1, th: 0.07 * w, lining: 0x8a2a1c, fx: () => 0 }); m.each(a0, (p) => { if (p[4] > 0.2) { const t = sin((abs(p[0]) > abs(p[2]) ? p[2] : p[0]) * 34 / w); const k = 0.80 + 0.28 * t; p[9] *= k; p[10] *= k; p[11] *= k; } });
    for (let k = 0; k < 4; k++) { const P = []; for (let i = 0; i <= 8; i++) { const p = at((k + 0.0001) / 4, i / 8); P.push([p[0], p[1] + 0.035 * w, p[2]]); } const e = P[8]; P.push([e[0] * 1.10, e[1] + 0.12 * w, e[2] * 1.10]); m.ink(rim, 0x4a3214).lock(P, 0.040 * w, 0.040 * w, M.matte, { seg: 10, side: 5 }); } m.pop();
  }
  function pagoda(m, x, y, z, s) {
    const T = 0.785; m.ink(0x8f8a80).at(x, y + 0.05 * s, z, 0, T).box(1.75 * s, 0.22 * s, 1.75 * s, M.matte); m.at();
    for (let t = 0; t < 4; t++) { const w = (0.56 - t * 0.085) * s, h = y + (0.14 + t * 0.70) * s, H = 0.46 * s; m.push([x, h, z], 0, T, 0); m.ink(0xd8c39a).at(0, H / 2, 0).box(w * 1.72, H, w * 1.72, M.matte); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU, c = cos(a), q = sin(a), o = (u, v, e) => [c * (w * 0.86 + e) - q * u, v, q * (w * 0.86 + e) + c * u]; m.ink(0xffa040).quad(o(-0.30 * w, H * 0.16, 0.006), o(0.30 * w, H * 0.16, 0.006), o(0.30 * w, H * 0.80, 0.006), o(-0.30 * w, H * 0.80, 0.006), M.lamp); m.ink(0x9c2a1c, 0x5a1810); [-0.86, -0.34, 0.34, 0.86].forEach((u) => m.at(...o(u * w, 0, 0.004)).cone(0.050 * w + 0.014 * s, 0.050 * w + 0.014 * s, H, 6, M.matte)); m.at(); } m.pop(); roof(m, x, h + H - 0.02 * s, z, w * 1.95, 0.34 * s, 0.13 * s, T, 0x35545c, 0xc79a48); }
    m.ink(0xe2ad4c, 0x5a3412).at(x, y + 3.10 * s, z).lathe([[0.10 * s, 0], [0.12 * s, 0.06 * s], [0.05 * s, 0.12 * s], [0.10 * s, 0.22 * s], [0.045 * s, 0.32 * s], [0.075 * s, 0.40 * s], [0.02 * s, 0.50 * s], [0.004, 0.86 * s]], 10, M.metal); m.at();
  }
  function pavilion(m, x, y, z, s) { m.ink(0x8f8a80).at(x, y + 0.02 * s, z).cone(0.78 * s, 0.74 * s, 0.16 * s, 8, M.matte, 1); m.ink(0x9c2a1c, 0x5a1810); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.785; m.at(x + cos(a) * 0.60 * s, y + 0.16 * s, z + sin(a) * 0.60 * s).cone(0.045 * s, 0.040 * s, 0.92 * s, 7, M.matte); } m.at(); roof(m, x, y + 1.02 * s, z, 0.86 * s, 0.50 * s, 0.20 * s, 0, 0x3a5a4c, 0xc79a48); m.ink(0xe2ad4c, 0x5a3412).at(x, y + 1.50 * s, z).ball(0.09 * s, 0.13 * s, 0.09 * s, 9, 6, M.metal); m.at(); }

  /** The peaks for one valley, a piece at a time, so the next one can be got ready while you're watching something else.
   *  step() does a little work and hands over a peak when one is finished. */
  X.valley = function (list, seed) {
    const r = N.rng(seed * 31 + 7), sc = SCAPE[(seed - 1) % 5]; let qi = 0, m = null; return { more: () => !!m || qi < list.length, step };
    function step() { if (m) { const o = m.crease(0.42, 1.15, 5); m = null; return o; } if (qi < list.length) m = rock(list[qi], qi++); return null; }
    function rock(q, qi) {
      const m = new G.Mesh(), b = 0, s = new G.Clay().ink(0xffffff).melt(0.22), n = 3 + Math.floor(r() * 3), a0 = r() * TAU, f = r() * 9; s.H = q.h; crag(s, q.x, q.z, q.r * 0.74, q.h, r);
      for (let i = 0; i < n; i++) { const a = a0 + ((i + (r() - 0.5) * 0.5) / n) * TAU, d = q.r * (0.50 + 0.14 * r()); crag(s, q.x + cos(a) * d, q.z + sin(a) * d, q.r * (0.34 + 0.16 * r()), q.h * (0.30 + 0.52 * r()), r); }
      s.bump = (x, y, z) => 0.07 * tri(y * 0.62 + 0.16 * sin(x * 1.3 + f) + 0.16 * sin(z * 1.1 + f)) + 0.07 * tri((x + z * 0.6) * 0.85 + y * 0.12 + f) * tri((z - x * 0.6) * 0.8 - y * 0.10) + 0.02 * sin(x * 2.6 + y * 1.1) * sin(z * 2.4 - y * 0.9);
      const R = q.r * 1.42; s.L.forEach((c) => { c.x = q.x; c.z = q.z; }); m.ink(0xffffff).clay(s, 0.27, M.rock, { box: [[q.x - R, -7.0, q.z - R], [q.x + R, q.h + 0.8, q.z + R]] });
      const lo = K.lin(sc[0]), hi = K.lin(sc[1]), gr = K.lin(sc[2]); m.each(b, (p) => { const u = ss(0.45, 0.80, p[4]) * ss(0.12, 0.45, p[1] / q.h), k = tri(p[1] * 0.62 + 0.16 * sin(p[0] * 1.3 + f) + 0.16 * sin(p[2] * 1.1 + f)), c = mix(mix(lo, hi, 0.35 + 0.35 * k), gr, u * 0.88); p[9] = c[0]; p[10] = c[1]; p[11] = c[2]; });
      const down = (x, z) => { for (let y = q.h + 1; y > 0.5; y -= 0.06) if (s.at(x, y, z) < 0) return y; return 0; }, inwards = (a, y) => { for (let d = R + 0.5; d > 0; d -= 0.06) { const x = q.x + cos(a) * d, z = q.z + sin(a) * d; if (s.at(x, y, z) < 0) return [x, y, z]; } return null; };
      const topY = down(q.x, q.z); if (qi === 0) pagoda(m, q.x, topY - 0.10, q.z, 0.92); else if (qi === 3 || qi === 7) pavilion(m, q.x, topY - 0.08, q.z, 0.95);
      const nt = 4 + Math.floor(r() * 3), a1 = r() * TAU; for (let i = 0; i < nt; i++) { const a = a1 + (i / nt) * TAU + r() * 0.6, D = [cos(a), 0, sin(a)], cliff = i % 2 === 0; if (cliff) { const p = inwards(a, q.h * (0.42 + 0.36 * r())); if (p) pine(m, p, D, 0.72 + 0.42 * r(), sc, r); } else { const d = q.r * (0.34 + 0.34 * r()), x = q.x + D[0] * d, z = q.z + D[2] * d, y = down(x, z); if (y > q.h * 0.28 && !(qi === 0 && d < 1.1)) pine(m, [x, y, z], D, 0.70 + 0.45 * r(), sc, r); } }
      for (let i = 0; i < m.n; i++) { m.v[i * 18 + 7] = q.x; m.v[i * 18 + 8] = q.z; } return m; // each peak knows its own middle, so it can duck out of the camera's way as one piece
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
