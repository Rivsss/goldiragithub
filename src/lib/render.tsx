import { renderToReadableStream } from "react-dom/server.edge";
import type { ReactElement } from "react";
import type { WpDocument } from "./document";

type OkDocument = Extract<WpDocument, { kind: "ok" }>;

async function toHtml(element: ReactElement): Promise<string> {
  const stream = await renderToReadableStream(element);
  await stream.allReady;
  return new Response(stream).text();
}

/**
 * Builds the final HTML page: WordPress's shell (head, header, footer,
 * scripts) around the <main> area. `main` is either a React template or, for
 * pages without a template, WordPress's own <main> markup.
 *
 * The page is plain server-rendered HTML with no React runtime in the browser,
 * exactly like the WordPress site: theme and plugin scripts (menus, sliders,
 * tabs, analytics, Ad Inserter) work on it untouched.
 */
export async function renderPage(doc: OkDocument, main: ReactElement | string): Promise<string> {
  const mainHtml = typeof main === "string" ? main : await toHtml(main);
  return doc.before + mainHtml + doc.after;
}
