/* Every figure in the game, built out of spun profiles, tubes and plates. */
(function (root) {
  'use strict';
  const N = (root.NLP = root.NLP || {}), G = N.G, M = G.MAT, TAU = Math.PI * 2, X = (N.models = {});
  M.tali = 14; M.wisp = 15;

  function mask(m, y, z, w, h, s) { m.at(0, y, z, -0.46).plate(w, h, 0.42 * w, M.mask); const k = s || 1; m.at(0, y + 0.05 * k, z + 0.17 * k, -0.40).quad([-0.13 * k, -0.40 * k, 0], [0.13 * k, -0.40 * k, 0], [0.13 * k, 0.40 * k, 0], [-0.13 * k, 0.40 * k, 0], M.tali); }
  function sleeves(m, y, r, reach, mat) { [-1, 1].forEach((s) => m.at().tube([[s * r, y, 0], [s * (r + 0.13), y - 0.14, reach * 0.45], [s * (r + 0.04), y - 0.17, reach], [s * (r + 0.02), y - 0.26, reach + 0.05]], [0.10, 0.12, 0.17, 0.02], 7, mat)); }

  /** A small hungry ghost: a hood, a paper face, and nothing much underneath. */
  X.imp = function () {
    const m = new G.Mesh();
    m.at().tube([[0, 0.42, -2.25], [0, 0.40, -1.75], [0, 0.42, -1.25], [0, 0.50, -0.80], [0, 0.62, -0.42], [0, 0.80, -0.14], [0, 0.98, 0], [0, 1.12, 0.02]], [0.015, 0.09, 0.19, 0.30, 0.38, 0.40, 0.34, 0.24], 10, M.wisp);
    m.at().tube([[0, 0.98, 0.02], [0, 1.16, 0.06], [0, 1.42, 0.06], [0, 1.66, -0.02], [0, 1.84, -0.20], [0, 1.86, -0.46], [0, 1.74, -0.70]], [0.30, 0.41, 0.45, 0.37, 0.22, 0.10, 0.015], 12, M.cloth);
    m.at().tube([[0, 1.80, -0.62], [0, 1.60, -0.72], [0, 1.42, -0.70]], [0.05, 0.05, 0.04], 5, M.red); m.at(0, 1.36, -0.70).ball(0.085, 0.11, 0.085, 7, 5, M.red);
    [-1, 1].forEach((q) => m.at().tube([[q * 0.28, 1.12, 0.02], [q * 0.46, 1.02, 0.26], [q * 0.40, 0.98, 0.56], [q * 0.36, 0.90, 0.66]], [0.08, 0.12, 0.17, 0.02], 7, M.cloth));
    m.at(0, 1.60, 0.37, -0.92).plate(0.41, 0.52, 0.17, M.mask); m.at(0, 1.76, 0.56, -0.86).quad([-0.16, -0.62, 0], [0.16, -0.62, 0], [0.16, 0.34, 0], [-0.16, 0.34, 0], M.tali); return m;
  };
  /** Tall and white, in a paper hat, with a spear it has been waiting to use. */
  X.lancer = function () {
    const m = new G.Mesh();
    m.at().lathe([[0.02, -0.8], [0.16, -0.45], [0.34, 0], [0.38, 0.4], [0.31, 0.9], [0.27, 1.2], [0.31, 1.36], [0.16, 1.48], [0.2, 1.58]], 12, M.pale, { squash: 0.85, wave: 0.1, waves: 5 });
    m.at(0, 1.74, 0).ball(0.24, 0.27, 0.23, 10, 6, M.hair); m.at(0, 1.76, 0.15, -0.62).plate(0.27, 0.34, 0.12, M.mask); m.at(0, 1.72, 0.32, -0.55).quad([-0.12, -0.42, 0], [0.12, -0.42, 0], [0.12, 0.30, 0], [-0.12, 0.30, 0], M.tali); m.at(0, 1.88, -0.02, -0.12).cone(0.25, 0.20, 0.92, 10, M.pale, 1); m.at(0, 1.9, 0, -0.12).torus(0.26, 0.035, 14, 5, M.red); m.at(0, 2.36, 0.235, -0.12).quad([-0.06, -0.34, 0], [0.06, -0.34, 0], [0.06, 0.34, 0], [-0.06, 0.34, 0], M.red);
    sleeves(m, 1.28, 0.27, 0.5, M.pale); m.at(0.36, 1.04, 0.45, Math.PI / 2).cone(0.035, 0.035, 2.5, 6, M.bronze); m.at(0.36, 1.04, 2.05, Math.PI / 2).lathe([[0.02, 0], [0.13, 0.12], [0.09, 0.4], [0, 0.78]], 4, M.steel, { squash: 0.35 }); m.at(0.36, 1.04, 1.98).ball(0.12, 0.12, 0.16, 8, 5, M.red); return m;
  };
  /** Ox-headed and patient. */
  X.brute = function () {
    const m = new G.Mesh();
    m.at().lathe([[0.05, -1.1], [0.4, -0.6], [0.85, 0], [1.02, 0.6], [1.0, 1.15], [0.82, 1.6], [0.5, 1.86], [0.3, 1.92]], 14, M.cloth, { squash: 0.85, wave: 0.08, waves: 7 });
    m.at(0, 2.06, 0.28).ball(0.52, 0.5, 0.55, 12, 8, M.cloth); mask(m, 2.02, 0.68, 0.40, 0.48, 1.4); m.at(0, 1.72, 0.05, 0.12).torus(0.66, 0.13, 18, 7, M.red);
    [-1, 1].forEach((s) => { m.at().tube([[s * 0.36, 2.3, 0.2], [s * 0.85, 2.46, 0.18], [s * 1.2, 2.78, 0.34], [s * 1.16, 3.14, 0.56]], [0.17, 0.15, 0.10, 0.015], 8, M.bone); m.at(s * 0.86, 1.5, 0).ball(0.36, 0.3, 0.36, 9, 6, M.bronze); m.at().tube([[s * 0.9, 1.4, 0.05], [s * 1.18, 0.95, 0.4], [s * 0.96, 0.75, 0.95], [s * 0.94, 0.7, 1.05]], [0.26, 0.24, 0.3, 0.03], 8, M.cloth); });
    m.at(0, 0.95, 0, 0, 0, 0, [1, 1, 0.86]).torus(1.0, 0.07, 18, 5, M.red); return m;
  };
  /** Keeps its distance, and throws what's in the lantern. */
  X.lamp = function () {
    const m = new G.Mesh();
    m.at().lathe([[0.02, -0.7], [0.18, -0.4], [0.38, 0], [0.42, 0.35], [0.34, 0.75], [0.24, 0.95], [0.3, 1.08], [0.32, 1.28], [0.2, 1.46]], 12, M.cloth, { squash: 0.9, wave: 0.1, waves: 5 });
    m.at(0, 1.30, 0).lathe([[0.62, 0], [0.58, 0.03], [0.3, 0.2], [0.05, 0.36], [0, 0.37]], 14, M.bone); mask(m, 1.18, 0.23, 0.23, 0.26, 0.85); sleeves(m, 0.86, 0.26, 0.45, M.cloth);
    m.at().tube([[0.3, 0.35, 0.45], [0.33, 1.4, 0.5], [0.3, 2.1, 0.75], [0.2, 2.22, 1.05]], [0.03, 0.03, 0.025, 0.02], 5, M.bronze); m.at(0.2, 1.78, 1.05).ball(0.28, 0.32, 0.28, 12, 8, M.lamp); m.at(0.2, 2.06, 1.05).cone(0.14, 0.12, 0.06, 8, M.bronze, 1); m.at(0.2, 1.44, 1.05).cone(0.12, 0.14, 0.06, 8, M.bronze, 1); return m;
  };
  /** A general off some old stage: four flags at his back, two long plumes, and a face you mustn't look at. */
  X.chief = function () {
    const m = new G.Mesh();
    m.at().lathe([[0.05, -1.1], [0.40, -0.6], [0.78, 0], [0.88, 0.5], [0.72, 1.0], [0.56, 1.32], [0.68, 1.60], [0.52, 1.80], [0.22, 1.92]], 16, M.cloth, { squash: 0.84, wave: 0.10, waves: 6 });
    m.at(0, 1.04, 0, 0, 0, 0, [1, 1, 0.86]).torus(0.72, 0.085, 20, 6, M.red); m.at(0, 0.62, 0.62, -0.10).quad([-0.24, -0.62, 0], [0.24, -0.62, 0], [0.20, 0.36, 0], [-0.20, 0.36, 0], M.red); m.at(0, 1.06, 0.62).ball(0.15, 0.15, 0.07, 10, 6, M.bronze);
    [-1, 1].forEach((s) => { m.at(s * 0.74, 1.64, 0, 0, 0, s * -0.3).ball(0.36, 0.20, 0.38, 10, 6, M.bronze); m.at().tube([[s * 0.74, 1.50, 0.02], [s * 1.02, 1.16, 0.30], [s * 0.86, 1.00, 0.78], [s * 0.84, 0.93, 0.86]], [0.20, 0.19, 0.26, 0.03], 8, M.cloth); });
    m.at(0, 2.16, 0.04).ball(0.33, 0.36, 0.33, 12, 8, M.hair); m.at(0, 2.14, 0.24, -0.62).plate(0.36, 0.45, 0.15, M.mask);
    m.at(0, 2.36, 0.0, -0.12).lathe([[0.44, 0], [0.42, 0.08], [0.30, 0.22], [0.12, 0.40], [0, 0.46]], 14, M.bronze); m.at(0, 2.88, -0.05).ball(0.13, 0.13, 0.13, 8, 6, M.red);
    [-1, 1].forEach((s) => { m.at().tube([[s * 0.16, 2.52, 0.05], [s * 0.42, 3.10, -0.10], [s * 0.92, 3.52, -0.55], [s * 1.50, 3.48, -1.20], [s * 1.98, 3.02, -1.75]], [0.045, 0.065, 0.075, 0.055, 0.01], 6, M.red); [0.34, 0.95].forEach((a) => { const x = Math.sin(a) * s, y = Math.cos(a), bx = s * 0.22, by = 1.45, bz = -0.42, P = (k, o) => [bx + x * k + y * s * o, by + y * k - Math.abs(x) * o, bz - 0.18 * k]; m.at().tube([P(0, 0), P(2.15, 0)], [0.035, 0.03], 5, M.bronze); m.at().quad(P(0.75, 0), P(0.95, 0.92), P(1.50, 0.62), P(2.05, 0), M.red); m.at(...P(2.2, 0)).ball(0.07, 0.10, 0.07, 6, 5, M.bronze); }); });
    return m;
  };
  /** The thunder's own drums. Break them and the sky has to stop. */
  X.drum = function () {
    const m = new G.Mesh(); m.at(0, 0, 0).ball(0.66, 0.66, 0.66, 16, 10, M.glow); m.at(0, 0, 0, Math.PI / 2).torus(1.55, 0.10, 32, 7, M.bronze); m.at(0, 0, 0, Math.PI / 2 + 0.5, 0.7).torus(1.0, 0.045, 28, 5, M.steel);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.cos(a) * 1.55, y = Math.sin(a) * 1.55; m.at(x, y, -0.2, Math.PI / 2).lathe([[0.28, 0], [0.37, 0.1], [0.37, 0.3], [0.28, 0.4]], 10, M.red); [0.205, -0.205].forEach((z) => m.at(x, y, z, z < 0 ? Math.PI : 0).plate(0.28, 0.28, 0.03, M.bone)); }
    return m;
  };
  function blade(m, up, dn, w) { return m.lathe([[0.001, up], [w * 0.8, up - w * 2.6], [w, dn + 0.1], [w * 0.92, dn]], 4, M.steel, { squash: 0.26 }); }
  /** One sword of the array, point down. */
  X.sword = function () { const m = new G.Mesh(); blade(m.at(0, 0, 0, Math.PI), 1.15, -0.55, 0.13); m.at(0, 0.58, 0).box(0.5, 0.09, 0.14, M.bronze); m.at(0, 0.6, 0).cone(0.045, 0.04, 0.42, 6, M.hair); m.at(0, 1.05, 0).ball(0.075, 0.075, 0.075, 8, 5, M.bronze); m.at(0, 1.0, 0.02).quad([-0.05, -0.5, 0], [0.05, -0.5, 0], [0.03, 0, 0], [-0.03, 0, 0], M.red); return m; };

  /* The five of you. Everyone faces +z and stands turned a little to the way they fly. */
  Object.assign(M, { dusk: 16, saffron: 17, lacquer: 18, petal: 19, leaf: 20, indigo: 21, paper: 22, moon: 23, wicker: 24 });
  const P2 = Math.PI / 2, TW = -0.62;
  /** A bent sheet with two faces: f(u, v) gives a point, u along it and v across. Petals, capes, hems. */
  function sheet(m, f, nu, nv, mat, under) {
    const e = 0.01; [1, -1].forEach((k) => {
      const b = m.n, th = 0.012 * k; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = f(u, v), a = f(Math.min(1, u + e), v), c = f(Math.max(0, u - e), v), d = f(u, Math.min(1, v + e)), g = f(u, Math.max(0, v - e)), n = G.cross([d[0] - g[0], d[1] - g[1], d[2] - g[2]], [a[0] - c[0], a[1] - c[1], a[2] - c[2]]), L = (Math.hypot(n[0], n[1], n[2]) || 1) * k, x = n[0] / L, y = n[1] / L, z = n[2] / L, h = Math.abs(th); m.vert(p[0] + x * h, p[1] + y * h, p[2] + z * h, x, y, z, k < 0 && under !== undefined ? under : mat, v, u); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = b + i * (nv + 1) + j, q = p + nv + 1; if (k < 0) m.i.push(p, q, p + 1, p + 1, q, q + 1); else m.i.push(p, p + 1, q, p + 1, q + 1, q); }
    }); return m;
  }
  /** Skirt, waist, chest, sash. w is how broad. */
  function robe(m, mat, sash, w) {
    w = w || 1; m.at(0, 0.02, 0, 0, TW).lathe([[0.50 * w, 0.06], [0.47 * w, 0.13], [0.36 * w, 0.42], [0.27 * w, 0.72], [0.215 * w, 0.92]], 18, mat, { squash: 0.72, wave: 0.16, waves: 7 });
    m.at(0, 0.02, 0, 0, TW).lathe([[0.20 * w, 0.92], [0.25 * w, 1.1], [0.27 * w, 1.28], [0.21 * w, 1.40], [0.09, 1.46]], 14, mat, { squash: 0.66 }); if (sash) m.at(0, 0.02, 0, 0, TW).lathe([[0.22 * w, 0.86], [0.24 * w, 0.9], [0.235 * w, 0.98], [0.21 * w, 1.0]], 16, sash, { squash: 0.72 });
  }
  const arm = (m, P, r, mat) => m.at(0, 0.02, 0, 0, TW).tube(P, r, 8, mat);
  /** One arm out in front with two fingers pointing, one behind. */
  function pointing(m, mat) {
    arm(m, [[0.2, 1.34, 0], [0.44, 1.26, 0.16], [0.70, 1.26, 0.42], [0.76, 1.24, 0.48]], [0.09, 0.11, 0.18, 0.03], mat); arm(m, [[0.70, 1.26, 0.42], [0.82, 1.27, 0.56], [0.92, 1.28, 0.66]], [0.05, 0.045, 0.012], M.skin); arm(m, [[-0.2, 1.34, 0], [-0.42, 1.12, -0.16], [-0.52, 0.86, -0.36], [-0.53, 0.80, -0.40]], [0.09, 0.12, 0.20, 0.03], mat);
  }
  function face(m, y, brow) { m.at(0, y, 0.02).ball(0.155, 0.185, 0.17, 14, 9, M.skin); [-1, 1].forEach((q) => { m.at(q * 0.062, y + 0.008, 0.172, 0.05, q * 0.30, q * -0.20).ball(0.034, 0.012, 0.010, 7, 4, M.hair); m.at(q * 0.066, y + 0.062, 0.168, 0, q * 0.32, q * -(brow === undefined ? 0.26 : brow)).ball(0.044, 0.008, 0.010, 7, 4, M.hair); }); }
  const locks = (m, mat) => [-1, 1].forEach((q) => m.at().tube([[q * 0.10, 1.80, 0.12], [q * 0.165, 1.70, 0.10], [q * 0.172, 1.56, 0.075], [q * 0.150, 1.42, 0.085]], [0.035, 0.034, 0.024, 0.004], 5, mat));

  /** Sword: feet planted across the blade, one hand pointing where it means to go. */
  X.h_sword = function () {
    const m = new G.Mesh();
    blade(m.at(0, 0, 0, P2), 2.35, -1.05, 0.23); m.at(0, 0, -1.1).box(0.62, 0.10, 0.12, M.bronze); m.at(0, 0, -1.12, -P2).cone(0.055, 0.05, 0.62, 8, M.hair); m.at(0, 0, -1.8).ball(0.10, 0.10, 0.10, 8, 6, M.bronze);
    robe(m, M.robe, M.red); pointing(m, M.robe); face(m, 1.66); locks(m, M.hair);
    m.at(0, 1.70, -0.035, -0.25).ball(0.18, 0.19, 0.19, 14, 9, M.hair); m.at(0, 1.92, -0.06).ball(0.085, 0.10, 0.085, 9, 6, M.hair); m.at(0, 1.90, -0.06, 0, 0, P2).cone(0.018, 0.012, 0.34, 5, M.bronze); m.at(-0.17, 1.90, -0.06).ball(0.03, 0.03, 0.03, 6, 4, M.bronze); return m;
  };
  /** Shade: hood up, hair the colour of the moon, and the last sliver of the moon to stand on. */
  X.h_shade = function () {
    const m = new G.Mesh(), A = [], B = [], r = []; for (let i = 0; i <= 28; i++) { const a = (i / 28 - 0.5) * 3.5, k = Math.max(0, Math.cos(a * 0.9)); A.push([0.13, 1.42 - Math.cos(a) * 1.50, 0.14 + Math.sin(a) * 1.72]); B.push([-0.13, 1.42 - Math.cos(a) * 1.50, 0.14 + Math.sin(a) * 1.72]); r.push(0.010 + 0.25 * Math.pow(k, 1.15)); } m.at(0, -0.17, 0).tube(A, r, 9, M.moon); m.at(0, -0.17, 0).tube(B, r, 9, M.moon);
    robe(m, M.dusk, M.moon, 1.02);
    arm(m, [[0.2, 1.34, 0], [0.46, 1.20, 0.08], [0.74, 1.10, 0.20], [0.82, 1.06, 0.23]], [0.09, 0.12, 0.22, 0.03], M.dusk); arm(m, [[-0.2, 1.34, 0], [-0.46, 1.20, 0.04], [-0.74, 1.10, 0.06], [-0.82, 1.06, 0.07]], [0.09, 0.12, 0.22, 0.03], M.dusk);
    [1, -1].forEach((q) => arm(m, [[q * 0.76, 1.09, q > 0 ? 0.21 : 0.06], [q * 0.90, 1.03, q > 0 ? 0.26 : 0.08]], [0.05, 0.02], M.skin));
    sheet(m.at(), (u, v) => { const k = (v - 0.5) * 2, w = 0.24 + 0.62 * u; return [k * w, 1.42 - u * 1.05 + 0.10 * Math.sin(k * 5 + u * 3) * u, -0.17 - u * 1.12 - (1 - k * k) * 0.16 * (1 - u * 0.4)]; }, 9, 12, M.dusk, M.dusk); // a cape with the wind in it
    face(m, 1.66, 0.05); m.at(0, 1.70, -0.035, -0.25).ball(0.185, 0.20, 0.195, 16, 10, M.pale); locks(m, M.pale); m.at().tube([[0, 1.84, -0.12], [0, 1.72, -0.32], [0, 1.44, -0.56], [0, 1.14, -0.84], [0, 0.96, -1.10]], [0.10, 0.15, 0.13, 0.08, 0.01], 9, M.pale);
    m.at(0, 1.66, -0.05, -0.30).lathe([[0.25, -0.24], [0.255, 0.0], [0.235, 0.16], [0.15, 0.30], [0.02, 0.38]], 16, M.dusk, { squash: 1.02 }); return m;
  };
  /** Bell: broad, bald and unhurried, sitting out the storm on a wooden fish with the bell on his back. */
  X.h_bell = function () {
    const m = new G.Mesh(); m.at(0, -0.34, 0.05).ball(0.86, 0.46, 1.06, 20, 12, M.lacquer); m.at(0, -0.30, 0.62, 0.10).box(1.30, 0.075, 0.70, M.hair); m.at(0, -0.10, 0, 0, 0, 0, [1, 1, 1.25]).torus(0.62, 0.035, 26, 5, M.bronze);
    [-1, 1].forEach((q) => { m.at(q * 0.40, -0.04, 0.72).ball(0.15, 0.15, 0.15, 10, 7, M.bone); m.at(q * 0.44, 0.00, 0.82).ball(0.07, 0.07, 0.07, 8, 5, M.hair); }); m.at().tube([[0, -0.20, -0.90], [0, 0.04, -1.24], [0, 0.34, -1.30], [0, 0.52, -1.10]], [0.22, 0.17, 0.12, 0.05], 8, M.lacquer);
    m.at(0, 0.02, 0, 0, -0.15).lathe([[0.62, 0.02], [0.66, 0.12], [0.62, 0.42], [0.54, 0.78], [0.47, 1.05], [0.42, 1.28], [0.28, 1.42], [0.12, 1.47]], 20, M.saffron, { squash: 0.84, wave: 0.07, waves: 9 });
    m.at().tube([[-0.36, 1.38, 0.06], [-0.10, 1.22, 0.40], [0.24, 0.92, 0.47], [0.50, 0.66, 0.30]], [0.10, 0.13, 0.14, 0.09], 8, M.lacquer); // the outer robe, over one shoulder
    m.at().tube([[0.30, 1.32, 0.02], [0.56, 1.12, 0.16], [0.62, 0.98, 0.42], [0.40, 1.08, 0.60], [0.34, 1.10, 0.63]], [0.13, 0.15, 0.13, 0.075, 0.02], 9, M.skin); m.at(0.32, 1.20, 0.64, -0.2).ball(0.055, 0.13, 0.05, 8, 6, M.skin); // one palm up
    m.at().tube([[-0.30, 1.32, 0.02], [-0.60, 1.12, 0.10], [-0.74, 0.90, 0.36], [-0.78, 0.84, 0.44]], [0.13, 0.16, 0.20, 0.04], 9, M.saffron); m.at().tube([[-0.74, 0.86, 0.30], [-0.80, 1.16, 0.74]], [0.032, 0.028], 6, M.wicker); m.at(-0.815, 1.24, 0.86).ball(0.14, 0.14, 0.14, 10, 7, M.lacquer); // and the mallet
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, z = Math.cos(a), x = Math.sin(a); m.at(x * 0.37, 1.36 - Math.max(0, z) * 0.26, 0.02 + z * 0.36).ball(0.058, 0.058, 0.058, 7, 5, M.lacquer); } m.at(0, 1.02, 0.44).ball(0.075, 0.085, 0.06, 8, 6, M.bronze);
    m.at(0, 1.70, 0.03).ball(0.225, 0.225, 0.225, 16, 11, M.skin); [-1, 1].forEach((q) => { m.at(q * 0.085, 1.715, 0.236, 0.05, q * 0.32, q * 0.12).ball(0.046, 0.010, 0.012, 7, 4, M.hair); m.at(q * 0.09, 1.785, 0.224, 0, q * 0.36, q * -0.18).ball(0.062, 0.018, 0.016, 7, 4, M.hair); m.at(q * 0.228, 1.67, 0.02).ball(0.035, 0.080, 0.05, 7, 5, M.skin); for (let k = 0; k < 3; k++) m.at(q * 0.045, 1.915 - k * 0.012, 0.10 - k * 0.075).ball(0.014, 0.010, 0.014, 5, 3, M.hair); }); m.at(0, 1.60, 0.232).ball(0.045, 0.010, 0.012, 6, 4, M.red);
    bell(m.at(0, 0.62, -0.62, 0.16, 0, 0, 0.42), 14); return m;
  };
  function bell(m, seg) { const R = m.R, o = m.o, s = m.s, back = () => { m.R = R; m.o = o; m.s = s; return m; }, put = (x, y, z) => { const k = s[0]; m.R = R; m.s = s; m.o = [o[0] + (R[0] * x + R[1] * y + R[2] * z) * k, o[1] + (R[3] * x + R[4] * y + R[5] * z) * k, o[2] + (R[6] * x + R[7] * y + R[8] * z) * k]; return m; };
    back().lathe([[0.86, 0.10], [1.00, 0.00], [0.97, 0.10], [0.88, 0.34], [0.80, 0.80], [0.75, 1.30], [0.66, 1.70], [0.46, 1.98], [0.20, 2.10], [0.02, 2.12]], seg, M.bronze); [0.36, 0.94, 1.52].forEach((y, i) => { put(0, y, 0); m.torus([0.90, 0.80, 0.73][i], 0.035, seg + 4, 5, M.bronze); }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; [1.12, 1.34].forEach((y) => { put(Math.cos(a) * 0.79, y, Math.sin(a) * 0.79); m.ball(0.055, 0.055, 0.055, 6, 4, M.bronze); }); } m.at(); const top = put(0, 2.14, 0); top.tube([[-0.22, 0, 0], [-0.20, 0.20, 0], [0, 0.32, 0], [0.20, 0.20, 0], [0.22, 0, 0]], [0.06, 0.06, 0.07, 0.06, 0.06], 7, M.bronze); return m; }
  /** The bell that comes down over you. */
  X.bell = function () { const m = new G.Mesh(); return bell(m.at(), 26); };
  /** Bloom: two buns, a basket on the back, and a peony the size of a cartwheel. */
  X.h_bloom = function () {
    const m = new G.Mesh(), petal = (a, r0, len, w, up, y) => sheet(m.at(), (u, v) => { const k = (v - 0.5) * 2, r = r0 + len * u, wd = w * Math.pow(Math.sin(Math.PI * (0.12 + 0.80 * u)), 0.7), h = y + up * Math.pow(u, 1.7) + 0.10 * k * k * (0.4 + u), s = k * wd; return [Math.sin(a) * r + Math.cos(a) * s, h, Math.cos(a) * r - Math.sin(a) * s]; }, 7, 5, M.petal);
    for (let i = 0; i < 7; i++) petal((i / 7) * TAU, 0.16, 1.18, 0.46, 0.26, -0.16); for (let i = 0; i < 6; i++) petal(((i + 0.5) / 6) * TAU, 0.10, 0.82, 0.36, 0.36, -0.06); m.at(0, 0.00, 0).ball(0.30, 0.10, 0.30, 14, 6, M.paper);
    m.at(0, 0.02, 0, 0, TW).lathe([[0.60, 0.08], [0.55, 0.15], [0.40, 0.44], [0.27, 0.74], [0.20, 0.92]], 20, M.leaf, { squash: 0.8, wave: 0.20, waves: 8 }); m.at(0, 0.02, 0, 0, TW).lathe([[0.19, 0.92], [0.235, 1.1], [0.25, 1.26], [0.20, 1.38], [0.085, 1.44]], 14, M.robe, { squash: 0.68 }); m.at(0, 0.02, 0, 0, TW).lathe([[0.21, 0.86], [0.235, 0.9], [0.23, 0.99], [0.20, 1.01]], 16, M.petal, { squash: 0.74 });
    arm(m, [[0.19, 1.32, 0], [0.42, 1.30, 0.14], [0.66, 1.42, 0.30], [0.78, 1.46, 0.36], [0.80, 1.42, 0.36]], [0.08, 0.10, 0.19, 0.24, 0.03], M.leaf); arm(m, [[0.70, 1.44, 0.32], [0.86, 1.52, 0.44], [0.92, 1.56, 0.48]], [0.045, 0.04, 0.012], M.skin); arm(m, [[-0.19, 1.32, 0], [-0.44, 1.18, -0.08], [-0.68, 1.12, -0.18], [-0.78, 1.10, -0.22], [-0.80, 1.06, -0.22]], [0.08, 0.10, 0.19, 0.24, 0.03], M.leaf);
    face(m, 1.63, 0.02); locks(m.at(), M.hair); m.at(0, 1.67, -0.035, -0.25).ball(0.182, 0.19, 0.19, 14, 9, M.hair); [-1, 1].forEach((q) => { m.at(q * 0.17, 1.84, -0.03).ball(0.095, 0.095, 0.095, 10, 7, M.hair); m.at(q * 0.15, 1.77, -0.02, 0, 0, q * -0.6).torus(0.065, 0.020, 12, 5, M.red); }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; m.at(0.20 + Math.cos(a) * 0.055, 1.74 + Math.sin(a) * 0.055, 0.10, 0.2, 0.5).ball(0.045, 0.045, 0.02, 7, 4, M.petal); } m.at(0.215, 1.74, 0.125).ball(0.024, 0.024, 0.02, 6, 4, M.paper);
    m.at(0, 0.88, -0.40, -0.16).lathe([[0.02, 0], [0.17, 0.01], [0.21, 0.24], [0.27, 0.46], [0.29, 0.50], [0.25, 0.48], [0.18, 0.40]], 14, M.wicker); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.05 + 0.021 * i; m.at(Math.cos(a) * r, 1.40 + (i % 3) * 0.035, -0.46 + Math.sin(a) * r).ball(0.075, 0.055, 0.075, 7, 5, i % 3 ? M.petal : M.leaf); } return m;
  };
  /** Storm: hair on end, a rod held up at the sky, and a paper kite underfoot. */
  X.h_storm = function () {
    const m = new G.Mesh(), W = [[0, 1.75], [1.30, 0.30], [0, -1.05], [-1.30, 0.30]], mid = [0, 0.05, 0.30]; W.forEach(([x, z], i) => { const [x1, z1] = W[(i + 1) % 4], y = (a) => 0.02 + Math.abs(a) * 0.13; m.at().quad([mid[0], mid[1], mid[2]], [x, y(x), z], [(x + x1) / 2, y((x + x1) / 2), (z + z1) / 2], [x1, y(x1), z1], i % 2 ? M.red : M.paper); });
    m.at().tube([[0, 0.02, 1.78], [0, 0.00, 0.3], [0, 0.02, -1.08]], [0.032, 0.036, 0.032], 6, M.wicker); m.at().tube([[-1.33, 0.20, 0.30], [-0.6, 0.06, 0.40], [0, 0.00, 0.43], [0.6, 0.06, 0.40], [1.33, 0.20, 0.30]], [0.028, 0.034, 0.036, 0.034, 0.028], 6, M.wicker); W.forEach(([x, z], i) => { const [x1, z1] = W[(i + 1) % 4]; m.at().tube([[x, 0.03 + Math.abs(x) * 0.13, z], [x1, 0.03 + Math.abs(x1) * 0.13, z1]], [0.02, 0.02], 5, M.wicker); });
    [-1, 1].forEach((q) => m.at(q * 0.52, 0.115, 0.58, -P2 + 0.04, 0, 0).plate(0.20, 0.20, 0.02, M.mask)); // it has a face, as good kites do
    m.at(0, 0.02, 0, 0, TW).lathe([[0.42, 0.10], [0.40, 0.16], [0.33, 0.44], [0.26, 0.72], [0.215, 0.92]], 16, M.indigo, { squash: 0.76, wave: 0.12, waves: 5 }); m.at(0, 0.02, 0, 0, TW).lathe([[0.20, 0.92], [0.25, 1.1], [0.27, 1.28], [0.21, 1.40], [0.09, 1.46]], 14, M.indigo, { squash: 0.68 }); m.at(0, 0.02, 0, 0, TW).lathe([[0.22, 0.84], [0.25, 0.9], [0.245, 0.98], [0.21, 1.02]], 16, M.paper, { squash: 0.74 });
    arm(m, [[0.2, 1.34, 0], [0.40, 1.46, 0.10], [0.44, 1.74, 0.20], [0.45, 1.84, 0.23]], [0.09, 0.12, 0.15, 0.03], M.indigo); arm(m, [[0.44, 1.76, 0.20], [0.45, 1.94, 0.25]], [0.05, 0.05], M.skin); arm(m, [[0.42, 1.20, 0.10], [0.46, 2.05, 0.27], [0.50, 3.02, 0.46]], [0.022, 0.026, 0.018], M.bronze); m.at(0, 0.02, 0, 0, TW); const t = m.R, px = 0.50, py = 3.06, pz = 0.47; m.at(t[0] * px + t[2] * pz, py + 0.02, t[6] * px + t[8] * pz).ball(0.085, 0.085, 0.085, 10, 7, M.glow);
    arm(m, [[-0.2, 1.34, 0], [-0.46, 1.16, 0.06], [-0.60, 0.98, 0.26], [-0.62, 0.92, 0.31]], [0.09, 0.12, 0.16, 0.03], M.indigo); arm(m, [[-0.60, 0.97, 0.27], [-0.62, 0.90, 0.40]], [0.05, 0.03], M.skin);
    face(m, 1.66, 0.45); m.at(0, 1.71, -0.035, -0.25).ball(0.182, 0.19, 0.19, 14, 9, M.hair); [[0, 0.06, 0.50, -0.30], [0.09, 0.03, 0.58, -0.42], [-0.09, 0.02, 0.44, -0.36], [0.16, -0.05, 0.42, -0.60], [-0.16, -0.05, 0.54, -0.62], [0.07, -0.11, 0.70, -0.78], [-0.06, -0.10, 0.62, -0.92], [0.01, -0.16, 0.66, -1.25], [0.14, 0.10, 0.28, 0.10], [-0.13, 0.11, 0.34, 0.04], [0.13, -0.15, 0.50, -1.30], [-0.14, -0.15, 0.46, -1.45]].forEach(([x, z, h, lean]) => m.at(x * 0.75, 1.79 + Math.min(0, z) * 0.25, z * 0.85 - 0.02, lean, 0, -x * 3.3).cone(0.092, 0.004, h * 0.86, 6, M.hair)); m.at(0, 1.755, 0.0, 0.10).torus(0.186, 0.024, 18, 5, M.paper); return m;
  };

  /** The peaks for one valley, all in a single mesh. */
  X.peaks = function (list, seed) {
    const m = new G.Mesh(), r = N.rng(seed * 31 + 7);
    list.forEach((q, qi) => {
      const seg = 26, L = [[2.1, -11], [1.42, -3.4], [1.20, -0.9], [1.08, 0.14], [1.0, 0.34], [0.93, 0.5], [0.95, 0.56], [0.84, 0.72], [0.80, 0.82], [0.62, 0.91], [0.40, 0.965], [0.02, 1]], b = m.n, f1 = r() * 9, f2 = r() * 9, H = q.h; m.at();
      L.forEach(([k, y], j) => { for (let i = 0; i <= seg; i++) { const a = ((i % seg) / seg) * TAU, w = 1 + 0.16 * Math.sin(a * 2 + f1) + 0.09 * Math.sin(a * 5 + f2 + j * 0.5) + 0.10 * Math.abs(Math.sin(a * 6.5 + f1)), rr = q.r * k * w; m.vert(q.x + Math.cos(a) * rr, y < 0 ? y : y * H * (1 - 0.10 * Math.sin(a * 2 + f2) * (j > 6 ? 1 : 0)), q.z + Math.sin(a) * rr, 0, 1, 0, M.rock); } });
      const from = m.i.length; for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < seg; i++) { const p = b + j * (seg + 1) + i, t = p + seg + 1; m.i.push(p, t, p + 1, p + 1, t, t + 1); } smooth(m, b, from, seg + 1);
      const trees = 4 + Math.floor(r() * 5); for (let i = 0; i < trees; i++) { const a = r() * TAU, d = q.r * (0.18 + r() * 0.62), y = H * (d > q.r * 0.55 ? 0.80 : 0.93), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d, s = 0.55 + r() * 0.5, lx = Math.cos(a) * 0.3 * s, lz = Math.sin(a) * 0.3 * s; m.at().tube([[x, y - 0.25, z], [x + lx * 0.4, y + 0.5 * s, z + lz * 0.4], [x + lx, y + 1.15 * s, z + lz]], [0.09 * s, 0.07 * s, 0.03 * s], 5, M.hair); [[0, 1.15, 0.62], [0.42, 0.86, 0.5], [-0.38, 0.72, 0.44]].forEach(([o, h, w]) => m.at(x + lx + Math.cos(a + 1.3) * o * s, y + h * s, z + lz + Math.sin(a + 1.3) * o * s).ball(w * s, 0.17 * s, w * 0.85 * s, 9, 4, M.pine)); }
      if (qi === 0) { const y = H * 0.98; for (let t = 0; t < 3; t++) { const w = 0.62 - t * 0.15, h = y + t * 0.62; m.at(q.x, h, q.z, 0, Math.PI / 4).lathe([[w * 0.72, -0.1], [w * 0.72, 0.42]], 4, M.red); m.at(q.x, h + 0.40, q.z, 0, Math.PI / 4).lathe([[w * 1.65, 0.02], [w * 1.25, 0.06], [w * 0.55, 0.24], [w * 0.1, 0.32]], 4, M.hair); } m.at(q.x, y + 1.9, q.z).cone(0.05, 0.01, 0.6, 6, M.bronze); }
      for (let i = b; i < m.n; i++) { m.v[i * 9 + 7] = q.x; m.v[i * 9 + 8] = q.z; } // each peak knows its own middle, so it can duck out of the camera's way as one piece
    });
    return m;
  };
  /** Rounded normals for a grid of verts whose last column repeats the first. */
  function smooth(m, b, from, row) {
    const V = m.v, S = 9; for (let i = b; i < m.n; i++) V[i * S + 3] = V[i * S + 4] = V[i * S + 5] = 0;
    for (let k = from; k < m.i.length; k += 3) { const p = m.i[k] * S, q = m.i[k + 1] * S, r = m.i[k + 2] * S, ax = V[q] - V[p], ay = V[q + 1] - V[p + 1], az = V[q + 2] - V[p + 2], bx = V[r] - V[p], by = V[r + 1] - V[p + 1], bz = V[r + 2] - V[p + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; [p, q, r].forEach((o) => { V[o + 3] += nx; V[o + 4] += ny; V[o + 5] += nz; }); }
    for (let i = b; i < m.n; i += row) { const p = i * S, q = (i + row - 1) * S; for (let k = 3; k < 6; k++) V[p + k] = V[q + k] = V[p + k] + V[q + k]; }
    for (let i = b; i < m.n; i++) { const o = i * S, l = Math.hypot(V[o + 3], V[o + 4], V[o + 5]) || 1; V[o + 3] /= l; V[o + 4] /= l; V[o + 5] /= l; }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
