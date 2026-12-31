const colors = require("tailwindcss/colors");
module.exports = {
  content: ["./src/**/*.{html,js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#FFCC00",
        secondary: "#000000",
        accentYellowLight: "#FFF4CC",
        // Amarillo de marca del rediseño, igual en todo el sitio.
        yellow: { ...colors.yellow, 300: "#ffdb5c", 400: "#ffd02b" },
      },
      textStroke: {
        black: "1px black", // Define el borde negro
      },
    },
  },
  plugins: [],
};
