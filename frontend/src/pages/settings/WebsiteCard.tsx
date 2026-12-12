import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Box, CircularProgress, Typography } from '@mui/material'
import { api, errorMessage } from '../../api/client'
import type { WebsiteSettings } from '../../api/types'
import WebsiteForm from './WebsiteForm'
import BulkPhotos from './BulkPhotos'
import SiteLogoCard from './SiteLogoCard'
import HeroPhotoCard from './HeroPhotoCard'
import WebsiteDocuments from './WebsiteDocuments'

export default function WebsiteCard() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['website-settings'],
    queryFn: async () => (await api.get<WebsiteSettings>('/website-settings')).data })
  return (
    <Box sx={{ gridColumn: '1 / -1' }}>
      <Typography variant="h6" sx={{ mb: 1 }}>Customer website</Typography>
      {q.isLoading && <CircularProgress size={22} />}
      {q.error && <Alert severity="error">{errorMessage(q.error)}</Alert>}
      {q.data && (
        <WebsiteForm key={JSON.stringify(q.data)} initial={q.data}
          onSave={async (b) => (await api.put<WebsiteSettings>('/website-settings', b)).data}
          onSaved={(s) => qc.setQueryData(['website-settings'], s)} />
      )}
      <SiteLogoCard />
      <HeroPhotoCard />
      <BulkPhotos />
      <WebsiteDocuments />
    </Box>
  )
}
