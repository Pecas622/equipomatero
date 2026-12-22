"use client";

// Achica la foto en el navegador (máx. 1600 px, WebP) antes de subirla: carga más rápido en la tienda.
export async function compressImage(file: File, maxSide = 1600, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
  return blob ?? file;
}

// Sube una foto a una ruta del panel y devuelve su respuesta JSON.
export async function uploadImage<T>(file: File, url: string, fields: Record<string, string> = {}): Promise<T> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Usá fotos JPG, PNG o WebP.");
  const blob = await compressImage(file);
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, v));
  form.append("file", new File([blob], "foto.webp", { type: blob.type || "image/webp" }));
  const res = await fetch(url, { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "No se pudo subir la foto.");
  return data as T;
}

// Llamada JSON a una ruta del panel. Tira un Error con el mensaje del servidor si falla.
export async function adminFetch<T = unknown>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, { method, headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "No se pudo guardar.");
  return data as T;
}
