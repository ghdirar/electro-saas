import { describe, expect, it } from 'vitest'
import { isValidImei } from './imei'

describe('isValidImei', () => {
  it('accepts a known-valid 15-digit IMEI (Luhn checksum passes)', () => {
    expect(isValidImei('490154203237518')).toBe(true)
  })

  it('rejects the same number with a wrong check digit', () => {
    expect(isValidImei('490154203237519')).toBe(false)
  })

  it('rejects anything that is not exactly 15 digits', () => {
    expect(isValidImei('12345')).toBe(false)
    expect(isValidImei('4901542032375180')).toBe(false)
  })

  it('ignores non-digit formatting characters before checking length', () => {
    expect(isValidImei('49-0154-203237518')).toBe(true)
  })
})
