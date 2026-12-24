import Image from "next/image";
import { imageUrl } from "@/lib/images";

// Sin foto real se muestra un recuadro que lo dice: nunca se reemplaza el producto por otra imagen.
export function ProductImage({ path, alt, sizes, priority, className = "" }: { path?: string | null; alt: string; sizes: string; priority?: boolean; className?: string }) {
  const src = imageUrl(path);
  if (!src) {
    return (
      <div className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-crema/60 text-center text-cuero ${className}`}>
        <svg viewBox="0 0 24 24" className="h-7 w-7 opacity-60" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="12" cy="12" r="3.5" /><path d="M8 5l1.5-2h5L16 5" /></svg>
        <span className="text-[12px] font-medium uppercase tracking-[0.14em]">Foto próximamente</span>
      </div>
    );
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized={src.endsWith(".svg")} className={`object-cover ${className}`} />;
}
