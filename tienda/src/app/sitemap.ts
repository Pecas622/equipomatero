import type { MetadataRoute } from "next";
import { getProducts, siteUrl } from "@/lib/data";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await getProducts().catch(() => []);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/coleccion`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/nosotros`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/contacto`, changeFrequency: "monthly", priority: 0.4 },
    ...products.map((p) => ({ url: `${base}/producto/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
