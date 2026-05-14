import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth(function middleware(req) {
  const { nextUrl } = req;
  const session = req.auth;
  const pathname = nextUrl.pathname;

  if (session?.user) {
    const role = session.user.role;

    // Redirect authenticated users away from auth pages
    if (pathname === "/login" || pathname === "/register") {
      if (role === "ADMIN") {
        return NextResponse.redirect(new URL("/admin/ideas", req.url));
      }
      return NextResponse.redirect(new URL("/ideas", req.url));
    }

    // Redirect ADMIN away from submitter routes
    if (pathname.startsWith("/ideas") && role === "ADMIN") {
      return NextResponse.redirect(new URL("/admin/ideas", req.url));
    }

    // Redirect SUBMITTER away from admin routes
    if (pathname.startsWith("/admin") && role === "SUBMITTER") {
      return NextResponse.redirect(new URL("/ideas", req.url));
    }
  } else {
    // Redirect unauthenticated users to login
    if (
      pathname !== "/login" &&
      pathname !== "/register" &&
      !pathname.startsWith("/api/auth")
    ) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth).*)"],
};
