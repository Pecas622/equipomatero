"use client";

import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "./icons";

export function WhatsAppButton({ number }: { number: string }) {
  const path = usePathname();
  if (!number || path.startsWith("/checkout")) return null;
  const href = `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent("Hola Equipo Matero! Tengo una consulta")}`;
  return (
    <a href={href} target="_blank" rel="noopener" aria-label="Escribinos por WhatsApp"
      className={`fixed right-4 z-30 grid h-12 w-12 sm:bottom-5 sm:right-5 sm:h-14 sm:w-14 ${path.startsWith("/producto/") ? "bottom-24 lg:bottom-5" : "bottom-4"} place-items-center rounded-full bg-[#25D366] text-white shadow-md transition-transform hover:scale-105`}>
      <WhatsAppIcon className="h-6 w-6 sm:h-7 sm:w-7" />
    </a>
  );
}
