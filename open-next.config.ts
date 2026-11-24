import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";

// Cached WordPress responses (pages, posts, theme shell) are stored in R2 so
// they survive across Worker instances. See README "Caching".
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
});
