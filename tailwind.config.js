/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#060913',
          900: '#0a1120',
          800: '#101a2f'
        },
        electric: {
          blue: '#2b7fff',
          cyan: '#43d8ff',
          yellow: '#f2d21b'
        }
      },
      boxShadow: {
        glass: '0 20px 60px rgba(6, 9, 19, 0.6)',
        glow: '0 0 0 1px rgba(255,255,255,0.08), 0 12px 48px rgba(67,216,255,0.2)'
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        panel: '1.25rem'
      }
    }
  },
  plugins: []
};
