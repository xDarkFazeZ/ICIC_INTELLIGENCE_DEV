import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@fontsource-variable/instrument-sans";
import "./globals.css";

// Solo la usa el portal público; el panel usa Instrument Sans desde npm.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ICIC Intelligence",
    template: "%s | ICIC Intelligence",
  },
  description:
    "Gestión e inteligencia de capacitación · ICIC–CMIC Aguascalientes",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
