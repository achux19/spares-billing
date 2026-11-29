import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useOutletContext } from 'react-router-dom'
import { Box, Button, Card, CardActionArea, Typography } from '@mui/material'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import SettingsSuggestIcon from '@mui/icons-material/SettingsSuggest'
import CategoryIcon from '@mui/icons-material/Category'
import ImageSearchIcon from '@mui/icons-material/ImageSearch'
import { publicApi } from './publicApi'
import { waLink } from './contact'
import PartCard from './PartCard'
import { HazardStripe, MachineArt, SectionTitle } from './ui'
import type { PublicOption, PublicPage, Site } from './siteTypes'

const HIGHLIGHTS = ['Quality products', 'Easy enquiry', 'Customer support']
const WHY = [
  ['Quality you can rely on', 'We stock parts we are confident to stand behind.'],
  ['A wide range', 'Browse the full catalogue by category, brand or part number.'],
  ['Easy enquiry', 'Ask for price and availability in a minute, no sign-up.'],
  ['Friendly support', 'Real people answer your calls and messages.'],
  ['Help finding the right part', 'Not sure of the part number? Send the machine model or a photo.'],
  ['Talk on WhatsApp', 'Share photos and get answers on the app you already use.'],
]

export default function HomePage() {
  const { site } = useOutletContext<{ site: Site }>()
  const cats = useQuery({ queryKey: ['site-cats'], queryFn: async () => (await publicApi.get<PublicOption[]>('/categories')).data })
  const latest = useQuery({
    queryKey: ['site-latest'],
    queryFn: async () => (await publicApi.get<PublicPage>('/products', { params: { sort: 'new', size: 8 } })).data,
  })
  const wa = waLink(site, `Hello ${site.shopName}, I want to enquire about a spare part.`)
  const services = (cats.data ?? []).slice(0, 5)

  return (
    <Box>
      {/* ---------- hero ---------- */}
      <Box sx={{
        position: 'relative', overflow: 'hidden',
        background: (t) => t.palette.mode === 'dark'
          ? `radial-gradient(900px 500px at 78% 45%, ${t.palette.secondary.main}22, transparent 60%), #0A0A0A`
          : `radial-gradient(900px 500px at 78% 45%, ${t.palette.secondary.main}33, transparent 60%), ${t.palette.background.default}`,
      }}>
        <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, sm: 3 }, py: { xs: 5, md: 9 },
          display: 'grid', gap: 4, alignItems: 'center', gridTemplateColumns: { xs: '1fr', md: '1.15fr 0.85fr' } }}>
          <Box>
            <Box sx={{ width: 76, height: 5, bgcolor: 'secondary.main', mb: 3.5 }} />
            <Typography component="h1" sx={{ fontSize: { xs: 46, sm: 60, md: 78 }, fontWeight: 800 }}>
              Powering your machines with quality{' '}
              <Box component="span" sx={{ color: 'secondary.main' }}>spare parts</Box>
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 3, fontSize: { xs: 17, md: 20 }, maxWidth: 620, lineHeight: 1.6 }}>
              {site.tagline ? `${site.tagline}. ` : ''}Send us a part number, machine model or a photo of the part and we will confirm
              the price and availability.
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, mt: 4, flexWrap: 'wrap' }}>
              <Button size="large" variant="contained" color="secondary" component={RouterLink} to="/products"
                sx={{ color: '#111', fontWeight: 800 }}>Explore products</Button>
              <Button size="large" variant="outlined" color="inherit" component={RouterLink} to="/contact#enquiry"
                sx={{ borderWidth: 2, '&:hover': { borderWidth: 2 } }}>Get a quote</Button>
            </Box>
            <Box sx={{ mt: 5, pt: 3, borderTop: 1, borderColor: 'divider', display: 'flex', gap: { xs: 2, md: 4 }, flexWrap: 'wrap' }}>
              {HIGHLIGHTS.map((h) => (
                <Box key={h} sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                  <Box sx={{ width: 12, height: 12, bgcolor: 'secondary.main' }} />
                  <Typography sx={{ fontWeight: 500 }}>{h}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
          <Box sx={{ color: 'secondary.main', display: { xs: 'none', md: 'block' } }}><MachineArt /></Box>
        </Box>
        <HazardStripe />
      </Box>

      <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, sm: 3 }, display: 'grid', gap: { xs: 7, md: 10 }, py: { xs: 6, md: 9 } }}>
        {/* ---------- what we do ---------- */}
        <Box id="what-we-do" sx={{ scrollMarginTop: 90 }}>
          <SectionTitle>What we do</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' } }}>
            {services.map((c) => (
              <Card key={c.id} variant="outlined" sx={cardSx}>
                <CardActionArea component={RouterLink} to={`/products?category=${c.id}`} sx={{ p: 3, height: '100%' }}>
                  <SettingsSuggestIcon sx={{ color: 'secondary.main', fontSize: 38 }} />
                  <Typography variant="h6" sx={{ mt: 1.5 }}>{c.name}</Typography>
                  <Typography variant="body2" color="text.secondary">Quality {c.name.toLowerCase()} and components, with price and availability on request.</Typography>
                </CardActionArea>
              </Card>
            ))}
            <Card variant="outlined" sx={cardSx}>
              <CardActionArea component={RouterLink} to="/contact#enquiry" sx={{ p: 3, height: '100%' }}>
                <ImageSearchIcon sx={{ color: 'secondary.main', fontSize: 38 }} />
                <Typography variant="h6" sx={{ mt: 1.5 }}>Part identification support</Typography>
                <Typography variant="body2" color="text.secondary">Not sure which part you need? Send a photo or the machine model and we will help.</Typography>
              </CardActionArea>
            </Card>
          </Box>
        </Box>

        {/* ---------- categories ---------- */}
        {(cats.data?.length ?? 0) > 0 && (
          <Box>
            <SectionTitle>Browse by category</SectionTitle>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))' }}>
              {cats.data!.map((c) => (
                <Card key={c.id} variant="outlined" sx={{ ...cardSx, borderLeft: 5, borderLeftColor: 'secondary.main' }}>
                  <CardActionArea component={RouterLink} to={`/products?category=${c.id}`} sx={{ p: 2.2, display: 'flex', alignItems: 'center', gap: 1.5, justifyContent: 'flex-start' }}>
                    <CategoryIcon sx={{ color: 'secondary.main' }} />
                    <Typography sx={{ fontWeight: 700, fontSize: 17 }}>{c.name}</Typography>
                  </CardActionArea>
                </Card>
              ))}
            </Box>
          </Box>
        )}

        {/* ---------- latest parts ---------- */}
        {(latest.data?.content.length ?? 0) > 0 && (
          <Box>
            <SectionTitle action={<Button component={RouterLink} to="/products" color="secondary" sx={{ fontWeight: 800 }}>View all →</Button>}>
              Parts in our shop
            </SectionTitle>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 2.5 }}>
              {latest.data!.content.map((p) => <PartCard key={p.id} part={p} site={site} />)}
            </Box>
          </Box>
        )}

        {/* ---------- why us ---------- */}
        <Box>
          <SectionTitle>Why customers choose us</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' } }}>
            {WHY.map(([t, d], i) => (
              <Box key={t} sx={{ p: 3, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 1, position: 'relative' }}>
                <Typography sx={{ position: 'absolute', right: 16, top: 6, fontFamily: "'Barlow Condensed', sans-serif",
                  fontWeight: 800, fontSize: 54, color: 'secondary.main', opacity: 0.25, lineHeight: 1 }}>
                  {String(i + 1).padStart(2, '0')}
                </Typography>
                <Typography variant="h6" sx={{ mb: 0.5 }}>{t}</Typography>
                <Typography variant="body2" color="text.secondary">{d}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      {/* ---------- call to action ---------- */}
      <Box sx={{ bgcolor: 'secondary.main', color: '#111' }}>
        <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, sm: 3 }, py: { xs: 5, md: 7 }, display: 'flex',
          alignItems: 'center', justifyContent: 'space-between', gap: 3, flexWrap: 'wrap' }}>
          <Box>
            <Typography component="h2" sx={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: { xs: 34, md: 46 }, lineHeight: 1.05 }}>
              Looking for a specific part?
            </Typography>
            <Typography sx={{ mt: 1, fontSize: 18 }}>Tell us what you need and we will get back to you.</Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {wa && <Button size="large" variant="contained" startIcon={<WhatsAppIcon />} href={wa} target="_blank" rel="noopener"
              sx={{ bgcolor: '#111', color: '#fff', '&:hover': { bgcolor: '#000' } }}>WhatsApp enquiry</Button>}
            <Button size="large" variant="outlined" component={RouterLink} to="/contact#enquiry"
              sx={{ color: '#111', borderColor: '#111', borderWidth: 2, '&:hover': { borderWidth: 2, borderColor: '#111', bgcolor: '#0001' } }}>
              Send an enquiry
            </Button>
          </Box>
        </Box>
      </Box>
    </Box>
  )
}

const cardSx = {
  borderRadius: 1, bgcolor: 'background.paper', transition: 'transform .18s, border-color .18s, box-shadow .18s',
  '&:hover': { transform: 'translateY(-3px)', borderColor: 'secondary.main', boxShadow: '0 10px 28px rgba(0,0,0,.25)' },
} as const
