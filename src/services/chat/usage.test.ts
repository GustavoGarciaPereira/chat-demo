import { describe, expect, it } from 'vitest'
import { getPricingPeriod, getUsageSummary } from './usage.js'

const usage = {
  input_tokens: 10,
  cache_creation_input_tokens: 5,
  cache_read_input_tokens: 100,
  output_tokens: 20,
  output_tokens_details: { thinking_tokens: 7 },
}

/** 2026-11-29 23:00 UTC，周日，属于错峰。 */
const OFF_PEAK = Date.UTC(2026, 10, 29, 23, 0)
/** 2026-11-30 02:00 UTC，周一，属于高峰。 */
const PEAK = Date.UTC(2026, 10, 30, 2, 0)

describe('getPricingPeriod', () => {
  it('uses the weekday peak windows and treats weekends as off-peak', () => {
    // 2026-11-30 is a Monday.
    expect(getPricingPeriod(Date.UTC(2026, 10, 30, 0, 59))).toBe('offPeak')
    expect(getPricingPeriod(Date.UTC(2026, 10, 30, 1, 0))).toBe('peak')
    expect(getPricingPeriod(Date.UTC(2026, 10, 30, 3, 59))).toBe('peak')
    expect(getPricingPeriod(Date.UTC(2026, 10, 30, 4, 0))).toBe('offPeak')
    expect(getPricingPeriod(Date.UTC(2026, 10, 30, 6, 0))).toBe('peak')
    expect(getPricingPeriod(Date.UTC(2026, 10, 30, 9, 59))).toBe('peak')
    expect(getPricingPeriod(Date.UTC(2026, 10, 30, 10, 0))).toBe('offPeak')
    // 2026-11-29 is a Sunday, 2026-12-05 is a Saturday.
    expect(getPricingPeriod(Date.UTC(2026, 10, 29, 2, 0))).toBe('offPeak')
    expect(getPricingPeriod(Date.UTC(2026, 11, 5, 2, 0))).toBe('offPeak')
  })
})

describe('getUsageSummary', () => {
  it('splits cache hit, cache miss and output costs at off-peak prices', () => {
    const summary = getUsageSummary(usage, 'deepseek-flash', OFF_PEAK)

    expect(summary).not.toBeNull()
    expect(summary?.pricingPeriod).toBe('offPeak')
    expect(summary?.cacheHit).toMatchObject({ tokens: 100, unitPrice: 0.003 })
    expect(summary?.cacheMiss).toMatchObject({ tokens: 15, unitPrice: 0.15 })
    expect(summary?.output).toMatchObject({ tokens: 20, unitPrice: 0.6 })
    expect(summary?.thinkingTokens).toBe(7)
    expect(summary?.cacheHit.cost).toBeCloseTo(0.0000003, 12)
    expect(summary?.cacheMiss.cost).toBeCloseTo(0.00000225, 12)
    expect(summary?.output.cost).toBeCloseTo(0.000012, 12)
    expect(summary?.totalCost).toBeCloseTo(0.00001455, 12)
  })

  it('doubles the price during peak hours', () => {
    const summary = getUsageSummary(usage, 'deepseek-flash', PEAK)

    expect(summary?.pricingPeriod).toBe('peak')
    expect(summary?.cacheHit.unitPrice).toBe(0.006)
    expect(summary?.cacheMiss.unitPrice).toBe(0.3)
    expect(summary?.output.unitPrice).toBe(1.2)
    expect(summary?.totalCost).toBeCloseTo(0.0000291, 12)
  })

  it('applies the Pro prices while keeping the same context window', () => {
    const summary = getUsageSummary(usage, 'deepseek-v4-pro', OFF_PEAK)

    expect(summary?.pricingPeriod).toBe('offPeak')
    expect(summary?.cacheHit.unitPrice).toBe(0.022)
    expect(summary?.cacheMiss.unitPrice).toBe(0.66)
    expect(summary?.output.unitPrice).toBe(1.98)
    expect(summary?.totalCost).toBeCloseTo(0.0000517, 12)
    expect(summary?.cacheSavings).toBeCloseTo(0.0000638, 12)
    expect(summary?.contextWindow).toBe(1_048_576)
  })

  it('reports the cache hit rate and savings against the miss price', () => {
    const summary = getUsageSummary(usage, 'deepseek-flash', OFF_PEAK)

    // 100 次命中 /（10 未命中 + 5 写入缓存 + 100 命中）
    expect(summary?.cacheHitRate).toBe(87)
    expect(summary?.cacheSavings).toBeCloseTo(0.0000147, 12)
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
      'deepseek-flash',
      OFF_PEAK
    )

    expect(summary?.contextTokens).toBe(524288)
    expect(summary?.contextPercent).toBe(50)
    expect(summary?.contextLevel).toBe('normal')
  })

  it('warns at 70% and becomes critical at 90%', () => {
    const atPercent = (tokens: number) =>
      getUsageSummary(
        {
          ...usage,
          cache_read_input_tokens: tokens,
          input_tokens: 0,
          cache_creation_input_tokens: 0,
          output_tokens: 0,
        },
        'deepseek-flash',
        OFF_PEAK
      )

    expect(atPercent(734_004)?.contextPercent).toBe(70)
    expect(atPercent(734_004)?.contextLevel).toBe('warning')
    expect(atPercent(943_719)?.contextPercent).toBe(90)
    expect(atPercent(943_719)?.contextLevel).toBe('critical')
  })

  it('hides missing models and empty usage', () => {
    expect(getUsageSummary(usage, null, OFF_PEAK)).toBeNull()
    expect(getUsageSummary(usage, 'unknown' as never, OFF_PEAK)).toBeNull()
    expect(
      getUsageSummary(
        {
          input_tokens: 0,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          output_tokens: 0,
        },
        'deepseek-flash',
        OFF_PEAK
      )
    ).toBeNull()
  })
})
