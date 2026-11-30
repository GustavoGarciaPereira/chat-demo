import { describe, expect, it } from 'vitest'
import { formatLocalDate, formatMoney, formatTokens, formatUnitPrice } from './format.js'

describe('formatTokens', () => {
  it('uses the locale separators', () => {
    expect(formatTokens(734004, 'pt-BR')).toBe('734.004')
    expect(formatTokens(734004, 'en-US')).toBe('734,004')
    expect(formatTokens(734004, 'zh-CN')).toBe('734,004')
  })
})

describe('formatMoney', () => {
  it('keeps USD but localizes separators and decimals', () => {
    expect(formatMoney(0.005786016, 'en-US')).toBe('USD\u00a00.005786016')
    expect(formatMoney(0.005786016, 'pt-BR')).toBe('USD\u00a00,005786016')
    expect(formatMoney(0.005786016, 'zh-CN')).toBe('USD\u00a00.005786016')
    expect(formatUnitPrice(0.003, 'pt-BR')).toBe('USD\u00a00,003')
  })
})

describe('formatLocalDate', () => {
  it('formats source dates in the interface language', () => {
    const date = '2026-11-29T12:00:00Z'
    expect(formatLocalDate(date, 'en-US')).toBe('Nov 29, 2026')
    expect(formatLocalDate(date, 'pt-BR')).toBe('29 de nov. de 2026')
    expect(formatLocalDate(date, 'zh-CN')).toBe('2026年11月29日')
    expect(formatLocalDate('not-a-date', 'en-US')).toBeNull()
  })
})
