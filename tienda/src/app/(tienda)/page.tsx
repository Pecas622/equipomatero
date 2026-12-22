import Image from "next/image";
import Link from "next/link";
import { ArrowIcon, CardIcon, InstagramIcon, ShieldIcon, TruckIcon, WhatsAppIcon } from "@/components/icons";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { inStock } from "@/lib/catalog";
import { getProducts, getSettings, instagramLink, siteUrl } from "@/lib/data";
import { imageUrl } from "@/lib/images";
import { ars } from "@/lib/money";

export default async function Home() {
  const [products, s] = await Promise.all([getProducts(), getSettings()]);
  const featured = products.filter((p) => p.is_featured).slice(0, 8);
  const showcase = featured.length ? featured : products.slice(0, 8);
  const heroProduct = showcase.find((p) => p.product_images.length && inStock(p)) ?? showcase[0];
  const hero = imageUrl(s.hero_image);
  const newest = products.filter((p) => p.is_new && inStock(p)).slice(0, 2);

  const jsonLd = { "@context": "https://schema.org", "@type": "ClothingStore", name: "WCOAST", url: siteUrl(), address: { "@type": "PostalAddress", addressRegion: "Mendoza", addressCountry: "AR" }, sameAs: [instagramLink(s.instagram)] };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      {hero ? (
        <section className="relative h-[calc(100svh-100px)] min-h-[520px] overflow-hidden bg-negro text-hueso">
          <Image src={hero} alt="WCOAST" fill priority sizes="100vw" className="object-cover opacity-90" unoptimized={hero.endsWith(".svg")} />
          <div className="absolute inset-0 bg-gradient-to-t from-negro/70 via-negro/10 to-transparent" />
          <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-end px-4 pb-12 sm:px-6 lg:px-10 lg:pb-16">
            <HeroText s={s} light />
          </div>
        </section>
      ) : (
        <section className="bg-verde text-hueso">
          <div className="mx-auto grid max-w-[1400px] items-end gap-8 px-4 pb-10 pt-10 sm:px-6 md:grid-cols-[1.15fr_1fr] md:pb-14 md:pt-16 lg:px-10">
            <div className="order-2 md:order-1">
              <HeroText s={s} light />
            </div>
            {heroProduct && (
              <Link href={`/producto/${heroProduct.slug}`} className="relative order-1 aspect-[5/4] w-full overflow-hidden bg-hueso/10 md:order-2 md:aspect-[4/5]">
                <ProductImage path={heroProduct.product_images[0]?.path} alt={heroProduct.name} sizes="(min-width:768px) 45vw, 100vw" priority />
                <span className="absolute bottom-3 left-3 bg-hueso px-3 py-1.5 text-[13px] font-medium text-negro">{heroProduct.name} · {ars(heroProduct.price)}</span>
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Destacados */}
      <section className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 md:py-24 lg:px-10">
        <div className="mb-8 flex items-end justify-between gap-4 md:mb-12">
          <h2 className="titulo text-[40px] sm:text-[56px] md:text-[72px]">Colección<br />destacada</h2>
          <Link href="/coleccion" className="hidden items-center gap-2 text-[15px] font-semibold sm:inline-flex">Ver todo <ArrowIcon /></Link>
        </div>
        {showcase.length ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
            {showcase.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 2} />)}
          </div>
        ) : (
          <EmptyCatalog instagram={s.instagram} />
        )}
        <Link href="/coleccion" className="btn-borde mt-10 w-full sm:hidden">Ver toda la colección</Link>
      </section>

      {/* Editorial */}
      {newest.length > 0 && (
        <section className="bg-negro text-hueso">
          <div className="mx-auto grid max-w-[1400px] gap-3 sm:grid-cols-2">
            {newest.map((p) => (
              <Link key={p.id} href={`/producto/${p.slug}`} className="group relative block aspect-[4/5] overflow-hidden sm:aspect-[4/5]">
                <ProductImage path={p.product_images[0]?.path} alt={p.name} sizes="(min-width:640px) 50vw, 100vw" className="transition-transform duration-700 group-hover:scale-[1.03]" />
                <div className="absolute inset-0 bg-gradient-to-t from-negro/70 to-transparent" />
                <div className="absolute bottom-0 left-0 p-6 md:p-10">
                  <p className="text-[13px] font-semibold uppercase text-arena">Nuevo ingreso</p>
                  <h3 className="titulo mt-2 text-[36px] md:text-[52px]">{p.name}</h3>
                  <span className="mt-4 inline-flex items-center gap-2 text-[15px] font-semibold">Ver producto <ArrowIcon /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Beneficios */}
      <section className="border-b border-negro/10">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-16 sm:grid-cols-2 sm:px-6 md:py-20 lg:grid-cols-4 lg:px-10">
          <Benefit icon={<TruckIcon className="h-7 w-7" />} title="Envíos a todo el país" text={s.free_shipping_over > 0 ? `Gratis en compras desde ${ars(s.free_shipping_over)}.` : "Despachamos desde Mendoza a cualquier provincia."} />
          <Benefit icon={<CardIcon className="h-7 w-7" />} title="Pagá como quieras" text={`Mercado Pago: tarjetas, débito y dinero en cuenta.${s.transfer_enabled ? ` Transferencia${s.transfer_discount_pct ? ` con ${s.transfer_discount_pct}% off` : ""}.` : ""}`} />
          <Benefit icon={<ShieldIcon className="h-7 w-7" />} title="Compra segura" text="El pago lo procesa Mercado Pago. Seguís tu pedido desde el link que te llega." />
          <Benefit icon={<WhatsAppIcon className="h-7 w-7" />} title="Te asesoramos" text="¿Dudas con el talle? Escribinos por WhatsApp o Instagram antes de comprar." />
        </div>
      </section>

      {/* Instagram */}
      <section className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 md:py-24 lg:px-10">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="flex items-center gap-2 text-[14px] font-semibold"><InstagramIcon /> @{s.instagram}</p>
            <h2 className="titulo mt-4 text-[40px] sm:text-[56px]">Los drops salen primero en Instagram</h2>
            <p className="mt-4 max-w-md text-[16px] text-piedra-600">Seguinos para enterarte antes que nadie de cada ingreso y quedarte con tu talle.</p>
            <a href={instagramLink(s.instagram)} target="_blank" rel="noopener" className="btn-negro mt-8">Seguir a WCOAST</a>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {products.filter((p) => p.product_images.length).slice(0, 6).map((p) => (
              <a key={p.id} href={instagramLink(s.instagram)} target="_blank" rel="noopener" className="relative aspect-square overflow-hidden bg-piedra-100" aria-label={`${p.name} en Instagram`}>
                <ProductImage path={p.product_images[0].path} alt="" sizes="(min-width:768px) 18vw, 33vw" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function HeroText({ s, light }: { s: { hero_title: string; hero_subtitle: string }; light?: boolean }) {
  return (
    <div>
      <p className={`text-[13px] font-semibold uppercase ${light ? "text-arena" : "text-verde"}`}>WCOAST · Mendoza</p>
      <h1 className="titulo mt-3 text-[52px] sm:text-[80px] lg:text-[112px]">{s.hero_title}</h1>
      <p className={`mt-4 max-w-md text-[17px] ${light ? "text-hueso/80" : "text-piedra-600"}`}>{s.hero_subtitle}</p>
      <Link href="/coleccion" className={`${light ? "btn-claro" : "btn-negro"} mt-7`}>Explorar colección <ArrowIcon /></Link>
    </div>
  );
}

function Benefit({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div>
      {icon}
      <h3 className="mt-4 text-[17px] font-semibold">{title}</h3>
      <p className="mt-1.5 text-[15px] text-piedra-600">{text}</p>
    </div>
  );
}

function EmptyCatalog({ instagram }: { instagram: string }) {
  return (
    <div className="border border-dashed border-negro/20 px-6 py-16 text-center">
      <p className="titulo text-[28px]">Estamos cargando el próximo drop</p>
      <p className="mt-2 text-piedra-600">Mientras tanto, mirá las novedades en Instagram.</p>
      <a href={instagramLink(instagram)} target="_blank" rel="noopener" className="btn-negro mt-6">@{instagram}</a>
    </div>
  );
}
