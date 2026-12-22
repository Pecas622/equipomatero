import { providerFor, type Parcel } from "./envios";
import { quoteCart, saveCarrierQuote } from "./tienda/db";
import type { Settings } from "./types";

export type QuoteRequest = {
  items: { variant_id: string; quantity: number }[];
  code: string | null;
  province: string | null;
  postal_code: string | null;
  delivery: "envio" | "retiro";
  payment_method: "mercadopago" | "transferencia";
};

export function readQuoteRequest(body: Record<string, unknown> | null): QuoteRequest {
  const items = Array.isArray(body?.items)
    ? (body!.items as { variant_id?: unknown; quantity?: unknown }[]).slice(0, 30).map((i) => ({ variant_id: String(i?.variant_id ?? ""), quantity: Number(i?.quantity) || 0 }))
    : [];
  const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  return {
    items,
    code: str(body?.code, 30),
    province: str(body?.province, 60),
    postal_code: str(body?.postal_code, 10),
    delivery: body?.delivery === "retiro" ? "retiro" : "envio",
    payment_method: body?.payment_method === "transferencia" ? "transferencia" : "mercadopago",
  };
}

export function parcelFor(s: Settings, units: number, declaredValue: number): Parcel {
  return { weightG: s.package_weight_g, heightCm: s.package_height_cm, widthCm: s.package_width_cm, lengthCm: s.package_length_cm, declaredValue, units: Math.max(1, units) };
}

export function originFor(s: Settings) {
  return {
    postalCode: s.origin_postal_code, street: s.origin_street, number: s.origin_number, city: s.origin_city, province: s.origin_province,
    senderName: s.sender_name || "WCOAST", senderTaxId: s.sender_tax_id, email: s.email, phone: s.whatsapp,
  };
}

// Si la tienda cotiza con un operador, consulta su API y guarda la cotización para que la base la use.
// Si el operador falla, devuelve null y la base aplica la tarifa por provincia.
export async function carrierQuoteId(req: QuoteRequest, settings: Settings, subtotal: number): Promise<{ id: string | null; error: string | null }> {
  const provider = providerFor(settings.shipping_mode);
  if (!provider || req.delivery !== "envio" || !req.postal_code || !/^[A-Za-z]?\d{4}[A-Za-z]{0,3}$/.test(req.postal_code)) return { id: null, error: null };
  if (!provider.configured() || !settings.origin_postal_code) return { id: null, error: null };
  const units = req.items.reduce((n, i) => n + Math.max(0, i.quantity), 0);
  try {
    const q = await provider.quote({ postalCode: req.postal_code, parcel: parcelFor(settings, units, subtotal), origin: originFor(settings) });
    const id = await saveCarrierQuote({ carrier: provider.label, service: q.service, postal_code: req.postal_code.toUpperCase(), price: q.price, eta: q.eta });
    return { id, error: null };
  } catch (e) {
    console.error("cotización operador", (e as Error).message);
    return { id: null, error: "No pudimos cotizar con el operador; usamos la tarifa estándar." };
  }
}

export async function runQuote(req: QuoteRequest, shippingQuoteId: string | null) {
  try {
    const { discount_id: _id, ...data } = await quoteCart(req, shippingQuoteId);
    return { data, error: null };
  } catch (e) {
    console.error("cotización", (e as Error).message);
    return { data: null, error: e as Error };
  }
}
