import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import {
  Alert, Box, Button, FormControlLabel, Link, Radio, RadioGroup, Switch, TextField, Typography,
} from '@mui/material'
import { errorMessage } from '../../api/client'
import type { WebsiteSettings } from '../../api/types'

const THEMES = [
  { key: 'BLACK_YELLOW', label: 'Black & yellow', bg: '#111111', fg: '#FFC400' },
  { key: 'WHITE_YELLOW', label: 'White & yellow', bg: '#FFFFFF', fg: '#FFC400' },
  { key: 'YELLOW', label: 'Yellow header', bg: '#FFC400', fg: '#111111' },
]

const blank = (s: string) => (s.trim() === '' ? null : s.trim())

/** Shared by the shop owner (Settings page) and the Super Admin (per-shop dialog). */
export default function WebsiteForm({ initial, onSave, onSaved }: {
  initial: WebsiteSettings
  onSave: (body: Omit<WebsiteSettings, 'siteUrl'>) => Promise<WebsiteSettings>
  onSaved?: (s: WebsiteSettings) => void
}) {
  const [f, setF] = useState({
    enabled: initial.enabled, showPrice: initial.showPrice, whatsapp: initial.whatsapp ?? '', phone: initial.phone ?? '',
    theme: initial.theme, accentColor: initial.accentColor ?? '', tagline: initial.tagline ?? '',
    about: initial.about ?? '', hours: initial.hours ?? '',
    email: initial.email ?? '', mapUrl: initial.mapUrl ?? '', serviceText: initial.serviceText ?? '',
    commitmentText: initial.commitmentText ?? '', notice: initial.notice ?? '',
  })
  const [saved, setSaved] = useState(false)
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => { setF({ ...f, [k]: v }); setSaved(false) }

  const save = useMutation({
    mutationFn: () => onSave({
      enabled: f.enabled, showPrice: f.showPrice, theme: f.theme,
      whatsapp: blank(f.whatsapp.replace(/[\s+-]/g, '')), phone: blank(f.phone), accentColor: blank(f.accentColor),
      tagline: blank(f.tagline), about: blank(f.about), hours: blank(f.hours),
      email: blank(f.email), mapUrl: blank(f.mapUrl), serviceText: blank(f.serviceText),
      commitmentText: blank(f.commitmentText), notice: blank(f.notice),
    }),
    onSuccess: (s) => { setSaved(true); onSaved?.(s) },
  })

  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
      <Box sx={{ gridColumn: '1 / -1' }}>
        <FormControlLabel label="Website is live (visible to everyone on the internet)"
          control={<Switch checked={f.enabled} onChange={(e) => set('enabled', e.target.checked)} />} />
        <FormControlLabel label="Show prices (otherwise customers see “Ask for price”)"
          control={<Switch checked={f.showPrice} onChange={(e) => set('showPrice', e.target.checked)} />} />
        <Typography variant="body2" color="text.secondary">
          Your site address:{' '}
          {initial.siteUrl ? <Link href={initial.siteUrl} target="_blank" rel="noopener">{initial.siteUrl}</Link> : '-'}
        </Typography>
      </Box>

      <TextField label="WhatsApp number" value={f.whatsapp} onChange={(e) => set('whatsapp', e.target.value)}
        helperText="With country code, digits only. Example: 919876543210" />
      <TextField label="Phone (for the Call button)" value={f.phone} onChange={(e) => set('phone', e.target.value)} />

      <Box sx={{ gridColumn: '1 / -1' }}>
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Colour theme</Typography>
        <RadioGroup row value={f.theme} onChange={(e) => set('theme', e.target.value as WebsiteSettings['theme'])}>
          {THEMES.map((t) => (
            <FormControlLabel key={t.key} value={t.key} control={<Radio />}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 44, height: 24, borderRadius: 1, border: '1px solid #888', bgcolor: t.bg,
                    display: 'grid', placeItems: 'center' }}>
                    <Box sx={{ width: 28, height: 6, bgcolor: t.fg, borderRadius: 1 }} />
                  </Box>
                  {t.label}
                </Box>
              } />
          ))}
        </RadioGroup>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <TextField label="Accent colour (optional)" value={f.accentColor} placeholder="#FFC400" sx={{ flexGrow: 1 }}
          onChange={(e) => set('accentColor', e.target.value)} helperText="Buttons and highlights. Leave empty for JCB yellow." />
        <input type="color" aria-label="Pick accent colour" value={/^#[0-9a-fA-F]{6}$/.test(f.accentColor) ? f.accentColor : '#FFC400'}
          onChange={(e) => set('accentColor', e.target.value.toUpperCase())}
          style={{ width: 44, height: 44, border: 0, background: 'none', cursor: 'pointer' }} />
      </Box>
      <TextField label="Tagline" value={f.tagline} onChange={(e) => set('tagline', e.target.value)}
        slotProps={{ htmlInput: { maxLength: 120 } }} helperText="Short line under your shop name" />
      <TextField label="Opening hours" value={f.hours} onChange={(e) => set('hours', e.target.value)}
        slotProps={{ htmlInput: { maxLength: 200 } }} helperText="Example: Mon-Sat 9 AM - 8 PM" />
      <TextField label="Email" value={f.email} onChange={(e) => set('email', e.target.value)} />
      <TextField label="Google Maps link (optional)" value={f.mapUrl} onChange={(e) => set('mapUrl', e.target.value)}
        helperText="Open your shop in Google Maps, tap Share, paste the link. Must start with https://" />
      <TextField label="About the shop" value={f.about} onChange={(e) => set('about', e.target.value)} multiline minRows={3}
        slotProps={{ htmlInput: { maxLength: 2000 } }} sx={{ gridColumn: '1 / -1' }} />
      <TextField label="How we serve you (About page)" value={f.serviceText} onChange={(e) => set('serviceText', e.target.value)}
        multiline minRows={2} slotProps={{ htmlInput: { maxLength: 2000 } }} sx={{ gridColumn: '1 / -1' }}
        helperText="Example: Send a part number, machine model or photo on WhatsApp. We confirm the part, price and availability." />
      <TextField label="Our commitment (About page)" value={f.commitmentText} onChange={(e) => set('commitmentText', e.target.value)}
        multiline minRows={2} slotProps={{ htmlInput: { maxLength: 2000 } }} sx={{ gridColumn: '1 / -1' }} />
      <TextField label="Notice at the bottom of every page (optional)" value={f.notice} onChange={(e) => set('notice', e.target.value)}
        slotProps={{ htmlInput: { maxLength: 300 } }} sx={{ gridColumn: '1 / -1' }}
        helperText="Example: We are an independent spare parts business, not an official dealer of any manufacturer." />

      {save.error && <Alert severity="error" sx={{ gridColumn: '1 / -1' }}>{errorMessage(save.error)}</Alert>}
      {saved && <Alert severity="success" sx={{ gridColumn: '1 / -1' }}>Saved</Alert>}
      <Box sx={{ gridColumn: '1 / -1' }}>
        <Button variant="contained" onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save website settings'}
        </Button>
      </Box>
    </Box>
  )
}
