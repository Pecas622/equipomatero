"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { emptyForm, validateCheckout, type CheckoutForm as Form } from "@/lib/checkout";
import { engravingText, optionLabel, toRequestItems } from "@/lib/cart";
import { ars } from "@/lib/money";
import { track } from "@/lib/pixel";
import { useQuote } from "@/lib/useQuote";
import { useCart } from "./CartProvider";
import { Summary } from "./Summary";

type Props = { mp: boolean; transfer: boolean; transferPct: number; pickup: string | null; provinces: string[]; carrierMode: boolean; whatsapp: string };
const DRAFT = "equipomatero:checkout";

export function CheckoutForm({ mp, transfer, transferPct, pickup, provinces, carrierMode, whatsapp }: Props) {
  const { items, ready, clear } = useCart();
  const [f, setF] = useState<Form>({ ...emptyForm, payment_method: mp || !transfer ? "mercadopago" : "transferencia" });
  const [touched, setTouched] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Recupera lo que la persona ya había escrito (no se guarda nada sensible).
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT) ?? "null");
      if (d && typeof d === "object") setF((x) => ({ ...x, ...d, payment_method: x.payment_method }));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      const { name, email, phone, province, city, postal_code, address, delivery } = f;
      localStorage.setItem(DRAFT, JSON.stringify({ name, email, phone, province, city, postal_code, address, delivery }));
    } catch {}
  }, [f]);
  useEffect(() => {
    if (ready && items.length) track("InitiateCheckout", { num_items: items.length, currency: "ARS" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const postalOk = /^[A-Za-z]?\d{4}[A-Za-z]{0,3}$/.test(f.postal_code.trim());
  const { quote, loading } = useQuote(items, {
    code,
    province: f.delivery === "envio" ? f.province : undefined,
    postal_code: f.delivery === "envio" && carrierMode && postalOk ? f.postal_code.trim() : undefined,
    delivery: f.delivery,
    payment_method: f.payment_method,
  });
  const errors = validateCheckout(f);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const codeError = code && quote && !quote.discount_code ? quote.errors.find((e) => /cupón/i.test(e)) : null;
  const blocking = quote?.errors.filter((e) => !/cupón/i.test(e)) ?? [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (Object.keys(errors).length) {
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    if (blocking.length) return setError(blocking[0]);
    setSending(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: toRequestItems(items),
          customer: f,
          code: quote?.discount_code ?? null,
          shipping_quote_id: quote?.shipping_quote_id ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No pudimos crear el pedido.");
      clear();
      window.location.href = data.redirect;
    } catch (err) {
      setError((err as Error).message);
      setSending(false);
    }
  };

  if (ready && !items.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="titulo text-[36px]">No hay nada en tu carrito</p>
        <Link href="/coleccion" className="btn-negro mt-6">Ver la colección</Link>
      </div>
    );
  }

  const field = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={k} className="etiqueta">{label}</label>
      <input id={k} name={k} value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} onBlur={() => setTouched(true)}
        aria-invalid={touched && Boolean(errors[k])} className={`campo ${touched && errors[k] ? "border-red-600" : ""}`} {...props} />
      {touched && errors[k] && <p className="mt-1 text-[13px] text-red-700">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-[1200px] gap-10 px-4 pb-24 pt-10 sm:px-6 md:grid-cols-[1.3fr_1fr] md:pt-14 lg:px-10">
      <div className="space-y-10">
        <h1 className="titulo text-[44px] sm:text-[56px]">Finalizar compra</h1>
        <p className="-mt-6 text-[14px] text-piedra-600">No necesitás crear una cuenta.</p>

        <fieldset className="space-y-4">
          <legend className="mb-4 text-[17px] font-semibold">Tus datos</legend>
          {field("name", "Nombre y apellido", { autoComplete: "name" })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("email", "Email", { type: "email", autoComplete: "email", inputMode: "email" })}
            {field("phone", "Teléfono (con código de área)", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "261 555 1234" })}
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-4 text-[17px] font-semibold">Entrega</legend>
          {pickup && (
            <div className="grid grid-cols-2 gap-2" role="radiogroup">
              {(["envio", "retiro"] as const).map((d) => (
                <label key={d} className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border px-4 ${f.delivery === d ? "border-negro bg-white" : "border-negro/15"}`}>
                  <input type="radio" name="delivery" id={`delivery-${d}`} checked={f.delivery === d} onChange={() => set("delivery", d)} className="h-4 w-4 accent-negro" />
                  <span className="text-[15px] font-medium">{d === "envio" ? "Envío a domicilio" : "Retiro en Mendoza"}</span>
                </label>
              ))}
            </div>
          )}
          {f.delivery === "retiro" ? (
            <p className="rounded-xl bg-white px-4 py-3 text-[14px]">Retirás en: <b>{pickup}</b>. Te avisamos cuando esté listo.</p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="province" className="etiqueta">Provincia</label>
                  <select id="province" value={f.province} onChange={(e) => set("province", e.target.value)} aria-invalid={touched && Boolean(errors.province)} className="campo">
                    <option value="">Elegí</option>
                    {provinces.map((p) => <option key={p}>{p}</option>)}
                  </select>
                  {touched && errors.province && <p className="mt-1 text-[13px] text-red-700">{errors.province}</p>}
                  {provinces.length < 24 && (
                    <p className="mt-1 text-[12px] text-piedra-600">¿No está tu provincia? {whatsapp ? <a className="link" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener">Escribinos</a> : "Escribinos"} y lo coordinamos.</p>
                  )}
                </div>
                {field("city", "Ciudad", { autoComplete: "address-level2" })}
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
                {field("postal_code", "Código postal", { autoComplete: "postal-code", inputMode: "numeric", placeholder: "5500" })}
                {field("address", "Calle, número, piso y depto", { autoComplete: "street-address" })}
              </div>
            </>
          )}
          <div>
            <label htmlFor="notes" className="etiqueta">Información adicional para la entrega (opcional)</label>
            <textarea id="notes" value={f.notes} onChange={(e) => set("notes", e.target.value)} rows={2} maxLength={500} className="campo py-3" placeholder="Horario, timbre, entre calles..." />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-4 text-[17px] font-semibold">Pago</legend>
          <div className="space-y-2">
            {mp && (
              <PayOption on={f.payment_method === "mercadopago"} onChange={() => set("payment_method", "mercadopago")} id="pago-mp" title="Mercado Pago" text="Tarjetas de crédito, débito y dinero en cuenta. Te llevamos a Mercado Pago para pagar seguro." />
            )}
            {transfer && (
              <PayOption on={f.payment_method === "transferencia"} onChange={() => set("payment_method", "transferencia")} id="pago-transferencia"
                title={`Transferencia bancaria${transferPct ? ` · ${transferPct}% off` : ""}`} text="Te mostramos los datos al confirmar. Reservamos tu pedido hasta recibir el comprobante." />
            )}
            {!mp && !transfer && <p className="rounded-xl bg-white px-4 py-3 text-[14px]">Los pagos online se están configurando. Escribinos por WhatsApp para comprar.</p>}
          </div>
        </fieldset>
      </div>

      <aside className="h-fit rounded-3xl bg-white p-6 md:sticky md:top-24">
        <h2 className="text-[17px] font-semibold">Tu pedido</h2>
        <ul className="mt-4 space-y-3">
          {items.map((i) => {
            const line = quote?.lines.find((l) => l.key === i.key);
            const grabado = engravingText(i);
            return (
              <li key={i.key} className="flex gap-3">
                <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden bg-piedra-100">
                  {i.image && <Image src={i.image} alt="" fill sizes="56px" unoptimized={i.image.endsWith(".svg")} className="object-cover" />}
                  <span className="absolute -right-0 -top-0 grid h-5 min-w-5 place-items-center bg-negro px-1 text-[11px] font-semibold text-hueso">{i.quantity}</span>
                </div>
                <div className="min-w-0 flex-1 text-[14px]">
                  <p className="truncate font-medium">{i.name}</p>
                  {optionLabel(i.size) && <p className="text-piedra-600">{optionLabel(i.size)}</p>}
                  {grabado && <p className="text-[12px] text-cuero">Grabado: {grabado}</p>}
                </div>
                <p className="text-[14px] tabular-nums">{ars((line?.unit_price ?? i.price) * i.quantity)}</p>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 border-t border-negro/10 pt-5">
          <label htmlFor="cupon" className="etiqueta">Cupón de descuento</label>
          <div className="flex gap-2">
            <input id="cupon" value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} className="campo uppercase" placeholder="CÓDIGO" autoComplete="off" />
            <button type="button" className="btn-borde shrink-0" onClick={() => setCode(codeInput.trim())} disabled={!codeInput.trim()}>Aplicar</button>
          </div>
          {codeError && <p className="mt-1 text-[13px] text-red-700">{codeError}</p>}
          {quote?.discount_code && <p className="mt-1 text-[13px] text-verde">Cupón {quote.discount_code} aplicado.</p>}
        </div>

        <div className="mt-5 border-t border-negro/10 pt-5">
          <Summary quote={quote} loading={loading} />
          {quote?.shipping_note && <p className="mt-2 text-[12px] text-piedra-600">{quote.shipping_note}</p>}
        </div>
        {blocking.length > 0 && <ul className="mt-4 space-y-1 text-[14px] font-medium text-red-700">{blocking.map((e) => <li key={e}>{e}</li>)}</ul>}
        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-[14px] font-medium text-red-800" role="alert">{error}</p>}
        <button type="submit" className="btn-negro mt-6 w-full" disabled={sending || !quote || (!mp && !transfer)}>
          {sending ? "Procesando..." : f.payment_method === "mercadopago" ? "Pagar con Mercado Pago" : "Confirmar pedido"}
        </button>
        <p className="mt-3 text-center text-[12px] text-piedra-600">Al confirmar aceptás que te contactemos por este pedido.</p>
      </aside>
    </form>
  );
}

function PayOption({ on, onChange, id, title, text }: { on: boolean; onChange: () => void; id: string; title: string; text: string }) {
  return (
    <label htmlFor={id} className={`flex cursor-pointer gap-3 rounded-xl border px-4 py-4 ${on ? "border-negro bg-white" : "border-negro/15"}`}>
      <input type="radio" id={id} name="payment" checked={on} onChange={onChange} className="mt-1 h-4 w-4 accent-negro" />
      <span>
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-[14px] text-piedra-600">{text}</span>
      </span>
    </label>
  );
}
