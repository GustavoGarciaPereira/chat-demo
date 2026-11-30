import { LOCALES, LOCALE_META, type Locale } from '../i18n/locales.js'
import { cityNames, regionCodes, regionNameOverrides, provinceNames } from './locationData.js'
import { localizedCityNames, localizedProvinceNames } from './locationData.localized.js'

export { regionCodes } from './locationData.js'

export const provinces = Object.entries(provinceNames).map(([code, name]) => ({
  code,
  name,
  cities: Object.entries(cityNames)
    .filter(([city]) => city.startsWith(code.slice(0, 2)))
    .map(([code, name]) => ({ code, name })),
}))

export type UserLocation = {
  region: string
  province?: string
  city?: string
}

const regions = new Set(regionCodes)
const regionNames = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    new Intl.DisplayNames([LOCALE_META[locale].intl], { type: 'region' }),
  ])
) as Record<Locale, Intl.DisplayNames>

export const getRegionName = (code: string, locale: Locale): string =>
  regions.has(code)
    ? (regionNameOverrides[locale][code] ?? regionNames[locale].of(code) ?? code)
    : ''

/** 省/直辖市名称；非中文界面使用翻译或拼音回退。 */
export const getProvinceName = (code: string, locale: Locale): string =>
  locale === 'zh-CN'
    ? (provinceNames[code] ?? '')
    : (localizedProvinceNames[locale][code] ?? provinceNames[code] ?? '')

/** 城市名称；非中文界面使用翻译或拼音回退。 */
export const getCityName = (code: string, locale: Locale): string =>
  locale === 'zh-CN'
    ? (cityNames[code] ?? '')
    : (localizedCityNames[locale][code] ?? cityNames[code] ?? '')

export const normalizeLocation = (value: unknown): UserLocation | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }
  const location = value as Record<string, unknown>
  const { region, province, city } = location
  if (typeof region !== 'string' || !regions.has(region)) {
    return null
  }
  if (region !== 'CN') {
    return { region }
  }
  if (province === undefined) {
    return city === undefined ? { region } : null
  }
  const selectedProvince = provinces.find((item) => item.code === province)
  if (!selectedProvince) {
    return null
  }
  if (city === undefined) {
    return { region, province: selectedProvince.code }
  }
  const selectedCity = selectedProvince.cities.find((item) => item.code === city)
  return selectedCity ? { region, province: selectedProvince.code, city: selectedCity.code } : null
}
