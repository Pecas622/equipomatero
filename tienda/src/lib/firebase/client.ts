"use client";

import { getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, inMemoryPersistence, setPersistence } from "firebase/auth";

// En el navegador Firebase se usa solo para iniciar sesión en el panel. Después el servidor
// guarda su propia cookie de sesión y el navegador no conserva credenciales.
export function firebaseAuth() {
  const app =
    getApps()[0] ??
    initializeApp({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
  const auth = getAuth(app);
  const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR;
  if (emulator && !(auth as unknown as { emulatorConfig?: unknown }).emulatorConfig) connectAuthEmulator(auth, `http://${emulator}`, { disableWarnings: true });
  setPersistence(auth, inMemoryPersistence).catch(() => undefined);
  return auth;
}
