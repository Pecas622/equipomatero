import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/admin/OrderActions";
import { Badge, Panel, PageTitle, fecha } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { orderById, readSettings } from "@/lib/tienda/db";
import { carrierStatus, providerByCarrier, trackingLink, type TrackingEvent } from "@/lib/envios";
import { ars } from "@/lib/money";
import { optionLabel } from "@/lib/cart";
import { FIELD_LABELS, describeEngraving } from "@/lib/engraving";
import { ENGRAVING_FIELDS } from "@/lib/types";

export default async function Pedido({ params }: { params: { id: string } }) {
  await requireAdmin();
  const o = await orderById(params.id);
  if (!o) notFound();
  const s = await readSettings();
  const carriers = carrierStatus();
  let events: TrackingEvent[] = [];
  const provider = providerByCarrier(o.carrier);
  if (provider?.configured() && o.tracking_code) {
    events = await provider.tracking(o.tracking_code).catch(() => []);
  }
  const link = trackingLink(o.carrier, o.tracking_code);
  const toEngrave = o.items.flatMap((i) => (i.engraving ? Array.from({ length: i.quantity }, () => ({ name: i.name, size: i.size, engraving: i.engraving! })) : []));
  const history = [...o.events].sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <>
      <Link href="/admin/pedidos" className="text-[14px] text-piedra-600 hover:text-negro">← Pedidos</Link>
      <PageTitle title={`Pedido #${o.number}`}>
        <div className="flex items-center gap-2"><Badge value={o.payment_status} /><Badge value={o.status} /></div>
      </PageTitle>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          {toEngrave.length > 0 && (
            <section className="rounded-2xl bg-crema p-5 ring-2 ring-cuero/40" aria-labelledby="para-grabar">
              <h2 id="para-grabar" className="font-serif text-[22px] text-cafe">Para grabar · {toEngrave.length} {toEngrave.length === 1 ? "unidad" : "unidades"}</h2>
              <p className="mt-0.5 text-[13px] text-cuero">Revisá letra por letra antes de grabar. Es exactamente lo que escribió el cliente.</p>
              <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                {toEngrave.map((u, k) => (
                  <li key={k} className="rounded-xl bg-white p-4">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-cuero">Unidad {k + 1} de {toEngrave.length}</p>
                    <p className="mt-1 text-[14px] font-medium">{u.name}{optionLabel(u.size) ? ` · ${u.size}` : ""}</p>
                    <dl className="mt-3 space-y-2">
                      {ENGRAVING_FIELDS.filter((f) => u.engraving[f]).map((f) => (
                        <div key={f}>
                          <dt className="text-[12px] text-piedra-600">{FIELD_LABELS[f]}</dt>
                          <dd className="select-all break-words font-mono text-[22px] leading-tight text-negro">{u.engraving[f]}</dd>
                        </div>
                      ))}
                      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-negro/5 pt-2 text-[13px]">
                        {u.engraving.font && <span>Tipografía: <b>{u.engraving.font}</b></span>}
                        {u.engraving.location && <span>Ubicación: <b>{u.engraving.location}</b></span>}
                        {u.engraving.design && <span>Diseño: <b>{u.engraving.design}</b></span>}
                      </div>
                    </dl>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <Panel>
            <h2 className="mb-3 font-semibold">Productos</h2>
            <table className="w-full text-[14px]">
              <thead className="text-left text-[12px] text-piedra-600"><tr><th className="pb-2">Producto</th><th className="pb-2">Opción</th><th className="pb-2 text-center">Cant.</th><th className="pb-2 text-right">Importe</th></tr></thead>
              <tbody className="divide-y divide-negro/5">
                {o.items.map((i, k) => (
                  <tr key={k}><td className="py-2">{i.name}{i.engraving && <span className="mt-0.5 block text-[12px] font-medium text-cuero">Grabado: {describeEngraving(i.engraving)}</span>}</td><td className="py-2">{i.size}</td><td className="py-2 text-center">{i.quantity}</td><td className="py-2 text-right tabular-nums">{ars(i.unit_price * i.quantity)}</td></tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-4 space-y-1 border-t border-negro/5 pt-3 text-[14px]">
              <Row k="Subtotal" v={ars(o.subtotal)} />
              {o.discount > 0 && <Row k={`Descuento${o.discount_code ? ` (${o.discount_code})` : ""}`} v={`-${ars(o.discount)}`} />}
              <Row k={`Envío${o.shipping_service ? ` · ${o.shipping_service}` : ""}`} v={o.delivery === "retiro" ? "Retira" : o.shipping ? ars(o.shipping) : "Gratis"} />
              <Row k="Total" v={ars(o.total)} strong />
            </dl>
          </Panel>
          <OrderActions
            order={{ id: o.id, status: o.status, carrier: o.carrier, tracking_code: o.tracking_code, shipping_label_url: o.shipping_label_url, delivery: o.delivery, payment_status: o.payment_status }}
            carriers={carriers.filter((c) => c.configured).map((c) => c.label)}
            originReady={Boolean(s.origin_postal_code && s.origin_street)}
          />
          {(o.tracking_code || events.length > 0) && (
            <Panel>
              <h2 className="mb-2 font-semibold">Seguimiento</h2>
              <p className="text-[14px]">{o.carrier} · {o.tracking_code} {link && <a href={link} target="_blank" rel="noopener" className="link ml-2">Abrir</a>}</p>
              {events.length > 0 && (
                <ol className="mt-3 space-y-1.5 text-[13px]">
                  {events.map((e, i) => <li key={i}><b>{e.status}</b> · {e.place} <span className="text-piedra-600">{e.date}</span></li>)}
                </ol>
              )}
            </Panel>
          )}
        </div>
        <div className="space-y-4">
          <Panel>
            <h2 className="mb-3 font-semibold">Cliente</h2>
            <dl className="space-y-1.5 text-[14px]">
              <p className="font-medium">{o.customer_name} <Link href={`/admin/clientes/${encodeURIComponent(o.email)}`} className="ml-1 text-[13px] font-normal underline underline-offset-4">Ver historial</Link></p>
              <p><a className="link" href={`mailto:${o.email}`}>{o.email}</a></p>
              <p><a className="link" href={`https://wa.me/${o.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener">{o.phone}</a></p>
            </dl>
            <h3 className="mb-1 mt-4 text-[13px] font-semibold text-piedra-600">{o.delivery === "retiro" ? "Retira en el local" : "Envío a"}</h3>
            {o.delivery === "envio" && <p className="text-[14px]">{o.address}<br />{o.city}, {o.province} ({o.postal_code})</p>}
            {o.notes && <p className="mt-3 rounded-lg bg-arena/20 px-3 py-2 text-[14px]">{o.notes}</p>}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">Pago</h2>
            <dl className="space-y-1 text-[14px]">
              <Row k="Medio" v={o.payment_method === "mercadopago" ? "Mercado Pago" : "Transferencia"} />
              <Row k="Estado" v={o.payment_status} />
              {o.mp_payment_id && <Row k="N.º de pago MP" v={o.mp_payment_id} />}
              <Row k="Creado" v={fecha(o.created_at)} />
              {o.paid_at && <Row k="Pagado" v={fecha(o.paid_at)} />}
            </dl>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">Historial</h2>
            <ol className="space-y-2 text-[13px]">
              {history.map((e, k) => (
                <li key={k}><span className="text-piedra-600">{fecha(e.created_at)}</span> · <b>{e.kind.replace(/_/g, " ")}</b>{e.detail ? ` · ${e.detail}` : ""}</li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return <div className={`flex justify-between gap-4 ${strong ? "pt-1 text-[16px] font-semibold" : ""}`}><dt>{k}</dt><dd className="text-right tabular-nums">{v}</dd></div>;
}
