/* A very small WebGL2 toolkit: programs, buffers, matrices, and a mesh builder.
 * Every model in the game is built from these few shapes at start-up.
 */
(function (root) {
  'use strict';
  const N = (root.NLP = root.NLP || {}), G = (N.G = {});
  let gl = null;

  G.start = function (cv) {
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const f = gl.getExtension('EXT_color_buffer_float'), h = f || gl.getExtension('EXT_color_buffer_half_float');
    G.hdr = !!h; G.gl = gl; return gl;
  };

  G.program = function (name, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { const log = gl.getShaderInfoLog(s) || '', m = /ERROR: \d+:(\d+)/.exec(log), at = m ? +m[1] : 0; throw new Error('shader ' + name + (t === gl.VERTEX_SHADER ? ' vs ' : ' fs ') + log + (at ? '\n> ' + src.split('\n').slice(Math.max(0, at - 2), at + 1).join('\n> ') : '')); }
    });
    ['aPos', 'aNor', 'aMat', 'aUV', 'i0', 'i1', 'i2', 'i3'].forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link ' + name + ' ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i); u[q.name] = gl.getUniformLocation(p, q.name); }
    const b = gl.getUniformBlockIndex(p, 'F'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, b, 0);
    gl.useProgram(p); ['uN', 'uW', 'uA', 'uB'].forEach((s, i) => { if (u[s]) gl.uniform1i(u[s], i); });
    return { p, u };
  };

  G.tex = function (w, h, ifmt, fmt, type, data, o) {
    o = o || {}; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data || null);
    const wrap = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (o.mips) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };
  G.target = function (w, h, lite) {
    const f = !G.hdr ? [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE] : lite ? [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT] : [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT];
    const t = G.tex(w, h, f[0], f[1], f[2]), b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, b, w, h };
  };
  G.drop = function (o) { if (!o) return; if (o.t) gl.deleteTexture(o.t); if (o.b) gl.deleteFramebuffer(o.b); (o.r || []).forEach((r) => gl.deleteRenderbuffer(r)); };

  /* ----------------------------- matrices --------------------------- */
  G.persp = function (fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = (2 * f * n) / (n - f); return m; };
  G.view = function (e, r, u, f) { return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]), -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), f[0] * e[0] + f[1] * e[1] + f[2] * e[2], 1]); };
  G.mul = function (a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const norm = (G.norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; });
  const cross = (G.cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);

  /* ------------------------------ meshes ---------------------------- */
  // what a surface is made of; the shader decides what that looks like
  G.MAT = { cloth: 0, mask: 1, red: 2, glow: 3, bone: 4, robe: 5, skin: 6, hair: 7, steel: 8, rock: 9, pine: 10, lamp: 11, bronze: 12, pale: 13 };

  function Mesh() { this.v = []; this.i = []; this.n = 0; this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.s = [1, 1, 1]; this.o = [0, 0, 0]; }
  G.Mesh = Mesh;
  /** Where the next shape goes: offset, rotation (x, then y, then z), scale. */
  Mesh.prototype.at = function (x, y, z, rx, ry, rz, s) {
    const cx = Math.cos(rx || 0), sx = Math.sin(rx || 0), cy = Math.cos(ry || 0), sy = Math.sin(ry || 0), cz = Math.cos(rz || 0), sz = Math.sin(rz || 0);
    this.R = [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx];
    this.o = [x || 0, y || 0, z || 0]; this.s = s === undefined ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : s; return this;
  };
  Mesh.prototype.vert = function (x, y, z, nx, ny, nz, m, u, v) {
    const R = this.R, s = this.s, o = this.o; x *= s[0]; y *= s[1]; z *= s[2]; nx /= s[0]; ny /= s[1]; nz /= s[2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    this.v.push(R[0] * x + R[1] * y + R[2] * z + o[0], R[3] * x + R[4] * y + R[5] * z + o[1], R[6] * x + R[7] * y + R[8] * z + o[2], R[0] * nx + R[1] * ny + R[2] * nz, R[3] * nx + R[4] * ny + R[5] * nz, R[6] * nx + R[7] * ny + R[8] * nz, m, u || 0, v || 0);
    return this.n++;
  };
  /** Spin a profile [[radius, height], …] around the y axis. */
  Mesh.prototype.lathe = function (P, seg, m, o) {
    o = o || {}; const b = this.n, k = P.length, sq = o.squash || 1;
    for (let j = 0; j < k; j++) {
      const a = P[Math.max(0, j - 1)], c = P[Math.min(k - 1, j + 1)], ty = c[1] - a[1], tr = c[0] - a[0], l = Math.hypot(ty, tr) || 1;
      for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2, w = o.wave ? 1 + o.wave * Math.sin(t * (o.waves || 6)) * (1 - j / (k - 1)) : 1, cs = Math.cos(t), sn = Math.sin(t); this.vert(cs * P[j][0] * w, P[j][1], sn * P[j][0] * w * sq, (cs * ty) / l, -tr / l, (sn * ty) / l / sq, m, i / seg, j / (k - 1)); }
    }
    for (let j = 0; j < k - 1; j++) for (let i = 0; i < seg; i++) { const p = b + j * (seg + 1) + i, q = p + seg + 1; this.i.push(p, q, p + 1, p + 1, q, q + 1); }
    return this;
  };
  Mesh.prototype.ball = function (rx, ry, rz, seg, rings, m) { const P = []; for (let j = 0; j <= rings; j++) { const a = (j / rings - 0.5) * Math.PI; P.push([Math.cos(a), Math.sin(a)]); } const s = this.s; this.s = [s[0] * rx, s[1] * ry, s[2] * rz]; const b = this.n; this.lathe(P, seg, m); for (let i = b; i < this.n; i++) void i; this.s = s; return this; };
  Mesh.prototype.cone = function (r0, r1, h, seg, m, cap) { const P = cap ? [[0, 0], [r0, 0], [r0, 0.001], [r1, h - 0.001], [r1, h], [0, h]] : [[r0, 0], [r1, h]]; return this.lathe(P, seg, m); };
  Mesh.prototype.quad = function (a, b, c, d, m) { const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]])), i = this.n; [[a, 0, 0], [b, 1, 0], [c, 1, 1], [d, 0, 1]].forEach(([p, u, v]) => this.vert(p[0], p[1], p[2], n[0], n[1], n[2], m, u, v)); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; };
  Mesh.prototype.box = function (w, h, d, m) { w /= 2; h /= 2; d /= 2; const p = (x, y, z) => [x * w, y * h, z * d]; return this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), m).quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), m).quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), m).quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), m).quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), m).quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), m); };
  /** A curved plate facing +z: masks. uv runs -1…1. */
  Mesh.prototype.plate = function (w, h, bulge, m) {
    const K = 8, b = this.n; for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) { let u = (i / K) * 2 - 1, v = (j / K) * 2 - 1; const r = Math.max(Math.abs(u), Math.abs(v)), l = Math.hypot(u, v) || 1; u = (u * r) / l; v = (v * r) / l; const q = 1 - (u * u + v * v), nz = 1; this.vert(u * w, v * h, bulge * q, (u * 1.4 * bulge) / w, (v * 1.4 * bulge) / h, nz, m, u, v); }
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const p = b + j * (K + 1) + i, q = p + K + 1; this.i.push(p, p + 1, q, p + 1, q + 1, q); } return this;
  };
  /** A tube through points, with a radius at each: arms, horns, poles. */
  Mesh.prototype.tube = function (P, r, seg, m) {
    const b = this.n, k = P.length;
    for (let j = 0; j < k; j++) { const a = P[Math.max(0, j - 1)], c = P[Math.min(k - 1, j + 1)], t = norm([c[0] - a[0], c[1] - a[1], c[2] - a[2]]), s = norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), u = cross(s, t); for (let i = 0; i <= seg; i++) { const q = (i / seg) * Math.PI * 2, x = Math.cos(q), y = Math.sin(q), n = [s[0] * x + u[0] * y, s[1] * x + u[1] * y, s[2] * x + u[2] * y]; this.vert(P[j][0] + n[0] * r[j], P[j][1] + n[1] * r[j], P[j][2] + n[2] * r[j], n[0], n[1], n[2], m, i / seg, j / (k - 1)); } }
    for (let j = 0; j < k - 1; j++) for (let i = 0; i < seg; i++) { const p = b + j * (seg + 1) + i, q = p + seg + 1; this.i.push(p, q, p + 1, p + 1, q, q + 1); } return this;
  };
  Mesh.prototype.torus = function (R, r, seg, side, m) { const P = [], q = []; for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; P.push([Math.cos(a) * R, 0, Math.sin(a) * R]); q.push(r); } return this.tube(P, q, side, m); };

  /** Upload, with room for `cap` instances of 12 floats each. */
  Mesh.prototype.done = function (cap) {
    const va = gl.createVertexArray(); gl.bindVertexArray(va); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.v), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 1, 24], [3, 2, 28]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); });
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(this.i), gl.STATIC_DRAW);
    const data = new Float32Array(cap * 12), nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 48, k * 16); gl.vertexAttribDivisor(4 + k, 1); }
    gl.bindVertexArray(null); if (this.n > 65535) throw new Error('mesh too big');
    const M = { va, nb, data, cap, n: 0, count: this.i.length };
    /** x y z scale | yaw pitch roll phase | mark flash tint solid */
    M.put = function (x, y, z, s, yaw, pit, rol, ph, mk, fl, tint, solid) { if (M.n >= cap) return; const o = M.n++ * 12, d = data; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = s; d[o + 4] = yaw; d[o + 5] = pit; d[o + 6] = rol; d[o + 7] = ph; d[o + 8] = mk; d[o + 9] = fl; d[o + 10] = tint; d[o + 11] = solid; };
    M.send = function () { if (M.n) { gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, M.n * 12); } };
    M.draw = function () { if (!M.n) return; gl.bindVertexArray(va); gl.drawElementsInstanced(gl.TRIANGLES, M.count, gl.UNSIGNED_SHORT, 0, M.n); };
    return M;
  };

  /* ------------------------------- noise ---------------------------- */
  /** One tileable float texture: heaped-up cloud tops, their slope (x, z), and plain noise. */
  G.noise = function (S) {
    const r = N.rng(20270104), P = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256); for (let i = 0; i < 256; i++) { P[i] = i; const a = r() * 6.2832; gx[i] = Math.cos(a); gy[i] = Math.sin(a); } for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = P[i]; P[i] = P[j]; P[j] = t; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const gn = (x, y, w) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x0 = xi % w, y0 = yi % w, x1 = (x0 + 1) % w, y1 = (y0 + 1) % w, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), a = P[P[x0] + y0], b = P[P[x1] + y0], c = P[P[x0] + y1], d = P[P[x1] + y1], p = gx[a] * fx + gy[a] * fy, q = gx[b] * (fx - 1) + gy[b] * fy, s = gx[c] * fx + gy[c] * (fy - 1), t = gx[d] * (fx - 1) + gy[d] * (fy - 1); return p + (q - p) * u + (s + (t - s) * u - (p + (q - p) * u)) * v; };
    // round heads crowding into each other, with smaller ones growing on their backs: that's all a cumulus is
    const heads = (w, big) => { const n = w * w, jx = new Float32Array(n), jy = new Float32Array(n), jr = new Float32Array(n); for (let i = 0; i < n; i++) { jx[i] = r(); jy[i] = r(); jr[i] = big * (0.62 + 0.55 * r()); } return (u, v) => { const x = u * w, y = v * w, xi = Math.floor(x), yi = Math.floor(y); let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (((yi + j) % w) + w) % w * w + (((xi + i) % w) + w) % w, dx = xi + i + jx[k] - x, dy = yi + j + jy[k] - y, q = 1 - (dx * dx + dy * dy) / (jr[k] * jr[k]); if (q > 0) { const e = q * (1.6 - 0.6 * q) * (0.55 + 0.45 * jr[k] / big); s += e * e * e * e * e * e; } } return Math.pow(s, 1 / 6); }; }, h1 = heads(5, 0.98), h2 = heads(12, 0.95), h3 = heads(27, 0.95);
    const H = new Float32Array(S * S), Q = new Float32Array(S * S), D = new Float32Array(S * S * 4);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let q = 0, a = 1, w = 5; const u = x / S, v = y / S, m1 = h1(u, v), m2 = h2(u, v), m3 = h3(u, v);
      for (let o = 0; o < 5; o++) { q += a * gn(u * w + 0.37 * w + 11, v * w + 7, w); a *= 0.5; w *= 2; }
      H[y * S + x] = m1 * 0.62 + m2 * (0.10 + 0.20 * m1) + m3 * (0.02 + 0.08 * m1 * m2); Q[y * S + x] = 0.5 + q * 0.62;
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, o = i * 4, xa = (x + 1) % S, xb = (x + S - 1) % S, ya = (y + 1) % S, yb = (y + S - 1) % S; D[o] = H[i]; D[o + 1] = (H[y * S + xa] - H[y * S + xb]) * S * 0.5; D[o + 2] = (H[ya * S + x] - H[yb * S + x]) * S * 0.5; D[o + 3] = Q[i]; }
    return G.tex(S, S, gl.RGBA16F, gl.RGBA, gl.FLOAT, D, { repeat: 1, mips: 1 });
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
