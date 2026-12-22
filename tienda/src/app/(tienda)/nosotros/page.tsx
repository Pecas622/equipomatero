import type { Metadata } from "next";
import Link from "next/link";
import { getSettings, instagramLink } from "@/lib/data";

export const metadata: Metadata = { title: "Nosotros", description: "WCOAST: boardshorts importados desde Mendoza, Argentina.", alternates: { canonical: "/nosotros" } };

export default async function Nosotros() {
  const s = await getSettings();
  return (
    <>
      <section className="bg-verde text-hueso">
        <div className="mx-auto max-w-[1400px] px-4 py-20 sm:px-6 md:py-28 lg:px-10">
          <p className="text-[13px] font-semibold uppercase text-arena">Nosotros</p>
          <h1 className="titulo mt-3 max-w-4xl text-[52px] sm:text-[80px] lg:text-[104px]">Desde Mendoza, para la costa</h1>
        </div>
      </section>
      <section className="mx-auto grid max-w-[1400px] gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1fr_1.4fr] md:py-24 lg:px-10">
        <p className="text-[20px] font-semibold leading-snug">Boardshorts importados, elegidos uno por uno. Envíos a todo el país.</p>
        <div className="space-y-5 text-[17px] leading-relaxed text-piedra-800">
          {s.about ? s.about.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>) : <p>Somos WCOAST, una marca de Mendoza. Traemos boardshorts importados y los lanzamos en drops por Instagram.</p>}
          <div className="flex flex-wrap gap-3 pt-4">
            <Link href="/coleccion" className="btn-negro">Ver la colección</Link>
            <a href={instagramLink(s.instagram)} target="_blank" rel="noopener" className="btn-borde">@{s.instagram}</a>
          </div>
        </div>
      </section>
    </>
  );
}
