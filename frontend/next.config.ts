import type { NextConfig } from "next";

const apiProxyUrl = new URL(process.env.API_PROXY_ORIGIN ?? "http://localhost:8000");

if (apiProxyUrl.pathname !== "/" || apiProxyUrl.search || apiProxyUrl.hash) {
  throw new Error("API_PROXY_ORIGIN must be an origin without a path or query.");
}
if (process.env.NODE_ENV === "production" && apiProxyUrl.protocol !== "https:") {
  throw new Error("API_PROXY_ORIGIN must use HTTPS in production.");
}

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${apiProxyUrl.origin}/api/v1/:path*`,
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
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
