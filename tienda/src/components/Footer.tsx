import Link from "next/link";
import type { Settings } from "@/lib/types";
import { instagramLink, whatsappLink } from "@/lib/data";
import { Logo } from "./Logo";

export function Footer({ settings: s }: { settings: Settings }) {
  const wa = whatsappLink(s.whatsapp, "Hola Equipo Matero! Tengo una consulta");
  return (
    <footer className="bg-negro text-hueso">
      <div className="contenedor grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Logo size={56} />
            <span className="font-serif text-[22px] tracking-wide text-crema">EQUIPO MATERO</span>
          </div>
          <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-hueso/70">Mates premium, bombillas y accesorios. Grabados personalizados. Mendoza, Argentina. Envíos a todo el país.</p>
        </div>
        <div>
          <h3 className="mb-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-crema/60">Tienda</h3>
          <ul className="space-y-2.5 text-[15px]">
            <li><Link href="/tienda" className="hover:text-crema">Todos los productos</Link></li>
            {s.categories.map((c) => <li key={c.slug}><Link href={`/tienda?categoria=${c.slug}`} className="hover:text-crema">{c.name}</Link></li>)}
            <li><Link href="/personalizados" className="hover:text-crema">Personalizados</Link></li>
            <li><Link href="/tienda?etiqueta=regalo" className="hover:text-crema">Para regalar</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-crema/60">Ayuda</h3>
          <ul className="space-y-2.5 text-[15px]">
            <li><Link href="/contacto#envios" className="hover:text-crema">Envíos</Link></li>
            <li><Link href="/contacto#pagos" className="hover:text-crema">Medios de pago</Link></li>
            <li><Link href="/contacto#cambios" className="hover:text-crema">Cambios</Link></li>
            <li><Link href="/contacto#arrepentimiento" className="hover:text-crema">Botón de arrepentimiento</Link></li>
            <li><Link href="/nosotros" className="hover:text-crema">Nosotros</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-crema/60">Contacto</h3>
          <ul className="space-y-2.5 text-[15px]">
            <li><a href={instagramLink(s.instagram)} target="_blank" rel="noopener" className="hover:text-crema">Instagram @{s.instagram}</a></li>
            {wa && <li><a href={wa} target="_blank" rel="noopener" className="hover:text-crema">WhatsApp</a></li>}
            {s.email && <li><a href={`mailto:${s.email}`} className="hover:text-crema">{s.email}</a></li>}
            <li className="text-hueso/60">Mendoza, Argentina</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-hueso/10">
        <div className="contenedor flex flex-wrap items-center justify-between gap-3 py-6 text-[13px] text-hueso/50">
          <span>© {new Date().getFullYear()} Equipo Matero. Todos los derechos reservados.</span>
          <a href="https://enlata2.vercel.app/?utm_source=equipomatero&utm_medium=tienda&utm_campaign=hecho_por" target="_blank" rel="noopener" className="hover:text-hueso">
            Tienda hecha por <span className="font-semibold text-hueso/80">Enlata2</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
