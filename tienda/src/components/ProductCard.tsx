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
  const sizes = p.product_variants;
  return (
    <article className="group relative">
      <Link href={`/producto/${p.slug}`} className="block" aria-label={p.name}>
        <div className="relative aspect-[4/5] overflow-hidden bg-piedra-100">
          <ProductImage path={first?.path} alt={first?.alt || p.name} sizes="(min-width:1024px) 25vw, 50vw" priority={priority}
            className={`transition-opacity duration-500 ${second ? "group-hover:opacity-0" : ""}`} />
          {second && <ProductImage path={second.path} alt="" sizes="(min-width:1024px) 25vw, 50vw" className="opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {p.is_new && available && <span className="bg-hueso px-2 py-1 text-[11px] font-semibold uppercase">Nuevo</span>}
            {off > 0 && available && <span className="bg-negro px-2 py-1 text-[11px] font-semibold text-hueso">-{off}%</span>}
            {!available && <span className="bg-hueso/90 px-2 py-1 text-[11px] font-semibold uppercase text-piedra-600">Agotado</span>}
          </div>
        </div>
      </Link>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug">
            <Link href={`/producto/${p.slug}`}>{p.name}</Link>
          </h3>
          <p className="mt-0.5 text-[14px]">
            <span className={off ? "font-semibold" : ""}>{ars(p.price)}</span>
            {off > 0 && <span className="ml-2 text-piedra-400 line-through">{ars(p.compare_at_price!)}</span>}
          </p>
          <p className="mt-1 text-[13px] text-piedra-600">
            {available ? sizes.filter((v) => v.stock > 0).map((v) => v.size).join(" · ") : "Sin stock"}
          </p>
        </div>
        {available && <QuickAdd product={p} />}
      </div>
    </article>
  );
}
