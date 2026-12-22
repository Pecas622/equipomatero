import Link from "next/link";
import { Badge, Panel, PageTitle, fecha } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { ars } from "@/lib/money";
import { dashboard } from "@/lib/tienda/db";
import { SalesChart } from "@/components/admin/SalesChart";

export default async function Dashboard() {
  await requireAdmin();
  const d = await dashboard();
  const recent = d.recent;
  const maxTop = Math.max(1, ...d.top.map((t) => t.units));
  return (
    <>
      <PageTitle title="Tablero" />
      {d.engraving_pending > 0 && (
        <Link href="/admin/pedidos?estado=abiertos" className="mb-4 flex items-center justify-between rounded-2xl bg-crema px-5 py-4 text-cafe ring-1 ring-cuero/30">
          <span><b>{d.engraving_pending} {d.engraving_pending === 1 ? "unidad para grabar" : "unidades para grabar"}</b> en pedidos pagados o en preparación.</span>
          <span className="text-[14px] underline underline-offset-4">Ver pedidos</span>
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Ventas de hoy" value={ars(d.revenue_today)} sub={`${d.sales_today} ${d.sales_today === 1 ? "pedido pagado" : "pedidos pagados"}`} strong />
        <Kpi label="Ventas del mes" value={ars(d.revenue_month)} sub={`${d.sales_month} pedidos · total histórico ${ars(d.revenue)}`} />
        <Kpi label="Pedidos pendientes" value={String(d.pending)} sub={`${d.to_ship} para despachar · ${d.completed} entregados`} href="/admin/pedidos?estado=abiertos" />
        <Kpi label="Clientes nuevos (mes)" value={String(d.new_customers_month)} sub={`${d.units_in_stock} u. en stock · ${d.out_of_stock} opciones agotadas`} href="/admin/clientes" />
      </div>
      <Panel className="mt-4">
        <div className="mb-3 flex items-baseline justify-between"><h2 className="font-semibold">Ingresos de los últimos 30 días</h2><span className="text-[13px] text-piedra-600">Solo pedidos pagados</span></div>
        <SalesChart data={d.by_day} />
      </Panel>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Panel>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Últimos pedidos</h2><Link href="/admin/pedidos" className="text-[14px] underline underline-offset-4">Ver todos</Link></div>
          {recent?.length ? (
            <ul className="divide-y divide-negro/5">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/pedidos/${o.id}`} className="flex items-center gap-3 py-3 text-[14px] hover:bg-negro/[0.02]">
                    <span className="w-14 font-semibold">#{o.number}</span>
                    <span className="min-w-0 flex-1 truncate">{o.customer_name}<span className="block text-[12px] text-piedra-600">{fecha(o.created_at)}</span></span>
                    <Badge value={o.status} />
                    <span className="w-24 text-right tabular-nums">{ars(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="py-6 text-center text-[14px] text-piedra-600">Todavía no hay pedidos.</p>}
        </Panel>
        <div className="space-y-4">
          <Panel>
            <h2 className="mb-3 font-semibold">Más vendidos</h2>
            {d.top.length ? (
              <ul className="space-y-3">
                {d.top.map((t) => (
                  <li key={t.name} className="text-[14px]">
                    <div className="flex justify-between gap-3"><span className="truncate">{t.name}</span><span className="tabular-nums text-piedra-600">{t.units} u.</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-negro/5"><div className="h-full rounded-full bg-cuero" style={{ width: `${(t.units / maxTop) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-[14px] text-piedra-600">Aparece cuando haya ventas pagadas.</p>}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">Stock bajo</h2>
            {d.low_stock.length ? (
              <ul className="space-y-1.5 text-[14px]">
                {d.low_stock.map((l) => (
                  <li key={l.name + l.size} className="flex justify-between"><span className="truncate">{l.name} · {l.size}</span><span className={l.stock ? "text-amber-700" : "text-red-700"}>{l.stock ? `${l.stock} u.` : "Agotado"}</span></li>
                ))}
              </ul>
            ) : <p className="text-[14px] text-piedra-600">Nada por reponer.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}

function Kpi({ label, value, sub, href, strong }: { label: string; value: string; sub: string; href?: string; strong?: boolean }) {
  const body = (
    <div className={`h-full rounded-2xl p-5 ${strong ? "bg-negro text-hueso" : "bg-white ring-1 ring-negro/5"}`}>
      <p className={`text-[13px] ${strong ? "text-hueso/60" : "text-piedra-600"}`}>{label}</p>
      <p className="mt-2 text-[26px] font-bold tabular-nums tracking-tight">{value}</p>
      <p className={`mt-1 text-[12px] ${strong ? "text-hueso/60" : "text-piedra-600"}`}>{sub}</p>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
