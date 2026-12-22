"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ars, parsePesos } from "@/lib/money";
import { adminFetch } from "@/lib/upload";
import { Panel } from "./ui";

type D = { id: string; name: string; code: string | null; kind: string; value: number; min_subtotal: number; starts_at: string | null; ends_at: string | null; max_uses: number | null; uses: number; active: boolean };
const KINDS = [{ v: "percent", l: "% de descuento" }, { v: "fixed", l: "Monto fijo ($)" }, { v: "free_shipping", l: "Envío gratis" }];
const empty = { name: "", code: "", auto: false, kind: "percent", value: "", min: "", starts: "", ends: "", max: "" };

const toLocal = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Mendoza" }) : "");

export function Discounts({ initial }: { initial: D[] }) {
  const router = useRouter();
  const [f, setF] = useState(empty);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof empty, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const value = f.kind === "free_shipping" ? 0 : parsePesos(f.value);
    const code = f.auto ? null : f.code.trim().toUpperCase();
    if (!f.name.trim()) return setErr("Poné un nombre.");
    if (!f.auto && !/^[A-Z0-9_-]{3,30}$/.test(code ?? "")) return setErr("El código va en mayúsculas, sin espacios, de 3 a 30 caracteres.");
    if (f.kind === "percent" && (!value || value > 90)) return setErr("El porcentaje va de 1 a 90.");
    if (f.kind === "fixed" && !value) return setErr("Poné el monto.");
    setBusy(true);
    const error = await adminFetch("/api/admin/promociones", "POST", {
      name: f.name.trim(), code, kind: f.kind, value: value ?? 0, min_subtotal: parsePesos(f.min) ?? 0,
      starts_at: f.starts ? new Date(`${f.starts}T00:00:00-03:00`).toISOString() : null,
      ends_at: f.ends ? new Date(`${f.ends}T23:59:59-03:00`).toISOString() : null,
      max_uses: f.max ? Number(f.max) : null,
    }).then(() => null, (e: Error) => e);
    setBusy(false);
    if (error) return setErr(error.message);
    setF(empty);
    router.refresh();
  };

  const toggle = async (d: D) => {
    await adminFetch("/api/admin/promociones", "PATCH", { id: d.id, active: !d.active }).catch(() => undefined);
    router.refresh();
  };
  const remove = async (d: D) => {
    if (!confirm(`¿Borrar "${d.name}"?`)) return;
    await adminFetch("/api/admin/promociones", "DELETE", { id: d.id }).catch(() => undefined);
    router.refresh();
  };

  const desc = (d: D) => (d.kind === "percent" ? `${d.value}% off` : d.kind === "fixed" ? `${ars(d.value)} off` : "Envío gratis");

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_1.3fr]">
      <Panel>
        <h2 className="mb-3 font-semibold">Nueva promoción</h2>
        <form onSubmit={create} className="space-y-3">
          <div><label htmlFor="d-name" className="etiqueta">Nombre (lo ve el cliente)</label><input id="d-name" value={f.name} onChange={(e) => set("name", e.target.value)} className="campo" placeholder="Ej: Hot Sale" /></div>
          <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" checked={f.auto} onChange={(e) => set("auto", e.target.checked)} className="h-5 w-5 accent-negro" /> Automática (se aplica sola, sin código)</label>
          {!f.auto && <div><label htmlFor="d-code" className="etiqueta">Código del cupón</label><input id="d-code" value={f.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/\s/g, ""))} className="campo uppercase" placeholder="VERANO10" /></div>}
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="d-kind" className="etiqueta">Tipo</label><select id="d-kind" value={f.kind} onChange={(e) => set("kind", e.target.value)} className="campo">{KINDS.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}</select></div>
            {f.kind !== "free_shipping" && <div><label htmlFor="d-value" className="etiqueta">{f.kind === "percent" ? "Porcentaje" : "Monto"}</label><input id="d-value" inputMode="numeric" value={f.value} onChange={(e) => set("value", e.target.value)} className="campo" /></div>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="d-min" className="etiqueta">Compra mínima</label><input id="d-min" inputMode="numeric" value={f.min} onChange={(e) => set("min", e.target.value)} className="campo" placeholder="Opcional" /></div>
            <div><label htmlFor="d-max" className="etiqueta">Usos máximos</label><input id="d-max" inputMode="numeric" value={f.max} onChange={(e) => set("max", e.target.value.replace(/\D/g, ""))} className="campo" placeholder="Sin límite" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="d-starts" className="etiqueta">Desde</label><input id="d-starts" type="date" value={f.starts} onChange={(e) => set("starts", e.target.value)} className="campo" /></div>
            <div><label htmlFor="d-ends" className="etiqueta">Hasta</label><input id="d-ends" type="date" value={f.ends} onChange={(e) => set("ends", e.target.value)} className="campo" /></div>
          </div>
          {err && <p className="text-[14px] font-medium text-red-700">{err}</p>}
          <button className="btn-negro w-full" disabled={busy}>Crear</button>
          <p className="text-[12px] text-piedra-600">Se aplica un descuento por compra: el cupón que escriba el cliente o, si no hay, la mejor promoción automática. Para ofertas de un producto puntual usá “precio anterior” en el producto.</p>
        </form>
      </Panel>
      <Panel>
        <h2 className="mb-3 font-semibold">Activas e historial</h2>
        {initial.length ? (
          <ul className="divide-y divide-negro/5">
            {initial.map((d) => {
              const expired = d.ends_at && new Date(d.ends_at) < new Date();
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-3 py-3 text-[14px]">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{d.name} {d.code ? <span className="ml-1 rounded bg-negro/5 px-1.5 py-0.5 font-mono text-[12px]">{d.code}</span> : <span className="ml-1 text-[12px] text-piedra-600">automática</span>}</p>
                    <p className="text-[13px] text-piedra-600">
                      {desc(d)}{d.min_subtotal ? ` · desde ${ars(d.min_subtotal)}` : ""} · {d.uses}{d.max_uses ? `/${d.max_uses}` : ""} usos
                      {d.starts_at || d.ends_at ? ` · ${toLocal(d.starts_at) || "ya"} a ${toLocal(d.ends_at) || "sin fin"}` : ""}
                      {expired ? " · vencida" : ""}
                    </p>
                  </div>
                  <button onClick={() => toggle(d)} className={`rounded-full px-3 py-1.5 text-[13px] font-medium ring-1 ${d.active ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "ring-negro/15"}`}>{d.active ? "Activa" : "Pausada"}</button>
                  <button onClick={() => remove(d)} className="text-[13px] text-red-700">Borrar</button>
                </li>
              );
            })}
          </ul>
        ) : <p className="py-6 text-center text-[14px] text-piedra-600">Todavía no creaste promociones.</p>}
      </Panel>
    </div>
  );
}
