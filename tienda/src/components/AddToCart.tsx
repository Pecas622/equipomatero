"use client";

import { useEffect, useMemo, useState } from "react";
import { FIELD_LABELS, checkEngraving } from "@/lib/engraving";
import { imageUrl } from "@/lib/images";
import { ars } from "@/lib/money";
import { track } from "@/lib/pixel";
import type { Engraving, Product } from "@/lib/types";
import { useCart } from "./CartProvider";
import { EngravingPreview, fontFor } from "./EngravingPreview";
import { QtyStepper } from "./QtyStepper";

const isSingle = (p: Product) => p.product_variants.length === 1 && /^[úu]nic[oa]$/i.test(p.product_variants[0].size.trim());

export function AddToCart({ product: p }: { product: Product }) {
  const { add, items } = useCart();
  const variants = p.product_variants;
  const avail = variants.filter((v) => v.stock > 0);
  const cfg = p.engraving;
  const [variantId, setVariantId] = useState<string | null>(avail.length === 1 ? avail[0].id : null);
  const [qty, setQty] = useState(1);
  const [hint, setHint] = useState<string | null>(null);
  const [wantsEngraving, setWantsEngraving] = useState(cfg.enabled && cfg.required);
  const [eng, setEng] = useState<Engraving>({ font: cfg.fonts[0], location: cfg.locations[0] });
  const [added, setAdded] = useState(false);
  const v = variants.find((x) => x.id === variantId);
  const engraving = wantsEngraving ? eng : null;
  const inCart = items.filter((i) => i.variant_id === variantId).reduce((n, i) => n + i.quantity, 0);
  const max = v ? Math.max(0, Math.min(10, v.stock) - inCart) : 1;
  const unit = p.price + (wantsEngraving ? cfg.price : 0);
  const check = useMemo(() => checkEngraving(cfg, engraving, p.name), [cfg, engraving, p.name]);

  useEffect(() => {
    track("ViewContent", { content_ids: [p.id], content_type: "product", value: p.price, currency: "ARS" });
  }, [p.id, p.price]);
  useEffect(() => setQty(1), [variantId]);
  useEffect(() => setAdded(false), [variantId, eng, wantsEngraving, qty]);

  if (!avail.length) {
    return <p className="mt-8 rounded-md bg-crema/70 px-5 py-4 text-[15px] font-medium text-cafe">Sin stock por ahora. Escribinos y te avisamos cuando vuelva.</p>;
  }

  const set = (k: keyof Engraving, value: string) => setEng((e) => ({ ...e, [k]: value }));
  const chip = (on: boolean, out = false) =>
    `relative min-h-[46px] rounded-full border px-4 text-[14px] font-medium transition-colors ${on ? "border-cafe bg-cafe text-hueso" : out ? "cursor-not-allowed border-cafe/10 text-piedra-400" : "border-cafe/25 text-cafe hover:border-cafe"}`;

  const submit = () => {
    if (!v) return setHint("Elegí una opción para seguir.");
    if (!check.ok) return setHint(check.error);
    setHint(null);
    add({ variant_id: v.id, product_id: p.id, slug: p.slug, name: p.name, size: v.size, price: unit, image: imageUrl(p.product_images[0]?.path), quantity: qty, engraving: check.value }, v.stock);
    setAdded(true);
  };

  return (
    <div className="mt-8 space-y-7">
      {!isSingle(p) && (
        <div>
          <p className="text-[15px] font-semibold text-cafe">Opción {v ? <span className="font-normal text-piedra-600">· {v.size}</span> : null}</p>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Elegí una opción">
            {variants.map((x) => {
              const out = x.stock === 0;
              const on = x.id === variantId;
              return (
                <button key={x.id} type="button" role="radio" aria-checked={on} disabled={out} onClick={() => { setVariantId(x.id); setHint(null); }}
                  aria-label={out ? `${x.size}, agotado` : x.size} className={chip(on, out)}>
                  {x.size}
                  {out && <span className="absolute inset-x-3 top-1/2 h-px -rotate-[12deg] bg-piedra-400" aria-hidden />}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {v && v.stock <= 3 && <p className="-mt-4 text-[13px] font-medium text-cuero">{v.stock === 1 ? "Queda 1 unidad" : `Quedan ${v.stock} unidades`}</p>}

      {cfg.enabled && (
        <section className="rounded-md border border-cafe/15 p-4 sm:p-5" aria-labelledby="titulo-grabado">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="titulo-grabado" className="font-serif text-[20px] text-cafe">Personalizalo con un grabado</h2>
              <p className="mt-0.5 text-[14px] text-piedra-600">{cfg.price > 0 ? `+${ars(cfg.price)} por unidad grabada.` : cfg.note ? "" : "Sin costo extra."}{cfg.required ? " Este producto se vende grabado." : ""}</p>
            </div>
            {!cfg.required && (
              <label className="flex min-h-[44px] shrink-0 items-center gap-2 text-[14px] font-medium text-cafe">
                <input type="checkbox" checked={wantsEngraving} onChange={(e) => setWantsEngraving(e.target.checked)} className="h-5 w-5 accent-cafe" />
                Quiero grabarlo
              </label>
            )}
          </div>

          {wantsEngraving && (
            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr]">
              <div className="space-y-4">
                {cfg.fields.map((f) => {
                  const limit = f === "iniciales" ? Math.min(cfg.max_length, 4) : cfg.max_length;
                  const val = eng[f] ?? "";
                  return (
                    <label key={f} className="block">
                      <span className="etiqueta flex justify-between"><span>{FIELD_LABELS[f]}</span><span className="tabular-nums">{val.length}/{limit}</span></span>
                      <input className="campo" value={val} maxLength={limit} onChange={(e) => set(f, e.target.value)}
                        placeholder={f === "nombre" ? "Ej: Juan" : f === "iniciales" ? "Ej: JP" : "Ej: El mate es de todos"}
                        style={{ fontFamily: fontFor(eng.font) }} autoComplete="off" />
                    </label>
                  );
                })}
                {cfg.fonts.length > 0 && (
                  <fieldset>
                    <legend className="etiqueta">Tipografía</legend>
                    <div className="flex flex-wrap gap-2">
                      {cfg.fonts.map((f) => <button key={f} type="button" onClick={() => set("font", f)} aria-pressed={eng.font === f} className={chip(eng.font === f)} style={{ fontFamily: fontFor(f) }}>{f}</button>)}
                    </div>
                  </fieldset>
                )}
                {cfg.locations.length > 0 && (
                  <fieldset>
                    <legend className="etiqueta">Dónde va el grabado</legend>
                    <div className="flex flex-wrap gap-2">
                      {cfg.locations.map((f) => <button key={f} type="button" onClick={() => set("location", f)} aria-pressed={eng.location === f} className={chip(eng.location === f)}>{f}</button>)}
                    </div>
                  </fieldset>
                )}
                {cfg.designs.length > 0 && (
                  <fieldset>
                    <legend className="etiqueta">Diseño (opcional)</legend>
                    <div className="flex flex-wrap gap-2">
                      {cfg.designs.map((f) => <button key={f} type="button" onClick={() => set("design", eng.design === f ? "" : f)} aria-pressed={eng.design === f} className={chip(eng.design === f)}>{f}</button>)}
                    </div>
                  </fieldset>
                )}
                {cfg.note && <p className="text-[13px] text-piedra-600">{cfg.note}</p>}
              </div>
              <div>
                <EngravingPreview value={eng} productName={p.name} />
                <p className="mt-3 rounded-md bg-crema/60 px-3 py-2 text-[13px] text-cafe">
                  <span className="font-semibold">Vas a pedir: </span>
                  {check.ok && check.value ? [check.value.nombre, check.value.iniciales, check.value.texto].filter(Boolean).map((t) => `«${t}»`).join(", ") : "completá el grabado"}
                  {eng.font ? ` · ${eng.font}` : ""}{eng.location ? ` · ${eng.location}` : ""}{eng.design ? ` · ${eng.design}` : ""}
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      <div>
        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-cafe/10 bg-hueso/95 px-4 py-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <QtyStepper value={qty} max={Math.max(1, max)} onChange={(n) => setQty(Math.max(1, Math.min(max || 1, n)))} />
          <button type="button" className="btn-negro flex-1" disabled={Boolean(v) && max === 0} onClick={submit}
            aria-label={v && max === 0 ? undefined : `Agregar al carrito · ${ars(unit * qty)}`}>
            {v && max === 0 ? "Ya tenés todo en el carrito" : <><span className="sm:hidden">Agregar · {ars(unit * qty)}</span><span className="hidden sm:inline">Agregar al carrito · {ars(unit * qty)}</span></>}
          </button>
        </div>
        {hint && <p className="mt-2 text-[14px] font-medium text-red-700" role="alert">{hint}</p>}
        {added && !hint && <p className="mt-2 text-[14px] font-medium text-cuero" role="status">Listo, lo agregamos al carrito{engraving && check.ok && check.value ? " con tu grabado" : ""}.</p>}
        {wantsEngraving && qty > 1 && <p className="mt-2 text-[13px] text-piedra-600">Las {qty} unidades llevan el mismo grabado. Para grabados distintos, agregalos de a uno.</p>}
      </div>
    </div>
  );
}
