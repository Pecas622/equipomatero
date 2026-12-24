import { Discounts } from "@/components/admin/Discounts";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { listDiscounts } from "@/lib/tienda/db";

export default async function Promociones() {
  await requireAdmin();
  const data = await listDiscounts();
  return (
    <>
      <PageTitle title="Promociones y cupones" />
      <Discounts initial={data} />
    </>
  );
}
