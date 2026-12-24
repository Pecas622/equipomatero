import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth } from "./firebase/admin";
import { isAdmin } from "./tienda/db";

export const SESSION_COOKIE = "__session";
export const SESSION_DAYS = 5;

// Lee la cookie de sesión del panel y la verifica con Firebase (también si se revocó).
export async function currentUser() {
  const value = cookies().get(SESSION_COOKIE)?.value;
  if (!value) return null;
  try {
    const t = await adminAuth().verifySessionCookie(value, true);
    return { uid: t.uid, email: t.email ?? "" };
  } catch {
    return null;
  }
}

// Para páginas del panel: si no hay sesión va al login; si no es administrador, a "sin acceso".
export async function requireAdmin() {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (!(await isAdmin(user.uid))) redirect("/admin/sin-acceso");
  return { user };
}

// Para rutas de la API del panel: devuelve el usuario o null (la ruta responde 403).
export async function adminOrNull() {
  const user = await currentUser();
  return user && (await isAdmin(user.uid)) ? user : null;
}
