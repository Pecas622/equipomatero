import { describe, expect, it } from "vitest";
import { addItem, count, parseCart, removeItem, setQuantity, type CartItem } from "./cart";

const item = (variant_id: string, quantity = 1, engraving: CartItem["engraving"] = null): Omit<CartItem, "key"> => ({
  variant_id, product_id: "p", slug: "s", name: "Mate", size: "Negro", price: 1000, image: null, quantity, engraving,
});

describe("carrito", () => {
  it("suma la misma opción en una línea y respeta el stock", () => {
    let c = addItem([], item("a"), 2);
    c = addItem(c, item("a"), 2);
    c = addItem(c, item("a"), 2);
    expect(c).toHaveLength(1);
    expect(c[0].quantity).toBe(2);
  });
  it("separa en líneas distintas la misma opción con distinto grabado, sin pasarse del stock", () => {
    let c = addItem([], item("a", 1, { nombre: "Juan" }), 3);
    c = addItem(c, item("a", 1, { nombre: "Ana" }), 3);
    c = addItem(c, item("a", 5), 3);
    expect(c).toHaveLength(3);
    expect(count(c)).toBe(3);
    expect(c[0].key).not.toBe(c[1].key);
  });
  it("cambia cantidades y elimina por línea", () => {
    let c = addItem(addItem([], item("a")), item("b", 2));
    c = setQuantity(c, "a", 3);
    expect(count(c)).toBe(5);
    c = setQuantity(c, "a", 0);
    expect(c.map((x) => x.variant_id)).toEqual(["b"]);
    expect(removeItem(c, "b")).toEqual([]);
  });
  it("recupera el carrito guardado e ignora basura", () => {
    const raw = JSON.stringify([item("a"), { variant_id: 3 }, item("b", 99, { iniciales: "JP" })]);
    const c = parseCart(raw);
    expect(c.map((x) => x.quantity)).toEqual([1, 10]);
    expect(c[1].key).toContain("JP");
    expect(parseCart("no json")).toEqual([]);
  });
});
