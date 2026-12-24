import { NextResponse } from "next/server";
import { getSettings } from "@/lib/data";
import { providerByCarrier } from "@/lib/envios";
import { originFor, parcelFor } from "@/lib/quote-server";
import { adminOrNull } from "@/lib/admin";
import { orderById, setShipment } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";

// Genera el envío del pedido en el operador (Andreani o Correo Argentino) y guarda seguimiento y etiqueta.
export async function POST(req: Request) {
  const user = await adminOrNull();
  if (!user) return NextResponse.json({ error: "Sin permiso." }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const provider = providerByCarrier(String(body.carrier ?? ""));
  if (!provider || !provider.configured()) return NextResponse.json({ error: "Ese operador no está configurado." }, { status: 400 });

  const o = await orderById(String(body.order_id ?? ""));
  if (!o) return NextResponse.json({ error: "Pedido inexistente." }, { status: 404 });
  if (o.status === "cancelado" || o.delivery !== "envio") return NextResponse.json({ error: "Este pedido no lleva envío." }, { status: 400 });
  if (o.tracking_code) return NextResponse.json({ error: "Este pedido ya tiene envío generado." }, { status: 409 });

  const s = await getSettings();
  if (!s.origin_postal_code || !s.origin_street) return NextResponse.json({ error: "Falta la dirección de despacho en Ajustes." }, { status: 400 });
  const units = o.items.reduce((n, i) => n + i.quantity, 0);

  try {
    const r = await provider.createShipment({
      orderId: o.id, orderNumber: o.number, name: o.customer_name, email: o.email, phone: o.phone, address: o.address, city: o.city,
      province: o.province, postalCode: o.postal_code, parcel: parcelFor(s, units, o.subtotal - o.discount), origin: originFor(s),
    });
    await setShipment(o.id, provider.label, r.tracking, r.labelUrl ?? "", user.email || user.uid);
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
