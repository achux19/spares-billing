import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Box, Button, IconButton, TextField, Typography } from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import { api, errorMessage } from '../../api/client'

interface Doc { id: number; title: string; sizeKb: number }

/** PDFs shown on the website's Documents page (catalogue, certificates...). */
export default function WebsiteDocuments() {
  const qc = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const docs = useQuery({ queryKey: ['web-docs'], queryFn: async () => (await api.get<Doc[]>('/website-documents')).data })
  const refresh = () => qc.invalidateQueries({ queryKey: ['web-docs'] })

  const add = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData()
      form.append('file', file)
      await api.post('/website-documents', form, { params: { title: title.trim() || file.name.replace(/\.pdf$/i, '') } })
    },
    onSuccess: () => { setTitle(''); setError(''); refresh() },
    onError: (e) => setError(errorMessage(e)),
  })
  const del = useMutation({ mutationFn: async (id: number) => api.delete(`/website-documents/${id}`), onSuccess: refresh })

  return (
    <Box sx={{ gridColumn: '1 / -1', mt: 2 }}>
      <Typography variant="subtitle2">Documents on your website</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        PDF files customers can open: catalogue, price list, certificates. Up to 10 files, 3 MB each.
      </Typography>
      {(docs.data ?? []).map((d) => (
        <Box key={d.id} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography sx={{ flexGrow: 1 }}>{d.title} <Typography component="span" variant="caption" color="text.secondary">({d.sizeKb} KB)</Typography></Typography>
          <IconButton size="small" color="error" aria-label="Delete document" onClick={() => del.mutate(d.id)}><DeleteIcon fontSize="small" /></IconButton>
        </Box>
      ))}
      <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
        <TextField size="small" label="Title (e.g. Price list)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input ref={input} type="file" accept="application/pdf" hidden
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) add.mutate(f) }} />
        <Button variant="outlined" disabled={add.isPending} onClick={() => input.current?.click()}>
          {add.isPending ? 'Uploading…' : 'Choose PDF'}
        </Button>
      </Box>
      {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
    </Box>
  )
}
