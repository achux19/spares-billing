import { useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Box, CircularProgress, CssBaseline, ThemeProvider, Typography } from '@mui/material'
import AboutPage from './AboutPage'
import CataloguePage from './CataloguePage'
import ContactPage from './ContactPage'
import DocumentsPage from './DocumentsPage'
import HomePage from './HomePage'
import HoseCrimpingPage from './HoseCrimpingPage'
import WhatWeDoPage from './WhatWeDoPage'
import PartPage from './PartPage'
import PublicLayout from './PublicLayout'
import { faviconUrl, publicApi } from './publicApi'
import { siteTheme } from './theme'
import type { Site } from './siteTypes'

export default function PublicApp() {
  const site = useQuery({ queryKey: ['site'], retry: false, staleTime: 5 * 60 * 1000,
    queryFn: async () => (await publicApi.get<Site>('/site')).data })
  const look = useMemo(() => siteTheme(site.data?.theme ?? 'BLACK_YELLOW', site.data?.accentColor), [site.data])

  useEffect(() => {
    if (document.getElementById('site-fonts')) return
    const l = document.createElement('link')
    l.id = 'site-fonts'
    l.rel = 'stylesheet'
    l.href = 'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700;800&display=swap'
    document.head.appendChild(l)
  }, [])

  // the browser-tab icon is the one set in the shop's own settings
  useEffect(() => {
    if (!site.data?.hasFavicon) return
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link) }
    link.removeAttribute('type')
    link.href = faviconUrl()
  }, [site.data?.hasFavicon])

  if (site.isLoading) {
    return <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>
  }
  if (site.error || !site.data) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', textAlign: 'center', p: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>This website is not available</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>Please check the address, or contact the shop directly.</Typography>
        </Box>
      </Box>
    )
  }
  return (
    <ThemeProvider theme={look.theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout site={site.data} look={look} />}>
            <Route index element={<HomePage />} />
            <Route path="products" element={<CataloguePage />} />
            <Route path="part/:id" element={<PartPage />} />
            <Route path="hose-crimping" element={<HoseCrimpingPage />} />
            <Route path="what-we-do" element={<WhatWeDoPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="*" element={<HomePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
