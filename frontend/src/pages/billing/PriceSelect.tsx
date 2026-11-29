import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MenuItem, TextField, Typography } from '@mui/material'
import { api } from '../../api/client'
import { inr, type PricePoint } from '../../api/types'
import { unitPriceOf, type Line } from '../../billing/DraftContext'

const label = (p: PricePoint) =>
  `${inr(p.sellingPrice)}${p.mrp !== p.sellingPrice ? ` (MRP ${inr(p.mrp)})` : ''}${p.current ? ' · latest' : ''}`

/**
 * The price column of a bill line. Shows a small list of the part's last 3 prices (latest first, latest is the
 * default) when the part has had more than one price, so old stock can be sold at its old price without editing the part.
 */
export default function PriceSelect({ line, onPick }: { line: Line; onPick: (p: PricePoint | null) => void }) {
  const id = line.product.id
  const prices = useQuery({
    queryKey: ['product-prices', id, line.product.sellingPrice, line.product.mrp],
    queryFn: async () => (await api.get<PricePoint[]>(`/products/${id}/prices`)).data,
    staleTime: 30_000,
  })
  const points = prices.data ?? []

  // the chosen older price is no longer on offer (a newer price pushed it out): go back to the latest
  useEffect(() => {
    if (line.priceId != null && prices.data && !prices.data.some((p) => p.id === line.priceId)) onPick(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prices.data, line.priceId])

  if (points.length < 2) return <Typography align="right">{inr(unitPriceOf(line))}</Typography>

  return (
    <TextField select size="small" fullWidth value={line.priceId != null ? String(line.priceId) : 'current'}
      onChange={(e) => onPick(e.target.value === 'current' ? null : points.find((p) => String(p.id) === e.target.value) ?? null)}
      slotProps={{ htmlInput: { 'aria-label': `Price of ${line.product.partNumber}` } }}>
      {points.map((p) => (
        <MenuItem key={p.id ?? 'current'} value={p.id != null ? String(p.id) : 'current'}>{label(p)}</MenuItem>
      ))}
    </TextField>
  )
}
