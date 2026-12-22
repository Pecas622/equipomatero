import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        negro: "#0b0b0a",
        hueso: "#f4f1ea",
        verde: "#1d3a2a",
        arena: "#cdb48c",
        piedra: { 100: "#e9e6df", 200: "#d6d2c9", 400: "#9b968c", 600: "#5f5b54", 800: "#2b2926" },
      },
      fontFamily: {
        sans: ["var(--font-archivo)", "system-ui", "sans-serif"],
      },
      letterSpacing: { titulo: "-0.02em" },
    },
  },
  plugins: [],
} satisfies Config;
