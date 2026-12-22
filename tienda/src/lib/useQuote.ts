"use client";

import { useEffect, useRef, useState } from "react";
import type { CartItem } from "./cart";
import type { Quote } from "./types";

type Opts = { code?: string; province?: string; postal_code?: string; delivery?: "envio" | "retiro"; payment_method?: "mercadopago" | "transferencia" };

// Pide al servidor el total real del carrito (precios, stock, descuento y envío).
export function useQuote(items: CartItem[], opts: Opts = {}, enabled = true) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const key = JSON.stringify([items.map((i) => [i.variant_id, i.quantity]), opts]);

  useEffect(() => {
    if (!enabled) return;
    if (!items.length) {
      setQuote(null);
      return;
    }
    const n = ++seq.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/cotizar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })), ...opts }),
        });
        const data = await res.json();
        if (n === seq.current) setQuote(res.ok ? data : null);
      } finally {
        if (n === seq.current) setLoading(false);
      }
    }, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  return { quote, loading };
}
