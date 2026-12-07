import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// `next.config.ts` redirects match paths case-insensitively, so a
// "/Contact" -> "/contact" rule also matches "/contact" itself and causes an
// infinite redirect loop. Legacy capitalised paths are handled here instead,
// where the comparison can be exact.
const LEGACY_CASE_PATHS: Record<string, string> = {
  "/Contact": "/contact",
};

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const destination = LEGACY_CASE_PATHS[pathname];

  if (destination) {
    const url = request.nextUrl.clone();
    url.pathname = destination;
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  // Skip Next.js internals; public assets still pass through the proxy.
  matcher: ["/((?!_next).*)"],
};
