// Cuts the shared files down to what one move needs, so get_move stays small.

// Split a CSS file into its top-level blocks (rules, @keyframes, @media), keeping comments out.
function cssBlocks(css: string): string[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const out: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) { out.push(src.slice(start, i + 1).trim()); start = i + 1; }
  }
  return out.filter(Boolean);
}

// Every class-like word the move's code mentions: class="a b", classList.add("a"), ".a" in selectors.
function classesIn(code: string): Set<string> {
  const set = new Set<string>();
  for (const m of code.matchAll(/class(?:Name)?\s*=\s*\\?["'`]([^"'`\\]+)/g)) m[1].split(/\s+/).forEach((c) => c && set.add(c));
  for (const m of code.matchAll(/\.([a-zA-Z][\w-]*)/g)) set.add(m[1]);
  for (const m of code.matchAll(/classList\.(?:add|toggle|remove)\(\s*["'`]([\w-]+)/g)) set.add(m[1]);
  return set;
}

export function stylesFor(css: string, code: string): string {
  const used = classesIn(code);
  const blocks = cssBlocks(css);
  const keep = blocks.filter((b) => {
    if (b.startsWith("@keyframes")) return false;
    const sel = b.slice(0, b.indexOf("{"));
    return [...sel.matchAll(/\.([a-zA-Z][\w-]*)/g)].some((m) => used.has(m[1]));
  });
  const anims = new Set<string>();
  for (const b of keep) for (const m of b.matchAll(/animation(?:-name)?\s*:\s*([\w-]+)/g)) anims.add(m[1]);
  const frames = blocks.filter((b) => { const n = b.match(/^@keyframes\s+([\w-]+)/); return n && anims.has(n[1]); });
  return [...keep, ...frames].join("\n");
}

// The engine: the core (springs and the loop) plus only the helpers the move calls, and the helpers those call.
const HELPERS = ["$", "$$", "esc", "copy", "roll", "fit", "rubber", "stretchSwitch", "tilt", "dotField", "magnet", "sparkle"];

// Read one declaration starting at `from` until its statement ends at depth 0.
function statementAt(src: string, from: number): string {
  let depth = 0, q: string | null = null;
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) { depth--; if (depth === 0 && src.startsWith("function", from) && c === "}") return src.slice(from, i + 1); }
    else if ((c === ";" || c === ",") && depth === 0) return src.slice(from, i) + ";";
  }
  return src.slice(from);
}

function helperSource(site: string, name: string): string | null {
  const fn = site.indexOf(`function ${name}(`);
  if (fn > -1) return statementAt(site, fn);
  const re = new RegExp(`(?:const |, )${rx(name)} = `);
  const m = re.exec(site);
  if (!m) return null;
  const at = m.index + m[0].indexOf(name);
  return "const " + statementAt(site, at);
}

const rx = (name: string) => name.replace(/\$/g, "\\$");
const mentions = (src: string, name: string) =>
  new RegExp(`(^|[^\\w$.])${rx(name)}\\s*\\(|[{,]\\s*${rx(name)}\\s*[,}]|(^|[^\\w$.])MS\\.${rx(name)}\\b`).test(src);

export function engineFor(site: string, code: string): string {
  const open = site.indexOf("const MS = (() => {");
  const loopEnd = site.indexOf("});", site.indexOf("requestAnimationFrame(function loop")) + 3;
  const core = site.slice(open, loopEnd);
  const need = new Set<string>();
  const visit = (src: string) => HELPERS.forEach((h) => { if (!need.has(h) && mentions(src, h)) { need.add(h); const s = helperSource(site, h); if (s) visit(s); } });
  visit(code);
  const parts = HELPERS.filter((h) => need.has(h)).map((h) => helperSource(site, h)).filter(Boolean);
  const exported = ["S", "tune", "step", "clamp", "add", "capture", "drop", "after", "reduce", ...HELPERS.filter((h) => need.has(h))];
  return `${core}\n\n  ${parts.join("\n\n  ")}\n\n  return { ${exported.join(", ")} };\n})();\n`;
}
