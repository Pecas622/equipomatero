"use client";

import { useRef, useState } from "react";
import type { ProductImage as Img } from "@/lib/types";
import { ProductImage } from "./ProductImage";

// Celular: carrusel deslizable con puntos. Compu: fotos grandes en columna con miniaturas.
export function Gallery({ images, name }: { images: Img[]; name: string }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const list = images.length ? images : [{ id: "x", path: "", alt: name, position: 0 }];

  const go = (i: number) => {
    const el = track.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
  };

  return (
    <div>
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setActive(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:hidden"
        aria-label={`Fotos de ${name}`}
      >
        {list.map((img, i) => (
          <div key={img.id} className="relative aspect-[4/5] w-full shrink-0 snap-start bg-crema/50">
            <ProductImage path={img.path} alt={img.alt || name} sizes="100vw" priority={i === 0} />
          </div>
        ))}
      </div>
      {list.length > 1 && (
        <div className="mt-3 flex justify-center gap-2 md:hidden">
          {list.map((img, i) => (
            <button key={img.id} onClick={() => go(i)} aria-label={`Foto ${i + 1}`} className="grid h-6 w-6 place-items-center">
              <span className={`block h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-cafe" : "w-1.5 bg-cafe/25"}`} />
            </button>
          ))}
        </div>
      )}

      <div className="hidden gap-3 md:grid md:grid-cols-2">
        {list.map((img, i) => (
          <div key={img.id} className={`relative aspect-[4/5] overflow-hidden rounded-md bg-crema/50 ${i === 0 && list.length % 2 === 1 ? "col-span-2" : ""}`}>
            <ProductImage path={img.path} alt={img.alt || name} sizes="(min-width:1024px) 35vw, 50vw" priority={i === 0} />
          </div>
        ))}
      </div>
    </div>
  );
}
