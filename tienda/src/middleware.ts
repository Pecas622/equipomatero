import { NextResponse, type NextRequest } from "next/server";

// Filtro rápido del panel: sin cookie de sesión, al login. La verificación real (firma, vencimiento,
// revocación y permiso de administrador) la hace cada página y ruta en el servidor.
export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/admin/login") return NextResponse.next();
  if (!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || !request.cookies.get("__session")?.value) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ? `?next=${encodeURIComponent(path)}` : "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
