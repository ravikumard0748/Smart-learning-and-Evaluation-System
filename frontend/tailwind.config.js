/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#07111f',
        panel: '#0f1b2d',
        slate: '#142235',
        accent: '#f97316',
        accentSoft: '#fdba74',
      },
      boxShadow: {
        glow: '0 20px 80px rgba(249, 115, 22, 0.18)',
      },
    },
  },
  plugins: [],
}
