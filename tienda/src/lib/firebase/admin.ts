import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

// Firebase con credenciales de servicio: solo en el servidor. La base no acepta lecturas ni escrituras
// directas desde el navegador (firestore.rules lo niega todo): todo pasa por las rutas de la app.
let app: App | undefined;
// Varias copias de este módulo pueden compartir la misma app (cada bundle de Next tiene la suya),
// así que la base se guarda en globalThis: settings() solo se puede llamar una vez por instancia.
const shared = globalThis as typeof globalThis & { __equipomateroDb?: Firestore };

function firebaseApp() {
  if (app) return app;
  if (getApps().length) return (app = getApps()[0]);
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;
  const usingEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  app = initializeApp(
    usingEmulator || !clientEmail || !privateKey ? { projectId } : { projectId, credential: cert({ projectId, clientEmail, privateKey }) },
  );
  return app;
}

export function adminDb() {
  if (!shared.__equipomateroDb) {
    const db = getFirestore(firebaseApp());
    db.settings({ ignoreUndefinedProperties: true });
    shared.__equipomateroDb = db;
  }
  return shared.__equipomateroDb;
}

export const adminAuth = () => getAuth(firebaseApp());
