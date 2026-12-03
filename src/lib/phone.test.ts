import { describe, expect, it } from 'vitest'
import { isValidAlgerianMobile } from './phone'

describe('isValidAlgerianMobile', () => {
  it('accepts a valid Algerian mobile number', () => {
    expect(isValidAlgerianMobile('0550111222')).toBe(true)
    expect(isValidAlgerianMobile('0660111222')).toBe(true)
    expect(isValidAlgerianMobile('0770111222')).toBe(true)
  })

  it('rejects a non-Algerian or malformed number', () => {
    expect(isValidAlgerianMobile('0033612345678')).toBe(false)
    expect(isValidAlgerianMobile('123')).toBe(false)
    expect(isValidAlgerianMobile('0450111222')).toBe(false)
  })

  it('trims surrounding whitespace before checking', () => {
    expect(isValidAlgerianMobile(' 0550111222 ')).toBe(true)
  })
})
