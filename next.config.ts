import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // WordPress URLs end with a slash (/sep-ira/). Keep them exactly the same.
  trailingSlash: true,
  // Images are served by WordPress (proxied under /wp-content/), not re-optimised here.
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings (R2 cache etc.) from wrangler.jsonc.
initOpenNextCloudflareForDev();
