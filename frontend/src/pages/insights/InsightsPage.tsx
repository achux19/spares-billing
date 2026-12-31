import { useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert, Box, Button, CircularProgress, Link, MenuItem, Paper, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Tabs, TextField, Tooltip, Typography,
} from '@mui/material'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { api, errorMessage } from '../../api/client'
import { useFeatures } from '../../hooks/useFeatures'
import { FollowUpList, useFollowUps } from './FollowUps'
import { inr } from '../../api/types'
import StatCard from '../../components/StatCard'
import RangePicker from '../../components/RangePicker'
import { presets } from '../../utils/dates'
import { downloadCsv } from '../../utils/csv'
import { fmtDate } from '../../utils/format'

// ---------- types (what /api/insights returns) ----------
interface OwingRow {
  customerId: number; name: string; phone: string | null; total: number; d0to30: number; d31to60: number
  d61to90: number; d90plus: number; other: number; oldestDays: number; creditLimit: number; overLimit: boolean
}
interface InactiveRow {
  customerId: number; name: string; phone: string | null; lastPurchase: string; daysAgo: number; bills: number; totalSpend: number
}
interface TopRow { customerId: number; name: string; bills: number; sales: number; profit: number }
interface Crm {
  kpis: { totalDue: number; customersOwing: number; billedThisMonth: number; receivedThisMonth: number; activeCustomers30: number; newCustomersThisMonth: number }
  ageing: { d0to30: number; d31to60: number; d61to90: number; d90plus: number; other: number }
  owing: OwingRow[]; inactive: InactiveRow[]; inactiveDays: number; top: TopRow[]
}
interface LowRow {
  productId: number; partNumber: string; name: string; brand: string | null; stock: number; level: number
  levelFromSales: boolean; sold90: number; daysCover: number | null; suggestedQty: number; rack: string | null
  supplier: string | null; supplierPhone: string | null; supplierId: number | null
}
interface DeadRow { productId: number; partNumber: string; name: string; brand: string | null; stock: number; value: number; lastSold: string | null }
interface FastRow { productId: number; partNumber: string; name: string; unitsSold: number; revenue: number; profit: number; stock: number }
interface StockData {
  kpis: { products: number; outOfStock: number; lowStock: number; valueAtCost: number; valueAtSelling: number; deadCount: number; deadValue: number }
  low: LowRow[]; dead: DeadRow[]; fast: FastRow[]; byCategory: { category: string; products: number; valueAtCost: number }[]
}

const R = { align: 'right' as const }

function Section({ title, hint, action, children }: { title: string; hint?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 1 }}>
        <Box>
          <Typography variant="h6">{title}</Typography>
          {hint && <Typography variant="body2" color="text.secondary">{hint}</Typography>}
        </Box>
        {action}
      </Box>
      {children}
    </Box>
  )
}

function Cards({ children }: { children: React.ReactNode }) {
  return <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)' }, mb: 3 }}>{children}</Box>
}

function Empty({ text }: { text: string }) {
  return <Paper sx={{ p: 2 }}><Typography color="text.secondary">{text}</Typography></Paper>
}

/** wa.me link with a ready message. Indian 10 digit numbers get 91 in front. */
function waLink(phone: string | null, text: string) {
  if (!phone) return null
  let d = phone.replace(/\D/g, '')
  if (d.length === 10) d = '91' + d
  if (d.length < 11) return null
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`
}

function Contact({ phone, text }: { phone: string | null; text: string }) {
  const wa = waLink(phone, text)
  if (!phone) return <Typography variant="body2" color="text.secondary">no phone</Typography>
  return (
    <Box sx={{ display: 'flex', gap: 1.5, whiteSpace: 'nowrap' }}>
      <Link href={`tel:${phone}`} underline="hover">Call</Link>
      {wa && <Link href={wa} target="_blank" rel="noopener" underline="hover">WhatsApp</Link>}
    </Box>
  )
}

function useInsight<T>(path: string, params: Record<string, unknown>) {
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: ['insights', path, params],
    staleTime: 60_000,
    // keep showing the old numbers while new ones load, otherwise the page empties, shrinks and jumps to the top
    placeholderData: keepPreviousData,
    queryFn: async () => (await api.get<T>(`/insights/${path}`, { params })).data,
  })
  const refresh = async () => {
    const r = await api.get<T>(`/insights/${path}`, { params: { ...params, refresh: true } })
    qc.setQueryData(['insights', path, params], r.data)
  }
  return { q, refresh }
}

function State({ q }: { q: { isLoading: boolean; error: unknown } }) {
  if (q.isLoading) return <CircularProgress />
  if (q.error) return <Alert severity="error">{errorMessage(q.error)}</Alert>
  return null
}

// ------------------------------------------------------------------ CUSTOMERS
function AgeBar({ a, total }: { a: Crm['ageing']; total: number }) {
  const parts = [
    { label: '0-30 days', v: a.d0to30, color: '#2e7d32' },
    { label: '31-60 days', v: a.d31to60, color: '#f9a825' },
    { label: '61-90 days', v: a.d61to90, color: '#ef6c00' },
    { label: 'Over 90 days', v: a.d90plus, color: '#c62828' },
    { label: 'Opening / other balance', v: a.other, color: '#757575' },
  ]
  return (
    <Paper sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', height: 22, borderRadius: 1, overflow: 'hidden', bgcolor: 'action.hover' }}>
        {total > 0 && parts.map((p) => (
          <Tooltip key={p.label} title={`${p.label}: ${inr(p.v)}`}>
            <Box sx={{ width: `${(p.v / total) * 100}%`, bgcolor: p.color }} />
          </Tooltip>
        ))}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' }, gap: 2, mt: 2 }}>
        {parts.map((p) => (
          <Box key={p.label} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: p.color, flexShrink: 0 }} />
            <Box>
              <Typography variant="body2" color="text.secondary">{p.label}</Typography>
              <Typography sx={{ fontWeight: 700 }}>{inr(p.v)}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  )
}

function CustomersTab() {
  const [days, setDays] = useState(60)
  const p0 = presets()[3]
  const [from, setFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 90); return d.toISOString().slice(0, 10)
  })
  const [to, setTo] = useState(p0.to)
  const { q, refresh } = useInsight<Crm>('customers', { inactiveDays: days, from, to })
  const fu = useFollowUps()
  const d = q.data

  return (
    <>
      <State q={q} />
      {d && (
        <>
          <Cards>
            <StatCard label="Total to collect" value={inr(d.kpis.totalDue)} hint={`${d.kpis.customersOwing} customers owe on bills`} color="#c62828" />
            <StatCard label="Billed this month" value={inr(d.kpis.billedThisMonth)} />
            <StatCard label="Received this month" value={inr(d.kpis.receivedThisMonth)} color="#2e7d32" />
            <StatCard label="Customers who bought (30 days)" value={String(d.kpis.activeCustomers30)} />
            <StatCard label="New customers this month" value={String(d.kpis.newCustomersThisMonth)} />
          </Cards>

          <Section title="Reminders" hint="Calls and follow-ups you noted. Add one from a customer's page (click the name).">
            <FollowUpList rows={fu.q.data ?? []} withCustomer done={(i) => fu.done.mutate(i)} remove={(i) => fu.remove.mutate(i)} />
          </Section>

          <Section title="Money to collect, by age of bill" hint="Unpaid amount on bills, by how old the bill is"
            action={<Button size="small" onClick={() => void refresh()}>Refresh</Button>}>
            <AgeBar a={d.ageing} total={d.kpis.totalDue} />
          </Section>

          <Section title="Customers who owe you" hint="Biggest balance first. Same balance as the customer statement. 'Opening / other' is money owed that is not on an open bill, such as an opening balance."
            action={d.owing.length > 0 && (
              <Button size="small" onClick={() => downloadCsv('customers-to-collect.csv',
                ['Customer', 'Phone', 'Total due', '0-30', '31-60', '61-90', 'Over 90', 'Opening/other', 'Oldest bill (days)', 'Credit limit'],
                d.owing.map((r) => [r.name, r.phone, r.total, r.d0to30, r.d31to60, r.d61to90, r.d90plus, r.other, r.oldestDays, r.creditLimit]))}>
                Download CSV
              </Button>)}>
            {d.owing.length === 0 ? <Empty text="No unpaid bills." /> : (
              <TableContainer component={Paper}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Customer</TableCell><TableCell {...R}>Total due</TableCell><TableCell {...R}>0-30</TableCell>
                      <TableCell {...R}>31-60</TableCell><TableCell {...R}>61-90</TableCell><TableCell {...R}>Over 90</TableCell><TableCell {...R}>Opening / other</TableCell>
                      <TableCell {...R}>Oldest bill</TableCell><TableCell>Remind</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.owing.map((r) => (
                      <TableRow key={r.customerId} hover>
                        <TableCell>
                          <Link component={RouterLink} to={`/customers/${r.customerId}/profile`} underline="hover">{r.name}</Link>
                          {r.overLimit && <Typography variant="caption" color="error" sx={{ display: 'block' }}>Over credit limit ({inr(r.creditLimit)})</Typography>}
                        </TableCell>
                        <TableCell {...R}><b>{inr(r.total)}</b></TableCell>
                        <TableCell {...R}>{r.d0to30 ? inr(r.d0to30) : '–'}</TableCell>
                        <TableCell {...R}>{r.d31to60 ? inr(r.d31to60) : '–'}</TableCell>
                        <TableCell {...R}>{r.d61to90 ? inr(r.d61to90) : '–'}</TableCell>
                        <TableCell {...R} sx={{ color: r.d90plus ? 'error.main' : undefined }}>{r.d90plus ? inr(r.d90plus) : '–'}</TableCell>
                        <TableCell {...R}>{r.other ? inr(r.other) : '–'}</TableCell>
                        <TableCell {...R}>{r.oldestDays ? `${r.oldestDays} days` : '–'}</TableCell>
                        <TableCell>
                          <Contact phone={r.phone}
                            text={`Hello ${r.name}, this is a gentle reminder that ${inr(r.total)} is pending with us. Kindly arrange the payment. Thank you.`} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Section>

          <Section title="Customers who stopped buying" hint="Regular customers with no bill for a while. A phone call can bring them back."
            action={
              <TextField select size="small" label="No bill for" value={days} onChange={(e) => setDays(Number(e.target.value))} sx={{ minWidth: 150 }}>
                {[30, 45, 60, 90, 120, 180].map((n) => <MenuItem key={n} value={n}>{n} days</MenuItem>)}
              </TextField>}>
            {d.inactive.length === 0 ? <Empty text="Nobody has been away that long." /> : (
              <TableContainer component={Paper}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Customer</TableCell><TableCell>Last bill</TableCell><TableCell {...R}>Days ago</TableCell>
                      <TableCell {...R}>Bills so far</TableCell><TableCell {...R}>Total bought</TableCell><TableCell>Contact</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.inactive.map((r) => (
                      <TableRow key={r.customerId} hover>
                        <TableCell><Link component={RouterLink} to={`/customers/${r.customerId}/profile`} underline="hover">{r.name}</Link></TableCell>
                        <TableCell>{fmtDate(r.lastPurchase)}</TableCell>
                        <TableCell {...R}>{r.daysAgo}</TableCell>
                        <TableCell {...R}>{r.bills}</TableCell>
                        <TableCell {...R}>{inr(r.totalSpend)}</TableCell>
                        <TableCell>
                          <Contact phone={r.phone}
                            text={`Hello ${r.name}, it has been a while since your last visit. Do you need any spare parts? We would be happy to help.`} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Section>

          <Section title="Top customers" hint="After returns. Walk-in bills are not included. Profit = selling price minus cost price.">
            <Box sx={{ mb: 1.5 }}>
              <RangePicker from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t) }} />
            </Box>
            {d.top.length === 0 ? <Empty text="No bills with a customer in this period." /> : (
              <TableContainer component={Paper}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>#</TableCell><TableCell>Customer</TableCell><TableCell {...R}>Bills</TableCell>
                      <TableCell {...R}>Sales</TableCell><TableCell {...R}>Profit</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.top.map((r, i) => (
                      <TableRow key={r.customerId} hover>
                        <TableCell>{i + 1}</TableCell><TableCell><Link component={RouterLink} to={`/customers/${r.customerId}/profile`} underline="hover">{r.name}</Link></TableCell><TableCell {...R}>{r.bills}</TableCell>
                        <TableCell {...R}>{inr(r.sales)}</TableCell><TableCell {...R}>{inr(r.profit)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Section>
        </>
      )}
    </>
  )
}

// ------------------------------------------------------------------ STOCK
function LowTable({ rows }: { rows: LowRow[] }) {
  return (
    <TableContainer component={Paper}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Part number</TableCell><TableCell>Name</TableCell><TableCell {...R}>In stock</TableCell>
            <TableCell {...R}>Minimum</TableCell><TableCell {...R}>Sold (90 days)</TableCell>
            <TableCell {...R}>Days left</TableCell><TableCell {...R}>Suggested buy</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.productId} hover>
              <TableCell>{r.partNumber}</TableCell>
              <TableCell>{r.name}{r.brand ? ` · ${r.brand}` : ''}</TableCell>
              <TableCell {...R} sx={{ color: r.stock <= 0 ? 'error.main' : undefined, fontWeight: 700 }}>{r.stock}</TableCell>
              <TableCell {...R}>{r.level}{r.levelFromSales ? ' *' : ''}</TableCell>
              <TableCell {...R}>{r.sold90}</TableCell>
              <TableCell {...R}>{r.daysCover ?? '–'}</TableCell>
              <TableCell {...R}><b>{r.suggestedQty}</b></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function StockTab() {
  const { q, refresh } = useInsight<StockData>('stock', {})
  const [bySupplier, setBySupplier] = useState(true)
  const [enqError, setEnqError] = useState('')
  const [creating, setCreating] = useState<string | null>(null)
  const nav = useNavigate()
  const { has } = useFeatures()
  const d = q.data

  const createEnquiry = async (name: string, supplierId: number, rows: LowRow[]) => {
    setCreating(name); setEnqError('')
    try {
      const r = await api.post<{ id: number }>('/enquiries', {
        supplierId, supplierName: name, notes: 'From the low stock list',
        items: rows.slice(0, 300).map((x) => ({
          productId: x.productId, partNumber: x.partNumber, description: x.name, quantity: Math.max(x.suggestedQty, 1), unit: 'NOS',
        })),
      })
      nav(`/enquiries/${r.data.id}/edit`)
    } catch (e) {
      setEnqError(errorMessage(e))
    } finally {
      setCreating(null)
    }
  }

  // group the buy list by the supplier the part was last bought from
  const groups = new Map<string, { phone: string | null; supplierId: number | null; rows: LowRow[] }>()
  for (const r of d?.low ?? []) {
    const key = r.supplier ?? 'No supplier on record'
    const g = groups.get(key) ?? { phone: r.supplierPhone, supplierId: r.supplierId, rows: [] }
    g.rows.push(r)
    groups.set(key, g)
  }
  const supplierMessage = (name: string, rows: LowRow[]) =>
    `Hello ${name}, please quote and send:\n` +
    rows.slice(0, 40).map((r) => `${r.partNumber} ${r.name} - ${r.suggestedQty} nos`).join('\n')

  return (
    <>
      <State q={q} />
      {d && (
        <>
          <Cards>
            <StatCard label="Stock value (at cost)" value={inr(d.kpis.valueAtCost)} hint={`Selling value ${inr(d.kpis.valueAtSelling)}`} />
            <StatCard label="Items running low" value={String(d.kpis.lowStock)} color="#ef6c00" hint="Need to be bought" />
            <StatCard label="Out of stock" value={String(d.kpis.outOfStock)} color="#c62828" hint={`of ${d.kpis.products} items`} />
            <StatCard label="Dead stock value" value={inr(d.kpis.deadValue)} color="#c62828" hint={`${d.kpis.deadCount} items, no sale in 90 days`} />
          </Cards>

          <Section title="Buy these soon"
            hint="Stock is at or below the minimum. The minimum is the 'Min stock' on the product; if that is 0, about 15 days of the last 90 days' sales is used (items sold 3 times or more)."
            action={
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button size="small" onClick={() => void refresh()}>Refresh</Button>
                {d.low.length > 0 && (
                  <Button size="small" onClick={() => downloadCsv('buy-list.csv',
                    ['Supplier (last bought from)', 'Part number', 'Name', 'Brand', 'In stock', 'Minimum', 'Sold in 90 days', 'Days of stock left', 'Suggested buy', 'Rack'],
                    d.low.map((r) => [r.supplier, r.partNumber, r.name, r.brand, r.stock, r.level, r.sold90, r.daysCover, r.suggestedQty, r.rack]))}>
                    Download buy list
                  </Button>)}
              </Box>}>
            {d.low.length === 0 ? <Empty text="Nothing is running low." /> : (
              <>
                <Box sx={{ mb: 1 }}>
                  <Button size="small" variant={bySupplier ? 'contained' : 'outlined'} onClick={() => setBySupplier(true)} sx={{ mr: 1 }}>
                    Group by supplier
                  </Button>
                  <Button size="small" variant={bySupplier ? 'outlined' : 'contained'} onClick={() => setBySupplier(false)}>
                    One list
                  </Button>
                </Box>
                {enqError && <Alert severity="error" sx={{ mb: 1 }}>{enqError}</Alert>}
                {bySupplier ? (
                  [...groups.entries()].map(([name, g]) => {
                    const wa = g.phone ? waLink(g.phone, supplierMessage(name, g.rows)) : null
                    return (
                      <Box key={name} sx={{ mb: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                          <Typography sx={{ fontWeight: 700 }}>{name} <Typography component="span" color="text.secondary">({g.rows.length} items)</Typography></Typography>
                          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                            {has('PURCHASES') && g.supplierId != null && (
                              <Button size="small" disabled={creating === name} onClick={() => void createEnquiry(name, g.supplierId!, g.rows)}>
                                {creating === name ? 'Creating…' : 'Create enquiry'}
                              </Button>
                            )}
                            {wa && <Link href={wa} target="_blank" rel="noopener" underline="hover">Send list on WhatsApp</Link>}
                          </Box>
                        </Box>
                        <LowTable rows={g.rows} />
                      </Box>
                    )
                  })
                ) : <LowTable rows={d.low} />}
                <Typography variant="caption" color="text.secondary" sx={{ pt: 1, display: 'block' }}>
                  * minimum worked out from sales. Set "Min stock" on the product to use your own number.
                  Supplier = the supplier you last bought the part from.
                  {d.kpis.lowStock > d.low.length && ` Showing the ${d.low.length} most urgent.`}
                </Typography>
              </>
            )}
          </Section>

          <Section title="Fast moving parts" hint="Most units sold in the last 90 days, after returns">
            {d.fast.length === 0 ? <Empty text="No sales in the last 90 days." /> : (
              <TableContainer component={Paper}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Part number</TableCell><TableCell>Name</TableCell><TableCell {...R}>Units sold</TableCell>
                      <TableCell {...R}>Sales</TableCell><TableCell {...R}>Profit</TableCell><TableCell {...R}>In stock</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.fast.map((r) => (
                      <TableRow key={r.productId} hover>
                        <TableCell>{r.partNumber}</TableCell><TableCell>{r.name}</TableCell><TableCell {...R}>{r.unitsSold}</TableCell>
                        <TableCell {...R}>{inr(r.revenue)}</TableCell><TableCell {...R}>{inr(r.profit)}</TableCell>
                        <TableCell {...R}>{r.stock}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Section>

          <Section title="Dead stock" hint="In stock but not sold for 90 days. This money is tied up: consider a discount or return to supplier."
            action={d.dead.length > 0 && (
              <Button size="small" onClick={() => downloadCsv('dead-stock.csv',
                ['Part number', 'Name', 'Brand', 'In stock', 'Value at cost', 'Last sold'],
                d.dead.map((r) => [r.partNumber, r.name, r.brand, r.stock, r.value, r.lastSold]))}>Download CSV</Button>)}>
            {d.dead.length === 0 ? <Empty text="No dead stock. Good." /> : (
              <TableContainer component={Paper}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Part number</TableCell><TableCell>Name</TableCell><TableCell {...R}>In stock</TableCell>
                      <TableCell {...R}>Value (cost)</TableCell><TableCell>Last sold</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.dead.map((r) => (
                      <TableRow key={r.productId} hover>
                        <TableCell>{r.partNumber}</TableCell>
                        <TableCell>{r.name}{r.brand ? ` · ${r.brand}` : ''}</TableCell>
                        <TableCell {...R}>{r.stock}</TableCell><TableCell {...R}>{inr(r.value)}</TableCell>
                        <TableCell>{r.lastSold ? fmtDate(r.lastSold) : 'Never'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Section>

          <Section title="Stock value by category" hint="Where your money is in the shelves">
            <TableContainer component={Paper}>
              <Table size="small">
                <TableHead>
                  <TableRow><TableCell>Category</TableCell><TableCell {...R}>Items</TableCell><TableCell {...R}>Value (cost)</TableCell></TableRow>
                </TableHead>
                <TableBody>
                  {d.byCategory.map((r) => (
                    <TableRow key={r.category} hover>
                      <TableCell>{r.category}</TableCell><TableCell {...R}>{r.products}</TableCell>
                      <TableCell {...R}>{inr(r.valueAtCost)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Section>
        </>
      )}
    </>
  )
}

export default function InsightsPage() {
  const [tab, setTab] = useState(0)
  return (
    <>
      <Typography variant="h5" sx={{ mb: 2 }}>Insights</Typography>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Customers" />
        <Tab label="Stock" />
      </Tabs>
      {tab === 0 && <CustomersTab />}
      {tab === 1 && <StockTab />}
    </>
  )
}
