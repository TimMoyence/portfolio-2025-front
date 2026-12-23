/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        'scheme-background': 'var(--bg)',
        'scheme-surface': 'var(--surface)',
        'scheme-surface-hover': 'var(--surface)',
        'scheme-text': 'var(--text-strong)',
        'scheme-text-muted': 'var(--text-mute)',
        'scheme-border': 'var(--border)',
        'scheme-champ': 'var(--line-champ)',
        'scheme-accent': 'var(--accent)',
        'scheme-accent-hover': 'var(--accent-appuye)',
        'scheme-accent-active': 'var(--accent-appuye)',
        'scheme-accent-focus': 'rgba(var(--teal-rgb), 0.2)',
        'scheme-on-accent': 'var(--on-accent)',
        'scheme-danger': 'var(--danger)',
        'scheme-success': 'var(--success)',
      },
      textColor: {
        'scheme-accent': 'var(--accent-text)',
      },
      fontFamily: {
        display: ['"Instrument Serif"', '"Indices Serif"', 'Georgia', 'serif'],
        heading: ['"Instrument Serif"', '"Indices Serif"', 'Georgia', 'serif'],
        sans: ['"Hanken Grotesk"', 'system-ui', '"Indices Serif"', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', '"Indices Serif"', 'monospace'],
      },
      fontSize: {
        h2: ['2.5rem', { lineHeight: '1.18', letterSpacing: '-0.04em' }],
        h3: ['2.125rem', { lineHeight: '1.22', letterSpacing: '-0.03em' }],
        h4: ['1.75rem', { lineHeight: '1.28', letterSpacing: '-0.02em' }],
        medium: ['1.25rem', { lineHeight: '1.65' }],
        small: ['1rem', { lineHeight: '1.65' }],
      },
      borderRadius: {
        form: '0.5rem',
        button: '9999px',
      },
      spacing: { 18: '4.5rem' },
      boxShadow: {
        sm: '0 2px 4px -2px #0000000f, 0 4px 8px -2px #0000001a',
      },
    },
  },
  plugins: [],
};
