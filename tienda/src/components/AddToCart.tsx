"use client";

import { useEffect, useState } from "react";
import { sortSizes } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";
import { track } from "@/lib/pixel";
import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";
import { QtyStepper } from "./QtyStepper";
import { SizeGuide } from "./SizeGuide";

export function AddToCart({ product: p }: { product: Product }) {
  const { add, items } = useCart();
  const order = sortSizes(p.product_variants.map((v) => v.size));
  const variants = [...p.product_variants].sort((a, b) => order.indexOf(a.size) - order.indexOf(b.size));
  const avail = variants.filter((v) => v.stock > 0);
  const [variantId, setVariantId] = useState<string | null>(avail.length === 1 ? avail[0].id : null);
  const [qty, setQty] = useState(1);
  const [hint, setHint] = useState(false);
  const v = variants.find((x) => x.id === variantId);
  const inCart = items.find((i) => i.variant_id === variantId)?.quantity ?? 0;
  const max = v ? Math.max(0, Math.min(10, v.stock) - inCart) : 1;

  useEffect(() => {
    track("ViewContent", { content_ids: [p.id], content_type: "product", value: p.price, currency: "ARS" });
  }, [p.id, p.price]);
  useEffect(() => setQty(1), [variantId]);

  if (!avail.length) {
    return <p className="mt-8 rounded-2xl bg-piedra-100 px-5 py-4 text-[15px] font-medium">Sin stock por ahora. Escribinos y te avisamos cuando vuelva.</p>;
  }

  return (
    <div className="mt-8">
      <div className="flex items-baseline justify-between">
        <p className="text-[15px] font-semibold">Talle {v ? <span className="font-normal text-piedra-600">· {v.size}</span> : null}</p>
        <SizeGuide selected={v?.size} />
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Elegí tu talle">
        {variants.map((x) => {
          const out = x.stock === 0;
          const on = x.id === variantId;
          return (
            <button key={x.id} type="button" role="radio" aria-checked={on} disabled={out} onClick={() => { setVariantId(x.id); setHint(false); }}
              aria-label={out ? `Talle ${x.size}, agotado` : `Talle ${x.size}`}
              className={`relative h-12 rounded-xl border text-[15px] font-semibold transition-colors ${on ? "border-negro bg-negro text-hueso" : out ? "cursor-not-allowed border-negro/10 text-piedra-400" : "border-negro/20 hover:border-negro"}`}>
              {x.size}
              {out && <span className="absolute inset-x-2 top-1/2 h-px -rotate-[20deg] bg-piedra-400" aria-hidden />}
            </button>
          );
        })}
      </div>
      {v && v.stock <= 2 && <p className="mt-2 text-[13px] font-medium text-verde">{v.stock === 1 ? "Queda 1" : `Quedan ${v.stock}`}</p>}
      {hint && <p className="mt-2 text-[14px] font-medium text-red-700">Elegí un talle para seguir.</p>}

      <div className="mt-5 flex gap-3">
        <QtyStepper value={qty} max={Math.max(1, max)} onChange={(n) => setQty(Math.max(1, Math.min(max || 1, n)))} />
        <button
          type="button"
          className="btn-negro flex-1"
          disabled={Boolean(v) && max === 0}
          onClick={() => {
            if (!v) return setHint(true);
            add({ variant_id: v.id, product_id: p.id, slug: p.slug, name: p.name, size: v.size, price: p.price, image: imageUrl(p.product_images[0]?.path), quantity: qty }, v.stock);
          }}
        >
          {v && max === 0 ? "Ya tenés todo el stock en el carrito" : "Agregar al carrito"}
        </button>
      </div>
    </div>
  );
}
