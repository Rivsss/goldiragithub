import { Fragment } from "react";
import { categoriesOf, featuredImage, type WpEntry } from "@/lib/wp";
import { formatDate, isoWithOffset } from "@/lib/format";
import { toSiteUrls } from "@/lib/urls";
import { ARROW_RIGHT_ALT } from "./icons";

type Props = {
  entry: WpEntry;
  /** Position in the list: WordPress loads the first image eagerly. */
  index: number;
  /** "carousel" = item inside the Similar Posts slider. */
  variant?: "archive" | "carousel";
};

const decode = (s: string) =>
  s
    .replace(/&#8217;/g, "’")
    .replace(/&#8216;/g, "‘")
    .replace(/&#8220;/g, "“")
    .replace(/&#8221;/g, "”")
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&#038;|&amp;/g, "&")
    .replace(/&#8230;/g, "…");

/** A post card, identical to Kadence's archive / related posts card. */
export default function LoopEntry({ entry, index, variant = "archive" }: Props) {
  const link = toSiteUrls(entry.link);
  const title = decode(entry.title.rendered);
  const img = featuredImage(entry);
  const ml = img?.media_details?.sizes?.medium_large ?? img?.media_details?.sizes?.full;
  // Like WordPress: every size with the same aspect ratio as the card image.
  const ratio = ml ? ml.width / ml.height : 0;
  const srcSet =
    img?.media_details?.sizes && ratio
      ? Object.values(img.media_details.sizes)
          .filter((s) => Math.abs(s.width / s.height - ratio) < 0.02)
          .filter((s, i, all) => all.findIndex((o) => o.width === s.width) === i)
          .map((s) => `${toSiteUrls(s.source_url)} ${s.width}w`)
          .join(", ")
      : undefined;
  const cats = categoriesOf(entry);
  const sameDate = entry.date_gmt === entry.modified_gmt;
  const classes = ["entry", "content-bg", "loop-entry", ...(entry.class_list ?? [])].join(" ");
  // Kadence uses <h3> for cards in the Similar Posts carousel.
  const Heading = variant === "carousel" ? "h3" : "h2";
  const w = ml?.width ?? 768;
  const sizes = `(max-width: ${w}px) 100vw, ${w}px`;
  const eager = variant === "archive" && index === 0;
  const lazy = variant === "carousel" || index >= 3;

  return (
    <li className={variant === "carousel" ? "entry-list-item carousel-item splide__slide" : "entry-list-item"}>
      <article className={classes}>
        {img && (
          <a
            aria-hidden="true"
            tabIndex={-1}
            role="presentation"
            className="post-thumbnail kadence-thumbnail-ratio-2-3"
            aria-label={title}
            href={link}
          >
            <div className="post-thumbnail-inner">
              <img
                width={ml?.width}
                height={ml?.height}
                src={toSiteUrls(ml?.source_url ?? img.source_url)}
                className="attachment-medium_large size-medium_large wp-post-image"
                alt={img.alt_text}
                decoding="async"
                {...(eager ? { fetchPriority: "high" as const } : {})}
                {...(lazy ? { loading: "lazy" as const } : {})}
                srcSet={srcSet || undefined}
                sizes={lazy ? `auto, ${sizes}` : sizes}
              />
            </div>
          </a>
        )}
        <div className="entry-content-wrap">
          <header className="entry-header">
            {cats.length > 0 && (
              <div className="entry-taxonomies">
                <span className="category-links term-links category-style-pill">
                  {cats.map((c, i) => (
                    <Fragment key={c.id}>
                      {i > 0 && " | "}
                      <a href={toSiteUrls(c.link)} className={`category-link-${c.slug}`} rel="tag">
                        {decode(c.name)}
                      </a>
                    </Fragment>
                  ))}
                </span>
              </div>
            )}
            <Heading className="entry-title">
              <a href={link} rel="bookmark">
                {title}
              </a>
            </Heading>
            <div className="entry-meta entry-meta-divider-dot">
              <span className="posted-on">
                <span className="meta-label">Published On</span>
                {sameDate ? (
                  <time className="entry-date published updated" dateTime={isoWithOffset(entry.modified_gmt)} itemProp="dateModified">
                    {formatDate(entry.modified_gmt)}
                  </time>
                ) : (
                  <>
                    <time className="entry-date published" dateTime={isoWithOffset(entry.date_gmt)} itemProp="datePublished">
                      {formatDate(entry.date_gmt)}
                    </time>
                    <time className="updated" dateTime={isoWithOffset(entry.modified_gmt)} itemProp="dateModified">
                      {formatDate(entry.modified_gmt)}
                    </time>
                  </>
                )}
              </span>
            </div>
          </header>
          <div className="entry-summary" dangerouslySetInnerHTML={{ __html: toSiteUrls(entry.excerpt.rendered) }} />
          <footer className="entry-footer">
            <div className="entry-actions">
              <p className="more-link-wrap">
                <a href={link} className="post-more-link">
                  Read More<span className="screen-reader-text"> {title}</span>
                  <span dangerouslySetInnerHTML={{ __html: ARROW_RIGHT_ALT }} style={{ display: "contents" }} />
                </a>
              </p>
            </div>
          </footer>
        </div>
      </article>
    </li>
  );
}
