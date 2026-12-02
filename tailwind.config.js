/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        coffee: {
          50: '#fdf8f3',
          100: '#f9edd9',
          200: '#f2d7b1',
          500: '#b4692b',
          600: '#98501f',
          700: '#7a3c19',
          900: '#3f1e0e',
        },
      },
    },
  },
  plugins: [],
};
