import { NextResponse } from "next/server";

// Signed-in visitors get the full connector address, key included, for the MCP page's copy button.
export function GET(req: Request) {
  const url = new URL("/api/mcp", req.url);
  if (process.env.MCP_KEY) url.searchParams.set("key", process.env.MCP_KEY);
  return NextResponse.json({ url: url.toString() }, { headers: { "cache-control": "no-store" } });
}
