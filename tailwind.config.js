/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'duo-green': '#58CC02',
        'duo-green-dark': '#46A302',
        'duo-blue': '#1CB0F6',
        'duo-yellow': '#FFC800',
        'duo-yellow-dark': '#E5B400',
        'duo-red': '#FF4B4B',
        'duo-purple': '#CE82FF',
        'duo-gray': '#E5E5E5',
        'duo-ink': '#3C3C3C',
        'duo-muted': '#777777',
      },
      fontFamily: {
        sans: ['Nunito', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
