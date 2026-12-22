import { NextResponse } from "next/server";
import { providerByCarrier } from "@/lib/envios";
import { adminOrNull } from "@/lib/admin";
import { orderById } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";

// Descarga la etiqueta del operador con las credenciales del servidor (el navegador no las tiene).
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!(await adminOrNull())) return NextResponse.json({ error: "Sin permiso." }, { status: 403 });
  const o = await orderById(params.id);
  if (!o?.tracking_code) return NextResponse.json({ error: "Sin envío generado." }, { status: 404 });
  const provider = providerByCarrier(o.carrier);
  if (provider?.downloadLabel && provider.configured()) {
    try {
      const pdf = await provider.downloadLabel(o.tracking_code);
      return new NextResponse(pdf, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="etiqueta-${o.number}.pdf"` } });
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 502 });
    }
  }
  if (o.shipping_label_url) return NextResponse.redirect(o.shipping_label_url);
  return NextResponse.json({ error: "Este operador no tiene etiqueta descargable." }, { status: 404 });
}
