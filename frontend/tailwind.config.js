/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './public/index.html'
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#f5f7fb',
        ink: '#172033',
        panel: '#ffffff'
      },
      boxShadow: {
        dashboard: '0 16px 40px rgba(39, 51, 78, 0.08)'
      }
    }
  },
  plugins: []
};
