export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[26px] font-bold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-white p-5 ring-1 ring-negro/5 ${className}`}>{children}</section>;
}

const STATUS_STYLE: Record<string, string> = {
  pendiente: "bg-amber-100 text-amber-900",
  pagado: "bg-emerald-100 text-emerald-900",
  preparando: "bg-sky-100 text-sky-900",
  enviado: "bg-indigo-100 text-indigo-900",
  entregado: "bg-negro text-hueso",
  cancelado: "bg-piedra-100 text-piedra-600",
  aprobado: "bg-emerald-100 text-emerald-900",
  rechazado: "bg-red-100 text-red-800",
  reembolsado: "bg-piedra-100 text-piedra-600",
};

export const STATUS_LABEL: Record<string, string> = {
  pendiente: "Pendiente de pago", pagado: "Pagado", preparando: "En preparación", enviado: "Enviado", entregado: "Entregado", cancelado: "Cancelado",
  aprobado: "Aprobado", rechazado: "Rechazado", reembolsado: "Reembolsado",
};

export function Badge({ value }: { value: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${STATUS_STYLE[value] ?? "bg-piedra-100"}`}>{STATUS_LABEL[value] ?? value}</span>;
}

export function fecha(iso: string) {
  return new Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Mendoza", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
