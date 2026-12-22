import { describe, expect, it } from "vitest";
import { checkEngraving, describeEngraving, lineKey, normalizeConfig } from "./engraving";

const cfg = normalizeConfig({ enabled: true, fields: ["nombre", "iniciales"], max_length: 10, fonts: ["Clásica", "Manuscrita"], locations: ["Frente", "Virola"], designs: [], price: 3000 });

describe("grabado", () => {
  it("acepta un grabado válido y lo limpia", () => {
    const r = checkEngraving(cfg, { nombre: "  Juan   Pablo ", font: "Clásica", location: "Frente" }, "Mate");
    expect(r).toEqual({ ok: true, value: { nombre: "Juan Pablo", font: "Clásica", location: "Frente" } });
  });
  it("rechaza campos no habilitados, textos largos y opciones inventadas", () => {
    expect(checkEngraving(cfg, { texto: "hola", font: "Clásica", location: "Frente" }, "Mate").ok).toBe(false);
    expect(checkEngraving(cfg, { nombre: "Maximiliano Andrés", font: "Clásica", location: "Frente" }, "Mate").ok).toBe(false);
    expect(checkEngraving(cfg, { iniciales: "ABCDE", font: "Clásica", location: "Frente" }, "Mate").ok).toBe(false);
    expect(checkEngraving(cfg, { nombre: "Juan", font: "Comic Sans", location: "Frente" }, "Mate").ok).toBe(false);
    expect(checkEngraving(cfg, { nombre: "Juan", font: "Clásica" }, "Mate").ok).toBe(false);
  });
  it("sin grabado está bien, salvo que el producto se venda solo grabado", () => {
    expect(checkEngraving(cfg, null, "Mate")).toEqual({ ok: true, value: null });
    expect(checkEngraving({ ...cfg, required: true }, {}, "Mate").ok).toBe(false);
    expect(checkEngraving(normalizeConfig(null), { nombre: "Juan" }, "Mate").ok).toBe(false);
  });
  it("no deja meter etiquetas en el texto", () => {
    const r = checkEngraving(cfg, { nombre: "<b>Ana</b>", font: "Clásica", location: "Frente" }, "Mate");
    expect(r.ok && r.value?.nombre).toBe("bAna/b");
  });
  it("arma la clave de línea y la descripción", () => {
    expect(lineKey("p~1", null)).toBe("p~1");
    expect(lineKey("p~1", { nombre: "Ana" })).not.toBe(lineKey("p~1", { nombre: "Juan" }));
    expect(describeEngraving({ nombre: "Ana", font: "Clásica" })).toBe("Nombre: «Ana» · Tipografía: Clásica");
  });
});
