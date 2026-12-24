import { createHmac, timingSafeEqual } from "node:crypto";

// Mercado Pago Checkout Pro. Variables: MP_ACCESS_TOKEN y MP_WEBHOOK_SECRET (ver DEPLOY.md).
const API = "https://api.mercadopago.com";

export const mpEnabled = () => Boolean(process.env.MP_ACCESS_TOKEN);

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { message?: string })?.message || `Mercado Pago respondió ${res.status}`);
  return body as T;
}

export type PreferenceInput = {
  orderId: string;
  orderNumber: number;
  token: string;
  total: number;
  email: string;
  name: string;
  siteUrl: string;
};

// Se cobra el total que calculó la base (con descuento y envío), en una sola línea.
export function buildPreference(o: PreferenceInput) {
  const back = `${o.siteUrl}/pedido/${o.token}`;
  return {
    items: [{ id: o.orderId, title: `Equipo Matero · Pedido #${o.orderNumber}`, quantity: 1, unit_price: o.total, currency_id: "ARS" }],
    payer: { email: o.email, name: o.name },
    external_reference: o.orderId,
    metadata: { order_id: o.orderId },
    back_urls: { success: back, pending: back, failure: back },
    auto_return: "approved",
    notification_url: `${o.siteUrl}/api/mp/webhook`,
    statement_descriptor: "EQUIPOMATERO",
    expires: true,
    expiration_date_to: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
  };
}

export function createPreference(o: PreferenceInput) {
  return call<{ id: string; init_point: string }>("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify(buildPreference(o)),
    headers: { "X-Idempotency-Key": o.orderId },
  });
}

export type MpPayment = { id: number; status: string; transaction_amount: number; currency_id: string; external_reference: string | null };

export function getPayment(id: string) {
  return call<MpPayment>(`/v1/payments/${encodeURIComponent(id)}`);
}

// Firma x-signature: "ts=...,v1=..." sobre "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"
export function verifySignature(args: { signature: string | null; requestId: string | null; dataId: string; secret: string }) {
  if (!args.signature) return false;
  const parts = Object.fromEntries(args.signature.split(",").map((kv) => kv.trim().split("=", 2) as [string, string]));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${args.dataId.toLowerCase()};${args.requestId ? `request-id:${args.requestId};` : ""}ts:${parts.ts};`;
  const expected = createHmac("sha256", args.secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
