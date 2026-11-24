import { createElement } from "react";

/**
 * Renders trusted HTML from WordPress (post content, excerpts) inside an
 * element. Inline <script>s in server-rendered HTML run on page load.
 */
export default function Html({
  as = "div",
  html,
  className,
  ...rest
}: { as?: string; html: string; className?: string } & Record<string, unknown>) {
  return createElement(as, { ...rest, className, dangerouslySetInnerHTML: { __html: html } });
}
