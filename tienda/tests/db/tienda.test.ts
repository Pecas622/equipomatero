import { initializeApp as clientApp } from "firebase/app";
import { collection, connectFirestoreEmulator, doc, getDocs, getFirestore as clientDb, setDoc } from "firebase/firestore";
import { afterAll, describe, expect, it } from "vitest";
import { adminDb } from "@/lib/firebase/admin";
import {
  applyPayment, createOrder, dashboard, expirePendingOrders, isAdmin, orderById, orderByToken, quoteCart, saveCarrierQuote, saveProduct, setOrderStatus,
} from "@/lib/tienda/db";
import { customer, fixture, item, quoteInput, stockOf } from "./helpers";
import { NO_ENGRAVING } from "@/lib/types";

afterAll(async () => {
  const orders = await adminDb().collection("orders").where("email", "==", "ana@prueba.test").get();
  await Promise.all(orders.docs.map((d) => d.ref.delete()));
});

describe("desde el navegador", () => {
  it("no se puede leer ni escribir nada directo en la base (reglas)", async () => {
    const app = clientApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, apiKey: "demo" }, "navegador");
    const db = clientDb(app);
    const [host, port] = process.env.FIRESTORE_EMULATOR_HOST!.split(":");
    connectFirestoreEmulator(db, host, Number(port));
    await expect(getDocs(collection(db, "products"))).rejects.toMatchObject({ code: "permission-denied" });
    await expect(getDocs(collection(db, "orders"))).rejects.toMatchObject({ code: "permission-denied" });
    await expect(setDoc(doc(db, "products/hack"), { name: "x", price: 1 })).rejects.toMatchObject({ code: "permission-denied" });
  });
});

describe("pedido", () => {
  it("toma precios de la base, descuenta stock y no deja vender de más", async () => {
    const f = await fixture([["32", 2], ["34", 0]], 50000);
    const order = await createOrder([{ variant_id: f.variants["32"], quantity: 2, unit_price: 1 } as never], customer, null, null);
    expect(order.total).toBe(50000 * 2 + 5000); // envío Mendoza del seed
    expect(await stockOf(f.variants["32"])).toBe(0);
    await expect(createOrder(item(f.variants["32"]), customer, null, null)).rejects.toThrow(/agotó/);
    await expect(createOrder(item(f.variants["34"]), customer, null, null)).rejects.toThrow();
  });

  it("dos compras simultáneas por la última unidad: solo una pasa", async () => {
    const f = await fixture([["36", 1]]);
    const tries = await Promise.allSettled([1, 2, 3].map(() => createOrder(item(f.variants["36"]), customer, null, null)));
    expect(tries.filter((t) => t.status === "fulfilled")).toHaveLength(1);
    expect(await stockOf(f.variants["36"])).toBe(0);
  });

  it("valida los datos del comprador en el servidor", async () => {
    const f = await fixture([["30", 3]]);
    await expect(createOrder(item(f.variants["30"]), { ...customer, email: "no-es-email" }, null, null)).rejects.toThrow(/email/i);
    expect(await stockOf(f.variants["30"])).toBe(3);
  });

  it("no acepta talles inventados ni repetidos en el carrito", async () => {
    const f = await fixture([["30", 3]], 10000);
    const fake = await quoteCart(quoteInput([{ variant_id: `${f.id}~inventado`, quantity: 1 }], { province: "Mendoza" }), null);
    expect(fake.ok).toBe(false);
    const dup = await quoteCart(quoteInput([{ variant_id: f.variants["30"], quantity: 2 }, { variant_id: f.variants["30"], quantity: 2 }], { province: "Mendoza" }), null);
    expect(dup.ok).toBe(false);
  });

  it("cobra el grabado, lo guarda en el pedido y suma el stock de líneas grabadas y sin grabar", async () => {
    const engraving = { enabled: true, fields: ["nombre"], max_length: 10, fonts: ["Clásica"], locations: [], designs: [], price: 3000, required: false, note: "" };
    const f = await fixture([["Único", 3]], 20000, { engraving });
    const v = f.variants["Único"];
    const ana = { nombre: "Ana", iniciales: "", texto: "", font: "Clásica", location: "", design: "" };
    const q = await quoteCart(quoteInput([{ variant_id: v, quantity: 1 }, { variant_id: v, quantity: 1, engraving: ana } as never], { province: "Mendoza" }), null);
    expect(q.ok).toBe(true);
    expect(q.subtotal).toBe(20000 + 23000);
    const tooMany = await quoteCart(quoteInput([{ variant_id: v, quantity: 2 }, { variant_id: v, quantity: 2, engraving: ana } as never], { province: "Mendoza" }), null);
    expect(tooMany.ok).toBe(false);
    const sinLetra = await quoteCart(quoteInput([{ variant_id: v, quantity: 1, engraving: { ...ana, font: "" } } as never], { province: "Mendoza" }), null);
    expect(sinLetra.ok).toBe(false);
    const order = await createOrder([{ variant_id: v, quantity: 2, engraving: ana } as never], customer, null, null);
    const saved = (await orderById(order.id))!;
    expect(saved.items[0].engraving).toMatchObject({ nombre: "Ana", font: "Clásica" });
    expect(saved.items[0].unit_price).toBe(23000);
    expect(await stockOf(v)).toBe(1);
  });

  it("no acepta grabado en un producto que no lo tiene", async () => {
    const f = await fixture([["Único", 3]], 20000);
    const q = await quoteCart(quoteInput([{ variant_id: f.variants["Único"], quantity: 1, engraving: { nombre: "Ana", iniciales: "", texto: "", font: "", location: "", design: "" } } as never], { province: "Mendoza" }), null);
    expect(q.ok).toBe(false);
  });

  it("aplica cupones válidos y rechaza vencidos", async () => {
    const f = await fixture([["30", 5]], 100000);
    const ok = await quoteCart(quoteInput(item(f.variants["30"]), { code: "prueba10", province: "Córdoba" }), null);
    expect(ok).toMatchObject({ ok: true, subtotal: 100000, discount: 10000, shipping: 9000, total: 99000, discount_code: "PRUEBA10" });
    const bad = await quoteCart(quoteInput(item(f.variants["30"]), { code: "VENCIDO", province: "Córdoba" }), null);
    expect(bad.ok).toBe(false);
    expect(bad.discount).toBe(0);
  });

  it("envío gratis desde el monto configurado y descuento por transferencia", async () => {
    const f = await fixture([["30", 5]], 80000);
    const q = await quoteCart(quoteInput(item(f.variants["30"], 2), { province: "Córdoba", payment_method: "transferencia" }), null);
    expect(q).toMatchObject({ subtotal: 160000, shipping: 0, discount: 16000, total: 144000 });
  });

  it("usa la cotización del operador solo si coincide el código postal", async () => {
    const f = await fixture([["30", 5]], 10000);
    const id = await saveCarrierQuote({ carrier: "Andreani", service: "Estándar", postal_code: "5501", price: 7777, eta: "2 días" });
    const good = await quoteCart(quoteInput(item(f.variants["30"]), { province: "Mendoza", postal_code: "5501" }), id);
    expect(good).toMatchObject({ shipping: 7777, shipping_service: "Andreani · Estándar" });
    const other = await quoteCart(quoteInput(item(f.variants["30"]), { province: "Mendoza", postal_code: "5000" }), id);
    expect(other.shipping).toBe(5000);
  });

  it("el cupón suma un uso por pedido y lo devuelve si se cancela", async () => {
    const f = await fixture([["30", 5]], 10000);
    const coupon = (await adminDb().collection("discounts").where("code", "==", "PRUEBA10").get()).docs[0];
    const before = coupon.data().uses as number;
    const order = await createOrder(item(f.variants["30"]), customer, "PRUEBA10", null);
    expect((await coupon.ref.get()).data()!.uses).toBe(before + 1);
    await setOrderStatus(order.id, "cancelado", null, null, "test");
    expect((await coupon.ref.get()).data()!.uses).toBe(before);
  });
});

describe("pagos y estados", () => {
  it("solo marca pagado si el monto alcanza; cancelar devuelve el stock una sola vez", async () => {
    const f = await fixture([["32", 3]], 20000);
    const order = await createOrder(item(f.variants["32"], 2), customer, null, null);
    await applyPayment(order.id, "111", "approved", 100);
    expect((await orderById(order.id))!.status).toBe("pendiente");
    await applyPayment(order.id, "112", "approved", order.total);
    expect(await orderById(order.id)).toMatchObject({ status: "pagado", payment_status: "aprobado" });
    // El mismo aviso dos veces no cambia nada
    expect(await applyPayment(order.id, "112", "approved", order.total)).toMatchObject({ already: true });

    await setOrderStatus(order.id, "cancelado", null, null, "test");
    expect(await stockOf(f.variants["32"])).toBe(3);
    await setOrderStatus(order.id, "cancelado", null, null, "test");
    expect(await stockOf(f.variants["32"])).toBe(3);
    await expect(setOrderStatus(order.id, "pagado", null, null, "test")).rejects.toThrow(/reabrir/);
  });

  it("libera el stock de los pedidos impagos vencidos", async () => {
    const f = await fixture([["34", 1]]);
    const order = await createOrder(item(f.variants["34"]), customer, null, null);
    await adminDb().collection("orders").doc(order.id).update({ created_at: new Date(Date.now() - 3 * 3600_000).toISOString() });
    await expirePendingOrders();
    expect(await stockOf(f.variants["34"])).toBe(1);
    expect((await orderById(order.id))!.status).toBe("cancelado");
  });

  it("el comprador ve su pedido solo con el token", async () => {
    const f = await fixture([["30", 2]]);
    const order = await createOrder(item(f.variants["30"]), { ...customer, payment_method: "transferencia" }, null, null);
    expect((await orderByToken(order.token))!.number).toBe(order.number);
    expect(await orderByToken("0".repeat(36))).toBeNull();
    expect(await orderByToken("no-es-token")).toBeNull();
  });

  it("los números de pedido no se repiten aunque entren juntos", async () => {
    const f = await fixture([["30", 10]], 1000);
    const orders = await Promise.all([1, 2, 3, 4].map(() => createOrder(item(f.variants["30"]), customer, null, null)));
    expect(new Set(orders.map((o) => o.number)).size).toBe(4);
  });
});

const EXTRA = { category: "mates", material: "", is_bestseller: false, is_gift: false, seasons: [] as string[], engraving: NO_ENGRAVING };

describe("panel", () => {
  it("solo los usuarios habilitados son administradores", async () => {
    expect(await isAdmin("admin-prueba")).toBe(true);
    expect(await isAdmin("cliente-prueba")).toBe(false);
  });

  it("guardar un producto conserva el id de los talles que ya existían", async () => {
    const f = await fixture([["30", 1], ["32", 1]], 1000);
    await saveProduct(f.id, {
      name: "Renombrado", slug: f.slug, brand: "", description: "", price: 2000, compare_at_price: null, is_active: true, is_featured: false, is_new: false, position: 0, ...EXTRA,
      variants: [{ id: f.variants["30"], size: "30", stock: 5 }, { size: "34", stock: 2 }],
    });
    const snap = await adminDb().collection("products").doc(f.id).get();
    const variants = snap.data()!.variants as { id: string; size: string }[];
    expect(variants.map((v) => v.size)).toEqual(["30", "34"]);
    expect(variants[0].id).toBe(f.variants["30"]);
    expect(variants[1].id.startsWith(`${f.id}~`)).toBe(true);
  });

  it("no deja dos productos con la misma dirección web", async () => {
    const a = await fixture([["30", 1]]);
    await expect(saveProduct(null, {
      name: "Otro", slug: a.slug, brand: "", description: "", price: 1000, compare_at_price: null, is_active: true, is_featured: false, is_new: false, position: 0, ...EXTRA, variants: [{ size: "Único", stock: 1 }],
    })).rejects.toThrow(/dirección web/);
  });

  it("el tablero calcula ventas y stock", async () => {
    const d = await dashboard();
    expect(d).toHaveProperty("revenue");
    expect(d.units_in_stock).toBeGreaterThan(0);
  });
});
