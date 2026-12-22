import { describe, expect, it } from "vitest";
import { ars, parsePesos, percentOff } from "./money";

describe("money", () => {
  it("formatea pesos sin centavos", () => {
    expect(ars(59000)).toBe("$ 59.000");
    expect(ars(0)).toBe("$ 0");
  });
  it("lee precios escritos a mano", () => {
    expect(parsePesos("$ 59.000")).toBe(59000);
    expect(parsePesos("59000")).toBe(59000);
    expect(parsePesos("")).toBeNull();
  });
  it("calcula el porcentaje de oferta", () => {
    expect(percentOff(52000, 61000)).toBe(15);
    expect(percentOff(52000, null)).toBe(0);
    expect(percentOff(52000, 50000)).toBe(0);
  });
});
