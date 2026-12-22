import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/data";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/checkout", "/carrito", "/pedido"] }], sitemap: `${siteUrl()}/sitemap.xml` };
}
