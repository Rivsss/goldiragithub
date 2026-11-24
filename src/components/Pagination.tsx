import { ARROW_LEFT, ARROW_RIGHT } from "./icons";

type Props = {
  current: number;
  total: number;
  /** URL for a page number, e.g. (n) => n === 1 ? "/blog/" : `/blog/page/${n}/`. */
  href: (n: number) => string;
  label?: string;
};

/**
 * Same output as WordPress paginate_links() with end_size=1, mid_size=2:
 * "1 2 3 … 19 Next".
 */
export default function Pagination({ current, total, href, label = "Page navigation" }: Props) {
  if (total <= 1) return null;
  const endSize = 1;
  const midSize = 2;
  const items: Array<number | "dots"> = [];
  let dots = false;
  for (let n = 1; n <= total; n++) {
    const show = n <= endSize || n > total - endSize || (n >= current - midSize && n <= current + midSize);
    if (show) {
      items.push(n);
      dots = true;
    } else if (dots) {
      items.push("dots");
      dots = false;
    }
  }

  return (
    <nav className="navigation pagination" aria-label={label}>
      <h2 className="screen-reader-text">{label}</h2>
      <div className="nav-links">
        {current > 1 && (
          <a className="prev page-numbers" href={href(current - 1)}>
            <span className="screen-reader-text">Previous Page</span>
            <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: ARROW_LEFT }} />
          </a>
        )}
        {items.map((item, i) =>
          item === "dots" ? (
            <span key={`d${i}`} className="page-numbers dots">
              …
            </span>
          ) : item === current ? (
            <span key={item} aria-current="page" className="page-numbers current">
              {item}
            </span>
          ) : (
            <a key={item} className="page-numbers" href={href(item)}>
              {item}
            </a>
          )
        )}
        {current < total && (
          <a className="next page-numbers" href={href(current + 1)}>
            <span className="screen-reader-text">Next Page</span>
            <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: ARROW_RIGHT }} />
          </a>
        )}
      </div>
    </nav>
  );
}
