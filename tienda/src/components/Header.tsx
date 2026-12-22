"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BagIcon, CloseIcon, InstagramIcon, MenuIcon } from "./icons";
import { Logo } from "./Logo";
import { useCart } from "./CartProvider";

export type NavItem = { href: string; label: string };

function isActive(item: NavItem, path: string, cat: string | null, pers: string | null) {
  const [base, qs] = item.href.split("?");
  if (base !== path) return false;
  if (base !== "/tienda") return true;
  const want = new URLSearchParams(qs ?? "");
  return (want.get("categoria") ?? null) === cat && (want.get("personalizable") ?? null) === pers;
}

function Nav({ nav, className, onPick }: { nav: NavItem[]; className: string; onPick?: () => void }) {
  const path = usePathname();
  const sp = useSearchParams();
  const cat = sp.get("categoria");
  const pers = sp.get("personalizable");
  return (
    <>
      {nav.map((n) => {
        const on = isActive(n, path, cat, pers);
        return (
          <Link key={n.href} href={n.href} onClick={onPick} aria-current={on ? "page" : undefined}
            className={`${className} ${on ? "text-cafe" : "text-piedra-600 hover:text-cafe"}`}>
            {n.label}
          </Link>
        );
      })}
    </>
  );
}

export function Header({ instagram, nav }: { instagram: string; nav: NavItem[] }) {
  const { count, ready, setOpen } = useCart();
  const [menu, setMenu] = useState(false);
  const path = usePathname();
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
  }, [menu]);

  return (
    <header className="sticky top-0 z-40 border-b border-cafe/10 bg-hueso/95 backdrop-blur">
      <div className="contenedor flex h-[68px] items-center justify-between gap-4">
        <button className="-ml-2 grid h-11 w-11 place-items-center text-cafe lg:hidden" onClick={() => setMenu((m) => !m)}
          aria-label={menu ? "Cerrar menú" : "Abrir menú"} aria-expanded={menu} aria-controls="menu-movil">
          {menu ? <CloseIcon /> : <MenuIcon />}
        </button>
        <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="Equipo Matero, inicio">
          <Logo size={46} />
          <span className="hidden font-serif text-[19px] font-semibold tracking-wide text-cafe sm:inline">EQUIPO MATERO</span>
        </Link>
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Principal">
          <Suspense fallback={null}>
            <Nav nav={nav} className="text-[14px] font-medium transition-colors" />
          </Suspense>
        </nav>
        <div className="flex items-center gap-1">
          <a href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noopener" className="hidden h-11 w-11 place-items-center text-cafe sm:grid" aria-label="Instagram de Equipo Matero">
            <InstagramIcon />
          </a>
          <button onClick={() => setOpen(true)} className="relative -mr-2 flex h-11 items-center gap-2 px-2 text-cafe" aria-label={`Carrito, ${count} productos`}>
            <BagIcon className="h-6 w-6" />
            <span className="hidden text-[14px] font-medium xl:inline">Carrito</span>
            {ready && count > 0 && (
              <span className="absolute right-0 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-cafe px-1 text-[11px] font-semibold text-hueso xl:static">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
      {menu && (
        <nav id="menu-movil" className="fixed inset-x-0 bottom-0 top-[68px] z-40 overflow-y-auto bg-hueso lg:hidden" aria-label="Principal">
          <div className="contenedor flex flex-col py-4">
            <Suspense fallback={null}>
              <Nav nav={nav} onPick={() => setMenu(false)} className="border-b border-cafe/10 py-4 font-serif text-[24px]" />
            </Suspense>
            <a href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noopener" className="mt-6 flex items-center gap-2 text-[15px] text-cuero">
              <InstagramIcon /> @{instagram}
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
