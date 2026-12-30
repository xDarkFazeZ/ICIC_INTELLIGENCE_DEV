import type { NextConfig } from "next";

// Fail the hosted build before publishing a site with missing credentials.
if (process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "development") {
  const required = [
    "VERCEL_URL", "VERCEL_ENV", "ICIC_VERCEL_DEV", "ICIC_DATA_ENV",
    "ICIC_SUPABASE_DEV_PROJECT_REF", "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY",
  ];
  const missing = required.filter(name => !process.env[name]?.trim());
  if (missing.length) throw new Error("Faltan variables en Vercel: " + missing.join(", "));
  const ref = process.env.ICIC_SUPABASE_DEV_PROJECT_REF!;
  if (process.env.ICIC_DATA_ENV !== "development" ||
      process.env.ICIC_VERCEL_DEV !== "true" ||
      !["production", "preview"].includes(process.env.VERCEL_ENV!) ||
      !/^[a-z0-9]{20}$/.test(ref) ||
      process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") !== "https://" + ref + ".supabase.co" ||
      !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_") ||
      process.env.SUPABASE_SECRET_KEY === process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Revisa el entorno de Vercel y las claves del proyecto Supabase de desarrollo.");
  }
}

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL
      ? [
          {
            protocol: "https",
            hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,
            port: "",
            pathname: "/storage/v1/object/public/course-images/*/*.webp",
            search: "",
          },
          {
            protocol: "https",
            hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,
            port: "",
            pathname: "/storage/v1/object/public/calendarios/*/*.webp",
            search: "",
          },
        ]
      : [],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // exceljs trae módulos opcionales que no se usan y no se pueden empaquetar.
  serverExternalPackages: ["exceljs"],
  // La lista de asistencia lee el logotipo desde el servidor.
  outputFileTracingIncludes: { "/admin/ediciones/*/asistencia": ["./public/ICIC.png"] },
  // Comprobantes de hasta 4 MB; Vercel admite 4.5 MB por petición.
  experimental: { serverActions: { bodySizeLimit: "4.3mb" } },
  // El enlace de seguimiento es privado: no debe quedar en buscadores ni en otros sitios.
  headers: async () => [
    {
      source: "/mi-inscripcion/:token",
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "private, no-store" },
      ],
    },
  ],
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
