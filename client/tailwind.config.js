/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: { ink: '#0f172a' },
      boxShadow: {
        soft: '0 8px 30px rgba(15, 23, 42, 0.08)',
        glow: '0 10px 30px rgba(99, 102, 241, 0.35)',
      },
      keyframes: {
        pageIn: { '0%': { opacity: 0, transform: 'translateY(10px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        bounceIn: {
          '0%': { opacity: 0, transform: 'translateY(-20px) scale(.9)' },
          '60%': { opacity: 1, transform: 'translateY(6px) scale(1.03)' },
          '100%': { transform: 'translateY(0) scale(1)' },
        },
        flashGreen: { '0%': { backgroundColor: 'rgb(52 211 153 / .9)' }, '100%': { backgroundColor: 'transparent' } },
        shimmer: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.45 } },
        pop: { '0%': { transform: 'scale(.92)', opacity: 0 }, '60%': { transform: 'scale(1.04)' }, '100%': { transform: 'scale(1)', opacity: 1 } },
      },
      animation: {
        page: 'pageIn .35s ease-out',
        toast: 'bounceIn .55s cubic-bezier(.34,1.56,.64,1)',
        flash: 'flashGreen 1.4s ease-out',
        skeleton: 'shimmer 1.4s ease-in-out infinite',
        pop: 'pop .35s cubic-bezier(.34,1.56,.64,1)',
      },
    },
  },
  plugins: [],
};
