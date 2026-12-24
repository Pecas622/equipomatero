import type { Category, Settings } from "../types";

// Categorías iniciales. Se cambian, agregan o reordenan desde el panel (Ajustes).
// "Personalizados" no es una categoría: muestra todo lo que se puede grabar.
export const DEFAULT_CATEGORIES: Category[] = [
  { slug: "mates", name: "Mates", description: "Imperiales, camioneros, torpedos y más.", image: "", position: 0 },
  { slug: "bombillas", name: "Bombillas", description: "Acero, alpaca y pico de loro.", image: "", position: 1 },
  { slug: "accesorios", name: "Accesorios", description: "Materas, yerberas y todo para tu equipo.", image: "", position: 2 },
  { slug: "combos", name: "Combos", description: "Mate y bombilla listos para regalar.", image: "", position: 3 },
];

// Valores de los ajustes hasta que el panel los cambie.
export const DEFAULT_SETTINGS: Settings = {
  whatsapp: "5492615874339",
  instagram: "equipomatero.mza",
  email: "",
  hero_image: "",
  hero_title: "El mate es parte de nuestra identidad.",
  hero_subtitle: "Descubrí nuestra colección de mates, bombillas y accesorios.",
  categories: DEFAULT_CATEGORIES,
  engraving_process: "",
  shipping_info: "",
  payment_info: "",
  about: "",
  exchange_policy: "",
  free_shipping_over: 0,
  pickup_enabled: false,
  pickup_address: "",
  transfer_enabled: false,
  transfer_info: "",
  transfer_discount_pct: 0,
  pending_minutes: 60,
  shipping_mode: "tabla",
  origin_postal_code: "",
  origin_street: "",
  origin_number: "",
  origin_city: "",
  origin_province: "Mendoza",
  sender_name: "",
  sender_tax_id: "",
  package_weight_g: 600,
  package_height_cm: 15,
  package_width_cm: 15,
  package_length_cm: 20,
};
