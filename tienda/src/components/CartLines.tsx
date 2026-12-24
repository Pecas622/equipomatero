"use client";

import Image from "next/image";
import Link from "next/link";
import { engravingText, optionLabel } from "@/lib/cart";
import { ars } from "@/lib/money";
import type { Quote } from "@/lib/types";
import { useCart } from "./CartProvider";
import { QtyStepper } from "./QtyStepper";

export function CartLines({ quote, onNavigate }: { quote: Quote | null; onNavigate?: () => void }) {
  const { items, update, remove } = useCart();
  return (
    <ul className="divide-y divide-cafe/10">
      {items.map((it) => {
        const line = quote?.lines.find((l) => l.key === it.key);
        const price = line?.unit_price ?? it.price;
        const stock = line?.stock ?? 10;
        const engraving = engravingText(it);
        const option = optionLabel(it.size);
        return (
          <li key={it.key} className="flex gap-4 py-4">
            <Link href={`/producto/${it.slug}`} onClick={onNavigate} className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-sm bg-crema/60">
              {it.image && <Image src={it.image} alt={it.name} fill sizes="80px" unoptimized={it.image.endsWith(".svg")} className="object-cover" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/producto/${it.slug}`} onClick={onNavigate} className="block truncate font-serif text-[16px] text-cafe">{it.name}</Link>
                  {option && <p className="text-[13px] text-piedra-600">{option}</p>}
                  {engraving && <p className="mt-1 rounded-sm bg-crema/70 px-2 py-1 text-[12px] text-cafe">Grabado: {engraving}</p>}
                </div>
                <p className="shrink-0 text-[15px] font-medium tabular-nums">{ars(price * it.quantity)}</p>
              </div>
              {line && line.stock < it.quantity && (
                <p className="mt-1 text-[13px] font-medium text-red-700">{line.stock === 0 ? "Se agotó." : `Quedan ${line.stock}.`}</p>
              )}
              <div className="mt-auto flex items-center justify-between pt-2">
                <QtyStepper small value={it.quantity} max={Math.max(1, Math.min(10, stock))} onChange={(n) => update(it.key, n)} />
                <button onClick={() => remove(it.key)} className="text-[13px] text-piedra-600 underline underline-offset-4 hover:text-cafe">Quitar</button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
