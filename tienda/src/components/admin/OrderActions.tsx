"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CARRIERS } from "@/lib/envios/carriers";
import { adminFetch } from "@/lib/upload";
import { ORDER_STATUSES } from "@/lib/types";
import { Panel, STATUS_LABEL } from "./ui";

type O = { id: string; status: string; carrier: string; tracking_code: string; shipping_label_url: string; delivery: string; payment_status: string };

export function OrderActions({ order: o, carriers, originReady }: { order: O; carriers: string[]; originReady: boolean }) {
  const router = useRouter();
  const [carrier, setCarrier] = useState(o.carrier || CARRIERS[0]);
  const [tracking, setTracking] = useState(o.tracking_code);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const closed = o.status === "cancelado";

  const setStatus = async (status: string) => {
    if (status === "cancelado" && !confirm("¿Cancelar el pedido? Se devuelve el stock. Si el cliente ya pagó, el reintegro se hace desde Mercado Pago.")) return;
    setBusy(true);
    setMsg(null);
    try {
      await adminFetch("/api/admin/pedidos/estado", "POST", { id: o.id, status, carrier: carrier || null, tracking: tracking.trim() || null });
    } catch (e) {
      setBusy(false);
      return setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
    setMsg({ ok: true, text: `Estado: ${STATUS_LABEL[status] ?? status}.` });
    router.refresh();
  };

  const generate = async (label: string) => {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/admin/envio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_id: o.id, carrier: label }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error ?? "No se pudo generar el envío." });
    setCarrier(label);
    setTracking(data.tracking);
    setMsg({ ok: true, text: `Envío generado en ${label}: ${data.tracking}.` });
    router.refresh();
  };

  return (
    <Panel>
      <h2 className="mb-3 font-semibold">Estado del pedido</h2>
      <div className="flex flex-wrap gap-1.5">
        {ORDER_STATUSES.map((s) => (
          <button key={s} disabled={busy || closed || s === o.status} onClick={() => setStatus(s)}
            className={`rounded-full px-3 py-2 text-[13px] font-medium ring-1 transition-colors ${s === o.status ? "bg-negro text-hueso ring-negro" : s === "cancelado" ? "text-red-700 ring-red-200 hover:bg-red-50" : "ring-negro/15 hover:ring-negro"} disabled:cursor-default`}>
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      {o.payment_status === "pendiente" && !closed && <p className="mt-2 text-[13px] text-piedra-600">Si cobraste por transferencia, marcá “Pagado”.</p>}

      {o.delivery === "envio" && !closed && (
        <div className="mt-5 border-t border-negro/5 pt-4">
          <h3 className="mb-2 text-[14px] font-semibold">Envío</h3>
          {carriers.length > 0 && !o.tracking_code && (
            <div className="mb-3 flex flex-wrap gap-2">
              {carriers.map((c) => (
                <button key={c} disabled={busy || !originReady} onClick={() => generate(c)} className="btn-negro h-10 min-h-0 px-4 text-[14px]">Generar envío con {c}</button>
              ))}
              {!originReady && <p className="w-full text-[13px] text-amber-800">Cargá la dirección de despacho en Ajustes para generar envíos.</p>}
            </div>
          )}
          {o.tracking_code && (o.carrier === "Andreani" || o.shipping_label_url) && <a href={`/api/admin/etiqueta/${o.id}`} target="_blank" rel="noopener" className="btn-borde mb-3 h-10 min-h-0 px-4 text-[14px]">Descargar etiqueta</a>}
          <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
            <select aria-label="Operador" value={carrier} onChange={(e) => setCarrier(e.target.value)} className="campo">
              {CARRIERS.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input aria-label="Número de seguimiento" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="N.º de seguimiento" className="campo" />
            <button disabled={busy || !tracking.trim()} onClick={() => setStatus("enviado")} className="btn-borde">Marcar enviado</button>
          </div>
        </div>
      )}
      {msg && <p className={`mt-3 text-[14px] font-medium ${msg.ok ? "text-emerald-800" : "text-red-700"}`} role="status">{msg.text}</p>}
    </Panel>
  );
}
