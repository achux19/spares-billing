import { Link as RouterLink, useOutletContext } from 'react-router-dom'
import { Box, Button, Typography } from '@mui/material'
import type { Site } from './siteTypes'

function Section({ title, text }: { title: string; text: string | null }) {
  if (!text) return null
  return (
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 800 }}>{title}</Typography>
      <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', mt: 0.5 }}>{text}</Typography>
    </Box>
  )
}

export default function AboutPage() {
  const { site } = useOutletContext<{ site: Site }>()
  const empty = !site.about && !site.serviceText && !site.commitmentText
  return (
    <Box sx={{ maxWidth: 760, display: 'grid', gap: 3 }}>
      <Box sx={{ width: 48, height: 4, bgcolor: 'secondary.main' }} />
      <Typography component="h1" variant="h3" sx={{ fontSize: { xs: 36, md: 48 } }}>About {site.shopName}</Typography>
      <Section title="Who we are" text={site.about} />
      <Section title="How we serve you" text={site.serviceText} />
      <Section title="Our commitment" text={site.commitmentText} />
      {empty && <Typography color="text.secondary">Visit us or contact us to know more about our shop.</Typography>}
      {site.notice && <Typography variant="body2" color="text.secondary">{site.notice}</Typography>}
      <Box sx={{ p: 3, border: 1, borderColor: 'divider', borderRadius: 2 }}>
        <Typography sx={{ fontWeight: 700 }}>Looking for a specific part?</Typography>
        <Button sx={{ mt: 1 }} variant="contained" component={RouterLink} to="/contact#enquiry">Send an enquiry</Button>
      </Box>
    </Box>
  )
}
