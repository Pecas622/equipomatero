import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { optionLabel } from "@/lib/cart";
import { PurchasePixel } from "@/components/PurchasePixel";
import { describeEngraving } from "@/lib/engraving";
import { getSettings, whatsappLink } from "@/lib/data";
import { trackingLink } from "@/lib/envios";
import { getPayment, mpEnabled } from "@/lib/mercadopago";
import { ars } from "@/lib/money";
import { isDemo } from "@/lib/demo";
import { applyPayment, orderByToken } from "@/lib/tienda/db";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false } };
export const dynamic = "force-dynamic";

const STEPS = ["pendiente", "pagado", "preparando", "enviado", "entregado"];
const LABEL: Record<string, string> = { pendiente: "Recibido", pagado: "Pagado", preparando: "Preparando", enviado: "Enviado", entregado: "Entregado", cancelado: "Cancelado" };

const load = orderByToken;

export default async function Pedido({ params, searchParams }: { params: { token: string }; searchParams: Record<string, string | undefined> }) {
  if (isDemo() || !/^[0-9a-f]{36}$/.test(params.token)) notFound();
  let o = await load(params.token);
  if (!o) notFound();

  // Al volver de Mercado Pago se consulta el pago directo a la API (por si el aviso todavía no llegó).
  const paymentId = searchParams.payment_id ?? searchParams.collection_id;
  if (paymentId && /^\d{1,20}$/.test(paymentId) && o.payment_status === "pendiente" && mpEnabled()) {
    try {
      const pay = await getPayment(paymentId);
      if (pay.external_reference === o.id && pay.currency_id === "ARS") {
        await applyPayment(o.id, String(pay.id), pay.status, pay.transaction_amount);
        o = (await load(params.token))!;
      }
    } catch (e) {
      console.error("pedido: consulta de pago", (e as Error).message);
    }
  }

  const s = await getSettings();
  const paid = o.payment_status === "aprobado";
  const cancelled = o.status === "cancelado";
  const retry = !paid && !cancelled && o.payment_method === "mercadopago" && o.mp_preference_id
    ? `https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=${encodeURIComponent(o.mp_preference_id)}`
    : null;
  const wa = whatsappLink(s.whatsapp, `Hola Equipo Matero, te escribo por mi pedido #${o.number}`);
  const track = trackingLink(o.carrier, o.tracking_code);
  const step = STEPS.indexOf(o.status);
  const failed = searchParams.pago === "error" || searchParams.status === "rejected" || searchParams.collection_status === "rejected";

  return (
    <div className="mx-auto max-w-[760px] px-4 pb-24 pt-10 sm:px-6 md:pt-16">
      {paid && <PurchasePixel orderId={o.id} value={o.total} />}
      <p className="text-[13px] font-semibold uppercase text-piedra-600">Pedido #{o.number}</p>
      <h1 className="titulo mt-2 text-[40px] sm:text-[56px]">
        {cancelled ? "Pedido cancelado" : paid ? `¡Gracias, ${o.customer_name.split(" ")[0]}!` : o.payment_method === "transferencia" ? "Falta la transferencia" : failed ? "El pago no se completó" : "Estamos esperando el pago"}
      </h1>
      <p className="mt-3 text-[16px] text-piedra-600">
        {cancelled
          ? "Este pedido se canceló. Si pagaste, escribinos y lo resolvemos."
          : paid
            ? `Recibimos tu pago. Te escribimos a ${o.email} cuando despachemos el pedido.`
            : o.payment_method === "transferencia"
              ? `Reservamos tu pedido. Transferí ${ars(o.total)} y mandanos el comprobante.`
              : "Si ya pagaste, puede demorar unos minutos en confirmarse. Guardá este link para seguir tu pedido."}
      </p>

      {!cancelled && (
        <ol className="mt-8 grid grid-cols-5 gap-1" aria-label="Estado del pedido">
          {STEPS.map((st, i) => (
            <li key={st}>
              <div className={`h-1 rounded-full ${i <= step ? "bg-negro" : "bg-negro/10"}`} />
              <p className={`mt-2 text-[12px] ${i === step ? "font-semibold" : "text-piedra-600"}`}>{LABEL[st]}</p>
            </li>
          ))}
        </ol>
      )}

      {o.payment_method === "transferencia" && !paid && !cancelled && s.transfer_info && (
        <div className="mt-8 rounded-2xl bg-white p-5">
          <p className="text-[15px] font-semibold">Datos para transferir</p>
          <p className="mt-2 whitespace-pre-line text-[15px]">{s.transfer_info}</p>
          <p className="mt-3 text-[14px]">Importe: <b>{ars(o.total)}</b> · Referencia: <b>Pedido #{o.number}</b></p>
          {wa && <a href={wa} target="_blank" rel="noopener" className="btn-negro mt-4">Enviar comprobante por WhatsApp</a>}
        </div>
      )}

      {retry && <a href={retry} className="btn-negro mt-8">Pagar con Mercado Pago</a>}

      {o.tracking_code && (
        <div className="mt-8 rounded-2xl bg-white p-5 text-[15px]">
          <p className="font-semibold">Seguimiento</p>
          <p className="mt-1">{o.carrier} · {o.tracking_code}</p>
          {track && <a href={track} target="_blank" rel="noopener" className="link mt-2 inline-block">Ver dónde está mi envío</a>}
        </div>
      )}

      <div className="mt-10 border-t border-negro/10 pt-6">
        <ul className="space-y-2 text-[15px]">
          {o.items.map((i, k) => (
            <li key={k} className="flex justify-between gap-4">
              <span>
                {i.quantity} × {i.name}{optionLabel(i.size) && <span className="text-piedra-600"> · {i.size}</span>}
                {i.engraving && <span className="mt-0.5 block text-[13px] text-cuero">Grabado: {describeEngraving(i.engraving)}</span>}
              </span>
              <span className="tabular-nums">{ars(i.unit_price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1.5 border-t border-negro/10 pt-4 text-[15px]">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{ars(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between text-verde"><dt>Descuento</dt><dd className="tabular-nums">-{ars(o.discount)}</dd></div>}
          <div className="flex justify-between"><dt>{o.delivery === "retiro" ? "Retiro en Mendoza" : `Envío a ${o.city}, ${o.province}`}</dt><dd className="tabular-nums">{o.shipping ? ars(o.shipping) : "Gratis"}</dd></div>
          <div className="flex justify-between pt-2 text-[18px] font-semibold"><dt>Total</dt><dd className="tabular-nums">{ars(o.total)}</dd></div>
        </dl>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/coleccion" className="btn-borde">Seguir mirando</Link>
        {wa && <a href={wa} target="_blank" rel="noopener" className="btn-borde">¿Dudas? Escribinos</a>}
      </div>
    </div>
  );
}
