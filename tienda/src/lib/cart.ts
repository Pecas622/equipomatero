import { describeEngraving, hasEngraving, lineKey } from "./engraving";
import type { Engraving } from "./types";

// Carrito guardado en el navegador. Solo guarda qué opción, cuántas y qué grabado: precios y stock los da siempre el servidor.
export type CartItem = {
  key: string; // opción + grabado
  variant_id: string;
  product_id: string;
  slug: string;
  name: string;
  size: string; // nombre de la opción ("Único" si no tiene)
  price: number; // referencia para mostrar; el total real sale de la cotización
  image: string | null;
  quantity: number;
  engraving: Engraving | null;
};

export const MAX_QTY = 10;

export function addItem(cart: CartItem[], item: Omit<CartItem, "key">, maxStock = MAX_QTY): CartItem[] {
  const key = lineKey(item.variant_id, item.engraving);
  // El stock es por opción: suma lo que ya hay de esa opción en otras líneas (con otro grabado).
  const other = cart.filter((c) => c.variant_id === item.variant_id && c.key !== key).reduce((n, c) => n + c.quantity, 0);
  const limit = Math.max(0, Math.min(MAX_QTY, maxStock - other));
  const found = cart.find((c) => c.key === key);
  if (found) return cart.map((c) => (c.key === key ? { ...c, quantity: Math.min(limit, c.quantity + item.quantity) } : c));
  if (limit < 1) return cart;
  return [...cart, { ...item, key, engraving: hasEngraving(item.engraving) ? item.engraving : null, quantity: Math.min(limit, Math.max(1, item.quantity)) }];
}

export function setQuantity(cart: CartItem[], key: string, quantity: number): CartItem[] {
  if (quantity < 1) return cart.filter((c) => c.key !== key);
  return cart.map((c) => (c.key === key ? { ...c, quantity: Math.min(MAX_QTY, quantity) } : c));
}

export function removeItem(cart: CartItem[], key: string) {
  return cart.filter((c) => c.key !== key);
}

export const count = (cart: CartItem[]) => cart.reduce((n, c) => n + c.quantity, 0);

export const engravingText = (it: Pick<CartItem, "engraving">) => describeEngraving(it.engraving);

// Lo que se manda al servidor para cotizar o comprar.
export const toRequestItems = (cart: CartItem[]) => cart.map((c) => ({ variant_id: c.variant_id, quantity: c.quantity, engraving: c.engraving }));

export function parseCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter((c) => c && typeof c.variant_id === "string" && Number.isInteger(c.quantity) && c.quantity > 0)
      .slice(0, 30)
      .map((c) => {
        const engraving = c.engraving && typeof c.engraving === "object" ? (c.engraving as Engraving) : null;
        return { ...c, engraving, key: lineKey(c.variant_id, engraving), quantity: Math.min(MAX_QTY, c.quantity) };
      });
  } catch {
    return [];
  }
}

// "Único" no se muestra: es el nombre de la opción cuando el producto no tiene variantes.
export const optionLabel = (size: string) => (/^[úu]nic[oa]$/i.test(size.trim()) ? "" : size);
