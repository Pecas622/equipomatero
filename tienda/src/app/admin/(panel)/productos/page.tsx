import Link from "next/link";
import { PageTitle } from "@/components/admin/ui";
import { ProductImage } from "@/components/ProductImage";
import { requireAdmin } from "@/lib/admin";
import { ars } from "@/lib/money";
import { listAllProducts } from "@/lib/tienda/db";

export default async function Productos({ searchParams }: { searchParams: { q?: string } }) {
  await requireAdmin();
  const term = searchParams.q?.trim().toLowerCase() ?? "";
  const products = (await listAllProducts()).filter((p) => !term || p.name.toLowerCase().includes(term));
  return (
    <>
      <PageTitle title="Productos">
        <Link href="/admin/productos/nuevo" className="btn-negro">Nuevo producto</Link>
      </PageTitle>
      <form className="mb-4"><input name="q" defaultValue={searchParams.q} placeholder="Buscar por nombre" className="campo max-w-sm" /></form>
      {products?.length ? (
        <ul className="divide-y divide-negro/5 rounded-2xl bg-white ring-1 ring-negro/5">
          {products.map((p) => {
            const img = p.product_images[0];
            const stock = p.product_variants.reduce((n, v) => n + v.stock, 0);
            return (
              <li key={p.id}>
                <Link href={`/admin/productos/${p.id}`} className="flex items-center gap-4 p-3 hover:bg-negro/[0.02]">
                  <div className="relative h-16 w-[52px] shrink-0 overflow-hidden rounded-md bg-piedra-100"><ProductImage path={img?.path} alt="" sizes="52px" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="text-[13px] text-piedra-600">
                      {p.product_variants.length ? p.product_variants.map((v) => `${v.size}: ${v.stock}`).join(" · ") : "Sin opciones"}
                    </p>
                  </div>
                  <div className="hidden gap-1.5 sm:flex">
                    {!p.is_active && <span className="rounded-full bg-piedra-100 px-2 py-0.5 text-[12px] font-semibold text-piedra-600">Oculto</span>}
                    {p.is_featured && <span className="rounded-full bg-arena/40 px-2 py-0.5 text-[12px] font-semibold">Destacado</span>}
                    {p.is_new && <span className="rounded-full bg-negro px-2 py-0.5 text-[12px] font-semibold text-hueso">Nuevo</span>}
                    {stock === 0 && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[12px] font-semibold text-red-800">Sin stock</span>}
                  </div>
                  <p className="w-24 text-right font-medium tabular-nums">{ars(p.price)}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-negro/5">
          <p className="font-semibold">Todavía no cargaste productos</p>
          <p className="mt-1 text-[14px] text-piedra-600">Creá el primero con sus fotos, precio y opciones.</p>
          <Link href="/admin/productos/nuevo" className="btn-negro mt-5">Nuevo producto</Link>
        </div>
      )}
    </>
  );
}
