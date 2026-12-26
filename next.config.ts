import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/backoffice/orcamentos/[id]/pdf": [
      "./public/brand/cp-peixoto-logo.png",
      "./public/brand/cp-peixoto-monogram-black.png",
    ],
  },
};

export default nextConfig;
