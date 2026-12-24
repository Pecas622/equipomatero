import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/components/CartProvider";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MetaPixel } from "@/components/MetaPixel";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getSettings } from "@/lib/data";
import { DEMO_NOTICE, isDemo } from "@/lib/demo";
import { ars } from "@/lib/money";

export const revalidate = 60;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  // Menú: Inicio, Tienda, las primeras categorías (Mates, Bombillas, Accesorios), Personalizados y Nosotros.
  const nav = [
    { href: "/", label: "Inicio" },
    { href: "/tienda", label: "Tienda" },
    ...s.categories.filter((c) => c.slug !== "combos").slice(0, 3).map((c) => ({ href: `/tienda?categoria=${c.slug}`, label: c.name })),
    { href: "/personalizados", label: "Personalizados" },
    { href: "/nosotros", label: "Nosotros" },
  ];
  return (
    <CartProvider>
      <div className="bg-cafe px-4 py-1.5 text-center text-[12px] text-hueso sm:py-2 sm:text-[13px]">
        Envíos a todo el país{s.free_shipping_over > 0 ? ` · Gratis desde ${ars(s.free_shipping_over)}` : ""} <span className="hidden sm:inline">· Pagá con Mercado Pago</span>
      </div>
      {isDemo() && (
        <div className="bg-crema px-4 py-1.5 text-center text-[12px] text-cafe sm:py-2 sm:text-[13px]">
          <span className="sm:hidden">Vista previa · todavía no toma compras</span>
          <span className="hidden sm:inline">{DEMO_NOTICE}</span>
        </div>
      )}
      <Header instagram={s.instagram} nav={nav} />
      <main>{children}</main>
      <Footer settings={s} />
      <CartDrawer freeShippingOver={s.free_shipping_over} />
      <WhatsAppButton number={s.whatsapp} />
      <MetaPixel />
    </CartProvider>
  );
}
