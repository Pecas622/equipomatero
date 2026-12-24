import { ShippingRates } from "@/components/admin/ShippingRates";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { readRates, readSettings } from "@/lib/tienda/db";
import { carrierStatus } from "@/lib/envios";

export default async function Envios() {
  await requireAdmin();
  const [data, s] = await Promise.all([readRates(), readSettings()]);
  return (
    <>
      <PageTitle title="Envíos" />
      <ShippingRates rates={data} mode={s.shipping_mode} freeOver={s.free_shipping_over} carriers={carrierStatus()} />
    </>
  );
}
