import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  AppBar, Box, Button, Container, Drawer, Fab, IconButton, List, ListItemButton, ListItemText, Typography,
  useMediaQuery, useTheme,
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import PhoneIcon from '@mui/icons-material/Phone'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import PlaceIcon from '@mui/icons-material/Place'
import { heroUrl, logoUrl, publicApi } from './publicApi'
import { mapLink, telLink, waLink } from './contact'
import { seoForPage } from './seo'
import { hoseEnabled, txt } from './content'
import { PAGE_PX, HazardStripe, PageBanner } from './ui'
import { HEADING_FONT, type SiteLook } from './theme'
import type { PublicCategory, Site } from './siteTypes'

const linksFor = (site: Site) => [
  { label: txt(site, 'nav.home'), to: '/', end: true },
  { label: txt(site, 'nav.products'), to: '/products', end: false },
  ...(hoseEnabled(site) ? [{ label: txt(site, 'nav.hose'), to: '/hose-crimping', end: false }] : []),
  { label: txt(site, 'nav.what'), to: '/what-we-do', end: false },
  { label: txt(site, 'nav.about'), to: '/about', end: false },
  { label: txt(site, 'nav.docs'), to: '/documents', end: false },
  { label: txt(site, 'nav.contact'), to: '/contact', end: true },
]

const BANNERS: Record<string, (s: Site) => { title: string; subtitle?: string | null }> = {
  '/products': () => ({ title: 'Spare parts catalogue', subtitle: 'Search by part number, name, vehicle or brand.' }),
  '/hose-crimping': (s) => ({ title: txt(s, 'hose.banner'), subtitle: txt(s, 'hose.sub') }),
  '/what-we-do': (s) => ({ title: txt(s, 'what.banner'), subtitle: txt(s, 'what.sub') }),
  '/about': (s) => ({ title: txt(s, 'about.banner') || `About ${s.shopName}`, subtitle: s.tagline }),
  '/documents': (s) => ({ title: txt(s, 'docs.banner'), subtitle: txt(s, 'docs.sub') }),
  '/contact': (s) => ({ title: txt(s, 'contact.banner'), subtitle: txt(s, 'contact.sub') }),
}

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

export default function PublicLayout({ site }: { site: Site; look: SiteLook }) {
  const wa = waLink(site, `Hello ${site.shopName}, I have an enquiry.`)
  const tel = telLink(site)
  const map = mapLink(site)
  const theme = useTheme()
  const mobile = useMediaQuery(theme.breakpoints.down('md'))
  const [open, setOpen] = useState(false)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const cats = useQuery({ queryKey: ['site-cats'], staleTime: 5 * 60 * 1000,
    queryFn: async () => (await publicApi.get<PublicCategory[]>('/categories')).data })
  const productMenu = [{ label: 'All products', to: '/products' },
    ...(cats.data ?? []).slice(0, 10).map((c) => ({ label: c.name, to: `/products?category=${c.id}` }))]
  const doMenu = [
    { label: txt(site, 'what.s1t'), to: '/what-we-do#supply' },
    { label: txt(site, 'what.s2t'), to: '/what-we-do#identify' },
    { label: txt(site, 'what.s3t'), to: '/what-we-do#quote' },
  ]
  const { pathname } = useLocation()
  useEffect(() => { if (!pathname.startsWith('/part/') && pathname !== '/hose-crimping') seoForPage(site, pathname) }, [site, pathname])
  const isHome = pathname === '/'
  const LINKS = linksFor(site)
  const banner = BANNERS[pathname.replace(/\/$/, '')]?.(site)
  const accent = theme.palette.secondary.main
  const place = (site.address ?? '').split(/[\n,]/).map((x) => x.trim()).filter(Boolean).slice(-2).join(', ')

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default', color: 'text.primary' }}>
      <ScrollToTop />
      <Box component="a" href="#main" sx={{ position: 'absolute', left: -999, '&:focus': { left: 8, top: 8, zIndex: 9999, bgcolor: '#fff', color: '#000', p: 1 } }}>
        Skip to content
      </Box>

      {/* ---------- top bar: phone and location ---------- */}
      {(site.phone || place) && (
        <Box sx={{ bgcolor: '#0A0A0A', color: '#F2F2F2', fontSize: 15, borderBottom: '1px solid #2A2A2A' }}>
          <Box sx={{ width: '100%', px: PAGE_PX, py: 0.9, display: 'flex', gap: { xs: 2, md: 4 },
            justifyContent: 'flex-end', flexWrap: 'wrap', alignItems: 'center' }}>
            {site.phone && (
              <Box component="a" href={tel ?? '#'} sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: 'inherit', textDecoration: 'none', fontWeight: 500 }}>
                <PhoneIcon sx={{ fontSize: 20, color: accent }} />{site.phone}
              </Box>
            )}
            {place && (
              <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 0.8, fontWeight: 500 }}>
                <PlaceIcon sx={{ fontSize: 21, color: accent }} />{place}
              </Box>
            )}
          </Box>
        </Box>
      )}

      {/* ---------- main bar: white logo panel with a slanted edge + black menu ---------- */}
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: '#0A0A0A', color: '#fff', backgroundImage: 'none' }}>
        <Box sx={{ display: 'flex', alignItems: 'stretch', minHeight: { xs: 66, md: 100 }, width: '100%' }}>
          <Box component={RouterLink} to="/" aria-label={site.shopName}
            sx={{ bgcolor: '#fff', color: '#111', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0,
              pl: PAGE_PX, pr: { xs: 3, md: 9 },
              clipPath: { xs: 'polygon(0 0, 100% 0, calc(100% - 22px) 100%, 0 100%)', md: 'polygon(0 0, 100% 0, calc(100% - 56px) 100%, 0 100%)' } }}>
            {site.hasLogo
              ? <Box component="img" src={logoUrl()} alt={site.shopName} sx={{ height: { xs: 46, md: 72 }, maxWidth: { xs: 190, md: 300 }, objectFit: 'contain' }} />
              : (
                <Box>
                  <Typography noWrap sx={{ fontFamily: HEADING_FONT, fontWeight: 800, fontSize: { xs: 24, md: 34 }, lineHeight: 1 }}>{site.shopName}</Typography>
                  {site.tagline && <Typography noWrap sx={{ fontSize: 12, color: '#555', mt: 0.3 }}>{site.tagline}</Typography>}
                </Box>
              )}
          </Box>

          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: { md: 0.5, lg: 1 },
            pr: PAGE_PX }}>
            {!mobile && LINKS.map((l) => {
              const menu = l.to === '/products' ? productMenu : l.to === '/what-we-do' ? doMenu : null
              const active = l.end ? pathname === l.to : pathname.startsWith(l.to)
              return (
                <Box key={l.to} onMouseEnter={() => menu && setMenuFor(l.to)} onMouseLeave={() => setMenuFor(null)}
                  sx={{ position: 'relative', alignSelf: 'stretch', display: 'flex', alignItems: 'center' }}>
                  <Button component={RouterLink} to={l.to} color="inherit"
                    endIcon={menu ? <KeyboardArrowDownIcon sx={{ ml: -0.5 }} /> : undefined}
                    sx={{ fontSize: 17, fontWeight: 600, px: 1.8, height: '100%', borderRadius: 0, color: active ? accent : '#fff',
                      boxShadow: active ? `inset 0 -4px 0 ${accent}` : 'none', '&:hover': { color: accent, bgcolor: 'transparent' } }}>
                    {l.label}
                  </Button>
                  {menu && menuFor === l.to && (
                    <Box sx={{ position: 'absolute', top: '100%', left: 0, minWidth: 240, bgcolor: '#fff', color: '#111', borderRadius: 1.5,
                      boxShadow: '0 14px 36px rgba(0,0,0,.35)', borderTop: `4px solid ${accent}`, py: 0.5, zIndex: 1400 }}>
                      {menu.map((m) => (
                        <Box key={m.to} component={RouterLink} to={m.to} onClick={() => setMenuFor(null)}
                          sx={{ display: 'block', px: 2, py: 1.1, color: '#111', textDecoration: 'none', fontWeight: 600, fontSize: 15,
                            '&:hover': { bgcolor: '#F4F4F0' } }}>
                          {m.label}
                        </Box>
                      ))}
                    </Box>
                  )}
                </Box>
              )
            })}
            {!mobile && (
              <Button variant="contained" color="secondary" component={RouterLink} to="/contact#enquiry" endIcon={<ArrowForwardIcon />}
                sx={{ ml: 2, color: '#111', fontWeight: 800, fontSize: 17, borderRadius: '12px', boxShadow: 'none', px: 3, py: 1.5, whiteSpace: 'nowrap' }}>
                {txt(site, 'nav.quote')}
              </Button>
            )}
            {mobile && <IconButton color="inherit" aria-label="Menu" onClick={() => setOpen(true)}><MenuIcon /></IconButton>}
          </Box>
        </Box>
      </AppBar>
      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <List sx={{ width: 260 }}>
          {LINKS.map((l) => (
            <ListItemButton key={l.to} component={NavLink} to={l.to} end={l.end} onClick={() => setOpen(false)}>
              <ListItemText primary={l.label} slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
            </ListItemButton>
          ))}
          <ListItemButton component={RouterLink} to="/contact#enquiry" onClick={() => setOpen(false)}>
            <ListItemText primary={txt(site, 'nav.quote')} slotProps={{ primary: { sx: { fontWeight: 800, color: 'secondary.main' } } }} />
          </ListItemButton>
        </List>
      </Drawer>

      {isHome ? (
        <Box id="main" sx={{ flexGrow: 1 }}><Outlet context={{ site }} /></Box>
      ) : (
        <Box id="main" sx={{ flexGrow: 1 }}>
          {banner && <PageBanner title={banner.title} subtitle={banner.subtitle} image={site.hasHero ? heroUrl() : null} />}
          <Container maxWidth={false} disableGutters sx={{ px: PAGE_PX, py: { xs: 3, md: 5 } }}>
            <Outlet context={{ site }} />
          </Container>
        </Box>
      )}

      {/* ---------- footer ---------- */}
      <Box component="footer" sx={{ bgcolor: '#0A0A0A', color: '#E8E8E8', mt: 6 }}>
        <HazardStripe height={10} />
        <Container maxWidth={false} disableGutters sx={{ px: PAGE_PX, py: 6, display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1.5fr' } }}>
          <Box>
            <Typography sx={{ fontFamily: HEADING_FONT, fontWeight: 800, fontSize: 30, lineHeight: 1 }}>{site.shopName}</Typography>
            {site.tagline && <Typography sx={{ fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: accent, mt: 0.5 }}>{site.tagline}</Typography>}
            {site.about && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mt: 2, color: '#B9B9B9', maxWidth: 480 }}>{site.about}</Typography>}
          </Box>
          <Box>
            <Typography sx={{ fontFamily: HEADING_FONT, fontWeight: 800, fontSize: 20, color: accent, mb: 1 }}>Quick links</Typography>
            {LINKS.map((l) => (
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
          <Container maxWidth={false} disableGutters sx={{ px: PAGE_PX }}>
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
