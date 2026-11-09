export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#E9DECB', charcoal: '#331917', gold: '#B58A55', canvas: '#F3EBDD',
        // studio palette (public site)
        choc: '#331917', terra: '#B86F54', antique: '#C6A36B', sand: '#D8CBB8', pink: '#FC72C4',
      },
      fontFamily: {
        serif: ['Amp', '"Playfair Display"', 'serif'], sans: ['Inter', 'system-ui', 'sans-serif'],
        wordmark: ['"TikTok Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Amp', '"Brygada 1918"', '"Playfair Display"', 'Georgia', 'serif'],
        script: ['"Playwrite US Trad"', '"Brush Script MT"', 'cursive'],
      },
    },
  },
  plugins: [],
};
