import { checkEngraving, lineKey } from "../engraving";
import { NO_ENGRAVING, type Engraving, type Product, type QuoteLine, type Settings } from "../types";

// Cálculo del total de un carrito. Corre solo en el servidor, con los datos leídos de la base:
// lo que manda el navegador es únicamente qué opción, cuántas unidades y qué grabado.

export type Discount = {
  id: string;
  name: string;
  code: string | null;
  kind: "percent" | "fixed" | "free_shipping";
  value: number;
  min_subtotal: number;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  uses: number;
  active: boolean;
  created_at: string;
};

export type Rate = { province: string; price: number; eta: string; enabled: boolean };
export type CarrierQuote = { id: string; carrier: string; service: string; postal_code: string; price: number; eta: string; expires_at: string };

export type QuoteInput = {
  items: { variant_id: string; quantity: number; engraving?: Engraving | null }[];
  code: string | null;
  province: string | null;
  postal_code: string | null;
  delivery: "envio" | "retiro";
  payment_method: "mercadopago" | "transferencia";
};

export type QuoteData = {
  settings: Settings;
  products: Map<string, Product>; // por id
  coupon: Discount | null; // el que coincide con el código ingresado, si existe
  automatic: Discount[]; // promociones sin código
  rate: Rate | null;
  carrierQuote: CarrierQuote | null;
  now: Date;
};

export type QuoteResult = {
  ok: boolean;
  errors: string[];
  lines: QuoteLine[];
  subtotal: number;
  discount: number;
  discount_id: string | null;
  discount_name: string | null;
  discount_code: string | null;
  shipping: number;
  shipping_known: boolean;
  free_shipping: boolean;
  eta: string;
  shipping_service: string;
  total: number;
};

export const MAX_LINES = 30;
export const MAX_QTY = 10;

// Las opciones se guardan dentro del producto y su id empieza con el id del producto: "<producto>~<opción>".
export const productIdOf = (variantId: string) => {
  const i = variantId.indexOf("~");
  return i > 0 ? variantId.slice(0, i) : "";
};

export const normalizeCode = (code: string | null | undefined) => {
  const c = (code ?? "").trim().toUpperCase();
  return c || null;
};

export function discountUsable(d: Discount, now: Date) {
  return (
    d.active &&
    (!d.starts_at || new Date(d.starts_at) <= now) &&
    (!d.ends_at || new Date(d.ends_at) >= now) &&
    (d.max_uses === null || d.uses < d.max_uses)
  );
}

export function computeQuote(input: QuoteInput, data: QuoteData): QuoteResult {
  const s = data.settings;
  const errors: string[] = [];
  const lines: QuoteLine[] = [];
  const empty = (msg: string): QuoteResult => ({
    ok: false, errors: [msg], lines: [], subtotal: 0, discount: 0, discount_id: null, discount_name: null, discount_code: null,
    shipping: 0, shipping_known: false, free_shipping: false, eta: "", shipping_service: "", total: 0,
  });
  if (!input.items.length) return empty("El carrito está vacío.");
  if (input.items.length > MAX_LINES) return empty("Demasiados productos en el carrito.");

  let subtotal = 0;
  const seen = new Set<string>();
  const units = new Map<string, number>(); // unidades pedidas por opción, sumando todas sus líneas
  for (const item of input.items) {
    const product = data.products.get(productIdOf(item.variant_id));
    const variant = product?.product_variants.find((v) => v.id === item.variant_id);
    if (!product || !variant || !product.is_active) {
      errors.push("Un producto del carrito ya no está disponible.");
      continue;
    }
    const checked = checkEngraving(product.engraving ?? NO_ENGRAVING, item.engraving, product.name);
    if (!checked.ok) {
      errors.push(checked.error);
      continue;
    }
    const key = lineKey(variant.id, checked.value);
    if (seen.has(key)) {
      errors.push("Hay un producto repetido en el carrito.");
      continue;
    }
    seen.add(key);
    const qty = item.quantity;
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      errors.push(`Cantidad inválida para ${product.name}.`);
      continue;
    }
    units.set(variant.id, (units.get(variant.id) ?? 0) + qty);
    const engravingPrice = checked.value ? product.engraving.price : 0;
    const unit = product.price + engravingPrice;
    lines.push({
      key, variant_id: variant.id, product_id: product.id, name: product.name, slug: product.slug, size: variant.size,
      unit_price: unit, engraving: checked.value, engraving_price: engravingPrice, quantity: qty, stock: variant.stock, line_total: unit * qty,
    });
    subtotal += unit * qty;
  }
  for (const [variantId, n] of units) {
    const l = lines.find((x) => x.variant_id === variantId)!;
    const label = l.size ? `${l.name} (${l.size})` : l.name;
    if (n > l.stock) errors.push(l.stock === 0 ? `${label} se agotó.` : `De ${label} quedan ${l.stock}.`);
  }

  // Cupón ingresado
  const code = normalizeCode(input.code);
  let coupon: Discount | null = null;
  if (code) {
    const c = data.coupon && data.coupon.code === code ? data.coupon : null;
    if (!c || !discountUsable(c, data.now)) errors.push("El cupón no es válido o ya venció.");
    else if (subtotal < c.min_subtotal) errors.push(`El cupón necesita una compra mínima de $${c.min_subtotal}.`);
    else coupon = c;
  }

  // Se aplica un solo descuento: el cupón o la mejor promoción automática.
  let best = 0;
  let freeShipping = false;
  let applied: Discount | null = null;
  const amount = (d: Discount) => (d.kind === "percent" ? Math.floor((subtotal * d.value) / 100) : d.kind === "fixed" ? Math.min(d.value, subtotal) : -1);
  if (coupon) {
    applied = coupon;
    const a = amount(coupon);
    if (a === -1) freeShipping = true;
    else best = a;
  } else {
    const candidates = data.automatic
      .filter((d) => d.code === null && discountUsable(d, data.now) && subtotal >= d.min_subtotal)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    for (const d of candidates) {
      const a = amount(d);
      if (a === -1 && !applied) {
        freeShipping = true;
        applied = d;
      } else if (a > best) {
        best = a;
        applied = d;
        freeShipping = false;
      }
    }
  }
  let discount = best;

  // Descuento por transferencia, sobre lo que queda
  if (input.payment_method === "transferencia") {
    if (!s.transfer_enabled) errors.push("El pago por transferencia no está habilitado.");
    else if (s.transfer_discount_pct > 0) discount += Math.floor(((subtotal - discount) * s.transfer_discount_pct) / 100);
  }

  // Envío
  let shipping = 0;
  let shippingOk = true;
  let eta = "";
  let service = "";
  const freeByAmount = s.free_shipping_over > 0 && subtotal >= s.free_shipping_over;
  if (input.delivery === "retiro") {
    if (!s.pickup_enabled) errors.push("El retiro en persona no está habilitado.");
  } else if (input.province) {
    const rate = data.rate;
    if (!rate || rate.province !== input.province || !rate.enabled) {
      shippingOk = false;
      errors.push("Todavía no hacemos envíos a esa provincia. Escribinos y lo coordinamos.");
    } else {
      shipping = rate.price;
      eta = rate.eta;
      // Si hay cotización del operador para ese código postal y no venció, manda esa.
      const cq = data.carrierQuote;
      if (cq && new Date(cq.expires_at) > data.now && cq.postal_code.toUpperCase() === (input.postal_code ?? "").trim().toUpperCase()) {
        shipping = cq.price;
        eta = cq.eta;
        service = cq.carrier + (cq.service ? ` · ${cq.service}` : "");
      }
      if (freeShipping || freeByAmount) shipping = 0;
    }
  } else {
    shippingOk = false;
  }

  return {
    ok: errors.length === 0,
    errors,
    lines,
    subtotal,
    discount,
    discount_id: applied?.id ?? null,
    discount_name: applied?.name ?? null,
    discount_code: coupon ? code : null,
    shipping,
    shipping_known: shippingOk || input.delivery === "retiro",
    free_shipping: freeShipping || freeByAmount,
    eta,
    shipping_service: service,
    total: Math.max(subtotal - discount, 0) + shipping,
  };
}
