import { randomBytes } from "node:crypto";
import type { DocumentSnapshot, Transaction } from "firebase-admin/firestore";
import { adminDb } from "../firebase/admin";
import { normalizeConfig } from "../engraving";
import { PROVINCES, ORDER_STATUSES, SEASONS, type Category, type Engraving, type EngravingConfig, type Product, type ProductImage, type Settings, type Variant } from "../types";
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from "./defaults";
import { computeQuote, normalizeCode, productIdOf, type CarrierQuote, type Discount, type QuoteInput, type QuoteResult, type Rate } from "./quote";

// Toda la lectura y escritura de la tienda. Corre solo en el servidor (credenciales de servicio).
// Las operaciones que tocan stock, cupones o estados de pedido van en transacciones de Firestore:
// si dos compras quieren la última unidad al mismo tiempo, una de las dos se reintenta y falla.

export class StoreError extends Error {} // mensaje apto para mostrar al cliente o al panel

const db = () => adminDb();
const col = {
  products: () => db().collection("products"),
  discounts: () => db().collection("discounts"),
  orders: () => db().collection("orders"),
  quotes: () => db().collection("shipping_quotes"),
  admins: () => db().collection("admins"),
};
const doc = {
  settings: () => db().doc("config/ajustes"),
  rates: () => db().doc("config/envios"),
  counter: () => db().doc("config/contador"),
};
const nowIso = () => new Date().toISOString();
const rid = (bytes = 6) => randomBytes(bytes).toString("hex");

// ---------------------------------------------------------------------------
// Lectura
// ---------------------------------------------------------------------------

type ProductDoc = Omit<Product, "id" | "product_images" | "product_variants"> & { images?: ProductImage[]; variants?: Variant[]; updated_at?: string };

export function toProduct(snap: DocumentSnapshot): Product {
  const d = snap.data() as ProductDoc;
  return {
    id: snap.id,
    slug: d.slug,
    name: d.name,
    brand: d.brand ?? "",
    description: d.description ?? "",
    category: d.category ?? "",
    material: d.material ?? "",
    price: d.price,
    compare_at_price: d.compare_at_price ?? null,
    is_active: Boolean(d.is_active),
    is_featured: Boolean(d.is_featured),
    is_new: Boolean(d.is_new),
    is_bestseller: Boolean(d.is_bestseller),
    is_gift: Boolean(d.is_gift),
    seasons: Array.isArray(d.seasons) ? d.seasons : [],
    position: d.position ?? 0,
    created_at: d.created_at,
    engraving: normalizeConfig(d.engraving),
    product_images: [...(d.images ?? [])].sort((a, b) => a.position - b.position),
    product_variants: [...(d.variants ?? [])].sort((a, b) => a.position - b.position),
  };
}

const byPosition = (a: Product, b: Product) => a.position - b.position || b.created_at.localeCompare(a.created_at);

export async function listActiveProducts() {
  const snap = await col.products().where("is_active", "==", true).get();
  return snap.docs.map(toProduct).sort(byPosition);
}

export async function listAllProducts() {
  const snap = await col.products().get();
  return snap.docs.map(toProduct).sort(byPosition);
}

export async function productBySlug(slug: string, onlyActive = true) {
  const snap = await col.products().where("slug", "==", slug).limit(1).get();
  const p = snap.docs[0] ? toProduct(snap.docs[0]) : null;
  return p && (p.is_active || !onlyActive) ? p : null;
}

export async function productById(id: string) {
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return null;
  const snap = await col.products().doc(id).get();
  return snap.exists ? toProduct(snap) : null;
}

const settingsFrom = (snap: DocumentSnapshot): Settings => {
  const s = { ...DEFAULT_SETTINGS, ...((snap.data() as Partial<Settings>) ?? {}) };
  return { ...s, categories: s.categories?.length ? [...s.categories].sort((a, b) => a.position - b.position) : DEFAULT_CATEGORIES };
};

export async function readSettings() {
  return settingsFrom(await doc.settings().get());
}

type RatesDoc = { rates?: Record<string, { price: number; eta: string; enabled: boolean }> };
const ratesFrom = (snap: DocumentSnapshot): Rate[] => {
  const r = (snap.data() as RatesDoc | undefined)?.rates ?? {};
  return PROVINCES.map((province) => ({ province, price: r[province]?.price ?? 0, eta: r[province]?.eta ?? "", enabled: Boolean(r[province]?.enabled) }));
};

export async function readRates() {
  return ratesFrom(await doc.rates().get());
}

const toDiscount = (snap: DocumentSnapshot) => ({ id: snap.id, ...(snap.data() as Omit<Discount, "id">) }) as Discount;

export async function listDiscounts() {
  const snap = await col.discounts().get();
  return snap.docs.map(toDiscount).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

// ---------------------------------------------------------------------------
// Cotización y pedidos
// ---------------------------------------------------------------------------

// Lee todo lo que necesita una cotización. Con `tx`, las lecturas quedan dentro de la transacción.
async function loadQuoteData(input: QuoteInput, shippingQuoteId: string | null, tx?: Transaction) {
  const get = (ref: FirebaseFirestore.DocumentReference) => (tx ? tx.get(ref) : ref.get());
  const getQuery = (q: FirebaseFirestore.Query) => (tx ? tx.get(q) : q.get());
  const ids = [...new Set(input.items.map((i) => productIdOf(i.variant_id)).filter((id) => /^[A-Za-z0-9_-]{1,40}$/.test(id)))];
  const code = normalizeCode(input.code);
  const [productSnaps, settingsSnap, ratesSnap, couponSnap, autoSnap, cqSnap] = await Promise.all([
    Promise.all(ids.map((id) => get(col.products().doc(id)))),
    get(doc.settings()),
    get(doc.rates()),
    code ? getQuery(col.discounts().where("code", "==", code).limit(1)) : Promise.resolve(null),
    getQuery(col.discounts().where("code", "==", null)),
    shippingQuoteId && /^[A-Za-z0-9]{1,40}$/.test(shippingQuoteId) ? get(col.quotes().doc(shippingQuoteId)) : Promise.resolve(null),
  ]);
  const products = new Map<string, Product>();
  productSnaps.forEach((s) => s.exists && products.set(s.id, toProduct(s)));
  const rates = ratesFrom(ratesSnap);
  return {
    productSnaps,
    data: {
      settings: settingsFrom(settingsSnap),
      products,
      coupon: couponSnap?.docs[0] ? toDiscount(couponSnap.docs[0]) : null,
      automatic: autoSnap.docs.map(toDiscount),
      rate: rates.find((r) => r.province === input.province) ?? null,
      carrierQuote: cqSnap?.exists ? ({ id: cqSnap.id, ...cqSnap.data() } as CarrierQuote) : null,
      now: new Date(),
    },
  };
}

export async function quoteCart(input: QuoteInput, shippingQuoteId: string | null): Promise<QuoteResult> {
  const { data } = await loadQuoteData(input, shippingQuoteId);
  return computeQuote(input, data);
}

export async function saveCarrierQuote(q: Omit<CarrierQuote, "id" | "expires_at">) {
  const ref = await col.quotes().add({ ...q, created_at: nowIso(), expires_at: new Date(Date.now() + 2 * 3600_000).toISOString() });
  return ref.id;
}

export type OrderItem = {
  product_id: string; variant_id: string; name: string; size: string; unit_price: number; quantity: number;
  engraving: Engraving | null; engraving_price: number;
};
export type OrderEvent = { kind: string; detail: string; by_user: string | null; created_at: string };
export type Order = {
  id: string;
  number: number;
  token: string;
  status: (typeof ORDER_STATUSES)[number];
  payment_status: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
  payment_method: "mercadopago" | "transferencia";
  delivery: "envio" | "retiro";
  customer_name: string;
  email: string;
  phone: string;
  province: string;
  city: string;
  postal_code: string;
  address: string;
  notes: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  discount_code: string | null;
  discount_id: string | null;
  carrier: string;
  shipping_service: string;
  tracking_code: string;
  shipping_label_url: string;
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  stock_returned: boolean;
  created_at: string;
  paid_at: string | null;
  updated_at: string;
  items: OrderItem[];
  events: OrderEvent[];
};

const toOrder = (snap: DocumentSnapshot) => ({ id: snap.id, ...(snap.data() as Omit<Order, "id">) }) as Order;
const event = (kind: string, detail = "", by: string | null = null): OrderEvent => ({ kind, detail, by_user: by, created_at: nowIso() });

export type Customer = {
  name: string; email: string; phone: string; delivery: "envio" | "retiro"; payment_method: "mercadopago" | "transferencia";
  province: string; city: string; postal_code: string; address: string; notes: string;
};

function checkCustomer(c: Customer) {
  const name = c.name.trim();
  const email = c.email.trim().toLowerCase();
  if (name.length < 3 || name.length > 120) throw new StoreError("Completá nombre y apellido");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 160) throw new StoreError("El email no es válido");
  if (!/^\d{8,15}$/.test(c.phone.replace(/\D/g, ""))) throw new StoreError("El teléfono no es válido");
  if (c.delivery === "envio" && (!c.province || c.city.trim().length < 2 || !/^[A-Za-z]?\d{4}[A-Za-z]{0,3}$/.test(c.postal_code.trim()) || c.address.trim().length < 4)) {
    throw new StoreError("Completá provincia, ciudad, código postal y dirección");
  }
}

// Vuelve a cotizar, descuenta stock y guarda el pedido, todo en una transacción.
export async function createOrder(items: QuoteInput["items"], customer: Customer, code: string | null, shippingQuoteId: string | null) {
  checkCustomer(customer);
  await expirePendingOrders();
  const input: QuoteInput = {
    items, code, province: customer.delivery === "envio" ? customer.province.trim() : null, postal_code: customer.postal_code.trim(),
    delivery: customer.delivery, payment_method: customer.payment_method,
  };
  const ref = col.orders().doc();
  return db().runTransaction(async (tx) => {
    const { data, productSnaps } = await loadQuoteData(input, shippingQuoteId, tx);
    const counter = await tx.get(doc.counter());
    const q = computeQuote(input, data);
    if (!q.ok) throw new StoreError(q.errors[0]);

    // Descuenta el stock de cada opción dentro del producto (sumando las líneas con distinto grabado).
    for (const snap of productSnaps) {
      const p = data.products.get(snap.id);
      if (!p) continue;
      const mine = q.lines.filter((l) => l.product_id === p.id);
      if (!mine.length) continue;
      const variants = p.product_variants.map((v) => {
        const qty = mine.filter((x) => x.variant_id === v.id).reduce((n, x) => n + x.quantity, 0);
        if (!qty) return v;
        if (v.stock < qty) throw new StoreError(`Se agotó ${p.name}`);
        return { ...v, stock: v.stock - qty };
      });
      tx.update(snap.ref, { variants });
    }
    if (q.discount_id) {
      const d = q.discount_id === data.coupon?.id ? data.coupon : data.automatic.find((x) => x.id === q.discount_id);
      if (d) tx.update(col.discounts().doc(d.id), { uses: d.uses + 1 });
    }
    const number = ((counter.data()?.next as number | undefined) ?? 1001);
    tx.set(doc.counter(), { next: number + 1 });
    const now = nowIso();
    const order: Omit<Order, "id"> = {
      number,
      token: randomBytes(18).toString("hex"),
      status: "pendiente",
      payment_status: "pendiente",
      payment_method: customer.payment_method,
      delivery: customer.delivery,
      customer_name: customer.name.trim(),
      email: customer.email.trim().toLowerCase(),
      phone: customer.phone.trim(),
      province: customer.delivery === "envio" ? customer.province.trim() : "",
      city: customer.city.trim(),
      postal_code: customer.postal_code.trim(),
      address: customer.address.trim(),
      notes: customer.notes.trim().slice(0, 500),
      subtotal: q.subtotal,
      discount: q.discount,
      shipping: q.shipping,
      total: q.total,
      discount_code: q.discount_code,
      discount_id: q.discount_id,
      carrier: "",
      shipping_service: q.shipping_service,
      tracking_code: "",
      shipping_label_url: "",
      mp_preference_id: null,
      mp_payment_id: null,
      stock_returned: false,
      created_at: now,
      paid_at: null,
      updated_at: now,
      items: q.lines.map((l) => ({
        product_id: l.product_id, variant_id: l.variant_id, name: l.name, size: l.size, unit_price: l.unit_price, quantity: l.quantity,
        engraving: l.engraving, engraving_price: l.engraving_price,
      })),
      events: [event("creado", customer.payment_method)],
    };
    tx.set(ref, order);
    return { id: ref.id, number, token: order.token, total: order.total, shipping: order.shipping, discount: order.discount };
  });
}

export async function setPreferenceId(orderId: string, prefId: string) {
  await col.orders().doc(orderId).update({ mp_preference_id: prefId });
}

// Cancela dentro de una transacción ya abierta, con el pedido ya leído. Devuelve el stock una sola vez.
async function cancelInTx(tx: Transaction, o: Order, reason: string, by: string | null) {
  if (o.status === "cancelado") return;
  const writes: (() => void)[] = [];
  if (!o.stock_returned) {
    const ids = [...new Set(o.items.map((i) => i.product_id))];
    const snaps = await Promise.all(ids.map((id) => tx.get(col.products().doc(id))));
    const disc = o.discount_id ? await tx.get(col.discounts().doc(o.discount_id)) : null;
    for (const snap of snaps) {
      if (!snap.exists) continue;
      const p = toProduct(snap);
      const variants = p.product_variants.map((v) => {
        const back = o.items.filter((i) => i.variant_id === v.id).reduce((n, i) => n + i.quantity, 0);
        return back ? { ...v, stock: v.stock + back } : v;
      });
      writes.push(() => tx.update(snap.ref, { variants }));
    }
    if (disc?.exists) writes.push(() => tx.update(disc.ref, { uses: Math.max(0, (disc.data()!.uses as number) - 1) }));
  }
  writes.forEach((w) => w());
  tx.update(col.orders().doc(o.id), {
    status: "cancelado",
    payment_status: o.payment_status === "aprobado" ? o.payment_status : "rechazado",
    stock_returned: true,
    updated_at: nowIso(),
    events: [...o.events, event("cancelado", reason, by)],
  });
}

// Devuelve el stock de los pedidos de Mercado Pago impagos que pasaron el tiempo de espera.
export async function expirePendingOrders() {
  const settings = await readSettings();
  const limit = Date.now() - settings.pending_minutes * 60_000;
  const snap = await col.orders().where("status", "==", "pendiente").get();
  const due = snap.docs.map(toOrder).filter((o) => o.payment_status === "pendiente" && o.payment_method === "mercadopago" && new Date(o.created_at).getTime() < limit);
  let n = 0;
  for (const o of due) {
    await db().runTransaction(async (tx) => {
      const fresh = toOrder(await tx.get(col.orders().doc(o.id)));
      if (fresh.status !== "pendiente" || fresh.payment_status !== "pendiente") return;
      await cancelInTx(tx, fresh, "Venció el tiempo para pagar", null);
      n++;
    });
  }
  return n;
}

// Registra un pago que el servidor ya consultó a la API de Mercado Pago.
export async function applyPayment(orderId: string, paymentId: string, status: string, amount: number) {
  if (!/^[A-Za-z0-9]{1,40}$/.test(orderId)) throw new StoreError("Pedido inexistente");
  const ref = col.orders().doc(orderId);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new StoreError("Pedido inexistente");
    const o = toOrder(snap);
    const now = nowIso();
    if (status === "approved") {
      if (o.payment_status === "aprobado") return { ok: true, already: true };
      if (amount < o.total) {
        tx.update(ref, { events: [...o.events, event("pago_incompleto", `Pago ${paymentId} por $${amount}`)] });
        return { ok: false, reason: "monto" };
      }
      if (o.status === "cancelado" && o.stock_returned) {
        // Pagó tarde: queda para revisar a mano (reactivar si hay stock o devolver el dinero).
        tx.update(ref, {
          payment_status: "aprobado", mp_payment_id: paymentId, paid_at: now, updated_at: now,
          events: [...o.events, event("pago_tardio", "Pagó un pedido vencido: revisar stock y reactivar o devolver el dinero.")],
        });
        return { ok: true, late: true };
      }
      tx.update(ref, {
        payment_status: "aprobado", status: o.status === "pendiente" ? "pagado" : o.status, mp_payment_id: paymentId, paid_at: now, updated_at: now,
        events: [...o.events, event("pagado", `Mercado Pago ${paymentId}`)],
      });
      return { ok: true };
    }
    if (status === "rejected" || status === "cancelled") {
      if (o.payment_status === "pendiente" && o.status === "pendiente") {
        tx.update(ref, { mp_payment_id: paymentId, events: [...o.events, event("pago_rechazado", `Mercado Pago ${paymentId}`)] });
      }
      return { ok: true };
    }
    if (status === "refunded" || status === "charged_back") {
      tx.update(ref, { payment_status: "reembolsado", updated_at: now, events: [...o.events, event("reembolsado", `Mercado Pago ${paymentId}`)] });
      return { ok: true };
    }
    return { ok: true, ignored: status };
  });
}

export async function orderByToken(token: string) {
  if (!/^[0-9a-f]{36}$/.test(token)) return null;
  const snap = await col.orders().where("token", "==", token).limit(1).get();
  return snap.docs[0] ? toOrder(snap.docs[0]) : null;
}

export async function orderById(id: string) {
  if (!/^[A-Za-z0-9]{1,40}$/.test(id)) return null;
  const snap = await col.orders().doc(id).get();
  return snap.exists ? toOrder(snap) : null;
}

export async function listOrders(limit = 500) {
  const snap = await col.orders().orderBy("created_at", "desc").limit(limit).get();
  return snap.docs.map(toOrder);
}

// ---------------------------------------------------------------------------
// Panel
// ---------------------------------------------------------------------------

// Es administrador quien tenga su documento en "admins" o cuyo UID de Firebase esté en ADMIN_UIDS (separados por coma).
// ADMIN_UIDS sirve para habilitar al primer dueño sin tocar la base. Va por UID y no por email porque
// cualquiera podría registrarse en Firebase con un email ajeno que todavía no exista.
export async function isAdmin(uid: string) {
  const allowed = (process.env.ADMIN_UIDS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (allowed.includes(uid)) return true;
  return (await col.admins().doc(uid).get()).exists;
}

export async function setOrderStatus(orderId: string, status: string, carrier: string | null, tracking: string | null, by: string) {
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) throw new StoreError("Estado inválido");
  const ref = col.orders().doc(orderId);
  await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new StoreError("Pedido inexistente");
    const o = toOrder(snap);
    if (o.status === "cancelado" && status !== "cancelado") throw new StoreError("Un pedido cancelado no se puede reabrir: creá uno nuevo.");
    if (status === "cancelado") return cancelInTx(tx, o, "Cancelado desde el panel", by);
    const paidLike = ["pagado", "preparando", "enviado", "entregado"].includes(status);
    const now = nowIso();
    tx.update(ref, {
      status,
      payment_status: paidLike && o.payment_status === "pendiente" ? "aprobado" : o.payment_status,
      paid_at: paidLike && !o.paid_at ? now : o.paid_at,
      carrier: carrier ?? o.carrier,
      tracking_code: tracking ?? o.tracking_code,
      updated_at: now,
      events: [...o.events, event(status, tracking ?? "", by)],
    });
  });
}

export async function setShipment(orderId: string, carrier: string, tracking: string, labelUrl: string, by: string) {
  const ref = col.orders().doc(orderId);
  await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const o = snap.exists ? toOrder(snap) : null;
    if (!o || o.status === "cancelado") throw new StoreError("Pedido inexistente o cancelado");
    tx.update(ref, {
      carrier, tracking_code: tracking, shipping_label_url: labelUrl ?? "", status: o.status === "pagado" ? "preparando" : o.status, updated_at: nowIso(),
      events: [...o.events, event("envio_generado", `${carrier} ${tracking}`, by)],
    });
  });
}

const ymd = (iso: string) => new Date(new Date(iso).getTime() - 3 * 3600_000).toISOString().slice(0, 10); // día en Argentina (UTC-3)

export async function dashboard(now = new Date()) {
  const [orders, products] = await Promise.all([listOrders(5000), listAllProducts()]);
  const paid = orders.filter((o) => o.payment_status === "aprobado" && o.status !== "cancelado");
  const today = ymd(now.toISOString());
  const month = today.slice(0, 7);
  const top = new Map<string, { name: string; units: number; amount: number }>();
  for (const o of paid) for (const i of o.items) {
    const t = top.get(i.name) ?? { name: i.name, units: 0, amount: 0 };
    t.units += i.quantity;
    t.amount += i.quantity * i.unit_price;
    top.set(i.name, t);
  }
  const active = products.filter((p) => p.is_active);
  const variants = active.flatMap((p) => p.product_variants.map((v) => ({ name: p.name, size: v.size, stock: v.stock })));
  const paidOn = (pred: (day: string) => boolean) => paid.filter((o) => o.paid_at && pred(ymd(o.paid_at)));
  const todayPaid = paidOn((d) => d === today);
  const monthPaid = paidOn((d) => d.startsWith(month));
  // Clientes nuevos del mes: su primera compra pagada fue este mes.
  const firstBuy = new Map<string, string>();
  for (const o of [...paid].sort((a, b) => (a.paid_at ?? "").localeCompare(b.paid_at ?? ""))) if (!firstBuy.has(o.email)) firstBuy.set(o.email, o.paid_at ?? o.created_at);
  // Ventas de los últimos 30 días, por día, para el gráfico.
  const days = Array.from({ length: 30 }, (_, i) => ymd(new Date(now.getTime() - (29 - i) * 86400_000).toISOString()));
  const byDay = days.map((day) => ({ day, amount: paidOn((d) => d === day).reduce((n, o) => n + o.total, 0) }));
  const engravingPending = orders.filter((o) => ["pagado", "preparando"].includes(o.status)).reduce((n, o) => n + o.items.filter((i) => i.engraving).reduce((m, i) => m + i.quantity, 0), 0);
  return {
    revenue: paid.reduce((n, o) => n + o.total, 0),
    sales_today: todayPaid.length,
    revenue_today: todayPaid.reduce((n, o) => n + o.total, 0),
    sales_month: monthPaid.length,
    revenue_month: monthPaid.reduce((n, o) => n + o.total, 0),
    sales: paid.length,
    pending: orders.filter((o) => ["pendiente", "pagado", "preparando"].includes(o.status)).length,
    to_ship: orders.filter((o) => ["pagado", "preparando"].includes(o.status)).length,
    completed: orders.filter((o) => o.status === "entregado").length,
    new_customers_month: [...firstBuy.values()].filter((d) => ymd(d).startsWith(month)).length,
    engraving_pending: engravingPending,
    units_in_stock: variants.reduce((n, v) => n + v.stock, 0),
    out_of_stock: variants.filter((v) => v.stock === 0).length,
    by_day: byDay,
    top: [...top.values()].sort((a, b) => b.units - a.units).slice(0, 5),
    low_stock: variants.filter((v) => v.stock <= 2).sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name)).slice(0, 8),
    recent: orders.slice(0, 6),
  };
}

// Clientes: salen de los pedidos (se compra sin cuenta). Se agrupan por email.
export type CustomerSummary = {
  email: string; name: string; phone: string; city: string; province: string;
  orders: number; paid_orders: number; spent: number; first_at: string; last_at: string; recurring: boolean;
};

export async function listCustomers(): Promise<CustomerSummary[]> {
  const orders = await listOrders(5000);
  const map = new Map<string, CustomerSummary>();
  for (const o of [...orders].reverse()) {
    const c = map.get(o.email) ?? { email: o.email, name: o.customer_name, phone: o.phone, city: o.city, province: o.province, orders: 0, paid_orders: 0, spent: 0, first_at: o.created_at, last_at: o.created_at, recurring: false };
    c.orders++;
    if (o.payment_status === "aprobado" && o.status !== "cancelado") {
      c.paid_orders++;
      c.spent += o.total;
    }
    c.name = o.customer_name || c.name;
    c.phone = o.phone || c.phone;
    c.city = o.city || c.city;
    c.province = o.province || c.province;
    c.last_at = o.created_at;
    c.recurring = c.paid_orders >= 2;
    map.set(o.email, c);
  }
  return [...map.values()].sort((a, b) => b.last_at.localeCompare(a.last_at));
}

export async function ordersByEmail(email: string) {
  const snap = await col.orders().where("email", "==", email.trim().toLowerCase()).get();
  return snap.docs.map(toOrder).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

// Productos ------------------------------------------------------------------

export type ProductInput = {
  name: string; slug: string; brand: string; description: string; category: string; material: string;
  price: number; compare_at_price: number | null;
  is_active: boolean; is_featured: boolean; is_new: boolean; is_bestseller: boolean; is_gift: boolean; seasons: string[]; position: number;
  engraving: EngravingConfig;
  variants: { id?: string; size: string; stock: number }[];
};

function checkProduct(p: ProductInput) {
  if (!p.name.trim() || p.name.trim().length > 120) throw new StoreError("Poné un nombre (hasta 120 letras).");
  if (!Number.isInteger(p.price) || p.price <= 0) throw new StoreError("Poné un precio válido.");
  if (p.compare_at_price !== null && (!Number.isInteger(p.compare_at_price) || p.compare_at_price <= p.price)) {
    throw new StoreError("El precio anterior tiene que ser mayor al precio actual (o dejalo vacío).");
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) || p.slug.length > 80) throw new StoreError("La dirección web solo puede tener letras, números y guiones.");
  if (!p.variants.length) throw new StoreError("Agregá al menos una opción con su stock (si no tiene opciones, una fila con el nombre \"Único\").");
  const sizes = p.variants.map((v) => v.size.trim());
  if (sizes.some((s) => !s || s.length > 40)) throw new StoreError("Completá el nombre de cada opción (hasta 40 letras).");
  if (new Set(sizes.map((s) => s.toUpperCase())).size !== sizes.length) throw new StoreError("Hay opciones repetidas.");
  if (p.variants.some((v) => !Number.isInteger(v.stock) || v.stock < 0 || v.stock > 100000)) throw new StoreError("El stock tiene que ser un número entero.");
  if (p.variants.length > 40) throw new StoreError("Demasiadas opciones.");
  if (p.engraving.enabled && !p.engraving.fields.length) throw new StoreError("Para habilitar el grabado elegí al menos qué puede escribir el cliente.");
}

export async function saveProduct(id: string | null, input: ProductInput) {
  checkProduct(input);
  const ref = id ? col.products().doc(id) : col.products().doc();
  await db().runTransaction(async (tx) => {
    const [current, sameSlug] = await Promise.all([id ? tx.get(ref) : Promise.resolve(null), tx.get(col.products().where("slug", "==", input.slug).limit(2))]);
    if (id && !current?.exists) throw new StoreError("El producto ya no existe.");
    if (sameSlug.docs.some((d) => d.id !== ref.id)) throw new StoreError("Ya existe un producto con esa dirección web. Cambiala.");
    const old = current?.exists ? toProduct(current) : null;
    const variants: Variant[] = input.variants.map((v, i) => {
      const keep = v.id && old?.product_variants.some((x) => x.id === v.id) ? v.id : `${ref.id}~${rid(4)}`;
      return { id: keep, size: v.size.trim(), stock: v.stock, position: i };
    });
    const seasons = input.seasons.filter((x) => SEASONS.some((s) => s.slug === x));
    const row = {
      name: input.name.trim(), slug: input.slug, brand: input.brand.trim().slice(0, 60), description: input.description.trim().slice(0, 4000),
      category: input.category.trim().slice(0, 40), material: input.material.trim().slice(0, 60),
      price: input.price, compare_at_price: input.compare_at_price, is_active: input.is_active, is_featured: input.is_featured, is_new: input.is_new,
      is_bestseller: input.is_bestseller, is_gift: input.is_gift, seasons, engraving: normalizeConfig(input.engraving),
      position: Math.trunc(input.position) || 0, variants, updated_at: nowIso(),
    };
    if (old) tx.update(ref, row);
    else tx.set(ref, { ...row, images: [], created_at: nowIso() });
  });
  return ref.id;
}

export async function deleteProduct(id: string) {
  const p = await productById(id);
  if (!p) return [];
  await col.products().doc(id).delete();
  return p.product_images.map((i) => i.path);
}

export async function addProductImage(productId: string, path: string, alt: string) {
  const ref = col.products().doc(productId);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new StoreError("El producto ya no existe.");
    const p = toProduct(snap);
    if (p.product_images.length >= 12) throw new StoreError("Máximo 12 fotos por producto.");
    const img: ProductImage = { id: rid(), path, alt: alt.slice(0, 120), position: p.product_images.length };
    tx.update(ref, { images: [...p.product_images, img] });
    return img;
  });
}

export async function reorderProductImages(productId: string, ids: string[]) {
  const ref = col.products().doc(productId);
  await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new StoreError("El producto ya no existe.");
    const p = toProduct(snap);
    const images = p.product_images
      .map((im) => ({ ...im, position: ids.indexOf(im.id) === -1 ? 999 : ids.indexOf(im.id) }))
      .sort((a, b) => a.position - b.position)
      .map((im, i) => ({ ...im, position: i }));
    tx.update(ref, { images });
  });
}

export async function removeProductImage(productId: string, imageId: string) {
  const ref = col.products().doc(productId);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return null;
    const p = toProduct(snap);
    const img = p.product_images.find((i) => i.id === imageId);
    tx.update(ref, { images: p.product_images.filter((i) => i.id !== imageId).map((im, i) => ({ ...im, position: i })) });
    return img?.path ?? null;
  });
}

// Promociones -----------------------------------------------------------------

export type DiscountInput = Pick<Discount, "name" | "code" | "kind" | "value" | "min_subtotal" | "starts_at" | "ends_at" | "max_uses">;

export async function createDiscount(d: DiscountInput) {
  const code = d.code === null ? null : normalizeCode(d.code);
  if (!d.name.trim() || d.name.trim().length > 80) throw new StoreError("Poné un nombre.");
  if (code !== null && !/^[A-Z0-9_-]{3,30}$/.test(code)) throw new StoreError("El código va en mayúsculas, sin espacios, de 3 a 30 caracteres.");
  if (!["percent", "fixed", "free_shipping"].includes(d.kind)) throw new StoreError("Tipo inválido.");
  const value = d.kind === "free_shipping" ? 0 : d.value;
  if (d.kind === "percent" && (!Number.isInteger(value) || value < 1 || value > 90)) throw new StoreError("El porcentaje va de 1 a 90.");
  if (d.kind === "fixed" && (!Number.isInteger(value) || value <= 0)) throw new StoreError("Poné el monto.");
  if (!Number.isInteger(d.min_subtotal) || d.min_subtotal < 0) throw new StoreError("Compra mínima inválida.");
  if (d.max_uses !== null && (!Number.isInteger(d.max_uses) || d.max_uses <= 0)) throw new StoreError("Usos máximos inválidos.");
  const isoOrNull = (s: string | null) => (s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null);
  const ref = col.discounts().doc();
  await db().runTransaction(async (tx) => {
    if (code) {
      const dup = await tx.get(col.discounts().where("code", "==", code).limit(1));
      if (!dup.empty) throw new StoreError("Ya existe un cupón con ese código.");
    }
    tx.set(ref, {
      name: d.name.trim(), code, kind: d.kind, value, min_subtotal: d.min_subtotal, starts_at: isoOrNull(d.starts_at), ends_at: isoOrNull(d.ends_at),
      max_uses: d.max_uses, uses: 0, active: true, created_at: nowIso(),
    });
  });
  return ref.id;
}

export async function setDiscountActive(id: string, active: boolean) {
  await col.discounts().doc(id).update({ active });
}

export async function deleteDiscount(id: string) {
  await col.discounts().doc(id).delete();
}

// Envíos y ajustes --------------------------------------------------------------

export async function saveShipping(mode: Settings["shipping_mode"], freeOver: number, rates: Rate[]) {
  if (!["tabla", "andreani", "correo-argentino"].includes(mode)) throw new StoreError("Modo de envío inválido.");
  const map: RatesDoc["rates"] = {};
  for (const r of rates) {
    if (!PROVINCES.includes(r.province)) continue;
    map[r.province] = { price: Math.max(0, Math.trunc(r.price) || 0), eta: String(r.eta ?? "").trim().slice(0, 60), enabled: Boolean(r.enabled) };
  }
  const batch = db().batch();
  batch.set(doc.rates(), { rates: map });
  batch.set(doc.settings(), { shipping_mode: mode, free_shipping_over: Math.max(0, Math.trunc(freeOver) || 0), updated_at: nowIso() }, { merge: true });
  await batch.commit();
}

const clampInt = (v: unknown, min: number, max: number, fallback: number) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function cleanSettings(input: Partial<Settings>): Partial<Settings> {
  const out: Partial<Settings> = {};
  const str = (k: keyof Settings, max: number) => {
    if (typeof input[k] === "string") (out as Record<string, unknown>)[k] = (input[k] as string).trim().slice(0, max);
  };
  const bool = (k: keyof Settings) => {
    if (typeof input[k] === "boolean") (out as Record<string, unknown>)[k] = input[k];
  };
  str("email", 160); str("hero_image", 500); str("hero_title", 80); str("hero_subtitle", 200);
  str("engraving_process", 2000); str("shipping_info", 2000); str("payment_info", 2000); str("about", 4000); str("exchange_policy", 4000);
  str("pickup_address", 200); str("transfer_info", 1000); str("origin_postal_code", 10); str("origin_street", 120); str("origin_number", 20);
  str("origin_city", 80); str("origin_province", 60); str("sender_name", 120); str("sender_tax_id", 20);
  bool("pickup_enabled"); bool("transfer_enabled");
  if (typeof input.whatsapp === "string") out.whatsapp = input.whatsapp.replace(/\D/g, "").slice(0, 15);
  if (typeof input.instagram === "string") out.instagram = input.instagram.replace(/^@/, "").trim().slice(0, 60);
  if (input.free_shipping_over !== undefined) out.free_shipping_over = clampInt(input.free_shipping_over, 0, 100_000_000, 0);
  if (input.transfer_discount_pct !== undefined) out.transfer_discount_pct = clampInt(input.transfer_discount_pct, 0, 50, 0);
  if (input.pending_minutes !== undefined) out.pending_minutes = clampInt(input.pending_minutes, 15, 2880, 60);
  if (input.package_weight_g !== undefined) out.package_weight_g = clampInt(input.package_weight_g, 50, 25000, 400);
  if (input.package_height_cm !== undefined) out.package_height_cm = clampInt(input.package_height_cm, 1, 150, 5);
  if (input.package_width_cm !== undefined) out.package_width_cm = clampInt(input.package_width_cm, 1, 150, 25);
  if (input.package_length_cm !== undefined) out.package_length_cm = clampInt(input.package_length_cm, 1, 150, 30);
  if (input.shipping_mode && ["tabla", "andreani", "correo-argentino"].includes(input.shipping_mode)) out.shipping_mode = input.shipping_mode;
  if (Array.isArray(input.categories)) out.categories = cleanCategories(input.categories);
  return out;
}

export function cleanCategories(list: Partial<Category>[]): Category[] {
  const seen = new Set<string>();
  const out: Category[] = [];
  for (const [i, c] of list.slice(0, 20).entries()) {
    const name = String(c?.name ?? "").trim().slice(0, 40);
    const slug = String(c?.slug ?? "").trim().toLowerCase().slice(0, 40);
    if (!name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ slug, name, description: String(c?.description ?? "").trim().slice(0, 200), image: String(c?.image ?? "").trim().slice(0, 500), position: i });
  }
  if (!out.length) throw new StoreError("Tiene que haber al menos una categoría.");
  return out;
}

export async function saveSettings(input: Partial<Settings>) {
  await doc.settings().set({ ...cleanSettings(input), updated_at: nowIso() }, { merge: true });
}
