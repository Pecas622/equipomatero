"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "../Logo";
import { CloseIcon, MenuIcon } from "../icons";

const LINKS = [
  { href: "/admin", label: "Tablero" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/productos", label: "Productos" },
  { href: "/admin/clientes", label: "Clientes" },
  { href: "/admin/promociones", label: "Promociones" },
  { href: "/admin/envios", label: "Envíos" },
  { href: "/admin/ajustes", label: "Ajustes" },
];

export function AdminNav({ email }: { email: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === "/admin" ? path === h : path.startsWith(h));
  const list = (
    <nav className="flex flex-col gap-1" aria-label="Panel">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
          className={`rounded-lg px-3 py-2.5 text-[15px] font-medium ${active(l.href) ? "bg-negro text-hueso" : "text-piedra-800 hover:bg-negro/5"}`}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-negro/10 bg-white px-4 md:hidden">
        <Logo className="h-7 w-auto" />
        <button onClick={() => setOpen(!open)} className="grid h-11 w-11 place-items-center" aria-label="Menú">{open ? <CloseIcon /> : <MenuIcon />}</button>
      </div>
      {open && <div className="border-b border-negro/10 bg-white p-3 md:hidden">{list}</div>}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-negro/10 bg-white p-4 md:flex">
        <Link href="/admin" className="mb-8 px-2 pt-2"><Logo className="h-8 w-auto" /></Link>
        {list}
        <div className="mt-auto space-y-2 px-2 text-[13px] text-piedra-600">
          <Link href="/" target="_blank" className="block hover:text-negro">Ver tienda ↗</Link>
          <p className="truncate">{email}</p>
          <form action="/admin/salir" method="post"><button className="hover:text-negro">Salir</button></form>
        </div>
      </aside>
    </>
  );
}
