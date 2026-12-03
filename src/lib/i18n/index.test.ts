import { describe, expect, it } from 'vitest'

import { dirFor, t } from './index'

describe('i18n', () => {
  it('resolves a dotted key for French', () => {
    expect(t('fr', 'common.appName')).toBe('Electro SaaS')
  })

  it('resolves a dotted key for Arabic', () => {
    expect(t('ar', 'common.save')).toBe('حفظ')
  })

  it('falls back to the key itself when missing', () => {
    expect(t('fr', 'common.doesNotExist')).toBe('common.doesNotExist')
  })

  it('returns rtl for Arabic and ltr for French', () => {
    expect(dirFor('ar')).toBe('rtl')
    expect(dirFor('fr')).toBe('ltr')
  })
})
