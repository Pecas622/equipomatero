import { SettingsForm } from "@/components/admin/SettingsForm";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { photosEnabled } from "@/lib/fotos";
import { readSettings } from "@/lib/tienda/db";
import { mpEnabled } from "@/lib/mercadopago";

export default async function Ajustes() {
  await requireAdmin();
  const s = await readSettings();
  return (
    <>
      <PageTitle title="Ajustes de la tienda" />
      <SettingsForm settings={s} photos={photosEnabled()} mp={mpEnabled()} webhookSecret={Boolean(process.env.MP_WEBHOOK_SECRET)} pixel={Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID)} />
    </>
  );
}
