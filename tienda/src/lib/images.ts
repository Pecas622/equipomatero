// Las fotos se guardan en Vercel Blob con su dirección completa (https://...). Las rutas que empiezan con "/"
// son archivos de /public (productos de prueba).
export function imageUrl(path: string | null | undefined) {
  if (!path) return null;
  if (path.startsWith("/") || path.startsWith("https://")) return path;
  return null;
}
