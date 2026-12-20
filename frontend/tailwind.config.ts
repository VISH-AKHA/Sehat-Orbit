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
        orbit: {
          teal: "#0F766E",
          emerald: "#10B981",
          navy: "#0F172A",
          slate: "#475569",
          sand: "#F8FAFC",
          coral: "#E11D48",
        },
      },
    },
  },
  plugins: [],
};

export default config;
