import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import {
  Alert, Box, Button, Chip, IconButton, Link, MenuItem, Paper, TextField, Tooltip, Typography,
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import { api, errorMessage } from '../../api/client'
import { fmtDate } from '../../utils/format'
import { todayIST } from '../../utils/dates'

export interface FollowUpRow {
  id: number; customerId: number; customerName: string; customerPhone: string | null; note: string; type: string
  dueDate: string; status: string; overdue: boolean
}

const TYPE_LABEL: Record<string, string> = { CALL: 'Call', PAYMENT: 'Payment', OTHER: 'Other' }

export function useFollowUps(customerId?: number) {
  const qc = useQueryClient()
  const key = ['followups', customerId ?? 'open']
  const q = useQuery({
    queryKey: key,
    queryFn: async () =>
      (await api.get<FollowUpRow[]>(customerId ? `/followups/customer/${customerId}` : '/followups')).data,
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ['followups'] })
  const done = useMutation({ mutationFn: (id: number) => api.post(`/followups/${id}/done`), onSuccess: refresh })
  const remove = useMutation({ mutationFn: (id: number) => api.delete(`/followups/${id}`), onSuccess: refresh })
  return { q, done, remove, refresh }
}

/** Add a reminder for one customer. */
export function AddFollowUp({ customerId, onAdded }: { customerId: number; onAdded: () => void }) {
  const [note, setNote] = useState('')
  const [due, setDue] = useState(todayIST())
  const [type, setType] = useState('CALL')
  const [error, setError] = useState('')
  const add = useMutation({
    mutationFn: () => api.post('/followups', { customerId, note: note.trim(), type, dueDate: due }),
    onSuccess: () => { setNote(''); setError(''); onAdded() },
    onError: (e) => setError(errorMessage(e)),
  })
  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField size="small" label="Reminder" value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="Promised to pay on Friday" sx={{ flex: 1, minWidth: 220 }} />
        <TextField size="small" type="date" label="On" value={due} onChange={(e) => setDue(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }} />
        <TextField select size="small" label="Type" value={type} onChange={(e) => setType(e.target.value)} sx={{ minWidth: 110 }}>
          {Object.entries(TYPE_LABEL).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
        <Button variant="contained" disabled={!note.trim() || !due || add.isPending} onClick={() => add.mutate()}>Add</Button>
      </Box>
    </Box>
  )
}

/** The list of reminders. withCustomer = show the customer's name (dashboard); otherwise it is one customer's page. */
export function FollowUpList({ rows, withCustomer, done, remove }: {
  rows: FollowUpRow[]; withCustomer: boolean
  done: (id: number) => void; remove: (id: number) => void
}) {
  if (rows.length === 0) {
    return <Paper sx={{ p: 2 }}><Typography color="text.secondary">No reminders.</Typography></Paper>
  }
  return (
    <Paper>
      {rows.map((f, i) => (
        <Box key={f.id} sx={{
          display: 'flex', gap: 1.5, alignItems: 'center', p: 1.5, flexWrap: 'wrap',
          borderTop: i ? 1 : 0, borderColor: 'divider', opacity: f.status === 'DONE' ? 0.55 : 1,
        }}>
          <Chip size="small" label={f.status === 'DONE' ? 'Done' : f.overdue ? 'Overdue' : fmtDate(f.dueDate)}
            color={f.status === 'DONE' ? 'default' : f.overdue ? 'error' : 'primary'} variant={f.overdue ? 'filled' : 'outlined'} />
          <Box sx={{ flex: 1, minWidth: 200 }}>
            <Typography>
              {withCustomer && (
                <Link component={RouterLink} to={`/customers/${f.customerId}/profile`} underline="hover" sx={{ fontWeight: 700, mr: 1 }}>
                  {f.customerName}
                </Link>
              )}
              {f.note}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {TYPE_LABEL[f.type] ?? f.type} · due {fmtDate(f.dueDate)}
            </Typography>
          </Box>
          {f.customerPhone && f.status === 'OPEN' && <Link href={`tel:${f.customerPhone}`} underline="hover">Call</Link>}
          {f.status === 'OPEN' && <Button size="small" onClick={() => done(f.id)}>Mark done</Button>}
          <Tooltip title="Delete"><IconButton size="small" onClick={() => remove(f.id)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
        </Box>
      ))}
    </Paper>
  )
}
