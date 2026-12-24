import type { Customer, LedgerResponse, ShopSettings } from '../../api/types'
import { inr } from '../../api/types'
import { fmtDate } from '../../utils/format'
import PrintLogo from '../../components/PrintLogo'

const TYPE: Record<string, string> = {
  INVOICE: 'Bill', PAYMENT: 'Payment received', CREDIT_NOTE: 'Return', REFUND: 'Refund paid',
}

/** Customer statement on A4: bills, payments received and returns. Cancelled bills / reversed receipts are already left out. */
export default function PrintableStatement({ data, customer, shop, from, to }: {
  data: LedgerResponse; customer: Customer; shop: ShopSettings | undefined; from: string; to: string
}) {
  const period = from || to
    ? `${from ? fmtDate(from) : 'Beginning'} to ${to ? fmtDate(to) : fmtDate(new Date().toISOString().slice(0, 10))}`
    : 'All transactions'
  const bal = (v: number) => (v < 0 ? `${inr(-v)} Cr` : v > 0 ? `${inr(v)} Dr` : inr(0))
  const close = data.closingBalance

  return (
    <div className="a4" style={{ fontSize: 12 }}>
      <style>{'@page { size: A4 portrait; margin: 12mm; } .a4 tr { page-break-inside: avoid; } .a4 thead { display: table-header-group; }'}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
        <div>
          <PrintLogo align="left" />
          <div style={{ fontSize: 20, fontWeight: 700 }}>{shop?.shopName}</div>
          <div style={{ whiteSpace: 'pre-wrap' }}>{shop?.address}{shop?.pincode ? ` - ${shop.pincode}` : ''}</div>
          <div>{[shop?.phone && `Ph: ${shop.phone}`, shop?.gstin && `GSTIN: ${shop.gstin}`].filter(Boolean).join('   |   ')}</div>
        </div>
        <div style={{ border: '2px solid #000', padding: '6px 12px', textAlign: 'center', minWidth: 200 }}>
          <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: 1 }}>STATEMENT OF ACCOUNT</div>
          <div>{period}</div>
        </div>
      </div>

      <div style={{ marginTop: 10 }}>
        <div><b>Customer:</b> {customer.name}</div>
        {customer.address && <div style={{ whiteSpace: 'pre-wrap' }}>{customer.address}</div>}
        <div>{[customer.phone && `Ph: ${customer.phone}`, customer.gstin && `GSTIN: ${customer.gstin}`].filter(Boolean).join('   |   ')}</div>
      </div>

      <table style={{ marginTop: 10 }}>
        <thead>
          <tr>
            <th style={{ width: 70 }}>Date</th><th style={{ width: 90 }}>Type</th><th style={{ width: 100 }}>Reference</th>
            <th>Details</th><th style={{ width: 80 }}>Debit (Bill)</th><th style={{ width: 80 }}>Credit (Paid)</th><th style={{ width: 95 }}>Balance</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={6}><b>Opening balance</b></td>
            <td className="num"><b>{bal(data.openingBalance)}</b></td>
          </tr>
          {data.entries.map((e, i) => (
            <tr key={i}>
              <td>{fmtDate(e.date)}</td>
              <td>{TYPE[e.type] ?? e.type}</td>
              <td>{e.reference}</td>
              <td>{e.description}</td>
              <td className="num">{e.debit ? inr(e.debit) : ''}</td>
              <td className="num">{e.credit ? inr(e.credit) : ''}</td>
              <td className="num">{bal(e.balance)}</td>
            </tr>
          ))}
          {data.entries.length === 0 && (
            <tr><td colSpan={7} className="center">No transactions in this period</td></tr>
          )}
          <tr>
            <td colSpan={4}><b>Total</b></td>
            <td className="num"><b>{inr(data.totalDebit)}</b></td>
            <td className="num"><b>{inr(data.totalCredit)}</b></td>
            <td></td>
          </tr>
        </tbody>
      </table>

      <div style={{ marginTop: 12, fontSize: 14, fontWeight: 700, textAlign: 'right' }}>
        {close > 0 ? `Balance due from you: ${inr(close)}`
          : close < 0 ? `Advance with us (credit): ${inr(-close)}` : 'Nothing outstanding'}
      </div>
      <div style={{ marginTop: 4, textAlign: 'right', fontSize: 11 }}>Dr = amount to be paid by customer, Cr = advance / credit.</div>
    </div>
  )
}
