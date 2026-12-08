import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#100D0A',
        espresso: '#16120E',
        walnut: '#1E1914',
        ivory: '#F4EFE6',
        sand: '#B6ABA0',
        muted: {
          DEFAULT: '#1E1914',
          foreground: '#857B70',
        },
        terracotta: {
          DEFAULT: '#D86928',
          hover: '#E57838',
        },
        amberGlow: '#E5A962',
        background: 'var(--bg-obsidian)',
        foreground: 'var(--ink-ivory)',
        card: {
          DEFAULT: '#16120E',
          foreground: '#F4EFE6',
        },
        popover: {
          DEFAULT: '#16120E',
          foreground: '#F4EFE6',
        },
        primary: {
          DEFAULT: '#D86928',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#1E1914',
          foreground: '#F4EFE6',
        },
        accent: {
          DEFAULT: '#E5A962',
          foreground: '#100D0A',
        },
        destructive: {
          DEFAULT: '#B9382C',
          foreground: '#F4EFE6',
        },
        border: 'rgba(244, 239, 230, 0.11)',
        input: 'rgba(244, 239, 230, 0.14)',
        ring: '#D86928',
      },
      fontFamily: {
        editorial: ['var(--font-cormorant)', 'Georgia', 'serif'],
        sans: ['var(--font-jakarta)', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        lg: '1rem',
        md: '0.75rem',
        sm: '0.5rem',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
