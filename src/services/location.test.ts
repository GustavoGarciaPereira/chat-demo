import { describe, expect, it } from 'vitest'
import { getCityName, getProvinceName } from './location.js'
import { cityNames, provinceNames } from './locationData.js'
import { localizedCityNames, localizedProvinceNames } from './locationData.localized.js'

const NON_CHINESE_LOCALES = ['en-US', 'pt-BR'] as const

describe('localized location names', () => {
  it('keeps generated maps in sync with the source data', () => {
    for (const locale of NON_CHINESE_LOCALES) {
      expect(Object.keys(localizedProvinceNames[locale]).sort()).toEqual(
        Object.keys(provinceNames).sort()
      )
      expect(Object.keys(localizedCityNames[locale]).sort()).toEqual(Object.keys(cityNames).sort())
    }
  })

  it('localizes provinces and keeps Chinese names for zh-CN', () => {
    expect(getProvinceName('110000', 'zh-CN')).toBe('北京市')
    expect(getProvinceName('110000', 'en-US')).toBe('Beijing')
    expect(getProvinceName('110000', 'pt-BR')).toBe('Pequim')
    expect(getProvinceName('610000', 'en-US')).toBe('Shaanxi')
    expect(getProvinceName('540000', 'pt-BR')).toBe('Tibete')
    expect(getProvinceName('820000', 'en-US')).toBe('Macao')
    expect(getProvinceName('820000', 'pt-BR')).toBe('Macau')
  })

  it('localizes cities with special cases', () => {
    expect(getCityName('130100', 'en-US')).toBe('Shijiazhuang')
    expect(getCityName('429021', 'en-US')).toBe('Shennongjia')
    expect(getCityName('429021', 'pt-BR')).toBe('Shennongjia')
    expect(getCityName('130100', 'zh-CN')).toBe('石家庄市')
  })

  it('returns an empty label for unknown codes', () => {
    expect(getProvinceName('999999', 'en-US')).toBe('')
    expect(getCityName('999999', 'en-US')).toBe('')
  })
})
