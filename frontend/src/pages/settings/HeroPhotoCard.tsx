import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material'
import { api, errorMessage } from '../../api/client'
import type { Branding } from '../../api/types'
import { useBranding, useHeroPhoto } from '../../hooks/useBranding'
import { shrinkPhoto } from '../../utils/ImageResize'

/** The big photo behind the headline on the website home page. Without one, a simple drawing is shown. */
export default function HeroPhotoCard() {
  const qc = useQueryClient()
  const { data } = useBranding()
  const photo = useHeroPhoto()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const done = (b: Branding, text: string) => { qc.setQueryData(['branding'], b); setMsg({ type: 'success', text }) }
  const fail = (e: unknown) => setMsg({ type: 'error', text: e instanceof Error && !('response' in e) ? e.message : errorMessage(e) })

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const small = await shrinkPhoto(file, 1920, 0.8)   // wide photo, about 250 to 500 KB
      const body = new FormData()
      body.append('file', small, 'hero.jpg')
      return (await api.post<Branding>('/branding/hero', body, { headers: { 'Content-Type': 'multipart/form-data' } })).data
    },
    onSuccess: (b) => done(b, 'Home page photo saved.'),
    onError: fail,
  })
  const clear = useMutation({
    mutationFn: async () => (await api.delete<Branding>('/branding/hero')).data,
    onSuccess: (b) => done(b, 'Removed. The home page shows the simple drawing again.'),
    onError: fail,
  })
  const pick = (file: File | undefined) => {
    if (!file) return
    setMsg(null)
    upload.mutate(file)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <Box sx={{ gridColumn: '1 / -1', mt: 2 }}>
      <Typography variant="subtitle2">Home page photo (optional)</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        A wide photo shown behind the main heading of your website, for example your shop front or a machine. Use a photo you
        took yourself or one you have the right to use. A wide (landscape) photo works best. It is shrunk automatically.
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <Box sx={{ width: 240, height: 110, border: 1, borderColor: 'divider', borderRadius: 1, overflow: 'hidden', display: 'grid', placeItems: 'center', bgcolor: 'action.hover' }}>
          {photo ? <img src={photo} alt="home page" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <Typography variant="caption" color="text.secondary">No photo yet</Typography>}
        </Box>
        <input ref={fileRef} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => pick(e.target.files?.[0])} />
        <Button variant="outlined" disabled={upload.isPending}
          startIcon={upload.isPending ? <CircularProgress size={16} /> : undefined} onClick={() => fileRef.current?.click()}>
          {data?.hasHero ? 'Change photo' : 'Upload photo'}
        </Button>
        {data?.hasHero && <Button color="inherit" disabled={clear.isPending} onClick={() => clear.mutate()}>Remove</Button>}
      </Box>
      {msg && <Alert severity={msg.type} sx={{ mt: 1 }}>{msg.text}</Alert>}
    </Box>
  )
}
