// Píxel de Meta (opcional). Se activa con NEXT_PUBLIC_META_PIXEL_ID.
export function track(event: string, params?: Record<string, unknown>) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") window.fbq("track", event, params);
}
