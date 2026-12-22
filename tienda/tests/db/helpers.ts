import { adminDb } from "@/lib/firebase/admin";
import type { Customer } from "@/lib/tienda/db";

// Producto propio de cada test: no depende del seed ni lo modifica.
export async function fixture(sizes: [string, number][], price = 50000, extra: Record<string, unknown> = {}) {
  const ref = adminDb().collection("products").doc();
  const slug = `test-${ref.id.toLowerCase()}`;
  const variants: Record<string, string> = {};
  const list = sizes.map(([size, stock], i) => {
    variants[size] = `${ref.id}~t${size}`;
    return { id: variants[size], size, stock, position: i };
  });
  await ref.set({
    slug, name: `Test ${slug}`, brand: "", description: "", price, compare_at_price: null, is_active: true, is_featured: false, is_new: false,
    position: 0, created_at: new Date().toISOString(), images: [], variants: list, ...extra,
  });
  return { id: ref.id, slug, variants };
}

export async function stockOf(variantId: string) {
  const id = variantId.split("~")[0];
  const snap = await adminDb().collection("products").doc(id).get();
  return (snap.data()!.variants as { id: string; stock: number }[]).find((v) => v.id === variantId)!.stock;
}

export const customer: Customer = {
  name: "Ana Prueba", email: "ana@prueba.test", phone: "261 555 1234", delivery: "envio", payment_method: "mercadopago",
  province: "Mendoza", city: "Godoy Cruz", postal_code: "5501", address: "San Martín 123", notes: "",
};

export const item = (variant_id: string, quantity = 1) => [{ variant_id, quantity }];
export const quoteInput = (items: { variant_id: string; quantity: number }[], extra: Partial<{ code: string; province: string; postal_code: string; payment_method: "mercadopago" | "transferencia"; delivery: "envio" | "retiro" }> = {}) => ({
  items, code: extra.code ?? null, province: extra.province ?? null, postal_code: extra.postal_code ?? null,
  delivery: extra.delivery ?? "envio", payment_method: extra.payment_method ?? "mercadopago",
});
