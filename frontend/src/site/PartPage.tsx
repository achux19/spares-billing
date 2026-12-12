import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useOutletContext, useParams } from 'react-router-dom'
import { Alert, Box, Button, Chip, CircularProgress, Paper, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import BuildIcon from '@mui/icons-material/Build'
import { photoUrl, publicApi } from './publicApi'
import { seoForPart } from './seo'
import { EnquireButtons, PriceLine } from './PartCard'
import type { PublicPart, Site } from './siteTypes'

export default function PartPage() {
  const { site } = useOutletContext<{ site: Site }>()
  const { id } = useParams()
  const part = useQuery({
    queryKey: ['site-part', id],
    queryFn: async () => (await publicApi.get<PublicPart>(`/products/${id}`)).data,
  })
  const p = part.data
  const [pick, setPick] = useState(0)

  useEffect(() => { if (p) seoForPart(site, p) }, [p, site])

  return (
    <>
      <Button component={RouterLink} to="/products" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>All parts</Button>
      {part.isLoading && <CircularProgress />}
      {part.error && <Alert severity="info">This part is not available. Please look at the other parts, or contact us.</Alert>}
      {p && (
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1.2fr' } }}>
          <Box>
            <Box sx={{ aspectRatio: '4 / 3', bgcolor: '#fff', borderRadius: 2, overflow: 'hidden', display: 'grid', placeItems: 'center', color: 'text.disabled' }}>
              {p.imageIds.length > 0
                ? <Box component="img" alt={p.name} src={photoUrl(p.imageIds[Math.min(pick, p.imageIds.length - 1)], 'full')}
                    sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                : <BuildIcon sx={{ fontSize: 96 }} />}
            </Box>
            {p.imageIds.length > 1 && (
              <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                {p.imageIds.map((id, i) => (
                  <Box key={id} component="img" alt="" src={photoUrl(id, 'thumb')} onClick={() => setPick(i)}
                    sx={{ width: 64, height: 48, objectFit: 'contain', bgcolor: '#fff', borderRadius: 1, cursor: 'pointer',
                      border: 2, borderColor: i === pick ? 'primary.main' : 'transparent' }} />
                ))}
              </Box>
            )}
          </Box>
          <Box sx={{ display: 'grid', gap: 1.5, alignContent: 'start' }}>
            <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 700 }}>{p.partNumber}</Typography>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>{p.name}</Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {p.brand && <Chip label={p.brand} />}
              {p.category && <Chip label={p.category} variant="outlined" />}
              <Chip label={p.inStock ? 'In stock' : 'Ask availability'} color={p.inStock ? 'success' : 'default'} variant="outlined" />
            </Box>
            <PriceLine part={p} site={site} />
            {p.vehicleCompatibility && (
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Fits</Typography>
                <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>{p.vehicleCompatibility}</Typography>
              </Box>
            )}
            <EnquireButtons part={p} site={site} size="medium" />
          </Box>
        </Paper>
      )}
    </>
  )
}
