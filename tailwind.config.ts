import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        crimson: {
          200: "#ffb3c0",
          300: "#ff7d94",
          400: "#ff4a68",
          500: "#ff1f4b",
          600: "#e0113d",
          700: "#a80d2d",
          800: "#71081e",
          900: "#3f0411",
          950: "#1f0208",
        },
        void: "#070305",
        panel: "#0e0508",
      },
      boxShadow: {
        "glow-sm": "0 0 10px rgba(255, 31, 75, 0.35)",
        glow: "0 0 22px rgba(255, 31, 75, 0.35)",
        "glow-lg": "0 0 44px rgba(255, 31, 75, 0.4)",
      },
    },
  },
  plugins: [],
};
export default config;
