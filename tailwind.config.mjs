import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        paper: {
          bg: 'var(--bg-primary)',
          surface: 'var(--bg-surface)',
          ink: 'var(--ink-primary)',
          muted: 'var(--ink-muted)',
          border: 'var(--border-subtle)',
          highlight: 'var(--highlight-active)',
        },
        country: {
          ca: '#B91C1C',
          us: '#1D4ED8',
          uk: '#0F766E',
        },
      },
      maxWidth: {
        reading: '68ch',
      },
    },
  },
  plugins: [typography],
};
