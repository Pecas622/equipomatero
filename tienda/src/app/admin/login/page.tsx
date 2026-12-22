"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Logo } from "@/components/Logo";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase/client";

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const auth = firebaseAuth();
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const res = await fetch("/api/admin/sesion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: await cred.user.getIdToken() }) });
      await signOut(auth);
      if (!res.ok) throw new Error();
    } catch {
      setError("Email o contraseña incorrectos.");
      setBusy(false);
      return;
    }
    router.replace(next && next.startsWith("/admin") ? next : "/admin");
    router.refresh();
  };

  if (!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
    return (
      <div className="w-full max-w-sm space-y-4 text-center">
        <Logo className="mx-auto mb-6 h-12 w-auto" />
        <h1 className="text-[20px] font-semibold">Panel de Equipo Matero</h1>
        <p className="text-[15px] text-piedra-600">Esta es una versión de demostración. El panel se activa cuando se conecte la base de datos de la tienda.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-4">
      <Logo className="mx-auto mb-6 h-12 w-auto" />
      <h1 className="text-center text-[20px] font-semibold">Panel de Equipo Matero</h1>
      <div>
        <label htmlFor="email" className="etiqueta">Email</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="campo" />
      </div>
      <div>
        <label htmlFor="password" className="etiqueta">Contraseña</label>
        <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="campo" />
      </div>
      {error && <p className="text-[14px] font-medium text-red-700" role="alert">{error}</p>}
      <button className="btn-negro w-full" disabled={busy}>{busy ? "Entrando..." : "Entrar"}</button>
    </form>
  );
}

export default function Login() {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
