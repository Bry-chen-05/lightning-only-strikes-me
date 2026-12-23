/* A very small WebGL2 toolkit: programs, textures, matrices, and the noise everything is painted with.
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
    ['aPos', 'aNor', 'aMat', 'aUV', 'i0', 'i1', 'i2', 'i3', 'aCol', 'aAcc', 'aFx'].forEach((a, i) => gl.bindAttribLocation(p, i, a));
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
