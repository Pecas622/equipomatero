import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { ArrowIcon } from "@/components/icons";
import { inStock } from "@/lib/catalog";
import { getProducts, getSettings, whatsappLink } from "@/lib/data";

export const metadata: Metadata = {
  title: "Personalizados y grabados",
  description: "Mates y accesorios grabados con tu nombre, iniciales o una frase. Mirá la vista previa antes de comprar. Envíos a todo el país.",
  alternates: { canonical: "/personalizados" },
};

export default async function Personalizados() {
  const [all, s] = await Promise.all([getProducts(), getSettings()]);
  const list = all.filter((p) => p.engraving.enabled).sort((a, b) => Number(inStock(b)) - Number(inStock(a)));
  const wa = whatsappLink(s.whatsapp, "Hola Equipo Matero! Quiero consultar por un grabado personalizado");
  return (
    <>
      <section className="bg-cafe text-hueso">
        <div className="contenedor py-14 md:py-20">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-crema/80">Personalizados y grabados</p>
          <h1 className="mt-3 max-w-3xl font-serif text-[40px] font-medium leading-tight sm:text-[56px]">Tu mate, con tu nombre.</h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-hueso/80">
            {s.engraving_process || "Elegí el producto, escribí el nombre, las iniciales o la frase, y mirá la vista previa antes de comprar. Lo que escribís queda guardado en tu pedido tal cual."}
          </p>
          <ol className="mt-10 grid gap-6 sm:grid-cols-4">
            {["Elegí el producto", "Escribí tu grabado", "Revisá la vista previa", "Lo preparamos y enviamos"].map((t, i) => (
              <li key={t} className="border-t border-hueso/20 pt-4">
                <span className="font-serif text-[15px] text-crema/70">0{i + 1}</span>
                <p className="mt-1 font-serif text-[20px]">{t}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="contenedor py-12 md:py-16">
        <h2 className="titulo text-[30px] sm:text-[40px]">Productos que se pueden grabar</h2>
        {list.length ? (
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
            {list.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
          </div>
        ) : (
          <div className="mt-8 rounded-md border border-dashed border-cafe/25 px-6 py-14 text-center">
            <p className="titulo text-[24px]">Estamos cargando los productos grabables</p>
            <p className="mt-2 text-piedra-600">Mientras tanto, consultanos tu grabado por WhatsApp.</p>
            {wa && <a href={wa} target="_blank" rel="noopener" className="btn-negro mt-6">Consultar por WhatsApp</a>}
          </div>
        )}
        <Link href="/tienda" className="mt-10 inline-flex items-center gap-2 text-[15px] font-semibold text-cafe">Ver toda la tienda <ArrowIcon /></Link>
      </section>
    </>
  );
}
