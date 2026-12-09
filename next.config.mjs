/** @type {import('next').NextConfig} */
const nextConfig = {
  // get_move reads the studio engine files at runtime.
  outputFileTracingIncludes: { "/api/mcp": ["./studio/hospital/*"] },
  // The homepage is still the static prototype in public/home.html.
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/home.html" }] };
  },
};
export default nextConfig;
