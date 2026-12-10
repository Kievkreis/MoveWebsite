# Moveset

A hand-picked library of motion examples, landing pages and graphics, plus recommended design skills. The site is also an MCP server, so Claude and ChatGPT can search it directly.

The name is a working title.

## What is here

- `public/*.html` — the pages, static for now: `home` (served at `/`), `motion`, `landings`, `skills`, `mcp`.
- `public/site.css`, `public/site.js` — shared styles and runtime: the spring engine from Hospital.com, nav, footer, and helpers (rubber pill, tilt and foil, dot field, magnet).
- `public/moves.js`, `public/moves.css` — every move. Each block between `/*@move*/` and `/*@end*/` is one move; the MCP server reads the same file.
- `public/library.json` — landings, graphics and skills. The pages and the MCP server both read it.
- `app/api/mcp/route.ts` — the MCP endpoint (`/api/mcp`, Streamable HTTP, built on `mcp-handler`). Tools: `find_moves`, `get_move`, `list_sets`, `list_landings`, `recommend_skill`.
- `studio/hospital/` — the studio's original motion components from Hospital.com.
- The Christmas set (snow globe, garland, peppermint switch, star trail) is ported from the studio's St Nicholas site. The peppermint stripes and swirl are adapted from Jon Kantner's Peppermint Range Slider (codepen.io/jkantner/details/yLqydxv).
- `public/wireframes.html` (served at `/skills/wireframes`) — the wireframe skill with three example pages built to its rules; `public/skills/sigma-wireframes.skill` is the downloadable skill.
- `public/og.png`, `favicon.svg`, `logo.svg`, `icon-*.png`, `apple-touch-icon.png` — share image and logo files.
- `PRODUCT.md` — product context for design work.

## Add a move

Copy a block in `public/moves.js`, change the JSON on its first line, the markup and the `init` function. It shows up on the Motion page and in the MCP tools with no other change.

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

- Pages are static HTML, not React components.
- Moves are written for this site; the import from React Bits, Magic UI, Motion Primitives, cult/ui, Eldora UI and Animate UI is not written.
- The landings list is a provisional pick, and its sketches are reconstructions of the idea, not the sites' code.

## Access

The site and the MCP endpoint are private while Moveset is a studio project.

- `SITE_PASSWORD` (Vercel environment variable): the password for `/login`. Changing it signs everyone out.
- `MCP_KEY`: the key agents send to `/api/mcp`, either as `?key=…` on the connector address or as `Authorization: Bearer …`. Signed-in visitors see the full address on the MCP page.
- With neither set (local development) everything is open. The gate lives in `proxy.ts`.
