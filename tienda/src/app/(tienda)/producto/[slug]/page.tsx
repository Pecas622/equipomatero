import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/AddToCart";
import { Gallery } from "@/components/Gallery";
import { CardIcon, PenIcon, TruckIcon } from "@/components/icons";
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
  const description = p.description.slice(0, 155) || `${p.name} de Equipo Matero. Envíos a todo el país.`;
  return {
    title: p.name,
    description,
    alternates: { canonical: `/producto/${p.slug}` },
    openGraph: { title: `${p.name} · Equipo Matero`, description, images: img && !img.endsWith(".svg") ? [{ url: img }] : undefined },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const [p, s, all] = await Promise.all([getProduct(params.slug), getSettings(), getProducts()]);
  if (!p) notFound();

  const available = inStock(p);
  const cat = s.categories.find((c) => c.slug === p.category);
  // Relacionados: misma categoría primero; después lo que combina (un mate con bombillas y al revés).
  const related = all
    .filter((x) => x.id !== p.id && inStock(x))
    .sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price))
    .slice(0, 4);
  const pairs = p.category === "mates" ? "bombillas" : p.category === "bombillas" ? "mates" : null;
  const complements = pairs ? all.filter((x) => x.category === pairs && inStock(x)).slice(0, 4) : [];
  const wa = whatsappLink(s.whatsapp, `Hola Equipo Matero! Quiero consultar por ${p.name} (${siteUrl()}/producto/${p.slug})`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    brand: { "@type": "Brand", name: p.brand || "Equipo Matero" },
    material: p.material || undefined,
    category: cat?.name,
    image: p.product_images.map((i) => imageUrl(i.path)).filter(Boolean).map((u) => (u!.startsWith("/") ? `${siteUrl()}${u}` : u)),
    offers: { "@type": "Offer", priceCurrency: "ARS", price: p.price, availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${siteUrl()}/producto/${p.slug}` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-[1320px] pb-28 sm:px-8 md:pt-8 lg:px-12 lg:pb-20">
        <nav className="hidden pb-6 text-[13px] text-piedra-600 md:block" aria-label="Migas">
          <Link href="/" className="hover:text-cafe">Inicio</Link> / <Link href="/tienda" className="hover:text-cafe">Tienda</Link>
          {cat && <> / <Link href={`/tienda?categoria=${cat.slug}`} className="hover:text-cafe">{cat.name}</Link></>} / <span className="text-cafe">{p.name}</span>
        </nav>
        <div className="grid gap-8 md:grid-cols-[1.15fr_1fr] lg:gap-16">
          <Gallery images={p.product_images} name={p.name} />
          <div className="px-5 sm:px-0 md:sticky md:top-24 md:self-start">
            <p className="rotulo">{[cat?.name, p.material].filter(Boolean).join(" · ") || "Equipo Matero"}</p>
            <h1 className="titulo mt-2 text-[36px] sm:text-[48px]">{p.name}</h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <p className="text-[24px] font-semibold tabular-nums text-negro">{ars(p.price)}</p>
              {p.compare_at_price && p.compare_at_price > p.price && <p className="text-[17px] text-piedra-400 line-through">{ars(p.compare_at_price)}</p>}
              {p.is_new && <span className="rounded-full bg-crema px-2.5 py-1 text-[11px] font-semibold uppercase text-cafe">Nuevo</span>}
              {p.is_bestseller && <span className="rounded-full bg-crema px-2.5 py-1 text-[11px] font-semibold uppercase text-cafe">Más vendido</span>}
            </div>
            {s.transfer_enabled && s.transfer_discount_pct > 0 && (
              <p className="mt-1 text-[14px] text-cuero">{ars(Math.round(p.price * (1 - s.transfer_discount_pct / 100)))} pagando por transferencia</p>
            )}
            {p.description && <p className="mt-5 whitespace-pre-line text-[16px] leading-relaxed text-piedra-800">{p.description}</p>}

            <AddToCart product={p} />

            {wa && (
              <a href={wa} target="_blank" rel="noopener" className="mt-4 block text-center text-[14px] text-cafe underline underline-offset-4">
                ¿Dudas? Consultanos por WhatsApp
              </a>
            )}

            <div className="mt-8 space-y-5 border-t border-cafe/10 pt-6 text-[14px]">
              <Info icon={<TruckIcon className="h-6 w-6 shrink-0 text-cafe" />} title="Envíos a todo el país">
                {s.shipping_info || "Despachamos desde Mendoza. El costo se calcula con tu provincia y código postal en el checkout."}
                {s.free_shipping_over > 0 ? ` Gratis desde ${ars(s.free_shipping_over)}.` : ""}
                {s.pickup_enabled ? " También podés retirar en Mendoza." : ""}
              </Info>
              <Info icon={<CardIcon className="h-6 w-6 shrink-0 text-cafe" />} title="Medios de pago">
                {s.payment_info || `Mercado Pago: tarjetas de crédito y débito, y dinero en cuenta.${s.transfer_enabled ? " Transferencia bancaria." : ""}`}
              </Info>
              {p.engraving.enabled && (
                <Info icon={<PenIcon className="h-6 w-6 shrink-0 text-cafe" />} title="Grabado personalizado">
                  Lo que escribís queda guardado en tu pedido tal cual. {p.engraving.note}
                </Info>
              )}
            </div>
          </div>
        </div>

        {complements.length > 0 && (
          <section className="mt-20 px-5 sm:px-0">
            <h2 className="titulo text-[30px] sm:text-[40px]">{pairs === "bombillas" ? "Sumale una bombilla" : "Completá tu equipo"}</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
              {complements.map((r) => <ProductCard key={r.id} product={r} />)}
            </div>
          </section>
        )}
        {related.length > 0 && (
          <section className="mt-20 px-5 sm:px-0">
            <h2 className="titulo text-[30px] sm:text-[40px]">También te puede gustar</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
              {related.map((r) => <ProductCard key={r.id} product={r} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function Info({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      {icon}
      <div>
        <p className="font-semibold text-cafe">{title}</p>
        <p className="mt-0.5 text-piedra-600">{children}</p>
      </div>
    </div>
  );
}
