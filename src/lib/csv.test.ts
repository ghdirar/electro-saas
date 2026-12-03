import { describe, expect, it } from 'vitest'
import { csvToRecords, parseCsv, toCsv } from './csv'

describe('parseCsv', () => {
  it('splits simple rows', () => {
    expect(parseCsv('a,b,c\n1,2,3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ])
  })

  it('handles quoted fields with embedded commas and escaped quotes', () => {
    expect(parseCsv('name,note\n"Telephone, neuf","Dit ""super"" état"')).toEqual([
      ['name', 'note'],
      ['Telephone, neuf', 'Dit "super" état'],
    ])
  })
})

describe('toCsv', () => {
  it('quotes fields containing commas', () => {
    expect(toCsv(['name', 'price'], [{ name: 'Téléphone, neuf', price: 10000 }])).toBe(
      'name,price\r\n"Téléphone, neuf",10000',
    )
  })
})

describe('csvToRecords', () => {
  it('maps rows to objects keyed by the header', () => {
    expect(csvToRecords('slug,name\nprod-a, Produit A ')).toEqual([{ slug: 'prod-a', name: 'Produit A' }])
  })

  it('returns an empty array for empty input', () => {
    expect(csvToRecords('')).toEqual([])
  })
})
