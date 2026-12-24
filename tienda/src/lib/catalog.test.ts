import { describe, expect, it } from "vitest";
import { facets, filterProducts, parseQuery } from "./catalog";
import { normalizeConfig } from "./engraving";
import { NO_ENGRAVING, type Product } from "./types";

const p = (id: string, price: number, opts: [string, number][], extra: Partial<Product> = {}): Product => ({
  id, slug: id, name: `Mate ${id}`, brand: "", description: "", category: "mates", material: "", price, compare_at_price: null, is_active: true,
  is_featured: false, is_new: false, is_bestseller: false, is_gift: false, seasons: [], position: 0, created_at: `2026-12-0${id}T00:00:00Z`,
  engraving: NO_ENGRAVING, product_images: [],
  product_variants: opts.map(([size, stock], i) => ({ id: `${id}-${size}`, size, stock, position: i })),
  ...extra,
});

const list = [
  p("1", 50000, [["Negro", 1]], { material: "Calabaza", is_featured: true }),
  p("2", 70000, [["Marrón", 0]], { category: "bombillas", material: "Alpaca" }),
  p("3", 60000, [["Marrón", 2], ["Negro", 0]], { is_new: true, is_gift: true, seasons: ["navidad"], material: "calabaza", engraving: normalizeConfig({ enabled: true, fields: ["nombre"] }) }),
];

describe("catálogo", () => {
  it("filtra por categoría, material (sin importar mayúsculas) y opción con stock", () => {
    expect(filterProducts(list, { categoria: "bombillas" }).map((x) => x.id)).toEqual(["2"]);
    expect(filterProducts(list, { material: "CALABAZA" }).map((x) => x.id).sort()).toEqual(["1", "3"]);
    expect(filterProducts(list, { opcion: "negro" }).map((x) => x.id)).toEqual(["1"]);
  });
  it("filtra por personalizable, etiqueta y temporada", () => {
    expect(filterProducts(list, { personalizable: true }).map((x) => x.id)).toEqual(["3"]);
    expect(filterProducts(list, { etiqueta: "regalo" }).map((x) => x.id)).toEqual(["3"]);
    expect(filterProducts(list, { temporada: "navidad" }).map((x) => x.id)).toEqual(["3"]);
  });
  it("filtra por precio, ordena y deja lo agotado al final", () => {
    expect(filterProducts(list, { min: 55000, orden: "precio-asc" }).map((x) => x.id)).toEqual(["3", "2"]);
    expect(filterProducts(list, {}).map((x) => x.id)).toEqual(["1", "3", "2"]);
  });
  it("arma los filtros con lo que existe", () => {
    const f = facets(list);
    expect(f.materials).toEqual(["Alpaca", "Calabaza"]);
    expect(f.options).toEqual(["Marrón", "Negro"]);
    expect(f.anyEngraving).toBe(true);
  });
  it("lee la dirección de la página", () => {
    expect(parseQuery({ categoria: "mates", min: "$ 10.000", disponibles: "1", personalizable: "1", etiqueta: "regalo" })).toMatchObject({
      categoria: "mates", min: 10000, disponibles: true, personalizable: true, etiqueta: "regalo",
    });
    expect(parseQuery({ etiqueta: "cualquiera" }).etiqueta).toBeUndefined();
  });
});
