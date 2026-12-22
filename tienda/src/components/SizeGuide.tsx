"use client";

import { useEffect, useRef, useState } from "react";
import { SIZE_GUIDE } from "@/lib/sizeGuide";
import { CloseIcon } from "./icons";

export function SizeGuide({ selected }: { selected?: string }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-[14px] font-medium underline underline-offset-4 hover:text-piedra-600">
        Guía de talles
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <button type="button" className="absolute inset-0 bg-negro/40" onClick={() => setOpen(false)} aria-label="Cerrar guía de talles" tabIndex={-1} />
          <div role="dialog" aria-modal="true" aria-labelledby="guia-titulo" className="relative w-full max-w-md rounded-t-3xl bg-hueso px-5 pb-8 pt-5 sm:rounded-3xl sm:px-8">
            <div className="flex items-center justify-between">
              <h2 id="guia-titulo" className="titulo text-[28px]">Guía de talles</h2>
              <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="-mr-2 grid h-11 w-11 place-items-center" aria-label="Cerrar">
                <CloseIcon />
              </button>
            </div>
            <table className="mt-4 w-full text-left text-[15px] tabular-nums">
              <thead>
                <tr className="border-b border-negro/15 text-[13px] uppercase text-piedra-600">
                  <th scope="col" className="py-2 font-semibold">Talle</th>
                  <th scope="col" className="py-2 font-semibold">Cintura (cm)</th>
                  <th scope="col" className="py-2 font-semibold">Largo (cm)</th>
                </tr>
              </thead>
              <tbody>
                {SIZE_GUIDE.map((r) => (
                  <tr key={r.size} className={`border-b border-negro/10 ${r.size === selected ? "bg-arena/40 font-semibold" : ""}`}>
                    <th scope="row" className="py-2.5 font-semibold">{r.size}</th>
                    <td className="py-2.5">{r.waist}</td>
                    <td className="py-2.5">{r.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-[13px] leading-relaxed text-piedra-600">
              Medí la cintura de un short que te quede bien, apoyado y de lado a lado, y compará con la tabla. Si estás entre dos talles, escribinos y te ayudamos.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
