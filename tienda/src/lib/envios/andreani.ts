import { http, splitAddress, type ShippingProvider } from "./types";

// Andreani API (necesita contrato con Andreani). Variables:
// ANDREANI_USER, ANDREANI_PASSWORD, ANDREANI_CONTRACT, ANDREANI_CLIENT (código de cliente)
// ANDREANI_ENV = "produccion" | "pruebas" (por defecto pruebas)
// Rutas según la documentación de Andreani (developers.andreani.com): login, /v1/tarifas, /v2/ordenes-de-envio,
// /v2/ordenes-de-envio/{numero}/etiquetas y /v2/envios/{numero}/trazas. Verificarlas con el contrato en mano.

const base = () => (process.env.ANDREANI_ENV === "produccion" ? "https://apis.andreani.com" : "https://apisqa.andreani.com");

let cached: { token: string; until: number } | null = null;

async function token() {
  if (cached && cached.until > Date.now()) return cached.token;
  const basic = Buffer.from(`${process.env.ANDREANI_USER}:${process.env.ANDREANI_PASSWORD}`).toString("base64");
  const { headers, data } = await http<{ token?: string }>(`${base()}/login`, { headers: { Authorization: `Basic ${basic}` } }, "Andreani (login)");
  const t = headers.get("x-authorization-token") ?? data?.token;
  if (!t) throw new Error("Andreani no devolvió el token de acceso.");
  cached = { token: t, until: Date.now() + 1000 * 60 * 60 * 6 };
  return t;
}

const authed = async () => ({ "x-authorization-token": await token(), "Content-Type": "application/json" });

export const andreani: ShippingProvider = {
  id: "andreani",
  label: "Andreani",
  envVars: ["ANDREANI_USER", "ANDREANI_PASSWORD", "ANDREANI_CONTRACT", "ANDREANI_CLIENT", "ANDREANI_ENV"],
  configured: () => Boolean(process.env.ANDREANI_USER && process.env.ANDREANI_PASSWORD && process.env.ANDREANI_CONTRACT && process.env.ANDREANI_CLIENT),

  async quote({ postalCode, parcel, origin }) {
    const volume = parcel.heightCm * parcel.widthCm * parcel.lengthCm * parcel.units;
    const q = new URLSearchParams({
      cpDestino: postalCode.replace(/\D/g, ""),
      contrato: process.env.ANDREANI_CONTRACT!,
      cliente: process.env.ANDREANI_CLIENT!,
      "bultos[0][valorDeclarado]": String(parcel.declaredValue),
      "bultos[0][volumen]": String(volume),
      "bultos[0][kilos]": String(Math.max(0.1, (parcel.weightG * parcel.units) / 1000)),
    });
    if (origin.postalCode) q.set("cpOrigen", origin.postalCode.replace(/\D/g, ""));
    const { data } = await http<{ tarifaConIva?: { total?: string | number } }>(`${base()}/v1/tarifas?${q}`, { headers: await authed() }, "Andreani (tarifas)");
    const total = Number(data?.tarifaConIva?.total);
    if (!Number.isFinite(total) || total <= 0) throw new Error("Andreani no devolvió una tarifa para ese código postal.");
    return { price: Math.ceil(total), eta: "", service: "Andreani a domicilio" };
  },

  async createShipment(s) {
    const dest = splitAddress(s.address);
    const body = {
      contrato: process.env.ANDREANI_CONTRACT,
      idPedido: `WCOAST-${s.orderNumber}`,
      origen: { postal: { codigoPostal: s.origin.postalCode, calle: s.origin.street, numero: s.origin.number, localidad: s.origin.city, region: s.origin.province, pais: "Argentina" } },
      destino: { postal: { codigoPostal: s.postalCode, calle: dest.street, numero: dest.number, localidad: s.city, region: s.province, pais: "Argentina", componentesDeDireccion: dest.extra ? [{ meta: "observaciones", contenido: dest.extra }] : [] } },
      remitente: { nombreCompleto: s.origin.senderName, email: s.origin.email, documentoTipo: "CUIT", documentoNumero: s.origin.senderTaxId, telefonos: s.origin.phone ? [{ tipo: 1, numero: s.origin.phone }] : [] },
      destinatario: [{ nombreCompleto: s.name, email: s.email, documentoTipo: "DNI", documentoNumero: "", telefonos: [{ tipo: 2, numero: s.phone }] }],
      productoAEntregar: "Indumentaria",
      bultos: [
        {
          kilos: Math.max(0.1, (s.parcel.weightG * s.parcel.units) / 1000),
          largoCm: s.parcel.lengthCm,
          altoCm: s.parcel.heightCm * s.parcel.units,
          anchoCm: s.parcel.widthCm,
          volumenCm: s.parcel.lengthCm * s.parcel.widthCm * s.parcel.heightCm * s.parcel.units,
          valorDeclaradoConImpuestos: s.parcel.declaredValue,
          referencias: [{ meta: "idCliente", contenido: `WCOAST-${s.orderNumber}` }],
        },
      ],
    };
    const { data } = await http<{ bultos?: { numeroDeEnvio?: string; linking?: { meta: string; contenido: string }[] }[] }>(
      `${base()}/v2/ordenes-de-envio`,
      { method: "POST", headers: await authed(), body: JSON.stringify(body) },
      "Andreani (orden de envío)",
    );
    const bulto = data?.bultos?.[0];
    if (!bulto?.numeroDeEnvio) throw new Error("Andreani no devolvió el número de envío.");
    const label = bulto.linking?.find((l) => /etiqueta/i.test(l.meta))?.contenido ?? "";
    return { tracking: bulto.numeroDeEnvio, labelUrl: label, service: "Andreani a domicilio" };
  },

  async tracking(code) {
    const { data } = await http<{ eventos?: { Fecha?: string; fecha?: string; Estado?: string; estado?: string; Sucursal?: string; sucursal?: string }[] }>(
      `${base()}/v2/envios/${encodeURIComponent(code)}/trazas`,
      { headers: await authed() },
      "Andreani (seguimiento)",
    );
    return (data?.eventos ?? []).map((e) => ({ date: e.Fecha ?? e.fecha ?? "", status: e.Estado ?? e.estado ?? "", place: e.Sucursal ?? e.sucursal ?? "" }));
  },

  async downloadLabel(code) {
    const res = await fetch(`${base()}/v2/ordenes-de-envio/${encodeURIComponent(code)}/etiquetas`, { headers: { "x-authorization-token": await token() }, cache: "no-store" });
    if (!res.ok) throw new Error(`Andreani (etiqueta) respondió ${res.status}`);
    return res.arrayBuffer();
  },

  trackingUrl: (code) => `https://www.andreani.com/envio/${encodeURIComponent(code)}`,
};
