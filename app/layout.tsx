export const metadata = { title: "Moveset", description: "A hand-picked library of motion, landing pages and graphics, reachable over MCP." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
