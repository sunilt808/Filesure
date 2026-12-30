/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#16202e',
        muted: '#5c6a7d',
        accent: '#0f6b66',
        accentSoft: '#e6f3f1',
        loss: '#b3261e',
        lossSoft: '#fdecea',
        line: '#dfe5ec',
        paper: '#f7f9fb',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
