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

  // Portada: el producto de la foto principal y dos destacados al costado.
  const heroMain = products.find((p) => p.product_images[0]?.path === s.hero_image) ?? featured[0];
  const heroSide = available.filter((p) => p.is_featured && p.id !== heroMain?.id && p.product_images.length).slice(0, 2);
  const heroSlides = [heroMain, ...available.filter((p) => p.is_featured && p.id !== heroMain?.id)]
    .filter((p): p is Product => Boolean(p?.product_images.length)).slice(0, 6);
  const mates = available.filter((p) => p.category === "mates").length;
  const bombillas = available.filter((p) => p.category === "bombillas").length;
  const heroStats: [string, string][] = mates >= 6 ? [[String(mates), "modelos de mate"], [String(bombillas), "bombillas y bombillones"], ["Todo el país", "envíos desde Mendoza"]] : [];

  // Formas de mate: se arman solas con los nombres del catálogo.
  const shapes = [["Imperial", "Imperiales"], ["Torpedo", "Torpedos"], ["Camionero", "Camioneros"], ["Ranchero", "Rancheros"], ["Galleta", "Galletas"]]
    .map(([name, plural]) => ({ name, plural, items: available.filter((p) => p.category === "mates" && p.name.toLowerCase().includes(name.toLowerCase())) }))
    .filter((x) => x.items.length)
    .map((x) => ({ name: x.name, plural: x.plural, count: x.items.length, from: Math.min(...x.items.map((p) => p.price)), image: x.items[0].product_images[0]?.path }));

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Store", name: "Equipo Matero", url: siteUrl(), image: `${siteUrl()}/marca/logo.png`,
    address: { "@type": "PostalAddress", addressRegion: "Mendoza", addressCountry: "AR" }, sameAs: [instagramLink(s.instagram)],
  };
  const wa = whatsappLink(s.whatsapp, "Hola Equipo Matero! Quiero hacer una consulta");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Portada en celular: texto corto, fotos para deslizar y botones a mano */}
      <section className="bg-estudio md:hidden">
        <div className="px-5 pb-6 pt-7">
          <p className="rotulo text-cuero">Mates premium · Mendoza</p>
          <h1 className="titulo mt-3 text-[40px] leading-[1.02]">{s.hero_title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-piedra-800">{s.hero_subtitle}</p>
        </div>
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {heroSlides.map((p, i) => (
            <Link key={p.id} href={`/producto/${p.slug}`} className="relative aspect-[3/4] w-[74%] shrink-0 snap-center overflow-hidden rounded-md">
              <ProductImage path={p.product_images[0].path} alt={p.name} sizes="74vw" priority={i < 2} />
              <HeroTag p={p} />
            </Link>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5 px-5 pb-8 pt-5">
          <Link href="/tienda" className="btn-negro !px-3 text-[14px]">Explorar colección</Link>
          <Link href="/personalizados" className="btn-borde !px-3 text-[14px]">Personalizá tu mate</Link>
        </div>
      </section>

      {/* Portada en compu */}
      <section className="relative hidden overflow-hidden bg-estudio md:block">
        <div className="contenedor grid items-center gap-10 pb-12 pt-8 md:grid-cols-[1fr_1.1fr] md:gap-12 md:py-16 lg:py-20">
          <div className="relative z-10 order-2 md:order-1">
            <p className="rotulo text-cuero">Mates premium · Mendoza</p>
            <h1 className="titulo mt-4 text-[64px] leading-[0.98] lg:text-[84px]">{s.hero_title}</h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-piedra-800">{s.hero_subtitle}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/tienda" className="btn-negro">Explorar colección <ArrowIcon /></Link>
              <Link href="/personalizados" className="btn-borde">Personalizá tu mate</Link>
            </div>
            {heroStats.length > 0 && (
              <dl className="mt-10 flex gap-8 border-t border-cafe/15 pt-6 text-cafe">
                {heroStats.map(([n, l]) => (
                  <div key={l}><dt className="font-serif text-[30px] leading-none">{n}</dt><dd className="mt-1.5 text-[13px] text-piedra-600">{l}</dd></div>
                ))}
              </dl>
            )}
          </div>
          <div className="relative order-1 md:order-2">
            <div className="grid grid-cols-[1.35fr_1fr] gap-3 sm:gap-4">
              <Link href={heroMain ? `/producto/${heroMain.slug}` : "/tienda"} className="group relative row-span-2 min-h-[320px] overflow-hidden rounded-md">
                <Image src={hero} alt={heroMain?.name ?? "Mate de Equipo Matero"} fill priority sizes="(min-width:768px) 32vw, 58vw" className="object-cover transition duration-700 group-hover:scale-[1.03]" />
                {heroMain && <HeroTag p={heroMain} />}
              </Link>
              {heroSide.map((p) => (
                <Link key={p.id} href={`/producto/${p.slug}`} className="group relative aspect-[3/4] overflow-hidden rounded-md">
                  <ProductImage path={p.product_images[0].path} alt={p.name} sizes="(min-width:768px) 22vw, 40vw" priority className="transition duration-700 group-hover:scale-[1.04]" />
                  <HeroTag p={p} small />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Franja de confianza */}
      <section className="bg-negro text-hueso">
        <ul className="contenedor grid grid-cols-3 gap-2 py-4 text-center text-[12px] leading-snug sm:gap-4 sm:py-5 sm:text-left sm:text-[14px]">
          <li className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-3"><TruckIcon className="h-5 w-5 text-crema" /> Envíos a todo el país{s.free_shipping_over > 0 ? `, gratis desde ${ars(s.free_shipping_over)}` : ""}</li>
          <li className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-3"><PenIcon className="h-5 w-5 text-crema" /> Grabados a tu gusto</li>
          <li className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-3"><WhatsAppIcon className="h-5 w-5 text-crema" /> Asesoramiento por WhatsApp</li>
        </ul>
      </section>

      {/* Categorías */}
      <section className="contenedor py-11 md:py-20">
        <p className="rotulo">Categorías</p>
        <h2 className="titulo mt-2 text-[30px] sm:mt-3 sm:text-[44px]">Todo para tu equipo matero</h2>
        <div className={`mt-7 grid grid-cols-2 gap-x-3 gap-y-6 sm:mt-8 sm:grid-cols-3 ${tiles.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5"}`}>
          {tiles.map((t) => (
            <Link key={t.href} href={t.href} className="group">
              <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-crema/60">
                <ProductImage path={t.image} alt={t.name} sizes="(min-width:1024px) 20vw, (min-width:640px) 33vw, 62vw" className="transition duration-500 group-hover:scale-[1.03]" />
              </div>
              <h3 className="mt-2.5 flex items-center justify-between font-serif text-[18px] text-cafe sm:mt-3 sm:text-[20px]">{t.name} <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" /></h3>
              {t.text && <p className="mt-1 hidden text-[14px] text-piedra-600 sm:block">{t.text}</p>}
            </Link>
          ))}
        </div>
      </section>

      {/* Formas de mate */}
      {shapes.length > 1 && (
        <section className="bg-negro text-hueso">
          <div className="contenedor py-11 md:py-20">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-crema/70">Elegí tu forma</p>
                <h2 className="mt-2 font-serif text-[28px] font-medium leading-tight sm:mt-3 sm:text-[44px]">Cada mate, su manera de cebar</h2>
              </div>
              <Link href="/tienda?categoria=mates" className="hidden shrink-0 items-center gap-2 text-[14px] font-semibold text-crema sm:inline-flex">Ver todos los mates <ArrowIcon /></Link>
            </div>
            <div className="-mx-5 mt-9 flex snap-x gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5">
              {shapes.map((x) => (
                <Link key={x.name} href={`/tienda?q=${x.name.toLowerCase()}`} className="group w-[44%] shrink-0 snap-start sm:w-auto">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-estudio">
                    <ProductImage path={x.image} alt={x.name} sizes="(min-width:1024px) 20vw, (min-width:640px) 33vw, 58vw" className="transition duration-500 group-hover:scale-[1.04]" />
                  </div>
                  <h3 className="mt-2.5 flex items-center justify-between font-serif text-[18px] sm:mt-3 sm:text-[22px]">{x.count > 1 ? x.plural : x.name} <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" /></h3>
                  <p className="mt-0.5 text-[12px] text-hueso/65 sm:text-[14px]"><span className="hidden sm:inline">{x.count} {x.count === 1 ? "modelo" : "modelos"} · d</span><span className="sm:hidden">D</span>esde {ars(x.from)}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Productos */}
      {rows.length ? (
        rows.map((r, i) => (
          <section key={r.title} className={i % 2 ? "bg-crema/40" : ""}>
            <div className="contenedor py-10 md:py-16">
              <div className="mb-5 flex items-end justify-between gap-4 sm:mb-7">
                <h2 className="titulo text-[27px] sm:text-[40px]">{r.title}</h2>
                <Link href={r.href} className="inline-flex shrink-0 items-center gap-2 text-[14px] font-semibold text-cafe">Ver todos <ArrowIcon /></Link>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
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
        <div className="contenedor grid gap-8 py-12 md:grid-cols-2 md:gap-10 md:py-24">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-crema/80">Personalizados</p>
            <h2 className="mt-3 font-serif text-[30px] font-medium leading-tight sm:text-[48px]">Un mate con tu nombre, tus iniciales o una frase.</h2>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-hueso/80">
              {s.engraving_process || "Elegí un producto que se pueda grabar, escribí qué querés y mirá cómo queda antes de comprar. Cada grabado queda anotado en tu pedido."}
            </p>
            <Link href="/personalizados" className="btn-claro mt-8">Personalizá tu mate <ArrowIcon /></Link>
          </div>
          <ol className="grid grid-cols-2 gap-px self-center overflow-hidden rounded-md bg-hueso/15">
            {[
              ["Elegí", "Un mate, una bombilla o un accesorio que diga «Se puede grabar»."],
              ["Escribí", "Nombre, iniciales o tu frase, con la tipografía y el lugar que prefieras."],
              ["Revisá", "Mirá la vista previa y confirmá. Lo que escribís es lo que se graba."],
              ["Recibí", "Lo preparamos en Mendoza y lo enviamos a todo el país."],
            ].map(([t, d], i) => (
              <li key={t} className="bg-cafe p-4 sm:p-6">
                <span className="font-serif text-[15px] text-crema/70">0{i + 1}</span>
                <h3 className="mt-1.5 font-serif text-[19px] sm:mt-2 sm:text-[22px]">{t}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-hueso/75 sm:mt-1.5 sm:text-[14px]">{d}</p>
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
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
            {x.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      ))}

      {/* Beneficios y envíos */}
      <section className="border-y border-cafe/10 bg-hueso">
        <div className="contenedor grid grid-cols-2 gap-x-5 gap-y-8 py-11 md:py-20 lg:grid-cols-4">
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
          <div className="grid grid-cols-4 gap-2">
            <div className="relative col-span-2 row-span-2 aspect-[3/4] overflow-hidden rounded-sm bg-negro">
              <Image src="/marca/momento.jpg" alt="Es tu momento: mate de Equipo Matero" fill sizes="(min-width:768px) 28vw, 50vw" className="object-cover" />
              <span className="absolute bottom-3 left-3 font-serif text-[22px] italic text-hueso drop-shadow">Es tu momento…</span>
            </div>
            {products.filter((p) => p.product_images.length && p.is_featured).slice(0, 4).map((p) => (
              <Link key={p.id} href={`/producto/${p.slug}`} className="relative aspect-[3/4] overflow-hidden rounded-sm bg-estudio" aria-label={p.name}>
                <ProductImage path={p.product_images[0].path} alt="" sizes="(min-width:768px) 14vw, 25vw" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function HeroTag({ p, small }: { p: Product; small?: boolean }) {
  return (
    <span className={`absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 rounded-sm bg-hueso/90 text-cafe backdrop-blur ${small ? "px-2.5 py-1.5 text-[12px]" : "px-3 py-2 text-[13px]"}`}>
      <span className="truncate font-medium">{p.name}</span>
      <span className={`shrink-0 font-semibold ${small ? "hidden sm:inline" : ""}`}>{ars(p.price)}</span>
    </span>
  );
}

function Benefit({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="text-cafe">
      {icon}
      <h3 className="mt-3 font-serif text-[17px] sm:mt-4 sm:text-[20px]">{title}</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-piedra-600 sm:mt-1.5 sm:text-[15px]">{text}</p>
    </div>
  );
}
