import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
  Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import { api, errorMessage } from '../../api/client'
import PrintIcon from '@mui/icons-material/Print'
import { inr, type Customer, type LedgerResponse, type ShopSettings } from '../../api/types'
import { printAs } from '../../utils/printTitle'
import PrintableStatement from './PrintableStatement'

export default function LedgerDialog({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [showCancelled, setShowCancelled] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ['ledger', customer.id, from, to, showCancelled],
    queryFn: async () =>
      (await api.get<LedgerResponse>(`/customers/${customer.id}/ledger`, {
        params: { from: from || undefined, to: to || undefined, hideCancelled: !showCancelled },
      })).data,
  })

  // printed / PDF copy: fetched without cancelled bills and reversed receipts, for the chosen dates
  const [printData, setPrintData] = useState<LedgerResponse | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [printError, setPrintError] = useState('')
  const shop = useQuery({
    queryKey: ['shop-print'],
    queryFn: async () => (await api.get<ShopSettings>('/shop')).data,
  })

  const startPrint = async () => {
    setPreparing(true); setPrintError('')
    try {
      const r = await api.get<LedgerResponse>(`/customers/${customer.id}/ledger`, {
        params: { from: from || undefined, to: to || undefined, hideCancelled: true },
      })
      setPrintData(r.data)
    } catch (e) {
      setPrintError(errorMessage(e))
    } finally {
      setPreparing(false)
    }
  }

  useEffect(() => {
    if (!printData) return
    const t = setTimeout(() => {
      const safe = customer.name.replace(/[^A-Za-z0-9]+/g, '').slice(0, 12)
      void printAs(`Statement_${safe}_${from || 'start'}_${to || new Date().toISOString().slice(0, 10)}`)
        .then(() => setPrintData(null))
    }, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printData])

  const owes = (data?.closingBalance ?? 0) > 0
  const advance = (data?.closingBalance ?? 0) < 0

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Statement: {customer.name}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', gap: 2, mb: 2, mt: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField size="small" type="date" label="From" value={from}
            onChange={(e) => setFrom(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField size="small" type="date" label="To" value={to}
            onChange={(e) => setTo(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <FormControlLabel label="Show cancelled items"
            control={<Checkbox checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />} />
          <Button variant="contained" startIcon={<PrintIcon />} onClick={startPrint}
            disabled={preparing || !shop.data}>
            {preparing ? 'Preparing…' : 'Download PDF / Print'}
          </Button>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
          The PDF/print uses the From and To dates above (leave empty for everything) and always leaves out cancelled bills.
          In the print window choose "Save as PDF" to download.
        </Typography>
        {printError && <Alert severity="error" sx={{ mb: 1 }}>{printError}</Alert>}
        {isLoading && <CircularProgress />}
        {error && <Alert severity="error">{errorMessage(error)}</Alert>}
        {data && (
          <>
            <Typography sx={{ mb: 1 }}>
              Opening {inr(data.openingBalance)} · Billed {inr(data.totalDebit)} · Received/credited {inr(data.totalCredit)}
            </Typography>
            <Alert severity={owes ? 'warning' : advance ? 'info' : 'success'} sx={{ mb: 2 }}>
              {owes && `Customer owes you ${inr(data.closingBalance)}`}
              {advance && `You owe the customer ${inr(-data.closingBalance)} (advance paid)`}
              {!owes && !advance && 'Nothing outstanding'}
            </Alert>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Reference</TableCell>
                  <TableCell>Details</TableCell>
                  <TableCell align="right">Debit</TableCell>
                  <TableCell align="right">Credit</TableCell>
                  <TableCell align="right">Balance</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell colSpan={6}><b>Opening balance{from ? ` (before ${from})` : ''}</b></TableCell>
                  <TableCell align="right"><b>{inr(data.openingBalance)}</b></TableCell>
                </TableRow>
                {data.entries.map((e, i) => (
                  <TableRow key={i}>
                    <TableCell>{e.date}</TableCell>
                    <TableCell>{e.type}</TableCell>
                    <TableCell>{e.reference}</TableCell>
                    <TableCell>{e.description}</TableCell>
                    <TableCell align="right">{e.debit ? inr(e.debit) : ''}</TableCell>
                    <TableCell align="right">{e.credit ? inr(e.credit) : ''}</TableCell>
                    <TableCell align="right">{inr(e.balance)}</TableCell>
                  </TableRow>
                ))}
                {data.entries.length === 0 && (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ color: 'text.secondary' }}>
                    No transactions in this period
                  </TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
      {printData && createPortal(
        <div id="print-root">
          <PrintableStatement data={printData} customer={customer} shop={shop.data} from={from} to={to} />
        </div>, document.body)}
    </Dialog>
  )
}