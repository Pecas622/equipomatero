import type { Product, Quote, Settings } from "./types";
import { DEFAULT_SETTINGS } from "./tienda/defaults";
import type { QuoteRequest } from "./quote-server";

// Modo demostración: sin base de datos conectada, la tienda muestra productos de prueba
// y no toma pedidos. Se apaga solo al cargar NEXT_PUBLIC_FIREBASE_PROJECT_ID.
export const isDemo = () => !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

export const DEMO_NOTICE = "Tienda de demostración: los productos son de prueba y todavía no se pueden hacer compras.";

export const demoSettings: Settings = DEFAULT_SETTINGS;

const SIZES: [string, number][] = [["30", 2], ["32", 3], ["34", 4], ["36", 2], ["38", 1]];
const BASE: [number, number, number | null, boolean, boolean][] = [
  // n, precio, precio anterior, destacado, novedad
  [1, 59000, null, true, true],
  [2, 52000, 61000, true, false],
  [3, 64000, null, true, true],
  [4, 48000, null, true, false],
  [5, 57000, null, false, false],
  [6, 61000, null, false, false],
];

export const demoProducts: Product[] = BASE.map(([n, price, compare, featured, isNew]) => {
  const id = `00000000-0000-4000-8000-00000000000${n}`;
  const name = `Producto de prueba ${n}`;
  return {
    id,
    slug: `producto-de-prueba-${n}`,
    name,
    brand: "Marca de prueba",
    description: "Descripción de prueba. Se edita desde el panel.",
    price,
    compare_at_price: compare,
    is_active: true,
    is_featured: featured,
    is_new: isNew,
    position: n,
    created_at: new Date(Date.UTC(2026, 11, 22 - n)).toISOString(),
    product_images: [
      { id: `${id}-i0`, path: `/prueba/short-${n}.svg`, alt: name, position: 0 },
      { id: `${id}-i1`, path: `/prueba/short-${n === 6 ? 1 : n + 1}.svg`, alt: `${name} (otra vista)`, position: 1 },
    ],
    product_variants: SIZES.map(([size, stock], i) => ({
      id: `${id.slice(0, -2)}${n}${i}`,
      size,
      stock: n === 6 || (n === 3 && size === "34") ? 0 : stock,
      position: i + 1,
    })),
  } as Product;
});

export function demoQuote(req: QuoteRequest): Quote {
  const errors: string[] = [];
  const lines = req.items.flatMap((it) => {
    for (const p of demoProducts) {
      const v = p.product_variants.find((x) => x.id === it.variant_id);
      if (!v) continue;
      const quantity = Math.max(0, Math.min(it.quantity, v.stock));
      if (it.quantity > v.stock) errors.push(`${p.name} talle ${v.size}: quedan ${v.stock}.`);
      return [{ variant_id: v.id, product_id: p.id, name: p.name, slug: p.slug, size: v.size, unit_price: p.price, quantity, stock: v.stock, line_total: p.price * quantity }];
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
