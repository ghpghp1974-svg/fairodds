/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Source Serif Pro"', '"Georgia"', "serif"],
      },
      colors: {
        border: "rgb(226 232 240)",
        input: "rgb(226 232 240)",
        ring: "rgb(16 185 129)",
        background: "rgb(248 250 252)",
        foreground: "rgb(15 23 42)",
      },
      borderRadius: {
        lg: "0.5rem",
        md: "calc(0.5rem - 2px)",
        sm: "calc(0.5rem - 4px)",
      },
    },
  },
  plugins: [],
};
