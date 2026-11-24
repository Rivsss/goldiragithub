/**
 * Site configuration. Values come from environment variables
 * (wrangler.jsonc "vars" in production, .env / .dev.vars locally).
 */
const trim = (u: string) => u.replace(/\/+$/, "");

/** Public address of the site (what visitors see). */
export const SITE_URL = trim(process.env.SITE_URL || "https://goldirablueprint.com");

/**
 * Where WordPress is reachable. Today it is the same domain; after the switch
 * it becomes a separate hostname (e.g. https://cms.goldirablueprint.com) and
 * this site takes over goldirablueprint.com.
 */
export const WP_ORIGIN = trim(process.env.WP_ORIGIN || SITE_URL);

/** How long (seconds) WordPress responses are cached before re-fetching. */
export const REVALIDATE = Number(process.env.REVALIDATE_SECONDS || 300);

/** WordPress page used as the homepage (Settings > Reading > Homepage). */
export const HOME_PAGE_ID = Number(process.env.WP_HOME_PAGE_ID || 1329);

/** Posts per archive page (WordPress Settings > Reading). */
export const POSTS_PER_PAGE = Number(process.env.WP_POSTS_PER_PAGE || 36);

/** Browser-like user agent: the origin firewall rejects bare clients. */
export const FETCH_HEADERS: Record<string, string> = {
  "user-agent":
    "Mozilla/5.0 (compatible; GoldIRABlueprintNext/1.0; +https://goldirablueprint.com) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  accept: "text/html,application/json;q=0.9,*/*;q=0.8",
};
