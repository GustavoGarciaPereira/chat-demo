import type { ChatModel, MessageUsage } from '../api/types.js'

/** 每百万 token 的价格（美元）；没有价格数据的模型不展示用量卡片。 */
type ModelPricing = {
  cacheHit: number
  cacheMiss: number
  output: number
}

export type PricingPeriod = 'peak' | 'offPeak'

/** 官方价格：错峰价为高峰价的一半；两个模型都支持 1M 上下文。 */
const PRICING: Record<PricingPeriod, Record<ChatModel, ModelPricing>> = {
  peak: {
    'deepseek-flash': { cacheHit: 0.006, cacheMiss: 0.3, output: 1.2 },
    'deepseek-v4-pro': { cacheHit: 0.044, cacheMiss: 1.32, output: 3.96 },
  },
  offPeak: {
    'deepseek-flash': { cacheHit: 0.003, cacheMiss: 0.15, output: 0.6 },
    'deepseek-v4-pro': { cacheHit: 0.022, cacheMiss: 0.66, output: 1.98 },
  },
}

/** 模型上下文窗口（token），用于计算本轮结束后的上下文占用。 */
const CONTEXT_WINDOW: Record<ChatModel, number> = {
  'deepseek-flash': 1_048_576,
  'deepseek-v4-pro': 1_048_576,
}

const TOKENS_PER_MILLION = 1_000_000

/** 上下文占用达到该百分比后提醒用户，接近上限时升级为警告。 */
const CONTEXT_WARNING_PERCENT = 70
const CONTEXT_CRITICAL_PERCENT = 90

/** UTC 工作日的高峰时段；其余时间和周末都按错峰计价。 */
const PEAK_WINDOWS = [
  [1 * 60, 4 * 60],
  [6 * 60, 10 * 60],
] as const

export type UsageLine = {
  tokens: number
  /** 每百万 token 的单价（美元） */
  unitPrice: number
  /** 本次用量对应的费用（美元） */
  cost: number
}

export type ContextLevel = 'normal' | 'warning' | 'critical'

export type UsageSummary = {
  cacheHit: UsageLine
  cacheMiss: UsageLine
  output: UsageLine
  /** 输出中属于思考的 token 数（已包含在 output.tokens 中） */
  thinkingTokens: number
  /** 输入中命中缓存的比例（0–100）；没有输入时为 null */
  cacheHitRate: number | null
  /** 相比全部按缓存未命中计费节省的金额（美元） */
  cacheSavings: number
  pricingPeriod: PricingPeriod
  totalCost: number
  /** 本轮结束后的上下文 token 数（输入 + 输出） */
  contextTokens: number
  contextWindow: number
  /** 0–100 的整数百分比 */
  contextPercent: number
  contextLevel: ContextLevel
}

const toLine = (tokens: number, unitPrice: number): UsageLine => ({
  tokens,
  unitPrice,
  cost: (tokens / TOKENS_PER_MILLION) * unitPrice,
})

/**
 * 判断某个时刻是否处于 UTC 高峰窗口：周一至周五 01:00–04:00、06:00–10:00。
 * 中国法定节假日未单独建模，节假日会按高峰价保守估算。
 */
export const getPricingPeriod = (at: number | Date = Date.now()): PricingPeriod => {
  const date = typeof at === 'number' ? new Date(at) : at
  const day = date.getUTCDay()
  if (day === 0 || day === 6) {
    return 'offPeak'
  }
  const minutes = date.getUTCHours() * 60 + date.getUTCMinutes()
  const peak = PEAK_WINDOWS.some(([start, end]) => minutes >= start && minutes < end)
  return peak ? 'peak' : 'offPeak'
}

const getContextLevel = (percent: number): ContextLevel => {
  if (percent >= CONTEXT_CRITICAL_PERCENT) {
    return 'critical'
  }
  return percent >= CONTEXT_WARNING_PERCENT ? 'warning' : 'normal'
}

/**
 * 汇总一条回复的 token 用量与费用。
 * cache_read 按缓存命中价计费；input 与 cache_creation 按缓存未命中价计费。
 * 没有用量或模型没有价格数据时返回 null，由调用方隐藏入口。
 * `at` 使用回复创建时间，避免重新打开卡片时因跨入错峰窗口而改写历史费用。
 */
export const getUsageSummary = (
  usage: MessageUsage,
  model: ChatModel | null,
  at?: number | Date
): UsageSummary | null => {
  const pricingPeriod = getPricingPeriod(at)
  const pricing = model ? PRICING[pricingPeriod][model] : undefined
  if (!model || !pricing) {
    return null
  }
  const cacheHit = toLine(usage.cache_read_input_tokens, pricing.cacheHit)
  const cacheMiss = toLine(
    usage.input_tokens + usage.cache_creation_input_tokens,
    pricing.cacheMiss
  )
  const output = toLine(usage.output_tokens, pricing.output)
  const thinkingTokens = usage.output_tokens_details?.thinking_tokens ?? 0
  const contextTokens = cacheHit.tokens + cacheMiss.tokens + output.tokens
  if (contextTokens === 0) {
    return null
  }
  const contextWindow = CONTEXT_WINDOW[model] ?? 0
  const contextPercent =
    contextWindow > 0 ? Math.min(100, Math.floor((contextTokens / contextWindow) * 100)) : 0
  const inputTokens = cacheHit.tokens + cacheMiss.tokens
  return {
    cacheHit,
    cacheMiss,
    output,
    thinkingTokens,
    cacheHitRate: inputTokens > 0 ? Math.round((cacheHit.tokens / inputTokens) * 100) : null,
    cacheSavings: (cacheHit.tokens / TOKENS_PER_MILLION) * (pricing.cacheMiss - pricing.cacheHit),
    pricingPeriod,
    totalCost: cacheHit.cost + cacheMiss.cost + output.cost,
    contextTokens,
    contextWindow,
    contextPercent,
    contextLevel: getContextLevel(contextPercent),
  }
}
