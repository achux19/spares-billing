import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import PhoneIcon from '@mui/icons-material/Phone'
import DirectionsIcon from '@mui/icons-material/Directions'
import { publicApi } from './publicApi'
import { mapLink, telLink, waLink } from './contact'
import type { Site } from './siteTypes'

const EMPTY = { name: '', phone: '', email: '', product: '', partNumber: '', quantity: '', message: '', website: '' }

export default function ContactPage() {
  const { site } = useOutletContext<{ site: Site }>()
  const [params] = useSearchParams()
  const [f, setF] = useState({ ...EMPTY, partNumber: params.get('part') ?? '', product: params.get('name') ?? '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const send = useMutation({
    mutationFn: async () => { await publicApi.post('/enquiries', f) },
    onSuccess: () => { setSent(true); setF(EMPTY) },
  })
  const serverError = axios.isAxiosError(send.error)
    ? (send.error.response?.data as { message?: string } | undefined)?.message ?? 'Could not send. Please call or WhatsApp us.'
    : send.error ? 'Could not send. Please call or WhatsApp us.' : ''

  const submit = () => {
    const e: Record<string, string> = {}
    if (!f.name.trim()) e.name = 'Please enter your name'
    if (!/^[0-9+()\- ]{8,20}$/.test(f.phone.trim())) e.phone = 'Enter a valid phone number'
    if (f.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = 'Email looks wrong'
    if (!f.message.trim()) e.message = 'Tell us what you need'
    setErrors(e)
    if (Object.keys(e).length === 0) { setSent(false); send.mutate() }
  }

  const wa = waLink(site, `Hello ${site.shopName}, I want to enquire about a spare part.`)
  const tel = telLink(site)
  const map = mapLink(site)

  return (
    <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: '1fr 1.3fr' }, alignItems: 'start' }}>
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        <Box sx={{ width: 48, height: 4, bgcolor: 'secondary.main' }} />
      <Typography component="h1" variant="h3" sx={{ fontSize: { xs: 36, md: 48 } }}>Contact us</Typography>
        <Typography color="text.secondary">Send a part number, machine model or a photo of the part. We will reply with price and availability.</Typography>
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Address</Typography>
          <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>{site.address}{site.pincode ? ` - ${site.pincode}` : ''}</Typography>
        </Box>
        {site.phone && <Typography color="text.secondary"><b>Phone:</b> {site.phone}</Typography>}
        {site.email && <Typography color="text.secondary"><b>Email:</b> <a href={`mailto:${site.email}`}>{site.email}</a></Typography>}
        {site.hours && <Typography color="text.secondary"><b>Hours:</b> {site.hours}</Typography>}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {tel && <Button variant="contained" startIcon={<PhoneIcon />} href={tel}>Call now</Button>}
          {wa && <Button variant="outlined" startIcon={<WhatsAppIcon />} href={wa} target="_blank" rel="noopener">WhatsApp</Button>}
          {map && <Button variant="outlined" startIcon={<DirectionsIcon />} href={map} target="_blank" rel="noopener">Get directions</Button>}
        </Box>
      </Box>

      <Paper id="enquiry" variant="outlined" sx={{ p: { xs: 2, md: 3 }, scrollMarginTop: 90 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Send an enquiry</Typography>
        {sent && <Alert severity="success" sx={{ mb: 2 }}>Thank you! We have received your enquiry and will contact you soon.</Alert>}
        {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <TextField label="Your name" required value={f.name} onChange={set('name')} error={!!errors.name} helperText={errors.name}
            slotProps={{ htmlInput: { maxLength: 80 } }} />
          <TextField label="Phone" required value={f.phone} onChange={set('phone')} error={!!errors.phone} helperText={errors.phone}
            slotProps={{ htmlInput: { maxLength: 20, inputMode: 'tel' } }} />
          <TextField label="Email (optional)" value={f.email} onChange={set('email')} error={!!errors.email} helperText={errors.email}
            slotProps={{ htmlInput: { maxLength: 120 } }} sx={{ gridColumn: { sm: '1 / -1' } }} />
          <TextField label="Product (optional)" value={f.product} onChange={set('product')} slotProps={{ htmlInput: { maxLength: 120 } }} />
          <TextField label="Part number (optional)" value={f.partNumber} onChange={set('partNumber')} slotProps={{ htmlInput: { maxLength: 60 } }} />
          <TextField label="Quantity (optional)" value={f.quantity} onChange={set('quantity')} slotProps={{ htmlInput: { maxLength: 20 } }} />
          <TextField label="What do you need?" required multiline minRows={3} value={f.message} onChange={set('message')}
            error={!!errors.message} helperText={errors.message} slotProps={{ htmlInput: { maxLength: 1000 } }} sx={{ gridColumn: { sm: '1 / -1' } }} />
          {/* trap for bots: real people never see or fill this */}
          <Box aria-hidden sx={{ position: 'absolute', left: -9999, height: 0, overflow: 'hidden' }}>
            <input tabIndex={-1} autoComplete="off" name="website" value={f.website} onChange={set('website')} />
          </Box>
          <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
            <Button size="large" variant="contained" onClick={submit} disabled={send.isPending}>
              {send.isPending ? 'Sending…' : 'Send enquiry'}
            </Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  )
}
