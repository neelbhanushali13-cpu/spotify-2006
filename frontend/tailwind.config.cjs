/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        tahoma: ['Tahoma', 'sans-serif'],
        trebuchet: ['"Trebuchet MS"', 'sans-serif'],
        verdana: ['Verdana', 'sans-serif'],
      },
      colors: {
        xp: {
          blue: '#245dd7',
          blueLight: '#5b8cf7',
          blueDark: '#00309a',
          orange: '#ff8a00',
          green: '#3c812d',
          silver: '#e1e1ec',
          silverDark: '#b2b2c5',
          panel: '#f0f0f5',
        },
        winamp: {
          bg: '#1c1c1f',
          panel: '#2d2e33',
          text: '#39ff14', // Neon Green
          glow: '#00ff00',
          metal: '#4c4e54',
        },
        msn: {
          bg: '#eff6ff',
          blue: '#1e40af',
          header: '#bfdbfe',
          lightBlue: '#dbeafe',
        }
      },
      boxShadow: {
        'xp-outset': 'inset 1px 1px 1px #ffffff, inset -1px -1px 1px #808080, 1px 1px 2px rgba(0, 0, 0, 0.6)',
        'xp-inset': 'inset 1px 1px 2px #808080, inset -1px -1px 0px #ffffff',
        'winamp-outset': 'inset 1px 1px 1px #888, inset -1px -1px 1px #111, 2px 2px 4px rgba(0,0,0,0.9)',
        'gloss': 'inset 0 8px 0 rgba(255, 255, 255, 0.3), inset 0 -8px 8px rgba(0, 0, 0, 0.1)',
        'glow-blue': '0 0 10px rgba(91, 140, 247, 0.7)',
        'glow-green': '0 0 10px rgba(57, 255, 20, 0.7)',
      }
    },
  },
  plugins: [],
}
