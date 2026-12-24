import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { adminOrNull } from "./admin";
import { STORE_TAG } from "./data";
import { StoreError } from "./tienda/db";

type User = { uid: string; email: string };

// Envoltorio de las rutas del panel: exige administrador y traduce errores conocidos a mensajes.
export function adminRoute<C>(handler: (req: Request, user: User, ctx: C) => Promise<unknown>) {
  return async (req: Request, ctx: C) => {
    const user = await adminOrNull();
    if (!user) return NextResponse.json({ error: "Sin permiso." }, { status: 403 });
    try {
      const out = await handler(req, user, ctx);
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof StoreError) return NextResponse.json({ error: e.message }, { status: 400 });
      console.error("panel", (e as Error).message);
      return NextResponse.json({ error: (e as Error).message || "No se pudo guardar." }, { status: 500 });
    }
  };
}

// Después de un cambio que se ve en la tienda, la refresca al instante.
export function refreshStoreNow() {
  revalidateTag(STORE_TAG);
  revalidatePath("/", "layout");
}

export const num = (v: unknown) => (typeof v === "number" ? v : Number(String(v ?? "").replace(/\D/g, "")));
export const str = (v: unknown, max = 200) => String(v ?? "").slice(0, max);
