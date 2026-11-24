import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends WordPress-owned files and endpoints (media, theme/plugin assets,
 * sitemaps, robots.txt, feeds, REST API, fonts) to the proxy route, which
 * streams them from the WordPress origin. Pages go to the catch-all route.
 */
const PROXY_PATTERNS = [
  /^\/wp-content\//,
  /^\/wp-includes\//,
  /^\/robots\.txt$/,
  /^\/[a-z0-9_-]*sitemap[a-z0-9_-]*\.(xml|xsl)$/i,
  /^\/main-sitemap\.xsl$/,
  /^\/feed\/?$/,
  /^\/.+\/feed\/?$/,
  /^\/favicon\.ico$/,
  /^\/ads\.txt$/,
  /^\/wp-json(\/|$)/,
  /^\/wp-admin\/admin-ajax\.php$/,
  /^\/xmlrpc\.php$/,
  /^\/cf-fonts\//,
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PROXY_PATTERNS.some((re) => re.test(pathname))) {
    const url = req.nextUrl.clone();
    url.pathname = `/api/wp-proxy${pathname}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  // Everything except Next.js internals.
  matcher: ["/((?!_next/|api/).*)"],
};
