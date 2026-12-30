/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0B1030',
        glass: 'rgba(20, 26, 60, 0.62)',
        'glass-border': 'rgba(255, 255, 255, 0.18)',
        text: '#FFFFFF',
        'text-soft': '#C9CEF0',
        accent: '#FFC857',
      },
      fontFamily: {
        sans: ['"Noto Sans"', '"Noto Sans Kannada"', '"Nirmala UI"', 'system-ui', 'sans-serif'],
        display: ['"Anek Latin"', '"Anek Kannada"', '"Noto Sans Kannada"', '"Nirmala UI"', 'system-ui', 'sans-serif'],
        kannada: ['"Anek Kannada"', '"Noto Sans Kannada"', '"Nirmala UI"', 'sans-serif'],
      },
      fontSize: {
        sm: ['14px', { lineHeight: '1.45' }],
        base: ['16px', { lineHeight: '1.5' }],
        lg: ['20px', { lineHeight: '1.35' }],
        xl: ['28px', { lineHeight: '1.2' }],
        '2xl': ['40px', { lineHeight: '1.1' }],
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        shimmer: 'shimmer 1.4s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
    },
  },
  plugins: [],
};
