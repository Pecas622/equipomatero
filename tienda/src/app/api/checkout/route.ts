import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { sanitize, validateCheckout } from "@/lib/checkout";
import { STORE_TAG, siteUrl } from "@/lib/data";
import { DEMO_NOTICE, isDemo } from "@/lib/demo";
import { createPreference, mpEnabled } from "@/lib/mercadopago";
import { StoreError, createOrder, setPreferenceId } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (isDemo()) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });

  const form = sanitize(body.customer);
  const errors = validateCheckout(form);
  if (Object.keys(errors).length) return NextResponse.json({ error: Object.values(errors)[0], fields: errors }, { status: 400 });

  if (form.payment_method === "mercadopago" && !mpEnabled()) {
    return NextResponse.json({ error: "El pago con Mercado Pago todavía no está activo. Elegí transferencia o escribinos por WhatsApp." }, { status: 503 });
  }

  const items = Array.isArray(body.items)
    ? body.items.slice(0, 30).map((i: { variant_id?: unknown; quantity?: unknown }) => ({ variant_id: String(i?.variant_id ?? ""), quantity: Number(i?.quantity) || 0 }))
    : [];

  // Precios, stock, descuento y envío los recalcula el servidor: lo que manda el navegador es solo qué talle y cuántos.
  let order: Awaited<ReturnType<typeof createOrder>>;
  try {
    order = await createOrder(
      items,
      form,
      typeof body.code === "string" ? body.code.slice(0, 30) : null,
      typeof body.shipping_quote_id === "string" ? body.shipping_quote_id.slice(0, 40) : null,
    );
  } catch (e) {
    const known = e instanceof StoreError;
    if (!known) console.error("crear pedido", (e as Error).message);
    return NextResponse.json({ error: known ? e.message : "No pudimos crear el pedido. Probá de nuevo." }, { status: known ? 409 : 500 });
  }
  revalidateTag(STORE_TAG); // cambió el stock

  if (form.payment_method === "transferencia") {
    return NextResponse.json({ redirect: `/pedido/${order.token}`, order });
  }

  try {
    const pref = await createPreference({
      orderId: order.id,
      orderNumber: order.number,
      token: order.token,
      total: order.total,
      email: form.email.trim(),
      name: form.name.trim(),
      siteUrl: siteUrl(),
    });
    await setPreferenceId(order.id, pref.id);
    return NextResponse.json({ redirect: pref.init_point, order });
  } catch (e) {
    console.error("mercadopago preference", (e as Error).message);
    // El pedido queda pendiente y el stock reservado hasta que venza; la página del pedido deja reintentar.
    return NextResponse.json({ redirect: `/pedido/${order.token}?pago=error`, order });
  }
}
