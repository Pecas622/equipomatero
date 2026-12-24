import { afterEach, describe, expect, it, vi } from "vitest";
import { andreani } from "./andreani";
import { correoArgentino } from "./correo-argentino";
import { splitAddress } from "./types";

const parcel = { weightG: 400, heightCm: 5, widthCm: 25, lengthCm: 30, declaredValue: 59000, units: 2 };
const origin = { postalCode: "5500", street: "Calle", number: "1", city: "Mendoza", province: "Mendoza", senderName: "Equipo Matero", senderTaxId: "20123456789", email: "a@b.com", phone: "2610000000" };

function mockFetch(responses: { match: RegExp; status?: number; body: unknown; headers?: Record<string, string> }[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const r = responses.find((x) => x.match.test(url));
    if (!r) throw new Error("sin mock para " + url);
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200, headers: r.headers });
  });
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("dirección", () => {
  it("separa calle y número", () => {
    expect(splitAddress("San Martín 1234 piso 2")).toEqual({ street: "San Martín", number: "1234", extra: "piso 2" });
    expect(splitAddress("Barrio Los Álamos")).toEqual({ street: "Barrio Los Álamos", number: "S/N", extra: "" });
  });
});

describe("Andreani", () => {
  it("se considera configurado solo con todas las credenciales", () => {
    expect(andreani.configured()).toBe(false);
  });

  it("cotiza y genera el envío con el token del login", async () => {
    vi.stubEnv("ANDREANI_USER", "u");
    vi.stubEnv("ANDREANI_PASSWORD", "p");
    vi.stubEnv("ANDREANI_CONTRACT", "400006709");
    vi.stubEnv("ANDREANI_CLIENT", "CL0003750");
    const calls = mockFetch([
      { match: /\/login$/, body: {}, headers: { "x-authorization-token": "TOK" } },
      { match: /\/v1\/tarifas/, body: { tarifaConIva: { total: "8450.5" } } },
      { match: /\/v2\/ordenes-de-envio$/, body: { bultos: [{ numeroDeEnvio: "360000123", linking: [{ meta: "Etiqueta", contenido: "https://x/etiqueta" }] }] } },
    ]);
    const q = await andreani.quote({ postalCode: "5501", parcel, origin });
    expect(q.price).toBe(8451);
    const tarifa = calls.find((c) => c.url.includes("tarifas"))!;
    expect(tarifa.url).toContain("cpDestino=5501");
    expect(tarifa.url).toContain("bultos%5B0%5D%5Bkilos%5D=0.8");
    expect((tarifa.init.headers as Record<string, string>)["x-authorization-token"]).toBe("TOK");

    const s = await andreani.createShipment({ orderId: "o", orderNumber: 1001, name: "Ana Pérez", email: "a@b.com", phone: "261", address: "San Martín 123", city: "Godoy Cruz", province: "Mendoza", postalCode: "5501", parcel, origin });
    expect(s).toMatchObject({ tracking: "360000123", labelUrl: "https://x/etiqueta" });
    const body = JSON.parse(String(calls.at(-1)!.init.body));
    expect(body.destino.postal).toMatchObject({ calle: "San Martín", numero: "123", codigoPostal: "5501" });
  });
});

describe("Correo Argentino", () => {
  it("elige la tarifa a domicilio más barata", async () => {
    vi.stubEnv("CORREO_AR_USER", "u");
    vi.stubEnv("CORREO_AR_PASSWORD", "p");
    vi.stubEnv("CORREO_AR_CUSTOMER_ID", "0001");
    mockFetch([
      { match: /\/token$/, body: { token: "JWT", expires: new Date(Date.now() + 3600_000).toISOString() } },
      { match: /\/rates$/, body: { rates: [
        { deliveredType: "S", productName: "Sucursal", price: 5000 },
        { deliveredType: "D", productName: "Expreso", price: 12000, deliveryTimeMin: "1", deliveryTimeMax: "2" },
        { deliveredType: "D", productName: "Clásico", price: 9000, deliveryTimeMin: "3", deliveryTimeMax: "6" },
      ] } },
    ]);
    const q = await correoArgentino.quote({ postalCode: "5501", parcel, origin });
    expect(q).toEqual({ price: 9000, eta: "3 a 6 días hábiles", service: "Clásico" });
  });

  it("avisa claro si el operador falla", async () => {
    vi.stubEnv("CORREO_AR_USER", "u");
    vi.stubEnv("CORREO_AR_PASSWORD", "p");
    vi.stubEnv("CORREO_AR_CUSTOMER_ID", "0001");
    mockFetch([
      { match: /\/token$/, body: { token: "JWT" } },
      { match: /\/rates$/, status: 400, body: { message: "Código postal inválido" } },
    ]);
    await expect(correoArgentino.quote({ postalCode: "9999", parcel, origin })).rejects.toThrow("Código postal inválido");
  });
});
