import { describe, expect, it } from 'vitest'
import { formatTokens } from './format.js'

describe('formatTokens', () => {
  it('uses the locale separators', () => {
    expect(formatTokens(734004, 'pt-BR')).toBe('734.004')
    expect(formatTokens(734004, 'en-US')).toBe('734,004')
    expect(formatTokens(734004, 'zh-CN')).toBe('734,004')
  })
})
