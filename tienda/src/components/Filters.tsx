"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SORTS, type CatalogQuery } from "@/lib/catalog";
import { SearchIcon } from "./icons";

export function Filters({ sizes, query, min, max }: { sizes: string[]; query: CatalogQuery; min: number; max: number }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(query.q ?? "");
  const [open, setOpen] = useState(false);

  const push = (patch: Record<string, string | undefined>) => {
    const next: Record<string, string | undefined> = {
      q: query.q, talle: query.talle, min: query.min?.toString(), max: query.max?.toString(), orden: query.orden, disponibles: query.disponibles ? "1" : undefined, ...patch,
    };
    const sp = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => v && sp.set(k, v));
    start(() => router.replace(`${path}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
  };

  useEffect(() => {
    if ((query.q ?? "") === q) return;
    const t = setTimeout(() => push({ q: q.trim() || undefined }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const ranges = priceRanges(min, max);
  const count = [query.talle, query.min || query.max, query.disponibles].filter(Boolean).length;

  return (
    <div className={`sticky top-16 z-20 -mx-4 mt-6 border-y border-negro/10 bg-hueso/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10 ${pending ? "opacity-80" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative w-full min-w-0 sm:w-auto sm:max-w-xs sm:flex-1">
          <span className="sr-only">Buscar</span>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-piedra-400" />
          <input id="buscar" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="campo h-11 min-h-0 rounded-full pl-11" />
        </label>
        <button type="button" onClick={() => setOpen((o) => !o)} className="btn-borde h-11 min-h-0 px-4 md:hidden" aria-expanded={open}>
          Filtros{count ? ` (${count})` : ""}
        </button>
        <label className="ml-auto">
          <span className="sr-only">Ordenar</span>
          <select id="orden" value={query.orden ?? "novedades"} onChange={(e) => push({ orden: e.target.value === "novedades" ? undefined : e.target.value })} className="campo h-11 min-h-0 rounded-full pr-9">
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      </div>

      <div className={`${open ? "mt-3 flex" : "hidden"} flex-col gap-4 md:mt-3 md:flex md:flex-row md:flex-wrap md:items-center md:gap-6`}>
        {sizes.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Talle">
            <span className="mr-1 text-[13px] font-medium text-piedra-600">Talle</span>
            {sizes.map((s) => {
              const on = query.talle === s;
              return (
                <button key={s} type="button" onClick={() => push({ talle: on ? undefined : s })} aria-pressed={on}
                  className={`h-9 min-w-[40px] rounded-full border px-3 text-[14px] font-medium transition-colors ${on ? "border-negro bg-negro text-hueso" : "border-negro/15 hover:border-negro"}`}>
                  {s}
                </button>
              );
            })}
          </div>
        )}
        {ranges.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Precio">
            <span className="mr-1 text-[13px] font-medium text-piedra-600">Precio</span>
            {ranges.map((r) => {
              const on = query.min === r.min && query.max === r.max;
              return (
                <button key={r.label} type="button" onClick={() => push(on ? { min: undefined, max: undefined } : { min: r.min?.toString(), max: r.max?.toString() })} aria-pressed={on}
                  className={`h-9 rounded-full border px-3 text-[14px] font-medium transition-colors ${on ? "border-negro bg-negro text-hueso" : "border-negro/15 hover:border-negro"}`}>
                  {r.label}
                </button>
              );
            })}
          </div>
        )}
        <label className="flex min-h-[36px] items-center gap-2 text-[14px] font-medium">
          <input id="disponibles" type="checkbox" checked={Boolean(query.disponibles)} onChange={(e) => push({ disponibles: e.target.checked ? "1" : undefined })} className="h-5 w-5 accent-negro" />
          Solo con stock
        </label>
        {count > 0 && (
          <button type="button" onClick={() => push({ talle: undefined, min: undefined, max: undefined, disponibles: undefined })} className="text-[14px] underline underline-offset-4">
            Limpiar
          </button>
        )}
      </div>
    </div>
  );
}

// Tres rangos de precio redondeados a partir de los precios reales del catálogo.
function priceRanges(min: number, max: number) {
  if (!max || max - min < 3000) return [];
  const step = Math.ceil((max - min) / 3 / 1000) * 1000;
  const a = Math.ceil((min + step) / 1000) * 1000;
  const b = Math.ceil((min + step * 2) / 1000) * 1000;
  const k = (n: number) => `$${Math.round(n / 1000)}k`;
  return [
    { label: `Hasta ${k(a)}`, min: undefined, max: a },
    { label: `${k(a)} a ${k(b)}`, min: a, max: b },
    { label: `Más de ${k(b)}`, min: b, max: undefined },
  ];
}
