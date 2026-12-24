import Link from "next/link";
import { inStock } from "@/lib/catalog";
import { ars, percentOff } from "@/lib/money";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { QuickAdd } from "./QuickAdd";

export function ProductCard({ product: p, priority }: { product: Product; priority?: boolean }) {
  const [first, second] = p.product_images;
  const available = inStock(p);
  const off = percentOff(p.price, p.compare_at_price);
  const tag = !available ? "Agotado" : p.is_new ? "Nuevo" : p.is_bestseller ? "Más vendido" : p.is_featured ? "Destacado" : null;
  return (
    <article className="group relative">
      <Link href={`/producto/${p.slug}`} className="block" aria-label={p.name}>
        <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-crema/50">
          <ProductImage path={first?.path} alt={first?.alt || p.name} sizes="(min-width:1024px) 25vw, 50vw" priority={priority}
            className={`transition duration-500 group-hover:scale-[1.02] ${second ? "group-hover:opacity-0" : ""}`} />
          {second && <ProductImage path={second.path} alt="" sizes="(min-width:1024px) 25vw, 50vw" className="opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
          <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
            {tag && <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${available ? "bg-hueso text-cafe" : "bg-hueso/90 text-piedra-600"}`}>{tag}</span>}
            {off > 0 && available && <span className="rounded-full bg-cafe px-2.5 py-1 text-[11px] font-semibold text-hueso">-{off}%</span>}
          </div>
          {p.engraving.enabled && available && (
            <span className="absolute bottom-2.5 left-2.5 rounded-full bg-negro/75 px-2 py-1 text-[10px] font-medium text-hueso sm:px-2.5 sm:text-[11px]">Se puede grabar</span>
          )}
        </div>
      </Link>
      {available && <div className="absolute right-2.5 top-2.5"><QuickAdd product={p} /></div>}
      <div className="mt-2.5 sm:mt-3">
        <div className="min-w-0">
          <h3 className="line-clamp-2 font-serif text-[15px] font-medium leading-snug text-cafe sm:text-[17px]">
            <Link href={`/producto/${p.slug}`}>{p.name}</Link>
          </h3>
          <p className="mt-1 text-[14px]">
            <span className="font-semibold text-negro">{ars(p.price)}</span>
            {off > 0 && <span className="ml-2 text-piedra-400 line-through">{ars(p.compare_at_price!)}</span>}
          </p>
          {!available && <p className="mt-0.5 text-[13px] text-piedra-600">Sin stock</p>}
        </div>
      </div>
    </article>
  );
}
