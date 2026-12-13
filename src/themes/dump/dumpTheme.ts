import { defineTheme } from '@astryxdesign/core/theme';
import { matchaTheme } from '@astryxdesign/theme-matcha/built';

// Matcha's warm cream and near-black surfaces with Dump's lime actions, sharper ink contrast,
// refined crimson error tokens, and the app's self-hosted Geist. Matcha's own fonts come from
// Google, which the Content-Security-Policy blocks.
// Rebuild after editing: npx astryx theme build src/themes/dump/dumpTheme.ts
const lime = '#d8ee79';
const ink = '#23271a';
// Lime is too light to read as text on the off-white page, so accent text and icons stay olive
// in light mode.
const olive = '#49581d';

export const dumpTheme = defineTheme({
  name: 'dump',
  extends: matchaTheme,
  tokens: {
    '--color-accent': [lime, lime],
    '--color-on-accent': [ink, ink],
    '--color-accent-muted': [`${lime}4d`, `${lime}24`],
    '--color-text-accent': [olive, lime],
    '--color-icon-accent': [olive, lime],
    '--color-text-primary': [ink, '#ecefe3'],
    '--color-text-secondary': ['#5c6548', '#95a082'],
    '--color-text-disabled': ['#a3ab92', '#525a43'],
    '--color-icon-primary': [ink, '#ecefe3'],
    '--color-icon-secondary': ['#5c6548', '#95a082'],
    '--color-icon-disabled': ['#a3ab92', '#525a43'],
    '--color-background-surface': ['#fcfcf8', '#1b1e15'],
    '--color-background-card': ['#fcfcf8', '#1b1e15'],
    '--color-background-popover': ['#fcfcf8', '#22261b'],
    '--color-background-muted': ['#e7e9d9', '#25291e'],
    '--color-neutral': ['#23271a0f', '#ecefe314'],
    '--color-overlay-hover': ['#23271a0a', '#ecefe30d'],
    '--color-overlay-pressed': ['#23271a14', '#ecefe31a'],
    '--color-border': ['#d8ddc7', '#ffffff14'],
    '--color-border-emphasized': ['#b5bea0', '#ffffff29'],
    '--color-error': ['#c23b3b', '#f27c7c'],
    '--color-error-muted': ['#c23b3b18', '#f27c7c22'],
    '--color-text-error': ['#a82e2e', '#ff9494'],
    '--color-on-error-muted': ['#a82e2e', '#ff9494'],
    '--color-icon-error': ['#a82e2e', '#ff9494'],
    '--color-border-error': ['#a82e2e', '#ff9494'],
    '--color-shadow': ['#23271a14', '#00000059'],
    '--shadow-low': '0 1px 2px #23271a0a, 0 2px 6px #23271a0d',
    '--shadow-med': '0 2px 6px #23271a0c, 0 10px 28px #23271a14',
    '--shadow-high': '0 4px 10px #23271a12, 0 18px 40px #23271a1f',
    '--text-display-1-weight': '600',
    '--text-display-2-weight': '600',
    '--text-display-3-weight': '600',
  },
  // Replaces Matcha's typography whole, so its scale is repeated here.
  typography: {
    scale: { base: 16, ratio: 1.25 },
    body: {
      family: 'Geist Variable',
      fallbacks:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    },
    code: { family: 'SF Mono', fallbacks: 'ui-monospace, Menlo, Monaco, Consolas, monospace' },
  },
  components: {
    // Matcha rounds every card like a page (42px), which turns short cards into pills. Cards use
    // the container radius; buttons stay full pills, as in Matcha.
    card: {
      base: {
        borderRadius: 'var(--radius-container)',
        padding: 'var(--spacing-3)',
      },
    },
  },
});
