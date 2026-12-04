import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfkit"],
  devIndicators: false,
  // The table insert PDF reads these by computed paths, which file tracing can't follow.
  outputFileTracingIncludes: {
    "/admin/table-inserts/pdf": ["./public/table-inserts/**", "./public/fonts/CormorantGaramond-*.ttf"],
  },
  async headers() {
    return [
      {
        source: "/optimized-photos/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
