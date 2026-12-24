"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ars } from "@/lib/money";
import { useQuote } from "@/lib/useQuote";
import { useCart } from "./CartProvider";
import { CartLines } from "./CartLines";
import { CloseIcon } from "./icons";

export function CartDrawer({ freeShippingOver }: { freeShippingOver: number }) {
  const { items, open, setOpen, count } = useCart();
  const path = usePathname();
  const { quote } = useQuote(items, {}, open);
  useEffect(() => setOpen(false), [path, setOpen]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  const subtotal = quote?.subtotal ?? items.reduce((n, i) => n + i.price * i.quantity, 0);
  const missing = freeShippingOver > 0 ? Math.max(0, freeShippingOver - subtotal) : 0;

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-negro/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-hueso transition-transform duration-300 ease-out ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-negro/10 px-5">
          <h2 className="text-[17px] font-semibold">Tu carrito {count > 0 && <span className="text-piedra-600">({count})</span>}</h2>
          <button className="-mr-2 grid h-11 w-11 place-items-center" onClick={() => setOpen(false)} aria-label="Cerrar carrito">
            <CloseIcon />
          </button>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <p className="titulo text-[32px]">Tu carrito está vacío</p>
            <Link href="/coleccion" className="btn-negro" onClick={() => setOpen(false)}>Ver la colección</Link>
          </div>
        ) : (
          <>
            {freeShippingOver > 0 && (
              <div className="border-b border-negro/10 px-5 py-3">
                <p className="text-[13px]">{missing > 0 ? <>Te faltan <b>{ars(missing)}</b> para el envío gratis</> : <b>Tenés envío gratis</b>}</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-negro/10">
                  <div className="h-full bg-verde transition-all" style={{ width: `${Math.min(100, (subtotal / freeShippingOver) * 100)}%` }} />
                </div>
              </div>
            )}
            <div className="flex-1 overflow-y-auto px-5">
              <CartLines quote={quote} onNavigate={() => setOpen(false)} />
            </div>
            <div className="border-t border-negro/10 p-5">
              <div className="flex justify-between text-[15px]">
                <span>Subtotal</span>
                <span className="font-semibold tabular-nums">{ars(subtotal)}</span>
              </div>
              <p className="mt-1 text-[13px] text-piedra-600">El envío y los descuentos se calculan en el próximo paso.</p>
              <Link href="/checkout" className="btn-negro mt-4 w-full" onClick={() => setOpen(false)}>Finalizar compra</Link>
              <Link href="/carrito" className="mt-2 block py-2 text-center text-[14px] underline underline-offset-4" onClick={() => setOpen(false)}>Ver carrito</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
