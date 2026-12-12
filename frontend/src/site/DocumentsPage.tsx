import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useOutletContext } from 'react-router-dom'
import { Box, Button, CircularProgress, Typography } from '@mui/material'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'
import { devShop } from './publicMode'
import { publicApi } from './publicApi'
import { txt } from './content'
import { IconBadge } from './ui'
import type { PublicDoc, Site } from './siteTypes'

export default function DocumentsPage() {
  const { site } = useOutletContext<{ site: Site }>()
  const docs = useQuery({ queryKey: ['site-docs'], queryFn: async () => (await publicApi.get<PublicDoc[]>('/documents')).data })
  const shop = devShop()
  const href = (id: number) => `/api/public/documents/${id}` + (shop ? `?shop=${encodeURIComponent(shop)}` : '')
  return (
    <Box>
      {docs.isLoading && <CircularProgress />}
      {docs.data && docs.data.length === 0 && (
        <Box sx={{ p: { xs: 3, md: 5 }, textAlign: 'center', border: 1, borderColor: 'divider', borderRadius: 3, bgcolor: 'background.paper' }}>
          <Typography variant="h5">No public documents right now</Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 2 }}>{txt(site, 'docs.empty')}</Typography>
          <Button variant="contained" color="secondary" component={RouterLink} to="/contact#enquiry" sx={{ color: '#111' }}>Contact us</Button>
        </Box>
      )}
      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
        {(docs.data ?? []).map((d) => (
          <Box key={d.id} sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2, bgcolor: 'background.paper', border: 1, borderColor: 'divider',
            borderRadius: 2, borderLeft: 5, borderLeftColor: 'secondary.main' }}>
            <IconBadge><PictureAsPdfIcon /></IconBadge>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, fontSize: 18 }} noWrap>{d.title}</Typography>
              <Typography variant="caption" color="text.secondary">PDF · {d.sizeKb} KB</Typography>
            </Box>
            <Button variant="contained" color="secondary" href={href(d.id)} target="_blank" rel="noopener" sx={{ color: '#111' }}>Open</Button>
          </Box>
        ))}
      </Box>
    </Box>
  )
}
