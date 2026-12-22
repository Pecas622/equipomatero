import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_DAYS } from "@/lib/admin";
import { adminAuth } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

// Cambia el token de inicio de sesión de Firebase por una cookie de sesión del servidor (httpOnly).
export async function POST(req: Request) {
  const { idToken } = await req.json().catch(() => ({}));
  if (typeof idToken !== "string" || idToken.length > 5000) return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  try {
    const decoded = await adminAuth().verifyIdToken(idToken, true);
    // Solo se acepta un inicio de sesión recién hecho.
    if (Date.now() / 1000 - decoded.auth_time > 5 * 60) return NextResponse.json({ error: "Volvé a iniciar sesión." }, { status: 401 });
    const expiresIn = SESSION_DAYS * 86400_000;
    const cookie = await adminAuth().createSessionCookie(idToken, { expiresIn });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, cookie, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: expiresIn / 1000 });
    return res;
  } catch {
    return NextResponse.json({ error: "Email o contraseña incorrectos." }, { status: 401 });
  }
}
