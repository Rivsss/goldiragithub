import { FETCH_HEADERS, WP_ORIGIN } from "@/lib/config";
import { toSiteUrls } from "@/lib/urls";

/**
 * Streams WordPress-owned files from the origin: uploads and theme/plugin
 * assets (/wp-content/, /wp-includes/), Rank Math sitemaps, robots.txt, RSS
 * feeds, the REST API and admin-ajax.php. Text responses get their URLs rewritten to the public site.
 */
const TEXT_TYPES = /(xml|xsl|text\/plain|rss|atom|text\/css|javascript|json)/i;
const PASS_HEADERS = ["content-type", "cache-control", "etag", "last-modified", "x-robots-tag"];

async function handle(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const incoming = new URL(req.url);
  const target = new URL(`/${path.join("/")}${incoming.search}`, WP_ORIGIN);
  // Keep a trailing slash for feeds (/feed/).
  if (incoming.pathname.endsWith("/") && !target.pathname.endsWith("/")) target.pathname += "/";

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const headers0: Record<string, string> = { ...FETCH_HEADERS, accept: req.headers.get("accept") || "*/*" };
  const ct = req.headers.get("content-type");
  if (hasBody && ct) headers0["content-type"] = ct;
  const upstream = await fetch(target, {
    method: req.method,
    headers: headers0,
    body: hasBody ? await req.arrayBuffer() : undefined,
    redirect: "manual",
    cache: hasBody ? "no-store" : undefined,
  });

  const headers = new Headers();
  for (const h of PASS_HEADERS) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  const location = upstream.headers.get("location");
  if (location) headers.set("location", toSiteUrls(location));
  if (!headers.has("cache-control") && upstream.ok) headers.set("cache-control", "public, max-age=3600");

  const type = upstream.headers.get("content-type") || "";
  if (req.method !== "HEAD" && upstream.body && TEXT_TYPES.test(type)) {
    return new Response(toSiteUrls(await upstream.text()), { status: upstream.status, headers });
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}

export const GET = handle;
export const HEAD = handle;
// Forms and plugin endpoints (admin-ajax.php, REST API).
export const POST = handle;
