import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#08090d",
        foreground: "#f3f4f6",
        card: {
          DEFAULT: "rgba(18, 20, 29, 0.7)",
          hover: "rgba(25, 29, 43, 0.85)",
          border: "rgba(255, 255, 255, 0.08)",
          glow: "rgba(99, 102, 241, 0.15)",
        },
        accent: {
          primary: "#6366f1", // indigo
          secondary: "#a855f7", // purple
          emerald: "#10b981", // green for online status / spotify
          cyan: "#06b6d4",
        },
      },
      animation: {
        "pulse-subtle": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "spin-slow": "spin 12s linear infinite",
        "bounce-slight": "bounce 2s infinite",
        "wave-bar": "wave 1.2s ease-in-out infinite alternate",
      },
      keyframes: {
        wave: {
          "0%": { height: "20%" },
          "100%": { height: "100%" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

export default config;

