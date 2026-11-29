import type { Site } from './siteTypes'

export const waLink = (site: Site, text: string) =>
  site.whatsapp ? `https://wa.me/${site.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}` : null

export const telLink = (site: Site) => (site.phone ? `tel:${site.phone.replace(/[^\d+]/g, '')}` : null)

export const rupees = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n)

export const mapLink = (site: Site) =>
  site.mapUrl ?? (site.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.shopName} ${site.address} ${site.pincode ?? ''}`)}`
    : null)
