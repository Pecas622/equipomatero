import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildPreference, verifySignature } from "./mercadopago";

describe("Mercado Pago", () => {
  it("cobra el total del pedido y vuelve a la página del pedido", () => {
    const p = buildPreference({ orderId: "o1", orderNumber: 1001, token: "t", total: 115200, email: "a@b.com", name: "Ana", siteUrl: "https://x.com" });
    expect(p.items[0].unit_price).toBe(115200);
    expect(p.items[0].currency_id).toBe("ARS");
    expect(p.external_reference).toBe("o1");
    expect(p.back_urls.success).toBe("https://x.com/pedido/t");
    expect(p.notification_url).toBe("https://x.com/api/mp/webhook");
  });

  it("valida la firma del aviso", () => {
    const secret = "s3cr3t";
    const ts = "1700000000";
    const v1 = createHmac("sha256", secret).update(`id:123;request-id:req;ts:${ts};`).digest("hex");
    expect(verifySignature({ signature: `ts=${ts},v1=${v1}`, requestId: "req", dataId: "123", secret })).toBe(true);
    expect(verifySignature({ signature: `ts=${ts},v1=${v1}`, requestId: "otro", dataId: "123", secret })).toBe(false);
    expect(verifySignature({ signature: null, requestId: "req", dataId: "123", secret })).toBe(false);
  });
});
