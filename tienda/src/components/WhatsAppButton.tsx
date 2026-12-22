"use client";

import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "./icons";

export function WhatsAppButton({ number }: { number: string }) {
  const path = usePathname();
  if (!number || path.startsWith("/checkout")) return null;
  const href = `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent("Hola WCOAST, tengo una consulta")}`;
  return (
    <a href={href} target="_blank" rel="noopener" aria-label="Escribinos por WhatsApp"
      className="fixed bottom-5 right-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg shadow-negro/20 transition-transform hover:scale-105">
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
