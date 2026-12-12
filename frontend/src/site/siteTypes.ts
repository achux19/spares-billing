export interface Site {
  shopName: string
  address: string | null
  pincode: string | null
  phone: string | null
  whatsapp: string | null
  theme: 'BLACK_YELLOW' | 'WHITE_YELLOW' | 'YELLOW'
  accentColor: string | null
  tagline: string | null
  about: string | null
  hours: string | null
  showPrice: boolean
  hasLogo: boolean
  hasFavicon: boolean
  hasHero: boolean
  email: string | null
  mapUrl: string | null
  serviceText: string | null
  commitmentText: string | null
  notice: string | null
  content: Record<string, string>
}
export interface GalleryItem { id: number; caption: string | null }
export interface PublicDoc { id: number; title: string; sizeKb: number }
export interface PublicPart {
  id: number
  partNumber: string
  name: string
  brand: string | null
  category: string | null
  vehicleCompatibility: string | null
  unit: string
  price: number | null
  inStock: boolean
  imageIds: number[]
}
export interface PublicOption { id: number; name: string }
export interface PublicCategory { id: number; name: string; imageId: number | null }
export interface PublicPage {
  content: PublicPart[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}
