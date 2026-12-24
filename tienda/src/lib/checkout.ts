// Validación del formulario de compra. Se usa en el navegador y se repite en el servidor y en la base.
export type CheckoutForm = {
  name: string;
  email: string;
  phone: string;
  delivery: "envio" | "retiro";
  payment_method: "mercadopago" | "transferencia";
  province: string;
  city: string;
  postal_code: string;
  address: string;
  notes: string;
};

export const emptyForm: CheckoutForm = {
  name: "", email: "", phone: "", delivery: "envio", payment_method: "mercadopago", province: "", city: "", postal_code: "", address: "", notes: "",
};

export function validateCheckout(f: CheckoutForm) {
  const e: Partial<Record<keyof CheckoutForm, string>> = {};
  if (f.name.trim().length < 3 || !f.name.trim().includes(" ")) e.name = "Escribí nombre y apellido.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = "Revisá el email.";
  const digits = f.phone.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) e.phone = "Escribí un teléfono con código de área.";
  if (f.delivery === "envio") {
    if (!f.province) e.province = "Elegí la provincia.";
    if (f.city.trim().length < 2) e.city = "Escribí la ciudad.";
    if (!/^[A-Za-z]?\d{4}[A-Za-z]{0,3}$/.test(f.postal_code.trim())) e.postal_code = "Código postal de 4 números (por ejemplo 5500).";
    if (f.address.trim().length < 4) e.address = "Escribí calle y número.";
  }
  if (f.notes.length > 500) e.notes = "Máximo 500 caracteres.";
  return e;
}

export function sanitize(input: unknown): CheckoutForm {
  const o = (input ?? {}) as Record<string, unknown>;
  const s = (k: keyof CheckoutForm, max = 160) => String(o[k] ?? "").slice(0, max);
  return {
    name: s("name", 120),
    email: s("email"),
    phone: s("phone", 30),
    delivery: o.delivery === "retiro" ? "retiro" : "envio",
    payment_method: o.payment_method === "transferencia" ? "transferencia" : "mercadopago",
    province: s("province", 60),
    city: s("city", 80),
    postal_code: s("postal_code", 10),
    address: s("address", 160),
    notes: s("notes", 500),
  };
}
