//tailwind.config.ts

import type { Config } from 'tailwindcss'
const config: Config = {
  darkMode: 'class',
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
],
  theme: {
    extend: {
         colors: {
            primary: '#2563EB',
            background: '#F7F7F8',
            foreground: '#111827',
            muted: '#6B7280',
            border: '#E5E7EB',
        },
        fontFamily: {
            sans: ['Poppins', 'sans-serif', 'DM Sans', 'sans-serif'],
        },
        boxShadow: {
            soft: '0 10px 40px rgba(0, 0, 0, 0.6)',
        },
        borderRadius: {
            xl2: '24px',
        },
        animation: {
            float: 'float 6s ease-in-out infinite',
        },
        keyframes: {
            float: {
                '0%,100%': { transform: 'translateY(0px)' },
                '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
}
export default config