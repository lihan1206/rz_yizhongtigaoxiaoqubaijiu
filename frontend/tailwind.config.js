/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f2f8ff',
          100: '#dcecff',
          500: '#2a7fff',
          700: '#1554b7'
        }
      }
    }
  },
  plugins: []
};
