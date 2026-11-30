import { LOCALES, LOCALE_META, type Locale } from './locales.js'

const TOKEN_FORMATS = Object.fromEntries(
  LOCALES.map((locale) => [locale, new Intl.NumberFormat(LOCALE_META[locale].intl)])
) as Record<Locale, Intl.NumberFormat>

const MONEY_FORMATS = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    new Intl.NumberFormat(LOCALE_META[locale].intl, {
      style: 'currency',
      currency: 'USD',
      currencyDisplay: 'code',
      minimumFractionDigits: 0,
      maximumFractionDigits: 9,
    }),
  ])
) as Record<Locale, Intl.NumberFormat>

const UNIT_MONEY_FORMATS = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    new Intl.NumberFormat(LOCALE_META[locale].intl, {
      style: 'currency',
      currency: 'USD',
      currencyDisplay: 'code',
      minimumFractionDigits: 0,
      maximumFractionDigits: 6,
    }),
  ])
) as Record<Locale, Intl.NumberFormat>

const DATE_FORMATS = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    new Intl.DateTimeFormat(LOCALE_META[locale].intl, { dateStyle: 'medium', timeZone: 'UTC' }),
  ])
) as Record<Locale, Intl.DateTimeFormat>

/** 按界面语言格式化 token 数量。 */
export const formatTokens = (value: number, locale: Locale): string =>
  TOKEN_FORMATS[locale].format(value)

/** 金额统一使用 USD，但小数和千位分隔符跟随界面语言。 */
export const formatMoney = (value: number, locale: Locale): string =>
  MONEY_FORMATS[locale].format(value)

/** 单价最多展示 6 位小数，避免多余的尾零。 */
export const formatUnitPrice = (value: number, locale: Locale): string =>
  UNIT_MONEY_FORMATS[locale].format(value)

/** 搜索结果等来源日期使用界面语言的日期格式；无法解析时返回 null。 */
export const formatLocalDate = (value: string | number | Date, locale: Locale): string | null => {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : DATE_FORMATS[locale].format(date)
}
