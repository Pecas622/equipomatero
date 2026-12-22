import type { Product } from "./types";

export type CatalogQuery = { q?: string; talle?: string; min?: number; max?: number; orden?: string; disponibles?: boolean };

export const SORTS = [
  { value: "novedades", label: "Novedades" },
  { value: "precio-asc", label: "Menor precio" },
  { value: "precio-desc", label: "Mayor precio" },
] as const;

export const inStock = (p: Pick<Product, "product_variants">) => p.product_variants.some((v) => v.stock > 0);

function norm(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function filterProducts(products: Product[], f: CatalogQuery) {
  const q = f.q ? norm(f.q.trim()) : "";
  let list = products.filter((p) => {
    if (q && !norm(`${p.name} ${p.brand} ${p.description}`).includes(q)) return false;
    if (f.talle && !p.product_variants.some((v) => v.size === f.talle && v.stock > 0)) return false;
    if (f.min != null && p.price < f.min) return false;
    if (f.max != null && p.price > f.max) return false;
    if (f.disponibles && !inStock(p)) return false;
    return true;
  });
  const byNew = (a: Product, b: Product) =>
    Number(b.is_new) - Number(a.is_new) || b.created_at.localeCompare(a.created_at) || a.position - b.position;
  if (f.orden === "precio-asc") list = [...list].sort((a, b) => a.price - b.price || byNew(a, b));
  else if (f.orden === "precio-desc") list = [...list].sort((a, b) => b.price - a.price || byNew(a, b));
  else list = [...list].sort(byNew);
  // Lo agotado va al final, sin esconderlo.
  return [...list.filter(inStock), ...list.filter((p) => !inStock(p))];
}

// Talles en orden: números de menor a mayor, después letras (XS..XXL), después el resto.
const LETTERS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
export function sortSizes(sizes: string[]) {
  const rank = (s: string) => {
    const n = Number(s);
    if (!Number.isNaN(n)) return [0, n] as const;
    const i = LETTERS.indexOf(s.toUpperCase());
    return i >= 0 ? ([1, i] as const) : ([2, 0] as const);
  };
  return [...new Set(sizes)].sort((a, b) => {
    const [ga, va] = rank(a);
    const [gb, vb] = rank(b);
    return ga - gb || va - vb || a.localeCompare(b);
  });
}

export function parseQuery(sp: Record<string, string | string[] | undefined>): CatalogQuery {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined;
  const num = (k: string) => {
    const v = one(k);
    if (!v) return undefined;
    const n = Number(v.replace(/[^\d]/g, ""));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  return { q: one("q")?.slice(0, 60), talle: one("talle")?.slice(0, 20), min: num("min"), max: num("max"), orden: one("orden"), disponibles: one("disponibles") === "1" };
}
