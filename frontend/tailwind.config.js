/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FFFFFF',
        'ivory-soft': '#F5F5F7',
        charcoal: '#1D1D1F',
        sage: '#6E6E73',
        gold: '#B99A64',
        'gold-dark': '#9E7F4B',
        'apple-blue': '#0071E3',
        'apple-orange': '#BF4800',
        obsidian: '#1D1D1F',
        success: '#248A59',
        danger: '#C94B4B',
        sandstone: '#D2D2D7'
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          'Inter',
          '"Noto Sans Tamil"',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif'
        ],
        serif: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          'Inter',
          '"Noto Sans Tamil"',
          'sans-serif'
        ],
        tamil: ['"Noto Sans Tamil"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']
      },
      boxShadow: {
        ios: '0 4px 20px rgba(0, 0, 0, 0.04)',
        'ios-lg': '0 14px 40px rgba(0, 0, 0, 0.08)',
        glass: '0 4px 24px rgba(0, 0, 0, 0.06)'
      },
      borderRadius: {
        '2xl': '1.125rem',
        '3xl': '1.75rem'
      }
    }
  },
  plugins: []
};
