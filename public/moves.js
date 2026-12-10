/* Moveset — the moves. Each block between @move and @end is one self-contained move:
   M(meta, html, init). init(stage, MS) gets the stage element and the engine from site.js
   (S = make a spring, step = advance it, add = register a {frame, render} pair).
   The MCP server reads this file and serves each block as that move's code. */
const MOVES = [];
const M = (meta, html, init) => MOVES.push({ ...meta, html, init });
const CATS = [["text", "Text"], ["buttons", "Buttons"], ["navigation", "Navigation"], ["inputs", "Inputs"], ["icons", "Icons"], ["cursor", "Cursor"], ["cards", "Cards"], ["numbers", "Numbers"], ["backgrounds", "Backgrounds"], ["seasonal", "Christmas"]];
// A move lives in one set (cat) and can also show up in others (also): confetti is Christmas and a button.
const inCat = (m, c) => m.cat === c || (m.also || []).includes(c);
const IC = {
  home: '<svg class="i" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z"/></svg>',
  cal: '<svg class="i" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
  user: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M6 4h12v17l-6-4-6 4z"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><g class="b"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z"/></g><g class="cl"><path d="M10.5 21a1.5 1.5 0 0 0 3 0"/></g></svg>'
};

/*@move*/
M({"id":"spring-letters","name":"Spring letters","cat":"text","feel":"spring","on":"hover","by":"Moveset","sum":"Letters lift and squash under the cursor, each on its own spring."},
`<div class="d-word">${[..."Spring"].map(c => `<i>${c}</i>`).join("")}</div>`,
(el, { S, step, add, $$ }) => {
  const ls = $$("i", el).map(e => ({ e, y: S(0, 380, 14), s: S(1, 380, 14) }));
  el.addEventListener("pointermove", ev => ls.forEach(o => { const r = o.e.getBoundingClientRect(), d = Math.abs(ev.clientX - (r.left + r.width / 2)), f = Math.exp(-d * d / 1400); o.y.t = -26 * f; o.s.t = 1 + .25 * f; }));
  el.addEventListener("pointerleave", () => ls.forEach(o => { o.y.t = 0; o.s.t = 1; }));
  add({ frame(dt) { ls.forEach(o => { step(o.y, dt); step(o.s, dt); }); }, render() { ls.forEach(o => o.e.style.transform = `translateY(${o.y.x}px) scale(${2 - o.s.x},${o.s.x})`); } });
});
/*@end*/

/*@move*/
M({"id":"staggered-reveal","name":"Staggered reveal","cat":"text","feel":"stagger","on":"loop","by":"Moveset","sum":"Letters rise into place one after another, then leave the same way."},
`<div class="d-word d-rev">${[..."Stagger"].map((c, i) => `<i style="--i:${i}">${c}</i>`).join("")}</div>`,
() => {});
/*@end*/

/*@move*/
M({"id":"scramble-text","name":"Scramble decode","cat":"text","feel":"stagger","on":"hover","by":"Moveset","sum":"Random glyphs resolve into the word from left to right."},
`<div class="d-scr">Decode me</div>`,
(el, { add }) => {
  const t = el.firstElementChild, word = "Decode me", ch = "ABCDEFGHJKLMNPQRSTUVWXYZ#%&*"; let k = 0;
  el.addEventListener("pointerenter", () => { k = 0; });
  add({ frame(dt) { k += dt * 14; }, render() { if (k > word.length + 6) { if (t.textContent !== word) t.textContent = word; return; } t.textContent = [...word].map((c, i) => i < k - 4 || c === " " ? c : ch[Math.random() * ch.length | 0]).join(""); } });
});
/*@end*/

/*@move*/
M({"id":"velocity-marquee","name":"Scroll-velocity marquee","cat":"text","feel":"trail","on":"scroll","by":"Moveset","sum":"A marquee whose speed and skew follow how fast the page scrolls."},
`<div class="d-mq"><div><span>move · rhythm · spring · stagger · trail ·</span><span>move · rhythm · spring · stagger · trail ·</span></div></div>`,
(el, { S, step, add, clamp }) => {
  const mq = el.querySelector(".d-mq div"); let x = 0, lastY = scrollY; const V = S(0, 60, 14);
  add({ frame(dt) { const dy = scrollY - lastY; lastY = scrollY; V.t = clamp(dy * 40, -900, 900); step(V, dt); x -= (40 + Math.abs(V.x)) * dt * Math.sign(V.x || 1); const w = mq.scrollWidth / 2; if (x < -w) x += w; if (x > 0) x -= w; },
    render() { mq.style.transform = `translateX(${x}px) skewX(${clamp(-V.x / 60, -14, 14)}deg)`; } });
});
/*@end*/

/*@move*/
M({"id":"magnetic-button","name":"Magnetic button","cat":"buttons","feel":"spring","on":"hover","by":"Moveset","sum":"The button leans toward the cursor; its label leans a little further."},
`<button class="d-btn" type="button"><span>Pull me closer</span></button>`,
(el, { magnet }) => { const b = el.querySelector("button"); magnet(b, el, .35); magnet(b.firstElementChild, el, .12); });
/*@end*/

/*@move*/
M({"id":"letter-roll-button","name":"Letter-roll button","cat":"buttons","feel":"stagger","on":"hover","by":"Moveset","sum":"Each letter of the label rolls up in turn. Pure CSS: a text-shadow copy sits one line below."},
`<button class="btn" type="button"><span class="roll" data-roll>Hover over me</span></button>`,
(el, { roll }) => roll(el));
/*@end*/

/*@move*/
M({"id":"squish-button","name":"Squish button","cat":"buttons","feel":"rubber","on":"click","by":"Moveset","sum":"Pressing flattens the button; letting go throws it past its shape and back."},
`<button class="d-btn" type="button">Press and let go</button>`,
(el, { S, step, add }) => {
  const b = el.querySelector("button"), Y = S(1, 520, 11);
  b.addEventListener("pointerdown", () => { Y.t = .8; });
  b.addEventListener("pointerup", () => { Y.t = 1; Y.v += 4; });
  b.addEventListener("pointerleave", () => { Y.t = 1; });
  add({ frame(dt) { step(Y, dt); }, render() { b.style.transform = `scale(${2 - Y.x},${Y.x})`; } });
});
/*@end*/

/*@move*/
M({"id":"rubber-island","name":"Rubber island","cat":"navigation","feel":"rubber","on":"hover","by":"Studio","sum":"A highlight pill with two edges on separate springs. The leading edge is stiff, the trailing one lags, so it stretches on the way."},
`<div class="tabs d-isl"><span class="pill"></span><button type="button" aria-pressed="true" aria-label="Home">${IC.home}</button><button type="button" aria-pressed="false" aria-label="Calendar">${IC.cal}</button><button type="button" aria-pressed="false" aria-label="Profile">${IC.user}</button></div>`,
(el, { rubber }) => rubber(el.firstElementChild, { hover: true }));
/*@end*/

/*@move*/
M({"id":"rubber-tabs","name":"Rubber tabs","cat":"navigation","feel":"rubber","on":"click","by":"Studio","sum":"A segmented control whose selection slides and stretches to the chosen option."},
`<div class="tabs d-seg"><span class="pill"></span><button type="button" aria-pressed="true">Day</button><button type="button" aria-pressed="false">Week</button><button type="button" aria-pressed="false">Month</button></div>`,
(el, { rubber }) => rubber(el.firstElementChild));
/*@end*/

/*@move*/
M({"id":"step-progress","name":"Step progress","cat":"navigation","feel":"spring","on":"click","by":"Studio","sum":"The line springs toward the current step; each step pops as it fills. Click to advance."},
`<div class="d-steps"><div class="d-steps-t"><i></i></div></div>`,
(el, { S, step, add, clamp, after, reduce }) => {
  const tr = el.querySelector(".d-steps-t"), bar = tr.firstChild, N = 4;
  const st = [...Array(N)].map((_, i) => { const d = document.createElement("b"); d.style.left = i / (N - 1) * 100 + "%"; d.textContent = i + 1; tr.appendChild(d); return { d, f: S(0, 260, 24), p: S(1, 500, 14) }; });
  const Ln = S(0, 160, 22); let cur = 0, user = false;
  const go = i => { cur = i; Ln.t = i / (N - 1); st.forEach((s, k) => { s.f.t = k <= i ? 1 : 0; }); st[i].p.x = .75; st[i].p.v = 5; };
  const auto = () => after(1.4, () => { if (user) return; go((cur + 1) % N); auto(); });
  el.addEventListener("click", () => { user = true; go((cur + 1) % N); });
  go(0); if (!reduce) auto();
  add({ frame(dt) { step(Ln, dt); st.forEach(s => { step(s.f, dt); step(s.p, dt); }); },
    render() { bar.style.width = clamp(Ln.x, 0, 1) * 100 + "%"; st.forEach(s => { const f = clamp(s.f.x, 0, 1); s.d.style.background = `color-mix(in srgb,var(--acc) ${f * 100}%,var(--bg))`; s.d.style.color = f > .5 ? "var(--acc-ink)" : ""; s.d.style.transform = `translate(-50%,-50%) scale(${s.p.x})`; }); } });
});
/*@end*/

/*@move*/
M({"id":"stretch-switch","name":"Stretch switch","cat":"inputs","feel":"rubber","on":"click","by":"Studio","sum":"A position spring and a stretch spring: the knob grows long toward where it is going, then lands with a bounce."},
`<button class="sw d-sw" type="button" role="switch" aria-checked="false" aria-label="Demo switch"><i></i></button>`,
(el, { stretchSwitch }) => stretchSwitch(el.firstElementChild, false));
/*@end*/

/*@move*/
M({"id":"otp-field","name":"Code field that verifies","cat":"inputs","feel":"spring","on":"loop","by":"Studio","sum":"Digits drop in with a bounce. A complete code closes the gaps and the boxes become one pill that says Verified."},
`<div class="d-otp"></div>`,
(el, { S, step, add, clamp, after, reduce }) => {
  const box = el.firstElementChild, N = 6, BW = 40, G0 = 6, RAD = 12;
  const bx = [...Array(N)].map(() => { const b = document.createElement("div"); b.className = "d-otp-b"; b.innerHTML = "<i></i>"; box.appendChild(b); return { el: b, d: b.firstChild, y: S(0, 520, 16), o: S(0, 400, 28) }; });
  const ok = document.createElement("div"); ok.className = "d-otp-ok"; ok.textContent = "Verified"; box.appendChild(ok);
  const Mg = S(0, 260, 24), G = S(0, 220, 28); let val = "";
  const set = v => { bx.forEach((b, i) => { const c = v[i] || ""; if (c && b.d.textContent !== c) { b.d.textContent = c; b.y.x = -14; b.o.x = 0; b.o.t = 1; } if (!c) { b.d.textContent = ""; b.o.t = 0; } }); val = v;
    if (v.length === N) { after(.25, () => { Mg.t = 1; }); after(.55, () => { G.t = 1; }); after(2.6, () => { G.t = 0; Mg.t = 0; after(.35, () => set("")); }); } };
  const play = () => { "482916".split("").forEach((c, i) => after(.4 + i * .24, () => set(val + c))); after(6.5, play); };
  if (reduce) "4829".split("").forEach((c, i) => set(val + c)); else after(.8, play);
  add({ frame(dt) { bx.forEach(b => { step(b.y, dt); step(b.o, dt); }); step(Mg, dt); step(G, dt); },
    render() { const m = clamp(Mg.x, 0, 1), g = clamp(G.x, 0, 1), gap = G0 * (1 - m), W = BW * N + G0 * (N - 1), cw = (W - gap * (N - 1)) / N;
      bx.forEach((b, i) => { const r = RAD * (1 - m); b.el.style.left = i * (cw + gap) + "px"; b.el.style.width = cw + (m > .02 && i < N - 1 ? 1 : 0) + "px";
        b.el.style.borderRadius = i === 0 ? `${RAD}px ${r}px ${r}px ${RAD}px` : i === N - 1 ? `${r}px ${RAD}px ${RAD}px ${r}px` : r + "px";
        b.el.style.background = `color-mix(in srgb,var(--acc) ${g * 100}%,var(--bg))`; b.el.style.boxShadow = g > .5 ? "none" : "";
        b.d.style.opacity = clamp(b.o.x, 0, 1) * (1 - g); b.d.style.transform = `translateY(${b.y.x}px)`; });
      ok.style.opacity = clamp(g * 1.6 - .5, 0, 1); } });
});
/*@end*/

/*@move*/
M({"id":"save-burst","name":"Save with a burst","cat":"icons","feel":"spring","on":"click","by":"Studio","sum":"The bookmark squashes and bounces, fills, and throws out a ring of small dots."},
`<button class="d-ic" type="button" aria-pressed="false" aria-label="Save">${IC.save}<span class="bu"></span></button>`,
(el, { S, step, add, clamp, reduce }) => {
  const b = el.firstElementChild, icon = b.querySelector("svg"), path = b.querySelector("path"), burst = b.querySelector(".bu");
  const COL = ["#7CF7FF", "#8E7BFF", "#FF7AE0", "#FFD36E", "#B9FF6A", "#7CF7FF", "#FF7AE0", "#FFD36E"];
  const dots = COL.map((c, i) => { const d = document.createElement("i"); d.style.background = c; burst.appendChild(d); return { d, a: i / COL.length * Math.PI * 2 - Math.PI / 2 + .2 }; });
  const H = S(1, 520, 13), F = S(0, 300, 26); let on = false, bt = 9;
  b.addEventListener("click", () => { on = !on; b.setAttribute("aria-pressed", on); if (on) { H.x = .6; H.v = 9; F.t = 1; bt = 0; } else { H.x = .85; H.v = 3; F.t = 0; } });
  add({ frame(dt) { bt += dt; step(H, dt); step(F, dt); },
    render() { const sq = H.x, f = clamp(F.x, 0, 1), k = reduce ? 1 : clamp(bt / .55, 0, 1), e = 1 - Math.pow(1 - k, 3);
      icon.style.transform = `scale(${(sq * (2 - Math.min(sq, 1.15))).toFixed(4)},${sq.toFixed(4)})`;
      path.style.fill = `color-mix(in srgb,var(--ink) ${(f * 100).toFixed(1)}%,transparent)`;
      dots.forEach((o, i) => { const r = 16 + e * (22 + (i % 2) * 8); o.d.style.opacity = k >= 1 ? 0 : 1 - k * k; o.d.style.transform = `translate(${Math.cos(o.a) * r}px,${Math.sin(o.a) * r}px) scale(${1 - .7 * k})`; }); } });
});
/*@end*/

/*@move*/
M({"id":"pendulum-bell","name":"Pendulum bell","cat":"icons","feel":"spring","on":"click","by":"Studio","sum":"Bell and clapper are two pendulums on one pivot, coupled only by collisions. Click to ring it."},
`<button class="d-ic" type="button" aria-label="Notifications">${IC.bell}<span class="ct">3</span></button>`,
(el, { S, step, add, reduce }) => {
  const b = el.firstElementChild, bell = b.querySelector(".b"), clap = b.querySelector(".cl"), count = b.querySelector(".ct");
  const s = { b: 0, bv: 0, c: 0, cv: 0 }, Cn = S(1, 520, 14), LIP = 13; let n = 3;
  const sub = dt => { s.bv += (-s.b * 380 - s.bv * 5) * dt; s.b += s.bv * dt; s.cv += (-s.c * 150 - s.cv * 4) * dt; s.c += s.cv * dt;
    const rel = s.c - s.b; if (Math.abs(rel) <= LIP) return; const side = rel > 0 ? 1 : -1, hit = (s.cv - s.bv) * side; s.c = s.b + side * LIP; if (hit <= 0) return; s.cv -= side * hit * 1.45; s.bv += side * hit * .18; };
  const kick = v => { if (!reduce) s.bv += s.bv >= 0 ? v : -v; };
  b.addEventListener("pointerenter", () => kick(160));
  b.addEventListener("click", () => { kick(600); n++; count.textContent = n; Cn.x = .4; Cn.v = 8; });
  add({ frame(dt) { sub(dt / 2); sub(dt / 2); step(Cn, dt); }, render() { bell.setAttribute("transform", `rotate(${s.b.toFixed(2)} 12 2.5)`); clap.setAttribute("transform", `rotate(${s.c.toFixed(2)} 12 2.5)`); count.style.transform = `scale(${Cn.x})`; } });
});
/*@end*/

/*@move*/
M({"id":"squash-ball","name":"Squash and stretch","cat":"icons","feel":"rubber","on":"loop","by":"Moveset","sum":"A ball that flattens on impact and loses a little height each bounce."},
`<div style="width:56px;height:56px;border-radius:50%;background:var(--acc)"></div>`,
(el, { S, step, add, clamp, reduce }) => {
  const b = el.firstElementChild, Y = S(-70, 90, 1.2); Y.t = 50;
  add({ frame(dt) { if (reduce) return; step(Y, dt); if (Y.x > 50 && Y.v > 0) { Y.x = 50; Y.v = -Y.v * .92; if (Math.abs(Y.v) < 60) { Y.x = -70; Y.v = 0; } } },
    render() { const sq = Y.x > 40 ? clamp((Y.x - 40) / 10, 0, 1) * .35 : 0; b.style.transform = `translateY(${Y.x}px) scale(${1 + sq},${1 - sq})`; } });
});
/*@end*/

/*@move*/
M({"id":"cursor-tail","name":"Cursor tail","cat":"cursor","feel":"trail","on":"hover","by":"Moveset","sum":"A chain of dots, each following the one before it on a softer spring."},
`<span class="d-hint">Move the cursor here</span>`,
(el, { S, step, add }) => {
  const N = 7, ds = [...Array(N)].map((_, i) => { const e = document.createElement("i"); e.className = "d-tr"; const z = 22 - i * 2.4; e.style.width = e.style.height = z + "px"; e.style.opacity = 1 - i / N; el.appendChild(e); return { e, z, x: S(-50, 300 - i * 30, 22 - i), y: S(-50, 300 - i * 30, 22 - i) }; });
  el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(); ds[0].x.t = e.clientX - r.left; ds[0].y.t = e.clientY - r.top; });
  add({ frame(dt) { ds.forEach((d, i) => { if (i) { d.x.t = ds[i - 1].x.x; d.y.t = ds[i - 1].y.x; } step(d.x, dt); step(d.y, dt); }); }, render() { ds.forEach(d => d.e.style.transform = `translate(${d.x.x - d.z / 2}px,${d.y.x - d.z / 2}px)`); } });
});
/*@end*/

/*@move*/
M({"id":"parting-dots","name":"Parting dot grid","cat":"cursor","feel":"trail","on":"hover","by":"Moveset","sum":"A dot grid that leans out of the cursor's way and springs back, picking up colour as it moves."},
`<canvas class="d-fill" aria-hidden="true"></canvas>`,
(el, { dotField }) => dotField(el.firstElementChild, el));
/*@end*/

/*@move*/
M({"id":"spotlight","name":"Spotlight reveal","cat":"cursor","feel":"spring","on":"hover","by":"Moveset","sum":"A masked layer shows only inside a circle that chases the cursor."},
`<div class="d-spot">Hidden in plain sight</div>`,
(el, { S, step, add, reduce }) => {
  const m = el.firstElementChild, X = S(50, 120, 14), Y = S(50, 120, 14); let t = 0, inside = false;
  el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(); inside = true; X.t = (e.clientX - r.left) / r.width * 100; Y.t = (e.clientY - r.top) / r.height * 100; });
  el.addEventListener("pointerleave", () => { inside = false; });
  add({ frame(dt) { if (!inside && !reduce) { t += dt; X.t = 50 + Math.cos(t * .9) * 28; Y.t = 50 + Math.sin(t * 1.3) * 18; } step(X, dt); step(Y, dt); }, render() { m.style.setProperty("--x", X.x + "%"); m.style.setProperty("--y", Y.x + "%"); } });
});
/*@end*/

/*@move*/
M({"id":"holo-card","name":"Holographic card","cat":"cards","feel":"spring","on":"hover","by":"Moveset","sum":"The card tilts toward the pointer; the foil follows on a softer spring, so the colour arrives a beat late."},
`<div class="d-holo holo tilt"><span>No. 21</span><b>Holo<br>foil</b></div>`,
(el, { tilt }) => tilt(el.firstElementChild, el));
/*@end*/

/*@move*/
M({"id":"square-to-circle","name":"Square to circle","cat":"cards","feel":"morph","on":"hover","by":"Moveset","sum":"Radius, rotation and scale on three springs with different damping."},
`<div class="d-mo"></div>`,
(el, { S, step, add, clamp }) => {
  const m = el.firstElementChild, R = S(0, 220, 12), A = S(0, 160, 14), Sc = S(1, 300, 12);
  el.addEventListener("pointerenter", () => { R.t = 48; A.t = 90; Sc.t = .9; });
  el.addEventListener("pointerleave", () => { R.t = 0; A.t = 0; Sc.t = 1; });
  add({ frame(dt) { step(R, dt); step(A, dt); step(Sc, dt); }, render() { m.style.borderRadius = clamp(R.x, 0, 48) + "px"; m.style.transform = `rotate(${A.x}deg) scale(${Sc.x})`; m.style.background = R.x > 24 ? "var(--acc)" : ""; } });
});
/*@end*/

/*@move*/
M({"id":"card-fan","name":"Card fan","cat":"cards","feel":"stagger","on":"hover","by":"Moveset","sum":"A stack fans out with a staggered overshoot. Pure CSS."},
`<div class="d-fan"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i></div>`,
() => {});
/*@end*/

/*@move*/
M({"id":"drum-counter","name":"Drum counter","cat":"numbers","feel":"stagger","on":"loop","by":"Moveset","sum":"Digits roll like drums, each column a beat after the one before."},
`<div class="d-tk"></div>`,
(el, { reduce }) => {
  const tk = el.firstElementChild, cols = [0, 1, 2, 3].map(() => { const c = document.createElement("i"); c.innerHTML = [..."0123456789"].map(n => `<span>${n}</span>`).join(""); tk.appendChild(c); return c; });
  let v = 1024; const set = () => String(v).padStart(4, "0").split("").forEach((d, i) => { cols[i].style.transitionDelay = i * 70 + "ms"; cols[i].style.transform = `translateY(${-d * 1.1}em)`; });
  set(); if (!reduce) setInterval(() => { v = (v * 7 + 389) % 10000; set(); }, 2200);
});
/*@end*/

/*@move*/
M({"id":"orbits","name":"Orbits","cat":"backgrounds","feel":"morph","on":"loop","by":"Moveset","sum":"Bodies circling at different radii and speeds."},
`<div class="d-orb"><i></i><i></i><i></i></div>`,
(el, { add, reduce, $$ }) => { const is = $$("i", el); let t = 0; add({ frame(dt) { if (!reduce) t += dt; }, render() { is.forEach((e, i) => { const a = t * (1.2 - i * .3) + i * 2.1, r = 75 - i * 14; e.style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px)`; }); } }); });
/*@end*/

/*@move*/
M({"id":"mesh-breath","name":"Breathing mesh","cat":"backgrounds","feel":"morph","on":"loop","by":"Moveset","sum":"Three blurred colour fields drifting against each other. Pure CSS."},
`<div class="d-mesh"><i></i><i></i><i></i></div>`,
() => {});
/*@end*/

/*@move*/
M({"id":"snow-globe","name":"Snow globe","cat":"seasonal","feel":"spring","on":"click","by":"Studio","sum":"Grab the globe and shake it. The glass lags on a spring, snow lifts off the drift and swirls with the shake, then settles. From the studio's St Nicholas site."},
globeHTML(),
(el, MS) => snowGlobe(el.querySelector(".globe"), MS));

function globeHTML() {
  return `<div class="globe" tabindex="0" role="button" aria-label="Snow globe. Drag it to shake it, or press Enter."><div class="g-in"><div class="g-base"></div><div class="g-ball"><div class="g-scene"><i class="g-card"></i><i class="g-card"></i><i class="g-card"></i></div><canvas aria-hidden="true"></canvas><i class="g-shine"></i></div></div></div>`;
}
/* The glass is a spring that follows a softened drag offset. Its change in velocity kicks the snow:
   flakes resting on the drift lift off, float on a little turbulence, and land again on the mound. */
function snowGlobe(root, { add, after, sparkle, reduce }) {
  const ball = root.querySelector(".g-ball"), inn = root.querySelector(".g-in"), cv = root.querySelector("canvas"), c = cv.getContext("2d"), rnd = Math.random;
  const g = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }, pv = { x: 0, y: 0 }; let drag = null, energy = 0, sE = 0, T = 0, last = performance.now(), touched = false, idle = 0, vis = true;
  const floor = x => .46 + x * x * .45;
  const spawn = i => { const z = rnd(), a = rnd() * 6.283, d = Math.sqrt(rnd()) * .93, p = { x: Math.cos(a) * d, y: Math.sin(a) * d * .9 - .08, vx: 0, vy: 0, z, ph: rnd() * 6.28, rest: false };
    p.s = z < .55 ? .55 + rnd() * .7 : z < .93 ? 1.1 + rnd() * 1.1 : 2.3 + rnd() * 1.6;
    if (i % 3 === 0) { p.x = (rnd() * 2 - 1) * .62; p.y = floor(p.x); p.rest = true; } else if (p.y > floor(p.x)) { p.y = floor(p.x); p.rest = true; } return p; };
  const P = Array.from({ length: reduce ? 160 : 520 }, (_, i) => spawn(i));
  const kick = (ix, iy) => { const m = Math.hypot(ix, iy); if (m < .02) return; sE = Math.min(1.6, sE + m * .5);
    for (const p of P) { const k = .55 + p.z * .75, j = .6 + rnd() * .8; if (p.rest) { if (m * j < .1) continue; p.rest = false; p.vy -= (.35 + rnd() * .9) * Math.min(m, 1.6); }
      p.vx += ix * k * j + -p.y * m * .35 * (rnd() - .3); p.vy += iy * k * j + p.x * m * .35 * (rnd() - .3); } };
  root.addEventListener("pointerdown", e => { e.preventDefault(); touched = true; drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; energy = Math.max(energy, .45); try { root.setPointerCapture(e.pointerId); } catch (_) {} });
  root.addEventListener("pointermove", e => { if (!drag) return; const S = ball.clientWidth, lim = S * .16, dx = e.clientX - drag.x, dy = e.clientY - drag.y, L = Math.hypot(dx, dy), k = L > 0 ? lim * (1 - Math.exp(-L / lim)) / L : 0;
    g.tx = dx * k; g.ty = dy * k * .6; energy = Math.min(1, energy + Math.hypot(e.clientX - drag.lx, e.clientY - drag.ly) / S * 1.5); drag.lx = e.clientX; drag.ly = e.clientY; });
  const up = () => { drag = null; g.tx = g.ty = 0; }; root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
  const shake = () => { touched = true; g.vx += (rnd() < .5 ? -1 : 1) * ball.clientWidth * 3; energy = 1; };
  root.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); shake(); } });
  new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(root);
  add({ render() {
    const now = performance.now(), dt = Math.min(.04, (now - last) / 1000); last = now; if (!vis) return;
    const S = ball.clientWidth || 1, kk = drag ? 260 : 95, cc = drag ? 22 : 7.5, lim = S * .2;
    g.vx += ((g.tx - g.x) * kk - g.vx * cc) * dt; g.vy += ((g.ty - g.y) * kk - g.vy * cc) * dt; g.x = Math.max(-lim, Math.min(lim, g.x + g.vx * dt)); g.y = Math.max(-lim, Math.min(lim, g.y + g.vy * dt));
    if (!drag) energy = Math.min(1, energy + Math.hypot(g.vx, g.vy) / S * dt * .6); energy *= Math.exp(-dt * 1.4);
    const R = S / 2; kick(-(g.vx - pv.x) / R * .55, -(g.vy - pv.y) / R * .55); pv.x = g.vx; pv.y = g.vy; sE *= Math.pow(.35, dt); T += dt;
    if (!touched && !reduce && (idle += dt) > 6) { idle = 0; g.vx += S * .9; after(.17, () => { g.vx -= S * 1.1; }); }
    inn.style.transform = `translate(${g.x.toFixed(2)}px,${g.y.toFixed(2)}px) rotate(${(g.x / S * 26).toFixed(2)}deg)`;
    if (energy > .18 && rnd() < energy * .85) { const r = ball.getBoundingClientRect(), a = rnd() * 6.283; sparkle.burst(r.left + r.width / 2 + Math.cos(a) * r.width * .52, r.top + r.height / 2 + Math.sin(a) * r.height * .52, 3); }
    const lean = g.x / S * 26 * .006, tu = .22 + sE * 1.4;
    for (const p of P) { if (p.rest) continue; const dr = 1.5 + (1 - p.z) * .9;
      p.vx += (Math.sin(T * .9 + p.ph + p.y * 3.1) * tu * .5 + lean - p.vx * dr) * dt; p.vy += (.4 * (.55 + p.z * .6) + Math.cos(T * .7 + p.ph * 1.7 + p.x * 2.7) * tu * .35 - p.vy * dr) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; const d = Math.hypot(p.x, p.y);
      if (d > .95) { const nx = p.x / d, ny = p.y / d, vn = p.vx * nx + p.vy * ny; p.x = nx * .95; p.y = ny * .95; if (vn > 0) { p.vx -= 1.5 * vn * nx; p.vy -= 1.5 * vn * ny; } }
      const f = floor(p.x); if (p.y > f && p.vy > 0) { p.y = f; if (Math.abs(p.vx) + p.vy < .35) { p.rest = true; p.vx = p.vy = 0; } else p.vy *= -.15; } }
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(S * dpr); if (cv.width !== W) { cv.width = W; cv.height = W; }
    c.clearRect(0, 0, W, W); c.fillStyle = "#fff";
    for (const p of P) { c.globalAlpha = .5 + p.z * .5; c.beginPath(); c.arc((p.x * .5 + .5) * W, (p.y * .5 + .5) * W, p.s * W / 320, 0, 6.283); c.fill(); }
    c.globalAlpha = 1;
  } });
  return { shake };
}
/*@end*/

/*@move*/
M({"id":"garland","name":"Garland","cat":"seasonal","feel":"spring","on":"hover","by":"Studio","sum":"A wire of bulbs that twinkle on their own, swing when the cursor passes under them, chase in a wave every few seconds and sparkle when clicked."},
`<div class="d-gar" aria-hidden="true"></div><span class="d-hint">Pass under the lights. Click a bulb.</span>`,
(el, { sparkle, reduce }) => {
  const gar = el.querySelector(".d-gar"), C = ["#ff5b66", "#ffc14d", "#7CF7FF", "#8E7BFF"]; let GB = [];
  const build = () => { const w = gar.clientWidth; if (!w) return; const n = Math.max(6, Math.round(w / 34)), st = w / n; let d = "M0 3", html = "";
    for (let i = 0; i < n; i++) { d += ` Q${((i + .5) * st).toFixed(1)} 17 ${((i + 1) * st).toFixed(1)} 3`; html += `<b style="left:${((i + .5) * st).toFixed(1)}px;--c:${C[i % 4]};--d:${(1.6 + Math.random() * 2.4).toFixed(2)}s;--o:-${(Math.random() * 3).toFixed(2)}s"></b>`; }
    gar.innerHTML = `<svg viewBox="0 0 ${w} 40" preserveAspectRatio="none"><path d="${d}"/></svg>${html}`; GB = [...gar.querySelectorAll("b")];
    GB.forEach(b => b.addEventListener("click", () => { const r = b.getBoundingClientRect(); sparkle.burst(r.left + r.width / 2, r.top + r.height / 2, 12); })); };
  new ResizeObserver(build).observe(gar);
  el.addEventListener("pointermove", e => GB.forEach(b => { const r = b.getBoundingClientRect(); b.classList.toggle("hot", Math.hypot(e.clientX - r.left - 4, e.clientY - r.top - 6) < 70); }));
  el.addEventListener("pointerleave", () => GB.forEach(b => b.classList.remove("hot")));
  if (!reduce) setInterval(() => GB.forEach((b, i) => setTimeout(() => { b.classList.add("run"); setTimeout(() => b.classList.remove("run"), 320); }, i * 42)), 5200);
});
/*@end*/

/*@move*/
M({"id":"peppermint-switch","name":"Peppermint switch","cat":"seasonal","also":["inputs"],"feel":"spring","on":"click","by":"Studio","sum":"A candy-striped track with a peppermint knob that rolls a full turn as it crosses. Stripes and swirl adapted from Jon Kantner's Peppermint Range Slider (codepen.io/jkantner/details/yLqydxv)."},
`<button class="pep" type="button" role="switch" aria-checked="false" aria-label="Peppermint switch"><b class="mh"><s></s><s></s><s></s><s></s><s></s><s></s></b></button>`,
(el, { sparkle }) => { const b = el.querySelector(".pep"); b.addEventListener("click", () => { const on = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", on); const r = b.getBoundingClientRect(); sparkle.burst(r.left + r.width / 2, r.top + r.height / 2, 10); }); });
/*@end*/

/*@move*/
M({"id":"star-trail","name":"Star trail","cat":"seasonal","also":["cursor"],"feel":"trail","on":"hover","by":"Studio","sum":"The cursor sheds small four-point stars that drift up, fall and fade. Click for a burst."},
`<span class="d-hint">Move the cursor here, then click</span>`,
(el, { sparkle }) => { let t = 0;
  el.addEventListener("pointermove", e => { const n = performance.now(); if (e.pointerType === "touch" || n - t < 20) return; t = n; sparkle.trail(e.clientX, e.clientY); });
  el.addEventListener("pointerdown", e => sparkle.burst(e.clientX, e.clientY, 16)); });
/*@end*/

/*@move*/
M({"id":"snowfall","name":"Snow with wind","cat":"seasonal","also":["backgrounds"],"feel":"trail","on":"hover","by":"Moveset","sum":"Snow that falls on its own and gets blown sideways by how fast the cursor crosses it."},
`<canvas class="d-fill" style="color:var(--ink)" aria-hidden="true"></canvas>`,
(el, { S, step, add, fit, reduce }) => {
  const cv = el.firstElementChild, o = fit(cv), wind = S(0, 30, 6); let px = null, t = 0;
  const fl = [...Array(70)].map(() => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.4, v: .05 + Math.random() * .12, p: Math.random() * 6 }));
  el.addEventListener("pointermove", e => { if (px !== null) wind.v += (e.clientX - px) * .02; px = e.clientX; });
  el.addEventListener("pointerleave", () => { px = null; });
  add({ frame(dt) { if (reduce) return; t += dt; step(wind, dt); fl.forEach(f => { f.y += f.v * dt; f.x += (wind.x * .4 + Math.sin(t + f.p) * .01) * dt; if (f.y > 1.05) { f.y = -.05; f.x = Math.random(); } f.x = (f.x + 1) % 1; }); },
    render() { o.c.clearRect(0, 0, o.W, o.H); o.c.fillStyle = getComputedStyle(cv).color; fl.forEach(f => { o.c.beginPath(); o.c.arc(f.x * o.W, f.y * o.H, f.r, 0, 7); o.c.fill(); }); } });
});
/*@end*/

/*@move*/
M({"id":"confetti-pop","name":"Confetti pop","cat":"seasonal","also":["buttons"],"feel":"spring","on":"click","by":"Moveset","sum":"A burst of paper with gravity, drag and spin. Click the button."},
`<canvas class="d-fill" aria-hidden="true"></canvas><button class="d-btn" type="button" style="position:relative">Pop</button>`,
(el, { add, fit, reduce }) => {
  const o = fit(el.firstElementChild), btn = el.querySelector("button"), col = ["#7CF7FF", "#8E7BFF", "#FF7AE0", "#FFD36E", "#B9FF6A"]; let ps = [];
  btn.addEventListener("click", () => { for (let i = 0; i < (reduce ? 0 : 70); i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 200 + Math.random() * 320; ps.push({ x: o.W / 2, y: o.H * .55, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * 12, c: col[i % 5], l: 1.8 }); } });
  add({ frame(dt) { ps.forEach(p => { p.vy += 700 * dt; p.vx *= .995; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.l -= dt; }); ps = ps.filter(p => p.l > 0); },
    render() { o.c.clearRect(0, 0, o.W, o.H); ps.forEach(p => { o.c.save(); o.c.translate(p.x, p.y); o.c.rotate(p.r); o.c.globalAlpha = Math.min(1, p.l * 2); o.c.fillStyle = p.c; o.c.fillRect(-4, -2.5, 8, 5); o.c.restore(); }); } });
});
/*@end*/

/* Render one move into a cell. Used by the home page and the Motion page. */
function moveCell(m, n = 0) {
  const cat = (CATS.find(c => c[0] === m.cat) || [, m.cat])[1], on = { hover: "Hover", click: "Click", scroll: "Scroll", loop: "Always on" }[m.on];
  const c = document.createElement("article"); c.className = "cell in"; c.style.setProperty("--n", n); c.dataset.id = m.id; c.dataset.cat = m.cat;
  c.innerHTML = `<div class="st">${m.html}</div><div class="cap"><b>${m.name}</b><small>${cat} · ${on}</small><button type="button" data-code="${m.id}">Code</button></div>`;
  m.init(c.querySelector(".st"), MS);
  return c;
}
function moveCode(m) { return `/* ${m.name} — ${m.sum}\n   Needs the spring engine from /site.js and the demo styles in /moves.css. */\n\n// markup\n${m.html}\n\n// behaviour: init(stage, MS)\n${m.init.toString()}`; }
