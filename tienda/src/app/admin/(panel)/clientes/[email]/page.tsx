import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Panel, PageTitle, fecha } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { describeEngraving } from "@/lib/engraving";
import { ars } from "@/lib/money";
import { ordersByEmail } from "@/lib/tienda/db";

export default async function Cliente({ params }: { params: { email: string } }) {
  await requireAdmin();
  const email = decodeURIComponent(params.email);
  const orders = await ordersByEmail(email);
  if (!orders.length) notFound();
  const last = orders[0];
  const paid = orders.filter((o) => o.payment_status === "aprobado" && o.status !== "cancelado");
  const spent = paid.reduce((n, o) => n + o.total, 0);
  const phone = last.phone.replace(/\D/g, "");

  return (
    <>
      <Link href="/admin/clientes" className="text-[14px] text-piedra-600 hover:text-negro">← Clientes</Link>
      <PageTitle title={last.customer_name}>
        {paid.length >= 2 && <span className="rounded-full bg-crema px-3 py-1 text-[13px] font-semibold text-cafe">Cliente recurrente</span>}
      </PageTitle>
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <Panel>
          <h2 className="mb-3 font-semibold">Contacto</h2>
          <div className="space-y-1.5 text-[14px]">
            <p><a className="link" href={`mailto:${last.email}`}>{last.email}</a></p>
            {phone && <p><a className="link" href={`https://wa.me/${phone}`} target="_blank" rel="noopener">{last.phone}</a></p>}
            {last.delivery === "envio" && <p className="text-piedra-600">{last.address}<br />{last.city}, {last.province} ({last.postal_code})</p>}
          </div>
          <dl className="mt-4 space-y-1 border-t border-negro/5 pt-3 text-[14px]">
            <div className="flex justify-between"><dt>Pedidos pagados</dt><dd>{paid.length} de {orders.length}</dd></div>
            <div className="flex justify-between"><dt>Total gastado</dt><dd className="font-semibold tabular-nums">{ars(spent)}</dd></div>
            <div className="flex justify-between"><dt>Primera compra</dt><dd>{fecha(orders[orders.length - 1].created_at)}</dd></div>
          </dl>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-semibold">Historial de pedidos</h2>
          <ul className="divide-y divide-negro/5">
            {orders.map((o) => (
              <li key={o.id} className="py-3 text-[14px]">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/pedidos/${o.id}`} className="link font-semibold">#{o.number}</Link>
                  <span className="text-piedra-600">{fecha(o.created_at)}</span>
                  <Badge value={o.status} />
                  <span className="ml-auto font-medium tabular-nums">{ars(o.total)}</span>
                </div>
                <ul className="mt-1 text-[13px] text-piedra-600">
                  {o.items.map((i, k) => (
                    <li key={k}>{i.quantity}× {i.name}{i.engraving ? ` · grabado: ${describeEngraving(i.engraving)}` : ""}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
