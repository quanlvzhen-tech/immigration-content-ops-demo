import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#16211f",
        muted: "#66736f",
        line: "#dce5e1",
        teal: "#0f9f8f",
        amber: "#d8902f",
        panel: "#f7faf8",
      },
      boxShadow: {
        soft: "0 18px 60px rgba(22, 33, 31, 0.08)",
      },
    },
  },
  plugins: [],
} satisfies Config;
