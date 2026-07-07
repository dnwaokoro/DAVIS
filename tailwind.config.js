/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0A1628',
          800: '#0F1E36',
          700: '#132244',
          600: '#1A2A4A',
          500: '#2D4373',
          400: '#3D5A99',
        },
        gold: {
          DEFAULT: '#C8963E',
          light: '#E8B94A',
          dark: '#A67A2E',
        },
        cream: {
          DEFAULT: '#E8D5A8',
          light: '#F2E4C4',
          dark: '#D4BE8A',
        },
      },
      fontFamily: {
        serif: ['Georgia', "'Times New Roman'", 'Times', 'serif'],
        sans: ['system-ui', '-apple-system', 'sans-serif'],
      },
      backgroundImage: {
        'grid-pattern': "linear-gradient(rgba(232,213,168,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(232,213,168,0.04) 1px, transparent 1px)",
      },
      backgroundSize: {
        'grid': '32px 32px',
      },
    },
  },
  plugins: [],
};
