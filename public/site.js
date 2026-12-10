/* Moveset — shared runtime: the studio spring engine (from Hospital.com), nav, footer and helpers.
   A spring is {x: value, v: speed, t: target, k: stiffness, c: damping}. */
const MS = (() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const S = (x, k = 400, c = 30) => ({ x, v: 0, t: x, k, c: reduce ? 2 * Math.sqrt(k) : c });
  const tune = (s, k, c) => { s.k = k; s.c = reduce ? 2 * Math.sqrt(k) : c; };
  const step = (s, dt) => { s.v += (-s.k * (s.x - s.t) - s.c * s.v) * dt; s.x += s.v * dt; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const comps = [], timers = [];
  const add = c => { comps.push(c); return c; };
  /* capture(fn) runs fn and returns the loop entries it registered, so a caller can drop() them later. */
  const capture = fn => { const n = comps.length; fn(); return comps.slice(n); };
  const drop = list => list.forEach(c => { const i = comps.indexOf(c); if (i > -1) comps.splice(i, 1); });
  const after = (sec, fn) => timers.push({ t: sec, fn });
  let last = performance.now();
  requestAnimationFrame(function loop(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
    for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
    for (let k = 0; k < 4; k++) for (const c of comps) c.frame && c.frame(dt / 4);
    for (const c of comps) c.render && c.render();
    requestAnimationFrame(loop);
  });
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const copy = (text, btn, done = "Copied") => { navigator.clipboard?.writeText(text).catch(() => {}); if (btn) { const o = btn.textContent; btn.textContent = done; setTimeout(() => (btn.textContent = o), 1400); } };
  const roll = (root = document) => $$("[data-roll]", root).forEach(el => { if (el.dataset.done) return; el.dataset.done = 1; el.innerHTML = [...el.textContent].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join(""); });
  const fit = cv => { const o = { W: 0, H: 0, c: cv.getContext("2d") }; new ResizeObserver(() => { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; o.W = r.width; o.H = r.height; cv.width = r.width * d; cv.height = r.height * d; o.c.setTransform(d, 0, 0, d, 0, 0); o.resize && o.resize(); }).observe(cv); return o; };

  /* Rubber pill: two edges on separate springs. The edge facing the move is stiff, the other lags,
     so the pill stretches on its way and settles round. Works for wrapped rows too. */
  function rubber(el, { hover = false, pick } = {}) {
    const pill = $(".pill", el), btns = $$("a,button", el);
    let cur = btns.findIndex(b => b.getAttribute("aria-current") === "page" || b.getAttribute("aria-pressed") === "true");
    const L = S(0), R = S(0), T = S(0, 300, 26), O = S(cur < 0 ? 0 : 1, 300, 30); let ready = false, Hh = 40, tw = 40;
    const go = (i, jump) => {
      const b = btns[i]; if (!b || !b.offsetWidth) return;
      const l = b.offsetLeft, r = l + b.offsetWidth, dir = Math.sign(l - L.t);
      if (dir > 0) { tune(L, 170, 17); tune(R, 640, 38); } else if (dir < 0) { tune(L, 640, 38); tune(R, 170, 17); }
      L.t = l; R.t = r; T.t = b.offsetTop; Hh = b.offsetHeight; tw = r - l; O.t = 1;
      if (jump) { L.x = l; R.x = r; T.x = T.t; L.v = R.v = T.v = 0; }
    };
    const rest = () => { if (cur < 0) O.t = 0; else go(cur); };
    const set = i => { cur = i; btns.forEach((x, j) => x.hasAttribute("aria-pressed") && x.setAttribute("aria-pressed", j === i)); go(i); };
    btns.forEach((b, i) => {
      if (hover) { b.addEventListener("pointerenter", () => go(i, O.x < .05)); b.addEventListener("focus", () => go(i)); }
      if (b.tagName === "BUTTON") b.addEventListener("click", () => { set(i); pick && pick(b, i); });
    });
    if (hover) el.addEventListener("pointerleave", rest);
    new ResizeObserver(() => { if (cur >= 0) go(cur, true); ready = true; }).observe(el);
    add({ frame(dt) { step(L, dt); step(R, dt); step(T, dt); step(O, dt); }, render() {
      if (!ready) return; const l = Math.min(L.x, R.x), w = Math.max(Math.abs(R.x - L.x), 24), h = Hh * clamp(1 / Math.sqrt(w / tw), .72, 1.08);
      pill.style.width = w + "px"; pill.style.height = h + "px"; pill.style.opacity = clamp(O.x, 0, 1);
      pill.style.transform = `translate3d(${l}px,${T.x + (Hh - h) / 2}px,0)`;
    }});
    return { set, btns };
  }

  /* Stretch switch: a position spring and a stretch spring. Flipping kicks the stretch. */
  function stretchSwitch(el, on, change) {
    const knob = $("i", el), P = S(on ? 1 : 0, 320, 18), W = S(0, 300, 20);
    el.setAttribute("aria-checked", on);
    el.addEventListener("click", () => { on = !on; el.setAttribute("aria-checked", on); P.t = on ? 1 : 0; W.v = reduce ? 0 : 55; change && change(on); });
    add({ frame(dt) { step(P, dt); step(W, dt); }, render() {
      const travel = Math.max(el.clientWidth - 24, 0) || 20, g = clamp(W.x, 0, 1) * 9, p = clamp(P.x, 0, 1), x = P.x * travel;
      knob.style.width = 18 + g + "px"; knob.style.transform = `translateX(${on ? x - g * p : x}px)`;
      el.style.background = `color-mix(in srgb, var(--acc) ${(p * 100).toFixed(1)}%, var(--rule))`;
      knob.style.background = p > .5 ? "var(--acc-ink)" : "";
    }});
  }

  /* Tilt + foil. The card follows the pointer on one spring pair, the foil on a softer pair, so the foil arrives late. */
  function tilt(el, host = el, max = 13) {
    const X = S(0, 220, 16), Y = S(0, 220, 16), FX = S(28, 60, 9), FY = S(40, 60, 9);
    host.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect(), px = clamp((e.clientX - r.left) / r.width, 0, 1), py = clamp((e.clientY - r.top) / r.height, 0, 1);
      X.t = (.5 - py) * max * 2; Y.t = (px - .5) * max * 2; FX.t = px * 100; FY.t = py * 100;
      el.style.setProperty("--gx", px * 100 + "%"); el.style.setProperty("--gy", py * 100 + "%");
    });
    host.addEventListener("pointerleave", () => { X.t = Y.t = 0; FX.t = 28; FY.t = 40; });
    add({ frame(dt) { step(X, dt); step(Y, dt); step(FX, dt); step(FY, dt); }, render() {
      el.style.setProperty("--rx", X.x.toFixed(2) + "deg"); el.style.setProperty("--ry", Y.x.toFixed(2) + "deg");
      el.style.setProperty("--fx", FX.x.toFixed(1) + "%"); el.style.setProperty("--fy", FY.x.toFixed(1) + "%");
    }});
  }

  /* Dot field: every dot is a spring pair that leans away from the cursor and comes back. */
  function dotField(cv, host, { gap = 22, reach = 90, push = 26, size = 1.6 } = {}) {
    const o = fit(cv); let pts = [], mx = -9999, my = -9999;
    o.resize = () => { pts = []; for (let y = gap / 2; y < o.H; y += gap) for (let x = gap / 2; x < o.W; x += gap) pts.push({ x, y, ox: S(0, 200, 12), oy: S(0, 200, 12) }); };
    host.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    host.addEventListener("pointerleave", () => { mx = my = -9999; });
    const HUE = ["#7CF7FF", "#8E7BFF", "#FF7AE0", "#FFD36E", "#B9FF6A"];
    add({ frame(dt) { for (const p of pts) { const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / reach); p.ox.t = d ? dx / d * f * push : 0; p.oy.t = d ? dy / d * f * push : 0; if (f || Math.abs(p.ox.x) > .05 || Math.abs(p.oy.x) > .05 || Math.abs(p.ox.v) > .5) { step(p.ox, dt); step(p.oy, dt); } } },
      render() { const base = getComputedStyle(cv).color; o.c.clearRect(0, 0, o.W, o.H);
        pts.forEach((p, i) => { const m = Math.hypot(p.ox.x, p.oy.x); o.c.fillStyle = m > 3 ? HUE[i % 5] : base; o.c.beginPath(); o.c.arc(p.x + p.ox.x, p.y + p.oy.x, size + m * .07, 0, 7); o.c.fill(); }); } });
  }

  /* Magnet: the element leans toward the cursor while it is inside the host. */
  function magnet(el, host = el, pull = .35) {
    const X = S(0, 200, 14), Y = S(0, 200, 14);
    host.addEventListener("pointermove", e => { const r = host.getBoundingClientRect(); X.t = (e.clientX - r.left - r.width / 2) * pull; Y.t = (e.clientY - r.top - r.height / 2) * pull; });
    host.addEventListener("pointerleave", () => { X.t = Y.t = 0; });
    add({ frame(dt) { step(X, dt); step(Y, dt); }, render() { el.style.transform = `translate(${X.x.toFixed(2)}px,${Y.x.toFixed(2)}px)`; } });
  }

  /* Sparkles: four-point stars on one fixed canvas over the page, with gravity and a short life.
     burst(x, y, n) throws a ring of them; trail(x, y) drops one. Ported from the studio's St Nicholas site. */
  const sparkle = (() => { let cv, c, P = [], on = false;
    const init = () => { if (cv) return; cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:95"; document.body.appendChild(cv); c = cv.getContext("2d");
      const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; c.setTransform(d, 0, 0, d, 0, 0); }; fit(); addEventListener("resize", fit);
      add({ frame(dt) { for (let i = P.length - 1; i >= 0; i--) { const s = P[i]; s.l -= dt * 1.1; if (s.l <= 0) { P.splice(i, 1); continue; } s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; } },
        render() { if (!P.length && !on) return; on = P.length > 0; c.clearRect(0, 0, innerWidth, innerHeight);
          const dark = document.documentElement.dataset.theme !== "light", COL = dark ? ["#FFD58A", "#FFFFFF", "#7CF7FF", "#FF7AE0"] : ["#F2A20C", "#5232F0", "#FF4FC0", "#1AA8C4"];
          P.forEach((s, i) => { c.globalAlpha = Math.max(0, s.l); c.fillStyle = COL[i % 4]; const z = s.r * (.5 + s.l); c.beginPath(); c.moveTo(s.x, s.y - z * 2); c.lineTo(s.x + z * .5, s.y - z * .5); c.lineTo(s.x + z * 2, s.y); c.lineTo(s.x + z * .5, s.y + z * .5); c.lineTo(s.x, s.y + z * 2); c.lineTo(s.x - z * .5, s.y + z * .5); c.lineTo(s.x - z * 2, s.y); c.lineTo(s.x - z * .5, s.y - z * .5); c.closePath(); c.fill(); }); c.globalAlpha = 1; } }); };
    return {
      burst(x, y, n = 12) { if (reduce) return; init(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = 40 + Math.random() * 190; P.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, l: 1, r: 1.5 + Math.random() * 3 }); } },
      trail(x, y) { if (reduce) return; init(); P.push({ x: x + (Math.random() - .5) * 28, y: y + (Math.random() - .5) * 28, vx: (Math.random() - .5) * 70, vy: -20 - Math.random() * 55, l: .85, r: 1 + Math.random() * 2.2 }); }
    }; })();

  const ARROW = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const NAV = [["/motion", "Motion"], ["/landings", "Visual assets"], ["/skills", "Skills"], ["/mcp", "MCP"]];
  const here = location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";

  function chrome() {
    const top = $("#nav");
    if (top) {
      top.className = "top";
      top.innerHTML = `<div class="wrap">
        <a class="logo" href="/" aria-label="Moveset home"><svg width="36" height="30" viewBox="0 -2 36 30" aria-hidden="true" style="overflow:visible"><path d="M3 23 Q9 -17 15 23 Q20 -2 25 23" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle class="lm-ball" r="3.6"/></svg>moveset</a>
        <nav class="tabs navtabs" aria-label="Sections"><span class="pill"></span>${NAV.map(([h, l]) => `<a href="${h}"${here === h || here.startsWith(h + "/") ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
        <div class="end"><button class="sw" id="theme" role="switch" aria-label="Light theme"><i></i></button>
        <a class="btn acc" href="/mcp"><span class="roll" data-roll>Connect agent</span></a></div></div>`;
      rubber($(".navtabs", top), { hover: true });
      const root = document.documentElement;
      stretchSwitch($("#theme"), root.dataset.theme === "light", on => { root.dataset.theme = on ? "light" : "dark"; try { localStorage.ms_theme = root.dataset.theme; } catch (e) {} });
    }
    const ft = $("#foot");
    if (ft) {
      ft.className = "ft";
      ft.innerHTML = `<div class="wrap"><div class="ft-grid">
        <p>A studio deck of moves that inspire. Open to the team now, to everyone later.</p>
        <div class="ft-col"><b>Library</b><a href="/motion">Motion</a><a href="/landings">Visual assets</a></div>
        <div class="ft-col"><b>For agents</b><a href="/skills">Skills</a><a href="/mcp">MCP</a></div>
        <a class="btn ghost ft-top" href="#top" id="totop"><span class="roll" data-roll>Back to top</span></a></div>
        <div class="wm" id="wm" aria-label="moveset">${[..."moveset"].map(c => `<span data-l="${c}">${c}</span>`).join("")}</div>
        <div class="ft-base"><span>Drag a letter, or click one. Each letter knows its own move.</span><span>Moveset is a working title. <a href="/api/logout" class="so">Sign out</a></span></div></div>`;
      wordmark($("#wm"));
    }
    roll();
    interact();
  }

  /* Site-wide feel: a cursor ring on its own springs, magnetic buttons, headings that rise word by word,
     and a soft light that follows the cursor inside move cells. */
  function interact() {
    if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
      const ring = document.createElement("div"); ring.className = "ring"; ring.setAttribute("aria-hidden", "true"); document.body.appendChild(ring);
      const X = S(-99, 520, 34), Y = S(-99, 520, 34), Z = S(1, 380, 22); let hot = null;
      addEventListener("pointermove", e => { X.t = e.clientX; Y.t = e.clientY; ring.classList.add("on");
        const h = e.target.closest && e.target.closest("a,button,[role=switch],.card,.wm span,input,select,canvas"); if (h !== hot) { hot = h; ring.classList.toggle("hot", !!h); Z.t = h ? (h.matches("input,select") ? .6 : 1.7) : 1; } }, { passive: true });
      document.addEventListener("pointerleave", () => ring.classList.remove("on"));
      addEventListener("pointerdown", () => { Z.x *= .7; }); 
      add({ frame(dt) { step(X, dt); step(Y, dt); step(Z, dt); }, render() { ring.style.transform = `translate(${X.x.toFixed(1)}px,${Y.x.toFixed(1)}px) scale(${Z.x.toFixed(3)})`; } });

      const mag = new Map();
      document.addEventListener("pointermove", e => {
        const b = e.target.closest && e.target.closest(".btn"); if (!b) return;
        let m = mag.get(b); if (!m) { m = { X: S(0, 260, 16), Y: S(0, 260, 16) }; mag.set(b, m); add({ frame(dt) { step(m.X, dt); step(m.Y, dt); }, render() { b.style.setProperty("--mx", m.X.x.toFixed(2) + "px"); b.style.setProperty("--my", m.Y.x.toFixed(2) + "px"); } }); }
        const r = b.getBoundingClientRect(); m.X.t = (e.clientX - r.left - r.width / 2) * .22; m.Y.t = (e.clientY - r.top - r.height / 2) * .3;
      }, { passive: true });
      document.addEventListener("pointerout", e => { const b = e.target.closest && e.target.closest(".btn"); if (b && !b.contains(e.relatedTarget)) { const m = mag.get(b); if (m) m.X.t = m.Y.t = 0; } });
      document.addEventListener("pointermove", e => { const c = e.target.closest && e.target.closest(".cell"); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty("--sx", e.clientX - r.left + "px"); c.style.setProperty("--sy", e.clientY - r.top + "px"); }, { passive: true });
    }
    const hs = $$("main h1, main h2").filter(h => !h.closest("#hero,.cell,.site,.agent-ui") && !h.children.length);
    hs.forEach(h => { const words = h.textContent.trim().split(/\s+/); h.setAttribute("aria-label", h.textContent.trim()); h.classList.add("rv");
      h.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${esc(w)}</span></span>`).join(" "); });
    if (reduce) hs.forEach(h => h.classList.add("rv-in"));
    else { const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("rv-in"); io.unobserve(en.target); } }), { threshold: .2 }); hs.forEach(h => io.observe(h)); }
  }

  /* Footer wordmark: every letter is a body on four springs. The cursor shoves them, a drag carries one away,
     a click fires that letter's own move, and holographic foil shows through near the pointer. */
  function wordmark(word) {
    const L = $$("span", word).map(el => ({ el, x: S(0, 180, 11), y: S(0, 180, 11), r: S(0, 140, 8), sy: S(1, 420, 10), o: S(0, 120, 16), drag: false }));
    const fitW = () => { word.style.fontSize = "100px"; const ls = L[L.length - 1].el, w = ls.offsetLeft + ls.offsetWidth - L[0].el.offsetLeft; word.style.fontSize = (word.clientWidth / w * 98).toFixed(1) + "px"; word.style.setProperty("--ww", word.clientWidth + "px"); L.forEach(o => o.el.style.setProperty("--ol", o.el.offsetLeft + "px")); };
    new ResizeObserver(fitW).observe(word.parentElement); document.fonts?.ready.then(fitW);
    const KICK = [o => { o.y.v -= 900; o.sy.x = .7; }, o => { o.r.v += 1400; }, o => { o.sy.x = 1.6; o.sy.v = -6; }, o => { o.x.v += 700; o.r.v += 300; }, o => { o.y.v -= 600; o.r.v -= 900; }, o => { o.sy.x = .4; o.sy.v = 10; }, o => { o.y.v -= 1100; o.r.v += 720; }];
    word.addEventListener("pointermove", e => { word.style.setProperty("--sh", e.clientX * .6 + "px"); L.forEach(o => {
      const r = o.el.getBoundingClientRect(), dx = r.left + r.width / 2 - e.clientX, dy = r.top + r.height * .6 - e.clientY, d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / (r.width * 1.7));
      o.o.t = Math.min(1, f * 1.6); if (o.drag) return;
      o.x.t = d ? dx / d * f * r.width * .22 : 0; o.y.t = d ? dy / d * f * r.height * .14 : 0; o.r.t = dx / (d || 1) * f * 9; o.sy.t = 1 - f * .1; }); });
    word.addEventListener("pointerleave", () => L.forEach(o => { if (!o.drag) { o.x.t = o.y.t = o.r.t = 0; o.sy.t = 1; } o.o.t = 0; }));
    L.forEach((o, i) => { let sx, sy, moved = 0;
      o.el.addEventListener("pointerdown", e => { o.drag = true; moved = 0; sx = e.clientX; sy = e.clientY; o.el.setPointerCapture(e.pointerId); tune(o.x, 500, 30); tune(o.y, 500, 30); });
      o.el.addEventListener("pointermove", e => { if (!o.drag) return; moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy)); o.x.t = e.clientX - sx; o.y.t = e.clientY - sy; o.r.t = clamp((e.clientX - sx) * .08, -30, 30); });
      const up = () => { if (!o.drag) return; o.drag = false; tune(o.x, 180, 11); tune(o.y, 180, 11); o.x.t = o.y.t = o.r.t = 0; if (moved < 6) KICK[i](o); };
      o.el.addEventListener("pointerup", up); o.el.addEventListener("pointercancel", up); });
    if (!reduce) new IntersectionObserver((es, ob) => es.forEach(en => { if (en.isIntersecting) { L.forEach((o, i) => { o.y.x = 260; o.y.v = 0; o.r.x = (i % 2 ? 1 : -1) * 14; }); ob.disconnect(); } }), { threshold: .35 }).observe(word);
    add({ frame(dt) { L.forEach(o => { step(o.x, dt); step(o.y, dt); step(o.r, dt); step(o.sy, dt); step(o.o, dt); }); },
      render() { L.forEach(o => { o.el.style.transform = `translate(${o.x.x.toFixed(1)}px,${o.y.x.toFixed(1)}px) rotate(${o.r.x.toFixed(2)}deg) scale(${(2 - o.sy.x).toFixed(3)},${o.sy.x.toFixed(3)})`; o.el.style.setProperty("--o", clamp(o.o.x, 0, 1).toFixed(2)); }); } });
  }

  document.addEventListener("DOMContentLoaded", chrome);
  return { S, tune, step, clamp, add, capture, drop, after, sparkle, reduce, $, $$, esc, copy, roll, fit, rubber, stretchSwitch, tilt, dotField, magnet, ARROW };
})();
