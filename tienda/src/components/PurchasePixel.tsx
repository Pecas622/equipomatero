"use client";

import { useEffect } from "react";
import { track } from "@/lib/pixel";

export function PurchasePixel({ orderId, value }: { orderId: string; value: number }) {
  useEffect(() => {
    const key = `equipomatero:compra:${orderId}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {}
    track("Purchase", { value, currency: "ARS", content_type: "product" });
  }, [orderId, value]);
  return null;
}
