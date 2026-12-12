import type { PublicPart, Site } from './siteTypes'
import { photoUrl } from './publicApi'

function meta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
  el.content = content
}

function canonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) { el = document.createElement('link'); el.rel = 'canonical'; document.head.appendChild(el) }
  el.href = href
}

function jsonLd(data: object | null) {
  const id = 'site-jsonld'
  document.getElementById(id)?.remove()
  if (!data) return
  const s = document.createElement('script')
  s.id = id
  s.type = 'application/ld+json'
  s.text = JSON.stringify(data)
  document.head.appendChild(s)
}

export function setSeo(opts: { title: string; description: string; image?: string; data?: object | null }) {
  document.title = opts.title
  meta('name', 'description', opts.description.slice(0, 300))
  meta('property', 'og:title', opts.title)
  meta('property', 'og:description', opts.description.slice(0, 300))
  meta('property', 'og:type', 'website')
  if (opts.image) meta('property', 'og:image', new URL(opts.image, window.location.origin).href)
  canonical(window.location.origin + window.location.pathname)
  jsonLd(opts.data ?? null)
}

const PAGE_TITLES: Record<string, string> = {
  '/': '', '/products': 'Spare parts catalogue', '/what-we-do': 'What we do', '/hose-crimping': 'Hose crimping', '/about': 'About us', '/documents': 'Documents', '/contact': 'Contact us',
}

/** Title, description and business data for every page except a single part (PartPage sets its own). */
export function seoForPage(site: Site, pathname: string) {
  const page = PAGE_TITLES[pathname.replace(/\/$/, '') || '/']
  const base = site.tagline ? `${site.shopName} - ${site.tagline}` : site.shopName
  const title = page ? `${page} | ${site.shopName}` : base
  const place = [site.address, site.pincode].filter(Boolean).join(', ')
  setSeo({
    title,
    description: `${site.shopName}: spare parts catalogue. ${site.tagline ?? ''} ${place}`.trim(),
    data: {
      '@context': 'https://schema.org',
      '@type': 'AutoPartsStore',
      name: site.shopName,
      url: window.location.origin,
      telephone: site.phone ?? undefined,
      email: site.email ?? undefined,
      address: site.address ? { '@type': 'PostalAddress', streetAddress: site.address, postalCode: site.pincode ?? undefined, addressCountry: 'IN' } : undefined,
    },
  })
}

export function seoForPart(site: Site, p: PublicPart) {
  const price = site.showPrice && p.price != null ? p.price : null
  setSeo({
    title: `${p.partNumber} ${p.name} | ${site.shopName}`,
    description: [p.name, p.brand, p.category, p.vehicleCompatibility && `Fits ${p.vehicleCompatibility}`, `Available at ${site.shopName}`]
      .filter(Boolean).join(' · '),
    image: p.imageIds.length ? photoUrl(p.imageIds[0], 'full') : undefined,
    data: {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name,
      sku: p.partNumber,
      brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined,
      category: p.category ?? undefined,
      image: p.imageIds.length ? [new URL(photoUrl(p.imageIds[0], 'full'), window.location.origin).href] : undefined,
      offers: price != null
        ? { '@type': 'Offer', priceCurrency: 'INR', price, availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' }
        : undefined,
    },
  })
}
