// Datos SOLO para el emulador local y los tests. En producción no se corre: los productos reales se cargan desde el panel.
// Los productos son de prueba (nombres, precios y stock inventados) y usan ilustraciones de /public/prueba.
// Usuarios: admin@wcoast.test (administrador) y cliente@wcoast.test (sin permisos). Clave: demo1234
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  console.error("Este script solo corre contra el emulador (FIRESTORE_EMULATOR_HOST y FIREBASE_AUTH_EMULATOR_HOST).");
  process.exit(1);
}
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "demo-wcoast";
initializeApp({ projectId });
const db = getFirestore();
const auth = getAuth();

// Limpia todo
await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${projectId}/databases/(default)/documents`, { method: "DELETE" });
await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${projectId}/accounts`, { method: "DELETE" });

for (const [uid, email, admin] of [["admin-prueba", "admin@wcoast.test", true], ["cliente-prueba", "cliente@wcoast.test", false]]) {
  await auth.createUser({ uid, email, password: "demo1234", emailVerified: true });
  if (admin) await db.doc(`admins/${uid}`).set({ email, created_at: new Date().toISOString() });
}

await db.doc("config/ajustes").set({
  whatsapp: "5492610000000", free_shipping_over: 150000, pickup_enabled: true, pickup_address: "Dirección de prueba, Mendoza",
  transfer_enabled: true, transfer_info: "Alias de prueba: WCOAST.PRUEBA", transfer_discount_pct: 10,
  about: "Texto de prueba para la sección Nosotros. Se edita desde el panel.",
});

const PROVINCES = ["Buenos Aires", "Ciudad Autónoma de Buenos Aires", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos",
  "Formosa", "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis",
  "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán"];
const rates = Object.fromEntries(PROVINCES.map((p) => [p, p === "Mendoza" ? { price: 5000, eta: "1 a 2 días hábiles", enabled: true }
  : p === "Tierra del Fuego" ? { price: 0, eta: "", enabled: false } : { price: 9000, eta: "3 a 6 días hábiles", enabled: true }]));
await db.doc("config/envios").set({ rates });

const SIZES = [["30", 2], ["32", 3], ["34", 4], ["36", 2], ["38", 1]];
const BASE = [[1, 59000, null, true, true], [2, 52000, 61000, true, false], [3, 64000, null, true, true], [4, 48000, null, true, false],
  [5, 57000, null, false, false], [6, 61000, null, false, false], [7, 40000, null, false, false]];
for (const [n, price, compare, featured, isNew] of BASE) {
  const id = `prueba${n}`;
  const hidden = n === 7;
  const name = hidden ? "Producto oculto de prueba" : `Producto de prueba ${n}`;
  await db.doc(`products/${id}`).set({
    slug: hidden ? "producto-oculto" : `producto-de-prueba-${n}`, name, brand: "Marca de prueba",
    description: hidden ? "No se ve en la tienda." : "Descripción de prueba. Se edita desde el panel.",
    price, compare_at_price: compare, is_active: !hidden, is_featured: featured, is_new: isNew, position: n,
    created_at: new Date(Date.now() - n * 86400_000).toISOString(),
    images: [
      { id: `${id}i0`, path: `/prueba/short-${hidden ? 1 : n}.svg`, alt: name, position: 0 },
      ...(hidden ? [] : [{ id: `${id}i1`, path: `/prueba/short-${n === 6 ? 1 : n + 1}.svg`, alt: `${name} (otra vista)`, position: 1 }]),
    ],
    variants: SIZES.map(([size, stock], i) => ({ id: `${id}~t${size}`, size, stock: n === 6 || (n === 3 && size === "34") ? 0 : stock, position: i + 1 })),
  });
}

const now = new Date().toISOString();
await db.collection("discounts").add({ name: "Cupón de prueba 10%", code: "PRUEBA10", kind: "percent", value: 10, min_subtotal: 0, starts_at: null, ends_at: null, max_uses: null, uses: 0, active: true, created_at: now });
await db.collection("discounts").add({ name: "Cupón de prueba vencido", code: "VENCIDO", kind: "percent", value: 20, min_subtotal: 0, starts_at: null, ends_at: new Date(Date.now() - 86400_000).toISOString(), max_uses: null, uses: 0, active: true, created_at: now });
console.log("Emulador cargado con datos de prueba.");
