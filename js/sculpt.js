/* The workshop. Everything you see is made in here when the game starts:
 * clay that melts together (solids), locks of hair and ribbon (lofts), cloth with
 * folds and a hem (sheets), and a pass that darkens every crease.
 */
(function (root) {
  'use strict';
  const N = (root.NLP = root.NLP || {}), G = N.G, K = (N.K = {}), TAU = Math.PI * 2, S = 18;
  // how a surface takes the light; its colours are painted on point by point
  G.MAT = { silk: 0, mask: 1, skin: 2, glow: 3, hair: 4, metal: 5, wood: 6, matte: 7, steel: 8, rock: 9, pine: 10, lamp: 11, ink: 12, moon: 13, tali: 14, wisp: 15, petal: 16 };
  const lin = (K.lin = (h) => (typeof h === 'number' ? [16, 8, 0].map((s) => Math.pow(((h >> s) & 255) / 255, 2.2)) : h));
  const lerp = (K.lerp = (a, b, k) => a + (b - a) * k), mix3 = (K.mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]);
  const ss = (K.ss = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); });
  const norm = G.norm, cross = G.cross, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]);
  K.dot = dot; K.add = add; K.sub = sub; K.len = len;
  const rot = (rx, ry, rz) => { const cx = Math.cos(rx || 0), sx = Math.sin(rx || 0), cy = Math.cos(ry || 0), sy = Math.sin(ry || 0), cz = Math.cos(rz || 0), sz = Math.sin(rz || 0); return [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx]; };

  function Mesh() { this.v = new Float32Array(S * 4096); this.i = []; this.n = 0; this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.s = [1, 1, 1]; this.o = [0, 0, 0]; this.B = null; this.Q = []; this.c = [1, 1, 1]; this.d = [0, 0, 0]; this.pt = 0; this.fx = 0; }
  G.Mesh = Mesh; const M = Mesh.prototype;
  /** Where the next shape goes: offset, rotation (x, then y, then z), scale. */
  M.at = function (x, y, z, rx, ry, rz, s) { this.R = rot(rx, ry, rz); this.o = [x || 0, y || 0, z || 0]; this.s = s === undefined ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : s; return this; };
  /** Paint: main colour, second colour, pattern, how much the wind moves it. */
  M.ink = function (c, d, pt, fx) { this.c = lin(c); this.d = d === undefined ? this.c : lin(d); this.pt = pt || 0; this.fx = fx || 0; return this; };
  /** Work inside a frame of your own until pop(): an origin and three axes, or an origin and turns. */
  M.push = function (o, X, Y, Z, k) {
    k = k || 1; let R = typeof X === 'object' ? [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]] : rot(X, Y, Z); R = R.map((v) => v * k); this.Q.push(this.B); const A = this.B;
    if (A) { const a = A.R, q = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) q.push(a[r * 3] * R[c] + a[r * 3 + 1] * R[3 + c] + a[r * 3 + 2] * R[6 + c]); o = [0, 1, 2].map((r) => a[r * 3] * o[0] + a[r * 3 + 1] * o[1] + a[r * 3 + 2] * o[2] + A.o[r]); R = q; }
    this.B = { R, o }; return this.at();
  };
  M.pop = function () { this.B = this.Q.pop() || null; return this.at(); };
  M.vert = function (x, y, z, nx, ny, nz, m, u, v) {
    let R = this.R; const s = this.s, o = this.o, B = this.B; x *= s[0]; y *= s[1]; z *= s[2]; nx /= s[0]; ny /= s[1]; nz /= s[2];
    let a = R[0] * x + R[1] * y + R[2] * z + o[0], b = R[3] * x + R[4] * y + R[5] * z + o[1], c = R[6] * x + R[7] * y + R[8] * z + o[2], p = R[0] * nx + R[1] * ny + R[2] * nz, q = R[3] * nx + R[4] * ny + R[5] * nz, r = R[6] * nx + R[7] * ny + R[8] * nz;
    if (B) { R = B.R; const e = B.o, A = a, C = b, D = c, P = p, Q = q, T = r; a = R[0] * A + R[1] * C + R[2] * D + e[0]; b = R[3] * A + R[4] * C + R[5] * D + e[1]; c = R[6] * A + R[7] * C + R[8] * D + e[2]; p = R[0] * P + R[1] * Q + R[2] * T; q = R[3] * P + R[4] * Q + R[5] * T; r = R[6] * P + R[7] * Q + R[8] * T; }
    const l = Math.hypot(p, q, r) || 1, k = this.n * S; let V = this.v; if (k + S > V.length) { V = new Float32Array(V.length * 2); V.set(this.v); this.v = V; }
    V[k] = a; V[k + 1] = b; V[k + 2] = c; V[k + 3] = p / l; V[k + 4] = q / l; V[k + 5] = r / l; V[k + 6] = m; V[k + 7] = u || 0; V[k + 8] = v || 0; V[k + 9] = this.c[0]; V[k + 10] = this.c[1]; V[k + 11] = this.c[2]; V[k + 12] = 1; V[k + 13] = this.d[0]; V[k + 14] = this.d[1]; V[k + 15] = this.d[2]; V[k + 16] = this.pt; V[k + 17] = this.fx; return this.n++;
  };
  /** Go back over everything since vertex `from`: f gets a view of one vertex and may change it. */
  M.each = function (from, f) { const V = this.v; for (let i = from; i < this.n; i++) { const k = i * S; f(V.subarray(k, k + S)); } return this; };

  /* ----------------------------- turned work ------------------------ */
  /** Spin a profile [[radius, height], …] around the y axis. */
  M.lathe = function (P, seg, m, o) {
    o = o || {}; const b = this.n, k = P.length, sq = o.squash || 1;
    for (let j = 0; j < k; j++) { const a = P[Math.max(0, j - 1)], c = P[Math.min(k - 1, j + 1)], ty = c[1] - a[1], tr = c[0] - a[0], l = Math.hypot(ty, tr) || 1; for (let i = 0; i <= seg; i++) { const t = (i / seg) * TAU + (o.turn || 0), w = o.wave ? 1 + o.wave * Math.sin(t * (o.waves || 6)) * (1 - j / (k - 1)) : 1, cs = Math.cos(t), sn = Math.sin(t); this.vert(cs * P[j][0] * w, P[j][1], sn * P[j][0] * w * sq, (cs * ty) / l, -tr / l, (sn * ty) / l / sq, m, i / seg, j / (k - 1)); } }
    for (let j = 0; j < k - 1; j++) for (let i = 0; i < seg; i++) { const p = b + j * (seg + 1) + i, q = p + seg + 1; this.i.push(p, q, p + 1, p + 1, q, q + 1); }
    return this;
  };
  M.ball = function (rx, ry, rz, seg, rings, m) { const P = []; for (let j = 0; j <= rings; j++) { const a = (j / rings - 0.5) * Math.PI; P.push([Math.cos(a), Math.sin(a)]); } const s = this.s; this.s = [s[0] * rx, s[1] * ry, s[2] * rz]; this.lathe(P, seg, m); this.s = s; return this; };
  M.cone = function (r0, r1, h, seg, m, cap) { const P = cap ? [[0, 0], [r0, 0], [r0, 0.001], [r1, h - 0.001], [r1, h], [0, h]] : [[r0, 0], [r1, h]]; return this.lathe(P, seg, m); };
  M.quad = function (a, b, c, d, m) { const n = norm(cross(sub(b, a), sub(d, a))), i = this.n; [[a, 0, 0], [b, 1, 0], [c, 1, 1], [d, 0, 1]].forEach(([p, u, v]) => this.vert(p[0], p[1], p[2], n[0], n[1], n[2], m, u, v)); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; };
  M.box = function (w, h, d, m) { w /= 2; h /= 2; d /= 2; const p = (x, y, z) => [x * w, y * h, z * d]; return this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), m).quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), m).quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), m).quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), m).quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), m).quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), m); };
  /** A curved plate facing +z: masks. uv runs -1…1. `sh` bends the outline: sh(u, v) gives [x, y, z] offsets. */
  M.plate = function (w, h, bulge, m, sh, k) {
    const D = k || 10, b = this.n, put = (u, v) => { const q = 1 - (u * u + v * v), a = sh ? sh(u, v) : null; return [u * w + (a ? a[0] : 0), v * h + (a ? a[1] : 0), bulge * q + (a ? a[2] : 0)]; };
    for (let j = 0; j <= D; j++) for (let i = 0; i <= D; i++) { let u = (i / D) * 2 - 1, v = (j / D) * 2 - 1; const r = Math.max(Math.abs(u), Math.abs(v)), l = Math.hypot(u, v) || 1; u = (u * r) / l; v = (v * r) / l; const e = 0.02, p = put(u, v), n = cross(sub(put(u + e, v), put(u - e, v)), sub(put(u, v + e), put(u, v - e))); this.vert(p[0], p[1], p[2], n[0], n[1], n[2], m, u, v); }
    for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { const p = b + j * (D + 1) + i, q = p + D + 1; this.i.push(p, p + 1, q, p + 1, q + 1, q); } return this;
  };

  /* --------------------------------- lofts -------------------------- */
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  /** A smooth line through the points, cut into n pieces. */
  const curve = (K.curve = (P, n) => { const O = [], L = P.length - 1; for (let i = 0; i <= n; i++) { const t = (i / n) * L, j = Math.min(Math.floor(t), L - 1), f = t - j, a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(L, j + 2)]; O.push(b.map((_, k) => cr(a[k], b[k], c[k], d[k], f))); } return O; });
  const prof = (K.prof = (A) => (typeof A === 'function' ? A : typeof A === 'number' ? () => A : (u) => { const L = A.length - 1, t = Math.min(0.9999, Math.max(0, u)) * L, j = Math.floor(t); return Math.max(0, cr(A[Math.max(0, j - 1)], A[j], A[j + 1], A[Math.min(L, j + 2)], t - j)); }));
  /** A flattened strand along a line: hair, ribbon, horn, blade. w across, t thick, n the way its flat side faces. */
  M.lock = function (P, w, t, m, o) {
    o = o || {}; const L = o.seg || 10, side = o.side || 8, C = curve(P, L), W = prof(w), H = prof(t), b = this.n, fx = this.fx, c0 = this.c, tip = o.tip === undefined ? null : lin(o.tip); let ref = typeof o.n === 'function' ? null : o.n || [0, 0, 1];
    for (let i = 0; i <= L; i++) {
      const u = i / L, p = C[i], T = norm(sub(C[Math.min(L, i + 1)], C[Math.max(0, i - 1)])), r = ref || o.n(u, p); let X = cross(r, T); if (len(X) < 1e-4) X = cross([0.3, 0.9, 0.2], T); X = norm(X); let Y = cross(T, X); if (o.twist) { const a = o.twist * u, c = Math.cos(a), s = Math.sin(a), q = add([X[0] * c, X[1] * c, X[2] * c], Y, s); Y = add([Y[0] * c, Y[1] * c, Y[2] * c], X, -s); X = q; }
      const a = W(u), h = H(u); this.fx = fx * u * u; if (tip) this.c = mix3(c0, tip, ss(o.from || 0.35, 1, u)); const dw = (W(Math.min(1, u + 0.02)) - W(Math.max(0, u - 0.02))) / 0.04;
      for (let j = 0; j <= side; j++) { const q = (j / side) * TAU, cs = Math.cos(q), sn = Math.sin(q), e = o.ridge ? 1 - o.ridge * Math.abs(cs) : 1, x = cs * a, y = sn * h * e, nx = cs * (h + 0.0005), ny = sn * (a + 0.0005), l = Math.hypot(nx, ny) || 1, k = -dw * 0.25 * Math.abs(cs); this.vert(p[0] + X[0] * x + Y[0] * y, p[1] + X[1] * x + Y[1] * y, p[2] + X[2] * x + Y[2] * y, (X[0] * nx + Y[0] * ny) / l + T[0] * k, (X[1] * nx + Y[1] * ny) / l + T[1] * k, (X[2] * nx + Y[2] * ny) / l + T[2] * k, m, j / side, u); }
    }
    this.fx = fx; this.c = c0; for (let j = 0; j < L; j++) for (let i = 0; i < side; i++) { const p = b + j * (side + 1) + i, q = p + side + 1; this.i.push(p, q, p + 1, p + 1, q, q + 1); } return this;
  };
  /** A round tube through points, a radius at each. */
  M.tube = function (P, r, seg, m, o) { return this.lock(P, r, r, m, Object.assign({ side: seg, seg: Math.max(1, (P.length - 1) * ((o && o.sub) || 3)), n: [0.13, 0.97, 0.21] }, o)); };
  M.torus = function (R, r, seg, side, m) { const b = this.n; for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j <= side; j++) { const q = (j / side) * TAU, x = Math.cos(q), y = Math.sin(q); this.vert(c * (R + r * x), r * y, s * (R + r * x), c * x, y, s * x, m, i / seg, j / side); } } for (let j = 0; j < seg; j++) for (let i = 0; i < side; i++) { const p = b + j * (side + 1) + i, q = p + side + 1; this.i.push(p, q, p + 1, p + 1, q, q + 1); } return this; };

  /* --------------------------------- cloth -------------------------- */
  /** A piece of cloth: f(u, v) is a point, u around it and v from collar to hem.
   *  o: nu, nv, th, wrap (joined at the sides), hem / sides (edges that get a border), lining, fx(u, v), dye(u, v) → 0…1 towards `to`. */
  M.cloth = function (f, m, o) {
    o = o || {}; const nu = o.nu || 24, nv = o.nv || 10, th = (o.th === undefined ? 0.014 : o.th) / 2, P = [], c0 = this.c, d0 = this.d, p0 = this.pt, f0 = this.fx, W = nu + 1, to = o.to === undefined ? null : lin(o.to), at = (i, j) => P[j * W + i];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
    const dn = new Float32Array(W * (nv + 1)), du = new Float32Array(W * (nv + 1)); for (let i = 0; i <= nu; i++) for (let j = nv - 1; j >= 0; j--) dn[j * W + i] = dn[(j + 1) * W + i] + len(sub(at(i, j), at(i, j + 1))); for (let j = 0; j <= nv; j++) for (let i = 1; i <= nu; i++) du[j * W + i] = du[j * W + i - 1] + len(sub(at(i, j), at(i - 1, j)));
    const nor = (i, j) => { const l = o.wrap && i === 0 ? at(nu - 1, j) : at(Math.max(0, i - 1), j), r = o.wrap && i === nu ? at(1, j) : at(Math.min(nu, i + 1), j), a = at(i, Math.max(0, j - 1)), b = at(i, Math.min(nv, j + 1)); return norm(cross(sub(b, a), sub(r, l))); };
    const NN = P.map((_, k) => nor(k % W, Math.floor(k / W))), b = this.n, tilt = o.tilt === undefined ? 0.7 : o.tilt;
    const EE = P.map((p, k) => { const i = k % W, j = Math.floor(k / W); let e = [0, 0, 0]; if (j === 0 || j === nv) e = add(e, norm(sub(p, at(i, j ? nv - 1 : 1))), tilt); if (!o.wrap && (i === 0 || i === nu)) e = add(e, norm(sub(p, at(i ? nu - 1 : 1, j))), tilt); return e; }); // edges lean outwards, so the ink line goes all the way round
    [1, -1].forEach((sd) => { for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * W + i, p = P[k], n = NN[k], u = i / nu, v = j / nv, x = o.hem ? dn[k] : 9, y = o.sides ? Math.min(du[k], du[j * W + nu] - du[k]) : 10 + du[k]; if (sd > 0) { this.c = to ? mix3(c0, to, o.dye ? o.dye(u, v) : v) : c0; this.pt = p0; } else { this.c = o.lining === 'same' ? (to ? mix3(c0, to, o.dye ? o.dye(u, v) : v) : c0) : o.lining === undefined ? c0.map((q) => q * 0.55) : lin(o.lining); this.pt = 0; } this.fx = typeof o.fx === 'function' ? o.fx(u, v) : (o.fx === undefined ? f0 : o.fx) * v * v; this.vert(p[0] + n[0] * th * sd, p[1] + n[1] * th * sd, p[2] + n[2] * th * sd, n[0] * sd + EE[k][0], n[1] * sd + EE[k][1], n[2] * sd + EE[k][2], m, x, y); } });
    const D = W * (nv + 1), I = this.i; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = b + j * W + i, q = p + W; I.push(p, q, p + 1, p + 1, q, q + 1, p + D, p + 1 + D, q + D, p + 1 + D, q + 1 + D, q + D); }
    // the cut edge itself: its own strip, in the colour of the border
    const V0 = () => this.v, rim = (p, q, sd) => { const e = [p, q, p + D, q + D].map((k) => { const s = this.n * S; if (s + S > this.v.length) { const g = new Float32Array(this.v.length * 2); g.set(this.v); this.v = g; } const V = V0(); V.copyWithin(s, k * S, k * S + S); const c = p0 > 0 && p0 < 4 && (sd ? o.sides : o.hem) ? d0 : c0; V[s + 9] = c[0]; V[s + 10] = c[1]; V[s + 11] = c[2]; V[s + 16] = 0; return this.n++; }); I.push(e[0], e[1], e[2], e[1], e[3], e[2]); }; for (let i = 0; i < nu; i++) { rim(b + i, b + i + 1); rim(b + nv * W + i + 1, b + nv * W + i); } if (!o.wrap) for (let j = 0; j < nv; j++) { rim(b + (j + 1) * W, b + j * W, 1); rim(b + j * W + nu, b + (j + 1) * W + nu, 1); }
    this.c = c0; this.d = d0; this.pt = p0; this.fx = f0; return this;
  };
  /** Pleats: a run of rounded ridges with tight valleys. */
  K.pleat = (x, s) => Math.pow(0.5 + 0.5 * Math.sin(x), s || 0.7);

  /* ---------------------------------- clay -------------------------- */
  /** Balls, capsules and blocks that melt into each other by k. A negative `k`… cuts instead: see cut(). */
  function Clay() { this.L = []; this.c = [1, 1, 1]; this.k = 0.05; this.bump = null; }
  G.Clay = Clay; const C = Clay.prototype;
  C.ink = function (c) { this.c = lin(c); return this; };
  C.melt = function (k) { this.k = k; return this; };
  C.add = function (d, x, y, z, r, cut) { this.L.push({ d, x, y, z, r, k: this.k, c: this.c, cut: cut || 0 }); return this; };
  const ellip = (x, y, z, a, b, c, rt) => { const R = rt ? rot(rt[0], rt[1], rt[2]) : null; return (p, q, r) => { p -= x; q -= y; r -= z; if (R) { const P = R[0] * p + R[3] * q + R[6] * r, Q = R[1] * p + R[4] * q + R[7] * r; r = R[2] * p + R[5] * q + R[8] * r; p = P; q = Q; } const u = p / a, v = q / b, w = r / c, k = Math.sqrt(u * u + v * v + w * w), e = Math.sqrt((u * u) / (a * a) + (v * v) / (b * b) + (w * w) / (c * c)); return e < 1e-6 ? -Math.min(a, b, c) : (k * (k - 1)) / e; }; };
  const capsule = (a, b, ra, rb) => { const d = sub(b, a), D = dot(d, d) || 1e-9; return (x, y, z) => { const p = x - a[0], q = y - a[1], r = z - a[2], h = Math.min(1, Math.max(0, (p * d[0] + q * d[1] + r * d[2]) / D)); return Math.hypot(p - d[0] * h, q - d[1] * h, r - d[2] * h) - (ra + (rb - ra) * h); }; };
  const block = (x, y, z, a, b, c, e, rt) => { const R = rot(...(rt || [0, 0, 0])); return (p, q, r) => { p -= x; q -= y; r -= z; const P = Math.abs(R[0] * p + R[3] * q + R[6] * r) - a + e, Q = Math.abs(R[1] * p + R[4] * q + R[7] * r) - b + e, T = Math.abs(R[2] * p + R[5] * q + R[8] * r) - c + e; return Math.hypot(Math.max(P, 0), Math.max(Q, 0), Math.max(T, 0)) + Math.min(0, Math.max(P, Q, T)) - e; }; };
  C.ball = function (x, y, z, a, b, c, rt) { b = b || a; c = c || a; return this.add(ellip(x, y, z, a, b, c, rt), x, y, z, Math.max(a, b, c)); };
  C.cap = function (a, b, ra, rb) { rb = rb === undefined ? ra : rb; const m = mix3(a, b, 0.5); return this.add(capsule(a, b, ra, rb), m[0], m[1], m[2], len(sub(a, b)) / 2 + Math.max(ra, rb)); };
  /** A limb through several points. */
  C.limb = function (P, r) { for (let i = 0; i < P.length - 1; i++) this.cap(P[i], P[i + 1], r[i], r[i + 1]); return this; };
  C.box = function (x, y, z, a, b, c, e, rt) { return this.add(block(x, y, z, a, b, c, e || 0.02, rt), x, y, z, Math.hypot(a, b, c)); };
  C.cut = function (x, y, z, a, b, c, rt) { return this.add(ellip(x, y, z, a, b || a, c || a, rt), x, y, z, 0, 1); };
  C.slot = function (a, b, r) { return this.add(capsule(a, b, r, r), 0, 0, 0, 0, 1); };
  C.at = function (x, y, z) {
    let d = 9; const L = this.L; for (let i = 0; i < L.length; i++) { const p = L[i], q = p.d(x, y, z), k = p.k; if (p.cut) { const e = -q, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * 0.25; } else { const h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.min(d, q) - h * h * k * 0.25; } }
    return this.bump ? d + this.bump(x, y, z) : d;
  };
  /** Skin the clay with a mesh whose cells are `h` wide. uv: a function of the point, for painting on. */
  M.clay = function (s, h, m, o) { // soft: [x, y, z, how much] rounds the light off, as if the front were a ball about that point
    o = o || {}; h *= G.coarse || 1; const lo = [9, 9, 9], hi = [-9, -9, -9]; s.L.forEach((p) => { if (p.cut) return; [p.x, p.y, p.z].forEach((c, a) => { lo[a] = Math.min(lo[a], c - p.r - p.k * 0.3); hi[a] = Math.max(hi[a], c + p.r + p.k * 0.3); }); });
    if (o.box) [0, 1, 2].forEach((a) => { lo[a] = o.box[0][a]; hi[a] = o.box[1][a]; });
    const pad = o.pad || 0, B = 4, D = [0, 1, 2].map((a) => { lo[a] -= h * 1.5 + pad; return Math.ceil((hi[a] + pad - lo[a] + h * 1.5) / h / B) * B; }), nx = D[0] + 1, ny = D[1] + 1, nz = D[2] + 1, F = new Float32Array(nx * ny * nz).fill(NaN), I = new Int32Array(nx * ny * nz).fill(-1), near = B * h * 0.87 * (o.loose || 1.5) + pad;
    const val = (i, j, k) => { const q = i + nx * (j + ny * k); let v = F[q]; if (v !== v) v = F[q] = s.at(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); return v; }, cells = [], c0 = this.c, E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], w = new Float64Array(8), solids = s.L.filter((p) => !p.cut);
    for (let bk = 0; bk < D[2]; bk += B) for (let bj = 0; bj < D[1]; bj += B) for (let bi = 0; bi < D[0]; bi += B) {
      if (Math.abs(s.at(lo[0] + (bi + B / 2) * h, lo[1] + (bj + B / 2) * h, lo[2] + (bk + B / 2) * h)) > near) continue;
      for (let k = bk; k < bk + B; k++) for (let j = bj; j < bj + B; j++) for (let i = bi; i < bi + B; i++) {
        let c = 0; for (let q = 0; q < 8; q++) { w[q] = val(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)); if (w[q] < 0) c |= 1 << q; } if (c === 0 || c === 255) continue;
        let x = 0, y = 0, z = 0, n = 0; for (let e = 0; e < 12; e++) { const a = E[e][0], b = E[e][1]; if ((w[a] < 0) === (w[b] < 0)) continue; const t = w[a] / (w[a] - w[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
        let px = lo[0] + (i + x / n) * h, py = lo[1] + (j + y / n) * h, pz = lo[2] + (k + z / n) * h; const e = h * 0.35, g = () => { const a = s.at(px + e, py - e, pz - e), b = s.at(px - e, py - e, pz + e), c = s.at(px - e, py + e, pz - e), d = s.at(px + e, py + e, pz + e); return [a - b - c + d, -a - b + c + d, -a + b - c + d, (a + b + c + d) / 4]; };
        let G4 = g(), l = Math.hypot(G4[0], G4[1], G4[2]) || 1, mv = Math.max(-h * 0.5, Math.min(h * 0.5, G4[3])); px -= (G4[0] / l) * mv; py -= (G4[1] / l) * mv; pz -= (G4[2] / l) * mv; 
        if (solids.length > 1) { let t = 0, r = 0, gg = 0, bb = 0; for (let q = 0; q < solids.length; q++) { const p = solids[q], d = p.d(px, py, pz); if (d > 0.09) continue; const a = Math.exp(-Math.max(-0.02, d) * (o.crisp || 90)); t += a; r += a * p.c[0]; gg += a * p.c[1]; bb += a * p.c[2]; } this.c = t > 0 ? [r / t, gg / t, bb / t] : c0; } else this.c = solids[0].c;
        if (o.soft) { const [a, b, c, f] = o.soft, dx = px - a, dy = py - b, dz = pz - c, q = Math.hypot(dx, dy, dz) || 1, r = f * Math.max(0, Math.min(1, dz * 2)); G4 = [lerp(G4[0] / l, dx / q, r), lerp(G4[1] / l, dy / q, r), lerp(G4[2] / l, dz / q, r)]; } const uv = o.uv ? o.uv(px, py, pz) : [0, 0]; if (o.dye) this.c = o.dye(this.c, px, py, pz); I[i + nx * (j + ny * k)] = this.vert(px, py, pz, G4[0], G4[1], G4[2], m, uv[0], uv[1]); cells.push(i, j, k);
      }
    }
    const id = (i, j, k) => I[i + nx * (j + ny * k)], T = this.i, quad = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; T.push(a, b, c, a, c, d); };
    for (let q = 0; q < cells.length; q += 3) { const i = cells[q], j = cells[q + 1], k = cells[q + 2], a = val(i, j, k) < 0; if (j && k && a !== val(i + 1, j, k) < 0) quad(id(i, j, k), id(i, j - 1, k), id(i, j - 1, k - 1), id(i, j, k - 1)); if (i && k && a !== val(i, j + 1, k) < 0) quad(id(i, j, k), id(i - 1, j, k), id(i - 1, j, k - 1), id(i, j, k - 1)); if (i && j && a !== val(i, j, k + 1) < 0) quad(id(i, j, k), id(i - 1, j, k), id(i - 1, j - 1, k), id(i, j - 1, k)); }
    this.c = c0; return this;
  };

  /* -------------------------------- finish -------------------------- */
  /** Turn every triangle to face the way its corners say it does. */
  M.face = function () { const V = this.v, I = this.i; for (let t = 0; t < I.length; t += 3) { const a = I[t] * S, b = I[t + 1] * S, c = I[t + 2] * S, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2]; if ((uy * vz - uz * vy) * (V[a + 3] + V[b + 3] + V[c + 3]) + (uz * vx - ux * vz) * (V[a + 4] + V[b + 4] + V[c + 4]) + (ux * vy - uy * vx) * (V[a + 5] + V[b + 5] + V[c + 5]) < 0) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; } } return this; };
  /** Darken the creases: drop the shape into a box of little cells and see how much of the sky each point is missing. */
  M.crease = function (h, amt, reach) {
    const V = this.v, I = this.i, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < this.n; i++) for (let a = 0; a < 3; a++) { const x = V[i * S + a]; if (x < lo[a]) lo[a] = x; if (x > hi[a]) hi[a] = x; }
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 3, ny = Math.ceil((hi[1] - lo[1]) / h) + 3, nz = Math.ceil((hi[2] - lo[2]) / h) + 3, g = new Uint8Array(nx * ny * nz), o = lo.map((v) => v - h);
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * S, b = I[t + 1] * S, c = I[t + 2] * S, e = Math.max(Math.hypot(V[b] - V[a], V[b + 1] - V[a + 1], V[b + 2] - V[a + 2]), Math.hypot(V[c] - V[a], V[c + 1] - V[a + 1], V[c + 2] - V[a + 2]), Math.hypot(V[c] - V[b], V[c + 1] - V[b + 1], V[c + 2] - V[b + 2])), n = Math.min(24, Math.ceil((e / h) * 1.3)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = n ? i / n : 0, v = n ? j / n : 0, w = 1 - u - v; g[Math.floor((V[a] * w + V[b] * u + V[c] * v - o[0]) / h) + nx * (Math.floor((V[a + 1] * w + V[b + 1] * u + V[c + 1] * v - o[1]) / h) + ny * Math.floor((V[a + 2] * w + V[b + 2] * u + V[c + 2] * v - o[2]) / h))] = 1; } }
    const D = [[0, 0, 1]]; [[0.55, 5, 0], [0.92, 6, 0.4]].forEach(([r, n, f]) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + f; D.push([Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r)]); } }); const steps = reach || 5;
    for (let i = 0; i < this.n; i++) {
      const k = i * S, n = [V[k + 3], V[k + 4], V[k + 5]], x = norm(cross(n, Math.abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), y = cross(n, x); let q = 0, W = 0;
      for (let d = 0; d < D.length; d++) { const e = D[d], w = 0.4 + e[2], dx = (x[0] * e[0] + y[0] * e[1] + n[0] * e[2]) * h, dy = (x[1] * e[0] + y[1] * e[1] + n[1] * e[2]) * h, dz = (x[2] * e[0] + y[2] * e[1] + n[2] * e[2]) * h; W += w; let px = V[k] + n[0] * h * 1.25 + dx * 0.7 - o[0], py = V[k + 1] + n[1] * h * 1.25 + dy * 0.7 - o[1], pz = V[k + 2] + n[2] * h * 1.25 + dz * 0.7 - o[2]; for (let s = 0; s < steps; s++) { const a = Math.floor(px / h), b = Math.floor(py / h), c = Math.floor(pz / h); if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) break; if (g[a + nx * (b + ny * c)]) { q += w * (1 - s / steps); break; } px += dx; py += dy; pz += dz; } }
      V[k + 12] *= Math.max(0.12, 1 - (q / W) * (amt || 1.25));
    }
    return this;
  };

  /** Upload, with room for `cap` instances of 12 floats each. */
  M.done = function (cap) {
    const gl = G.gl, V = this.v, n = this.n, F = new Float32Array(n * 12), B = new Uint8Array(F.buffer), q = (x) => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, x)) * 255))); this.face();
    for (let i = 0; i < n; i++) { const k = i * S, o = i * 12, b = o * 4; for (let j = 0; j < 9; j++) F[o + j] = V[k + j]; B[b + 36] = q(V[k + 9]); B[b + 37] = q(V[k + 10]); B[b + 38] = q(V[k + 11]); B[b + 39] = Math.round(Math.max(0, Math.min(1, V[k + 12])) * 255); B[b + 40] = q(V[k + 13]); B[b + 41] = q(V[k + 14]); B[b + 42] = q(V[k + 15]); B[b + 43] = V[k + 16]; F[o + 11] = V[k + 17]; }
    const va = gl.createVertexArray(); gl.bindVertexArray(va); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, F, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 1, 24], [3, 2, 28], [10, 1, 44]].forEach(([l, c, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 48, o); }); [[8, 36], [9, 40]].forEach(([l, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.UNSIGNED_BYTE, true, 48, o); });
    const big = n > 65535, ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(this.i) : new Uint16Array(this.i), gl.STATIC_DRAW);
    const data = new Float32Array(cap * 12), nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 48, k * 16); gl.vertexAttribDivisor(4 + k, 1); }
    gl.bindVertexArray(null); const O = { va, vb, ib, nb, data, cap, n: 0, count: this.i.length, verts: n };
    /** x y z scale | yaw pitch roll phase | mark flash tint solid */
    O.put = function (x, y, z, s, yaw, pit, rol, ph, mk, fl, tint, solid) { if (O.n >= cap) return; const o = O.n++ * 12, d = data; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = s; d[o + 4] = yaw; d[o + 5] = pit; d[o + 6] = rol; d[o + 7] = ph; d[o + 8] = mk; d[o + 9] = fl; d[o + 10] = tint; d[o + 11] = solid; };
    O.send = function () { if (O.n) { gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, O.n * 12); } };
    O.draw = function () { if (!O.n) return; gl.bindVertexArray(va); gl.drawElementsInstanced(gl.TRIANGLES, O.count, big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0, O.n); };
    O.free = function () { gl.deleteVertexArray(va); [vb, ib, nb].forEach((b) => gl.deleteBuffer(b)); };
    return O;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
