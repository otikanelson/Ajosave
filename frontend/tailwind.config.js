/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Nunito', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // Signed-in pages and sign-in, same as the mobile app. Has a naira sign added.
        brand: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // The product design's blue. The mobile app uses the same values
        // (constants/theme.ts), so change both together.
        primary: {
          50:  '#F0F5FF',
          100: '#E0F0FF', // the pale ring on the welcome screen
          200: '#BCD1FF',
          300: '#8FB0FF',
          400: '#5B8CFF', // the two circles on the main button
          500: '#4479FF',
          600: '#2D69FF', // the brand blue
          700: '#1F55DB',
          800: '#1A45B0',
          900: '#132F78',
        },
        // The public pages (home, about, contact…) still use the earlier blue
        deepBlue: {
          50:  '#EBF2FF',
          100: '#D6E5FF',
          200: '#ADC9FF',
          300: '#7BA5F3',
          400: '#5888EC',
          500: '#3d71d9',
          600: '#2760d3',
          700: '#1f4fad',
          800: '#163a82',
          900: '#0e2657',
        },
        // Neutrals and signals. Blue is for actions and "you".
        // Green is money in, red is money out.
        ink:   { DEFAULT: '#17191C', soft: '#5F6673' },
        line:  { DEFAULT: '#E1E6EE', strong: '#CBD3DF' },
        wash:  '#F6F8FB',  // tiles, tabs, the page behind a form
        panel: '#EFF2F7',  // the rounded panel on the sign-in screens
        aqua:  '#AAF7FF',  // the kobo on the balance card
        good:  { DEFAULT: '#1B7F54', fill: '#4AA97D' },
        due:   '#9A5200',
        bad:   '#D92D20',
      },
      keyframes: {
        'slide-in': {
          from: { opacity: '0', transform: 'translateX(100%)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        slideFromRight: {
          '0%': { opacity: '0', transform: 'translateX(100%)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        'slide-in': 'slide-in 0.2s ease-out',
        slideFromRight: 'slideFromRight 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [],
}