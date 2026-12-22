import { adminRoute, refreshStoreNow } from "@/lib/admin-api";

// Después de un cambio en el panel, refresca las páginas de la tienda al instante.
export const POST = adminRoute(async () => {
  refreshStoreNow();
});
