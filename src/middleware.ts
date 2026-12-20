import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

// Staff pages: kailangang naka-login. Ang /book at / ay public para sa customers.
export async function middleware(req: NextRequest) {
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const { pathname } = req.nextUrl;

  if (pathname === "/login") {
    // Lumang session (hal. pinalitan ang password): burahin ang cookie at ipakita ang login
    if (req.nextUrl.searchParams.has("expired")) {
      const res = NextResponse.next();
      res.cookies.delete(SESSION_COOKIE);
      return res;
    }
    if (session) return NextResponse.redirect(new URL("/dashboard", req.url));
    return NextResponse.next();
  }

  if (!session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/dashboard/:path*",
    "/account/:path*",
    "/appointments/:path*",
    "/queue/:path*",
    "/customers/:path*",
    "/services/:path*",
    "/payments/:path*",
    "/reports/:path*",
    "/staff/:path*",
    "/settings/:path*",
  ],
};
