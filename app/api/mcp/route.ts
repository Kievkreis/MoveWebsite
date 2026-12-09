import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { readFile } from "node:fs/promises";
import path from "node:path";
import library from "@/data/library.json";

type Move = (typeof library.moves)[number] & { source?: string; selector?: string };
const moves = library.moves as Move[];
const text = (value: unknown) => ({ content: [{ type: "text" as const, text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] });

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "find_moves",
      {
        title: "Find moves",
        description: "Search the Moveset library. Filter by what moves (object), how it moves (feel) and when (on), or by free text.",
        inputSchema: z.object({
          object: z.enum(library.options.object as [string, ...string[]]).optional(),
          feel: z.enum(library.options.feel as [string, ...string[]]).optional(),
          on: z.enum(library.options.on as [string, ...string[]]).optional(),
          query: z.string().optional().describe("Free text matched against name and summary"),
        }),
      },
      async ({ object, feel, on, query }) => {
        const q = query?.toLowerCase();
        const hits = moves.filter((m) =>
          (!object || m.object === object) && (!feel || m.feel === feel) && (!on || m.on === on) &&
          (!q || `${m.name} ${m.summary}`.toLowerCase().includes(q)));
        return text(hits.map(({ id, name, set, object, feel, on, summary }) => ({ id, name, set, object, feel, on, summary })));
      },
    );

    server.registerTool(
      "get_move",
      {
        title: "Get a move",
        description: "Full record for one move by id. Studio moves include the source of the spring engine they run on.",
        inputSchema: z.object({ id: z.string() }),
      },
      async ({ id }) => {
        const move = moves.find((m) => m.id === id);
        if (!move) return text(`No move with id "${id}". Call find_moves to list ids.`);
        if (!move.source) return text({ ...move, code: null, note: "Code for this move is not imported yet." });
        const dir = path.join(process.cwd(), "studio", "hospital");
        const [js, css] = await Promise.all([readFile(path.join(dir, "motion.js"), "utf8"), readFile(path.join(dir, "motion.css"), "utf8")]);
        return text({ ...move, note: `The engine file holds several components; this move is the block that queries ${move.selector}.`, code: { "motion.js": js, "motion.css": css } });
      },
    );

    server.registerTool(
      "list_sets",
      { title: "List sets", description: "The sets in the library and the filter values find_moves accepts.", inputSchema: z.object({}) },
      async () => {
        const sets: Record<string, number> = {};
        for (const m of moves) sets[m.set] = (sets[m.set] ?? 0) + 1;
        return text({ sets, options: library.options });
      },
    );

    server.registerTool(
      "list_landings",
      { title: "List landings and graphics", description: "Landing pages and graphics worth studying, with the technique each one runs on.", inputSchema: z.object({ kind: z.enum(["Landing", "Graphics"]).optional() }) },
      async ({ kind }) => text(library.landings.filter((l) => !kind || l.kind === kind)),
    );

    server.registerTool(
      "recommend_skill",
      { title: "Recommend a design skill", description: "Design skills worth installing, optionally filtered by kind.", inputSchema: z.object({ kind: z.enum(["Design", "Research", "Quality"]).optional() }) },
      async ({ kind }) => text(library.skills.filter((s) => !kind || s.kind === kind)),
    );
  },
  { serverInfo: { name: "moveset", version: "0.1.0" } },
);

export { handler as GET, handler as POST };
