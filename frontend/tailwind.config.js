/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#006D5B', // Deep healthcare green
          light: '#008F7A',
          dark: '#004F43',
        },
        secondary: {
          DEFAULT: '#66D2C4', // Fresh mint
          light: '#A5E2D9',
        },
        accent: {
          DEFAULT: '#FBBF24', // Warm orange/yellow for delivery
        },
        background: '#F9FAFB',
        text: '#1F2937', // Dark charcoal
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
