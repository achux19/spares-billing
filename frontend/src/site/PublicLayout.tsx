import { useEffect, useState } from 'react'
import { Link as RouterLink, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  AppBar, Box, Button, Container, Drawer, Fab, IconButton, List, ListItemButton, ListItemText, Toolbar, Typography,
  useMediaQuery, useTheme,
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import PhoneIcon from '@mui/icons-material/Phone'
import { logoUrl } from './publicApi'
import { mapLink, telLink, waLink } from './contact'
import { seoForPage } from './seo'
import { HazardStripe } from './ui'
import { HEADING_FONT, type SiteLook } from './theme'
import type { Site } from './siteTypes'

const LINKS = [
  { label: 'Home', to: '/', end: true },
  { label: 'Products', to: '/products' },
  { label: 'What we do', to: '/#what-we-do', plain: true },
  { label: 'About us', to: '/about' },
  { label: 'Documents', to: '/documents' },
  { label: 'Contact', to: '/contact', end: true },
]

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1))
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return }
    }
    window.scrollTo({ top: 0 })
  }, [pathname, hash])
  return null
}

export default function PublicLayout({ site, look }: { site: Site; look: SiteLook }) {
  const wa = waLink(site, `Hello ${site.shopName}, I have an enquiry.`)
  const tel = telLink(site)
  const map = mapLink(site)
  const theme = useTheme()
  const mobile = useMediaQuery(theme.breakpoints.down('md'))
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { if (!pathname.startsWith('/part/')) seoForPage(site, pathname) }, [site, pathname])
  const isHome = pathname === '/'
  const accent = theme.palette.secondary.main
  // on a coloured header the active link is underlined in the header text colour, otherwise in the accent
  const activeColor = look.headerBg.toLowerCase() === accent.toLowerCase() ? look.headerFg : accent

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default', color: 'text.primary' }}>
      <ScrollToTop />
      <Box component="a" href="#main" sx={{ position: 'absolute', left: -999, '&:focus': { left: 8, top: 8, zIndex: 9999, bgcolor: '#fff', color: '#000', p: 1 } }}>
        Skip to content
      </Box>

      <AppBar position="sticky" elevation={0}
        sx={{ bgcolor: look.headerBg, color: look.headerFg, borderBottom: `3px solid ${look.headerBorder}` }}>
        <Toolbar sx={{ gap: 1, minHeight: { xs: 64, md: 84 }, maxWidth: 1200, width: '100%', mx: 'auto' }}>
          {mobile && <IconButton color="inherit" aria-label="Menu" onClick={() => setOpen(true)}><MenuIcon /></IconButton>}
          <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'inherit', textDecoration: 'none', mr: 'auto', minWidth: 0 }}>
            {site.hasLogo && <Box component="img" src={logoUrl()} alt="" sx={{ height: { xs: 40, md: 54 }, maxWidth: 150, objectFit: 'contain', bgcolor: '#fff', borderRadius: 0.5, p: 0.3 }} />}
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap sx={{ fontFamily: HEADING_FONT, fontWeight: 800, fontSize: { xs: 22, md: 30 }, lineHeight: 1 }}>{site.shopName}</Typography>
              {site.tagline && (
                <Typography noWrap sx={{ fontSize: 11.5, letterSpacing: 2.2, textTransform: 'uppercase', fontWeight: 600, mt: 0.4,
                  color: activeColor, display: { xs: 'none', sm: 'block' } }}>{site.tagline}</Typography>
              )}
            </Box>
          </Box>

          {!mobile && LINKS.map((l) => (
            <Button key={l.to} color="inherit" {...(l.plain
              ? { component: RouterLink, to: l.to }
              : { component: NavLink, to: l.to, end: l.end })}
              sx={{ fontSize: 16, fontWeight: 500, px: 1.6, borderRadius: 0, height: 84,
                '&:hover': { color: activeColor, bgcolor: 'transparent' },
                '&.active': { color: activeColor, fontWeight: 700, boxShadow: `inset 0 -4px 0 ${activeColor}` } }}>
              {l.label}
            </Button>
          ))}
          <Button variant="contained" color="secondary" component={RouterLink} to="/contact#enquiry"
            sx={{ ml: 1, color: '#111', fontWeight: 800, borderRadius: 0.5, boxShadow: 'none', py: 1.4 }}>
            Get a quote
          </Button>
        </Toolbar>
      </AppBar>
      <Drawer open={open} onClose={() => setOpen(false)}>
        <List sx={{ width: 250 }}>
          {LINKS.map((l) => (
            <ListItemButton key={l.to} component={l.plain ? RouterLink : NavLink} to={l.to} end={l.end} onClick={() => setOpen(false)}>
              <ListItemText primary={l.label} slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>

      {isHome ? (
        <Box id="main" sx={{ flexGrow: 1 }}><Outlet context={{ site }} /></Box>
      ) : (
        <Container id="main" maxWidth="lg" sx={{ py: { xs: 3, md: 5 }, flexGrow: 1 }}>
          <Outlet context={{ site }} />
        </Container>
      )}

      {/* ---------- footer ---------- */}
      <Box component="footer" sx={{ bgcolor: '#0A0A0A', color: '#E8E8E8', mt: 6 }}>
        <HazardStripe height={10} />
        <Container maxWidth="lg" sx={{ py: 6, display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1.5fr' } }}>
          <Box>
            <Typography sx={{ fontFamily: HEADING_FONT, fontWeight: 800, fontSize: 30, lineHeight: 1 }}>{site.shopName}</Typography>
            {site.tagline && <Typography sx={{ fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: accent, mt: 0.5 }}>{site.tagline}</Typography>}
            {site.about && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mt: 2, color: '#B9B9B9', maxWidth: 480 }}>{site.about}</Typography>}
          </Box>
          <Box>
            <Typography sx={{ fontFamily: HEADING_FONT, fontWeight: 800, fontSize: 20, color: accent, mb: 1 }}>Quick links</Typography>
            {LINKS.filter((l) => !l.plain).map((l) => (
              <Typography key={l.to} variant="body2" sx={{ mb: 0.6 }}>
                <Box component={RouterLink} to={l.to} sx={{ color: '#D5D5D5', textDecoration: 'none', '&:hover': { color: accent } }}>{l.label}</Box>
              </Typography>
            ))}
          </Box>
          <Box>
            <Typography sx={{ fontFamily: HEADING_FONT, fontWeight: 800, fontSize: 20, color: accent, mb: 1 }}>Contact</Typography>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: '#D5D5D5' }}>
              {site.address}{site.pincode ? ` - ${site.pincode}` : ''}
            </Typography>
            {site.phone && <Typography variant="body2" sx={{ mt: 0.8, color: '#D5D5D5' }}>Phone: <a href={tel ?? '#'} style={{ color: 'inherit' }}>{site.phone}</a></Typography>}
            {site.email && <Typography variant="body2" sx={{ color: '#D5D5D5' }}>Email: <a href={`mailto:${site.email}`} style={{ color: 'inherit' }}>{site.email}</a></Typography>}
            {site.hours && <Typography variant="body2" sx={{ color: '#D5D5D5' }}>Hours: {site.hours}</Typography>}
            <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
              {tel && <Button size="small" variant="outlined" startIcon={<PhoneIcon />} href={tel} sx={{ color: '#fff', borderColor: '#555' }}>Call</Button>}
              {map && <Button size="small" variant="outlined" href={map} target="_blank" rel="noopener" sx={{ color: '#fff', borderColor: '#555' }}>Get directions</Button>}
            </Box>
          </Box>
        </Container>
        <Box sx={{ borderTop: '1px solid #222', py: 2 }}>
          <Container maxWidth="lg">
            {site.notice && <Typography variant="caption" sx={{ display: 'block', color: '#8E8E8E', mb: 0.5 }}>{site.notice}</Typography>}
            <Typography variant="caption" sx={{ color: '#8E8E8E' }}>© {new Date().getFullYear()} {site.shopName}. All rights reserved.</Typography>
          </Container>
        </Box>
      </Box>

      {wa && (
        <Fab aria-label="Chat on WhatsApp" href={wa} target="_blank" rel="noopener"
          sx={{ position: 'fixed', right: 20, bottom: 20, bgcolor: '#25D366', color: '#fff', '&:hover': { bgcolor: '#1EBE5A' }, zIndex: 1200 }}>
          <WhatsAppIcon sx={{ fontSize: 32 }} />
        </Fab>
      )}
    </Box>
  )
}
