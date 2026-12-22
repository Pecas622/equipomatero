import Link from "next/link";
import type { Settings } from "@/lib/types";
import { whatsappLink } from "@/lib/data";
import { Logo } from "./Logo";

export function Footer({ settings: s }: { settings: Settings }) {
  const wa = whatsappLink(s.whatsapp, "Hola WCOAST, tengo una consulta");
  return (
    <footer className="bg-negro text-hueso">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-10">
        <div>
          <Logo className="h-10 w-auto" />
          <p className="mt-5 max-w-xs text-[15px] text-hueso/70">Boardshorts importados. Mendoza, Argentina. Envíos a todo el país.</p>
        </div>
        <div>
          <h3 className="mb-4 text-[13px] font-semibold text-hueso/50">Tienda</h3>
          <ul className="space-y-2.5 text-[15px]">
            <li><Link href="/coleccion" className="hover:text-arena">Colección</Link></li>
            <li><Link href="/coleccion?orden=novedades" className="hover:text-arena">Novedades</Link></li>
            <li><Link href="/carrito" className="hover:text-arena">Carrito</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-[13px] font-semibold text-hueso/50">Ayuda</h3>
          <ul className="space-y-2.5 text-[15px]">
            <li><Link href="/contacto#envios" className="hover:text-arena">Envíos</Link></li>
            <li><Link href="/contacto#pagos" className="hover:text-arena">Medios de pago</Link></li>
            <li><Link href="/contacto#cambios" className="hover:text-arena">Cambios</Link></li>
            <li><Link href="/contacto#arrepentimiento" className="hover:text-arena">Botón de arrepentimiento</Link></li>
            <li><Link href="/nosotros" className="hover:text-arena">Nosotros</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-[13px] font-semibold text-hueso/50">Contacto</h3>
          <ul className="space-y-2.5 text-[15px]">
            <li><a href={`https://www.instagram.com/${s.instagram}/`} target="_blank" rel="noopener" className="hover:text-arena">Instagram @{s.instagram}</a></li>
            {wa && <li><a href={wa} target="_blank" rel="noopener" className="hover:text-arena">WhatsApp</a></li>}
            {s.email && <li><a href={`mailto:${s.email}`} className="hover:text-arena">{s.email}</a></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-hueso/10">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-[13px] text-hueso/50 sm:px-6 lg:px-10">
          <span>© {new Date().getFullYear()} WCOAST. Todos los derechos reservados.</span>
          <a href="https://enlata2.vercel.app/?utm_source=wcoast&utm_medium=tienda&utm_campaign=hecho_por" target="_blank" rel="noopener" className="hover:text-hueso">
            Tienda hecha por <span className="font-semibold text-hueso/80">Enlata2</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
