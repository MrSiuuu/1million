/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        ring: {
          bg: '#0d0d1a',
          text: '#e2e8f0',
        },
        node1: '#3b82f6',
        node2: '#8b5cf6',
        node3: '#10b981',
        node4: '#f59e0b',
        node5: '#ef4444',
      },
    },
  },
  plugins: [],
}
