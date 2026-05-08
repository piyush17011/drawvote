/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["'Bebas Neue'", "sans-serif"],
        body: ["'Plus Jakarta Sans'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      colors: {
        bg: "#080b12",
        surface: "#0e1420",
        card: "#131a28",
        accent: "#e8ff47",
        accent2: "#ff4d6d",
        accent3: "#4dffb4",
        ink: "#080b12",
        paper: "#f0f4ff",
        muted: "#6b7b9a",
      },
      animation: {
        "fade-up": "fadeUp 0.4s ease forwards",
        "fade-in": "fadeIn 0.3s ease forwards",
        "pop": "pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
      },
      keyframes: {
        fadeUp: { from: { opacity: 0, transform: "translateY(18px)" }, to: { opacity: 1, transform: "translateY(0)" } },
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        pop: { "0%": { transform: "scale(0.8)", opacity: 0 }, "60%": { transform: "scale(1.05)" }, "100%": { transform: "scale(1)", opacity: 1 } },
      },
    },
  },
  plugins: [],
};
