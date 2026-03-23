import type { Config } from "tailwindcss"

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "dark-bg": "#1a1f2e",
        "dark-card": "#252d3d",
        "dark-light": "#2e3847",
        "accent-cyan": "#00d9ff",
        "accent-green": "#00ff88",
        "accent-orange": "#ffb84d",
        "accent-red": "#ff6b6b",
        "accent-blue": "#4d9cff",
      },
    },
  },
  plugins: [],
}
export default config