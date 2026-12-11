import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const STAFF_ROLES = ["ADMIN", "DEAN", "SCHEDULER"];

export function proxy(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  const role = request.cookies.get("role")?.value ?? "";
  const pathname = request.nextUrl.pathname;
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  const isTeacherPath = pathname === "/teacher" || pathname.startsWith("/teacher/");

  if (!token) {
    return redirectToLogin(request);
  }

  if (isAdminPath) {
    if (role === "TEACHER") {
      return NextResponse.redirect(new URL("/teacher/dashboard", request.url));
    }
    if (!STAFF_ROLES.includes(role)) {
      return redirectToLogin(request);
    }
  }

  if (isTeacherPath && role !== "TEACHER" && role !== "ADMIN") {
    return redirectToLogin(request);
  }

  return NextResponse.next();
}

function redirectToLogin(request: NextRequest) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/teacher", "/teacher/:path*"],
};
