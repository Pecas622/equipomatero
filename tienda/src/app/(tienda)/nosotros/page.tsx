import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowIcon } from "@/components/icons";
import { getSettings, instagramLink } from "@/lib/data";

export const metadata: Metadata = {
  title: "Nosotros",
  description: "Equipo Matero: mates, bombillas y accesorios desde Mendoza, con envíos a todo el país.",
  alternates: { canonical: "/nosotros" },
};

export default async function Nosotros() {
  const s = await getSettings();
  return (
    <>
      <section className="bg-crema">
        <div className="contenedor grid items-center gap-10 py-16 md:grid-cols-[1.1fr_1fr] md:py-24">
          <div>
            <p className="rotulo">Nosotros</p>
            <h1 className="titulo mt-4 text-[44px] sm:text-[64px]">El mate es parte de nuestra identidad.</h1>
            <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-cafe/80">Somos Equipo Matero, de Mendoza. Elegimos mates, bombillas y accesorios para el ritual de todos los días y los enviamos a todo el país.</p>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-hueso">
            <Image src="/marca/portada.jpg" alt="Mate de Equipo Matero" fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>
      <section className="contenedor grid gap-10 py-16 md:grid-cols-[1fr_1.4fr] md:py-24">
        <h2 className="titulo text-[30px]">Nuestra historia</h2>
        <div className="space-y-5 text-[17px] leading-relaxed text-piedra-800">
          {s.about
            ? s.about.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)
            : <p className="rounded-sm border border-dashed border-cuero/40 px-4 py-3 text-[15px] text-piedra-600">Acá va la historia de la marca, con sus palabras. Se carga desde el panel, en Ajustes.</p>}
          <div className="flex flex-wrap gap-3 pt-4">
            <Link href="/tienda" className="btn-negro">Ver la tienda <ArrowIcon /></Link>
            <a href={instagramLink(s.instagram)} target="_blank" rel="noopener" className="btn-borde">@{s.instagram}</a>
          </div>
        </div>
      </section>
    </>
  );
}
