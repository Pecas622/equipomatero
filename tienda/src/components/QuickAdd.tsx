"use client";

import Link from "next/link";
import { imageUrl } from "@/lib/images";
import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";
import { PlusIcon } from "./icons";

// Agregar rápido desde la grilla: solo si hay una única opción con stock y no hace falta grabar.
// Si hay que elegir opción o grabado, lleva a la ficha.
export function QuickAdd({ product: p }: { product: Product }) {
  const { add } = useCart();
  const avail = p.product_variants.filter((v) => v.stock > 0);
  const cls = "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-hueso/95 text-cafe shadow-sm transition-colors hover:bg-cafe hover:text-hueso sm:h-10 sm:w-10";
  if (avail.length !== 1 || (p.engraving.enabled && p.engraving.required)) {
    return (
      <Link href={`/producto/${p.slug}`} className={cls} aria-label={`Elegir opciones de ${p.name}`}>
        <PlusIcon />
      </Link>
    );
  }
  const v = avail[0];
  return (
    <button
      onClick={() => add({ variant_id: v.id, product_id: p.id, slug: p.slug, name: p.name, size: v.size, price: p.price, image: imageUrl(p.product_images[0]?.path), quantity: 1, engraving: null }, v.stock)}
      className={cls} aria-label={`Agregar ${p.name} al carrito`}>
      <PlusIcon />
    </button>
  );
}
