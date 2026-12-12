import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Alert, Box, Button, Checkbox, Chip, FormControlLabel, Paper, Stack, TextField, Typography,
} from '@mui/material'
import { api, errorMessage } from '../../api/client'
import { inr } from '../../api/types'
import { useLogo } from '../../hooks/useBranding'
import { lines, txt } from '../../site/content'
import type { Site } from '../../site/siteTypes'
import { printAs } from '../../utils/printTitle'

interface Info {
  shopName: string; address: string | null; pincode: string | null; phone: string | null; whatsapp: string | null
  email: string | null; mapUrl: string | null; tagline: string | null; about: string | null; hours: string | null
  serviceText: string | null; commitmentText: string | null; accentColor: string | null; hasLogo: boolean; hasHero: boolean
  content: Record<string, string>
}
interface Cat { id: number; name: string; count: number }
interface Item {
  id: number; partNumber: string; name: string; brand: string | null; category: string | null
  vehicleCompatibility: string | null; unit: string; price: number | null; imageId: number | null
}
interface Data { info: Info; categories: Cat[]; products: Item[]; total: number; truncated: boolean; galleryIds: number[]; hoseOn: boolean }
interface Options { about: boolean; services: boolean; hose: boolean; products: boolean; contact: boolean; prices: boolean; max: number; cats: number[] }

const DEFAULTS: Options = { about: true, services: true, hose: true, products: true, contact: true, prices: false, max: 300, cats: [] }

const contrast = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.6 ? '#111' : '#fff'
}

/** A photo that tells the printer when it has finished loading (data-pending), so nothing is missing on paper. */
function Photo({ src, style }: { src: string; style: React.CSSProperties }) {
  const [url, setUrl] = useState<string | null>(null)
  const [pending, setPending] = useState(true)
  useEffect(() => {
    let live = true
    let obj: string | null = null
    setPending(true)
    api.get<Blob>(src, { responseType: 'blob' })
      .then((r) => { if (live) { obj = URL.createObjectURL(r.data); setUrl(obj) } })
      .catch(() => undefined)
      .finally(() => { if (live) setPending(false) })
    return () => { live = false; if (obj) URL.revokeObjectURL(obj) }
  }, [src])
  return url
    ? <img src={url} alt="" data-photo="done" style={style} />
    : <div data-photo={pending ? 'pending' : 'none'} style={{ ...style, background: '#eee' }} />
}

const INK = '#111111'
const PAPER = '#F1F1ED'
const HEAD_FONT = "Impact, 'Arial Narrow Bold', 'Arial Narrow', Arial, sans-serif"
const EXACT: React.CSSProperties = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }

// page geometry in millimetres (A4 is 210 x 297; the pages are drawn edge to edge, so the printer margin is 0)
const BODY_MM = 250, ROW_MM = 60, HEAD_MM = 15

type Node = { kind: 'head'; cat: string; cont: boolean } | { kind: 'row'; items: Item[] }

function Page({ n, info, accent, title, dark, children }: {
  n: number; info: Info; accent: string; title: string; dark?: boolean; children: React.ReactNode
}) {
  const address = [info.address, info.pincode].filter(Boolean).join(' - ')
  return (
    <div className="cat-page" style={{ width: '210mm', height: '296mm', position: 'relative', overflow: 'hidden', boxSizing: 'border-box',
      background: dark ? INK : PAPER, color: dark ? '#fff' : INK, breakAfter: 'page', pageBreakAfter: 'always', ...EXACT }}>
      {/* top band: shop name on black, page title on a yellow slant */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '16mm', background: INK, ...EXACT }}>
        <div style={{ position: 'absolute', left: '12mm', top: 0, height: '16mm', lineHeight: '16mm', color: '#fff', fontFamily: HEAD_FONT, fontSize: 17, letterSpacing: 1.2, textTransform: 'uppercase' }}>
          {info.shopName}
        </div>
        <div style={{ position: 'absolute', right: 0, top: 0, height: '16mm', width: '78mm', background: accent, clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 0 100%)',
          color: contrast(accent), fontFamily: HEAD_FONT, fontSize: 15, letterSpacing: 1, textTransform: 'uppercase', lineHeight: '16mm', paddingLeft: '17mm', boxSizing: 'border-box', ...EXACT }}>
          {title}
        </div>
      </div>
      <div style={{ position: 'absolute', top: '22mm', bottom: '17mm', left: '12mm', right: '12mm' }}>{children}</div>
      {/* bottom band */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '11mm', background: accent, color: contrast(accent), fontSize: 10.5, fontWeight: 700,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12mm', ...EXACT }}>
        <span>{[address, info.phone && `Ph: ${info.phone}`].filter(Boolean).join('   |   ')}</span>
        <span style={{ fontFamily: HEAD_FONT, fontSize: 13 }}>{n}</span>
      </div>
    </div>
  )
}

function Title({ small, big, accent, dark }: { small: string; big: string; accent: string; dark?: boolean }) {
  return (
    <div style={{ marginBottom: '7mm' }}>
      <div style={{ display: 'inline-block', background: accent, color: contrast(accent), fontWeight: 800, fontSize: 10.5, letterSpacing: 2, padding: '1mm 3mm', textTransform: 'uppercase', ...EXACT }}>{small}</div>
      <div style={{ fontFamily: HEAD_FONT, fontSize: 38, lineHeight: 1.05, textTransform: 'uppercase', marginTop: '2mm', color: dark ? '#fff' : INK }}>{big}</div>
      <div style={{ width: '24mm', height: '2mm', background: accent, marginTop: '2mm', ...EXACT }} />
    </div>
  )
}

function Block({ title, items, accent, black }: { title: string; items: string[]; accent: string; black?: boolean }) {
  if (items.length === 0) return null
  return (
    <div style={{ background: black ? INK : '#fff', color: black ? '#fff' : INK, borderLeft: `2mm solid ${accent}`, padding: '3mm 4mm', breakInside: 'avoid', ...EXACT }}>
      <div style={{ fontFamily: HEAD_FONT, fontSize: 15, textTransform: 'uppercase', letterSpacing: 0.6, color: black ? accent : INK, marginBottom: '1.5mm' }}>{title}</div>
      {items.map((x, i) => (
        <div key={i} style={{ fontSize: 11.5, lineHeight: 1.45, display: 'flex', gap: '2mm' }}>
          <span style={{ width: '2mm', height: '2mm', background: accent, marginTop: '1.7mm', flexShrink: 0, ...EXACT }} />
          <span>{x}</span>
        </div>
      ))}
    </div>
  )
}

function Card({ p, accent }: { p: Item; accent: string }) {
  return (
    <div style={{ height: '56mm', background: '#fff', borderTop: `1.2mm solid ${accent}`, position: 'relative', overflow: 'hidden', boxSizing: 'border-box', ...EXACT }}>
      {p.imageId
        ? <Photo src={`/product-images/${p.imageId}/thumb`} style={{ width: '100%', height: '33mm', objectFit: 'contain', display: 'block', background: '#fff' }} />
        : <div style={{ height: '33mm', background: '#ECECE8', display: 'flex', alignItems: 'center', justifyContent: 'center', ...EXACT }}>
            <span style={{ fontFamily: HEAD_FONT, fontSize: 22, color: '#C9C9C2', letterSpacing: 2 }}>NO PHOTO</span>
          </div>}
      <div style={{ padding: '1.6mm 2.5mm 0' }}>
        <div style={{ fontFamily: HEAD_FONT, fontSize: 14, letterSpacing: 0.5 }}>{p.partNumber}</div>
        <div style={{ fontSize: 10.5, lineHeight: 1.25, fontWeight: 600, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.name}</div>
        {(p.brand || p.vehicleCompatibility) && (
          <div style={{ fontSize: 8.5, color: '#666', marginTop: 0.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {[p.brand, p.vehicleCompatibility].filter(Boolean).join(' | ')}
          </div>
        )}
      </div>
      {p.price != null && (
        <div style={{ position: 'absolute', right: 0, bottom: 0, background: INK, color: accent, fontFamily: HEAD_FONT, fontSize: 13, padding: '0.8mm 3mm 0.8mm 5mm',
          clipPath: 'polygon(12% 0, 100% 0, 100% 100%, 0 100%)', ...EXACT }}>
          {inr(p.price)}{p.unit === 'LTR' ? '/L' : ''}
        </div>
      )}
    </div>
  )
}

function CatHead({ cat, cont, accent }: { cat: string; cont: boolean; accent: string }) {
  return (
    <div style={{ display: 'flex', height: '11mm', background: INK, marginBottom: '4mm', ...EXACT }}>
      <div style={{ width: '7mm', background: accent, clipPath: 'polygon(0 0, 100% 0, 60% 100%, 0 100%)', ...EXACT }} />
      <div style={{ padding: '0 4mm', color: '#fff', fontFamily: HEAD_FONT, fontSize: 17, letterSpacing: 1, lineHeight: '11mm', textTransform: 'uppercase' }}>
        {cat}{cont && <span style={{ color: accent, fontSize: 12 }}>  (continued)</span>}
      </div>
    </div>
  )
}

/** The catalogue pages. Used for the on-screen preview (limit) and for printing (no limit). */
function Sheet({ data, opt, limit }: { data: Data; opt: Options; limit?: number }) {
  const logo = useLogo()
  const { info } = data
  const site = { content: info.content } as unknown as Site
  const accent = info.accentColor && /^#[0-9a-fA-F]{6}$/.test(info.accentColor) ? info.accentColor : '#FFC400'
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  const address = [info.address, info.pincode].filter(Boolean).join(' - ')
  const products = limit ? data.products.slice(0, limit) : data.products

  // products flow onto pages by height: a category heading, then rows of three cards
  const productPages = useMemo(() => {
    const byCat = new Map<string, Item[]>()
    for (const p of products) byCat.set(p.category ?? 'Other parts', [...(byCat.get(p.category ?? 'Other parts') ?? []), p])
    const pages: Node[][] = []
    let cur: Node[] = []
    let used = 0
    const next = () => { pages.push(cur); cur = []; used = 0 }
    for (const [cat, items] of byCat) {
      if (used + HEAD_MM + ROW_MM > BODY_MM) next()
      cur.push({ kind: 'head', cat, cont: false }); used += HEAD_MM
      for (let i = 0; i < items.length; i += 3) {
        if (used + ROW_MM > BODY_MM) { next(); cur.push({ kind: 'head', cat, cont: true }); used += HEAD_MM }
        cur.push({ kind: 'row', items: items.slice(i, i + 3) }); used += ROW_MM
      }
    }
    if (cur.length) pages.push(cur)
    return pages
  }, [products])

  let n = 1
  const pagesOut: React.ReactNode[] = []

  const abouts = [info.about || txt(site, 'about.who'), info.serviceText || txt(site, 'about.serve')].filter(Boolean)
  if (opt.about) {
    n++
    pagesOut.push(
      <Page key="about" n={n} info={info} accent={accent} title="About us">
        <Title small="Who we are" big={txt(site, 'about.banner') || 'About us'} accent={accent} />
        {abouts.map((t, i) => <p key={i} style={{ fontSize: 13.5, lineHeight: 1.65, whiteSpace: 'pre-line', margin: '0 0 5mm' }}>{t}</p>)}
        {(info.commitmentText || txt(site, 'about.commit')) && (
          <div style={{ background: INK, color: '#fff', padding: '7mm 8mm', borderLeft: `3mm solid ${accent}`, marginTop: '8mm', ...EXACT }}>
            <div style={{ fontFamily: HEAD_FONT, fontSize: 20, color: accent, textTransform: 'uppercase', marginBottom: '2mm' }}>Our commitment</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: 'pre-line' }}>{info.commitmentText || txt(site, 'about.commit')}</div>
          </div>
        )}
      </Page>)
  }

  if (opt.services) {
    n++
    pagesOut.push(
      <Page key="what" n={n} info={info} accent={accent} title="What we do">
        <Title small="Our services" big={txt(site, 'what.banner')} accent={accent} />
        <p style={{ fontSize: 14, margin: '0 0 7mm' }}>{txt(site, 'what.sub')}</p>
        <div style={{ display: 'grid', gap: '5mm' }}>
          {[1, 2, 3].map((k) => (
            <div key={k} style={{ display: 'flex', background: INK, color: '#fff', ...EXACT }}>
              <div style={{ width: '22mm', background: accent, color: contrast(accent), fontFamily: HEAD_FONT, fontSize: 40, textAlign: 'center', lineHeight: '30mm', clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0 100%)', ...EXACT }}>{k}</div>
              <div style={{ padding: '4mm 5mm', flex: 1 }}>
                <div style={{ fontFamily: HEAD_FONT, fontSize: 18, textTransform: 'uppercase', color: accent }}>{txt(site, `what.s${k}t`)}</div>
                <div style={{ fontSize: 12, lineHeight: 1.5, marginTop: 1, whiteSpace: 'pre-line' }}>{txt(site, `what.s${k}d`)}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ fontFamily: HEAD_FONT, fontSize: 22, textTransform: 'uppercase', margin: '9mm 0 4mm' }}>{txt(site, 'what.how.title')}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4mm' }}>
          {[1, 2, 3].map((k) => (
            <div key={k} style={{ background: '#fff', borderTop: `2mm solid ${accent}`, padding: '3mm 4mm', ...EXACT }}>
              <div style={{ fontFamily: HEAD_FONT, fontSize: 26, color: accent, WebkitTextStroke: '0.4px #111' }}>{k}</div>
              <div style={{ fontWeight: 800, fontSize: 12.5 }}>{txt(site, `what.h${k}t`)}</div>
              <div style={{ fontSize: 11, lineHeight: 1.4, marginTop: 1 }}>{txt(site, `what.h${k}d`)}</div>
            </div>
          ))}
        </div>
      </Page>)
  }

  if (opt.hose && data.hoseOn) {
    n++
    const specs = lines(site, 'hose.specs')
    pagesOut.push(
      <Page key="hose" n={n} info={info} accent={accent} title="Hose crimping">
        <Title small="Hose assemblies" big={txt(site, 'hose.banner')} accent={accent} />
        <p style={{ fontSize: 13.5, margin: '0 0 3mm', whiteSpace: 'pre-line' }}>{txt(site, 'hose.sub')}</p>
        {txt(site, 'hose.intro') && <p style={{ fontSize: 12, lineHeight: 1.55, whiteSpace: 'pre-line', margin: '0 0 4mm' }}>{txt(site, 'hose.intro')}</p>}
        {specs.length > 0 && (
          <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 11.5, marginBottom: '5mm' }}>
            <thead>
              <tr><th colSpan={2} style={{ background: INK, color: accent, fontFamily: HEAD_FONT, fontSize: 14, textAlign: 'left', padding: '2mm 3mm', textTransform: 'uppercase', ...EXACT }}>{txt(site, 'hose.specs.title')}</th></tr>
            </thead>
            <tbody>
              {specs.map((l, i) => {
                const at = l.indexOf(':')
                return (
                  <tr key={i} style={{ background: i % 2 ? '#E6E6E1' : '#fff', ...EXACT }}>
                    <td style={{ padding: '1.4mm 3mm', fontWeight: 800, width: '42%' }}>{at > 0 ? l.slice(0, at) : l}</td>
                    <td style={{ padding: '1.4mm 3mm' }}>{at > 0 ? l.slice(at + 1).trim() : ''}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4mm', alignItems: 'start' }}>
          <Block title={txt(site, 'hose.types.title')} items={lines(site, 'hose.types')} accent={accent} />
          <Block title={txt(site, 'hose.fittings.title')} items={lines(site, 'hose.fittings')} accent={accent} />
          <Block title={txt(site, 'hose.industries.title')} items={lines(site, 'hose.industries')} accent={accent} black />
          <Block title={txt(site, 'hose.why.title')} items={lines(site, 'hose.why')} accent={accent} black />
        </div>
        <div style={{ marginTop: '4mm' }}>
          <Block title={txt(site, 'hose.steps.title')} items={lines(site, 'hose.steps')} accent={accent} />
        </div>
      </Page>)
    if (data.galleryIds.length > 0) {
      n++
      pagesOut.push(
        <Page key="hose2" n={n} info={info} accent={accent} title="Hose crimping">
          <Title small="In our workshop" big={txt(site, 'hose.gallery.title')} accent={accent} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5mm' }}>
            {data.galleryIds.slice(0, 6).map((id) => (
              <div key={id} style={{ background: '#fff', borderBottom: `2mm solid ${accent}`, ...EXACT }}>
                <Photo src={`/website-catalogue/gallery/${id}`} style={{ width: '100%', height: '62mm', objectFit: 'contain', display: 'block', background: '#fff' }} />
              </div>
            ))}
          </div>
        </Page>)
    }
  }

  if (opt.products) {
    productPages.forEach((nodes, pi) => {
      n++
      pagesOut.push(
        <Page key={`p${pi}`} n={n} info={info} accent={accent} title="Products">
          {nodes.map((nd, i) => nd.kind === 'head'
            ? <CatHead key={i} cat={nd.cat} cont={nd.cont} accent={accent} />
            : (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4mm', marginBottom: '4mm' }}>
                {nd.items.map((p) => <Card key={p.id} p={p} accent={accent} />)}
              </div>
            ))}
          {limit && pi === productPages.length - 1 && data.products.length > limit && (
            <div style={{ textAlign: 'center', color: '#777', fontSize: 11 }}>Preview shows the first {limit} products. The PDF has all {data.products.length}.</div>
          )}
        </Page>)
    })
  }

  if (opt.contact) {
    n++
    pagesOut.push(
      <Page key="contact" n={n} info={info} accent={accent} title="Contact" dark>
        <Title small="Get in touch" big={txt(site, 'contact.banner')} accent={accent} dark />
        <p style={{ fontSize: 14, margin: '0 0 8mm' }}>{txt(site, 'contact.sub')}</p>
        {info.phone && (
          <div style={{ background: accent, color: contrast(accent), padding: '6mm 8mm', marginBottom: '8mm', clipPath: 'polygon(0 0, 100% 0, 97% 100%, 0 100%)', ...EXACT }}>
            <div style={{ fontWeight: 800, letterSpacing: 2, fontSize: 11 }}>CALL US</div>
            <div style={{ fontFamily: HEAD_FONT, fontSize: 40, letterSpacing: 1 }}>{info.phone}</div>
          </div>
        )}
        <table style={{ fontSize: 14, lineHeight: 1.8, borderCollapse: 'collapse' }}>
          <tbody>
            {([['Shop', info.shopName], ['Address', address], ['WhatsApp', info.whatsapp], ['Email', info.email], ['Hours', info.hours], ['Map', info.mapUrl]] as [string, string | null][])
              .filter(([, v]) => v).map(([k, v]) => (
                <tr key={k}>
                  <td style={{ fontFamily: HEAD_FONT, color: accent, paddingRight: '8mm', verticalAlign: 'top', textTransform: 'uppercase', letterSpacing: 1 }}>{k}</td>
                  <td style={{ whiteSpace: 'pre-line', wordBreak: 'break-all' }}>{v}</td>
                </tr>
              ))}
          </tbody>
        </table>
        <div style={{ position: 'absolute', bottom: 0, fontSize: 10.5, color: '#aaa' }}>Catalogue made on {date}. Prices and availability can change. Please confirm before ordering.</div>
      </Page>)
  }

  return (
    <div style={{ width: '210mm', fontFamily: "Arial, Helvetica, sans-serif", ...EXACT }}>
      <style>{`@page { size: A4; margin: 0; }
        #print-root * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        @media screen { .cat-page { margin-bottom: 8mm; box-shadow: 0 1px 8px rgba(0,0,0,.3); } }
        @media print { .cat-page:last-child { break-after: auto !important; page-break-after: auto !important; } }`}</style>
      {/* cover: hero photo (if any) fading into black, yellow slabs, hazard stripe */}
      <div className="cat-page" style={{ width: '210mm', height: '296mm', position: 'relative', overflow: 'hidden', background: INK, color: '#fff', breakAfter: 'page', pageBreakAfter: 'always', ...EXACT }}>
        {info.hasHero && (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '170mm' }}>
            <Photo src="/branding/hero" style={{ width: '100%', height: '170mm', objectFit: 'cover', display: 'block' }} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(17,17,17,.15) 0%, rgba(17,17,17,.35) 55%, #111111 100%)', ...EXACT }} />
          </div>
        )}
        <div style={{ position: 'absolute', top: 0, right: 0, width: '70mm', height: '24mm', background: accent, clipPath: 'polygon(26% 0, 100% 0, 100% 100%, 0 100%)', ...EXACT }} />
        <div style={{ position: 'absolute', top: 0, right: '60mm', width: '14mm', height: '24mm', background: '#fff', clipPath: 'polygon(55% 0, 100% 0, 45% 100%, 0 100%)', opacity: 0.9, ...EXACT }} />
        {logo && (
          <div style={{ position: 'absolute', top: '12mm', left: 0, background: '#fff', padding: '4mm 14mm 4mm 12mm', clipPath: 'polygon(0 0, 100% 0, 92% 100%, 0 100%)', ...EXACT }}>
            <img src={logo} alt="" style={{ height: '24mm', maxWidth: '75mm', objectFit: 'contain', display: 'block' }} />
          </div>
        )}
        <div style={{ position: 'absolute', left: '14mm', right: '14mm', top: '168mm' }}>
          <div style={{ width: '26mm', height: '3mm', background: accent, marginBottom: '5mm', ...EXACT }} />
          <div style={{ fontFamily: HEAD_FONT, fontSize: 60, lineHeight: 1, textTransform: 'uppercase', letterSpacing: 1 }}>Product &amp;</div>
          <div style={{ fontFamily: HEAD_FONT, fontSize: 60, lineHeight: 1.05, textTransform: 'uppercase', letterSpacing: 1, color: accent }}>Service Catalogue</div>
          <div style={{ fontFamily: HEAD_FONT, fontSize: 26, marginTop: '7mm', textTransform: 'uppercase', letterSpacing: 2 }}>{info.shopName}</div>
          {info.tagline && <div style={{ fontSize: 14, marginTop: '2mm', opacity: 0.85 }}>{info.tagline}</div>}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: '10mm', background: accent, color: contrast(accent), padding: '4mm 14mm', display: 'flex', justifyContent: 'space-between', gap: '6mm', fontSize: 11.5, fontWeight: 700, ...EXACT }}>
          <span>{[address, info.phone && `Ph: ${info.phone}`].filter(Boolean).join('   |   ')}</span>
          <span style={{ whiteSpace: 'nowrap' }}>{date}</span>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '10mm',
          background: `repeating-linear-gradient(-45deg, ${accent} 0 6mm, #111111 6mm 12mm)`, ...EXACT }} />
      </div>
      {pagesOut}
    </div>
  )
}

/** Mounts the full catalogue for printing, waits for every photo, then opens the print dialog once. */
function PrintHost({ data, opt, onDone }: { data: Data; opt: Options; onDone: () => void }) {
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const start = Date.now()
      await new Promise((r) => setTimeout(r, 400))
      while (!cancelled && document.querySelectorAll('#print-root [data-photo="pending"]').length > 0 && Date.now() - start < 60000) {
        await new Promise((r) => setTimeout(r, 300))
      }
      if (cancelled) return
      const day = new Date().toISOString().slice(0, 10)
      await printAs(`${data.info.shopName.replace(/[^A-Za-z0-9]+/g, '-')}_Catalogue_${day}`)
      onDone()
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return createPortal(
    <div id="print-root">
      <Sheet data={data} opt={opt} />
    </div>, document.body)
}

export default function CataloguePage() {
  const [opt, setOpt] = useState<Options>(DEFAULTS)
  const [printing, setPrinting] = useState(false)
  const [maxText, setMaxText] = useState('300')

  const q = useQuery({
    queryKey: ['catalogue', opt.products, opt.prices, opt.max, opt.cats.join(',')],
    queryFn: async () => (await api.get<Data>('/website-catalogue/data', {
      params: { products: opt.products, prices: opt.prices, max: opt.max, categoryIds: opt.cats.length ? opt.cats.join(',') : undefined },
    })).data,
  })
  const data = q.data
  const set = (patch: Partial<Options>) => setOpt({ ...opt, ...patch })
  const toggleCat = (id: number) => set({ cats: opt.cats.includes(id) ? opt.cats.filter((c) => c !== id) : [...opt.cats, id] })
  const pages = data ? Math.ceil(data.products.length / 9) + 6 : 0

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Catalogue PDF</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Make a printable catalogue from your website content, with your logo, services and product photos. Press the button, then choose "Save as PDF" in the print window.
      </Typography>
      <Paper variant="outlined" sx={{ p: { xs: 1.5, md: 3 }, mb: 2 }}>
        <Typography sx={{ fontWeight: 700, mb: 1 }}>Pages to include</Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 2 }}>
          {([['about', 'About us'], ['services', 'What we do'], ['hose', 'Hose crimping'], ['products', 'Products'], ['contact', 'Contact']] as const).map(([k, label]) => (
            <FormControlLabel key={k} label={label} control={<Checkbox checked={opt[k]} onChange={(e) => set({ [k]: e.target.checked })} />} />
          ))}
        </Stack>
        {opt.hose && data && !data.hoseOn && (
          <Alert severity="info" sx={{ mt: 1 }}>The Hose crimping page is switched off in Website content, so it is left out.</Alert>
        )}
        {opt.products && (
          <Box sx={{ mt: 2 }}>
            <FormControlLabel label="Show prices (selling price, as today)"
              control={<Checkbox checked={opt.prices} onChange={(e) => set({ prices: e.target.checked })} />} />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Only parts marked "show on website" are listed. Pick categories, or leave all unticked for every category.
            </Typography>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 2 }}>
              {data?.categories.map((c) => (
                <Chip key={c.id} label={`${c.name} (${c.count})`} color={opt.cats.includes(c.id) ? 'primary' : 'default'}
                  variant={opt.cats.includes(c.id) ? 'filled' : 'outlined'} onClick={() => toggleCat(c.id)} />
              ))}
              {opt.cats.length > 0 && <Button size="small" onClick={() => set({ cats: [] })}>All categories</Button>}
            </Stack>
            <TextField size="small" type="number" label="Most products to list" value={maxText} sx={{ width: 190 }}
              helperText="Up to 600"
              onChange={(e) => setMaxText(e.target.value)}
              onBlur={() => { const n = Math.min(600, Math.max(1, Math.floor(Number(maxText) || 300))); setMaxText(String(n)); set({ max: n }) }} />
          </Box>
        )}
      </Paper>

      {q.error && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(q.error)}</Alert>}
      {data && opt.products && data.truncated && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {data.total} products match, but only the first {data.products.length} will be listed. Choose fewer categories or raise the limit.
        </Alert>
      )}
      <Box sx={{ mb: 2, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button variant="contained" size="large" disabled={!data || printing || q.isFetching} onClick={() => setPrinting(true)}>
          {printing ? 'Getting the pages ready…' : 'Create PDF'}
        </Button>
        {data && <Typography color="text.secondary">About {pages} pages{opt.products ? `, ${data.products.length} products` : ''}.</Typography>}
      </Box>

      {data && (
        <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.100', overflowX: 'auto' }}>
          <Typography variant="caption" color="text.secondary">Preview</Typography>
          <Box sx={{ zoom: 0.5 }}><Sheet data={data} opt={opt} limit={9} /></Box>
        </Paper>
      )}
      {printing && data && <PrintHost data={data} opt={opt} onDone={() => setPrinting(false)} />}
    </Box>
  )
}
