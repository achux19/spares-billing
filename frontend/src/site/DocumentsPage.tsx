import { useQuery } from '@tanstack/react-query'
import { useOutletContext } from 'react-router-dom'
import { Box, Button, CircularProgress, Paper, Typography } from '@mui/material'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'
import { devShop } from './publicMode'
import { publicApi } from './publicApi'
import type { PublicDoc, Site } from './siteTypes'

export default function DocumentsPage() {
  const { site } = useOutletContext<{ site: Site }>()
  const docs = useQuery({ queryKey: ['site-docs'], queryFn: async () => (await publicApi.get<PublicDoc[]>('/documents')).data })
  const shop = devShop()
  const href = (id: number) => `/api/public/documents/${id}` + (shop ? `?shop=${encodeURIComponent(shop)}` : '')
  return (
    <Box sx={{ maxWidth: 760 }}>
      <Box sx={{ width: 48, height: 4, bgcolor: 'secondary.main', mb: 1.5 }} />
      <Typography component="h1" variant="h3" sx={{ fontSize: { xs: 36, md: 48 }, mb: 1 }}>Documents &amp; certifications</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Catalogues and documents {site.shopName} has chosen to share. Open or download them below.
      </Typography>
      {docs.isLoading && <CircularProgress />}
      {docs.data && docs.data.length === 0 && (
        <Typography color="text.secondary">No public documents are available right now. Contact us for a specific document.</Typography>
      )}
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {(docs.data ?? []).map((d) => (
          <Paper key={d.id} variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
            <PictureAsPdfIcon color="primary" />
            <Box sx={{ flexGrow: 1 }}>
              <Typography sx={{ fontWeight: 700 }}>{d.title}</Typography>
              <Typography variant="caption" color="text.secondary">PDF · {d.sizeKb} KB</Typography>
            </Box>
            <Button variant="outlined" href={href(d.id)} target="_blank" rel="noopener">Open</Button>
          </Paper>
        ))}
      </Box>
    </Box>
  )
}
