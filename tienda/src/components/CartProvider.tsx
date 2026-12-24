"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { addItem, count, parseCart, removeItem, setQuantity, type CartItem } from "@/lib/cart";
import { track } from "@/lib/pixel";

type Ctx = {
  items: CartItem[];
  count: number;
  ready: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (item: Omit<CartItem, "key">, maxStock: number, open?: boolean) => void;
  update: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<Ctx | null>(null);
const KEY = "equipomatero:carrito";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Recupera el carrito si la persona vuelve otro día o desde otra pestaña.
    try {
      setItems(parseCart(localStorage.getItem(KEY)));
    } catch {}
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === KEY && setItems(parseCart(e.newValue));
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items, ready]);

  const add = useCallback((item: Omit<CartItem, "key">, maxStock: number, openDrawer = true) => {
    setItems((c) => addItem(c, item, maxStock));
    if (openDrawer) setOpen(true);
    track("AddToCart", { content_ids: [item.product_id], content_type: "product", value: item.price * item.quantity, currency: "ARS" });
  }, []);
  const update = useCallback((id: string, q: number) => setItems((c) => setQuantity(c, id, q)), []);
  const remove = useCallback((id: string) => setItems((c) => removeItem(c, id)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => ({ items, count: count(items), ready, open, setOpen, add, update, remove, clear }), [items, ready, open, add, update, remove, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart fuera de CartProvider");
  return c;
}
