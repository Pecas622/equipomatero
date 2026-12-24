import { adminRoute, num, refreshStoreNow } from "@/lib/admin-api";
import { saveShipping } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";

export const PUT = adminRoute(async (req) => {
  const b = await req.json().catch(() => ({}));
  await saveShipping(b.mode, num(b.free_shipping_over) || 0, Array.isArray(b.rates) ? b.rates.slice(0, 30) : []);
  refreshStoreNow();
});
