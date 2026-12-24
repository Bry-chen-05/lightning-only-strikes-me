/* Two thumbs: a stick on the left, J and K on the right. The way it's done in phone arena games.
 * The stick comes to wherever your thumb lands. A tap on J goes the way you're flying; hold it and drag, and you
 * choose the way yourself, with an arrow in the clouds to show it. Let go to send it, or drop it on the cross to think again. */
(function (root) {
  'use strict';
  const N = root.NLP, $ = (id) => document.getElementById(id), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /** `o.fire(key, aim)`: a skill goes off. `o.aims()`: can J be aimed right now? `o.now()`: no time to wait for the thumb to lift. `o.fixed()`: the stick stays put. */
  N.thumbs = function (o) {
    const st = { id: null, x: 0, y: 0, r: 40, dx: 0, dz: 0 }, sk = { id: null }, el = $('stick'), knob = el.querySelector('i'), beam = el.querySelector('u'), no = $('nope');
    const mid = (b) => { const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 }; }, buzz = (n) => { if (navigator.vibrate) try { navigator.vibrate(n); } catch (e) { /* not allowed here */ } };

    /* ---- the stick ---- */
    function plant(e) {
      el.style.transform = ''; el.classList.add('on'); const q = mid(el), W = innerWidth, H = innerHeight; let x = q.x, y = q.y; // where it lives when nobody holds it
      if (!o.fixed()) { x = clamp(e.clientX, q.r + 6, Math.max(q.r + 6, W * 0.5 - q.r * 0.4)); y = clamp(e.clientY, q.r + 6, H - q.r - 6); el.style.transform = 'translate(' + (x - q.x) + 'px,' + (y - q.y) + 'px)'; }
      Object.assign(st, { id: e.pointerId, x, y, hx: q.x, hy: q.y, r: q.r * 0.62 }); tilt(e);
    }
    function tilt(e) {
      let dx = e.clientX - st.x, dy = e.clientY - st.y; const L = Math.hypot(dx, dy) || 1, far = st.r * 1.9;
      if (!o.fixed() && L > far) { st.x += (dx / L) * (L - far); st.y += (dy / L) * (L - far); el.style.transform = 'translate(' + (st.x - st.hx) + 'px,' + (st.y - st.hy) + 'px)'; } // a thumb that wanders takes the stick along
      const q = Math.min(1, L / st.r), m = q < 0.14 ? 0 : Math.min(1, 0.35 + ((q - 0.14) / 0.42) * 0.65); // full speed a little past half way: a small thumb is as fast as a big one
      st.dx = (dx / L) * m; st.dz = (dy / L) * m; knob.style.transform = 'translate(' + (dx / L) * q * st.r + 'px,' + (dy / L) * q * st.r + 'px)'; beam.style.opacity = m; if (m) beam.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
    }
    function drop() { st.id = null; st.dx = st.dz = 0; el.classList.remove('on'); el.style.transform = knob.style.transform = ''; beam.style.opacity = 0; }

    /* ---- J and K ---- */
    /** Which button is this thumb after? Close is good enough, but between two the nearer one wins. */
    function near(e) { let best = null, d = 1.4; ['bJ', 'bK'].forEach((id) => { if ($(id).classList.contains('off')) return; const q = mid($(id)), k = Math.hypot(e.clientX - q.x, e.clientY - q.y) / q.r; if (k < d) { d = k; best = id; } }); return best; }
    function grab(id, e) {
      if (sk.id !== null) { if (sk.b === id) return; send(); } const b = $(id), q = mid(b); b.classList.add('down'); buzz(9);
      Object.assign(sk, { id: e.pointerId, b: id, x: e.clientX, y: e.clientY, r: q.r, dx: 0, dz: 0, drag: false, off: false, wait: id === 'bJ' && o.aims() && !o.now(), t: performance.now() }); if (!sk.wait) o.fire(id === 'bJ' ? 'j' : 'k', null);
    }
    function pull(e) {
      if (!sk.wait) return; const dx = e.clientX - sk.x, dy = e.clientY - sk.y, L = Math.hypot(dx, dy); if (!sk.drag && L < Math.max(12, sk.r * 0.30)) return;
      if (!sk.drag) { sk.drag = true; no.classList.add('on'); buzz(6); } sk.dx = dx / (L || 1); sk.dz = dy / (L || 1); const c = mid(no), off = Math.hypot(e.clientX - c.x, e.clientY - c.y) < c.r * 1.25; if (off !== sk.off) { sk.off = off; no.classList.toggle('hit', off); if (off) buzz(6); }
      const g = $(sk.b).querySelector('.grip'); if (g) g.style.cssText = 'opacity:1;transform:translate(' + sk.dx * Math.min(L, sk.r * 0.7) + 'px,' + sk.dz * Math.min(L, sk.r * 0.7) + 'px)';
    }
    function clear() { if (sk.b) { $(sk.b).classList.remove('down'); const g = $(sk.b).querySelector('.grip'); if (g) g.style.cssText = ''; } no.classList.remove('on', 'hit'); sk.id = null; sk.wait = false; sk.drag = false; }
    function send() { const go = sk.wait && !sk.off, aim = sk.drag ? { x: sk.dx, z: sk.dz } : null; clear(); if (go) o.fire('j', aim); }

    const move = (e) => { if (e.pointerId === st.id) tilt(e); else if (e.pointerId === sk.id) pull(e); }, up = (e) => { if (e.pointerId === st.id) drop(); else if (e.pointerId === sk.id) { pull(e); send(); } };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', (e) => { if (e.pointerId === st.id) drop(); else if (e.pointerId === sk.id) clear(); }); // the phone took the touch away: that isn't letting go
    return {
      st,
      /** A finger on the picture itself. */
      down(e) { const b = e.clientX > innerWidth * 0.42 ? near(e) : null; if (b) grab(b, e); else if (st.id === null && e.clientX < innerWidth * 0.5 && e.clientY > innerHeight * 0.2) plant(e); },
      grab,
      /** Called every frame. A tap that has only just begun when the bolt arrives counts from when it began. A thumb parked on J does not: that would be dodging without playing. */
      beat() { if (sk.wait && !sk.drag && performance.now() - sk.t < 150 && o.now()) send(); },
      /** What the arrow in the clouds should show. null: nothing. */
      sight() { return sk.wait && (sk.drag || performance.now() - sk.t > 140) ? { drag: sk.drag, x: sk.dx, z: sk.dz, off: sk.off } : null; },
      reset() { drop(); clear(); }
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
