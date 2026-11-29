import type { NextConfig } from "next";

// Backend NestJS. O navegador só conversa com /api/*; o Next repassa ao backend,
// então o cookie de sessão fica no domínio do frontend.
const API_URL = process.env.API_URL ?? "http://localhost:3001";

const nextConfig: NextConfig = {
  /* config options here */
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
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
  async headers() {
    return [
      {
        // Evita reabrir /jogo pelo cache ou pelo botão Voltar depois do logout.
        source: "/jogo/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
