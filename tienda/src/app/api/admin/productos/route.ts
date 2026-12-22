import { adminRoute, num, refreshStoreNow, str } from "@/lib/admin-api";
import { deletePhotos } from "@/lib/fotos";
import { deleteProduct, saveProduct } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";

// Crea o actualiza un producto con sus talles y stock.
export const POST = adminRoute(async (req) => {
  const b = await req.json().catch(() => ({}));
  const id = typeof b.id === "string" && b.id ? b.id : null;
  const saved = await saveProduct(id, {
    name: str(b.name, 120), slug: str(b.slug, 80), brand: str(b.brand, 60), description: str(b.description, 4000),
    price: num(b.price), compare_at_price: b.compare_at_price === null || b.compare_at_price === "" || b.compare_at_price === undefined ? null : num(b.compare_at_price),
    is_active: Boolean(b.is_active), is_featured: Boolean(b.is_featured), is_new: Boolean(b.is_new), position: Number(b.position) || 0,
    variants: Array.isArray(b.variants)
      ? b.variants.slice(0, 40).map((v: Record<string, unknown>) => ({ id: typeof v.id === "string" ? v.id : undefined, size: str(v.size, 20), stock: Number(v.stock) }))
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
