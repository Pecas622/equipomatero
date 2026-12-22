"use client";

import { useState } from "react";
import { imageUrl } from "@/lib/images";
import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";
import { PlusIcon } from "./icons";

// Agregar rápido desde la grilla: si hay un solo talle con stock lo agrega directo; si no, deja elegir.
export function QuickAdd({ product: p }: { product: Product }) {
  const { add } = useCart();
  const [open, setOpen] = useState(false);
  const avail = p.product_variants.filter((v) => v.stock > 0);
  const addSize = (id: string) => {
    const v = p.product_variants.find((x) => x.id === id)!;
    add({ variant_id: v.id, product_id: p.id, slug: p.slug, name: p.name, size: v.size, price: p.price, image: imageUrl(p.product_images[0]?.path), quantity: 1 }, v.stock);
    setOpen(false);
  };
  return (
    <div className="relative shrink-0">
      <button
        onClick={() => (avail.length === 1 ? addSize(avail[0].id) : setOpen((o) => !o))}
        className="grid h-10 w-10 place-items-center rounded-full border border-negro/15 transition-colors hover:border-negro hover:bg-negro hover:text-hueso"
        aria-label={`Agregar ${p.name} al carrito`}
        aria-expanded={open}
      >
        <PlusIcon />
      </button>
      {open && (
        <div className="absolute bottom-12 right-0 z-10 w-48 rounded-2xl bg-white p-3 shadow-xl shadow-negro/10 ring-1 ring-negro/5">
          <p className="mb-2 text-[12px] font-medium text-piedra-600">Elegí tu talle</p>
          <div className="flex flex-wrap gap-1.5">
            {avail.map((v) => (
              <button key={v.id} onClick={() => addSize(v.id)} className="h-10 min-w-10 rounded-lg border border-negro/15 px-2 text-[14px] font-medium hover:bg-negro hover:text-hueso">
                {v.size}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
