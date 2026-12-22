import type { Metadata } from "next";
import Link from "next/link";
import { Filters } from "@/components/Filters";
import { ProductCard } from "@/components/ProductCard";
import { filterProducts, parseQuery, sortSizes } from "@/lib/catalog";
import { getProducts } from "@/lib/data";

export const metadata: Metadata = {
  title: "Colección",
  description: "Todos los boardshorts importados de WCOAST. Filtrá por talle y precio. Envíos a todo el país.",
  alternates: { canonical: "/coleccion" },
};

export default async function Coleccion({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const all = await getProducts();
  const f = parseQuery(searchParams);
  const list = filterProducts(all, f);
  const sizes = sortSizes(all.flatMap((p) => p.product_variants.map((v) => v.size)));
  const prices = all.map((p) => p.price);
  const active = Boolean(f.q || f.talle || f.min || f.max || f.disponibles);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-24 pt-10 sm:px-6 md:pt-14 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="titulo text-[48px] sm:text-[72px]">Colección</h1>
        <p className="text-[14px] text-piedra-600">{list.length} {list.length === 1 ? "producto" : "productos"}</p>
      </div>
      <Filters sizes={sizes} min={prices.length ? Math.min(...prices) : 0} max={prices.length ? Math.max(...prices) : 0} query={f} />
      {list.length ? (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
          {list.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
        </div>
      ) : (
        <div className="mt-10 border border-dashed border-negro/20 px-6 py-16 text-center">
          <p className="titulo text-[28px]">{all.length ? "No encontramos productos con esos filtros" : "Estamos cargando el próximo drop"}</p>
          {active && <Link href="/coleccion" className="btn-negro mt-6">Ver toda la colección</Link>}
        </div>
      )}
    </div>
  );
}
