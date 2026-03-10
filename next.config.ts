import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@myriaddreamin/typst-ts-node-compiler", "pdfjs-dist"],
};

export default nextConfig;
