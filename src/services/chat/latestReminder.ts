import { LOCALES, LOCALE_META, type Locale } from '../../i18n/locales.js'
import { formatDate } from '../../utils/format.js'
import { getRegionName, provinces, type UserLocation } from '../location.js'

const locationName = (location: UserLocation | null, locale: Locale): string => {
  if (!location) {
    return ''
  }
  if (location.region === 'CN' && locale === 'zh-CN') {
    const province = provinces.find((item) => item.code === location.province)
    const city = province?.cities.find((item) => item.code === location.city)
    return city?.name ?? province?.name ?? getRegionName('CN', locale)
  }
  return getRegionName(location.region, locale)
}

const capitalizeWeekday = (weekday: string): string =>
  weekday ? weekday.charAt(0).toUpperCase() + weekday.slice(1) : weekday

/** 界面语言 → 接口接受的 latest_reminder 语言名（区分大小写）。 */
const REMINDER_LANGUAGES = {
  'en-US': 'English',
  'zh-CN': '中文',
  'pt-BR': 'português',
} as const satisfies Record<Locale, string>

export type ReminderLanguage = (typeof REMINDER_LANGUAGES)[Locale]

/** 反向映射仅用于校验历史快照里的语言名。 */
const REMINDER_LOCALES = Object.fromEntries(
  LOCALES.map((locale) => [REMINDER_LANGUAGES[locale], LOCALE_META[locale].intl])
) as Record<ReminderLanguage, string>
export type LatestReminderErrorCode = 'format' | 'date' | 'weekday' | 'platform' | 'language'

export class LatestReminderError extends Error {
  constructor(readonly code: LatestReminderErrorCode) {
    super(`Invalid latest_reminder: ${code}`)
    this.name = 'LatestReminderError'
  }
}

const isReminderLanguage = (value: string): value is ReminderLanguage =>
  Object.hasOwn(REMINDER_LOCALES, value)

const parseReminderDate = (value: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return null
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? date
    : null
}

export type LatestReminderValidation =
  | { valid: true }
  | { valid: false; code: LatestReminderErrorCode }

/** 校验模型要求的 `<date>,<weekday>,<location>,<platform>,<language>` 格式。 */
export const validateLatestReminder = (content: string): LatestReminderValidation => {
  const parts = content.split(',')
  if (parts.length < 5) {
    return { valid: false, code: 'format' }
  }
  const [datePart, weekday, ...rest] = parts
  const platform = rest[rest.length - 2]
  const language = rest[rest.length - 1]
  if (platform !== 'Web' && platform !== 'App') {
    return { valid: false, code: 'platform' }
  }
  if (!isReminderLanguage(language)) {
    return { valid: false, code: 'language' }
  }
  const date = parseReminderDate(datePart)
  if (!date) {
    return { valid: false, code: 'date' }
  }
  const expected = capitalizeWeekday(
    new Intl.DateTimeFormat(REMINDER_LOCALES[language], {
      weekday: 'long',
      timeZone: 'UTC',
    }).format(date)
  )
  return expected === weekday ? { valid: true } : { valid: false, code: 'weekday' }
}

/** 模型约定的五项信息；日期与星期使用浏览器本地时区，避免 UTC 日期跨日。 */
export const createLatestReminder = (
  { locale, location }: { locale: Locale; location: UserLocation | null },
  now = new Date()
): string => {
  const weekday = new Intl.DateTimeFormat(LOCALE_META[locale].intl, {
    weekday: 'long',
  }).format(now)
  return [
    formatDate(now),
    capitalizeWeekday(weekday),
    locationName(location, locale),
    'Web',
    REMINDER_LANGUAGES[locale],
  ].join(',')
}

/**
 * 修正旧快照里保存的 `Português`/`domingo`：
 * - 接口只接受小写的 `português`；
 * - 星期名需要首字母大写（`Domingo`）。
 */
export const normalizeLatestReminder = (content: string): string => {
  const normalizedLanguage = content.endsWith(',Português')
    ? `${content.slice(0, -',Português'.length)},português`
    : content
  const firstComma = normalizedLanguage.indexOf(',')
  const secondComma = normalizedLanguage.indexOf(',', firstComma + 1)
  if (firstComma < 0 || secondComma < 0) {
    return normalizedLanguage
  }
  const weekday = normalizedLanguage.slice(firstComma + 1, secondComma)
  return `${normalizedLanguage.slice(0, firstComma + 1)}${capitalizeWeekday(weekday)}${normalizedLanguage.slice(secondComma)}`
}
