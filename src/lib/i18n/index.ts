import ar from './locales/ar.json'
import fr from './locales/fr.json'

export type Locale = 'fr' | 'ar'
export const LOCALES: Locale[] = ['fr', 'ar']
export const DEFAULT_LOCALE: Locale = 'fr'

const DICTIONARIES: Record<Locale, Record<string, unknown>> = { fr, ar }

export function dirFor(locale: Locale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

/** Resolves a dotted key (e.g. "common.appName") against a locale's dictionary. */
export function t(locale: Locale, key: string): string {
  const parts = key.split('.')
  let value: unknown = DICTIONARIES[locale]
  for (const part of parts) {
    if (typeof value !== 'object' || value === null) return key
    value = (value as Record<string, unknown>)[part]
  }
  return typeof value === 'string' ? value : key
}
