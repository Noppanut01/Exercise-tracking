import type { Config } from 'tailwindcss';

const config: Config = {
  // Based on design-system/tailwind.config.ts. Keep the two in sync.
  content: ['./app/**/*.{ts,tsx,mdx}', './components/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        'surface': 'var(--surface)',
        'surface-raised': 'var(--surface-raised)',
        'surface-field': 'var(--surface-field)',
        'surface-muted': 'var(--surface-muted)',
        'border': 'var(--border)',
        'border-strong': 'var(--border-strong)',
        'ink': 'var(--ink)',
        'ink-muted': 'var(--ink-muted)',
        'ink-subtle': 'var(--ink-subtle)',
        'primary': 'var(--primary)',
        'primary-hover': 'var(--primary-hover)',
        'on-primary': 'var(--on-primary)',
        'primary-soft': 'var(--primary-soft)',
        'on-primary-soft': 'var(--on-primary-soft)',
        'focus-ring': 'var(--focus-ring)',
        'success': 'var(--success)',
        'rest': 'var(--rest)',
        'rest-soft': 'var(--rest-soft)',
        'on-rest-soft': 'var(--on-rest-soft)',
        'streak': 'var(--streak)',
        'warning': 'var(--warning)',
        'warning-soft': 'var(--warning-soft)',
        'on-warning-soft': 'var(--on-warning-soft)',
        'danger': 'var(--danger)',
        'danger-hover': 'var(--danger-hover)',
        'on-danger': 'var(--on-danger)',
        'danger-soft': 'var(--danger-soft)',
        'on-danger-soft': 'var(--on-danger-soft)',
        'timer-work': 'var(--timer-work)',
        'timer-rest': 'var(--timer-rest)',
        'timer-urgent': 'var(--timer-urgent)',
        'timer-track': 'var(--timer-track)',
        'scrim': 'var(--scrim)',
        'cat-strength': 'var(--cat-strength)',
        'cat-strength-soft': 'var(--cat-strength-soft)',
        'cat-cardio': 'var(--cat-cardio)',
        'cat-cardio-soft': 'var(--cat-cardio-soft)',
        'cat-flexibility': 'var(--cat-flexibility)',
        'cat-flexibility-soft': 'var(--cat-flexibility-soft)',
        'cat-sports': 'var(--cat-sports)',
        'cat-sports-soft': 'var(--cat-sports-soft)',
        'cat-other': 'var(--cat-other)',
        'cat-other-soft': 'var(--cat-other-soft)'
      },
      spacing: {
        '1': 'var(--space-1)',
        '2': 'var(--space-2)',
        '3': 'var(--space-3)',
        '4': 'var(--space-4)',
        '5': 'var(--space-5)',
        '6': 'var(--space-6)',
        '8': 'var(--space-8)',
        '10': 'var(--space-10)',
        '12': 'var(--space-12)',
        '16': 'var(--space-16)',
        'tap-min': 'var(--tap-min)',
        'tap-comfy': 'var(--tap-comfy)',
        'tap-session': 'var(--tap-session)',
        'tap-session-xl': 'var(--tap-session-xl)',
        'timer-ring': 'var(--timer-ring)',
        'timer-ring-sm': '160px',  // .wl-timer-sm
        'tabbar-height': 'var(--tabbar-height)',
        // Component sizes taken from design-system/reference.css (not tokens)
        'appbar': '56px',        // .wl-appbar min-height
        'tab-pill-w': '56px',    // .wl-tab-pill
        'tab-pill-h': '28px',
        'empty-art': '72px',     // .wl-empty-art
        'day-disc': '36px',      // .wl-day button
        'dot': '10px',           // .wl-filter .wl-dot
        'progress-seg': '6px',   // ProgressBar.md: segmented, 6px per set
        'finish-mark': '96px',   // .wl-finish-mark
        'legend-dot': '14px'     // .wl-cal-legend i
      },
      maxWidth: {
        'content': '720px',      // README: list content max width from 768px
        'dialog': '340px'        // .wl-dialog
      },
      minHeight: {
        'textarea': '104px',     // .wl-textarea
        'timer-ring-sm': '160px', // .wl-timer-sm
        'tap-min': 'var(--tap-min)',
        'tap-comfy': 'var(--tap-comfy)',
        'tap-session': 'var(--tap-session)',
        'tap-session-xl': 'var(--tap-session-xl)',
        'timer-ring': 'var(--timer-ring)',
        'tabbar-height': 'var(--tabbar-height)'
      },
      minWidth: {
        'segment': '88px',       // SegmentedControl segment (components/SegmentedControl.md)
        'tap-min': 'var(--tap-min)',
        'tap-comfy': 'var(--tap-comfy)',
        'tap-session': 'var(--tap-session)',
        'tap-session-xl': 'var(--tap-session-xl)',
        'timer-ring': 'var(--timer-ring)',
        'tabbar-height': 'var(--tabbar-height)'
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        full: 'var(--radius-full)'
      },
      boxShadow: {
        '1': 'var(--shadow-1)',
        '2': 'var(--shadow-2)',
        '3': 'var(--shadow-3)'
      },
      scale: {
        'press': '0.97',         // .wl-btn:active
        'lift': '1.02'           // .wl-listrow.is-dragging
      },
      outlineWidth: {
        focus: 'var(--line-focus)'
      },
      borderWidth: {
        hairline: 'var(--line-hairline)',
        strong: 'var(--line-strong)',
        focus: 'var(--line-focus)'
      },
      fontFamily: {
        sans: ['var(--font-sans)']
      },
      fontSize: {
        'num-timer': ['96px', { lineHeight: '96px', fontWeight: '700' }],
        'num-hero': ['48px', { lineHeight: '52px', fontWeight: '700' }],
        'num-stat': ['28px', { lineHeight: '32px', fontWeight: '700' }],
        'title-lg': ['28px', { lineHeight: '40px', fontWeight: '700' }],
        'title': ['22px', { lineHeight: '32px', fontWeight: '600' }],
        'heading': ['18px', { lineHeight: '28px', fontWeight: '600' }],
        'body': ['16px', { lineHeight: '26px', fontWeight: '400' }],
        'body-strong': ['16px', { lineHeight: '26px', fontWeight: '600' }],
        'small': ['14px', { lineHeight: '22px', fontWeight: '400' }],
        'label': ['14px', { lineHeight: '20px', fontWeight: '600' }],
        'caption': ['12px', { lineHeight: '18px', fontWeight: '500' }],
        'button': ['16px', { lineHeight: '24px', fontWeight: '600' }],
        'button-xl': ['20px', { lineHeight: '28px', fontWeight: '700' }]
      },
      transitionDuration: {
        'instant': 'var(--dur-instant)',
        'fast': 'var(--dur-fast)',
        'base': 'var(--dur-base)',
        'slow': 'var(--dur-slow)',
        'celebrate': 'var(--dur-celebrate)',
        'tick': 'var(--dur-tick)'
      },
      keyframes: {
        bump: { '0%': { transform: 'scale(1)' }, '30%': { transform: 'scale(1.18)' }, '100%': { transform: 'scale(1)' } },
        'sheet-in': { from: { transform: 'translateY(24px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        'toast-in': { from: { transform: 'translateY(12px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        shimmer: { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(100%)' } },
        spin: { to: { transform: 'rotate(360deg)' } },
        tick: { '0%, 100%': { transform: 'scale(1)' }, '15%': { transform: 'scale(1.06)' } }  // wl-pulse
      },
      animation: {
        bump: 'bump var(--dur-celebrate) var(--ease-spring)',
        'sheet-in': 'sheet-in var(--dur-slow) var(--ease-enter)',
        'toast-in': 'toast-in var(--dur-base) var(--ease-enter)',
        shimmer: 'shimmer 1.4s var(--ease-standard) infinite',
        spin: 'spin var(--dur-tick) linear infinite',
        tick: 'tick var(--dur-tick) var(--ease-standard) infinite'   // CircularTimer urgent pulse
      },
      transitionProperty: {
        ring: 'stroke-dashoffset, stroke'   // .wl-timer .arc
      },
      transitionTimingFunction: {
        'standard': 'var(--ease-standard)',
        'enter': 'var(--ease-enter)',
        'exit': 'var(--ease-exit)',
        'spring': 'var(--ease-spring)'
      }
    }
  },
  plugins: []
};

export default config;
