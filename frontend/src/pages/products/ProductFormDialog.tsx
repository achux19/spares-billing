import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, TextField, Typography,
} from '@mui/material'
import { api, errorMessage } from '../../api/client'
import { inr, type NameItem, type Product } from '../../api/types'
import { useFeatures } from '../../hooks/useFeatures'
import PartPhotos from '../../components/PartPhotos'
import { uploadPhoto } from '../../utils/ImageResize'

interface Props {
  product: Product | null // null = create
  brands: NameItem[]
  categories: NameItem[]
  onClose: () => void
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
const str = (n: number) => String(r2(n))

// Supplier discount shown for an existing part = how far the cost is below the list price
const discountOf = (p: Product | null) =>
  p && p.listPrice != null && p.listPrice > 0 && p.purchasePrice != null
    ? str((1 - p.purchasePrice / p.listPrice) * 100)
    : ''

const makeInitial = (p: Product | null) => ({
  partNumber: p?.partNumber ?? '',
  name: p?.name ?? '',
  brandId: p?.brandId?.toString() ?? '',
  categoryId: p?.categoryId?.toString() ?? '',
  vehicleCompatibility: p?.vehicleCompatibility ?? '',
  hsnCode: (p?.hsnCode ?? '').replace(/\D/g, ''),
  gstRate: p?.gstRate?.toString() ?? '18',
  listPrice: p?.listPrice?.toString() ?? '',
  unit: p?.unit ?? 'NOS',
  discount: discountOf(p),
  mrp: p?.mrp?.toString() ?? '',
  purchasePrice: p?.purchasePrice?.toString() ?? '',
  sellingPrice: p?.sellingPrice?.toString() ?? '',
  minStock: p?.minStock?.toString() ?? '0',
  rackLocation: p?.rackLocation ?? '',
  openingStock: '0',
})
type Form = ReturnType<typeof makeInitial>
type Field = keyof Form
type Errors = Partial<Record<Field, string>>

const FIELDS = Object.keys(makeInitial(null)) as Field[]

// For server messages that do not name a field, guess the box from the words used.
// Order matters: more specific phrases first.
const KEYWORDS: [RegExp, Field][] = [
  [/list price/i, 'listPrice'],
  [/selling price/i, 'sellingPrice'],
  [/purchase price/i, 'purchasePrice'],
  [/part number/i, 'partNumber'],
  [/mrp/i, 'mrp'],
  [/brand/i, 'brandId'],
  [/category/i, 'categoryId'],
  [/hsn/i, 'hsnCode'],
  [/gst/i, 'gstRate'],
  [/opening stock/i, 'openingStock'],
  [/minimum stock|min stock/i, 'minStock'],
  [/rack/i, 'rackLocation'],
]

// Splits "partNumber: must not be blank; mrp: must be at least 0" into per-field messages.
function splitServerMessage(msg: string): { errors: Errors; general: string[] } {
  const errors: Errors = {}
  const general: string[] = []
  for (const raw of msg.split(';')) {
    const part = raw.trim()
    if (!part) continue
    const m = /^(\w+):\s*(.*)$/.exec(part)
    if (m && (FIELDS as string[]).includes(m[1])) {
      errors[m[1] as Field] = m[2]
      continue
    }
    const hit = KEYWORDS.find(([re]) => re.test(part))
    if (hit) errors[hit[1]] = part
    else general.push(part)
  }
  return { errors, general }
}

function validate(f: Form, isEdit: boolean): Errors {
  const e: Errors = {}
  if (!f.partNumber.trim()) e.partNumber = 'Part number is required'
  if (!f.name.trim()) e.name = 'Name is required'

  const money = (k: 'mrp' | 'purchasePrice' | 'sellingPrice', label: string) => {
    if (f[k] === '') e[k] = `${label} is required`
    else if (isNaN(Number(f[k])) || Number(f[k]) < 0) e[k] = `${label} must be 0 or more`
  }
  money('mrp', 'MRP')
  money('purchasePrice', 'Purchase price')
  money('sellingPrice', 'Selling price')

  if (!e.mrp && !e.sellingPrice && Number(f.sellingPrice) > Number(f.mrp))
    e.sellingPrice = 'Selling price cannot be higher than MRP'

  if (f.listPrice !== '' && (isNaN(Number(f.listPrice)) || Number(f.listPrice) <= 0))
    e.listPrice = 'List price must be more than 0'
  else if (f.listPrice !== '' && !/^\d+(\.\d{1,3})?$/.test(f.listPrice.trim()))
    e.listPrice = 'List price can have at most 3 digits after the point'
  if (f.discount !== '' && (isNaN(Number(f.discount)) || Number(f.discount) < 0 || Number(f.discount) > 100))
    e.discount = 'Discount must be 0 to 100. Is the purchase price higher than the list price?'

  if (f.hsnCode !== '' && !/^\d{4,8}$/.test(f.hsnCode)) e.hsnCode = 'HSN must be 4 to 8 digits, numbers only'

  if (f.gstRate === '' || isNaN(Number(f.gstRate)) || Number(f.gstRate) < 0 || Number(f.gstRate) > 40)
    e.gstRate = 'GST must be between 0 and 40'

  if (f.minStock !== '' && (!Number.isInteger(Number(f.minStock)) || Number(f.minStock) < 0))
    e.minStock = 'Enter a whole number, 0 or more'
  if (!isEdit && f.openingStock !== '' && (!Number.isInteger(Number(f.openingStock)) || Number(f.openingStock) < 0))
    e.openingStock = 'Enter a whole number, 0 or more'
  return e
}

export default function ProductFormDialog({ product, brands, categories, onClose }: Props) {
  const qc = useQueryClient()
  const { has } = useFeatures()
  const isEdit = product !== null
  const [showWeb, setShowWeb] = useState<boolean>(product?.showOnWebsite ?? true)
  const [f, setF] = useState<Form>(() => makeInitial(product))
  const [errors, setErrors] = useState<Errors>({})
  const [general, setGeneral] = useState<string[]>([])
  // photos picked while adding a NEW part: uploaded right after the part is saved
  const [newPhotos, setNewPhotos] = useState<File[]>([])
  const [photoWarn, setPhotoWarn] = useState('')
  const photoInput = useRef<HTMLInputElement>(null)

  // Part-number check: runs when you leave the box (or change the brand)
  const [partWarn, setPartWarn] = useState('')
  const checkPart = async (pn: string, brandId: string) => {
    const v = pn.trim()
    if (!v) { setPartWarn(''); return }
    try {
      const { data } = await api.get<{ duplicate: boolean; otherBrand: boolean; otherBrandName: string | null }>(
        '/products/check-part', { params: { partNumber: v, brandId: brandId || undefined, excludeId: product?.id } })
      setErrors((cur) => ({ ...cur, partNumber: data.duplicate ? `Part ${v} is already added` : undefined }))
      setPartWarn(!data.duplicate && data.otherBrand
        ? `Note: ${v} also exists under ${data.otherBrandName}. Fine if this is a different brand.` : '')
    } catch { /* the server still refuses a duplicate on Save */ }
  }

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value
    if (k === 'hsnCode') value = value.replace(/\D/g, '').slice(0, 8) // "8421.23.00" becomes 84212300

    const next: Form = { ...f, [k]: value }

    // list price x (1 - discount) = purchase price, list price x (1 + GST) = selling price
    const list = Number(next.listPrice)
    if (next.listPrice !== '' && list > 0) {
      if (k === 'listPrice' || k === 'discount')
        next.purchasePrice = str(list * (1 - (Number(next.discount) || 0) / 100))
      if (k === 'listPrice' || k === 'gstRate')
        next.sellingPrice = str(list * (1 + (Number(next.gstRate) || 0) / 100))
    }
    // typing the purchase price yourself moves the discount instead (the list price stays)
    if (k === 'purchasePrice' && next.listPrice !== '' && list > 0 && value !== '' && !isNaN(Number(value)))
      next.discount = str((1 - Number(value) / list) * 100)

    // Typing the selling price (GST included) works the other boxes out:
    //  - the list price = selling price without GST (the purchase price stays, so the discount moves instead)
    //  - the MRP is set to the selling price. You can still change the MRP yourself afterwards, any time.
    if (k === 'sellingPrice') {
      const sell = Number(value)
      if (value !== '' && sell > 0) {
        const listNow = Math.round((sell * 100 / (100 + (Number(next.gstRate) || 0))) * 1000) / 1000
        next.listPrice = String(listNow)
        // the supplier discount stays exactly as entered; the purchase price follows the new list price
        if (next.discount !== '' && !isNaN(Number(next.discount)))
          next.purchasePrice = str(listNow * (1 - Number(next.discount) / 100))
        else if (next.purchasePrice !== '' && listNow > 0 && !isNaN(Number(next.purchasePrice)))
          next.discount = str((1 - Number(next.purchasePrice) / listNow) * 100)
      }
    }
    // whenever the selling price changes (typed, or worked out from the list price / GST), the MRP follows it
    if (k === 'sellingPrice' || k === 'listPrice' || k === 'gstRate') {
      if ((next.sellingPrice !== '' && next.listPrice !== '') || k === 'sellingPrice') next.mrp = next.sellingPrice
    }

    setF(next)
    setErrors({
      ...errors, [k]: undefined,
      ...(k === 'listPrice' || k === 'discount' ? { purchasePrice: undefined } : {}),
      ...(k === 'purchasePrice' ? { discount: undefined } : {}),
    })
  }

  // Props shared by every box: value, change handler, red border and message underneath
  const field = (k: Field, hint?: string) => ({
    value: f[k],
    onChange: set(k),
    error: !!errors[k],
    helperText: errors[k] ?? hint,
  })

  // Same, for dropdowns: shows "None" instead of a blank box
  const dropdown = (k: Field) => ({
    ...field(k),
    select: true as const,
    slotProps: { select: { displayEmpty: true }, inputLabel: { shrink: true } },
  })

  const sellingBeforeGst =
    f.sellingPrice !== '' && !isNaN(Number(f.sellingPrice))
      ? `Price before GST: ${inr(r2((Number(f.sellingPrice) * 100) / (100 + (Number(f.gstRate) || 0))))}`
      : 'GST included. Billing takes the GST out of this price'

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        partNumber: f.partNumber.trim(),
        name: f.name.trim(),
        brandId: f.brandId ? Number(f.brandId) : null,
        categoryId: f.categoryId ? Number(f.categoryId) : null,
        vehicleCompatibility: f.vehicleCompatibility.trim() || null,
        hsnCode: f.hsnCode.replace(/\D/g, '') || null,
        gstRate: Number(f.gstRate),
        mrp: Number(f.mrp),
        purchasePrice: Number(f.purchasePrice),
        sellingPrice: Number(f.sellingPrice),
        listPrice: f.listPrice === '' ? null : Number(f.listPrice),
        unit: f.unit,
        showOnWebsite: showWeb,
        minStock: Number(f.minStock) || 0,
        rackLocation: f.rackLocation.trim() || null,
        openingStock: isEdit ? null : Number(f.openingStock) || 0,
      }
      if (isEdit) return api.put(`/products/${product!.id}`, body)
      const created = await api.post<{ id: number }>('/products', body)
      // the part is saved; now its photos. A failed photo must not hide that the part was saved.
      const failed: string[] = []
      for (const file of newPhotos.slice(0, 5)) {
        try {
          await uploadPhoto(`/product-images?productId=${created.data.id}`, file, (u, form) => api.post(u, form))
        } catch (e) {
          failed.push(`${file.name}: ${e instanceof Error && !('response' in e) ? e.message : errorMessage(e)}`)
        }
      }
      return { ...created, failedPhotos: failed }
    },
    onSuccess: (res) => {
      const failed = (res as { failedPhotos?: string[] }).failedPhotos ?? []
      if (failed.length > 0) {
        setPhotoWarn(`The part is saved, but ${failed.length} photo(s) did not upload: ${failed.join('; ')}. Open the part and add them again.`)
        qc.invalidateQueries({ queryKey: ['products'] })
        return
      }
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['product-prices'] })
      qc.invalidateQueries({ queryKey: ['product-live'] }) // unfinished bills, purchases and quotations pick up the new values
      onClose()
    },
    onError: (e) => {
      const { errors: fieldErrors, general: rest } = splitServerMessage(errorMessage(e))
      setErrors(fieldErrors)
      setGeneral(rest)
    },
  })

  const submit = () => {
    setGeneral([])
    const found = validate(f, isEdit)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    save.mutate()
  }

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{isEdit ? `Edit ${product!.partNumber}` : 'Add product'}</DialogTitle>
      <DialogContent>
        {general.length > 0 && <Alert severity="error" sx={{ mb: 2 }}>{general.join('. ')}</Alert>}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 1 }}>
          <TextField label="Part number" autoFocus required {...field('partNumber', partWarn || undefined)}
            onBlur={() => checkPart(f.partNumber, f.brandId)} />
          <TextField label="Name" required {...field('name')} />
          <TextField label="Brand" {...dropdown('brandId')}
            onChange={(e) => { set('brandId')(e as React.ChangeEvent<HTMLInputElement>); checkPart(f.partNumber, e.target.value) }}>
            <MenuItem value="">None</MenuItem>
            {brands.map((b) => <MenuItem key={b.id} value={b.id.toString()}>{b.name}</MenuItem>)}
          </TextField>
          <TextField label="Category" {...dropdown('categoryId')}>
            <MenuItem value="">None</MenuItem>
            {categories.map((c) => <MenuItem key={c.id} value={c.id.toString()}>{c.name}</MenuItem>)}
          </TextField>
          <TextField label="Vehicle compatibility" sx={{ gridColumn: { sm: '1 / -1' } }}
            {...field('vehicleCompatibility', 'e.g. Maruti Swift 2012-2018, Dzire 2012-2017')} />
          <TextField label="HSN code" {...field('hsnCode', 'Numbers only, 4 to 8 digits')} />
          <TextField label="GST %" type="number" required {...field('gstRate')} />

          <Typography variant="caption" color="text.secondary" sx={{ gridColumn: { sm: '1 / -1' }, mt: 1 }}>
            Type the list price (from the supplier's price list, before GST) and your discount. The purchase price,
            selling price and MRP fill in by themselves. You can still change any box afterwards.
          </Typography>
          <TextField label="List price (before GST)" type="number" slotProps={{ htmlInput: { step: '0.001' } }}
            {...field('listPrice', 'Optional. Up to 3 digits after the point')} />
          <TextField label="Supplier discount %" type="number" {...field('discount', 'Your discount from the list price')} />
          <TextField label="Purchase price (before GST)" type="number" required
            {...field('purchasePrice', 'What you pay the supplier per piece')} />
          <TextField label="Selling price (GST inclusive)" type="number" required {...field('sellingPrice', sellingBeforeGst)} />
          <TextField label="MRP" type="number" required {...field('mrp')} />
          <TextField label="Minimum stock (alert level)" type="number" {...field('minStock')} />
          <TextField label="Rack location" {...field('rackLocation')} />
          <TextField label="Sold in (unit)" {...field('unit', 'Oil and other liquids: LTR')} select>
            <MenuItem value="NOS">NOS</MenuItem>
            <MenuItem value="LTR">LTR</MenuItem>
          </TextField>
          {has('WEBSITE') && (
            <FormControlLabel sx={{ gridColumn: { sm: '1 / -1' } }}
              control={<Checkbox checked={showWeb} onChange={(e) => setShowWeb(e.target.checked)} />}
              label="Show this part on my customer website" />
          )}
          {has('WEBSITE') && isEdit && product && <PartPhotos productId={product.id} />}
          {has('WEBSITE') && !isEdit && (
            <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Photos (shown on your website)</Typography>
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                {newPhotos.map((file, i) => (
                  <Box key={`${file.name}-${i}`} sx={{ position: 'relative', width: 110 }}>
                    <Box component="img" src={URL.createObjectURL(file)} alt={file.name}
                      sx={{ width: 110, height: 82, objectFit: 'cover', borderRadius: 1, display: 'block' }} />
                    <Button size="small" color="error" onClick={() => setNewPhotos(newPhotos.filter((_, j) => j !== i))}>Remove</Button>
                  </Box>
                ))}
                <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []); e.target.value = ''
                    setNewPhotos([...newPhotos, ...picked].slice(0, 5))
                  }} />
                <Button variant="outlined" disabled={newPhotos.length >= 5 || save.isPending} onClick={() => photoInput.current?.click()}>
                  Add photos
                </Button>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Up to 5. They upload when you press Save. Photos are shrunk automatically.
              </Typography>
            </Box>
          )}
          {photoWarn && <Alert severity="warning" sx={{ gridColumn: { sm: '1 / -1' } }}>{photoWarn}</Alert>}
          {!isEdit && (
            <TextField label="Opening stock" type="number"
              {...field('openingStock', 'Quantity already on the shelf today')} />
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{photoWarn ? 'Close' : 'Cancel'}</Button>
        <Button variant="contained" onClick={submit} disabled={save.isPending || photoWarn !== ''}>
          {save.isPending ? 'Saving…' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
