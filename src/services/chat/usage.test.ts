import { describe, expect, it } from 'vitest'
import { getUsageSummary } from './usage.js'

const usage = {
  input_tokens: 10,
  cache_creation_input_tokens: 5,
  cache_read_input_tokens: 100,
  output_tokens: 20,
  output_tokens_details: { thinking_tokens: 7 },
}

describe('getUsageSummary', () => {
  it('splits cache hit, cache miss and output costs', () => {
    const summary = getUsageSummary(usage, 'deepseek-flash')

    expect(summary).not.toBeNull()
    expect(summary?.cacheHit).toMatchObject({ tokens: 100, unitPrice: 0.003 })
    expect(summary?.cacheMiss).toMatchObject({ tokens: 15, unitPrice: 0.15 })
    expect(summary?.output).toMatchObject({ tokens: 20, unitPrice: 0.6 })
    expect(summary?.thinkingTokens).toBe(7)
    expect(summary?.cacheHit.cost).toBeCloseTo(0.0000003, 12)
    expect(summary?.cacheMiss.cost).toBeCloseTo(0.00000225, 12)
    expect(summary?.output.cost).toBeCloseTo(0.000012, 12)
    expect(summary?.totalCost).toBeCloseTo(0.00001455, 12)
  })

  it('computes the context percentage against the 1M window', () => {
    const summary = getUsageSummary(
      {
        ...usage,
        cache_read_input_tokens: 524288,
        input_tokens: 0,
        cache_creation_input_tokens: 0,
        output_tokens: 0,
      },
      'deepseek-flash'
    )

    expect(summary?.contextTokens).toBe(524288)
    expect(summary?.contextPercent).toBe(50)
  })

  it('hides unsupported models and empty usage', () => {
    expect(getUsageSummary(usage, 'deepseek-v4-pro')).toBeNull()
    expect(
      getUsageSummary(
        {
          input_tokens: 0,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          output_tokens: 0,
        },
        'deepseek-flash'
      )
    ).toBeNull()
  })
})
