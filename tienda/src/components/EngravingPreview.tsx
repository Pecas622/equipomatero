import type { Engraving } from "@/lib/types";

// Vista previa aproximada del grabado sobre un mate dibujado. Las tipografías conocidas se muestran
// con su letra; cualquier otra que cargue el dueño se ve con la letra clásica.
export const PREVIEW_FONTS: Record<string, string> = {
  clasica: "var(--font-fraunces), Georgia, serif",
  moderna: "var(--font-inter), Arial, sans-serif",
  manuscrita: "var(--font-manuscrita), cursive",
  cursiva: "var(--font-manuscrita), cursive",
  imprenta: "ui-monospace, 'Courier New', monospace",
};

const key = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const fontFor = (name?: string) => PREVIEW_FONTS[key(name ?? "")] ?? PREVIEW_FONTS.clasica;

// Dónde va el texto según el nombre de la ubicación.
function zone(location?: string) {
  const k = key(location ?? "");
  if (/virola|borde|boca|arriba/.test(k)) return "virola";
  if (/base|abajo|pie/.test(k)) return "base";
  return "frente";
}

export function EngravingPreview({ value, productName }: { value: Engraving; productName: string }) {
  const lines = [value.nombre, value.iniciales, value.texto].filter((x): x is string => Boolean(x && x.trim()));
  const z = zone(value.location);
  const family = fontFor(value.font);
  const y = z === "virola" ? 86 : z === "base" ? 262 : 175;
  const size = (t: string, base: number) => Math.max(12, Math.min(base, Math.floor((z === "virola" ? 230 : 190) / Math.max(1, t.length) * 1.7)));
  return (
    <figure className="rounded-md border border-cafe/15 bg-crema/50 p-4">
      <svg viewBox="0 0 320 300" className="mx-auto h-auto w-full max-w-[300px]" role="img" aria-label={`Vista previa del grabado en ${productName}`}>
        {/* Mate */}
        <path d="M62 96 C40 150 52 236 112 262 L208 262 C268 236 280 150 258 96 Z" fill="#E9D8B6" stroke="#482A1C" strokeWidth="3" />
        <rect x="56" y="70" width="208" height="30" rx="6" fill="#CFC6B8" stroke="#482A1C" strokeWidth="3" />
        <path d="M118 262 L202 262 L194 282 L126 282 Z" fill="#E9D8B6" stroke="#482A1C" strokeWidth="3" />
        <path d="M196 72 L232 14" stroke="#79543B" strokeWidth="6" strokeLinecap="round" />
        {/* Texto */}
        {lines.length === 0 ? (
          <text x="160" y={y} textAnchor="middle" fontSize="15" fill="#79543B" fontFamily="var(--font-inter), sans-serif">Tu grabado va acá</text>
        ) : (
          lines.slice(0, z === "frente" ? 3 : 1).map((t, i, arr) => (
            <text key={i} x="160" y={y + (i - (arr.length - 1) / 2) * (z === "frente" ? 34 : 0) + 6} textAnchor="middle"
              fontSize={size(t, z === "frente" ? (i === 0 ? 30 : 22) : 18)} fill="#482A1C" fontFamily={family} style={{ fontFamily: family }}>
              {t}
            </text>
          ))
        )}
        {value.design && <text x="160" y={z === "frente" ? 236 : 175} textAnchor="middle" fontSize="12" fill="#79543B" fontFamily="var(--font-inter), sans-serif">Diseño: {value.design}</text>}
      </svg>
      <figcaption className="mt-2 text-center text-[12px] text-piedra-600">Vista previa aproximada. El grabado real respeta el texto exacto que escribiste.</figcaption>
    </figure>
  );
}
