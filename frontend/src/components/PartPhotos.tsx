import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Box, Button, Chip, CircularProgress, IconButton, Tooltip, Typography } from '@mui/material'
import AddAPhotoIcon from '@mui/icons-material/AddAPhoto'
import DeleteIcon from '@mui/icons-material/Delete'
import StarIcon from '@mui/icons-material/Star'
import { api, errorMessage } from '../api/client'
import { uploadPhoto } from '../utils/ImageResize'
import AuthImage from './AuthImage'

interface Info { id: number; sizeKb: number; main: boolean }

/** Photos of one part, shown in the part's edit window. */
export default function PartPhotos({ productId }: { productId: number }) {
  const qc = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const key = ['part-photos', productId]
  const list = useQuery({ queryKey: key, queryFn: async () => (await api.get<Info[]>('/product-images', { params: { productId } })).data })
  const refresh = () => qc.invalidateQueries({ queryKey: key })

  const add = useMutation({
    mutationFn: async (files: File[]) => {
      for (const f of files) await uploadPhoto(`/product-images?productId=${productId}`, f, (u, form) => api.post(u, form))
    },
    onSuccess: () => { setError(''); refresh() },
    onError: (e) => { setError(e instanceof Error && !('response' in e) ? e.message : errorMessage(e)); refresh() },
  })
  const del = useMutation({ mutationFn: async (id: number) => api.delete(`/product-images/${id}`), onSuccess: refresh,
    onError: (e) => setError(errorMessage(e)) })
  const main = useMutation({ mutationFn: async (id: number) => api.put(`/product-images/${id}/main`), onSuccess: refresh,
    onError: (e) => setError(errorMessage(e)) })

  return (
    <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>Photos (shown on your website)</Typography>
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        {(list.data ?? []).map((p) => (
          <Box key={p.id} sx={{ position: 'relative', width: 110 }}>
            <AuthImage src={`/product-images/${p.id}/thumb`} style={{ width: 110, height: 82, objectFit: 'contain', background: '#fff', borderRadius: 6, display: 'block' }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {p.main ? <Chip size="small" label="Main" color="primary" />
                : <Tooltip title="Make main photo"><IconButton size="small" onClick={() => main.mutate(p.id)}><StarIcon fontSize="small" /></IconButton></Tooltip>}
              <Tooltip title={`Delete (${p.sizeKb} KB)`}>
                <IconButton size="small" color="error" onClick={() => del.mutate(p.id)}><DeleteIcon fontSize="small" /></IconButton>
              </Tooltip>
            </Box>
          </Box>
        ))}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
          onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ''; if (fs.length) add.mutate(fs) }} />
        <Button variant="outlined" startIcon={add.isPending ? <CircularProgress size={16} /> : <AddAPhotoIcon />}
          disabled={add.isPending} onClick={() => input.current?.click()}>
          {add.isPending ? 'Uploading…' : 'Add photos'}
        </Button>
      </Box>
      <Typography variant="caption" color="text.secondary">
        Photos are shrunk automatically (about 100-200 KB each). Up to 5 per part.
      </Typography>
      {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
    </Box>
  )
}
