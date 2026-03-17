import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      canvas: "./src/lib/empty-module.ts",
      canvg: "./src/lib/empty-module.ts",
      html2canvas: "./src/lib/empty-module.ts",
      dompurify: "./src/lib/empty-module.ts",
    },
  },
};

export default nextConfig;
