import axios from 'axios'
import { devShop } from './publicMode'

/** No login here. In production the shop comes from the web address; locally from ?site=code. */
export const publicApi = axios.create({ baseURL: '/api/public' })

publicApi.interceptors.request.use((config) => {
  const shop = devShop()
  if (shop) config.headers['X-Shop-Code'] = shop
  return config
})

export const logoUrl = () => {
  const shop = devShop()
  return '/api/public/logo' + (shop ? `?shop=${encodeURIComponent(shop)}` : '')
}

export const photoUrl = (id: number, size: 'thumb' | 'full') => {
  const shop = devShop()
  return `/api/public/images/${id}?size=${size}` + (shop ? `&shop=${encodeURIComponent(shop)}` : '')
}

export const faviconUrl = () => {
  const shop = devShop()
  return '/api/public/favicon' + (shop ? `?shop=${encodeURIComponent(shop)}` : '')
}
