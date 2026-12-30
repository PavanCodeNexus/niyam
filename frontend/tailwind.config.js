/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Claude dark theme tokens (docs/UIUX.md).
        bg: '#262624',
        ink: '#1B1B19',
        surface: '#30302E',
        line: '#3E3E38',
        glass: 'rgba(27, 27, 25, 0.62)',
        'glass-border': 'rgba(250, 249, 245, 0.16)',
        text: '#FAF9F5',
        'text-soft': '#C3C0B6',
        accent: '#D97757',
        'accent-soft': '#F0A58C',
        success: '#9FCB9A',
        danger: '#F2A28A',
        amber: { DEFAULT: '#E7B36A' },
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
