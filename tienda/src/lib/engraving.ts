import { ENGRAVING_FIELDS, NO_ENGRAVING, type Engraving, type EngravingConfig, type EngravingField } from "./types";

// Reglas del grabado. Se usan en el navegador (para avisar) y en el servidor (que es el que decide).

export const FIELD_LABELS: Record<EngravingField, string> = {
  nombre: "Nombre",
  iniciales: "Iniciales",
  texto: "Texto personalizado",
};

const clean = (s: unknown, max: number) =>
  String(s ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

// Normaliza la configuración que viene del panel o de la base.
export function normalizeConfig(raw: Partial<EngravingConfig> | null | undefined): EngravingConfig {
  if (!raw) return { ...NO_ENGRAVING };
  const list = (v: unknown, max = 12) =>
    (Array.isArray(v) ? v : [])
      .map((x) => clean(x, 40))
      .filter(Boolean)
      .filter((x, i, a) => a.indexOf(x) === i)
      .slice(0, max);
  const fields = (Array.isArray(raw.fields) ? raw.fields : []).filter((f): f is EngravingField => (ENGRAVING_FIELDS as readonly string[]).includes(f));
  const maxLength = Math.trunc(Number(raw.max_length));
  const price = Math.trunc(Number(raw.price));
  return {
    enabled: Boolean(raw.enabled) && fields.length > 0,
    fields: [...new Set(fields)],
    max_length: Number.isFinite(maxLength) && maxLength >= 1 ? Math.min(maxLength, 60) : 20,
    fonts: list(raw.fonts),
    locations: list(raw.locations),
    designs: list(raw.designs),
    price: Number.isFinite(price) && price > 0 ? price : 0,
    required: Boolean(raw.required),
    note: clean(raw.note, 300),
  };
}

export const hasEngraving = (e: Engraving | null | undefined) =>
  Boolean(e && ENGRAVING_FIELDS.some((f) => (e[f] ?? "").trim() !== ""));

// Valida lo que pidió el cliente contra la configuración del producto.
// Devuelve el grabado limpio, null si no pidió grabado, o un mensaje de error.
export function checkEngraving(config: EngravingConfig, raw: Engraving | null | undefined, productName: string): { ok: true; value: Engraving | null } | { ok: false; error: string } {
  const wants = raw && ENGRAVING_FIELDS.some((f) => clean(raw[f], 200) !== "");
  if (!wants) {
    if (config.enabled && config.required) return { ok: false, error: `${productName} se vende grabado: completá el grabado.` };
    return { ok: true, value: null };
  }
  if (!config.enabled) return { ok: false, error: `${productName} no se puede grabar.` };
  const value: Engraving = {};
  for (const f of ENGRAVING_FIELDS) {
    const v = clean(raw![f], 200);
    if (!v) continue;
    if (!config.fields.includes(f)) return { ok: false, error: `${productName}: el grabado no admite ${FIELD_LABELS[f].toLowerCase()}.` };
    const max = f === "iniciales" ? Math.min(config.max_length, 4) : config.max_length;
    if (v.length > max) return { ok: false, error: `${productName}: ${FIELD_LABELS[f].toLowerCase()} admite hasta ${max} caracteres.` };
    value[f] = v;
  }
  const pick = (k: "font" | "location" | "design", options: string[], label: string) => {
    const v = clean(raw![k], 40);
    if (!options.length) return null;
    if (!v) return k === "design" ? null : `${productName}: elegí ${label}.`;
    if (!options.includes(v)) return `${productName}: ${label} no disponible.`;
    value[k] = v;
    return null;
  };
  const err = pick("font", config.fonts, "la tipografía") ?? pick("location", config.locations, "dónde va el grabado") ?? pick("design", config.designs, "el diseño");
  if (err) return { ok: false, error: err };
  return { ok: true, value };
}

// Clave de una línea del carrito: la misma variante con distinto grabado son líneas distintas.
export function lineKey(variantId: string, e: Engraving | null | undefined) {
  if (!hasEngraving(e)) return variantId;
  const parts = [...ENGRAVING_FIELDS, "font", "location", "design"].map((k) => (e as Record<string, string | undefined>)[k] ?? "");
  return `${variantId}|${parts.join("|")}`;
}

// Texto corto para carrito, pedido y panel: «Nombre: Juan · Tipografía: Clásica · Frente».
export function describeEngraving(e: Engraving | null | undefined) {
  if (!hasEngraving(e)) return "";
  const out: string[] = [];
  for (const f of ENGRAVING_FIELDS) if (e![f]) out.push(`${FIELD_LABELS[f]}: «${e![f]}»`);
  if (e!.font) out.push(`Tipografía: ${e!.font}`);
  if (e!.location) out.push(`Ubicación: ${e!.location}`);
  if (e!.design) out.push(`Diseño: ${e!.design}`);
  return out.join(" · ");
}
