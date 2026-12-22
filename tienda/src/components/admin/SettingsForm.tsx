"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PROVINCES, type Settings } from "@/lib/types";
import { adminFetch, uploadImage } from "@/lib/upload";
import { ProductImage } from "../ProductImage";
import { Panel } from "./ui";

export function SettingsForm({ settings, mp, webhookSecret, pixel, photos }: { settings: Settings; mp: boolean; webhookSecret: boolean; pixel: boolean; photos: boolean }) {
  const router = useRouter();
  const [s, setS] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((x) => ({ ...x, [k]: v }));

  const text = (k: keyof Settings, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`s-${k}`} className="etiqueta">{label}</label>
      <input id={`s-${k}`} value={String(s[k] ?? "")} onChange={(e) => set(k, (props.inputMode === "numeric" ? Number(e.target.value.replace(/\D/g, "")) || 0 : e.target.value) as never)} className="campo" {...props} />
    </div>
  );
  const area = (k: keyof Settings, label: string, rows = 3, placeholder = "") => (
    <div>
      <label htmlFor={`s-${k}`} className="etiqueta">{label}</label>
      <textarea id={`s-${k}`} value={String(s[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} rows={rows} className="campo py-3" placeholder={placeholder} />
    </div>
  );

  const save = async () => {
    setBusy(true);
    setMsg(null);
    const rest: Partial<Settings> = { ...s }; // modo de envío y envío gratis se editan en Envíos
    delete rest.shipping_mode;
    delete rest.free_shipping_over;
    try {
      await adminFetch("/api/admin/ajustes", "PUT", { ...rest, whatsapp: s.whatsapp.replace(/\D/g, ""), instagram: s.instagram.replace(/^@/, "").trim() });
      setMsg({ ok: true, text: "Guardado." });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
    router.refresh();
  };

  const onHero = async (file?: File) => {
    if (!file) return;
    try {
      const { path } = await uploadImage<{ path: string }>(file, "/api/admin/ajustes");
      set("hero_image", path);
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel>
        <h2 className="mb-3 font-semibold">Portada</h2>
        <div className="space-y-3">
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-verde">
            {s.hero_image ? <ProductImage path={s.hero_image} alt="Portada" sizes="600px" /> : <p className="grid h-full place-items-center text-[14px] text-hueso/70">Sin foto: se muestra el primer producto destacado</p>}
          </div>
          <div className="flex gap-2">
            {!photos && <p className="text-[13px] text-piedra-600">Para subir fotos falta conectar el almacenamiento.</p>}
            <label className={`btn-borde cursor-pointer ${photos ? "" : "pointer-events-none opacity-50"}`}>Subir foto de portada<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onHero(e.target.files?.[0])} /></label>
            {s.hero_image && <button className="btn-borde" onClick={() => set("hero_image", "")}>Quitar</button>}
          </div>
          {text("hero_title", "Título")}
          {text("hero_subtitle", "Bajada")}
        </div>
      </Panel>

      <Panel>
        <h2 className="mb-3 font-semibold">Contacto y textos</h2>
        <div className="space-y-3">
          {text("whatsapp", "WhatsApp (con código de país, sin +)", { inputMode: "tel", placeholder: "5492611234567" })}
          {text("instagram", "Usuario de Instagram")}
          {text("email", "Email de contacto", { type: "email" })}
          {area("about", "Texto de Nosotros", 4)}
          {area("exchange_policy", "Política de cambios", 3, "Ej: Tenés 10 días desde que recibís el pedido para cambiar el talle.")}
        </div>
      </Panel>

      <Panel>
        <h2 className="mb-3 font-semibold">Pagos</h2>
        <div className="space-y-3 text-[14px]">
          <p className={`rounded-xl px-4 py-3 ${mp ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
            {mp ? `Mercado Pago conectado.${webhookSecret ? "" : " Falta la clave secreta de avisos (MP_WEBHOOK_SECRET)."}` : "Mercado Pago no está conectado: falta MP_ACCESS_TOKEN en el servidor (ver guía)."}
          </p>
          <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" checked={s.transfer_enabled} onChange={(e) => set("transfer_enabled", e.target.checked)} className="h-5 w-5 accent-negro" /> Aceptar transferencia bancaria</label>
          {s.transfer_enabled && (
            <>
              {area("transfer_info", "Datos para transferir (alias, CBU, titular)", 3)}
              {text("transfer_discount_pct", "Descuento por transferencia (%)", { inputMode: "numeric" })}
            </>
          )}
          {text("pending_minutes", "Minutos para pagar con Mercado Pago antes de liberar el stock", { inputMode: "numeric" })}
          <p className="text-piedra-600">Píxel de Meta: {pixel ? "activo" : "no configurado (NEXT_PUBLIC_META_PIXEL_ID)"}.</p>
        </div>
      </Panel>

      <Panel>
        <h2 className="mb-3 font-semibold">Despacho y retiro</h2>
        <div className="space-y-3">
          <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" checked={s.pickup_enabled} onChange={(e) => set("pickup_enabled", e.target.checked)} className="h-5 w-5 accent-negro" /> Permitir retiro en Mendoza</label>
          {s.pickup_enabled && text("pickup_address", "Dirección y horario de retiro")}
          <p className="pt-2 text-[13px] text-piedra-600">Para Andreani y Correo Argentino: desde dónde se despacha y el paquete típico.</p>
          <div className="grid grid-cols-[2fr_1fr] gap-3">{text("origin_street", "Calle")}{text("origin_number", "Número")}</div>
          <div className="grid grid-cols-2 gap-3">
            {text("origin_city", "Localidad")}
            {text("origin_postal_code", "Código postal")}
          </div>
          <div>
            <label htmlFor="s-origin_province" className="etiqueta">Provincia</label>
            <select id="s-origin_province" value={s.origin_province} onChange={(e) => set("origin_province", e.target.value)} className="campo">{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select>
          </div>
          <div className="grid grid-cols-2 gap-3">{text("sender_name", "Remitente")}{text("sender_tax_id", "CUIT del remitente", { inputMode: "numeric" })}</div>
          <div className="grid grid-cols-4 gap-2">
            {text("package_weight_g", "Peso (g)", { inputMode: "numeric" })}
            {text("package_length_cm", "Largo (cm)", { inputMode: "numeric" })}
            {text("package_width_cm", "Ancho (cm)", { inputMode: "numeric" })}
            {text("package_height_cm", "Alto (cm)", { inputMode: "numeric" })}
          </div>
          <p className="text-[12px] text-piedra-600">Peso y medidas son por unidad: se multiplican por la cantidad de productos del pedido.</p>
        </div>
      </Panel>

      <div className="flex items-center gap-3 xl:col-span-2">
        <button onClick={save} disabled={busy} className="btn-negro">{busy ? "Guardando..." : "Guardar ajustes"}</button>
        {msg && <p className={`text-[14px] font-medium ${msg.ok ? "text-emerald-800" : "text-red-700"}`} role="status">{msg.text}</p>}
      </div>
    </div>
  );
}
