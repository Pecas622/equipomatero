import Image from "next/image";

// Logo de Equipo Matero tal como está en su Instagram.
export function Logo({ size = 48, className = "" }: { size?: number; className?: string }) {
  return <Image src="/marca/logo.png" alt="Equipo Matero" width={size} height={size} priority className={`rounded-full ${className}`} />;
}
