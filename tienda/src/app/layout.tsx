import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3700").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "WCOAST · Boardshorts importados", template: "%s · WCOAST" },
  description: "Boardshorts importados desde Mendoza, Argentina. Envíos a todo el país. Pagá con Mercado Pago.",
  openGraph: { type: "website", locale: "es_AR", siteName: "WCOAST", title: "WCOAST · Made for the coast", description: "Boardshorts importados. Envíos a todo el país." },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#0b0b0a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={archivo.variable}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
