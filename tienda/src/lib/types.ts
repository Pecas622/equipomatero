// Una variante es una opción que se elige al comprar (color, material, modelo) y tiene su propio stock.
// El campo se llama "size" por compatibilidad con la base; en pantalla se muestra como "opción".
export type Variant = { id: string; size: string; stock: number; position: number };
export type ProductImage = { id: string; path: string; alt: string; position: number };

// Grabado y personalización: se configura por producto desde el panel.
export const ENGRAVING_FIELDS = ["nombre", "iniciales", "texto"] as const;
export type EngravingField = (typeof ENGRAVING_FIELDS)[number];
export type EngravingConfig = {
  enabled: boolean;
  fields: EngravingField[]; // qué puede escribir el cliente
  max_length: number; // por campo
  fonts: string[]; // tipografías disponibles (nombre visible)
  locations: string[]; // dónde se graba (frente, dorso, base, virola...)
  designs: string[]; // diseños opcionales (escudo, guarda...)
  price: number; // recargo por unidad grabada, en pesos (0 = sin recargo)
  required: boolean; // si el producto solo se vende grabado
  note: string; // aclaración para el cliente (demora, cuidado...)
};
export type Engraving = Partial<Record<EngravingField, string>> & { font?: string; location?: string; design?: string };

export const NO_ENGRAVING: EngravingConfig = {
  enabled: false, fields: [], max_length: 20, fonts: [], locations: [], designs: [], price: 0, required: false, note: "",
};

export type Category = { slug: string; name: string; description: string; image: string; position: number };

export const SEASONS = [
  { slug: "dia-del-padre", name: "Día del Padre" },
  { slug: "dia-de-la-madre", name: "Día de la Madre" },
  { slug: "dia-del-amigo", name: "Día del Amigo" },
  { slug: "navidad", name: "Navidad" },
  { slug: "verano", name: "Temporada de verano" },
  { slug: "fechas-especiales", name: "Fechas especiales" },
] as const;

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  category: string; // slug de la categoría
  material: string;
  price: number;
  compare_at_price: number | null;
  is_active: boolean;
  is_featured: boolean;
  is_new: boolean;
  is_bestseller: boolean;
  is_gift: boolean;
  seasons: string[];
  position: number;
  created_at: string;
  engraving: EngravingConfig;
  product_images: ProductImage[];
  product_variants: Variant[];
};

export type Settings = {
  whatsapp: string;
  instagram: string;
  email: string;
  hero_image: string;
  hero_title: string;
  hero_subtitle: string;
  categories: Category[];
  engraving_process: string;
  shipping_info: string;
  payment_info: string;
  about: string;
  exchange_policy: string;
  free_shipping_over: number;
  pickup_enabled: boolean;
  pickup_address: string;
  transfer_enabled: boolean;
  transfer_info: string;
  transfer_discount_pct: number;
  pending_minutes: number;
  shipping_mode: "tabla" | "andreani" | "correo-argentino";
  origin_postal_code: string;
  origin_street: string;
  origin_number: string;
  origin_city: string;
  origin_province: string;
  sender_name: string;
  sender_tax_id: string;
  package_weight_g: number;
  package_height_cm: number;
  package_width_cm: number;
  package_length_cm: number;
};

export type QuoteLine = {
  key: string; // variante + grabado: dos unidades con distinto grabado son líneas distintas
  variant_id: string;
  product_id: string;
  name: string;
  slug: string;
  size: string;
  unit_price: number; // ya incluye el recargo del grabado
  engraving: Engraving | null;
  engraving_price: number;
  quantity: number;
  stock: number;
  line_total: number;
};

export type Quote = {
  ok: boolean;
  errors: string[];
  lines: QuoteLine[];
  subtotal: number;
  discount: number;
  discount_name: string | null;
  discount_code: string | null;
  shipping: number;
  shipping_known: boolean;
  free_shipping: boolean;
  eta: string;
  shipping_service?: string;
  shipping_quote_id?: string | null;
  shipping_note?: string | null;
  total: number;
};

export const ORDER_STATUSES = ["pendiente", "pagado", "preparando", "enviado", "entregado", "cancelado"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PROVINCES = [
  "Buenos Aires", "Ciudad Autónoma de Buenos Aires", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos",
  "Formosa", "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis",
  "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán",
];
