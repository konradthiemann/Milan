import { NextRequest, NextResponse } from "next/server";

import { PARENT_COOKIE, readCookie, SESSION_COOKIE, verifyToken } from "./lib/auth";

const PUBLIC_PATHS = new Set(["/login", "/api/health", "/manifest.webmanifest", "/sw.js", "/offline.html"]);

export async function middleware(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl;
  if (
    PUBLIC_PATHS.has(pathname) ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/.well-known/") ||
    pathname === "/api/calendar" // eigene Bearer-Auth (MILAN_API_TOKEN)
  ) {
    return NextResponse.next();
  }

  const cookieHeader = req.headers.get("cookie");
  if (!(await verifyToken(readCookie(cookieHeader, SESSION_COOKIE), "child"))) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (pathname.startsWith("/eltern") && pathname !== "/eltern/login") {
    if (!(await verifyToken(readCookie(cookieHeader, PARENT_COOKIE), "parent"))) {
      return NextResponse.redirect(new URL("/eltern/login", req.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
