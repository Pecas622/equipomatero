import type { Metadata } from "next";
import Link from "next/link";
import { Filters } from "@/components/Filters";
import { ProductCard } from "@/components/ProductCard";
import { facets, filterProducts, LABELS, parseQuery } from "@/lib/catalog";
import { getProducts, getSettings } from "@/lib/data";
import { SEASONS } from "@/lib/types";

type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const [s, f] = [await getSettings(), parseQuery(searchParams)];
  const cat = s.categories.find((c) => c.slug === f.categoria);
  const title = cat ? cat.name : "Tienda";
  return {
    title,
    description: `${cat ? `${cat.name} de Equipo Matero.` : "Mates premium, bombillas y accesorios de Equipo Matero."} Grabados personalizados y envíos a todo el país.`,
    alternates: { canonical: cat ? `/tienda?categoria=${cat.slug}` : "/tienda" },
  };
}

export default async function Tienda({ searchParams }: { searchParams: SP }) {
  const [all, s] = await Promise.all([getProducts(), getSettings()]);
  const f = parseQuery(searchParams);
  const list = filterProducts(all, f);
  const prices = all.map((p) => p.price);
  const cat = s.categories.find((c) => c.slug === f.categoria);
  const label = LABELS.find((l) => l.value === f.etiqueta)?.label ?? SEASONS.find((x) => x.slug === f.temporada)?.name;
  const active = Boolean(f.q || f.categoria || f.material || f.opcion || f.min || f.max || f.disponibles || f.personalizable || f.etiqueta || f.temporada);

  return (
    <div className="contenedor pb-24 pt-8 md:pt-12">
      <p className="rotulo">Tienda</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <h1 className="titulo text-[40px] sm:text-[56px]">{cat?.name ?? label ?? "Todos los productos"}</h1>
        <p className="text-[14px] text-piedra-600">{list.length} {list.length === 1 ? "producto" : "productos"}</p>
      </div>
      {cat?.description && <p className="mt-2 max-w-xl text-[16px] text-piedra-600">{cat.description}</p>}
      <div className="mt-7">
        <Filters query={f} facets={{ categories: s.categories, ...facets(all), min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 }} />
      </div>
      {list.length ? (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
          {list.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
        </div>
      ) : (
        <div className="mt-10 rounded-md border border-dashed border-cafe/25 px-6 py-16 text-center">
          <p className="titulo text-[26px]">{all.length ? "No encontramos productos con esos filtros" : "Estamos cargando el catálogo"}</p>
          {active && <Link href="/tienda" className="btn-negro mt-6">Ver todos los productos</Link>}
        </div>
      )}
    </div>
  );
}
