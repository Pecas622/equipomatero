import type { Metadata, Viewport } from "next";
import { Dancing_Script, Fraunces, Inter } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["SOFT", "WONK", "opsz"], variable: "--font-fraunces", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Solo para la vista previa del grabado (tipografía "Manuscrita").
const manuscrita = Dancing_Script({ subsets: ["latin"], variable: "--font-manuscrita", display: "swap" });

const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3700").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Equipo Matero · Mates premium, bombillas y accesorios", template: "%s · Equipo Matero" },
  description: "Mates premium, bombillas y accesorios desde Mendoza. Grabados personalizados y envíos a todo el país.",
  openGraph: {
    type: "website", locale: "es_AR", siteName: "Equipo Matero", title: "Equipo Matero · El mate es parte de nuestra identidad",
    description: "Mates premium, bombillas y accesorios. Grabados personalizados. Envíos a todo el país.", images: ["/marca/portada.jpg"],
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#FAF8F2", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${fraunces.variable} ${inter.variable} ${manuscrita.variable}`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
