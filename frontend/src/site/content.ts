import { DEFAULTS } from './contentSchema'
import type { Site } from './siteTypes'

/** The shop's own wording for a key, or the built-in default text. */
export const txt = (site: Site, key: string): string => {
  const v = site.content?.[key]
  return v !== undefined && v !== '' ? v : (DEFAULTS[key] ?? '')
}

/** A list written one item per line. */
export const lines = (site: Site, key: string): string[] =>
  txt(site, key).split('\n').map((x) => x.trim()).filter(Boolean)

export const hoseEnabled = (site: Site) => site.content?.['hose.enabled'] === 'true'
