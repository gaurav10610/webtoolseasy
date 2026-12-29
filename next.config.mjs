/** @type {import('next').NextConfig} */
const nextConfig = {
  compress: true,
  poweredByHeader: false,
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 2678400,
  },
  serverExternalPackages: [
    "@huggingface/transformers",
    "sharp",
    "onnxruntime-node",
    "pg",
  ],
  async headers() {
    return [
      {
        source:
          "/:file(favicon.ico|favicon.svg|favicon.png|favicon_48.png|favicon_512.png|llms.txt|robots.txt|sitemap.xml|manifest.webmanifest|sw.js)",
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
          {
            key: "Cloudflare-CDN-Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
        ],
      },
      {
        // Strict security headers for zero-knowledge #k= decryption landing page
        source: "/s",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "no-referrer",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        // Scoped Cross-Origin Isolation for multi-threaded DuckDB-WASM
        // using credentialless so third-party analytics scripts keep working
        source: "/tools/sql-practice-editor",
        headers: [
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "Cross-Origin-Embedder-Policy",
            value: "credentialless",
          },
        ],
      },
      {
        source: "/((?!api/|_next/|s$).*)",
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
          {
            key: "Cloudflare-CDN-Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
          {
            key: "Vary",
            value:
              "RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Url, Accept-Encoding",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(self), geolocation=()",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/:path*.(svg|png|jpg|jpeg|webp|ico|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Block Pyodide/internal asset requests from being treated as tool routes.
      {
        source: "/tools/:path((?:.*\\.js|.*\\.mjs|stackframe.*|pyodide.*))",
        destination: "/404",
        permanent: false,
      },
      // Consolidate fragmented UUID/GUID tools to Universal UUID Suite
      {
        source: "/tools/uuid-v1-generator",
        destination: "/tools/uuid-v4-generator",
        permanent: true,
      },
      {
        source: "/tools/uuid-v3-generator",
        destination: "/tools/uuid-v4-generator",
        permanent: true,
      },
      {
        source: "/tools/uuid-v5-generator",
        destination: "/tools/uuid-v4-generator",
        permanent: true,
      },
      {
        source: "/tools/uuid-v7-generator",
        destination: "/tools/uuid-v4-generator",
        permanent: true,
      },
      {
        source: "/tools/guid-generator",
        destination: "/tools/uuid-v4-generator",
        permanent: true,
      },
      {
        source: "/tools/ulid-generator",
        destination: "/tools/uuid-v4-generator",
        permanent: true,
      },
      // Consolidate Base64 Decode to Universal Base64 Studio
      {
        source: "/tools/base64-decode",
        destination: "/tools/base64-encode",
        permanent: true,
      },
      // Prune thin, non-indexed calculators
      {
        source: "/tools/tip-calculator",
        destination: "/tools/category/calculators",
        permanent: true,
      },
      {
        source: "/tools/fraction-calculator",
        destination: "/tools/category/calculators",
        permanent: true,
      },
      {
        source: "/tools/bmi-calculator",
        destination: "/tools/category/calculators",
        permanent: true,
      },
      {
        source: "/tools/calorie-calculator",
        destination: "/tools/category/calculators",
        permanent: true,
      },
      // Consolidate text-compare to Diff Checker
      {
        source: "/tools/text-compare",
        destination: "/tools/diff-checker",
        permanent: true,
      },
      // Consolidate html-to-markdown to Markdown to HTML Studio
      {
        source: "/tools/html-to-markdown",
        destination: "/tools/markdown-to-html-converter",
        permanent: true,
      },
      // Consolidate mortgage-calculator to Loan EMI Studio
      {
        source: "/tools/mortgage-calculator",
        destination: "/tools/loan-emi-calculator",
        permanent: true,
      },
      // Note: /tools/text-editor is intentionally restored (page-1 Bing earner)
    ];
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });

    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      sharp$: false,
      "onnxruntime-node$": false,
    };

    return config;
  },
  turbopack: {
    rules: {
      "*.svg": {
        loaders: ["@svgr/webpack"],
        as: "*.js",
      },
    },
  },
  experimental: {
    optimizePackageImports: [
      "lodash-es",
      "@mui/material",
      "@mui/icons-material",
      "fast-xml-parser",
      "qrcode",
      "uuid",
      "react-markdown",
      "remark-gfm",
    ],
  },
};

export default nextConfig;
