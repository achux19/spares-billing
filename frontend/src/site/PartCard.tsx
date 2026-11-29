import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Card, CardActionArea, CardContent, Chip, Typography } from '@mui/material'
import BuildIcon from '@mui/icons-material/Build'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import PhoneIcon from '@mui/icons-material/Phone'
import { photoUrl } from './publicApi'
import { rupees, telLink, waLink } from './contact'
import type { PublicPart, Site } from './siteTypes'

export function PriceLine({ part, site }: { part: PublicPart; site: Site }) {
  if (!site.showPrice || part.price == null) {
    return <Typography sx={{ fontWeight: 700 }} color="text.secondary">Ask for price</Typography>
  }
  return (
    <Typography sx={{ fontWeight: 800, fontSize: 19, color: 'secondary.main' }}>
      {rupees(part.price)} <Typography component="span" variant="caption" color="text.secondary">incl. GST / {part.unit}</Typography>
    </Typography>
  )
}

export function EnquireButtons({ part, site, size = 'small' }: { part: PublicPart; site: Site; size?: 'small' | 'medium' }) {
  const wa = waLink(site, `Hello ${site.shopName}, I want to enquire about ${part.partNumber} - ${part.name}`)
  const tel = telLink(site)
  if (!wa && !tel) return null
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
      {wa && <Button size={size} variant="contained" color="secondary" sx={{ color: '#111' }} startIcon={<WhatsAppIcon />} href={wa} target="_blank" rel="noopener">Enquire</Button>}
      {tel && <Button size={size} variant="outlined" color="inherit" startIcon={<PhoneIcon />} href={tel}>Call</Button>}
    </Box>
  )
}

export default function PartCard({ part, site }: { part: PublicPart; site: Site }) {
  return (
    <Card variant="outlined" sx={{ display: 'flex', flexDirection: 'column', height: '100%', borderRadius: 1, bgcolor: 'background.paper',
      transition: 'transform .18s, border-color .18s, box-shadow .18s',
      '&:hover': { transform: 'translateY(-3px)', borderColor: 'secondary.main', boxShadow: '0 10px 28px rgba(0,0,0,.25)' } }}>
      <CardActionArea component={RouterLink} to={`/part/${part.id}`} sx={{ flexGrow: 1 }}>
        <Box sx={{ aspectRatio: '4 / 3', bgcolor: 'action.hover', overflow: 'hidden', borderBottom: 3, borderColor: 'secondary.main', display: 'grid', placeItems: 'center', color: 'text.disabled' }}>
          {part.imageIds.length > 0
            ? <Box component="img" loading="lazy" alt={part.name} src={photoUrl(part.imageIds[0], 'thumb')}
                sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <BuildIcon sx={{ fontSize: 56 }} />}
        </Box>
        <CardContent>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: 0.5 }}>{part.partNumber}</Typography>
          <Typography sx={{ fontWeight: 700, lineHeight: 1.25, mb: 0.5, fontSize: 16.5 }}>{part.name}</Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {[part.brand, part.category].filter(Boolean).join(' · ') || ' '}
          </Typography>
          {part.vehicleCompatibility && (
            <Typography variant="caption" color="text.secondary"
              sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              Fits: {part.vehicleCompatibility}
            </Typography>
          )}
          <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
            <PriceLine part={part} site={site} />
            <Chip size="small" label={part.inStock ? 'In stock' : 'Ask availability'}
              color={part.inStock ? 'success' : 'default'} variant="outlined" />
          </Box>
        </CardContent>
      </CardActionArea>
      <Box sx={{ p: 1.5, pt: 0 }}><EnquireButtons part={part} site={site} /></Box>
    </Card>
  )
}
