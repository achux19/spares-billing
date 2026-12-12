import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useOutletContext } from 'react-router-dom'
import { Box, Button, Card, CardActionArea, Typography } from '@mui/material'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import CategoryIcon from '@mui/icons-material/Category'
import InventoryIcon from '@mui/icons-material/Inventory2'
import ImageSearchIcon from '@mui/icons-material/ImageSearch'
import RequestQuoteIcon from '@mui/icons-material/RequestQuote'
import { photoUrl, publicApi } from './publicApi'
import { waLink } from './contact'
import { IconBadge, SectionTitle } from './ui'
import { txt } from './content'
import type { PublicCategory, Site } from './siteTypes'


export default function WhatWeDoPage() {
  const { site } = useOutletContext<{ site: Site }>()
  const cats = useQuery({ queryKey: ['site-cats'], queryFn: async () => (await publicApi.get<PublicCategory[]>('/categories')).data })
  const t = (k: string) => txt(site, k)
  const STEPS = [1, 2, 3].map((i) => [t(`what.h${i}t`), t(`what.h${i}d`)])
  const wa = waLink(site, `Hello ${site.shopName}, I need help finding a spare part.`)

  return (
    <Box sx={{ display: 'grid', gap: { xs: 6, md: 8 } }}>
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
        {[
          ['supply', InventoryIcon, t('what.s1t'), t('what.s1d'), '/products', 'Browse products'],
          ['identify', ImageSearchIcon, t('what.s2t'), t('what.s2d'), '/contact#enquiry', 'Ask for help'],
          ['quote', RequestQuoteIcon, t('what.s3t'), t('what.s3d'), '/contact#enquiry', 'Get a quote'],
        ].map(([id, Icon, title, text, to, cta]) => {
          const I = Icon as typeof InventoryIcon
          return (
            <Box key={id as string} id={id as string} sx={{ scrollMarginTop: 120, p: 3, bgcolor: 'background.paper', border: 1, borderColor: 'divider',
              borderRadius: 2, borderTop: 4, borderTopColor: 'secondary.main', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <IconBadge><I /></IconBadge>
              <Typography variant="h5">{title as string}</Typography>
              <Typography color="text.secondary" sx={{ flexGrow: 1, whiteSpace: 'pre-wrap' }}>{text as string}</Typography>
              <Box><Button variant="outlined" color="inherit" component={RouterLink} to={to as string}>{cta as string}</Button></Box>
            </Box>
          )
        })}
      </Box>

      {(cats.data?.length ?? 0) > 0 && (
        <Box>
          <SectionTitle>{t('what.supply.title')}</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(5, 1fr)' } }}>
            {cats.data!.map((c) => (
              <Card key={c.id} variant="outlined" sx={{ borderRadius: 2, bgcolor: 'background.paper', '&:hover': { borderColor: 'secondary.main' } }}>
                <CardActionArea component={RouterLink} to={`/products?category=${c.id}`}>
                  <Box sx={{ aspectRatio: '4 / 3', bgcolor: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                    {c.imageId
                      ? <Box component="img" src={photoUrl(c.imageId, 'thumb')} alt={c.name} loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      : <CategoryIcon sx={{ fontSize: 44, color: '#B8B8B0' }} />}
                  </Box>
                  <Typography sx={{ p: 1.5, fontWeight: 700, textAlign: 'center' }}>{c.name}</Typography>
                </CardActionArea>
              </Card>
            ))}
          </Box>
        </Box>
      )}

      <Box>
        <SectionTitle>{t('what.how.title')}</SectionTitle>
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
          {STEPS.map(([t, d], i) => (
            <Box key={t} sx={{ p: 3, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 2, position: 'relative' }}>
              <Typography sx={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 56, lineHeight: 1, color: 'secondary.main' }}>
                {String(i + 1).padStart(2, '0')}
              </Typography>
              <Typography variant="h6" sx={{ mt: 0.5 }}>{t}</Typography>
              <Typography variant="body2" color="text.secondary">{d}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      <Box sx={{ bgcolor: 'secondary.main', color: '#111', borderRadius: 3, p: { xs: 3, md: 5 }, display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', gap: 3, flexWrap: 'wrap' }}>
        <Box>
          <Typography component="h2" sx={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: { xs: 30, md: 40 }, lineHeight: 1.05 }}>
            {t('home.cta.title')}
          </Typography>
          <Typography sx={{ mt: 0.5, fontSize: 17 }}>{t('home.cta.text')}</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          {wa && <Button size="large" variant="contained" startIcon={<WhatsAppIcon />} href={wa} target="_blank" rel="noopener"
            sx={{ bgcolor: '#111', color: '#fff', '&:hover': { bgcolor: '#000' } }}>WhatsApp</Button>}
          <Button size="large" variant="outlined" component={RouterLink} to="/contact#enquiry"
            sx={{ color: '#111', borderColor: '#111', borderWidth: 2, '&:hover': { borderWidth: 2, borderColor: '#111', bgcolor: '#0001' } }}>
            Send an enquiry
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
