export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#EFE4CF', charcoal: '#2E0A10', gold: '#B8923A', canvas: '#F6EEDF',
        // studio palette (public site)
        choc: '#4E0B17', terra: '#9B2335', antique: '#DDB661', sand: '#DCCDB4', pink: '#FC72C4',
      },
      fontFamily: {
        serif: ['Amp', '"Playfair Display"', '"Noto Serif Devanagari"', 'serif'], sans: ['Inter', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        wordmark: ['"TikTok Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Amp', '"Brygada 1918"', '"Playfair Display"', 'Georgia', '"Noto Serif Devanagari"', 'serif'],
        script: ['"Playwrite US Trad"', '"Brush Script MT"', 'cursive'],
      },
    },
  },
  plugins: [],
};
