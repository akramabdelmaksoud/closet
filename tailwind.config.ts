import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem", screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        emerald: { DEFAULT: "#14B88F", deep: "#0A7C61", ink: "#065846" },
        teal: { DEFAULT: "#00BFA6", deep: "#00806F" },
        aqua: { DEFAULT: "#8EF5D4", soft: "#C8FBEA" },
        royal: { DEFAULT: "#246BFD", deep: "#1A4FCC" },
        ice: { DEFAULT: "#DFF8FF", soft: "#F0FCFF" },
        pearl: { DEFAULT: "#FBFAF7", warm: "#F4F1EA" },
        silver: { DEFAULT: "#C9CED6", soft: "#E6E9EE", deep: "#8A93A0" },
        ink: { DEFAULT: "#0E2A2F", soft: "#38545A", muted: "#5B7177" },
        border: "rgba(14, 42, 47, 0.08)",
        ring: "#14B88F",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      spacing: { 13: "3.25rem", 18: "4.5rem" },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
      },
      boxShadow: {
        glass: "0 1px 0 rgba(255,255,255,0.8) inset, 0 20px 50px -20px rgba(14,42,47,0.18), 0 8px 20px -12px rgba(0,191,166,0.18)",
        lift: "0 30px 60px -25px rgba(14,42,47,0.35), 0 12px 24px -16px rgba(36,107,253,0.25)",
        glow: "0 0 0 1px rgba(142,245,212,0.6), 0 10px 40px -8px rgba(20,184,143,0.55)",
        pearl: "0 2px 6px rgba(14,42,47,0.06), 0 12px 32px -16px rgba(14,42,47,0.2)",
      },
      backgroundImage: {
        "lux-gradient": "linear-gradient(135deg, #0B8466 0%, #08857A 45%, #1F5FE0 100%)",
        "aqua-gradient": "linear-gradient(135deg, #8EF5D4 0%, #DFF8FF 50%, #B9CCFF 100%)",
        "pearl-gradient": "linear-gradient(180deg, #FFFFFF 0%, #F6FBFB 40%, #EEF7FA 100%)",
      },
      keyframes: {
        float: {
          "0%,100%": { transform: "translate3d(0,0,0) scale(1)" },
          "33%": { transform: "translate3d(30px,-40px,0) scale(1.08)" },
          "66%": { transform: "translate3d(-25px,20px,0) scale(0.95)" },
        },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        "gradient-pan": {
          "0%,100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        sway: {
          "0%,100%": { transform: "rotate(-2deg)" },
          "50%": { transform: "rotate(2deg)" },
        },
        "spin-slow": { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        float: "float 18s ease-in-out infinite",
        "float-slow": "float 26s ease-in-out infinite",
        shimmer: "shimmer 1.8s infinite",
        "gradient-pan": "gradient-pan 8s ease infinite",
        sway: "sway 4s ease-in-out infinite",
        "spin-slow": "spin-slow 14s linear infinite",
      },
    },
  },
  plugins: [animate],
};

export default config;
