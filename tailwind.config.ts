import type { Config } from "tailwindcss";

// Design-Token-System (bg/surface/ink/brand/...), Signalfarben + Kategoriefarben (siehe globals.css). Optimiert fuer ~4"-Displays (320–400 px Breite):
// grosse Touch-Ziele, kompakte Typo, keine schweren Effekte.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  darkMode: "class", // nur helles Design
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
          strong: "rgb(var(--ok-strong) / <alpha-value>)",
          soft: "rgb(var(--ok-soft) / <alpha-value>)"
        },
        warning: {
          DEFAULT: "rgb(var(--warning) / <alpha-value>)",
          strong: "rgb(var(--warning-strong) / <alpha-value>)",
          soft: "rgb(var(--warning-soft) / <alpha-value>)"
        },
        danger: {
          DEFAULT: "rgb(var(--danger) / <alpha-value>)",
          strong: "rgb(var(--danger-strong) / <alpha-value>)",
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
        // harte, helle Schatten ohne Blur (billig zu zeichnen)
        soft: "0 0.125rem 0 rgb(var(--edge))",
        press: "0 0.1875rem 0 rgb(var(--edge))",
        "press-brand": "0 0.1875rem 0 rgb(var(--brand-deep))"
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
