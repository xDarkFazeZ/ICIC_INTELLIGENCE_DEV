import type { Metadata } from "next";
import "@fontsource-variable/instrument-sans";
import "./globals.css";
import { InlineScript } from "@/components/inline-script";

export const metadata: Metadata = {
  title: {
    default: "ICIC Intelligence",
    template: "%s | ICIC Intelligence",
  },
  description:
    "Gestión e inteligencia de capacitación · ICIC–CMIC Aguascalientes",
  robots: { index: false, follow: false },
};

// Antes de pintar, para que el panel no destelle en blanco con el modo oscuro.
const themeScript = `try{if(/^\\/admin(\\/|$)/.test(location.pathname)&&localStorage.getItem("icic-tema")==="oscuro")document.documentElement.dataset.theme="dark"}catch{}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <InlineScript html={themeScript} />
        {children}
      </body>
    </html>
  );
}
