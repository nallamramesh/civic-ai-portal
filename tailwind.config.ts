import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1.25rem',
      screens: {
        '2xl': '1360px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['"Public Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Source Serif 4"', '"Public Sans"', 'Georgia', 'serif'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        navy: {
          50: '#F0F4F8',
          100: '#D9E4EE',
          200: '#B4C9DE',
          300: '#85A7C8',
          400: '#5580AB',
          500: '#33618F',
          600: '#1E5A8A',
          700: '#174469',
          800: '#113350',
          900: '#0F2942',
          950: '#091A2B',
        },
        saffron: {
          50: '#FFF8F1',
          100: '#FEECDC',
          200: '#FCD6B5',
          500: '#D97706',
          600: '#C2620A',
          700: '#9A4A08',
        },
        civicgreen: {
          50: '#F0F9F4',
          100: '#DCF2E5',
          500: '#1A7F4B',
          600: '#156B3F',
          700: '#115432',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 41 66 / 0.05), 0 1px 3px 0 rgb(15 41 66 / 0.04)',
        elevated: '0 4px 12px -2px rgb(15 41 66 / 0.08), 0 2px 4px -2px rgb(15 41 66 / 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
