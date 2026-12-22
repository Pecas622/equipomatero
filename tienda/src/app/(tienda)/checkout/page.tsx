import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
import { getSettings, getShippingRates } from "@/lib/data";
import { mpEnabled } from "@/lib/mercadopago";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Checkout() {
  const [s, rates] = await Promise.all([getSettings(), getShippingRates()]);
  return (
    <CheckoutForm
      mp={mpEnabled()}
      transfer={s.transfer_enabled}
      transferPct={s.transfer_discount_pct}
      pickup={s.pickup_enabled ? s.pickup_address : null}
      provinces={rates.filter((r) => r.enabled).map((r) => r.province)}
      carrierMode={s.shipping_mode !== "tabla"}
      whatsapp={s.whatsapp}
    />
  );
}
