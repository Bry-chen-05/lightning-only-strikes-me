/* Glue: input, the frame loop, the words on screen, and what carries over from one life to the next. */
(function (root) {
  'use strict';
  const N = root.NLP, V = N.view, A = N.audio, C = N.CFG, $ = (id) => document.getElementById(id), s = N.s, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const KEY = 'only-strikes-me-4', OLD = 'only-strikes-me-3', Q = new URLSearchParams(location.search), coarse = matchMedia('(pointer: coarse)').matches;
  let S = null, scene = 'title', last = 0, dev = coarse ? 'touch' : 'keys', auto = null;

  /* ------------------------------- memory --------------------------- */
  const fresh = () => ({ life: 1, debt: 0, up: {}, ghost: null, ghostHero: 'sword', hero: 'sword', k: {}, years: 0, from: 0, taught: false, known: [], kills: 0, best: 0, realm: 0, ends: [] });
  let meta = fresh(), opt = { mouse: false, lang: 'en', picked: false, sound: true, vm: 8, ve: 8, level: 0, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, fixed: false, size: 1 };
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { Object.assign(meta, d.meta); Object.assign(opt, d.opt); } else { const o = JSON.parse(localStorage.getItem(OLD) || 'null'); if (o) { ['hero', 'k', 'taught', 'known', 'kills', 'best'].forEach((q) => { if (o.meta[q] !== undefined) meta[q] = o.meta[q]; }); Object.assign(opt, o.opt); } } } catch (e) { /* private window: play without memory */ }
  if (!N.HEROES.includes(meta.hero)) meta.hero = 'sword'; if (!N.HEROES.includes(meta.ghostHero)) { meta.ghostHero = 'sword'; meta.ghost = null; } Object.keys(meta.up).forEach((k) => { if (!N.UP[k]) delete meta.up[k]; }); if (meta.ends.length) meta.ends = ['up']; // a save from a version that had more in it
  if (!opt.picked) opt.lang = 'en'; // English until somebody picks Chinese themselves
  if (Q.get('lang')) opt.lang = Q.get('lang') === 'en' ? 'en' : 'zh';
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ meta, opt })); } catch (e) { /* fine */ } }
  function lang() { N.lang = opt.lang; document.documentElement.lang = opt.lang === 'zh' ? 'zh-CN' : 'en'; document.title = s('title'); hud(true); }
  if (opt.mouse && dev === 'keys') dev = 'mouse';

  /* -------------------------------- input --------------------------- *
   * WASD and two keys. The pointer never steers unless you ask it to: on a
   * laptop your palm is always on the trackpad.
   */
  const keys = new Set(), mouse = { x: innerWidth * 0.6, y: innerHeight * 0.4 }, inp = { x: 0, z: 0, dash: false, k: false, aim: null }, ease = { x: 0, z: 0 }, finger = (e) => e.pointerType === 'touch' || e.pointerType === 'pen'; let press = false, pressK = false, aim = null;
  function use(d) { if (dev === d) return; dev = d; dress(); hud(true); if (S && S.tut) lessonText(); if (held) heldText(); }
  /** What the page looks like depends on what's in your hands. */
  function dress() { const c = document.body.classList; ['keys', 'mouse', 'touch', 'pad'].forEach((k) => c.toggle(k, k === dev)); ['small', 'big'].forEach((k, i) => c.toggle(k, opt.size === i * 2)); tags.n = 0; }
  const cv = $('c');
  addEventListener('pointermove', (e) => { if (finger(e) || !opt.mouse) return; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) use('mouse'); mouse.x = e.clientX; mouse.y = e.clientY; });
  cv.addEventListener('pointerdown', (e) => {
    A.unlock(); e.preventDefault(); if (!finger(e)) { if (!opt.mouse) return; use('mouse'); mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 2) pressK = true; else press = true; return; }
    use('touch'); if (scene === 'play' && !panel.open) T.down(e);
  });
  addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('dblclick', (e) => e.preventDefault());
  /* Phones and tablets: see thumbs.js. Three of the five go somewhere with J, and those three can be aimed. */
  const DASH = { sword: 1, shade: 1, storm: 1 }, soon = () => S.pend > 0 || held[0] === 'j' || (S.strike && S.strike.spot && (S.strike.at - S.beat) / S.bps < 0.2 && !N.clear(S));
  const T = N.thumbs({ fire(k, a) { if (scene !== 'play' || panel.open) return; if (k === 'k') { pressK = true; return; } press = true; aim = a; if (a) meta.k.aimed = 1; }, aims: () => scene === 'play' && !!DASH[S.hero] && S.p.ch > 0 && !(S.p.dome > 0), now: () => !!soon(), fixed: () => opt.fixed });
  ['bJ', 'bK'].forEach((id) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); A.unlock(); if (finger(e)) { use('touch'); T.grab(id, e); return; } if (id === 'bJ') { press = true; aim = null; } else pressK = true; b.classList.add('down'); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => b.addEventListener(t, (e) => { if (!finger(e)) b.classList.remove('down'); })); });
  document.addEventListener('gesturestart', (e) => e.preventDefault()); // two thumbs on an iPhone are not a pinch
  const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', (e) => {
    A.unlock(); if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.code; if (panel.open) { if (k === 'KeyM') { if (!e.repeat) { mute(); if (panel.again) panel.again(); } return; } if (MOVE[k]) { keys.delete(k); keys.add(k); } panelKey(e); return; }
    if (k === 'Escape' || k === 'KeyP') { if (scene === 'play') pause(); return; } if (k === 'KeyM') { if (!e.repeat) mute(); return; }
    if (MOVE[k]) { use('keys'); if (!e.repeat) { keys.delete(k); keys.add(k); } e.preventDefault(); } else if (k === 'KeyJ' || k === 'Space') { if (!e.repeat) press = true; if (dev !== 'mouse') use('keys'); e.preventDefault(); } else if (k === 'KeyK') { if (!e.repeat) pressK = true; if (dev !== 'mouse') use('keys'); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => { if (e.key === 'Meta') keys.clear(); keys.delete(e.code); }); // a Mac never tells you about keys you let go of while Command is down
  /* Inside someone else's page (itch.io) the keys go to that page until the game is touched once. Ask for them, and say so if we don't have them. */
  const hear = () => document.body.classList.toggle('deaf', window.top !== window && !document.hasFocus());
  addEventListener('focus', hear); addEventListener('blur', () => setTimeout(hear, 0)); addEventListener('pointerdown', () => { window.focus(); setTimeout(hear, 0); }, true); window.focus(); hear(); setInterval(hear, 400); // not every browser reports the first loss
  addEventListener('blur', () => { keys.clear(); T.reset(); if (scene === 'play' && !panel.open && !auto) pause(); }); document.addEventListener('visibilitychange', () => { A.sleep(document.hidden); if (document.hidden && scene === 'play' && !panel.open && !auto) pause(); });
  function mute() { opt.sound = !opt.sound; A.set(opt.sound); save(); }
  const was = {}; const gamepad = () => (navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null);
  function pad() {
    const gp = gamepad(); if (!gp) return null; const b = (L) => L.some((i) => gp.buttons[i] && gp.buttons[i].pressed), edge = (n, v) => { const q = v && !was[n]; was[n] = v; return q; }, gx = gp.axes[0] || 0, gz = gp.axes[1] || 0;
    const o = { x: gx, z: gz, far: Math.hypot(gx, gz) > 0.22, j: edge('j', b([0, 5, 7])), k: edge('k', b([1, 2, 4, 6])), go: edge('go', b([15, 13]) || gx > 0.6 || gz > 0.6), up: edge('up', b([14, 12]) || gx < -0.6 || gz < -0.6), menu: edge('menu', b([9])) }; if (o.far || o.j || o.k) use('pad'); return o;
  }
  function read(dt) {
    let x = 0, z = 0; const g = pad(); if (g) { if (g.j) press = true; if (g.k) pressK = true; if (g.menu) { pause(); return; } }
    if (dev === 'keys') { keys.forEach((k) => { const m = MOVE[k]; if (m) { if (m[0]) x = m[0]; else z = m[1]; } }); const o = N.wasd(ease, x, z, dt, {}); x = o.x; z = o.z; } // of two opposite keys, the later one counts
    else if (dev === 'pad') { if (g && g.far) { x = g.x; z = g.z; } } else if (dev === 'touch') { T.beat(); x = T.st.dx; z = T.st.dz; } else if (S) { const q = V.pick(mouse.x, mouse.y), dx = q[0] - S.p.x, dz = q[1] - S.p.z, L = Math.hypot(dx, dz) || 1, m = clamp((L - 0.7) / 2.6, 0, 1); x = (dx / L) * m; z = (dz / L) * m; }
    inp.x = x; inp.z = z; inp.dash = press; inp.aim = press ? aim : null; inp.k = pressK; press = pressK = false; aim = null;
  }
  /** What to call the two buttons in a sentence. */
  const names = () => ({ j: N.sBy('jName', dev), k: N.sBy('kName', dev) });
  const tip = (k, p) => s(k, Object.assign(names(), p)).replace(/ (?=「)/g, '');

  /* -------------------------------- words --------------------------- */
  let sayT = 0; const line = { p: '', q: '' };
  function say(p, q, sec, hot, up) { const el = $('say'); sayT = sec || 0; if (!p) { el.classList.remove('on', 'hot'); line.p = ''; return; } if (line.p !== p || line.q !== q) { el.firstElementChild.textContent = p; el.lastElementChild.textContent = q || ''; line.p = p; line.q = q; } el.className = 'on' + (hot ? ' hot' : '') + (up ? ' up' : ''); }
  function pop(text, x, y, z, size, cls, top) { const at = V.project(x, y, z); if (!at) return; const box = $('pops'); while (box.childElementCount > 9) box.firstElementChild.remove(); const el = document.createElement('span'), em = document.createElement('em'); em.textContent = text; em.style.fontSize = size + 'px'; if (top) { const i = document.createElement('i'); i.textContent = top[0]; i.className = top[1]; i.style.fontSize = top[2] + 'px'; em.prepend(i); } el.className = cls || 'n'; el.appendChild(em); box.appendChild(el); const half = Math.min(em.offsetWidth / 2 + 10, V.w / 2); el.style.transform = 'translate(' + clamp(at[0], half, V.w - half) + 'px,' + clamp(at[1], 80 + em.offsetHeight / 2, V.h - 70) + 'px)'; em.addEventListener('animationend', () => el.remove()); }
  let earnT = 0; function earn() { const t = performance.now(); if (scene !== 'play' || t < earnT) return; earnT = t + 90; kick('way', 'hit'); }
  /** Years, short enough to read at a glance. */
  const yrs = (v) => (v < 10 ? String(Math.round(v * 10) / 10) : N.big(v));
  const seen = {}; function put(id, v) { if (seen[id] !== v) { seen[id] = v; $(id).textContent = v; } } function scale(id, v) { v = Math.round(v * 1000) / 1000; if (seen[id] !== v) { seen[id] = v; $(id).style.transform = 'scaleX(' + v + ')'; } }
  function cls(id, c, on) { const k = id + c; if (seen[k] !== on) { seen[k] = on; $(id).classList.toggle(c, on); } }
  function kick(id, c) { const el = $(id); el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
  function hud(force) {
    if (!S || scene !== 'play') return; if (force) Object.keys(seen).forEach((k) => delete seen[k]); const y = Math.max(0, Math.ceil(S.years)); put('yr', N.big(y)); put('yu', s('yr', { n: y })); scale('fill', clamp(S.years / S.cap, 0, 1)); scale('bank', clamp((S.years + S.bank) / S.cap, 0, 1));
    { const w = meta.life + S.hero + N.world(S.realm) + opt.lang; if (seen.who !== w) { seen.who = w; $('whoT').innerHTML = s('who', { n: meta.life, h: N.heroText(S.hero).n, w: s('worlds')[N.world(S.realm)] }); } } arts(force); duo(force); tags(); way(); shelf(); cls('life', 'low', S.years < 14 * C.mul[S.realm] && !S.tut); cls('life', 'year', V.fx.year > 0.3); cls('flow', 'on', S.flow > 1); if (seen.flowN !== S.flow) { seen.flowN = S.flow; $('flow').innerHTML = s('flow', { n: S.flow }); if (S.flow > 1) kick('flow', 'bump'); }
  }

  /** The one bar that matters: where you are, where you're going, and how many ghosts lie between. In a tribulation it's the thunder that's left. */
  function way() {
    const L = N.LAST, r = S.realm, T = S.phase === 'trib' || (S.phase === 'rise' && S.folds) ? S.folds : null, names = s('realms'), lacks = S.full ? N.lacks(S) : 0, need = S.gems;
    put('xl', T ? s('trib') : names[r]); put('xr', r < L ? names[r + 1] : s('toTop')); scale('prog', T ? 0 : S.full || S.phase === 'rise' ? 1 : clamp(S.bar / S.barNeed, 0, 1)); cls('way', 'trib', !!T); cls('way', 'full', !!S.full); cls('way', 'off', !!S.tut);
    const nt = N.notches(r)[S.notch || 0], key = T || nt === undefined ? 0 : nt; if (seen.cut !== key) { seen.cut = key; $('cut').style.cssText = key ? 'left:' + key * 100 + '%' : 'display:none'; }
    if (T) { if (seen.folds !== T.n + '/' + T.left) { const was = seen.folds; seen.folds = T.n + '/' + T.left; $('folds').innerHTML = Array.from({ length: T.n }, (_, i) => '<i' + (i < T.n - T.left ? ' class="x"' : '') + '></i>').join(''); if (was) kick('way', 'hit'); } } else if (seen.folds !== 0) { seen.folds = 0; $('folds').innerHTML = ''; }
    const n = N.left(S), step = n > 40 ? 5 : n > 14 ? 2 : 1; put('xn', S.phase === 'rise' ? s('ready') : T ? s('folds', { n: T.left }) : lacks ? s('lacks', { n: lacks }) : S.full ? s('ready') : s('left', { n: Math.ceil(n / step) * step }));
    const gk = T || !need ? '' : need.all.join() + '|' + need.L.map((g) => g.k).join() + opt.lang; if (seen.gems !== gk) { seen.gems = gk; $('gems').innerHTML = gk ? need.all.map((k) => '<i class="' + k + (need.L.some((g) => g.k === k) ? '' : ' got') + '">' + N.gemArt(k) + '</i>').join('') : ''; }
  }
  /** What you've studied, one spine each, coloured by its rank. */
  function shelf() { const L = Object.keys(S.arts), key = L.map((k) => k + S.arts[k]).join() + opt.lang; if (seen.shelf === key) return; seen.shelf = key; $('books').innerHTML = L.map((k) => { const b = N.bookText(k, S.arts[k]); return '<i class="t' + b.t + '">' + b.g + '</i>'; }).join(''); }

  /** Your two keys: what they are, whether they're ready, and when they're worth pressing. */
  function duo(force) {
    const h = S.hero, key = [h, dev, opt.lang, S.stat.dashes].join(); if (force || seen.duo !== key) {
      seen.duo = key; seen.pips = -1; const t = N.heroText(h), short = (k) => { const v = N.T[k][dev]; return v ? '<b>' + (Array.isArray(v) ? v[opt.lang === 'zh' ? 0 : 1] : v) + '</b>' : ''; };
      [['bJ', 'j', 'jShort'], ['bK', 'k', 'kShort']].forEach(([id, k, sh]) => { $(id).innerHTML = N.skillArt(h, k) + '<i></i><q></q><span class="grip"></span>' + short(sh) + '<em>' + esc(t[k]) + '</em>' + (k === 'j' && S.stat.dashes > 1 ? '<u>' + '<s></s>'.repeat(S.stat.dashes) + '</u>' : ''); seen[id + 'c'] = -1; });
    }
    const p = S.p, st = S.stat, sweep = (id, v, sec) => { v = Math.round(clamp(v, 0, 1) * 60) / 60; const t = v > 0 && sec > 0.05 ? (sec < 1 ? sec.toFixed(1) : String(Math.ceil(sec))) : ''; if (seen[id + 't'] !== t) { seen[id + 't'] = t; $(id).querySelector('q').textContent = t; } if (seen[id + 'c'] !== v) { if (!v && seen[id + 'c'] > 0) kick(id, 'back'); seen[id + 'c'] = v; $(id).style.setProperty('--c', v); } };
    const k = N.k(S), able = k === 'go' || k === 'catch', dome = p.dome > 0;
    sweep('bJ', p.ch > 0 ? 0 : p.cdT / st.jcd, p.cdT); cls('bJ', 'aims', dev === 'touch' && !!DASH[h]); cls('bJ', 'now', !dome && p.ch > 0 && (S.pend > 0 || held[0] === 'j' || (S.D.show && N.jay(S)))); cls('bJ', 'out', p.ch < 1);
    sweep('bK', dome ? 0 : S.blade ? 1 : p.kT > 0 ? p.kT / st.kcd : 0, S.blade || dome ? 0 : p.kT); cls('bK', 'out', !able && !dome); cls('bK', 'hot', held[0] === 'k' || k === 'catch' || (able && N.worth(S) >= 1)); cls('bK', 'live', dome); cls('bK', 'off', !!S.tut); cls('bJ', 'off', !!S.tut); // while you learn to fly there's only flying
    if (st.dashes > 1 && seen.pips !== p.ch) { seen.pips = p.ch; [...$('bJ').querySelectorAll('s')].forEach((q, i) => { q.className = i < p.ch ? 'f' : ''; }); }
  }
  /** The four shapes along the bottom: dark until you've met them, lit while your line spells them. */
  function arts(force) {
    const el = $('arts'); cls('arts', 'off', !!S.tut && S.tut !== 'ring'); const open = N.open(S), up = (k) => Object.keys(N.UPOF).reduce((a, u) => a + (N.UPOF[u] === k ? S.up[u] || 0 : 0), 0), key = N.SHAPES.map((k) => (open.includes(k) ? 'o' : '') + (S.known.includes(k) ? 'k' : '') + up(k)).join() + opt.lang + S.realm + Object.keys(N.GIFT).map((k) => S.up[k] || 0), gifts = Object.keys(N.GIFT).filter((k) => S.realm >= N.GIFT[k]);
    if (force || seen.arts !== key) { seen.arts = key; el.innerHTML = N.SHAPES.map((k) => '<div class="art' + (S.known.includes(k) ? '' : ' un') + (open.includes(k) ? '' : ' off') + '">' + N.icon(k) + '<span>' + '<i></i>'.repeat(up(k)) + '</span></div>').join('') + gifts.map((k) => '<div class="art gift ' + k + '"><b>' + N.upText(k).g + '</b><span>' + '<i></i>'.repeat(S.up[k] || 0) + '</span></div>').join(''); seen.artOn = seen.giftOn = ''; }
    { const lit = gifts.map((k) => +(k === 'pearl' ? S.pearl.on : k === 'soul' ? !!S.soul && S.soul.out > 0 : k === 'rift' ? S.rifts.length > 0 : k === 'titan' ? !!S.titan : S.fields.length > 0)), w = lit.join(); if (seen.giftOn !== w) { seen.giftOn = w; lit.forEach((v, i) => el.children[N.SHAPES.length + i].classList.toggle('on', !!v)); } }
    const on = S.read && !S.tut ? S.read.kinds : S.read && S.tut === 'ring' ? S.read.kinds.filter((k) => k === 'ring') : [], q = on.join(); if (seen.artOn !== q) { seen.artOn = q; N.SHAPES.forEach((k, i) => el.children[i].classList.toggle('on', on.includes(k))); }
  }
  /** Where the buttons and the stick are, so that nothing gets drawn under a thumb. */
  function keepOut() { tags.top = $('way').getBoundingClientRect().bottom + 28; const j = $('bJ').getBoundingClientRect(), k = $('bK').getBoundingClientRect(), t = dev === 'touch' ? $('stick').getBoundingClientRect() : { width: 0 }; tags.R = { w: j.width ? V.w - Math.min(j.left, k.left) + 26 : 0, h: j.width ? V.h - Math.min(j.top, k.top) + (dev === 'touch' ? 44 : 30) : 0, sw: t.width ? t.right + 22 : 0, sh: t.width ? V.h - t.top + 26 : 0 }; }
  /** Captains, treasures and manuals out of sight still show at the edge of the screen. */
  function tags() {
    const box = $('tags'), P = S.phase === 'play'; if (!(tags.n = (tags.n || 0) % 40)) keepOut(); const R = tags.R; tags.n++; const L = !P ? [] : (S.book ? [{ x: S.book.x, z: S.book.z, h: 1.6, c: 'bk t' + Math.floor(S.book.rank / 3), g: N.bookArt }] : []).concat(S.gems ? S.gems.L.map((g) => ({ x: g.x, z: g.z, h: 1.6, c: 'gm' + (S.full ? ' now' : ''), g: N.gemArt(g.k) })) : [], S.foes.filter((f) => f.sigs && !f.dead && f.t > 0.2).map((f) => ({ x: f.x, z: f.z, h: 2.4, c: '', sigs: f.sigs }))); let n = 0; const m = 34, cx = V.w / 2, cy = V.h / 2, roof = tags.top || 130;
    L.forEach((f) => { const at = V.project(f.x, f.h, f.z) || [0, 0]; if (n > 6 || (at[0] > 24 && at[0] < V.w - 24 && at[1] > (Math.abs(at[0] - V.w / 2) < V.w * 0.2 ? (tags.top || 130) - 30 : 54) && at[1] < V.h - 14)) return; let el = box.children[n]; if (!el) { el = document.createElement('div'); el.innerHTML = '<b></b><i></i>'; box.appendChild(el); } const key = f.sigs ? f.sigs.join() : f.g; if (el.dataset.k !== key) { el.dataset.k = key; el.firstElementChild.innerHTML = f.sigs ? f.sigs.map(N.icon).join('') : f.g; } const dx = at[0] - cx, dy = at[1] - cy, k = Math.min((cx - m) / Math.abs(dx || 1), (dy < 0 ? cy - roof : cy - m - 72) / Math.abs(dy || 1)), x = cx + dx * k; let y = cy + dy * k; if (x > V.w - R.w) y = Math.min(y, V.h - R.h); else if (x < R.sw) y = Math.min(y, V.h - R.sh); el.className = 'tag-e ' + f.c; el.style.transform = 'translate(' + x + 'px,' + y + 'px)'; el.lastElementChild.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)'; n++; });
    for (let i = n; i < box.children.length; i++) if (box.children[i].className) box.children[i].className = '';
  }

  /* -------------------------------- panels -------------------------- */
  const panel = { open: false, at: 0, back: null, sel: -1, nav: null, wait: 320, menu: false, again: null };
  /** Everything here works from the keyboard: move with WASD, J takes it, K goes back. `o.at` is what's picked to begin with, `o.wait` how long a hammered J is ignored. */
  function show(html, dim, on, back, o) {
    o = o || {}; const el = $('panel'); el.innerHTML = html; el.className = 'on' + (dim ? ' dim' : ''); panel.open = true; document.body.classList.add('panel'); panel.at = performance.now(); panel.back = back || null; panel.nav = o.nav || null; panel.menu = !!o.menu; panel.again = o.again || null; panel.wait = o.wait || 320; panel.sel = -1;
    buttons().forEach((b, i) => { b.addEventListener('click', (e) => { if (performance.now() - panel.at < panel.wait) return; A.unlock(); on(b.dataset.a, b, e); }); b.addEventListener('pointermove', (e) => { if (opt.mouse && e.pointerType !== 'touch' && i !== panel.sel && (e.movementX || e.movementY)) choose(i); } /* with the keyboard, a brushed trackpad must not change what J takes */); b.addEventListener('focus', () => { if (panel.sel !== i) choose(i, true); }); });
    el.scrollTop = 0; choose(o.at || 0, true);
  }
  const buttons = () => [...$('panel').querySelectorAll('[data-a]')];
  function choose(i, quiet) { const B = buttons(); if (!B.length) return; i = (i + B.length) % B.length; panel.sel = i; B.forEach((b, j) => b.classList.toggle('sel', j === i)); if (document.activeElement !== B[i]) B[i].focus({ preventScroll: quiet }); if (!quiet) A.play('hover'); }
  function hide() { const el = $('panel'); el.className = ''; el.innerHTML = ''; panel.open = false; panel.again = null; press = pressK = false; document.body.classList.remove('panel'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  function panelKey(e) {
    const k = e.code, B = buttons(), big = B.filter((b) => !b.classList.contains('txt')); if (k === 'Tab') return; if (/^(Key[WASDJK]|Arrow\w+|Space|Enter|Digit\d)$/.test(k)) e.preventDefault(); if (!coarse && dev === 'touch') use('keys');
    if (/^Digit[1-9]$/.test(k)) { if (big[+k[5] - 1]) big[+k[5] - 1].click(); } else if (MOVE[k]) { const m = MOVE[k], d = m[0] + m[1], el = $('panel'), was = el.scrollTop; if (m[1] && !panel.menu && el.scrollHeight > el.clientHeight + 8) { el.scrollTop += m[1] * 120; if (el.scrollTop !== was) return; } if (e.repeat) return; if (!(panel.nav && panel.nav(m))) choose(panel.sel + d); }
    else if ((k === 'KeyJ' || k === 'Space' || k === 'Enter') && !e.repeat) { if (B[panel.sel]) B[panel.sel].click(); } else if ((k === 'KeyK' || k === 'Escape') && !e.repeat && panel.back && performance.now() - panel.at > panel.wait) panel.back();
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const btn = (a, t, c) => '<button class="' + (c || 'btn') + '" data-a="' + a + '">' + t + '</button>';
  const at = (a) => Math.max(0, buttons().findIndex((b) => b.dataset.a === a)); // back to the button you came from
  /* One list, top to bottom, the same from the title and from a pause. Each row: its name on the left, what it's set to on the right. */
  const SET = {
    lang: { n: 'language', v: () => s('me'), go: () => { opt.lang = opt.lang === 'zh' ? 'en' : 'zh'; opt.picked = true; lang(); } },
    sound: { n: 'sound', v: () => s(opt.sound ? 'on' : 'off'), go: () => mute() },
    vm: { n: 'music', bar: true }, ve: { n: 'effects', bar: true },
    level: { n: 'diff', v: () => s('levels')[opt.level], go: (d) => { opt.level = (opt.level + d + 5) % 5; if (S && scene === 'play') N.level(S, opt.level); } },
    hands: { n: 'steer', v: () => s(opt.mouse ? 'byMouse' : 'byKeys'), go: () => { opt.mouse = !opt.mouse; use(opt.mouse ? 'mouse' : 'keys'); } },
    stick: { n: 'stick', v: () => s(opt.fixed ? 'fixed' : 'follow'), go: () => { opt.fixed = !opt.fixed; } },
    size: { n: 'size', v: () => s('sizes')[opt.size], go: (d) => { opt.size = (opt.size + d + 3) % 3; dress(); } },
    calm: { n: 'calmFx', v: () => s(opt.calm ? 'on' : 'off'), go: () => { opt.calm = !opt.calm; V.fx.calm = opt.calm; } },
    full: { n: 'full', v: () => s(document.fullscreenElement ? 'on' : 'off'), go: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } }
  };
  function settings(back) {
    const play = scene === 'play', rows = ['lang', '', 'sound', 'vm', 've', ''].concat(play ? ['level'] : [], dev === 'touch' ? ['stick', 'size'] : ['hands'], ['calm'], document.fullscreenEnabled ? ['full'] : [], !play && (meta.life > 1 || meta.taught) ? ['', 'wipe'] : []), L = rows.filter((k) => k); let sel = 0;
    const volume = (k, v) => { v = clamp(v, 0, 10); if (v === opt[k] && opt.sound) return; opt[k] = v; if (!opt.sound) mute(); A.mix(opt.vm / 8, opt.ve / 8); if (k === 'vm') A.taste(); else A.play('form', 'ring'); };
    const row = (k) => { if (!k) return '<hr>'; if (k === 'wipe') return '<button class="opt" data-a="wipe"><span>' + s('erase') + '</span><b class="bad">' + s('wipe') + '</b></button>'; const q = SET[k]; return '<button class="opt' + (q.bar && !opt.sound ? ' mute' : '') + '" data-a="' + k + '"><span>' + s(q.n) + '</span>' + (q.bar ? '<b class="vol">' + Array.from({ length: 10 }, (_, i) => '<i' + (i < opt[k] ? ' class="f"' : '') + '></i>').join('') + '</b>' : '<b><i class="ar">‹</i><em>' + esc(q.v()) + '</em><i class="ar">›</i></b>') + '</button>'; };
    const turn = (k, d, x) => { if (k === 'wipe') { if (!d || x !== undefined) ask(() => settings(back)); return; } const q = SET[k]; sel = L.indexOf(k); if (q.bar) volume(k, x !== undefined ? Math.ceil(x * 10) : d ? opt[k] + d : opt[k] >= 10 ? 0 : opt[k] + 1); else { q.go(d || 1); A.play('click'); } save(); draw(true); };
    const draw = (again) => {
      show('<div class="mid sheet"><h2>' + s('settings') + '</h2><div class="opts">' + rows.map(row).join('') + '</div>' + btn('back', s('back') + cap('k')) + '<p class="sub ctl">' + N.sBy('setKeys', dev) + '</p></div>', true, (a, b, e) => {
        if (a === 'back') { back(); return; } if (!e || !e.detail) { turn(a, 0); return; } // from the keyboard
        const w = b.querySelector('b').getBoundingClientRect(), x = (e.clientX - w.left) / w.width; turn(a, x < 0.4 && x >= 0 ? -1 : 1, SET[a] && SET[a].bar ? (x < -0.02 ? undefined : clamp(x, 0, 1)) : a === 'wipe' ? 1 : undefined);
      }, back, { at: sel, wait: again ? 1 : 260, menu: true, again: () => { sel = Math.max(0, panel.sel); draw(true); }, nav: (m) => { if (m[1]) return false; const k = L[panel.sel]; if (k && k !== 'wipe') turn(k, m[0]); return true; } });
    };
    draw();
  }
  document.addEventListener('fullscreenchange', () => { if (panel.open && panel.again) panel.again(); });

  function stage(hero) { S = N.newGame({ hero }); S.t = 2.2; S.strike = null; S.foes = []; drift(0); drift(0.016); V.reset(); V.wipe(); V.setPeaks(S.peaks, 1); V.snapPal('title'); V.look.mode = 'title'; V.look.from = null; }
  function title(first) {
    scene = 'title'; document.body.className = ''; dress(); $('hud').classList.add('off'); say(''); held = ''; A.unfollow(); A.calm(true);
    V.look.who = false; if (first !== 'again') stage(meta.hero); const pick = () => { A.play('birth'); rebirth(); };
    const go = meta.life > 1 ? s('startN', { n: meta.life }) : meta.ends.length ? s('startUp') : meta.taught ? s('startN', { n: 1 }) : s('start');
    show('<div class="title"><h1>' + s('title') + '</h1><p class="tag">' + s('tag') + '</p><p class="four">' + N.SHAPES.map((k) => '<span>' + N.icon(k) + s('word')[k][opt.lang === 'zh' ? 0 : 1] + '</span>').join('') + '</p><div class="menu">' + btn('go', go + cap('j')) + btn('set', s('settings'), 'btn dark') + btn('lang', s('other'), 'btn dark') + '</div><p class="ctl">' + N.sBy('ctl', dev) + '</p><p class="turn">' + s('turn') + '</p><p class="deaf">' + s('deaf') + '</p><p class="credit">' + s('credit') + '</p></div>', false, (a) => {
      if (a === 'go') pick(); else if (a === 'set') { A.play('click'); settings(() => { title('again'); choose(at('set'), true); }); } else if (a === 'lang') { SET.lang.go(); save(); A.play('click'); title('again'); choose(at('lang'), true); panel.at = 0; }
    }, null, { menu: true });
  }
  /** The key that presses this, drawn as a key. */
  const cap = (k) => (dev === 'keys' ? '<kbd>' + k.toUpperCase() + '</kbd>' : dev === 'pad' ? '<kbd>' + (k === 'j' ? 'A' : 'B') + '</kbd>' : '');
  /** Before every life: who is it this time? The one you're looking at flies past behind the words. */
  function rebirth(line) {
    V.look.who = true;
    const H = N.HEROES; let i = Math.max(0, H.indexOf(meta.hero)); if (scene !== 'title') { scene = 'title'; document.body.className = ''; dress(); $('hud').classList.add('off'); stage(H[i]); A.calm(true); V.fx.fade = 1; V.fx.fadeC = [0.02, 0.03, 0.05]; }
    const go = () => { A.play('birth'); save(); begin(); }, turn = (n) => { const was = i; i = (n + H.length) % H.length; if (i === was) return; meta.hero = S.hero = H[i]; V.born(S); A.play('who', H[i]); draw(true); }, hard = (n) => { if (n === opt.level) return; opt.level = n; save(); A.play('pick'); draw(true); }, W = N.WORLD.map((_, w) => w).filter((w) => !w || meta.realm >= N.WORLD[w]), where = (w) => { if (w === meta.from) return; meta.from = w; save(); A.play('pick'); draw(true); }; if (!W.includes(meta.from)) meta.from = 0; let row = 0; // W and S go from row to row, A and D along it
    const draw = (again) => {
      const t = N.heroText(H[i]);
      const key = (k) => { const v = N.T[k + 'Short'][dev]; return v ? '<kbd>' + (Array.isArray(v) ? v[opt.lang === 'zh' ? 0 : 1] : v) + '</kbd>' : ''; }, art = (k) => '<div class="' + k + '">' + N.skillArt(H[i], k) + '<span><b>' + key(k) + esc(t[k]) + '</b><small>' + esc(t[k + 'd']) + '</small></span></div>';
      show('<div class="title who"><h2>' + s('pickH') + '</h2>' + (line ? '<p class="fate">' + esc(line) + '</p>' : '') + '<div class="five row' + (row === 0 ? ' at' : '') + '">' + H.map((h, j) => { const u = N.heroText(h); return '<button class="face ' + h + (j === i ? ' me' : '') + '" data-a="' + h + '"><b>' + u.g + '</b><small>' + esc(u.r) + '</small></button>'; }).join('') + '</div><div class="bio ' + H[i] + '"><h3>' + esc(opt.lang === 'zh' ? t.n : t.n + ', the ' + t.w) + '<small>' + esc(t.q) + '</small></h3>' + art('j') + art('k') + '</div><div class="lvls row' + (row === 1 ? ' at' : '') + '"><span>' + s('diff') + '</span>' + [0, 1, 2, 3, 4].map((q) => '<button class="lvl txt' + (q === opt.level ? ' me' : '') + '" data-a="lv' + q + '">' + s('levels')[q] + '</button>').join('') + '<small>' + s('levelD')[opt.level] + '</small></div>' + (W.length > 1 ? '<div class="lvls row' + (row === 2 ? ' at' : '') + '"><span>' + s('from') + '</span>' + W.map((w) => '<button class="lvl txt' + (w === meta.from ? ' me' : '') + '" data-a="wo' + w + '">' + s('worlds')[w] + '</button>').join('') + '</div>' : '') + '<div class="act">' + btn('go', s('pickGo') + cap('j')) + (!meta.taught && i === 0 ? '<em>' + s('pickFirst') + '</em>' : '') + btn('back', s('back') + cap('k'), 'txt') + '</div>' + (dev === 'keys' ? '<p class="ctl">' + s('pickKeys') + '</p>' : '') + '</div>', false, (a) => { if (a === 'go') go(); else if (a === 'back') title('again'); else if (/^lv/.test(a)) { row = 1; hard(+a[2]); } else if (/^wo/.test(a)) { row = 2; where(+a[2]); } else if (H.indexOf(a) === i) go(); else turn(H.indexOf(a)); }, () => title('again'), { at: H.length + 5 + (W.length > 1 ? W.length : 0), wait: again ? 1 : 420, nav: (m) => { if (m[1]) { const n = clamp(row + m[1], 0, W.length > 1 ? 2 : 1); if (n !== row) { row = n; A.play('hover'); draw(true); } } else if (row === 0) turn(i + m[0]); else if (row === 1) hard(clamp(opt.level + m[0], 0, 4)); else where(W[clamp(W.indexOf(meta.from) + m[0], 0, W.length - 1)]); return true; } });
      if (again) $('panel').firstElementChild.classList.add('still');
    }; draw();
  }
  function ask(back) { show('<div class="mid"><h2>' + s('wipe') + '</h2><p class="sub">' + s('wipeQ') + '</p><div class="duo">' + '<button data-a="n"><b>' + s('no') + '</b></button><button class="red" data-a="y"><b>' + s('yes') + '</b></button></div></div>', true, (a) => { if (a === 'y') { meta = fresh(); save(); title(); } else back(); }, back); }
  /** What you can cast, and what you've done to it. */
  function book() { const open = N.open(S); return '<div class="book">' + N.SHAPES.filter((k) => S.known.includes(k) || (open.includes(k) && meta.taught)).map((k) => { const u = N.shapeText(k), own = Object.keys(S.up).filter((q) => N.UPOF[q] === k && S.up[q]).map((q) => N.upText(q).n + (S.up[q] > 1 ? ' ' + S.up[q] : '')); return '<div>' + N.icon(k) + '<span><b>' + esc(u.n) + '</b> ' + esc(u.f) + '<small>' + esc(u.d) + (own.length ? ' · <em>' + esc(own.join(opt.lang === 'zh' ? '、' : ', ')) + '</em>' : '') + '</small></span></div>'; }).join('') + Object.keys(N.GIFT).filter((k) => S.realm >= N.GIFT[k]).map((k) => '<div class="gift"><i>' + N.upText(k).g + '</i><span><b>' + esc(s('gift')[k][0]) + '</b><small>' + esc(s('gift')[k][1]) + (S.up[k] ? ' · <em>' + esc(N.upText(k).n + (S.up[k] > 1 ? ' ' + S.up[k] : '')) + '</em>' : '') + '</small></span></div>').join('') + '</div>' + (Object.keys(S.arts).length ? '<div class="book mans">' + Object.keys(S.arts).map((k) => { const b = N.bookText(k, S.arts[k]); return '<div><i class="t' + b.t + '">' + b.g + '</i><span><b>' + esc(b.n) + '</b> ' + esc(b.r) + '<small>' + esc(b.d) + '</small></span></div>'; }).join('') + '</div>' : ''); }
  /** Your own two keys, for when you've forgotten. */
  function mine() { const t = N.heroText(S.hero), own = (i) => { const u = N.HEROUP[S.hero][i]; return S.up[u] ? ' · <em>' + esc(N.upText(u).n + (S.up[u] > 1 ? ' ' + S.up[u] : '')) + '</em>' : ''; }, key = (k) => { const v = N.T[k + 'Short'][dev]; return v ? '<kbd>' + (Array.isArray(v) ? v[opt.lang === 'zh' ? 0 : 1] : v) + '</kbd>' : ''; }; return '<div class="book two">' + ['j', 'k'].map((k, i) => '<div>' + N.skillArt(S.hero, k) + '<span><b>' + key(k) + esc(t[k]) + '</b><small>' + esc(t[k + 'd']) + own(i) + '</small></span></div>').join('') + '</div>'; }
  function pause() {
    if (panel.open || !S || !['play', 'trib'].includes(S.phase)) return; const back = () => { hide(); keys.clear(); S.ease = 0.5; };
    const draw = (a) => { show('<div class="mid rest"><h2>' + s('paused') + '</h2><div class="menu">' + btn('go', s('resume') + cap('j')) + btn('set', s('settings'), 'btn dark') + (S.tut ? '' : btn('moves', s('moves'), 'btn dark')) + btn('quit', s('quit'), 'btn dark') + '</div><p class="sub ctl">' + N.sBy('ctl', dev) + '</p>' + mine() + '</div>', true, (b) => {
      if (b === 'go') back(); else if (b === 'quit') title(); else { A.play('click'); const again = () => { draw(); choose(at(b), true); }; if (b === 'set') settings(again); else show('<div class="mid list"><h2>' + s('moves') + '</h2>' + mine() + book() + '<p class="go">' + btn('back', s('back') + cap('k')) + '</p></div>', true, again, again); }
    }, back, { menu: true }); };
    A.unfollow(); draw();
  }
  $('pauseB').addEventListener('click', () => { A.unlock(); if (scene === 'play') pause(); });

  /** A bolt of insight: pick one of three. */
  function insight() {
    const face = (id) => { const h = N.ownerOf(id); return h ? N.skillArt(h, N.HEROUP[h].indexOf(id) ? 'k' : 'j') : N.UPOF[id] ? N.icon(N.UPOF[id]) : N.upText(id).g; }, tag = (id) => { const h = N.ownerOf(id); return h ? '<span class="for">' + esc(N.heroText(h)[N.HEROUP[h].indexOf(id) ? 'k' : 'j']) + '</span>' : N.GIFT[id] ? '<span class="for">' + esc(s('gift')[id][0]) + '</span>' : ''; };
    show('<div class="mid"><h2>' + s('pickT') + '</h2><p class="sub">' + (dev === 'keys' ? s('cardKeys') : s('pickS')) + '</p><div class="cards">' + S.offer.map((id) => { const u = N.upText(id), lv = S.up[id] || 0; return '<button class="card' + (N.ownerOf(id) ? ' own' : N.GIFT[id] ? ' gift' : '') + '" data-a="' + id + '"><span class="lv">' + Array.from({ length: N.UP[id] }, (_, j) => '<i' + (j <= lv ? ' class="f"' : '') + '></i>').join('') + '</span>' + tag(id) + '<div class="g">' + face(id) + '</div><div class="n">' + esc(u.n) + '</div><div class="d">' + esc(u.d) + '</div></button>'; }).join('') + '</div></div>', true, (id) => { A.play('pick'); hide(); N.choose(S, id); }, null, { at: 1, wait: 620 });
  }
  /** Somebody's manual. Read what it does, then study it or leave it where it lay. */
  function study() {
    const B = S.found; if (!B) return; const b = N.bookText(B.id, B.rank), old = S.arts[B.id], warn = old !== undefined ? s('studyUp', { n: N.rankText(old) }) : ''; say(''); A.play('found', B);
    const key = (k) => (dev === 'keys' || dev === 'pad' ? cap(k) : '');
    show('<div class="mid study t' + b.t + '"><h2>' + s('bookT') + '</h2><div class="tome"><div class="cov"><b>' + b.g + '</b><i>' + esc(b.r) + '</i></div><div class="in"><h3>' + esc(b.n) + '</h3><p>' + esc(b.d) + '</p>' + (warn ? '<p class="w">' + esc(warn) + '</p>' : '') + '</div></div><div class="duo two"><button class="yes" data-a="y"><b>' + s('study') + key('j') + '</b></button><button data-a="n"><b>' + s('skip') + key('k') + '</b></button></div></div>', true, (a) => { hide(); keys.clear(); N.study(S, a === 'y'); drain(); if (a !== 'y') A.play('soft'); }, () => { hide(); keys.clear(); N.study(S, false); drain(); A.play('soft'); }, { wait: 520 });
  }
  function lastBreath() {
    say(''); A.play('last'); const can = N.canBorrow(S), y = Math.round(C.loan * C.mul[S.realm]);
    show('<div class="mid"><h2>' + s('lastT') + '</h2><p class="sub">' + s(can ? 'lastS' : 'noMore') + '</p><div class="duo">' + (can ? '<button class="red" data-a="b"><b>' + s('borrow', { n: N.big(y) }) + '</b><small>' + s('borrowS') + '<br>' + s('borrowN', { a: S.loans + 1, b: C.maxLoans }) + '</small></button>' : '') + '<button data-a="d"><b>' + s('letgo') + '</b><small>' + s('letgoS') + '</small></button></div></div>', true, (a) => { hide(); if (a === 'b') N.borrow(S); else N.die(S); }, null, { wait: 700 }); drain();
  }
  function over() {
    const won = S.phase === 'won'; scene = 'over'; document.body.className = ''; dress(); $('hud').classList.add('off'); held = ''; say(''); A.unfollow(); A.play(won ? 'end' : 'dead'); meta.kills += S.kills; meta.best = Math.max(meta.best, S.best); meta.realm = Math.max(meta.realm, S.realm);
    const rec = S.rec.slice(); S.foes = []; S.trail = []; S.loops = []; S.cols = []; S.orbs = []; S.folds = S.verse = S.gems = S.book = S.eye = S.titan = S.dragon = null; S.rifts = []; S.seeds = []; S.ghost = null; S.soul = null; S.fields = []; S.strike = null; S.realm0 = S.realm; const reached = S.realm; S.realm = 0; S.phase = 'dead'; V.wipe(); V.reset(); V.unroll(rec); V.mode('scroll', 1.5); V.fx.fade = 0.7; V.fx.fadeC = [0.93, 0.90, 0.84]; setTimeout(() => A.calm(true), 1800);
    S.blade = S.shade = null; const owned = Object.keys(S.up).filter((k) => !N.ownerOf(k) && !N.GIFT[k]).sort((a, b) => S.up[b] - S.up[a]), art = owned[0], u = art && N.upText(art), take = (a, g, n, d) => '<button class="take" data-a="' + a + '"><span class="g">' + g + '</span><span><b>' + esc(n) + '</b><small>' + esc(d) + '</small></span></button>';
    const st = (k, v, c) => '<div' + (c ? ' class="' + c + '"' : '') + '><span>' + s(k) + '</span><b>' + v + '</b></div>';
    const draw = () => show('<div class="over"><h2>' + s('overT') + '</h2><div class="stats">' + st('sKills', S.kills) + st('sBest', S.best) + st('sMost', s('mostN', { n: S.most || 0 })) + st('sFlow', S.bestFlow) + st('sRealm', s('realms')[reached]) + (Object.keys(S.arts).length ? st('sWorld', Object.keys(S.arts).length) : '') + (S.loans ? st('sDebt', s('debtN', { n: N.big(S.owed) }), 'owe') : '') + '</div><h3>' + s('takeT') + '</h3>' + take('past', '影', s('k_past'), s('k_pastS')) + (u ? take('art', N.UPOF[art] ? N.icon(N.UPOF[art]) : u.g, u.n + (N.lang === 'zh' ? '（' + s('k_art') + '）' : ''), u.d) : '') + take('years', '寿', s('k_years'), s('k_yearsS')) + '</div>', false, (a) => { A.play('pick'); meta.life++; meta.debt = S.loans; meta.ghost = a === 'past' ? rec : null; meta.ghostHero = S.hero; meta.up = a === 'art' ? { [art]: S.up[art] } : {}; meta.years = a === 'years' ? 20 : 0; save(); between(); }, null, { wait: 700 });
    const mineS = S; setTimeout(() => { if (scene === 'over' && S === mineS) (won ? finale : draw)(); }, won ? 2900 : 2300);
  }
  /** You got there, and that's the end of it: why it was always you, what you did, who made this. No next life. */
  function finale() {
    const st = (k, v) => '<div><span>' + s(k) + '</span><b>' + v + '</b></div>';
    show('<div class="over fin"><h2>' + s('endT') + '</h2><div class="why">' + s('end').map((p) => '<p>' + esc(p) + '</p>').join('') + (S.loans ? '<p class="owe">' + s('endOwe', { n: s('debtN', { n: N.big(S.owed) }) }) + '</p>' : '') + '</div><div class="stats">' + st('sKills', S.kills) + st('sBest', S.best) + st('sMost', s('mostN', { n: S.most || 0 })) + st('sFlow', S.bestFlow) + '</div><p class="the">' + s('theEnd') + '</p><p class="by">' + s('credit') + '</p>' + btn('go', s('endGo') + cap('j')) + '</div>', false, () => { A.play('pick'); meta = Object.assign(fresh(), { hero: meta.hero, k: meta.k, taught: true, known: meta.known, kills: meta.kills, best: meta.best, realm: meta.realm, ends: ['up'] }); save(); title(); }, null, { wait: 3600 });
  }
  function between() { const L = N.T.lives, i = Math.min(meta.life - 1, L.length - 1); rebirth(L[i][opt.lang === 'zh' ? 0 : 1]); }

  /* -------------------------------- a life -------------------------- */
  function begin() {
    hide(); scene = 'play'; document.body.className = 'play'; dress(); const from = S; S = N.newGame({ hero: meta.hero, debt: meta.debt, up: meta.up, ghost: meta.ghost, ghostHero: meta.ghostHero, known: meta.known, level: opt.level, from: meta.from }); held = ''; { const more = (meta.years || 0) * C.mul[S.realm]; S.years += more; S.cap += more; } /* twenty years are worth as much in any world */ if (from && V.look.mode === 'title') { Object.assign(S.p, { x: from.p.x, z: from.p.z, vx: from.p.vx, vz: from.p.vz, ax: from.p.ax, az: from.p.az, hx: from.p.hx, hz: from.p.hz }); S.trail = from.trail; S.ts = from.ts; }
    const t = V.look.mode === 'title'; if (!t) { V.reset(); V.wipe(); } V.setPeaks(S.peaks, N.world(S.realm) + 1); V.look.x = S.p.x; V.look.z = S.p.z; V.mode('play', t ? 1.5 : 1.1); $('hud').classList.remove('off'); A.calm(false); hud(true);
    if (!meta.taught && !meta.from) { N.tutorial(S); lessonText('fly'); } else if (S.ghost) say(s('k_past'), s('k_pastS'), 4);
  }
  let lesson = '', nudge = 0, plain = 0, misses = 0, snapTold = false, twoTold = false, held = '';
  function lessonText(k) { if (k) lesson = k; if (lesson === 'fly') say(N.sBy('t_fly', dev), s('t_fly2')); else if (lesson === 'dodge') say(s('t_dodge'), s('t_dodge2')); else if (lesson === 'lock') say(s('t_lock'), s('t_lock2'), 0, true); else if (lesson === 'ring') say(s('t_ring'), s('t_ring2')); else if (lesson === 'held') say(tip('t_held'), s('t_held2')); else if (lesson === 'go') say(s('t_go'), s('t_go2'), 5.5); }

  const USED = { blade: 1, catch: 1, swap: 1, dome: 1, drink: 1, beckon: 1 };
  /* K gets a lesson of its own. The first time it would do some good, the world stops until you press it. */
  function heldText() { say(tip(held), tip(held + '2'), 0, true); }
  function teachK() {
    if (held || S.tut || auto || S.phase !== 'play' || S.dis || S.pend > 0 || S.rt < 2.5) return; const h = S.hero, k = N.k(S), st = S.strike, room = st ? st.at - S.beat : 9;
    if (st && !meta.k['j_' + h] && S.p.ch > 0 && N.jay(S) && (st.at - S.beat) / S.bps < 0.2) held = 'j_' + h; // and so does J, the first time flying won't get you out in time
    else if (h === 'sword' && k === 'catch' && meta.k.sword && !meta.k.catch && S.blade.home <= 0) held = 'k_catch';
    else if (k === 'go' && !meta.k[h] && room > (h === 'storm' ? 1.4 : 1.7) && N.worth(S) >= 0.8 && (h !== 'shade' || (S.join && S.join.n > 1)) && (h !== 'storm' || (S.read && S.read.kinds.length))) held = 'k_' + h;
    if (held) { pressK = press = false; heldText(); A.play('form', 'lance'); hud(); }
  }
  /** Still waiting for that first K? Then nothing moves. */
  function waiting() { if (!held) return false; read(0); const j = held[0] === 'j'; if (j ? !inp.dash : !inp.k) return true; if (j) inp.k = false; meta.k[j ? held : held === 'k_catch' ? 'catch' : S.hero] = 1; save(); held = ''; say(''); return false; }
  const unit = () => clamp(Math.min(V.h / 720, V.w / 500), 0.72, 1.7);
  function on(e) {
    const p = S.p; V.event(e, S); if (USED[e.t] && !auto) { const k = e.t === 'catch' ? e.t : S.hero; if (!meta.k[k]) { meta.k[k] = 1; save(); } } // found it without being told
    switch (e.t) {
      case 'dash': A.play('dash', e.who); if (dev === 'touch' && DASH[e.who] && !meta.k.aimed && !S.tut && !auto && !line.p && ++plain === 4) say(s('t_aim'), s('t_aim2'), 6); break; case 'ready': A.play('ready'); break;
      case 'blade': case 'catch': case 'home': A.play(e.t, e.pass); if (e.t === 'home' && S.blade && S.blade.n > 1) pop(s('hitN', { n: S.blade.n }), p.x, 3.4, p.z, (28 + Math.min(40, S.blade.n * 3)) * unit(), 'n'); break;
      case 'fumble': case 'sheathe': case 'flourish': case 'swap': case 'dome': case 'domeEnd': case 'beckon': case 'dud': case 'kready': A.play(e.t); if (e.t === 'dud') kick('bK', 'no'); if (e.t === 'beckon') pop(s('lost', { n: yrs(S.stat.cost * C.mul[S.realm]) }), p.x, 3.2, p.z, 24 * unit(), 'r'); break;
      case 'gone': A.play('gone', e.boom); break; case 'clang': A.play('clang', e.bolt); break; case 'sip': A.play('sip'); break; case 'drink': A.play('drink', e.n); pop(s('gain', { n: yrs(Math.max(1, e.y)) }), p.x, 3.4, p.z, (30 + Math.min(26, e.n * 2)) * unit(), 'g'); break;
      case 'shock': if (e.n > 2) pop(s('hitN', { n: e.n }), e.x, 3.2, e.z, (28 + Math.min(40, e.n * 3)) * unit(), 'n'); break; case 'mark': A.play('mark', e.n); break; case 'scrape': A.play('hit'); break; case 'lead': A.play('lead'); break;
      case 'lock': A.play('lock', !e.show); if (S.tut === 'dodge') lessonText('lock'); break; case 'warn': A.play('warn', e); break;
      case 'corner': A.play('corner', e.n); break; case 'form': A.play('form', e.k); break; case 'met': A.play('met', e.k); break; case 'block': A.play('block'); break; case 'call': A.play('call'); break;
      case 'chief': A.play('chief', e.k); if (S.tut) break; if (e.first) say(tip('t_' + e.k), tip('t_' + e.k + '2'), 7); else if (e.f.sigs.length > 1 && !twoTold) { twoTold = true; say(s('t_two'), s('t_two2'), 5); } break;
      case 'learn': if (!meta.known.includes(e.k)) { meta.known.push(e.k); save(); } A.play('learn'); if (!S.tut) say(s('learn', { n: N.shapeText(e.k).n }), N.shapeText(e.k).f + ' · ' + N.shapeText(e.k).d, 4.2); break;
      case 'burn': A.play('burn', e.k); pop(N.shapeText(e.k).n, e.f.x, 4 + e.left * 2.3, e.f.z, 40 * unit(), 'big ' + e.k); break;
      case 'ring': if (e.L.n) A.play('ring', e.L.n); if (e.snap && e.L.n > 2 && !snapTold && !S.tut && meta.life === 1) { snapTold = true; say(s('t_snap'), '', 4); } if (e.L.n && !e.snap) pop(s('caught', { n: e.L.n }), e.L.x, 1.5, e.L.z, 26 * unit(), 'g'); break;
      case 'strike': A.play('strike', e); if (dev === 'touch' && navigator.vibrate) try { navigator.vibrate(e.dodged ? 22 : 60); } catch (x) { /* no */ }
        if (e.dodged) { misses = 0; if (e.by !== 'out' && e.by !== 'dome' && !meta.k['j_' + S.hero]) { meta.k['j_' + S.hero] = 1; save(); } if (e.perfect && !e.kinds.length && !S.tut) pop(s('close'), p.x, 3.4, p.z, 34 * unit(), 'g'); } else if (!S.tut) { misses++; if (misses === 2 && meta.life === 1) say(tip(S.D.show ? 't_late' : 't_blind'), '', 4); } break;
      case 'sweep': earn(); break; case 'kill': earn(); if (e.how === 'ram') { A.play('ram'); A.play('kill'); } else A.play('kill', { big: e.f.k === 2 || e.f.k > 3 }); break; case 'hit': A.play('hit'); if (!auto && !meta.k.tough && !S.tut && e.f.k < 4 && e.f.k !== 2 && !line.p) { meta.k.tough = 1; save(); say(s('t_tough'), s('t_tough2'), 6); } break;
      case 'tally': { A.play('tally', e.n); const K = e.dodged && !S.tut ? e.kinds : [], u = unit(), top = K.length > 1 ? [s('many')[K.length] + '  ×' + Math.round(e.mult * 10) / 10, 'g', (30 + K.length * 6) * u] : K.length && !e.seals ? [N.shapeText(K[0]).n, K[0], 31 * u] : null; // the spell's name sits on top of its count
        if (K.length > 1) A.play('many', K.length); if (e.n >= 2) pop(s('hitN', { n: e.n }), e.x, 3.2, e.z, (30 + Math.min(62, e.n * 3.1)) * u, e.n >= 10 ? 'g big' : 'n big', top); else if (top) pop(top[0], e.x, 3.6, e.z, top[2], 'big ' + top[1]); } break;
      case 'hurt': A.play('hurt'); pop(s('lost', { n: yrs(e.v) }), p.x, 2.8, p.z, 27 * unit(), 'r'); kick('life', 'ouch'); break; case 'ward': A.play('ward'); pop(s('ward'), p.x, 2.8, p.z, 26 * unit(), 'g'); break;
      case 'aim': case 'lunge': case 'spit': case 'fizzle': case 'cast': case 'level': case 'borrow': A.play(e.t); break;
      case 'col': A.play('col', e.mine); break; case 'trib': A.play('trib'); say(s(S.realm === N.LAST ? 't_last' : 't_trib', { n: e.n }), s('t_trib2'), 3.6, false, true); break;
      case 'verse': A.play('verse', e.k); if (e.first && (meta.k.verse || 0) < 6) { const w = N.shapeText(e.k); say(s('t_verse', { n: opt.lang === 'zh' ? w.n : w.n.toLowerCase() }), meta.k.verse > 2 ? '' : s('t_verse2'), 2.8, false, true); meta.k.verse = (meta.k.verse || 0) + 1; } break;
      case 'fold': A.play('fold', e.n); if (e.k) { pop('−' + e.n, p.x, 4, p.z, 46 * unit(), 'g big', [N.shapeText(e.k).n, e.k, 32 * unit()]); save(); } break;
      case 'rise': { const next = s('worlds')[N.world(Math.min(N.LAST, e.realm))]; meta.realm = Math.max(meta.realm, e.realm); save(); A.play(e.world ? 'fly' : 'rise'); say(e.last ? s('done') : e.world ? s('flyUp', { w: next }) : s('realms')[e.realm], e.last ? '' : s('healed', { n: Math.round(S.D.heal * 100) }), e.last ? 5 : 3.4, false, true); if (e.last) { A.play('ascend'); document.body.classList.add('up'); } } break;
      case 'realm': if (e.small) { pop(s('realms')[e.realm], p.x, 5.4, p.z, 58 * unit(), 'g big'); A.play('breakout', e.realm); } else A.play('gift', e.realm); say(s('realms')[e.realm] + ' · ' + s('gift')[e.gift][0], s('gift')[e.gift][1], 5, false, false); break;
      case 'grown': if (!meta.k.gem) { meta.k.gem = 1; save(); const G = S; setTimeout(() => { if (scene === 'play' && S === G && S.gems && !panel.open) say(s('t_gem'), s('t_gem2'), 5); }, 5200); } break;
      case 'gem': A.play('gem', e.got); pop(s('gotGem', { n: s('gem')[e.k] }), e.x, 3.6, e.z, 38 * unit(), 'g big'); break;
      case 'full': A.play('full'); say(s('t_full', { n: e.lacks }), s('t_full2'), 5); break;
      case 'book': A.play('book', e); if ((meta.k.book || 0) < 3) { meta.k.book = (meta.k.book || 0) + 1; save(); say(s('t_book'), s('t_book2'), 4.4); } break;
      case 'found': study(); break;
      case 'learnt': { const b = N.bookText(e.id, e.rank); A.play('learnt', e.rank); say(s('learnt', { n: b.n }), b.r + ' · ' + b.d, 3.8); } break;
      case 'titan': case 'slam': case 'awe': case 'seal': case 'dragon': case 'taiji': case 'rift': case 'crush': case 'echo': case 'zap': case 'volley': case 'quake': A.play(e.t, e.F ? e.F.length : 0); if (e.t === 'awe') pop(s('gift').awe[0], p.x, 5, p.z, 50 * unit(), 'g big'); break;
      case 'phoenix': A.play('phoenix'); say(s('gift').phoenix[0], '', 2.6, true); V.fx.desat = 0; break;
      case 'pearlOn': case 'pearl': case 'field': case 'answer': case 'eye': case 'lungeSoul': A.play(e.t); break; case 'snip': A.play('snip'); if (!meta.k.snip) { meta.k.snip = 1; save(); say(s('t_snip'), s('t_snip2'), 5); } break;
      case 'lesson': lessonText(e.k); if (e.k === 'go') { meta.taught = true; save(); lesson = ''; } break;
      case 'choose': insight(); break; case 'last': setTimeout(() => { if (S.phase === 'last' && scene === 'play') lastBreath(); }, 620); V.fx.desat = 0.9; A.play('hurt'); break; case 'dead': over(); break;
      case 'won': meta.realm = N.LAST + 1; over(); break;
      default:
    }
    if (e.t === 'borrow') V.fx.desat = 0;
  }
  function drain() { const q = S.ev; S.ev = []; q.forEach(on); }
  V.onSword = (i) => A.play('sword', i); V.onYear = () => A.play('year');

  /** On the title the sword flies by itself. */
  function drift(dt) { const p = S.p, H = V.HOME, t = (S.t -= dt * 0.42), px = p.x, pz = p.z, r = H.r + Math.sin(t * 2.7) * 0.8; p.x = H.x + Math.cos(t) * r; p.z = H.z + Math.sin(t) * r; if (dt <= 0) return; p.vx = (p.x - px) / dt; p.vz = (p.z - pz) / dt; const L = Math.hypot(p.vx, p.vz) || 1, hx = p.vx / L, hz = p.vz / L, c = p.hx * hz - p.hz * hx; p.turn += (clamp(c / dt * 0.9, -1, 1) - p.turn) * Math.min(1, dt * 3); p.hx = p.ax = hx; p.hz = p.az = hz; const T = S.trail, a = T[T.length - 1]; if (!a || Math.hypot(a.x - p.x, a.z - p.z) > 0.42) { S.ts += 0.42; T.push({ x: p.x, z: p.z, s: S.ts, d: 0 }); if (T.length > 85) T.shift(); }
    if ((S.miss = (S.miss === undefined ? 1.4 : S.miss) - dt) <= 0 && T.length > 40) { S.miss = 3.4 + Math.random() * 2.2; const q = T[T.length - 7 - Math.floor(Math.random() * 2)]; V.event({ t: 'miss', x: q.x, z: q.z, s: q.s }, S); A.play('miss'); }
  }

  function frame(t) {
    requestAnimationFrame(frame); const raw = t - last; last = t; if (raw <= 0) return; const dt = Math.min(0.05, raw / 1000); V.pace(raw); V.resize(); tick(dt);
  }
  function tick(dt) {
    if (panel.open && gamepad()) { const g = pad(); if (g) { if (g.go || g.up) { const d = g.go ? 1 : -1; if (!(panel.nav && panel.nav([d, 0]))) choose(panel.sel + d); } if (g.j) { const B = buttons(); if (B[panel.sel]) B[panel.sel].click(); } else if (g.k && panel.back) panel.back(); } }
    if (scene === 'title') drift(dt);
    else if (scene === 'play' && !panel.open) {
      if (!waiting()) { if (!inp.k && !inp.dash) read(dt); if (panel.open) return; if (auto) auto(S, inp, dt); const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) { N.step(S, dt / n, inp); inp.dash = inp.k = false; } drain(); if (scene === 'play') teachK(); }
      if (scene === 'play' && ['play', 'trib', 'rise'].includes(S.phase)) { const fw = (1 + (C.slowmo - 1) * S.fk) * (1 - 0.8 * (S.ease / 0.5)); if (!held) A.follow(S.beat, S.bps * fw, { at: S.strike ? S.strike.at : null, level: S.tut ? 0 : 1 + S.flow + Math.round(S.realm * 0.45), world: N.world(S.realm), focus: S.fk, storm: S.phase === 'trib', low: S.years < 14 * C.mul[S.realm] && !S.tut }); }
    }
    if (sayT > 0) { sayT -= dt; if (sayT <= 0) say(''); }
    if (scene === 'play' && S.guide && !S.tut && !held && !panel.open && !line.p) { if ((nudge += dt) > 9) { nudge = 0; const k = S.guide.sigs.find((q) => !S.known.includes(q)); if (k) say(tip('t_' + k), tip('t_' + k + '2'), 6); } } else nudge = 0; // still puzzling over a new shape: say it again
    V.sight = scene === 'play' && !panel.open && dev === 'touch' ? T.sight() : null;
    V.draw(S, dt, { held: !!held, still: panel.open && scene === 'play', low: scene === 'play' && !S.tut ? clamp(1 - S.years / (15 * C.mul[S.realm]), 0, 1) * 0.42 : 0, hideHero: scene === 'over' }); hud();
  }

  /* -------------------------------- go ------------------------------ */
  function boot() {
    let ok = false; try { ok = V.init(cv); } catch (e) { console.error(e); } if (!ok) { $('panel').className = 'on dim'; N.lang = opt.lang; $('panel').innerHTML = '<div class="line">' + s('noGL') + '</div>'; return; }
    V.fx.calm = opt.calm; A.set(opt.sound); A.mix(opt.vm / 8, opt.ve / 8); N.paint(); dress(); lang(); title(); addEventListener('resize', () => V.resize()); requestAnimationFrame((t) => { last = t; frame(t + 16); });
  }
  N.game = { T, get S() { return S; }, get meta() { return meta; }, get scene() { return scene; }, set auto(f) { auto = f; }, tick, begin, over, title, opt, on, inp, press: () => { press = true; }, pressK: () => { pressK = true; }, get dev() { return dev; }, get held() { return held; }, use, rebirth, hide, wipeSave() { meta = fresh(); save(); } };
  let up = 0; const start = () => { if (!up++) boot(); }; requestAnimationFrame(() => setTimeout(start, 30)); setTimeout(start, 600); // let the page say it's loading before the carving starts
})(typeof globalThis !== 'undefined' ? globalThis : this);
