/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Wrapped theme tokens (docs/UIUX.md) used across every screen.
        bg: '#2B3BFF',
        ink: '#121214',
        surface: '#121214',
        line: '#2A2D47',
        glass: 'rgba(18, 23, 43, 0.65)',
        'glass-border': 'rgba(255, 255, 255, 0.18)',
        text: '#FFFFFF',
        'text-soft': '#C9CEF0',
        accent: '#E6FF55',
        'accent-soft': '#FFC857',
        success: '#5EF2C8',
        danger: '#FFB4A8',
        amber: { DEFAULT: '#FFC857' },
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
