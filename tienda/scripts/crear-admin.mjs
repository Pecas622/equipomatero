// Crea (o habilita) un administrador del panel en el proyecto Firebase de la tienda.
// Uso: node --env-file=.env.local scripts/crear-admin.mjs dueno@equipomatero.com "una-clave-segura"
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 10) {
  console.error('Uso: node --env-file=.env.local scripts/crear-admin.mjs email "clave de al menos 10 caracteres"');
  process.exit(1);
}
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const emulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
initializeApp(emulator ? { projectId } : {
  projectId,
  credential: cert({ projectId, clientEmail: process.env.FIREBASE_CLIENT_EMAIL, privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n") }),
});
const auth = getAuth();
let user;
try {
  user = await auth.createUser({ email, password, emailVerified: true });
} catch (e) {
  if (e.code !== "auth/email-already-exists") {
    console.error("No se pudo crear el usuario:", e.message);
    process.exit(1);
  }
  user = await auth.getUserByEmail(email);
  console.log("El usuario ya existía: se lo habilita como administrador (la clave no cambia).");
}
await getFirestore().doc(`admins/${user.uid}`).set({ email, created_at: new Date().toISOString() });
console.log(`Listo: ${email} entra en /admin`);
