import { describe, expect, it } from "vitest";
import { filterProducts, parseQuery, sortSizes } from "./catalog";
import type { Product } from "./types";

const p = (id: string, price: number, sizes: [string, number][], extra: Partial<Product> = {}): Product => ({
  id, slug: id, name: `Short ${id}`, brand: "", description: "", price, compare_at_price: null, is_active: true,
  is_featured: false, is_new: false, position: 0, created_at: `2026-12-0${id}T00:00:00Z`, product_images: [],
  product_variants: sizes.map(([size, stock], i) => ({ id: `${id}-${size}`, size, stock, position: i })),
  ...extra,
});

const list = [p("1", 50000, [["32", 1]]), p("2", 70000, [["34", 0]]), p("3", 60000, [["34", 2]], { is_new: true })];

describe("catálogo", () => {
  it("filtra por talle con stock", () => {
    expect(filterProducts(list, { talle: "34" }).map((x) => x.id)).toEqual(["3"]);
  });
  it("filtra por precio y ordena", () => {
    expect(filterProducts(list, { min: 55000, orden: "precio-asc" }).map((x) => x.id)).toEqual(["3", "2"]);
  });
  it("manda lo agotado al final", () => {
    expect(filterProducts(list, { orden: "precio-desc" }).map((x) => x.id)).toEqual(["3", "1", "2"]);
  });
  it("busca sin importar tildes ni mayúsculas", () => {
    expect(filterProducts([p("1", 1, [], { name: "Estampado Azúl" })], { q: "azul" })).toHaveLength(1);
  });
  it("ordena talles", () => {
    expect(sortSizes(["36", "M", "30", "S", "Único", "34"])).toEqual(["30", "34", "36", "S", "M", "Único"]);
  });
  it("lee la URL", () => {
    expect(parseQuery({ min: "50.000", talle: "34", disponibles: "1" })).toMatchObject({ min: 50000, talle: "34", disponibles: true });
  });
});
