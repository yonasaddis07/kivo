/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: '#f8fafc',
          subtle: '#f1f5f9',
          card: '#ffffff',
          cardHover: '#f8fafc',
          column: '#f1f5f9',
          columnHeader: '#e2e8f0',
        },
        purple: {
          50: '#faf5ff',
          100: '#f3e8ff',
          200: '#e9d5ff',
          300: '#d8b4fe',
          400: '#c084fc',
          500: '#a855f7',
          600: '#9333ea',
          700: '#7e22ce',
          800: '#6b21a8',
          900: '#581c87',
          DEFAULT: '#9333ea',
          glow: 'rgba(147, 51, 234, 0.15)',
        },
        border: {
          subtle: '#f1f5f9',
          DEFAULT: '#e2e8f0',
          bright: '#cbd5e1',
        }
      },
      boxShadow: {
        'purple-sm': '0 1px 3px rgba(147, 51, 234, 0.2), 0 1px 2px rgba(0, 0, 0, 0.05)',
        'purple-md': '0 4px 12px rgba(147, 51, 234, 0.25)',
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.06), 0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        'card-hover': '0 8px 20px -3px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(147, 51, 234, 0.3)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      }
    },
  },
  plugins: [],
}
