import LoopEntry from "./LoopEntry";
import { ARROW_LEFT_ALT, ARROW_RIGHT_ALT } from "./icons";
import type { NavLink } from "@/lib/document";
import type { WpEntry } from "@/lib/wp";

const Icon = ({ svg }: { svg: string }) => <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: svg }} />;

/** "Previous / Next" links under a post (Kadence post navigation). */
export function PostNavigation({ prev, next }: { prev: NavLink | null; next: NavLink | null }) {
  if (!prev && !next) return null;
  return (
    <nav className="navigation post-navigation" aria-label="Posts">
      <h2 className="screen-reader-text">Post navigation</h2>
      <div className="nav-links">
        {prev && (
          <div className="nav-previous">
            <a href={prev.href} rel="prev">
              <div className="post-navigation-sub">
                <small>
                  <Icon svg={ARROW_LEFT_ALT} />
                  Previous
                </small>
              </div>
              {prev.title}
            </a>
          </div>
        )}
        {next && (
          <div className="nav-next">
            <a href={next.href} rel="next">
              <div className="post-navigation-sub">
                <small>
                  Next
                  <Icon svg={ARROW_RIGHT_ALT} />
                </small>
              </div>
              {next.title}
            </a>
          </div>
        )}
      </div>
    </nav>
  );
}

/** "Similar Posts" carousel (Kadence related posts, powered by its Splide script). */
export function RelatedPosts({ posts }: { posts: WpEntry[] }) {
  if (posts.length === 0) return null;
  return (
    <div className="entry-related alignfull entry-related-style-wide">
      <div className="entry-related-inner content-container site-container">
        <div className="entry-related-inner-content alignwide">
          <h2 className="entry-related-title" id="related-posts-title">
            Similar Posts
          </h2>
          <div
            className="entry-related-carousel kadence-slide-init splide"
            aria-labelledby="related-posts-title"
            data-columns-xxl="4"
            data-columns-xl="4"
            data-columns-md="4"
            data-columns-sm="3"
            data-columns-xs="2"
            data-columns-ss="2"
            data-slider-anim-speed="400"
            data-slider-scroll="1"
            data-slider-dots="true"
            data-slider-arrows="true"
            data-slider-hover-pause="false"
            data-slider-auto="false"
            data-slider-speed="7000"
            data-slider-gutter="40"
            data-slider-loop="true"
            data-slider-next-label="Next"
            data-slider-slide-label="Posts"
            data-slider-prev-label="Previous"
          >
            <div className="splide__track">
              <ul className="splide__list kadence-posts-list grid-cols grid-sm-col-2 grid-lg-col-3">
                {posts.map((p, i) => (
                  <LoopEntry key={p.id} entry={p} index={i} variant="carousel" />
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
