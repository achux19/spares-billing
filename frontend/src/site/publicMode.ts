// The same app serves two things: the billing software (billing.achux.in) and each shop's public website
// (classic.achux.in). The web address decides which one opens.
const split = (v: unknown, fallback: string) =>
  String(v ?? fallback).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)

const BASE_DOMAINS = split(import.meta.env.VITE_PUBLIC_BASE_DOMAINS, 'achux.in,staging.achux.in')
const APP_HOSTS = split(import.meta.env.VITE_APP_HOSTS, 'billing.achux.in,staging.achux.in')
const KEY = 'spares_site_dev'
const isLocal = () => ['localhost', '127.0.0.1'].includes(window.location.hostname)

/** Local development only: open http://localhost:5173/?site=shop2 to see shop2's website. ?site=off goes back. */
export function devShop(): string | null {
  if (!isLocal()) return null
  try {
    const p = new URLSearchParams(window.location.search).get('site')
    if (p === 'off') sessionStorage.removeItem(KEY)
    else if (p && /^[a-z0-9][a-z0-9-]{1,29}$/i.test(p)) sessionStorage.setItem(KEY, p.toLowerCase())
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function isPublicSite(): boolean {
  const host = window.location.hostname.toLowerCase()
  if (isLocal()) return devShop() !== null
  if (APP_HOSTS.includes(host)) return false
  return BASE_DOMAINS.some((b) => host.endsWith('.' + b))
}
