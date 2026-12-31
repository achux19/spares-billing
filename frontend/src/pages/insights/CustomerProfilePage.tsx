import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useParams } from 'react-router-dom'
import {
  Alert, Box, Button, CircularProgress, Link, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Typography,
} from '@mui/material'
import { api, errorMessage } from '../../api/client'
import { inr } from '../../api/types'
import StatCard from '../../components/StatCard'
import { fmtDate } from '../../utils/format'
import { AddFollowUp, FollowUpList, useFollowUps } from './FollowUps'

interface Profile {
  id: number; name: string; phone: string | null; gstin: string | null; address: string | null
  creditLimit: number; openingBalance: number; balance: number; bills: number; totalBilled: number; returned: number
  avgBill: number; firstPurchase: string | null; lastPurchase: string | null; billed12m: number; billsDue: number
  avgDaysToPay: number | null
  topProducts: { productId: number; partNumber: string; name: string; qty: number; amount: number }[]
  recentBills: { id: number; invoiceNo: string; date: string; total: number; due: number; status: string }[]
  recentPayments: { date: string; amount: number; method: string; reference: string | null }[]
}

const R = { align: 'right' as const }

export default function CustomerProfilePage() {
  const { id } = useParams()
  const q = useQuery({
    queryKey: ['insights', 'profile', id],
    queryFn: async () => (await api.get<Profile>(`/insights/customers/${id}/profile`)).data,
  })
  const fu = useFollowUps(Number(id))

  if (q.isLoading) return <CircularProgress />
  if (q.error || !q.data) return <Alert severity="error">{errorMessage(q.error)}</Alert>
  const p = q.data
  const owes = p.balance > 0
  const wa = p.phone ? `https://wa.me/${p.phone.replace(/\D/g, '').length === 10 ? '91' : ''}${p.phone.replace(/\D/g, '')}` : null

  return (
    <>
      <Button component={RouterLink} to="/insights" size="small" sx={{ mb: 1 }}>← Insights</Button>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2 }}>
        <Box>
          <Typography variant="h5">{p.name}</Typography>
          <Typography color="text.secondary">
            {[p.phone, p.gstin && `GSTIN ${p.gstin}`, p.address].filter(Boolean).join(' · ')}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          {p.phone && <Link href={`tel:${p.phone}`} underline="hover">Call</Link>}
          {wa && <Link href={wa} target="_blank" rel="noopener" underline="hover">WhatsApp</Link>}
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, mb: 3 }}>
        <StatCard label={owes ? 'Owes you' : p.balance < 0 ? 'Advance paid' : 'Balance'} value={inr(Math.abs(p.balance))}
          color={owes ? '#c62828' : undefined} hint={p.creditLimit > 0 ? `Credit limit ${inr(p.creditLimit)}` : undefined} />
        <StatCard label="Bought in last 12 months" value={inr(p.billed12m)} hint={`${p.bills} bills in all`} />
        <StatCard label="Average bill" value={inr(p.avgBill)} hint={`Total bought ${inr(p.totalBilled)}`} />
        <StatCard label="Usually pays in" value={p.avgDaysToPay == null ? '–' : `${p.avgDaysToPay} days`}
          hint={p.lastPurchase ? `Last bill ${fmtDate(p.lastPurchase)}` : undefined} />
      </Box>

      <Typography variant="h6" sx={{ mb: 1 }}>Reminders</Typography>
      <Box sx={{ mb: 1.5 }}><AddFollowUp customerId={p.id} onAdded={fu.refresh} /></Box>
      <Box sx={{ mb: 4 }}>
        <FollowUpList rows={fu.q.data ?? []} withCustomer={false} done={(i) => fu.done.mutate(i)} remove={(i) => fu.remove.mutate(i)} />
      </Box>

      <Typography variant="h6" sx={{ mb: 1 }}>What they buy most (last 12 months)</Typography>
      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table size="small">
          <TableHead><TableRow><TableCell>Part number</TableCell><TableCell>Name</TableCell><TableCell {...R}>Units</TableCell><TableCell {...R}>Amount</TableCell></TableRow></TableHead>
          <TableBody>
            {p.topProducts.length === 0 && <TableRow><TableCell colSpan={4}>Nothing bought in the last 12 months.</TableCell></TableRow>}
            {p.topProducts.map((t) => (
              <TableRow key={t.productId} hover>
                <TableCell>{t.partNumber}</TableCell><TableCell>{t.name}</TableCell>
                <TableCell {...R}>{t.qty}</TableCell><TableCell {...R}>{inr(t.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 1 }}>Recent bills</Typography>
      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table size="small">
          <TableHead>
            <TableRow><TableCell>Bill</TableCell><TableCell>Date</TableCell><TableCell {...R}>Total</TableCell><TableCell {...R}>Due</TableCell><TableCell>Status</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {p.recentBills.map((b) => (
              <TableRow key={b.id} hover sx={{ opacity: b.status === 'CANCELLED' ? 0.5 : 1 }}>
                <TableCell>{b.invoiceNo}</TableCell><TableCell>{fmtDate(b.date)}</TableCell>
                <TableCell {...R}>{inr(b.total)}</TableCell>
                <TableCell {...R} sx={{ color: b.due > 0 && b.status === 'ACTIVE' ? 'error.main' : undefined }}>
                  {b.status === 'ACTIVE' && b.due > 0 ? inr(b.due) : '–'}
                </TableCell>
                <TableCell>{b.status === 'CANCELLED' ? 'Cancelled' : b.due > 0 ? 'Unpaid' : 'Paid'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 1 }}>Recent payments</Typography>
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead><TableRow><TableCell>Date</TableCell><TableCell>Method</TableCell><TableCell>Reference</TableCell><TableCell {...R}>Amount</TableCell></TableRow></TableHead>
          <TableBody>
            {p.recentPayments.length === 0 && <TableRow><TableCell colSpan={4}>No payments yet.</TableCell></TableRow>}
            {p.recentPayments.map((r, i) => (
              <TableRow key={i} hover>
                <TableCell>{fmtDate(r.date)}</TableCell><TableCell>{r.method}</TableCell>
                <TableCell>{r.reference ?? ''}</TableCell><TableCell {...R}>{inr(r.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  )
}
