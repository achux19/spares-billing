import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, Navigate, useOutletContext } from 'react-router-dom'
import { Box, Button, Dialog, Typography } from '@mui/material'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import BuildCircleIcon from '@mui/icons-material/BuildCircle'
import { galleryUrl, publicApi } from './publicApi'
import { waLink } from './contact'
import { hoseEnabled, lines, txt } from './content'
import { setSeo } from './seo'
import { SectionTitle } from './ui'
import type { GalleryItem, Site } from './siteTypes'

/** Hydraulic hose crimping. Everything on this page is the shop's own wording (Settings, Website content). */
export default function HoseCrimpingPage() {
  const { site } = useOutletContext<{ site: Site }>()
  const gallery = useQuery({ queryKey: ['site-gallery', 'hose'], queryFn: async () => (await publicApi.get<GalleryItem[]>('/gallery', { params: { group: 'hose' } })).data })
  const [open, setOpen] = useState<GalleryItem | null>(null)
  const t = (k: string) => txt(site, k)
  const specs = lines(site, 'hose.specs').map((l) => {
    const i = l.indexOf(':')
    return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : [l, '']
  })
  const types = lines(site, 'hose.types')
  const fittings = lines(site, 'hose.fittings')
  const industries = lines(site, 'hose.industries')
  const why = lines(site, 'hose.why')
  const steps = lines(site, 'hose.steps')
  const wa = waLink(site, `Hello ${site.shopName}, I need hose crimping. I am sending a photo of the hose and fittings.`)
  const town = (site.address ?? '').split(/[\n,]/).map((x) => x.trim()).filter(Boolean).slice(-2)[0] ?? ''

  useEffect(() => {
    const title = `${t('hose.banner')}${town ? ` in ${town}` : ''} | ${site.shopName}`
    setSeo({
      title,
      description: `${t('hose.sub')} ${[site.address, site.pincode].filter(Boolean).join(', ')}`.trim(),
      data: {
        '@context': 'https://schema.org', '@type': 'Service', name: t('hose.banner'),
        provider: { '@type': 'AutoPartsStore', name: site.shopName, telephone: site.phone ?? undefined, url: window.location.origin },
        areaServed: town || undefined,
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site, town])

  const list = (items: string[]) => (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
      {items.map((x) => (
        <Box component="li" key={x} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <CheckCircleIcon sx={{ color: 'secondary.main', fontSize: 22, mt: '2px' }} /><Typography>{x}</Typography>
        </Box>
      ))}
    </Box>
  )
  const card = (title: string, body: React.ReactNode) => (
    <Box sx={{ p: 3, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 2, borderTop: 4, borderTopColor: 'secondary.main' }}>
      <Typography variant="h5" sx={{ mb: 1.5 }}>{title}</Typography>{body}
    </Box>
  )

  if (!hoseEnabled(site)) return <Navigate to="/" replace />

  return (
    <Box sx={{ display: 'grid', gap: { xs: 5, md: 7 } }}>
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
        <Button size="large" variant="contained" color="secondary" component={RouterLink} to="/contact#enquiry" endIcon={<ArrowForwardIcon />}
          sx={{ color: '#111', fontWeight: 800 }}>{t('hose.cta1')}</Button>
        {wa && <Button size="large" variant="outlined" color="inherit" startIcon={<WhatsAppIcon />} href={wa} target="_blank" rel="noopener">{t('hose.cta2')}</Button>}
      </Box>

      {t('hose.intro') && <Typography sx={{ fontSize: 18, lineHeight: 1.7, maxWidth: 860, whiteSpace: 'pre-wrap' }}>{t('hose.intro')}</Typography>}

      {specs.length > 0 && (
        <Box>
          <SectionTitle>{t('hose.specs.title')}</SectionTitle>
          <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 2, overflow: 'hidden', bgcolor: 'background.paper' }}>
            {specs.map(([k, v], i) => (
              <Box key={k + i} sx={{ display: 'grid', gridTemplateColumns: v ? { xs: '1fr', sm: '1fr 2fr' } : '1fr', gap: { xs: 0.3, sm: 2 }, px: 2.5, py: 1.6,
                borderTop: i ? 1 : 0, borderColor: 'divider', bgcolor: i % 2 ? 'transparent' : 'action.hover' }}>
                <Typography sx={{ fontWeight: 700 }}>{k}</Typography>
                {v && <Typography color="text.secondary">{v}</Typography>}
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {(types.length > 0 || fittings.length > 0) && (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: types.length && fittings.length ? '1fr 1fr' : '1fr' } }}>
          {types.length > 0 && card(t('hose.types.title'), list(types))}
          {fittings.length > 0 && card(t('hose.fittings.title'), list(fittings))}
        </Box>
      )}

      {industries.length > 0 && (
        <Box>
          <SectionTitle>{t('hose.industries.title')}</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' } }}>
            {industries.map((x) => (
              <Box key={x} sx={{ p: 2, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <BuildCircleIcon sx={{ color: 'secondary.main', fontSize: 30 }} /><Typography sx={{ fontWeight: 700 }}>{x}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {why.length > 0 && (
        <Box sx={{ bgcolor: '#0A0A0A', color: '#fff', borderRadius: 3, p: { xs: 3, md: 4 } }}>
          <Typography variant="h4" sx={{ mb: 2, color: 'secondary.main' }}>{t('hose.why.title')}</Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
            {why.map((x) => (
              <Box component="li" key={x} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                <CheckCircleIcon sx={{ color: 'secondary.main', fontSize: 22, mt: '2px' }} /><Typography sx={{ color: '#E8E8E8' }}>{x}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {steps.length > 0 && (
        <Box>
          <SectionTitle>{t('hose.steps.title')}</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: `repeat(${Math.min(steps.length, 4)}, 1fr)` } }}>
            {steps.map((x, i) => (
              <Box key={x} sx={{ p: 3, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 2 }}>
                <Typography sx={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 52, lineHeight: 1, color: 'secondary.main' }}>
                  {String(i + 1).padStart(2, '0')}
                </Typography>
                <Typography sx={{ mt: 0.5 }}>{x}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {(gallery.data?.length ?? 0) > 0 && (
        <Box>
          <SectionTitle>{t('hose.gallery.title')}</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' } }}>
            {gallery.data!.map((g) => (
              <Box key={g.id} component="button" type="button" onClick={() => setOpen(g)} aria-label={g.caption ?? 'Open photo'}
                sx={{ p: 0, border: 0, cursor: 'zoom-in', borderRadius: 2, overflow: 'hidden', bgcolor: 'background.paper', textAlign: 'left', display: 'block' }}>
                <Box component="img" src={galleryUrl(g.id, 'thumb')} alt={g.caption ?? ''} loading="lazy" sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'contain', bgcolor: '#EDEDE9', display: 'block' }} />
                {g.caption && <Typography variant="body2" sx={{ p: 1.2, color: 'text.primary' }}>{g.caption}</Typography>}
              </Box>
            ))}
          </Box>
          <Dialog open={!!open} onClose={() => setOpen(null)} maxWidth="lg">
            {open && <Box component="img" src={galleryUrl(open.id)} alt={open.caption ?? ''} sx={{ maxWidth: '100%', maxHeight: '88vh', display: 'block' }} />}
          </Dialog>
        </Box>
      )}

      <Box sx={{ bgcolor: 'secondary.main', color: '#111', borderRadius: 3, p: { xs: 3, md: 5 }, display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', gap: 3, flexWrap: 'wrap' }}>
        <Box>
          <Typography component="h2" sx={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: { xs: 30, md: 40 }, lineHeight: 1.05 }}>{t('hose.cta.title')}</Typography>
          <Typography sx={{ mt: 0.5, fontSize: 17 }}>{t('hose.cta.text')}</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          {wa && <Button size="large" variant="contained" startIcon={<WhatsAppIcon />} href={wa} target="_blank" rel="noopener"
            sx={{ bgcolor: '#111', color: '#fff', '&:hover': { bgcolor: '#000' } }}>{t('hose.cta2')}</Button>}
          <Button size="large" variant="outlined" component={RouterLink} to="/contact#enquiry"
            sx={{ color: '#111', borderColor: '#111', borderWidth: 2, '&:hover': { borderWidth: 2, borderColor: '#111', bgcolor: '#0001' } }}>{t('hose.cta1')}</Button>
        </Box>
      </Box>
    </Box>
  )
}
