import { Link as RouterLink } from 'react-router-dom'
import { Box, Typography, type SxProps, type Theme } from '@mui/material'

/** Diagonal yellow/black warning stripe, like machinery decals. */
export function HazardStripe({ height = 18, sx }: { height?: number; sx?: SxProps<Theme> }) {
  return (
    <Box aria-hidden sx={{
      height, width: '100%',
      background: (t) => `repeating-linear-gradient(-45deg, ${t.palette.secondary.main} 0 22px, #111 22px 44px)`,
      ...sx,
    }} />
  )
}

/** Section heading with a short accent bar above it. */
export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2 }}>
      <Box>
        <Box sx={{ width: 48, height: 4, bgcolor: 'secondary.main', mb: 1.5 }} />
        <Typography component="h2" variant="h4" sx={{ fontSize: { xs: 30, md: 38 } }}>{children}</Typography>
      </Box>
      {action}
    </Box>
  )
}

/** A stylised backhoe loader in the shop's accent colour (a placeholder until the shop adds its own picture). */
export function MachineArt({ sx }: { sx?: SxProps<Theme> }) {
  return (
    <Box component="svg" viewBox="0 0 640 420" role="img" aria-label="Heavy machinery illustration" sx={{ width: '100%', height: 'auto', ...sx }}>
      <defs>
        <linearGradient id="mb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="1" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.72" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="55%" r="55%">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="330" cy="215" rx="300" ry="190" fill="url(#glow)" />
      <ellipse cx="330" cy="372" rx="260" ry="14" fill="#000" opacity="0.35" />
      {/* rear boom + stick + bucket (digger) */}
      <g fill="none" stroke="#2b2b2b" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round">
        <path d="M130 250 L70 150 L40 215" />
        <path d="M70 150 L100 120" />
      </g>
      <path d="M26 215 L52 262 L84 236 L58 196 Z" fill="#3a3a3a" stroke="#1b1b1b" strokeWidth="4" />
      <path d="M62 140 L112 108" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
      {/* body */}
      <path d="M120 290 L120 205 Q120 190 135 188 L330 188 L360 236 L440 236 L440 290 Z" fill="url(#mb)" stroke="#1b1b1b" strokeWidth="4" />
      {/* cab */}
      <path d="M170 188 L190 108 Q194 98 205 98 L318 98 Q330 98 334 108 L350 188 Z" fill="#1d1d1d" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" />
      <path d="M196 182 L210 118 L316 118 L328 182 Z" fill="#3b4a55" opacity="0.75" />
      <rect x="160" y="88" width="196" height="14" rx="4" fill="currentColor" />
      <rect x="240" y="60" width="10" height="30" fill="#8a8a8a" />
      {/* hood + grille */}
      <path d="M440 236 L520 236 L540 290 L440 290 Z" fill="url(#mb)" stroke="#1b1b1b" strokeWidth="4" />
      <g stroke="#1b1b1b" strokeWidth="3">{[462, 478, 494, 510].map((x) => <line key={x} x1={x} y1="244" x2={x + 4} y2="282" />)}</g>
      {/* front loader arm + bucket */}
      <path d="M400 236 L520 190 L575 280" fill="none" stroke="#2b2b2b" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M545 270 L626 285 Q632 335 600 350 L548 350 Q530 320 545 270 Z" fill="#4a4a4a" stroke="#1b1b1b" strokeWidth="4" />
      {/* wheels */}
      <g>
        <circle cx="185" cy="318" r="62" fill="#1a1a1a" stroke="#0a0a0a" strokeWidth="4" />
        <circle cx="185" cy="318" r="32" fill="#bdbdbd" /><circle cx="185" cy="318" r="12" fill="#444" />
        <circle cx="470" cy="332" r="46" fill="#1a1a1a" stroke="#0a0a0a" strokeWidth="4" />
        <circle cx="470" cy="332" r="24" fill="#bdbdbd" /><circle cx="470" cy="332" r="9" fill="#444" />
      </g>
    </Box>
  )
}

/** Side padding of every section: 12px on phones, 16px on tablets, 24px on computers. Content uses the full width. */
export const PAGE_PX = { xs: '12px', sm: '16px', md: '24px' }

/** The dark band at the top of every inner page: breadcrumb, title and one line of text (the shop's home photo behind it, if any). */
export function PageBanner({ title, subtitle, image }: { title: string; subtitle?: string | null; image?: string | null }) {
  return (
    <Box sx={{
      color: '#fff', borderBottom: (t) => `4px solid ${t.palette.secondary.main}`,
      background: image
        ? `linear-gradient(90deg, rgba(8,8,8,.93) 0%, rgba(8,8,8,.8) 55%, rgba(8,8,8,.45) 100%), url(${image}) center / cover no-repeat`
        : '#0A0A0A',
    }}>
      <Box sx={{ width: '100%', px: PAGE_PX, py: { xs: 4, md: 6 } }}>
        <Typography sx={{ fontSize: 14, color: '#CFCFCF' }}>
          <Box component={RouterLink} to="/" sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { color: '#fff' } }}>Home</Box>
          {'  /  '}
          <Box component="span" sx={{ color: 'secondary.main', fontWeight: 600 }}>{title}</Box>
        </Typography>
        <Box sx={{ width: 70, height: 4, bgcolor: 'secondary.main', mt: 1.5, mb: 1.5 }} />
        <Typography component="h1" sx={{ fontFamily: "'Barlow Condensed', 'Arial Narrow', Impact, sans-serif", fontWeight: 800,
          fontSize: { xs: 38, md: 56 }, lineHeight: 1.05 }}>{title}</Typography>
        {subtitle && <Typography sx={{ mt: 1.5, fontSize: { xs: 16, md: 18 }, color: '#DADADA', maxWidth: 720 }}>{subtitle}</Typography>}
      </Box>
    </Box>
  )
}

/** A small square in the accent colour holding an icon. */
export function IconBadge({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ width: 46, height: 46, flexShrink: 0, bgcolor: 'secondary.main', color: '#111', display: 'grid', placeItems: 'center', borderRadius: 1 }}>
      {children}
    </Box>
  )
}
