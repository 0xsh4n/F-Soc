/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#07090b',
          900: '#0b0e11',
          850: '#0f1317',
          800: '#131920',
          700: '#1b2430',
          600: '#26313d',
        },
        acid: {
          // muted terminal green
          500: '#3ddc84',
          400: '#57e39a',
          300: '#8ff0bd',
          dim: '#1f6b45',
        },
        blood: {
          // muted red accent
          600: '#c8392f',
          500: '#e04b3f',
          400: '#f06a5e',
          dim: '#5a1e1a',
        },
        amber: {
          soft: '#e0a83f',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(61,220,132,0.15), 0 0 24px -6px rgba(61,220,132,0.25)',
        'glow-red': '0 0 0 1px rgba(224,75,63,0.18), 0 0 24px -6px rgba(224,75,63,0.3)',
        panel: '0 24px 60px -24px rgba(0,0,0,0.8)',
      },
      keyframes: {
        blink: { '0%,49%': { opacity: '1' }, '50%,100%': { opacity: '0' } },
        scan: { '0%': { transform: 'translateY(-100%)' }, '100%': { transform: 'translateY(100%)' } },
        flicker: { '0%,100%': { opacity: '1' }, '92%': { opacity: '1' }, '94%': { opacity: '0.72' } },
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        blink: 'blink 1.1s step-end infinite',
        scan: 'scan 6s linear infinite',
        flicker: 'flicker 4s infinite',
        'fade-up': 'fade-up 0.4s ease-out both',
      },
    },
  },
  plugins: [],
};
