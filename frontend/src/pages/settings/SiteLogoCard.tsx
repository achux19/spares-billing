import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Box, Button, Typography } from '@mui/material'
import { api, errorMessage } from '../../api/client'
import type { Branding } from '../../api/types'
import { useBranding, useSiteLogo } from '../../hooks/useBranding'

const MAX = 300 * 1024

/** An optional logo just for the customer website. Without one, the website uses the print logo. */
export default function SiteLogoCard() {
  const qc = useQueryClient()
  const { data } = useBranding()
  const logo = useSiteLogo()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const done = (b: Branding, text: string) => { qc.setQueryData(['branding'], b); setMsg({ type: 'success', text }) }
  const fail = (e: unknown) => setMsg({ type: 'error', text: errorMessage(e) })

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData()
      body.append('file', file)
      return (await api.post<Branding>('/branding/site-logo', body, { headers: { 'Content-Type': 'multipart/form-data' } })).data
    },
    onSuccess: (b) => done(b, 'Website logo saved.'),
    onError: fail,
  })
  const clear = useMutation({
    mutationFn: async () => (await api.delete<Branding>('/branding/site-logo')).data,
    onSuccess: (b) => done(b, 'Removed. The website now uses the print logo.'),
    onError: fail,
  })
  const pick = (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX) { setMsg({ type: 'error', text: 'Logo must be 300 KB or smaller' }); return }
    setMsg(null)
    upload.mutate(file)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <Box sx={{ gridColumn: '1 / -1', mt: 1 }}>
      <Typography variant="subtitle2">Website logo (optional)</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Shown in the header of your customer website. If you do not upload one, the print logo is used.
        PNG, JPG or WEBP, up to 300 KB. A logo with a transparent background looks best.
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <Box sx={{ minWidth: 160, height: 80, border: 1, borderColor: 'divider', borderRadius: 1, display: 'grid', placeItems: 'center', p: 1, bgcolor: '#fff' }}>
          {logo ? <img src={logo} alt="website logo" style={{ maxWidth: 200, maxHeight: 70 }} />
            : <Typography variant="caption" color="text.secondary">Using the print logo</Typography>}
        </Box>
        <input ref={fileRef} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => pick(e.target.files?.[0])} />
        <Button variant="outlined" disabled={upload.isPending} onClick={() => fileRef.current?.click()}>
          {data?.hasSiteLogo ? 'Change website logo' : 'Upload website logo'}
        </Button>
        {data?.hasSiteLogo && <Button color="inherit" disabled={clear.isPending} onClick={() => clear.mutate()}>Remove</Button>}
      </Box>
      {msg && <Alert severity={msg.type} sx={{ mt: 1 }}>{msg.text}</Alert>}
    </Box>
  )
}
