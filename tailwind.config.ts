import type { Config } from "tailwindcss";

// Design-Token-System (bg/surface/ink/brand/...), Look „Medien-Heft“ (siehe globals.css). Optimiert fuer ~4"-Displays (320–400 px Breite):
// grosse Touch-Ziele, kompakte Typo, keine schweren Effekte.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  darkMode: "media",
  theme: {
    extend: {
      // Kompakt-Layout fuer Mini-Displays (220 px): Basis = kompakt, ab `xs` = normal.
      screens: { xs: "280px" },
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        surface: {
          DEFAULT: "rgb(var(--surface) / <alpha-value>)",
          2: "rgb(var(--surface-2) / <alpha-value>)"
        },
        line: "rgb(var(--line) / <alpha-value>)",
        edge: "rgb(var(--edge) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--ink) / <alpha-value>)",
          muted: "rgb(var(--ink-muted) / <alpha-value>)",
          faint: "rgb(var(--ink-faint) / <alpha-value>)"
        },
        brand: {
          DEFAULT: "rgb(var(--brand) / <alpha-value>)",
          soft: "rgb(var(--brand-soft) / <alpha-value>)",
          on: "rgb(var(--brand-on) / <alpha-value>)"
        },
        ok: {
          DEFAULT: "rgb(var(--ok) / <alpha-value>)",
          soft: "rgb(var(--ok-soft) / <alpha-value>)"
        },
        warning: {
          DEFAULT: "rgb(var(--warning) / <alpha-value>)",
          soft: "rgb(var(--warning-soft) / <alpha-value>)"
        },
        danger: {
          DEFAULT: "rgb(var(--danger) / <alpha-value>)",
          soft: "rgb(var(--danger-soft) / <alpha-value>)"
        }
      },
      fontFamily: {
        sans: ["var(--font-nunito)", "system-ui", "Segoe UI", "Roboto", "Helvetica", "Arial", "sans-serif"]
      },
      borderRadius: {
        card: "1rem",
        field: "0.75rem"
      },
      boxShadow: {
        // harter „Sticker“-Schatten, kein Blur
        sticker: "0 0.1875rem 0 rgb(var(--edge))"
      },
      zIndex: {
        header: "40",
        nav: "50"
      }
    }
  },
  plugins: []
};

export default config;
