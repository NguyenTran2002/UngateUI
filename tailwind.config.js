/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        mono: ["'JetBrains Mono'", "monospace"],
      },
      colors: {
        bg: {
          primary: "var(--bg-primary)",
          secondary: "var(--bg-secondary)",
          tertiary: "var(--bg-tertiary)",
          hover: "var(--bg-hover)",
        },
        border: {
          DEFAULT: "var(--border)",
          bright: "var(--border-bright)",
        },
        text: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
        },
        accent: {
          cyan: "var(--accent-cyan)",
          "cyan-dim": "var(--accent-cyan-dim)",
          "cyan-glow": "var(--accent-cyan-glow)",
          amber: "var(--accent-amber)",
          "amber-dim": "var(--accent-amber-dim)",
          "amber-glow": "var(--accent-amber-glow)",
          sky: "var(--accent-sky)",
          "sky-dim": "var(--accent-sky-dim)",
          "sky-glow": "var(--accent-sky-glow)",
          "sky-border": "var(--accent-sky-border)",
          emerald: "var(--accent-emerald)",
          "emerald-dim": "var(--accent-emerald-dim)",
          "emerald-glow": "var(--accent-emerald-glow)",
          "emerald-border": "var(--accent-emerald-border)",
          violet: "var(--accent-violet)",
          "violet-dim": "var(--accent-violet-dim)",
          "violet-glow": "var(--accent-violet-glow)",
          "violet-border": "var(--accent-violet-border)",
        },
        status: {
          success: "var(--success)",
          "success-glow": "var(--success-glow)",
          error: "var(--error)",
          "error-dim": "var(--error-dim)",
          "error-glow": "var(--error-glow)",
        },
      },
      spacing: {
        sidebar: "420px",
        "sidebar-narrow": "280px",
        drawer: "400px",
      },
      animation: {
        blink: "blink 1s step-end infinite",
        "fade-in": "fadeIn 0.2s ease-out",
        "slide-in-right": "slideInRight 0.2s ease-out",
        "slide-in-left": "slideInLeft 0.2s ease-out",
      },
      keyframes: {
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideInRight: {
          "0%": { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        slideInLeft: {
          "0%": { transform: "translateX(-100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};
