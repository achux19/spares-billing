import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert, Box, Button, Chip, Paper, Tab, Tabs, TablePagination, Typography,
} from '@mui/material'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import PhoneIcon from '@mui/icons-material/Phone'
import { api, errorMessage } from '../../api/client'
import type { PageResponse, WebsiteEnquiry } from '../../api/types'

const digits = (p: string) => p.replace(/\D/g, '')
// 10-digit Indian numbers get the country code for WhatsApp
const waNumber = (p: string) => (digits(p).length === 10 ? '91' + digits(p) : digits(p))

export default function WebsiteEnquiriesPage() {
  const qc = useQueryClient()
  const [status, setStatus] = useState<'NEW' | 'DONE' | 'ALL'>('NEW')
  const [page, setPage] = useState(0)
  const list = useQuery({
    queryKey: ['web-enquiries', status, page],
    queryFn: async () => (await api.get<PageResponse<WebsiteEnquiry>>('/website-enquiries', { params: { status, page } })).data,
    placeholderData: keepPreviousData,
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ['web-enquiries'] })
  const act = useMutation({
    mutationFn: async (a: { id: number; op: 'done' | 'reopen' | 'delete' }) =>
      a.op === 'delete' ? api.delete(`/website-enquiries/${a.id}`) : api.put(`/website-enquiries/${a.id}/${a.op}`),
    onSuccess: refresh,
  })
  const rows = list.data?.content ?? []

  return (
    <Box sx={{ maxWidth: 1000 }}>
      <Typography variant="h5" sx={{ mb: 1 }}>Website enquiries</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Messages customers sent from your website's Contact page. Reply on WhatsApp or call, then mark as done.
      </Typography>
      <Tabs value={status} onChange={(_, v) => { setStatus(v); setPage(0) }} sx={{ mb: 2 }}>
        <Tab value="NEW" label="New" /><Tab value="DONE" label="Done" /><Tab value="ALL" label="All" />
      </Tabs>
      {list.error && <Alert severity="error">{errorMessage(list.error)}</Alert>}
      {act.error && <Alert severity="error" sx={{ mb: 1 }}>{errorMessage(act.error)}</Alert>}
      {list.data && rows.length === 0 && <Alert severity="info">No enquiries here.</Alert>}
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {rows.map((e) => {
          const wa = `https://wa.me/${waNumber(e.phone)}?text=${encodeURIComponent(
            `Hello ${e.name}, thank you for your enquiry${e.partNumber ? ' about ' + e.partNumber : ''}.`)}`
          return (
            <Paper key={e.id} variant="outlined" sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                <Typography sx={{ fontWeight: 700 }}>{e.name} · {e.phone}</Typography>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <Typography variant="caption" color="text.secondary">{new Date(e.createdAt).toLocaleString('en-IN')}</Typography>
                  <Chip size="small" label={e.status === 'NEW' ? 'New' : 'Done'} color={e.status === 'NEW' ? 'warning' : 'default'} />
                </Box>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {[e.product && `Product: ${e.product}`, e.partNumber && `Part no: ${e.partNumber}`,
                  e.quantity && `Qty: ${e.quantity}`, e.email].filter(Boolean).join('  ·  ')}
              </Typography>
              <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{e.message}</Typography>
              <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
                <Button size="small" variant="contained" startIcon={<WhatsAppIcon />} href={wa} target="_blank" rel="noopener">Reply on WhatsApp</Button>
                <Button size="small" variant="outlined" startIcon={<PhoneIcon />} href={`tel:${e.phone}`}>Call</Button>
                {e.status === 'NEW'
                  ? <Button size="small" onClick={() => act.mutate({ id: e.id, op: 'done' })}>Mark done</Button>
                  : <Button size="small" onClick={() => act.mutate({ id: e.id, op: 'reopen' })}>Reopen</Button>}
                <Button size="small" color="error"
                  onClick={() => { if (window.confirm('Delete this enquiry?')) act.mutate({ id: e.id, op: 'delete' }) }}>Delete</Button>
              </Box>
            </Paper>
          )
        })}
      </Box>
      {list.data && list.data.totalElements > 20 && (
        <TablePagination component="div" count={list.data.totalElements} page={page} rowsPerPage={20}
          rowsPerPageOptions={[20]} onPageChange={(_, p) => setPage(p)} />
      )}
    </Box>
  )
}
