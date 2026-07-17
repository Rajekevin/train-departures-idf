/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx}", "./app/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ["JetBrains Mono", "SF Mono", "ui-monospace", "monospace"],
      },
      colors: {
        board: {
          bg: "#000000",
          text: "#FFFFFF",
          accent: "#FFD700",
          dim: "#888888",
          alert: "#FF4444",
          success: "#44FF44",
        },
      },
    },
  },
  plugins: [],
};