
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "apex_session";
const PROTECTED_PREFIXES = ["/inbox", "/knowledge", "/logs"];

function getKey() {
  const secret =
    process.env.SESSION_SECRET || "local-dev-session-secret-change-in-prod-123456";
  return new TextEncoder().encode(secret);
}

async function hasValidToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, getKey());
    return true;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const valid = await hasValidToken(token);

  if (isProtected && !valid) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/login" && valid) {
    return NextResponse.redirect(new URL("/inbox", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/inbox/:path*", "/knowledge/:path*", "/logs/:path*", "/login"],
};