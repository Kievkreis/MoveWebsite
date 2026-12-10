import { NextResponse } from "next/server";
import { COOKIE } from "@/lib/auth";

export function GET(req: Request) {
  const res = NextResponse.redirect(new URL("/login", req.url));
  res.cookies.delete(COOKIE);
  return res;
}
