// The same plain-words search the Motion page uses: everyday words map onto the library's own words,
// and a near-miss word ("confeti", "snwo") is corrected before giving up.
const SYN: Record<string, string> = {
  seasonal: "christmas xmas holiday holidays winter snow snowy new year festive santa gift tree",
  buttons: "button cta press click tap",
  navigation: "nav menu tabs tab navbar header island segmented",
  inputs: "input form field otp code slider checkbox",
  switch: "toggle toggles",
  text: "type typography letters letter headline title heading words font",
  cursor: "mouse pointer follow trail",
  cards: "card tilt holo holographic foil 3d",
  numbers: "number counter count digits stats odometer",
  backgrounds: "background bg ambient particles",
  icons: "icon bookmark bell like heart",
  spring: "bounce bouncy elastic springy jelly wobble",
  rubber: "stretch squash squish stretchy",
  stagger: "reveal sequence cascade",
  scroll: "scrolling parallax marquee",
  loop: "auto always loading loader",
};
const VOC = new Map<string, string>();
Object.entries(SYN).forEach(([k, v]) => v.split(" ").forEach((w) => VOC.set(w, k)));

export type Searchable = { name: string; sum: string; cat: string; also?: string[]; feel: string; on: string; by: string };
const hay = (m: Searchable) => `${m.name} ${m.sum} ${m.cat} ${(m.also ?? []).join(" ")} ${m.feel} ${m.on} ${m.by}`.toLowerCase();
// Light stemming so "bounces", "bouncing" and "toggles" meet "bounce" and "toggle".
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|es|s)$/, "") : w);
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem);
const tokOk = (h: string, t: string) =>
  h.includes(t) || (VOC.has(t) && h.includes(VOC.get(t)!)) || [...VOC].some(([w, k]) => t.length > 2 && w.startsWith(t) && h.includes(k));
const STOP = new Set(["a", "an", "the", "for", "with", "and", "or", "of", "to", "on", "in", "that", "some", "me", "my", "move", "moves", "animation", "effect"]);

export function matches(m: Searchable, q: string) {
  const ws = words(q).filter((w) => !STOP.has(w));
  return !ws.length || ws.every((t) => tokOk(hay(m), t));
}

const lev = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0));
  return d[a.length][b.length];
};

// A corrected query, or null when every word is already known.
export function correct(q: string, all: Searchable[]): string | null {
  const lex = [...new Set([...VOC.keys(), ...Object.keys(SYN), ...all.flatMap((m) => words(m.name))])].filter((w) => w.length > 2);
  let changed = false;
  const out = words(q).map((w) => {
    if (STOP.has(w) || lex.includes(w) || all.some((m) => hay(m).includes(w))) return w;
    let best: string | null = null, bd = 3;
    for (const x of lex) { const d = lev(w, x); if (d < bd && d <= (w.length > 3 ? 2 : 1)) { bd = d; best = x; } }
    if (best) { changed = true; return best; }
    return w;
  });
  return changed ? out.join(" ") : null;
}

// Best first: name starts with the query, then name contains it, then a word of the name starts with one.
export function rank(m: Searchable, q: string) {
  const n = m.name.toLowerCase(), t = q.toLowerCase();
  return (n.startsWith(t) ? 4 : 0) + (n.includes(t) ? 2 : 0) + (words(q).some((w) => n.split(" ").some((x) => x.startsWith(w))) ? 1 : 0);
}
