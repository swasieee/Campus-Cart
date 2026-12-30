export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B0D14",
        chalk: "#F5F6FA",
        obsidian: "#06070B",
        surface: "#0D1018",
        slate2: "#64748B",
        rule: "#E2E8F0",
      },
      fontFamily: {
        sans: ['"Inter"', "system-ui", "sans-serif"],
        display: ['"Plus Jakarta Sans"', '"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(129, 140, 248, 0.25), 0 12px 40px -12px rgba(99, 102, 241, 0.35)",
        "card-dark": "0 1px 0 0 rgba(255,255,255,0.06) inset, 0 20px 50px -24px rgba(0,0,0,0.8)",
        "panel-dark": "0 1px 0 0 rgba(255,255,255,0.08) inset, 0 32px 80px -20px rgba(0,0,0,0.9)",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        auroraFloat: {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "33%": { transform: "translate3d(3%, -4%, 0) scale(1.06)" },
          "66%": { transform: "translate3d(-3%, 3%, 0) scale(0.96)" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        pulseSlow: {
          "0%, 100%": { opacity: "0.65" },
          "50%": { opacity: "1" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        "fade-up": "fadeUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both",
        aurora: "auroraFloat 18s ease-in-out infinite",
        "aurora-reverse": "auroraFloat 22s ease-in-out infinite reverse",
        shimmer: "shimmer 2.1s infinite",
        "pulse-slow": "pulseSlow 3s ease-in-out infinite",
        "float-slow": "floatSlow 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
