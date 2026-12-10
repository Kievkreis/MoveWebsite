import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, sessionToken, same } from "@/lib/auth";

// Files the login page itself needs, plus icons and the social preview image.
const OPEN = [/^\/login(\.html)?$/, /^\/api\/login$/, /^\/api\/logout$/, /^\/site\.(css|js)$/, /^\/fonts\//, /^\/(favicon\.svg|logo\.svg|og\.png|icon-\d+\.png|apple-touch-icon\.png|robots\.txt)$/];

export async function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // The MCP endpoint answers agents, not browsers: it checks its own key.
  if (pathname.startsWith("/api/mcp") && !pathname.startsWith("/api/mcp-url")) {
    const want = process.env.MCP_KEY;
    if (!want) return NextResponse.next();
    const got = searchParams.get("key") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    if (same(got, want)) return NextResponse.next();
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Moveset is private. Add ?key=… from the MCP page to the connector address." } }, { status: 401 });
  }

  const password = process.env.SITE_PASSWORD;
  if (!password || OPEN.some((r) => r.test(pathname))) return NextResponse.next();

  const cookie = req.cookies.get(COOKIE)?.value ?? "";
  if (cookie && same(cookie, await sessionToken(password))) return NextResponse.next();

  // Pages go to the login screen and come back after; anything else just gets a 401.
  const page = !pathname.startsWith("/api/") && (!pathname.includes(".") || pathname.endsWith(".html"));
  if (page) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return new NextResponse("Sign in at /login first.", { status: 401 });
}

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
