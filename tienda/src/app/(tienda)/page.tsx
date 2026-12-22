import Image from "next/image";
import Link from "next/link";
import { ArrowIcon, CardIcon, GiftIcon, InstagramIcon, PenIcon, TruckIcon, WhatsAppIcon } from "@/components/icons";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { inStock } from "@/lib/catalog";
import { getProducts, getSettings, instagramLink, siteUrl, whatsappLink } from "@/lib/data";
import { imageUrl } from "@/lib/images";
import { ars } from "@/lib/money";
import { SEASONS, type Product } from "@/lib/types";

export default async function Home() {
  const [products, s] = await Promise.all([getProducts(), getSettings()]);
  const hero = imageUrl(s.hero_image) ?? "/marca/portada.jpg";
  const available = products.filter(inStock);
  const pick = (f: (p: Product) => boolean, n = 4) => available.filter(f).slice(0, n);
  const bestsellers = pick((p) => p.is_bestseller);
  const newest = pick((p) => p.is_new);
  const featured = pick((p) => p.is_featured);
  const gifts = pick((p) => p.is_gift);
  const engravable = pick((p) => p.engraving.enabled, 3);
  const seasons = SEASONS.map((x) => ({ ...x, items: pick((p) => p.seasons.includes(x.slug)) })).filter((x) => x.items.length);
  const rows = [
    { title: "Más vendidos", href: "/tienda?etiqueta=mas-vendido", items: bestsellers },
    { title: "Nuevos ingresos", href: "/tienda?etiqueta=nuevo", items: newest },
    { title: "Destacados", href: "/tienda", items: featured },
    { title: "Para regalar", href: "/tienda?etiqueta=regalo", items: gifts },
  ].filter((r) => r.items.length);
  // Si todavía no se marcó nada desde el panel, se muestran los productos con stock.
  if (!rows.length && available.length) rows.push({ title: "Nuestros productos", href: "/tienda", items: available.slice(0, 8) });

  // Foto de cada categoría: la que se cargó en el panel; si no, la del primer producto de esa categoría.
  const catImage = (slug: string, img: string) =>
    imageUrl(img) ?? (slug === "bombillas" ? "/marca/bombillas.jpg" : null) ?? imageUrl(products.find((p) => p.category === slug && p.product_images.length)?.product_images[0].path);
  const tiles = [
    ...s.categories.map((c) => ({ href: `/tienda?categoria=${c.slug}`, name: c.name, text: c.description, image: catImage(c.slug, c.image) })),
    { href: "/personalizados", name: "Personalizados", text: "Grabá un nombre, iniciales o una frase.", image: imageUrl(engravable[0]?.product_images[0]?.path) },
  ];

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Store", name: "Equipo Matero", url: siteUrl(), image: `${siteUrl()}/marca/logo.png`,
    address: { "@type": "PostalAddress", addressRegion: "Mendoza", addressCountry: "AR" }, sameAs: [instagramLink(s.instagram)],
  };
  const wa = whatsappLink(s.whatsapp, "Hola Equipo Matero! Quiero hacer una consulta");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Portada */}
      <section className="bg-crema">
        <div className="contenedor grid items-center gap-8 py-8 md:grid-cols-[1fr_1.05fr] md:gap-14 md:py-14 lg:py-20">
          <div className="order-2 md:order-1">
            <p className="rotulo">Equipo Matero · Mendoza</p>
            <h1 className="titulo mt-4 text-[44px] sm:text-[60px] lg:text-[76px]">{s.hero_title}</h1>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-piedra-800">{s.hero_subtitle}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/tienda" className="btn-negro">Explorar colección <ArrowIcon /></Link>
              <Link href="/personalizados" className="btn-borde">Personalizá tu mate</Link>
            </div>
          </div>
          <div className="relative order-1 aspect-[4/5] overflow-hidden rounded-md md:order-2 md:aspect-[5/6]">
            <Image src={hero} alt="Mate de Equipo Matero" fill priority sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      {/* Franja de confianza */}
      <section className="bg-negro text-hueso">
        <ul className="contenedor grid gap-4 py-5 text-[14px] sm:grid-cols-3">
          <li className="flex items-center gap-3"><TruckIcon className="h-5 w-5 text-crema" /> Envíos a todo el país{s.free_shipping_over > 0 ? `, gratis desde ${ars(s.free_shipping_over)}` : ""}</li>
          <li className="flex items-center gap-3"><PenIcon className="h-5 w-5 text-crema" /> Grabados personalizados</li>
          <li className="flex items-center gap-3"><WhatsAppIcon className="h-5 w-5 text-crema" /> Te asesoramos por WhatsApp</li>
        </ul>
      </section>

      {/* Categorías */}
      <section className="contenedor py-14 md:py-20">
        <p className="rotulo">Categorías</p>
        <h2 className="titulo mt-3 text-[34px] sm:text-[44px]">Todo para tu equipo matero</h2>
        <div className="-mx-5 mt-8 flex snap-x gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
          {tiles.map((t) => (
            <Link key={t.href} href={t.href} className="group w-[62%] shrink-0 snap-start sm:w-auto">
              <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-crema/60">
                <ProductImage path={t.image} alt={t.name} sizes="(min-width:1024px) 20vw, (min-width:640px) 33vw, 62vw" className="transition duration-500 group-hover:scale-[1.03]" />
              </div>
              <h3 className="mt-3 flex items-center justify-between font-serif text-[20px] text-cafe">{t.name} <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" /></h3>
              {t.text && <p className="mt-1 text-[14px] text-piedra-600">{t.text}</p>}
            </Link>
          ))}
        </div>
      </section>

      {/* Productos */}
      {rows.length ? (
        rows.map((r, i) => (
          <section key={r.title} className={i % 2 ? "bg-crema/40" : ""}>
            <div className="contenedor py-12 md:py-16">
              <div className="mb-7 flex items-end justify-between gap-4">
                <h2 className="titulo text-[30px] sm:text-[40px]">{r.title}</h2>
                <Link href={r.href} className="inline-flex shrink-0 items-center gap-2 text-[14px] font-semibold text-cafe">Ver todos <ArrowIcon /></Link>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-4">
                {r.items.map((p, k) => <ProductCard key={p.id} product={p} priority={i === 0 && k < 2} />)}
              </div>
            </div>
          </section>
        ))
      ) : (
        <section className="contenedor py-12">
          <div className="rounded-md border border-dashed border-cafe/25 px-6 py-14 text-center">
            <p className="titulo text-[26px]">Estamos cargando el catálogo</p>
            <p className="mt-2 text-piedra-600">Mientras tanto, mirá los productos en Instagram o escribinos.</p>
            <a href={instagramLink(s.instagram)} target="_blank" rel="noopener" className="btn-negro mt-6">@{s.instagram}</a>
          </div>
        </section>
      )}

      {/* Personalizados y proceso de grabado */}
      <section id="grabados" className="bg-cafe text-hueso">
        <div className="contenedor grid gap-10 py-16 md:grid-cols-2 md:py-24">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-crema/80">Personalizados</p>
            <h2 className="mt-3 font-serif text-[36px] font-medium leading-tight sm:text-[48px]">Un mate con tu nombre, tus iniciales o una frase.</h2>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-hueso/80">
              {s.engraving_process || "Elegí un producto que se pueda grabar, escribí qué querés y mirá cómo queda antes de comprar. Cada grabado queda anotado en tu pedido."}
            </p>
            <Link href="/personalizados" className="btn-claro mt-8">Personalizá tu mate <ArrowIcon /></Link>
          </div>
          <ol className="grid gap-px self-center overflow-hidden rounded-md bg-hueso/15 sm:grid-cols-2">
            {[
              ["Elegí", "Un mate, una bombilla o un accesorio que diga «Se puede grabar»."],
              ["Escribí", "Nombre, iniciales o tu frase, con la tipografía y el lugar que prefieras."],
              ["Revisá", "Mirá la vista previa y confirmá. Lo que escribís es lo que se graba."],
              ["Recibí", "Lo preparamos en Mendoza y lo enviamos a todo el país."],
            ].map(([t, d], i) => (
              <li key={t} className="bg-cafe p-6">
                <span className="font-serif text-[15px] text-crema/70">0{i + 1}</span>
                <h3 className="mt-2 font-serif text-[22px]">{t}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-hueso/75">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Fechas especiales: solo las que tienen productos asignados desde el panel */}
      {seasons.map((x) => (
        <section key={x.slug} className="contenedor py-12 md:py-16">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="rotulo flex items-center gap-2"><GiftIcon className="h-4 w-4" /> Regalos</p>
              <h2 className="titulo mt-2 text-[30px] sm:text-[40px]">{x.name}</h2>
            </div>
            <Link href={`/tienda?temporada=${x.slug}`} className="inline-flex shrink-0 items-center gap-2 text-[14px] font-semibold text-cafe">Ver todos <ArrowIcon /></Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-4">
            {x.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      ))}

      {/* Beneficios y envíos */}
      <section className="border-y border-cafe/10 bg-hueso">
        <div className="contenedor grid gap-10 py-14 sm:grid-cols-2 md:py-20 lg:grid-cols-4">
          <Benefit icon={<TruckIcon className="h-7 w-7" />} title="Envíos a todo el país"
            text={s.shipping_info || "Despachamos desde Mendoza. El costo se calcula en el checkout según tu provincia."} />
          <Benefit icon={<CardIcon className="h-7 w-7" />} title="Pagá como quieras"
            text={s.payment_info || `Mercado Pago: tarjetas, débito y dinero en cuenta.${s.transfer_enabled ? ` Transferencia${s.transfer_discount_pct ? ` con ${s.transfer_discount_pct}% off` : ""}.` : ""}`} />
          <Benefit icon={<PenIcon className="h-7 w-7" />} title="Grabados a tu gusto" text="Nombre, iniciales o frase, con vista previa antes de comprar." />
          <Benefit icon={<WhatsAppIcon className="h-7 w-7" />} title="Te asesoramos" text="¿No sabés cuál elegir o cómo curarlo? Escribinos antes de comprar." />
        </div>
      </section>

      {/* Instagram */}
      <section className="contenedor py-14 md:py-20">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="rotulo flex items-center gap-2"><InstagramIcon className="h-4 w-4" /> @{s.instagram}</p>
            <h2 className="titulo mt-3 text-[34px] sm:text-[44px]">Sumate al equipo</h2>
            <p className="mt-4 max-w-md text-[16px] text-piedra-600">Ingresos, grabados y el día a día de Equipo Matero, primero en Instagram.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a href={instagramLink(s.instagram)} target="_blank" rel="noopener" className="btn-negro">Seguir en Instagram</a>
              {wa && <a href={wa} target="_blank" rel="noopener" className="btn-borde">Escribinos</a>}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {products.filter((p) => p.product_images.length).slice(0, 6).map((p) => (
              <Link key={p.id} href={`/producto/${p.slug}`} className="relative aspect-square overflow-hidden rounded-sm bg-crema/60" aria-label={p.name}>
                <ProductImage path={p.product_images[0].path} alt="" sizes="(min-width:768px) 18vw, 33vw" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function Benefit({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="text-cafe">
      {icon}
      <h3 className="mt-4 font-serif text-[20px]">{title}</h3>
      <p className="mt-1.5 text-[15px] leading-relaxed text-piedra-600">{text}</p>
    </div>
  );
}
