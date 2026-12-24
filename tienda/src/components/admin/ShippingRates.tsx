"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { parsePesos } from "@/lib/money";
import { adminFetch } from "@/lib/upload";
import { Panel } from "./ui";

type Rate = { province: string; price: number; eta: string; enabled: boolean };
type Carrier = { id: string; label: string; configured: boolean; env: string[] };

export function ShippingRates({ rates, mode, freeOver, carriers }: { rates: Rate[]; mode: string; freeOver: number; carriers: Carrier[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(rates.map((r) => ({ ...r, priceText: String(r.price) })));
  const [m, setM] = useState(mode);
  const [free, setFree] = useState(freeOver ? String(freeOver) : "");
  const [bulk, setBulk] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const upd = (i: number, patch: Partial<(typeof rows)[number]>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  const save = async () => {
    setBusy(true);
    setMsg("");
    try {
      await adminFetch("/api/admin/envios", "PUT", {
        mode: m,
        free_shipping_over: parsePesos(free) ?? 0,
        rates: rows.map((r) => ({ province: r.province, price: parsePesos(r.priceText) ?? 0, eta: r.eta.trim(), enabled: r.enabled })),
      });
      setMsg("Guardado.");
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <Panel>
        <h2 className="mb-3 font-semibold">Cómo se cobra el envío</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {[{ id: "tabla", label: "Tarifa por provincia", configured: true, env: [] as string[] }, ...carriers].map((c) => (
            <label key={c.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${m === c.id ? "border-negro" : "border-negro/10"} ${!c.configured ? "opacity-60" : ""}`}>
              <input type="radio" name="modo" checked={m === c.id} disabled={!c.configured} onChange={() => setM(c.id)} className="mt-1 h-4 w-4 accent-negro" />
              <span className="text-[14px]">
                <span className="block font-semibold">{c.id === "tabla" ? c.label : `Cotizar con ${c.label}`}</span>
                <span className="block text-piedra-600">
                  {c.id === "tabla" ? "Precio fijo que cargás abajo." : c.configured ? "Precio real según el código postal. Si el operador no responde, usa la tabla." : `Falta configurar: ${c.env.filter((e) => !e.endsWith("_ENV")).join(", ")}`}
                </span>
              </span>
            </label>
          ))}
        </div>
        <div className="mt-4 max-w-xs">
          <label htmlFor="free" className="etiqueta">Envío gratis desde ($)</label>
          <input id="free" inputMode="numeric" value={free} onChange={(e) => setFree(e.target.value)} className="campo" placeholder="Vacío = nunca" />
        </div>
      </Panel>

      <Panel>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Tarifa por provincia</h2>
          <div className="flex gap-2">
            <input aria-label="Precio para todas" inputMode="numeric" value={bulk} onChange={(e) => setBulk(e.target.value)} className="campo h-10 min-h-0 w-32" placeholder="$ a todas" />
            <button type="button" className="btn-borde h-10 min-h-0 px-4 text-[14px]" onClick={() => bulk && setRows((r) => r.map((x) => ({ ...x, priceText: bulk, enabled: true })))}>Aplicar</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[14px]">
            <thead className="text-left text-[12px] text-piedra-600"><tr><th className="pb-2">Envía</th><th className="pb-2">Provincia</th><th className="pb-2">Precio ($)</th><th className="pb-2">Demora</th></tr></thead>
            <tbody className="divide-y divide-negro/5">
              {rows.map((r, i) => (
                <tr key={r.province}>
                  <td className="py-1.5"><input type="checkbox" aria-label={`Enviar a ${r.province}`} checked={r.enabled} onChange={(e) => upd(i, { enabled: e.target.checked })} className="h-5 w-5 accent-negro" /></td>
                  <td className="py-1.5 pr-3">{r.province}</td>
                  <td className="py-1.5 pr-3"><input aria-label={`Precio ${r.province}`} inputMode="numeric" value={r.priceText} onChange={(e) => upd(i, { priceText: e.target.value })} className="campo h-10 min-h-0 w-28" /></td>
                  <td className="py-1.5"><input aria-label={`Demora ${r.province}`} value={r.eta} onChange={(e) => upd(i, { eta: e.target.value })} className="campo h-10 min-h-0" placeholder="3 a 6 días hábiles" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy} className="btn-negro">{busy ? "Guardando..." : "Guardar"}</button>
        {msg && <p className="text-[14px] font-medium" role="status">{msg}</p>}
      </div>
    </div>
  );
}
