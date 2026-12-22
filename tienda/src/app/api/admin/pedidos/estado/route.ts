import { adminRoute, refreshStoreNow, str } from "@/lib/admin-api";
import { setOrderStatus } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";

export const POST = adminRoute(async (req, user) => {
  const b = await req.json().catch(() => ({}));
  const status = str(b.status, 20);
  await setOrderStatus(str(b.id, 40), status, b.carrier ? str(b.carrier, 40) : null, b.tracking ? str(b.tracking, 60).trim() : null, user.email || user.uid);
  if (status === "cancelado") refreshStoreNow(); // volvió stock
});
