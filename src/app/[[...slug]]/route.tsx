import { ArchiveTemplate, SingularTemplate } from "@/components/templates";
import { HOME_PAGE_ID, SITE_URL } from "@/lib/config";
import { getWpDocument, relatedPostIds } from "@/lib/document";
import { renderPage } from "@/lib/render";
import { getEntryByPath, getPage, getPosts, type WpEntry } from "@/lib/wp";

/**
 * Serves every page of the site.
 *
 * - "/"                        homepage (WordPress page set in Settings > Reading)
 * - "/blog/", "/blog/page/N/"  blog index
 * - a post or page URL         single template
 * - anything else              WordPress's own content area: search results,
 *                              author archives, legal pages, plugin pages
 *
 * Redirects and status codes are the ones WordPress answers with for the same
 * URL (for example category pages and unknown URLs redirect to the homepage).
 */
const blogHref = (n: number) => (n === 1 ? "/blog/" : `/blog/page/${n}/`);

async function handle(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname;
  const doc = await getWpDocument(path + url.search);

  if (doc.kind === "redirect") {
    return new Response(null, {
      status: doc.status,
      headers: { location: new URL(doc.location, SITE_URL).toString() },
    });
  }
  if (doc.kind === "error") {
    return new Response("The site is temporarily unavailable.", { status: doc.status >= 500 ? doc.status : 502 });
  }

  let main: React.ReactElement | string = doc.main;

  if (!url.search && doc.status === 200) {
    const blog = /^\/blog\/(?:page\/(\d+)\/)?$/.exec(path);
    if (path === "/") {
      const entry = await getPage(HOME_PAGE_ID);
      main = <SingularTemplate entry={entry} doc={doc} related={[]} />;
    } else if (blog) {
      const page = Number(blog[1] || 1);
      const { items, totalPages } = await getPosts({ page });
      if (items.length) {
        main = (
          <ArchiveTemplate doc={doc} title="Blog" posts={items} page={page} totalPages={totalPages} pageHref={blogHref} />
        );
      }
    } else {
      const entry = await getEntryByPath(decodeURIComponent(path));
      if (entry) {
        main = <SingularTemplate entry={entry} doc={doc} related={await relatedPosts(entry, doc)} />;
      }
    }
  }

  const html = await renderPage(doc, main);
  return new Response(req.method === "HEAD" ? null : html, {
    status: doc.status,
    headers: { "content-type": "text/html; charset=UTF-8" },
  });
}

async function relatedPosts(entry: WpEntry, doc: Parameters<typeof relatedPostIds>[0]): Promise<WpEntry[]> {
  if (entry.type !== "post") return [];
  const ids = relatedPostIds(doc);
  if (!ids.length) return [];
  return (await getPosts({ include: ids, perPage: ids.length })).items;
}

export const GET = handle;
export const HEAD = handle;
