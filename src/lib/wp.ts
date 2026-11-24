import { cache } from "react";
import { FETCH_HEADERS, POSTS_PER_PAGE, REVALIDATE, WP_ORIGIN } from "./config";
import { wpPath } from "./urls";

/* ----------------------------------------------------------------------------
 * Types (only the fields the templates use)
 * ------------------------------------------------------------------------- */

export type WpRendered = { rendered: string };

export type WpTerm = { id: number; name: string; slug: string; link: string; taxonomy: string };

export type WpMedia = {
  id: number;
  source_url: string;
  alt_text: string;
  media_details?: {
    width?: number;
    height?: number;
    sizes?: Record<string, { source_url: string; width: number; height: number }>;
  };
};

export type WpPpmaAuthor = { term_id: number; slug: string; display_name: string };

export type WpEntry = {
  id: number;
  type: "post" | "page";
  slug: string;
  link: string;
  date: string;
  date_gmt: string;
  modified: string;
  modified_gmt: string;
  title: WpRendered;
  content: WpRendered;
  excerpt: WpRendered;
  featured_media: number;
  categories?: number[];
  class_list?: string[];
  authors?: WpPpmaAuthor[];
  meta?: Record<string, unknown>;
  _embedded?: {
    "wp:featuredmedia"?: WpMedia[];
    "wp:term"?: WpTerm[][];
  };
};

export type WpList<T> = { items: T[]; total: number; totalPages: number };

/* ----------------------------------------------------------------------------
 * Fetch helpers
 * ------------------------------------------------------------------------- */

const API = `${WP_ORIGIN}/wp-json/wp/v2`;

async function wpFetch(path: string): Promise<Response> {
  const res = await fetch(`${API}${path}`, {
    headers: FETCH_HEADERS,
    next: { revalidate: REVALIDATE, tags: ["wp"] },
  });
  if (!res.ok && res.status !== 400) {
    throw new Error(`WordPress API ${res.status} for ${path}`);
  }
  return res;
}

async function getJson<T>(path: string): Promise<T> {
  return (await wpFetch(path)).json() as Promise<T>;
}

async function getList<T>(path: string): Promise<WpList<T>> {
  const res = await wpFetch(path);
  // WordPress answers 400 when asking for a page beyond the last one.
  if (res.status === 400) return { items: [], total: 0, totalPages: 0 };
  return {
    items: (await res.json()) as T[],
    total: Number(res.headers.get("x-wp-total") || 0),
    totalPages: Number(res.headers.get("x-wp-totalpages") || 0),
  };
}

const EMBED = "_embed=wp:featuredmedia,wp:term";
const LIST_FIELDS =
  "id,type,slug,link,date,date_gmt,modified,modified_gmt,title,excerpt,featured_media,categories,class_list,_links,_embedded";

/* ----------------------------------------------------------------------------
 * Queries
 * ------------------------------------------------------------------------- */

export const getPage = cache(async (id: number) => getJson<WpEntry>(`/pages/${id}?${EMBED}`));

/**
 * Finds the post or page published at `path` ("/sep-ira/", "/parent/child/").
 * Returns null when WordPress has no post or page at that address.
 */
export const getEntryByPath = cache(async (path: string): Promise<WpEntry | null> => {
  const slug = path.split("/").filter(Boolean).pop();
  if (!slug) return null;
  const s = encodeURIComponent(slug);
  for (const type of ["posts", "pages"] as const) {
    const list = await getJson<WpEntry[]>(`/${type}?slug=${s}&${EMBED}`);
    const match = list.find((e) => wpPath(e.link) === path);
    if (match) return match;
  }
  return null;
});

export const getPosts = cache(
  async (opts: { page?: number; perPage?: number; search?: string; include?: number[]; ppmaAuthor?: number } = {}) => {
    const q = new URLSearchParams();
    q.set("per_page", String(opts.perPage ?? POSTS_PER_PAGE));
    q.set("page", String(opts.page ?? 1));
    if (opts.search) q.set("search", opts.search);
    if (opts.include?.length) {
      q.set("include", opts.include.join(","));
      q.set("orderby", "include");
    }
    if (opts.ppmaAuthor) q.set("ppma_author", String(opts.ppmaAuthor));
    // Cards don't need the post body; leaving it out keeps responses small
    // enough for the fetch cache (2 MB per item).
    q.set("_fields", LIST_FIELDS);
    return getList<WpEntry>(`/posts?${q.toString()}&${EMBED}`);
  }
);

/* ----------------------------------------------------------------------------
 * Helpers for templates
 * ------------------------------------------------------------------------- */

export function featuredImage(entry: WpEntry): WpMedia | null {
  const m = entry._embedded?.["wp:featuredmedia"]?.[0];
  return m && m.source_url ? m : null;
}

export function categoriesOf(entry: WpEntry): WpTerm[] {
  return (entry._embedded?.["wp:term"] ?? []).flat().filter((t) => t.taxonomy === "category");
}
