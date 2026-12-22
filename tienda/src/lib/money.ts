const fmt = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

export function ars(n: number) {
  return fmt.format(Math.round(n)).replace(/\u00a0/g, " ");
}

// "59.000", "59000", "$ 59.000" -> 59000. Devuelve null si no es un entero positivo.
export function parsePesos(input: string): number | null {
  const clean = input.replace(/[^\d]/g, "");
  if (!clean) return null;
  const n = Number(clean);
  return Number.isSafeInteger(n) ? n : null;
}

export function percentOff(price: number, compareAt: number | null | undefined) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}
