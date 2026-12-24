import { adminRoute, num, str } from "@/lib/admin-api";
import { createDiscount, deleteDiscount, setDiscountActive } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";

export const POST = adminRoute(async (req) => {
  const b = await req.json().catch(() => ({}));
  const id = await createDiscount({
    name: str(b.name, 80), code: b.code === null ? null : str(b.code, 30), kind: b.kind, value: num(b.value) || 0, min_subtotal: num(b.min_subtotal) || 0,
    starts_at: typeof b.starts_at === "string" ? b.starts_at : null, ends_at: typeof b.ends_at === "string" ? b.ends_at : null,
    max_uses: b.max_uses === null || b.max_uses === undefined || b.max_uses === "" ? null : Number(b.max_uses),
  });
  return { id };
});

export const PATCH = adminRoute(async (req) => {
  const b = await req.json().catch(() => ({}));
  await setDiscountActive(str(b.id, 40), Boolean(b.active));
});

export const DELETE = adminRoute(async (req) => {
  const b = await req.json().catch(() => ({}));
  await deleteDiscount(str(b.id, 40));
});
