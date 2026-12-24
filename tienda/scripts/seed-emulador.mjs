// Datos SOLO para el emulador local y los tests. En producción no se corre: los productos reales se cargan desde el panel.
// Los productos son de prueba (nombres, precios, stock y tarifas inventados) y no tienen fotos.
// Usuarios: admin@equipomatero.test (administrador) y cliente@equipomatero.test (sin permisos). Clave: demo1234
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  console.error("Este script solo corre contra el emulador (FIRESTORE_EMULATOR_HOST y FIREBASE_AUTH_EMULATOR_HOST).");
  process.exit(1);
}
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "demo-equipomatero";
initializeApp({ projectId });
const db = getFirestore();
const auth = getAuth();

// Limpia todo
await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${projectId}/databases/(default)/documents`, { method: "DELETE" });
await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${projectId}/accounts`, { method: "DELETE" });

for (const [uid, email, admin] of [["admin-prueba", "admin@equipomatero.test", true], ["cliente-prueba", "cliente@equipomatero.test", false]]) {
  await auth.createUser({ uid, email, password: "demo1234", emailVerified: true });
  if (admin) await db.doc(`admins/${uid}`).set({ email, created_at: new Date().toISOString() });
}

await db.doc("config/ajustes").set({
  whatsapp: "5492610000000", free_shipping_over: 150000, pickup_enabled: true, pickup_address: "Dirección de prueba, Mendoza",
  transfer_enabled: true, transfer_info: "Alias de prueba: EQUIPOMATERO.PRUEBA", transfer_discount_pct: 10,
  about: "Texto de prueba para la sección Nosotros. Se edita desde el panel.",
});

const PROVINCES = ["Buenos Aires", "Ciudad Autónoma de Buenos Aires", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos",
  "Formosa", "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis",
  "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán"];
const rates = Object.fromEntries(PROVINCES.map((p) => [p, p === "Mendoza" ? { price: 5000, eta: "1 a 2 días hábiles", enabled: true }
  : p === "Tierra del Fuego" ? { price: 0, eta: "", enabled: false } : { price: 9000, eta: "3 a 6 días hábiles", enabled: true }]));
await db.doc("config/envios").set({ rates });

const ENGRAVING = { enabled: true, required: false, fields: ["nombre", "iniciales"], max_length: 14, fonts: ["Clásica", "Moderna"], locations: ["Frente", "Virola"], designs: [], price: 5000, note: "" };
const NONE = { enabled: false, required: false, fields: [], max_length: 20, fonts: [], locations: [], designs: [], price: 0, note: "" };
// [n, nombre, categoría, material, precio, precio anterior, opciones, destacado, nuevo, grabado, visible]
const BASE = [
  [1, "Mate de prueba 1", "mates", "Calabaza", 30000, null, [["Único", 5]], true, false, false, true],
  [2, "Bombilla de prueba 2", "bombillas", "Alpaca", 15000, 18000, [["Único", 4]], true, false, false, true],
  [3, "Mate de prueba 3", "mates", "Calabaza", 64000, null, [["Negro", 4], ["Marrón", 0], ["Natural", 4]], true, true, true, true],
  [4, "Yerbera de prueba 4", "accesorios", "Cuero", 20000, null, [["Único", 3]], false, false, false, true],
  [5, "Mate de prueba 5", "mates", "Madera", 26000, null, [["Marrón", 2]], false, true, false, true],
  [6, "Mate de prueba 6", "mates", "Calabaza", 41000, null, [["Único", 0]], false, false, false, true],
  [7, "Producto oculto de prueba", "mates", "Calabaza", 40000, null, [["Único", 3]], false, false, false, false],
];
for (const [n, name, category, material, price, compare, options, featured, isNew, engraving, visible] of BASE) {
  const id = `prueba${n}`;
  await db.doc(`products/${id}`).set({
    slug: visible ? name.toLowerCase().replace(/ /g, "-") : "producto-oculto", name, brand: "",
    description: visible ? "Descripción de prueba. Se edita desde el panel." : "No se ve en la tienda.",
    category, material, price, compare_at_price: compare, is_active: visible, is_featured: featured, is_new: isNew,
    is_bestseller: n === 1, is_gift: n === 3, seasons: n === 3 ? ["navidad"] : [], position: n,
    engraving: engraving ? ENGRAVING : NONE,
    created_at: new Date(Date.now() - n * 86400_000).toISOString(),
    images: [],
    variants: options.map(([size, stock], i) => ({ id: `${id}~o${i}`, size, stock, position: i })),
  });
}

const now = new Date().toISOString();
await db.collection("discounts").add({ name: "Cupón de prueba 10%", code: "PRUEBA10", kind: "percent", value: 10, min_subtotal: 0, starts_at: null, ends_at: null, max_uses: null, uses: 0, active: true, created_at: now });
await db.collection("discounts").add({ name: "Cupón de prueba vencido", code: "VENCIDO", kind: "percent", value: 20, min_subtotal: 0, starts_at: null, ends_at: new Date(Date.now() - 86400_000).toISOString(), max_uses: null, uses: 0, active: true, created_at: now });
console.log("Emulador cargado con datos de prueba.");
