import { cache } from "react";
import { parse } from "node-html-parser";
import { FETCH_HEADERS, REVALIDATE, WP_ORIGIN } from "./config";
import { toSiteUrls } from "./urls";

/**
 * A WordPress page, split around its <main> element.
 *
 * For every request the site loads the page WordPress renders at the same URL
 * (cached, see REVALIDATE). Everything outside <main> - <head> with Rank Math
 * SEO tags, schema, theme and plugin styles, analytics, the header, footer,
 * mobile menu and site scripts - is reused byte for byte, so the site stays
 * identical to WordPress and anything changed there (menus, customizer, Ad
 * Inserter code, SEO settings) shows up here too. <main> is rendered by the
 * Next.js templates.
 */
export type WpDocument =
  | { kind: "redirect"; location: string; status: number }
  | { kind: "error"; status: number }
  | {
      kind: "ok";
      status: number;
      /** Everything before <main ...> (doctype, head, header). */
      before: string;
      /** WordPress's own <main>...</main>. */
      main: string;
      /** Attributes of <main>, e.g. { id: "inner-wrap", class: "wrap kt-clear", role: "main" }. */
      mainAttrs: Record<string, string>;
      /** Everything after </main> (footer, scripts). */
      after: string;
      /** class attribute of <body>. */
      bodyClass: string;
    };

/** URL used to fetch the WordPress copy (cache bypass added). */
function originFetchUrl(pathWithQuery: string): string {
  const u = new URL(pathWithQuery, WP_ORIGIN);
  u.searchParams.set("nowprocket", "1"); // skip WP Rocket's per-page CSS trimming and JS delay
  return u.toString();
}

export const getWpDocument = cache(async (pathWithQuery: string): Promise<WpDocument> => {
  const res = await fetch(originFetchUrl(pathWithQuery), {
    headers: FETCH_HEADERS,
    redirect: "manual",
    next: { revalidate: REVALIDATE, tags: ["wp", "wp-doc"] },
  });

  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location") || "/";
    const target = new URL(loc, WP_ORIGIN);
    target.searchParams.delete("nowprocket");
    const sameSite = target.host === new URL(WP_ORIGIN).host;
    return {
      kind: "redirect",
      location: sameSite ? `${target.pathname}${target.search}` : target.toString(),
      status: res.status,
    };
  }
  if (!res.ok && res.status !== 404) return { kind: "error", status: res.status };

  const html = toSiteUrls(await res.text());
  const open = /<main\b[^>]*>/i.exec(html);
  const close = html.lastIndexOf("</main>");
  if (!open || close < open.index) return { kind: "error", status: 502 };

  const mainAttrs = { ...(parse(`${open[0]}</main>`).querySelector("main")?.attributes ?? {}) };
  const bodyClass = /<body\b[^>]*\bclass="([^"]*)"/i.exec(html)?.[1] ?? "";
  return {
    kind: "ok",
    status: res.status,
    before: html.slice(0, open.index),
    main: html.slice(open.index, close + "</main>".length),
    mainAttrs,
    after: html.slice(close + "</main>".length),
    bodyClass,
  };
});

/* ----------------------------------------------------------------------------
 * Small readers used by templates
 * ------------------------------------------------------------------------- */

/** "content-title-style-hide" -> "hide". */
export function titleStyle(doc: WpDocument): "hide" | "above" | "normal" {
  if (doc.kind !== "ok") return "hide";
  const m = /content-title-style-(hide|above|normal)/.exec(doc.bodyClass);
  return (m?.[1] as "hide" | "above" | "normal") || "normal";
}

/** Post IDs shown in WordPress's "Similar Posts" carousel, in order. */
export function relatedPostIds(doc: WpDocument): number[] {
  if (doc.kind !== "ok") return [];
  const start = doc.main.indexOf("entry-related");
  if (start < 0) return [];
  const ids: number[] = [];
  const re = /loop-entry post-(\d+)/g;
  re.lastIndex = start;
  for (let m = re.exec(doc.main); m; m = re.exec(doc.main)) ids.push(Number(m[1]));
  return ids;
}

export type NavLink = { href: string; title: string };

/** Previous / next post links WordPress shows under a post. */
export function postNavigation(doc: WpDocument): { prev: NavLink | null; next: NavLink | null } {
  const empty = { prev: null, next: null };
  if (doc.kind !== "ok") return empty;
  const nav = parse(doc.main).querySelector("nav.post-navigation");
  if (!nav) return empty;
  const read = (sel: string): NavLink | null => {
    const a = nav.querySelector(`${sel} a`);
    if (!a) return null;
    a.querySelector(".post-navigation-sub")?.remove();
    return { href: a.getAttribute("href") || "#", title: a.text.trim() };
  };
  return { prev: read(".nav-previous"), next: read(".nav-next") };
}

/**
 * The post body exactly as WordPress prints it on the page. This includes what
 * plugins add only on the live page and not in the REST API: heading anchors
 * for the table of contents, the PublishPress author box, Ad Inserter blocks.
 */
export function renderedEntryContent(doc: WpDocument, postId: number): string | null {
  if (doc.kind !== "ok") return null;
  const article = parse(doc.main, {
    comment: true,
    blockTextElements: { script: true, noscript: true, style: true, pre: true },
  }).querySelector(`article#post-${postId}`);
  const content = article?.querySelector(".entry-content");
  return content ? content.innerHTML : null;
}
