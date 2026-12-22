import { ars } from "@/lib/money";

// Barras simples de ingresos por día. Sin librerías: se dibuja en el servidor.
export function SalesChart({ data }: { data: { day: string; amount: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.amount));
  const total = data.reduce((n, d) => n + d.amount, 0);
  if (!total) return <p className="py-8 text-center text-[14px] text-piedra-600">Aparece cuando haya ventas pagadas.</p>;
  const label = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
  return (
    <div>
      <div className="flex h-40 items-end gap-[3px]" role="img" aria-label={`Ingresos de los últimos ${data.length} días: ${ars(total)}`}>
        {data.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end">
            <div className="w-full rounded-t-[3px] bg-cuero/80 group-hover:bg-cafe" style={{ height: `${Math.max(d.amount ? 3 : 0, (d.amount / max) * 100)}%` }} />
            <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-negro px-2 py-0.5 text-[11px] text-hueso group-hover:block">
              {label(d.day)} · {ars(d.amount)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-piedra-600">
        <span>{label(data[0].day)}</span>
        <span>Total {ars(total)}</span>
        <span>{label(data[data.length - 1].day)}</span>
      </div>
    </div>
  );
}
