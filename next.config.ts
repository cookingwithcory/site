import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // why: search used to live on the homepage. Old links and bookmarks keep working; the query string carries over.
  async redirects() {
    return [
      { source: "/", has: [{ type: "query", key: "q" }], destination: "/search", permanent: true },
      { source: "/", has: [{ type: "query", key: "tag" }], destination: "/search", permanent: true },
      // why: a bare /search has nothing to show.
      {
        source: "/search",
        missing: [{ type: "query", key: "q" }, { type: "query", key: "tag" }],
        destination: "/",
        permanent: false,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
