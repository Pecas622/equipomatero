import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/AddToCart";
import { Gallery } from "@/components/Gallery";
import { CardIcon, TruckIcon } from "@/components/icons";
import { ProductCard } from "@/components/ProductCard";
import { inStock } from "@/lib/catalog";
import { getProduct, getProducts, getSettings, siteUrl, whatsappLink } from "@/lib/data";
import { imageUrl } from "@/lib/images";
import { ars } from "@/lib/money";

export const revalidate = 60;

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProduct(params.slug);
  if (!p) return { title: "Producto no encontrado" };
  const img = imageUrl(p.product_images[0]?.path);
  const description = p.description.slice(0, 155) || `${p.name}. Boardshort importado. Envíos a todo el país.`;
  return {
    title: p.name,
    description,
    alternates: { canonical: `/producto/${p.slug}` },
    openGraph: { title: `${p.name} · WCOAST`, description, images: img && !img.endsWith(".svg") ? [{ url: img }] : undefined },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const [p, s, all] = await Promise.all([getProduct(params.slug), getSettings(), getProducts()]);
  if (!p) notFound();

  const available = inStock(p);
  const related = all.filter((x) => x.id !== p.id && inStock(x)).sort((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price)).slice(0, 4);
  const wa = whatsappLink(s.whatsapp, `Hola WCOAST, quiero consultar por ${p.name} (${siteUrl()}/producto/${p.slug})`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    image: p.product_images.map((i) => imageUrl(i.path)),
    offers: { "@type": "Offer", priceCurrency: "ARS", price: p.price, availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${siteUrl()}/producto/${p.slug}` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-[1400px] px-0 pb-20 sm:px-6 md:pt-8 lg:px-10">
        <nav className="hidden pb-6 text-[13px] text-piedra-600 md:block" aria-label="Migas">
          <Link href="/" className="hover:text-negro">Inicio</Link> / <Link href="/coleccion" className="hover:text-negro">Colección</Link> / <span className="text-negro">{p.name}</span>
        </nav>
        <div className="grid gap-8 md:grid-cols-[1.25fr_1fr] lg:gap-16">
          <Gallery images={p.product_images} name={p.name} />
          <div className="px-4 sm:px-0 md:sticky md:top-24 md:self-start">
            {p.brand && <p className="text-[13px] font-semibold uppercase text-piedra-600">{p.brand}</p>}
            <h1 className="titulo mt-1 text-[40px] sm:text-[52px]">{p.name}</h1>
            <div className="mt-3 flex items-baseline gap-3">
              <p className="text-[24px] font-semibold tabular-nums">{ars(p.price)}</p>
              {p.compare_at_price && p.compare_at_price > p.price && <p className="text-[17px] text-piedra-400 line-through">{ars(p.compare_at_price)}</p>}
              {p.is_new && <span className="bg-negro px-2 py-1 text-[11px] font-semibold uppercase text-hueso">Nuevo</span>}
            </div>
            {s.transfer_enabled && s.transfer_discount_pct > 0 && (
              <p className="mt-1 text-[14px] text-verde">{ars(Math.round(p.price * (1 - s.transfer_discount_pct / 100)))} pagando por transferencia</p>
            )}

            <AddToCart product={p} />

            {wa && (
              <a href={wa} target="_blank" rel="noopener" className="mt-3 block text-center text-[14px] underline underline-offset-4">
                ¿Dudas con el talle? Consultanos por WhatsApp
              </a>
            )}

            {p.description && (
              <div className="mt-8 border-t border-negro/10 pt-6">
                <h2 className="text-[15px] font-semibold">Descripción</h2>
                <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-piedra-800">{p.description}</p>
              </div>
            )}
            <div className="mt-6 space-y-4 border-t border-negro/10 pt-6 text-[14px]">
              <div className="flex gap-3">
                <TruckIcon className="h-6 w-6 shrink-0" />
                <div>
                  <p className="font-semibold">Envíos a todo el país</p>
                  <p className="text-piedra-600">
                    Calculás el costo con tu código postal en el checkout.{s.free_shipping_over > 0 ? ` Gratis desde ${ars(s.free_shipping_over)}.` : ""}
                    {s.pickup_enabled ? " También podés retirar en Mendoza." : ""}
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <CardIcon className="h-6 w-6 shrink-0" />
                <div>
                  <p className="font-semibold">Medios de pago</p>
                  <p className="text-piedra-600">Mercado Pago: tarjetas de crédito y débito, y dinero en cuenta.{s.transfer_enabled ? " Transferencia bancaria." : ""}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-20 px-4 sm:px-0">
            <h2 className="titulo text-[32px] sm:text-[44px]">También te puede gustar</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
              {related.map((r) => <ProductCard key={r.id} product={r} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
