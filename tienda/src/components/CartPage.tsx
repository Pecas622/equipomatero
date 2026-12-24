"use client";

import Link from "next/link";
import { useQuote } from "@/lib/useQuote";
import { useCart } from "./CartProvider";
import { CartLines } from "./CartLines";
import { Summary } from "./Summary";

export function CartPage() {
  const { items, ready } = useCart();
  const { quote, loading } = useQuote(items);
  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-24 pt-10 sm:px-6 md:pt-14">
      <h1 className="titulo text-[48px] sm:text-[64px]">Carrito</h1>
      {ready && items.length === 0 ? (
        <div className="mt-10 border border-dashed border-negro/20 px-6 py-16 text-center">
          <p className="titulo text-[28px]">Tu carrito está vacío</p>
          <Link href="/coleccion" className="btn-negro mt-6">Ver la colección</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 md:grid-cols-[1.4fr_1fr]">
          <CartLines quote={quote} />
          <aside className="h-fit rounded-3xl bg-white p-6 md:sticky md:top-24">
            <Summary quote={quote} loading={loading} />
            {quote && !quote.ok && quote.errors.length > 0 && (
              <ul className="mt-4 space-y-1 text-[14px] font-medium text-red-700">{quote.errors.map((e) => <li key={e}>{e}</li>)}</ul>
            )}
            <Link href="/checkout" className={`btn-negro mt-6 w-full ${quote && !quote.ok ? "pointer-events-none opacity-50" : ""}`}>Finalizar compra</Link>
            <Link href="/coleccion" className="mt-3 block py-2 text-center text-[14px] underline underline-offset-4">Seguir comprando</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
