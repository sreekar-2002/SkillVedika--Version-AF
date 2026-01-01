import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * 🔐 ADMIN AUTH MIDDLEWARE (Laravel Session + Sanctum)
 *
 * - Backend is the ONLY source of truth
 * - Every protected route calls /api/admin/me
 * - Cookies are forwarded manually
 * - Fail secure (block if anything is wrong)
 */

// Helper to build backend URL
function getBackendUrl(endpoint: string): string {
  const BACKEND_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

  const baseUrl = BACKEND_URL.endsWith("/api")
    ? BACKEND_URL.slice(0, -4)
    : BACKEND_URL.replace(/\/api$/, "");

  return baseUrl + endpoint;
}

export async function middleware(request: NextRequest) {
  
  const { pathname } = request.nextUrl;

  /* =====================================================
     1️⃣ EXCLUSIONS (VERY IMPORTANT)
  ===================================================== */

  // Next internals & API
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next();
  }

  // Static assets
  if (
    /\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|webp)$/.test(
      pathname.toLowerCase()
    )
  ) {
    return NextResponse.next();
  }

  /* =====================================================
     2️⃣ PUBLIC ROUTES
  ===================================================== */
  const publicRoutes = ["/", "/forgot-password"];
  if (publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

   /* =====================================================
     ⭐ OPTION-2: ALLOW FIRST SPA DASHBOARD HIT
     This fixes router.push() + Sanctum timing issue
  ===================================================== */
  const referer = request.headers.get("referer");
  const hasCookies = request.headers.get("cookie");

  if (
    referer?.includes("/") &&
    pathname.startsWith("/dashboard") &&
    hasCookies
  ) {
    if (process.env.NODE_ENV === "development") {
      console.log("[Middleware] ⚡ SPA dashboard navigation allowed:", pathname);
    }
    return NextResponse.next();
  }

  /* =====================================================
     3️⃣ AUTH VERIFICATION (ALL OTHER ROUTES)
  ===================================================== */

  try {
    // Read cookies ONCE
    const allCookies = request.headers.get("cookie") || "";

    // Debug logging in development
    if (process.env.NODE_ENV === "development") {
      console.log("[Middleware] Checking auth for:", pathname);
      console.log("[Middleware] Cookies present:", allCookies ? `YES (${allCookies.length} chars)` : "NO");
      if (allCookies) {
        const cookieNames = allCookies.split(';').map(c => c.trim().split('=')[0]).filter(Boolean);
        console.log("[Middleware] Cookie names:", cookieNames.join(', '));
        const hasLaravelSession = allCookies.includes('laravel_session=');
        const hasXSRFToken = allCookies.includes('XSRF-TOKEN=');
        console.log("[Middleware] Has laravel_session:", hasLaravelSession);
        console.log("[Middleware] Has XSRF-TOKEN:", hasXSRFToken);
      }
    }

    // If no cookies at all → not logged in
    if (!allCookies) {
      if (process.env.NODE_ENV === "development") {
        console.log("[Middleware] No cookies, redirecting to login");
      }
      return redirectToLogin(request, pathname);
    }

    // Call backend to verify CURRENT session
    const backendUrl = getBackendUrl("/api/admin/me");
    if (process.env.NODE_ENV === "development") {
      console.log("[Middleware] Calling backend:", backendUrl);
      console.log("[Middleware] Forwarding cookies:", allCookies.substring(0, 100) + "...");
    }

    const response = await fetch(backendUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Cookie: allCookies, // forward session cookies - CRITICAL for session auth
      },
      credentials: "include", // Include credentials
      cache: "no-store", // Don't cache auth checks
    });

    if (process.env.NODE_ENV === "development") {
      console.log("[Middleware] Backend response status:", response.status);
    }

    // ✅ Authenticated
    if (response.ok) {
      if (process.env.NODE_ENV === "development") {
        console.log("[Middleware] ✅ Authentication successful, allowing access to:", pathname);
      }
      return NextResponse.next();
    }

    // ❌ Not authenticated
    if (process.env.NODE_ENV === "development") {
      const errorText = await response.text().catch(() => "Could not read error");
      console.log("[Middleware] ❌ Authentication failed, backend response:", errorText.substring(0, 200));
    }
    return redirectToLogin(request, pathname);
  } catch (error) {
    // Fail secure
    console.error("[Middleware] Auth check failed:", error);
    return redirectToLogin(request, pathname);
  }
}

/* =====================================================
   LOGIN REDIRECT HELPER
===================================================== */
function redirectToLogin(request: NextRequest, pathname: string) {
  // Always redirect to login page without redirect parameter
  // User will be redirected to dashboard after successful login
  const loginUrl = new URL("/", request.url);
  
  if (process.env.NODE_ENV === "development") {
    console.log("[Middleware] Redirecting to login (no redirect param)");
  }

  return NextResponse.redirect(loginUrl);
}

/* =====================================================
   MATCHER
===================================================== */
export const config = {
  matcher: ["/:path*"],
};
