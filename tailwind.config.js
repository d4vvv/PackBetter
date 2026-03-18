/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./node_modules/@byarcadia-app/aether/dist/**/*.{js,mjs}",
  ],
  presets: [
    require("nativewind/preset"),
    require("@byarcadia-app/aether/tailwind-preset").preset,
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
