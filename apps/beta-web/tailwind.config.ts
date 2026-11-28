import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontWeight: {
        normal: "450",
        medium: "550",
        semibold: "650",
        bold: "750"
      },
      fontSize: {
        xs: ["13px", { lineHeight: "1rem" }],
        sm: ["15px", { lineHeight: "1.25rem" }],
        base: ["17px", { lineHeight: "1.5rem" }],
        lg: ["19px", { lineHeight: "1.75rem" }],
        xl: ["21px", { lineHeight: "1.75rem" }],
        "2xl": ["25px", { lineHeight: "2rem" }],
        "3xl": ["32px", { lineHeight: "2.25rem" }],
        "4xl": ["38px", { lineHeight: "2.5rem" }],
        "5xl": ["50px", { lineHeight: "1" }],
        "6xl": ["62px", { lineHeight: "1" }],
        "7xl": ["74px", { lineHeight: "1" }],
        "8xl": ["98px", { lineHeight: "1" }],
        "9xl": ["130px", { lineHeight: "1" }]
      },
      colors: {
        bg: "var(--bg)",
        bg1: "var(--bg-1)",
        bg2: "var(--bg-2)",
        border: "var(--border)",
        accent: "var(--rust)",
        accentDim: "var(--rust-tint)",
        teal: "var(--success-text)",
        tealDim: "var(--success-bg)",
        orange: "var(--rust)",
        purple: "var(--purple)",
        red: "var(--danger-text)",
        mint: "var(--success-bg)",
        lavender: "var(--purple-bg)",
        peach: "var(--warning-bg)",
        text1: "var(--text-1)",
        text2: "var(--text-2)",
        text3: "var(--text-3)",
        // New semantic aliases for merged/new components
        surface: "var(--surface)",
        "surface-alt": "var(--bg-inset)",
        ink: "var(--text-default)",
        muted: "var(--text-muted)",
        faint: "var(--text-faint)",
        brand: "var(--teal)",
        terracotta: "var(--terracotta)",
        danger: "var(--danger-text)"
      },
      fontFamily: {
        sans: ["Geist", "-apple-system", "system-ui", "sans-serif"],
        mono: ['"Geist Mono"', "ui-monospace", '"SF Mono"', "Menlo", "monospace"]
      }
    }
  },
  plugins: []
} satisfies Config;
