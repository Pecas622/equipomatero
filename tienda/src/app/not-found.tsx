import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-[60vh] max-w-xl place-items-center px-4 text-center">
      <div>
        <p className="titulo text-[64px]">404</p>
        <p className="mt-2 text-piedra-600">Esta página no existe o el producto ya no está disponible.</p>
        <Link href="/coleccion" className="btn-negro mt-6">Ver la colección</Link>
      </div>
    </div>
  );
}
