/* Draws the fight: camera, clouds, ghosts, lightning, ink.
 * Reads the simulation, never writes to it (a few eased display values aside).
 */
(function (root) {
  'use strict';
  const N = (root.NLP = root.NLP || {}), G = N.G, V = (N.view = {}), TAU = Math.PI * 2, C = N.CFG;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const R = Math.random, rr = (a, b) => a + R() * (b - a), damp = (k, dt) => 1 - Math.exp(-k * dt);
  let gl, cv, PG = {}, MS = {}, ubo, U = new Float32Array(88), noise, sea, full, part, W = null, T = null, blooms = [], lite = false, samples = 4, time = 0, slow = 1;

  /* ------------------------------ palettes -------------------------- */
  const lin = (h) => [16, 8, 0].map((s) => Math.pow(((h >> s) & 255) / 255, 2.2));
  const REALM = [ // a sky for every realm. The mortal world has its days and nights
    { lit: 0xa9b6bb, shd: 0x34485a, deep: 0x0a121c, fog: 0x7d8f9b, sky: 0x3a5064, sunc: 0xffe9c8, glow: 0x6fe4ff, sun: [-0.55, 0.60, -0.58] },
    { lit: 0xc58a72, shd: 0x47304a, deep: 0x120b18, fog: 0x8d5a58, sky: 0x47304f, sunc: 0xff8a45, glow: 0x8ee2ff, sun: [0.60, 0.52, -0.60] },
    { lit: 0x7285b8, shd: 0x1b2344, deep: 0x04050d, fog: 0x35416e, sky: 0x121833, sunc: 0xd9e4ff, glow: 0xa9b6ff, sun: [-0.35, 0.66, -0.66] },
    { lit: 0x8a78cc, shd: 0x2a1a5c, deep: 0x060318, fog: 0x46348a, sky: 0x1a1044, sunc: 0xe4ddff, glow: 0xb4d4ff, sun: [0.45, 0.62, -0.62], far: [1, 0, 0] },
    { lit: 0xb08a92, shd: 0x33203c, deep: 0x0b0510, fog: 0x6e4c5c, sky: 0x2c1a34, sunc: 0xffc98a, glow: 0xffd8b0, sun: [-0.42, 0.58, -0.68], far: [0.5, 0, 0] },
    // the spirit world is lit from underneath, by whatever it is that grows down there
    { lit: 0x7fb8a4, shd: 0x1d4a4c, deep: 0x03140f, fog: 0x4f8a80, sky: 0x1d4a50, sunc: 0xd8ffe6, glow: 0x8dffd8, sun: [-0.5, 0.62, -0.6], far: [0, 0, 1] },
    { lit: 0x86a8c8, shd: 0x1c3560, deep: 0x030c1c, fog: 0x44709a, sky: 0x16305a, sunc: 0xdff2ff, glow: 0x8fecff, sun: [0.45, 0.62, -0.62], far: [0.4, 0, 1.1] },
    { lit: 0xe09a6a, shd: 0x6a2230, deep: 0x1c0406, fog: 0xb05a48, sky: 0x6a2430, sunc: 0xffb060, glow: 0xffe08a, sun: [0.60, 0.50, -0.62], far: [0, 0.8, 0] },
    { lit: 0xa890d0, shd: 0x3a1f66, deep: 0x0a0318, fog: 0x6a4a98, sky: 0x2c1658, sunc: 0xffe2a8, glow: 0xe6c4ff, sun: [-0.35, 0.66, -0.66], far: [0.7, 0, 0.5] },
    // the immortal world is in daylight
    { lit: 0xc9cbc2, shd: 0x5f82ac, deep: 0x1c5496, fog: 0x9db0c4, sky: 0x6296c8, sunc: 0xfff2d0, glow: 0x74dcff, sun: [-0.45, 0.70, -0.55] },
    { lit: 0xd6bc8a, shd: 0x7c6c84, deep: 0x2a5488, fog: 0xbfa680, sky: 0x8a90a8, sunc: 0xffe2a0, glow: 0x7ce0ff, sun: [0.55, 0.60, -0.58] },
    { lit: 0xa9c4d8, shd: 0x40699e, deep: 0x0a2c66, fog: 0x7a9dc2, sky: 0x3f70b0, sunc: 0xf0faff, glow: 0xb0f4ff, sun: [-0.30, 0.74, -0.60] },
    { lit: 0xdcb062, shd: 0x8a4a34, deep: 0x461a0c, fog: 0xc0904e, sky: 0x9a6a44, sunc: 0xffe0a0, glow: 0xfff2c0, sun: [0.45, 0.62, -0.62], far: [0, 0.5, 0] },
    { lit: 0xdca2ac, shd: 0x7a4c86, deep: 0x2c1e56, fog: 0xb8809c, sky: 0x80508c, sunc: 0xffe0d0, glow: 0xffe6f4, sun: [-0.55, 0.58, -0.60] },
    { lit: 0x86a4dc, shd: 0x26418a, deep: 0x06123e, fog: 0x4f73b8, sky: 0x203c8c, sunc: 0xe8f0ff, glow: 0xc4e6ff, sun: [0.35, 0.68, -0.64], far: [0.9, 0, 0] },
    { lit: 0xbe98be, shd: 0x523270, deep: 0x15082c, fog: 0x8a6696, sky: 0x4a2c68, sunc: 0xffd8a0, glow: 0xffe2b4, sun: [-0.42, 0.58, -0.68], far: [0.6, 0.35, 0] },
    { lit: 0xa09a8c, shd: 0x443f40, deep: 0x0a0808, fog: 0x6c655c, sky: 0x34302f, sunc: 0xfff6e0, glow: 0xffffff, sun: [0.42, 0.60, -0.66], far: [0.4, 0.5, 0.4] },
    // and the world of the gods hangs over nothing at all
    { lit: 0x96734a, shd: 0x1c1312, deep: 0x050202, fog: 0x553a1d, sky: 0x1c110b, sunc: 0xffd79a, glow: 0xffeccb, sun: [-0.42, 0.58, -0.68], far: [0, 1, 0] },
    { lit: 0xb0604a, shd: 0x2c1014, deep: 0x0a0203, fog: 0x6a2c20, sky: 0x280c0c, sunc: 0xffb078, glow: 0xffd4a0, sun: [0.5, 0.56, -0.66], far: [0.3, 1.25, 0] },
    { lit: 0xb8ace0, shd: 0x382870, deep: 0x060214, fog: 0x6c5ca8, sky: 0x201448, sunc: 0xf4eeff, glow: 0xf0e8ff, sun: [-0.30, 0.66, -0.68], far: [1.6, 0, 0] },
    { lit: 0xa48452, shd: 0x181018, deep: 0x030104, fog: 0x5a4022, sky: 0x140c10, sunc: 0xfff0c8, glow: 0xfff4dc, sun: [0.2, 0.68, -0.70], far: [1.2, 1.2, 0] }
  ], NAMED = {
    storm: { lit: 0x7d86a3, shd: 0x20263c, deep: 0x05060e, fog: 0x363d55, sky: 0x181d30, sunc: 0x9fb6ff, glow: 0xa2c6ff, sun: [0.2, 0.74, -0.5] },
    title: { lit: 0x8b9cc4, shd: 0x1c2748, deep: 0x05070f, fog: 0x2b3860, sky: 0x141b38, sunc: 0xdce6ff, glow: 0x86d8ff, sun: [-0.30, 0.52, -0.80] }, // a clear night with a grudge
    last: { lit: 0xa98a68, shd: 0x2c2028, deep: 0x090405, fog: 0x57402f, sky: 0x20161a, sunc: 0xffe0a4, glow: 0xfff0d2, sun: [0.2, 0.74, -0.5], far: [0, 1.25, 0] },
    clear: { lit: 0xffecd0, shd: 0xc58f72, deep: 0x7fa6cf, fog: 0xf6d6a4, sky: 0x7fa9d8, sunc: 0xfff0c8, glow: 0xffe9b0, sun: [0.10, 0.60, -0.79] },
    fall: { lit: 0xb8303a, shd: 0x26060e, deep: 0x080103, fog: 0x7a1420, sky: 0x3a0810, sunc: 0xff7a4a, glow: 0xff6a4a, sun: [0.10, 0.60, -0.79], far: [0, 1.5, 0] } // what's up there if you came by the other road
  };
  const load = (p) => { const o = { far: [0, 0, 0] }; Object.keys(p).forEach((k) => { o[k] = k === 'far' ? p[k] : k === 'sun' ? G.norm(p[k]) : lin(p[k]); }); return o; }, PAL = REALM.map(load).map((p, r) => { if (r > 8 && r < 17) p.lit = p.lit.map((v) => v * 0.80); return p; }), SKY = {}; Object.keys(NAMED).forEach((k) => { SKY[k] = load(NAMED[k]); });
  const STORM = PAL.map((p) => { const o = {}; Object.keys(p).forEach((k) => { o[k] = p[k].map((v, i) => mix(SKY.storm[k][i], v, k === 'far' ? 0.7 : k === 'sun' || k === 'glow' ? 0.3 : 0.34)); }); return o; }); // a storm keeps some of the colour of the realm it breaks over
  /** The same sky with blood in it, for those who took the other road. */
  const RED0 = { lit: lin(0xa8483c), shd: lin(0x2a0a14), deep: lin(0x080103), fog: lin(0x5a1c1c), sky: lin(0x240a10), sunc: lin(0xff9a70), glow: lin(0xff5a48) }, REDK = { lit: 0.5, shd: 0.62, deep: 0.7, fog: 0.58, sky: 0.6, sunc: 0.5, glow: 0.85 }, stained = new Map();
  const stain = (p) => { let o = stained.get(p); if (!o) { o = {}; Object.keys(p).forEach((k) => { o[k] = RED0[k] ? p[k].map((v, i) => mix(v, RED0[k][i], REDK[k])) : k === 'far' ? [p.far[0] * 0.5, p.far[1] * 0.6 + 0.55, 0] : p[k].slice(); }); stained.set(p, o); } return o; };
  const pal = JSON.parse(JSON.stringify(PAL[0]));
  const KEYS = ['lit', 'shd', 'deep', 'fog', 'sky', 'sunc', 'glow', 'sun', 'far'];
  V.pal = pal;
  const GOLD = [1.0, 0.66, 0.20], INK = [0.012, 0.013, 0.02], RED = [1.0, 0.10, 0.05], WHITE = [1, 1, 1], PAPER = [0.86, 0.80, 0.67];
  const KC = (V.KC = { ring: GOLD, fork: [0.52, 0.24, 1.0], lance: [0.25, 0.78, 1.0], eight: [1.0, 0.20, 0.06] }), KN = { ring: 0, fork: 1, lance: 2, eight: 3 }; // one colour and one number for each shape
  const DUSK = [0.46, 0.20, 1.0], SOUL = [0.60, 0.26, 1.0], PINK = [1.0, 0.36, 0.52], SPARK = [1.0, 0.90, 0.42], GORE = [1.0, 0.07, 0.05], JADE = [0.30, 1.0, 0.62], TIER = [[1, 0.72, 0.20], [0.36, 0.52, 1], [1, 0.44, 0.14], [0.22, 0.82, 1], [1, 0.94, 0.78]];
  /** What trails behind each of the six: what colour their line runs to, what flutters off them, and where it's tied on. */
  const WEAR = {
    sword: { line: null, a: [0.80, 0.05, 0.03], at: [[0.09, 1.02, -0.14], [-0.09, 1.02, -0.14]] },
    shade: { line: DUSK, a: [0.26, 0.08, 0.66], at: [[0.16, 1.34, -0.24], [-0.16, 1.34, -0.24]] },
    bell: { line: [1.0, 0.58, 0.22], a: [0.80, 0.30, 0.05], at: [[0.34, 0.86, -0.34], [-0.34, 0.86, -0.34]] },
    bloom: { line: PINK, a: [0.275, 0.716, 0.479], at: [[0.72, 0.70, -0.44], [-0.86, 0.605, -0.46]] },
    storm: { line: SPARK, a: [0.87, 0.47, 0.05], at: [[0.72, 0.14, -1.94], [-0.72, 0.14, -1.94]] },
    fiend: { line: GORE, a: [0.62, 0.01, 0.02], at: [[0.12, 1.02, -0.16], [-0.12, 1.02, -0.16]] }
  };
  const lineC = (S) => { const c = pal.glow, t = WEAR[S.hero].line; return t ? [mix(c[0], t[0], 0.62), mix(c[1], t[1], 0.62), mix(c[2], t[2], 0.62)] : c; };

  /* ----------------------------- start-up --------------------------- */
  V.init = function (canvas) {
    cv = canvas; gl = G.start(cv); if (!gl) return false;
    lite = V.lite = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)); build();
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); V.lost = true; }); cv.addEventListener('webglcontextrestored', () => { V.lost = false; G.start(cv); T = null; lands = {}; build(); V.resize(true); if (V.peakList) V.setPeaks(V.peakList, V.peakSeed); });
    V.resize(true); return true;
  };
  function build() {
    Object.keys(N.GLSL).forEach((k) => { PG[k] = G.program(k, N.GLSL[k][0], N.GLSL[k][1]); });
    ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferData(gl.UNIFORM_BUFFER, U.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo);
    noise = G.noise(lite ? 256 : 512); full = gl.createVertexArray();
    // the sea: a grid that is fine near you and coarse at the horizon
    const K = lite ? 130 : 230, a = [], ix = []; for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) a.push((i / K) * 2 - 1, (j / K) * 2 - 1); for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const p = j * (K + 1) + i; ix.push(p, p + K + 1, p + 1, p + 1, p + K + 1, p + K + 2); }
    sea = { va: gl.createVertexArray(), n: ix.length }; gl.bindVertexArray(sea.va); let b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
    const mk = (k, n) => { MS[k] = N.models[k]().done(n); }; G.coarse = lite ? 1.5 : 1; /* a phone draws a hundred ghosts an inch tall: carve those a little rougher, never the five */ mk('imp', 200); mk('lancer', 60); mk('brute', 30); mk('lamp', 50); mk('drum', 24); mk('chief', 12); mk('sword', 170); ['yao', 'bing', 'idol', 'zheng'].forEach((k) => mk(k, 200)); mk('mo', 16); mk('xia', 60); mk('jiang', 60); mk('vajra', 30); mk('dao', 50); mk('marshal', 12); mk('elder', 12); G.coarse = 1; mk('bell', 4); N.models.HOARD.forEach((k) => mk(k, 3)); mk('tome', 2); mk('zhang', 3); HM = {}; N.HEROES.forEach((h) => { mk('h_' + h, 14); HM[h] = MS['h_' + h]; }); // who comes for you: ghosts, spirits, soldiers, idols. And people, if it's you they ought to be afraid of
    SETS = [['imp', 'lancer', 'brute', 'lamp', 'drum', 'chief'], ['yao', 'lancer', 'brute', 'lamp', 'drum', 'chief'], ['bing', 'jiang', 'vajra', 'dao', 'drum', 'marshal'], ['idol', 'jiang', 'vajra', 'dao', 'drum', 'marshal'], ['zheng', 'xia', 'vajra', 'dao', 'drum', 'elder']].map((L) => L.map((k) => MS[k]));
    CROWD = ['imp', 'lancer', 'brute', 'lamp', 'yao', 'bing', 'idol', 'zheng', 'mo', 'xia', 'jiang', 'vajra', 'dao'].map((k) => MS[k]); CAPS = [MS.chief, MS.marshal, MS.elder]; THINGS = ['drum', 'tome', 'zhang'].concat(N.models.HOARD).map((k) => MS[k]);
    part = pbuf(PMAX); decal = pbuf(300); signs = pbuf(40); stampBuf = pbuf(420, 8); glowS = strip(5200); clothS = strip(900); topS = strip(3600);
    const w = lite ? 512 : 1024; W = [G.target(w, w), G.target(w, w)]; W.n = w; [0, 1].forEach((i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, W[i].b); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); });
  }
  let SETS, CROWD, CAPS, THINGS, HM, decal, signs, stampBuf, glowS, clothS, topS;
  /** Valleys, kept while they might be wanted: the first one (every life starts there), this one, and the next, built a bit at a time while the fight stands still. */
  let lands = {}, soon = 0, sown = 0;
  function land(list, seed) {
    return lands[seed] || (lands[seed] = { job: N.models.valley(list, seed), L: [], set n(v) { this.L.forEach((o) => { o.n = v; }); }, put(...a) { this.L.forEach((o) => o.put(...a)); }, send() { this.L.forEach((o) => o.send()); }, draw() { this.L.forEach((o) => o.draw()); }, free() { this.L.forEach((o) => o.free()); }, step() { G.coarse = lite ? 1.4 : 1; const o = this.job.step(); G.coarse = 1; if (o) this.L.push(o.done(1)); } });
  }
  V.sow = function (list, seed) { land(list, seed); soon = seed; };
  V.setPeaks = function (list, seed) { V.peakList = list; V.peakSeed = seed; soon = 0; const l = land(list, seed); while (l.job.more()) l.step(); Object.keys(lands).forEach((k) => { if (+k !== 1 && +k !== seed && +k !== seed + 1) { lands[k].free(); delete lands[k]; } }); MS.peaks = l; if (seed < N.WORLD.length) V.sow(N.peaks(seed + 1), seed + 1); };

  /** Instanced quads: particles, ground marks, wake stamps. */
  function pbuf(cap, stride) {
    const s = stride || 20, va = gl.createVertexArray(), b = gl.createBuffer(), data = new Float32Array(cap * s); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (let k = 0; k < Math.min(4, s / 4); k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, s * 4, k * 16); gl.vertexAttribDivisor(4 + k, 1); } gl.bindVertexArray(null);
    return { data, n: 0, cap, s, send() { if (this.n) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, this.n * s); } }, draw() { if (this.n) { gl.bindVertexArray(va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); } } };
  }
  /** Ribbons: position 3, (across, along, style) 3, colour 4. */
  function strip(cap) {
    const F = 10, va = gl.createVertexArray(), b = gl.createBuffer(), data = new Float32Array(cap * 4 * F), ib = gl.createBuffer(), ix = new Uint16Array(Math.min(cap, 16000) * 6); for (let i = 0; i < ix.length / 6; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, F * 4, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return {
      n: 0, cap, data,
      v(x, y, z, u, t, st, r, g, bl, a) { const d = data, o = this.o; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = u; d[o + 4] = t; d[o + 5] = st; d[o + 6] = r; d[o + 7] = g; d[o + 8] = bl; d[o + 9] = a; this.o = o + F; },
      send() { if (this.n) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, this.n * 4 * F); } }, draw() { if (this.n) { gl.bindVertexArray(va); gl.drawElements(gl.TRIANGLES, this.n * 6, gl.UNSIGNED_SHORT, 0); } }, o: 0
    };
  }

  V.scale = 1;
  V.resize = function (force) {
    const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, dpr = Math.min(root.devicePixelRatio || 1, 2), cap = lite ? 1.15e6 : 3.2e6, k = Math.min(1, Math.sqrt(cap / (w * h * dpr * dpr))) * V.scale * dpr, x = Math.max(2, Math.round(w * k)), y = Math.max(2, Math.round(h * k));
    if (!force && T && T.w === x && T.h === y) return; cv.width = x; cv.height = y; V.w = w; V.h = h;
    if (T) { G.drop(T.ms); G.drop(T.sc); blooms.forEach(G.drop); }
    T = { w: x, h: y }; T.sc = G.target(x, y, lite);
    const f = !G.hdr ? gl.RGBA8 : lite ? gl.R11F_G11F_B10F : gl.RGBA16F, ok = gl.getInternalformatParameter(gl.RENDERBUFFER, f, gl.SAMPLES) || [0]; samples = Math.min(lite ? 2 : 4, ok[0] || 0);
    const b = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, f, x, y); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, x, y); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    T.ms = { b, r: [c, d] }; blooms = []; let bw = x >> 1, bh = y >> 1; for (let i = 0; i < 6 && bw > 6 && bh > 6; i++) { blooms.push(G.target(bw, bh, true)); bw >>= 1; bh >>= 1; }
  };
  // If frames run long, draw fewer pixels rather than drop the beat. If a third of the pixels brings no more frames, drawing was
  // never what held them up (a phone saving battery, a window in the background): give the pixels back. Once it runs well, try more again.
  const PACE = { sum: 0, n: 0, base: 0, from: 1, cuts: 0, rest: 0, good: 0, wait: 10, vain: 15000 };
  V.pace = function (ms) {
    const P = PACE; if (ms > 400) return; if (P.rest > 0) { P.rest -= ms; return; }
    P.sum += Math.min(ms, 120); if (++P.n < 36 && (P.sum < 900 || P.n < 8)) return; const av = P.sum / P.n, set = (k, rest) => { V.scale = k; P.rest = rest; V.resize(); }; P.sum = P.n = 0;
    if (av > 20.5) {
      P.good = 0;
      if (P.cuts >= 3) { P.cuts = 0; if (av > P.base * 0.88) { P.vain *= 4; return set(P.from, P.vain / 4); } }
      if (!P.cuts) { P.base = av; P.from = V.scale; }
      if (V.scale > 0.42) { P.cuts++; P.wait = Math.min(160, P.wait * 1.5); set(V.scale * 0.84, 200); }
    } else { P.cuts = 0; if (V.scale < 1 && av < 17.6 && ++P.good > P.wait) { P.good = 0; set(Math.min(1, V.scale / 0.84), 200); } }
  };

  /* ------------------------------ particles ------------------------- */
  const PMAX = 3400;
  /* x y z size | vx vy vz rot | r g b age | type seed extra slot | life spin gravity drag */
  function puff(x, y, z, s, vx, vy, vz, ty, col, life, o) {
    if (part.n >= PMAX) return; const d = part.data, i = part.n++ * 20; o = o || 0;
    d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = s; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = o.rot === undefined ? R() * TAU : o.rot; d[i + 8] = col[0] * (o.k || 1); d[i + 9] = col[1] * (o.k || 1); d[i + 10] = col[2] * (o.k || 1); d[i + 11] = 0; d[i + 12] = ty; d[i + 13] = R(); d[i + 14] = o.a === undefined ? 1 : o.a; d[i + 15] = o.grow || 0; d[i + 16] = life; d[i + 17] = o.spin || 0; d[i + 18] = o.g || 0; d[i + 19] = o.drag || 0;
  }
  V.puff = puff;
  function moveParts(dt, S) {
    const d = part.data, p = S.p;
    for (let k = 0; k < part.n; k++) {
      const i = k * 20, ty = d[i + 12]; d[i + 11] += dt / d[i + 16];
      if (ty === 4) { // years fly home: out first, then in, faster and faster
        const a = d[i + 11] * d[i + 16], dx = p.x - d[i], dy = 1.6 - d[i + 1], dz = p.z - d[i + 2], L = Math.hypot(dx, dy, dz) || 1;
        if (a > d[i + 14]) { const q = damp(9, dt), v = 16 + (a - d[i + 14]) * 70; d[i + 4] += ((dx / L) * v - d[i + 4]) * q; d[i + 5] += ((dy / L) * v - d[i + 5]) * q; d[i + 6] += ((dz / L) * v - d[i + 6]) * q; if (L < 0.9) { d[i + 11] = 2; V.fx.year = 1; if (V.onYear) V.onYear(); } } else { const q = Math.exp(-3.4 * dt); d[i + 4] *= q; d[i + 5] *= q; d[i + 6] *= q; }
      }
      if (d[i + 11] >= 1 || (ty === 0 && d[i + 1] < -0.1)) {
        if (ty === 0) stamp(d[i], d[i + 2], d[i + 3] * 3.4, 0, 0.55, 0);
        const l = --part.n * 20; if (l !== i) d.copyWithin(i, l, l + 20); k--; continue;
      }
      d[i + 5] -= d[i + 18] * dt; if (d[i + 19]) { const q = Math.exp(-d[i + 19] * dt); d[i + 4] *= q; d[i + 5] *= q; d[i + 6] *= q; }
      d[i] += d[i + 4] * dt; d[i + 1] += d[i + 5] * dt; d[i + 2] += d[i + 6] * dt; d[i + 3] += d[i + 15] * dt; d[i + 7] += d[i + 17] * dt;
    }
  }
  const stamps = []; function stamp(x, z, r, a, b, c) { if (stamps.length < 420) stamps.push(x, z, r, a, b, c); else if (stamps.length < 420 * 6) stamps.push(x, z, r, a, b, c); }

  /* ------------------------------- ribbons -------------------------- */
  const cam = { eye: [0, 20, 20], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, -1], vp: null, tanx: 1, tany: 1 }; V.cam = cam;
  /** pts = flat xyz; w(i,k) half-width; c(i,k) writes colour into col; flat = lie on the ground plane instead of facing the camera. */
  const col = [1, 1, 1, 0], P = new Float32Array(3 * 1400);
  function ribbon(B, n, w, c, st, flat, len) {
    let ox = 0, oy = 0, oz = 0, on = false, v = 0;
    let lx, ly, lz, qx, qy, qz, lv, r0, g0, b0, a0;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, j = i * 3; const tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2]; let sx, sy, sz;
      if (flat) { sx = -tz; sy = 0; sz = tx; } else { const ex = cam.eye[0] - P[j], ey = cam.eye[1] - P[j + 1], ez = cam.eye[2] - P[j + 2]; sx = ty * ez - tz * ey; sy = tz * ex - tx * ez; sz = tx * ey - ty * ex; }
      const L = Math.hypot(sx, sy, sz); if (L < 1e-6) { sx = ox; sy = oy; sz = oz; } else { sx /= L; sy /= L; sz /= L; if (on && sx * ox + sy * oy + sz * oz < 0 && !flat) { sx = -sx; sy = -sy; sz = -sz; } } ox = sx; oy = sy; oz = sz;
      const k = n > 1 ? i / (n - 1) : 0, h = w(i, k); c(i, k); if (i) v += len ? len : Math.hypot(P[j] - P[j - 3], P[j + 1] - P[j - 2], P[j + 2] - P[j - 1]);
      const ax = P[j] + sx * h, ay = P[j + 1] + sy * h, az = P[j + 2] + sz * h, bx = P[j] - sx * h, by = P[j + 1] - sy * h, bz = P[j + 2] - sz * h;
      if (on && B.n < B.cap) { B.n++; B.v(lx, ly, lz, -1, lv, st, r0, g0, b0, a0); B.v(qx, qy, qz, 1, lv, st, r0, g0, b0, a0); B.v(ax, ay, az, -1, v, st, col[0], col[1], col[2], col[3]); B.v(bx, by, bz, 1, v, st, col[0], col[1], col[2], col[3]); }
      lx = ax; ly = ay; lz = az; qx = bx; qy = by; qz = bz; lv = v; r0 = col[0]; g0 = col[1]; b0 = col[2]; a0 = col[3]; on = true;
    }
  }
  const set = (r, g, b, a) => { col[0] = r; col[1] = g; col[2] = b; col[3] = a || 0; };
  let rs = 1; const sr = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  /** A crooked path from a to b into P. */
  function crooked(ax, ay, az, bx, by, bz, amp, n, seed) {
    rs = 1 + Math.floor(seed * 99991) % 2147483000; const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1, s = G.norm(Math.abs(dy) > L * 0.8 ? [1, 0, 0.2] : [-dz, 0, dx]), t = G.cross([dx / L, dy / L, dz / L], s); let lo = 0, lp = 0;
    for (let i = 0; i <= n; i++) { const k = i / n, w = Math.pow(Math.sin(Math.PI * k), 0.6) * amp; lo += (sr() - 0.5) * 0.9 - lo * 0.12; lp += (sr() - 0.5) * 0.9 - lp * 0.12; const a = (lo + (sr() - 0.5) * 0.8) * w, b = (lp + (sr() - 0.5) * 0.8) * w; P[i * 3] = ax + dx * k + s[0] * a + t[0] * b; P[i * 3 + 1] = ay + dy * k + s[1] * a + t[1] * b; P[i * 3 + 2] = az + dz * k + s[2] * a + t[2] * b; }
    return n + 1;
  }

  /* ------------------------------ lightning ------------------------- */
  let bolts = [], fuses = [], corpses = [], echoes = [], flats = [], beams = [], burns = [];
  function bolt(a, b, w, life, c, o) { o = o || {}; if (bolts.length > 170) return; bolts.push({ a, b, w, life, t: -(o.delay || 0), c, k: o.k || 3, amp: o.amp === undefined ? 1.6 : o.amp, n: o.n || 14, seed: R(), forks: o.forks || 0 }); }
  V.bolt = bolt;
  function drawBolts(dt) {
    bolts = bolts.filter((q) => (q.t += dt) < q.life);
    bolts.forEach((q) => {
      if (q.t < 0) return; const f = q.t / q.life, sd = q.seed + Math.floor(q.t * 26) * 0.137, k = Math.pow(1 - f, 1.4) * q.k * (0.7 + 0.5 * R()), n = crooked(q.a[0], q.a[1], q.a[2], q.b[0], q.b[1], q.b[2], q.amp, q.n, sd % 1);
      const w = q.w * (1 - f * 0.6); const keep = q.forks ? P.slice(0, n * 3) : null;
      ribbon(topS, n, () => w, () => set(q.c[0] * k, q.c[1] * k, q.c[2] * k, 0), 0);
      for (let j = 0; j < q.forks; j++) { rs = 1 + Math.floor((((sd + j * 0.31) % 1) + 0.01) * 88883); const i = Math.floor((0.12 + sr() * 0.7) * (n - 1)) * 3, L = 2.5 + sr() * 6, an = sr() * TAU, x = keep[i], y = keep[i + 1], z = keep[i + 2], m = crooked(x, y, z, x + Math.cos(an) * L, y - L * (0.5 + sr()), z + Math.sin(an) * L, 1, 6, sr()); ribbon(topS, m, (a, u) => w * 0.45 * (1 - u), () => set(q.c[0] * k * 0.6, q.c[1] * k * 0.6, q.c[2] * k * 0.6, 0), 0); }
    });
  }
  /** The bolt running down the line you drew. */
  function fuse(T0, s0, dur, c, delay) { if (T0.length < 2) return; let far = 1; T0.forEach((q) => { far = Math.max(far, Math.abs(q.s - s0)); }); fuses.push({ T: T0.map((q) => ({ x: q.x, z: q.z, d: Math.abs(q.s - s0), on: 0 })), far, dur, t: -(delay || 0), c, seed: R() }); }
  function drawFuses(dt) {
    fuses = fuses.filter((f) => (f.t += dt) < f.dur + 0.42);
    fuses.forEach((f) => {
      if (f.t < 0) return; const front = (f.far * f.t) / f.dur, late = Math.max(0, f.t - f.dur) / 0.42, fade = Math.pow(1 - late, 1.6), sd = Math.floor(f.t * 30); let hx = 0, hz = 0, hn = 0;
      f.T.forEach((q) => { if (!q.on && q.d <= front) { q.on = 1; stamp(q.x, q.z, 2.4, 0.8, 0, 0.8); if (R() < 0.5) spark(q.x, 1, q.z, 1, 9, f.c); if (R() < 0.13) bolt([q.x + rr(-3, 3), 15, q.z - 5], [q.x, 0.6, q.z], 0.16, 0.16, f.c, { k: 2.4, amp: 1.1, n: 9 }); } if (Math.abs(q.d - front) < 1.6) { hx += q.x; hz += q.z; hn++; } });
      if (hn && f.t < f.dur) light(1, hx / hn, 1.6, hz / hn, 2.6, [0.62, 0.80, 1.0]);
      for (let pass = 0; pass < 3; pass++) {
        let n = 0; rs = 1 + ((sd * 7919 + pass * 104729 + Math.floor(f.seed * 9999)) % 2147483000); const am = pass ? 0.55 + pass * 0.4 : 0.16; let run = [];
        const flush = () => { if (n > 1) { const ks = run; ribbon(topS, n, (i, k) => (pass ? 0.13 : 0.62) * Math.min(1, k * 8, (1 - k) * 8 + 0.3), (i) => { const k = ks[i] * fade * (pass ? 1.9 : 2.5); set(f.c[0] * k, f.c[1] * k, f.c[2] * k, 0); }, 0); } n = 0; run = []; };
        f.T.forEach((q) => { if (q.d > front || n > 390) { flush(); return; } P[n * 3] = q.x + (sr() - 0.5) * am; P[n * 3 + 1] = 0.95 + (sr() - 0.5) * am * 0.9; P[n * 3 + 2] = q.z + (sr() - 0.5) * am; run.push(0.32 + 1.5 * Math.exp((-3.2 * (front - q.d)) / f.far)); n++; }); flush();
      }
    });
  }
  /** The lance: everything between here and there, all at once. */
  function drawBeams(dt) {
    beams = beams.filter((b) => (b.t += dt) < 0.5);
    beams.forEach((b) => {
      if (b.t < 0) return; const go = clamp(b.t / 0.07, 0, 1), k = Math.pow(1 - b.t / 0.5, 1.6), L = b.len * go, c = KC.lance, sd = Math.floor(b.t * 40);
      if (!b.on) { b.on = 1; for (let d = 0; d < b.len; d += 1.5) { stamp(b.x + b.dx * d, b.z + b.dz * d, b.w * 1.9, 1.3, 0, 1.3); if (R() < 0.7) spark(b.x + b.dx * d, 0.9, b.z + b.dz * d, 2, 13, c, 5); if (R() < 0.5) puff(b.x + b.dx * d, 0.4, b.z + b.dz * d, rr(0.5, 1), -b.dz * rr(-8, 8), rr(1, 5), b.dx * rr(-8, 8), 2, [0.65, 0.72, 0.85], rr(0.35, 0.7), { grow: 2.6, a: 0.5, drag: 4 }); } }
      const line = (off, am, w, q) => { const n = 26; rs = 1 + ((sd * 7919 + Math.floor(off * 977) + 5000) % 2147483000); for (let i = 0; i <= n; i++) { const u = (i / n) * L, j = (sr() - 0.5) * am + off; P[i * 3] = b.x + b.dx * u - b.dz * j; P[i * 3 + 1] = 1.0 + (sr() - 0.5) * am * 0.6; P[i * 3 + 2] = b.z + b.dz * u + b.dx * j; } ribbon(topS, n + 1, (i, u) => w * Math.min(1, u * 14 + 0.25) * (u > 0.86 ? (1 - u) / 0.14 + 0.02 : 1), () => set(q[0], q[1], q[2], 0), 0); };
      line(0, 0.05, b.w * (0.75 + k * 0.5), [c[0] * 2.6 * k, c[1] * 2.6 * k, c[2] * 2.6 * k]); line(0, 0.1, b.w * 0.34 * (0.5 + k), [5 * k, 5.4 * k, 6 * k]); line(b.w * 0.5, 0.9, 0.13, [c[0] * 5 * k, c[1] * 5 * k, c[2] * 5 * k]); line(-b.w * 0.5, 0.9, 0.13, [c[0] * 5 * k, c[1] * 5 * k, c[2] * 5 * k]);
      light(1, b.x + b.dx * L * 0.6, 2, b.z + b.dz * L * 0.6, 4 * k, [0.62, 0.86, 1]);
    });
  }
  /** Turn the reading of your line into four different kinds of thunder. */
  function cast(e, S) {
    const r = e.R, wait = S.hold; if (!r) return;
    r.forks.forEach((c, i) => { if (!c.to.length) return; const d = wait + 0.02 * i, k = KC.fork; bolt([c.x + rr(-4, 4), 38, c.z - 9], [c.x, 0.4, c.z], 0.42, 0.3, k, { k: 4.5, amp: 2, n: 18, forks: 2, delay: d }); puff(c.x, 0.9, c.z, 1.2, 0, 0, 0, 7, k, 0.35, { k: 3 }); stamp(c.x, c.z, 2.8, 1.2, 0, 1.2); c.to.forEach((f, j) => { bolt([c.x, 1.1, c.z], [f.x, 1.2, f.z], 0.34, 0.34, k, { k: 5, amp: 1.5, n: 12, forks: 2, delay: d + 0.02 + j * 0.02 }); bolt([c.x, 1.1, c.z], [f.x, 1.2, f.z], 0.11, 0.3, WHITE, { k: 4, amp: 1.9, n: 12, delay: d + 0.03 + j * 0.02 }); }); });
    if (r.lance) { r.lance.B.forEach((b) => beams.push({ x: b.x, z: b.z, dx: b.dx, dz: b.dz, len: r.lance.len, w: r.lance.w, t: -wait })); fx.kick = 1; }
    if (r.eight) { const E = r.eight, k = KC.eight; burns.push({ x: E.x, z: E.z, r: E.r, t: -wait }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + R(), q = i ? E.r * rr(0.35, 0.8) : 0; bolt([E.x + rr(-8, 8), 44, E.z - 12], [E.x + Math.cos(a) * q, 0.3, E.z + Math.sin(a) * q], i ? 0.45 : 1.2, 0.42, i % 2 ? WHITE : k, { k: 5, amp: 2.6, n: 22, forks: 3, delay: wait + i * 0.022 }); } }
  }
  /** Where an eight crossed itself. */
  function drawBurns(dt) {
    burns = burns.filter((b) => (b.t += dt) < 0.7);
    burns.forEach((b) => {
      if (b.t < 0) return; const u = b.t / 0.7, c = KC.eight, k = Math.pow(1 - u, 1.8);
      if (!b.on) { b.on = 1; shake(1); fx.flash = Math.max(fx.flash, fx.calm ? 0.05 : 0.16); fx.chroma = 0.03; light(1, b.x, 4, b.z, 9, [1, 0.55, 0.3]); stamp(b.x, b.z, b.r * 1.5, 2, 0, 2); puff(b.x, 0.6, b.z, 1.5, 0, 0, 0, 11, c, 0.6, { grow: b.r * 2.6, a: 0.3, k: 3.4 }); puff(b.x, 0.6, b.z, 0.5, 0, 0, 0, 11, WHITE, 0.34, { grow: b.r * 3.6, a: 0.2, k: 2.4 }); puff(b.x, 2, b.z, 7, 0, 0, 0, 7, c, 0.3, { k: 2.6 }); spark(b.x, 1, b.z, 46, 30, c, 6); for (let i = 0; i < 26; i++) { const a = R() * TAU, s = rr(5, 22); puff(b.x + Math.cos(a), 0.5, b.z + Math.sin(a), rr(0.7, 1.7), Math.cos(a) * s, rr(1, 9), Math.sin(a) * s, 2, [0.62, 0.46, 0.44], rr(0.5, 1.1), { grow: 3.4, a: 0.6, drag: 3.4 }); } }
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + b.r + u * 0.5, L = b.r * (0.3 + ease(u * 2.2) * 0.8), n = crooked(b.x + Math.cos(a) * L * 0.25, 0.9, b.z + Math.sin(a) * L * 0.25, b.x + Math.cos(a) * L, 0.9, b.z + Math.sin(a) * L, 1.0, 9, (i * 0.137 + Math.floor(b.t * 30) * 0.071) % 1); ribbon(topS, n, (j, v) => 0.26 * (1 - v * 0.8), () => set(c[0] * 6 * k, c[1] * 6 * k, c[2] * 6 * k, 0), 0); }
    });
  }
  const spark = (V.spark = function (x, y, z, n, v, c, k) { for (let i = 0; i < n; i++) { const a = R() * TAU, b = rr(-0.1, 1), s = v * rr(0.35, 1); puff(x, y, z, rr(0.035, 0.075), Math.cos(a) * s, b * s, Math.sin(a) * s, 1, c, rr(0.18, 0.5), { k: k || 4, g: 16, drag: 2 }); } });

  /* ------------------------------ punctuation ----------------------- */
  const fx = (V.fx = { inv: 0, invT: 0, flash: 0, shake: 0, kx: 0, kz: 0, chroma: 0, radial: 0, hurt: 0, dim: 1, vign: 0.42, fov: 0, year: 0, fade: 0, fadeC: [0, 0, 0], desat: 0, L: [{ x: 0, y: 5, z: 0, i: 0, c: WHITE }, { x: 0, y: 1, z: 0, i: 0, c: WHITE }], calm: false, charge: 0, storm: 0, live: 0 });
  function light(i, x, y, z, k, c) { const l = fx.L[i]; if (k >= l.i * 0.7) { l.x = x; l.y = y; l.z = z; l.i = k; l.c = c; } }
  function shake(k) { fx.shake = Math.min(1, Math.max(fx.shake, k)); }
  V.shake = shake;

  /** A ghost comes apart: ink, splinters of mask, and the years it was keeping. */
  /** What they're made of, and how much of it stays on the clouds. */
  const STUFF = [[INK, 1], [[0.01, 0.10, 0.08], 0.7], [[0.62, 0.42, 0.13], 0.16], [[0.55, 0.26, 0.05], 0.45], [[0.34, 0.012, 0.02], 0.7]];
  function burst(x, z, k, how, crowd, dx, dz) {
    const [INK, wet] = STUFF[V.folk || 0], big = k === 2 || k > 3, q = clamp(1.25 - crowd * 0.018, 0.35, 1), n = Math.round((big ? 26 : 8) * q), y = big ? 1.4 : 0.9;
    for (let i = 0; i < n; i++) { const a = R() * TAU, s = rr(2, big ? 13 : 9); puff(x, y, z, rr(0.07, big ? 0.26 : 0.17), Math.cos(a) * s + dx * 4, rr(2, big ? 13 : 9), Math.sin(a) * s + dz * 4, 0, INK, 1.4, { g: 27 }); }
    puff(x, y + 0.2, z, big ? 2.6 : 1.25, 0, 0.6, 0, 6, INK, big ? 0.55 : 0.38, { grow: big ? 5 : 3.4 }); if (big) puff(x, y, z, 1.6, 0, 1, 0, 6, INK, 0.7, { grow: 7 });
    for (let i = 0; i < (big ? 7 : 2); i++) puff(x, y + 0.5, z, rr(0.13, big ? 0.34 : 0.22), rr(-5, 5), rr(4, 10), rr(-5, 5), 5, k === 4 ? [0.4, 0.12, 0.05] : [0.86, 0.82, 0.72], rr(0.5, 0.95), { g: 22, spin: rr(-14, 14) });
    puff(x, y, z, big ? 3.4 : 1.7, 0, 0, 0, 7, pal.glow, 0.16, { k: how === 'sweep' ? 0.5 : 1.8 }); spark(x, y, z, big ? 12 : Math.round(4 * q), 11, pal.glow);
    stamp(x, z, big ? 3.6 : 1.7, 0.5, (big ? 1.5 : 1.05) * wet, 0.5);
    if (how !== 'sweep') { const m = big ? 9 : 1 + (R() < 0.4 * q ? 1 : 0); for (let i = 0; i < m; i++) { const a = R() * TAU, s = rr(3, 8); puff(x, y + 0.3, z, rr(0.20, 0.30), Math.cos(a) * s, rr(2, 6), Math.sin(a) * s, 4, GOLD, 4, { a: rr(0.16, 0.42), k: 1 }); } }
  }

  /** Everything the simulation shouts about, turned into something to see. */
  V.event = function (e, S) {
    const p = S.p, g = pal.glow;
    switch (e.t) {
      case 'dash': jay(e, S); V.dashT = 0; break;
      case 'ready': if (S.stat.dashes < 3) puff(p.x, 1.2, p.z, 1.3, 0, 0, 0, 8, g, 0.22, { grow: 2, k: 1.5 }); break;
      case 'mark': { const f = e.f; spark(f.x, 1.3, f.z, 3, 5, g, 3); puff(f.x, 1.4, f.z, 0.8, 0, 0, 0, 7, g, 0.12, { k: 1.6 }); break; }
      case 'corner': { const k = KC.fork; puff(e.x, 0.9, e.z, 0.5, 0, 0, 0, 8, k, 0.3, { grow: 5, k: 3 }); puff(e.x, 0.9, e.z, 0.9, 0, 0, 0, 7, k, 0.22, { k: 2.4 }); spark(e.x, 0.9, e.z, 7, 9, k, 5); break; }
      case 'met': { const f = e.f, k = KC[e.k], y = f.k === 4 ? 5 : 4.2; puff(f.x, y, f.z, 1.5, 0, 0, 0, 8, k, 0.34, { grow: 7, k: 3.2 }); puff(f.x, y, f.z, 2, 0, 0, 0, 7, k, 0.2, { k: 2 }); break; }
      case 'chief': { const f = e.f, k = KC[e.k]; puff(f.x, 1, f.z, 1, 0, 0, 0, 11, k, 0.9, { grow: 14, a: 0.3, k: 2 }); V.glyph(f.x, f.z, e.k, 2, 9, 1.1, 1.6); break; }
      case 'call': puff(e.f.x, 1.2, e.f.z, 1, 0, 0, 0, 11, RED, 0.45, { grow: 9, a: 0.2, k: 1.1 }); break;
      case 'block': { const f = e.f; f.nope = 1; spark(f.x, 2.2, f.z, 12, 10, [1, 0.8, 0.45], 5); puff(f.x, 1.8, f.z, 1.4, 0, 0, 0, 8, [1, 0.75, 0.35], 0.26, { grow: 5, k: 2.4 }); break; }
      case 'burn': { const f = e.f, k = KC[e.k], y = f.k === 4 ? 5 : 4.2; V.glyph(f.x, f.z, e.k, 2.4, 15, 0.8, 4.2); puff(f.x, y, f.z, 3.4, 0, 0, 0, 7, k, 0.3, { k: 3 }); puff(f.x, 1, f.z, 1, 0, 0, 0, 11, k, 0.55, { grow: 24, a: 0.3, k: 3 }); spark(f.x, y, f.z, 24, 16, k, 6); for (let i = 0; i < 12; i++) puff(f.x + rr(-0.5, 0.5), y + rr(-0.8, 0.8), f.z, rr(0.12, 0.30), rr(-7, 7), rr(3, 11), rr(-6, 6), 5, [0.93, 0.66, 0.2], rr(0.6, 1.2), { g: 13, spin: rr(-14, 14), drag: 1.2 }); shake(0.7); light(0, f.x, 4, f.z, 5, k); break; }
      case 'ring': { const L = e.L; if (e.snap) { const a = L.P[L.P.length - 1], b = L.P[0]; bolt([a[0], 1, a[1]], [b[0], 1, b[1]], 0.30, 0.34, GOLD, { k: 3.4, amp: 0.9, n: 12 }); } L.v = { t: 0, tri: tris(L.P) }; const step = Math.max(1, Math.floor(L.P.length / Math.min(18, L.P.length * 0.42 / 1.5 + 4))); L.v.sw = []; for (let i = 0, j = 0; i < L.P.length; i += step, j++) L.v.sw.push({ x: L.P[i][0], z: L.P[i][1], d: j * 0.022, hit: 0 }); fx.flash = Math.max(fx.flash, 0.05); shake(0.25); light(1, L.x, 3, L.z, 2.4, GOLD); break; }
      case 'miss': { // title only: always where you were a moment ago
        bolt([e.x + rr(-5, 5), 46, e.z + rr(-5, 5)], [e.x, 0, e.z], 0.55, 0.42, g, { k: 4.5, amp: 2.6, n: 28, forks: 5 }); bolt([e.x + rr(-6, 6), 44, e.z + rr(-6, 6)], [e.x, 0, e.z], 0.2, 0.3, WHITE, { k: 4, amp: 3.2, n: 24, forks: 2, delay: 0.03 });
        light(0, e.x, 6, e.z, fx.calm ? 1.6 : 4.2, [0.62, 0.80, 1.0]); shake(0.16); stamp(e.x, e.z, 3.4, 1.4, 0, 1.4); fuse(S.trail, e.s, 0.55, g, 0.04); spark(e.x, 0.6, e.z, 22, 15, g, 5); puff(e.x, 0.5, e.z, 1, 0, 0, 0, 11, g, 0.6, { grow: 15, a: 0.15, k: 1.8 });
        for (let i = 0; i < 16; i++) { const a = R() * TAU, s = rr(3, 11); puff(e.x, 0.4, e.z, rr(0.5, 1.1), Math.cos(a) * s, rr(0, 5), Math.sin(a) * s, 2, [0.55, 0.62, 0.78], rr(0.5, 1), { grow: 2.4, a: 0.5, drag: 3.6 }); } break;
      }
      case 'lock': if (e.show) { spark(e.x, 0.6, e.z, 8, 7, GOLD, 3); puff(e.x, 0.6, e.z, C.spot * 0.8, 0, 0, 0, 11, GOLD, 0.25, { grow: 3, a: 0.25, k: 1.6 }); } break;
      case 'warn': light(0, e.x, 3, e.z, e.safe ? 1 : 2, [1, 0.1, 0.05]); if (!e.safe) shake(0.12); break;
      case 'lead': bolt([e.x + rr(-5, 5), 44, e.z - 12], [e.x, 1.2, e.z], 0.2, 0.2, GOLD, { k: 5, amp: 2.2, n: 24, forks: 2 }); puff(e.x, 1.4, e.z, 2.6, 0, 0, 0, 7, GOLD, 0.16, { k: 2 }); fx.radial = 0.09; fx.dim = 0.35; break; // it has you; there's a blink left
      case 'strike': {
        const n = e.n, c = e.perfect ? [1.0, 0.86, 0.55] : g, big = Math.min(1, n / 16), cool = [0.62, 0.80, 1.0];
        bolt([e.x + rr(-7, 7), 46, e.z - 14], [e.x, 0, e.z], 1.15 + big * 0.7, 0.36, c, { k: 5, amp: 2.4, n: 26, forks: 6 }); bolt([e.x + rr(-9, 9), 44, e.z - 12], [e.x, 0, e.z], 0.42, 0.26, WHITE, { k: 5, amp: 3.2, n: 24, forks: 3, delay: 0.02 }); bolt([e.x + rr(-9, 9), 44, e.z - 12], [e.x, 0, e.z], 0.36, 0.3, c, { k: 4, amp: 4, n: 22, delay: 0.06 });
        light(0, e.x, 5, e.z, 2.4 + big * 1.6, cool); stamp(e.x, e.z, 4.6, 2, 0, 1.6); shake(e.dodged ? 0.42 + big * 0.4 : 0.85); fx.kz = 1; fx.dim = n || !e.dodged ? 0.20 : 0.45; fx.inv = fx.calm ? 0 : 1; fx.invT = 0; fx.invK = e.perfect || n >= 8 ? 2 : n ? 1 : 0; if (fx.calm) fx.flash = 0.12; fx.chroma = 0.012 + big * 0.012;
        for (let i = 0; i < 26; i++) { const a = R() * TAU, s = rr(4, 17); puff(e.x, 0.4, e.z, rr(0.5, 1.2), Math.cos(a) * s, rr(0, 5), Math.sin(a) * s, 2, [0.7, 0.75, 0.8], rr(0.4, 0.9), { grow: 2.6, a: 0.55, drag: 4 }); } spark(e.x, 0.6, e.z, 34, 21, c, 5); puff(e.x, 0.5, e.z, 1, 0, 0, 0, 11, c, 0.45, { grow: 21, a: 0.15, k: 2.4 }); puff(e.x, 1.5, e.z, 5, 0, 0, 0, 7, c, 0.2, { k: 0.8 });
        { const T = e.trail; let j = T.length - 1; while (j > 0 && T[j].s > e.s) j--; const q = T[j]; if (q && e.dodged && Math.hypot(q.x - e.x, q.z - e.z) > 1.5) bolt([e.x, 0.8, e.z], [q.x, 0.9, q.z], 0.34, 0.3, c, { k: 4.4, amp: 0.9, n: 12, forks: 1 }); } // from where it landed, into your line
        cast(e, S); if (e.sprout) e.sprout.forEach(([a, b], i) => bolt([a.x, 1.2, a.z], [b.x, 1.2, b.z], 0.22, 0.32, KC.fork, { k: 4.6, amp: 1.2, n: 10, forks: 1, delay: S.hold + 0.06 + i * 0.012 })); fuse(e.trail, e.s, e.dur, g, S.hold); if (e.ghost) fuse(e.ghost, 0, e.dur, GOLD, S.hold); if (e.soul) fuse(e.soul, 0, e.dur, SOUL, S.hold); e.loops.forEach((L) => { if (L.v) { flats.push({ v: L.v, t: 0, L }); bolt([L.x + rr(-4, 4), 40, L.z - 10], [L.x, 0, L.z], 0.6, 0.3, GOLD, { k: 4, amp: 2.4, n: 20, forks: 3, delay: S.hold }); } }); break;
      }
      case 'kill': case 'hit': {
        const f = e.f, h = e.how; if (h === 'ring') bolt([f.x + rr(-2.5, 2.5), 17, f.z - 6], [f.x, 0.8, f.z], 0.24, 0.2, GOLD, { k: 3, amp: 1.4, n: 9 }); else if (h === 'band') { const c = f.chief; bolt([c.x, 1.6, c.z], [f.x, 1.1, f.z], 0.17, 0.2, V.sealC || GOLD, { k: 3.4, amp: 0.9, n: 8 }); } else if (h === 'line' && R() < 0.5) bolt([f.x + rr(-1.5, 1.5), 9, f.z - 3], [f.x, 0.8, f.z], 0.15, 0.14, g, { k: 2.4, amp: 0.8, n: 7 });
        V.lastHit = { x: f.x, z: f.z }; shake(f.k === 2 || f.k > 3 ? 0.6 : 0.2 + Math.min(0.25, V.chain * 0.012)); V.chain++;
        if (e.t === 'kill') { corpses.push({ x: f.x, z: f.z, yaw: f.yaw, k: f.k, m: f.m, ph: f.ph, t: 0 }); const dx = f.x - p.x, dz = f.z - p.z, l = Math.hypot(dx, dz) || 1; burst(f.x, f.z, f.k, h, V.chain, dx / l, dz / l); if (f.k > 3) { V.sealC = KC[(e.f.walk || 'ring')]; light(0, f.x, 4, f.z, 6, g); fx.dim = 0.2; fx.flash = 0.10; fx.chroma = 0.02; puff(f.x, 1, f.z, 1, 0, 0, 0, 11, g, 0.7, { grow: 24, a: 0.3, k: 2.4 }); } } else spark(f.x, 1.6, f.z, 9, 11, WHITE, 4);
        break;
      }
      case 'sweep': corpses.push({ x: e.f.x, z: e.f.z, yaw: e.f.yaw, k: e.f.k, m: e.f.m, ph: e.f.ph, t: 0 }); burst(e.f.x, e.f.z, e.f.k, 'sweep', S.foes.length, 0, 0); break;
      case 'tally': V.chain = 0; break;
      case 'live': fx.live = 1; puff(p.x, 1.2, p.z, 0.8, 0, 0, 0, 8, GOLD, 0.4, { grow: 9, k: 2.4 }); spark(p.x, 1.2, p.z, 18, 13, GOLD, 5); break;
      case 'hurt': fx.hurt = 1; shake(0.75); fx.chroma = 0.03; for (let i = 0; i < 16; i++) { const a = R() * TAU; puff(p.x, 1.2, p.z, rr(0.08, 0.18), Math.cos(a) * rr(3, 9), rr(3, 9), Math.sin(a) * rr(3, 9), 0, [0.55, 0.02, 0.015], 1.2, { g: 24 }); } puff(p.x, 1.2, p.z, 1, 0, 0, 0, 11, RED, 0.35, { grow: 12, a: 0.3, k: 1.6 }); break;
      case 'ward': puff(p.x, 1, p.z, 1, 0, 0, 0, 11, GOLD, 0.55, { grow: 15, a: 0.3, k: 2.4 }); puff(p.x, 1.4, p.z, 1.5, 0, 0, 0, 8, GOLD, 0.4, { grow: 4, k: 2.4 }); shake(0.4); break;
      case 'scrape': spark(e.x, 1, e.z, 6, 8, [1, 0.8, 0.5]); shake(0.18); break;
      case 'aim': puff(e.f.x, 2.4, e.f.z, 0.9, 0, 0, 0, 8, RED, 0.35, { k: 2, grow: -1 }); break;
      case 'lunge': for (let i = 0; i < 6; i++) puff(e.f.x, 0.6, e.f.z, 0.7, -e.f.lx * rr(2, 7), 1, -e.f.lz * rr(2, 7), 2, [0.7, 0.7, 0.72], 0.45, { grow: 2, a: 0.45, drag: 3 }); break;
      case 'spit': spark(e.f.x, 1.7, e.f.z, 7, 6, [1, 0.12, 0.26]); break;
      case 'fizzle': spark(e.x, 1, e.z, 10, 8, [1, 0.3, 0.4]); break;
      case 'col': { const c = e.mine ? GOLD : [0.72, 0.42, 1]; bolt([e.x + rr(-3, 3), 40, e.z - 10], [e.x, 0, e.z], 0.5 + e.r * 0.12, 0.28, c, { k: 4, amp: 1.8, n: 20, forks: 2 }); light(1, e.x, 3, e.z, 3, c); stamp(e.x, e.z, e.r * 1.25, 1.5, 0, 1.1); shake(0.32); puff(e.x, 0.5, e.z, e.r * 0.4, 0, 0, 0, 11, c, 0.35, { grow: e.r * 3, a: 0.2, k: 2 }); spark(e.x, 0.6, e.z, 14, 13, c); for (let i = 0; i < 8; i++) { const a = R() * TAU; puff(e.x, 0.3, e.z, 0.8, Math.cos(a) * 8, rr(1, 5), Math.sin(a) * 8, 2, [0.6, 0.62, 0.7], 0.6, { grow: 2.4, a: 0.5, drag: 3 }); } break; }
      case 'cast': spark(e.f.x, 2.4, e.f.z, 10, 9, g); puff(e.f.x, 2.4, e.f.z, 1.6, 0, 0, 0, 8, g, 0.4, { grow: 5, k: 2 }); break;
      case 'borrow': fx.inv = 1; fx.invT = 0; fx.invK = 3; shake(0.8); puff(p.x, 1, p.z, 1, 0, 0, 0, 11, RED, 1, { grow: 30, a: 0.5, k: 2.6 }); puff(p.x, 1.4, p.z, 6, 0, 0, 0, 7, RED, 0.6, { k: 2 }); break;
      case 'trib': V.cut('omen', 2.1); shake(0.7); V.gone = []; break;
      case 'verse': V.vt = 0; V.glyph(e.x, e.z, e.k, 3, 13, 1.5, 1.7); if (e.first) { shake(0.25); bolt([e.x + rr(-6, 6), 46, e.z - 14], [e.x, 9, e.z], 0.4, 0.4, KC[e.k], { k: 4, amp: 2.4, n: 20, forks: 4 }); } break;
      case 'fold': { const F = S.folds; for (let i = 0; i < e.n; i++) { const d = drumAt(S, F.n - F.left - e.n + i), c = e.k ? KC[e.k] : GOLD; bolt([p.x, 1.4, p.z], [d[0], d[1], d[2]], e.k ? 0.5 : 0.3, 0.4, c, { k: 5, amp: 1.2, n: 16, forks: 2, delay: S.hold + i * 0.06 }); V.gone.push({ x: d[0], y: d[1], z: d[2], yaw: d[3], t: -(S.hold + 0.05 + i * 0.06), c }); } if (e.k) { shake(0.8); V.glyph(p.x, p.z, e.k, 2.4, 20, 0.9, 4); pillar(p.x, p.z, KC[e.k], 0.9, 1.1); } break; }
      case 'rift': case 'crush': case 'titan': case 'slam': case 'awe': case 'seal': case 'dragon': case 'claw': case 'taiji': case 'echo': case 'zap': case 'volley': case 'quake': case 'bite': case 'pyre': case 'phoenix': case 'river': case 'kin': case 'martyr': case 'grown': case 'gem': case 'full': case 'book': case 'bookGone': case 'learnt': wonder(e, S); break;
      case 'blade': case 'swap': case 'gone': case 'dome': case 'domeEnd': case 'shock': case 'clang': case 'sip': case 'drink': case 'beckon': case 'catch': case 'fumble': case 'home': case 'flourish': case 'kready': kay(e, S); break;
      case 'rise': if (e.last || e.world) { const c = V.fall ? GORE : GOLD; V.up = 0.001; V.cut('ascend', e.last ? 9 : 4.6); fx.flash = 0.2; shake(0.9); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; bolt([p.x + Math.cos(a) * 16, 40, p.z + Math.sin(a) * 16 - 6], [p.x + Math.cos(a) * 7, 0, p.z + Math.sin(a) * 7], 0.5, 0.5, i % 2 ? WHITE : c, { k: 5, amp: 2.2, n: 20, forks: 3, delay: i * 0.05 }); } puff(p.x, 1, p.z, 1, 0, 0, 0, 11, c, 1.8, { grow: 40, a: 0.4, k: 3 }); light(0, p.x, 5, p.z, 5, c); break; }
        V.cut('rise', 2.6); pillar(p.x, p.z, GOLD, 2.6, 1.5, true); puff(p.x, 1, p.z, 1, 0, 0, 0, 11, GOLD, 1.4, { grow: 34, a: 0.4, k: 2.6 }); light(0, p.x, 5, p.z, 5, GOLD); break;
      case 'realm': if (e.world) { V.setPeaks(S.peaks, N.world(e.realm) + 1); fx.fade = 1; fx.fadeC = V.fall ? [0.10, 0, 0.01] : [1, 0.97, 0.9]; S.foes.forEach((f) => { f.m = null; }); look.mode = 'play'; look.dur = 0; look.from = { e: [p.x, 52, p.z + 30], t: [p.x, 1, p.z], fov: 54, roll: 0 }; look.t = 0; look.blend = 1.9; look.x = p.x; look.z = p.z; } breakout(S, e); break;
      case 'pearlOn': puff(p.x, 1.4, p.z, 2.2, 0, 0, 0, 8, GOLD, 0.35, { grow: -4, k: 2.2 }); spark(p.x, 1.4, p.z, 8, 7, GOLD, 4); break;
      case 'pearl': light(1, e.x, 4, e.z, 5, GOLD); shake(0.6); fx.flash = Math.max(fx.flash, 0.08); stamp(e.x, e.z, e.r, 1.8, 0, 2); [[1, 3.4], [0.72, 2.2], [0.4, 3]].forEach(([k, b], i) => puff(e.x, 0.6 + i * 0.3, e.z, 0.8, 0, 0, 0, 11, i === 1 ? WHITE : GOLD, 0.38 + i * 0.06, { grow: e.r * k / 0.38, a: 0.26, k: b })); puff(e.x, 1.4, e.z, 5, 0, 0, 0, 7, GOLD, 0.24, { k: 2.6 }); spark(e.x, 1, e.z, 40, 24, GOLD, 6); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; puff(e.x + Math.cos(a), 0.5, e.z + Math.sin(a), rr(0.12, 0.2), Math.cos(a) * 20, rr(1, 4), Math.sin(a) * 20, 1, GOLD, 0.45, { k: 6, drag: 2 }); } break;
      case 'lungeSoul': [[0.55, SOUL], [0.18, WHITE]].forEach(([w, c]) => bolt([e.x, 1.3, e.z], [e.x1, 1.1, e.z1], w, 0.3, c, { k: 4.6, amp: 0.35, n: 16 })); puff(e.x1, 1.2, e.z1, 0.8, 0, 0, 0, 11, SOUL, 0.3, { grow: 11, a: 0.25, k: 2.6 }); spark(e.x1, 1.2, e.z1, 14, 14, SOUL, 5); stamp(e.x1, e.z1, 2.6, 1, 0, 1); break;
      case 'field': puff(e.x, 0.5, e.z, 0.8, 0, 0, 0, 11, GOLD, 0.5, { grow: e.r * 2, a: 0.22, k: 2.2 }); light(1, e.x, 4, e.z, 2.4, GOLD); break;
      case 'sear': bolt([e.x + rr(-1, 1), 0.5, e.z + rr(-1, 1)], [e.f.x, 1, e.f.z], 0.07, 0.16, GOLD, { k: 3, amp: 0.8, n: 9 }); break;
      case 'answer': [[1.3, GOLD, 0], [0.45, WHITE, 0.03]].forEach(([w, c, d]) => bolt([e.x + rr(-5, 5), 46, e.z - 14], [e.x, 0.6, e.z], w, 0.42, c, { k: 5.5, amp: 2.2, n: 24, forks: 5, delay: d })); light(1, e.x, 5, e.z, 6, GOLD); shake(0.7); puff(e.x, 1, e.z, 1, 0, 0, 0, 11, GOLD, 0.5, { grow: 18, a: 0.3, k: 3 }); spark(e.x, 2, e.z, 26, 18, GOLD, 6); break;
      case 'eye': puff(e.x, 1, e.z, 1, 0, 0, 0, 11, e.w % 2 ? RED : GOLD, 0.7, { grow: 22, a: 0.3, k: 2 }); shake(0.35); break;
      case 'snip': { const T = e.trail; spark(e.x, 1, e.z, 18, 12, RED, 5); [-1, 1].forEach((s) => bolt([e.x - 1.1, 1, e.z + s * 1.1], [e.x + 1.1, 1, e.z - s * 1.1], 0.22, 0.24, RED, { k: 4, amp: 0.05, n: 3 })); for (let i = T.length - 1; i > 0; i -= 3) puff(T[i].x, 0.9, T[i].z, rr(0.06, 0.12), rr(-1, 1), rr(0.4, 2), rr(-1, 1), 1, pal.glow, rr(0.3, 0.8), { k: 1.6 }); shake(0.2); break; }
      case 'pastEnd': puff(e.x, 1, e.z, 1, 0, 0, 0, 11, GOLD, 0.9, { grow: 18, a: 0.3, k: 2.2 }); break;
      case 'level': puff(p.x, 0.6, p.z, 1, 0, 0, 0, 11, GOLD, 0.6, { grow: 12, a: 0.2, k: 2 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; puff(p.x + Math.cos(a) * 1.2, 0.4, p.z + Math.sin(a) * 1.2, 0.05, 0, rr(6, 14), 0, 1, GOLD, 0.6, { k: 4 }); } break;
      default:
    }
  };
  /** J, six ways. */
  function jay(e, S) {
    const p = S.p, g = pal.glow, dust = (x, z, n, dx, dz) => { for (let i = 0; i < n; i++) puff(x + rr(-0.7, 0.7), rr(0.1, 1), z + rr(-0.7, 0.7), rr(0.4, 0.9), -dx * rr(1, 6) + rr(-2, 2), rr(0, 2), -dz * rr(1, 6) + rr(-2, 2), 2, [0.75, 0.78, 0.8], rr(0.3, 0.6), { grow: 2, a: 0.5, drag: 3 }); };
    fx.radial = Math.max(fx.radial, 0.05); stamp(e.x, e.z, 2.4, 0.8, 0, 0);
    if (e.who === 'shade') { fx.fov = 0.6; ink(e.x, e.z, 14); ink(p.x, p.z, 10); puff(e.x, 0.6, e.z, 0.6, 0, 0, 0, 11, DUSK, 0.45, { grow: 11, a: 0.25, k: 2.2 }); puff(p.x, 1.4, p.z, 2.6, 0, 0, 0, 7, DUSK, 0.18, { k: 2 }); V.pale = 0.7; return; }
    if (e.who === 'bell') { V.bell = { t: 0, x: e.x, z: e.z }; dust(e.x, e.z, 10, 0, 0); puff(e.x, 0.5, e.z, 1.4, 0, 0, 0, 11, GOLD, 0.28, { grow: 6, a: 0.3, k: 1.8 }); shake(0.22); return; }
    if (e.who === 'bloom') { petals(e.x, e.z, 34, 8, e.dx * 7, e.dz * 7); puff(e.x, 0.8, e.z, 0.8, 0, 0, 0, 11, PINK, 0.4, { grow: 10, a: 0.2, k: 1.6 }); fx.fov = 0.7; return; }
    if (e.who === 'fiend') { fx.fov = 0.9; V.pale = 0.5; const L = 8.6; for (let i = 0; i < 3; i++) bolt([e.x, 0.9 + i * 0.4, e.z], [e.x + e.dx * L, 0.9 + i * 0.4, e.z + e.dz * L], [0.7, 0.34, 0.12][i], 0.34, i === 2 ? WHITE : GORE, { k: 3.6, amp: 0.5, n: 14 }); gore(e.x, e.z, 18, e.dx * 9, e.dz * 9); puff(e.x, 0.6, e.z, 0.7, 0, 0, 0, 11, GORE, 0.36, { grow: 12, a: 0.25, k: 2 }); return; }
    echoes.push({ x: e.x, z: e.z, yaw: Math.atan2(e.dx, e.dz), roll: 0, t: 0 }); fx.fov = 1; dust(e.x, e.z, 12, e.dx, e.dz); puff(e.x, 0.5, e.z, 0.6, 0, 0, 0, 11, WHITE, 0.3, { grow: 9, a: 0.2, k: 1.2 });
    if (e.who === 'storm') { bolt([e.x, 1, e.z], [e.x + e.dx * 5.4, 1, e.z + e.dz * 5.4], 0.26, 0.24, SPARK, { k: 4, amp: 1.2, n: 12, forks: 2 }); spark(e.x, 1, e.z, 12, 13, SPARK, 5); }
  }
  const ink = (x, z, n) => { for (let i = 0; i < n; i++) { const a = R() * TAU, s = rr(1, 6); puff(x + Math.cos(a) * 0.4, rr(0.3, 2.4), z + Math.sin(a) * 0.4, rr(0.5, 1.2), Math.cos(a) * s, rr(0.5, 4), Math.sin(a) * s, 6, [0.03, 0.012, 0.075], rr(0.3, 0.6), { grow: 2.2, drag: 3 }); } spark(x, 1.2, z, 9, 8, DUSK, 4); };
  const gore = (x, z, n, vx, vz) => { for (let i = 0; i < n; i++) { const a = R() * TAU, s = rr(1, 7); puff(x + rr(-0.4, 0.4), rr(0.4, 2.2), z + rr(-0.4, 0.4), rr(0.10, 0.24), Math.cos(a) * s + (vx || 0) * rr(0.2, 1), rr(1, 7), Math.sin(a) * s + (vz || 0) * rr(0.2, 1), 0, [0.42, 0.008, 0.012], 1.1, { g: 22 }); } spark(x, 1.2, z, 8, 9, GORE, 4); };
  const hoop = (x, z, r, c, t, k) => puff(x, 0.6, z, 0.8, 0, 0, 0, 11, c, t, { grow: r / t * 1.08, a: 0.26, k: k || 2.4 });
  const petals = (x, z, n, v, vx, vz) => { for (let i = 0; i < n; i++) { const a = R() * TAU, s = v * rr(0.15, 1); puff(x + rr(-0.4, 0.4), rr(0.4, 2.4), z + rr(-0.4, 0.4), rr(0.11, 0.25), Math.cos(a) * s + (vx || 0) * rr(0.3, 1), rr(-1, 4), Math.sin(a) * s + (vz || 0) * rr(0.3, 1), 5, R() < 0.25 ? [1, 0.84, 0.82] : [1.0, 0.36, 0.48], rr(0.6, 1.3), { g: 3, spin: rr(-8, 8), drag: 1.8 }); } };
  /** K, six ways, and what comes of it. */
  function kay(e, S) {
    const p = S.p, g = pal.glow;
    switch (e.t) {
      case 'blade': V.edge = []; if (e.pass > 1) { fx.radial = 0.07; shake(0.2); } spark(e.x, 1, e.z, 12, 12, WHITE, 5); puff(e.x, 1, e.z, 1.6, 0, 0, 0, 7, WHITE, 0.16, { k: 2.4 }); break;
      case 'catch': V.pale = 0.8; hoop(p.x, p.z, 5, SPARK, 0.3, 2.6); spark(p.x, 1.4, p.z, 16, 15, SPARK, 6); puff(p.x, 1.4, p.z, 3, 0, 0, 0, 8, SPARK, 0.22, { grow: 6, k: 3 }); fx.fov = 0.8; break;
      case 'fumble': puff(p.x, 1.6, p.z, 0.8, 0, 0, 0, 8, [0.5, 0.5, 0.55], 0.25, { k: 1.4, grow: 2 }); break;
      case 'home': puff(p.x, 1.4, p.z, 1.5, 0, 0, 0, 8, WHITE, 0.17, { k: 2, grow: -3 }); break;
      case 'flourish': shake(0.5); fx.flash = Math.max(fx.flash, 0.08); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; bolt([p.x + Math.cos(a) * 0.8, 1, p.z + Math.sin(a) * 0.8], [p.x + Math.cos(a) * 5.6, 0.8, p.z + Math.sin(a) * 5.6], 0.2, 0.2, WHITE, { k: 3.4, amp: 0.15, n: 4 }); } break;
      case 'swap': ink(e.x, e.z, 14); ink(e.x1, e.z1, 14); hoop(e.x, e.z, 5, DUSK, 0.4); hoop(e.x1, e.z1, 5, DUSK, 0.4); [0.5, 0.16].forEach((w, i) => bolt([e.x, 1.1, e.z], [e.x1, 1.1, e.z1], w, 0.34, i ? WHITE : DUSK, { k: 4.6, amp: i ? 0.25 : 0.7, n: 20 })); V.rush = 0.55; V.pale = 0.8; fx.radial = 0.10; fx.chroma = 0.018; stamp(e.x, e.z, 3, 1, 0, 1); break;
      case 'gone': ink(e.x, e.z, 12); if (e.boom) { bolt([e.x + rr(-3, 3), 40, e.z - 10], [e.x, 0, e.z], 0.6, 0.3, DUSK, { k: 5, amp: 2, n: 20, forks: 3 }); light(1, e.x, 3, e.z, 4, DUSK); } break;
      case 'dome': V.bell = null; shake(0.7); fx.flash = Math.max(fx.flash, 0.10); light(0, e.x, 4, e.z, 5, GOLD); hoop(e.x, e.z, 9, GOLD, 0.5, 3); spark(e.x, 1, e.z, 30, 18, GOLD, 5); break;
      case 'domeEnd': shake(0.8); fx.flash = Math.max(fx.flash, 0.10); light(0, e.x, 4, e.z, 5, GOLD); break;
      case 'shock': hoop(e.x, e.z, e.r + 0.6, e.how === 'blade' ? WHITE : e.how === 'fall' ? GORE : e.how === 'gem' ? JADE : GOLD, 0.32, 3); hoop(e.x, e.z, e.r * 0.7, WHITE, 0.24, 1.6); stamp(e.x, e.z, e.r * 1.1, 1.2, 0, 0.8); for (let i = 0; i < 14; i++) { const a = R() * TAU, s = e.r * rr(1.6, 3); puff(e.x + Math.cos(a), 0.3, e.z + Math.sin(a), rr(0.5, 1), Math.cos(a) * s, rr(1, 4), Math.sin(a) * s, 2, [0.72, 0.72, 0.74], rr(0.35, 0.7), { grow: 2.4, a: 0.5, drag: 4 }); } break;
      case 'clang': shake(0.55); V.ring = 1; light(1, e.x, 3, e.z, 3.4, GOLD); spark(e.x, 1.6, e.z, 26, 19, GOLD, 6); hoop(e.x, e.z, e.r, GOLD, 0.34, 3.2); break;
      case 'sip': { const f = e.f, n = Math.min(5, Math.ceil(e.k)); for (let i = 0; i < n; i++) puff(f.x + rr(-0.4, 0.4), rr(0.8, 2), f.z + rr(-0.4, 0.4), rr(0.20, 0.34), rr(-3, 3), rr(2, 6), rr(-3, 3), 4, i % 2 ? GOLD : PINK, 4, { a: rr(0.05, 0.3), k: 1.1 }); puff(f.x, 1.2, f.z, 1.6, 0, 0, 0, 7, PINK, 0.2, { k: 1.6 }); petals(f.x, f.z, 2, 3); stamp(f.x, f.z, 1.4, 0.4, 0, 0.8); break; }
      case 'drink': fuse(e.trail, S.ts, 0.24, PINK, 0); hoop(e.x, e.z, 6, PINK, 0.4); petals(e.x, e.z, 26, 9); light(1, e.x, 3, e.z, 3, PINK); break;
      case 'beckon': bolt([e.x + 0.5, 4.4, e.z], [e.x + rr(-5, 5), 46, e.z - 14], 0.46, 0.30, SPARK, { k: 5, amp: 2.2, n: 22, forks: 3 }); spark(e.x + 0.4, 4.2, e.z, 18, 14, SPARK, 6); light(0, e.x, 6, e.z, 3, [1, 0.9, 0.55]); fx.flash = Math.max(fx.flash, 0.06); shake(0.3); break;
      case 'kready': puff(p.x, 0.5, p.z, 0.8, 0, 0, 0, 8, lineC(S), 0.30, { grow: 3.4, k: 1.5 }); break;
      default:
    }
  }
  V.chain = 0;
  /** One of the four shapes, laid flat on the clouds. */
  V.glyph = function (x, z, k, s, grow, life, b) { puff(x, 0.7, z, s, 0, 0, 0, 14, KC[k], life, { grow, a: KN[k], k: b || 3, rot: 0 }); };

  /** Ear clipping, for the floor of a sword ring. */
  function tris(poly) {
    const Q = poly.filter((_, i) => i % 2 === 0 || poly.length < 24), n = Q.length, idx = [...Q.keys()], out = []; let A = 0; for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const sg = A > 0 ? 1 : -1; let guard = 0;
    while (idx.length > 3 && guard++ < 900) { let cut = false; for (let i = 0; i < idx.length; i++) { const a = Q[idx[(i + idx.length - 1) % idx.length]], b = Q[idx[i]], c = Q[idx[(i + 1) % idx.length]]; if (((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sg <= 0) continue; let ok = true; for (const k of idx) { const p = Q[k]; if (p === a || p === b || p === c) continue; const s1 = ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) * sg, s2 = ((c[0] - b[0]) * (p[1] - b[1]) - (c[1] - b[1]) * (p[0] - b[0])) * sg, s3 = ((a[0] - c[0]) * (p[1] - c[1]) - (a[1] - c[1]) * (p[0] - c[0])) * sg; if (s1 >= 0 && s2 >= 0 && s3 >= 0) { ok = false; break; } } if (!ok) continue; out.push(a, b, c); idx.splice(i, 1); cut = true; break; } if (!cut) break; }
    if (idx.length === 3) out.push(Q[idx[0]], Q[idx[1]], Q[idx[2]]); return out;
  }

  /* ------------------------------- cloth ---------------------------- */
  function chain(n, seg) { return { n, seg, p: new Float32Array(n * 3), q: new Float32Array(n * 3), on: false }; }
  const cloth = [chain(16, 0.22), chain(14, 0.20)];
  function pull(c, x, y, z, wx, wy, wz, dt) {
    const p = c.p, q = c.q; if (!c.on || Math.hypot(p[0] - x, p[1] - y, p[2] - z) > 9) { for (let i = 0; i < c.n; i++) { p[i * 3] = q[i * 3] = x; p[i * 3 + 1] = q[i * 3 + 1] = y; p[i * 3 + 2] = q[i * 3 + 2] = z + i * c.seg; } c.on = true; }
    p[0] = x; p[1] = y; p[2] = z; const dr = Math.exp(-2.6 * dt);
    for (let i = 1; i < c.n; i++) for (let k = 0; k < 3; k++) { const j = i * 3 + k, v = (p[j] - q[j]) * dr; q[j] = p[j]; p[j] += v + [wx, wy, wz][k] * dt * dt * (0.6 + i * 0.07); }
    for (let it = 0; it < 4; it++) for (let i = 1; i < c.n; i++) { const a = (i - 1) * 3, b = i * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], L = Math.hypot(dx, dy, dz) || 1, k = (L - c.seg) / L; if (i === 1) { p[b] -= dx * k; p[b + 1] -= dy * k; p[b + 2] -= dz * k; } else { p[b] -= dx * k * 0.55; p[b + 1] -= dy * k * 0.55; p[b + 2] -= dz * k * 0.55; p[a] += dx * k * 0.45; p[a + 1] += dy * k * 0.45; p[a + 2] += dz * k * 0.45; } }
  }

  /** One length of silk, smoothed between the links of its chain and cut to a point. */
  function silk(c, w, a, i) {
    const p = c.p, n = c.n, D = 4; let k = 0;
    for (let j = 0; j < n - 1; j++) for (let h = 0; h < (j === n - 2 ? D + 1 : D); h++) { const t = h / D, A = Math.max(0, j - 1) * 3, B = j * 3, E = B + 3, F = Math.min(n - 1, j + 2) * 3; for (let x = 0; x < 3; x++) P[k++] = 0.5 * (2 * p[B + x] + (p[E + x] - p[A + x]) * t + (2 * p[A + x] - 5 * p[B + x] + 4 * p[E + x] - p[F + x]) * t * t + (3 * p[B + x] - p[A + x] - 3 * p[E + x] + p[F + x]) * t * t * t); }
    ribbon(clothS, k / 3, (_, u) => w * Math.min(1, 0.66 + u * 3) * Math.min(1, (1 - u) * 9 + 0.02) * (1 + 0.14 * Math.sin(u * 11 - time * 7 + i)), () => set(a[0], a[1], a[2], 0.06), 2);
  }

  /* ------------------------------- camera --------------------------- */
  V.HOME = { x: 1, z: -8, r: 14 }; // on the title you circle here, clear of every peak
  const look = { lean: 0, duck: 1, sink: 0, x: 0, z: 0, d: 25, mode: 'play', t: 9, dur: 0, from: null, zoom: 0 }; V.look = look;
  V.mode = function (m, blend) { look.from = snap(); look.mode = m; look.t = 0; look.blend = blend === undefined ? 1 : blend; look.dur = 0; };
  /** A short camera move that hands control back by itself. */
  V.cut = function (m, dur) { look.from = snap(); look.mode = m; look.t = 0; look.blend = 0.55; look.dur = dur; };
  const snap = () => ({ e: cam.eye.slice(), t: cam.tgt ? cam.tgt.slice() : [0, 0, 0], fov: cam.fov || 46, roll: 0 });
  function pose(S, m) {
    const p = S.p, asp = V.w / V.h, k = Math.max(1, Math.pow(1.2 / asp, 0.72)), t = look.t;
    if (m === 'title') { const c = V.HOME, dx = p.x - c.x, dz = p.z - c.z, L = Math.hypot(dx, dz) || 1, u = dx / L, w = dz / L, q = 6.7 * k, o = 0.195 * q * asp * clamp((asp - 0.6) / 0.3, 0, 1), tall = clamp((1.2 - asp) / 0.7, 0, 1), up = Math.tan(mix(0.148 + 0.14 * tall, 0.148 - 0.24 * tall, look.pick = mix(look.pick || 0, look.who ? 1 : 0, 0.12))) * q, a = mix(0.42, 0.86, look.pick), ca = Math.cos(a), sa = Math.sin(a), bx = -u * ca + w * sa, bz = -w * ca - u * sa; return { e: [p.x + bx * q, 1.75 + Math.sin(time * 0.31) * 0.2, p.z + bz * q], t: [p.x - bz * o, 1.75 + up, p.z + bx * o], fov: 52 }; } // from inside the circle you fly, looking out
    if (m === 'omen') { const u = ease(t / 1.9); return { e: [p.x, 1.5 + u * 0.7, p.z + 7.4 - u * 1.2], t: [p.x, 5.2 + u * 1.6, p.z - 7], fov: 62 }; }
    if (m === 'rise') { const a = t * 0.9 - 0.4; return { e: [p.x + Math.sin(a) * 8.5, 2.6 + t * 1.5, p.z + Math.cos(a) * 8.5], t: [p.x, 2.0, p.z], fov: 52 }; }
    if (m === 'ascend') { const h = lifted(), a = 0.55 * (1 - ease(t / 3)); return { e: [p.x + Math.sin(a) * (9.5 + t), 1.9 + h * 0.60, p.z + Math.cos(a) * (9.5 + t)], t: [p.x, 2.1 + h, p.z], fov: 54 }; } // from under you, watching you go
    if (m === 'scroll') { // hang the drawing where the words aren't, and make it fit
      const T = Math.tan(23 * Math.PI / 180), wide = asp > 1.05, D = 90, x = wide ? 0.41 * D * T * asp : 0, z = wide ? 0 : 0.56 * D * T, q = V.scroll; if (q) q.k = Math.min(1.7, (wide ? 1.12 : 1.72) * T * asp * D / q.w, (wide ? 1.6 : 0.70) * T * D / q.h); return { e: [x, D * 0.985, z + D * 0.17], t: [x, 0, z], fov: 46 };
    }
    if (m === 'child') return { e: [look.x, 13 * k, look.z + 15 * k], t: [look.x, 0.8, look.z - 1.5], fov: 44 };
    const d = Math.min(43, (24.5 + look.zoom) * k), a = 0.96; return { e: [look.x, 1 + Math.sin(a) * d, look.z + Math.cos(a) * d], t: [look.x, 1, look.z], fov: 46 + fx.fov * 4 };
  }
  /** How far off the clouds you are, on the way up. */
  const lifted = () => { const t = V.up || 0; return 0.5 * t + 0.30 * t * t * t; };
  function aimCam(S, dt) {
    V.rush = Math.max(0, (V.rush || 0) - dt); const p = S.p, q = damp(V.rush > 0 ? 9.5 : 4.2, dt), lead = look.mode === 'child' ? 0 : 0.24; look.x += (p.x + clamp(p.vx * lead, -4.5, 4.5) - look.x) * q; look.z += (p.z + clamp(p.vz * lead, -4.5, 4.5) - look.z) * q;
    const crowd = clamp((S.foes.length - 40) / 100, 0, 1) * 2.5 + (S.phase === 'trib' ? 3 : 0); look.zoom += (crowd - look.zoom) * damp(0.8, dt); look.t += dt;
    if (look.dur && look.t > look.dur) { look.from = snap(); look.mode = 'play'; look.t = 0; look.blend = 0.7; look.dur = 0; }
    let o = pose(S, look.mode); if (look.from && look.t < look.blend) { const k = ease(look.t / look.blend), f = look.from; o = { e: o.e.map((v, i) => mix(f.e[i], v, k)), t: o.t.map((v, i) => mix(f.t[i], v, k)), fov: mix(f.fov, o.fov, k) }; }
    cam.tgt = o.t; cam.fov = o.fov; const sk = fx.shake * fx.shake * (fx.calm ? 0.35 : 1), a = time * 37; const e = o.e, f = G.norm([o.t[0] - e[0], o.t[1] - e[1], o.t[2] - e[2]]); let r = G.norm(G.cross(f, [0, 1, 0])), u = G.cross(r, f);
    const jx = (Math.sin(a * 1.3) + Math.sin(a * 2.17 + 1)) * 0.36 * sk, jy = (Math.sin(a * 1.71 + 2) + Math.sin(a * 2.63)) * 0.36 * sk - fx.kz * 0.55 * (fx.calm ? 0.3 : 1), ro = Math.sin(a * 1.1 + 3) * 0.022 * sk - clamp(p.turn, -1, 1) * 0.010 * (look.mode === 'play' ? 1 : 0), c = Math.cos(ro), s = Math.sin(ro);
    const r2 = [0, 1, 2].map((i) => r[i] * c + u[i] * s), u2 = [0, 1, 2].map((i) => u[i] * c - r[i] * s); r = r2; u = u2; const E = [0, 1, 2].map((i) => e[i] + r[i] * jx + u[i] * jy);
    const asp = V.w / V.h, fv = (o.fov * Math.PI) / 180; cam.eye = E; cam.r = r; cam.u = u; cam.f = f; cam.tany = Math.tan(fv / 2); cam.tanx = cam.tany * asp; cam.vp = G.mul(G.persp(fv, asp, 0.3, 420), G.view(E, r, u, f));
  }
  V.project = function (x, y, z) { const m = cam.vp; if (!m) return null; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < 0.1) return null; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * V.w, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * V.h]; };
  /** Where on the ground is the pointer? */
  V.pick = function (mx, my) { const u = ((mx / V.w) * 2 - 1) * cam.tanx, v = (1 - (my / V.h) * 2) * cam.tany, d = [0, 1, 2].map((i) => cam.f[i] + cam.r[i] * u + cam.u[i] * v); const t = d[1] < -0.02 ? (1 - cam.eye[1]) / d[1] : 200; return [cam.eye[0] + d[0] * t, cam.eye[2] + d[2] * t]; };

  /* -------------------------------- frame --------------------------- */
  /** Somebody else is standing there now. */
  V.born = function (S) { const p = S.p; cloth.forEach((c) => { c.on = false; }); echoes = []; V.bell = null; V.mist = 0; V.pale = 0.9; jay({ who: S.hero, x: p.x, z: p.z, dx: p.hx, dz: p.hz }, S); fx.fov = 0; fx.radial = 0; };
  V.reset = function () { V.up = 0; V.bead = 0; pillars = []; drops = []; palms = []; trigs = []; wings = []; V.gone = []; V.fall = false; part.n = 0; bolts = []; fuses = []; corpses = []; echoes = []; flats = []; beams = []; burns = []; stamps.length = 0; V.scroll = null; V.child = null; V.bell = null; V.edge = []; V.mist = V.pale = V.rush = 0; cloth.forEach((c) => { c.on = false; }); Object.assign(fx, { inv: 0, flash: 0, shake: 0, hurt: 0, kz: 0, desat: 0, live: 0 }); fx.L.forEach((l) => { l.i = 0; }); };
  V.wipe = function () { W.forEach((t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.b); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }); };
  /** Straight to a sky, by realm or by name. */
  V.snapPal = function (r) { KEYS.forEach((k) => { pal[k] = (SKY[r] || PAL[r])[k].slice(); }); };

  V.big = 1;
  V.draw = function (S, dt, o) {
    if (!gl || V.lost) return; o = o || {}; if (soon && lands[soon] && (S.phase === 'choose' || S.phase === 'book' || S.phase === 'rise') && ++sown % 4 === 0) { lands[soon].step(); if (!lands[soon].job.more()) soon = 0; } const p = S.p, st = S.strike, hold = S.hold > 0 || S.pend > 0; dt = Math.min(dt, 0.05); time += dt * (o.held ? 0.25 : 1);
    slow += ((hold ? 0.08 : o.held ? 0.15 : 1 - 0.55 * S.fk) - slow) * (hold ? 1 : damp(14, dt)); const fdt = o.still ? 0 : dt * slow;
    // palette eases towards the realm, and towards storm when the drums are out
    const top = S.realm === N.LAST, away = S.phase === 'rise' && S.riseN > 4, dark = S.dark > 0 && look.mode !== 'title'; let want = look.mode === 'title' ? SKY.title : S.phase === 'trib' ? (top ? SKY.last : STORM[S.realm]) : away ? (dark && top ? SKY.fall : SKY.clear) : PAL[S.realm]; if (dark && want !== SKY.fall) want = stain(want); const kq = damp(o.still ? 0 : S.phase === 'rise' ? 2.6 : 1.8, dt); V.up = away ? (V.up || 0) + dt : 0; V.fall = dark && top; V.folk = S.dark ? 4 : N.world(S.realm); KEYS.forEach((k) => { for (let i = 0; i < 3; i++) pal[k][i] += (want[k][i] - pal[k][i]) * kq; });
    let ch = 0; if (st && !S.dis && S.phase !== 'rise') { const span = Math.min(4, st.at - st.from); ch = clamp(1 - (st.at - S.beat) / span, 0, 1); ch = ch * ch; } fx.charge += (ch - fx.charge) * damp(ch < fx.charge ? 16 : 9, dt); fx.storm += ((S.phase === 'trib' ? 1 : 0) - fx.storm) * damp(1.6, dt); fx.live += ((p.live > 0 ? 1 : 0) - fx.live) * damp(12, dt);
    fx.shake = Math.max(0, fx.shake - dt * (hold ? 0.4 : 1.9)); fx.kz *= Math.exp(-dt * 11); fx.fov *= Math.exp(-dt * 6); fx.flash *= Math.exp(-dt * 13); fx.chroma *= Math.exp(-dt * 7); fx.radial += ((S.fk > 0.05 ? 0.012 * S.fk : 0) - fx.radial) * damp(8, dt); fx.hurt = Math.max(0, fx.hurt - dt * 1.7); if (!hold && !S.dis) fx.dim += (1 - fx.dim) * damp(5, dt); fx.year *= Math.exp(-dt * 8); fx.fade = Math.max(0, fx.fade - dt * 0.9); if (!hold) fx.L.forEach((l, i) => { l.i *= Math.exp(-dt * (i ? 8 : 6)); });
    // two hard frames, negative then positive, the way a print is struck
    if (fx.inv) { fx.invT += dt; const a = fx.invT, k = fx.invK; if (k === 0) { fx.x = 0; fx.inv = 0; fx.flash = Math.max(fx.flash, 0.1); } else if (a < 0.045) fx.x = 1; else if (a < (k > 1 ? 0.12 : 0.07) + (k > 2 ? 0.2 : 0)) fx.x = -1; else if (a < 0.2 + (k > 2 ? 0.25 : 0)) fx.x = -Math.max(0, 1 - (a - 0.12) / 0.08) * (k > 1 ? 0.5 : 0); else { fx.x = 0; fx.inv = 0; } } else fx.x = 0;
    V.big = clamp(Math.pow(1.2 * V.h / V.w, 0.5), 1, 1.45); aimCam(S, dt); moveParts(fdt, S); look.duck += ((look.mode === 'play' || look.mode === 'scroll' ? 0 : 1) - look.duck) * damp(6, dt); look.lean += ((look.mode === 'play' || look.mode === 'child' ? 0.34 : 0) - look.lean) * damp(4, dt);

    /* ---- uniforms ---- */
    const L0 = fx.L[0], L1 = fx.L[1], put = (i, a, w) => { U[i] = a[0]; U[i + 1] = a[1]; U[i + 2] = a[2]; U[i + 3] = w; };
    const gw = p.live > 0 || S.phase === 'rise' ? GOLD : pal.glow, sf = 1 - fx.storm * 0.25;
    U.set(cam.vp, 0); put(16, cam.eye, time); put(20, cam.r, fx.charge); put(24, cam.u, fx.storm); const cut = Math.abs(fx.x) > 0.6 ? 1 : 0, dm = fx.dim; put(28, cam.f, cut); put(32, [p.x, 1.5, p.z], p.live); put(36, pal.sun, pal.far[0]); put(40, pal.lit.map((v) => v * sf * dm), pal.far[1]); put(44, pal.shd.map((v) => v * dm), pal.far[2]); put(48, pal.deep, 0); put(52, look.mode === 'scroll' ? PAPER : pal.fog.map((v) => v * dm), look.mode === 'title' ? 58 : look.mode === 'scroll' ? Math.max(40, cam.eye[1] * 0.88) : 66); put(56, pal.sky.map((v) => v * dm), 0); put(60, pal.sunc, 0); put(64, pal.glow, 0); put(68, [L0.x, L0.y, L0.z], L0.i); put(72, L0.c, 0); const idle = L1.i < 0.6; put(76, idle ? [p.x, 1.2, p.z] : [L1.x, L1.y, L1.z], idle ? 0.55 + fx.charge * 0.9 + fx.live : L1.i); put(80, idle ? gw : L1.c, 0); put(84, [C.arena, 1 / 132, 0], sf * dm);
    gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, U);

    /* ---- gather ---- */
    decal.n = signs.n = 0; const dq = (x, z, r, ty, c, a, k, y) => { if (decal.n >= decal.cap) return; const d = decal.data, i = decal.n++ * 20; d.fill(0, i, i + 20); d[i] = x; d[i + 1] = y || 0.25; d[i + 2] = z; d[i + 3] = r; d[i + 8] = c[0]; d[i + 9] = c[1]; d[i + 10] = c[2]; d[i + 11] = a || 0; d[i + 12] = ty; d[i + 14] = k; };
    [glowS, clothS, topS].forEach((b) => { b.n = 0; b.o = 0; }); Object.keys(MS).forEach((k) => { MS[k].n = 0; });
    if (MS.peaks) MS.peaks.put(0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1);
    foes(S, fdt, dq); hero(S, dt, fdt, dq, o); arts(S, dt, fdt, dq); trails(S, dt); drawBolts(hold ? dt * 0.35 : fdt); drawFuses(hold ? dt : fdt); drawBeams(hold ? dt : fdt); drawBurns(hold ? dt : fdt); rings(S, dt, fdt); reading(S, dt, dq); grounds(S, fdt, dq); relics(S, dt, fdt, dq); marks(S, dq); if (V.up) ascend(S, dt); if (V.scroll) painting(dt); if (V.child) kid(V.child, dq);

    /* ---- the wake ---- */
    if (!o.still) wake(fdt, dt);

    /* ---- the scene ---- */
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms.b); gl.viewport(0, 0, T.w, T.h); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.clearColor(cut ? 0 : pal.fog[0], cut ? 0 : pal.fog[1], cut ? 0 : pal.fog[2], 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, noise); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, W[0].t);
    if (cam.f[1] + cam.tany * cam.u[1] > -0.05) { gl.disable(gl.DEPTH_TEST); use('sky'); gl.uniform2f(PG.sky.u.uTan, cam.tanx, cam.tany); gl.uniform1f(PG.sky.u.uVort, Math.max(fx.storm, look.mode === 'title' ? 0 : 0)); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); }
    use('sea'); gl.uniform2f(PG.sea.u.uC, look.mode === 'title' ? p.x : look.x, look.mode === 'title' ? p.z : look.z); gl.uniform1f(PG.sea.u.uSpan, look.mode === 'title' || look.mode === 'omen' || look.mode === 'scroll' ? 230 : 110); gl.bindVertexArray(sea.va); gl.drawElements(gl.TRIANGLES, sea.n, gl.UNSIGNED_INT, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); use('part'); decal.send(); decal.draw();
    gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    const su = PG.solid.u; use('solid'); gl.uniform1f(su.uHull, 0); gl.uniform1f(su.uGrow, 1); gl.uniform1f(su.uSway, 0); gl.uniform1f(su.uCut, look.mode === 'play' ? 1 : 0); gl.uniform1f(su.uDuck, look.duck < 0.01 ? 0 : look.duck); look.sink += (1 - S.land - look.sink) * damp(3.2, dt); gl.uniform1f(su.uSink, look.sink < 0.002 ? 0 : look.sink); if (MS.peaks && look.sink < 0.97) { MS.peaks.send(); MS.peaks.draw(); } gl.uniform1f(su.uCut, 0); gl.uniform1f(su.uDuck, 0); gl.uniform1f(su.uSink, 0);
    gl.uniform1f(su.uLean, look.lean); gl.uniform1f(su.uSway, 1); CROWD.forEach((m) => { if (m.n) { m.send(); m.draw(); } }); gl.uniform1f(su.uSway, 0); gl.uniform1f(su.uLean, 0); THINGS.forEach((m) => { if (m.n) { m.send(); m.draw(); } }); gl.uniform1f(su.uSway, 0.6); gl.uniform1f(su.uLean, look.lean); CAPS.forEach((m) => { if (m.n) { m.send(); m.draw(); } }); gl.uniform1f(su.uSway, 0); gl.uniform1f(su.uLean, 0); MS.sword.send(); MS.sword.draw(); gl.uniform1f(su.uLean, look.lean); gl.uniform1f(su.uGrow, 1 + fx.charge * 0.4 + fx.live * 1.8); us((m) => { m.send(); m.draw(); }); gl.uniform1f(su.uGrow, 1); MS.bell.send(); MS.bell.draw();
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); const px = (look.mode === 'play' ? 1.15 : 1.5) * Math.max(1, T.h / 900) * 2 * cam.tany / T.h; gl.uniform1f(su.uHull, px); us((m) => m.draw()); gl.uniform1f(su.uSway, 1); CROWD.forEach((m) => { if (m.n) m.draw(); }); gl.uniform1f(su.uSway, 0.6); CAPS.forEach((m) => { if (m.n) m.draw(); }); gl.uniform1f(su.uSway, 0); gl.uniform1f(su.uLean, 0); if (MS.peaks && look.sink < 0.97) { gl.uniform1f(su.uCut, look.mode === 'play' ? 1 : 0); gl.uniform1f(su.uDuck, look.duck < 0.01 ? 0 : look.duck); gl.uniform1f(su.uSink, look.sink < 0.002 ? 0 : look.sink); MS.peaks.draw(); gl.uniform1f(su.uCut, 0); gl.uniform1f(su.uDuck, 0); gl.uniform1f(su.uSink, 0); } THINGS.forEach((m) => { if (m.n) m.draw(); }); gl.disable(gl.CULL_FACE);
    use('strip'); clothS.send(); clothS.draw();
    gl.enable(gl.BLEND); gl.depthMask(false); glowS.send(); glowS.draw(); use('part'); part.send(); part.draw(); gl.disable(gl.DEPTH_TEST); use('strip'); topS.send(); topS.draw(); if (signs.n) { use('part'); signs.send(); signs.draw(); } gl.disable(gl.BLEND); gl.depthMask(true);

    /* ---- print ---- */
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms.b); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.sc.b); gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindVertexArray(full); gl.activeTexture(gl.TEXTURE2); const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3); let src = T.sc; use('down');
    blooms.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.b); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(PG.down.u.uP, 1 / src.w, 1 / src.h); gl.uniform1f(PG.down.u.uK, i ? 0 : 0.92); tri(); src = b; });
    use('up'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = blooms.length - 1; i > 0; i--) { const a = blooms[i], b = blooms[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.b); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(PG.up.u.uP, 1 / a.w, 1 / a.h); gl.uniform1f(PG.up.u.uK, 0.85); tri(); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, T.w, T.h); const u = PG.print.u; use('print'); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, (blooms[0] || T.sc).t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, T.sc.t);
    const pc = V.project(p.x, 1.2, p.z) || [V.w / 2, V.h / 2]; gl.uniform4f(u.uX, fx.x, fx.flash, fx.vign + fx.charge * 0.22 + S.fk * 0.25, fx.chroma); gl.uniform4f(u.uY, pc[0] / V.w, 1 - pc[1] / V.h, fx.radial, 0); gl.uniform4f(u.uZ, V.w / V.h, Math.min(1, fx.desat + S.fk * 0.35), Math.max(fx.hurt * 0.75, o.low || 0), blooms.length && !cut ? 0.20 : 0); gl.uniform4f(u.uC, fx.fadeC[0], fx.fadeC[1], fx.fadeC[2], fx.fade > 0.01 ? Math.min(1, fx.fade * 1.15) : 0); tri();
  };
  function use(k) { gl.useProgram(PG[k].p); }
  function us(f) { N.HEROES.forEach((h) => { if (HM[h].n) f(HM[h]); }); }

  function wake(fdt, dt) {
    const w = W.n; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, w, w); gl.bindFramebuffer(gl.FRAMEBUFFER, W[1].b); use('fade'); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, W[0].t); const u = PG.fade.u, k = fdt * 60; gl.uniform4f(u.uD, Math.exp(-fdt / 2.1), Math.exp(-fdt / 5.5), Math.exp(-dt / 0.3), 0.05 * k); gl.uniform2f(u.uP, 1 / w, 1 / w); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3);
    let i = 0; stampBuf.n = 0; const d = stampBuf.data; while (i < stamps.length && stampBuf.n < stampBuf.cap) { const j = stampBuf.n++ * 8; d[j] = stamps[i]; d[j + 1] = stamps[i + 1]; d[j + 2] = stamps[i + 2]; d[j + 3] = 0; d[j + 4] = stamps[i + 3]; d[j + 5] = stamps[i + 4]; d[j + 6] = stamps[i + 5]; d[j + 7] = 0; i += 6; } stamps.splice(0, i);
    if (stampBuf.n) { use('stamp'); gl.uniform1f(PG.stamp.u.uS, 1 / 132); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); stampBuf.send(); stampBuf.draw(); gl.disable(gl.BLEND); }
    const t = W[0]; W[0] = W[1]; W[1] = t;
  }

  /* ------------------------------- the cast ------------------------- */
  const LEAN = [0.24, 0.12, 0.10, 0.10, 0, 0.04];
  /** A paper sign, hung where you can't miss it. */
  function sign(x, y, z, s, k, met, al) { if (signs.n >= signs.cap) return; const d = signs.data, i = signs.n++ * 20, c = KC[k]; d.fill(0, i, i + 20); d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = s; d[i + 7] = 0; d[i + 8] = c[0]; d[i + 9] = c[1]; d[i + 10] = c[2]; d[i + 11] = al; d[i + 12] = 13; d[i + 13] = KN[k] * 0.21; d[i + 14] = met; d[i + 15] = KN[k]; }
  function foes(S, fdt, dq) {
    S.foes.forEach((f) => {
      if (f.dead) return; f.mk = (f.mk || 0) + ((f.mark ? 1 : 0) - (f.mk || 0)) * damp(16, fdt); const y = f.k === 4 ? 2.75 + Math.sin(time * 1.4 + f.ph) * 0.3 : 0.22 + Math.sin(time * 3.1 + f.ph) * 0.11, sc = f.k === 2 ? 1.05 : f.k === 4 ? 1.12 : f.k === 5 ? 1.18 : 1.16;
      const lunge = f.k === 1 && f.st === 2, back = f.k === 1 && f.st === 1, held = f.loop ? 1 : 0, jx = held ? Math.sin(time * 61 + f.ph * 7) * 0.05 : 0;
      const Q = f.m || (f.m = SETS[S.dark ? 4 : N.world(S.realm)][f.k]), kneel = f.awe > 0 ? 1 : 0, gilt = !S.dark && S.realm >= N.WORLD[3] && f.k ? 1.16 : 0; Q.put(f.x + jx, y + held * 0.35 - kneel * 0.3, f.z, sc * (1 + f.fl * 0.10), f.k === 4 ? Math.sin(time * 0.9 + f.ph) * 0.55 : f.yaw, f.k === 4 ? -0.55 * look.lean * 3 : held ? -0.18 : lunge ? 0.75 : back ? -0.28 : LEAN[f.k] + f.v * 0.012 + kneel * 0.6, f.k === 4 ? time * 0.5 + f.ph : Math.sin(time * 2.2 + f.ph) * 0.07, f.ph, f.mk, f.fl * 0.85, gilt, clamp(f.t * 3.2, 0.02, 1)); dq(f.x, f.z, f.r * 2.3, 10, [0.004, 0.005, 0.01], 0, 0.42 * clamp(f.t * 3, 0, 1));
      if (R() < fdt * 4) stamp(f.x, f.z, f.r * 1.7, 0.12, 0, 0);
      if (f.mk > 0.5 && R() < fdt * (2 + fx.charge * 9)) puff(f.x + rr(-0.4, 0.4), rr(0.5, 2), f.z + rr(-0.4, 0.4), rr(0.03, 0.05), rr(-3, 3), rr(1, 5), rr(-3, 3), 1, pal.glow, rr(0.1, 0.24), { k: 4 });
      if (f.keen && !f.loop) { const o = back || lunge ? 0.18 + 0.5 * Math.abs(Math.sin(time * 22)) : 0.42, h = f.yaw, b = back || lunge ? 2.6 : 1.2; [-1, 1].forEach((s) => { const a = h + s * o; P[0] = f.x - Math.sin(a) * 0.5; P[1] = 1.5; P[2] = f.z - Math.cos(a) * 0.5; P[3] = f.x + Math.sin(a) * 1.75; P[4] = 1.5; P[5] = f.z + Math.cos(a) * 1.75; ribbon(topS, 2, (i) => 0.11 * (1 - i * 0.6), () => set(1.0 * b, 0.16 * b, 0.22 * b, 0.3), 0, true); }); } // shears
      if (back) { const k = 1 - f.sT / 0.62, L = 3 + k * 10; P[0] = f.x; P[1] = 0.8; P[2] = f.z; P[3] = f.x + (f.lx || 0) * L; P[4] = 0.8; P[5] = f.z + (f.lz || 0) * L; ribbon(topS, 2, (i) => 0.24 * (1 - i * 0.7), () => set(2.2 * k, 0.2 * k, 0.1 * k, 0.2), 0, true); }
      if (f.sigs) { // what it fears, side by side; the ones your line has already answered light up
        const n = f.sigs.length, al = clamp(f.t * 3, 0, 1); f.nope = Math.max(0, (f.nope || 0) - fdt * 2.6); f.lit = f.lit || {}; const s = (n > 1 ? 1.05 : 1.22) * V.big * (1 + f.nope * 0.22), y0 = (f.k === 4 ? 6.3 : 6.1) + (V.big - 1) * 1.6 + Math.sin(time * 2 + f.ph) * 0.10, jx = f.nope * Math.sin(time * 55) * 0.22;
        f.sigs.forEach((k, i) => { const on = f.met && f.met.includes(k) ? 1 : 0; f.lit[k] = (f.lit[k] || 0) + (on - (f.lit[k] || 0)) * damp(on ? 26 : 12, fdt || 0.016); const m = f.lit[k], o = (i - (n - 1) / 2) * s * 1.32 + jx, q = s * (1 + 0.16 * m * (1 + 0.3 * Math.sin(time * 16))); sign(f.x + cam.r[0] * o, y0 + cam.r[1] * o, f.z + cam.r[2] * o, q, k, m, al); if (m > 0.5 && R() < fdt * 26) puff(f.x + o + rr(-0.8, 0.8), y0 + rr(-1, 1), f.z, rr(0.04, 0.07), rr(-2, 2), rr(2, 6), 0, 1, KC[k], 0.35, { k: 5 }); });
      }
    });
    corpses = corpses.filter((c) => (c.t += fdt) < 0.15); corpses.forEach((c) => { const k = c.t / 0.15; (c.m || SETS[0][c.k]).put(c.x, (c.k === 4 ? 2.75 : 0.25) + k * 0.5, c.z, 1.18 + k * 0.25, c.yaw, -0.2, 0, c.ph, 0, 1, 0, 1 - k); });
    S.orbs.forEach((q) => { if (q.ball) { const c = q.i === undefined ? (q.i = R()) : q.i; puff(q.x, 1.2, q.z, 1.5, 0, 0, 0, 7, [0.45, 0.6, 1], 0.05, { k: 2.4 }); puff(q.x, 1.2, q.z, 0.42, 0, 0, 0, 7, WHITE, 0.05, { k: 5 }); for (let i = 0; i < 2; i++) { const a = R() * TAU; bolt([q.x, 1.2, q.z], [q.x + Math.cos(a) * 1.3, 1.2 + rr(-0.8, 0.8), q.z + Math.sin(a) * 1.3], 0.06, 0.05, [0.6, 0.75, 1], { k: 3, amp: 0.35, n: 5 }); } dq(q.x, q.z, 1.7, 10, [0.1, 0.16, 0.5], 0, 0.34); void c; return; } puff(q.x, 1.1, q.z, 0.95, 0, 0, 0, 7, [1, 0.07, 0.20], 0.05, { k: 2.2 }); puff(q.x, 1.1, q.z, 0.30, 0, 0, 0, 7, [1, 0.42, 0.5], 0.05, { k: 5 }); if (R() < fdt * 26) puff(q.x, 1.1, q.z, rr(0.03, 0.06), rr(-1, 1), rr(0, 2), rr(-1, 1), 1, [1, 0.10, 0.24], 0.35, { k: 3 }); dq(q.x, q.z, 1.2, 10, [0.5, 0.03, 0.10], 0, 0.3); });
  }
  /** Part of a circle lying on the clouds. */
  function arc(x, y, z, r, a0, a1, w, c, k, B, al, st) { const n = Math.max(3, Math.ceil((Math.abs(a1 - a0) / TAU) * 60)); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; P[i * 3] = x + Math.cos(a) * r; P[i * 3 + 1] = y; P[i * 3 + 2] = z + Math.sin(a) * r; } ribbon(B, n + 1, () => w, () => set(c[0] * k, c[1] * k, c[2] * k, al || 0), st || 0, true); }

  function hero(S, dt, fdt, dq, o) {
    if (o.hideHero) return; const p = S.p, sp = Math.hypot(p.vx, p.vz) / S.stat.speed, yaw = Math.atan2(p.hx, p.hz), y = 1.12 + Math.sin(time * 2.7) * 0.09 + lifted(), roll = -p.turn * 0.62, dash = p.dt > 0, blink = p.inv > 0.05 && S.phase !== 'rise' && !dash && fx.hurt > 0 && Math.sin(time * 60) > 0.2;
    V.roll = mix(V.roll || 0, roll, damp(12, dt)); V.pit = mix(V.pit || 0, dash ? 0.30 : 0.05 + sp * 0.06, damp(12, dt)); const mk = Math.max(fx.live, S.phase === 'rise' ? 0.6 : 0);
    const me = HM[S.hero], wear = WEAR[S.hero], mist = clamp(p.mist * 5, 0, 1); V.mist = mix(V.mist || 0, mist, damp(24, dt));
    me.put(p.x, y, p.z, 1.16, yaw, V.pit, V.roll, 0, mk * 0.55 + (dash ? 0.6 : 0), V.pale || 0, dash ? 0.35 : 0, (blink ? 0.35 : 1) * (1 - 0.86 * V.mist)); V.pale = Math.max(0, (V.pale || 0) - dt * 6); dq(p.x, p.z, 1.9, 10, [0.004, 0.005, 0.01], 0, 0.5 * (1 - V.mist * 0.6));
    if (dash) { V.ghostT = (V.ghostT || 0) - dt; if (V.ghostT <= 0) { V.ghostT = 0.028; echoes.push({ x: p.x, z: p.z, yaw, roll: V.roll, t: 0, m: me }); } }
    echoes = echoes.filter((e) => (e.t += dt) < 0.34); echoes.forEach((e) => { const k = e.t / 0.34; (e.m || me).put(e.x, y, e.z, 1.16, e.yaw, 0.3, e.roll, 0, 0, 0, 1 - k * 0.5, (1 - k) * 0.6); });
    const mv = Math.hypot(p.vx, p.vz) * (dash ? 2.4 : 1); if (!o.still && S.hold <= 0) { const n = dash ? 3 : 1; for (let i = 0; i < n; i++) stamp(p.x - p.hx * i * 0.5, p.z - p.hz * i * 0.5, 1.75, (0.55 * mv * fdt) / n + 0.6 * fdt, 0, 1.5 * fdt); }
    if (sp > 0.5 && R() < fdt * 34) { const s = R() < 0.5 ? 1 : -1; puff(p.x - p.hx * 1.4, 0.25, p.z - p.hz * 1.4, rr(0.3, 0.6), -p.hz * s * rr(1, 4) + p.vx * 0.15, rr(0.4, 2), p.hx * s * rr(1, 4) + p.vz * 0.15, 2, [0.72, 0.76, 0.78], rr(0.35, 0.7), { grow: 1.6, a: 0.42, drag: 2 }); }
    if (p.live > 0 && !o.still && R() < dt * 50) { const a = R() * TAU; bolt([p.x, 1.6, p.z], [p.x + Math.cos(a) * 2.2, rr(0.2, 2.6), p.z + Math.sin(a) * 2.2], 0.09, 0.1, GOLD, { k: 3, amp: 0.5, n: 6 }); }
    // scarf and hair, thrown about by the turn
    const c = Math.cos(yaw), s = Math.sin(yaw), at = ([x, h, z]) => { const rx = x * Math.cos(V.roll) - h * Math.sin(V.roll), ry = x * Math.sin(V.roll) + h * Math.cos(V.roll); return [p.x + (rx * c + z * s) * 1.16, y + ry * 1.16, p.z + (-rx * s + z * c - ry * look.lean) * 1.16]; };
    if (dt > 0) { const wx = -p.vx * 3.2 + Math.sin(time * 5) * 14, wz = -p.vz * 3.2 + Math.cos(time * 4.3) * 14; [[at(wear.at[0]), 9], [at(wear.at[1]), 3]].forEach(([a, lift], i) => { const n = Math.max(1, Math.round(Math.min(dt, 0.034) / 0.008)); for (let j = 0; j < n; j++) pull(cloth[i], a[0], a[1], a[2], wx + p.hz * Math.sin(time * 13 + i * 2.4) * 30, lift + Math.sin(time * 9 + i * 2) * 22, wz - p.hx * Math.sin(time * 13 + i * 2.4) * 30, dt / n); }); }
    if (V.mist < 0.5) cloth.forEach((q, i) => silk(q, i ? 0.085 : 0.10, wear.a, i));
    if (S.soul && !o.still) [S.soul].concat(S.soul.more || []).forEach((q) => gift(S, q, fdt, me, dq)); else if (S.soul) me.put(S.soul.x, 1.5, S.soul.z, 0.92, S.soul.yaw, 0.12, 0, 0, 0, 0, 3, 0.7); if (S.realm > 1 && S.phase !== 'rise') for (let i = 0, n = N.has(S, 'three') ? 3 : 1; i < n; i++) bead(S, dt, (i * TAU) / n, i > 0);
    if (S.ghost && S.ghost.on && S.ghost.px !== undefined) { const g = S.ghost, dx = g.x - g.px, dz = g.z - g.pz; if (dx || dz) g.yaw = Math.atan2(dx, dz); (HM[g.hero] || me).put(g.x, 1.1, g.z, 1.16, g.yaw || 0, 0.1, 0, 0, 0, 0, 0.9, 0.62); stamp(g.x, g.z, 1.5, 3.5 * fdt, 0, fdt); if (R() < fdt * 14) puff(g.x, rr(0.6, 2.4), g.z, 0.05, 0, rr(1, 3), 0, 1, GOLD, 0.5, { k: 3 }); }
  }

  /** The spirit at your shoulder: smaller than you, violet and cyan, a little behind the beat. */
  function gift(S, q, fdt, me, dq) {
    const fast = S.soul.out > 0; V.tilt = mix(V.tilt || 0, fast ? 0.7 : 0.12, damp(12, fdt)); me.put(q.x, 1.5 + Math.sin(time * 2.1 + 2) * 0.12, q.z, 0.92, q.yaw, V.tilt, 0, 0, 0, 0, 3, 0.72); dq(q.x, q.z, 1.5, 10, [SOUL[0] * 0.4, SOUL[1] * 0.4, SOUL[2] * 0.4], 0, 0.3); if (R() < fdt * 22) puff(q.x + rr(-0.4, 0.4), rr(0.5, 2.2), q.z + rr(-0.4, 0.4), rr(0.04, 0.08), 0, rr(1, 3), 0, 1, R() < 0.5 ? SOUL : [0.3, 0.8, 1], 0.5, { k: 3 });
  }
  /** The pearl: a dull bead while it fills, a small sun when it's ready. */
  function bead(S, dt, off, more) {
    const p = S.p, q = S.pearl; if (!more) { V.bead = mix(V.bead || 0, q.on ? 1 : q.c ? 0.34 : 0.10, damp(9, dt)); V.orbit = (V.orbit || 0) + dt * (1.6 + V.bead * 1.8); } const k = V.bead, a = V.orbit + (off || 0), x = p.x + Math.cos(a) * 1.75, z = p.z + Math.sin(a) * 1.75, y = 1.45 + Math.sin(a * 0.7) * 0.25;
    puff(x, y, z, 0.18 + k * 0.16, 0, 0, 0, 7, [1, 0.92, 0.7], 0.034, { k: 1.4 + k * 6 }); puff(x, y, z, 0.4 + k * 0.85, 0, 0, 0, 7, GOLD, 0.034, { k: 0.3 + k * 1.5 }); if (k < 0.2) return;
    const n = 9; for (let i = 0; i <= n; i++) { const b = a - (1 - i / n) * (0.5 + k); P[i * 3] = p.x + Math.cos(b) * 1.75; P[i * 3 + 1] = y; P[i * 3 + 2] = p.z + Math.sin(b) * 1.75; } ribbon(glowS, n + 1, (i, u) => 0.11 * u * k, (i, u) => set(GOLD[0] * 2.4 * u * k, GOLD[1] * 2.4 * u * k, GOLD[2] * 2.4 * u * k, 0), 0);
  }
  /** Your ground: a ring, a ring inside it, eight bars like the marks round a compass, and thunder walking about. All of it thin and low, so nothing on it is ever hard to see. */
  const BARS = [7, 3, 5, 1, 6, 2, 4, 0];
  function grounds(S, dt, dq) {
    S.fields.forEach((f, j) => {
      const u = ease(f.t / 0.35), out = clamp((f.T - f.t) / 0.6, 0, 1), r = f.r * u, k = out * (0.8 + fx.charge * 0.5), s = j % 2 ? -1 : 1, c = [1, 0.70, 0.26], y = 0.42; dq(f.x, f.z, r, 10, [0.55, 0.32, 0.07], 0, 0.20 * out);
      arc(f.x, y, f.z, r, 0, TAU, 0.10, c, 1.5 * k, glowS, 0.12); arc(f.x, y, f.z, r * 0.94, 0, TAU, 0.03, c, 1.1 * k, glowS, 0.05); arc(f.x, y, f.z, r * 0.46, 0, TAU, 0.035, c, 0.6 * k, glowS, 0.05);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + time * 0.16 * s; for (let h = 0; h < 3; h++) { const R0 = r * (0.70 + h * 0.055), w = 0.24; if ((BARS[i] >> h) & 1) arc(f.x, y, f.z, R0, a - w, a + w, 0.055, c, 1.0 * k, glowS, 0.08); else { arc(f.x, y, f.z, R0, a - w, a - 0.05, 0.055, c, 1.0 * k, glowS, 0.08); arc(f.x, y, f.z, R0, a + 0.05, a + w, 0.055, c, 1.0 * k, glowS, 0.08); } } }
      if (R() < dt * 7) { const a = R() * TAU, b = a + rr(0.3, 0.8), q = r * rr(0.5, 1); bolt([f.x + Math.cos(a) * q, 0.5, f.z + Math.sin(a) * q], [f.x + Math.cos(b) * q, 0.5, f.z + Math.sin(b) * q], 0.05, 0.16, GOLD, { k: 2, amp: 0.5, n: 7 }); }
    });
    if (S.phase === 'trib' && S.eye) { // the eye of the last storm, and how long until it opens again
      const e = S.eye, left = clamp((e.nx - S.beat) / 11, 0, 1), k = 0.5 + (1 - left) * 1.2, c = [1, 0.66, 0.30]; dq(e.x, e.z, 4.2, 10, [0.30, 0.10, 0.02], 0, 0.45); for (let i = 0; i < 3; i++) { const a = time * (0.9 + i * 0.5) * (i % 2 ? -1 : 1) + i; arc(e.x, 0.45, e.z, 1.2 + i * 1.0, a, a + 4.4 - i * 0.5, 0.09 - i * 0.015, c, 1.2 * k, glowS, 0.1); } arc(e.x, 0.45, e.z, 4.2, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - left), 0.12, [1, 0.3, 0.12], 1.8 * k, glowS, 0.1);
    }
  }
  /** On the way up for good: a pillar of light, rings that climb with you, and the clouds drawing back. */
  function ascend(S, dt) {
    const p = S.p, t = V.up, h = lifted(), k = clamp(t / 0.7, 0, 1), F = V.fall, GOLD = F ? GORE : [1.0, 0.66, 0.20], dy = F ? [2.4, 0.16, 0.10] : [1.6, 1.2, 0.62]; [[3.4, 0.09], [1.5, 0.16], [0.5, 0.26]].forEach(([w, a]) => { P[0] = p.x; P[1] = -6; P[2] = p.z; P[3] = p.x; P[4] = 30 + h; P[5] = p.z; P[6] = p.x; P[7] = 90; P[8] = p.z; ribbon(glowS, 3, () => w * k * (1 + 0.06 * Math.sin(time * 9)), (i) => { const b = a * k * (1 - i * 0.3); set(b * dy[0], b * dy[1], b * dy[2], 0); }, 1); }); if (F && R() < dt * 16) { const a = R() * TAU, r = rr(7, 22); bolt([p.x + Math.cos(a) * r, rr(0, 26), p.z + Math.sin(a) * r], [p.x, 1.6 + h, p.z], 0.34, 0.26, GORE, { k: 5, amp: 2, n: 16, forks: 2 }); }
    for (let i = 0; i < 5; i++) { const u = ((t * 0.55 + i / 5) % 1), y = 0.6 + u * (6 + h), r = 1.6 + u * 3.4; arc(p.x, y, p.z, r, 0, TAU, 0.10 * (1 - u) + 0.02, GOLD, 3 * (1 - u) * k, glowS, 0); }
    if (R() < dt * 90) { const a = R() * TAU, r = rr(0.8, 7); puff(p.x + Math.cos(a) * r, rr(0, 3) + h * rr(0, 1), p.z + Math.sin(a) * r, rr(0.05, 0.13), 0, rr(6, 18), 0, 1, R() < 0.3 ? WHITE : GOLD, rr(0.5, 1.1), { k: 4 }); }
    const R0 = 3 + t * 11; for (let i = 0; i < 7; i++) { const a = R() * TAU, r = R0 * Math.sqrt(R()); stamp(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 5, 3.2 * dt * 7, 0, 0.5 * dt); } if (t > 3.5) { fx.fade = Math.max(fx.fade, clamp((t - 3.5) / 0.7, 0, 1)); fx.fadeC = F ? [0.10, 0.0, 0.01] : [1, 0.95, 0.84]; }
  }

  /** The shadow you left, the bell over your head, petals, and a sword on its way home. */
  function arts(S, dt, fdt, dq) {
    const p = S.p, q = S.shade; V.edge = V.edge || [];
    if (q) {
      const al = clamp((8 - q.t) * 1.5, 0, 1), y = 1.12 + Math.sin(time * 2.7 + 1) * 0.07; HM.shade.put(q.x, y, q.z, 1.16, q.yaw, 0.05, 0, 0, 0, clamp(0.6 - q.t * 4, 0, 1), -0.94, 0.80 * al); dq(q.x, q.z, 1.9, 10, [0.004, 0.003, 0.012], 0, 0.5 * al); if (R() < fdt * 16) puff(q.x + rr(-0.5, 0.5), rr(0.2, 2.2), q.z + rr(-0.5, 0.5), rr(0.3, 0.7), rr(-0.6, 0.6), rr(0.4, 1.6), rr(-0.6, 0.6), 6, [0.03, 0.012, 0.075], 0.7, { grow: 0.9 });
      if (q.lure > 0) { const n = 3; for (let i = 0; i < n; i++) { const a = (i / n) * TAU - time * 2.2; arc(q.x, 0.45, q.z, 1.7, a, a + 1.3, 0.05, DUSK, 1.6, topS, 0.1); } }
      const k = N.k(S); if (k === 'go') { // step back along this
        const j = S.join, c = j ? GOLD : DUSK, dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1, f = j ? 2.6 : 1.0; if (j && j.P.length > 6) floor(tris(j.P.filter((_, i) => i % 3 === 0 || i === j.P.length - 1)), GOLD, 0.10, 0.07, 1, p.x, p.z);
        for (let s = 1.4 + ((time * 9) % 1.3); s < L - 1; s += 1.3) { P[0] = p.x + (dx / L) * s; P[1] = 0.72; P[2] = p.z + (dz / L) * s; P[3] = p.x + (dx / L) * (s + 0.7); P[4] = 0.72; P[5] = p.z + (dz / L) * (s + 0.7); ribbon(topS, 2, () => (j ? 0.12 : 0.07), () => set(c[0] * f, c[1] * f, c[2] * f, 0.1), 0, true); }
      }
    }
    if (p.mist > 0 && R() < dt * 90) petals(p.x, p.z, 2, 3, p.vx * 0.3, p.vz * 0.3);
    // bells
    V.ring = Math.max(0, (V.ring || 0) - dt * 4); const jx = V.ring * Math.sin(time * 70) * 0.06; let d = V.dome || 0; d += ((p.dome > 0 ? 1 : 0) - d) * damp(p.dome > 0 ? 18 : 9, dt); V.dome = d;
    if (d > 0.03) { const last = p.dome > 0 && p.dome < 0.7 && Math.sin(time * 34) > 0 ? 0.5 : 1; const by = 0.25 + (1 - d) * 5, gl0 = 1.5 * d * last * (1 + V.ring); MS.bell.put(p.x + jx, by, p.z, 1.75, time * 0.9, 0, jx, 0, 0.5 + V.ring, V.ring * 0.4, 1.9, (0.42 + V.ring * 0.3) * d * last); [[0.05, 1.75], [0.63, 1.60], [1.65, 1.42], [2.66, 1.28], [3.45, 0.84]].forEach(([h, r], i) => arc(p.x + jx, by + h, p.z, r, 0, TAU, i ? 0.035 : 0.07, GOLD, gl0 * (i ? 1 : 1.6), topS, 0.1)); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + time * 1.4; arc(p.x, 0.5, p.z, 2.1, a, a + 1.2, 0.08, GOLD, 2.2 * d * last, topS, 0.1); } }
    const b = V.bell; if (b) { b.t += dt; if (b.t > 0.5) V.bell = null; else { const u = clamp(b.t / 0.055, 0, 1), o = clamp((b.t - 0.27) / 0.23, 0, 1); MS.bell.put(p.x + jx, 0.62 + (1 - u) * 3.6 + o * o * 4, p.z, 1.36, b.t * 0.5, 0, jx * 1.5, 0, V.ring * 1.4, u < 1 ? 0.3 : V.ring * 0.5, 0, (1 - o) * 0.94); } }
    // the sword on your line
    const w = S.blade, E = V.edge; if (!w) { if (E.length) E.splice(0, 2); } else {
      const yaw = Math.atan2(w.dx, w.dz), home = w.home > 0, n = Math.min(5, w.pass * 2 - 1); if (!home) { E.push(w.x, w.z); if (E.length > 34) E.splice(0, E.length - 44); light(1, w.x, 1.6, w.z, 1.6, WHITE); if (R() < 0.7) spark(w.x, 1, w.z, 2, 9, WHITE, 4); stamp(w.x, w.z, 1.6, 0.8, 0, 0.8); } else if (E.length) E.splice(0, 4);
      for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.62, bk = Math.abs(o) * 0.8, x = w.x - Math.cos(yaw) * -o - Math.sin(yaw) * bk, z = w.z - Math.sin(yaw) * o - Math.cos(yaw) * bk; if (home) MS.sword.put(p.x + Math.cos(time * 3 + i * 1.3) * 1.3, 2.3, p.z + Math.sin(time * 3 + i * 1.3) * 1.3, 1.3, time * 14, -Math.PI / 2, 0, i, 1, 0.4, 0, 1); else MS.sword.put(x, 1.1, z, 2.7, yaw, -Math.PI / 2, time * 0, i, 1, 0.15, 0, 1); }
    }
    if (E.length > 5) { const n = E.length / 2; for (let i = 0; i < n; i++) { P[i * 3] = E[i * 2]; P[i * 3 + 1] = 1; P[i * 3 + 2] = E[i * 2 + 1]; } const wd = w ? 0.5 + w.pass * 0.24 : 0.5; ribbon(topS, n, (i, k) => wd * k, (i, k) => set(2.2 * k, 2.4 * k, 2.8 * k, 0), 0, true); }
  }

  function trails(S, dt) {
    const Tq = S.trail, c = lineC(S), ch = fx.charge, n = Math.min(Tq.length, 700), fl = 0.85 + 0.15 * Math.sin(time * 40), lit = 0.65 + ch * 2.1 * fl, p = S.p;
    if (n > 1) {
      for (let i = 0; i < n; i++) { const q = Tq[i]; P[i * 3] = q.x; P[i * 3 + 1] = 0.92; P[i * 3 + 2] = q.z; } P[(n - 1) * 3] = p.x; P[(n - 1) * 3 + 2] = p.z; const hot = [mix(c[0], 1, ch * 0.5), mix(c[1], 0.93, ch * 0.4), mix(c[2], 0.75, ch * 0.4)];
      const by = (i) => 0.30 + 0.70 * Math.min(1, (n - 1 - i) / 11), w = (i, k) => (Tq[i].d === 2 ? 0.42 : Tq[i].d ? 0.95 : 0.60) * Math.min(1, k * 5 + 0.05) * (1 + ch * 0.25); ribbon(glowS, n, w, (i, k) => { const a = Math.min(1, k * 4) * lit * by(i); set(hot[0] * a, hot[1] * a, hot[2] * a, 0.18); }, 1, true); ribbon(glowS, n, (i, k) => 0.16 * Math.min(1, k * 6), (i, k) => { const a = Math.min(1, k * 4) * (0.8 + ch * 1.8) * by(i); set(hot[0] * a, hot[1] * a, hot[2] * a, 0); }, 0, true);
      for (let i = Tq.length % 3; i < Tq.length; i += 3) stamp(Tq[i].x, Tq[i].z, 1.9, 0.25 * dt, 0, (0.4 + ch * 1.5) * 2.2 * dt);
      if (ch > 0.25 && R() < dt * 60 * ch && n > 12) { const i = Math.floor(R() * (n - 9)), a = Tq[i], b = Tq[i + 4 + Math.floor(R() * 4)]; bolt([a.x, 1, a.z], [b.x, 1, b.z], 0.08, 0.09, c, { k: 2.6, amp: 0.8, n: 6 }); }
    }
    const O = S.soul && S.soul.trail; if (O && O.length > 1) { const m = Math.min(O.length, 260); for (let i = 0; i < m; i++) { const q = O[O.length - m + i]; P[i * 3] = q.x; P[i * 3 + 1] = 1.02; P[i * 3 + 2] = q.z; } ribbon(glowS, m, (i, k) => 0.20 * Math.min(1, k * 5), (i, k) => { const a = Math.min(1, k * 4) * (0.9 + ch * 1.9); set(SOUL[0] * a, SOUL[1] * a, SOUL[2] * a, 0.10); }, 1, true); ribbon(glowS, m, () => 0.035, (i, k) => { const a = Math.min(1, k * 4) * (1.1 + ch * 1.6); set(0.75 * a, 0.62 * a, 1.2 * a, 0); }, 0, true); }
    const g = S.ghost; if (g && g.trail.length > 1) { const m = Math.min(g.trail.length, 400); for (let i = 0; i < m; i++) { const q = g.trail[g.trail.length - m + i]; P[i * 3] = q.x; P[i * 3 + 1] = 0.9; P[i * 3 + 2] = q.z; } ribbon(glowS, m, (i, k) => 0.5 * Math.min(1, k * 5), (i, k) => { const a = Math.min(1, k * 4) * (0.5 + ch * 1.5); set(GOLD[0] * a, GOLD[1] * a, GOLD[2] * a, 0.12); }, 1, true); }
  }

  function floor(tri, c, a, op, sc, cx, cz) { for (let i = 0; i + 2 < tri.length; i += 3) { if (glowS.n >= glowS.cap) return; glowS.n++; for (const j of [0, 1, 2, 2]) { const q = tri[i + j]; glowS.v(cx + (q[0] - cx) * sc, 0.55, cz + (q[1] - cz) * sc, 0, 0, 3, c[0] * a, c[1] * a, c[2] * a, op); } } }
  function rings(S, dt, fdt) {
    const q = S.read && S.read.loop; // not a ring yet, but the bolt would make it one
    if (q && !S.dis && q.n) {
      const E = q.P.filter((_, i) => i % 3 === 0 || i === q.P.length - 1), a = q.P[0], p = S.p, dx = a[0] - p.x, dz = a[1] - p.z, L = Math.hypot(dx, dz) || 1, k = 0.35 + fx.charge * 1.1; floor(tris(E), GOLD, 0.07 + fx.charge * 0.16, 0.06, 1, q.x, q.z);
      for (let s = (time * 5) % 0.9; s < L; s += 0.9) { const u = s / L, v = Math.min(1, (s + 0.5) / L); P[0] = p.x + dx * u; P[1] = 0.75; P[2] = p.z + dz * u; P[3] = p.x + dx * v; P[4] = 0.75; P[5] = p.z + dz * v; ribbon(topS, 2, () => 0.10, () => set(GOLD[0] * k * 2, GOLD[1] * k * 2, GOLD[2] * k * 2, 0.1), 0, true); }
      S.foes.forEach((f) => { if (f.near && !f.sigs) arc(f.x, 0.4, f.z, f.r * 1.9, 0, TAU, 0.07, GOLD, 0.8 + k, topS, 0.1); });
    }
    S.loops.forEach((L) => {
      if (!L.v) return; L.v.t += dt; const t = L.v.t, k = ease(t / 0.22), pop = Math.exp(-t * 7); floor(L.v.tri, GOLD, (0.30 + pop * 1.6 + fx.charge * 0.7) * k, 0.22, 1, L.x, L.z);
      const n = Math.min(L.P.length, 380); for (let i = 0; i <= n; i++) { const q = L.P[i % n]; P[i * 3] = q[0]; P[i * 3 + 1] = 0.7; P[i * 3 + 2] = q[1]; } ribbon(topS, n + 1, () => 0.20 + pop * 0.5, () => { const a = 1 + pop * 3 + fx.charge * 1.6; set(GOLD[0] * a, GOLD[1] * a, GOLD[2] * a, 0); }, 0, true);
      L.v.sw.forEach((s, i) => { const u = clamp((t - s.d) / 0.16, 0, 1); if (u <= 0) return; if (u >= 1 && !s.hit) { s.hit = 1; spark(s.x, 0.6, s.z, 5, 8, GOLD, 4); stamp(s.x, s.z, 1.3, 0.8, 0, 1.6); if (V.onSword) V.onSword(i); } const h = 1.55 + (1 - u * u) * 11 + (u >= 1 ? Math.sin(time * 4 + i) * 0.12 : 0); MS.sword.put(s.x, h, s.z, 1.5, i * 1.3 + time * (u >= 1 ? 1.4 : 0), 0, 0, i, 0.4 + pop, u < 1 ? 0.5 : 0, 0, 1); });
    });
    flats = flats.filter((f) => (f.t += fdt) < 0.6); flats.forEach((f) => { const k = f.t / 0.6; floor(f.v.tri, [1, 0.70, 0.28], 1.9 * (1 - k) * (1 - k), 0.1, 1 + k * 0.05, f.L.x, f.L.z); f.v.sw.forEach((s, i) => MS.sword.put(s.x, 1.55 + k * k * 9, s.z, 1.5, i * 1.3 + time * 9, 0, 0, i, 1, 0, 0.2, 1 - k)); });
  }

  /** What your line already spells: branches at the corners, a spear ahead of you, a blast where you crossed. */
  function reading(S, dt, dq) {
    S.seeds.forEach((q) => { const c = KC.fork, k = Math.min(1, q.t * 4); dq(q.x, q.z, 1.5 + Math.sin(time * 5 + q.x) * 0.15, 10, c, 0, 0.5 * k); arc(q.x, 0.5, q.z, 0.9, time * 2, time * 2 + 4.4, 0.05, c, 2.4 * k, topS, 0.1); if (R() < dt * 9) bolt([q.x + rr(-0.8, 0.8), 0.4, q.z + rr(-0.8, 0.8)], [q.x + rr(-0.8, 0.8), 1.3, q.z + rr(-0.8, 0.8)], 0.06, 0.1, c, { k: 3, amp: 0.4, n: 5 }); });
    if (S.guide) guide(S, dt); const r = S.read; if (!r || S.dis || S.tut) return; const ch = fx.charge, p = S.p;
    if (S.pen.corners.length === 1) { const c = S.pen.corners[0]; arc(c.x, 0.7, c.z, 0.75, time * 5, time * 5 + 3.6, 0.07, KC.fork, 1.4, topS, 0.1); }
    r.forks.forEach((c, i) => { const k = KC.fork; arc(c.x, 0.7, c.z, 0.95, time * 5 + i, time * 5 + i + 4.6, 0.09, k, 2 + ch * 3, topS, 0.1); c.to.forEach((f, j) => { const n = crooked(c.x, 0.9, c.z, f.x, 1, f.z, 0.55, 8, (i * 0.31 + j * 0.17 + Math.floor(time * 14) * 0.077) % 1), a = 0.34 + ch * 1.5; ribbon(topS, n, () => 0.035 + ch * 0.035, () => set(k[0] * a * 2, k[1] * a * 2, k[2] * a * 2, 0), 0); arc(f.x, 0.4, f.z, f.r * 1.55, 0, TAU, 0.05, k, 0.6 + ch * 1.4, topS, 0.1); }); });
    if (r.lance) { const c = KC.lance, L = r.lance; L.B.forEach((b, bi) => { const main = bi === 0 ? 1 : 0.6; [-1, 1].forEach((s) => { const n = 12; for (let i = 0; i <= n; i++) { const u = (i / n) * L.len; P[i * 3] = b.x + b.dx * u - b.dz * L.w * s * 0.8; P[i * 3 + 1] = 0.7; P[i * 3 + 2] = b.z + b.dz * u + b.dx * L.w * s * 0.8; } ribbon(topS, n + 1, () => 0.05 + ch * 0.05, (i, u) => { const a = (1 - u) * (0.7 + ch * 2) * main; set(c[0] * a * 1.6, c[1] * a * 1.6, c[2] * a * 1.6, 0); }, 0, true); }); for (let d = (time * 26) % 3.6; d < L.len; d += 3.6) { const a = (1 - d / L.len) * (0.8 + ch * 2.2) * main, w = L.w * 0.62; [-1, 1].forEach((s) => { P[0] = b.x + b.dx * (d + 0.9); P[1] = 0.7; P[2] = b.z + b.dz * (d + 0.9); P[3] = b.x + b.dx * d - b.dz * w * s; P[4] = 0.7; P[5] = b.z + b.dz * d + b.dx * w * s; ribbon(topS, 2, () => 0.10, () => set(c[0] * a * 2, c[1] * a * 2, c[2] * a * 2, 0), 0, true); }); } }); }
    if (r.eight) { const c = KC.eight, E = r.eight, k = 1.1 + ch * 2.6; dq(E.x, E.z, E.r, 10, c, 0, 0.10 + ch * 0.16); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 - time * 1.6; arc(E.x, 0.7, E.z, E.r, a, a + TAU / 8 - 0.22, 0.10, c, k, topS, 0.1); } for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 - time * 3.4, n = 12; for (let j = 0; j <= n; j++) { const u = j / n, q = E.r * (0.12 + 0.85 * u), b = a - u * 1.5; P[j * 3] = E.x + Math.cos(b) * q; P[j * 3 + 1] = 0.7; P[j * 3 + 2] = E.z + Math.sin(b) * q; } ribbon(topS, n + 1, (j, u) => 0.07 * (1 - u) + 0.02, (j, u) => set(c[0] * k * (1 - u), c[1] * k * (1 - u), c[2] * k * (1 - u), 0), 0, true); } }
  }
  /** The first time you meet a shape, the clouds show you how it goes. */
  function guide(S, dt) {
    const f = S.guide, k = f.sigs.find((q) => !S.known.includes(q)); if (!k) return; const p = S.p, c = KC[k], dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz) || 1; V.gd = V.gd && V.gd.f === f && V.gd.k === k ? V.gd : { f, k, a: Math.atan2(dz, dx), t: 0 }; const g = V.gd; let da = Math.atan2(dz, dx) - g.a; da -= Math.round(da / TAU) * TAU; g.a += da * damp(d > 9 ? 2 : 0.3, dt); g.t += dt; const u = Math.cos(g.a), w = Math.sin(g.a), Q = [];
    const at = (a, b) => Q.push([f.x + u * a - w * b, f.z + w * a + u * b]);
    if (k === 'ring') for (let i = 0; i <= 44; i++) { const a = Math.PI + (i / 44) * TAU; at(Math.cos(a) * 5.4, Math.sin(a) * 5.4); }
    else if (k === 'lance') for (let i = 0; i <= 30; i++) at(-19 + i * 0.52, 0);
    else if (k === 'fork') { const Z = [[-8.6, -5.2], [-8.6, 4.4], [-4.2, -4.4], [-4.2, 5.2]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) at(Z[i][0] + (Z[i + 1][0] - Z[i][0]) * (j / 14), Z[i][1] + (Z[i + 1][1] - Z[i][1]) * (j / 14)); at(-4.2, 5.2); }
    else for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU * 2, r = 3.0, one = a < TAU; at(-6.4 + Math.sin(a) * r, one ? (1 - Math.cos(a)) * r : -(1 - Math.cos(a)) * r); }
    const n = Q.length - 1, head = ((g.t / 1.7) % 1.25) * n, on = 0.75; for (let i = 0; i < n; i++) { const near = Math.max(0, 1 - Math.abs(head - i) / 7) * (i <= head ? 1 : 0); if (i % 2 && !near) continue; const a = on + near * 5; P[0] = Q[i][0]; P[1] = 0.72; P[2] = Q[i][1]; P[3] = Q[i + 1][0]; P[4] = 0.72; P[5] = Q[i + 1][1]; ribbon(topS, 2, () => 0.12 + near * 0.12, () => set(c[0] * a, c[1] * a, c[2] * a, 0.12), 0, true); }
    if (head < n) { const i = Math.floor(head); puff(Q[i][0], 0.9, Q[i][1], 0.55, 0, 0, 0, 7, c, 0.05, { k: 3.4 }); }
  }

  /* ---------------- what the higher realms bring with them ----------------- */
  let pillars = [], drops = [], palms = [], trigs = [], wings = []; V.gone = [];
  const beamUp = (B, x, z, y0, y1, w, c, k) => { P[0] = x; P[1] = y0; P[2] = z; P[3] = x; P[4] = (y0 + y1) / 2; P[5] = z - 0.5; P[6] = x; P[7] = y1; P[8] = z - 1; ribbon(B, 3, () => w, (i) => { const b = k * (1 - i * 0.5); set(c[0] * b, c[1] * b, c[2] * b, 0); }, 1); };
  /** Light coming down, or going up, for a while. */
  function pillar(x, z, c, life, w, mine) { if (pillars.length < 24) pillars.push({ x, z, c, life, w, t: 0, mine }); }
  /** Where drum i of n hangs: an arch over the far side of the storm. */
  function drumAt(S, i) { const n = S.folds.n, c = V.arch || S.p, u = n > 1 ? i / (n - 1) : 0.5, a = Math.PI * (1.06 - 1.12 * u), r = 15.5; return [c.x + Math.cos(a) * r, 2.6 + Math.sin(a) * 2.2 + Math.sin(time * 1.7 + i) * 0.2, c.z - 1.5 - Math.sin(a) * r * 0.74, -Math.cos(a) * 0.9]; }

  function relics(S, dt, fdt, dq) {
    const p = S.p, me = HM[S.hero]; pillars = pillars.filter((q) => (q.t += fdt) < q.life); pillars.forEach((q) => { const u = q.t / q.life, k = Math.min(1, q.t * 9) * (1 - u), x = q.mine ? p.x : q.x, z = q.mine ? p.z : q.z; beamUp(topS, x, z, -2, 46, q.w * (0.6 + 0.6 * (1 - u)), q.c, 0.34 * k); beamUp(topS, x, z, -2, 46, q.w * 0.28, WHITE, 0.5 * k); if (R() < fdt * 40) { const a = R() * TAU, r = q.w * rr(0.4, 1.6); puff(x + Math.cos(a) * r, rr(0, 2), z + Math.sin(a) * r, rr(0.04, 0.10), 0, rr(6, 15), 0, 1, R() < 0.3 ? WHITE : q.c, rr(0.4, 0.9), { k: 4 }); } });
    // treasures: a light you can see from a long way off
    if (S.gems) S.gems.L.forEach((g) => { const m = MS['gem_' + g.k], c = GEMC[g.k], u = ease(g.t / 0.6), hop = g.run ? Math.abs(Math.sin(g.t * 11)) * 0.7 : 0, near = clamp(1 - Math.hypot(g.x - p.x, g.z - p.z) / 12, 0, 1); m.put(g.x, 1.55 + Math.sin(time * 2 + g.x) * 0.2 + hop + (1 - u) * 14, g.z, 1.5, g.k === 'ginseng' ? g.yaw : time * 0.9, g.run ? 0.35 : 0, g.run ? Math.sin(g.t * 22) * 0.25 : 0, g.a, 0.3 + near * 0.5, 0, 0, 1); dq(g.x, g.z, 3.4, 10, c, 0, 0.36 + near * 0.3); beamUp(glowS, g.x, g.z, 0, 24, 1.5, c, 0.16 * u); beamUp(glowS, g.x, g.z, 0, 24, 0.32, c, 0.5 * u); for (let i = 0; i < 2; i++) { const a = time * (i ? -1.1 : 1.5); arc(g.x, 0.5, g.z, 1.9 + i * 0.5, a, a + 4.2, 0.06, c, 1.5 + near * 2, topS, 0.1); } if (R() < fdt * 14) { const a = R() * TAU; puff(g.x + Math.cos(a) * 1.4, rr(0.3, 2.6), g.z + Math.sin(a) * 1.4, rr(0.03, 0.08), 0, rr(1, 3), 0, 1, c, 0.8, { k: 4 }); } });
    // a manual, open, with its grade for a colour
    if (S.book) { const b = S.book, c = b.dark ? GORE : TIER[Math.floor(b.rank / 3)], u = ease(b.t / 0.7), left = 24 - b.t, bl = left < 5 && Math.sin(time * 12) > 0.2 ? 0.35 : 1; MS.tome.put(b.x, 2.0 + Math.sin(time * 1.8) * 0.25 + (1 - u) * 16, b.z, 1.9, time * 0.7, 0.55, 0, 0, 0.5, 0, 0, bl); dq(b.x, b.z, 3.6, 10, c, 0, 0.42 * bl); beamUp(glowS, b.x, b.z, 0, 26, 1.7, c, 0.2 * u * bl); beamUp(glowS, b.x, b.z, 0, 26, 0.3, b.dark ? RED : WHITE, 0.55 * u * bl); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + time * 0.8; arc(b.x, 0.5, b.z, 2.3, a, a + 0.62, 0.10, c, 2.2 * bl, topS, 0.1); } if (R() < fdt * 16) puff(b.x + rr(-1, 1), 2.2, b.z + rr(-1, 1), rr(0.10, 0.2), rr(-1, 1), rr(1.5, 4), rr(-1, 1), b.dark ? 6 : 5, b.dark ? [0.3, 0.01, 0.02] : [0.95, 0.88, 0.7], 0.9, { spin: rr(-6, 6), a: 0.9 }); }
    // demons of your own
    S.kin.forEach((q) => { const u = ease((q.t || 0) / 0.35); MS.mo.put(q.x, 0.35 + Math.sin(time * 4 + q.i) * 0.12, q.z, 1.12 * (0.4 + 0.6 * u), q.yaw, 0.2, 0, q.i, 0.2, 1 - u, 0, u); dq(q.x, q.z, 1.7, 10, [0.45, 0.02, 0.03], 0, 0.5); arc(q.x, 0.45, q.z, 1.05, time * 3, time * 3 + 3.6, 0.05, GORE, 1.6, topS, 0.1); });
    // the giant: gold, see-through, and only its hand is real
    if (S.titan) { const q = S.titan, u = clamp(q.t / q.T, 0, 1), o = clamp((q.t - q.T) / 0.7, 0, 1), k = Math.min(1, q.t * 5) * (1 - o); me.put(q.x, 0.2, q.z - 7.5, 6.2, 0, 0.30 * u + 0.12 * o, 0, 0, 0.5, u >= 1 ? 0.5 * (1 - o) : 0, 1.9, 0.40 * k); MS.zhang.put(q.x, 0.2 + (1 - u * u) * 7, q.z, q.r * 0.5, 0.3, 0, 0, 0, 0.4, u >= 1 ? 0.2 * (1 - o) : 0.1, 1.9, (0.12 + 0.6 * u * u * u) * k); dq(q.x, q.z, q.r, 12, [1.5, 1.0, 0.3], 0, u, 0.5); }
    palms = palms.filter((q) => (q.t += fdt) < 0.6); palms.forEach((q) => { const u = clamp(q.t / 0.2, 0, 1), o = clamp((q.t - 0.28) / 0.3, 0, 1); MS.zhang.put(q.x, 0.2 + (1 - u * u) * 6.5, q.z, q.r * 0.42, q.a, 0, 0, 0, 0.3, 0, 0, Math.min(1 - o, 0.25 + u * 0.75)); });
    // your own likeness, behind you, while the bolt is on its way
    if (N.has(S, 'giant') && S.phase !== 'rise' && !S.titan) { V.idol = mix(V.idol || 0, 0.10 + fx.charge * 0.24 + fx.live * 0.2, damp(6, dt)); me.put(p.x, 0.1, p.z - 5.2, 4.2, Math.atan2(p.hx, p.hz) * 0.25, 0, 0, 1, 0.4, 0, 1.9, V.idol); }
    // rifts: the light goes in and doesn't come out
    S.rifts.forEach((q) => { const u = clamp(q.t / q.T, 0, 1), r = S.stat.riftR, k = Math.min(1, q.t * 5), c = [0.55, 0.22, 1]; dq(q.x, q.z, r * 0.55 * k, 11 - 1, [0.0, 0.0, 0.0], 0, 0.9); for (let i = 0; i < 6; i++) { const a0 = (i / 6) * TAU - time * (3 + u * 5); for (let j = 0; j <= 14; j++) { const v = j / 14, a = a0 + v * 2.6, d = r * k * (1 - v) + 0.5; P[j * 3] = q.x + Math.cos(a) * d; P[j * 3 + 1] = 0.6 + v * 0.3; P[j * 3 + 2] = q.z + Math.sin(a) * d; } ribbon(glowS, 15, (n, v) => 0.30 * v * (1 - v * 0.5), (n, v) => set(c[0] * 2.4 * v, c[1] * 2.4 * v, c[2] * 2.4 * v, 0), 1, true); } arc(q.x, 0.7, q.z, 0.8 + 0.5 * u, 0, TAU, 0.16, WHITE, 2 + u * 3, topS, 0.1); if (R() < fdt * 40) { const a = R() * TAU, d = r * rr(0.6, 1); puff(q.x + Math.cos(a) * d, rr(0.4, 1.4), q.z + Math.sin(a) * d, rr(0.05, 0.12), -Math.cos(a) * d * 2.4, 0, -Math.sin(a) * d * 2.4, 1, c, 0.4, { k: 3 }); } });
    // a dragon made of nothing but lightning
    if (S.dragon) { const D = S.dragon, L = D.P, n = Math.min(60, L.length / 2); if (n > 3) { const yaw = Math.atan2(D.dx, D.dz), lay = (w, c, k, B, st) => { for (let i = 0; i < n; i++) { const j = L.length - 2 * (n - i), v = i / n, s = Math.sin(v * 11 - time * 15) * 0.9 * (1 - v * 0.7); P[i * 3] = L[j] - D.dz * s; P[i * 3 + 1] = 2.1 + Math.sin(v * 9 - time * 11) * 0.8; P[i * 3 + 2] = L[j + 1] + D.dx * s; } ribbon(B, n, (i, v) => w * (0.15 + 0.85 * Math.pow(v, 0.6)), (i, v) => set(c[0] * k * v, c[1] * k * v, c[2] * k * v, 0), st, false); }; lay(1.5, KC.lance, 1.2, glowS, 1); lay(0.55, KC.lance, 4, topS, 0); lay(0.2, WHITE, 4, topS, 0); const hx = D.x, hz = D.z, s = Math.sin(yaw), c = Math.cos(yaw); [-1, 1].forEach((q) => { [[2.0, 1.5, 2.2], [1.0, 2.2, 1.2], [-1.2, 0.8, 0.6]].forEach(([f, w, h]) => bolt([hx, 2.3, hz], [hx + s * f + c * q * w, 2.3 + h * 0.6, hz + c * f - s * q * w], 0.20, 0.05, KC.lance, { k: 5, amp: 0.12, n: 5 })); }); puff(hx, 2.2, hz, 1.7, 0, 0, 0, 7, KC.lance, 0.06, { k: 3 }); light(1, hx, 3, hz, 4, KC.lance); if (R() < 0.8) spark(hx, 1.4, hz, 3, 12, KC.lance, 5); stamp(hx, hz, 2.4, 1.1, 0, 1); } }
    // a river of what they had left
    if (S.river) { const Q = S.river, L = Q.P, n = Math.min(L.length, 220), k = Math.min(1, Q.t * 4) * clamp((Q.T - Q.t) / 0.7, 0, 1), lay = (w, c, g) => { for (let i = 0; i < n; i++) { const q = L[L.length - n + i]; P[i * 3] = q[0]; P[i * 3 + 1] = 0.5; P[i * 3 + 2] = q[1]; } if (n > 1) ribbon(glowS, n, (i, v) => w * (0.75 + 0.25 * Math.sin(i * 0.5 - time * 9)) * Math.min(1, v * 6, (1 - v) * 6 + 0.2), () => set(c[0] * g * k, c[1] * g * k, c[2] * g * k, 0.55 * k), 0, true); }; lay(1.7, [0.34, 0.0, 0.01], 1); lay(0.9, [0.8, 0.03, 0.03], 1); lay(0.22, [1, 0.35, 0.2], 1.6); if (n && R() < fdt * 50) { const q = L[Math.floor(R() * L.length)]; puff(q[0] + rr(-1, 1), 0.5, q[1] + rr(-1, 1), rr(0.10, 0.22), 0, rr(2, 6), 0, 0, [0.5, 0.01, 0.015], 0.8, { g: 12 }); } }
    // yin and yang, turning, on ground that's yours
    S.fields.forEach((f) => { if (!f.tai) return; const u = ease(f.t / 0.35), o = clamp((f.T - f.t) / 0.6, 0, 1), r = f.r * u * 0.9, a = time * 1.6, L = [], D = []; for (let s = 0; s < 2; s++) { const T = s ? D : L, q = a + s * Math.PI, pt = (x, y) => [f.x + (Math.cos(q) * x - Math.sin(q) * y) * r, f.z + (Math.sin(q) * x + Math.cos(q) * y) * r], B = []; for (let i = 0; i <= 18; i++) { const b = -Math.PI / 2 + (i / 18) * Math.PI; B.push(pt(Math.cos(b), Math.sin(b))); } const E = []; for (let i = 0; i <= 18; i++) { const y = -1 + (i / 18) * 2, x = y < 0 ? Math.sqrt(Math.max(0, 0.25 - (y + 0.5) * (y + 0.5))) : -Math.sqrt(Math.max(0, 0.25 - (y - 0.5) * (y - 0.5))); E.push(pt(x, y)); } for (let i = 0; i < 18; i++) T.push(B[i], B[i + 1], E[i], E[i], B[i + 1], E[i + 1]); } floor(L, [1.0, 0.92, 0.75], 0.42 * o, 0.2, 1, f.x, f.z); floor(D, [0.03, 0.03, 0.10], 1.0 * o, 0.62 * o, 1, f.x, f.z); [0, 1].forEach((s) => { const q = a + (s ? 1.5 : 0.5) * Math.PI, x = f.x + Math.cos(q) * r * 0.5, z = f.z + Math.sin(q) * r * 0.5; arc(x, 0.6, z, r * 0.12, 0, TAU, r * 0.09, s ? [0.05, 0.05, 0.14] : WHITE, s ? 1 : 1.6 * o, topS, s ? 0.9 * o : 0.1); }); arc(f.x, 0.6, f.z, r, 0, TAU, 0.14, WHITE, 2 * o, topS, 0.1); });
    // what the manuals leave around you
    const st = S.stat; if (st.frost && S.phase !== 'rise') { dq(p.x, p.z, st.frost, 10, [0.05, 0.22, 0.34], 0, 0.30); arc(p.x, 0.42, p.z, st.frost, time * 0.3, time * 0.3 + TAU, 0.05, [0.5, 0.9, 1], 0.8, glowS, 0.1); if (R() < fdt * 26) { const a = R() * TAU, d = st.frost * Math.sqrt(R()); puff(p.x + Math.cos(a) * d, rr(1, 3), p.z + Math.sin(a) * d, rr(0.05, 0.11), rr(-1, 1), -1.5, rr(-1, 1), 5, [0.75, 0.95, 1], 0.9, { spin: rr(-5, 5) }); } }
    if (st.wraiths && S.phase !== 'rise') for (let i = 0; i < Math.min(8, st.wraiths); i++) { const a = time * (1.5 + (i % 3) * 0.35) + i * 1.9, r = 2.6 + Math.sin(time * 1.3 + i * 2) * 0.9; for (let j = 0; j < 9; j++) { const b = a - j * 0.10; P[j * 3] = p.x + Math.cos(b) * r; P[j * 3 + 1] = 1.3 + Math.sin(b * 2 + i) * 0.5; P[j * 3 + 2] = p.z + Math.sin(b) * r; } ribbon(glowS, 9, (n, v) => 0.24 * (1 - v), (n, v) => set(0.10 * (1 - v), 0.55 * (1 - v), 0.40 * (1 - v), 0.45 * (1 - v)), 0); }
    if (st.swords && S.phase !== 'rise') for (let i = 0; i < Math.min(6, st.swords); i++) { const a = (i / Math.min(6, st.swords)) * TAU + time * 1.2; MS.sword.put(p.x + Math.cos(a) * 1.9, 2.9 + Math.sin(time * 2 + i) * 0.15, p.z + Math.sin(a) * 1.9, 0.72, -a, 0, 0, i, 0.5, 0, 0, 1); }
    drops = drops.filter((q) => (q.t += fdt) < 0.6); drops.forEach((q) => { if (q.t < 0) return; const u = clamp(q.t / 0.13, 0, 1), o = clamp((q.t - 0.3) / 0.3, 0, 1); if (u >= 1 && !q.hit) { q.hit = 1; spark(q.x, 0.6, q.z, 6, 10, WHITE, 4); stamp(q.x, q.z, 1.5, 0.8, 0, 0.7); } MS.sword.put(q.x, 1.4 + (1 - u) * 14, q.z, 1.7, q.x, 0, 0, 0, 0.7, u < 1 ? 0.6 : 0, 0, 1 - o); });
    if (N.has(S, 'armor') && S.phase === 'play' && R() < fdt * 9) { const a = R() * TAU, b = a + rr(0.6, 1.6); bolt([p.x + Math.cos(a) * 1.2, rr(0.8, 2.4), p.z + Math.sin(a) * 1.2], [p.x + Math.cos(b) * 1.2, rr(0.8, 2.4), p.z + Math.sin(b) * 1.2], 0.06, 0.1, pal.glow, { k: 3, amp: 0.4, n: 6 }); }
    if (S.book === null && N.has(S, 'phoenix') && S.reborn < N.world(S.realm) && S.phase === 'play' && R() < fdt * 7) puff(p.x + rr(-0.6, 0.6), 0.8, p.z + rr(-0.6, 0.6), rr(0.05, 0.1), rr(-1, 1), rr(1, 3), rr(-1, 1), 1, [1, 0.42, 0.10], 0.7, { k: 4 });
    // wings of fire, once
    wings = wings.filter((q) => (q.t += dt) < 1.5); wings.forEach((q) => { const u = q.t / 1.5, k = Math.min(1, q.t * 6) * (1 - u); [-1, 1].forEach((s) => { for (let i = 0; i < 9; i++) { const a = 0.15 + i * 0.15 + Math.sin(q.t * 9) * 0.12, L = (3 + i * 0.75) * ease(q.t / 0.35); for (let j = 0; j < 8; j++) { const v = j / 7; P[j * 3] = q.x + s * Math.cos(a) * L * v; P[j * 3 + 1] = 1.6 + Math.sin(a) * L * v * 0.9 + u * 3; P[j * 3 + 2] = q.z - 0.6 + Math.sin(v * 3 + i) * 0.4 + v * v * 1.6; } ribbon(topS, 8, (n, v) => 0.42 * Math.sin(Math.min(1, v + 0.12) * Math.PI) + 0.03, (n, v) => set(3.2 * k, (1.3 - v * 0.9) * k, 0.25 * k, 0), 0); } }); });
    // the storm: its drums, and what it has just written
    if (S.phase === 'trib' && S.folds) {
      const F = S.folds, A = V.arch || (V.arch = { x: p.x, z: p.z }); A.x += (look.x - A.x) * damp(3, dt); A.z += (look.z - A.z) * damp(3, dt); const up = ease(F.t / 1.6), sc = clamp(8.4 / F.n, 0.42, 0.66), beat = Math.pow(1 - (S.beat % 1), 3);
      for (let i = F.n - F.left; i < F.n; i++) { const d = drumAt(S, i), nx = i === F.n - F.left; MS.drum.put(d[0], d[1] + (1 - up) * 18, d[2], sc * (1 + beat * 0.10 * (nx ? 2 : 1)), d[3], -0.35, 0, i, nx ? 0.4 : 0.1, nx ? beat * 0.4 : 0, 0, 1); if (nx) puff(d[0], d[1], d[2], 1.6, 0, 0, 0, 7, GOLD, 0.04, { k: 0.8 + beat }); }
      if (S.verse) { const Q = S.verse, c = KC[Q.k], L = Q.P, n = L.length, u = clamp(Q.t / 0.5, 0, 1), m = Math.max(2, Math.floor(n * u)), pulse = 0.75 + 0.25 * Math.sin(time * 9); for (let i = 0; i < m; i++) { P[i * 3] = L[i][0]; P[i * 3 + 1] = 0.62; P[i * 3 + 2] = L[i][1]; } ribbon(glowS, m, () => 0.95, () => set(c[0] * 0.55 * pulse, c[1] * 0.55 * pulse, c[2] * 0.55 * pulse, 0.05), 1, true); ribbon(topS, m, () => 0.09, () => set(c[0] * 2.6, c[1] * 2.6, c[2] * 2.6, 0.1), 0, true); for (let h = 0; h < 3; h++) { const v = ((time * 0.45 + h / 3) % 1) * (m - 1), i = Math.floor(v), a = L[i], b = L[Math.min(m - 1, i + 1)], x = mix(a[0], b[0], v - i), z = mix(a[1], b[1], v - i); arc(x, 0.7, z, 0.34, 0, TAU, 0.16, WHITE, 1.8, topS, 0.1); } sign(p.x - 3.3, 3.6 + Math.sin(time * 3) * 0.1, p.z - 0.6, 1.4, Q.k, 1, clamp(Q.t * 4, 0, 1)); }
    } else V.arch = null;
    V.gone = V.gone.filter((q) => (q.t += fdt) < 0.5); V.gone.forEach((q) => { if (q.t < 0) { MS.drum.put(q.x, q.y, q.z, 0.55, q.yaw, -0.35, 0, 0, 1, 0.6, 0, 1); return; } if (!q.on) { q.on = 1; shake(0.35); puff(q.x, q.y, q.z, 3.4, 0, 0, 0, 7, q.c, 0.3, { k: 3 }); spark(q.x, q.y, q.z, 22, 16, q.c, 5); for (let i = 0; i < 14; i++) puff(q.x, q.y, q.z, rr(0.14, 0.42), rr(-9, 9), rr(1, 11), rr(-7, 9), 5, i % 2 ? [0.62, 0.12, 0.06] : [0.85, 0.62, 0.25], rr(0.7, 1.3), { g: 20, spin: rr(-12, 12) }); } });
  }
  const GEMC = { lingzhi: [1, 0.42, 0.16], peach: [1, 0.40, 0.55], lotus: [0.45, 0.85, 1], ginseng: [0.55, 1, 0.35], feather: [1, 0.52, 0.12], star: [0.55, 0.65, 1] };

  /** What the higher gifts and the manuals look like when they go off. */
  function wonder(e, S) {
    const p = S.p, burst = (x, z, r, c, k) => { puff(x, 0.6, z, 1, 0, 0, 0, 11, c, 0.5, { grow: r * 2.2, a: 0.28, k: k || 2.6 }); puff(x, 1.4, z, r * 0.7, 0, 0, 0, 7, c, 0.24, { k: 2 }); spark(x, 1, z, 22, 16, c, 5); light(1, x, 4, z, 4, c); }, V0 = [0.62, 0.28, 1], ICE = [0.5, 0.9, 1], FIRE = [1, 0.42, 0.10];
    switch (e.t) {
      case 'rift': puff(e.x, 1, e.z, 1, 0, 0, 0, 11, V0, 0.4, { grow: e.r * 1.6, a: 0.25, k: 2 }); break;
      case 'crush': burst(e.x, e.z, e.r, V0, 3.4); shake(0.6); fx.chroma = Math.max(fx.chroma, 0.02); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + R(); bolt([e.x, 1, e.z], [e.x + Math.cos(a) * e.r * 1.3, 1, e.z + Math.sin(a) * e.r * 1.3], 0.24, 0.26, V0, { k: 4.4, amp: 0.7, n: 9 }); } break;
      case 'titan': pillar(e.x, e.z, GOLD, 0.8, 2.2); break;
      case 'slam': burst(e.x, e.z, e.r, GOLD, 4); shake(1); fx.flash = Math.max(fx.flash, 0.10); hoop(e.x, e.z, e.r + 1, WHITE, 0.4, 3); stamp(e.x, e.z, e.r * 1.3, 2, 0, 1.6); for (let i = 0; i < 24; i++) { const a = R() * TAU, s = rr(6, 17); puff(e.x, 0.4, e.z, rr(0.6, 1.4), Math.cos(a) * s, rr(1, 6), Math.sin(a) * s, 2, [0.85, 0.76, 0.58], rr(0.5, 1), { grow: 2.6, a: 0.55, drag: 3.6 }); } break;
      case 'awe': for (let i = 0; i < 4; i++) puff(e.x, 0.6 + i * 0.2, e.z, 1, 0, 0, 0, 11, i % 2 ? WHITE : GOLD, 0.7 + i * 0.16, { grow: 40, a: 0.10, k: 1.3 }); pillar(e.x, e.z, GOLD, 0.9, 1.2, true); shake(0.6); fx.flash = Math.max(fx.flash, 0.06); break;
      case 'seal': palms.push({ x: e.x, z: e.z, r: e.r, t: 0, a: 0.4 }); break;
      case 'dragon': puff(e.x, 1, e.z, 1, 0, 0, 0, 11, KC.lance, 0.5, { grow: 20, a: 0.3, k: 3 }); shake(0.5); break;
      case 'claw': bolt([e.x - 0.9, 1.9, e.z - 0.3], [e.x + 0.9, 0.7, e.z + 0.3], 0.20, 0.16, GORE, { k: 4, amp: 0.12, n: 4 }); gore(e.x, e.z, 5); break;
      case 'taiji': burst(e.x, e.z, e.r, WHITE, 2); break;
      case 'echo': bolt([e.x, 46, e.z - 12], [e.x, 1, e.z], 0.5, 0.36, V0, { k: 4, amp: 2.2, n: 20, forks: 3, delay: 0.1 }); break;
      case 'zap': bolt([p.x, 1.5, p.z], [e.f.x, 1.2, e.f.z], 0.24, 0.2, pal.glow, { k: 4.6, amp: 0.9, n: 11, forks: 1 }); spark(e.f.x, 1.2, e.f.z, 6, 9, pal.glow, 4); break;
      case 'volley': e.F.forEach((q, i) => { if (drops.length < 40) drops.push({ x: q[0], z: q[1], t: -i * 0.03 }); }); break;
      case 'quake': burst(e.x, e.z, e.r, [1, 0.62, 0.22], 2.6); shake(0.7); stamp(e.x, e.z, e.r * 1.2, 2, 0.5, 0.8); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + R() * 0.4; bolt([e.x, 0.4, e.z], [e.x + Math.cos(a) * e.r, 0.4, e.z + Math.sin(a) * e.r], 0.28, 0.5, [1, 0.45, 0.1], { k: 3, amp: 0.8, n: 8 }); } for (let i = 0; i < 16; i++) puff(e.x + rr(-2, 2), 0.3, e.z + rr(-2, 2), rr(0.18, 0.4), rr(-6, 6), rr(5, 13), rr(-6, 6), 5, [0.22, 0.18, 0.16], 0.9, { g: 24, spin: rr(-9, 9) }); break;
      case 'bite': spark(e.f.x, 1.2, e.f.z, 3, 6, [0.2, 0.9, 0.6], 4); break;
      case 'pyre': puff(e.x, 1, e.z, e.r * 0.7, 0, 0, 0, 7, [0.35, 1, 0.55], 0.26, { k: 2 }); for (let i = 0; i < 7; i++) puff(e.x, 1, e.z, rr(0.12, 0.26), rr(-7, 7), rr(2, 8), rr(-7, 7), 5, [0.92, 0.88, 0.74], 0.7, { g: 18, spin: rr(-9, 9) }); break;
      case 'phoenix': wings.push({ x: e.x, z: e.z, t: 0 }); burst(e.x, e.z, 14, FIRE, 4); pillar(e.x, e.z, FIRE, 1.5, 2.2, true); fx.flash = Math.max(fx.flash, 0.16); shake(1); break;
      case 'river': fx.fov = 0.6; gore(p.x, p.z, 16); puff(p.x, 0.6, p.z, 1, 0, 0, 0, 11, GORE, 0.45, { grow: 16, a: 0.3, k: 2 }); break;
      case 'kin': gore(e.x, e.z, 10); pillar(e.x, e.z, GORE, 0.6, 0.7); break;
      case 'martyr': gore(e.x, e.z, 26); bolt([e.x, 44, e.z - 10], [e.x, 0.5, e.z], 0.7, 0.36, GORE, { k: 5, amp: 2, n: 20, forks: 3 }); shake(0.6); break;
      case 'grown': break;
      case 'gem': { const c = GEMC[e.k] || GOLD; burst(e.x, e.z, 6, c, 3.4); pillar(e.x, e.z, c, 0.9, 1.1); for (let i = 0; i < 18; i++) puff(e.x, 1.4, e.z, rr(0.10, 0.2), rr(-6, 6), rr(2, 9), rr(-6, 6), 4, c, 4, { a: rr(0.1, 0.4), k: 2 }); break; }
      case 'full': pillar(p.x, p.z, GOLD, 1.2, 1, true); break;
      case 'book': { const c = e.dark ? GORE : TIER[Math.floor(e.rank / 3)]; bolt([e.x + 4, 46, e.z - 14], [e.x, 2, e.z], 0.4, 0.4, c, { k: 4, amp: 2, n: 18, forks: 2 }); burst(e.x, e.z, 5, c, 2.4); break; }
      case 'bookGone': petals(e.x, e.z, 10, 4); break;
      case 'learnt': { const c = e.dark ? GORE : TIER[Math.floor(e.rank / 3)]; burst(p.x, p.z, 9, c, 3.6); pillar(p.x, p.z, c, 1.3, 1.4, true); shake(0.5); if (e.first) { fx.hurt = Math.max(fx.hurt, 0.6); S.foes.forEach((f) => { f.m = null; }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; bolt([p.x + Math.cos(a) * 13, 34, p.z + Math.sin(a) * 13], [p.x + Math.cos(a) * 4, 0, p.z + Math.sin(a) * 4], 0.44, 0.44, GORE, { k: 5, amp: 1.8, n: 18, forks: 2, delay: i * 0.03 }); } gore(p.x, p.z, 40); shake(1); } break; }
      default:
    }
  }
  /** Through to the next realm: a halo that opens out and keeps going. */
  function breakout(S, e) { const p = S.p, c = S.dark ? GORE : GOLD; for (let i = 0; i < 3; i++) puff(p.x, 0.7, p.z, 1, 0, 0, 0, 11, i === 1 ? WHITE : c, 0.7 + i * 0.25, { grow: 34, a: 0.3, k: 3 }); pillar(p.x, p.z, c, 1.6, 1.8, true); if (!e.world) { fx.flash = Math.max(fx.flash, 0.10); shake(0.5); } for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; puff(p.x + Math.cos(a) * 1.6, 0.4, p.z + Math.sin(a) * 1.6, 0.07, Math.cos(a) * 9, rr(5, 14), Math.sin(a) * 9, 1, c, 0.9, { k: 4 }); } }

  /** Rings on the ground: when it lands, where it lands, where to go. */
  function marks(S, dq) {
    const p = S.p, st = S.strike; S.cols.forEach((c) => { const k = clamp((S.beat - c.from) / (c.at - c.from), 0, 1); dq(c.x, c.z, c.r, 12, c.mine ? [1.5, 1.0, 0.3] : [1.35, 0.16, 0.42], 0, k, 0.5); });
    if (st && !S.dis && S.phase !== 'rise') {
      const left = Math.max(0, st.at - S.beat), sec = left / S.bps, D = S.D, q = D.show ? st.spot : null, y = 0.6, near = clamp(1 - left / 4, 0, 1);
      if (left < 4.2) { // a ring counts it down: round you while it's still looking, round the spot once it has picked one
        const red = !!q && D.warn > 0 && sec <= D.warn, safe = q ? N.clear(S) : false, blink = !red || fx.calm || Math.floor((D.warn - sec) * 12) % 2 === 0 ? 1 : 0.22, x = q ? q.x : p.x, z = q ? q.z : p.z, r0 = q ? C.spot : 1.35, r = r0 + left * (q ? 3.4 : 2.15);
        const c = red ? [1, 0.07, 0.04] : q ? [1, 0.62, 0.26] : [mix(0.7, 1, near), mix(0.95, 0.75, near), mix(1, 0.4, near)], k = red ? 3.6 * blink : q ? 2 : 0.55 + near * 1.1;
        arc(x, y, z, r, 0, TAU, q ? 0.12 : 0.09 + near * 0.05, c, k * (q ? 0.8 : 1), topS, 0.25); if (!q) arc(x, y, z, r0, 0, TAU, 0.05, c, 0.5 + near, topS, 0.15);
        for (let i = 0; i < 4; i++) { const a = i * (TAU / 4) + TAU / 8 + left * 0.35; arc(x, y, z, r + 0.32, a - 0.11, a + 0.11, 0.17, c, k * 1.15, topS, 0.3); }
        if (q) { // here. Red means now
          const g = safe ? 0.55 : 1; dq(q.x, q.z, C.spot, 12, [c[0] * 1.5 * blink * g, c[1] * 1.5 * blink * g, c[2] * 1.5 * blink * g], 0, clamp(1 - left / D.lock, 0.12, 1), 0.5); dq(q.x, q.z, C.spot * 1.02, 10, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8], 0, (red ? 0.62 : 0.2) * blink * g);
          arc(q.x, y, q.z, C.spot, 0, TAU, red ? 0.26 : 0.13, c, (red ? 4.6 : 2.4) * blink * g, topS, 0.35);
          if (red) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8, s = Math.sin(a), e = Math.cos(a); P[0] = q.x + e * C.spot * 0.42; P[1] = y; P[2] = q.z + s * C.spot * 0.42; P[3] = q.x + e * C.spot * 0.78; P[4] = y; P[5] = q.z + s * C.spot * 0.78; ribbon(topS, 2, () => 0.17, () => set(c[0] * 4 * blink * g, c[1] * 4 * blink * g, c[2] * 4 * blink * g, 0.3), 0, true); }
        } else if (D.show && left < D.lock + 1.2) { // still choosing: a faint ring slides about ahead of you
          const t = N.aim(S, D.lock / S.bps), s = V.eye || (V.eye = { x: t.x, z: t.z, n: -1 }); if (s.n !== st.from) { s.n = st.from; s.x = t.x; s.z = t.z; } s.x += (t.x - s.x) * 0.22; s.z += (t.z - s.z) * 0.22; const a = clamp((D.lock + 1.2 - left) / 0.6, 0, 1); for (let i = 0; i < 8; i++) { const u = i * TAU / 8 + time * 0.8; arc(s.x, y, s.z, C.spot, u, u + TAU / 8 - 0.34, 0.07, [1, 0.8, 0.5], 1.1 * a, topS, 0.15); }
        }
        const b = Math.pow(near, 3); P[0] = x; P[1] = q ? 0.6 : 1.8; P[2] = z; P[3] = x; P[4] = 48; P[5] = z - 6; ribbon(topS, 2, (i) => 0.05 + b * (q ? 0.34 : 0.2) + i * 0.5, (i) => { const a = b * (red ? 1.7 * blink : q ? 1.1 : 0.7) * (1 - i * 0.6); set(c[0] * a, c[1] * a, c[2] * a, 0); }, 0);
      }
    }
  }

  /** Get a life ready to be drawn: how big was it? */
  V.unroll = function (path) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < path.length; i += 2) { a = Math.min(a, path[i]); b = Math.max(b, path[i]); c = Math.min(c, path[i + 1]); d = Math.max(d, path[i + 1]); } if (a > b) a = b = c = d = 0; V.scroll = { path, t: -0.7, dur: 3.4, cx: (a + b) / 20, cz: (c + d) / 20, w: (b - a) / 10 + 8, h: (d - c) / 10 + 8, pen: 1, k: 1 }; };
  /** The end of a life, seen from above: every line you flew, in ink. */
  function painting(dt) {
    const s = V.scroll, L = s.path; s.t += dt; s.pen = V.w > V.h * 1.05 ? 0.9 : 0.55; const X = (i) => (L[i * 2] / 10 - s.cx) * s.k, Z = (i) => (L[i * 2 + 1] / 10 - s.cz) * s.k, n = L.length / 2, show = Math.floor(n * ease(s.t / s.dur)), step = Math.max(1, Math.ceil(n / 3000)); let m = 0; const go = () => { if (m > 1) ribbon(topS, m, (i) => (0.42 + 0.30 * Math.sin(i * 0.37) * Math.sin(i * 0.11)) * s.pen, () => set(INK[0], INK[1], INK[2], 0.93), 1, true); m = 0; };
    for (let i = 0; i < show; i += step) { P[m * 3] = X(i); P[m * 3 + 1] = 3; P[m * 3 + 2] = Z(i); m++; if (m >= 1300) { go(); i -= step; } } go();
    if (show > 1) { const x = X(show - 1), z = Z(show - 1); arc(x, 3, z, 1.5 * s.pen, 0, TAU, 0.75 * s.pen, RED, 0.62, topS, 0.9); }
  }
  function kid(c, dq) { c.t = (c.t || 0) + 0.016; dq(c.x, c.z, 1.1, 10, [0.004, 0.005, 0.01], 0, 0.5); MS.kid = MS.kid || N.models.kid().done(1); MS.kid.put(c.x, 0.55 + Math.sin(time * 1.6) * 0.04, c.z, 1.25, c.yaw || 0, 0, 0, 0, 0, 0, 0, 1); }
  V.dbg = () => ({ parts: part.n, bolts: bolts.length, glow: glowS.n, top: topS.n, w: T.w, h: T.h, scale: V.scale, samples, stamps: stamps.length });
})(typeof globalThis !== 'undefined' ? globalThis : this);
