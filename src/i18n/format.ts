import type { Locale } from '../services/settings.js'

const TOKEN_FORMATS: Record<Locale, Intl.NumberFormat> = {
  'zh-CN': new Intl.NumberFormat('zh-CN'),
  'en-US': new Intl.NumberFormat('en-US'),
  'pt-BR': new Intl.NumberFormat('pt-BR'),
}

/** 按界面语言格式化 token 数量；金额仍统一使用 en-US。 */
export const formatTokens = (value: number, locale: Locale): string =>
  TOKEN_FORMATS[locale].format(value)
