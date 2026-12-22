import colors from 'tailwindcss/colors'
import animate from 'tailwindcss-animate'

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
        slate: {
          ...colors.slate,
          400: '#64748b',
          500: '#4b5563',
        },
        background: {
          DEFAULT: 'var(--bg-card, #ffffff)',
          subtle: 'var(--bg-subtle, #f8fafc)',
          card: 'var(--bg-card, #ffffff)',
          cardHover: 'var(--bg-card-hover, #faf5ff)',
          column: 'var(--bg-column, #faf5ff)',
          columnHeader: 'var(--bg-column-header, #f3e8ff)',
        },
        purple: {
          50: 'rgb(var(--color-primary-50-rgb, 245 243 255) / <alpha-value>)',
          100: 'rgb(var(--color-primary-100-rgb, 237 233 254) / <alpha-value>)',
          200: 'rgb(var(--color-primary-200-rgb, 221 214 254) / <alpha-value>)',
          300: 'rgb(var(--color-primary-300-rgb, 196 181 253) / <alpha-value>)',
          400: 'rgb(var(--color-primary-400-rgb, 167 139 250) / <alpha-value>)',
          500: 'rgb(var(--color-primary-500-rgb, 139 92 246) / <alpha-value>)',
          600: 'rgb(var(--color-primary-600-rgb, 124 58 237) / <alpha-value>)',
          700: 'rgb(var(--color-primary-700-rgb, 109 40 217) / <alpha-value>)',
          800: 'rgb(var(--color-primary-800-rgb, 91 33 182) / <alpha-value>)',
          900: 'rgb(var(--color-primary-900-rgb, 76 29 149) / <alpha-value>)',
          950: 'rgb(var(--color-primary-950-rgb, 46 16 101) / <alpha-value>)',
          DEFAULT: 'rgb(var(--color-primary-600-rgb, 124 58 237) / <alpha-value>)',
          glow: 'var(--color-primary-glow, rgba(124, 58, 237, 0.15))',
        },
        violet: {
          50: 'rgb(var(--color-primary-50-rgb, 245 243 255) / <alpha-value>)',
          100: 'rgb(var(--color-primary-100-rgb, 237 233 254) / <alpha-value>)',
          200: 'rgb(var(--color-primary-200-rgb, 221 214 254) / <alpha-value>)',
          300: 'rgb(var(--color-primary-300-rgb, 196 181 253) / <alpha-value>)',
          400: 'rgb(var(--color-primary-400-rgb, 167 139 250) / <alpha-value>)',
          500: 'rgb(var(--color-primary-500-rgb, 139 92 246) / <alpha-value>)',
          600: 'rgb(var(--color-primary-600-rgb, 124 58 237) / <alpha-value>)',
          700: 'rgb(var(--color-primary-700-rgb, 109 40 217) / <alpha-value>)',
          800: 'rgb(var(--color-primary-800-rgb, 91 33 182) / <alpha-value>)',
          900: 'rgb(var(--color-primary-900-rgb, 76 29 149) / <alpha-value>)',
          950: 'rgb(var(--color-primary-950-rgb, 46 16 101) / <alpha-value>)',
          DEFAULT: 'rgb(var(--color-primary-600-rgb, 124 58 237) / <alpha-value>)',
          glow: 'var(--color-primary-glow, rgba(124, 58, 237, 0.15))',
        },
        border: {
          subtle: 'var(--border-subtle, #f1f5f9)',
          DEFAULT: 'var(--border-default, #e2e8f0)',
          bright: 'var(--border-bright, #cbd5e1)',
        }
      },
      spacing: {
        '0.2': '1px',
      },
      scale: {
        '98': '0.98',
        '102': '1.02',
      },
      backdropBlur: {
        xs: '2px',
      },
      dropShadow: {
        xs: '0 1px 1px rgba(0, 0, 0, 0.05)',
      },
      keyframes: {
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.6)' },
          '60%': { opacity: '1', transform: 'scale(1.12)' },
          '100%': { transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
      },
      animation: {
        'pop-in': 'pop-in 420ms cubic-bezier(0.34, 1.56, 0.64, 1) both',
        shimmer: 'shimmer 2.4s linear infinite',
        float: 'float 3.2s ease-in-out infinite',
      },
      boxShadow: {
        '2xs': '0 1px rgba(0, 0, 0, 0.04)',
        xs: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'purple-sm': '0 1px 3px var(--color-primary-glow, rgba(124, 58, 237, 0.2)), 0 1px 2px rgba(0, 0, 0, 0.05)',
        'purple-md': '0 4px 12px var(--color-primary-glow, rgba(124, 58, 237, 0.25))',
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.06), 0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        'card-hover': '0 8px 20px -3px rgba(0, 0, 0, 0.08), 0 0 0 1px var(--color-primary-glow, rgba(124, 58, 237, 0.3))',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Ethiopic', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      }
    },
  },
  plugins: [animate],
}
