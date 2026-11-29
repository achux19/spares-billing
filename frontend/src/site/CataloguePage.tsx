import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { Alert, Box, InputAdornment, MenuItem, Pagination, TextField, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { publicApi } from './publicApi'
import PartCard from './PartCard'
import type { PublicOption, PublicPage, Site } from './siteTypes'

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}

export default function CataloguePage() {
  const { site } = useOutletContext<{ site: Site }>()
  const [text, setText] = useState('')
  const [sp] = useSearchParams()
  const [categoryId, setCategoryId] = useState(sp.get('category') ?? '')
  const [brandId, setBrandId] = useState('')
  const [page, setPage] = useState(0)
  const q = useDebounced(text.trim())

  const categories = useQuery({ queryKey: ['site-cats'], queryFn: async () => (await publicApi.get<PublicOption[]>('/categories')).data })
  const brands = useQuery({ queryKey: ['site-brands'], queryFn: async () => (await publicApi.get<PublicOption[]>('/brands')).data })
  const parts = useQuery({
    queryKey: ['site-parts', q, categoryId, brandId, page],
    queryFn: async () => (await publicApi.get<PublicPage>('/products', {
      params: { q: q || undefined, categoryId: categoryId || undefined, brandId: brandId || undefined, page, size: 24 },
    })).data,
    placeholderData: keepPreviousData,
  })
  const data = parts.data

  return (
    <>
      <Box sx={{ width: 48, height: 4, bgcolor: 'secondary.main', mb: 1.5 }} />
      <Typography component="h1" variant="h3" sx={{ fontSize: { xs: 36, md: 48 }, mb: 3 }}>Spare parts catalogue</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1fr' }, gap: 2, mb: 3 }}>
        <TextField placeholder="Search by part number, name, vehicle or brand" value={text}
          onChange={(e) => { setText(e.target.value); setPage(0) }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }} />
        <TextField select label="Category" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(0) }}>
          <MenuItem value="">All categories</MenuItem>
          {(categories.data ?? []).map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>)}
        </TextField>
        <TextField select label="Brand" value={brandId} onChange={(e) => { setBrandId(e.target.value); setPage(0) }}>
          <MenuItem value="">All brands</MenuItem>
          {(brands.data ?? []).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.name}</MenuItem>)}
        </TextField>
      </Box>

      {parts.error && <Alert severity="error" sx={{ mb: 2 }}>Could not load the parts. Please try again.</Alert>}
      {data && <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{data.totalElements} parts</Typography>}

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 2 }}>
        {(data?.content ?? []).map((p) => <PartCard key={p.id} part={p} site={site} />)}
      </Box>

      {data && data.totalElements === 0 && (
        <Typography sx={{ py: 6, textAlign: 'center' }} color="text.secondary">
          No parts found. Try another word, or ask us on WhatsApp.
        </Typography>
      )}
      {data && data.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination count={data.totalPages} page={page + 1} color="secondary"
            onChange={(_, p) => { setPage(p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
        </Box>
      )}
    </>
  )
}
