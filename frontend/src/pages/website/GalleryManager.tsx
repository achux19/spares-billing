import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Box, Button, CircularProgress, TextField, Typography } from '@mui/material'
import { api, errorMessage } from '../../api/client'
import AuthImage from '../../components/AuthImage'
import { uploadPhoto } from '../../utils/ImageResize'

interface Item { id: number; caption: string | null; sizeKb: number }

/** Photos for one page of the website (for example the hose crimping machine at work). */
export default function GalleryManager({ group }: { group: string }) {
  const qc = useQueryClient()
  const key = ['website-gallery', group]
  const list = useQuery({ queryKey: key, queryFn: async () => (await api.get<Item[]>('/website-gallery', { params: { group } })).data })
  const input = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const refresh = () => qc.invalidateQueries({ queryKey: key })

  const remove = useMutation({
    mutationFn: async (id: number) => api.delete(`/website-gallery/${id}`),
    onSuccess: refresh,
    onError: (e) => setMsg(errorMessage(e)),
  })
  const caption = useMutation({
    mutationFn: async (a: { id: number; caption: string }) => api.put(`/website-gallery/${a.id}`, { caption: a.caption }),
    onSuccess: refresh,
    onError: (e) => setMsg(errorMessage(e)),
  })

  const pick = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setMsg(''); setBusy(true)
    const failed: string[] = []
    for (const f of Array.from(files)) {
      try {
        await uploadPhoto(`/website-gallery?group=${encodeURIComponent(group)}`, f, (u, form) => api.post(u, form))
      } catch (e) {
        failed.push(`${f.name}: ${e instanceof Error && !('response' in e) ? e.message : errorMessage(e)}`)
      }
    }
    setBusy(false)
    if (input.current) input.current.value = ''
    if (failed.length) setMsg(failed.join('. '))
    refresh()
  }

  return (
    <Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Photos for this page</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        For example the machine at work, finished hose assemblies, and your stock. Use your own photos. They are shrunk automatically.
      </Typography>
      {msg && <Alert severity="error" sx={{ mb: 1.5 }} onClose={() => setMsg('')}>{msg}</Alert>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, mb: 2 }}>
        {(list.data ?? []).map((g) => (
          <Box key={g.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1 }}>
            <AuthImage src={`/website-gallery/${g.id}/thumb`} alt={g.caption ?? ''} style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'contain', background: '#EDEDE9', borderRadius: 4, display: 'block' }} />
            <TextField size="small" fullWidth placeholder="Caption (optional)" defaultValue={g.caption ?? ''} sx={{ mt: 1 }}
              slotProps={{ htmlInput: { maxLength: 200 } }}
              onBlur={(e) => { if (e.target.value !== (g.caption ?? '')) caption.mutate({ id: g.id, caption: e.target.value }) }} />
            <Button size="small" color="error" onClick={() => remove.mutate(g.id)} disabled={remove.isPending}>Delete</Button>
          </Box>
        ))}
      </Box>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => pick(e.target.files)} />
      <Button variant="outlined" disabled={busy} startIcon={busy ? <CircularProgress size={16} /> : undefined} onClick={() => input.current?.click()}>
        {busy ? 'Uploading…' : 'Add photos'}
      </Button>
    </Box>
  )
}
