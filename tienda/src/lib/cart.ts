// Carrito guardado en el navegador. Solo guarda qué talle y cuántos: precios y stock los da siempre el servidor.
export type CartItem = {
  variant_id: string;
  product_id: string;
  slug: string;
  name: string;
  size: string;
  price: number; // referencia para mostrar; el total real sale de la cotización
  image: string | null;
  quantity: number;
};

export const MAX_QTY = 10;

export function addItem(cart: CartItem[], item: CartItem, maxStock = MAX_QTY): CartItem[] {
  const limit = Math.min(MAX_QTY, maxStock);
  const found = cart.find((c) => c.variant_id === item.variant_id);
  if (found) return cart.map((c) => (c.variant_id === item.variant_id ? { ...c, quantity: Math.min(limit, c.quantity + item.quantity) } : c));
  return [...cart, { ...item, quantity: Math.min(limit, Math.max(1, item.quantity)) }];
}

export function setQuantity(cart: CartItem[], variantId: string, quantity: number): CartItem[] {
  if (quantity < 1) return cart.filter((c) => c.variant_id !== variantId);
  return cart.map((c) => (c.variant_id === variantId ? { ...c, quantity: Math.min(MAX_QTY, quantity) } : c));
}

export function removeItem(cart: CartItem[], variantId: string) {
  return cart.filter((c) => c.variant_id !== variantId);
}

export const count = (cart: CartItem[]) => cart.reduce((n, c) => n + c.quantity, 0);

export function parseCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter((c) => c && typeof c.variant_id === "string" && Number.isInteger(c.quantity) && c.quantity > 0)
      .slice(0, 30)
      .map((c) => ({ ...c, quantity: Math.min(MAX_QTY, c.quantity) }));
  } catch {
    return [];
  }
}
