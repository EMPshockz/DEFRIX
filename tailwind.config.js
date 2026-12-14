/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#0A101B', 900: '#0E1522', 800: '#121B2B', 700: '#172134', 600: '#1F2B42', 500: '#2A3957' },
        fg: { DEFAULT: '#DCE4F2', muted: '#93A1BB', dim: '#64738F' },
        accent: { DEFAULT: '#5CC6EA', deep: '#123A4B' },
        sev: { crit: '#FF5E73', high: '#FF9D4A', med: '#EFCB57', low: '#66B9E9', none: '#586783' },
        ok: '#4FD1A1',
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'system-ui', '-apple-system', 'Roboto', 'sans-serif'],
        mono: ['"Cascadia Mono"', 'Consolas', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        arrive: {
          '0%': { backgroundColor: 'rgba(92,198,234,0.28)', transform: 'translateX(-6px)' },
          '100%': { backgroundColor: 'transparent', transform: 'translateX(0)' },
        },
      },
      animation: { arrive: 'arrive 1.2s ease-out 1' },
    },
  },
  plugins: [],
}
