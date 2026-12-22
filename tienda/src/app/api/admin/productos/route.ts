import { adminRoute, num, refreshStoreNow, str } from "@/lib/admin-api";
import { deletePhotos } from "@/lib/fotos";
import { normalizeConfig } from "@/lib/engraving";
import { deleteProduct, saveProduct } from "@/lib/tienda/db";
import type { EngravingField } from "@/lib/types";

export const dynamic = "force-dynamic";

// Crea o actualiza un producto con sus opciones, stock y grabado.
export const POST = adminRoute(async (req) => {
  const b = await req.json().catch(() => ({}));
  const id = typeof b.id === "string" && b.id ? b.id : null;
  const e = (b.engraving ?? {}) as Record<string, unknown>;
  const saved = await saveProduct(id, {
    name: str(b.name, 120), slug: str(b.slug, 80), brand: str(b.brand, 60), description: str(b.description, 4000),
    category: str(b.category, 40), material: str(b.material, 60),
    price: num(b.price), compare_at_price: b.compare_at_price === null || b.compare_at_price === "" || b.compare_at_price === undefined ? null : num(b.compare_at_price),
    is_active: Boolean(b.is_active), is_featured: Boolean(b.is_featured), is_new: Boolean(b.is_new), is_bestseller: Boolean(b.is_bestseller), is_gift: Boolean(b.is_gift),
    seasons: Array.isArray(b.seasons) ? b.seasons.filter((x: unknown) => typeof x === "string").slice(0, 10) : [],
    position: Number(b.position) || 0,
    engraving: normalizeConfig({
      enabled: Boolean(e.enabled), required: Boolean(e.required), fields: Array.isArray(e.fields) ? (e.fields as EngravingField[]) : [],
      max_length: Number(e.max_length), price: Number(e.price), note: typeof e.note === "string" ? e.note : "",
      fonts: Array.isArray(e.fonts) ? (e.fonts as string[]) : [], locations: Array.isArray(e.locations) ? (e.locations as string[]) : [], designs: Array.isArray(e.designs) ? (e.designs as string[]) : [],
    }),
    variants: Array.isArray(b.variants)
      ? b.variants.slice(0, 40).map((v: Record<string, unknown>) => ({ id: typeof v.id === "string" ? v.id : undefined, size: str(v.size, 40), stock: Number(v.stock) }))
      : [],
  });
  refreshStoreNow();
  return { id: saved };
});

export const DELETE = adminRoute(async (req) => {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const paths = await deleteProduct(id);
  await deletePhotos(paths);
  refreshStoreNow();
});
