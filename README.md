# goldirablueprint.com on Next.js

A Next.js version of **goldirablueprint.com**, built to run on **Cloudflare Workers**.
WordPress stays the CMS (headless): the team keeps writing and editing in
wp-admin, and this app serves the public site.

The goal of this version is a 1:1 conversion: same design, same URLs, same SEO
tags, same scripts. Nothing on the site was redesigned.

## How it works

For each request the app loads the page WordPress renders at the same URL
(cached for `REVALIDATE_SECONDS`) and builds the response from it:

| Part of the page | Source |
| --- | --- |
| `<head>`: Rank Math title, meta, canonical, schema, styles, analytics | WordPress page, reused as-is |
| Header, menus, footer, mobile drawer, site scripts, Ad Inserter code | WordPress page, reused as-is |
| Homepage, posts, pages | Next.js templates (`src/components/templates.tsx`) with data from the WordPress REST API |
| Blog index `/blog/`, `/blog/page/N/` | Next.js template + REST API (36 posts per page, same pagination) |
| Search, author pages, legal pages, anything else | WordPress's own content area |
| Redirects and status codes | Same as WordPress (category pages and unknown URLs 301 to `/`) |
| Media, theme/plugin assets, sitemaps, robots.txt, feeds, REST API, admin-ajax | Proxied from WordPress (`src/app/api/wp-proxy`) |

Pages are plain server-rendered HTML with no React runtime in the browser, the
same as the WordPress site, so theme and plugin scripts (menu, sliders, tabs,
analytics, ads) work unchanged. Links that point at the WordPress address are
rewritten to `SITE_URL`.

Anything edited in WordPress (posts, menus, customizer, Ad Inserter, Rank Math)
appears on the Next.js site after the cache period.

### Files

```
src/
  middleware.ts                 sends WordPress-owned paths to the proxy
  app/[[...slug]]/route.tsx     every page: picks the template, builds the HTML
  app/api/wp-proxy/...          streams media, sitemaps, feeds, REST, ajax
  components/templates.tsx      single post/page and blog index templates
  components/LoopEntry.tsx      post card (blog grid, Similar Posts)
  components/Pagination.tsx     page numbers
  components/PostExtras.tsx     previous/next links, Similar Posts carousel
  lib/document.ts               loads and splits the WordPress page
  lib/wp.ts                     REST API queries
  lib/urls.ts                   origin -> site URL rewriting
  lib/config.ts                 settings from environment variables
```

## Settings

| Variable | Default | Meaning |
| --- | --- | --- |
| `SITE_URL` | `https://goldirablueprint.com` | Public address of this site |
| `WP_ORIGIN` | same as `SITE_URL` | Where WordPress answers |
| `REVALIDATE_SECONDS` | `300` | How long a page is cached before it is refreshed from WordPress |
| `WP_HOME_PAGE_ID` | `1329` | WordPress page used as the homepage |
| `WP_POSTS_PER_PAGE` | `36` | Posts per blog page |

They are set in `wrangler.jsonc` (`vars`) for Cloudflare, and in `.env.local`
(see `.env.example`) for local development.

## Run locally

Node 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000

# Same runtime as production (Cloudflare workerd):
cp .dev.vars.example .dev.vars
npm run preview        # http://localhost:8787
```

## Deploy to Cloudflare Workers

```bash
npx wrangler login
npx wrangler r2 bucket create goldirablueprint-next-cache   # page/data cache
npm run deploy
```

This deploys a Worker called `goldirablueprint-next` on a `workers.dev`
address. It can be checked there before the domain is switched.

## Moving the domain to the Worker

While WordPress still answers at goldirablueprint.com, `WP_ORIGIN` and
`SITE_URL` are the same and the Worker can be tested on its `workers.dev`
address (set `SITE_URL` to that address for testing).

To switch:

1. Give WordPress its own address, for example `cms.goldirablueprint.com`
   (DNS record to the current server). WordPress's Site URL can stay as it is:
   links are rewritten either way.
2. Block search engines on that address, for example with a Cloudflare rule
   that adds `X-Robots-Tag: noindex` for `cms.goldirablueprint.com`.
3. In `wrangler.jsonc` set `WP_ORIGIN` to `https://cms.goldirablueprint.com` and
   `SITE_URL` to `https://goldirablueprint.com`, then `npm run deploy`.
4. Add a Worker route or custom domain `goldirablueprint.com/*` for the Worker
   (Workers & Pages > goldirablueprint-next > Settings > Domains & Routes).
5. Check the homepage, a post, `/blog/`, search, `/sitemap_index.xml` and
   `/robots.txt`.

wp-admin and wp-login stay on the WordPress address.

## Notes

- The domain is on Cloudflare, so Cloudflare features in the WordPress HTML
  (email protection, `/cdn-cgi/` scripts, Cloudflare Fonts) keep working once
  the Worker serves goldirablueprint.com. On localhost the `/cdn-cgi/` requests
  fail, which is expected.
- WP Rocket still runs on WordPress. The app fetches pages with
  `?nowprocket=1`, so it gets full CSS and normal script loading.
- Similar Posts are picked by WordPress (random), the same as the live site.
- Recommended later: turn on "Headless CMS Support" in Rank Math so SEO tags can
  also be read through the API.
- Changes in WordPress show after `REVALIDATE_SECONDS`. A purge on publish
  (webhook to `revalidateTag("wp")`) can be added later if needed.
