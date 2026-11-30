import { describe, expect, it } from 'vitest'
import { en } from './en.js'
import { LOCALES, LOCALE_META, isLocale, resolveLocale } from './locales.js'
import { pt } from './pt.js'
import { zh } from './zh.js'

const referenceKeys = Object.keys(zh).sort()

describe('locale registry', () => {
  it('keeps the same translation keys in every locale', () => {
    expect(Object.keys(en).sort()).toEqual(referenceKeys)
    expect(Object.keys(pt).sort()).toEqual(referenceKeys)
  })

  it('defines metadata for every locale', () => {
    expect(Object.keys(LOCALE_META).sort()).toEqual([...LOCALES].sort())
  })

  it('resolves browser languages to the closest supported locale', () => {
    expect(resolveLocale('zh-TW')).toBe('zh-CN')
    expect(resolveLocale('pt-PT')).toBe('pt-BR')
    expect(resolveLocale('en-GB')).toBe('en-US')
    expect(resolveLocale('fr-FR')).toBe('en-US')
  })

  it('validates saved locale values', () => {
    expect(isLocale('pt-BR')).toBe(true)
    expect(isLocale('pt-PT')).toBe(false)
    expect(isLocale(null)).toBe(false)
  })
})
