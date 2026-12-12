import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useOutletContext } from 'react-router-dom'
import { Box, Button, Card, CardActionArea, Typography } from '@mui/material'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import SettingsSuggestIcon from '@mui/icons-material/SettingsSuggest'
import CategoryIcon from '@mui/icons-material/Category'
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium'
import Inventory2Icon from '@mui/icons-material/Inventory2'
import SupportAgentIcon from '@mui/icons-material/SupportAgent'
import PlaceIcon from '@mui/icons-material/Place'
import SearchIcon from '@mui/icons-material/Search'
import PhoneIcon from '@mui/icons-material/Phone'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import ImageSearchIcon from '@mui/icons-material/ImageSearch'
import { heroUrl, photoUrl, publicApi } from './publicApi'
import { waLink } from './contact'
import PartCard from './PartCard'
import { txt } from './content'
import { PAGE_PX, MachineArt, SectionTitle } from './ui'
import type { PublicCategory, PublicPage, Site } from './siteTypes'

const TRUST_ICONS = [WorkspacePremiumIcon, Inventory2Icon, SupportAgentIcon, PlaceIcon]

export default function HomePage() {
  const { site } = useOutletContext<{ site: Site }>()
  const cats = useQuery({ queryKey: ['site-cats'], queryFn: async () => (await publicApi.get<PublicCategory[]>('/categories')).data })
  const latest = useQuery({
    queryKey: ['site-latest'],
    queryFn: async () => (await publicApi.get<PublicPage>('/products', { params: { sort: 'new', size: 8 } })).data,
  })
  const wa = waLink(site, `Hello ${site.shopName}, I want to enquire about a spare part.`)
  const t = (k: string) => txt(site, k)
  const TRUST = TRUST_ICONS.map((icon, i) => ({ icon, title: t(`home.t${i + 1}`), text: t(`home.d${i + 1}`) }))
  const WHY = [1, 2, 3, 4, 5, 6].map((i) => [t(`home.why${i}t`), t(`home.why${i}d`)])
  const services = (cats.data ?? []).slice(0, 5)

  return (
    <Box>
      {/* ---------- hero ---------- */}
      <Box sx={{
        position: 'relative', overflow: 'hidden', color: '#fff',
        background: site.hasHero
          ? `linear-gradient(90deg, rgba(8,8,8,.92) 0%, rgba(8,8,8,.78) 42%, rgba(8,8,8,.15) 100%), url(${heroUrl()}) center / cover no-repeat`
          : (t) => `radial-gradient(900px 500px at 78% 45%, ${t.palette.secondary.main}22, transparent 60%), #0A0A0A`,
      }}>
        <Box sx={{ width: '100%', px: PAGE_PX, pt: { xs: 5, md: 8 }, pb: { xs: 12, md: 15 },
          display: 'grid', gap: 4, alignItems: 'center', gridTemplateColumns: { xs: '1fr', md: site.hasHero ? '1fr' : '1.15fr 0.85fr' } }}>
          <Box sx={{ maxWidth: 700 }}>
            <Typography sx={{ fontSize: 14, letterSpacing: 2.5, textTransform: 'uppercase', fontWeight: 600, color: '#E8E8E8' }}>
              {t('home.eyebrow')}
            </Typography>
            <Box sx={{ width: 90, height: 4, bgcolor: 'secondary.main', mt: 1, mb: 3 }} />
            <Typography component="h1" sx={{ fontSize: { xs: 38, sm: 50, md: 62 }, fontWeight: 800, lineHeight: 1.05 }}>
              {t('home.title')}{' '}
              <Box component="span" sx={{ color: 'secondary.main' }}>{t('home.accent')}</Box>
            </Typography>
            <Typography sx={{ mt: 2.5, fontSize: { xs: 16, md: 19 }, maxWidth: 560, lineHeight: 1.55, color: '#E3E3E3' }}>
              {t('home.subtitle')}
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, mt: 4, flexWrap: 'wrap' }}>
              <Button size="large" variant="contained" color="secondary" component={RouterLink} to="/products"
                startIcon={<SearchIcon />} endIcon={<ArrowForwardIcon />}
                sx={{ color: '#111', fontWeight: 800, px: 3.5 }}>{t('home.btn1')}</Button>
              <Button size="large" variant="outlined" component={RouterLink} to="/contact#enquiry"
                sx={{ color: '#fff', borderColor: '#fff', borderWidth: 2, '&:hover': { borderWidth: 2, borderColor: '#fff', bgcolor: '#ffffff1a' } }}>
                <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}><PhoneIcon fontSize="small" />{t('home.btn2')}</Box>
              </Button>
            </Box>
          </Box>
          {!site.hasHero && <Box sx={{ color: 'secondary.main', display: { xs: 'none', md: 'block' } }}><MachineArt /></Box>}
        </Box>
      </Box>

      {/* trust strip: sits half over the bottom of the hero */}
      <Box sx={{ width: '100%', px: PAGE_PX, mt: { xs: -8, md: -9 }, position: 'relative', zIndex: 2 }}>
        <Box sx={{ bgcolor: '#fff', color: '#111', borderRadius: 2, boxShadow: '0 14px 40px rgba(0,0,0,.28)', p: { xs: 2, md: 2.5 },
          display: 'grid', gap: { xs: 2, md: 0 }, gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' } }}>
          {TRUST.map(({ icon: Icon, title, text }, i) => (
            <Box key={title} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: { md: 2.5 }, borderLeft: { md: i ? '1px solid #E3E3DE' : 'none' } }}>
              <Icon sx={{ fontSize: 34, color: '#111', flexShrink: 0 }} />
              <Box>
                <Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>{title}</Typography>
                <Typography variant="body2" sx={{ color: '#555', lineHeight: 1.25 }}>{text}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      <Box sx={{ width: '100%', px: PAGE_PX, display: 'grid', gap: { xs: 7, md: 10 }, py: { xs: 6, md: 9 } }}>
        {/* ---------- what we do ---------- */}
        <Box id="what-we-do" sx={{ scrollMarginTop: 90 }}>
          <SectionTitle>{t('home.what.title')}</SectionTitle>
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
            <SectionTitle action={<Button component={RouterLink} to="/products" color="secondary" sx={{ fontWeight: 800 }}>View all products →</Button>}>
              {t('home.products.title')}
            </SectionTitle>
            <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(5, 1fr)' } }}>
              {cats.data!.map((c) => (
                <Card key={c.id} variant="outlined" sx={cardSx}>
                  <CardActionArea component={RouterLink} to={`/products?category=${c.id}`} sx={{ height: '100%' }}>
                    <Box sx={{ aspectRatio: '4 / 3', bgcolor: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                      {c.imageId
                        ? <Box component="img" src={photoUrl(c.imageId, 'thumb')} alt={c.name} loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        : <CategoryIcon sx={{ fontSize: 46, color: '#B8B8B0' }} />}
                    </Box>
                    <Typography sx={{ p: 1.6, fontWeight: 700, fontSize: 17, textAlign: 'center' }}>{c.name}</Typography>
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
              {t('home.latest.title')}
            </SectionTitle>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 2.5 }}>
              {latest.data!.content.map((p) => <PartCard key={p.id} part={p} site={site} />)}
            </Box>
          </Box>
        )}

        {/* ---------- why us ---------- */}
        <Box>
          <SectionTitle>{t('home.why.title')}</SectionTitle>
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
        <Box sx={{ width: '100%', px: PAGE_PX, py: { xs: 5, md: 7 }, display: 'flex',
          alignItems: 'center', justifyContent: 'space-between', gap: 3, flexWrap: 'wrap' }}>
          <Box>
            <Typography component="h2" sx={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: { xs: 34, md: 46 }, lineHeight: 1.05 }}>
              {t('home.cta.title')}
            </Typography>
            <Typography sx={{ mt: 1, fontSize: 18 }}>{t('home.cta.text')}</Typography>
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
