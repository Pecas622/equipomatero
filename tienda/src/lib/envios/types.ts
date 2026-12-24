export type Parcel = { weightG: number; heightCm: number; widthCm: number; lengthCm: number; declaredValue: number; units: number };

export type Origin = { postalCode: string; street: string; number: string; city: string; province: string; senderName: string; senderTaxId: string; email: string; phone: string };

export type ShippingQuote = { price: number; eta: string; service: string };

export type ShipmentInput = {
  orderId: string;
  orderNumber: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  parcel: Parcel;
  origin: Origin;
};

export type ShipmentResult = { tracking: string; labelUrl: string; service: string };
export type TrackingEvent = { date: string; status: string; place: string };

export interface ShippingProvider {
  id: "andreani" | "correo-argentino";
  label: string;
  envVars: string[];
  configured(): boolean;
  quote(input: { postalCode: string; parcel: Parcel; origin: Origin }): Promise<ShippingQuote>;
  createShipment(input: ShipmentInput): Promise<ShipmentResult>;
  tracking(code: string): Promise<TrackingEvent[]>;
  downloadLabel?(code: string): Promise<ArrayBuffer>;
  trackingUrl(code: string): string;
}

// Separa "San Martín 1234 piso 2" en calle y número para los operadores que lo piden aparte.
export function splitAddress(address: string) {
  const m = address.trim().match(/^(.*?)[\s,]+(\d{1,6})\b\s*(.*)$/);
  if (!m) return { street: address.trim(), number: "S/N", extra: "" };
  return { street: m[1].trim(), number: m[2], extra: m[3].trim() };
}

export async function http<T>(url: string, init: RequestInit, label: string): Promise<{ data: T; headers: Headers }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
    const text = await res.text();
    let data: unknown = text;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {}
    if (!res.ok) {
      const msg = (data as { message?: string; detail?: string; title?: string })?.message ?? (data as { detail?: string })?.detail ?? (data as { title?: string })?.title;
      throw new Error(`${label} respondió ${res.status}${msg ? `: ${msg}` : ""}`);
    }
    return { data: data as T, headers: res.headers };
  } finally {
    clearTimeout(t);
  }
}
