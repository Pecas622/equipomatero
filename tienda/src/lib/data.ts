import { unstable_cache } from "next/cache";
import { cache } from "react";
import { demoProducts, demoSettings, isDemo } from "./demo";
import { listActiveProducts, readRates, readSettings } from "./tienda/db";
import { PROVINCES, type Product, type Settings } from "./types";

export const STORE_TAG = "tienda";

// Lo que ve cualquier visitante: se guarda en caché hasta 60 s o hasta que el panel o una venta la invalidan.
const cached = <T,>(key: string, fn: () => Promise<T>) => unstable_cache(fn, [key], { revalidate: 60, tags: [STORE_TAG] });
const activeProducts = cached("productos", listActiveProducts);
const settings = cached("ajustes", readSettings);
const rates = cached("tarifas", readRates);

export const getProducts = cache(async (): Promise<Product[]> => (isDemo() ? demoProducts : activeProducts()));

export const getProduct = cache(async (slug: string): Promise<Product | null> => {
  const list = await getProducts();
  return list.find((p) => p.slug === slug) ?? null;
});

export const getSettings = cache(async (): Promise<Settings> => (isDemo() ? demoSettings : settings()));

export const getShippingRates = cache(async () => {
  if (isDemo()) return PROVINCES.map((province) => ({ province, price: 0, eta: "", enabled: true }));
  return rates();
});

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3700").replace(/\/$/, "");
export const whatsappLink = (number: string, text: string) => (number ? `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}` : "");
export const instagramLink = (user: string) => `https://www.instagram.com/${user.replace(/^@/, "")}/`;
