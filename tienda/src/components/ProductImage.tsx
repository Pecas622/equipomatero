import Image from "next/image";
import { imageUrl } from "@/lib/images";

export function ProductImage({ path, alt, sizes, priority, className = "" }: { path?: string | null; alt: string; sizes: string; priority?: boolean; className?: string }) {
  const src = imageUrl(path);
  if (!src) {
    return (
      <div className={`grid h-full w-full place-items-center bg-piedra-100 text-[13px] text-piedra-400 ${className}`}>
        Sin foto
      </div>
    );
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized={src.endsWith(".svg")} className={`object-cover ${className}`} />;
}
