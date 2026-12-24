import type { Config } from "tailwindcss";

// Paleta de Equipo Matero (tomada de su Instagram). Los nombres viejos (negro, hueso, arena, piedra)
// quedan apuntando a la paleta nueva para no tocar cada componente.
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        negro: "#171512", // negro cálido
        hueso: "#FAF8F2", // blanco cálido, fondo principal
        crema: "#F2E7CC", // beige crema
        cafe: "#482A1C", // marrón oscuro: títulos y botones
        cuero: "#79543B", // marrón secundario
        estudio: "#DCCBC3", // fondo de las fotos de producto
        verde: "#482A1C",
        arena: "#F2E7CC",
        piedra: { 100: "#EFE8DA", 200: "#E2D6C0", 400: "#A8937B", 600: "#6E5A48", 800: "#3A2C22" },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      letterSpacing: { titulo: "-0.015em" },
    },
  },
  plugins: [],
} satisfies Config;
