import { ars } from "@/lib/money";
import type { Quote } from "@/lib/types";

export function Summary({ quote, loading, showShipping = true }: { quote: Quote | null; loading?: boolean; showShipping?: boolean }) {
  if (!quote) return <div className="h-32 animate-pulse rounded-2xl bg-negro/5" />;
  return (
    <dl className={`space-y-2 text-[15px] ${loading ? "opacity-60" : ""}`}>
      <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{ars(quote.subtotal)}</dd></div>
      {quote.discount > 0 && (
        <div className="flex justify-between text-verde"><dt>{quote.discount_name ?? "Descuento"}</dt><dd className="tabular-nums">-{ars(quote.discount)}</dd></div>
      )}
      {showShipping && (
        <div className="flex justify-between">
          <dt>Envío{quote.shipping_service ? <span className="block text-[12px] text-piedra-600">{quote.shipping_service}</span> : null}</dt>
          <dd className="tabular-nums">{!quote.shipping_known ? <span className="text-piedra-600">A calcular</span> : quote.shipping === 0 ? "Gratis" : ars(quote.shipping)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-negro/10 pt-3 text-[18px] font-semibold"><dt>Total</dt><dd className="tabular-nums">{ars(quote.total)}</dd></div>
      {quote.eta && quote.shipping_known && <p className="text-[13px] text-piedra-600">Llega en {quote.eta}.</p>}
    </dl>
  );
}
