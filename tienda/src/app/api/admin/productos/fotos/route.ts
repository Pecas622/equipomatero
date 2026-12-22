import { adminRoute, refreshStoreNow, str } from "@/lib/admin-api";
import { deletePhotos, uploadPhoto } from "@/lib/fotos";
import { StoreError, addProductImage, productById, removeProductImage, reorderProductImages } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";

export const POST = adminRoute(async (req) => {
  const form = await req.formData();
  const productId = str(form.get("productId"), 40);
  const file = form.get("file");
  if (!(file instanceof File)) throw new StoreError("Falta la foto.");
  const product = await productById(productId);
  if (!product) throw new StoreError("El producto ya no existe.");
  const url = await uploadPhoto(file, productId);
  try {
    const img = await addProductImage(productId, url, product.name);
    refreshStoreNow();
    return img;
  } catch (e) {
    await deletePhotos([url]);
    throw e;
  }
});

export const PATCH = adminRoute(async (req) => {
  const b = await req.json().catch(() => ({}));
  await reorderProductImages(str(b.productId, 40), Array.isArray(b.ids) ? b.ids.map((x: unknown) => str(x, 40)) : []);
  refreshStoreNow();
});

export const DELETE = adminRoute(async (req) => {
  const b = await req.json().catch(() => ({}));
  const path = await removeProductImage(str(b.productId, 40), str(b.imageId, 40));
  await deletePhotos([path]);
  refreshStoreNow();
});
