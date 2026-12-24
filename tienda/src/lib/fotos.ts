import { del, put } from "@vercel/blob";

// Fotos de productos y portada en Vercel Blob (Firebase cobra por guardar archivos; la base y el login son gratis).
export const photosEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export async function uploadPhoto(file: File, folder: string) {
  if (!photosEnabled()) throw new Error("Todavía no está conectado el almacenamiento de fotos.");
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Usá fotos JPG, PNG o WebP.");
  if (file.size > MAX_PHOTO_BYTES) throw new Error("La foto es muy pesada (máximo 4 MB).");
  const safeFolder = folder.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40) || "fotos";
  const blob = await put(`tienda/${safeFolder}/foto.${ext}`, file, { access: "public", addRandomSuffix: true, contentType: file.type, cacheControlMaxAge: 31536000 });
  return blob.url;
}

export async function deletePhotos(urls: (string | null | undefined)[]) {
  const mine = urls.filter((u): u is string => Boolean(u && /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(u)));
  if (!mine.length || !photosEnabled()) return;
  await del(mine).catch((e) => console.error("borrar fotos", (e as Error).message));
}
