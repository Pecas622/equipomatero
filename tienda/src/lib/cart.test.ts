import { describe, expect, it } from "vitest";
import { addItem, count, parseCart, removeItem, setQuantity, type CartItem } from "./cart";

const item = (variant_id: string, quantity = 1): CartItem => ({ variant_id, product_id: "p", slug: "s", name: "Short", size: "34", price: 1000, image: null, quantity });

describe("carrito", () => {
  it("suma el mismo talle en una línea y respeta el stock", () => {
    let c = addItem([], item("a"), 2);
    c = addItem(c, item("a"), 2);
    c = addItem(c, item("a"), 2);
    expect(c).toHaveLength(1);
    expect(c[0].quantity).toBe(2);
  });
  it("cambia cantidades y elimina", () => {
    let c = [item("a"), item("b", 2)];
    c = setQuantity(c, "a", 3);
    expect(count(c)).toBe(5);
    c = setQuantity(c, "a", 0);
    expect(c.map((x) => x.variant_id)).toEqual(["b"]);
    expect(removeItem(c, "b")).toEqual([]);
  });
  it("recupera el carrito guardado e ignora basura", () => {
    expect(parseCart("no json")).toEqual([]);
    expect(parseCart(JSON.stringify([item("a"), { variant_id: 3 }, item("b", 99)])).map((x) => x.quantity)).toEqual([1, 10]);
  });
});
