import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const role = req.nextauth.token?.role;

    // Gestor tentando acessar rota de funcionário — redireciona pro admin
    if (pathname.startsWith("/dashboard") && role === "MANAGER") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }

    // Funcionário tentando acessar rota de gestor — redireciona pro dashboard
    if (pathname.startsWith("/admin") && role === "EMPLOYEE") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
