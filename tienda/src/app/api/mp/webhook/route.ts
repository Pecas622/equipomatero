import { NextResponse } from "next/server";
import { getPayment, mpEnabled, verifySignature } from "@/lib/mercadopago";
import { StoreError, applyPayment } from "@/lib/tienda/db";

export const dynamic = "force-dynamic";
const ORDER_ID = /^[A-Za-z0-9]{1,40}$/;

// Aviso de Mercado Pago. No se cree lo que dice el aviso: se valida la firma y se consulta el pago a la API.
export async function POST(req: Request) {
  if (!mpEnabled()) return NextResponse.json({ ignored: true });
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const topic = body?.type ?? body?.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const dataId = String(url.searchParams.get("data.id") ?? body?.data?.id ?? url.searchParams.get("id") ?? "");
  if (topic !== "payment" || !/^\d{1,20}$/.test(dataId)) return NextResponse.json({ ignored: true });

  const secret = process.env.MP_WEBHOOK_SECRET;
  if (secret && !verifySignature({ signature: req.headers.get("x-signature"), requestId: req.headers.get("x-request-id"), dataId, secret })) {
    return NextResponse.json({ error: "Firma inválida." }, { status: 401 });
  }

  try {
    const payment = await getPayment(dataId);
    const orderId = payment.external_reference;
    if (!orderId || !ORDER_ID.test(orderId) || payment.currency_id !== "ARS") return NextResponse.json({ ignored: true });
    return NextResponse.json(await applyPayment(orderId, String(payment.id), payment.status, payment.transaction_amount));
  } catch (e) {
    if (e instanceof StoreError) return NextResponse.json({ error: e.message });
    console.error("webhook", (e as Error).message);
    return NextResponse.json({ error: "Error al procesar el aviso." }, { status: 500 });
  }
}

export function GET() {
  return NextResponse.json({ ok: true });
}
