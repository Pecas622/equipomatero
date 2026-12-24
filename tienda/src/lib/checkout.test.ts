import { describe, expect, it } from "vitest";
import { emptyForm, sanitize, validateCheckout } from "./checkout";

const ok = { ...emptyForm, name: "Ana Pérez", email: "ana@mail.com", phone: "261 555-1234", province: "Mendoza", city: "Godoy Cruz", postal_code: "5501", address: "San Martín 123" };

describe("checkout", () => {
  it("acepta un formulario completo", () => {
    expect(validateCheckout(ok)).toEqual({});
  });
  it("pide apellido, email y código postal válidos", () => {
    const e = validateCheckout({ ...ok, name: "Ana", email: "ana@", postal_code: "55" });
    expect(Object.keys(e).sort()).toEqual(["email", "name", "postal_code"]);
  });
  it("con retiro no pide dirección", () => {
    expect(validateCheckout({ ...ok, delivery: "retiro", province: "", city: "", postal_code: "", address: "" })).toEqual({});
  });
  it("limpia lo que llega del navegador", () => {
    const f = sanitize({ name: "x".repeat(500), delivery: "otra", payment_method: "bitcoin" });
    expect(f.name).toHaveLength(120);
    expect(f.delivery).toBe("envio");
    expect(f.payment_method).toBe("mercadopago");
  });
});
