import { SITE_URL, WP_ORIGIN } from "./config";

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const originHost = new URL(WP_ORIGIN).host;
const siteHost = new URL(SITE_URL).host;

// Matches the WordPress origin in plain, JSON-escaped (https:\/\/) and
// protocol-relative forms.
const originRe = new RegExp(`(https?:)?(\\\\?/\\\\?/)${escapeRe(originHost)}`, "g");

/**
 * Rewrites a WordPress HTML/JSON/XML string so every link points at the public
 * site instead of the WordPress origin, and drops the cache-bypass parameter we
 * add when fetching pages.
 */
export function toSiteUrls(text: string): string {
  let out = text;
  if (originHost !== siteHost) {
    const siteProto = new URL(SITE_URL).protocol;
    out = out.replace(originRe, (_m, _proto: string | undefined, slashes: string) => `${siteProto}${slashes}${siteHost}`);
  }
  return stripNoRocket(out);
}

/** Removes `nowprocket=1` from any URLs in a string. */
export function stripNoRocket(text: string): string {
  // "?nowprocket=1&x" -> "?x", "?nowprocket=1" -> "", "&nowprocket=1" -> ""
  return text.replace(
    /(\?|&#038;|&amp;|&)nowprocket=1(&#038;|&amp;|&)?/g,
    (_m, before: string, after: string | undefined) => (before === "?" ? (after ? "?" : "") : after ? before : "")
  );
}

/** Path part (with trailing slash) of a WordPress link, e.g. "/sep-ira/". */
export function wpPath(link: string): string {
  try {
    const u = new URL(link, WP_ORIGIN);
    return u.pathname.endsWith("/") ? u.pathname : `${u.pathname}/`;
  } catch {
    return link;
  }
}

/** Public URL for a path. */
export const siteUrl = (path: string) => `${SITE_URL}${path}`;

/** WordPress origin URL for a path. */
export const originUrl = (path: string) => `${WP_ORIGIN}${path}`;
