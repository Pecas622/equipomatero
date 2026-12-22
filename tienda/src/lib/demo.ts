import { checkEngraving, lineKey, normalizeConfig } from "./engraving";
import type { Product, Quote, Settings } from "./types";
import { NO_ENGRAVING } from "./types";
import { DEFAULT_SETTINGS } from "./tienda/defaults";
import type { QuoteRequest } from "./quote-server";

// Modo demostración: sin base de datos conectada, la tienda muestra el catálogo de muestra
// y no toma pedidos. Se apaga solo al cargar NEXT_PUBLIC_FIREBASE_PROJECT_ID.
export const isDemo = () => !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

export const DEMO_NOTICE = "Vista previa: todavía no se pueden hacer compras. Los 3 mates son los del sitio actual; el producto «de prueba» muestra cómo funciona el grabado.";

export const demoSettings: Settings = DEFAULT_SETTINGS;

const base = {
  brand: "Equipo Matero", compare_at_price: null, is_active: true, is_new: false, is_bestseller: false, is_gift: false, seasons: [] as string[],
  engraving: NO_ENGRAVING, category: "mates", material: "",
};

// Los 3 mates reales que hoy están en la web de Equipo Matero (nombre, precio, descripción, stock y foto).
export const demoProducts: Product[] = [
  {
    ...base, id: "SGOE28bDvubnqRAi63Ib", slug: "torpedo-premium", name: "Torpedo premium", description: "Mate torpedo premium",
    price: 34000, is_featured: true, position: 1, created_at: "2026-12-01T00:00:00Z",
    product_images: [{ id: "t0", path: "/productos/torpedo-premium.jpg", alt: "Mate Torpedo premium", position: 0 }],
    product_variants: [{ id: "SGOE28bDvubnqRAi63Ib~unico", size: "Único", stock: 4, position: 0 }],
  },
  {
    ...base, id: "qvvfOQwjxqR8G2ckKCaH", slug: "imperial", name: "Imperial", description: "Mate artesanal premium",
    price: 25000, is_featured: true, position: 2, created_at: "2026-12-02T00:00:00Z",
    product_images: [{ id: "i0", path: "/productos/imperial.jpg", alt: "Mate Imperial", position: 0 }],
    product_variants: [{ id: "qvvfOQwjxqR8G2ckKCaH~unico", size: "Único", stock: 21, position: 0 }],
  },
  {
    ...base, id: "kpFwRoAJED6khpCcZjxs", slug: "mate-camionero", name: "Mate Camionero", description: "Camionero ideal para tomar en familia",
    price: 28000, is_featured: false, position: 3, created_at: "2026-12-03T00:00:00Z",
    product_images: [{ id: "c0", path: "/productos/mate-camionero.jpg", alt: "Mate Camionero", position: 0 }],
    product_variants: [{ id: "kpFwRoAJED6khpCcZjxs~unico", size: "Único", stock: 4, position: 0 }],
  },
  {
    // Producto de prueba, solo para ver el grabado en la vista previa. No existe en la tienda real.
    ...base, id: "prueba-grabado", slug: "producto-de-prueba-grabado", name: "Producto de prueba (grabado)",
    description: "Producto de prueba para mostrar cómo funciona el grabado. Las opciones, tipografías y el recargo se configuran desde el panel.",
    price: 10000, is_featured: false, is_new: true, position: 4, created_at: "2026-12-04T00:00:00Z",
    engraving: normalizeConfig({ enabled: true, fields: ["nombre", "iniciales", "texto"], max_length: 18, fonts: ["Clásica", "Moderna", "Manuscrita"], locations: ["Frente", "Virola"], designs: [], price: 0 }),
    product_images: [],
    product_variants: [
      { id: "prueba-grabado~a", size: "Opción A", stock: 5, position: 0 },
      { id: "prueba-grabado~b", size: "Opción B", stock: 0, position: 1 },
    ],
  },
] as Product[];

export function demoQuote(req: QuoteRequest): Quote {
  const errors: string[] = [];
  const lines = req.items.flatMap((it) => {
    for (const p of demoProducts) {
      const v = p.product_variants.find((x) => x.id === it.variant_id);
      if (!v) continue;
      const e = checkEngraving(p.engraving, it.engraving, p.name);
      if (!e.ok) {
        errors.push(e.error);
        return [];
      }
      const quantity = Math.max(0, Math.min(it.quantity, v.stock));
      if (it.quantity > v.stock) errors.push(`${p.name}: quedan ${v.stock}.`);
      const extra = e.value ? p.engraving.price : 0;
      return [{
        key: lineKey(v.id, e.value), variant_id: v.id, product_id: p.id, name: p.name, slug: p.slug, size: v.size,
        unit_price: p.price + extra, engraving: e.value, engraving_price: extra, quantity, stock: v.stock, line_total: (p.price + extra) * quantity,
      }];
    }
    errors.push("Un producto del carrito ya no está disponible.");
    return [];
  });
  if (req.code) errors.push("Cupón no válido.");
  const subtotal = lines.reduce((s, l) => s + l.line_total, 0);
  return {
    ok: errors.length === 0 && lines.length > 0,
    errors,
    lines,
    subtotal,
    discount: 0,
    discount_name: null,
    discount_code: null,
    shipping: 0,
    shipping_known: false,
    free_shipping: false,
    eta: "",
    shipping_quote_id: null,
    shipping_note: null,
    total: subtotal,
  };
}
