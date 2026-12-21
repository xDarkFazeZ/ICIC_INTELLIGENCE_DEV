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
        ]
      : [],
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
