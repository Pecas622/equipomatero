import { NextResponse } from "next/server";
import { getSettings } from "@/lib/data";
import { demoQuote, isDemo } from "@/lib/demo";
import { carrierQuoteId, readQuoteRequest, runQuote } from "@/lib/quote-server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const q = readQuoteRequest(await req.json().catch(() => null));
  if (isDemo()) return NextResponse.json(demoQuote(q));
  const first = await runQuote(q, null);
  if (first.error) return NextResponse.json({ error: "No pudimos calcular el total. Probá de nuevo." }, { status: 500 });
  const settings = await getSettings();
  const carrier = await carrierQuoteId(q, settings, (first.data as { subtotal: number }).subtotal);
  if (!carrier.id) return NextResponse.json({ ...first.data, shipping_quote_id: null, shipping_note: carrier.error });
  const second = await runQuote(q, carrier.id);
  if (second.error) return NextResponse.json({ ...first.data, shipping_quote_id: null });
  return NextResponse.json({ ...second.data, shipping_quote_id: carrier.id });
}
