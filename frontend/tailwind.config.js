/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#0B1030",
        glass: "rgba(20, 26, 60, 0.62)",
        "glass-border": "rgba(255, 255, 255, 0.18)",
        text: "#FFFFFF",
        "text-soft": "#C9CEF0",
        accent: "#FFC857",
      },
      fontFamily: {
        sans: ["Anek Latin", "Noto Sans", "sans-serif"],
        kannada: ["Anek Kannada", "Noto Sans Kannada", "sans-serif"],
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-in-out",
        "slide-right": "slideRight 0.3s ease-in-out",
        "slide-left": "slideLeft 0.3s ease-in-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideRight: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(0)" },
        },
        slideLeft: {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
      },
    },
  },
  plugins: [],
}
