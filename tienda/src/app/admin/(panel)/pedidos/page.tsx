import Link from "next/link";
import { Badge, PageTitle, STATUS_LABEL, fecha } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { ars } from "@/lib/money";
import { listOrders } from "@/lib/tienda/db";
import { ORDER_STATUSES } from "@/lib/types";

const TABS = [{ v: "abiertos", l: "Abiertos" }, { v: "", l: "Todos" }, ...ORDER_STATUSES.map((s) => ({ v: s, l: STATUS_LABEL[s] }))];

export default async function Pedidos({ searchParams }: { searchParams: { estado?: string; q?: string } }) {
  await requireAdmin();
  const estado = searchParams.estado ?? "abiertos";
  const term = searchParams.q?.trim().toLowerCase() ?? "";
  const orders = (await listOrders(1000))
    .filter((o) => (estado === "abiertos" ? ["pendiente", "pagado", "preparando", "enviado"].includes(o.status) : (ORDER_STATUSES as readonly string[]).includes(estado) ? o.status === estado : true))
    .filter((o) => !term || (/^\d+$/.test(term) ? o.number === Number(term) : o.customer_name.toLowerCase().includes(term) || o.email.includes(term)))
    .slice(0, 200);

  return (
    <>
      <PageTitle title="Pedidos" />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <Link key={t.v || "todos"} href={`/admin/pedidos?estado=${t.v}`} className={`rounded-full px-3 py-1.5 text-[13px] font-medium ${estado === t.v ? "bg-negro text-hueso" : "bg-white ring-1 ring-negro/10"}`}>{t.l}</Link>
          ))}
        </div>
        <form className="ml-auto"><input type="hidden" name="estado" value={estado} /><input name="q" defaultValue={searchParams.q} placeholder="N.º, nombre o email" className="campo h-10 min-h-0 w-56" /></form>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-negro/5">
        <table className="w-full min-w-[760px] text-left text-[14px]">
          <thead className="border-b border-negro/5 text-[12px] text-piedra-600">
            <tr><th className="p-3">Pedido</th><th className="p-3">Fecha</th><th className="p-3">Cliente</th><th className="p-3">Productos</th><th className="p-3">Pago</th><th className="p-3">Estado</th><th className="p-3 text-right">Importe</th></tr>
          </thead>
          <tbody className="divide-y divide-negro/5">
            {orders?.map((o) => (
              <tr key={o.id} className="hover:bg-negro/[0.02]">
                <td className="p-3 font-semibold"><Link href={`/admin/pedidos/${o.id}`} className="link">#{o.number}</Link></td>
                <td className="whitespace-nowrap p-3 text-piedra-600">{fecha(o.created_at)}</td>
                <td className="p-3">{o.customer_name}<span className="block text-[12px] text-piedra-600">{o.delivery === "retiro" ? "Retira" : o.province}</span></td>
                <td className="max-w-[220px] p-3 text-[13px]">{o.items.map((i) => `${i.quantity}× ${i.name}${/^[úu]nic[oa]$/i.test(i.size) ? "" : ` (${i.size})`}`).join(", ")}
                  {o.items.some((i) => i.engraving) && <span className="mt-1 inline-block rounded-full bg-crema px-2 py-0.5 text-[11px] font-semibold text-cafe">Lleva grabado</span>}</td>
                <td className="p-3"><Badge value={o.payment_status} /><span className="block pt-1 text-[12px] text-piedra-600">{o.payment_method === "mercadopago" ? "Mercado Pago" : "Transferencia"}</span></td>
                <td className="p-3"><Badge value={o.status} /></td>
                <td className="p-3 text-right font-medium tabular-nums">{ars(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders?.length && <p className="p-10 text-center text-[14px] text-piedra-600">No hay pedidos con ese filtro.</p>}
      </div>
    </>
  );
}
