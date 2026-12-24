import { checkEngraving, lineKey, normalizeConfig } from "./engraving";
import type { Product, Quote, Settings } from "./types";
import { NO_ENGRAVING } from "./types";
import { DEFAULT_SETTINGS } from "./tienda/defaults";
import type { QuoteRequest } from "./quote-server";

// Modo demostración: sin base de datos conectada, la tienda muestra el catálogo de muestra
// y no toma pedidos. Se apaga solo al cargar NEXT_PUBLIC_FIREBASE_PROJECT_ID.
export const isDemo = () => !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

export const DEMO_NOTICE = "Vista previa: todavía no se pueden hacer compras. Productos, fotos y precios tomados del catálogo de Equipo Matero.";

export const demoSettings: Settings = {
  ...DEFAULT_SETTINGS,
  hero_image: "/productos/catalogo/imperial-criollo-cuero-crudo.jpg",
  categories: [
    { slug: "mates", name: "Mates", description: "Imperiales, torpedos, camioneros, rancheros y galletas.", image: "/productos/catalogo/imperial-alpaca-lisa.jpg", position: 0 },
    { slug: "bombillas", name: "Bombillas", description: "Pico loro de acero y bombillones de alpaca y bronce.", image: "/productos/catalogo/pico-loro-premium.jpg", position: 1 },
    { slug: "accesorios", name: "Accesorios", description: "Materas, portamates, termos y yerberas.", image: "/productos/catalogo/portamate-cuero.jpg", position: 2 },
  ],
};

// Grabado de ejemplo para la vista previa: se activa o se cambia por producto desde el panel.
const GRABADO = normalizeConfig({
  enabled: true, fields: ["nombre", "iniciales", "texto"], max_length: 18, fonts: ["Clásica", "Moderna", "Manuscrita"],
  locations: ["Virola"], designs: [], price: 0, note: "El precio y la demora del grabado se confirman por WhatsApp.",
});

type Item = {
  slug: string; name: string; price: number; description: string; category: string; material?: string;
  photos?: number; options?: string[]; featured?: boolean; gift?: boolean; seasons?: string[]; grabado?: boolean;
};

// Catálogo real de Equipo Matero (catálogo de Canva enlazado en su Instagram, diciembre 2026).
// El stock es de muestra: se carga desde el panel.
const ITEMS: Item[] = [
  { slug: "imperial-criollo-cuero-crudo", name: "Imperial Criollo C. Crudo", price: 60000, category: "mates", material: "Calabaza", featured: true, grabado: true,
    description: "Imperial criollo de calabaza. Base 100% cuero crudo. Virola de alpaca lisa." },
  { slug: "torpedo-cincelado", name: "Torpedo Cincelado", price: 35000, category: "mates", material: "Calabaza", photos: 2, options: ["Borravino", "Negro"], featured: true, grabado: true,
    description: "Torpedo de calabaza forrado en cuero liso. Virola de alpaca cincelada. En borravino o negro." },
  { slug: "imperial-premium", name: "Imperial Premium", price: 55000, category: "mates", material: "Calabaza", featured: true, grabado: true,
    description: "Imperial de calabaza forrado en cuero crudo. Virola de alpaca lisa." },
  { slug: "torpedo-criollo-cuero-crudo", name: "Torpedo Criollo C. Crudo", price: 60000, category: "mates", material: "Calabaza", featured: true, grabado: true,
    description: "Torpedo criollo de calabaza. Base 100% cuero crudo. Virola de alpaca cincelada." },
  { slug: "torpedo-premium", name: "Torpedo Premium", price: 55000, category: "mates", material: "Calabaza", featured: true, grabado: true,
    description: "Torpedo de calabaza forrado en cuero crudo. Virola de alpaca cincelada." },
  { slug: "imperial-criollo", name: "Imperial Criollo", price: 52500, category: "mates", material: "Calabaza", gift: true, grabado: true,
    description: "Imperial criollo de calabaza. Base 100% cuero. Virola de alpaca lisa." },
  { slug: "torpedo-criollo", name: "Torpedo Criollo", price: 52500, category: "mates", material: "Calabaza", gift: true, grabado: true,
    description: "Torpedo criollo de calabaza. Base 100% cuero. Virola de alpaca cincelada." },
  { slug: "torpedo-pelota", name: "Torpedo Pelota", price: 44000, category: "mates", material: "Calabaza", featured: true, grabado: true,
    description: "Torpedo con aro de bronce, forrado en cuero gajos negro. Virola de alpaca cincelada." },
  { slug: "imperial-alpaca-lisa", name: "Imperial Alpaca Lisa", price: 35000, category: "mates", material: "Calabaza", photos: 2, options: ["Borravino", "Negro"], featured: true, grabado: true,
    description: "Imperial de calabaza forrado en cuero liso. Virola de alpaca lisa. En borravino o negro." },
  { slug: "ranchero-animal-print", name: "Ranchero Animal Print", price: 34000, category: "mates", material: "Algarrobo",
    description: "Ranchero de algarrobo, color animal print." },
  { slug: "ranchero-blanco", name: "Ranchero Blanco", price: 32000, category: "mates", material: "Algarrobo",
    description: "Ranchero de algarrobo, color blanco." },
  { slug: "imperial-cincelado-algarrobo", name: "Imperial Cincelado Algarrobo", price: 32000, category: "mates", material: "Algarrobo", grabado: true,
    description: "Imperial de algarrobo. Virola de alpaca cincelada." },
  { slug: "imperial-algarrobo", name: "Imperial Algarrobo", price: 29000, category: "mates", material: "Algarrobo", grabado: true,
    description: "Imperial de algarrobo. Virola de alpaca." },
  { slug: "criollo-con-virola", name: "Criollo con Virola", price: 29000, category: "mates", material: "Calabaza", seasons: ["verano"],
    description: "Camionero criollo de calabaza. Base de cuero. Virola de acero lisa." },
  { slug: "torpedo-algarrobo", name: "Torpedo Algarrobo", price: 28000, category: "mates", material: "Algarrobo", grabado: true,
    description: "Torpedo de algarrobo. Virola de alpaca cincelada." },
  { slug: "camionero-criollo", name: "Camionero Criollo", price: 27000, category: "mates", material: "Calabaza", seasons: ["verano"],
    description: "Camionero criollo de calabaza. Base de cuero." },
  { slug: "camionero-acero-liso", name: "Camionero Acero Liso", price: 26500, category: "mates", material: "Calabaza", photos: 2, options: ["Borravino", "Negro"], seasons: ["verano"],
    description: "Camionero de calabaza forrado en cuero liso. Virola de acero lisa. En borravino o negro." },
  { slug: "mate-galleta", name: "Mate Galleta", price: 26000, category: "mates", material: "Calabaza",
    description: "Mate galleta de calabaza. Base de cuero." },
  { slug: "camionero-algarrobo", name: "Camionero Algarrobo", price: 24000, category: "mates", material: "Algarrobo",
    description: "Camionero de algarrobo. Virola de acero lisa." },
  { slug: "pico-loro-premium", name: "Pico Loro Premium", price: 30000, category: "bombillas", material: "Alpaca y bronce", featured: true, gift: true,
    description: "Bombillón pico loro de alpaca y bronce." },
  { slug: "recto-premium", name: "Recto Premium", price: 30000, category: "bombillas", material: "Alpaca y bronce", gift: true,
    description: "Bombillón recto de alpaca y bronce." },
  { slug: "pico-loro-acero", name: "Pico Loro Acero", price: 8000, category: "bombillas", material: "Acero inoxidable",
    description: "Bombilla pico loro de acero inoxidable." },
  { slug: "termo-media-manija", name: "Termo Media Manija", price: 27000, category: "accesorios", material: "Acero", gift: true, seasons: ["verano"],
    description: "Termo de acero, color negro." },
  { slug: "portamate-cuero", name: "Portamate Cuero", price: 23000, category: "accesorios", material: "Cuero", options: ["Negro", "Marrón claro"], seasons: ["verano"],
    description: "Portamate 100% cuero. En negro o marrón claro." },
  { slug: "matera-simil-cuero", name: "Matera Símil Cuero", price: 22500, category: "accesorios", material: "Símil cuero", gift: true, seasons: ["verano"],
    description: "Matera símil cuero reforzada, con separador. Color negro." },
  { slug: "pack-yerbero", name: "Pack Yerbero", price: 12000, category: "accesorios", material: "Eco cuero",
    description: "Yerbero y azucarero de eco cuero." },
];

export const demoProducts: Product[] = ITEMS.map((it, i) => {
  const id = `em-${it.slug}`;
  const options = it.options ?? ["Único"];
  return {
    id, slug: it.slug, name: it.name, brand: "Equipo Matero", description: it.description, category: it.category, material: it.material ?? "",
    price: it.price, compare_at_price: null, is_active: true, is_featured: !!it.featured, is_new: false, is_bestseller: false, is_gift: !!it.gift,
    seasons: it.seasons ?? [], position: i + 1, created_at: "2026-12-01T00:00:00Z",
    engraving: it.grabado ? GRABADO : NO_ENGRAVING,
    product_images: Array.from({ length: it.photos ?? 1 }, (_, k) => ({
      id: `${id}-f${k}`, path: `/productos/catalogo/${it.slug}${k ? `-${k + 1}` : ""}.jpg`, alt: `${it.name}${it.options?.[k] ? ` ${it.options[k].toLowerCase()}` : ""}`, position: k,
    })),
    product_variants: options.map((o, k) => ({ id: `${id}~${k}`, size: o, stock: 10, position: k })),
  };
});

export function demoQuote(req: QuoteRequest): Quote {
  const errors: string[] = [];
  const lines = req.items.flatMap((it) => {
    for (const p of demoProducts) {
      const v = p.product_variants.find((x) => x.id === it.variant_id);
      if (!v) continue;
      const e = checkEngraving(p.engraving, it.engraving, p.name);
      if (!e.ok) {
        errors.push(e.error);
        return [];
      }
      const quantity = Math.max(0, Math.min(it.quantity, v.stock));
      if (it.quantity > v.stock) errors.push(`${p.name}: quedan ${v.stock}.`);
      const extra = e.value ? p.engraving.price : 0;
      return [{
        key: lineKey(v.id, e.value), variant_id: v.id, product_id: p.id, name: p.name, slug: p.slug, size: v.size,
        unit_price: p.price + extra, engraving: e.value, engraving_price: extra, quantity, stock: v.stock, line_total: (p.price + extra) * quantity,
      }];
    }
    errors.push("Un producto del carrito ya no está disponible.");
    return [];
  });
  if (req.code) errors.push("Cupón no válido.");
  const subtotal = lines.reduce((s, l) => s + l.line_total, 0);
  return {
    ok: errors.length === 0 && lines.length > 0,
    errors,
    lines,
    subtotal,
    discount: 0,
    discount_name: null,
    discount_code: null,
    shipping: 0,
    shipping_known: false,
    free_shipping: false,
    eta: "",
    shipping_quote_id: null,
    shipping_note: null,
    total: subtotal,
  };
}
