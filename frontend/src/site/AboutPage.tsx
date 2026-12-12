import { Link as RouterLink, useOutletContext } from 'react-router-dom'
import { Box, Button, Typography } from '@mui/material'
import PlaceIcon from '@mui/icons-material/Place'
import PhoneIcon from '@mui/icons-material/Phone'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import DirectionsIcon from '@mui/icons-material/Directions'
import { mapLink, telLink } from './contact'
import { txt } from './content'
import { IconBadge } from './ui'
import type { Site } from './siteTypes'

function Block({ title, text }: { title: string; text: string | null }) {
  if (!text) return null
  return (
    <Box sx={{ p: 3, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 2, borderLeft: 5, borderLeftColor: 'secondary.main' }}>
      <Typography variant="h5" sx={{ mb: 0.5 }}>{title}</Typography>
      <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{text}</Typography>
    </Box>
  )
}

export default function AboutPage() {
  const { site } = useOutletContext<{ site: Site }>()
  const empty = !site.about && !site.serviceText && !site.commitmentText
  const tel = telLink(site)
  const map = mapLink(site)
  return (
    <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: '1.6fr 1fr' }, alignItems: 'start' }}>
      <Box sx={{ display: 'grid', gap: 2.5 }}>
        <Block title={txt(site, 'about.who')} text={site.about} />
        <Block title={txt(site, 'about.serve')} text={site.serviceText} />
        <Block title={txt(site, 'about.commit')} text={site.commitmentText} />
        {empty && <Typography color="text.secondary">Visit us or contact us to know more about our shop.</Typography>}
        {site.notice && <Typography variant="body2" color="text.secondary">{site.notice}</Typography>}
      </Box>

      <Box sx={{ display: 'grid', gap: 2, position: { md: 'sticky' }, top: { md: 120 } }}>
        <Box sx={{ p: 3, bgcolor: '#0A0A0A', color: '#fff', borderRadius: 2, borderTop: 4, borderTopColor: 'secondary.main', display: 'grid', gap: 2 }}>
          <Typography variant="h5">{txt(site, 'about.visit')}</Typography>
          {site.address && (
            <Box sx={{ display: 'flex', gap: 1.5 }}><IconBadge><PlaceIcon /></IconBadge>
              <Typography sx={{ whiteSpace: 'pre-wrap', color: '#E5E5E5' }}>{site.address}{site.pincode ? ` - ${site.pincode}` : ''}</Typography></Box>
          )}
          {site.phone && (
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}><IconBadge><PhoneIcon /></IconBadge>
              <Typography sx={{ color: '#E5E5E5' }}>{site.phone}</Typography></Box>
          )}
          {site.hours && (
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}><IconBadge><AccessTimeIcon /></IconBadge>
              <Typography sx={{ color: '#E5E5E5' }}>{site.hours}</Typography></Box>
          )}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {tel && <Button variant="contained" color="secondary" startIcon={<PhoneIcon />} href={tel} sx={{ color: '#111' }}>Call</Button>}
            {map && <Button variant="outlined" startIcon={<DirectionsIcon />} href={map} target="_blank" rel="noopener"
              sx={{ color: '#fff', borderColor: '#777' }}>Directions</Button>}
          </Box>
        </Box>
        <Box sx={{ p: 3, border: 1, borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper' }}>
          <Typography sx={{ fontWeight: 700 }}>Looking for a specific part?</Typography>
          <Button sx={{ mt: 1.5 }} variant="contained" color="secondary" component={RouterLink} to="/contact#enquiry" style={{ color: '#111' }}>
            Send an enquiry
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
