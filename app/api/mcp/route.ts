import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { readFile } from "node:fs/promises";
import path from "node:path";
import library from "@/public/library.json";
import { matches, correct, rank } from "@/lib/search";
import { stylesFor, engineFor } from "@/lib/trim";

type Move = { id: string; name: string; cat: string; also?: string[]; feel: string; on: string; by: string; sum: string; code: string };
const pub = (f: string) => readFile(path.join(process.cwd(), "public", f), "utf8");
const text = (value: unknown) => ({ content: [{ type: "text" as const, text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] });

// public/moves.js is the single source: every block between /*@move*/ and /*@end*/ is one move,
// and its first line carries the metadata as JSON.
let cache: Promise<Move[]> | undefined;
const loadMoves = () =>
  (cache ??= pub("moves.js").then((src) =>
    [...src.matchAll(/\/\*@move\*\/\s*M\((\{.*\}),\n([\s\S]*?)\/\*@end\*\//g)].map((m) => ({ ...JSON.parse(m[1]), code: `M(${m[1]},\n${m[2].trim()}` })),
  ));

const CATS = ["text", "buttons", "navigation", "inputs", "icons", "cursor", "cards", "numbers", "backgrounds", "seasonal"] as const;
const FEELS = ["spring", "stagger", "rubber", "trail", "morph"] as const;
const ONS = ["hover", "click", "scroll", "loop"] as const;

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "find_moves",
      {
        title: "Find moves",
        description: "Search the Moveset motion library. Filter by category (what moves), feel (how it moves), on (what triggers it), or plain words. Everyday words work: 'xmas', 'toggle', 'bouncy button', and typos are corrected. Returns ids to pass to get_move.",
        inputSchema: z.object({
          category: z.enum(CATS).optional(),
          feel: z.enum(FEELS).optional(),
          on: z.enum(ONS).optional(),
          query: z.string().optional().describe("Plain words, e.g. 'snow', 'toggle', 'text reveal', 'button that bounces'"),
        }),
      },
      async ({ category, feel, on, query }) => {
        const all = await loadMoves();
        const pick = (q?: string) => all
          .filter((m) => (!category || m.cat === category || (m.also ?? []).includes(category)) && (!feel || m.feel === feel) && (!on || m.on === on) && (!q || matches(m, q)))
          .sort((a, b) => (q ? rank(b, q) - rank(a, q) : 0))
          .map(({ code, ...meta }) => meta);
        let hits = pick(query), note: string | undefined;
        if (!hits.length && query) {
          const fixed = correct(query, all);
          if (fixed) { hits = pick(fixed); note = `Nothing matched "${query}", so these are for "${fixed}".`; }
        }
        if (!hits.length) return text({ moves: [], note: "No move matches. Call list_sets to see what the library has, or try fewer words." });
        return text(note ? { note, moves: hits } : hits);
      },
    );

    server.registerTool(
      "get_move",
      {
        title: "Get a move",
        description: "One move, ready to adapt: its markup and behaviour (a call to M(meta, html, init)), only the CSS it uses, and only the part of the spring engine it calls. Adapt it to the user's stack; do not paste the demo scaffolding.",
        inputSchema: z.object({ id: z.string().describe("A move id from find_moves, e.g. 'magnetic-button'") }),
      },
      async ({ id }) => {
        const all = await loadMoves();
        const move = all.find((m) => m.id === id);
        if (!move) {
          const near = all.filter((m) => m.id.includes(id) || id.includes(m.id.split("-")[0])).map((m) => m.id);
          return text(`No move with id "${id}".${near.length ? ` Did you mean: ${near.join(", ")}?` : ""} Call find_moves to list ids.`);
        }
        const [css, siteCss, site] = await Promise.all([pub("moves.css"), pub("site.css"), pub("site.js")]);
        return text({
          ...move,
          how_to_read: "init(stage, MS) receives the stage element and the engine. S(x, stiffness, damping) makes a spring, step(s, dt) advances it, add({frame, render}) registers it in the single animation loop. The styles use the site tokens --ink, --bg, --acc, --acc-ink, --rule, --mut, --cell, --ease and --spring: map them to the user's own colours and easings.",
          styles: [stylesFor(siteCss, move.code), stylesFor(css, move.code)].filter(Boolean).join("\n"),
          engine: engineFor(site, move.code),
        });
      },
    );

    server.registerTool(
      "list_sets",
      { title: "List sets", description: "The sets in the library with their counts, and the filter values find_moves accepts.", inputSchema: z.object({}) },
      async () => {
        const sets: Record<string, number> = {};
        for (const m of await loadMoves()) for (const c of [m.cat, ...(m.also ?? [])]) sets[c] = (sets[c] ?? 0) + 1;
        return text({ sets, category: CATS, feel: FEELS, on: ONS });
      },
    );

    server.registerTool(
      "list_landings",
      { title: "List landings and graphics", description: "Hero sections and graphics worth studying, with the idea each one runs on.", inputSchema: z.object({ kind: z.enum(["Hero", "Graphics"]).optional() }) },
      async ({ kind }) => text(library.landings.filter((l) => !kind || l.kind === kind)),
    );

    server.registerTool(
      "recommend_skill",
      { title: "Recommend a design skill", description: "Design skills worth installing, optionally filtered by kind, with when to reach for each.", inputSchema: z.object({ kind: z.enum(["Design", "Research", "Quality", "Wireframes"]).optional() }) },
      async ({ kind }) => text(library.skills.filter((s) => !kind || s.kind === kind)),
    );
  },
  { serverInfo: { name: "moveset", version: "0.2.0" } },
);

export { handler as GET, handler as POST };
