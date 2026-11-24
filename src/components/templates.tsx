import Html from "./Html";
import LoopEntry from "./LoopEntry";
import Pagination from "./Pagination";
import { PostNavigation, RelatedPosts } from "./PostExtras";
import { postNavigation, renderedEntryContent, titleStyle, type WpDocument } from "@/lib/document";
import type { WpEntry } from "@/lib/wp";
import { toSiteUrls } from "@/lib/urls";

/** <main id="inner-wrap"> with the same attributes WordPress uses. */
function Main({ doc, children }: { doc: WpDocument; children: React.ReactNode }) {
  const { class: className, ...rest } =
    doc.kind === "ok" ? doc.mainAttrs : { id: "inner-wrap", class: "wrap kt-clear", role: "main" };
  return (
    <main className={className} {...rest}>
      {children}
    </main>
  );
}

/** Kadence wrapper around the content column. */
function Primary({ children }: { children: React.ReactNode }) {
  return (
    <div id="primary" className="content-area">
      <div className="content-container site-container">
        <div id="main" className="site-main">
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * The REST API returns Kadence's per-block <style> tags inside the content,
 * while WordPress prints them in <head>. Left in place they break the theme's
 * ":first-child" margin rules (extra space), so they are moved in front of the
 * content, in their original order.
 */
function splitStyles(html: string): { styles: string; body: string } {
  const styles: string[] = [];
  const body = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (m) => {
    styles.push(m);
    return "";
  });
  return { styles: styles.join(""), body };
}

/* ----------------------------------------------------------------------------
 * Single post / page
 * ------------------------------------------------------------------------- */

export function SingularTemplate({ entry, doc, related }: { entry: WpEntry; doc: WpDocument; related: WpEntry[] }) {
  const isPost = entry.type === "post";
  const style = titleStyle(doc);
  const classes = ["entry", "content-bg", "single-entry", ...(entry.class_list ?? [])].join(" ");
  const nav = isPost ? postNavigation(doc) : { prev: null, next: null };

  // Prefer WordPress's own rendering of the body; REST content is the fallback.
  const rendered = renderedEntryContent(doc, entry.id);
  const content = rendered !== null ? { styles: "", body: rendered } : splitStyles(toSiteUrls(entry.content.rendered));

  const titleHeader = (
    <header className="entry-header post-title title-align-inherit title-tablet-align-inherit title-mobile-align-inherit">
      <Html as="h1" className="entry-title" html={entry.title.rendered} />
    </header>
  );

  return (
    <Main doc={doc}>
      {content.styles && <div hidden dangerouslySetInnerHTML={{ __html: content.styles }} />}
      {style === "above" && (
        <section className="entry-hero post-hero-section entry-hero-layout-standard">
          <div className="entry-hero-container-inner">
            <div className="hero-section-overlay" />
            <div className="hero-container site-container">{titleHeader}</div>
          </div>
        </section>
      )}
      <Primary>
        <div className="content-wrap">
          <article id={`post-${entry.id}`} className={classes}>
            <div className="entry-content-wrap">
              {style === "normal" && titleHeader}
              <Html className="entry-content single-content" html={content.body} />
              {isPost && <footer className="entry-footer" />}
            </div>
          </article>
          {isPost && <PostNavigation prev={nav.prev} next={nav.next} />}
          {isPost && <RelatedPosts posts={related} />}
        </div>
      </Primary>
    </Main>
  );
}

/* ----------------------------------------------------------------------------
 * Blog index (/blog/, /blog/page/2/ ...)
 * ------------------------------------------------------------------------- */

export function ArchiveTemplate({
  doc,
  title,
  posts,
  page,
  totalPages,
  pageHref,
}: {
  doc: WpDocument;
  title: string;
  posts: WpEntry[];
  page: number;
  totalPages: number;
  pageHref: (n: number) => string;
}) {
  return (
    <Main doc={doc}>
      <section className="entry-hero post-archive-hero-section entry-hero-layout-fullwidth">
        <div className="entry-hero-container-inner">
          <div className="hero-section-overlay" />
          <div className="hero-container site-container">
            <header className="entry-header post-archive-title title-align-center title-tablet-align-inherit title-mobile-align-inherit">
              <h1 className="page-title post-home-title archive-title">{title}</h1>
            </header>
          </div>
        </div>
      </section>
      <Primary>
        <ul id="archive-container" className="content-wrap kadence-posts-list grid-cols post-archive grid-sm-col-2 grid-lg-col-3 item-image-style-above">
          {posts.map((p, i) => (
            <LoopEntry key={p.id} entry={p} index={i} />
          ))}
        </ul>
        <Pagination current={page} total={totalPages} href={pageHref} />
      </Primary>
    </Main>
  );
}
