import { adminRoute, refreshStoreNow } from "@/lib/admin-api";
import { deletePhotos, uploadPhoto } from "@/lib/fotos";
import { StoreError, readSettings, saveSettings } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";

export const PUT = adminRoute(async (req) => {
  const b = await req.json().catch(() => ({}));
  // La portada se cambia solo subiendo una foto; desde acá únicamente se puede quitar.
  const clearHero = b.hero_image === "";
  const before = clearHero ? (await readSettings()).hero_image : "";
  if (!clearHero) delete b.hero_image;
  await saveSettings(b);
  if (clearHero) await deletePhotos([before]);
  refreshStoreNow();
});

// Foto de portada del inicio.
export const POST = adminRoute(async (req) => {
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new StoreError("Falta la foto.");
  const before = (await readSettings()).hero_image;
  const url = await uploadPhoto(file, "portada");
  await saveSettings({ hero_image: url });
  await deletePhotos([before]);
  refreshStoreNow();
  return { path: url };
});
