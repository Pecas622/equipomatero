import type { Metadata } from "next";
import { getSettings, getShippingRates, instagramLink, whatsappLink } from "@/lib/data";
import { ars } from "@/lib/money";

export const metadata: Metadata = { title: "Contacto, envíos y pagos", description: "Cómo comprar en Equipo Matero: envíos a todo el país desde Mendoza, medios de pago, grabados y contacto.", alternates: { canonical: "/contacto" } };

export default async function Contacto() {
  const [s, rates] = await Promise.all([getSettings(), getShippingRates()]);
  const wa = whatsappLink(s.whatsapp, "Hola Equipo Matero, tengo una consulta");
  const enabled = rates.filter((r) => r.enabled);
  return (
    <div className="mx-auto max-w-[1000px] px-4 pb-24 pt-10 sm:px-6 md:pt-16">
      <p className="rotulo">Estamos para ayudarte</p>
      <h1 className="titulo mt-3 text-[44px] sm:text-[64px]">Contacto</h1>
      <div className="mt-8 flex flex-wrap gap-3">
        {wa && <a href={wa} target="_blank" rel="noopener" className="btn-negro">Escribinos por WhatsApp</a>}
        <a href={instagramLink(s.instagram)} target="_blank" rel="noopener" className="btn-borde">Instagram @{s.instagram}</a>
        {s.email && <a href={`mailto:${s.email}`} className="btn-borde">{s.email}</a>}
      </div>

      <Section id="envios" title="Envíos">
        {s.shipping_info && <p className="mb-3">{s.shipping_info}</p>}
        <p>Enviamos a todo el país desde Mendoza. El costo se calcula en el checkout según tu provincia{s.shipping_mode !== "tabla" ? " y código postal" : ""}.{s.free_shipping_over > 0 ? ` Las compras desde ${ars(s.free_shipping_over)} tienen envío gratis.` : ""}</p>
        {s.pickup_enabled && <p className="mt-3">También podés retirar en {s.pickup_address}.</p>}
        {s.shipping_mode === "tabla" && enabled.length > 0 && (
          <ul className="mt-5 grid gap-x-8 gap-y-1.5 text-[15px] sm:grid-cols-2">
            {enabled.map((r) => (
              <li key={r.province} className="flex justify-between border-b border-cafe/10 py-1.5">
                <span>{r.province}</span>
                <span className="tabular-nums text-piedra-600">{r.price ? ars(r.price) : "Gratis"}{r.eta ? ` · ${r.eta}` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section id="pagos" title="Medios de pago">
        {s.payment_info && <p className="mb-3">{s.payment_info}</p>}
        <p>Pagás con Mercado Pago: tarjetas de crédito y débito, y dinero en cuenta. Las cuotas disponibles las muestra Mercado Pago al pagar.</p>
        {s.transfer_enabled && <p className="mt-3">También aceptamos transferencia bancaria{s.transfer_discount_pct ? ` con ${s.transfer_discount_pct}% de descuento` : ""}.</p>}
      </Section>
      <Section id="cambios" title="Cambios">
        {s.exchange_policy ? s.exchange_policy.split(/\n{2,}/).map((t, i) => <p key={i} className={i ? "mt-3" : ""}>{t}</p>) : <p>Si tu pedido llegó con algún problema, escribinos con el número de pedido y lo resolvemos. Los productos grabados se hacen a pedido con el texto que elegiste.</p>}
      </Section>
      <Section id="arrepentimiento" title="Botón de arrepentimiento">
        <p>Podés revocar tu compra dentro de los 10 días corridos desde que la recibiste, sin costo ni explicación. Escribinos {wa ? <a href={wa} className="link" target="_blank" rel="noopener">por WhatsApp</a> : "por Instagram"} con tu número de pedido y te respondemos con los pasos.</p>
      </Section>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-24 border-t border-cafe/10 pt-8 text-[16px] leading-relaxed text-piedra-800">
      <h2 className="titulo mb-4 text-[28px]">{title}</h2>
      {children}
    </section>
  );
}
