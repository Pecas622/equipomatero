import { NextResponse } from "next/server";
import { SESSION_COOKIE, currentUser } from "@/lib/admin";
import { adminAuth } from "@/lib/firebase/admin";

export async function POST(req: Request) {
  const user = await currentUser();
  if (user) await adminAuth().revokeRefreshTokens(user.uid).catch(() => undefined);
  const res = NextResponse.redirect(new URL("/admin/login", req.url), { status: 303 });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
