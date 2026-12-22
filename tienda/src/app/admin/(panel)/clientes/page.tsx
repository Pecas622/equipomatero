import Link from "next/link";
import { PageTitle, fecha } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { ars } from "@/lib/money";
import { listCustomers } from "@/lib/tienda/db";

// Clientes armados a partir de los pedidos: se compra sin cuenta, así que se agrupan por email.
export default async function Clientes({ searchParams }: { searchParams: { q?: string; tipo?: string } }) {
  await requireAdmin();
  const term = searchParams.q?.trim().toLowerCase() ?? "";
  const all = await listCustomers();
  const list = all
    .filter((c) => searchParams.tipo !== "recurrentes" || c.recurring)
    .filter((c) => !term || c.name.toLowerCase().includes(term) || c.email.includes(term) || c.phone.replace(/\D/g, "").includes(term.replace(/\D/g, "") || "-"));
  const recurrentes = all.filter((c) => c.recurring).length;

  return (
    <>
      <PageTitle title="Clientes" />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href="/admin/clientes" className={`rounded-full px-3 py-1.5 text-[13px] font-medium ${searchParams.tipo !== "recurrentes" ? "bg-negro text-hueso" : "bg-white ring-1 ring-negro/10"}`}>Todos ({all.length})</Link>
        <Link href="/admin/clientes?tipo=recurrentes" className={`rounded-full px-3 py-1.5 text-[13px] font-medium ${searchParams.tipo === "recurrentes" ? "bg-negro text-hueso" : "bg-white ring-1 ring-negro/10"}`}>Recurrentes ({recurrentes})</Link>
        <form className="ml-auto">
          {searchParams.tipo && <input type="hidden" name="tipo" value={searchParams.tipo} />}
          <input name="q" defaultValue={searchParams.q} placeholder="Nombre, email o teléfono" className="campo h-10 min-h-0 w-60" />
        </form>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-negro/5">
        <table className="w-full min-w-[720px] text-left text-[14px]">
          <thead className="border-b border-negro/5 text-[12px] text-piedra-600">
            <tr><th className="p-3">Cliente</th><th className="p-3">Contacto</th><th className="p-3">Pedidos</th><th className="p-3">Última compra</th><th className="p-3 text-right">Gastado</th></tr>
          </thead>
          <tbody className="divide-y divide-negro/5">
            {list.map((c) => (
              <tr key={c.email} className="hover:bg-negro/[0.02]">
                <td className="p-3">
                  <Link href={`/admin/clientes/${encodeURIComponent(c.email)}`} className="link font-medium">{c.name}</Link>
                  {c.recurring && <span className="ml-2 rounded-full bg-crema px-2 py-0.5 text-[11px] font-semibold text-cafe">Recurrente</span>}
                  <span className="block text-[12px] text-piedra-600">{[c.city, c.province].filter(Boolean).join(", ")}</span>
                </td>
                <td className="p-3 text-[13px]">{c.email}<span className="block text-piedra-600">{c.phone}</span></td>
                <td className="p-3">{c.paid_orders} pagados<span className="block text-[12px] text-piedra-600">{c.orders} en total</span></td>
                <td className="whitespace-nowrap p-3 text-piedra-600">{fecha(c.last_at)}</td>
                <td className="p-3 text-right font-medium tabular-nums">{ars(c.spent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="p-10 text-center text-[14px] text-piedra-600">{all.length ? "Ningún cliente coincide con la búsqueda." : "Los clientes aparecen acá cuando hacen su primer pedido."}</p>}
      </div>
    </>
  );
}
