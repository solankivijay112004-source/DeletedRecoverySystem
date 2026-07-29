/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // support class-based dark mode
  theme: {
    extend: {
      colors: {
        // Windows 11 Fluent Design Inspired Palette
        cyber: {
          50: '#f0f4f9',
          100: '#e1e9f2',
          200: '#c2d4e6',
          300: '#94b4d4',
          400: '#608ebc',
          500: '#3d72a4',
          600: '#2d5a88',
          700: '#25496f',
          800: '#213f5d',
          900: '#1f364f',
          950: '#0b131c', // deep forensic dark background
        },
        slate: {
          850: '#1e293b'
        }
      },
      fontFamily: {
        sans: ['Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        glow: '0 0 15px 2px rgba(59, 130, 246, 0.5)'
      }
    },
  },
  plugins: [],
}
