"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BagIcon, CloseIcon, InstagramIcon, MenuIcon } from "./icons";
import { Logo } from "./Logo";
import { useCart } from "./CartProvider";

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/coleccion", label: "Colección" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/contacto", label: "Contacto" },
];

export function Header({ instagram }: { instagram: string }) {
  const { count, ready, setOpen } = useCart();
  const [menu, setMenu] = useState(false);
  const path = usePathname();
  useEffect(() => setMenu(false), [path]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-negro/10 bg-hueso/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <button
            className="-ml-2 grid h-11 w-11 place-items-center md:hidden"
            onClick={() => setMenu((m) => !m)}
            aria-label={menu ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menu}
            aria-controls="menu-movil"
          >
            {menu ? <CloseIcon /> : <MenuIcon />}
          </button>
          <Link href="/" className="shrink-0" aria-label="WCOAST, inicio">
            <Logo className="h-8 w-auto sm:h-9" />
          </Link>
          <nav
            className="hidden items-center gap-8 md:flex"
            aria-label="Principal"
          >
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`text-[14px] font-medium transition-colors hover:text-negro ${path === n.href ? "text-negro" : "text-piedra-600"}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <a
              href={`https://www.instagram.com/${instagram}/`}
              target="_blank"
              rel="noopener"
              className="hidden h-11 w-11 place-items-center sm:grid"
              aria-label="Instagram de WCOAST"
            >
              <InstagramIcon />
            </a>
            <button
              onClick={() => setOpen(true)}
              className="relative -mr-2 grid h-11 w-11 place-items-center"
              aria-label={`Carrito, ${count} productos`}
            >
              <BagIcon className="h-6 w-6" />
              {ready && count > 0 && (
                <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-negro px-1 text-[11px] font-semibold text-hueso">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
        {menu && (
          <nav
            id="menu-movil"
            className="absolute inset-x-0 top-full border-b border-negro/10 bg-hueso shadow-sm md:hidden"
            aria-label="Principal"
          >
            <ul className="mx-auto flex max-w-[1400px] flex-col px-4 py-2 sm:px-6">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    className={`block py-3 text-[16px] font-medium ${path === n.href ? "text-negro" : "text-piedra-600"}`}
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={`https://www.instagram.com/${instagram}/`}
                  target="_blank"
                  rel="noopener"
                  className="flex items-center gap-2 py-3 text-[15px] text-piedra-600"
                >
                  <InstagramIcon /> @{instagram}
                </a>
              </li>
            </ul>
          </nav>
        )}
      </header>

      {menu && (
        <button
          className="fixed inset-0 z-30 bg-negro/30 md:hidden"
          onClick={() => setMenu(false)}
          aria-label="Cerrar menú"
          tabIndex={-1}
        />
      )}
    </>
  );
}
