/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#500908',
          600: '#AC8870',
          700: '#7A5A44',
          800: '#734E17',
          900: '#54380D',
          950: '#3A2605',
        },
        surface: {
          dark: '#17100D',
          'dark-card': '#211713',
          'dark-border': 'rgba(221,191,165,0.18)',
          'glass': 'rgba(252, 243, 230, 0.88)',
        },
        cream: '#FCF3E6', sand: '#DDBFA5', tan: '#AC8870', taupe: '#A18483',
        clay: '#500908', ink: '#0E0605', warmgrey: '#5C5B5A',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      backgroundImage: {
        'luxury-gradient': 'linear-gradient(135deg, rgba(172, 136, 112, 0.15) 0%, rgba(252, 243, 230, 0) 100%)',
        'glow-conic': 'conic-gradient(from 180deg at 50% 50%, rgba(172, 136, 112, 0.5) 0deg, rgba(172, 136, 112, 0.1) 180deg, rgba(172, 136, 112, 0.8) 360deg)',
      },
      boxShadow: {
        'glow': '0 0 30px rgba(172, 136, 112, 0.15)',
        'glow-strong': '0 0 40px rgba(172, 136, 112, 0.3)',
        'glass': 'inset 0 1px 1px rgba(255, 255, 255, 0.05), 0 8px 32px 0 rgba(0, 0, 0, 0.3)',
      },
      backdropBlur: {
        'xs': '2px',
        'xl': '24px',
        '2xl': '40px',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'fade-up': 'fadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-15px)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
