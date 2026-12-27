/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      colors: {
        paper: 'var(--paper)',
        card: 'var(--card)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        line: 'var(--line)',
        signal: 'var(--signal)',
        'signal-ink': 'var(--signal-ink)',
        navy: 'var(--navy)',
      },
      fontFamily: {
        heading: ['Space Grotesk', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      maxWidth: {
        site: '1200px',
        read: '720px',
      },
      borderRadius: {
        card: '12px',
        badge: '6px',
      },
      boxShadow: {
        lift: 'var(--shadow-lift)',
      },
    },
  },
};
