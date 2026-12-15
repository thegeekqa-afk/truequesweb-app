import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        sans: ["'Inter'", "sans-serif"],
      },
      colors: {
        ink: {
          950: "#0d1013",
          900: "#15191d",
          800: "#1e2328",
          700: "#282e34",
          600: "#363d44",
          500: "#4a525a",
          400: "#656d76",
        },
        brand: {
          // cian neon, extraído del logo de GeekQA
          100: "#d4faf6",
          200: "#a3f2ea",
          300: "#6ee8dd",
          400: "#2dd8ce",
          500: "#17c2b8",
          600: "#0ea39b",
          700: "#0b7f79",
        },
        lime: {
          // amarillo-lima neon, extraído del logo de GeekQA
          100: "#f8ffd6",
          200: "#f0ff9e",
          300: "#e8ff6a",
          400: "#dcf535",
          500: "#c3dc1c",
          600: "#9bb012",
        },
      },
      boxShadow: {
        glow: "0 0 40px -8px rgba(45,216,206,0.45)",
        "glow-lime": "0 0 40px -8px rgba(220,245,53,0.4)",
        "glow-sm": "0 0 16px -4px rgba(45,216,206,0.5)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translate(0,0) scale(1)" },
          "50%": { transform: "translate(20px,-30px) scale(1.08)" },
        },
        "float-delay": {
          "0%, 100%": { transform: "translate(0,0) scale(1)" },
          "50%": { transform: "translate(-25px,20px) scale(1.05)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "gradient-x": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.6" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        float: "float 9s ease-in-out infinite",
        "float-delay": "float-delay 11s ease-in-out infinite",
        "fade-up": "fade-up 0.6s cubic-bezier(0.16,1,0.3,1) both",
        "gradient-x": "gradient-x 6s ease infinite",
        "pulse-glow": "pulse-glow 2.5s ease-in-out infinite",
      },
      backgroundSize: {
        "gradient-200": "200% 200%",
      },
    },
  },
  plugins: [],
} satisfies Config;
