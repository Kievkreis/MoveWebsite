/** @type {import('next').NextConfig} */
const pages = ["motion", "landings", "skills", "mcp", "login"];
const nextConfig = {
  // The MCP route reads the moves and their styles at runtime.
  outputFileTracingIncludes: { "/api/mcp": ["./public/moves.js", "./public/moves.css", "./public/site.js", "./public/site.css"] },
  // Pages are static HTML in public/ for now.
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/home.html" }, { source: "/skills/wireframes", destination: "/wireframes.html" }, ...pages.map((p) => ({ source: `/${p}`, destination: `/${p}.html` }))] };
  },
};
export default nextConfig;
