# Moveset

A hand-picked library of motion examples, landing pages and graphics, plus recommended design skills. The site is also an MCP server, so Claude and ChatGPT can search it directly.

The name is a working title.

## What is here

- `public/home.html` — the homepage prototype (static HTML, served at `/`). All motion runs on the spring engine from `studio/hospital`.
- `app/api/mcp/route.ts` — the MCP endpoint (`/api/mcp`, Streamable HTTP, built on `mcp-handler`). Tools: `find_moves`, `get_move`, `list_sets`, `list_landings`, `recommend_skill`.
- `data/library.json` — seed data for the prototype.
- `studio/hospital/` — the studio's own motion components from Hospital.com.
- `PRODUCT.md` — product context for design work.

## Run

```bash
npm install
npm run dev
```

## Connect an agent

```json
{ "mcpServers": { "moveset": { "url": "https://moveset-eta.vercel.app/api/mcp" } } }
```

## Not done yet

- The homepage is a static prototype, not React components.
- Only the Studio moves return code; the import from React Bits, Magic UI, Motion Primitives, cult/ui, Eldora UI and Animate UI is not written.
- The landings list is a placeholder pick.
