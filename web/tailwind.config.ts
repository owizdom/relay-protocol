import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        relay: {
          bg: "#0a0b0d",
          card: "#111318",
          border: "#1e2130",
          accent: "#6366f1",
          accentHover: "#818cf8",
          green: "#22c55e",
          yellow: "#eab308",
          red: "#ef4444",
          muted: "#6b7280",
          text: "#e2e8f0",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
