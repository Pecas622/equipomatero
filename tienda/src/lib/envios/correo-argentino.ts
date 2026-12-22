import { http, splitAddress, type ShippingProvider } from "./types";

// Correo Argentino, API MiCorreo (necesita cuenta MiCorreo con acceso a la API). Variables:
// CORREO_AR_USER, CORREO_AR_PASSWORD, CORREO_AR_CUSTOMER_ID
// CORREO_AR_ENV = "produccion" | "pruebas" (por defecto pruebas)
// Rutas: POST /token (Basic), POST /rates, POST /shipping/import. La etiqueta se imprime desde el panel de MiCorreo
// y el seguimiento público se hace con el número que asigna el Correo.

const base = () =>
  process.env.CORREO_AR_ENV === "produccion" ? "https://api.correoargentino.com.ar/micorreo/v1" : "https://apitest.correoargentino.com.ar/micorreo/v1";

let cached: { token: string; until: number } | null = null;

async function token() {
  if (cached && cached.until > Date.now()) return cached.token;
  const basic = Buffer.from(`${process.env.CORREO_AR_USER}:${process.env.CORREO_AR_PASSWORD}`).toString("base64");
  const { data } = await http<{ token?: string; expires?: string }>(`${base()}/token`, { method: "POST", headers: { Authorization: `Basic ${basic}` } }, "Correo Argentino (token)");
  if (!data?.token) throw new Error("Correo Argentino no devolvió el token de acceso.");
  const until = data.expires ? Date.parse(data.expires) - 60_000 : Date.now() + 1000 * 60 * 30;
  cached = { token: data.token, until: Number.isFinite(until) ? until : Date.now() + 1000 * 60 * 30 };
  return cached.token;
}

const authed = async () => ({ Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" });

// Códigos de provincia que usa el Correo
const PROVINCE_CODE: Record<string, string> = {
  "Ciudad Autónoma de Buenos Aires": "C", "Buenos Aires": "B", Catamarca: "K", Chaco: "H", Chubut: "U", Córdoba: "X", Corrientes: "W",
  "Entre Ríos": "E", Formosa: "P", Jujuy: "Y", "La Pampa": "L", "La Rioja": "F", Mendoza: "M", Misiones: "N", Neuquén: "Q", "Río Negro": "R",
  Salta: "A", "San Juan": "J", "San Luis": "D", "Santa Cruz": "Z", "Santa Fe": "S", "Santiago del Estero": "G", "Tierra del Fuego": "V", Tucumán: "T",
};

export const correoArgentino: ShippingProvider = {
  id: "correo-argentino",
  label: "Correo Argentino",
  envVars: ["CORREO_AR_USER", "CORREO_AR_PASSWORD", "CORREO_AR_CUSTOMER_ID", "CORREO_AR_ENV"],
  configured: () => Boolean(process.env.CORREO_AR_USER && process.env.CORREO_AR_PASSWORD && process.env.CORREO_AR_CUSTOMER_ID),

  async quote({ postalCode, parcel, origin }) {
    const { data } = await http<{ rates?: { deliveredType: string; productName: string; price: number; deliveryTimeMin?: string; deliveryTimeMax?: string }[] }>(
      `${base()}/rates`,
      {
        method: "POST",
        headers: await authed(),
        body: JSON.stringify({
          customerId: process.env.CORREO_AR_CUSTOMER_ID,
          postalCodeOrigin: origin.postalCode.replace(/\D/g, ""),
          postalCodeDestination: postalCode.replace(/\D/g, ""),
          deliveredType: "D",
          dimensions: { weight: parcel.weightG * parcel.units, height: parcel.heightCm * parcel.units, width: parcel.widthCm, length: parcel.lengthCm },
        }),
      },
      "Correo Argentino (tarifas)",
    );
    const best = (data?.rates ?? []).filter((r) => r.deliveredType === "D" && r.price > 0).sort((a, b) => a.price - b.price)[0];
    if (!best) throw new Error("Correo Argentino no devolvió una tarifa a domicilio para ese código postal.");
    const eta = best.deliveryTimeMin && best.deliveryTimeMax ? `${best.deliveryTimeMin} a ${best.deliveryTimeMax} días hábiles` : "";
    return { price: Math.ceil(best.price), eta, service: best.productName || "Correo Argentino a domicilio" };
  },

  async createShipment(s) {
    const dest = splitAddress(s.address);
    const ext = `WCOAST-${s.orderNumber}`;
    await http(
      `${base()}/shipping/import`,
      {
        method: "POST",
        headers: await authed(),
        body: JSON.stringify({
          customerId: process.env.CORREO_AR_CUSTOMER_ID,
          extOrderId: ext,
          orderNumber: String(s.orderNumber),
          sender: {
            name: s.origin.senderName, email: s.origin.email, phone: s.origin.phone,
            originAddress: { streetName: s.origin.street, streetNumber: s.origin.number, city: s.origin.city, provinceCode: PROVINCE_CODE[s.origin.province] ?? "M", postalCode: s.origin.postalCode },
          },
          recipient: { name: s.name, email: s.email, cellPhone: s.phone },
          shipping: {
            deliveryType: "D",
            productType: "CP",
            declaredValue: s.parcel.declaredValue,
            weight: s.parcel.weightG * s.parcel.units,
            height: s.parcel.heightCm * s.parcel.units,
            width: s.parcel.widthCm,
            length: s.parcel.lengthCm,
            address: { streetName: dest.street, streetNumber: dest.number, floor: "", apartment: dest.extra, city: s.city, provinceCode: PROVINCE_CODE[s.province] ?? "", postalCode: s.postalCode },
          },
        }),
      },
      "Correo Argentino (alta de envío)",
    );
    // MiCorreo asigna el número de seguimiento al imprimir la etiqueta en su panel: se guarda la referencia del pedido.
    return { tracking: ext, labelUrl: "https://www.correoargentino.com.ar/MiCorreo/public/", service: "Correo Argentino a domicilio" };
  },

  async tracking() {
    return [];
  },

  trackingUrl: (code) => (code.startsWith("WCOAST-") ? "" : `https://www.correoargentino.com.ar/formularios/e-commerce?id=${encodeURIComponent(code)}`),
};
