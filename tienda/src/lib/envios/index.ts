// Envíos con operador logístico. Se usan solo en el servidor.
//
// Modos (se elige en /admin/ajustes, campo shipping_mode):
// - "tabla": precio fijo por provincia (tabla shipping_rates, editable en /admin/envios).
// - "andreani" / "correo-argentino": se cotiza contra la API del operador con el código postal del comprador.
//   La cotización se guarda en shipping_quotes y la base la vuelve a validar al crear el pedido.
//   Si el operador no responde, se cae a la tarifa por provincia para no frenar la venta.
//
// Desde el panel, cada pedido puede generar su envío en el operador (número de seguimiento y etiqueta).
// Las credenciales van en variables de entorno (ver DEPLOY.md).

import { andreani } from "./andreani";
import { correoArgentino } from "./correo-argentino";
import type { ShippingProvider } from "./types";

export type { Parcel, ShipmentInput, ShipmentResult, ShippingProvider, ShippingQuote, TrackingEvent } from "./types";

export const PROVIDERS: Record<"andreani" | "correo-argentino", ShippingProvider> = {
  andreani,
  "correo-argentino": correoArgentino,
};

export function providerFor(mode: string | null | undefined): ShippingProvider | null {
  if (mode === "andreani" || mode === "correo-argentino") return PROVIDERS[mode];
  return null;
}

export function providerByCarrier(carrier: string): ShippingProvider | null {
  return Object.values(PROVIDERS).find((p) => p.label === carrier) ?? null;
}

export { CARRIERS } from "./carriers";

export function trackingLink(carrier: string, code: string) {
  if (!code) return "";
  return providerByCarrier(carrier)?.trackingUrl(code) ?? "";
}

export function carrierStatus() {
  return Object.values(PROVIDERS).map((p) => ({ id: p.id, label: p.label, configured: p.configured(), env: p.envVars }));
}
