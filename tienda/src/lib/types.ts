export type Variant = { id: string; size: string; stock: number; position: number };
export type ProductImage = { id: string; path: string; alt: string; position: number };
export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  is_active: boolean;
  is_featured: boolean;
  is_new: boolean;
  position: number;
  created_at: string;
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
  variant_id: string;
  product_id: string;
  name: string;
  slug: string;
  size: string;
  unit_price: number;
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
