import { NextResponse } from "next/server";
import { auth } from "@/auth";

import {
  publicRoutes,
  authRoutes,
  apiAuthPrefix,
  DEFAULT_LOGIN_REDIRECT,
} from "@/routes";

export default auth((req) => {
  const { nextUrl } = req;

  const isLoggedIn = !!req.auth?.user?.id;

  const isApiAuthRoute =
    nextUrl.pathname.startsWith(apiAuthPrefix);

  const isPublicRoute =
    publicRoutes.includes(nextUrl.pathname);

  const isAuthRoute =
    authRoutes.includes(nextUrl.pathname);

  // Allow Auth.js API routes
  if (isApiAuthRoute) {
    return NextResponse.next();
  }

  // Logged-in users shouldn't see auth pages
  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(
      new URL(DEFAULT_LOGIN_REDIRECT, nextUrl)
    );
  }

  // Unauthenticated users trying to access protected pages
  if (!isLoggedIn && !isPublicRoute) {
    return NextResponse.redirect(
      new URL("/auth/sign-in", nextUrl)
    );
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/auth/:path*", "/dashboard/:path*", "/playground/:path*",
  ],
};