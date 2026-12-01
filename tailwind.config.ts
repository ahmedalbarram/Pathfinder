import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        ink: "var(--ink)",
        mute: "var(--mute)",
        line: "var(--line)",
        accent: "var(--accent)",
        accent2: "var(--accent2)",
        "on-brand": "var(--on-brand)",
        "accent-ink": "var(--accent-ink)",
        done: "var(--done)",
        late: "var(--late)",
        tint: "var(--tint)",
        danger: "var(--danger)",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', "system-ui", "Segoe UI", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
