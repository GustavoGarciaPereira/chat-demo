import { getRegionName, provinces, type UserLocation } from '../location.js'
import type { Locale } from '../settings.js'
import { formatDate } from '../../utils/format.js'
import { translate } from '../../i18n/index.js'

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

/** 模型约定的五项信息；日期与星期使用浏览器本地时区，避免 UTC 日期跨日。 */
export const createLatestReminder = (
  { locale, location }: { locale: Locale; location: UserLocation | null },
  now = new Date()
): string => {
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(now)
  return [
    formatDate(now),
    capitalizeWeekday(weekday),
    locationName(location, locale),
    'Web',
    translate('latestReminderLanguage'),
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
