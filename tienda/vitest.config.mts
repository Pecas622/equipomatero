import { defineConfig, loadEnv } from "vite";
import path from "node:path";

// Los tests de tests/db corren contra el emulador de Firebase (npm test lo levanta y lo carga solo).
export default defineConfig(({ mode }) => ({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    env: {
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-equipomatero",
      FIRESTORE_EMULATOR_HOST: "127.0.0.1:8085",
      FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
      ...loadEnv(mode, process.cwd(), ""),
    },
    include: ["src/**/*.test.ts", "tests/db/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 20000,
  },
}));
