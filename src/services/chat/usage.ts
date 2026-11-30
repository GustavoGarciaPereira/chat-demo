import type { ChatModel, MessageUsage } from '../api/types.js'

/**
 * 每百万 token 的价格（美元）。当前应用固定使用 deepseek-flash；
 * 没有价格数据的模型不展示用量卡片。
 */
type ModelPricing = {
  cacheHit: number
  cacheMiss: number
  output: number
}

const PRICING: Partial<Record<ChatModel, ModelPricing>> = {
  'deepseek-flash': { cacheHit: 0.003, cacheMiss: 0.15, output: 0.6 },
}

/** 模型上下文窗口（token），用于计算本轮结束后的上下文占用。 */
const CONTEXT_WINDOW: Partial<Record<ChatModel, number>> = {
  'deepseek-flash': 1_048_576,
}

const TOKENS_PER_MILLION = 1_000_000

export type UsageLine = {
  tokens: number
  /** 每百万 token 的单价（美元） */
  unitPrice: number
  /** 本次用量对应的费用（美元） */
  cost: number
}

export type UsageSummary = {
  cacheHit: UsageLine
  cacheMiss: UsageLine
  output: UsageLine
  /** 输出中属于思考的 token 数（已包含在 output.tokens 中） */
  thinkingTokens: number
  totalCost: number
  /** 本轮结束后的上下文 token 数（输入 + 输出） */
  contextTokens: number
  contextWindow: number
  /** 0–100 的整数百分比 */
  contextPercent: number
}

const toLine = (tokens: number, unitPrice: number): UsageLine => ({
  tokens,
  unitPrice,
  cost: (tokens / TOKENS_PER_MILLION) * unitPrice,
})

/**
 * 汇总一条回复的 token 用量与费用。
 * cache_read 按缓存命中价计费；input 与 cache_creation 按缓存未命中价计费。
 * 没有用量或模型没有价格数据时返回 null，由调用方隐藏入口。
 */
export const getUsageSummary = (
  usage: MessageUsage,
  model: ChatModel | null
): UsageSummary | null => {
  const pricing = model ? PRICING[model] : undefined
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
  return {
    cacheHit,
    cacheMiss,
    output,
    thinkingTokens,
    totalCost: cacheHit.cost + cacheMiss.cost + output.cost,
    contextTokens,
    contextWindow,
    contextPercent:
      contextWindow > 0 ? Math.min(100, Math.floor((contextTokens / contextWindow) * 100)) : 0,
  }
}
