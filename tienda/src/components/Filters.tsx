"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { LABELS, SORTS, type CatalogQuery } from "@/lib/catalog";
import { SEASONS } from "@/lib/types";
import { CloseIcon, SearchIcon } from "./icons";

type Facets = { categories: { slug: string; name: string }[]; materials: string[]; options: string[]; seasons: string[]; anyEngraving: boolean; min: number; max: number };

const KEYS = ["q", "categoria", "material", "opcion", "min", "max", "orden", "disponibles", "personalizable", "etiqueta", "temporada"] as const;

export function Filters({ query, facets }: { query: CatalogQuery; facets: Facets }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(query.q ?? "");
  const [open, setOpen] = useState(false);

  const current: Record<string, string | undefined> = {
    q: query.q, categoria: query.categoria, material: query.material, opcion: query.opcion, min: query.min?.toString(), max: query.max?.toString(),
    orden: query.orden, disponibles: query.disponibles ? "1" : undefined, personalizable: query.personalizable ? "1" : undefined,
    etiqueta: query.etiqueta, temporada: query.temporada,
  };
  const push = (patch: Record<string, string | undefined>) => {
    const next = { ...current, ...patch };
    const sp = new URLSearchParams();
    KEYS.forEach((k) => next[k] && sp.set(k, next[k]!));
    start(() => router.replace(`${path}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
  };

  useEffect(() => {
    if ((query.q ?? "") === q) return;
    const t = setTimeout(() => push({ q: q.trim() || undefined }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const ranges = priceRanges(facets.min, facets.max);
  const count = [query.material, query.opcion, query.min || query.max, query.disponibles, query.personalizable, query.etiqueta, query.temporada].filter(Boolean).length;
  const chip = (on: boolean) =>
    `min-h-[40px] rounded-full border px-4 text-[14px] font-medium transition-colors ${on ? "border-cafe bg-cafe text-hueso" : "border-cafe/20 text-cafe hover:border-cafe"}`;

  const groups = (
    <div className="flex flex-col gap-7">
      <Group title="Precio">
        {ranges.map((r) => {
          const on = query.min === r.min && query.max === r.max;
          return <button key={r.label} type="button" aria-pressed={on} onClick={() => push(on ? { min: undefined, max: undefined } : { min: r.min?.toString(), max: r.max?.toString() })} className={chip(on)}>{r.label}</button>;
        })}
      </Group>
      {facets.materials.length > 0 && (
        <Group title="Material">
          {facets.materials.map((m) => <button key={m} type="button" aria-pressed={query.material === m} onClick={() => push({ material: query.material === m ? undefined : m })} className={chip(query.material === m)}>{m}</button>)}
        </Group>
      )}
      {facets.options.length > 0 && (
        <Group title="Color o modelo">
          {facets.options.map((m) => <button key={m} type="button" aria-pressed={query.opcion === m} onClick={() => push({ opcion: query.opcion === m ? undefined : m })} className={chip(query.opcion === m)}>{m}</button>)}
        </Group>
      )}
      <Group title="Mostrar">
        {LABELS.map((l) => <button key={l.value} type="button" aria-pressed={query.etiqueta === l.value} onClick={() => push({ etiqueta: query.etiqueta === l.value ? undefined : l.value })} className={chip(query.etiqueta === l.value)}>{l.label}</button>)}
        {SEASONS.filter((x) => facets.seasons.includes(x.slug)).map((x) => (
          <button key={x.slug} type="button" aria-pressed={query.temporada === x.slug} onClick={() => push({ temporada: query.temporada === x.slug ? undefined : x.slug })} className={chip(query.temporada === x.slug)}>{x.name}</button>
        ))}
      </Group>
      <div className="flex flex-col gap-3">
        <label className="flex min-h-[40px] items-center gap-3 text-[15px] text-cafe">
          <input type="checkbox" checked={Boolean(query.disponibles)} onChange={(e) => push({ disponibles: e.target.checked ? "1" : undefined })} className="h-5 w-5 accent-cafe" />
          Solo con stock
        </label>
        {facets.anyEngraving && (
          <label className="flex min-h-[40px] items-center gap-3 text-[15px] text-cafe">
            <input type="checkbox" checked={Boolean(query.personalizable)} onChange={(e) => push({ personalizable: e.target.checked ? "1" : undefined })} className="h-5 w-5 accent-cafe" />
            Se puede grabar
          </label>
        )}
      </div>
      {count > 0 && (
        <button type="button" onClick={() => push({ material: undefined, opcion: undefined, min: undefined, max: undefined, disponibles: undefined, personalizable: undefined, etiqueta: undefined, temporada: undefined })} className="self-start text-[14px] text-cafe underline underline-offset-4">
          Limpiar filtros
        </button>
      )}
    </div>
  );

  return (
    <div className={pending ? "opacity-80 transition-opacity" : ""}>
      {/* Tipo de producto */}
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Tipo de producto">
        <button type="button" onClick={() => push({ categoria: undefined })} aria-pressed={!query.categoria} className={`shrink-0 ${chip(!query.categoria)}`}>Todo</button>
        {facets.categories.map((c) => (
          <button key={c.slug} type="button" onClick={() => push({ categoria: query.categoria === c.slug ? undefined : c.slug })} aria-pressed={query.categoria === c.slug} className={`shrink-0 ${chip(query.categoria === c.slug)}`}>{c.name}</button>
        ))}
      </div>

      <div className="sticky top-[68px] z-20 -mx-5 mt-4 flex items-center gap-2 border-y border-cafe/10 bg-hueso/95 px-5 py-3 backdrop-blur sm:mx-0 sm:rounded-full sm:border sm:px-3">
        <label className="relative min-w-0 flex-1 sm:max-w-xs">
          <span className="sr-only">Buscar</span>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-piedra-400" />
          <input id="buscar" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="campo h-11 min-h-0 rounded-full pl-11" />
        </label>
        <button type="button" onClick={() => setOpen(true)} className="btn-borde h-11 min-h-0 px-4" aria-expanded={open} aria-controls="panel-filtros">
          Filtros{count ? ` (${count})` : ""}
        </button>
        <label className="ml-auto hidden sm:block">
          <span className="sr-only">Ordenar</span>
          <select id="orden" value={query.orden ?? "destacados"} onChange={(e) => push({ orden: e.target.value === "destacados" ? undefined : e.target.value })} className="campo h-11 min-h-0 rounded-full pr-9">
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      </div>

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="titulo-filtros" id="panel-filtros">
          <button type="button" className="absolute inset-0 bg-negro/40" onClick={() => setOpen(false)} aria-label="Cerrar filtros" tabIndex={-1} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88svh] flex-col rounded-t-2xl bg-hueso sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[400px] sm:rounded-none">
            <div className="flex items-center justify-between border-b border-cafe/10 px-5 py-4">
              <h2 id="titulo-filtros" className="font-serif text-[22px] text-cafe">Filtros</h2>
              <button type="button" onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center text-cafe" aria-label="Cerrar"><CloseIcon /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-6">
              <div className="mb-7 sm:hidden">
                <Group title="Ordenar por">
                  {SORTS.map((s) => {
                    const on = (query.orden ?? "destacados") === s.value;
                    return <button key={s.value} type="button" aria-pressed={on} onClick={() => push({ orden: s.value === "destacados" ? undefined : s.value })} className={chip(on)}>{s.label}</button>;
                  })}
                </Group>
              </div>
              {groups}
            </div>
            <div className="border-t border-cafe/10 p-4">
              <button type="button" onClick={() => setOpen(false)} className="btn-negro w-full">Ver productos</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-cuero">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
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
