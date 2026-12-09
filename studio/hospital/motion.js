/* Hospital.com motion components: a small spring engine and three components built on it.
   A spring is {x: value, v: speed, t: target, k: stiffness, c: damping}. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const S = (x, k = 400, c = 30) => ({ x, v: 0, t: x, k, c: reduce ? 2 * Math.sqrt(k) : c });
  const tune = (s, k, c) => { s.k = k; s.c = reduce ? 2 * Math.sqrt(k) : c; };
  const step = (s, dt) => { s.v += (-s.k * (s.x - s.t) - s.c * s.v) * dt; s.x += s.v * dt; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const comps = [], timers = [];
  const after = (sec, fn) => { const t = { t: sec, fn }; timers.push(t); return t; };
  const cancel = t => { const i = timers.indexOf(t); if (i > -1) timers.splice(i, 1); };
  let last = performance.now();
  requestAnimationFrame(function loop(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
    for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
    for (let k = 0; k < 4; k++) comps.forEach(c => c.frame(dt / 4));
    comps.forEach(c => c.render());
    requestAnimationFrame(loop);
  });
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  /* Rubber island: the highlight has two edges on separate springs. The edge facing the move is stiff,
     the other one lags, so the pill stretches on its way and settles round. */
  document.querySelectorAll("[data-m-island]").forEach(el => {
    const pill = el.querySelector(".m-island__pill"), btns = [...el.querySelectorAll("button")];
    const SIZE = 40, GAP = 8, PAD = 8, cx = i => PAD + SIZE / 2 + i * (SIZE + GAP);
    let sel = Math.max(0, btns.findIndex(b => b.getAttribute("aria-pressed") === "true"));
    const L = S(cx(sel) - SIZE / 2), R = S(cx(sel) + SIZE / 2), pops = btns.map(() => S(1, 520, 16));
    const go = i => {
      const dir = Math.sign(cx(i) - (L.x + R.x) / 2);
      const lead = [640, 38], trail = [170, 17];
      if (dir > 0) { tune(L, ...trail); tune(R, ...lead); } else if (dir < 0) { tune(L, ...lead); tune(R, ...trail); }
      L.t = cx(i) - SIZE / 2; R.t = cx(i) + SIZE / 2;
    };
    btns.forEach((b, i) => {
      b.addEventListener("pointerenter", () => go(i));
      b.addEventListener("focus", () => go(i));
      b.addEventListener("click", () => { sel = i; btns.forEach((x, j) => x.setAttribute("aria-pressed", j === i)); pops[i].v -= 3; go(i); if (!reduce) { b.classList.remove("is-picked"); void b.offsetWidth; b.classList.add("is-picked"); } });
    });
    el.addEventListener("pointerleave", () => go(sel));
    el.addEventListener("focusout", e => { if (!el.contains(e.relatedTarget)) go(sel); });
    comps.push({
      frame: dt => { step(L, dt); step(R, dt); pops.forEach(p => step(p, dt)); },
      render() {
        let l = L.x, r = R.x; if (r < l) [l, r] = [r, l];
        const w = Math.max(r - l, 20), h = SIZE * clamp(1 / Math.sqrt(w / SIZE), .7, 1.08);
        pill.style.width = w + "px"; pill.style.height = h + "px"; pill.style.borderRadius = h / 2 + "px";
        pill.style.transform = `translate3d(${l}px,${PAD + (SIZE - h) / 2}px,0)`;
        pops.forEach((p, i) => { const g = btns[i].querySelector("svg"); if (g) g.style.transform = `scale(${p.x})`; });
      },
    });
  });

  /* Code field: each digit drops in with a small bounce. A complete code closes the gaps,
     the boxes become one green pill that says Verified, then it clears. It types by itself until someone clicks in. */
  document.querySelectorAll("[data-m-otp]").forEach(el => {
    const inp = el.querySelector("input"), N = 6, BW = 52, GAP0 = 8, RAD = 16;
    const bx = [...Array(N)].map(() => {
      const b = document.createElement("div"); b.className = "m-otp__box"; b.innerHTML = "<i></i>"; el.insertBefore(b, inp);
      return { el: b, d: b.firstChild, y: S(0, 520, 16), o: S(0, 400, 28) };
    });
    const ok = document.createElement("div"); ok.className = "m-otp__ok"; ok.innerHTML = CHECK + "<span>Verified</span>"; el.appendChild(ok);
    const M = S(0, 260, 24), G = S(0, 220, 28);
    let val = "", done = false, user = false, mine = [];
    const later = (s, f) => { const t = after(s, () => { mine = mine.filter(x => x !== t); f(); }); mine.push(t); };
    const set = v => {
      v = v.replace(/\D/g, "").slice(0, N);
      bx.forEach((b, i) => {
        const c = v[i] || "";
        if (c && b.d.textContent !== c) { b.d.textContent = c; b.y.x = -14; b.y.v = 0; b.o.x = 0; b.o.t = 1; }
        if (!c) { b.d.textContent = ""; b.o.t = 0; }
      });
      val = v; inp.value = v;
      if (v.length === N && !done) { done = true; later(.25, () => { M.t = 1; }); later(.55, () => { G.t = 1; }); later(2.6, reset); }
    };
    const reset = () => { done = false; G.t = 0; M.t = 0; later(.35, () => set("")); };
    const stop = () => { user = true; mine.forEach(cancel); mine = []; };
    inp.addEventListener("focus", () => { stop(); if (done) { done = false; M.t = 0; G.t = 0; } set(""); });
    inp.addEventListener("input", () => { stop(); if (done) { done = false; M.t = 0; G.t = 0; } set(inp.value); });
    const play = () => { if (user) return; "482916".split("").forEach((c, i) => later(.4 + i * .24, () => set(val + c))); later(6.5, play); };
    if (!reduce) later(.8, play);
    comps.push({
      frame: dt => { bx.forEach(b => { step(b.y, dt); step(b.o, dt); }); step(M, dt); step(G, dt); },
      render() {
        const W = el.offsetWidth, bw = Math.min(BW, (W - GAP0 * (N - 1)) / N), m = clamp(M.x, 0, 1), g = clamp(G.x, 0, 1);
        const gap = GAP0 * (1 - m), cw = (bw * N + GAP0 * (N - 1) - gap * (N - 1)) / N;
        bx.forEach((b, i) => {
          const r = RAD * (1 - m);
          b.el.style.left = i * (cw + gap) + "px";
          b.el.style.width = cw + (i < N - 1 && m > .02 ? 1 : 0) + "px";
          b.el.style.borderRadius = i === 0 ? `${RAD}px ${r}px ${r}px ${RAD}px` : i === N - 1 ? `${r}px ${RAD}px ${RAD}px ${r}px` : r + "px";
          b.el.style.background = g > .01 ? `color-mix(in srgb, var(--green-500) ${g * 100}%, #fff)` : "";
          b.el.style.boxShadow = g > .5 ? "none" : "";
          b.el.classList.toggle("is-active", !done && user && i === Math.min(val.length, N - 1));
          b.d.style.opacity = clamp(b.o.x, 0, 1) * (1 - g);
          b.d.style.transform = `translateY(${b.y.x}px)`;
        });
        ok.style.width = bw * N + GAP0 * (N - 1) + "px";
        ok.style.opacity = clamp(g * 1.6 - .5, 0, 1); ok.style.transform = `translateY(${(1 - g) * 8}px)`;
      },
    });
  });

  /* Step progress: the green line is a spring toward the current step. A finished step fills and its check draws itself. */
  document.querySelectorAll("[data-m-steps]").forEach(el => {
    const names = el.dataset.mSteps.split("|"), N = names.length;
    const dots = el.querySelector(".m-steps__track"), bar = el.querySelector(".m-steps__bar"), nm = el.querySelector(".m-steps__names");
    const [back, next] = el.querySelectorAll("button");
    const st = names.map((name, i) => {
      const d = document.createElement("span"); d.className = "m-steps__dot"; d.style.left = i / (N - 1) * 100 + "%";
      d.innerHTML = `<b>${i + 1}</b>` + CHECK; dots.appendChild(d);
      const path = d.querySelector("path"); path.style.strokeDasharray = 22;
      const n = document.createElement("span"); n.textContent = name; n.style.left = i / (N - 1) * 100 + "%"; nm.appendChild(n);
      return { d, num: d.firstChild, path, n, f: S(0, 260, 24), c: S(0, 140, 20), p: S(1, 500, 14), on: S(0, 300, 26) };
    });
    const Ln = S(0, 160, 22); let cur = -1, user = false;
    const go = i => {
      i = clamp(i, 0, N - 1); if (i === cur) return; cur = i; Ln.t = i / (N - 1);
      st.forEach((s, k) => {
        const fin = k < i || i === N - 1;
        s.f.t = fin ? 1 : 0; s.on.t = k === i && !fin ? 1 : 0; s.n.classList.toggle("is-on", k <= i);
        if (fin) after(.12, () => { if (s.f.t) s.c.t = 1; }); else s.c.t = 0;
      });
      st[i].p.x = .75; st[i].p.v = 5; next.lastChild.textContent = i === N - 1 ? "Start over" : "Next";
    };
    next.addEventListener("click", () => { user = true; go(cur === N - 1 ? 0 : cur + 1); });
    back.addEventListener("click", () => { user = true; go(cur - 1); });
    go(0);
    if (!reduce) (function auto() { if (user) return; after(cur === N - 1 ? 2.6 : 1.5, () => { if (!user) { go(cur === N - 1 ? 0 : cur + 1); auto(); } }); })();
    comps.push({
      frame: dt => { step(Ln, dt); st.forEach(s => { step(s.f, dt); step(s.c, dt); step(s.p, dt); step(s.on, dt); }); },
      render() {
        bar.style.width = clamp(Ln.x, 0, 1) * 100 + "%";
        st.forEach(s => {
          const f = clamp(s.f.x, 0, 1), o = clamp(s.on.x, 0, 1);
          s.d.style.background = f > .01 ? `color-mix(in srgb, var(--green-500) ${f * 100}%, #fff)` : o > .01 ? `color-mix(in srgb, var(--blue-600) ${o * 100}%, #fff)` : "";
          s.d.style.boxShadow = f > .5 || o > .5 ? "none" : "";
          s.d.style.color = o > .5 ? "#fff" : "";
          s.num.style.opacity = 1 - f; s.path.style.strokeDashoffset = 22 * (1 - clamp(s.c.x, 0, 1));
          s.d.style.transform = `scale(${s.p.x})`;
        });
      },
    });
  });
  /* Search voice input: the microphone turns the field into a live waveform. New sound enters on the right and
     scrolls left; levels come from a speech-like simulator (syllables grouped into words with pauses).
     Pass real microphone levels by setting el.voiceLevel to a number from 0 to 1. */
  document.querySelectorAll("[data-voice]").forEach(el => {
    const wave = el.querySelector(".h-search__wave"), time = el.querySelector(".h-search__time"), input = el.querySelector("input");
    const fixed = false, N = 96, PITCH = 5, SAMPLE = .07, REST = .1;
    const row = document.createElement("div"); row.className = "h-search__bars"; wave.appendChild(row);
    const bars = [...Array(N + 1)].map(() => row.appendChild(document.createElement("i")));
    let samples = bars.map(() => REST), phase = 0, on = el.classList.contains("is-listening"), secs = 0, speaking = false, sw = 0, gate = 0, t = 0;
    const level = () => {
      if (typeof el.voiceLevel === "number") return clamp(el.voiceLevel, REST, 1);
      if (t >= sw) { speaking = !speaking; sw = t + (speaking ? .7 + Math.random() * 1.6 : .18 + Math.random() * .5); }
      gate += ((speaking ? 1 : 0) - gate) * .35;
      return REST + gate * Math.abs(Math.sin(t * Math.PI * 4.4 + Math.sin(t * 1.7) * 2)) * (.65 + Math.random() * .35) * (1 - REST);
    };
    const paint = () => bars.forEach((b, i) => { b.style.transform = `scaleY(${samples[i].toFixed(3)})`; });
    if (reduce) { samples = bars.map((_, i) => .25 + .5 * Math.abs(Math.sin(i * .55) * Math.cos(i * .21))); paint(); }
    comps.push({
      frame(dt) { if (!on || reduce) return; t += dt; secs += dt; phase += dt / SAMPLE; while (phase >= 1) { phase -= 1; samples.shift(); samples.push(level()); } },
      render() { if (!on) return; if (!reduce) { row.style.transform = `translateX(${(-phase * PITCH).toFixed(2)}px)`; paint(); } const s = Math.floor(secs); time.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); },
    });
    const stop = () => { if (!fixed) { on = false; el.classList.remove("is-listening"); } };
    const start = () => { el.querySelector(".h-search__send").setAttribute("aria-label", "Use what I said"); secs = 0; t = 0; samples = bars.map(() => REST); on = true; el.classList.add("is-listening"); };
    el.querySelector(".h-search__mic").addEventListener("click", start);
    el.querySelector(".h-search__cancel").addEventListener("click", () => { stop(); });
    const send = el.querySelector(".h-search__send");
    send.addEventListener("click", () => { if (!on) return; send.classList.remove("is-sent"); void send.offsetWidth; send.classList.add("is-sent"); setTimeout(() => { stop(); send.setAttribute("aria-label", "Search"); input.value = "Dentist near me"; el.classList.add("is-focus"); }, reduce ? 0 : 420); });
  });

  /* Save (bookmark): the icon squashes and bounces, fills blue and throws out a ring of small dots. */
  document.querySelectorAll("[data-m-save]").forEach(el => {
    const icon = el.querySelector("svg"), path = el.querySelector("path"), burst = el.querySelector(".m-save__burst"), label = el.querySelector(".m-save__label");
    const COL = ["var(--blue-600)", "var(--blue-400)", "var(--green-500)", "var(--blue-300)", "var(--orange-500)", "var(--blue-600)", "var(--blue-200)", "var(--blue-400)"];
    const dots = COL.map((c, i) => { const d = document.createElement("i"); d.style.background = c; burst.appendChild(d); return { d, a: i / COL.length * Math.PI * 2 - Math.PI / 2 + .2 }; });
    const H = S(1, 520, 13), F = S(0, 300, 26); let on = el.getAttribute("aria-pressed") === "true", bt = 9;
    if (on) { F.x = F.t = 1; }
    el.addEventListener("click", () => {
      on = !on; el.setAttribute("aria-pressed", on); if (label) label.textContent = on ? "Saved" : "Save provider";
      if (on) { H.x = .6; H.v = 9; F.t = 1; bt = 0; } else { H.x = .85; H.v = 3; F.t = 0; }
    });
    comps.push({
      frame(dt) { bt += dt; step(H, dt); step(F, dt); },
      render() {
        const sq = H.x, f = clamp(F.x, 0, 1), k = reduce ? 1 : clamp(bt / .55, 0, 1), e = 1 - Math.pow(1 - k, 3);
        icon.style.transform = `scale(${(sq * (2 - Math.min(sq, 1.15))).toFixed(4)},${sq.toFixed(4)})`;
        path.style.fill = `color-mix(in srgb, var(--blue-600) ${(f * 100).toFixed(1)}%, transparent)`;
        path.style.stroke = f > .5 ? "var(--blue-600)" : "";
        dots.forEach((o, i) => { const r = 10 + e * (16 + (i % 2) * 6); o.d.style.opacity = k >= 1 ? 0 : 1 - k * k; o.d.style.transform = `translate(${Math.cos(o.a) * r}px,${Math.sin(o.a) * r}px) scale(${1 - .7 * k})`; });
      },
    });
  });

  /* Switch: a position spring and a stretch spring. Flipping kicks the stretch, so the knob grows long toward where it is going, then lands with a small bounce. */
  document.querySelectorAll("[data-m-switch]").forEach(el => {
    const knob = el.querySelector("i"), TRAVEL = 16, KNOB = 16; let on = el.getAttribute("aria-checked") === "true";
    const P = S(on ? 1 : 0, 320, 18), Wd = S(0, 300, 20);
    el.addEventListener("click", () => { if (el.disabled) return; on = !on; el.setAttribute("aria-checked", on); P.t = on ? 1 : 0; Wd.t = 0; Wd.v = reduce ? 0 : 55; });
    comps.push({
      frame(dt) { step(P, dt); step(Wd, dt); },
      render() {
        const grow = clamp(Wd.x, 0, 1) * 7, x = P.x * TRAVEL, p = clamp(P.x, 0, 1);
        knob.style.width = KNOB + grow + "px";
        knob.style.transform = `translateX(${on ? x - grow * p : x}px)`;
        if (!el.disabled) el.style.background = `color-mix(in srgb, var(--blue-600) ${(p * 100).toFixed(1)}%, var(--navy-200))`;
      },
    });
  });

  /* Notification bell: the bell and its clapper are two pendulums on one pivot, coupled only by collisions.
     A new message swings the bell so the clapper strikes, small arcs flare on the struck side and the count pops. */
  document.querySelectorAll("[data-m-bell]").forEach(el => {
    const bell = el.querySelector(".m-bell__body"), clap = el.querySelector(".m-bell__clapper"), waves = [el.querySelector(".m-bell__wl"), el.querySelector(".m-bell__wr")], count = el.querySelector(".h-count");
    const s = { b: 0, bv: 0, c: 0, cv: 0 }, C = S(1, 520, 14), LIP = 13; let n = count ? +count.textContent : 0, lastNudge = -9, clock = 0;
    const flare = side => { const w = waves[side > 0 ? 1 : 0]; if (w && w.animate) w.animate([{ opacity: .9, transform: "translateX(0)" }, { opacity: 0, transform: `translateX(${side * 3}px)` }], { duration: 420, easing: "cubic-bezier(.23,1,.32,1)" }); };
    const sub = dt => {
      s.bv += (-s.b * 380 - s.bv * 5) * dt; s.b += s.bv * dt;
      s.cv += (-s.c * 150 - s.cv * 4) * dt; s.c += s.cv * dt;
      const rel = s.c - s.b; if (Math.abs(rel) <= LIP) return;
      const side = rel > 0 ? 1 : -1, hit = (s.cv - s.bv) * side; s.c = s.b + side * LIP; if (hit <= 0) return;
      s.cv -= side * hit * 1.45; s.bv += side * hit * .18; if (hit > 260) flare(side);
    };
    const kick = v => { if (!reduce) s.bv += s.bv >= 0 ? v : -v; };
    el.ring = () => { kick(600); if (reduce) { flare(1); flare(-1); } if (count) { n++; count.textContent = n; count.hidden = false; C.x = .4; C.v = 8; el.setAttribute("aria-label", `Notifications, ${n} new`); } };
    el.addEventListener("pointerenter", e => { if (e.pointerType === "mouse" && clock - lastNudge > .7) { lastNudge = clock; kick(160); } });
    comps.push({
      frame(dt) { clock += dt / 1; for (let i = 0; i < 2; i++) sub(dt / 2); step(C, dt); },
      render() { bell.setAttribute("transform", `rotate(${s.b.toFixed(2)} 12 2.5)`); clap.setAttribute("transform", `rotate(${s.c.toFixed(2)} 12 2.5)`); if (count) count.style.transform = `scale(${C.x})`; },
    });
  });
  document.querySelectorAll("[data-m-bell-ring]").forEach(b => b.addEventListener("click", () => { const t = document.querySelector(b.dataset.mBellRing); if (t && t.ring) t.ring(); }));
  /* Segmented control (In person / Video visit): the white pill slides to the chosen option; its leading edge is stiff and the trailing edge lags, so it stretches on the way. */
  document.querySelectorAll("[data-m-seg]").forEach(el => {
    const pill = el.querySelector(".h-seg__pill"), btns = [...el.querySelectorAll("button")];
    let sel = Math.max(0, btns.findIndex(b => b.getAttribute("aria-pressed") === "true"));
    const L = S(0), R = S(0); let ready = false;
    const box = i => [btns[i].offsetLeft, btns[i].offsetLeft + btns[i].offsetWidth];
    const go = (i, jump) => { const [l, r] = box(i), dir = Math.sign(l - L.t); if (dir > 0) { tune(L, 170, 17); tune(R, 640, 38); } else if (dir < 0) { tune(L, 640, 38); tune(R, 170, 17); } L.t = l; R.t = r; if (jump) { L.x = l; R.x = r; L.v = R.v = 0; } };
    btns.forEach((b, i) => b.addEventListener("click", () => { sel = i; btns.forEach((x, j) => x.setAttribute("aria-pressed", j === i)); go(i); }));
    new ResizeObserver(() => { if (el.offsetWidth) { go(sel, true); ready = true; } }).observe(el);
    comps.push({ frame: dt => { step(L, dt); step(R, dt); }, render() { if (!ready) return; const l = Math.min(L.x, R.x), w = Math.max(Math.abs(R.x - L.x), 24); pill.style.width = w + "px"; pill.style.transform = `translateX(${l}px)`; } });
  });
})();