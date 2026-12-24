import type { Product } from "./types";

export type CatalogQuery = {
  q?: string;
  categoria?: string;
  material?: string;
  opcion?: string; // color, modelo o la opción que se elija al comprar
  min?: number;
  max?: number;
  orden?: string;
  disponibles?: boolean;
  personalizable?: boolean;
  etiqueta?: "nuevo" | "mas-vendido" | "regalo" | "oferta";
  temporada?: string;
};

export const SORTS = [
  { value: "destacados", label: "Destacados" },
  { value: "novedades", label: "Novedades" },
  { value: "precio-asc", label: "Menor precio" },
  { value: "precio-desc", label: "Mayor precio" },
] as const;

export const LABELS = [
  { value: "nuevo", label: "Nuevos ingresos" },
  { value: "mas-vendido", label: "Más vendidos" },
  { value: "regalo", label: "Para regalar" },
  { value: "oferta", label: "En oferta" },
] as const;

export const inStock = (p: Pick<Product, "product_variants">) => p.product_variants.some((v) => v.stock > 0);

export function norm(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

const hasLabel = (p: Product, l: CatalogQuery["etiqueta"]) =>
  l === "nuevo" ? p.is_new : l === "mas-vendido" ? p.is_bestseller : l === "regalo" ? p.is_gift : l === "oferta" ? p.compare_at_price !== null : true;

export function filterProducts(products: Product[], f: CatalogQuery) {
  const q = f.q ? norm(f.q) : "";
  let list = products.filter((p) => {
    if (q && !norm(`${p.name} ${p.brand} ${p.description} ${p.material}`).includes(q)) return false;
    if (f.categoria && p.category !== f.categoria) return false;
    if (f.material && norm(p.material) !== norm(f.material)) return false;
    if (f.opcion && !p.product_variants.some((v) => norm(v.size) === norm(f.opcion!) && v.stock > 0)) return false;
    if (f.min != null && p.price < f.min) return false;
    if (f.max != null && p.price > f.max) return false;
    if (f.disponibles && !inStock(p)) return false;
    if (f.personalizable && !p.engraving.enabled) return false;
    if (f.etiqueta && !hasLabel(p, f.etiqueta)) return false;
    if (f.temporada && !p.seasons.includes(f.temporada)) return false;
    return true;
  });
  const byNew = (a: Product, b: Product) => Number(b.is_new) - Number(a.is_new) || b.created_at.localeCompare(a.created_at) || a.position - b.position;
  const byFeatured = (a: Product, b: Product) =>
    Number(b.is_featured) - Number(a.is_featured) || Number(b.is_bestseller) - Number(a.is_bestseller) || a.position - b.position || byNew(a, b);
  if (f.orden === "precio-asc") list = [...list].sort((a, b) => a.price - b.price || byNew(a, b));
  else if (f.orden === "precio-desc") list = [...list].sort((a, b) => b.price - a.price || byNew(a, b));
  else if (f.orden === "novedades") list = [...list].sort(byNew);
  else list = [...list].sort(byFeatured);
  // Lo agotado va al final, sin esconderlo.
  return [...list.filter(inStock), ...list.filter((p) => !inStock(p))];
}

// Valores para armar los filtros: solo los que existen en los productos cargados.
export function facets(products: Product[]) {
  const uniq = (xs: string[]) => {
    const m = new Map<string, string>();
    for (const x of xs) if (x.trim() && !m.has(norm(x))) m.set(norm(x), x.trim());
    return [...m.values()].sort((a, b) => a.localeCompare(b, "es"));
  };
  return {
    materials: uniq(products.map((p) => p.material)),
    options: uniq(products.flatMap((p) => p.product_variants.map((v) => v.size)).filter((s) => norm(s) !== "unico" && norm(s) !== "unica")),
    seasons: [...new Set(products.flatMap((p) => p.seasons))],
    anyEngraving: products.some((p) => p.engraving.enabled),
  };
}

export function parseQuery(sp: Record<string, string | string[] | undefined>): CatalogQuery {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined;
  const num = (k: string) => {
    const v = one(k);
    if (!v) return undefined;
    const n = Number(v.replace(/[^\d]/g, ""));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const etiqueta = one("etiqueta");
  return {
    q: one("q")?.slice(0, 60),
    categoria: one("categoria")?.slice(0, 40),
    material: one("material")?.slice(0, 60),
    opcion: one("opcion")?.slice(0, 40),
    min: num("min"),
    max: num("max"),
    orden: one("orden"),
    disponibles: one("disponibles") === "1",
    personalizable: one("personalizable") === "1",
    etiqueta: LABELS.some((l) => l.value === etiqueta) ? (etiqueta as CatalogQuery["etiqueta"]) : undefined,
    temporada: one("temporada")?.slice(0, 40),
  };
}
