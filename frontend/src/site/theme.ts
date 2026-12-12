import { createTheme, type Theme } from '@mui/material'

const YELLOW = '#FFC400'
export const HEADING_FONT = "'Barlow Condensed', 'Arial Narrow', Impact, sans-serif"
const BODY_FONT = "'Barlow', Roboto, Arial, sans-serif"

export interface SiteLook {
  theme: Theme
  headerBg: string
  headerFg: string
  headerBorder: string
}

/** Black text on light accents, white text on dark ones. */
function contrast(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.6 ? '#111111' : '#FFFFFF'
}

/**
 * Three looks in the JCB colours. The shop can override the accent colour with its own.
 * secondary.main is ALWAYS the accent (used for highlights, bars, stripes) in every look.
 */
export function siteTheme(key: string, accent?: string | null): SiteLook {
  const main = accent && /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : YELLOW
  const common = {
    typography: {
      fontFamily: BODY_FONT,
      button: { textTransform: 'none' as const, fontWeight: 700, letterSpacing: 0.2 },
      h1: { fontFamily: HEADING_FONT, fontWeight: 800, lineHeight: 1.02 },
      h2: { fontFamily: HEADING_FONT, fontWeight: 800, lineHeight: 1.05 },
      h3: { fontFamily: HEADING_FONT, fontWeight: 800 },
      h4: { fontFamily: HEADING_FONT, fontWeight: 800, letterSpacing: 0.3 },
      h5: { fontFamily: HEADING_FONT, fontWeight: 800, letterSpacing: 0.3, fontSize: '1.8rem' },
      h6: { fontFamily: HEADING_FONT, fontWeight: 700, letterSpacing: 0.3, fontSize: '1.35rem' },
    },
    shape: { borderRadius: 3 },
    components: {
      MuiButton: { styleOverrides: { root: { borderRadius: 999, paddingInline: 24 }, sizeLarge: { paddingBlock: 13, fontSize: 17 } } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    },
  }

  if (key === 'WHITE_YELLOW') {
    return {
      theme: createTheme({ ...common, palette: { mode: 'light', primary: { main, contrastText: contrast(main) },
        secondary: { main }, background: { default: '#FFFFFF', paper: '#F6F6F4' },
        text: { primary: '#111111', secondary: '#555555' }, divider: '#E3E3DE' } }),
      headerBg: '#FFFFFF', headerFg: '#111111', headerBorder: main,
    }
  }
  if (key === 'YELLOW') {
    return {
      theme: createTheme({ ...common, palette: { mode: 'light', primary: { main: '#111111', contrastText: '#FFFFFF' },
        secondary: { main }, background: { default: '#FAFAF7', paper: '#FFFFFF' },
        text: { primary: '#111111', secondary: '#555555' }, divider: '#E3E3DE' } }),
      headerBg: main, headerFg: contrast(main), headerBorder: '#111111',
    }
  }
  return {
    theme: createTheme({ ...common, palette: { mode: 'dark', primary: { main, contrastText: contrast(main) },
      secondary: { main }, background: { default: '#0E0E0E', paper: '#181818' },
      text: { primary: '#FFFFFF', secondary: '#B9B9B9' }, divider: '#2A2A2A' } }),
    headerBg: '#FFFFFF', headerFg: '#111111', headerBorder: main,
  }
}
